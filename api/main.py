import asyncio
import logging
import os
import sys
import time
from rag.orjson_compat import orjson
import traceback
import numpy as np
import pandas as pd
import pyodbc
import urllib
import uvicorn
from datetime import date, datetime, timedelta
from functools import lru_cache
from pathlib import Path
from typing import Any, Dict, List, Optional
from pydantic import BaseModel
from dotenv import load_dotenv

# Load .env from the api directory at startup
env_path = Path(__file__).resolve().parent / '.env'
load_dotenv(dotenv_path=env_path)

from fastapi import FastAPI, HTTPException, Query, Request, Response, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.concurrency import run_in_threadpool
from sqlalchemy import create_engine, text
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.interval import IntervalTrigger
from apscheduler.triggers.cron import CronTrigger

# ==============================================================================
# LOGGING CONFIGURATION
# ==============================================================================
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('api.log'),
        logging.StreamHandler(sys.stdout)
    ]
)
logger = logging.getLogger(__name__)

# ==============================================================================
# FASTAPI APP INITIALIZATION & MIDDLEWARE
# ==============================================================================
_CODE_LOADED_AT = datetime.now().isoformat()

app = FastAPI(
    title="Sales Data API",
    version="1.3.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:8080",
        "http://probi",  # Nginx reverse proxy
        "https://*.lovableproject.com",
        "https://lovableproject.com",
        "*"  # Allow all origins for development
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

# ==============================================================================
# DATABASE CONFIGURATION & CONNECTION
# ==============================================================================
DB_USER = "PAS-ODBC"
DB_PASS = "@f9kRb9)oyxpAs"
DB_SERVER = "proactivesolutions.ppg.apteancloud.com,1433"

def create_db_engine(db_name: str):
    """Creates a SQLAlchemy engine for a given database with connection pooling and timeout."""
    quoted_params = urllib.parse.quote_plus(
        f"DRIVER={{ODBC Driver 17 for SQL Server}};"
        f"SERVER={DB_SERVER};"
        f"DATABASE={db_name};"
        f"UID={DB_USER};"
        f"PWD={DB_PASS};"
        f"MARS_Connection=yes;"
    )
    return create_engine(
        f"mssql+pyodbc:///?odbc_connect={quoted_params}", 
        fast_executemany=True,
        pool_size=10,
        max_overflow=20,
        pool_pre_ping=True,
        execution_options={"timeout": 30}  # 30 second query timeout
    )

engines = {
    'PCH': create_db_engine('PCH'),
    'CHA': create_db_engine('CHA'),
    'CLE': create_db_engine('CLE'),
    'TRA': create_db_engine('TRA')
}

# ==============================================================================
# BACKGROUND INDEXING STATE
# ==============================================================================

# Global state for tracking background indexing
_background_indexing_in_progress = False

# ==============================================================================
# RESET INDEX ENDPOINT
# ==============================================================================

@app.post("/api/rag/reset-index")
async def reset_rag_index():
    """Delete ChromaDB collection and metadata, forcing a fresh re-index."""
    import shutil
    from rag.config import RAGConfig
    
    chroma_path = RAGConfig.CHROMA_PERSIST_DIR
    
    # Check if indexing is in progress
    if _background_indexing_in_progress:
        raise HTTPException(status_code=409, detail="Cannot reset while indexing is in progress")
    
    try:
        # Delete ChromaDB directory
        if os.path.exists(chroma_path):
            shutil.rmtree(chroma_path)
            logger.info(f"[RAG-RESET] Deleted ChromaDB directory: {chroma_path}")
        
        # Recreate directory
        os.makedirs(chroma_path, exist_ok=True)
        
        return {
            "status": "success", 
            "message": "Index reset successfully. Run indexing to rebuild.",
            "deleted_path": chroma_path
        }
    except Exception as e:
        logger.error(f"[RAG-RESET] Failed to reset index: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to reset index: {str(e)}")
_background_indexing_progress = None
_background_indexing_cancelled = False

# ==============================================================================
# STARTUP & SHUTDOWN EVENT HANDLERS
# ==============================================================================

@app.on_event("startup")
async def startup_warmup():
    """
    Warm up database connections on FastAPI startup.
    Also initializes the background cache warming scheduler.
    """
    global scheduler
    
    logger.info("[STARTUP] Beginning database connection warmup...")
    
    warmup_results = {}
    warmup_start = time.time()
    
    for db_name, engine in engines.items():
        try:
            # Execute a lightweight query to warm the connection
            with engine.connect() as conn:
                result = conn.execute(text("SELECT 1 AS test"))
                result.fetchone()
            
            warmup_results[db_name] = "SUCCESS"
            logger.info(f"[STARTUP] [OK] {db_name} connection pool warmed successfully")
            
        except Exception as e:
            warmup_results[db_name] = f"FAILED: {str(e)}"
            logger.error(f"[STARTUP] [FAILED] {db_name} connection warmup failed: {str(e)}")
            # Continue with other databases even if one fails
    
    warmup_duration = time.time() - warmup_start
    
    success_count = sum(1 for status in warmup_results.values() if status == "SUCCESS")
    logger.info(
        f"[STARTUP] Database warmup complete in {warmup_duration:.2f}s - "
        f"{success_count}/{len(engines)} databases ready"
    )
    
    # Store warmup results for health check endpoint
    app.state.warmup_results = warmup_results
    app.state.warmup_time = warmup_duration
    
    # Initialize background cache warming scheduler
    logger.info("[STARTUP] Initializing cache warmup scheduler...")
    try:
        scheduler = AsyncIOScheduler()
        
        # Schedule cache warmup every 50 minutes (10 min before 1-hour cache expiry)
        scheduler.add_job(
            warm_cache_background,
            trigger=IntervalTrigger(minutes=50),
            id='cache_warmup',
            name='Background Cache Warmup',
            replace_existing=True,
            max_instances=1  # Prevent overlapping executions
        )
        
        scheduler.start()
        logger.info("[STARTUP] [OK] Cache warmup scheduler started (runs every 50 minutes)")
        
        # Run initial warmup after 5 seconds (faster startup)
        scheduler.add_job(
            warm_cache_background,
            'date',
            run_date=datetime.now() + timedelta(seconds=5),
            id='initial_warmup',
            name='Initial Cache Warmup'
        )
        logger.info("[STARTUP] [OK] Initial cache warmup scheduled for 5 seconds from now")
        
        # Schedule nightly document indexing
        from rag.config import RAGConfig
        if RAGConfig.SCHEDULED_INDEX_ENABLED:
            scheduler.add_job(
                run_scheduled_indexing,
                trigger=CronTrigger(
                    hour=RAGConfig.SCHEDULED_INDEX_HOUR,
                    minute=RAGConfig.SCHEDULED_INDEX_MINUTE,
                    day_of_week=RAGConfig.SCHEDULED_INDEX_DAY_OF_WEEK
                ),
                id='scheduled_indexing',
                name='Scheduled Document Indexing',
                replace_existing=True,
                max_instances=1  # Prevent overlapping runs
            )
            logger.info(
                f"[STARTUP] [OK] Scheduled indexing enabled at "
                f"{RAGConfig.SCHEDULED_INDEX_HOUR:02d}:{RAGConfig.SCHEDULED_INDEX_MINUTE:02d} "
                f"({RAGConfig.SCHEDULED_INDEX_DAY_OF_WEEK})"
            )
        else:
            logger.info("[STARTUP] Scheduled indexing is disabled")
        
        # Schedule nightly labor/payroll sync at 2 AM
        scheduler.add_job(
            sync_labor_nightly,
            trigger=CronTrigger(hour=2, minute=0),
            id='labor_nightly_sync',
            name='Nightly Labor Sync',
            replace_existing=True,
            max_instances=1
        )
        logger.info("[STARTUP] [OK] Nightly labor sync scheduled for 2:00 AM")
        
    except Exception as e:
        logger.error(f"[STARTUP] [FAILED] Failed to start cache warmup scheduler: {str(e)}")
        # Don't crash the server if scheduler fails
    
    # Pre-initialize RAG components to catch issues early (and see crash logs)
    logger.info("[STARTUP] Pre-initializing RAG components...")
    try:
        from rag.document_processor import get_sentence_transformer, get_chromadb, DocumentProcessor
        
        # Initialize ChromaDB first
        logger.info("[STARTUP] Loading ChromaDB...")
        get_chromadb()
        logger.info("[STARTUP] [OK] ChromaDB loaded")
        
        # Initialize embedding model (this is the heavy part)
        logger.info("[STARTUP] Loading embedding model...")
        get_sentence_transformer()
        logger.info("[STARTUP] [OK] Embedding model loaded")
        
        # Initialize DocumentProcessor
        logger.info("[STARTUP] Initializing DocumentProcessor...")
        get_rag_processor()
        logger.info("[STARTUP] [OK] RAG components initialized successfully")
        
    except Exception as e:
        logger.error(f"[STARTUP] [FAILED] RAG initialization failed: {e}")
        import traceback
        traceback.print_exc()
        # Don't crash - allow other endpoints to work

@app.on_event("shutdown")
async def shutdown_cleanup():
    """
    Clean up database connections, RAG processor, and scheduler on FastAPI shutdown.
    """
    global scheduler, _rag_processor
    
    # Close RAG processor to release ChromaDB locks
    logger.info("[SHUTDOWN] Closing RAG processor...")
    try:
        if _rag_processor is not None:
            _rag_processor = None
            logger.info("[SHUTDOWN] [OK] RAG processor closed")
    except Exception as e:
        logger.warning(f"[SHUTDOWN] Error closing RAG: {e}")
    
    # Shutdown scheduler gracefully
    if scheduler and scheduler.running:
        logger.info("[SHUTDOWN] Stopping cache warmup scheduler...")
        scheduler.shutdown(wait=False)
        logger.info("[SHUTDOWN] [OK] Scheduler stopped")
    
    logger.info("[SHUTDOWN] Disposing database connection pools...")
    
    for db_name, engine in engines.items():
        try:
            engine.dispose()
            logger.info(f"[SHUTDOWN] [OK] {db_name} connection pool disposed")
        except Exception as e:
            logger.error(f"[SHUTDOWN] [FAILED] {db_name} disposal failed: {str(e)}")
    
    logger.info("[SHUTDOWN] Database cleanup complete")

# ==============================================================================
# DATA CLEANING & HELPER FUNCTIONS
# ==============================================================================

# SQL Query Result Cache (In-Memory with TTL)
_query_cache: Dict[str, Any] = {}
_cache_timestamps: Dict[str, datetime] = {}
CACHE_TTL_SECONDS = 14400  # 4 hours (14400s) - Sales data updates once daily
CACHE_TTL_HISTORICAL = 604800  # 7 days (604800s) - Previous year data never changes

# Store cache TTLs per key for variable expiration
_cache_ttls: Dict[str, int] = {}

def get_cached_query_result(cache_key: str) -> Optional[pd.DataFrame]:
    """Get cached query result if it exists and is not expired."""
    if cache_key in _query_cache:
        timestamp = _cache_timestamps.get(cache_key)
        # Use custom TTL if set, otherwise use default
        ttl = _cache_ttls.get(cache_key, CACHE_TTL_SECONDS)
        if timestamp and (datetime.now() - timestamp).total_seconds() < ttl:
            logger.info(f"[CACHE HIT] Returning cached result for key: {cache_key} (TTL: {ttl}s)")
            return _query_cache[cache_key].copy()
        else:
            # Cache expired, remove it
            logger.info(f"[CACHE EXPIRED] Removing expired cache for key: {cache_key}")
            _query_cache.pop(cache_key, None)
            _cache_timestamps.pop(cache_key, None)
            _cache_ttls.pop(cache_key, None)
    return None

def set_cached_query_result(cache_key: str, result: pd.DataFrame, ttl: int = CACHE_TTL_SECONDS) -> None:
    """Store query result in cache with current timestamp and custom TTL."""
    _query_cache[cache_key] = result.copy()
    _cache_timestamps[cache_key] = datetime.now()
    _cache_ttls[cache_key] = ttl
    logger.info(f"[CACHE SET] Stored result in cache for key: {cache_key}, expires in {ttl}s")

# ==============================================================================
# BACKGROUND CACHE WARMING
# ==============================================================================

async def warm_cache_background():
    """
    Background task to proactively warm the cache before it expires.
    Runs every 50 minutes (10 min before 1-hour cache expiration).
    Pre-fetches the most commonly accessed data to ensure users always hit warm cache.
    """
    logger.info("[CACHE WARMUP] Starting scheduled cache warmup...")
    warmup_start = time.time()
    
    # Current data parameters (adjust based on your active data)
    current_year = 2025
    current_month = 10  # October
    previous_month = 9  # September (for comparison)
    
    # Most common query patterns based on app usage
    warmup_targets = [
        {
            "name": "KPI Dashboard (PAS)",
            "endpoint": "kpi_dashboard",
            "url": f"/api/kpi/dashboard?year={current_year}&month={current_month}&company=PAS"
        },
        {
            "name": "Financial Statements (PAS)",
            "endpoint": "financial_statements",
            "url": f"/api/financials/statements-aggregated?year={current_year}&ending_month={current_month}&company=PAS&statement_type=income"
        },
        # Sales - Current Period (Primary bottleneck - 78s unified-dataset call)
        {
            "name": "Sales Unified Dataset (PAS Current)",
            "endpoint": "sales_unified",
            "url": f"/api/sales/unified-dataset?year={current_year}&period={current_month}&company=PAS&include_intercompany=false"
        },
        {
            "name": "Sales Metrics (PAS Current)",
            "endpoint": "sales_metrics",
            "url": f"/api/sales/metrics?year={current_year}&period={current_month}&company=PAS&include_intercompany=false&period_type=Monthly"
        },
        {
            "name": "Sales Reps (PAS Current)",
            "endpoint": "sales_reps",
            "url": f"/api/sales/reps?year={current_year}&period={current_month}&company=PAS&include_intercompany=false"
        },
        {
            "name": "Sales Customers (PAS Current)",
            "endpoint": "sales_customers",
            "url": f"/api/sales/customers?year={current_year}&period={current_month}&company=PAS&include_intercompany=false"
        },
        {
            "name": "Sales Territory (PAS Current)",
            "endpoint": "sales_territory",
            "url": f"/api/sales/territory?year={current_year}&period={current_month}&company=PAS&include_intercompany=false"
        },
        {
            "name": "Sales Trends (PAS Current)",
            "endpoint": "sales_trends",
            "url": f"/api/sales/monthly-sales?year={current_year}&period={current_month}&company=PAS&period_type=Monthly&include_intercompany=false"
        },
        {
            "name": "Sales States (PAS Current)",
            "endpoint": "sales_states",
            "url": f"/api/sales/states?year={current_year}&period={current_month}&company=PAS&period_type=Monthly&include_intercompany=false"
        },
        {
            "name": "Sales Products (PAS Current)",
            "endpoint": "sales_products",
            "url": f"/api/sales/products?year={current_year}&period={current_month}&company=PAS&include_intercompany=false"
        },
        # Sales - Previous Period (for comparison)
        {
            "name": "Sales Unified Dataset (PAS Previous)",
            "endpoint": "sales_unified_prev",
            "url": f"/api/sales/unified-dataset?year={current_year}&period={previous_month}&company=PAS&include_intercompany=false"
        },
        {
            "name": "Sales Metrics (PAS Previous)",
            "endpoint": "sales_metrics_prev",
            "url": f"/api/sales/metrics?year={current_year}&period={previous_month}&company=PAS&include_intercompany=false&period_type=Monthly"
        },
    ]
    
    results = {"success": 0, "failed": 0, "details": []}
    
    # Use httpx or requests to call our own endpoints
    import httpx
    
    async with httpx.AsyncClient(timeout=120.0) as client:
        for target in warmup_targets:
            try:
                target_start = time.time()
                
                # Call our own API endpoint to warm the cache
                response = await client.get(f"http://localhost:8000{target['url']}")
                response.raise_for_status()
                
                target_duration = time.time() - target_start
                results["success"] += 1
                results["details"].append({
                    "target": target["name"],
                    "status": "SUCCESS",
                    "duration_seconds": round(target_duration, 2)
                })
                logger.info(f"[CACHE WARMUP] [OK] {target['name']} warmed in {target_duration:.2f}s")
                
            except Exception as e:
                results["failed"] += 1
                results["details"].append({
                    "target": target["name"],
                    "status": "FAILED",
                    "error": str(e)
                })
                logger.error(f"[CACHE WARMUP] [FAILED] {target['name']} failed: {str(e)}")
    
    warmup_duration = time.time() - warmup_start
    logger.info(
        f"[CACHE WARMUP] Completed in {warmup_duration:.2f}s - "
        f"{results['success']} succeeded, {results['failed']} failed"
    )
    
    # Store warmup results for monitoring endpoint
    app.state.last_cache_warmup = {
        "timestamp": datetime.now().isoformat(),
        "duration_seconds": round(warmup_duration, 2),
        "results": results
    }

async def sync_labor_nightly():
    """
    Background task to sync latest payroll data from Paylocity.
    Runs nightly at 2 AM to keep SQLite cache fresh.
    Syncs both CLE and PAS companies.
    """
    logger.info("[LABOR-SYNC] Starting nightly labor sync...")
    
    try:
        from rag.paylocity_client import is_configured, get_client, get_available_paylocity_companies
        from rag.labor_storage import (
            is_data_cached, store_payroll_data, 
            log_sync_start, log_sync_complete
        )
        
        # Get list of companies to sync
        companies = get_available_paylocity_companies()
        logger.info(f"[LABOR-SYNC] Syncing companies: {companies}")
        
        # Calculate recent check dates - last 30 weekdays (6 weeks)
        from datetime import timedelta
        today = datetime.now().date()
        check_dates_to_sync = []
        current = today
        weekdays_found = 0
        
        while weekdays_found < 30:  # 6 weeks * 5 weekdays
            # Only include weekdays (Monday=0 through Friday=4)
            if current.weekday() < 5:
                check_dates_to_sync.append(current.strftime('%Y-%m-%d'))
                weekdays_found += 1
            current = current - timedelta(days=1)
        
        logger.info(f"[LABOR-SYNC] Attempting sync for last 6 weeks: {len(check_dates_to_sync)} dates")
        
        total_synced = 0
        
        for company in companies:
            if not is_configured(company):
                logger.warning(f"[LABOR-SYNC] Company {company} not configured, skipping")
                continue
            
            client = get_client(company)
            if not client:
                logger.error(f"[LABOR-SYNC] Failed to create client for {company}")
                continue
            
            synced_count = 0
            for check_date in check_dates_to_sync:
                # Skip if already cached for this company
                if is_data_cached(company, check_date):
                    logger.info(f"[LABOR-SYNC] {company}/{check_date} already cached, skipping")
                    continue
                
                try:
                    log_id = log_sync_start(company, check_date)
                    
                    # Run sync in thread pool
                    data_list, stats = await run_in_threadpool(
                        client.sync_payroll_data,
                        check_date
                    )
                    
                    if data_list:
                        records_stored = store_payroll_data(company, check_date, data_list)
                        log_sync_complete(
                            log_id, 'success',
                            employee_count=stats.get('employees_with_data', 0),
                            cost_center_count=len(data_list)
                        )
                        logger.info(f"[LABOR-SYNC] Synced {company}/{check_date}: {records_stored} cost centers")
                        synced_count += 1
                    else:
                        log_sync_complete(log_id, 'no_data', error_message="No data found")
                        logger.info(f"[LABOR-SYNC] No data for {company}/{check_date}")
                        
                except Exception as e:
                    logger.error(f"[LABOR-SYNC] Failed to sync {company}/{check_date}: {str(e)}")
                    if 'log_id' in locals():
                        log_sync_complete(log_id, 'error', error_message=str(e))
            
            total_synced += synced_count
            logger.info(f"[LABOR-SYNC] Company {company} complete: {synced_count} periods synced")
        
        logger.info(f"[LABOR-SYNC] Nightly sync complete: {total_synced} total periods synced")
        
    except Exception as e:
        logger.error(f"[LABOR-SYNC] Nightly sync failed: {str(e)}")
        import traceback
        traceback.print_exc()

async def run_scheduled_indexing():
    """
    Background task to run document indexing on a schedule.
    Runs at configured time (default: 2:00 AM on weekdays).
    """
    logger.info("[SCHEDULED-INDEX] Starting scheduled document indexing...")
    start_time = time.time()
    
    try:
        # Load saved UNC credentials
        creds = load_unc_credentials()
        unc_username = creds.get("username") if creds else None
        unc_password = creds.get("password") if creds else None
        
        # Get processor and run indexing
        processor = get_rag_processor()
        result = await run_in_threadpool(
            processor.index_all,
            path=None,  # Use default path from config
            force=False,  # Only index new/changed files
            unc_username=unc_username,
            unc_password=unc_password
        )
        
        duration = time.time() - start_time
        logger.info(
            f"[SCHEDULED-INDEX] Complete in {duration:.1f}s - "
            f"Indexed: {result.get('indexed', 0)}, "
            f"Skipped: {result.get('skipped', 0)}, "
            f"Errors: {result.get('errors', 0)}"
        )
        
        # Store results for status endpoint
        app.state.last_scheduled_index = {
            "timestamp": datetime.now().isoformat(),
            "duration_seconds": round(duration, 2),
            "result": result,
            "success": True
        }
    except Exception as e:
        duration = time.time() - start_time
        logger.error(f"[SCHEDULED-INDEX] Error: {str(e)}")
        app.state.last_scheduled_index = {
            "timestamp": datetime.now().isoformat(),
            "duration_seconds": round(duration, 2),
            "error": str(e),
            "success": False
        }

@app.get("/api/cache/stats")
async def cache_stats():
    """Get cache statistics for monitoring performance"""
    try:
        cache_keys = list(_query_cache.keys())
        cache_sizes = {k: len(str(v)) for k, v in _query_cache.items()}
        
        return safe_json_serializable({
            "total_cached_queries": len(_query_cache),
            "cache_keys": cache_keys,
            "cache_sizes_bytes": cache_sizes,
            "ttl_seconds": CACHE_TTL_SECONDS,
            "last_warmup": getattr(app.state, 'last_cache_warmup', None)
        })
    except Exception as e:
        logger.error(f"[CACHE-STATS] Error getting cache stats: {str(e)}")
        return {
            "error": str(e),
            "total_cached_queries": 0
        }

# Global scheduler instance
scheduler = None

def safe_numeric_value(value):
    """Convert value to safe numeric, handling infinity, NaN, and None."""
    if value is None:
        return 0.0
    
    try:
        # Convert to float first (handles Decimal, int, str, etc.)
        num_value = float(value)
        
        # Now check for NaN and infinity on the float value
        if pd.isna(num_value) or np.isinf(num_value):
            return 0.0
            
        return num_value
    except (ValueError, TypeError, OverflowError):
        # If conversion fails, return 0.0
        return 0.0

def safe_division(numerator, denominator):
    """Perform safe division, returning 0.0 for invalid operations."""
    num = safe_numeric_value(numerator)
    den = safe_numeric_value(denominator)
    if den == 0.0:
        return 0.0
    return num / den

def safe_json_serializable(obj: Any) -> Any:
    """Recursively clean an object to ensure it is JSON serializable."""
    if isinstance(obj, dict):
        return {k: safe_json_serializable(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [safe_json_serializable(item) for item in obj]
    # Handle all numpy integer types
    if isinstance(obj, (np.integer, np.int8, np.int16, np.int32, np.int64, np.uint8, np.uint16, np.uint32, np.uint64)):
        return int(obj)
    # Handle all numpy floating types  
    if isinstance(obj, (np.floating, np.float16, np.float32, np.float64)):
        if np.isnan(obj) or np.isinf(obj):
            return 0.0
        return float(obj)
    # Handle regular Python float with NaN/inf check
    if isinstance(obj, float):
        if np.isnan(obj) or np.isinf(obj):
            return 0.0
        return float(obj)
    if isinstance(obj, (pd.Timestamp, datetime, date)):
        return obj.isoformat()
    return obj

# ============= REQUEST BODY MODELS FOR POST ENDPOINTS =============
class PeriodDataRequest(BaseModel):
    """Request body for endpoints that only need period data."""
    data: List[Dict[str, Any]]

class YTDDataRequest(BaseModel):
    """Request body for endpoints that need both period and YTD data."""
    period_data: List[Dict[str, Any]]
    ytd_data: List[Dict[str, Any]]

class TerritoryDataRequest(BaseModel):
    """Request body for territory report endpoint."""
    current_ytd_data: List[Dict[str, Any]]
    previous_ytd_data: List[Dict[str, Any]]

# ==============================================================================
# SEGMENT DESCRIPTIONS ENDPOINT
# ==============================================================================

@app.get("/api/financials/segments")
async def get_segments(
    company: str = Query("PAS", description="Company code (PAS, PCH, CHA, CLE, TRA)"),
    segment_type: int = Query(2, description="Segment type: 1=Main Account, 2=Sub/CostCenter")
):
    """
    Get segment ID to description mapping from tblGlSegment.
    For cost centers (segment_type=2), returns the sub-account descriptions.
    """
    try:
        # Determine which databases to query based on company
        if company == 'PAS':
            db_list = ['PCH', 'CHA']
        else:
            db_list = [company]
        
        segments_dict = {}
        
        for db_name in db_list:
            if db_name not in engines:
                continue
            
            try:
                query = text("""
                    SELECT Id, Description 
                    FROM tblGlSegment 
                    WHERE Number = :segment_type
                """)
                
                with engines[db_name].connect() as conn:
                    result = conn.execute(query, {"segment_type": segment_type})
                    rows = result.fetchall()
                    
                    for row in rows:
                        seg_id = str(row[0]).strip() if row[0] else ''
                        description = str(row[1]).strip() if row[1] else ''
                        if seg_id and seg_id not in segments_dict:
                            segments_dict[seg_id] = description
                            
            except Exception as e:
                logger.warning(f"[SEGMENTS] Error querying {db_name}: {str(e)}")
                continue
        
        logger.info(f"[SEGMENTS] Loaded {len(segments_dict)} segment descriptions for {company}")
        
        return {"segments": segments_dict}
        
    except Exception as e:
        logger.error(f"[SEGMENTS] Error loading segments: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to load segments: {str(e)}")

# ==============================================================================
# CORE DATA QUERY FUNCTION (WITH CACHING FIX)
# ==============================================================================

def execute_query(year: Optional[int] = None, period: Optional[int] = None, limit: Optional[int] = None, company: Optional[str] = None, force_fresh: bool = False, cache_bust: Optional[str] = None, ytd_mode: bool = False, include_intercompany: bool = True, cache_ttl: Optional[int] = None, rep_id: Optional[str] = None) -> pd.DataFrame:
    """
    Execute the sales query with year/period filtering and header-level aggregation.
    Enhanced with SQL result caching, reduced logging, and query timeout.
    Optimized with categorical dtypes for better memory and performance.
    """
    start_time = time.time()
    
    try:
        # Generate cache key (include ALL parameters that affect query results)
        cache_key = f"{year}_{period}_{company}_{ytd_mode}_{limit}_{include_intercompany}_{rep_id}"
        
        # Check cache first (unless force_fresh or cache_bust)
        if not force_fresh and not cache_bust:
            cached_result = get_cached_query_result(cache_key)
            if cached_result is not None:
                logger.info(f"[CACHE HIT] Returning cached result for {company} Y{year}P{period} (YTD:{ytd_mode}) - {len(cached_result)} rows")
                return cached_result
        
        # Log entry with key parameters
        logger.info(f"[QUERY START] company={company}, year={year}, period={period}, ytd_mode={ytd_mode}")
        
        # DEFENSIVE NORMALIZATION - Make company parameter robust
        if company is not None and company != '':
            original_company = company
            # Strip whitespace and convert to uppercase for consistent handling
            company = company.strip().upper() if isinstance(company, str) else str(company).strip().upper()
            if original_company != company:
                logger.info(f"[NORMALIZED] Company parameter: '{original_company}' -> '{company}'")
        
        # Validate and set default parameters
        if year is None:
            year = datetime.now().year
        
        if period is None and not ytd_mode:
            period = 6
        elif ytd_mode and period is None:
            period = 12

        # Validate parameters
        if not isinstance(year, int) or year < 2020 or year > 2030:
            raise ValueError(f"Year must be between 2020 and 2030, got: {year}")
            
        if not isinstance(period, int) or period < 1 or period > 12:
            raise ValueError(f"Period must be between 1 and 12, got: {period}")
    
        # Determine which databases to query based on company
        if company == 'PAS':
            target_engines = {'PCH': engines['PCH'], 'CHA': engines['CHA']}
        elif company is None or company == 'ALL':
            target_engines = engines
        elif company in engines:
            target_engines = {company: engines[company]}
        else:
            target_engines = {}
        
        if not target_engines:
            raise ValueError(f"Invalid company specified: {company}")

        dfs = []
        for db_name, engine in target_engines.items():
            try:
                # Use parameterized queries to prevent SQL injection
                from sqlalchemy import text
                    
                # Optimized query with NOLOCK hints for faster reads
                sql_query = text("""
                    SELECT
                        :db_name as Company,
                        h.PostRun,
                        d.TransID,
                        h.FiscalYear,
                        h.GLPeriod,
                        h.InvcDate,
                        h.PostDate,
                        d.GLAcctSales,
                        h.Rep1Id,
                        s.Name,
                        c.CustId,
                        c.CustName,
                        h.ShipToRegion,
                        h.ShipToCity,
                        h.ShipToPostalCode,
                        h.ShipToName,
                        h.ShipVia,
                        d.CatId,
                        tblInSalesCat.Descr AS SalesCatDescr,
                        d.PartId,
                        d.[Desc],
                        d.UnitsBase,
                        d.QtyShipSell,
                        d.PriceExt,
                        [d].[PriceExt] * [h].[TransType] AS Sales,
                        d.CostExt,
                        CASE WHEN d.PriceExt = 0 THEN 0 ELSE (d.PriceExt - d.CostExt) / d.PriceExt END AS MarginPercentage,
                        h.TransType
                    FROM
                        tblArHistHeader AS h WITH (NOLOCK)
                        INNER JOIN tblArHistDetail AS d WITH (NOLOCK) ON (h.TransId = d.TransID) AND (h.PostRun = d.PostRun)
                        INNER JOIN tblGlJrnl AS j WITH (NOLOCK) ON h.PostRun = j.PostRun
                        LEFT JOIN tblArCust AS c WITH (NOLOCK) ON h.CustId = c.CustId
                        LEFT JOIN tblArSalesRep AS s WITH (NOLOCK) ON h.Rep1Id = s.SalesRepID
                        LEFT JOIN tblInSalesCat WITH (NOLOCK) ON d.CatId = tblInSalesCat.SalesCat
                    WHERE
                        j.Period """ + ('<= :period' if ytd_mode else '= :period') + """
                        AND j.Year = :year
                        AND h.FiscalYear = :year
                        AND h.GLPeriod """ + ('<= :period' if ytd_mode else '= :period') + 
                        ("" if rep_id is None else " AND h.Rep1Id = :rep_id") + """
                    GROUP BY
                        h.PostRun, d.TransID, h.FiscalYear, h.GLPeriod,
                        h.InvcDate, h.PostDate, d.GLAcctSales, h.Rep1Id,
                        s.Name, c.CustId, c.CustName, h.ShipToRegion,
                        h.ShipToCity, h.ShipToPostalCode, h.ShipToName,
                        h.ShipVia, d.CatId, tblInSalesCat.Descr, d.PartId,
                        d.[Desc], d.UnitsBase, d.QtyShipSell, d.PriceExt,
                        [d].[PriceExt] * [h].[TransType], d.CostExt, h.TransType
                    """ + ("" if limit is None else "ORDER BY h.FiscalYear DESC, h.GLPeriod DESC OFFSET 0 ROWS FETCH NEXT :limit ROWS ONLY"))
                    
                # Set up parameters
                query_params = {'db_name': db_name, 'year': year, 'period': period}
                if limit is not None:
                    query_params['limit'] = limit
                if rep_id is not None:
                    try:
                        query_params['rep_id'] = int(rep_id)  # Convert string to int for SQL
                    except ValueError:
                        query_params['rep_id'] = rep_id  # Fallback to string if conversion fails
                
                # Execute query with timeout
                df = pd.read_sql_query(sql_query, engine, params=query_params)
                    
                # Verify PostRun column exists
                if 'PostRun' not in df.columns:
                    logger.warning(f"{db_name} - PostRun column missing, adding placeholder")
                    df['PostRun'] = 'MISSING_POSTRUN'
                
                # Rename ShipToRegion to State if needed
                if 'ShipToRegion' in df.columns and 'State' not in df.columns:
                    df = df.rename(columns={'ShipToRegion': 'State'})
                elif 'State' not in df.columns:
                    df['State'] = ''
                
                logger.info(f"[SUCCESS] {db_name} query completed: {len(df)} rows")
                dfs.append(df)
                
            except Exception as e:
                logger.error(f"[ERROR] Failed to query {db_name}: {str(e)}")

        if not dfs:
            logger.warning("[WARNING] No data retrieved from any database.")
            empty_df = pd.DataFrame(columns=['Company', 'TransID', 'PostRun', 'CustId', 'CustName', 'State', 'PriceExt', 'CostExt', 'FiscalYear', 'GLPeriod', 'PartId', 'Desc', 'QtyShipSell', 'UnitsBase', 'Rep1Id', 'Name', 'GLAcctSales'])
            return empty_df

        combined_df = pd.concat(dfs, ignore_index=True)
        
        # Rename ShipToRegion to State in combined dataframe
        if 'ShipToRegion' in combined_df.columns and 'State' not in combined_df.columns:
            combined_df = combined_df.rename(columns={'ShipToRegion': 'State'})
        elif 'State' not in combined_df.columns:
            combined_df['State'] = ''
        
        # Ensure numeric columns are properly converted
        for col in ['PriceExt', 'CostExt', 'QtyShipSell', 'FiscalYear', 'GLPeriod']:
            if col in combined_df.columns:
                combined_df[col] = pd.to_numeric(combined_df[col], errors='coerce').fillna(0)
        
        # Optimize memory with categorical dtypes for high-cardinality string columns
        categorical_cols = ['Rep1Id', 'CustId', 'CatId', 'PartId', 'Company', 'State']
        for col in categorical_cols:
            if col in combined_df.columns:
                combined_df[col] = combined_df[col].astype('category')
        
        # Add intercompany identification
        if not combined_df.empty:
            combined_df['IsIntercompany'] = (
                ((combined_df['Company'] == 'PCH') & (combined_df['CustId'] == 'Chas')) |
                ((combined_df['Company'] == 'CHA') & (combined_df['CustId'] == 'Chem'))
            )
        else:
            combined_df['IsIntercompany'] = pd.Series(dtype=bool)
        
        # Apply intercompany filtering if requested
        if not include_intercompany and not combined_df.empty and 'IsIntercompany' in combined_df.columns:
            original_count = len(combined_df)
            combined_df = combined_df[combined_df['IsIntercompany'] != True]
            filtered_count = len(combined_df)
            logger.info(f"[INTERCOMPANY] Filtered out {original_count - filtered_count} intercompany records in execute_query")

        # Cache the result with custom TTL
        ttl = cache_ttl if cache_ttl is not None else CACHE_TTL_SECONDS
        set_cached_query_result(cache_key, combined_df, ttl=ttl)
        
        elapsed = time.time() - start_time
        logger.info(f"[QUERY END] Completed in {elapsed:.2f}s, {len(combined_df)} rows returned")
        
        return combined_df
        
    except Exception as e:
        logger.error(f"[ERROR] Exception in execute_query: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Database query failed: {str(e)}")

# ==============================================================================
# DEPENDENCY INJECTION SYSTEM
# ==============================================================================

class CommonQueryParams:
    """Common query parameters for all endpoints."""
    def __init__(
        self,
        year: Optional[int] = Query(None),
        period: Optional[int] = Query(None),
        company: Optional[str] = Query(None),
        rep_id: Optional[str] = Query(None, description="Filter by sales rep ID"),
        include_intercompany: bool = Query(True, description="Include intercompany sales in results"),
        period_type: Optional[str] = Query("Monthly", description="Period type: Monthly, QTD, or YTD"),
        _force_fresh: Optional[str] = Query(None),
        _cache_bust: Optional[str] = Query(None),
        _t: Optional[str] = Query(None)
    ):
        self.year = year
        self.period = period
        self.company = company
        self.rep_id = rep_id
        self.include_intercompany = include_intercompany
        self.period_type = period_type
        self.force_fresh = _force_fresh == "true"
        self.cache_bust = _cache_bust or _t

def validate_params(params: CommonQueryParams = Depends()) -> CommonQueryParams:
    """Validate common query parameters."""
    if params.year is not None and (not isinstance(params.year, int) or params.year < 2020 or params.year > 2030):
        raise HTTPException(status_code=400, detail=f"Invalid year parameter: {params.year}")
    if params.period is not None and (not isinstance(params.period, int) or params.period < 1 or params.period > 12):
        raise HTTPException(status_code=400, detail=f"Invalid period parameter: {params.period}")
    return params

async def get_basic_data_dependency(params: CommonQueryParams = Depends(validate_params)) -> pd.DataFrame:
    """Get basic sales data for simple endpoints."""
    try:
        logger.info(f"[API] Data dependency called with year={params.year}, period={params.period}, company={params.company}, rep_id={params.rep_id}, include_intercompany={params.include_intercompany}")
        df = await run_in_threadpool(execute_query, params.year, params.period, company=params.company, force_fresh=params.force_fresh, cache_bust=params.cache_bust, include_intercompany=params.include_intercompany, rep_id=params.rep_id)
        
        # Apply intercompany filtering if requested
        if not params.include_intercompany and not df.empty and 'IsIntercompany' in df.columns:
            original_count = len(df)
            df = df[~df['IsIntercompany']]
            filtered_count = len(df)
            logger.info(f"[INTERCOMPANY] Filtered out {original_count - filtered_count} intercompany transactions, {filtered_count} remaining")
        
        return df
    except Exception as e:
        logger.error(f"[ERROR] Exception in data dependency: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Database query failed: {str(e)}")

async def get_ytd_data_dependency(params: CommonQueryParams = Depends(validate_params)) -> pd.DataFrame:
    """Get YTD sales data for endpoints that need year-to-date aggregation."""
    try:
        logger.info(f"[API] YTD data dependency called with year={params.year}, period={params.period}, company={params.company}, rep_id={params.rep_id}, include_intercompany={params.include_intercompany}")
        df = await run_in_threadpool(execute_query, params.year, params.period, company=params.company, force_fresh=params.force_fresh, cache_bust=params.cache_bust, ytd_mode=True, include_intercompany=params.include_intercompany, rep_id=params.rep_id)
        
        # Apply intercompany filtering if requested
        if not params.include_intercompany and not df.empty and 'IsIntercompany' in df.columns:
            original_count = len(df)
            df = df[~df['IsIntercompany']]
            filtered_count = len(df)
            logger.info(f"[INTERCOMPANY] Filtered out {original_count - filtered_count} intercompany transactions, {filtered_count} remaining")
        
        return df
    except Exception as e:
        logger.error(f"[ERROR] Exception in YTD data dependency: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Database query failed: {str(e)}")

async def get_prev_ytd_data_dependency(params: CommonQueryParams = Depends(validate_params)) -> pd.DataFrame:
    """Get previous year YTD sales data for year-over-year comparisons."""
    try:
        logger.info(f"[API] Previous YTD data dependency called with year={params.year-1}, period={params.period}, company={params.company}")
        df = await run_in_threadpool(
            execute_query, 
            params.year - 1,  # Previous year
            params.period, 
            company=params.company, 
            force_fresh=params.force_fresh, 
            cache_bust=params.cache_bust, 
            ytd_mode=True, 
            include_intercompany=params.include_intercompany
        )
        
        # Apply intercompany filtering if requested
        if not params.include_intercompany and not df.empty and 'IsIntercompany' in df.columns:
            original_count = len(df)
            df = df[~df['IsIntercompany']]
            filtered_count = len(df)
            logger.info(f"[INTERCOMPANY] Filtered out {original_count - filtered_count} previous year intercompany transactions")
        
        return df
    except Exception as e:
        logger.error(f"[ERROR] Exception in previous YTD data dependency: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Database query failed: {str(e)}")

# Simple in-memory cache for rep data
_rep_data_cache = {}
_rep_cache_timeout = 30  # seconds

async def get_rep_data_dependency(params: CommonQueryParams = Depends(validate_params)) -> tuple[pd.DataFrame, pd.DataFrame]:
    """Get both period and YTD data for sales reps endpoint with caching and parallel queries."""
    start_time = time.time()
    
    try:
        cache_key = f"rep_data_{params.year}_{params.period}_{params.company}_{params.include_intercompany}_{params.cache_bust}"
        
        # Check cache
        if cache_key in _rep_data_cache:
            cached_data, cache_time = _rep_data_cache[cache_key]
            if time.time() - cache_time < _rep_cache_timeout:
                logger.info(f"[REP-CACHE] Returning cached data for {cache_key} (age: {time.time() - cache_time:.1f}s)")
                return cached_data
        
        logger.info(f"[API] Rep data dependency called with year={params.year}, period={params.period}, company={params.company}, include_intercompany={params.include_intercompany}")
        
        # Execute both queries in parallel using asyncio.gather
        period_df, ytd_df = await asyncio.gather(
            run_in_threadpool(execute_query, params.year, params.period, company=params.company, force_fresh=params.force_fresh, cache_bust=params.cache_bust),
            run_in_threadpool(execute_query, params.year, params.period, company=params.company, ytd_mode=True, force_fresh=params.force_fresh, cache_bust=params.cache_bust)
        )
        
        logger.info(f"[REP-QUERY] Parallel queries returned {len(period_df)} period rows and {len(ytd_df)} YTD rows in {time.time() - start_time:.2f}s")
        
        # Apply intercompany filtering if requested
        if not params.include_intercompany:
            if not period_df.empty and 'IsIntercompany' in period_df.columns:
                original_count = len(period_df)
                period_df = period_df[~period_df['IsIntercompany']]
                logger.info(f"[INTERCOMPANY] Filtered out {original_count - len(period_df)} intercompany transactions from period data")
            if not ytd_df.empty and 'IsIntercompany' in ytd_df.columns:
                original_count = len(ytd_df)
                ytd_df = ytd_df[~ytd_df['IsIntercompany']]
                logger.info(f"[INTERCOMPANY] Filtered out {original_count - len(ytd_df)} intercompany transactions from YTD data")
        
        result = (period_df, ytd_df)
        
        # Cache the result
        _rep_data_cache[cache_key] = (result, time.time())
        
        # Clean old cache entries (keep only last 10)
        if len(_rep_data_cache) > 10:
            oldest_key = min(_rep_data_cache.keys(), key=lambda k: _rep_data_cache[k][1])
            del _rep_data_cache[oldest_key]
        
        logger.info(f"[REP-DEPENDENCY] Completed in {time.time() - start_time:.2f}s")
        return result
    except Exception as e:
        logger.error(f"[ERROR] Exception in rep data dependency: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Database query failed: {str(e)}")

class SalesDataParams:
    """Extended parameters for sales data endpoint."""
    def __init__(
        self,
        year: Optional[int] = Query(None),
        period: Optional[int] = Query(None),
        limit: Optional[int] = Query(None),
        rep_id: Optional[str] = Query(None),
        customer: Optional[str] = Query(None),
        company: Optional[str] = Query(None),
        include_intercompany: bool = Query(True, description="Include intercompany sales in results"),
        period_type: Optional[str] = Query("Monthly", description="Period type: Monthly, QTD, or YTD"),
        _force_fresh: Optional[str] = Query(None),
        _cache_bust: Optional[str] = Query(None),
        _t: Optional[str] = Query(None)
    ):
        self.year = year
        self.period = period
        self.limit = limit
        self.rep_id = rep_id
        self.customer = customer
        self.company = company
        self.include_intercompany = include_intercompany
        self.period_type = period_type
        self.force_fresh = _force_fresh == "true"
        self.cache_bust = _cache_bust or _t

def validate_sales_params(params: SalesDataParams = Depends()) -> SalesDataParams:
    """Validate sales data query parameters."""
    if params.year is not None and (not isinstance(params.year, int) or params.year < 2020 or params.year > 2030):
        raise HTTPException(status_code=400, detail=f"Invalid year parameter: {params.year}")
    if params.period is not None and (not isinstance(params.period, int) or params.period < 1 or params.period > 12):
        raise HTTPException(status_code=400, detail=f"Invalid period parameter: {params.period}")
    return params

async def get_sales_data_dependency(params: SalesDataParams = Depends(validate_sales_params)) -> pd.DataFrame:
    """Get sales data with optional filtering for sales data endpoint."""
    try:
        logger.info(f"[API] Sales data dependency called with year={params.year}, period={params.period}, company={params.company}, limit={params.limit}, include_intercompany={params.include_intercompany}, period_type={params.period_type}")
        
        # Determine if we need YTD mode or QTD range
        if params.period_type == "YTD":
            # Use ytd_mode=True to get all periods up to selected period
            df = await run_in_threadpool(
                execute_query, 
                params.year, 
                params.period, 
                params.limit, 
                params.company, 
                force_fresh=params.force_fresh, 
                cache_bust=params.cache_bust, 
                include_intercompany=params.include_intercompany,
                ytd_mode=True
            )
        elif params.period_type == "QTD":
            # Calculate quarter start period
            quarter_start = ((params.period - 1) // 3) * 3 + 1
            
            # Query all periods in the quarter
            dfs = []
            for p in range(quarter_start, params.period + 1):
                period_df = await run_in_threadpool(
                    execute_query, 
                    params.year, 
                    p, 
                    params.limit, 
                    params.company, 
                    force_fresh=params.force_fresh, 
                    cache_bust=params.cache_bust, 
                    include_intercompany=params.include_intercompany,
                    ytd_mode=False
                )
                if not period_df.empty:
                    dfs.append(period_df)
            
            # Combine all periods in quarter
            df = pd.concat(dfs, ignore_index=True) if dfs else pd.DataFrame()
        else:
            # Monthly - just the single period
            df = await run_in_threadpool(
                execute_query, 
                params.year, 
                params.period, 
                params.limit, 
                params.company, 
                force_fresh=params.force_fresh, 
                cache_bust=params.cache_bust, 
                include_intercompany=params.include_intercompany
            )
        
        # Apply additional filters
        if not df.empty:
            # Apply intercompany filtering if requested (ensures consistency)
            if not params.include_intercompany and 'IsIntercompany' in df.columns:
                original_count = len(df)
                df = df[~df['IsIntercompany']]
                logger.info(f"[INTERCOMPANY] Sales data filtered out {original_count - len(df)} intercompany transactions")
            
            if params.rep_id:
                df = df[df['Rep1Id'].str.contains(params.rep_id, case=False, na=False)]
            if params.customer:
                df = df[df['CustName'].str.contains(params.customer, case=False, na=False)]
        
        logger.info(f"[API] Returning {len(df)} records for period_type={params.period_type}")
        return df
    except Exception as e:
        logger.error(f"[ERROR] Exception in sales data dependency: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Database query failed: {str(e)}")

def get_empty_metrics_response():
    """Return empty metrics response for consistency."""
    return {
        "totalRevenue": 0,
        "totalCost": 0,
        "grossMargin": 0,
        "marginPercentage": 0,
        "totalOrders": 0,
        "totalCustomers": 0,
        "averageOrderValue": 0,
        "totalTransactions": 0
    }

# ==============================================================================
# HELPER FUNCTIONS
# ==============================================================================

# REMOVED: get_best_state function no longer needed
# Using 'first' aggregation directly on State column instead

# ==============================================================================
# API ENDPOINTS
# ==============================================================================

@app.get("/")
async def root():
    return {"message": "Sales Data API is running", "version": "1.2.0"}

@app.get("/api/sales/prime-cache")
async def prime_cache(params: CommonQueryParams = Depends(validate_params)):
    """
    Prime the cache by loading base data. Call this endpoint first to warm the cache
    before calling other endpoints. This dramatically improves performance for subsequent requests.
    """
    try:
        start_time = time.time()
        logger.info(f"[PRIME CACHE] Starting cache warming for year={params.year}, period={params.period}, company={params.company}")
        
        # Load base data (this will cache it)
        df = await run_in_threadpool(
            execute_query, 
            params.year, 
            params.period, 
            company=params.company, 
            force_fresh=params.force_fresh, 
            cache_bust=params.cache_bust,
            include_intercompany=params.include_intercompany
        )
        
        elapsed = time.time() - start_time
        logger.info(f"[PRIME CACHE] Cache warmed in {elapsed:.2f}s - {len(df)} rows (period only)")
        
        return {
            "status": "success",
            "message": "Cache primed successfully",
            "rows_cached": len(df),
            "elapsed_seconds": round(elapsed, 2),
            "cache_ttl_seconds": CACHE_TTL_SECONDS
        }
    except Exception as e:
        logger.error(f"[PRIME CACHE ERROR] {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to prime cache: {str(e)}")

@app.get("/api/sales/unified-dataset")
async def get_unified_dataset(params: CommonQueryParams = Depends(validate_params)):
    """
    Load all sales data needed for reports in one optimized call.
    Returns current YTD and previous YTD data, with period data derived from current YTD.
    
    This endpoint:
    - Loads Current Year YTD (e.g., Jan-Sep 2025)
    - Loads Previous Year YTD (e.g., Jan-Sep 2024)
    - Both queries run in parallel using asyncio.gather()
    - Each dataset is cached separately for efficiency
    - Returns both in one response
    """
    try:
        start_time = time.time()
        logger.info(f"[UNIFIED DATASET] Loading data for year={params.year}, period={params.period}, company={params.company}")
        
        # Check if data is already cached for both queries
        current_cache_key = f"{params.company}_{params.year}_{params.period}_True_{params.include_intercompany}_{params.cache_bust or ''}"
        previous_cache_key = f"{params.company}_{params.year-1}_{params.period}_True_{params.include_intercompany}_{params.cache_bust or ''}"
        
        current_cached = get_cached_query_result(current_cache_key)
        previous_cached = get_cached_query_result(previous_cache_key)
        
        # Build parallel query tasks for any missing data
        tasks = []
        current_ytd_df = None
        previous_ytd_df = None
        
        if current_cached is not None:
            logger.info(f"[UNIFIED DATASET] Current YTD already cached ({len(current_cached)} rows)")
            current_ytd_df = current_cached
        else:
            logger.info(f"[UNIFIED DATASET] Current YTD not cached, will load from DB")
            tasks.append(('current', run_in_threadpool(
                execute_query, 
                params.year, 
                params.period, 
                company=params.company, 
                ytd_mode=True,
                force_fresh=params.force_fresh,
                cache_bust=params.cache_bust,
                include_intercompany=params.include_intercompany
            )))
        
        if previous_cached is not None:
            logger.info(f"[UNIFIED DATASET] Previous YTD already cached ({len(previous_cached)} rows)")
            previous_ytd_df = previous_cached
        else:
            logger.info(f"[UNIFIED DATASET] Previous YTD not cached, will load from DB")
            tasks.append(('previous', run_in_threadpool(
                execute_query, 
                params.year - 1, 
                params.period, 
                company=params.company, 
                ytd_mode=True,
                force_fresh=params.force_fresh,
                cache_bust=params.cache_bust,
                include_intercompany=params.include_intercompany
            )))
        
        # Execute parallel queries for any non-cached data
        if tasks:
            query_start = time.time()
            results = await asyncio.gather(*[task[1] for task in tasks])
            query_elapsed = time.time() - query_start
            logger.info(f"[UNIFIED DATASET] Parallel queries completed in {query_elapsed:.2f}s")
            
            # Map results back to their corresponding datasets
            for i, (dataset_type, _) in enumerate(tasks):
                if dataset_type == 'current':
                    current_ytd_df = results[i]
                elif dataset_type == 'previous':
                    previous_ytd_df = results[i]
        
        # Ensure we have data for both
        if current_ytd_df is None:
            current_ytd_df = current_cached
        if previous_ytd_df is None:
            previous_ytd_df = previous_cached
        
        # Derive period data by filtering current YTD for the selected period
        period_df = current_ytd_df.copy()
        if 'InvcDate' in period_df.columns:
            period_df['InvcDate'] = pd.to_datetime(period_df['InvcDate'], errors='coerce')
            period_df = period_df[period_df['InvcDate'].dt.month == params.period]
            logger.info(f"[UNIFIED DATASET] Derived period data: {len(period_df)} rows from {len(current_ytd_df)} YTD rows")
        
        elapsed = time.time() - start_time
        
        response_data = {
            "period_data": safe_json_serializable(period_df.to_dict('records')) if not period_df.empty else [],
            "current_ytd_data": safe_json_serializable(current_ytd_df.to_dict('records')) if not current_ytd_df.empty else [],
            "previous_ytd_data": safe_json_serializable(previous_ytd_df.to_dict('records')) if not previous_ytd_df.empty else [],
            "metadata": {
                "year": params.year,
                "period": params.period,
                "company": params.company,
                "include_intercompany": params.include_intercompany,
                "period_rows": len(period_df),
                "current_ytd_rows": len(current_ytd_df),
                "previous_ytd_rows": len(previous_ytd_df),
                "elapsed_seconds": round(elapsed, 2),
                "cache_status": {
                    "current_ytd_cached": current_cached is not None,
                    "previous_ytd_cached": previous_cached is not None
                }
            }
        }
        
        logger.info(f"[UNIFIED DATASET] [OK] Completed in {elapsed:.2f}s - Period: {len(period_df)} rows, Current YTD: {len(current_ytd_df)} rows, Previous YTD: {len(previous_ytd_df)} rows")
        
        return response_data
        
    except Exception as e:
        logger.error(f"[UNIFIED DATASET ERROR] {str(e)}")
        logger.error(traceback.format_exc())
        raise HTTPException(status_code=500, detail=f"Failed to load unified dataset: {str(e)}")

@app.get("/api/sales/metrics")
async def get_sales_metrics(params: CommonQueryParams = Depends(validate_params)):
    """Calculate sales metrics from database query."""
    try:
        # Determine if YTD mode based on period_type
        ytd_mode = params.period_type in ["YTD", "QTD"]
        logger.info(f"[METRICS] Processing with period_type={params.period_type}, ytd_mode={ytd_mode}")
        
        df = execute_query(
            year=params.year,
            period=params.period,
            company=params.company,
            include_intercompany=params.include_intercompany,
            ytd_mode=ytd_mode,
            force_fresh=params.force_fresh,
            cache_bust=params.cache_bust,
            rep_id=params.rep_id
        )
        
        # For QTD, filter to only include months in the current quarter
        if params.period_type == "QTD" and not df.empty and params.period:
            quarter_start = ((params.period - 1) // 3) * 3 + 1
            quarter_end = params.period
            logger.info(f"[METRICS QTD] Filtering to Q{((params.period - 1) // 3) + 1}: months {quarter_start}-{quarter_end}")
            df = df[(df['GLPeriod'] >= quarter_start) & (df['GLPeriod'] <= quarter_end)]
        
        if df.empty:
            logger.warning("[API] No data found for metrics")
            return get_empty_metrics_response()
        
        total_revenue = df['Sales'].sum()
        total_cost = df['CostExt'].sum()
        gross_margin = total_revenue - total_cost
        
        metrics = {
            "totalRevenue": safe_numeric_value(total_revenue),
            "totalCost": safe_numeric_value(total_cost),
            "grossMargin": safe_numeric_value(gross_margin),
            "marginPercentage": safe_division(gross_margin, total_revenue) * 100,
            "totalOrders": int(df['TransID'].nunique()),
            "totalCustomers": int(df['CustName'].nunique()),
            "averageOrderValue": safe_division(total_revenue, df['TransID'].nunique()),
            "totalTransactions": len(df)
        }
        
        logger.info(f"[API] Metrics calculated successfully for period_type={params.period_type}")
        return safe_json_serializable(metrics)
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[ERROR] Exception in get_sales_metrics: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.get("/api/sales/reps")
async def get_rep_performance(params: CommonQueryParams = Depends(validate_params)):
    """Calculate rep performance from database query."""
    try:
        import time
        import asyncio
        start_time = time.time()
        
        # Load period data and YTD data in parallel for 2x speedup
        period_task = asyncio.to_thread(
            execute_query,
            year=params.year,
            period=params.period,
            company=params.company,
            include_intercompany=params.include_intercompany,
            ytd_mode=False,
            force_fresh=params.force_fresh,
            cache_bust=params.cache_bust,
            rep_id=params.rep_id
        )
        
        ytd_task = asyncio.to_thread(
            execute_query,
            year=params.year,
            period=params.period,
            company=params.company,
            include_intercompany=params.include_intercompany,
            ytd_mode=True,
            force_fresh=params.force_fresh,
            cache_bust=params.cache_bust,
            rep_id=params.rep_id
        )
        
        # Execute both queries in parallel
        period_df, ytd_df = await asyncio.gather(period_task, ytd_task)
        
        if period_df.empty:
            return []

        logger.info(f"[REPS] Starting reps endpoint processing, period df shape: {period_df.shape}")
        
        # Check if required columns exist
        required_cols = ['Rep1Id', 'Name']
        missing_cols = [col for col in required_cols if col not in period_df.columns]
        if missing_cols:
            logger.error(f"[ERROR] Sales Reps - Missing required columns: {missing_cols}")
            logger.error(f"[ERROR] Sales Reps - Available columns: {list(period_df.columns)}")
            logger.error(f"[ERROR] Sales Reps - Sample of available data: {period_df.head(3).to_dict('records') if not period_df.empty else 'No data'}")
            return JSONResponse(content={"error": f"Missing required columns: {missing_cols}", "available_columns": list(period_df.columns)}, status_code=422)
        
        # Filter out rows with NULL Rep1Id or Name, and invalid Rep1Id values
        period_df = period_df.dropna(subset=['Rep1Id', 'Name'])
        period_df = period_df[(period_df['Rep1Id'] != 0) & (period_df['Name'].str.strip() != '')]
        
        if period_df.empty:
            logger.warning("[WARNING] Sales Reps - No data remaining after filtering NULL/invalid values")
            logger.warning("[WARNING] Sales Reps - This might indicate missing sales rep assignments in the data")
            return []
        
        # Log sample data
        logger.info(f"[DEBUG] Sales Reps - Sample Rep1Id values: {period_df['Rep1Id'].unique()[:5].tolist()}")
        logger.info(f"[DEBUG] Sales Reps - Sample Name values: {period_df['Name'].unique()[:5].tolist()}")
        
        # Calculate period-specific metrics
        period_groups = period_df.groupby('Rep1Id').agg(
            Name=('Name', 'first'),
            totalRevenue=('Sales', 'sum'),
            totalCost=('CostExt', 'sum'),
            totalOrders=('TransID', 'nunique')
        ).reset_index()

        period_groups['grossMargin'] = period_groups['totalRevenue'] - period_groups['totalCost']
        period_groups['marginPercentage'] = (period_groups['grossMargin'] / period_groups['totalRevenue']).replace([np.inf, -np.inf], 0).fillna(0) * 100
        
        # Calculate YTD metrics
        ytd_groups = {}
        if not ytd_df.empty:
            ytd_agg = ytd_df.groupby('Rep1Id').agg(
                Name=('Name', 'first'),
                ytdRevenue=('Sales', 'sum'),
                ytdCost=('CostExt', 'sum'),
                ytdOrders=('TransID', 'nunique')
            ).reset_index()
            
            ytd_agg['ytdGrossMargin'] = ytd_agg['ytdRevenue'] - ytd_agg['ytdCost']
            ytd_agg['ytdMarginPercentage'] = (ytd_agg['ytdGrossMargin'] / ytd_agg['ytdRevenue']).replace([np.inf, -np.inf], 0).fillna(0) * 100
            
            # Convert to dictionary for easier lookup
            ytd_groups = ytd_agg.set_index('Rep1Id').to_dict('index')
        
        # Vectorized merge of period and YTD data
        if ytd_groups:
            ytd_df_merge = pd.DataFrame.from_dict(ytd_groups, orient='index').reset_index()
            ytd_df_merge.rename(columns={'index': 'Rep1Id'}, inplace=True)
            
            merged_df = period_groups.merge(
                ytd_df_merge,
                on='Rep1Id',
                how='left',
                suffixes=('', '_ytd')
            )
        else:
            merged_df = period_groups.copy()
        
        # Vectorized conversion to list of dictionaries (10-50x faster than iterrows)
        # Fill NaN values for YTD columns if they don't exist
        ytd_cols = ['ytdRevenue', 'ytdCost', 'ytdOrders', 'ytdGrossMargin', 'ytdMarginPercentage']
        for col in ytd_cols:
            if col not in merged_df.columns:
                merged_df[col] = 0
            else:
                merged_df[col] = merged_df[col].fillna(0)
        
        # Convert Rep1Id to string and ensure all numeric columns are proper types
        merged_df['Rep1Id'] = merged_df['Rep1Id'].astype(str)
        merged_df['totalOrders'] = merged_df['totalOrders'].astype(int)
        merged_df['ytdOrders'] = merged_df['ytdOrders'].astype(int)
        
        # Convert to dict records (vectorized operation)
        result = merged_df.rename(columns={
            'Rep1Id': 'repID',
            'Name': 'repName'
        }).to_dict('records')
        
        # Clean numeric values (ensure proper JSON serialization)
        for rep in result:
            for key in ['totalRevenue', 'totalCost', 'grossMargin', 'marginPercentage', 
                       'ytdRevenue', 'ytdCost', 'ytdGrossMargin', 'ytdMarginPercentage']:
                rep[key] = safe_numeric_value(rep.get(key, 0))
    
        elapsed = time.time() - start_time
        logger.info(f"[REPS] [OK] Completed in {elapsed:.2f}s, returning {len(result)} representatives")

        if not isinstance(result, list):
            logger.error(f"[ERROR] Sales Reps - Result is not a list: {type(result)}")
            return []
            
        return JSONResponse(content=safe_json_serializable(result))
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[ERROR] Exception in get_rep_performance: {str(e)}")
        return []


@app.get("/api/reps/list")
async def get_reps_list(company: str = Query("PAS", description="Company code")):
    """Return lightweight list of all reps (ID + Name only) for dropdown filters.
    This endpoint queries the sales rep table directly for fast loading."""
    try:
        start_time = time.time()
        logger.info(f"[REPS-LIST] Fetching rep list for company={company}")
        
        # Determine which databases to query
        if company == 'PAS':
            target_engines = {'PCH': engines['PCH'], 'CHA': engines['CHA']}
        elif company in engines:
            target_engines = {company: engines[company]}
        else:
            target_engines = {'PCH': engines['PCH'], 'CHA': engines['CHA']}
        
        all_reps = []
        
        for db_name, engine in target_engines.items():
            try:
                # Direct query to sales rep table - very fast
                query = text("""
                    SELECT DISTINCT 
                        SalesRepID as repID, 
                        Name as repName 
                    FROM tblArSalesRep WITH (NOLOCK)
                    WHERE SalesRepID IS NOT NULL 
                      AND SalesRepID != 0
                      AND Name IS NOT NULL 
                      AND LTRIM(RTRIM(Name)) != ''
                    ORDER BY SalesRepID
                """)
                
                df = pd.read_sql_query(query, engine)
                
                for _, row in df.iterrows():
                    all_reps.append({
                        "repID": str(row['repID']),
                        "repName": row['repName']
                    })
                    
                logger.info(f"[REPS-LIST] {db_name}: {len(df)} reps")
                
            except Exception as e:
                logger.error(f"[REPS-LIST] Failed to query {db_name}: {e}")
        
        # Deduplicate by repID (in case same rep exists in multiple DBs)
        seen = set()
        unique_reps = []
        for rep in all_reps:
            if rep['repID'] not in seen:
                seen.add(rep['repID'])
                unique_reps.append(rep)
        
        # Sort by repID
        unique_reps.sort(key=lambda x: x['repID'])
        
        elapsed = time.time() - start_time
        logger.info(f"[REPS-LIST] Completed in {elapsed:.2f}s, returning {len(unique_reps)} reps")
        
        return JSONResponse(content=unique_reps)
        
    except Exception as e:
        logger.error(f"[ERROR] Exception in get_reps_list: {str(e)}")
        return []


@app.get("/api/sales/customers")
async def get_customer_analysis(params: CommonQueryParams = Depends(validate_params)):
    """Calculate customer analysis from database query."""
    try:
        df = execute_query(
            year=params.year,
            period=params.period,
            company=params.company,
            include_intercompany=params.include_intercompany,
            force_fresh=params.force_fresh,
            cache_bust=params.cache_bust,
            rep_id=params.rep_id
        )
        
        if df.empty:
            return []

        # Aggregate by customer
        customer_groups = df.groupby('CustName', observed=True).agg(
            totalRevenue=('Sales', 'sum'),
            totalCost=('CostExt', 'sum'),
            totalOrders=('TransID', 'nunique'),
            state=('State', 'first')
        ).reset_index()
        
        # Rename to lowercase 'state' for frontend
        customer_groups = customer_groups.rename(columns={'State': 'state'})
        if 'state' not in customer_groups.columns:
            logger.warning("[WARNING] 'state' column missing in customer_groups, adding empty column")
            customer_groups['state'] = 'Unknown'
        
        customer_groups['grossMargin'] = customer_groups['totalRevenue'] - customer_groups['totalCost']
        customer_groups['marginPercentage'] = (customer_groups['grossMargin'] / customer_groups['totalRevenue']).replace([np.inf, -np.inf], 0).fillna(0) * 100
        
        customer_groups['totalRevenue'] = pd.to_numeric(customer_groups['totalRevenue'], errors='coerce').fillna(0)
        
        # Sort by revenue
        customer_groups = customer_groups.sort_values(['totalRevenue', 'CustName'], ascending=[False, True])
        
        result_records = customer_groups.to_dict('records')
        if result_records:
            logger.info(f"Sample final record structure: {list(result_records[0].keys())}")
            logger.info(f"First record: {result_records[0]}")
            logger.info(f"First record state value: {result_records[0].get('state', 'MISSING!')}")
        
        has_state_field = any('state' in record for record in result_records)
        logger.info(f"[CRITICAL DEBUG] Final records have state field: {has_state_field}")
        
        if not has_state_field:
            logger.error(f"[CRITICAL DEBUG] State field is missing from final records!")
            if result_records:
                logger.info(f"[CRITICAL DEBUG] Available fields in first record: {list(result_records[0].keys())}")

        return JSONResponse(content=safe_json_serializable(result_records))
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[ERROR] Exception in get_customer_analysis: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.get("/api/sales/products")
async def get_product_performance(params: CommonQueryParams = Depends(validate_params)):
    """Calculate product performance from database query."""
    import time
    start_time = time.time()
    
    # Determine if YTD mode based on period_type (same as metrics endpoint)
    ytd_mode = params.period_type in ["YTD", "QTD"]
    logger.info(f"[PRODUCTS] Starting products endpoint with period_type={params.period_type}, ytd_mode={ytd_mode}")
    
    df = execute_query(
        year=params.year,
        period=params.period,
        company=params.company,
        include_intercompany=params.include_intercompany,
        ytd_mode=ytd_mode,
        force_fresh=params.force_fresh,
        cache_bust=params.cache_bust,
        rep_id=params.rep_id
    )
    
    # For QTD, filter to only include months in the current quarter
    if params.period_type == "QTD" and not df.empty and params.period:
        quarter_start = ((params.period - 1) // 3) * 3 + 1
        quarter_end = params.period
        logger.info(f"[PRODUCTS QTD] Filtering to Q{((params.period - 1) // 3) + 1}: months {quarter_start}-{quarter_end}")
        df = df[(df['GLPeriod'] >= quarter_start) & (df['GLPeriod'] <= quarter_end)]
    
    if df.empty:
        return JSONResponse(content={'products': [], 'categories': []})
    
    # Ensure UnitsBase has valid values
    df['UnitsBase'] = df['UnitsBase'].fillna('EA').replace('', 'EA')
    
    # Vectorized aggregation
    # Vectorized aggregation with observed=True for performance
    product_agg = df.groupby(['PartId', 'Desc'], observed=True).agg(
        totalRevenue=('Sales', 'sum'),
        totalCost=('CostExt', 'sum'),
        totalQuantity=('QtyShipSell', 'sum'),
        totalOrders=('TransID', 'nunique')
    ).reset_index()
    
    # Calculate quantities by unit (vectorized)
    unit_quantities = df.groupby(['PartId', 'Desc', 'UnitsBase'], observed=True)['QtyShipSell'].sum().reset_index()
    
    # Convert to nested dictionary structure efficiently
    unit_pivot = unit_quantities.pivot_table(
        index=['PartId', 'Desc'],
        columns='UnitsBase',
        values='QtyShipSell',
        fill_value=0,
        observed=True
    ).to_dict('index')
    
    # Vectorized calculations
    product_agg['grossMargin'] = product_agg['totalRevenue'] - product_agg['totalCost']
    product_agg['marginPercentage'] = (product_agg['grossMargin'] / product_agg['totalRevenue'] * 100).fillna(0)
    
    # Build result with list comprehension (much faster than iterrows)
    product_list = [
        {
            'itemID': row['PartId'],
            'itemName': row['Desc'],
            'totalRevenue': float(row['totalRevenue']),
            'totalCost': float(row['totalCost']),
            'totalQuantity': float(row['totalQuantity']),
            'totalOrders': int(row['totalOrders']),
            'grossMargin': float(row['grossMargin']),
            'marginPercentage': float(row['marginPercentage']),
            'quantitiesByUnit': {k: float(v) for k, v in unit_pivot.get((row['PartId'], row['Desc']), {}).items()}
        }
        for _, row in product_agg.iterrows()
    ]
    
    # Sort by revenue descending
    product_list = sorted(product_list, key=lambda x: x['totalRevenue'], reverse=True)
    
    # Calculate category aggregation
    df['SalesCatDescr'] = df['SalesCatDescr'].fillna('Uncategorized')
    category_agg = df.groupby('SalesCatDescr', observed=True).agg(
        totalRevenue=('Sales', 'sum'),
        totalCost=('CostExt', 'sum'),
        totalOrders=('TransID', 'nunique')
    ).reset_index()
    
    category_agg['grossMargin'] = category_agg['totalRevenue'] - category_agg['totalCost']
    category_agg['marginPercentage'] = (category_agg['grossMargin'] / category_agg['totalRevenue'] * 100).fillna(0)
    
    category_list = [
        {
            'categoryName': row['SalesCatDescr'],
            'totalRevenue': float(row['totalRevenue']),
            'totalCost': float(row['totalCost']),
            'totalOrders': int(row['totalOrders']),
            'grossMargin': float(row['grossMargin']),
            'marginPercentage': float(row['marginPercentage'])
        }
        for _, row in category_agg.iterrows()
    ]
    
    # Sort categories by revenue descending
    category_list = sorted(category_list, key=lambda x: x['totalRevenue'], reverse=True)
    
    elapsed = time.time() - start_time
    logger.info(f"[PRODUCTS] [OK] Completed in {elapsed:.2f}s, returning {len(product_list)} products and {len(category_list)} categories")
    
    return JSONResponse(content=safe_json_serializable({
        'products': product_list,
        'categories': category_list
    }))

@app.get("/api/sales/combined-reps-territory")
async def get_combined_reps_territory(params: CommonQueryParams = Depends(validate_params)):
    """
    Unified endpoint that loads data once and returns both reps and territory aggregations.
    This eliminates duplicate queries and cuts load time in half.
    """
    try:
        import time
        import asyncio
        start_time = time.time()
        
        fiscal_year = params.year if params.year is not None else datetime.now().year
        period = params.period if params.period is not None else datetime.now().month
        prev_year = fiscal_year - 1
        
        logger.info(f"[COMBINED] Starting unified reps+territory endpoint for year={fiscal_year}, period={period}")
        
        # Load only TWO datasets in parallel (current YTD, previous YTD)
        # Period data will be derived from YTD difference
        current_ytd_task = asyncio.to_thread(
            execute_query,
            year=fiscal_year,
            period=period,
            company=params.company,
            ytd_mode=True,
            include_intercompany=params.include_intercompany,
            force_fresh=params.force_fresh,
            cache_bust=params.cache_bust,
            rep_id=params.rep_id
        )
        
        # Previous period YTD (for deriving period metrics)
        # Only needed if period > 1
        if period > 1:
            prev_period_ytd_task = asyncio.to_thread(
                execute_query,
                year=fiscal_year,
                period=period - 1,
                company=params.company,
                ytd_mode=True,
                include_intercompany=params.include_intercompany,
                force_fresh=params.force_fresh,
                cache_bust=params.cache_bust,
                rep_id=params.rep_id
            )
        
        # Previous year FULL data (all 12 periods) for rolling 12-month calculation
        prev_ytd_task = asyncio.to_thread(
            execute_query,
            year=prev_year,
            period=12,  # Get full year for rolling 12-month calculation
            company=params.company,
            ytd_mode=True,
            include_intercompany=params.include_intercompany,
            force_fresh=params.force_fresh,
            cache_bust=params.cache_bust,
            cache_ttl=CACHE_TTL_HISTORICAL,  # 7 days for historical data
            rep_id=params.rep_id
        )
        
        # Execute queries in parallel
        if period > 1:
            current_ytd_df, prev_period_ytd_df, prev_ytd_df = await asyncio.gather(
                current_ytd_task, prev_period_ytd_task, prev_ytd_task
            )
        else:
            # For January (period = 1), period data = YTD data
            current_ytd_df, prev_ytd_df = await asyncio.gather(current_ytd_task, prev_ytd_task)
            prev_period_ytd_df = pd.DataFrame()  # Empty for period 1
        
        if period > 1:
            logger.info(f"[COMBINED] Queries complete - Current YTD: {len(current_ytd_df)} rows, Prev Period YTD: {len(prev_period_ytd_df)} rows, Prev Year YTD: {len(prev_ytd_df)} rows")
        else:
            logger.info(f"[COMBINED] Queries complete (Period=1) - Current YTD: {len(current_ytd_df)} rows, Prev Year YTD: {len(prev_ytd_df)} rows")
        
        # ============= AGGREGATE REPS DATA =============
        logger.info(f"[COMBINED] Aggregating reps data...")
        
        # Check if required columns exist for reps
        reps_data = []
        if not current_ytd_df.empty:
            required_cols = ['Rep1Id', 'Name']
            if all(col in current_ytd_df.columns for col in required_cols):
                # Filter out NULL/invalid values
                current_ytd_filtered = current_ytd_df.dropna(subset=['Rep1Id', 'Name'])
                current_ytd_filtered = current_ytd_filtered[(current_ytd_filtered['Rep1Id'] != 0) & (current_ytd_filtered['Name'].str.strip() != '')]
                
                if not current_ytd_filtered.empty:
                    # Calculate YTD metrics
                    ytd_agg = current_ytd_filtered.groupby('Rep1Id').agg(
                        Name=('Name', 'first'),
                        ytdRevenue=('Sales', 'sum'),
                        ytdCost=('CostExt', 'sum'),
                        ytdOrders=('TransID', 'nunique')
                    ).reset_index()
                    
                    ytd_agg['ytdGrossMargin'] = ytd_agg['ytdRevenue'] - ytd_agg['ytdCost']
                    ytd_agg['ytdMarginPercentage'] = (ytd_agg['ytdGrossMargin'] / ytd_agg['ytdRevenue']).replace([np.inf, -np.inf], 0).fillna(0) * 100
                    
                    # Calculate period-specific metrics by subtracting previous period YTD from current YTD
                    if period == 1:
                        # For January, period data = YTD data
                        period_agg = ytd_agg.copy()
                        period_agg['totalRevenue'] = period_agg['ytdRevenue']
                        period_agg['totalCost'] = period_agg['ytdCost']
                        period_agg['totalOrders'] = period_agg['ytdOrders']
                    else:
                        # Derive period data from YTD difference
                        prev_period_filtered = prev_period_ytd_df.dropna(subset=['Rep1Id', 'Name'])
                        if not prev_period_filtered.empty:
                            prev_period_agg = prev_period_filtered.groupby('Rep1Id').agg(
                                prevPeriodYtdRevenue=('Sales', 'sum'),
                                prevPeriodYtdCost=('CostExt', 'sum')
                            ).reset_index()
                            
                            # Merge and calculate difference
                            period_agg = ytd_agg.merge(prev_period_agg, on='Rep1Id', how='left')
                            period_agg['prevPeriodYtdRevenue'] = period_agg['prevPeriodYtdRevenue'].fillna(0)
                            period_agg['prevPeriodYtdCost'] = period_agg['prevPeriodYtdCost'].fillna(0)
                            
                            period_agg['totalRevenue'] = period_agg['ytdRevenue'] - period_agg['prevPeriodYtdRevenue']
                            period_agg['totalCost'] = period_agg['ytdCost'] - period_agg['prevPeriodYtdCost']
                            period_agg['totalOrders'] = 0  # Can't derive from YTD difference
                        else:
                            # No previous period data, use YTD as period
                            period_agg = ytd_agg.copy()
                            period_agg['totalRevenue'] = period_agg['ytdRevenue']
                            period_agg['totalCost'] = period_agg['ytdCost']
                            period_agg['totalOrders'] = 0
                    
                    # Calculate period margin metrics
                    period_agg['grossMargin'] = period_agg['totalRevenue'] - period_agg['totalCost']
                    period_agg['marginPercentage'] = (period_agg['grossMargin'] / period_agg['totalRevenue']).replace([np.inf, -np.inf], 0).fillna(0) * 100
                    
                    # Convert types
                    period_agg['Rep1Id'] = period_agg['Rep1Id'].astype(str)
                    if period == 1:
                        period_agg['totalOrders'] = period_agg['totalOrders'].astype(int)
                    period_agg['ytdOrders'] = period_agg['ytdOrders'].astype(int)
                    
                    # Convert to dict records
                    reps_data = period_agg.rename(columns={
                        'Rep1Id': 'repID',
                        'Name': 'repName'
                    }).to_dict('records')
                    
                    # Clean numeric values
                    for rep in reps_data:
                        for key in ['totalRevenue', 'totalCost', 'grossMargin', 'marginPercentage', 
                                   'ytdRevenue', 'ytdCost', 'ytdGrossMargin', 'ytdMarginPercentage']:
                            rep[key] = safe_numeric_value(rep.get(key, 0))
        
        logger.info(f"[COMBINED] Reps aggregation complete: {len(reps_data)} reps")
        
        # ============= AGGREGATE TERRITORY DATA =============
        logger.info(f"[COMBINED] Aggregating territory data...")
        
        territory_data = []
        if not current_ytd_df.empty:
            # Combine current and previous year YTD data
            df = pd.concat([current_ytd_df, prev_ytd_df], ignore_index=True)
            
            # Filter out NULL/invalid reps
            df = df.dropna(subset=['Rep1Id', 'Name'])
            df['Rep1Id'] = df['Rep1Id'].astype(str).str.strip()
            df = df[(df['Rep1Id'] != '') & (df['Rep1Id'] != '0') & (df['Name'].str.strip() != '')]
            
            if not df.empty:
                # Split by year
                current_year_df_filtered = df[df['FiscalYear'] == fiscal_year]
                prev_year_df_filtered = df[df['FiscalYear'] == prev_year]
                
                # Calculate current year YTD metrics by rep + customer
                ytd_groups = current_year_df_filtered.groupby(['Rep1Id', 'Name', 'CustId', 'CustName'], observed=True).agg(
                    ytdSales=('Sales', 'sum'),
                    ytdCost=('CostExt', 'sum'),
                    totalOrders=('TransID', 'nunique')
                ).reset_index()
                
                # Calculate period sales by deriving from YTD difference
                if period == 1:
                    # For January, period sales = YTD sales
                    ytd_groups['periodSales'] = ytd_groups['ytdSales']
                elif period is not None and not prev_period_ytd_df.empty:
                    # Derive period sales from YTD difference
                    prev_period_filtered = prev_period_ytd_df.dropna(subset=['Rep1Id', 'Name'])
                    prev_period_filtered['Rep1Id'] = prev_period_filtered['Rep1Id'].astype(str).str.strip()
                    
                    prev_period_groups = prev_period_filtered.groupby(['Rep1Id', 'Name', 'CustId', 'CustName'], observed=True)['Sales'].sum().reset_index()
                    prev_period_groups.rename(columns={'Sales': 'prevPeriodYtdSales'}, inplace=True)
                    
                    ytd_groups = ytd_groups.merge(
                        prev_period_groups[['Rep1Id', 'Name', 'CustId', 'CustName', 'prevPeriodYtdSales']],
                        on=['Rep1Id', 'Name', 'CustId', 'CustName'],
                        how='left'
                    )
                    ytd_groups['prevPeriodYtdSales'] = ytd_groups['prevPeriodYtdSales'].fillna(0)
                    ytd_groups['periodSales'] = ytd_groups['ytdSales'] - ytd_groups['prevPeriodYtdSales']
                else:
                    ytd_groups['periodSales'] = 0
                
                # Calculate previous year YTD sales (only periods up to current for YTD comparison)
                prev_year_ytd_comparison = prev_year_df_filtered[prev_year_df_filtered['GLPeriod'] <= period]
                prev_ytd_groups = prev_year_ytd_comparison.groupby(['Rep1Id', 'Name', 'CustId', 'CustName'], observed=True)['Sales'].sum().reset_index()
                prev_ytd_groups.rename(columns={'Sales': 'prevYtdSales'}, inplace=True)
                
                # Calculate rolling 12-month sales for customer segmentation
                # Rolling 12 months = current year YTD + previous year periods AFTER current period
                rolling_current = current_year_df_filtered.groupby(
                    ['Rep1Id', 'Name', 'CustId', 'CustName'], observed=True
                )['Sales'].sum().reset_index()
                rolling_current.rename(columns={'Sales': 'rolling_current'}, inplace=True)
                
                # Previous year periods AFTER current period (e.g., if current = Oct, get Nov-Dec from prev year)
                rolling_prev_after = prev_year_df_filtered[prev_year_df_filtered['GLPeriod'] > period]
                if not rolling_prev_after.empty:
                    rolling_prev_groups = rolling_prev_after.groupby(
                        ['Rep1Id', 'Name', 'CustId', 'CustName'], observed=True
                    )['Sales'].sum().reset_index()
                    rolling_prev_groups.rename(columns={'Sales': 'rolling_prev'}, inplace=True)
                else:
                    rolling_prev_groups = pd.DataFrame(columns=['Rep1Id', 'Name', 'CustId', 'CustName', 'rolling_prev'])
                
                # Merge rolling components into ytd_groups
                ytd_groups = ytd_groups.merge(
                    rolling_current[['Rep1Id', 'Name', 'CustId', 'CustName', 'rolling_current']],
                    on=['Rep1Id', 'Name', 'CustId', 'CustName'],
                    how='left'
                )
                ytd_groups = ytd_groups.merge(
                    rolling_prev_groups[['Rep1Id', 'Name', 'CustId', 'CustName', 'rolling_prev']],
                    on=['Rep1Id', 'Name', 'CustId', 'CustName'],
                    how='left'
                )
                ytd_groups['rolling_current'] = ytd_groups['rolling_current'].fillna(0)
                ytd_groups['rolling_prev'] = ytd_groups['rolling_prev'].fillna(0)
                ytd_groups['rolling12MonthSales'] = ytd_groups['rolling_current'] + ytd_groups['rolling_prev']
                
                # Drop temporary columns
                ytd_groups = ytd_groups.drop(columns=['rolling_current', 'rolling_prev'])
                
                # Merge with previous year data
                result_df = ytd_groups.merge(
                    prev_ytd_groups[['Rep1Id', 'Name', 'CustId', 'CustName', 'prevYtdSales']],
                    on=['Rep1Id', 'Name', 'CustId', 'CustName'],
                    how='outer'
                )
                
                # Fill NaN values
                result_df['prevYtdSales'] = result_df['prevYtdSales'].fillna(0)
                result_df['ytdSales'] = result_df['ytdSales'].fillna(0)
                result_df['ytdCost'] = result_df['ytdCost'].fillna(0)
                result_df['periodSales'] = result_df['periodSales'].fillna(0)
                result_df['totalOrders'] = result_df['totalOrders'].fillna(0)
                result_df['rolling12MonthSales'] = result_df['rolling12MonthSales'].fillna(0)
                
                # Calculate derived metrics (vectorized)
                result_df['ytdMargin'] = result_df['ytdSales'] - result_df['ytdCost']
                result_df['yoyPercentage'] = np.where(
                    result_df['prevYtdSales'] > 0,
                    (result_df['ytdSales'] - result_df['prevYtdSales']) / result_df['prevYtdSales'] * 100,
                    0
                )
                result_df['marginPercentage'] = np.where(
                    result_df['ytdSales'] > 0,
                    result_df['ytdMargin'] / result_df['ytdSales'] * 100,
                    0
                )
                
                # Sort by Rep ID then Customer Name
                result_df = result_df.sort_values(['Rep1Id', 'CustName'])
                
                # Convert types
                result_df['Rep1Id'] = result_df['Rep1Id'].astype(str)
                result_df['Name'] = result_df['Name'].astype(str)
                result_df['CustId'] = result_df['CustId'].astype(str)
                result_df['CustName'] = result_df['CustName'].astype(str)
                result_df['totalOrders'] = result_df['totalOrders'].astype(int)
                
                # Convert numeric columns
                for col in ['periodSales', 'ytdSales', 'prevYtdSales', 'yoyPercentage', 'ytdMargin', 'marginPercentage', 'rolling12MonthSales']:
                    result_df[col] = result_df[col].replace([np.inf, -np.inf], 0).fillna(0).astype(float)
                
                # Rename columns
                result_df = result_df.rename(columns={
                    'Rep1Id': 'repID',
                    'Name': 'repName',
                    'CustId': 'custId',
                    'CustName': 'customerName'
                })
                
                # Convert to list of dicts
                territory_data = result_df.to_dict('records')
        
        logger.info(f"[COMBINED] Territory aggregation complete: {len(territory_data)} customer records")
        
        elapsed = time.time() - start_time
        logger.info(f"[COMBINED] [OK] Unified endpoint completed in {elapsed:.2f}s - {len(reps_data)} reps, {len(territory_data)} territories")
        
        return JSONResponse(content=safe_json_serializable({
            'reps': reps_data,
            'territory': territory_data
        }))
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[ERROR] Exception in get_combined_reps_territory: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.get("/api/sales/territory-report")
async def get_territory_report(params: CommonQueryParams = Depends(validate_params)):
    """
    Calculate territory report from database query.
    NOTE: Consider using /api/sales/combined-reps-territory for better performance
    if you need both reps and territory data.
    """
    try:
        import time
        import asyncio
        start_time = time.time()
        
        fiscal_year = params.year if params.year is not None else datetime.now().year
        period = params.period if params.period is not None else datetime.now().month
        prev_year = fiscal_year - 1
        
        logger.info(f"[TERRITORY] Starting territory report for year={fiscal_year}, period={period}")
        
        # Load current year YTD and FULL previous year data in parallel
        # Full previous year is needed for rolling 12-month calculation
        current_year_task = asyncio.to_thread(
            execute_query,
            year=fiscal_year,
            period=period,
            company=params.company,
            ytd_mode=True,
            include_intercompany=params.include_intercompany,
            force_fresh=params.force_fresh,
            cache_bust=params.cache_bust
        )
        
        # Get FULL previous year (all 12 periods) for rolling 12-month calculation
        prev_year_task = asyncio.to_thread(
            execute_query,
            year=prev_year,
            period=12,  # Get full year
            company=params.company,
            ytd_mode=True,  # This will get periods 1-12
            include_intercompany=params.include_intercompany,
            force_fresh=params.force_fresh,
            cache_bust=params.cache_bust,
            cache_ttl=CACHE_TTL_HISTORICAL  # 7 days for historical data
        )
        
        # Execute both queries in parallel
        current_year_df, prev_year_df = await asyncio.gather(current_year_task, prev_year_task)
        
        logger.info(f"[TERRITORY] Current YTD: {len(current_year_df)} rows, Previous YTD: {len(prev_year_df)} rows")
        
        # Combine both years
        df = pd.concat([current_year_df, prev_year_df], ignore_index=True)
        
        if df.empty:
            logger.warning("[TERRITORY] No data found")
            return []
        
        # Filter out NULL/invalid reps
        df = df.dropna(subset=['Rep1Id', 'Name'])
        df['Rep1Id'] = df['Rep1Id'].astype(str).str.strip()
        df = df[(df['Rep1Id'] != '') & (df['Rep1Id'] != '0') & (df['Name'].str.strip() != '')]
        
        if df.empty:
            return []
        
        # Split by year for calculations
        current_year_df = df[df['FiscalYear'] == fiscal_year]
        prev_year_df = df[df['FiscalYear'] == prev_year]
        
        # Calculate current year YTD metrics
        ytd_groups = current_year_df.groupby(['Rep1Id', 'Name', 'CustId', 'CustName'], observed=True).agg(
            ytdSales=('Sales', 'sum'),
            ytdCost=('CostExt', 'sum'),
            totalOrders=('TransID', 'nunique')
        ).reset_index()
        
        # Calculate period sales (current period only)
        if period is not None:
            period_df = current_year_df[current_year_df['GLPeriod'] == period]
            period_groups = period_df.groupby(['Rep1Id', 'Name', 'CustId', 'CustName'], observed=True)['Sales'].sum().reset_index()
            period_groups.rename(columns={'Sales': 'periodSales'}, inplace=True)
            ytd_groups = ytd_groups.merge(
                period_groups[['Rep1Id', 'Name', 'CustId', 'CustName', 'periodSales']],
                on=['Rep1Id', 'Name', 'CustId', 'CustName'],
                how='left'
            )
            ytd_groups['periodSales'] = ytd_groups['periodSales'].fillna(0)
        else:
            ytd_groups['periodSales'] = 0
        
        # Calculate previous year YTD sales (same period as current year for comparison)
        prev_ytd_filtered = prev_year_df[prev_year_df['GLPeriod'] <= period]
        prev_ytd_groups = prev_ytd_filtered.groupby(['Rep1Id', 'Name', 'CustId', 'CustName'], observed=True)['Sales'].sum().reset_index()
        prev_ytd_groups.rename(columns={'Sales': 'prevYtdSales'}, inplace=True)
        
        # Calculate rolling 12-month sales for customer segmentation
        # Rolling 12 months = current year periods 1-current + previous year periods (current+1)-12
        rolling_current = current_year_df.groupby(['Rep1Id', 'Name', 'CustId', 'CustName'], observed=True)['Sales'].sum().reset_index()
        rolling_current.rename(columns={'Sales': 'rolling_current'}, inplace=True)
        
        # Previous year periods after current period (e.g., if current period is 10, get periods 11-12 from prev year)
        rolling_prev = prev_year_df[prev_year_df['GLPeriod'] > period]
        rolling_prev_groups = rolling_prev.groupby(['Rep1Id', 'Name', 'CustId', 'CustName'], observed=True)['Sales'].sum().reset_index()
        rolling_prev_groups.rename(columns={'Sales': 'rolling_prev'}, inplace=True)
        
        # Merge rolling components
        ytd_groups = ytd_groups.merge(
            rolling_current[['Rep1Id', 'Name', 'CustId', 'CustName', 'rolling_current']],
            on=['Rep1Id', 'Name', 'CustId', 'CustName'],
            how='left'
        )
        ytd_groups = ytd_groups.merge(
            rolling_prev_groups[['Rep1Id', 'Name', 'CustId', 'CustName', 'rolling_prev']],
            on=['Rep1Id', 'Name', 'CustId', 'CustName'],
            how='left'
        )
        ytd_groups['rolling_current'] = ytd_groups['rolling_current'].fillna(0)
        ytd_groups['rolling_prev'] = ytd_groups['rolling_prev'].fillna(0)
        ytd_groups['rolling12MonthSales'] = ytd_groups['rolling_current'] + ytd_groups['rolling_prev']
        
        # Drop temporary columns
        ytd_groups = ytd_groups.drop(columns=['rolling_current', 'rolling_prev'])
        
        # Merge with previous year data (outer join to include previous year reps)
        result_df = ytd_groups.merge(
            prev_ytd_groups[['Rep1Id', 'Name', 'CustId', 'CustName', 'prevYtdSales']],
            on=['Rep1Id', 'Name', 'CustId', 'CustName'],
            how='outer'
        )
        # Fill NaN values with 0 for reps that only exist in one year
        result_df['prevYtdSales'] = result_df['prevYtdSales'].fillna(0)
        result_df['ytdSales'] = result_df['ytdSales'].fillna(0)
        result_df['ytdCost'] = result_df['ytdCost'].fillna(0)
        result_df['periodSales'] = result_df['periodSales'].fillna(0)
        result_df['totalOrders'] = result_df['totalOrders'].fillna(0)
        result_df['rolling12MonthSales'] = result_df['rolling12MonthSales'].fillna(0)
        
        # Calculate derived metrics (vectorized - 5-10x faster than apply)
        result_df['ytdMargin'] = result_df['ytdSales'] - result_df['ytdCost']
        
        # Vectorized YoY percentage calculation using np.where
        result_df['yoyPercentage'] = np.where(
            result_df['prevYtdSales'] > 0,
            (result_df['ytdSales'] - result_df['prevYtdSales']) / result_df['prevYtdSales'] * 100,
            0
        )
        
        # Vectorized margin percentage calculation using np.where
        result_df['marginPercentage'] = np.where(
            result_df['ytdSales'] > 0,
            result_df['ytdMargin'] / result_df['ytdSales'] * 100,
            0
        )
        
        # Sort by Rep ID then Customer Name
        result_df = result_df.sort_values(['Rep1Id', 'CustName'])
        
        # Vectorized format response (10-50x faster than iterrows)
        # Convert all columns to proper types
        result_df['Rep1Id'] = result_df['Rep1Id'].astype(str)
        result_df['Name'] = result_df['Name'].astype(str)
        result_df['CustId'] = result_df['CustId'].astype(str)
        result_df['CustName'] = result_df['CustName'].astype(str)
        result_df['totalOrders'] = result_df['totalOrders'].astype(int)
        
        # Convert numeric columns to float with proper handling of NaN/inf
        for col in ['periodSales', 'ytdSales', 'prevYtdSales', 'yoyPercentage', 'ytdMargin', 'marginPercentage', 'rolling12MonthSales']:
            result_df[col] = result_df[col].replace([np.inf, -np.inf], 0).fillna(0).astype(float)
        
        # Rename columns for response format
        result_df = result_df.rename(columns={
            'Rep1Id': 'repID',
            'Name': 'repName',
            'CustId': 'custId',
            'CustName': 'customerName'
        })
        
        # Convert to list of dicts (vectorized)
        territory_data = result_df.to_dict('records')
        
        elapsed = time.time() - start_time
        logger.info(f"[TERRITORY] [OK] Completed in {elapsed:.2f}s, returning {len(territory_data)} customer records")
        return territory_data
        
    except Exception as e:
        logger.error(f"[ERROR] Territory report failed: {str(e)}")
        logger.error(f"[ERROR] {traceback.format_exc()}")
        raise HTTPException(status_code=500, detail=f"Failed to generate territory report: {str(e)}")


@app.get("/api/sales/reps/customer-details")
async def get_rep_customer_details(
    rep_id: Optional[str] = Query(None, description="Sales rep ID to filter by"),
    year: Optional[int] = Query(None, description="Fiscal year"),
    period: Optional[int] = Query(None, description="Period number"),
    company: Optional[str] = Query(None, description="Company filter"),
    include_intercompany: Optional[bool] = Query(True, description="Include intercompany sales")
):
    """DEPRECATED: Use /api/sales/territory-report instead. Kept for backward compatibility."""
    try:
        # Set fiscal_year and period from query parameters or defaults
        fiscal_year = year if year is not None else datetime.now().year
        logger.info(f"[REP-CUSTOMERS] ========== TERRITORY REPORT DEBUG START ==========")
        logger.info(f"[REP-CUSTOMERS] RECEIVED PARAMETERS:")
        logger.info(f"[REP-CUSTOMERS]   - rep_id: {rep_id}")
        logger.info(f"[REP-CUSTOMERS]   - year: {year} (fiscal_year: {fiscal_year})")
        logger.info(f"[REP-CUSTOMERS]   - period: {period}")
        logger.info(f"[REP-CUSTOMERS]   - company: {company}")
        logger.info(f"[REP-CUSTOMERS]   - include_intercompany: {include_intercompany}")
        
        # Load data for BOTH current year and previous year for YoY comparisons
        prev_year = fiscal_year - 1
        logger.info(f"[REP-CUSTOMERS] Loading data for current year {fiscal_year} and previous year {prev_year}")
        
        # Load current year data (YTD up to specified period)
        logger.info(f"[REP-CUSTOMERS] Querying current year: {fiscal_year}, period: {period}, ytd_mode: True")
        current_year_df = execute_query(
            year=fiscal_year, 
            period=period, 
            company=company,
            ytd_mode=True
        )
        logger.info(f"[REP-CUSTOMERS] [OK] Current year query returned {len(current_year_df)} records")
        if not current_year_df.empty:
            logger.info(f"[REP-CUSTOMERS] Current year columns: {list(current_year_df.columns)}")
            logger.info(f"[REP-CUSTOMERS] Current year sample (first 3 rows):")
            logger.info(f"[REP-CUSTOMERS] {current_year_df[['FiscalYear', 'GLPeriod', 'Rep1Id', 'Name', 'CustId', 'CustName', 'Sales']].head(3).to_dict('records')}")
        else:
            logger.warning(f"[REP-CUSTOMERS] [WARNING] No records found for year {fiscal_year}, period {period}!")
        
        # Load previous year data (YTD up to same period for comparison)
        logger.info(f"[REP-CUSTOMERS] Querying previous year: {prev_year}, period: {period}, ytd_mode: True")
        prev_year_df = execute_query(
            year=prev_year, 
            period=period, 
            company=company,
            ytd_mode=True
        )
        logger.info(f"[REP-CUSTOMERS] [OK] Previous year query returned {len(prev_year_df)} records")
        if not prev_year_df.empty:
            logger.info(f"[REP-CUSTOMERS] Previous year sample (first 3 rows):")
            logger.info(f"[REP-CUSTOMERS] {prev_year_df[['FiscalYear', 'GLPeriod', 'Rep1Id', 'Name', 'CustId', 'CustName', 'Sales']].head(3).to_dict('records')}")
        
        # Combine both years of data
        df = pd.concat([current_year_df, prev_year_df], ignore_index=True)
        logger.info(f"[REP-CUSTOMERS] [OK] Combined DataFrame: {len(df)} total records ({len(current_year_df)} current + {len(prev_year_df)} previous)")
        if not df.empty:
            logger.info(f"[REP-CUSTOMERS] Combined data years: {sorted(df['FiscalYear'].unique())}")
            logger.info(f"[REP-CUSTOMERS] Combined data periods: {sorted(df['GLPeriod'].unique())}")
        
        # Filter intercompany sales if requested
        if not include_intercompany:
            original_count = len(df)
            # Filter out intercompany sales (company PCH/CHA/CLE selling to PAS)
            df = df[~((df['Company'].isin([k for k in engines.keys() if k != 'PAS'])) & (df['CustId'].str.startswith('PAS', na=False)))]
            filtered_count = len(df)
            logger.info(f"[REP-CUSTOMERS] [OK] Intercompany filter: {original_count} -> {filtered_count} records ({original_count - filtered_count} filtered out)")
        else:
            logger.info(f"[REP-CUSTOMERS] [OK] Intercompany sales INCLUDED (include_intercompany=True)")
        
        if df.empty:
            logger.warning("[REP-CUSTOMERS] No data found for rep customer details")
            return []
        
        # Check if required columns exist (all columns needed for aggregation)
        required_cols = ['Rep1Id', 'Name', 'CustId', 'CustName', 'Sales', 'CostExt', 'TransID', 'GLPeriod', 'FiscalYear']
        missing_cols = [col for col in required_cols if col not in df.columns]
        if missing_cols:
            logger.error(f"[ERROR] Rep Customer Details - Missing required columns: {missing_cols}")
            return JSONResponse(content={"error": f"Missing required columns: {missing_cols}", "available_columns": list(df.columns)}, status_code=422)
        
        # Filter out rows with NULL Rep1Id or Name, and invalid Rep1Id values
        df = df.dropna(subset=['Rep1Id', 'Name'])
        df = df[(df['Rep1Id'] != 0) & (df['Name'].str.strip() != '')]
        
        if df.empty:
            logger.warning("[REP-CUSTOMERS] No data remaining after filtering NULL/invalid values")
            return []
        
        # Filter by rep_id if provided
        if rep_id:
            rep_id_str = str(rep_id)
            df = df[df['Rep1Id'] == rep_id_str]
            
            if df.empty:
                logger.warning(f"[REP-CUSTOMERS] NO DATA FOUND for rep_id: {rep_id_str}")
                return []
        
        # Use the period parameter directly for accurate period sales calculation
        current_period = period
        
        try:
            # Filter current year data for YTD calculation (up to current period)
            current_year_df = df[df['FiscalYear'] == fiscal_year]
            if period is not None:
                current_year_ytd_df = current_year_df[current_year_df['GLPeriod'] <= period]
            else:
                current_year_ytd_df = current_year_df
            
            # Group current year YTD data
            customer_groups = current_year_ytd_df.groupby(['Rep1Id', 'Name', 'CustId', 'CustName']).agg(
                ytdSales=('Sales', 'sum'),
                ytdCost=('CostExt', 'sum'),
                totalOrders=('TransID', 'nunique')
            ).reset_index()
            
            # Calculate period sales separately for current period only
            if current_period is not None:
                period_df = current_year_df[current_year_df['GLPeriod'] == current_period]
                period_groups = period_df.groupby(['Rep1Id', 'Name', 'CustId', 'CustName'])['Sales'].sum().reset_index()
                period_groups.rename(columns={'Sales': 'periodSales'}, inplace=True)
                
                # Merge period sales with main customer groups
                customer_groups = customer_groups.merge(
                    period_groups[['Rep1Id', 'Name', 'CustId', 'CustName', 'periodSales']], 
                    on=['Rep1Id', 'Name', 'CustId', 'CustName'], 
                    how='left'
                )
                customer_groups['periodSales'] = customer_groups['periodSales'].fillna(0)
            else:
                customer_groups['periodSales'] = 0
                
            # Calculate previous year YTD sales for same customers
            prev_year = fiscal_year - 1
            prev_year_df = df[df['FiscalYear'] == prev_year]
            if period is not None:
                prev_year_ytd_df = prev_year_df[prev_year_df['GLPeriod'] <= period]
            else:
                prev_year_ytd_df = prev_year_df
                
            prev_year_groups = prev_year_ytd_df.groupby(['Rep1Id', 'Name', 'CustId', 'CustName'])['Sales'].sum().reset_index()
            prev_year_groups.rename(columns={'Sales': 'prevYtdSales'}, inplace=True)
            
            # Merge previous year data
            customer_groups = customer_groups.merge(
                prev_year_groups[['Rep1Id', 'Name', 'CustId', 'CustName', 'prevYtdSales']], 
                on=['Rep1Id', 'Name', 'CustId', 'CustName'], 
                how='left'
            )
            customer_groups['prevYtdSales'] = customer_groups['prevYtdSales'].fillna(0)
                
        except Exception as e:
            logger.error(f"[ERROR] Aggregation failed in rep customer details: {str(e)}")
            return JSONResponse(content={"error": f"Aggregation failed: {str(e)}"}, status_code=500)
        
        # Calculate margins and YoY comparison
        customer_details = []
        for _, row in customer_groups.iterrows():
            ytd_margin = row['ytdSales'] - row['ytdCost']
            margin_percentage = (ytd_margin / row['ytdSales'] * 100) if row['ytdSales'] > 0 else 0
            
            # Calculate YoY percentage using actual previous year data
            prev_ytd_sales = row['prevYtdSales']
            yoy_percentage = 0 if prev_ytd_sales == 0 else ((row['ytdSales'] - prev_ytd_sales) / prev_ytd_sales * 100)
            
            customer_details.append({
                'repId': row['Rep1Id'],  # Map Rep1Id to repId (correct database column)
                'repName': row['Name'] or 'Unknown Rep',  # Map Name to repName (correct database column)
                'custId': row['CustId'],
                'customerName': row['CustName'] or 'Unknown Customer',
                'periodSales': safe_numeric_value(row['periodSales']),
                'ytdSales': safe_numeric_value(row['ytdSales']),
                'prevYtdSales': safe_numeric_value(prev_ytd_sales),
                'yoyPercentage': safe_numeric_value(yoy_percentage),
                'ytdMargin': safe_numeric_value(ytd_margin),
                'marginPercentage': safe_numeric_value(margin_percentage),
                'totalOrders': int(row['totalOrders'])
            })
        
        # Sort by YTD sales descending
        customer_details = sorted(customer_details, key=lambda x: x['ytdSales'], reverse=True)
        
        logger.info(f"[REP-CUSTOMERS] [OK] Final customer_details: {len(customer_details)} records")
        if customer_details:
            logger.info(f"[REP-CUSTOMERS] Sample customer detail (first record):")
            logger.info(f"[REP-CUSTOMERS] {customer_details[0]}")
            logger.info(f"[REP-CUSTOMERS] Response structure keys: {list(customer_details[0].keys())}")
            logger.info(f"[REP-CUSTOMERS] Response value types: {{{', '.join([f'{k}: {type(v).__name__}' for k, v in customer_details[0].items()])}}}")
            total_ytd = sum(c['ytdSales'] for c in customer_details)
            logger.info(f"[REP-CUSTOMERS] Total YTD Sales across all customers: ${total_ytd:,.2f}")
            logger.info(f"[REP-CUSTOMERS] Number of records being returned: {len(customer_details)}")
        else:
            logger.warning(f"[REP-CUSTOMERS] [WARNING] No customer details generated after aggregation!")
        
        # Validate response format before returning
        response_data = safe_json_serializable(customer_details)
        logger.info(f"[REP-CUSTOMERS] Final JSON response type: {type(response_data).__name__}")
        logger.info(f"[REP-CUSTOMERS] Final JSON response length: {len(response_data) if isinstance(response_data, list) else 'NOT A LIST'}")
        
        logger.info(f"[REP-CUSTOMERS] ========== TERRITORY REPORT DEBUG END (SUCCESS) ==========")
        return JSONResponse(content=response_data)
        
    except Exception as e:
        logger.error(f"[ERROR] Exception in get_rep_customer_details: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.get("/api/sales/states")
async def get_state_breakdown(df: pd.DataFrame = Depends(get_basic_data_dependency)):
    if df.empty or 'State' not in df.columns:
        return []
    
    # Filter out null values AND empty strings
    valid_states = df.dropna(subset=['State'])
    valid_states = valid_states[valid_states['State'].str.strip() != '']
    
    if valid_states.empty:
        logger.info("[STATE] No valid state data found after filtering")
        return []

    state_groups = valid_states.groupby('State').agg(
        revenue=('Sales', 'sum'),
        orders=('TransID', 'nunique'),
        customers=('CustName', 'nunique')
    ).reset_index()
    
    # Rename to match frontend expectations (lowercase 'state')
    state_groups = state_groups.rename(columns={'State': 'state'})
    
    logger.info(f"[STATE] Found {len(state_groups)} states with data")
    
    return JSONResponse(content=safe_json_serializable(state_groups.to_dict('records')))

@app.get("/api/sales/customer-locations")
async def get_customer_locations(
    year: int = Query(datetime.now().year),
    period: int = Query(datetime.now().month),
    company: str = Query("PAS"),
    include_intercompany: bool = Query(False)
):
    """Get customer shipping locations with city/state/postal code for heat map"""
    try:
        logger.info(f"[CUSTOMER-LOCATIONS] Starting request for year={year}, period={period}, company={company}")
        
        # Determine target databases
        if company == 'PAS':
            target_engines = {'PCH': engines['PCH'], 'CHA': engines['CHA']}
        elif company in engines:
            target_engines = {company: engines[company]}
        else:
            target_engines = engines
        
        all_data = []
        for db_name, engine in target_engines.items():
            try:
                query = """
                    SELECT
                        CustId,
                        ShipToName,
                        ShipToCity,
                        ShipToRegion AS State,
                        ShipToPostalCode,
                        SUM(TaxSubtotal + NonTaxSubtotal) AS Sales
                    FROM tblArHistHeader
                    WHERE FiscalYear = :year AND GLPeriod = :period
                    GROUP BY CustId, ShipToName, ShipToCity, ShipToRegion, ShipToPostalCode
                """
                df = pd.read_sql_query(text(query), engine, params={'year': year, 'period': period})
                df['Entity'] = db_name
                logger.info(f"[CUSTOMER-LOCATIONS] {db_name}: Retrieved {len(df)} location records")
                all_data.append(df)
            except Exception as db_error:
                logger.error(f"[CUSTOMER-LOCATIONS] Error querying {db_name}: {str(db_error)}")
                continue
        
        if not all_data:
            logger.warning(f"[CUSTOMER-LOCATIONS] No data retrieved from any database")
            return JSONResponse(content=safe_json_serializable({
                "locations": [],
                "state_summary": []
            }))
        
        combined = pd.concat(all_data, ignore_index=True)
        logger.info(f"[CUSTOMER-LOCATIONS] Combined total: {len(combined)} location records")
        
        # Filter out null/empty states
        combined = combined[combined['State'].notna() & (combined['State'].str.strip() != '')]
        
        # Aggregate by state for the choropleth map
        state_agg = combined.groupby('State').agg(
            revenue=('Sales', 'sum'),
            locations=('ShipToName', 'nunique'),
            orders=('CustId', 'count')
        ).reset_index()
        
        logger.info(f"[CUSTOMER-LOCATIONS] State aggregation: {len(state_agg)} states with data")
        
        return JSONResponse(content=safe_json_serializable({
            "locations": combined.to_dict('records'),
            "state_summary": state_agg.to_dict('records')
        }))
    except Exception as e:
        logger.error(f"[CUSTOMER-LOCATIONS] Error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/sales/data")
async def get_sales_data(df: pd.DataFrame = Depends(get_sales_data_dependency)):
    if df.empty:
        logger.warning("[RAW DATA] No data found - empty DataFrame")
        return []
    
    # POSTRUN CRITICAL: Enhanced logging for CSV export endpoint
    logger.info(f"[POSTRUN-CSV] Processing {len(df)} rows for CSV export")
    logger.info(f"[POSTRUN-CSV] DataFrame columns: {list(df.columns)}")
    logger.info(f"[POSTRUN-CSV] PostRun in DataFrame: {'PostRun' in df.columns}")
    
    # CRITICAL: Verify PostRun before processing
    if 'PostRun' not in df.columns:
        logger.error(f"[POSTRUN-CSV] CRITICAL ERROR: PostRun column missing from DataFrame for CSV export!")
        logger.error(f"[POSTRUN-CSV] Available columns: {list(df.columns)}")
        raise HTTPException(status_code=500, detail="PostRun field missing from data - cannot generate CSV")
    
    # Enhanced PostRun validation
    if 'PostRun' in df.columns:
        postrun_stats = {
            'sample_values': df['PostRun'].head(5).tolist(),
            'unique_count': df['PostRun'].nunique(),
            'null_count': df['PostRun'].isnull().sum(),
            'total_rows': len(df),
            'non_null_count': df['PostRun'].notna().sum()
        }
        logger.info(f"[POSTRUN-CSV] PostRun validation: {postrun_stats}")
        
        if postrun_stats['null_count'] > 0:
            logger.warning(f"[POSTRUN-CSV] Found {postrun_stats['null_count']} null PostRun values!")
    
    # Note: CompositeId removed from query structure for simplification
    
    # Convert to records (list of dictionaries)
    records = df.to_dict('records')
    
    # POSTRUN TRACKING: Verify records contain PostRun
    if records:
        sample_record = records[0]
        logger.info(f"[POSTRUN-CSV] Sample record keys: {list(sample_record.keys())}")
        logger.info(f"[POSTRUN-CSV] PostRun in sample record: {'PostRun' in sample_record}")
        if 'PostRun' in sample_record:
            logger.info(f"[POSTRUN-CSV] Sample PostRun value: {sample_record['PostRun']}")
        # Note: CompositeId removed from simplified query structure
    
    # Clean the records to ensure JSON serialization while preserving PostRun
    cleaned_records = [safe_json_serializable(record) for record in records]
    
    # FINAL POSTRUN VERIFICATION: Check cleaned records
    if cleaned_records:
        cleaned_sample = cleaned_records[0]
        logger.info(f"[POSTRUN-CSV] Cleaned sample record keys: {list(cleaned_sample.keys())}")
        logger.info(f"[POSTRUN-CSV] PostRun preserved in cleaned: {'PostRun' in cleaned_sample}")
        if 'PostRun' in cleaned_sample:
            logger.info(f"[POSTRUN-CSV] Cleaned PostRun value: {cleaned_sample['PostRun']}")
        else:
            logger.error(f"[POSTRUN-CSV] CRITICAL: PostRun LOST during JSON cleaning!")
        
        # Count PostRun preservation
        postrun_preserved_count = sum(1 for record in cleaned_records if 'PostRun' in record and pd.notna(record.get('PostRun')))
        logger.info(f"[POSTRUN-CSV] Records with PostRun preserved: {postrun_preserved_count}/{len(cleaned_records)}")
    
    logger.info(f"[POSTRUN-CSV] Returning {len(cleaned_records)} records for CSV export")
    return JSONResponse(content=cleaned_records)

# ==============================================================================
# INTERCOMPANY ENDPOINTS
# ==============================================================================

@app.get("/api/sales/intercompany/metrics")
async def get_intercompany_metrics(df: pd.DataFrame = Depends(get_basic_data_dependency)):
    """Get metrics for intercompany sales only."""
    try:
        if df.empty:
            logger.warning("[INTERCOMPANY] No data found for intercompany metrics")
            return get_empty_metrics_response()
        
        # Filter to intercompany sales only
        if 'IsIntercompany' not in df.columns:
            logger.error("[INTERCOMPANY] IsIntercompany column missing from data")
            return get_empty_metrics_response()
        
        ic_df = df[df['IsIntercompany'] == True]
        
        if ic_df.empty:
            logger.info("[INTERCOMPANY] No intercompany sales found")
            return get_empty_metrics_response()
        
        total_revenue = ic_df['Sales'].sum()
        total_cost = ic_df['CostExt'].sum()
        gross_margin = total_revenue - total_cost
        
        metrics = {
            "totalRevenue": safe_numeric_value(total_revenue),
            "totalCost": safe_numeric_value(total_cost),
            "grossMargin": safe_numeric_value(gross_margin),
            "marginPercentage": safe_division(gross_margin, total_revenue) * 100,
            "totalOrders": int(ic_df['TransID'].nunique()),
            "totalCustomers": int(ic_df['CustName'].nunique()),
            "averageOrderValue": safe_division(total_revenue, ic_df['TransID'].nunique()),
            "totalTransactions": len(ic_df)
        }
        
        logger.info(f"[INTERCOMPANY] Metrics calculated for {len(ic_df)} intercompany transactions")
        return safe_json_serializable(metrics)
        
    except Exception as e:
        logger.error(f"[ERROR] Exception in get_intercompany_metrics: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.get("/api/sales/intercompany/breakdown")
async def get_intercompany_breakdown(df: pd.DataFrame = Depends(get_basic_data_dependency)):
    """Get detailed breakdown of intercompany sales by company."""
    try:
        if df.empty or 'IsIntercompany' not in df.columns:
            return []
        
        ic_df = df[df['IsIntercompany'] == True]
        
        if ic_df.empty:
            return []
        
        breakdown = ic_df.groupby(['Company', 'CustId', 'CustName']).agg(
            totalRevenue=('Sales', 'sum'),
            totalCost=('CostExt', 'sum'),
            totalOrders=('TransID', 'nunique'),
            totalTransactions=('TransID', 'count')
        ).reset_index()
        
        breakdown['grossMargin'] = breakdown['totalRevenue'] - breakdown['totalCost']
        breakdown['marginPercentage'] = (breakdown['grossMargin'] / breakdown['totalRevenue']).replace([np.inf, -np.inf], 0).fillna(0) * 100
        
        result = breakdown.to_dict('records')
        logger.info(f"[INTERCOMPANY] Breakdown calculated for {len(breakdown)} company combinations")
        return safe_json_serializable(result)
        
    except Exception as e:
        logger.error(f"[ERROR] Exception in get_intercompany_breakdown: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.get("/api/sales/external/metrics")
async def get_external_metrics(params: CommonQueryParams = Depends(validate_params)):
    """Get metrics for external (non-intercompany) sales only."""
    try:
        # Force include_intercompany to False to get external sales only
        params.include_intercompany = False
        df = await get_basic_data_dependency(params)
        
        if df.empty:
            logger.warning("[EXTERNAL] No external sales data found")
            return get_empty_metrics_response()
        
        total_revenue = df['Sales'].sum()
        total_cost = df['CostExt'].sum()
        gross_margin = total_revenue - total_cost
        
        metrics = {
            "totalRevenue": safe_numeric_value(total_revenue),
            "totalCost": safe_numeric_value(total_cost),
            "grossMargin": safe_numeric_value(gross_margin),
            "marginPercentage": safe_division(gross_margin, total_revenue) * 100,
            "totalOrders": int(df['TransID'].nunique()),
            "totalCustomers": int(df['CustName'].nunique()),
            "averageOrderValue": safe_division(total_revenue, df['TransID'].nunique()),
            "totalTransactions": len(df)
        }
        
        logger.info(f"[EXTERNAL] Metrics calculated for {len(df)} external transactions")
        return safe_json_serializable(metrics)
        
    except Exception as e:
        logger.error(f"[ERROR] Exception in get_external_metrics: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

# ==============================================================================
# BACK ORDERS ENDPOINT
# ==============================================================================

@app.get("/api/sales/backorders")
async def get_backorders(
    company: Optional[str] = Query("PAS", description="Company filter"),
    rep_id: Optional[str] = Query(None, description="Filter by sales rep ID")
):
    """
    Get outstanding back orders from AR History Detail.
    
    A backorder is outstanding if:
    1. QtyBackordSell > 0 on a TransID + EntryNum combo
    2. No subsequent record exists where QtyShipSell cleared the backorder
    """
    try:
        start_time = time.time()
        logger.info(f"[BACKORDERS] Starting backorders query for company={company}, rep_id={rep_id}")
        
        # Determine target databases
        if company == 'PAS':
            target_engines = {'PCH': engines['PCH'], 'CHA': engines['CHA']}
        elif company in engines:
            target_engines = {company: engines[company]}
        else:
            target_engines = engines
        
        all_data = []
        
        for db_name, engine in target_engines.items():
            try:
                # Query backorder records using window functions to get latest record per line
                # This ensures we see "resolution" rows where QtyBackordSell = 0 (fulfilled)
                # PartType = 3 is freight, exclude those
                # Query backorder records using window functions to get latest record per line
                # Join to tblArHistHeader and tblArCust to get customer name
                # PartType = 3 is freight, exclude those
                query = """
                    WITH ranked AS (
                        SELECT 
                            d.PostRun,
                            d.TransID,
                            d.EntryNum,
                            d.PartId,
                            d.[Desc] AS ItemDesc,
                            c.CustName,
                            d.PartType,
                            d.QtyOrdSell,
                            d.UnitsSell,
                            d.QtyShipSell,
                            d.QtyBackordSell,
                            d.UnitPriceSell,
                            d.UnitCostSell,
                            d.ActShipDate,
                            d.Rep1Id,
                            s.Name AS RepName,
                            CAST(h.VoidYn AS INT) AS VoidYn,
                            ROW_NUMBER() OVER (
                                PARTITION BY d.TransID, d.EntryNum
                                ORDER BY d.PostRun DESC
                            ) AS rn,
                            MAX(CASE WHEN d.QtyBackordSell > 0 THEN 1 ELSE 0 END) OVER (
                                PARTITION BY d.TransID, d.EntryNum
                            ) AS had_backorder
                        FROM tblArHistDetail d WITH (NOLOCK)
                        LEFT JOIN tblArSalesRep s WITH (NOLOCK) ON d.Rep1Id = s.SalesRepID
                        INNER JOIN tblArHistHeader h WITH (NOLOCK) ON d.TransID = h.TransId
                        LEFT JOIN tblArCust c WITH (NOLOCK) ON h.CustId = c.CustId
                        WHERE (d.PartType IS NULL OR d.PartType != 3)
                          AND COALESCE(CAST(h.VoidYn AS INT), 0) = 0
                """
                
                # Add rep filter if provided
                params = {}
                if rep_id:
                    query += " AND d.Rep1Id = :rep_id"
                    params['rep_id'] = rep_id
                
                query += """
                    )
                    SELECT 
                        PostRun, TransID, EntryNum, PartId, ItemDesc, CustName, PartType,
                        QtyOrdSell, UnitsSell, QtyShipSell, QtyBackordSell,
                        UnitPriceSell, UnitCostSell, ActShipDate, Rep1Id, RepName, VoidYn
                    FROM ranked
                    WHERE rn = 1
                      AND had_backorder = 1
                      AND QtyBackordSell > 0
                    ORDER BY PostRun DESC, TransID, EntryNum
                """
                
                df = pd.read_sql_query(text(query), engine, params=params if params else None)
                df['Company'] = db_name
                logger.info(f"[BACKORDERS] {db_name}: Retrieved {len(df)} outstanding backorder records")
                all_data.append(df)
                
            except Exception as db_error:
                logger.error(f"[BACKORDERS] Error querying {db_name}: {str(db_error)}")
                continue
        
        if not all_data:
            logger.warning(f"[BACKORDERS] No backorder data retrieved from any database")
            return []
        
        # Combine all data - SQL already filtered to only outstanding backorders
        combined = pd.concat(all_data, ignore_index=True)
        logger.info(f"[BACKORDERS] Combined total: {len(combined)} outstanding backorder records")
        
        # Calculate backorder value
        combined['BackorderValue'] = combined['QtyBackordSell'] * combined['UnitPriceSell']
        
        # Format PostRun for display (it's already a string like YYYYMMDDHHMMSS)
        combined['PostRun'] = pd.to_datetime(combined['PostRun'], format='%Y%m%d%H%M%S', errors='coerce')
        combined['PostRun'] = combined['PostRun'].dt.strftime('%Y-%m-%d').fillna('')
        
        # Fill NaN values
        combined = combined.fillna({
            'ItemDesc': '',
            'CustName': '',
            'RepName': 'Unknown',
            'UnitsSell': '',
            'ActShipDate': ''
        })
        
        # Convert numeric columns to proper types
        numeric_cols = ['QtyOrdSell', 'QtyShipSell', 'QtyBackordSell', 'UnitPriceSell', 'UnitCostSell', 'BackorderValue']
        for col in numeric_cols:
            if col in combined.columns:
                combined[col] = pd.to_numeric(combined[col], errors='coerce').fillna(0)
        
        combined['EntryNum'] = combined['EntryNum'].astype(int)
        
        elapsed = time.time() - start_time
        logger.info(f"[BACKORDERS] Completed in {elapsed:.2f}s, returning {len(combined)} outstanding backorders")
        
        return JSONResponse(content=safe_json_serializable(combined.to_dict('records')))
        
    except Exception as e:
        logger.error(f"[BACKORDERS] Error: {str(e)}")
        logger.error(traceback.format_exc())
        raise HTTPException(status_code=500, detail=str(e))

# ==============================================================================
# FINANCIAL/GL DATA ENDPOINTS
# ==============================================================================

def execute_gl_query(year: Optional[int] = None, period: Optional[int] = None, company: Optional[str] = None) -> pd.DataFrame:
    """
    Execute the GL journal query with year/period filtering.
    This directly implements the provided SQL query for GL data.
    """
    try:
        logger.info(f"[GL-DEBUG] EXECUTE_GL_QUERY called with params: year={year}, period={period}, company={company}")
        
        # Validate and set default parameters
        if year is None:
            year = datetime.now().year
            logger.info(f"[GL-VALIDATION] No year provided, defaulting to {year}")
            
        # For GL queries, we need current year and previous year data
        previous_year = year - 1
        logger.info(f"[GL-VALIDATION] Query will include years: {year} and {previous_year}")

        # DEFENSIVE NORMALIZATION - Make company parameter robust
        if company is not None and company != '':
            original_company = company
            company = company.strip().upper() if isinstance(company, str) else str(company).strip().upper()
            if original_company != company:
                logger.info(f"[GL-NORMALIZED] Company parameter: '{original_company}' -> '{company}'")

        # Determine which databases to query based on company
        if company == 'PAS':
            target_engines = {'PCH': engines['PCH'], 'CHA': engines['CHA']}
            logger.info("[GL-BUSINESS] PAS selected - will query both PCH and CHA databases")
        elif company is None or company == 'ALL':
            target_engines = engines
            logger.info(f"[GL-BUSINESS] No company filter - will query all databases: {list(engines.keys())}")
        elif company in engines:
            target_engines = {company: engines[company]}
            logger.info(f"[GL-BUSINESS] {company} selected - will query {company} database only")
        else:
            logger.error(f"[GL-ERROR] Invalid company specified: {company}")
            raise ValueError(f"Invalid company specified: {company}")

        dfs = []
        for db_name, engine in target_engines.items():
            try:
                logger.info(f"[GL-DEBUG] QUERYING GL DATABASE: {db_name}")
                
                # Build the SQL query - this is the exact query provided by the user
                sql_query = """
                SELECT
                    j.CompId,
                    j.AcctId,
                    h.[Desc] AS AcctName,
                    j.Period,
                    j.Year,
                    SUM(j.DebitAmt) AS SumOfDebitAmt,
                    SUM(j.CreditAmt) AS SumOfCreditAmt,
                    SUM(j.DebitAmt - j.CreditAmt) AS Amount,
                    c.[Desc] AS AcctClass,
                    t.[Desc] AS AcctType,
                    t.AcctTypeId
                FROM ((tblGlJrnl j
                LEFT JOIN tblGlAcctHdr h ON j.AcctId = h.AcctId)
                LEFT JOIN tblGlAcctType t ON h.AcctTypeId = t.AcctTypeId)
                LEFT JOIN tblGlAcctClass c ON t.AcctClassId = c.AcctClassId
                WHERE (j.Year = :year OR j.Year = :previous_year)
                """
                
                # For TTM reports, we need ALL periods from both years
                # The frontend's generate12MonthPeriod() handles correct period selection
                params = {'year': year, 'previous_year': previous_year}
                # Period filter removed - frontend filters appropriately for TTM calculations
                
                sql_query += " GROUP BY j.CompId, j.AcctId, h.[Desc], j.Period, j.Year, c.[Desc], t.[Desc], t.AcctTypeId ORDER BY AcctId, Year, Period"
                
                logger.info(f"[GL-SQL] Executing query with params: {params}")
                
                # Execute query with retry logic
                max_retries = 3
                for attempt in range(max_retries):
                    try:
                        df = pd.read_sql_query(text(sql_query), engine, params=params)
                        break
                    except Exception as e:
                        if attempt == max_retries - 1:
                            raise
                        logger.warning(f"[GL-RETRY] Attempt {attempt + 1} failed for {db_name}: {str(e)}")
                        time.sleep(1.0 * (attempt + 1))
                
                if df.empty:
                    logger.warning(f"[GL-WARNING] No GL data returned from {db_name}")
                    continue
                
                # Add Entity column to identify the source database
                df['Entity'] = db_name
                
                logger.info(f"[GL-SUCCESS] Retrieved {len(df)} GL records from {db_name}")
                logger.info(f"[GL-DEBUG] Sample columns: {list(df.columns)}")
                
                # Log some sample data for validation
                if not df.empty:
                    logger.info(f"[GL-SAMPLE] First few records from {db_name}:")
                    logger.info(f"[GL-SAMPLE] Unique accounts: {df['AcctId'].nunique()}")
                    logger.info(f"[GL-SAMPLE] Year range: {df['Year'].min()} to {df['Year'].max()}")
                    logger.info(f"[GL-SAMPLE] Period range: {df['Period'].min()} to {df['Period'].max()}")
                
                dfs.append(df)
                
            except Exception as e:
                logger.error(f"[GL-ERROR] Database query failed for {db_name}: {str(e)}")
                # Continue with other databases instead of failing completely
                continue
        
        if not dfs:
            logger.error("[GL-ERROR] No data retrieved from any database")
            return pd.DataFrame()
        
        # Combine all dataframes
        combined_df = pd.concat(dfs, ignore_index=True)
        logger.info(f"[GL-SUCCESS] Combined GL data: {len(combined_df)} total records")
        logger.info(f"[GL-VALIDATION] Final data validation:")
        logger.info(f"  - Entities: {combined_df['Entity'].unique().tolist()}")
        logger.info(f"  - Years: {sorted(combined_df['Year'].unique().tolist())}")
        logger.info(f"  - Periods: {sorted(combined_df['Period'].unique().tolist())}")
        
        return combined_df
        
    except Exception as e:
        logger.error(f"[GL-ERROR] GL query execution failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"GL query failed: {str(e)}")

@app.get("/api/financials/gl-data")
async def get_gl_data(
    year: Optional[int] = Query(None, description="Fiscal year"),
    period: Optional[int] = Query(None, description="Fiscal period (1-12)"),
    company: Optional[str] = Query(None, description="Company filter (PCH, CHA, CLE, PAS, or ALL)")
):
    """
    Get raw GL journal data with optional filtering.
    Returns the direct results from the GL query.
    """
    try:
        logger.info(f"[GL-API] /financials/gl-data called with year={year}, period={period}, company={company}")
        
        df = execute_gl_query(year=year, period=period, company=company)
        
        if df.empty:
            logger.warning("[GL-API] No GL data found")
            return []
        
        # Convert to records and clean for JSON
        records = df.to_dict('records')
        clean_records = [safe_json_serializable(record) for record in records]
        
        logger.info(f"[GL-API] Returning {len(clean_records)} GL records")
        return clean_records
        
    except Exception as e:
        logger.error(f"[GL-API] Exception in /financials/gl-data: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to retrieve GL data: {str(e)}")

@app.get("/api/financials/statements")
async def get_financial_statements(
    year: Optional[int] = Query(None, description="Fiscal year"),
    ending_month: Optional[int] = Query(None, description="Ending month for 12-month rolling period"),
    company: Optional[str] = Query(None, description="Company filter (PCH, CHA, CLE, PAS, or ALL)")
):
    """
    Get processed financial statements in the same format as the static JSON files.
    Returns income statements for each company.
    """
    try:
        logger.info(f"[FINANCIAL-API] /financials/statements called with year={year}, ending_month={ending_month}, company={company}")
        
        # Get raw GL data
        df = execute_gl_query(year=year, period=ending_month, company=company)
        
        if df.empty:
            logger.warning("[FINANCIAL-API] No GL data found for statements")
            return {}
        
        # Convert DataFrame to the format expected by IncomeStatementProcessor2
        gl_data = []
        for _, row in df.iterrows():
            gl_entry = {
                'Entity': row['Entity'],
                'AcctId': row['AcctId'],
                'AcctName': row['AcctName'],
                'Period': int(row['Period']),
                'Year': int(row['Year']),
                'DebitAmt': float(row['SumOfDebitAmt'] or 0),
                'CreditAmt': float(row['SumOfCreditAmt'] or 0),
                'Amount': float(row['Amount'] or 0),
                'AcctClass': row['AcctClass'] or '',
                'AcctType': row['AcctType'] or '',
                'AcctTypeId': int(row['AcctTypeId'] or 0)
            }
            gl_data.append(gl_entry)
        
        logger.info(f"[FINANCIAL-API] Converted {len(gl_data)} GL records for processing")
        
        # Use the same processor logic as the static version
        # Import the processor class dynamically to avoid circular imports
        import sys
        import os
        sys.path.append(os.path.join(os.path.dirname(__file__), '..', 'src', 'utils'))
        
        # Return raw GL data for frontend processing
        # The frontend IncomeStatementProcessor2 will handle the actual income statement generation
        logger.info(f"[FINANCIAL-API] Returning raw GL data with {len(gl_data)} entries for frontend processing")
        return safe_json_serializable(gl_data)
        
        logger.info(f"[FINANCIAL-API] Returning raw GL data with {len(gl_data)} entries for frontend processing")
        return safe_json_serializable(result)
        
    except Exception as e:
        logger.error(f"[FINANCIAL-API] Exception in /financials/statements: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to generate financial statements: {str(e)}")

@app.get("/api/financials/statements-aggregated")
async def get_aggregated_financial_statements(
    year: int = Query(..., description="Fiscal year"),
    ending_month: int = Query(..., description="Ending month for 12-month rolling period"),
    company: str = Query(..., description="Company filter (PCH, CHA, CLE, TRA, or PAS)"),
    statement_type: str = Query("income", description="Statement type: income or income_detail")
):
    """
    Get aggregated and processed financial statements ready for display.
    Returns pre-processed data structure with monthly and YTD values.
    This endpoint performs backend aggregation to optimize frontend performance.
    """
    try:
        logger.info(f"[FINANCIAL-AGGREGATED] Processing {statement_type} for company={company}, year={year}, ending_month={ending_month}")
        start_time = time.time()
        
        # Fetch raw GL data
        gl_df = execute_gl_query(year=year, period=ending_month, company=company)
        
        if gl_df.empty:
            logger.warning(f"[FINANCIAL-AGGREGATED] No GL data found for {company}")
            return {"error": "No data available", "company": company}
        
        logger.info(f"[FINANCIAL-AGGREGATED] Fetched {len(gl_df)} GL records in {time.time() - start_time:.2f}s")
        
        # Generate month keys for 12-month rolling period
        month_names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
        periods = []
        for i in range(11, -1, -1):
            target_month = ending_month - i
            target_year = year
            if target_month <= 0:
                target_month += 12
                target_year -= 1
            month_key = f"{month_names[target_month - 1]}-{str(target_year)[-2:]}"
            periods.append({"year": target_year, "period": target_month, "key": month_key})
        
        # Aggregate data by account category and period
        aggregated = {}
        
        for _, entry in gl_df.iterrows():
            entity = entry['Entity']
            acct_type = entry.get('AcctType', '')
            period = entry['Period']
            entry_year = entry['Year']
            amount = safe_numeric_value(entry['Amount'])
            
            # Find matching period key
            month_key = None
            for p in periods:
                if p['year'] == entry_year and p['period'] == period:
                    month_key = p['key']
                    break
            
            if not month_key:
                continue
            
            # Map to statement categories
            category = map_gl_account_to_category(acct_type, entity)
            if not category:
                continue
            
            if category not in aggregated:
                aggregated[category] = {}
            
            if month_key not in aggregated[category]:
                aggregated[category][month_key] = 0
            
            # Handle credit/debit logic
            if 'Sales' in category:
                aggregated[category][month_key] += -amount if amount < 0 else -amount
            elif 'Cost Of Goods' in category or 'Expenses' in category:
                aggregated[category][month_key] += amount
            else:
                aggregated[category][month_key] += amount
        
        # Calculate YTD values
        ytd_current = {}
        ytd_prior = {}
        
        for category, monthly_data in aggregated.items():
            ytd_current[category] = 0
            ytd_prior[category] = 0
            
            for p in periods:
                if p['year'] == year and p['period'] <= ending_month:
                    ytd_current[category] += monthly_data.get(p['key'], 0)
                elif p['year'] == year - 1 and p['period'] <= ending_month:
                    ytd_prior[category] += monthly_data.get(p['key'], 0)
        
        # Build response structure
        response = {
            "company": company,
            "year": year,
            "ending_month": ending_month,
            "statement_type": statement_type,
            "periods": [p['key'] for p in periods],
            "aggregated_data": aggregated,
            "ytd_current": ytd_current,
            "ytd_prior": ytd_prior
        }
        
        elapsed = time.time() - start_time
        logger.info(f"[FINANCIAL-AGGREGATED] Completed aggregation in {elapsed:.2f}s")
        logger.info(f"[FINANCIAL-AGGREGATED] Returning {len(aggregated)} account categories")
        
        return safe_json_serializable(response)
        
    except Exception as e:
        logger.error(f"[FINANCIAL-AGGREGATED] Exception: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to aggregate financial statements: {str(e)}")

def map_gl_account_to_category(acct_type: str, entity: str) -> Optional[str]:
    """Map GL account type to financial statement category"""
    acct_lower = acct_type.lower()
    
    # Sales categories
    if 'sales third party' in acct_lower:
        return 'Sales Third Party'
    if 'sales intercompany' in acct_lower:
        return 'Sales Intercompany'
    
    # COGS categories
    if 'cost of goods sold third party' in acct_lower:
        return 'Cost Of Goods Sold Third Party'
    if 'cost of goods sold intercompany' in acct_lower:
        return 'Cost Of Goods Sold Intercompany'
    
    # Expense categories (entity-specific naming)
    if entity == 'CHA':
        if 'personnel' in acct_lower and 'sales' in acct_lower:
            return 'Expenses Sales Personnel'
        if 'benefits' in acct_lower and 'sales' in acct_lower:
            return 'Expenses Sales Benefits'
    else:
        if 'personnel' in acct_lower and 'sales' in acct_lower:
            return 'Expenses Personnel Sales'
        if 'personnel' in acct_lower and 'benefits' in acct_lower:
            return 'Expenses Personnel Benefits'
    
    # Other expense categories
    if 'transportation' in acct_lower:
        return 'Transportation'
    if 'occupancy' in acct_lower:
        return 'Occupancy'
    if 'administration' in acct_lower:
        return 'Administration'
    
    return None

@app.get("/api/financials/available-years")
async def get_available_years():
    """
    Get available years from GL data across all companies.
    Queries ALL distinct years from 2020+ instead of just current/previous year.
    """
    try:
        logger.info("[FINANCIAL-API] /financials/available-years called")
        
        # Query all companies to get ALL available years (not just current + previous)
        all_years = set()
        
        for db_name, engine in engines.items():
            try:
                # Simple query to get distinct years from GL journal
                sql_query = """
                SELECT DISTINCT Year
                FROM tblGlJrnl
                WHERE Year >= 2020
                ORDER BY Year DESC
                """
                
                with engine.connect() as conn:
                    result = conn.execute(text(sql_query))
                    years = [row[0] for row in result.fetchall()]
                    all_years.update(years)
                    logger.info(f"[FINANCIAL-API] Years from {db_name}: {years}")
                    
            except Exception as e:
                logger.error(f"[FINANCIAL-API] Error querying {db_name} for years: {str(e)}")
                continue
        
        if not all_years:
            logger.warning("[FINANCIAL-API] No GL data found for years")
            # Fallback to sensible defaults
            current_year = datetime.now().year
            return {"years": [current_year, current_year - 1, current_year - 2, current_year - 3]}
        
        # Sort descending (newest first)
        years = sorted(list(all_years), reverse=True)
        
        logger.info(f"[FINANCIAL-API] Available years: {years}")
        return {"years": years}
        
    except Exception as e:
        logger.error(f"[FINANCIAL-API] Exception in /financials/available-years: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to retrieve available years: {str(e)}")

def execute_balance_sheet_query(year: Optional[int] = None, company: Optional[str] = None) -> pd.DataFrame:
    """
    Execute the Balance Sheet query using tblGlAcctDtl with YTD running balances.
    Enhanced with comprehensive debugging to identify account mapping issues.
    """
    try:
        logger.info(f"[BS-DEBUG] EXECUTE_BALANCE_SHEET_QUERY called with params: year={year}, company={company}")
        
        # Validate and set default parameters
        if year is None:
            year = datetime.now().year
            logger.info(f"[BS-VALIDATION] No year provided, defaulting to {year}")

        # DEFENSIVE NORMALIZATION - Make company parameter robust
        if company is not None and company != '':
            original_company = company
            company = company.strip().upper() if isinstance(company, str) else str(company).strip().upper()
            if original_company != company:
                logger.info(f"[BS-NORMALIZED] Company parameter: '{original_company}' -> '{company}'")

        # Determine which databases to query based on company
        if company == 'PAS':
            target_engines = {'PCH': engines['PCH'], 'CHA': engines['CHA']}
            logger.info("[BS-BUSINESS] PAS selected - will query both PCH and CHA databases")
        elif company is None or company == 'ALL':
            target_engines = engines
            logger.info(f"[BS-BUSINESS] No company filter - will query all databases: {list(engines.keys())}")
        elif company in engines:
            target_engines = {company: engines[company]}
            logger.info(f"[BS-BUSINESS] {company} selected - will query {company} database only")
        else:
            logger.error(f"[BS-ERROR] Invalid company specified: {company}")
            raise ValueError(f"Invalid company specified: {company}")

        dfs = []
        for db_name, engine in target_engines.items():
            try:
                logger.info(f"[BS-DEBUG] QUERYING BALANCE SHEET DATABASE: {db_name}")
                
                # STEP 1: First check what account classes actually exist in the database
                debug_query = """
                SELECT DISTINCT c.[Desc] AS AcctClass, COUNT(*) as RecordCount
                FROM (((tblGlAcctDtl AS T1
                    LEFT JOIN tblGlAcctHdr h ON T1.AcctId = h.AcctId)
                    LEFT JOIN tblGlAcctType t ON h.AcctTypeId = t.AcctTypeId)
                    LEFT JOIN tblGlAcctClass c ON t.AcctClassId = c.AcctClassId)
                WHERE T1.Year = :year
                GROUP BY c.[Desc]
                ORDER BY c.[Desc]
                """
                
                debug_df = pd.read_sql_query(text(debug_query), engine, params={'year': year})
                logger.info(f"[BS-DEBUG] {db_name} - Available Account Classes: {debug_df.to_dict('records')}")
                
                # STEP 2: Check account types within each class
                acct_type_query = """
                SELECT c.[Desc] AS AcctClass, t.[Desc] AS AcctType, COUNT(*) as AccountCount, SUM(T1.Actual) as TotalAmount
                FROM (((tblGlAcctDtl AS T1
                    LEFT JOIN tblGlAcctHdr h ON T1.AcctId = h.AcctId)
                    LEFT JOIN tblGlAcctType t ON h.AcctTypeId = t.AcctTypeId)
                    LEFT JOIN tblGlAcctClass c ON t.AcctClassId = c.AcctClassId)
                WHERE T1.Year = :year AND T1.Period = 12
                GROUP BY c.[Desc], t.[Desc]
                ORDER BY c.[Desc], t.[Desc]
                """
                
                acct_type_df = pd.read_sql_query(text(acct_type_query), engine, params={'year': year})
                logger.info(f"[BS-DEBUG] {db_name} - Account Types by Class:")
                for _, row in acct_type_df.iterrows():
                    logger.info(f"  {row['AcctClass']} -> {row['AcctType']}: {row['AccountCount']} accounts, ${row['TotalAmount']:,.2f}")
                
                # STEP 3: Main Balance Sheet query - Period scaffold to ensure all periods 0-12 are represented
                sql_query = """
                SELECT
                    :db_name as Entity,
                    S.AcctId,
                    S.AcctName,
                    S.AcctType,
                    S.AcctClass,
                    S.Year,
                    S.Period,
                    ISNULL(T1.Actual, 0) AS MonthlyActivity,
                    (
                        SELECT SUM(ISNULL(T2.Actual, 0))
                        FROM tblGlAcctDtl AS T2
                        WHERE T2.AcctId = S.AcctId
                          AND T2.Year = S.Year
                          AND T2.Period <= S.Period
                    ) AS PeriodBalance
                FROM (
                    SELECT
                        Hdr.AcctId,
                        Hdr.[Desc] AS AcctName,
                        Hdr.TypeDesc AS AcctType,
                        Hdr.ClassDesc AS AcctClass,
                        :year AS Year,
                        P.Period
                    FROM (
                        SELECT 0 AS Period UNION ALL SELECT 1 UNION ALL SELECT 2 
                        UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5 
                        UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8 
                        UNION ALL SELECT 9 UNION ALL SELECT 10 UNION ALL SELECT 11 
                        UNION ALL SELECT 12
                    ) AS P
                    CROSS JOIN (
                        SELECT h.AcctId, h.[Desc] AS [Desc], t.[Desc] AS TypeDesc, c.[Desc] AS ClassDesc
                        FROM tblGlAcctHdr h
                        INNER JOIN tblGlAcctType t ON h.AcctTypeId = t.AcctTypeId
                        INNER JOIN tblGlAcctClass c ON t.AcctClassId = c.AcctClassId
                        WHERE h.AcctId NOT LIKE '299%'  -- Exclude intercompany accounts
                    ) AS Hdr
                ) AS S
                LEFT JOIN tblGlAcctDtl AS T1 
                    ON (S.AcctId = T1.AcctId)
                    AND (S.Year = T1.Year)
                    AND (S.Period = T1.Period)
                ORDER BY S.AcctClass, S.AcctId, S.Year, S.Period
                """
                
                params = {'db_name': db_name, 'year': year}
                
                logger.info(f"[BS-SQL] Executing Balance Sheet query with params: {params}")
                logger.info(f"[BS-SQL] Query includes ALL account classes for debugging")
                
                # Execute query with retry logic
                max_retries = 3
                for attempt in range(max_retries):
                    try:
                        df = pd.read_sql_query(text(sql_query), engine, params=params)
                        break
                    except Exception as e:
                        if attempt == max_retries - 1:
                            raise
                        logger.warning(f"[BS-RETRY] Attempt {attempt + 1} failed for {db_name}: {str(e)}")
                        time.sleep(1.0 * (attempt + 1))
                
                if df.empty:
                    logger.warning(f"[BS-WARNING] No Balance Sheet data returned from {db_name}")
                    continue
                
                logger.info(f"[BS-SUCCESS] Retrieved {len(df)} Balance Sheet records from {db_name}")
                logger.info(f"[BS-DEBUG] Sample columns: {list(df.columns)}")
                
                # Log some sample data for validation
                if not df.empty:
                    logger.info(f"[BS-SAMPLE] Unique accounts from {db_name}: {df['AcctId'].nunique()}")
                    logger.info(f"[BS-SAMPLE] Account types: {df['AcctType'].unique()[:5].tolist()}")
                    logger.info(f"[BS-SAMPLE] Period range: {df['Period'].min()} to {df['Period'].max()}")
                
                dfs.append(df)
                
            except Exception as e:
                logger.error(f"[BS-ERROR] Database query failed for {db_name}: {str(e)}")
                # Continue with other databases instead of failing completely
                continue
        
        if not dfs:
            logger.error("[BS-ERROR] No data retrieved from any database")
            return pd.DataFrame()
        
        # Combine all dataframes
        combined_df = pd.concat(dfs, ignore_index=True)
        logger.info(f"[BS-SUCCESS] Combined Balance Sheet data: {len(combined_df)} total records")
        logger.info(f"[BS-VALIDATION] Final data validation:")
        logger.info(f"  - Entities: {combined_df['Entity'].unique().tolist()}")
        logger.info(f"  - Account Types: {combined_df['AcctType'].nunique()} unique types")
        logger.info(f"  - Account Classes: {combined_df['AcctClass'].unique().tolist()}")
        logger.info(f"  - Periods: {sorted(combined_df['Period'].unique().tolist())}")
        
        # CRITICAL DEBUGGING: Check for null Account Classes
        null_acct_class = combined_df['AcctClass'].isna().sum()
        logger.info(f"[BS-VALIDATION] Null Account Classes: {null_acct_class}")
        if null_acct_class > 0:
            logger.warning(f"[BS-WARNING] {null_acct_class} records have null Account Class - this will cause mapping issues")
            
        # Log sample data by Account Class
        if not combined_df.empty:
            class_summary = combined_df.groupby('AcctClass').agg({
                'PeriodBalance': 'sum',
                'AcctId': 'nunique'
            }).reset_index()
            logger.info(f"[BS-VALIDATION] Data by Account Class:")
            for _, row in class_summary.iterrows():
                logger.info(f"  {row['AcctClass']}: {row['AcctId']} accounts, ${row['PeriodBalance']:,.2f} total balance")
        
        return combined_df
        
    except Exception as e:
        logger.error(f"[BS-ERROR] Balance Sheet query execution failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Balance Sheet query failed: {str(e)}")

@app.get("/api/financials/balance-sheet")
async def get_balance_sheet_statements(
    year: Optional[int] = Query(None, description="Fiscal year"),
    company: Optional[str] = Query(None, description="Company filter (PCH, CHA, CLE, PAS, or ALL)")
):
    """
    Get processed Balance Sheet statements grouped by Account Type.
    Returns Balance Sheet data with running YTD balances.
    """
    try:
        logger.info(f"[BS-API] /financials/balance-sheet called with year={year}, company={company}")
        
        # Get raw Balance Sheet data
        df = execute_balance_sheet_query(year=year, company=company)
        
        if df.empty:
            logger.warning("[BS-API] No Balance Sheet data found")
            return {}
        
        # Convert DataFrame to the format expected by frontend
        bs_data = []
        for _, row in df.iterrows():
            bs_entry = {
                'Entity': row['Entity'],
                'AcctId': row['AcctId'],
                'AcctName': row['AcctName'],
                'AcctType': row['AcctType'],
                'AcctClass': row['AcctClass'],  # CRITICAL: Added missing AcctClass field
                'Period': int(row['Period']),
                'Year': int(row['Year']),
                'MonthlyActivity': float(row['MonthlyActivity'] or 0),
                'MonthlyBalance': float(row['PeriodBalance'] or 0),
                'PeriodBalance': float(row['PeriodBalance'] or 0)
            }
            bs_data.append(bs_entry)
        
        logger.info(f"[BS-API] Converted {len(bs_data)} Balance Sheet records for processing")
        logger.info(f"[BS-API] Sample data structure: {bs_data[0] if bs_data else 'No data'}")
        logger.info(f"[BS-API] Unique Account Classes in result: {list(set(item['AcctClass'] for item in bs_data))}")
        logger.info(f"[BS-API] Returning Balance Sheet data with AcctClass field included")
        
        return safe_json_serializable(bs_data)
        
    except Exception as e:
        logger.error(f"[BS-API] Exception in /financials/balance-sheet: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to generate Balance Sheet: {str(e)}")

@app.get("/api/financials/trial-balance")
async def get_trial_balance(
    year: int = Query(..., description="Fiscal year"),
    month: int = Query(..., ge=1, le=12, description="Ending month"),
    company: Optional[str] = Query(None, description="Company code (PCH, CHA, CLE, TRA, PAS, or ALL)")
):
    """
    Get Trial Balance report showing account details with beginning balance,
    debits, credits, and ending balance for the specified period.
    """
    try:
        logger.info(f"[TB-API] /financials/trial-balance called with year={year}, month={month}, company={company}")
        
        # Handle PAS as consolidation of PCH and CHA
        if company == "PAS":
            logger.info("[TB-API] PAS entity requested - consolidating PCH and CHA")
            companies_to_query = ["PCH", "CHA"]
        elif company and company.upper() != "ALL":
            companies_to_query = [company.upper()]
        else:
            companies_to_query = list(engines.keys())
        
        all_trial_balance_data = []
        
        for comp in companies_to_query:
            engine = engines.get(comp)
            if not engine:
                logger.warning(f"[TB-API] No engine found for company: {comp}")
                continue
            
            try:
                # Query to get Trial Balance data
                # For January (month 1), beginning balance is Period 0
                # For other months, beginning balance is cumulative through prior period
                sql_query = """
                WITH AccountList AS (
                    -- Get all accounts that have any balance data in tblGlAcctDtl for the year
                    -- This includes accounts with Period 0 carry-forward but no current activity
                    SELECT DISTINCT
                        d.AcctId,
                        h.[Desc] AS AcctName,
                        t.[Desc] AS AcctType,
                        c.[Desc] AS AcctClass
                    FROM (((tblGlAcctDtl d
                    LEFT JOIN tblGlAcctHdr h ON d.AcctId = h.AcctId)
                    LEFT JOIN tblGlAcctType t ON h.AcctTypeId = t.AcctTypeId)
                    LEFT JOIN tblGlAcctClass c ON t.AcctClassId = c.AcctClassId)
                    WHERE d.Year = :year
                        AND d.Period <= :month
                        AND d.AcctId IS NOT NULL
                        AND c.[Desc] IS NOT NULL
                ),
                BeginningBalances AS (
                    -- Year Beginning: Period 0 only for BS accounts, $0 for P&L accounts
                    -- Balance Sheet accounts (Assets, Liabilities, Equity): Period 0 carry forward
                    -- P&L accounts (Revenue, Expenses): Start at $0 each year
                    SELECT
                        d.AcctId,
                        CASE
                            -- For Balance Sheet accounts: Period 0 only (year beginning)
                            WHEN c.[Desc] IN ('Assets', 'Liabilities', 'Equity') THEN
                                SUM(CASE WHEN d.Period = 0 THEN ISNULL(d.Actual, 0) ELSE 0 END)
                            -- For P&L accounts: Always $0 at year beginning
                            ELSE
                                0
                        END AS BeginningBalance
                    FROM (((tblGlAcctDtl d
                    LEFT JOIN tblGlAcctHdr h ON d.AcctId = h.AcctId)
                    LEFT JOIN tblGlAcctType t ON h.AcctTypeId = t.AcctTypeId)
                    LEFT JOIN tblGlAcctClass c ON t.AcctClassId = c.AcctClassId)
                    WHERE d.Year = :year
                        AND d.Period = 0
                    GROUP BY d.AcctId, c.[Desc]
                ),
                YTDActivity AS (
                    -- YTD: All activity from Period 1 through selected month
                    SELECT
                        j.AcctId,
                        SUM(j.DebitAmt) AS Debits,
                        SUM(j.CreditAmt) AS Credits,
                        SUM(j.DebitAmt - j.CreditAmt) AS NetActivity
                    FROM tblGlJrnl j
                    WHERE j.Year = :year
                        AND j.Period >= 1
                        AND j.Period <= :month
                    GROUP BY j.AcctId
                )
                SELECT
                    :entity AS Entity,
                    :year AS Year,
                    :month AS Period,
                    al.AcctId,
                    al.AcctName,
                    al.AcctType,
                    al.AcctClass,
                    ISNULL(bb.BeginningBalance, 0) AS BeginningBalance,
                    ISNULL(ytd.Debits, 0) AS Debits,
                    ISNULL(ytd.Credits, 0) AS Credits,
                    ISNULL(bb.BeginningBalance, 0) + ISNULL(ytd.NetActivity, 0) AS EndingBalance
                FROM AccountList al
                LEFT JOIN BeginningBalances bb ON al.AcctId = bb.AcctId
                LEFT JOIN YTDActivity ytd ON al.AcctId = ytd.AcctId
                WHERE al.AcctClass IS NOT NULL
                  AND (
                    ISNULL(bb.BeginningBalance, 0) <> 0
                    OR ISNULL(ytd.Debits, 0) <> 0
                    OR ISNULL(ytd.Credits, 0) <> 0
                    OR (ISNULL(bb.BeginningBalance, 0) + ISNULL(ytd.NetActivity, 0)) <> 0
                  )
                ORDER BY al.AcctClass, al.AcctType, al.AcctId
                """
                
                params = {
                    'year': year,
                    'month': month,
                    'entity': comp
                }
                
                logger.info(f"[TB-API] Executing Trial Balance query for {comp}")
                df = pd.read_sql_query(text(sql_query), engine, params=params)
                
                if df.empty:
                    logger.warning(f"[TB-API] No Trial Balance data returned from {comp}")
                    continue
                
                logger.info(f"[TB-API] Retrieved {len(df)} Trial Balance records from {comp}")
                
                # Convert to list of dictionaries
                for _, row in df.iterrows():
                    all_trial_balance_data.append({
                        'Entity': row['Entity'],
                        'Year': int(row['Year']),
                        'Period': int(row['Period']),
                        'AcctId': str(row['AcctId']),
                        'AcctName': str(row['AcctName']),
                        'AcctType': str(row['AcctType']),
                        'AcctClass': str(row['AcctClass']),
                        'BeginningBalance': float(row['BeginningBalance'] or 0),
                        'Debits': float(row['Debits'] or 0),
                        'Credits': float(row['Credits'] or 0),
                        'EndingBalance': float(row['EndingBalance'] or 0)
                    })
                
            except Exception as e:
                logger.error(f"[TB-API] Database query failed for {comp}: {str(e)}")
                continue
        
        if not all_trial_balance_data:
            logger.error("[TB-API] No Trial Balance data retrieved from any database")
            return []
        
        logger.info(f"[TB-API] Returning {len(all_trial_balance_data)} total Trial Balance records")
        return safe_json_serializable(all_trial_balance_data)
        
    except Exception as e:
        logger.error(f"[TB-API] Exception in /financials/trial-balance: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to generate Trial Balance: {str(e)}")

@app.get("/api/financials/journal-drill-down")
async def get_journal_drill_down(
    year: int = Query(..., description="Fiscal year"),
    period: int = Query(..., ge=1, le=12, description="Fiscal period"),
    company: str = Query(..., description="Company code (PCH, CHA, CLE, TRA, PAS)"),
    acct_id: Optional[str] = Query(None, description="Specific account ID (for detail reports)"),
    acct_type: Optional[str] = Query(None, description="Single account type description (for summary reports)"),
    acct_types: Optional[str] = Query(None, description="Comma-separated list of account types for drilling down (supports reverse normalization)"),
    acct_type_id: Optional[int] = Query(None, description="Exact AcctTypeId match (e.g., 890 for Income Tax)"),
    acct_type_id_min: Optional[int] = Query(None, description="AcctTypeId range minimum (e.g., 800 for Other Income)"),
    acct_type_id_max: Optional[int] = Query(None, description="AcctTypeId range maximum (e.g., 889 for Other Income)"),
    acct_name_pattern: Optional[str] = Query(None, description="AcctName pattern to match (e.g., 'depreciation' for Depreciation)")
):
    """
    Get detailed GL journal entries for drill-down functionality in P&L statements.
    Must provide either acct_id, acct_name_pattern, acct_type, or acct_types.
    """
    try:
        logger.info(f"[JOURNAL-DRILL-DOWN] Request: company={company}, year={year}, period={period}, acct_id={acct_id}, acct_type={acct_type}, acct_types={acct_types}, acct_type_id={acct_type_id}, acct_type_id_min={acct_type_id_min}, acct_type_id_max={acct_type_id_max}, acct_name_pattern={acct_name_pattern}")
        
        # Validate inputs
        if not acct_id and not acct_name_pattern and not acct_type and not acct_types and acct_type_id is None and not (acct_type_id_min and acct_type_id_max):
            raise HTTPException(status_code=400, detail="Must provide either acct_id, acct_name_pattern, acct_type, acct_types, acct_type_id, or acct_type_id range")
        
        # Validate company - include PAS which consolidates PCH and CHA
        valid_companies = list(engines.keys()) + ["PAS"]
        if company not in valid_companies:
            raise HTTPException(status_code=400, detail=f"Invalid company: {company}. Must be one of: {valid_companies}")
        
        # Handle PAS as consolidation of PCH and CHA
        if company == "PAS":
            logger.info("[JOURNAL-DRILL-DOWN] PAS entity requested - consolidating PCH and CHA")
            companies_to_query = ["PCH", "CHA"]
        else:
            companies_to_query = [company]
        
        # Build WHERE clause based on provided filters with priority: acctId > acctNamePattern > acctTypeId (exact/range) > acctTypes > acctType
        if acct_id:
            # Check if this is a base account (5 digits) or full account (9 digits)
            if len(acct_id) == 5:
                # Base account query - match all sub-accounts starting with these 5 digits
                where_clause = "j.AcctId LIKE :filter_value"
                filter_params = {"filter_value": f"{acct_id}%"}
                logger.info(f"[JOURNAL-DRILL-DOWN] Filtering by Base AcctId prefix: {acct_id}%")
            else:
                # Full account ID - exact match
                where_clause = "j.AcctId = :filter_value"
                filter_params = {"filter_value": acct_id}
                logger.info(f"[JOURNAL-DRILL-DOWN] Filtering by exact AcctId: {acct_id}")
        elif acct_name_pattern:
            # Filter by AcctName pattern (e.g., for Depreciation/Amortization)
            where_clause = "h.[Desc] LIKE :name_pattern"
            filter_params = {"name_pattern": f"%{acct_name_pattern}%"}
            logger.info(f"[JOURNAL-DRILL-DOWN] Filtering by AcctName pattern: {acct_name_pattern}")
        elif acct_type_id is not None:
            # Exact AcctTypeId match (e.g., 890 for Income Tax)
            where_clause = "t.AcctTypeId = :type_id"
            filter_params = {"type_id": acct_type_id}
            logger.info(f"[JOURNAL-DRILL-DOWN] Filtering by exact AcctTypeId: {acct_type_id}")
        elif acct_type_id_min is not None and acct_type_id_max is not None:
            # AcctTypeId range (e.g., 800-889 for Other Income)
            where_clause = "t.AcctTypeId BETWEEN :min_id AND :max_id"
            filter_params = {"min_id": acct_type_id_min, "max_id": acct_type_id_max}
            logger.info(f"[JOURNAL-DRILL-DOWN] Filtering by AcctTypeId range: {acct_type_id_min}-{acct_type_id_max}")
        elif acct_types:
            # Handle multiple account types (for reverse normalization)
            type_list = [t.strip() for t in acct_types.split(',') if t.strip()]
            placeholders = ','.join([f':type_{i}' for i in range(len(type_list))])
            where_clause = f"t.[Desc] IN ({placeholders})"
            filter_params = {f"type_{i}": type_val for i, type_val in enumerate(type_list)}
            logger.info(f"[JOURNAL-DRILL-DOWN] Filtering by multiple AcctTypes: {type_list}")
        else:
            # Single account type
            where_clause = "t.[Desc] = :filter_value"
            filter_params = {"filter_value": acct_type}
            logger.info(f"[JOURNAL-DRILL-DOWN] Filtering by AcctType: {acct_type}")
        
        # Query each company and aggregate results
        all_journal_entries = []
        
        for comp in companies_to_query:
            engine = engines.get(comp)
            if not engine:
                logger.warning(f"[JOURNAL-DRILL-DOWN] No engine found for company: {comp}")
                continue
            
            logger.info(f"[JOURNAL-DRILL-DOWN] Querying company: {comp}")
            
            query = f"""
                SELECT
                    j.CompId,
                    j.LinkID,
                    j.PostRun,
                    j.EntryDate,
                    j.Reference,
                    j.[Desc] AS JEDescription,
                    j.SourceCode,
                    j.AcctId,
                    h.[Desc] AS AcctName,
                    t.[Desc] AS AcctType,
                    t.AcctTypeId,
                    c.[Desc] AS AcctClass,
                    j.Period,
                    j.Year,
                    j.DebitAmt,
                    j.CreditAmt,
                    (j.DebitAmt - j.CreditAmt) AS Amount
                FROM tblGlJrnl j
                LEFT JOIN tblGlAcctHdr h ON j.AcctId = h.AcctId
                LEFT JOIN tblGlAcctType t ON h.AcctTypeId = t.AcctTypeId
                LEFT JOIN tblGlAcctClass c ON t.AcctClassId = c.AcctClassId
                WHERE j.Year = :year
                    AND j.Period = :period
                    AND {where_clause}
                ORDER BY j.EntryDate, j.PostRun, j.LinkID
            """
            
            # Execute query with dynamic filter parameters
            params = {
                "year": year,
                "period": period,
                **filter_params  # Unpack dynamic filter parameters
            }
            
            with engine.connect() as conn:
                result = conn.execute(text(query), params)
                columns = result.keys()
                rows = result.fetchall()
            
            # Convert to dicts and add to combined list
            for row in rows:
                entry = dict(zip(columns, row))
                # Format dates
                if entry.get('EntryDate'):
                    entry['EntryDate'] = entry['EntryDate'].isoformat() if hasattr(entry['EntryDate'], 'isoformat') else str(entry['EntryDate'])
                all_journal_entries.append(entry)
            
            logger.info(f"[JOURNAL-DRILL-DOWN] Found {len(rows)} entries from {comp}")
        
        logger.info(f"[JOURNAL-DRILL-DOWN] Total entries: {len(all_journal_entries)}")
        
        response = {
            "success": True,
            "data": safe_json_serializable(all_journal_entries),
            "total_records": len(all_journal_entries),
            "filters": {
                "company": company,
                "companies_queried": companies_to_query,
                "year": year,
                "period": period,
                "acct_id": acct_id,
                "acct_name_pattern": acct_name_pattern,
                "acct_type": acct_type,
                "acct_types": acct_types,
                "acct_type_id": acct_type_id,
                "acct_type_id_range": f"{acct_type_id_min}-{acct_type_id_max}" if acct_type_id_min and acct_type_id_max else None,
                "filter_method": (
                    "acct_id" if acct_id else
                    "acct_name_pattern" if acct_name_pattern else
                    "acct_type_id_exact" if acct_type_id is not None else
                    "acct_type_id_range" if acct_type_id_min and acct_type_id_max else
                    "acct_types" if acct_types else
                    "acct_type"
                )
            }
        }
        
        return response
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[JOURNAL-DRILL-DOWN] Exception: {str(e)}")
        logger.error(f"[JOURNAL-DRILL-DOWN] Traceback: {traceback.format_exc()}")
        raise HTTPException(status_code=500, detail=f"Failed to retrieve journal entries: {str(e)}")

@app.get("/api/financials/financial-package")
async def get_financial_package(
    year: int = Query(..., description="Fiscal year"),
    month: int = Query(..., ge=1, le=12, description="Fiscal month")
):
    """
    Get comprehensive financial data for all companies (PAS, PCH, CHA, CLE, TRA)
    containing P&L Detail, BS Detail, Cost Center P&L, and Trial Balance.
    This endpoint generates data for bulk PDF generation (20 PDFs total).
    """
    try:
        logger.info(f"[FINANCIAL-PACKAGE] Called with year={year}, month={month}")
        
        companies = ["PAS", "PCH", "CHA", "CLE", "TRA"]
        package_data = {
            "year": year,
            "month": month,
            "companies": {}
        }
        
        for company in companies:
            logger.info(f"[FINANCIAL-PACKAGE] Processing company: {company}")
            company_data = {}
            
            try:
                # 1. P&L Detail - Get GL data for income statement
                logger.info(f"[FINANCIAL-PACKAGE] Fetching P&L Detail for {company}")
                gl_df = execute_gl_query(year=year, period=month, company=company)
                if not gl_df.empty:
                    pl_records = []
                    for _, row in gl_df.iterrows():
                        pl_records.append({
                            'Entity': row['Entity'],
                            'AcctId': row['AcctId'],
                            'AcctName': row['AcctName'],
                            'Period': int(row['Period']),
                            'Year': int(row['Year']),
                            'DebitAmt': float(row['SumOfDebitAmt'] or 0),
                            'CreditAmt': float(row['SumOfCreditAmt'] or 0),
                            'Amount': float(row['Amount'] or 0),
                            'AcctClass': row['AcctClass'] or '',
                            'AcctType': row['AcctType'] or '',
                            'AcctTypeId': int(row['AcctTypeId'] or 0)
                        })
                    company_data['pl_detail'] = pl_records
                else:
                    company_data['pl_detail'] = []
                
                # 2. BS Detail - Get balance sheet data (BOTH current and prior year for TTM reports)
                logger.info(f"[FINANCIAL-PACKAGE] Fetching BS Detail for {company}")
                bs_records = []
                
                # Fetch current year
                bs_df = execute_balance_sheet_query(year=year, company=company)
                if not bs_df.empty:
                    for _, row in bs_df.iterrows():
                        bs_records.append({
                            'Entity': row['Entity'],
                            'AcctId': row['AcctId'],
                            'AcctName': row['AcctName'],
                            'Period': int(row['Period']),
                            'Year': int(row['Year']),
                            'MonthlyActivity': float(row['MonthlyActivity'] or 0),
                            'PeriodBalance': float(row['PeriodBalance'] or 0),
                            'AcctClass': row['AcctClass'] or '',
                            'AcctType': row['AcctType'] or ''
                        })
                
                # Fetch prior year for TTM calculations (FS03, FS07, FS08)
                bs_prior_df = execute_balance_sheet_query(year=year-1, company=company)
                if not bs_prior_df.empty:
                    for _, row in bs_prior_df.iterrows():
                        bs_records.append({
                            'Entity': row['Entity'],
                            'AcctId': row['AcctId'],
                            'AcctName': row['AcctName'],
                            'Period': int(row['Period']),
                            'Year': int(row['Year']),
                            'MonthlyActivity': float(row['MonthlyActivity'] or 0),
                            'PeriodBalance': float(row['PeriodBalance'] or 0),
                            'AcctClass': row['AcctClass'] or '',
                            'AcctType': row['AcctType'] or ''
                        })
                
                company_data['bs_detail'] = bs_records
                logger.info(f"[FINANCIAL-PACKAGE] BS Detail: {len(bs_records)} records (including prior year)")
                
                # 3. Cost Center P&L - Same as P&L Detail (will be processed differently on frontend)
                logger.info(f"[FINANCIAL-PACKAGE] Cost Center uses same data as P&L Detail for {company}")
                company_data['cost_center'] = company_data['pl_detail']
                
                # 4. Trial Balance
                logger.info(f"[FINANCIAL-PACKAGE] Fetching Trial Balance for {company}")
                # Determine which companies to query for trial balance
                if company == "PAS":
                    tb_companies = ["PCH", "CHA"]
                else:
                    tb_companies = [company]
                
                all_tb_data = []
                for tb_comp in tb_companies:
                    engine = engines.get(tb_comp)
                    if not engine:
                        continue
                    
                    sql_query = """
                    WITH AccountList AS (
                        -- Get all accounts that have any balance data in tblGlAcctDtl for the year
                        -- This includes accounts with Period 0 carry-forward but no current activity
                        SELECT DISTINCT
                            d.AcctId,
                            h.[Desc] AS AcctName,
                            t.[Desc] AS AcctType,
                            c.[Desc] AS AcctClass
                        FROM (((tblGlAcctDtl d
                        LEFT JOIN tblGlAcctHdr h ON d.AcctId = h.AcctId)
                        LEFT JOIN tblGlAcctType t ON h.AcctTypeId = t.AcctTypeId)
                        LEFT JOIN tblGlAcctClass c ON t.AcctClassId = c.AcctClassId)
                        WHERE d.Year = :year
                            AND d.Period <= :month
                            AND d.AcctId IS NOT NULL
                            AND c.[Desc] IS NOT NULL
                    ),
                    BeginningBalances AS (
                        -- Year Beginning: Period 0 only for BS accounts, $0 for P&L accounts
                        SELECT
                            d.AcctId,
                            CASE
                                WHEN c.[Desc] IN ('Assets', 'Liabilities', 'Equity') THEN
                                    SUM(CASE WHEN d.Period = 0 THEN ISNULL(d.Actual, 0) ELSE 0 END)
                                ELSE
                                    0
                            END AS BeginningBalance
                        FROM (((tblGlAcctDtl d
                        LEFT JOIN tblGlAcctHdr h ON d.AcctId = h.AcctId)
                        LEFT JOIN tblGlAcctType t ON h.AcctTypeId = t.AcctTypeId)
                        LEFT JOIN tblGlAcctClass c ON t.AcctClassId = c.AcctClassId)
                        WHERE d.Year = :year
                            AND d.Period = 0
                        GROUP BY d.AcctId, c.[Desc]
                    ),
                    YTDActivity AS (
                        -- YTD: All activity from Period 1 through selected month
                        SELECT
                            j.AcctId,
                            SUM(j.DebitAmt) AS Debits,
                            SUM(j.CreditAmt) AS Credits,
                            SUM(j.DebitAmt - j.CreditAmt) AS NetActivity
                        FROM tblGlJrnl j
                        WHERE j.Year = :year
                            AND j.Period >= 1
                            AND j.Period <= :month
                        GROUP BY j.AcctId
                    )
                    SELECT
                        :entity AS Entity,
                        a.AcctId,
                        a.AcctName,
                        a.AcctType,
                        a.AcctClass,
                        ISNULL(b.BeginningBalance, 0) AS BeginningBalance,
                        ISNULL(ytd.Debits, 0) AS Debits,
                        ISNULL(ytd.Credits, 0) AS Credits,
                        ISNULL(b.BeginningBalance, 0) + ISNULL(ytd.NetActivity, 0) AS EndingBalance
                    FROM AccountList a
                    LEFT JOIN BeginningBalances b ON a.AcctId = b.AcctId
                    LEFT JOIN YTDActivity ytd ON a.AcctId = ytd.AcctId
                    WHERE (
                        ISNULL(b.BeginningBalance, 0) <> 0
                        OR ISNULL(ytd.Debits, 0) <> 0
                        OR ISNULL(ytd.Credits, 0) <> 0
                        OR (ISNULL(b.BeginningBalance, 0) + ISNULL(ytd.NetActivity, 0)) <> 0
                    )
                    ORDER BY a.AcctId
                    """
                    
                    with engine.connect() as conn:
                        result = conn.execute(
                            text(sql_query),
                            {"year": year, "month": month, "entity": tb_comp}
                        )
                        
                        for row in result:
                            all_tb_data.append({
                                'Entity': row.Entity,
                                'AcctId': row.AcctId,
                                'AcctName': row.AcctName,
                                'AcctType': row.AcctType or '',
                                'AcctClass': row.AcctClass or '',
                                'BeginningBalance': float(row.BeginningBalance or 0),
                                'Debits': float(row.Debits or 0),
                                'Credits': float(row.Credits or 0),
                                'EndingBalance': float(row.EndingBalance or 0)
                            })
                
                company_data['trial_balance'] = all_tb_data
                
                logger.info(f"[FINANCIAL-PACKAGE] Successfully fetched all data for {company}")
                package_data["companies"][company] = company_data
                
            except Exception as e:
                logger.error(f"[FINANCIAL-PACKAGE] Error processing {company}: {str(e)}")
                # Store empty data for this company but continue with others
                package_data["companies"][company] = {
                    'pl_detail': [],
                    'bs_detail': [],
                    'cost_center': [],
                    'trial_balance': [],
                    'error': str(e)
                }
        
        logger.info(f"[FINANCIAL-PACKAGE] Successfully generated financial package for {len(companies)} companies")
        return safe_json_serializable(package_data)
        
    except Exception as e:
        logger.error(f"[FINANCIAL-PACKAGE] Exception: {str(e)}")
        logger.error(f"[FINANCIAL-PACKAGE] Traceback: {traceback.format_exc()}")
        raise HTTPException(status_code=500, detail=f"Failed to generate financial package: {str(e)}")

@app.get("/api/financials/health")
async def financial_health_check():
    """
    Check the health of the financial data system.
    """
    try:
        logger.info("[FINANCIAL-API] /financials/health called")
        
        # Try to get a small sample of data from each database
        health_status = {}
        overall_healthy = True
        
        for db_name in list(engines.keys()):
            try:
                df = execute_gl_query(company=db_name)
                if df.empty:
                    health_status[db_name] = "No data available"
                    overall_healthy = False
                else:
                    health_status[db_name] = f"Healthy - {len(df)} GL records available"
            except Exception as e:
                health_status[db_name] = f"Error: {str(e)}"
                overall_healthy = False
        
        status = "healthy" if overall_healthy else "degraded"
        message = f"Financial system status: {status}"
        
        # Add warmup status if available
        warmup_info = {
            "warmup_completed": hasattr(app.state, 'warmup_results'),
            "warmup_results": getattr(app.state, 'warmup_results', {}),
            "warmup_duration_seconds": getattr(app.state, 'warmup_time', None)
        }
        
        logger.info(f"[FINANCIAL-API] Health check result: {status}")
        return {
            "status": status,
            "message": message,
            "details": health_status,
            "warmup": warmup_info
        }
        
    except Exception as e:
        logger.error(f"[FINANCIAL-API] Exception in /financials/health: {str(e)}")
        return {
            "status": "error",
            "message": f"Health check failed: {str(e)}",
            "details": {}
        }

@app.get("/api/debug/runtime")
async def debug_runtime():
    """Returns runtime fingerprint to verify which code version is actually serving."""
    return {
        "version": app.version,
        "code_loaded_at": _CODE_LOADED_AT,
        "cwd": os.getcwd(),
        "sys_executable": sys.executable,
        "python_version": sys.version,
        "pid": os.getpid(),
    }

# ==============================================================================
# KPI ENDPOINTS
# ==============================================================================
def execute_dso_query(year: int, month: int, company: Optional[str] = None):
    """
    Execute query to get DSO data (AR and Sales data).
    Uses two separate queries matching WC/Sales approach:
    1. AR with period scaffold (for PeriodBalance calculation)
    2. Sales with simple query (for accurate MonthlyActivity)
    """
    # Calculate the 3 prior months for sales, handling year boundaries
    sales_months = []
    for i in range(3, 0, -1):
        calc_month = month - i
        calc_year = year
        if calc_month <= 0:
            calc_month += 12
            calc_year -= 1
        sales_months.append((calc_year, calc_month))
    
    # Handle PAS as consolidation of PCH and CHA
    if company == "PAS":
        logger.info("[DSO-QUERY] PAS entity requested - consolidating PCH and CHA")
        companies_to_query = ["PCH", "CHA"]
    else:
        companies_to_query = [company] if company else list(engines.keys())
    
    all_data = []
    
    for comp in companies_to_query:
        engine = engines.get(comp)
        if not engine:
            logger.warning(f"[DSO-QUERY] No engine found for company: {comp}")
            continue
            
        try:
            # Query 1: AR with period scaffold (for PeriodBalance calculation)
            ar_query = text("""
                SELECT
                    :comp_id AS CompId,
                    S.AcctId,
                    S.AcctDesc AS AcctName,
                    S.TypeDesc AS AcctType,
                    S.ClassDesc AS AcctClass,
                    S.Year,
                    S.Period,
                    ISNULL(T1.Actual, 0) AS MonthlyActivity,
                    (
                        SELECT SUM(ISNULL(T2.Actual, 0))
                        FROM tblGlAcctDtl AS T2
                        WHERE T2.AcctId = S.AcctId
                            AND T2.Year = S.Year
                            AND T2.Period <= S.Period
                    ) AS PeriodBalance
                FROM (
                    SELECT
                        Hdr.AcctId,
                        Hdr.AcctDesc,
                        Hdr.TypeDesc,
                        Hdr.ClassDesc,
                        :year AS Year,
                        P.Period
                    FROM (
                        SELECT 0 AS Period UNION ALL SELECT 1 UNION ALL SELECT 2 
                        UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5 
                        UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8 
                        UNION ALL SELECT 9 UNION ALL SELECT 10 UNION ALL SELECT 11 
                        UNION ALL SELECT 12
                    ) AS P
                    CROSS JOIN (
                        SELECT h.AcctId, h.[Desc] AS AcctDesc, RTRIM(t.[Desc]) AS TypeDesc, c.[Desc] AS ClassDesc
                        FROM tblGlAcctHdr h
                        INNER JOIN tblGlAcctType t ON h.AcctTypeId = t.AcctTypeId
                        INNER JOIN tblGlAcctClass c ON t.AcctClassId = c.AcctClassId
                        WHERE h.[Desc] = 'Accounts Receivable - Trade'
                           OR t.[Desc] = 'Accounts Receivable'
                    ) AS Hdr
                ) AS S
                LEFT JOIN tblGlAcctDtl AS T1 
                    ON S.AcctId = T1.AcctId 
                    AND S.Year = T1.Year 
                    AND S.Period = T1.Period
                WHERE S.Period <= :month
                ORDER BY S.AcctId, S.Year, S.Period
            """)
            
            # Query 2: Sales query with year boundary handling
            sales_query = text("""
                SELECT
                    T1.AcctId,
                    h.[Desc] AS AcctName,
                    t.[Desc] AS AcctType,
                    c.[Desc] AS AcctClass,
                    T1.Year,
                    T1.Period,
                    T1.Actual AS MonthlyActivity
                FROM tblGlAcctDtl AS T1
                    LEFT JOIN tblGlAcctHdr h ON T1.AcctId = h.AcctId
                    LEFT JOIN tblGlAcctType t ON h.AcctTypeId = t.AcctTypeId
                    LEFT JOIN tblGlAcctClass c ON t.AcctClassId = c.AcctClassId
                WHERE t.[Desc] = 'Sales Third Party'
                    AND ((T1.Year = :year1 AND T1.Period = :month1)
                         OR (T1.Year = :year2 AND T1.Period = :month2)
                         OR (T1.Year = :year3 AND T1.Period = :month3))
                ORDER BY T1.AcctId, T1.Year, T1.Period
            """)
            
            with engine.connect() as conn:
                # Execute AR query
                ar_result = conn.execute(ar_query, {
                    'comp_id': comp,
                    'year': year,
                    'month': month
                })
                
                ar_rows = ar_result.fetchall()
                
                for row in ar_rows:
                    all_data.append({
                        'CompId': row[0],
                        'AcctId': row[1],
                        'AcctName': row[2],
                        'AcctType': row[3],
                        'AcctClass': row[4],
                        'Year': row[5],
                        'Period': row[6],
                        'MonthlyActivity': safe_numeric_value(row[7]),
                        'PeriodBalance': safe_numeric_value(row[8])
                    })
                
                # Execute sales query with proper year/month parameters
                sales_result = conn.execute(sales_query, {
                    'year1': sales_months[0][0],
                    'month1': sales_months[0][1],
                    'year2': sales_months[1][0],
                    'month2': sales_months[1][1],
                    'year3': sales_months[2][0],
                    'month3': sales_months[2][1]
                })
                
                sales_rows = sales_result.fetchall()
                
                for row in sales_rows:
                    all_data.append({
                        'CompId': comp,
                        'AcctId': row[0],
                        'AcctName': row[1],
                        'AcctType': row[2],
                        'AcctClass': row[3],
                        'Year': row[4],
                        'Period': row[5],
                        'MonthlyActivity': safe_numeric_value(row[6]),
                        'PeriodBalance': 0  # Not needed for sales
                    })
                    
        except Exception as e:
            logger.error(f"[DSO-QUERY] Error querying company {comp}: {str(e)}")
            continue
    
    df = pd.DataFrame(all_data)
    
    # Strip whitespace from AcctType field
    if not df.empty:
        df['AcctType'] = df['AcctType'].str.strip()
    
    return df

def execute_roe_query(year: int, month: int, company: Optional[str] = None):
    """
    Execute queries to gather data for ROE calculation.
    Fetches both income statement data (for net income) and balance sheet data (for equity).
    """
    try:
        logger.info(f"[ROE-QUERY] Fetching ROE data for year={year}, month={month}, company={company}")
        
        # Get GL data for income calculation (Revenue and Expenses)
        gl_df = execute_gl_query(year=year, period=month, company=company)
        
        # Get Balance Sheet data for equity
        bs_df = execute_balance_sheet_query(year=year, company=company)
        
        # Filter balance sheet for the specific month
        bs_df = bs_df[bs_df['Period'] == month].copy()
        
        logger.info(f"[ROE-QUERY] Retrieved {len(gl_df)} GL records and {len(bs_df)} BS records")
        
        return gl_df, bs_df
        
    except Exception as e:
        logger.error(f"[ROE-QUERY] Failed to execute ROE query: {str(e)}")
        raise

def execute_roe_query_range(year: int, ending_month: int, months_back: int = 12, company: Optional[str] = None):
    """
    Execute queries to gather data for ROE trend calculation.
    Fetches data for multiple months at once to optimize performance.
    """
    try:
        logger.info(f"[ROE-QUERY-RANGE] Fetching ROE data for {months_back} months ending {year}-{ending_month}, company={company}")
        
        # Calculate start year and month
        start_month = ending_month - months_back + 1
        start_year = year
        if start_month <= 0:
            start_month += 12
            start_year -= 1
        
        # Get GL data for the entire range (no period filter, get all periods)
        gl_df = execute_gl_query(year=None, period=None, company=company)
        
        # Get Balance Sheet data for the entire range
        bs_df = execute_balance_sheet_query(year=None, company=company)
        
        # Filter to only include relevant years and periods
        if start_year == year:
            # All months in same year
            gl_df = gl_df[(gl_df['Year'] == year) & (gl_df['Period'] >= start_month) & (gl_df['Period'] <= ending_month)]
            bs_df = bs_df[(bs_df['Year'] == year) & (bs_df['Period'] >= start_month) & (bs_df['Period'] <= ending_month)]
        else:
            # Spans two years
            gl_df = gl_df[
                ((gl_df['Year'] == start_year) & (gl_df['Period'] >= start_month)) |
                ((gl_df['Year'] == year) & (gl_df['Period'] <= ending_month))
            ]
            bs_df = bs_df[
                ((bs_df['Year'] == start_year) & (bs_df['Period'] >= start_month)) |
                ((bs_df['Year'] == year) & (bs_df['Period'] <= ending_month))
            ]
        
        logger.info(f"[ROE-QUERY-RANGE] Retrieved {len(gl_df)} GL records and {len(bs_df)} BS records")
        
        return gl_df, bs_df
        
    except Exception as e:
        logger.error(f"[ROE-QUERY-RANGE] Failed to execute ROE range query: {str(e)}")
        raise

@app.get("/api/kpi/dso-data")
async def get_dso_data(
    year: int = Query(2025, description="Year to calculate DSO for"),
    month: int = Query(10, description="Current month (1-12)"),
    company: Optional[str] = Query(None, description="Company code (PCH, CHA, CLE, TRA) or None for all")
):
    """
    Calculate Days Sales Outstanding (DSO).
    Formula: DSO = (Current AR / Annualized Sales) * 365
    
    - AR: Current month balance for "Accounts Receivable - Trade"
    - Sales: Previous 3 months total for "Sales Third Party", annualized (* 4)
    """
    try:
        logger.info(f"[DSO-API] /kpi/dso-data called with year={year}, month={month}, company={company}")
        
        if month < 4:
            raise HTTPException(status_code=400, detail="Month must be >= 4 to have 3 prior months of sales data")
        
        df = await run_in_threadpool(execute_dso_query, year, month, company)
        
        if df.empty:
            logger.warning("[DSO-API] No data returned from query")
            return {
                "dso_by_entity": {},
                "consolidated": None,
                "details": {
                    "year": year,
                    "month": month,
                    "ar_month": month,
                    "sales_months": [month - 3, month - 2, month - 1]
                }
            }
        
        # Separate AR and Sales data
        ar_data = df[(df['AcctName'] == 'Accounts Receivable - Trade') | (df['AcctType'] == 'Accounts Receivable')].copy()
        sales_data = df[df['AcctType'] == 'Sales Third Party'].copy()
        
        # Calculate DSO by entity
        dso_by_entity = {}
        
        for comp in df['CompId'].unique():
            comp_ar = ar_data[ar_data['CompId'] == comp]
            comp_sales = sales_data[sales_data['CompId'] == comp]
            
            # Calculate AR balance using PeriodBalance from current month (matching WC method)
            current_ar = abs(comp_ar[comp_ar['Period'] == month]['PeriodBalance'].sum()) if not comp_ar.empty else 0
            
            # Calculate 3-month sales total and annualize
            three_month_sales = comp_sales['MonthlyActivity'].sum() if not comp_sales.empty else 0
            annualized_sales = three_month_sales * 4
            
            # Calculate DSO
            dso = (current_ar / annualized_sales * 365) if annualized_sales != 0 else 0
            
            dso_by_entity[comp] = {
                "entity": comp,
                "current_ar": safe_numeric_value(current_ar),
                "three_month_sales": safe_numeric_value(three_month_sales),
                "annualized_sales": safe_numeric_value(annualized_sales),
                "dso": safe_numeric_value(dso),
                "sales_breakdown": {
                    str(month - 3): safe_numeric_value(comp_sales[comp_sales['Period'] == month - 3]['MonthlyActivity'].sum()),
                    str(month - 2): safe_numeric_value(comp_sales[comp_sales['Period'] == month - 2]['MonthlyActivity'].sum()),
                    str(month - 1): safe_numeric_value(comp_sales[comp_sales['Period'] == month - 1]['MonthlyActivity'].sum())
                }
            }
        
        # If PAS was requested, create consolidated PAS entry from PCH + CHA
        if company == "PAS" and "PCH" in dso_by_entity and "CHA" in dso_by_entity:
            pch_data = dso_by_entity["PCH"]
            cha_data = dso_by_entity["CHA"]
            
            pas_ar = pch_data["current_ar"] + cha_data["current_ar"]
            pas_three_month_sales = pch_data["three_month_sales"] + cha_data["three_month_sales"]
            pas_annualized_sales = pas_three_month_sales * 4
            pas_dso = (pas_ar / pas_annualized_sales * 365) if pas_annualized_sales != 0 else 0
            
            dso_by_entity["PAS"] = {
                "entity": "PAS",
                "current_ar": safe_numeric_value(pas_ar),
                "three_month_sales": safe_numeric_value(pas_three_month_sales),
                "annualized_sales": safe_numeric_value(pas_annualized_sales),
                "dso": safe_numeric_value(pas_dso),
                "sales_breakdown": {
                    str(month - 3): safe_numeric_value(
                        pch_data["sales_breakdown"].get(str(month - 3), 0) + 
                        cha_data["sales_breakdown"].get(str(month - 3), 0)
                    ),
                    str(month - 2): safe_numeric_value(
                        pch_data["sales_breakdown"].get(str(month - 2), 0) + 
                        cha_data["sales_breakdown"].get(str(month - 2), 0)
                    ),
                    str(month - 1): safe_numeric_value(
                        pch_data["sales_breakdown"].get(str(month - 1), 0) + 
                        cha_data["sales_breakdown"].get(str(month - 1), 0)
                    )
                }
            }
        
        # Calculate consolidated DSO
        total_ar = abs(ar_data[ar_data['Period'] == month]['PeriodBalance'].sum())
        total_sales = abs(sales_data['MonthlyActivity'].sum())
        total_annualized = total_sales * 4
        consolidated_dso = (total_ar / total_annualized * 365) if total_annualized != 0 else 0
        
        consolidated = {
            "entity": "Consolidated",
            "current_ar": safe_numeric_value(total_ar),
            "three_month_sales": safe_numeric_value(total_sales),
            "annualized_sales": safe_numeric_value(total_annualized),
            "dso": safe_numeric_value(consolidated_dso)
        }
        
        result = safe_json_serializable({
            "dso_by_entity": dso_by_entity,
            "consolidated": consolidated,
            "details": {
                "year": year,
                "month": month,
                "ar_month": month,
                "sales_months": [month - 3, month - 2, month - 1]
            }
        })
        
        return result
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[DSO-API] Exception in /kpi/dso-data: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to calculate DSO: {str(e)}")

@app.get("/api/kpi/dso-trend")
async def get_dso_trend(
    year: int = Query(2025, description="Ending year"),
    ending_month: int = Query(10, description="Ending month (1-12)"),
    company: Optional[str] = Query(None, description="Company code (PCH, CHA, CLE, TRA, PAS) or None for all")
):
    """
    Calculate Days Sales Outstanding (DSO) for trailing 12 months.
    Returns a 12-month trend of DSO values.
    """
    try:
        if ending_month < 4:
            raise HTTPException(status_code=400, detail="Ending month must be >= 4 to have 3 prior months of sales data")
        
        trend_data = []
        
        # Calculate DSO for each of the trailing 12 months
        for i in range(11, -1, -1):
            # Calculate the target month and year
            target_month = ending_month - i
            target_year = year
            
            # Handle year boundary
            if target_month <= 0:
                target_month += 12
                target_year -= 1
            
            try:
                # Get AR data (Period 0 through target_month)
                df = await run_in_threadpool(execute_dso_query, target_year, target_month, company)
                
                if df.empty:
                    continue
                
                # Separate AR and Sales data
                ar_data = df[(df['AcctName'] == 'Accounts Receivable - Trade') | (df['AcctType'] == 'Accounts Receivable')].copy()
                sales_data = df[df['AcctType'] == 'Sales Third Party'].copy()
                
                # Calculate based on selected entity (using PeriodBalance for AR)
                if company == "PAS":
                    # Consolidate PCH and CHA
                    pch_ar = abs(ar_data[(ar_data['CompId'] == 'PCH') & (ar_data['Period'] == target_month)]['PeriodBalance'].sum())
                    cha_ar = abs(ar_data[(ar_data['CompId'] == 'CHA') & (ar_data['Period'] == target_month)]['PeriodBalance'].sum())
                    current_ar = pch_ar + cha_ar
                    
                    pch_sales = abs(sales_data[sales_data['CompId'] == 'PCH']['MonthlyActivity'].sum())
                    cha_sales = abs(sales_data[sales_data['CompId'] == 'CHA']['MonthlyActivity'].sum())
                    three_month_sales = pch_sales + cha_sales
                elif company:
                    # Single entity
                    current_ar = abs(ar_data[(ar_data['CompId'] == company) & (ar_data['Period'] == target_month)]['PeriodBalance'].sum())
                    three_month_sales = abs(sales_data[sales_data['CompId'] == company]['MonthlyActivity'].sum())
                else:
                    # All entities consolidated
                    current_ar = abs(ar_data[ar_data['Period'] == target_month]['PeriodBalance'].sum())
                    three_month_sales = abs(sales_data['MonthlyActivity'].sum())
                
                # Calculate DSO
                annualized_sales = three_month_sales * 4
                dso = (current_ar / annualized_sales * 365) if annualized_sales != 0 else 0
                
                # Format month label
                month_names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
                month_label = f"{month_names[target_month - 1]} '{str(target_year)[-2:]}"
                
                trend_data.append({
                    "month": month_label,
                    "dso": round(safe_numeric_value(dso), 1)
                })
                
            except Exception as e:
                logger.error(f"[DSO-TREND] Error calculating DSO for {target_year}-{target_month}: {str(e)}")
                continue
        
        return safe_json_serializable(trend_data)
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[DSO-TREND] Exception in /kpi/dso-trend: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to calculate DSO trend: {str(e)}")

@app.get("/api/kpi/ar-trend")
async def get_ar_trend(
    year: int = Query(..., description="Year for AR trend calculation"),
    ending_month: int = Query(..., description="Ending month (1-12)"),
    company: Optional[str] = Query(None, description="Company code (PCH, CHA, PAS)")
):
    """
    Calculate AR trend for the last 12 months ending in the specified month
    Returns: List of {month, ar} for the past 12 months
    """
    try:
        logger.info(f"[AR-TREND] Calculating AR trend for year={year}, ending_month={ending_month}, company={company}")
        
        # Generate last 12 months
        trend_data = []
        for i in range(11, -1, -1):
            target_month = ending_month - i
            target_year = year
            
            # Adjust for previous year if month goes below 1
            while target_month < 1:
                target_month += 12
                target_year -= 1
            
            try:
                # Get AR data
                df = await run_in_threadpool(execute_dso_query, target_year, target_month, company)
                
                if df.empty:
                    continue
                
                # Get AR data
                ar_data = df[(df['AcctName'] == 'Accounts Receivable - Trade') | (df['AcctType'] == 'Accounts Receivable')].copy()
                
                # Calculate based on selected entity (using PeriodBalance for AR)
                if company == "PAS":
                    # Consolidate PCH and CHA
                    pch_ar = abs(ar_data[(ar_data['CompId'] == 'PCH') & (ar_data['Period'] == target_month)]['PeriodBalance'].sum())
                    cha_ar = abs(ar_data[(ar_data['CompId'] == 'CHA') & (ar_data['Period'] == target_month)]['PeriodBalance'].sum())
                    current_ar = pch_ar + cha_ar
                elif company:
                    # Single entity
                    current_ar = abs(ar_data[(ar_data['CompId'] == company) & (ar_data['Period'] == target_month)]['PeriodBalance'].sum())
                else:
                    # All entities consolidated
                    current_ar = abs(ar_data[ar_data['Period'] == target_month]['PeriodBalance'].sum())
                
                # Format month label
                month_names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
                month_label = f"{month_names[target_month - 1]} '{str(target_year)[-2:]}"
                
                trend_data.append({
                    "month": month_label,
                    "ar": round(safe_numeric_value(current_ar), 2)
                })
                
                logger.info(f"[AR-TREND] {month_label}: AR={current_ar:.2f}")
                
            except Exception as e:
                logger.error(f"[AR-TREND] Error calculating AR for {target_year}-{target_month}: {str(e)}")
                continue
        
        logger.info(f"[AR-TREND] Successfully calculated AR trend with {len(trend_data)} data points")
        return safe_json_serializable(trend_data)
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[AR-TREND] Exception in /kpi/ar-trend: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to calculate AR trend: {str(e)}")

@app.get("/api/kpi/ap-trend")
async def get_ap_trend(
    year: int = Query(..., description="Year for AP trend calculation"),
    ending_month: int = Query(..., description="Ending month (1-12)"),
    company: Optional[str] = Query(None, description="Company code (PCH, CHA, PAS)")
):
    """
    Calculate AP trend for the last 12 months ending in the specified month
    Returns: List of {month, ap} for the past 12 months
    """
    try:
        logger.info(f"[AP-TREND] Calculating AP trend for year={year}, ending_month={ending_month}, company={company}")
        
        # Generate last 12 months
        trend_data = []
        for i in range(11, -1, -1):
            target_month = ending_month - i
            target_year = year
            
            # Adjust for previous year if month goes below 1
            while target_month < 1:
                target_month += 12
                target_year -= 1
            
            try:
                # Get AP data from DPO query
                df = await run_in_threadpool(execute_dpo_query, target_year, target_month, company)
                
                if df.empty:
                    continue
                
                # Get AP data
                ap_data = df[df['AcctType'] == 'Accounts Payable'].copy()
                
                # Calculate based on selected entity (using MonthlyActivity for AP)
                if company == "PAS":
                    # Consolidate PCH and CHA
                    pch_ap = abs(ap_data[ap_data['CompId'] == 'PCH']['MonthlyActivity'].sum())
                    cha_ap = abs(ap_data[ap_data['CompId'] == 'CHA']['MonthlyActivity'].sum())
                    current_ap = pch_ap + cha_ap
                elif company:
                    # Single entity
                    current_ap = abs(ap_data[ap_data['CompId'] == company]['MonthlyActivity'].sum())
                else:
                    # All entities consolidated
                    current_ap = abs(ap_data['MonthlyActivity'].sum())
                
                # Format month label
                month_names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
                month_label = f"{month_names[target_month - 1]} '{str(target_year)[-2:]}"
                
                trend_data.append({
                    "month": month_label,
                    "ap": round(safe_numeric_value(current_ap), 2)
                })
                
                logger.info(f"[AP-TREND] {month_label}: AP={current_ap:.2f}")
                
            except Exception as e:
                logger.error(f"[AP-TREND] Error calculating AP for {target_year}-{target_month}: {str(e)}")
                continue
        
        logger.info(f"[AP-TREND] Successfully calculated AP trend with {len(trend_data)} data points")
        return safe_json_serializable(trend_data)
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[AP-TREND] Exception in /kpi/ap-trend: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to calculate AP trend: {str(e)}")

# ==============================================================================
# DIO (Days Inventory Outstanding) ENDPOINTS
# ==============================================================================
def execute_dio_query(year: int, month: int, company: Optional[str] = None):
    """
    Execute query to get DIO data (Inventory and COGS data).
    Inventory: Current month (AcctType = 'Inventory')
    COGS: Previous 3 months (AcctClass = 'Cost of Sales')
    """
    # Calculate the 3 prior months for COGS, handling year boundaries
    cogs_months = []
    for i in range(3, 0, -1):
        calc_month = month - i
        calc_year = year
        if calc_month <= 0:
            calc_month += 12
            calc_year -= 1
        cogs_months.append((calc_year, calc_month))
    
    # Handle PAS as consolidation of PCH and CHA
    if company == "PAS":
        logger.info("[DIO-QUERY] PAS entity requested - consolidating PCH and CHA")
        companies_to_query = ["PCH", "CHA"]
    else:
        companies_to_query = [company] if company else list(engines.keys())
    
    all_data = []
    
    for comp in companies_to_query:
        engine = engines.get(comp)
        if not engine:
            logger.warning(f"[DIO-QUERY] No engine found for company: {comp}")
            continue
            
        try:
            # Query with year boundary handling for COGS
            query = text("""
                SELECT
                    T1.AcctId,
                    h.[Desc] AS AcctName,
                    t.[Desc] AS AcctType,
                    c.[Desc] AS AcctClass,
                    T1.Year,
                    T1.Period,
                    T1.Actual AS MonthlyActivity
                FROM tblGlAcctDtl AS T1
                    LEFT JOIN tblGlAcctHdr h ON T1.AcctId = h.AcctId
                    LEFT JOIN tblGlAcctType t ON h.AcctTypeId = t.AcctTypeId
                    LEFT JOIN tblGlAcctClass c ON t.AcctClassId = c.AcctClassId
                WHERE (
                        (t.[Desc] = 'Inventory' AND T1.Year = :year AND T1.Period BETWEEN 0 AND :month)
                        OR (c.[Desc] = 'COGS' AND ((T1.Year = :cogs_year1 AND T1.Period = :cogs_month1)
                                                     OR (T1.Year = :cogs_year2 AND T1.Period = :cogs_month2)
                                                     OR (T1.Year = :cogs_year3 AND T1.Period = :cogs_month3)))
                    )
                ORDER BY T1.AcctId, T1.Year, T1.Period
            """)
            
            with engine.connect() as conn:
                result = conn.execute(query, {
                    'year': year,
                    'month': month,
                    'cogs_year1': cogs_months[0][0],
                    'cogs_month1': cogs_months[0][1],
                    'cogs_year2': cogs_months[1][0],
                    'cogs_month2': cogs_months[1][1],
                    'cogs_year3': cogs_months[2][0],
                    'cogs_month3': cogs_months[2][1]
                })
                
                rows = result.fetchall()
                
                for row in rows:
                    all_data.append({
                        'CompId': comp,
                        'AcctId': row[0],
                        'AcctName': row[1],
                        'AcctType': row[2],
                        'AcctClass': row[3],
                        'Year': row[4],
                        'Period': row[5],
                        'MonthlyActivity': safe_numeric_value(row[6])
                    })
                    
        except Exception as e:
            logger.error(f"[DIO-QUERY] Error querying company {comp}: {str(e)}")
            continue
    
    df = pd.DataFrame(all_data)
    return df

@app.get("/api/kpi/dio-data")
async def get_dio_data(
    year: int = Query(2025, description="Year to calculate DIO for"),
    month: int = Query(10, description="Current month (1-12)"),
    company: Optional[str] = Query(None, description="Company code (PCH, CHA, CLE, TRA) or None for all")
):
    """
    Calculate Days Inventory Outstanding (DIO).
    Formula: DIO = (Current Inventory / Annualized COGS) * 365
    
    - Inventory: Current month balance for AcctType = "Inventory"
    - COGS: Previous 3 months total for AcctClass = "Cost of Sales", annualized (* 4)
    """
    try:
        if month < 4:
            raise HTTPException(status_code=400, detail="Month must be >= 4 to have 3 prior months of COGS data")
        
        df = await run_in_threadpool(execute_dio_query, year, month, company)
        
        if df.empty:
            logger.warning("[DIO-API] No data returned from query")
            return {
                "dio_by_entity": {},
                "consolidated": None,
                "details": {
                    "year": year,
                    "month": month,
                    "inventory_month": month,
                    "cogs_months": [month - 3, month - 2, month - 1]
                }
            }
        
        # Separate Inventory and COGS data
        inventory_data = df[df['AcctType'] == 'Inventory'].copy()
        cogs_data = df[df['AcctClass'] == 'COGS'].copy()
        
        # Calculate DIO by entity
        dio_by_entity = {}
        
        for comp in df['CompId'].unique():
            comp_inventory = inventory_data[inventory_data['CompId'] == comp]
            comp_cogs = cogs_data[cogs_data['CompId'] == comp]
            
            # Calculate Inventory balance (sum of all activity up to current period)
            current_inventory = comp_inventory['MonthlyActivity'].sum() if not comp_inventory.empty else 0
            
            # Calculate 3-month COGS total and annualize (use abs since COGS are negative in accounting)
            three_month_cogs = abs(comp_cogs['MonthlyActivity'].sum()) if not comp_cogs.empty else 0
            annualized_cogs = three_month_cogs * 4
            
            # Calculate DIO
            dio = (current_inventory / annualized_cogs * 365) if annualized_cogs != 0 else 0
            
            dio_by_entity[comp] = {
                "entity": comp,
                "current_inventory": safe_numeric_value(current_inventory),
                "three_month_cogs": safe_numeric_value(three_month_cogs),
                "annualized_cogs": safe_numeric_value(annualized_cogs),
                "dio": safe_numeric_value(dio),
                "cogs_breakdown": {
                    str(month - 3): safe_numeric_value(abs(comp_cogs[comp_cogs['Period'] == month - 3]['MonthlyActivity'].sum())),
                    str(month - 2): safe_numeric_value(abs(comp_cogs[comp_cogs['Period'] == month - 2]['MonthlyActivity'].sum())),
                    str(month - 1): safe_numeric_value(abs(comp_cogs[comp_cogs['Period'] == month - 1]['MonthlyActivity'].sum()))
                }
            }
        
        # If PAS was requested, create consolidated PAS entry from PCH + CHA
        if company == "PAS" and "PCH" in dio_by_entity and "CHA" in dio_by_entity:
            pch_data = dio_by_entity["PCH"]
            cha_data = dio_by_entity["CHA"]
            
            pas_inventory = pch_data["current_inventory"] + cha_data["current_inventory"]
            pas_three_month_cogs = pch_data["three_month_cogs"] + cha_data["three_month_cogs"]
            pas_annualized_cogs = pas_three_month_cogs * 4
            pas_dio = (pas_inventory / pas_annualized_cogs * 365) if pas_annualized_cogs != 0 else 0
            
            dio_by_entity["PAS"] = {
                "entity": "PAS",
                "current_inventory": safe_numeric_value(pas_inventory),
                "three_month_cogs": safe_numeric_value(pas_three_month_cogs),
                "annualized_cogs": safe_numeric_value(pas_annualized_cogs),
                "dio": safe_numeric_value(pas_dio),
                "cogs_breakdown": {
                    str(month - 3): safe_numeric_value(
                        pch_data["cogs_breakdown"].get(str(month - 3), 0) + 
                        cha_data["cogs_breakdown"].get(str(month - 3), 0)
                    ),
                    str(month - 2): safe_numeric_value(
                        pch_data["cogs_breakdown"].get(str(month - 2), 0) + 
                        cha_data["cogs_breakdown"].get(str(month - 2), 0)
                    ),
                    str(month - 1): safe_numeric_value(
                        pch_data["cogs_breakdown"].get(str(month - 1), 0) + 
                        cha_data["cogs_breakdown"].get(str(month - 1), 0)
                    )
                }
            }
        
        # Calculate consolidated DIO
        total_inventory = inventory_data['MonthlyActivity'].sum()
        total_cogs = abs(cogs_data['MonthlyActivity'].sum())
        total_annualized = total_cogs * 4
        consolidated_dio = (total_inventory / total_annualized * 365) if total_annualized != 0 else 0
        
        consolidated = {
            "entity": "Consolidated",
            "current_inventory": safe_numeric_value(total_inventory),
            "three_month_cogs": safe_numeric_value(total_cogs),
            "annualized_cogs": safe_numeric_value(total_annualized),
            "dio": safe_numeric_value(consolidated_dio)
        }
        
        result = safe_json_serializable({
            "dio_by_entity": dio_by_entity,
            "consolidated": consolidated,
            "details": {
                "year": year,
                "month": month,
                "inventory_month": month,
                "cogs_months": [month - 3, month - 2, month - 1]
            }
        })
        
        return result
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[DIO-API] Exception in /kpi/dio-data: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to calculate DIO: {str(e)}")

@app.get("/api/kpi/dio-trend")
async def get_dio_trend(
    year: int = Query(2025, description="Ending year"),
    ending_month: int = Query(10, description="Ending month (1-12)"),
    company: Optional[str] = Query(None, description="Company code (PCH, CHA, CLE, TRA, PAS) or None for all")
):
    """
    Calculate Days Inventory Outstanding (DIO) for trailing 12 months.
    Returns a 12-month trend of DIO values.
    """
    try:
        if ending_month < 4:
            raise HTTPException(status_code=400, detail="Ending month must be >= 4 to have 3 prior months of COGS data")
        
        trend_data = []
        
        # Calculate DIO for each of the trailing 12 months
        for i in range(11, -1, -1):
            # Calculate the target month and year
            target_month = ending_month - i
            target_year = year
            
            # Handle year boundary
            if target_month <= 0:
                target_month += 12
                target_year -= 1
            
            try:
                # Get Inventory and COGS data
                df = await run_in_threadpool(execute_dio_query, target_year, target_month, company)
                
                if df.empty:
                    continue
                
                # Separate Inventory and COGS data
                inventory_data = df[df['AcctType'] == 'Inventory'].copy()
                cogs_data = df[df['AcctClass'] == 'COGS'].copy()
                
                # Calculate based on selected entity
                if company == "PAS":
                    # Consolidate PCH and CHA
                    pch_inventory = inventory_data[inventory_data['CompId'] == 'PCH']['MonthlyActivity'].sum()
                    cha_inventory = inventory_data[inventory_data['CompId'] == 'CHA']['MonthlyActivity'].sum()
                    current_inventory = pch_inventory + cha_inventory
                    
                    pch_cogs = abs(cogs_data[cogs_data['CompId'] == 'PCH']['MonthlyActivity'].sum())
                    cha_cogs = abs(cogs_data[cogs_data['CompId'] == 'CHA']['MonthlyActivity'].sum())
                    three_month_cogs = pch_cogs + cha_cogs
                elif company:
                    # Single entity
                    current_inventory = inventory_data[inventory_data['CompId'] == company]['MonthlyActivity'].sum()
                    three_month_cogs = abs(cogs_data[cogs_data['CompId'] == company]['MonthlyActivity'].sum())
                else:
                    # All entities consolidated
                    current_inventory = inventory_data['MonthlyActivity'].sum()
                    three_month_cogs = abs(cogs_data['MonthlyActivity'].sum())
                
                # Calculate DIO
                annualized_cogs = three_month_cogs * 4
                dio = (current_inventory / annualized_cogs * 365) if annualized_cogs != 0 else 0
                
                # Format month label
                month_names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
                month_label = f"{month_names[target_month - 1]} '{str(target_year)[-2:]}"
                
                trend_data.append({
                    "month": month_label,
                    "dio": round(safe_numeric_value(dio), 1)
                })
                
            except Exception as e:
                logger.error(f"[DIO-TREND] Error calculating DIO for {target_year}-{target_month}: {str(e)}")
                continue
        
        return safe_json_serializable(trend_data)
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[DIO-TREND] Exception in /kpi/dio-trend: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to calculate DIO trend: {str(e)}")

@app.get("/api/kpi/inventory-trend")
async def get_inventory_trend(
    year: int = Query(..., description="Year for inventory trend calculation"),
    ending_month: int = Query(..., description="Ending month (1-12)"),
    company: Optional[str] = Query(None, description="Company code (PCH, CHA, PAS)")
):
    """
    Calculate Inventory trend for the last 12 months ending in the specified month
    Returns: List of {month, inventory} for the past 12 months
    """
    try:
        logger.info(f"[INVENTORY-TREND] Calculating Inventory trend for year={year}, ending_month={ending_month}, company={company}")
        
        # Generate last 12 months
        trend_data = []
        for i in range(11, -1, -1):
            target_month = ending_month - i
            target_year = year
            
            # Adjust for previous year if month goes below 1
            while target_month < 1:
                target_month += 12
                target_year -= 1
            
            try:
                # Get Inventory data from DIO query
                df = await run_in_threadpool(execute_dio_query, target_year, target_month, company)
                
                if df.empty:
                    continue
                
                # Get Inventory data
                inventory_data = df[df['AcctType'] == 'Inventory'].copy()
                
                # Calculate based on selected entity (using MonthlyActivity for Inventory)
                if company == "PAS":
                    # Consolidate PCH and CHA
                    pch_inv = abs(inventory_data[inventory_data['CompId'] == 'PCH']['MonthlyActivity'].sum())
                    cha_inv = abs(inventory_data[inventory_data['CompId'] == 'CHA']['MonthlyActivity'].sum())
                    current_inventory = pch_inv + cha_inv
                elif company:
                    # Single entity
                    current_inventory = abs(inventory_data[inventory_data['CompId'] == company]['MonthlyActivity'].sum())
                else:
                    # All entities consolidated
                    current_inventory = abs(inventory_data['MonthlyActivity'].sum())
                
                # Format month label
                month_names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
                month_label = f"{month_names[target_month - 1]} '{str(target_year)[-2:]}"
                
                trend_data.append({
                    "month": month_label,
                    "inventory": round(safe_numeric_value(current_inventory), 2)
                })
                
                logger.info(f"[INVENTORY-TREND] {month_label}: Inventory={current_inventory:.2f}")
                
            except Exception as e:
                logger.error(f"[INVENTORY-TREND] Error calculating Inventory for {target_year}-{target_month}: {str(e)}")
                continue
        
        logger.info(f"[INVENTORY-TREND] Successfully calculated Inventory trend with {len(trend_data)} data points")
        return safe_json_serializable(trend_data)
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[INVENTORY-TREND] Exception in /kpi/inventory-trend: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to calculate Inventory trend: {str(e)}")

@app.get("/api/kpi/gross-margin-trend")
async def get_gross_margin_trend(
    year: int = Query(..., description="Year for gross margin trend calculation"),
    ending_month: int = Query(..., description="Ending month (1-12)"),
    company: Optional[str] = Query(None, description="Company code (PCH, CHA, PAS)")
):
    """
    Calculate Gross Margin % trend for the last 12 months ending in the specified month
    Formula: (Sales - COGS) / Sales * 100
    Excludes intercompany accounts (AcctId LIKE '299%')
    Returns: List of {month, gross_margin_pct} for the past 12 months
    """
    try:
        logger.info(f"[GROSS-MARGIN-TREND] Calculating Gross Margin trend for year={year}, ending_month={ending_month}, company={company}")
        
        # Generate last 12 months
        trend_data = []
        for i in range(11, -1, -1):
            target_month = ending_month - i
            target_year = year
            
            # Adjust for previous year if month goes below 1
            while target_month < 1:
                target_month += 12
                target_year -= 1
            
            try:
                # Format month label for logging
                month_names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
                month_label = f"{month_names[target_month - 1]} '{str(target_year)[-2:]}"
                
                # Handle PAS as consolidation of PCH and CHA
                if company == "PAS":
                    companies_to_query = ["PCH", "CHA"]
                else:
                    companies_to_query = [company] if company else list(engines.keys())
                
                # Query for Sales and COGS from GL data (no CompId filter - each engine is company-specific)
                query = text("""
                    SELECT 
                        T1.AcctId,
                        t.[Desc] AS AcctType,
                        T1.Actual AS MonthlyActivity
                    FROM tblGlAcctDtl AS T1
                        LEFT JOIN tblGlAcctHdr h ON T1.AcctId = h.AcctId
                        LEFT JOIN tblGlAcctType t ON h.AcctTypeId = t.AcctTypeId
                    WHERE 
                        LOWER(t.[Desc]) IN ('sales third party', 'cost of goods sold third party')
                        AND T1.AcctId NOT LIKE '299%'
                        AND T1.Year = :year
                        AND T1.Period = :month
                """)
                
                params = {
                    "year": target_year,
                    "month": target_month
                }
                
                # Query each engine and combine results
                all_data = []
                for comp in companies_to_query:
                    engine = engines.get(comp)
                    if not engine:
                        logger.warning(f"[GROSS-MARGIN-TREND] {month_label}: No engine found for company: {comp}")
                        continue
                    
                    try:
                        with engine.connect() as conn:
                            result = conn.execute(query, params)
                            df_temp = pd.DataFrame(result.fetchall(), columns=result.keys())
                            if not df_temp.empty:
                                all_data.append(df_temp)
                    except Exception as e:
                        logger.error(f"[GROSS-MARGIN-TREND] {month_label}: Error querying {comp}: {str(e)}")
                        continue
                
                # Combine all dataframes
                df = pd.concat(all_data, ignore_index=True) if all_data else pd.DataFrame()
                
                if df.empty:
                    logger.warning(f"[GROSS-MARGIN-TREND] No data for {target_year}-{target_month}")
                    continue
                
                # Calculate Sales and COGS (using AcctType with case-insensitive matching)
                sales_data = df[df['AcctType'].str.lower() == 'sales third party'].copy()
                cogs_data = df[df['AcctType'].str.lower() == 'cost of goods sold third party'].copy()
                
                total_sales = sales_data['MonthlyActivity'].sum()
                total_cogs = abs(cogs_data['MonthlyActivity'].sum())  # COGS is negative, take absolute
                
                # Calculate Gross Margin %
                if total_sales > 0:
                    gross_margin_pct = ((total_sales - total_cogs) / total_sales) * 100
                else:
                    gross_margin_pct = 0
                
                # Log detailed formula calculation
                logger.info(f"[GROSS-MARGIN-TREND] {month_label} CALCULATION:")
                logger.info(f"  |- Total Sales (Revenue): ${total_sales:,.2f}")
                logger.info(f"  |- Total COGS (Cost): ${total_cogs:,.2f}")
                logger.info(f"  |- Gross Profit: ${total_sales - total_cogs:,.2f}")
                logger.info(f"  |- Formula: (Sales - COGS) / Sales * 100")
                logger.info(f"  |- Calculation: ({total_sales:,.2f} - {total_cogs:,.2f}) / {total_sales:,.2f} * 100")
                logger.info(f"  |- Gross Margin %: {gross_margin_pct:.2f}%")
                
                trend_data.append({
                    "month": month_label,
                    "gross_margin_pct": round(safe_numeric_value(gross_margin_pct), 1)
                })
                
            except Exception as e:
                logger.error(f"[GROSS-MARGIN-TREND] Error calculating Gross Margin for {target_year}-{target_month}: {str(e)}")
                continue
        
        return safe_json_serializable(trend_data)
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[GROSS-MARGIN-TREND] Exception in /kpi/gross-margin-trend: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to calculate Gross Margin trend: {str(e)}")

# ==============================================================================
# OPERATING LEVERAGE TREND ENDPOINT
# ==============================================================================
@app.get("/api/kpi/operating-leverage-trend")
async def get_operating_leverage_trend(
    year: int = Query(..., description="Year for operating leverage trend calculation"),
    ending_month: int = Query(..., description="Ending month (1-12)"),
    company: Optional[str] = Query(None, description="Company code (PCH, CHA, PAS)")
):
    """
    Calculate Operating Leverage (DOL) trend for the last 12 months ending in the specified month
    Formula: DOL = Gross Margin / Operating Income
    Where: Operating Income (EBIT) = Gross Margin - Operating Expenses
    Returns: List of {month, operating_leverage, gross_margin, operating_income} for the past 12 months
    """
    try:
        logger.info(f"[OPERATING-LEVERAGE-TREND] Calculating Operating Leverage trend for year={year}, ending_month={ending_month}, company={company}")
        
        # Generate last 12 months
        trend_data = []
        for i in range(11, -1, -1):
            target_month = ending_month - i
            target_year = year
            
            # Adjust for previous year if month goes below 1
            while target_month < 1:
                target_month += 12
                target_year -= 1
            
            try:
                # Format month label for logging
                month_names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
                month_label = f"{month_names[target_month - 1]} '{str(target_year)[-2:]}"
                
                # Handle PAS as consolidation of PCH and CHA
                if company == "PAS":
                    companies_to_query = ["PCH", "CHA"]
                else:
                    companies_to_query = [company] if company else list(engines.keys())
                
                # Query for Sales, COGS, and all account classes from GL data
                query = text("""
                    SELECT 
                        T1.AcctId,
                        t.[Desc] AS AcctType,
                        c.[Desc] AS AcctClass,
                        T1.Actual AS MonthlyActivity
                    FROM tblGlAcctDtl AS T1
                        LEFT JOIN tblGlAcctHdr h ON T1.AcctId = h.AcctId
                        LEFT JOIN tblGlAcctType t ON h.AcctTypeId = t.AcctTypeId
                        LEFT JOIN tblGlAcctClass c ON t.AcctClassId = c.AcctClassId
                    WHERE 
                        T1.AcctId NOT LIKE '299%'
                        AND T1.Year = :year
                        AND T1.Period = :month
                """)
                
                params = {
                    "year": target_year,
                    "month": target_month
                }
                
                # Query each engine and combine results
                all_data = []
                for comp in companies_to_query:
                    engine = engines.get(comp)
                    if not engine:
                        logger.warning(f"[OPERATING-LEVERAGE-TREND] {month_label}: No engine found for company: {comp}")
                        continue
                    
                    try:
                        with engine.connect() as conn:
                            result = conn.execute(query, params)
                            df_temp = pd.DataFrame(result.fetchall(), columns=result.keys())
                            if not df_temp.empty:
                                all_data.append(df_temp)
                    except Exception as e:
                        logger.error(f"[OPERATING-LEVERAGE-TREND] {month_label}: Error querying {comp}: {str(e)}")
                        continue
                
                # Combine all dataframes
                df = pd.concat(all_data, ignore_index=True) if all_data else pd.DataFrame()
                
                if df.empty:
                    logger.warning(f"[OPERATING-LEVERAGE-TREND] No data for {target_year}-{target_month}")
                    continue
                
                # Calculate Sales, COGS, and Operating Expenses
                sales_data = df[df['AcctClass'] == 'Sales'].copy()
                cogs_data = df[df['AcctClass'] == 'COGS'].copy()
                # Get operating expenses using AcctClass = 'Expenses' (matches database schema)
                opex_data = df[df['AcctClass'] == 'Expenses'].copy()
                
                total_sales = sales_data['MonthlyActivity'].sum()
                total_cogs = abs(cogs_data['MonthlyActivity'].sum())  # COGS is negative, take absolute
                total_opex = abs(opex_data['MonthlyActivity'].sum())  # Operating expenses are negative, take absolute
                
                # Calculate Gross Margin and Operating Income
                gross_margin = total_sales - total_cogs
                operating_income = gross_margin - total_opex  # EBIT
                
                # Calculate Operating Leverage (DOL)
                # DOL = Gross Margin / Operating Income
                # Higher DOL means higher sensitivity of profits to sales changes
                if operating_income > 0:
                    operating_leverage = gross_margin / operating_income
                elif operating_income == 0:
                    operating_leverage = None  # Undefined when EBIT is zero
                else:
                    operating_leverage = None  # Negative EBIT means no meaningful leverage
                
                # Cap at reasonable max (e.g., 10x) for very small EBIT
                if operating_leverage is not None and operating_leverage > 10:
                    operating_leverage = 10.0
                
                # Log detailed formula calculation
                logger.info(f"[OPERATING-LEVERAGE-TREND] {month_label} CALCULATION:")
                logger.info(f"  |- Total Sales (Revenue): ${total_sales:,.2f}")
                logger.info(f"  |- Total COGS (Cost): ${total_cogs:,.2f}")
                logger.info(f"  |- Gross Margin: ${gross_margin:,.2f}")
                logger.info(f"  |- Operating Expenses: ${total_opex:,.2f}")
                logger.info(f"  |- Operating Income (EBIT): ${operating_income:,.2f}")
                logger.info(f"  |- Formula: DOL = Gross Margin / Operating Income")
                logger.info(f"  |- Calculation: {gross_margin:,.2f} / {operating_income:,.2f}")
                logger.info(f"  |- Operating Leverage: {operating_leverage:.2f}x" if operating_leverage else "  |- Operating Leverage: N/A (EBIT <= 0)")
                
                trend_data.append({
                    "month": month_label,
                    "operating_leverage": round(safe_numeric_value(operating_leverage if operating_leverage else 0), 1),
                    "gross_margin": round(safe_numeric_value(gross_margin), 2),
                    "operating_income": round(safe_numeric_value(operating_income), 2)
                })
                
            except Exception as e:
                logger.error(f"[OPERATING-LEVERAGE-TREND] Error calculating operating leverage for {target_year}-{target_month}: {str(e)}")
                continue
        
        logger.info(f"[OPERATING-LEVERAGE-TREND] Successfully calculated {len(trend_data)} months of operating leverage data")
        return safe_json_serializable(trend_data)
        
    except Exception as e:
        logger.error(f"[OPERATING-LEVERAGE-TREND] Exception in /kpi/operating-leverage-trend: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to calculate Operating Leverage trend: {str(e)}")

# ==============================================================================
# DPO (Days Payable Outstanding) ENDPOINTS
# ==============================================================================
def execute_dpo_query(year: int, month: int, company: Optional[str] = None):
    """
    Execute query to get DPO data (Accounts Payable and COGS data).
    Accounts Payable: Current month (AcctType = 'Accounts Payable')
    COGS: Previous 3 months (AcctClass = 'COGS')
    """
    # Calculate the 3 prior months for COGS, handling year boundaries
    cogs_months = []
    for i in range(3, 0, -1):
        calc_month = month - i
        calc_year = year
        if calc_month <= 0:
            calc_month += 12
            calc_year -= 1
        cogs_months.append((calc_year, calc_month))
    
    # Handle PAS as consolidation of PCH and CHA
    if company == "PAS":
        logger.info("[DPO-QUERY] PAS entity requested - consolidating PCH and CHA")
        companies_to_query = ["PCH", "CHA"]
    else:
        companies_to_query = [company] if company else list(engines.keys())
    
    all_data = []
    
    for comp in companies_to_query:
        engine = engines.get(comp)
        if not engine:
            logger.warning(f"[DPO-QUERY] No engine found for company: {comp}")
            continue
            
        try:
            # Query with year boundary handling for COGS
            query = text("""
                SELECT
                    T1.AcctId,
                    h.[Desc] AS AcctName,
                    t.[Desc] AS AcctType,
                    c.[Desc] AS AcctClass,
                    T1.Year,
                    T1.Period,
                    T1.Actual AS MonthlyActivity
                FROM tblGlAcctDtl AS T1
                    LEFT JOIN tblGlAcctHdr h ON T1.AcctId = h.AcctId
                    LEFT JOIN tblGlAcctType t ON h.AcctTypeId = t.AcctTypeId
                    LEFT JOIN tblGlAcctClass c ON t.AcctClassId = c.AcctClassId
                WHERE (
                        (t.[Desc] = 'Accounts Payable' AND T1.Year = :year AND T1.Period BETWEEN 0 AND :month)
                        OR (c.[Desc] = 'COGS' AND ((T1.Year = :cogs_year1 AND T1.Period = :cogs_month1)
                                                     OR (T1.Year = :cogs_year2 AND T1.Period = :cogs_month2)
                                                     OR (T1.Year = :cogs_year3 AND T1.Period = :cogs_month3)))
                    )
                ORDER BY T1.AcctId, T1.Year, T1.Period
            """)
            
            with engine.connect() as conn:
                result = conn.execute(query, {
                    'year': year,
                    'month': month,
                    'cogs_year1': cogs_months[0][0],
                    'cogs_month1': cogs_months[0][1],
                    'cogs_year2': cogs_months[1][0],
                    'cogs_month2': cogs_months[1][1],
                    'cogs_year3': cogs_months[2][0],
                    'cogs_month3': cogs_months[2][1]
                })
                
                rows = result.fetchall()
                
                for row in rows:
                    all_data.append({
                        'CompId': comp,
                        'AcctId': row[0],
                        'AcctName': row[1],
                        'AcctType': row[2],
                        'AcctClass': row[3],
                        'Year': row[4],
                        'Period': row[5],
                        'MonthlyActivity': safe_numeric_value(row[6])
                    })
                    
        except Exception as e:
            logger.error(f"[DPO-QUERY] Error querying company {comp}: {str(e)}")
            continue
    
    df = pd.DataFrame(all_data)
    return df

def execute_wc_sales_query(year: int, month: int, company: Optional[str] = None) -> pd.DataFrame:
    """
    Execute query for Working Capital to Sales ratio calculation.
    Uses two separate queries:
    1. Balance sheet items with period scaffold (for PeriodBalance calculation)
    2. Simple sales query matching DSO approach (for accurate MonthlyActivity)
    """
    # Calculate the 3 prior months for sales, handling year boundaries
    sales_months = []
    for i in range(3, 0, -1):
        calc_month = month - i
        calc_year = year
        if calc_month <= 0:
            calc_month += 12
            calc_year -= 1
        sales_months.append((calc_year, calc_month))
    
    # Handle PAS as consolidation of PCH and CHA
    if company == "PAS":
        logger.info("[WC-SALES-QUERY] PAS entity requested - consolidating PCH and CHA")
        companies_to_query = ["PCH", "CHA"]
    else:
        companies_to_query = [company] if company else list(engines.keys())
    
    all_data = []
    
    for comp in companies_to_query:
        engine = engines.get(comp)
        if not engine:
            logger.warning(f"[WC-SALES-QUERY] No engine found for company: {comp}")
            continue
            
        try:
            # Query 1: Balance sheet items with period scaffold (for PeriodBalance)
            balance_query = text("""
                SELECT
                    :comp_id AS CompId,
                    S.AcctId,
                    S.AcctDesc AS AcctName,
                    S.TypeDesc AS AcctType,
                    S.ClassDesc AS AcctClass,
                    S.Year,
                    S.Period,
                    ISNULL(T1.Actual, 0) AS MonthlyActivity,
                    (
                        SELECT SUM(ISNULL(T2.Actual, 0))
                        FROM tblGlAcctDtl AS T2
                        WHERE T2.AcctId = S.AcctId
                            AND T2.Year = S.Year
                            AND T2.Period <= S.Period
                    ) AS PeriodBalance
                FROM (
                    SELECT
                        Hdr.AcctId,
                        Hdr.AcctDesc,
                        Hdr.TypeDesc,
                        Hdr.ClassDesc,
                        :year AS Year,
                        P.Period
                    FROM (
                        SELECT 0 AS Period UNION ALL SELECT 1 UNION ALL SELECT 2 
                        UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5 
                        UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8 
                        UNION ALL SELECT 9 UNION ALL SELECT 10 UNION ALL SELECT 11 
                        UNION ALL SELECT 12
                    ) AS P
                    CROSS JOIN (
                        SELECT h.AcctId, h.[Desc] AS AcctDesc, RTRIM(t.[Desc]) AS TypeDesc, c.[Desc] AS ClassDesc
                        FROM tblGlAcctHdr h
                        INNER JOIN tblGlAcctType t ON h.AcctTypeId = t.AcctTypeId
                        INNER JOIN tblGlAcctClass c ON t.AcctClassId = c.AcctClassId
                        WHERE t.[Desc] IN ('Cash On Hand', 'Accounts Receivable', 'Inventory', 
                                          'Prepaid Assets', 'Accounts Payable', 'Accrued Expenses', 
                                          'Other Liabilities', 'Allowance for Bad Debts')
                    ) AS Hdr
                ) AS S
                LEFT JOIN tblGlAcctDtl AS T1 
                    ON S.AcctId = T1.AcctId 
                    AND S.Year = T1.Year 
                    AND S.Period = T1.Period
                WHERE S.Period <= :month
                ORDER BY S.AcctId, S.Year, S.Period
            """)
            
            # Query 2: Sales query with year boundary handling
            sales_query = text("""
                SELECT
                    T1.AcctId,
                    h.[Desc] AS AcctName,
                    t.[Desc] AS AcctType,
                    c.[Desc] AS AcctClass,
                    T1.Year,
                    T1.Period,
                    T1.Actual AS MonthlyActivity
                FROM tblGlAcctDtl AS T1
                    LEFT JOIN tblGlAcctHdr h ON T1.AcctId = h.AcctId
                    LEFT JOIN tblGlAcctType t ON h.AcctTypeId = t.AcctTypeId
                    LEFT JOIN tblGlAcctClass c ON t.AcctClassId = c.AcctClassId
                WHERE t.[Desc] = 'Sales Third Party'
                    AND ((T1.Year = :year1 AND T1.Period = :month1)
                         OR (T1.Year = :year2 AND T1.Period = :month2)
                         OR (T1.Year = :year3 AND T1.Period = :month3))
                ORDER BY T1.AcctId, T1.Year, T1.Period
            """)
            
            with engine.connect() as conn:
                # Execute balance sheet query
                balance_result = conn.execute(balance_query, {
                    'comp_id': comp,
                    'year': year,
                    'month': month
                })
                
                balance_rows = balance_result.fetchall()
                
                for row in balance_rows:
                    all_data.append({
                        'CompId': row[0],
                        'AcctId': row[1],
                        'AcctName': row[2],
                        'AcctType': row[3],
                        'AcctClass': row[4],
                        'Year': row[5],
                        'Period': row[6],
                        'MonthlyActivity': safe_numeric_value(row[7]),
                        'PeriodBalance': safe_numeric_value(row[8])
                    })
                
                # Execute sales query with proper year/month parameters
                sales_result = conn.execute(sales_query, {
                    'year1': sales_months[0][0],
                    'month1': sales_months[0][1],
                    'year2': sales_months[1][0],
                    'month2': sales_months[1][1],
                    'year3': sales_months[2][0],
                    'month3': sales_months[2][1]
                })
                
                sales_rows = sales_result.fetchall()
                
                for row in sales_rows:
                    all_data.append({
                        'CompId': comp,
                        'AcctId': row[0],
                        'AcctName': row[1],
                        'AcctType': row[2],
                        'AcctClass': row[3],
                        'Year': row[4],
                        'Period': row[5],
                        'MonthlyActivity': safe_numeric_value(row[6]),
                        'PeriodBalance': 0  # Not needed for sales
                    })
                    
        except Exception as e:
            logger.error(f"[WC-SALES-QUERY] Error querying company {comp}: {str(e)}")
            continue
    
    df = pd.DataFrame(all_data)
    
    # Strip whitespace from AcctType field
    if not df.empty:
        df['AcctType'] = df['AcctType'].str.strip()
    
    return df

@app.get("/api/kpi/dpo-data")
async def get_dpo_data(
    year: int = Query(2025, description="Year to calculate DPO for"),
    month: int = Query(10, description="Current month (1-12)"),
    company: Optional[str] = Query(None, description="Company code (PCH, CHA, CLE, TRA) or None for all")
):
    """
    Calculate Days Payable Outstanding (DPO).
    Formula: DPO = (Current Accounts Payable / Annualized COGS) * 365
    
    - Accounts Payable: Current month balance for AcctType = "Accounts Payable"
    - COGS: Previous 3 months total for AcctClass = "COGS", annualized (* 4)
    """
    try:
        if month < 4:
            raise HTTPException(status_code=400, detail="Month must be >= 4 to have 3 prior months of COGS data")
        
        df = await run_in_threadpool(execute_dpo_query, year, month, company)
        
        if df.empty:
            logger.warning("[DPO-API] No data returned from query")
            return {
                "dpo_by_entity": {},
                "consolidated": None,
                "details": {
                    "year": year,
                    "month": month,
                    "ap_month": month,
                    "cogs_months": [month - 3, month - 2, month - 1]
                }
            }
        
        # Separate Accounts Payable and COGS data
        ap_data = df[df['AcctType'] == 'Accounts Payable'].copy()
        cogs_data = df[df['AcctClass'] == 'COGS'].copy()
        
        # Calculate DPO by entity
        dpo_by_entity = {}
        
        for comp in df['CompId'].unique():
            comp_ap = ap_data[ap_data['CompId'] == comp]
            comp_cogs = cogs_data[cogs_data['CompId'] == comp]
            
            # Calculate Accounts Payable balance (sum of all activity up to current period)
            # AP is typically negative in accounting, so we take absolute value
            current_ap = abs(comp_ap['MonthlyActivity'].sum()) if not comp_ap.empty else 0
            
            # Calculate 3-month COGS total and annualize (use abs since COGS are negative in accounting)
            three_month_cogs = abs(comp_cogs['MonthlyActivity'].sum()) if not comp_cogs.empty else 0
            annualized_cogs = three_month_cogs * 4
            
            # Calculate DPO
            dpo = (current_ap / annualized_cogs * 365) if annualized_cogs != 0 else 0
            
            dpo_by_entity[comp] = {
                "entity": comp,
                "current_ap": safe_numeric_value(current_ap),
                "three_month_cogs": safe_numeric_value(three_month_cogs),
                "annualized_cogs": safe_numeric_value(annualized_cogs),
                "dpo": safe_numeric_value(dpo),
                "cogs_breakdown": {
                    str(month - 3): safe_numeric_value(abs(comp_cogs[comp_cogs['Period'] == month - 3]['MonthlyActivity'].sum())),
                    str(month - 2): safe_numeric_value(abs(comp_cogs[comp_cogs['Period'] == month - 2]['MonthlyActivity'].sum())),
                    str(month - 1): safe_numeric_value(abs(comp_cogs[comp_cogs['Period'] == month - 1]['MonthlyActivity'].sum()))
                }
            }
        
        # If PAS was requested, create consolidated PAS entry from PCH + CHA
        if company == "PAS" and "PCH" in dpo_by_entity and "CHA" in dpo_by_entity:
            pch_data = dpo_by_entity["PCH"]
            cha_data = dpo_by_entity["CHA"]
            
            pas_ap = pch_data["current_ap"] + cha_data["current_ap"]
            pas_three_month_cogs = pch_data["three_month_cogs"] + cha_data["three_month_cogs"]
            pas_annualized_cogs = pas_three_month_cogs * 4
            pas_dpo = (pas_ap / pas_annualized_cogs * 365) if pas_annualized_cogs != 0 else 0
            
            dpo_by_entity["PAS"] = {
                "entity": "PAS",
                "current_ap": safe_numeric_value(pas_ap),
                "three_month_cogs": safe_numeric_value(pas_three_month_cogs),
                "annualized_cogs": safe_numeric_value(pas_annualized_cogs),
                "dpo": safe_numeric_value(pas_dpo),
                "cogs_breakdown": {
                    str(month - 3): safe_numeric_value(
                        pch_data["cogs_breakdown"].get(str(month - 3), 0) + 
                        cha_data["cogs_breakdown"].get(str(month - 3), 0)
                    ),
                    str(month - 2): safe_numeric_value(
                        pch_data["cogs_breakdown"].get(str(month - 2), 0) + 
                        cha_data["cogs_breakdown"].get(str(month - 2), 0)
                    ),
                    str(month - 1): safe_numeric_value(
                        pch_data["cogs_breakdown"].get(str(month - 1), 0) + 
                        cha_data["cogs_breakdown"].get(str(month - 1), 0)
                    )
                }
            }
        
        # Calculate consolidated DPO
        total_ap = abs(ap_data['MonthlyActivity'].sum())
        total_cogs = abs(cogs_data['MonthlyActivity'].sum())
        total_annualized = total_cogs * 4
        consolidated_dpo = (total_ap / total_annualized * 365) if total_annualized != 0 else 0
        
        consolidated = {
            "entity": "Consolidated",
            "current_ap": safe_numeric_value(total_ap),
            "three_month_cogs": safe_numeric_value(total_cogs),
            "annualized_cogs": safe_numeric_value(total_annualized),
            "dpo": safe_numeric_value(consolidated_dpo)
        }
        
        result = safe_json_serializable({
            "dpo_by_entity": dpo_by_entity,
            "consolidated": consolidated,
            "details": {
                "year": year,
                "month": month,
                "ap_month": month,
                "cogs_months": [month - 3, month - 2, month - 1]
            }
        })
        
        return result
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[DPO-API] Exception in /kpi/dpo-data: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to calculate DPO: {str(e)}")

@app.get("/api/kpi/dpo-trend")
async def get_dpo_trend(
    year: int = Query(2025, description="Ending year"),
    ending_month: int = Query(10, description="Ending month (1-12)"),
    company: Optional[str] = Query(None, description="Company code (PCH, CHA, CLE, TRA, PAS) or None for all")
):
    """
    Calculate Days Payable Outstanding (DPO) for trailing 12 months.
    Returns a 12-month trend of DPO values.
    """
    try:
        if ending_month < 4:
            raise HTTPException(status_code=400, detail="Ending month must be >= 4 to have 3 prior months of COGS data")
        
        trend_data = []
        
        # Calculate DPO for each of the trailing 12 months
        for i in range(11, -1, -1):
            # Calculate the target month and year
            target_month = ending_month - i
            target_year = year
            
            # Handle year boundary
            if target_month <= 0:
                target_month += 12
                target_year -= 1
            
            try:
                # Get Accounts Payable and COGS data
                df = await run_in_threadpool(execute_dpo_query, target_year, target_month, company)
                
                if df.empty:
                    continue
                
                # Separate Accounts Payable and COGS data
                ap_data = df[df['AcctType'] == 'Accounts Payable'].copy()
                cogs_data = df[df['AcctClass'] == 'COGS'].copy()
                
                # Calculate based on selected entity
                if company == "PAS":
                    # Consolidate PCH and CHA
                    pch_ap = abs(ap_data[ap_data['CompId'] == 'PCH']['MonthlyActivity'].sum())
                    cha_ap = abs(ap_data[ap_data['CompId'] == 'CHA']['MonthlyActivity'].sum())
                    current_ap = pch_ap + cha_ap
                    
                    pch_cogs = abs(cogs_data[cogs_data['CompId'] == 'PCH']['MonthlyActivity'].sum())
                    cha_cogs = abs(cogs_data[cogs_data['CompId'] == 'CHA']['MonthlyActivity'].sum())
                    three_month_cogs = pch_cogs + cha_cogs
                elif company:
                    # Single entity
                    current_ap = abs(ap_data[ap_data['CompId'] == company]['MonthlyActivity'].sum())
                    three_month_cogs = abs(cogs_data[cogs_data['CompId'] == company]['MonthlyActivity'].sum())
                else:
                    # All entities consolidated
                    current_ap = abs(ap_data['MonthlyActivity'].sum())
                    three_month_cogs = abs(cogs_data['MonthlyActivity'].sum())
                
                # Calculate DPO
                annualized_cogs = three_month_cogs * 4
                dpo = (current_ap / annualized_cogs * 365) if annualized_cogs != 0 else 0
                
                # Format month label
                month_names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
                month_label = f"{month_names[target_month - 1]} '{str(target_year)[-2:]}"
                
                trend_data.append({
                    "month": month_label,
                    "dpo": round(safe_numeric_value(dpo), 1)
                })
                
            except Exception as e:
                logger.error(f"[DPO-TREND] Error calculating DPO for {target_year}-{target_month}: {str(e)}")
                continue
        
        return safe_json_serializable(trend_data)
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[DPO-TREND] Exception in /kpi/dpo-trend: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to calculate DPO trend: {str(e)}")

@app.get("/api/kpi/wc-sales-data")
async def get_wc_sales_data(
    year: int = Query(2025, description="Year to calculate WC/Sales for"),
    month: int = Query(10, description="Current month (1-12)"),
    company: Optional[str] = Query(None, description="Company code (PCH, CHA, CLE, TRA) or None for all")
):
    """
    Calculate Working Capital to Sales Ratio.
    Formula: WC/Sales = (Working Capital / Annualized Sales) * 100
    
    Where:
    - Working Capital = Current Assets - Current Liabilities
    - Current Assets = Accounts Receivable + Inventory
    - Current Liabilities = Accounts Payable
    - Annualized Sales = Previous 3 months Sales * 4
    """
    try:
        logger.info(f"[WC-SALES-API] /kpi/wc-sales-data called with year={year}, month={month}, company={company}")
        
        if month < 4:
            raise HTTPException(status_code=400, detail="Month must be >= 4 to have 3 prior months of sales data")
        
        df = await run_in_threadpool(execute_wc_sales_query, year, month, company)
        
        if df.empty:
            logger.warning("[WC-SALES-API] No data returned from query")
            return {
                "wc_sales_by_entity": {},
                "consolidated": None,
                "details": {
                    "year": year,
                    "month": month,
                    "balance_month": month,
                    "sales_months": [month - 3, month - 2, month - 1]
                }
            }
        
        # Separate data by type
        cash_data = df[df['AcctType'] == 'Cash On Hand'].copy()
        ar_data = df[df['AcctType'] == 'Accounts Receivable'].copy()
        inventory_data = df[df['AcctType'] == 'Inventory'].copy()
        prepaid_data = df[df['AcctType'] == 'Prepaid Assets'].copy()
        ap_data = df[df['AcctType'] == 'Accounts Payable'].copy()
        accrued_exp_data = df[df['AcctType'] == 'Accrued Expenses'].copy()
        other_liab_data = df[df['AcctType'] == 'Other Liabilities'].copy()
        sales_data = df[df['AcctType'] == 'Sales Third Party'].copy()
        allowance_data = df[df['AcctType'] == 'Allowance for Bad Debts'].copy()
        
        # Debug: Show which companies are included in sales data
        if len(sales_data) > 0:
            logger.info(f"[WC-SALES-DEBUG] Sales data companies: {sales_data['CompId'].unique().tolist()}")
            logger.info(f"[WC-SALES-DEBUG] Sales by company:")
            for comp in sales_data['CompId'].unique():
                comp_sales_sum = abs(sales_data[sales_data['CompId'] == comp]['MonthlyActivity'].sum())
                logger.info(f"  {comp}: ${comp_sales_sum:,.0f}")
        
        logger.info(f"[WC-SALES-API] Cash: {len(cash_data)}, AR: {len(ar_data)}, Inventory: {len(inventory_data)}, Prepaid: {len(prepaid_data)}, AP: {len(ap_data)}, Accrued: {len(accrued_exp_data)}, Other Liab: {len(other_liab_data)}, Allowance: {len(allowance_data)}, Sales: {len(sales_data)}")
        
        # Debug: Detailed allowance data info
        if len(allowance_data) > 0:
            logger.info(f"[WC-SALES-DEBUG] Allowance data found: {len(allowance_data)} records")
            logger.info(f"[WC-SALES-DEBUG] Unique periods in allowance: {allowance_data['Period'].unique().tolist()}")
            logger.info(f"[WC-SALES-DEBUG] Unique companies in allowance: {allowance_data['CompId'].unique().tolist()}")
            logger.info(f"[WC-SALES-DEBUG] Sample allowance records:\n{allowance_data[['CompId', 'AcctName', 'Period', 'PeriodBalance']].head(10)}")
        else:
            logger.warning(f"[WC-SALES-DEBUG] NO allowance data found! Filtering for AcctType='Allowance for Bad Debts'")
        
        # Calculate WC/Sales by entity
        wc_sales_by_entity = {}
        
        for comp in df['CompId'].unique():
            comp_cash = cash_data[cash_data['CompId'] == comp]
            comp_ar = ar_data[ar_data['CompId'] == comp]
            comp_inventory = inventory_data[inventory_data['CompId'] == comp]
            comp_prepaid = prepaid_data[prepaid_data['CompId'] == comp]
            comp_ap = ap_data[ap_data['CompId'] == comp]
            comp_accrued = accrued_exp_data[accrued_exp_data['CompId'] == comp]
            comp_other_liab = other_liab_data[other_liab_data['CompId'] == comp]
            comp_allowance = allowance_data[allowance_data['CompId'] == comp]
            comp_sales = sales_data[sales_data['CompId'] == comp]
            
            # Calculate balances using PeriodBalance from the current month
            # Filter to current month only and use PeriodBalance (cumulative sum through current period)
            current_cash = abs(comp_cash[comp_cash['Period'] == month]['PeriodBalance'].sum())
            current_ar = abs(comp_ar[comp_ar['Period'] == month]['PeriodBalance'].sum())
            current_inventory = abs(comp_inventory[comp_inventory['Period'] == month]['PeriodBalance'].sum())
            current_prepaid = abs(comp_prepaid[comp_prepaid['Period'] == month]['PeriodBalance'].sum())
            current_ap = abs(comp_ap[comp_ap['Period'] == month]['PeriodBalance'].sum())
            current_accrued = abs(comp_accrued[comp_accrued['Period'] == month]['PeriodBalance'].sum())
            current_other_liab = abs(comp_other_liab[comp_other_liab['Period'] == month]['PeriodBalance'].sum())
            
            # Debug: Log allowance calculation details for this company
            logger.info(f"[WC-SALES-DEBUG] {comp} - Allowance records for company: {len(comp_allowance)}")
            if len(comp_allowance) > 0:
                logger.info(f"[WC-SALES-DEBUG] {comp} - Allowance records for period {month}: {len(comp_allowance[comp_allowance['Period'] == month])}")
                allowance_month_data = comp_allowance[comp_allowance['Period'] == month]
                if len(allowance_month_data) > 0:
                    logger.info(f"[WC-SALES-DEBUG] {comp} - Allowance values for period {month}:\n{allowance_month_data[['AcctName', 'Period', 'PeriodBalance']]}")
            
            current_allowance = abs(comp_allowance[comp_allowance['Period'] == month]['PeriodBalance'].sum())
            
            # Calculate working capital
            # Current Assets = Cash + AR + Inventory + Prepaid Assets - Allowance for Bad Debts
            # Current Liabilities = AP + Accrued Expenses + Other Liabilities
            current_assets = current_cash + current_ar + current_inventory + current_prepaid - current_allowance
            current_liabilities = current_ap + current_accrued + current_other_liab
            working_capital = current_assets - current_liabilities
            
            # Calculate sales
            three_month_sales = abs(comp_sales['MonthlyActivity'].sum())
            annualized_sales = three_month_sales * 4
            
            # Calculate WC/Sales ratio (as percentage)
            wc_sales_ratio = safe_division(working_capital, annualized_sales) * 100
            
            # Detailed formula logging
            logger.info(f"[WC-SALES-FORMULA] {comp}:")
            logger.info(f"  Current Assets = Cash({current_cash:.0f}) + AR({current_ar:.0f}) + Inventory({current_inventory:.0f}) + Prepaid({current_prepaid:.0f}) - Allowance({current_allowance:.0f}) = {current_assets:.0f}")
            logger.info(f"  Current Liabilities = AP({current_ap:.0f}) + Accrued({current_accrued:.0f}) + Other Liab({current_other_liab:.0f}) = {current_liabilities:.0f}")
            logger.info(f"  Working Capital = {current_assets:.0f} - {current_liabilities:.0f} = {working_capital:.0f}")
            logger.info(f"  Sales = 3-Month({three_month_sales:.0f}) * 4 = {annualized_sales:.0f}")
            logger.info(f"  WC/Sales Ratio = {working_capital:.0f} / {annualized_sales:.0f} * 100 = {wc_sales_ratio:.2f}%")
            
            wc_sales_by_entity[comp] = {
                "entity": comp,
                "current_cash": safe_numeric_value(current_cash),
                "current_ar": safe_numeric_value(current_ar),
                "current_inventory": safe_numeric_value(current_inventory),
                "current_prepaid_assets": safe_numeric_value(current_prepaid),
                "current_ap": safe_numeric_value(current_ap),
                "current_accrued_expenses": safe_numeric_value(current_accrued),
                "current_other_liabilities": safe_numeric_value(current_other_liab),
                "current_allowance": safe_numeric_value(current_allowance),
                "current_assets": safe_numeric_value(current_assets),
                "current_liabilities": safe_numeric_value(current_liabilities),
                "working_capital": safe_numeric_value(working_capital),
                "three_month_sales": safe_numeric_value(three_month_sales),
                "annualized_sales": safe_numeric_value(annualized_sales),
                "wc_sales_ratio": safe_numeric_value(wc_sales_ratio)
            }
            
            logger.info(f"[WC-SALES-API] {comp}: WC={working_capital:.0f}, Sales={annualized_sales:.0f}, Ratio={wc_sales_ratio:.2f}%")
        
        # Determine which companies to include based on the request
        # For PAS, only include PCH and CHA. For specific company, only that company. For None, include all.
        if company == "PAS":
            company_filter = ['PCH', 'CHA']
            logger.info(f"[WC-SALES-DEBUG] Filtering consolidated for PAS: {company_filter}")
        elif company:
            company_filter = [company]
            logger.info(f"[WC-SALES-DEBUG] Filtering consolidated for specific company: {company_filter}")
        else:
            company_filter = None
            logger.info(f"[WC-SALES-DEBUG] No filter - including all companies for consolidated")
        
        # Calculate consolidated values using PeriodBalance from the current month
        # Apply company filter if specified
        if company_filter:
            total_cash = abs(cash_data[(cash_data['Period'] == month) & (cash_data['CompId'].isin(company_filter))]['PeriodBalance'].sum())
            total_ar = abs(ar_data[(ar_data['Period'] == month) & (ar_data['CompId'].isin(company_filter))]['PeriodBalance'].sum())
            total_inventory = abs(inventory_data[(inventory_data['Period'] == month) & (inventory_data['CompId'].isin(company_filter))]['PeriodBalance'].sum())
            total_prepaid = abs(prepaid_data[(prepaid_data['Period'] == month) & (prepaid_data['CompId'].isin(company_filter))]['PeriodBalance'].sum())
            total_ap = abs(ap_data[(ap_data['Period'] == month) & (ap_data['CompId'].isin(company_filter))]['PeriodBalance'].sum())
            total_accrued = abs(accrued_exp_data[(accrued_exp_data['Period'] == month) & (accrued_exp_data['CompId'].isin(company_filter))]['PeriodBalance'].sum())
            total_other_liab = abs(other_liab_data[(other_liab_data['Period'] == month) & (other_liab_data['CompId'].isin(company_filter))]['PeriodBalance'].sum())
            total_allowance = abs(allowance_data[(allowance_data['Period'] == month) & (allowance_data['CompId'].isin(company_filter))]['PeriodBalance'].sum())
            total_sales = abs(sales_data[sales_data['CompId'].isin(company_filter)]['MonthlyActivity'].sum())
        else:
            total_cash = abs(cash_data[cash_data['Period'] == month]['PeriodBalance'].sum())
            total_ar = abs(ar_data[ar_data['Period'] == month]['PeriodBalance'].sum())
            total_inventory = abs(inventory_data[inventory_data['Period'] == month]['PeriodBalance'].sum())
            total_prepaid = abs(prepaid_data[prepaid_data['Period'] == month]['PeriodBalance'].sum())
            total_ap = abs(ap_data[ap_data['Period'] == month]['PeriodBalance'].sum())
            total_accrued = abs(accrued_exp_data[accrued_exp_data['Period'] == month]['PeriodBalance'].sum())
            total_other_liab = abs(other_liab_data[other_liab_data['Period'] == month]['PeriodBalance'].sum())
            total_allowance = abs(allowance_data[allowance_data['Period'] == month]['PeriodBalance'].sum())
            total_sales = abs(sales_data['MonthlyActivity'].sum())
        
        total_current_assets = total_cash + total_ar + total_inventory + total_prepaid - total_allowance
        total_current_liabilities = total_ap + total_accrued + total_other_liab
        total_wc = total_current_assets - total_current_liabilities
        
        total_annualized = total_sales * 4
        
        consolidated_ratio = safe_division(total_wc, total_annualized) * 100
        
        # Detailed consolidated formula logging
        logger.info(f"[WC-SALES-FORMULA] Consolidated:")
        logger.info(f"  Current Assets = Cash({total_cash:.0f}) + AR({total_ar:.0f}) + Inventory({total_inventory:.0f}) + Prepaid({total_prepaid:.0f}) - Allowance({total_allowance:.0f}) = {total_current_assets:.0f}")
        logger.info(f"  Current Liabilities = AP({total_ap:.0f}) + Accrued({total_accrued:.0f}) + Other Liab({total_other_liab:.0f}) = {total_current_liabilities:.0f}")
        logger.info(f"  Working Capital = {total_current_assets:.0f} - {total_current_liabilities:.0f} = {total_wc:.0f}")
        logger.info(f"  Sales = 3-Month({total_sales:.0f}) * 4 = {total_annualized:.0f}")
        logger.info(f"  WC/Sales Ratio = {total_wc:.0f} / {total_annualized:.0f} * 100 = {consolidated_ratio:.2f}%")
        
        consolidated = {
            "entity": "Consolidated",
            "current_cash": safe_numeric_value(total_cash),
            "current_ar": safe_numeric_value(total_ar),
            "current_inventory": safe_numeric_value(total_inventory),
            "current_prepaid_assets": safe_numeric_value(total_prepaid),
            "current_ap": safe_numeric_value(total_ap),
            "current_accrued_expenses": safe_numeric_value(total_accrued),
            "current_other_liabilities": safe_numeric_value(total_other_liab),
            "current_allowance": safe_numeric_value(total_allowance),
            "current_assets": safe_numeric_value(total_current_assets),
            "current_liabilities": safe_numeric_value(total_current_liabilities),
            "working_capital": safe_numeric_value(total_wc),
            "three_month_sales": safe_numeric_value(total_sales),
            "annualized_sales": safe_numeric_value(total_annualized),
            "wc_sales_ratio": safe_numeric_value(consolidated_ratio)
        }
        
        result = safe_json_serializable({
            "wc_sales_by_entity": wc_sales_by_entity,
            "consolidated": consolidated,
            "details": {
                "year": year,
                "month": month,
                "balance_month": month,
                "sales_months": [month - 3, month - 2, month - 1]
            }
        })
        
        logger.info(f"[WC-SALES-API] Successfully calculated WC/Sales for {len(wc_sales_by_entity)} entities")
        return result
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[WC-SALES-API] Exception in /kpi/wc-sales-data: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to calculate WC/Sales: {str(e)}")

@app.get("/api/kpi/wc-sales-trend")
async def get_wc_sales_trend(
    year: int = Query(2025, description="Ending year"),
    ending_month: int = Query(10, description="Ending month (1-12)"),
    company: Optional[str] = Query(None, description="Company code (PCH, CHA, CLE, TRA, PAS) or None for all")
):
    """
    Calculate Working Capital to Sales Ratio for trailing 12 months.
    Returns a 12-month trend of WC/Sales ratio values.
    """
    try:
        logger.info(f"[WC-SALES-TREND] /kpi/wc-sales-trend called with year={year}, ending_month={ending_month}, company={company}")
        
        if ending_month < 4:
            raise HTTPException(status_code=400, detail="Ending month must be >= 4 to have 3 prior months of sales data")
        
        trend_data = []
        
        # Calculate WC/Sales for each of the trailing 12 months
        for i in range(11, -1, -1):
            # Calculate the target month and year
            target_month = ending_month - i
            target_year = year
            
            # Handle year boundary
            if target_month <= 0:
                target_month += 12
                target_year -= 1
            
            try:
                # Get data
                df = await run_in_threadpool(execute_wc_sales_query, target_year, target_month, company)
                
                if df.empty:
                    continue
                
                # Separate data by type
                cash_data = df[df['AcctType'] == 'Cash On Hand'].copy()
                ar_data = df[df['AcctType'] == 'Accounts Receivable'].copy()
                inventory_data = df[df['AcctType'] == 'Inventory'].copy()
                prepaid_data = df[df['AcctType'] == 'Prepaid Assets'].copy()
                ap_data = df[df['AcctType'] == 'Accounts Payable'].copy()
                accrued_exp_data = df[df['AcctType'] == 'Accrued Expenses'].copy()
                other_liab_data = df[df['AcctType'] == 'Other Liabilities'].copy()
                sales_data = df[df['AcctClass'] == 'Sales'].copy()
                
                # Calculate based on selected entity
                if company == "PAS":
                    # Consolidate PCH and CHA
                    current_cash = abs(cash_data[cash_data['CompId'].isin(['PCH', 'CHA'])]['MonthlyActivity'].sum())
                    current_ar = abs(ar_data[ar_data['CompId'].isin(['PCH', 'CHA'])]['MonthlyActivity'].sum())
                    current_inventory = abs(inventory_data[inventory_data['CompId'].isin(['PCH', 'CHA'])]['MonthlyActivity'].sum())
                    current_prepaid = abs(prepaid_data[prepaid_data['CompId'].isin(['PCH', 'CHA'])]['MonthlyActivity'].sum())
                    current_ap = abs(ap_data[ap_data['CompId'].isin(['PCH', 'CHA'])]['MonthlyActivity'].sum())
                    current_accrued = abs(accrued_exp_data[accrued_exp_data['CompId'].isin(['PCH', 'CHA'])]['MonthlyActivity'].sum())
                    current_other_liab = abs(other_liab_data[other_liab_data['CompId'].isin(['PCH', 'CHA'])]['MonthlyActivity'].sum())
                    three_month_sales = abs(sales_data[sales_data['CompId'].isin(['PCH', 'CHA'])]['MonthlyActivity'].sum())
                elif company:
                    # Single entity
                    current_cash = abs(cash_data[cash_data['CompId'] == company]['MonthlyActivity'].sum())
                    current_ar = abs(ar_data[ar_data['CompId'] == company]['MonthlyActivity'].sum())
                    current_inventory = abs(inventory_data[inventory_data['CompId'] == company]['MonthlyActivity'].sum())
                    current_prepaid = abs(prepaid_data[prepaid_data['CompId'] == company]['MonthlyActivity'].sum())
                    current_ap = abs(ap_data[ap_data['CompId'] == company]['MonthlyActivity'].sum())
                    current_accrued = abs(accrued_exp_data[accrued_exp_data['CompId'] == company]['MonthlyActivity'].sum())
                    current_other_liab = abs(other_liab_data[other_liab_data['CompId'] == company]['MonthlyActivity'].sum())
                    three_month_sales = abs(sales_data[sales_data['CompId'] == company]['MonthlyActivity'].sum())
                else:
                    # All entities consolidated
                    current_cash = abs(cash_data['MonthlyActivity'].sum())
                    current_ar = abs(ar_data['MonthlyActivity'].sum())
                    current_inventory = abs(inventory_data['MonthlyActivity'].sum())
                    current_prepaid = abs(prepaid_data['MonthlyActivity'].sum())
                    current_ap = abs(ap_data['MonthlyActivity'].sum())
                    current_accrued = abs(accrued_exp_data['MonthlyActivity'].sum())
                    current_other_liab = abs(other_liab_data['MonthlyActivity'].sum())
                    three_month_sales = abs(sales_data['MonthlyActivity'].sum())
                
                # Calculate working capital and annualized sales
                current_assets = current_cash + current_ar + current_inventory + current_prepaid
                current_liabilities = current_ap + current_accrued + current_other_liab
                working_capital = current_assets - current_liabilities
                annualized_sales = three_month_sales * 4
                
                # Calculate WC/Sales ratio
                wc_sales_ratio = safe_division(working_capital, annualized_sales) * 100
                
                # Format month label
                month_names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
                month_label = f"{month_names[target_month - 1]} '{str(target_year)[-2:]}"
                
                trend_data.append({
                    "month": month_label,
                    "wc_sales_ratio": round(safe_numeric_value(wc_sales_ratio), 2),
                    "working_capital": round(safe_numeric_value(working_capital), 0),
                    "annualized_sales": round(safe_numeric_value(annualized_sales), 0)
                })
                
                logger.info(f"[WC-SALES-TREND] {month_label}: Ratio={wc_sales_ratio:.2f}%")
                
            except Exception as e:
                logger.error(f"[WC-SALES-TREND] Error calculating for {target_year}-{target_month}: {str(e)}")
                continue
        
        logger.info(f"[WC-SALES-TREND] Successfully calculated trend with {len(trend_data)} data points")
        return safe_json_serializable(trend_data)
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[WC-SALES-TREND] Exception in /kpi/wc-sales-trend: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to calculate WC/Sales trend: {str(e)}")


@app.get("/api/kpi/working-capital-trend")
async def get_working_capital_trend(
    year: int = Query(2025, description="Ending year"),
    ending_month: int = Query(10, description="Ending month (1-12)"),
    company: Optional[str] = Query(None, description="Company code (PCH, CHA, CLE, TRA, PAS) or None for all")
):
    """
    Calculate Working Capital dollar amounts for trailing 12 months.
    Returns a 12-month trend of absolute working capital values.
    
    Working Capital = Current Assets - Current Liabilities
    Where:
    - Current Assets = Cash + AR + Inventory + Prepaid Assets
    - Current Liabilities = AP + Accrued Expenses + Other Liabilities
    """
    try:
        logger.info(f"[WC-TREND] /kpi/working-capital-trend called with year={year}, ending_month={ending_month}, company={company}")
        
        if ending_month < 4:
            raise HTTPException(status_code=400, detail="Ending month must be >= 4 to have 3 prior months of sales data")
        
        trend_data = []
        
        # Calculate Working Capital for each of the trailing 12 months
        for i in range(11, -1, -1):
            # Calculate the target month and year
            target_month = ending_month - i
            target_year = year
            
            # Handle year boundary
            if target_month <= 0:
                target_month += 12
                target_year -= 1
            
            try:
                # Get data using same query as WC/Sales
                df = await run_in_threadpool(execute_wc_sales_query, target_year, target_month, company)
                
                if df.empty:
                    continue
                
                # Separate data by type (same as get_wc_sales_trend)
                cash_data = df[df['AcctType'] == 'Cash On Hand'].copy()
                ar_data = df[df['AcctType'] == 'Accounts Receivable'].copy()
                inventory_data = df[df['AcctType'] == 'Inventory'].copy()
                prepaid_data = df[df['AcctType'] == 'Prepaid Assets'].copy()
                ap_data = df[df['AcctType'] == 'Accounts Payable'].copy()
                accrued_exp_data = df[df['AcctType'] == 'Accrued Expenses'].copy()
                other_liab_data = df[df['AcctType'] == 'Other Liabilities'].copy()
                
                # Calculate based on selected entity
                if company == "PAS":
                    # Consolidate PCH and CHA
                    current_cash = abs(cash_data[cash_data['CompId'].isin(['PCH', 'CHA'])]['MonthlyActivity'].sum())
                    current_ar = abs(ar_data[ar_data['CompId'].isin(['PCH', 'CHA'])]['MonthlyActivity'].sum())
                    current_inventory = abs(inventory_data[inventory_data['CompId'].isin(['PCH', 'CHA'])]['MonthlyActivity'].sum())
                    current_prepaid = abs(prepaid_data[prepaid_data['CompId'].isin(['PCH', 'CHA'])]['MonthlyActivity'].sum())
                    current_ap = abs(ap_data[ap_data['CompId'].isin(['PCH', 'CHA'])]['MonthlyActivity'].sum())
                    current_accrued = abs(accrued_exp_data[accrued_exp_data['CompId'].isin(['PCH', 'CHA'])]['MonthlyActivity'].sum())
                    current_other_liab = abs(other_liab_data[other_liab_data['CompId'].isin(['PCH', 'CHA'])]['MonthlyActivity'].sum())
                elif company:
                    # Single entity
                    current_cash = abs(cash_data[cash_data['CompId'] == company]['MonthlyActivity'].sum())
                    current_ar = abs(ar_data[ar_data['CompId'] == company]['MonthlyActivity'].sum())
                    current_inventory = abs(inventory_data[inventory_data['CompId'] == company]['MonthlyActivity'].sum())
                    current_prepaid = abs(prepaid_data[prepaid_data['CompId'] == company]['MonthlyActivity'].sum())
                    current_ap = abs(ap_data[ap_data['CompId'] == company]['MonthlyActivity'].sum())
                    current_accrued = abs(accrued_exp_data[accrued_exp_data['CompId'] == company]['MonthlyActivity'].sum())
                    current_other_liab = abs(other_liab_data[other_liab_data['CompId'] == company]['MonthlyActivity'].sum())
                else:
                    # All entities consolidated
                    current_cash = abs(cash_data['MonthlyActivity'].sum())
                    current_ar = abs(ar_data['MonthlyActivity'].sum())
                    current_inventory = abs(inventory_data['MonthlyActivity'].sum())
                    current_prepaid = abs(prepaid_data['MonthlyActivity'].sum())
                    current_ap = abs(ap_data['MonthlyActivity'].sum())
                    current_accrued = abs(accrued_exp_data['MonthlyActivity'].sum())
                    current_other_liab = abs(other_liab_data['MonthlyActivity'].sum())
                
                # Calculate working capital
                current_assets = current_cash + current_ar + current_inventory + current_prepaid
                current_liabilities = current_ap + current_accrued + current_other_liab
                working_capital = current_assets - current_liabilities
                
                # Format month label
                month_names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
                month_label = f"{month_names[target_month - 1]} '{str(target_year)[-2:]}"
                
                trend_data.append({
                    "month": month_label,
                    "working_capital": round(safe_numeric_value(working_capital), 0)
                })
                
                logger.info(f"[WC-TREND] {month_label}: WC=${working_capital:,.0f}")
                
            except Exception as e:
                logger.error(f"[WC-TREND] Error calculating for {target_year}-{target_month}: {str(e)}")
                continue
        
        logger.info(f"[WC-TREND] Successfully calculated trend with {len(trend_data)} data points")
        return safe_json_serializable(trend_data)
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[WC-TREND] Exception in /kpi/working-capital-trend: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to calculate Working Capital trend: {str(e)}")


# ==============================================================================
# DEBUG ENDPOINTS (Keep for testing)
# ==============================================================================
@app.get("/api/debug/connection-test")
async def debug_connection_test():
    """
    Directly tests the connection to each database and reports what the
    server says the current database is, bypassing SQLAlchemy's engine pooling.
    """
    logger.info("[TEST] RUNNING DIRECT CONNECTION TEST")
    results = {}
    databases_to_test = list(engines.keys())

    for db_name in databases_to_test:
        cnxn = None
        try:
            conn_str = (f"DRIVER={{ODBC Driver 17 for SQL Server}};"
                        f"SERVER={DB_SERVER};"
                        f"DATABASE={db_name};"
                        f"UID={DB_USER};"
                        f"PWD={DB_PASS};")
            cnxn = pyodbc.connect(conn_str, autocommit=True)
            cursor = cnxn.cursor()
            cursor.execute("SELECT DB_NAME();")
            actual_db_name = cursor.fetchone()[0]
            logger.info(f"[SUCCESS] Connected to '{db_name}'. Server reports current DB is '{actual_db_name}'.")
            results[db_name] = {"attempted_db": db_name, "reported_db_by_server": actual_db_name, "status": "Success"}
            cursor.close()
        except Exception as e:
            error_message = f"Failed to connect to '{db_name}': {str(e)}"
            logger.error(error_message)
            results[db_name] = {"status": "Failed", "error": error_message}
        finally:
            if cnxn:
                cnxn.close()
    return results

@app.get("/api/cache/clear")
async def clear_cache():
    """Endpoint to manually clear the backend cache."""
    cleared_keys = list(_query_cache.keys())
    items_removed = len(cleared_keys)
    
    _query_cache.clear()
    _cache_timestamps.clear()
    
    logger.info(f"[CACHE CLEARED] Manually cleared {items_removed} cached items")
    return {
        "message": f"Cache cleared successfully - {items_removed} items removed", 
        "items_removed": items_removed,
        "cleared_keys": cleared_keys[:10],  # Only show first 10 for brevity
        "cache_ttl_seconds": CACHE_TTL_SECONDS
    }

@app.get("/api/cache/warmup-status")
async def get_cache_warmup_status():
    """
    Check the status of background cache warming.
    Returns info about the last warmup run and scheduler status.
    """
    global scheduler
    
    scheduler_info = {
        "is_running": scheduler is not None and scheduler.running if scheduler else False,
        "next_run": None
    }
    
    if scheduler and scheduler.running:
        jobs = scheduler.get_jobs()
        cache_warmup_job = next((job for job in jobs if job.id == 'cache_warmup'), None)
        if cache_warmup_job and cache_warmup_job.next_run_time:
            scheduler_info["next_run"] = cache_warmup_job.next_run_time.isoformat()
    
    last_warmup = getattr(app.state, 'last_cache_warmup', None)
    
    return {
        "scheduler": scheduler_info,
        "last_warmup": last_warmup,
        "cache_ttl_seconds": CACHE_TTL_SECONDS,
        "warmup_interval_minutes": 50
    }

@app.post("/api/cache/warmup-now")
async def trigger_cache_warmup_now():
    """
    Manually trigger cache warmup immediately (for testing/debugging).
    """
    try:
        logger.info("[MANUAL WARMUP] Manually triggered cache warmup")
        await warm_cache_background()
        return {
            "message": "Cache warmup triggered successfully",
            "status": getattr(app.state, 'last_cache_warmup', {})
        }
    except Exception as e:
        logger.error(f"[MANUAL WARMUP] Failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Cache warmup failed: {str(e)}")

@app.get("/api/cache/inspect")
async def inspect_cache():
    """Endpoint to inspect current cache contents."""
    cache_info = {}
    current_time = datetime.now()
    
    for key in list(_query_cache.keys())[:20]:  # Only show first 20 entries
        timestamp = _cache_timestamps.get(key)
        if timestamp:
            age_seconds = (current_time - timestamp).total_seconds()
            cache_info[key] = {
                "age_seconds": round(age_seconds, 2),
                "expires_in_seconds": round(CACHE_TTL_SECONDS - age_seconds, 2),
                "is_expired": age_seconds >= CACHE_TTL_SECONDS
            }
    
    logger.info(f"[CACHE INSPECT] Current cache has {len(_query_cache)} items")
    return {
        "total_cached_items": len(_query_cache),
        "cache_ttl_seconds": CACHE_TTL_SECONDS,
        "cache_entries_sample": cache_info,
        "showing_first": min(20, len(_query_cache))
    }

# ==============================================================================
# QUICK RATIO KPI
# ==============================================================================
def execute_quick_ratio_query(year: int, month: int, company: Optional[str] = None) -> pd.DataFrame:
    """
    Query balance sheet accounts for Quick Ratio calculation using PeriodBalance.
    Quick Ratio = (Cash + AR - Allowance for Bad Debts) / (AP + Accrued Expenses + Other Liabilities)
    """
    logger.info(f"[QUICK-RATIO] Querying Quick Ratio accounts for year={year}, month={month}, company={company}")
    
    # Handle PAS as consolidation of PCH and CHA
    if company == "PAS":
        companies_to_query = ["PCH", "CHA"]
    else:
        companies_to_query = [company] if company else list(engines.keys())
    
    all_data = []
    
    for comp in companies_to_query:
        engine = engines.get(comp)
        if not engine:
            logger.warning(f"[QUICK-RATIO] No engine found for company: {comp}")
            continue
        
        try:
            # Period scaffold (0 through month)
            period_scaffold = " UNION ALL ".join([f"SELECT {p} AS Period" for p in range(0, month + 1)])
            
            query = text(f"""
                SELECT
                    S.AcctId,
                    S.AcctDesc AS AcctName,
                    S.TypeDesc AS AcctType,
                    S.ClassDesc AS AcctClass,
                    S.Year,
                    S.Period,
                    (
                        SELECT SUM(ISNULL(T2.Actual, 0))
                        FROM tblGlAcctDtl AS T2
                        WHERE T2.AcctId = S.AcctId
                            AND T2.Year = S.Year
                            AND T2.Period <= S.Period
                    ) AS PeriodBalance
                FROM (
                    SELECT Hdr.AcctId, Hdr.AcctDesc, Hdr.TypeDesc, Hdr.ClassDesc, :year AS Year, P.Period
                    FROM ({period_scaffold}) AS P
                    CROSS JOIN (
                        SELECT h.AcctId, h.[Desc] AS AcctDesc, RTRIM(t.[Desc]) AS TypeDesc, c.[Desc] AS ClassDesc
                        FROM tblGlAcctHdr h
                        INNER JOIN tblGlAcctType t ON h.AcctTypeId = t.AcctTypeId
                        INNER JOIN tblGlAcctClass c ON t.AcctClassId = c.AcctClassId
                        WHERE RTRIM(t.[Desc]) IN ('Cash On Hand', 'Accounts Receivable', 'Allowance for Bad Debts',
                                                  'Accounts Payable', 'Accrued Expenses', 'Other Liabilities')
                    ) AS Hdr
                ) AS S
                ORDER BY S.AcctId, S.Year, S.Period
            """)
            
            with engine.connect() as conn:
                result = conn.execute(query, {'year': year})
                rows = result.fetchall()
                
                for row in rows:
                    all_data.append({
                        'CompId': comp,
                        'AcctId': row[0],
                        'AcctName': row[1],
                        'AcctType': row[2],
                        'AcctClass': row[3],
                        'Year': row[4],
                        'Period': row[5],
                        'PeriodBalance': safe_numeric_value(row[6])
                    })
                    
        except Exception as e:
            logger.error(f"[QUICK-RATIO] Error querying company {comp}: {str(e)}")
            continue
    
    df = pd.DataFrame(all_data)
    
    # Strip whitespace from AcctType field
    if not df.empty:
        df['AcctType'] = df['AcctType'].str.strip()
    
    return df

@app.get("/api/kpi/quick-ratio")
async def get_quick_ratio(
    year: int = Query(2025, description="Year"),
    month: int = Query(10, description="Month (1-12)"),
    company: Optional[str] = Query(None, description="Company code (PCH, CHA, CLE, TRA, PAS) or None for consolidated")
):
    """
    Calculate Quick Ratio by entity for a single month.
    Quick Ratio = (Cash + AR - Allowance for Bad Debts) / (AP + Accrued Expenses + Other Liabilities)
    """
    try:
        # Get balance sheet data
        df = await run_in_threadpool(execute_quick_ratio_query, year, month, company)
        
        if df.empty:
            logger.warning(f"[QUICK-RATIO] No data found")
            return {
                "quick_ratio_by_entity": {},
                "consolidated": None,
                "details": {"year": year, "month": month}
            }
        
        # Filter for target month
        month_data = df[df['Period'] == month].copy()
        
        if month_data.empty:
            logger.warning(f"[QUICK-RATIO] No data for month {month}")
            return {
                "quick_ratio_by_entity": {},
                "consolidated": None,
                "details": {"year": year, "month": month}
            }
        
        # Calculate Quick Ratio for each entity
        quick_ratio_by_entity = {}
        
        entities = month_data['CompId'].unique()
        for entity in entities:
            entity_data = month_data[month_data['CompId'] == entity]
            
            # Numerator accounts
            cash = abs(entity_data[entity_data['AcctType'] == 'Cash On Hand']['PeriodBalance'].sum())
            ar = abs(entity_data[entity_data['AcctType'] == 'Accounts Receivable']['PeriodBalance'].sum())
            allowance = entity_data[entity_data['AcctType'] == 'Allowance for Bad Debts']['PeriodBalance'].sum()
            
            quick_assets = cash + ar - abs(allowance)
            
            # Denominator accounts
            ap = abs(entity_data[entity_data['AcctType'] == 'Accounts Payable']['PeriodBalance'].sum())
            accrued = abs(entity_data[entity_data['AcctType'] == 'Accrued Expenses']['PeriodBalance'].sum())
            other_liabilities = abs(entity_data[entity_data['AcctType'] == 'Other Liabilities']['PeriodBalance'].sum())
            
            current_liabilities = ap + accrued + other_liabilities
            
            quick_ratio = (quick_assets / current_liabilities) if current_liabilities != 0 else 0
            
            # Detailed formula logging
            logger.info(f"[QUICK-RATIO-FORMULA] {entity}:")
            logger.info(f"  Quick Assets = Cash({cash:.0f}) + AR({ar:.0f}) - Allowance({abs(allowance):.0f}) = {quick_assets:.0f}")
            logger.info(f"  Current Liabilities = AP({ap:.0f}) + Accrued({accrued:.0f}) + Other Liab({other_liabilities:.0f}) = {current_liabilities:.0f}")
            logger.info(f"  Quick Ratio = {quick_assets:.0f} / {current_liabilities:.0f} = {quick_ratio:.2f}")
            
            quick_ratio_by_entity[entity] = {
                "entity": entity,
                "cash": safe_numeric_value(cash),
                "ar": safe_numeric_value(ar),
                "allowance": safe_numeric_value(allowance),
                "quick_assets": safe_numeric_value(quick_assets),
                "ap": safe_numeric_value(ap),
                "accrued": safe_numeric_value(accrued),
                "other_liabilities": safe_numeric_value(other_liabilities),
                "current_liabilities": safe_numeric_value(current_liabilities),
                "quick_ratio": round(safe_numeric_value(quick_ratio), 2)
            }
        
        # Calculate PAS consolidation (PCH + CHA)
        if "PCH" in quick_ratio_by_entity and "CHA" in quick_ratio_by_entity:
            pas_cash = quick_ratio_by_entity["PCH"]["cash"] + quick_ratio_by_entity["CHA"]["cash"]
            pas_ar = quick_ratio_by_entity["PCH"]["ar"] + quick_ratio_by_entity["CHA"]["ar"]
            pas_allowance = quick_ratio_by_entity["PCH"]["allowance"] + quick_ratio_by_entity["CHA"]["allowance"]
            pas_quick_assets = pas_cash + pas_ar - abs(pas_allowance)
            
            pas_ap = quick_ratio_by_entity["PCH"]["ap"] + quick_ratio_by_entity["CHA"]["ap"]
            pas_accrued = quick_ratio_by_entity["PCH"]["accrued"] + quick_ratio_by_entity["CHA"]["accrued"]
            pas_other_liabilities = quick_ratio_by_entity["PCH"]["other_liabilities"] + quick_ratio_by_entity["CHA"]["other_liabilities"]
            pas_current_liabilities = pas_ap + pas_accrued + pas_other_liabilities
            
            pas_quick_ratio = (pas_quick_assets / pas_current_liabilities) if pas_current_liabilities != 0 else 0
            
            quick_ratio_by_entity["PAS"] = {
                "entity": "PAS",
                "cash": safe_numeric_value(pas_cash),
                "ar": safe_numeric_value(pas_ar),
                "allowance": safe_numeric_value(pas_allowance),
                "quick_assets": safe_numeric_value(pas_quick_assets),
                "ap": safe_numeric_value(pas_ap),
                "accrued": safe_numeric_value(pas_accrued),
                "other_liabilities": safe_numeric_value(pas_other_liabilities),
                "current_liabilities": safe_numeric_value(pas_current_liabilities),
                "quick_ratio": round(safe_numeric_value(pas_quick_ratio), 2)
            }
        
        # Calculate consolidated (all entities)
        total_cash = sum(e["cash"] for e in quick_ratio_by_entity.values() if e["entity"] in ["PCH", "CHA", "CLE", "TRA"])
        total_ar = sum(e["ar"] for e in quick_ratio_by_entity.values() if e["entity"] in ["PCH", "CHA", "CLE", "TRA"])
        total_allowance = sum(e["allowance"] for e in quick_ratio_by_entity.values() if e["entity"] in ["PCH", "CHA", "CLE", "TRA"])
        total_quick_assets = total_cash + total_ar - abs(total_allowance)
        
        total_ap = sum(e["ap"] for e in quick_ratio_by_entity.values() if e["entity"] in ["PCH", "CHA", "CLE", "TRA"])
        total_accrued = sum(e["accrued"] for e in quick_ratio_by_entity.values() if e["entity"] in ["PCH", "CHA", "CLE", "TRA"])
        total_other_liabilities = sum(e["other_liabilities"] for e in quick_ratio_by_entity.values() if e["entity"] in ["PCH", "CHA", "CLE", "TRA"])
        total_current_liabilities = total_ap + total_accrued + total_other_liabilities
        
        consolidated_quick_ratio = (total_quick_assets / total_current_liabilities) if total_current_liabilities != 0 else 0
        
        # Detailed consolidated formula logging
        logger.info(f"[QUICK-RATIO-FORMULA] Consolidated:")
        logger.info(f"  Quick Assets = Cash({total_cash:.0f}) + AR({total_ar:.0f}) - Allowance({abs(total_allowance):.0f}) = {total_quick_assets:.0f}")
        logger.info(f"  Current Liabilities = AP({total_ap:.0f}) + Accrued({total_accrued:.0f}) + Other Liab({total_other_liabilities:.0f}) = {total_current_liabilities:.0f}")
        logger.info(f"  Quick Ratio = {total_quick_assets:.0f} / {total_current_liabilities:.0f} = {consolidated_quick_ratio:.2f}")
        
        consolidated = {
            "entity": "Consolidated",
            "cash": safe_numeric_value(total_cash),
            "ar": safe_numeric_value(total_ar),
            "allowance": safe_numeric_value(total_allowance),
            "quick_assets": safe_numeric_value(total_quick_assets),
            "ap": safe_numeric_value(total_ap),
            "accrued": safe_numeric_value(total_accrued),
            "other_liabilities": safe_numeric_value(total_other_liabilities),
            "current_liabilities": safe_numeric_value(total_current_liabilities),
            "quick_ratio": round(safe_numeric_value(consolidated_quick_ratio), 2)
        }
        
        result = {
            "quick_ratio_by_entity": quick_ratio_by_entity,
            "consolidated": consolidated,
            "details": {"year": year, "month": month}
        }
        
        return safe_json_serializable(result)
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[QUICK-RATIO] Exception: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to calculate Quick Ratio: {str(e)}")

@app.get("/api/kpi/quick-ratio-trend")
async def get_quick_ratio_trend(
    year: int = Query(2025, description="Ending year"),
    ending_month: int = Query(10, description="Ending month (1-12)"),
    company: Optional[str] = Query(None, description="Company code (PCH, CHA, CLE, TRA, PAS) or None for consolidated")
):
    """
    Calculate Quick Ratio for trailing 12 months.
    Returns a 12-month trend of Quick Ratio values.
    """
    try:
        trend_data = []
        
        # Calculate Quick Ratio for each of the trailing 12 months
        for i in range(11, -1, -1):
            # Calculate the target month and year
            target_month = ending_month - i
            target_year = year
            
            # Handle year boundary
            if target_month <= 0:
                target_month += 12
                target_year -= 1
            
            try:
                # Get balance sheet data
                df = await run_in_threadpool(execute_quick_ratio_query, target_year, target_month, company)
                
                if df.empty:
                    continue
                
                # Filter for target month
                month_data = df[df['Period'] == target_month].copy()
                
                if month_data.empty:
                    continue
                
                # Calculate based on selected entity
                if company == "PAS":
                    # Consolidate PCH and CHA
                    pch_data = month_data[month_data['CompId'] == 'PCH']
                    cha_data = month_data[month_data['CompId'] == 'CHA']
                    
                    cash = abs(pch_data[pch_data['AcctType'] == 'Cash On Hand']['PeriodBalance'].sum()) + \
                           abs(cha_data[cha_data['AcctType'] == 'Cash On Hand']['PeriodBalance'].sum())
                    ar = abs(pch_data[pch_data['AcctType'] == 'Accounts Receivable']['PeriodBalance'].sum()) + \
                         abs(cha_data[cha_data['AcctType'] == 'Accounts Receivable']['PeriodBalance'].sum())
                    allowance = pch_data[pch_data['AcctType'] == 'Allowance for Bad Debts']['PeriodBalance'].sum() + \
                                cha_data[cha_data['AcctType'] == 'Allowance for Bad Debts']['PeriodBalance'].sum()
                    
                    ap = abs(pch_data[pch_data['AcctType'] == 'Accounts Payable']['PeriodBalance'].sum()) + \
                         abs(cha_data[cha_data['AcctType'] == 'Accounts Payable']['PeriodBalance'].sum())
                    accrued = abs(pch_data[pch_data['AcctType'] == 'Accrued Expenses']['PeriodBalance'].sum()) + \
                              abs(cha_data[cha_data['AcctType'] == 'Accrued Expenses']['PeriodBalance'].sum())
                    other_liabilities = abs(pch_data[pch_data['AcctType'] == 'Other Liabilities']['PeriodBalance'].sum()) + \
                                       abs(cha_data[cha_data['AcctType'] == 'Other Liabilities']['PeriodBalance'].sum())
                elif company:
                    # Single entity
                    entity_data = month_data[month_data['CompId'] == company]
                    
                    cash = abs(entity_data[entity_data['AcctType'] == 'Cash On Hand']['PeriodBalance'].sum())
                    ar = abs(entity_data[entity_data['AcctType'] == 'Accounts Receivable']['PeriodBalance'].sum())
                    allowance = entity_data[entity_data['AcctType'] == 'Allowance for Bad Debts']['PeriodBalance'].sum()
                    
                    ap = abs(entity_data[entity_data['AcctType'] == 'Accounts Payable']['PeriodBalance'].sum())
                    accrued = abs(entity_data[entity_data['AcctType'] == 'Accrued Expenses']['PeriodBalance'].sum())
                    other_liabilities = abs(entity_data[entity_data['AcctType'] == 'Other Liabilities']['PeriodBalance'].sum())
                else:
                    # All entities consolidated
                    cash = abs(month_data[month_data['AcctType'] == 'Cash On Hand']['PeriodBalance'].sum())
                    ar = abs(month_data[month_data['AcctType'] == 'Accounts Receivable']['PeriodBalance'].sum())
                    allowance = month_data[month_data['AcctType'] == 'Allowance for Bad Debts']['PeriodBalance'].sum()
                    
                    ap = abs(month_data[month_data['AcctType'] == 'Accounts Payable']['PeriodBalance'].sum())
                    accrued = abs(month_data[month_data['AcctType'] == 'Accrued Expenses']['PeriodBalance'].sum())
                    other_liabilities = abs(month_data[month_data['AcctType'] == 'Other Liabilities']['PeriodBalance'].sum())
                
                # Calculate Quick Ratio
                quick_assets = cash + ar - abs(allowance)
                current_liabilities = ap + accrued + other_liabilities
                quick_ratio = (quick_assets / current_liabilities) if current_liabilities != 0 else 0
                
                # Format month label
                month_names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
                month_label = f"{month_names[target_month - 1]} '{str(target_year)[-2:]}"
                
                # Detailed formula logging
                company_label = company if company else "Consolidated"
                logger.info(f"[QUICK-RATIO-FORMULA] {company_label} - {month_label}:")
                logger.info(f"  Quick Assets = Cash({cash:.0f}) + AR({ar:.0f}) - Allowance({abs(allowance):.0f}) = {quick_assets:.0f}")
                logger.info(f"  Current Liabilities = AP({ap:.0f}) + Accrued({accrued:.0f}) + Other Liab({other_liabilities:.0f}) = {current_liabilities:.0f}")
                logger.info(f"  Quick Ratio = {quick_assets:.0f} / {current_liabilities:.0f} = {quick_ratio:.2f}")
                
                # Continue with existing logic
                month_names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
                month_label = f"{month_names[target_month - 1]} '{str(target_year)[-2:]}"
                
                trend_data.append({
                    "month": month_label,
                    "quick_ratio": round(safe_numeric_value(quick_ratio), 2)
                })
                
                logger.info(f"[QUICK-RATIO-TREND] {month_label}: Quick Ratio={quick_ratio:.2f}")
                
            except Exception as e:
                logger.error(f"[QUICK-RATIO-TREND] Error calculating Quick Ratio for {target_year}-{target_month}: {str(e)}")
                continue
        
        return safe_json_serializable(trend_data)
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[QUICK-RATIO-TREND] Exception: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to calculate Quick Ratio trend: {str(e)}")

@app.get("/api/kpi/roe")
async def get_roe(
    year: int = Query(2025, description="Year"),
    month: int = Query(10, description="Month (1-12)"),
    company: Optional[str] = Query(None, description="Company code (PCH, CHA, CLE, TRA, PAS) or None for consolidated")
):
    """
    Calculate Return on Equity (ROE) for a specific period.
    ROE = (Net Income / Shareholders' Equity) * 100
    
    Returns ROE by entity and consolidated.
    """
    try:
        # Get GL and Balance Sheet data
        gl_df, bs_df = await run_in_threadpool(execute_roe_query, year, month, company)
        
        if gl_df.empty or bs_df.empty:
            raise HTTPException(status_code=404, detail="Insufficient data for ROE calculation")
        
        # Calculate Net Income using Balance Sheet data with MonthlyActivity
        # Filter for current year and specific period (month only, not YTD)
        current_year_bs = bs_df[bs_df['Year'] == year].copy()
        period_bs = current_year_bs[current_year_bs['Period'] == month].copy()
        
        roe_by_entity = {}
        
        # Determine entities to process
        if company == "PAS":
            entities = ['PCH', 'CHA']
        elif company:
            entities = [company]
        else:
            entities = period_bs['Entity'].unique().tolist()
        
        for entity in entities:
            # Get period Balance Sheet data for this entity (for this month only)
            entity_period = period_bs[period_bs['Entity'] == entity].copy()
            
            # Calculate Period Net Income using MonthlyActivity (for this period only)
            # MonthlyActivity has correct signs: Revenue positive, COGS negative (need to add)
            revenue = entity_period[entity_period['AcctClass'] == 'Sales']['MonthlyActivity'].sum()
            cogs = entity_period[entity_period['AcctClass'] == 'COGS']['MonthlyActivity'].sum()
            expenses = entity_period[entity_period['AcctClass'] == 'Expenses']['MonthlyActivity'].sum()
            income = entity_period[entity_period['AcctClass'] == 'Income']['MonthlyActivity'].sum()
            taxes = entity_period[entity_period['AcctClass'] == 'Taxes']['MonthlyActivity'].sum()
            net_income = revenue + cogs - expenses + income - taxes
            
            logger.info(f"[ROE-DEBUG] {entity} Period {month}: Rev=${revenue:,.0f}, COGS=${cogs:,.0f}, Exp=${expenses:,.0f}, Inc=${income:,.0f}, Tax=${taxes:,.0f}, NI=${net_income:,.0f}")
            
            # Get Equity from Balance Sheet (use PeriodBalance for the ending period)
            entity_bs_end = current_year_bs[(current_year_bs['Entity'] == entity) & (current_year_bs['Period'] == month)].copy()
            equity = entity_bs_end[entity_bs_end['AcctClass'] == 'Equity']['PeriodBalance'].sum()
            
            # Calculate ROE
            roe = safe_division(net_income * 100, equity)
            
            roe_by_entity[entity] = {
                "entity": entity,
                "net_income": safe_numeric_value(net_income),
                "shareholders_equity": safe_numeric_value(equity),
                "roe": safe_numeric_value(roe)
            }
            
            logger.info(f"[ROE] {entity}: Net Income=${net_income:,.0f}, Equity=${equity:,.0f}, ROE={roe:.2f}%")
        
        # Calculate consolidated if needed
        consolidated = None
        if company == "PAS" or not company:
            total_net_income = sum(e['net_income'] for e in roe_by_entity.values())
            total_equity = sum(e['shareholders_equity'] for e in roe_by_entity.values())
            consolidated_roe = safe_division(total_net_income * 100, total_equity)
            
            consolidated = {
                "entity": "Consolidated",
                "net_income": safe_numeric_value(total_net_income),
                "shareholders_equity": safe_numeric_value(total_equity),
                "roe": safe_numeric_value(consolidated_roe)
            }
            
            logger.info(f"[ROE] Consolidated: Net Income=${total_net_income:,.0f}, Equity=${total_equity:,.0f}, ROE={consolidated_roe:.2f}%")
        
        result = {
            "roe_by_entity": roe_by_entity,
            "consolidated": consolidated,
            "details": {
                "year": year,
                "month": month,
                "previous_year": year - 1,
                "previous_month": month - 1 if month > 1 else 12
            }
        }
        
        return safe_json_serializable(result)
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[ROE] Exception: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to calculate ROE: {str(e)}")

@app.get("/api/kpi/roe-trend")
async def get_roe_trend(
    year: int = Query(2025, description="Ending year"),
    ending_month: int = Query(10, description="Ending month (1-12)"),
    company: Optional[str] = Query(None, description="Company code (PCH, CHA, CLE, TRA, PAS) or None for consolidated")
):
    """
    Calculate ROE trend for trailing 12 months.
    Returns a 12-month trend of ROE values.
    OPTIMIZED: Fetches all data in one query.
    """
    try:
        # Fetch all data at once (12 months worth)
        gl_df, bs_df = await run_in_threadpool(execute_roe_query_range, year, ending_month, 12, company)
        
        if gl_df.empty or bs_df.empty:
            return []
        
        trend_data = []
        
        # Calculate ROE for each of the trailing 12 months (now all in memory)
        for i in range(11, -1, -1):
            # Calculate the target month and year
            target_month = ending_month - i
            target_year = year
            
            # Handle year boundary
            if target_month <= 0:
                target_month += 12
                target_year -= 1
            
            try:
                # Filter data for this specific month (in-memory, no DB query)
                month_bs = bs_df[(bs_df['Period'] == target_month) & (bs_df['Year'] == target_year)].copy()
                
                if month_bs.empty:
                    continue
                
                # Calculate Period Net Income for target month only using MonthlyActivity from Balance Sheet
                current_year_bs = bs_df[bs_df['Year'] == target_year].copy()
                period_bs = current_year_bs[current_year_bs['Period'] == target_month].copy()
                
                # Determine entities based on company filter
                if company == "PAS":
                    # Consolidate PCH and CHA
                    pch_bs_period = period_bs[period_bs['Entity'] == 'PCH']
                    cha_bs_period = period_bs[period_bs['Entity'] == 'CHA']
                    
                    pch_revenue = pch_bs_period[pch_bs_period['AcctType'].str.lower() == 'sales third party']['MonthlyActivity'].sum()
                    pch_cogs = pch_bs_period[pch_bs_period['AcctType'].str.lower() == 'cost of goods sold third party']['MonthlyActivity'].sum()
                    pch_expenses = pch_bs_period[pch_bs_period['AcctClass'] == 'Expenses']['MonthlyActivity'].sum()
                    pch_income = pch_bs_period[pch_bs_period['AcctClass'] == 'Income']['MonthlyActivity'].sum()
                    pch_taxes = pch_bs_period[pch_bs_period['AcctClass'] == 'Taxes']['MonthlyActivity'].sum()
                    
                    cha_revenue = cha_bs_period[cha_bs_period['AcctType'].str.lower() == 'sales third party']['MonthlyActivity'].sum()
                    cha_cogs = cha_bs_period[cha_bs_period['AcctType'].str.lower() == 'cost of goods sold third party']['MonthlyActivity'].sum()
                    cha_expenses = cha_bs_period[cha_bs_period['AcctClass'] == 'Expenses']['MonthlyActivity'].sum()
                    cha_income = cha_bs_period[cha_bs_period['AcctClass'] == 'Income']['MonthlyActivity'].sum()
                    cha_taxes = cha_bs_period[cha_bs_period['AcctClass'] == 'Taxes']['MonthlyActivity'].sum()
                    
                    # Debug Income accounts for July 2025 (Period 7)
                    if target_month == 7:
                        pch_income_accounts = pch_bs_period[pch_bs_period['AcctClass'] == 'Income'][['AcctId', 'AcctName', 'AcctType', 'MonthlyActivity']]
                        cha_income_accounts = cha_bs_period[cha_bs_period['AcctClass'] == 'Income'][['AcctId', 'AcctName', 'AcctType', 'MonthlyActivity']]
                        
                        logger.info(f"[ROE-INCOME-DEBUG] PCH Period 7 Income Accounts:")
                        for _, acc in pch_income_accounts.iterrows():
                            logger.info(f"  {acc['AcctId']} - {acc['AcctName']} ({acc['AcctType']}): ${acc['MonthlyActivity']:,.2f}")
                        
                        logger.info(f"[ROE-INCOME-DEBUG] CHA Period 7 Income Accounts:")
                        for _, acc in cha_income_accounts.iterrows():
                            logger.info(f"  {acc['AcctId']} - {acc['AcctName']} ({acc['AcctType']}): ${acc['MonthlyActivity']:,.2f}")
                        
                        logger.info(f"[ROE-INCOME-DEBUG] PCH total income sum: ${pch_income:,.2f}")
                        logger.info(f"[ROE-INCOME-DEBUG] CHA total income sum: ${cha_income:,.2f}")
                    
                    pch_ni = pch_revenue + pch_cogs - pch_expenses - pch_income - pch_taxes
                    cha_ni = cha_revenue + cha_cogs - cha_expenses - cha_income - cha_taxes
                    net_income = pch_ni + cha_ni
                    
                    # Log detailed breakdown for PCH
                    logger.info(f"[ROE-TREND-DEBUG] PCH Period {target_month}: Rev=${pch_revenue:,.0f}, COGS=${pch_cogs:,.0f}, Exp=${pch_expenses:,.0f}, Inc=${pch_income:,.0f}, Tax=${pch_taxes:,.0f}")
                    logger.info(f"[ROE-TREND-DEBUG] PCH Formula: ${pch_revenue:,.0f} + ${pch_cogs:,.0f} - ${pch_expenses:,.0f} - ${pch_income:,.0f} - ${pch_taxes:,.0f} = ${pch_ni:,.0f}")
                    
                    # Log detailed breakdown for CHA
                    logger.info(f"[ROE-TREND-DEBUG] CHA Period {target_month}: Rev=${cha_revenue:,.0f}, COGS=${cha_cogs:,.0f}, Exp=${cha_expenses:,.0f}, Inc=${cha_income:,.0f}, Tax=${cha_taxes:,.0f}")
                    logger.info(f"[ROE-TREND-DEBUG] CHA Formula: ${cha_revenue:,.0f} + ${cha_cogs:,.0f} - ${cha_expenses:,.0f} - ${cha_income:,.0f} - ${cha_taxes:,.0f} = ${cha_ni:,.0f}")
                    
                    # Log PAS total
                    logger.info(f"[ROE-TREND-DEBUG] PAS Total Period {target_month}: PCH NI=${pch_ni:,.0f} + CHA NI=${cha_ni:,.0f} = ${net_income:,.0f}")
                    
                    pch_bs = month_bs[month_bs['Entity'] == 'PCH']
                    cha_bs = month_bs[month_bs['Entity'] == 'CHA']
                    equity = pch_bs[pch_bs['AcctClass'] == 'Equity']['PeriodBalance'].sum() + \
                             cha_bs[cha_bs['AcctClass'] == 'Equity']['PeriodBalance'].sum()
                    
                elif company:
                    # Single entity
                    entity_bs_period = period_bs[period_bs['Entity'] == company]
                    
                    revenue = entity_bs_period[entity_bs_period['AcctType'].str.lower() == 'sales third party']['MonthlyActivity'].sum()
                    cogs = entity_bs_period[entity_bs_period['AcctType'].str.lower() == 'cost of goods sold third party']['MonthlyActivity'].sum()
                    expenses = entity_bs_period[entity_bs_period['AcctClass'] == 'Expenses']['MonthlyActivity'].sum()
                    income = entity_bs_period[entity_bs_period['AcctClass'] == 'Income']['MonthlyActivity'].sum()
                    taxes = entity_bs_period[entity_bs_period['AcctClass'] == 'Taxes']['MonthlyActivity'].sum()
                    net_income = revenue + cogs - expenses - income - taxes
                    
                    entity_bs = month_bs[month_bs['Entity'] == company]
                    equity = entity_bs[entity_bs['AcctClass'] == 'Equity']['PeriodBalance'].sum()
                else:
                    # All entities consolidated
                    revenue = period_bs[period_bs['AcctType'].str.lower() == 'sales third party']['MonthlyActivity'].sum()
                    cogs = period_bs[period_bs['AcctType'].str.lower() == 'cost of goods sold third party']['MonthlyActivity'].sum()
                    expenses = period_bs[period_bs['AcctClass'] == 'Expenses']['MonthlyActivity'].sum()
                    income = period_bs[period_bs['AcctClass'] == 'Income']['MonthlyActivity'].sum()
                    taxes = period_bs[period_bs['AcctClass'] == 'Taxes']['MonthlyActivity'].sum()
                    net_income = revenue + cogs - expenses - income - taxes
                    
                    equity = month_bs[month_bs['AcctClass'] == 'Equity']['PeriodBalance'].sum()
                
                # Calculate ROE
                roe = safe_division(net_income * 100, equity)
                
                # Format month label
                month_names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
                month_label = f"{month_names[target_month - 1]} '{str(target_year)[-2:]}"
                
                trend_data.append({
                    "month": month_label,
                    "roe": round(safe_numeric_value(roe), 1)
                })
                
            except Exception as e:
                logger.error(f"[ROE-TREND] Error calculating ROE for {target_year}-{target_month}: {str(e)}")
                continue
        
        return safe_json_serializable(trend_data)
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[ROE-TREND] Exception: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to calculate ROE trend: {str(e)}")

# ==============================================================================
# INVENTORY ENDPOINT
# ==============================================================================
@app.get("/api/inventory/data")
async def get_inventory_data(
    year: int = Query(..., description="Fiscal year"),
    period: int = Query(..., description="GL period (1-12)"),
    company: str = Query(..., description="Company filter (PAS, PCH, CHA, CLE, TRA)")
):
    """
    Get detailed inventory data with multiple costing methods and DIO (Days Inventory Outstanding).
    Returns point-in-time inventory balances as of the specified period.
    Only includes GL accounts starting with '1'.
    DIO is calculated per item+location based on trailing 3-month COGS from that location.
    """
    start_time = time.time()
    
    try:
        # Handle PAS (combined PCH + CHA) request
        if company == "PAS":
            companies_to_query = ["PCH", "CHA"]
        else:
            companies_to_query = [company]
        
        all_data = []
        logger.info(f"[INVENTORY-DATA] Company={company}, Will query: {companies_to_query}, Year={year}, Period={period}")
        
        # Calculate the 3-month lookback period for DIO calculation
        # We look back 3 months from the selected period
        if period >= 3:
            start_year = year
            start_period = period - 2
            end_year = year
            end_period = period
        elif period == 2:
            # Need to go back to prior year for one month
            start_year = year - 1
            start_period = 12
            end_year = year
            end_period = period
        else:  # period == 1
            # Need to go back to prior year for two months
            start_year = year - 1
            start_period = 11
            end_year = year
            end_period = period
        
        for comp in companies_to_query:
            logger.info(f"[INVENTORY-DATA] Starting iteration for company: {comp}")
            engine = engines.get(comp)
            if not engine:
                raise HTTPException(status_code=400, detail=f"Invalid company: {comp}")
        
            # Query with CTE for trailing 3-month COGS by item+location for DIO calculation
            query = text("""
            WITH ItemLocationCOGS AS (
                -- Calculate trailing 3-month COGS (shipments) by item and location
                SELECT 
                    ItemId,
                    LocId,
                    SUM(
                        CASE 
                            WHEN Source IN (76, 78, 79, 81, 82, 88) 
                            THEN ABS(ISNULL(CostExt, 0))
                            ELSE 0
                        END
                    ) AS ThreeMonthCOGS
                FROM tblInHistDetail
                WHERE PostRun IS NOT NULL
                  AND ISNULL(DropShipYn, 0) = 0
                  AND (
                      (SumYear = :start_year AND GLPeriod >= :start_period)
                      OR (SumYear > :start_year AND SumYear < :end_year)
                      OR (SumYear = :end_year AND GLPeriod <= :end_period)
                  )
                GROUP BY ItemId, LocId
            )
            SELECT
                :company AS Company,
                T3.GLAcctInv,
                T3.Descr,
                T4.ItemId,
                T4.LocId,
                T5.Descr AS ItemDescr,
                T5.ProductLine,
                T5.SalesCat,
                ROUND(
                    SUM(
                        CASE 
                            WHEN T4.Source = 18 AND T7.HistSeqNum_Rcpt IS NULL 
                                THEN (ISNULL(T4.Qty, 0) * ISNULL(T4.ConvFactor, 1))
                            WHEN T4.Source IN (13, 20, 21, 31) THEN (ISNULL(T4.Qty, 0) * ISNULL(T4.ConvFactor, 1))
                            WHEN T4.Source IN (76, 78, 79, 81, 82, 88) THEN (ISNULL(T4.Qty, 0) * ISNULL(T4.ConvFactor, 1)) * -1
                            ELSE 0
                        END
                    ),
                    1
                ) AS BalanceQty,
                ROUND(
                    SUM(
                        CASE 
                            WHEN T4.Source = 18 AND T7.HistSeqNum_Rcpt IS NULL 
                                THEN (ISNULL(T4.Qty, 0) * ISNULL(T4.ConvFactor, 1))
                            WHEN T4.Source IN (13, 20, 21, 31) THEN (ISNULL(T4.Qty, 0) * ISNULL(T4.ConvFactor, 1))
                            WHEN T4.Source IN (76, 78, 79, 81, 82, 88) THEN (ISNULL(T4.Qty, 0) * ISNULL(T4.ConvFactor, 1)) * -1
                            ELSE 0
                        END * CONVERT(decimal(18,2), ISNULL(T2.CostStd, 0))
                    ),
                    2
                ) AS TotalValue_Standard,
                ROUND(
                    SUM(
                        CASE 
                            WHEN T4.Source = 18 AND T7.HistSeqNum_Rcpt IS NULL 
                                THEN (ISNULL(T4.Qty, 0) * ISNULL(T4.ConvFactor, 1))
                            WHEN T4.Source IN (13, 20, 21, 31) THEN (ISNULL(T4.Qty, 0) * ISNULL(T4.ConvFactor, 1))
                            WHEN T4.Source IN (76, 78, 79, 81, 82, 88) THEN (ISNULL(T4.Qty, 0) * ISNULL(T4.ConvFactor, 1)) * -1
                            ELSE 0
                        END * CONVERT(decimal(18,2), ISNULL(T2.CostAvg, 0))
                    ),
                    2
                ) AS TotalValue_Average,
                ROUND(
                    SUM(
                        CASE 
                            WHEN T4.Source = 18 AND T7.HistSeqNum_Rcpt IS NULL 
                                THEN (ISNULL(T4.Qty, 0) * ISNULL(T4.ConvFactor, 1))
                            WHEN T4.Source IN (13, 20, 21, 31) THEN (ISNULL(T4.Qty, 0) * ISNULL(T4.ConvFactor, 1))
                            WHEN T4.Source IN (76, 78, 79, 81, 82, 88) THEN (ISNULL(T4.Qty, 0) * ISNULL(T4.ConvFactor, 1)) * -1
                            ELSE 0
                        END * CONVERT(decimal(18,2), ISNULL(T2.CostLast, 0))
                    ),
                    2
                ) AS TotalValue_Last,
                ROUND(
                    SUM(
                        CASE 
                            WHEN T4.Source = 18 AND T7.HistSeqNum_Rcpt IS NULL 
                                THEN (ISNULL(T4.Qty, 0) * ISNULL(T4.ConvFactor, 1))
                            WHEN T4.Source IN (13, 20, 21, 31) THEN (ISNULL(T4.Qty, 0) * ISNULL(T4.ConvFactor, 1))
                            WHEN T4.Source IN (76, 78, 79, 81, 82, 88) THEN (ISNULL(T4.Qty, 0) * ISNULL(T4.ConvFactor, 1)) * -1
                            ELSE 0
                        END * CONVERT(decimal(18,2), ISNULL(T2.CostBase, 0))
                    ),
                    2
                ) AS TotalValue_Base,
                ROUND(
                    SUM(
                        CASE 
                            WHEN T4.Source = 18 AND T7.HistSeqNum_Rcpt IS NULL 
                                THEN (ISNULL(T4.Qty, 0) * ISNULL(T4.ConvFactor, 1))
                            WHEN T4.Source IN (13, 20, 21, 31) THEN (ISNULL(T4.Qty, 0) * ISNULL(T4.ConvFactor, 1))
                            WHEN T4.Source IN (76, 78, 79, 81, 82, 88) THEN (ISNULL(T4.Qty, 0) * ISNULL(T4.ConvFactor, 1)) * -1
                            ELSE 0
                        END * CONVERT(decimal(18,2), ISNULL(T2.CostLandedLast, 0))
                    ),
                    2
                ) AS TotalValue_Landed,
                ROUND(
                    SUM(
                        CASE 
                            WHEN T4.Source = 18 AND T7.HistSeqNum_Rcpt IS NULL 
                                THEN ISNULL(T4.CostExt, 0)
                            WHEN T4.Source IN (13, 20, 21, 31) 
                                THEN ISNULL(T4.CostExt, 0)
                            WHEN T4.Source IN (76, 78, 79, 81, 82, 88, 200) 
                                THEN ISNULL(T4.CostExt, 0) * -1
                            ELSE 0
                        END
                    ),
                    2
                ) AS TotalValue_FIFO,
                -- 3-month COGS for DIO calculation
                ISNULL(COGS.ThreeMonthCOGS, 0) AS ThreeMonthCOGS,
                -- DIO calculation: (Inventory Value / Annualized COGS) * 365
                -- Annualized = 3-month COGS * 4
                CASE 
                    WHEN ISNULL(COGS.ThreeMonthCOGS, 0) > 0 THEN
                        ROUND(
                            (
                                ROUND(
                                    SUM(
                                        CASE 
                                            WHEN T4.Source = 18 AND T7.HistSeqNum_Rcpt IS NULL 
                                                THEN ISNULL(T4.CostExt, 0)
                                            WHEN T4.Source IN (13, 20, 21, 31) 
                                                THEN ISNULL(T4.CostExt, 0)
                                            WHEN T4.Source IN (76, 78, 79, 81, 82, 88, 200) 
                                                THEN ISNULL(T4.CostExt, 0) * -1
                                            ELSE 0
                                        END
                                    ),
                                    2
                                ) / (ISNULL(COGS.ThreeMonthCOGS, 0) * 4)
                            ) * 365,
                            1
                        )
                    ELSE NULL
                END AS DIO
            FROM
                tblInHistDetail AS T4
                INNER JOIN tblInItemLoc AS T2 
                    ON T4.ItemId = T2.ItemId 
                    AND T4.LocId = T2.LocId
                INNER JOIN tblInGLAcct AS T3 
                    ON T2.GLAcctCode = T3.GLAcctCode
                INNER JOIN tblInItem AS T5 
                    ON T4.ItemId = T5.ItemId
                LEFT JOIN (
                    SELECT DISTINCT HistSeqNum_Rcpt
                    FROM tblInHistDetail
                    WHERE HistSeqNum_Rcpt IS NOT NULL
                ) AS T7 ON T7.HistSeqNum_Rcpt = T4.HistSeqNum
                LEFT JOIN ItemLocationCOGS AS COGS
                    ON T4.ItemId = COGS.ItemId
                    AND T4.LocId = COGS.LocId
        WHERE
                T3.GLAcctInv LIKE '1%'
                AND T4.PostRun IS NOT NULL
                AND ISNULL(T4.DropShipYn, 0) = 0
                AND (
                    (T4.SumYear < :year)
                    OR (T4.SumYear = :year AND T4.GLPeriod <= :period)
                )
            GROUP BY
                T3.GLAcctInv,
                T3.Descr,
                T4.ItemId,
                T4.LocId,
                T5.Descr,
                T5.ProductLine,
                T5.SalesCat,
                COGS.ThreeMonthCOGS
            ORDER BY
                T3.GLAcctInv,
                T4.ItemId,
                T4.LocId
        """)
        
            with engine.connect() as conn:
                result = conn.execute(
                    query,
                    {
                        "year": year,
                        "period": period,
                        "company": comp,
                        "start_year": start_year,
                        "start_period": start_period,
                        "end_year": end_year,
                        "end_period": end_period
                    }
                )
                
                rows = result.fetchall()
                columns = result.keys()
                
                data = [dict(zip(columns, row)) for row in rows]
                logger.info(f"[INVENTORY-DATA] Company {comp} returned {len(data)} rows")
                all_data.extend(data)
                logger.info(f"[INVENTORY-DATA] Total rows in all_data after {comp}: {len(all_data)}")
        
        # Return combined data with Company identifier for each row
        final_data = all_data
        logger.info(f"[INVENTORY-DATA] Final result: {len(final_data)} total rows from {len(companies_to_query)} companies")
        
        elapsed = time.time() - start_time
        logger.info(f"[INVENTORY] Retrieved {len(final_data)} rows in {elapsed:.2f}s")
        
        return final_data
        
    except Exception as e:
        logger.error(f"[INVENTORY] Error during query for company={company}: {str(e)}")
        logger.error(f"[INVENTORY] companies_to_query was: {companies_to_query if 'companies_to_query' in locals() else 'not set'}")
        logger.error(traceback.format_exc())
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/inventory/dio-drilldown")
async def get_dio_drilldown(
    company: str = Query(..., description="Company filter (PAS, PCH, CHA, CLE, TRA)"),
    year: int = Query(..., description="Selected year"),
    period: int = Query(..., description="Selected month (1-12)"),
    item_id: str = Query(..., description="Item ID to drill down"),
    loc_id: str = Query(..., description="Location ID")
):
    """
    Get DIO drill-down data showing the COGS history records by period
    for a specific item/location in the trailing 3-month period.
    Returns inventory history records with shipment source codes.
    """
    start_time = time.time()
    
    try:
        # Calculate trailing 3-month period (current month + 2 prior months)
        end_year = year
        end_period = period
        
        # Calculate start of 3-month window
        if period >= 3:
            start_year = year
            start_period = period - 2
        elif period == 2:
            start_year = year - 1
            start_period = 12
        elif period == 1:
            start_year = year - 1
            start_period = 11
        else:
            start_year = year
            start_period = 1
        
        # Handle PAS (combined PCH + CHA) request
        if company == "PAS":
            companies_to_query = ["PCH", "CHA"]
        else:
            companies_to_query = [company]
        
        all_data = []
        
        # Source code descriptions
        source_descriptions = {
            76: "SO Shipment",
            78: "SO Credit",
            79: "SO Debit",
            81: "AR Invoice",
            82: "AR Credit",
            88: "WO Shipment"
        }
        
        for comp in companies_to_query:
            engine = engines.get(comp)
            if not engine:
                continue
            
            query = text("""
                SELECT 
                    :company AS Company,
                    T4.ItemId,
                    T4.LocId,
                    T4.SumYear,
                    T4.GLPeriod,
                    T4.Source,
                    T4.PostRun,
                    ROUND(SUM(ISNULL(T4.Qty, 0) * ISNULL(T4.ConvFactor, 1)), 2) AS Qty,
                    ROUND(SUM(ABS(ISNULL(T4.CostExt, 0))), 2) AS CostExt
                FROM tblInHistDetail AS T4
                WHERE T4.ItemId = :item_id
                  AND T4.LocId = :loc_id
                  AND T4.Source IN (76, 78, 79, 81, 82, 88)
                  AND T4.PostRun IS NOT NULL
                  AND ISNULL(T4.DropShipYn, 0) = 0
                  AND (
                      (T4.SumYear = :start_year AND T4.GLPeriod >= :start_period)
                      OR (T4.SumYear > :start_year AND T4.SumYear < :end_year)
                      OR (T4.SumYear = :end_year AND T4.GLPeriod <= :end_period)
                  )
                GROUP BY T4.ItemId, T4.LocId, T4.SumYear, T4.GLPeriod, T4.Source, T4.PostRun
                ORDER BY T4.SumYear DESC, T4.GLPeriod DESC, T4.PostRun
            """)
            
            with engine.connect() as conn:
                result = conn.execute(query, {
                    "company": comp,
                    "item_id": item_id,
                    "loc_id": loc_id,
                    "start_year": start_year,
                    "start_period": start_period,
                    "end_year": end_year,
                    "end_period": end_period
                })
                
                rows = result.fetchall()
                columns = result.keys()
                
                for row in rows:
                    record = dict(zip(columns, row))
                    # Add source description
                    source_code = record.get('Source')
                    record['SourceDesc'] = source_descriptions.get(source_code, f"Source {source_code}")
                    all_data.append(record)
        
        elapsed = time.time() - start_time
        logger.info(f"[DIO-DRILLDOWN] Retrieved {len(all_data)} records for {item_id}/{loc_id} in {elapsed:.2f}s")
        
        return all_data
        
    except Exception as e:
        logger.error(f"[DIO-DRILLDOWN] Error: {str(e)}")
        logger.error(traceback.format_exc())
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/inventory/expired-lots")
async def get_expired_lots(
    company: str = Query(..., description="Company filter (PAS, PCH, CHA, CLE, TRA)")
):
    """
    Get inventory lots that have expired (ExpDate <= today) with remaining quantity.
    Returns items with non-zero quantities and lot numbers.
    """
    start_time = time.time()
    
    try:
        # Handle PAS (combined PCH + CHA) request
        if company == "PAS":
            companies_to_query = ["PCH", "CHA"]
        else:
            companies_to_query = [company]
        
        all_data = []
        logger.info(f"[EXPIRED-LOTS] Company={company}, Will query: {companies_to_query}")
        
        for comp in companies_to_query:
            logger.info(f"[EXPIRED-LOTS] Starting iteration for company: {comp}")
            engine = engines.get(comp)
            if not engine:
                raise HTTPException(status_code=400, detail=f"Invalid company: {comp}")
        
            query = text("""
                SELECT
                    :company AS Company,
                    qoh.ItemId,
                    qoh.LocId,
                    qoh.LotNum,
                    ill.InitialDate,
                    il.MFGDate,
                    ill.ExpDate,
                    SUM(
                        ISNULL(qoh.Qty, 0) - ISNULL(qoh.InvoicedQty, 0) - ISNULL(qoh.RemoveQty, 0)
                    ) AS TotalQuantity,
                    ROUND(
                        SUM(
                            (ISNULL(qoh.Qty, 0) - ISNULL(qoh.InvoicedQty, 0) - ISNULL(qoh.RemoveQty, 0)) * ISNULL(qoh.Cost, 0)
                        ),
                        2
                    ) AS TotalCostBalance
                FROM tblInQtyOnHand qoh
                LEFT JOIN tblInItemLot il ON qoh.ItemId = il.ItemId AND qoh.LotNum = il.LotNum
                LEFT JOIN tblInItemLocLot ill ON qoh.ItemId = ill.ItemId AND qoh.LotNum = ill.LotNum AND qoh.LocId = ill.LocId
                WHERE qoh.LotNum <> '0'
                    AND ill.ExpDate <= CAST(GETDATE() AS DATE)
                GROUP BY
                    qoh.ItemId,
                    qoh.LocId,
                    qoh.LotNum,
                    ill.InitialDate,
                    il.MFGDate,
                    ill.ExpDate
                HAVING
                    SUM(ISNULL(qoh.Qty, 0) - ISNULL(qoh.InvoicedQty, 0) - ISNULL(qoh.RemoveQty, 0)) <> 0
                ORDER BY ill.ExpDate
            """)
        
            with engine.connect() as conn:
                result = conn.execute(
                    query,
                    {"company": comp}
                )
                
                rows = result.fetchall()
                columns = result.keys()
                
                data = [dict(zip(columns, row)) for row in rows]
                logger.info(f"[EXPIRED-LOTS] Company {comp} returned {len(data)} rows")
                all_data.extend(data)
                logger.info(f"[EXPIRED-LOTS] Total rows in all_data after {comp}: {len(all_data)}")
        
        # Sort all combined data by ExpDate
        final_data = sorted(all_data, key=lambda x: x.get('ExpDate') or '9999-12-31')
        logger.info(f"[EXPIRED-LOTS] Final result: {len(final_data)} total rows from {len(companies_to_query)} companies, sorted by ExpDate")
        
        elapsed = time.time() - start_time
        logger.info(f"[EXPIRED-LOTS] Retrieved {len(final_data)} rows in {elapsed:.2f}s")
        
        return final_data
        
    except Exception as e:
        logger.error(f"[EXPIRED-LOTS] Error during query for company={company}: {str(e)}")
        logger.error(traceback.format_exc())
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/inventory/ttm-total")
async def get_inventory_ttm_total(
    year: int = Query(..., description="Fiscal year"),
    ending_month: int = Query(..., description="Ending month (1-12)"),
    company: str = Query(..., description="Company filter (PAS, PCH, CHA, CLE, TRA)"),
    costing_method: str = Query("Standard", description="Costing method (Standard, Average, Last, Base, Landed)")
):
    """
    Get trailing twelve months total inventory value.
    Returns 12 months of total combined inventory values.
    """
    start_time = time.time()
    
    try:
        # Handle PAS (combined PCH + CHA) request
        if company == "PAS":
            companies_to_query = ["PCH", "CHA"]
        else:
            companies_to_query = [company]
        
        # Map costing method to column calculation
        cost_column_map = {
            "Standard": "CONVERT(decimal(18,2), ISNULL(T2.CostStd, 0))",
            "Average": "CONVERT(decimal(18,2), ISNULL(T2.CostAvg, 0))",
            "Last": "CONVERT(decimal(18,2), ISNULL(T2.CostLast, 0))",
            "Base": "CONVERT(decimal(18,2), ISNULL(T2.CostBase, 0))",
            "Landed": "CONVERT(decimal(18,2), ISNULL(T2.CostLandedLast, 0))",
            "FIFO": "1"
        }
        
        cost_column = cost_column_map.get(costing_method, cost_column_map["Standard"])
        
        ttm_data = {}  # Use dict to aggregate by month
        month_names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
        
        # Calculate 12 months backwards from ending_month
        for i in range(11, -1, -1):
            month_offset = ending_month - i
            target_year = year
            target_month = month_offset
            
            if month_offset <= 0:
                target_year = year - 1
                target_month = 12 + month_offset
            
            month_label = f"{month_names[target_month - 1]} '{str(target_year)[-2:]}"
            ttm_data[month_label] = 0.0
            
            for comp in companies_to_query:
                engine = engines.get(comp)
                if not engine:
                    continue
                
                try:
                    # Special handling for FIFO - use CostExt directly
                    if costing_method == "FIFO":
                        query = text("""
                        SELECT
                            ROUND(
                                SUM(
                                    CASE 
                                        WHEN T4.Source = 18 AND T6.HistSeqNum_Rcpt IS NULL 
                                            THEN ISNULL(T4.CostExt, 0)
                                        WHEN T4.Source IN (13, 20, 21, 31) 
                                            THEN ISNULL(T4.CostExt, 0)
                                        WHEN T4.Source IN (76, 78, 79, 81, 82, 88, 200) 
                                            THEN ISNULL(T4.CostExt, 0) * -1
                                        ELSE 0
                                    END
                                ),
                                2
                            ) AS TotalValue
                        FROM
                            tblInHistDetail AS T4
                            INNER JOIN tblInItemLoc AS T2 
                                ON T4.ItemId = T2.ItemId 
                                AND T4.LocId = T2.LocId
                            INNER JOIN tblInGLAcct AS T3 
                                ON T2.GLAcctCode = T3.GLAcctCode
                            LEFT JOIN (
                                SELECT DISTINCT HistSeqNum_Rcpt
                                FROM tblInHistDetail
                                WHERE HistSeqNum_Rcpt IS NOT NULL
                            ) AS T6 ON T6.HistSeqNum_Rcpt = T4.HistSeqNum
                        WHERE
                            T3.GLAcctInv LIKE '1%'
                            AND T4.PostRun IS NOT NULL
                            AND ISNULL(T4.DropShipYn, 0) = 0
                            AND (
                                (T4.SumYear < :year)
                                OR (T4.SumYear = :year AND T4.GLPeriod <= :period)
                            )
                        """)
                    else:
                        query = text(f"""
                        SELECT
                            ROUND(
                                SUM(
                                    CASE 
                                        WHEN T4.Source = 18 AND T6.HistSeqNum_Rcpt IS NULL 
                                            THEN (ISNULL(T4.Qty, 0) * ISNULL(T4.ConvFactor, 1))
                                        WHEN T4.Source IN (13, 20, 21, 31) THEN (ISNULL(T4.Qty, 0) * ISNULL(T4.ConvFactor, 1))
                                        WHEN T4.Source IN (76, 78, 79, 81, 82, 88) THEN (ISNULL(T4.Qty, 0) * ISNULL(T4.ConvFactor, 1)) * -1
                                        ELSE 0
                                    END * {cost_column}
                                ),
                                2
                            ) AS TotalValue
                        FROM
                            tblInHistDetail AS T4
                            INNER JOIN tblInItemLoc AS T2 
                                ON T4.ItemId = T2.ItemId 
                                AND T4.LocId = T2.LocId
                            INNER JOIN tblInGLAcct AS T3 
                                ON T2.GLAcctCode = T3.GLAcctCode
                            LEFT JOIN (
                                SELECT DISTINCT HistSeqNum_Rcpt
                                FROM tblInHistDetail
                                WHERE HistSeqNum_Rcpt IS NOT NULL
                            ) AS T6 ON T6.HistSeqNum_Rcpt = T4.HistSeqNum
                        WHERE
                            T3.GLAcctInv LIKE '1%'
                            AND T4.PostRun IS NOT NULL
                            AND ISNULL(T4.DropShipYn, 0) = 0
                            AND (
                                (T4.SumYear < :year)
                            OR (T4.SumYear = :year AND T4.GLPeriod <= :period)
                        )
                        """)
                
                    with engine.connect() as conn:
                        result = conn.execute(
                            query,
                            {
                                "year": target_year,
                                "period": target_month
                            }
                        )
                        
                        row = result.fetchone()
                        total_value = float(row[0]) if row and row[0] else 0.0
                        ttm_data[month_label] += total_value
                    
                except Exception as e:
                    logger.error(f"[INVENTORY-TTM] Error for {comp} {target_year}-{target_month}: {str(e)}")
        
        # Convert dict back to list
        ttm_result = [{"month": month, "totalValue": round(value, 2)} for month, value in ttm_data.items()]
        
        elapsed = time.time() - start_time
        logger.info(f"[INVENTORY-TTM] Retrieved TTM data in {elapsed:.2f}s")
        
        return ttm_result
        
    except Exception as e:
        logger.error(f"[INVENTORY-TTM] Error: {str(e)}")
        logger.error(traceback.format_exc())
        raise HTTPException(status_code=500, detail=f"Failed to fetch TTM inventory data: {str(e)}")

@app.get("/api/inventory/ttm-cogs-adj")
async def get_inventory_ttm_cogs_adjustments(
    year: int = Query(..., description="Fiscal year"),
    ending_month: int = Query(..., description="Ending month (1-12)"),
    company: str = Query(..., description="Company filter (PAS, PCH, CHA, CLE, TRA)")
):
    """
    Get trailing twelve months COGS adjustments.
    Returns 12 months of COGS adjustment totals from Source='200' records.
    """
    start_time = time.time()
    
    try:
        # Handle PAS (combined PCH + CHA) request
        if company == "PAS":
            companies_to_query = ["PCH", "CHA"]
        else:
            companies_to_query = [company]
        
        ttm_data = {}  # Use dict to aggregate by month
        month_names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
        
        # Calculate 12 months backwards from ending_month
        for i in range(11, -1, -1):
            month_offset = ending_month - i
            target_year = year
            target_month = month_offset
            
            if month_offset <= 0:
                target_year = year - 1
                target_month = 12 + month_offset
            
            month_label = f"{month_names[target_month - 1]} '{str(target_year)[-2:]}"
            ttm_data[month_label] = 0.0
            
            for comp in companies_to_query:
                engine = engines.get(comp)
                if not engine:
                    continue
                
                try:
                    query = text("""
                    SELECT
                        ROUND(SUM(ISNULL(CostExt, 0)), 2) AS TotalCOGSAdj
                    FROM
                        dbo.tblInHistDetail
                    WHERE
                        Source = '200'
                        AND SumYear = :year
                        AND GLPeriod = :period
                        AND PostRun IS NOT NULL
                    """)
                
                    with engine.connect() as conn:
                        result = conn.execute(
                            query,
                            {
                                "year": target_year,
                                "period": target_month
                            }
                        )
                        
                        row = result.fetchone()
                        total_cogs_adj = float(row[0]) if row and row[0] else 0.0
                        ttm_data[month_label] += total_cogs_adj
                
                except Exception as e:
                    logger.error(f"[COGS-ADJ-TTM] Error for {comp} {target_year}-{target_month}: {str(e)}")
        
        # Convert dict back to list
        ttm_result = [{"month": month, "totalCOGSAdj": round(value, 2)} for month, value in ttm_data.items()]
        
        elapsed = time.time() - start_time
        logger.info(f"[COGS-ADJ-TTM] Retrieved TTM COGS Adjustments data in {elapsed:.2f}s")
        
        return ttm_result
        
    except Exception as e:
        logger.error(f"[COGS-ADJ-TTM] Error: {str(e)}")
        logger.error(traceback.format_exc())
        raise HTTPException(status_code=500, detail=f"Failed to fetch TTM COGS adjustments: {str(e)}")

@app.get("/api/inventory/ttm-by-type")
async def get_inventory_ttm_by_type(
    year: int = Query(..., description="Fiscal year"),
    ending_month: int = Query(..., description="Ending month (1-12)"),
    company: str = Query(..., description="Company filter (PAS, PCH, CHA, CLE, TRA)"),
    costing_method: str = Query("Standard", description="Costing method (Standard, Average, Last, Base, Landed)")
):
    """
    Get trailing twelve months inventory value broken down by GL description (Inventory Type).
    Returns 12 months of data with each month containing values for each inventory type.
    """
    try:
        start_time = time.time()
        logger.info(f"[INVENTORY-TTM-BY-TYPE] Request for {company} - Year: {year}, Ending Month: {ending_month}, Costing: {costing_method}")
        
        # Handle PAS (combined PCH + CHA) request
        if company == "PAS":
            companies_to_query = ["PCH", "CHA"]
        else:
            companies_to_query = [company]
        
        # Map costing method to column calculation
        cost_column_map = {
            "Standard": "CONVERT(decimal(18,2), ISNULL(T2.CostStd, 0))",
            "Average": "CONVERT(decimal(18,2), ISNULL(T2.CostAvg, 0))",
            "Last": "CONVERT(decimal(18,2), ISNULL(T2.CostLast, 0))",
            "Base": "CONVERT(decimal(18,2), ISNULL(T2.CostBase, 0))",
            "Landed": "CONVERT(decimal(18,2), ISNULL(T2.CostLandedLast, 0))",
            "FIFO": "1"
        }
        
        cost_column = cost_column_map.get(costing_method, cost_column_map["Standard"])
        
        ttm_data_aggregated = {}  # {month_label: {inventory_type: value}}
        month_names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
        
        # Calculate 12 months backwards from ending_month
        for i in range(11, -1, -1):
            month_offset = ending_month - i
            target_year = year
            target_month = month_offset
            
            if month_offset <= 0:
                target_year = year - 1
                target_month = 12 + month_offset
            
            month_label = f"{month_names[target_month - 1]} '{str(target_year)[-2:]}"
            ttm_data_aggregated[month_label] = {}
            
            for comp in companies_to_query:
                engine = engines.get(comp)
                if not engine:
                    continue
                
                try:
                    # Special handling for FIFO - use CostExt directly
                    if costing_method == "FIFO":
                        query = text("""
                        SELECT
                            T3.Descr AS InventoryType,
                            ROUND(
                                SUM(
                                    CASE 
                                        WHEN T4.Source = 18 AND T6.HistSeqNum_Rcpt IS NULL 
                                            THEN ISNULL(T4.CostExt, 0)
                                        WHEN T4.Source IN (13, 20, 21, 31) 
                                            THEN ISNULL(T4.CostExt, 0)
                                        WHEN T4.Source IN (76, 78, 79, 81, 82, 88, 200) 
                                            THEN ISNULL(T4.CostExt, 0) * -1
                                        ELSE 0
                                    END
                                ),
                                2
                            ) AS TotalValue
                        FROM
                            tblInHistDetail AS T4
                            INNER JOIN tblInItemLoc AS T2 
                                ON T4.ItemId = T2.ItemId 
                                AND T4.LocId = T2.LocId
                            INNER JOIN tblInGLAcct AS T3 
                                ON T2.GLAcctCode = T3.GLAcctCode
                            LEFT JOIN (
                                SELECT DISTINCT HistSeqNum_Rcpt
                                FROM tblInHistDetail
                                WHERE HistSeqNum_Rcpt IS NOT NULL
                            ) AS T6 ON T6.HistSeqNum_Rcpt = T4.HistSeqNum
                        WHERE
                            T3.GLAcctInv LIKE '1%'
                            AND T4.PostRun IS NOT NULL
                            AND ISNULL(T4.DropShipYn, 0) = 0
                            AND (
                                (T4.SumYear < :year)
                                OR (T4.SumYear = :year AND T4.GLPeriod <= :period)
                            )
                            GROUP BY T3.Descr
                            ORDER BY InventoryType
                        """)
                    else:
                        query = text(f"""
                        SELECT
                            T3.Descr AS InventoryType,
                            ROUND(
                                SUM(
                                    CASE 
                                        WHEN T4.Source = 18 AND T6.HistSeqNum_Rcpt IS NULL 
                                            THEN (ISNULL(T4.Qty, 0) * ISNULL(T4.ConvFactor, 1))
                                        WHEN T4.Source IN (13, 20, 21, 31) THEN (ISNULL(T4.Qty, 0) * ISNULL(T4.ConvFactor, 1))
                                        WHEN T4.Source IN (76, 78, 79, 81, 82, 88) THEN (ISNULL(T4.Qty, 0) * ISNULL(T4.ConvFactor, 1)) * -1
                                        ELSE 0
                                    END * {cost_column}
                                ),
                                2
                            ) AS TotalValue
                        FROM
                            tblInHistDetail AS T4
                            INNER JOIN tblInItemLoc AS T2 
                                ON T4.ItemId = T2.ItemId 
                                AND T4.LocId = T2.LocId
                            INNER JOIN tblInGLAcct AS T3 
                                ON T2.GLAcctCode = T3.GLAcctCode
                            LEFT JOIN (
                                SELECT DISTINCT HistSeqNum_Rcpt
                                FROM tblInHistDetail
                                WHERE HistSeqNum_Rcpt IS NOT NULL
                            ) AS T6 ON T6.HistSeqNum_Rcpt = T4.HistSeqNum
                            WHERE
                                T3.GLAcctInv LIKE '1%'
                                AND T4.PostRun IS NOT NULL
                                AND ISNULL(T4.DropShipYn, 0) = 0
                                AND (
                                    (T4.SumYear < :year)
                                    OR (T4.SumYear = :year AND T4.GLPeriod <= :period)
                                )
                            GROUP BY T3.Descr
                            ORDER BY InventoryType
                        """)
                
                    with engine.connect() as conn:
                        result = conn.execute(
                            query,
                            {
                                "year": target_year,
                                "period": target_month
                            }
                        )
                        
                        for row in result:
                            inventory_type = row[0] if row[0] else "Unknown"
                            total_value = float(row[1]) if row[1] else 0.0
                            
                            # Aggregate values for PAS
                            if inventory_type in ttm_data_aggregated[month_label]:
                                ttm_data_aggregated[month_label][inventory_type] += total_value
                            else:
                                ttm_data_aggregated[month_label][inventory_type] = total_value
                
                except Exception as e:
                    logger.error(f"[INVENTORY-TTM-BY-TYPE] Error for {comp} {target_year}-{target_month}: {str(e)}")
        
        # Convert aggregated data to list format
        ttm_data = []
        for month_label, types_dict in ttm_data_aggregated.items():
            month_data = {"month": month_label}
            for inv_type, value in types_dict.items():
                month_data[inv_type] = round(value, 2)
            ttm_data.append(month_data)
        
        # Ensure all months have all inventory types (fill with 0 if missing)
        all_inventory_types = set()
        for month_data in ttm_data:
            all_inventory_types.update(key for key in month_data.keys() if key != 'month')
        
        for month_data in ttm_data:
            for inv_type in all_inventory_types:
                if inv_type not in month_data:
                    month_data[inv_type] = 0.0
        
        elapsed = time.time() - start_time
        logger.info(f"[INVENTORY-TTM-BY-TYPE] Retrieved TTM data by type in {elapsed:.2f}s")
        
        return ttm_data
        
    except Exception as e:
        logger.error(f"[INVENTORY-TTM-BY-TYPE] Error: {str(e)}")
        logger.error(traceback.format_exc())
        raise HTTPException(status_code=500, detail=f"Failed to fetch TTM inventory by type data: {str(e)}")

# ==============================================================================
# AGGREGATED KPI DASHBOARD ENDPOINT (PERFORMANCE OPTIMIZATION)
# ==============================================================================
@app.get("/api/kpi/dashboard")
async def get_kpi_dashboard(
    year: int = Query(2025, description="Year for KPI calculations"),
    month: int = Query(10, description="Month (1-12) for KPI calculations"),
    company: Optional[str] = Query(None, description="Company code (PCH, CHA, CLE, TRA, PAS) or None for all")
):
    """
    Aggregated KPI dashboard endpoint - returns all KPI data in a single request.
    This reduces 15 separate API calls to 1, improving load time by 80-90%.
    """
    try:
        logger.info(f"[KPI-DASHBOARD] Aggregated request for year={year}, month={month}, company={company}")
        
        if month < 4:
            raise HTTPException(status_code=400, detail="Month must be >= 4 to have 3 prior months of data for KPI calculations")
        
        # Execute all KPI calculations in parallel using asyncio.gather
        import asyncio
        
        results = await asyncio.gather(
            get_dso_data(year=year, month=month, company=company),
            get_dso_trend(year=year, ending_month=month, company=company),
            get_ar_trend(year=year, ending_month=month, company=company),
            get_dio_data(year=year, month=month, company=company),
            get_dio_trend(year=year, ending_month=month, company=company),
            get_inventory_trend(year=year, ending_month=month, company=company),
            get_gross_margin_trend(year=year, ending_month=month, company=company),
            get_dpo_data(year=year, month=month, company=company),
            get_dpo_trend(year=year, ending_month=month, company=company),
            get_ap_trend(year=year, ending_month=month, company=company),
            get_wc_sales_data(year=year, month=month, company=company),
            get_wc_sales_trend(year=year, ending_month=month, company=company),
            get_working_capital_trend(year=year, ending_month=month, company=company),
            get_quick_ratio_trend(year=year, ending_month=month, company=company),
            get_roe(year=year, month=month, company=company),
            get_roe_trend(year=year, ending_month=month, company=company),
            get_operating_leverage_trend(year=year, ending_month=month, company=company),
            return_exceptions=True
        )
        
        # Map results to named fields (handle exceptions gracefully)
        def safe_result(result, default=None):
            return result if not isinstance(result, Exception) else default
        
        # Debug WC Trend result
        wc_trend_result = results[12]
        if isinstance(wc_trend_result, Exception):
            logger.error(f"[KPI-DASHBOARD] WC Trend returned exception: {str(wc_trend_result)}")
        elif not wc_trend_result:
            logger.warning(f"[KPI-DASHBOARD] WC Trend is empty despite success logs")
        else:
            logger.info(f"[KPI-DASHBOARD] WC Trend has {len(wc_trend_result)} data points")
        
        dashboard_data = {
            "dso": safe_result(results[0], {"dso_by_entity": {}, "consolidated": None, "details": {}}),
            "dso_trend": safe_result(results[1], []),
            "ar_trend": safe_result(results[2], []),
            "dio": safe_result(results[3], {"dio_by_entity": {}, "consolidated": None, "details": {}}),
            "dio_trend": safe_result(results[4], []),
            "inventory_trend": safe_result(results[5], []),
            "gross_margin_trend": safe_result(results[6], []),
            "dpo": safe_result(results[7], {"dpo_by_entity": {}, "consolidated": None, "details": {}}),
            "dpo_trend": safe_result(results[8], []),
            "ap_trend": safe_result(results[9], []),
            "wc_sales": safe_result(results[10], {"wc_sales_by_entity": {}, "consolidated": None, "details": {}}),
            "wc_sales_trend": safe_result(results[11], []),
            "working_capital_trend": safe_result(results[12], []),
            "quick_ratio_trend": safe_result(results[13], []),
            "roe": safe_result(results[14], {"roe_by_entity": {}, "consolidated": None, "details": {}}),
            "roe_trend": safe_result(results[15], []),
            "operating_leverage_trend": safe_result(results[16], []),
            "metadata": {
                "year": year,
                "month": month,
                "company": company,
                "timestamp": datetime.now().isoformat()
            }
        }
        
        # Verify final data before returning
        logger.info(f"[KPI-DASHBOARD] Final working_capital_trend length: {len(dashboard_data.get('working_capital_trend', []))}")
        logger.info(f"[KPI-DASHBOARD] Successfully aggregated all KPI data")
        return safe_json_serializable(dashboard_data)
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[KPI-DASHBOARD] Exception in /kpi/dashboard: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to fetch KPI dashboard: {str(e)}")

# ==============================================================================
# BUDGET P&L ENDPOINT
# ==============================================================================
@app.get("/api/financials/budget-pl")
async def get_budget_pl(
    year: int = Query(2025, description="Budget year"),
    company: str = Query("ALL", description="Company code (PCH, CHA, or PAS)")
):
    """
    Load and return budget P&L data from separate Excel files for PCH and CHA
    """
    def find_column_index(headers, column_name):
        """Find column index case-insensitively with detailed error reporting"""
        for idx, header in enumerate(headers):
            if header and str(header).strip().lower() == column_name.lower():
                return idx
        # Column not found - provide helpful error
        available = [h for h in headers if h]
        raise ValueError(f"Column '{column_name}' not found. Available columns: {available}")
    
    try:
        # Check openpyxl availability
        try:
            from openpyxl import load_workbook
            logger.info("[BUDGET-PL] [OK] openpyxl module loaded successfully")
        except ImportError as ie:
            error_msg = "openpyxl module not installed. Backend needs restart after pip install."
            logger.error(f"[BUDGET-PL] [FAILED] {error_msg}")
            raise HTTPException(status_code=500, detail=f"ModuleNotFoundError: {error_msg}")
        
        logger.info(f"[BUDGET-PL] Loading budget data for year={year}, company={company}")
        
        budget_entries = []
        
        # Determine which files to process based on year
        files_to_process = []
        if company in ["PCH", "PAS", "ALL"]:
            files_to_process.append((f"../public/data/{year}_PCH_Budget.xlsx", "PCH"))
        if company in ["CHA", "PAS", "ALL"]:
            files_to_process.append((f"../public/data/{year}_CHA_Budget.xlsx", "CHA"))
        
        for file_path, entity in files_to_process:
            logger.info(f"[BUDGET-PL] Processing {file_path} for entity {entity}")
            
            try:
                # Check file existence
                import os
                abs_file_path = os.path.abspath(file_path)
                logger.info(f"[BUDGET-PL] Absolute path: {abs_file_path}")
                
                if not os.path.exists(abs_file_path):
                    error_msg = f"Budget file not found at: {abs_file_path}"
                    logger.error(f"[BUDGET-PL] [FAILED] {error_msg}")
                    raise FileNotFoundError(error_msg)
                
                logger.info(f"[BUDGET-PL] [OK] File exists, loading workbook...")
                wb = load_workbook(file_path, data_only=True)
                ws = wb.active  # First sheet
                
                # Read header row (row 1)
                headers = [cell.value for cell in ws[1]]
                logger.info(f"[BUDGET-PL] Found headers: {headers}")
                
                # Get column indices using case-insensitive helper
                try:
                    acctid_col = find_column_index(headers, 'Acctid')
                    acctdescr_col = find_column_index(headers, 'AcctDescr')
                    accttype_col = find_column_index(headers, 'Accttype')
                    acctclass_col = find_column_index(headers, 'AcctClass')
                    month_cols = {
                        'Jan': find_column_index(headers, 'Jan'),
                        'Feb': find_column_index(headers, 'Feb'),
                        'Mar': find_column_index(headers, 'Mar'),
                        'Apr': find_column_index(headers, 'Apr'),
                        'May': find_column_index(headers, 'May'),
                        'Jun': find_column_index(headers, 'Jun'),
                        'Jul': find_column_index(headers, 'Jul'),
                        'Aug': find_column_index(headers, 'Aug'),
                        'Sep': find_column_index(headers, 'Sep'),
                        'Oct': find_column_index(headers, 'Oct'),
                        'Nov': find_column_index(headers, 'Nov'),
                        'Dec': find_column_index(headers, 'Dec')
                    }
                    annual_col = find_column_index(headers, str(year))
                    logger.info(f"[BUDGET-PL] [OK] All required columns found")
                except ValueError as ve:
                    logger.error(f"[BUDGET-PL] [FAILED] Column mapping error: {str(ve)}")
                    raise
                
                # Process data rows (skip header)
                row_count = 0
                for row in ws.iter_rows(min_row=2, values_only=True):
                    if not row[acctid_col]:  # Skip empty rows
                        continue
                    
                    row_count += 1
                    acct_id = str(row[acctid_col])
                    acct_name = row[acctdescr_col] or ""
                    acct_type = row[accttype_col] or ""
                    acct_class = row[acctclass_col] or ""
                    
                    # Add entry for each month (periods 1-12)
                    for month_name, period in [
                        ('Jan', 1), ('Feb', 2), ('Mar', 3), ('Apr', 4),
                        ('May', 5), ('Jun', 6), ('Jul', 7), ('Aug', 8),
                        ('Sep', 9), ('Oct', 10), ('Nov', 11), ('Dec', 12)
                    ]:
                        amount = row[month_cols[month_name]]
                        if amount is None or amount == '-' or amount == '':
                            amount = 0.0
                        else:
                            # Handle comma-separated numbers
                            if isinstance(amount, str):
                                amount = float(amount.replace(',', ''))
                            else:
                                amount = float(amount)
                        
                        budget_entries.append({
                            'Entity': entity,
                            'Year': year,
                            'Period': period,
                            'AcctId': acct_id,
                            'AcctName': acct_name,
                            'AcctType': acct_type,
                            'AcctClass': acct_class,
                            'Amount': amount
                        })
                    
                    # Add Period 13 (annual total for TTM display)
                    annual_amount = row[annual_col]
                    if annual_amount is None or annual_amount == '-' or annual_amount == '':
                        annual_amount = 0.0
                    else:
                        if isinstance(annual_amount, str):
                            annual_amount = float(annual_amount.replace(',', ''))
                        else:
                            annual_amount = float(annual_amount)
                    
                    budget_entries.append({
                        'Entity': entity,
                        'Year': year,
                        'Period': 13,
                        'AcctId': acct_id,
                        'AcctName': acct_name,
                        'AcctType': acct_type,
                        'AcctClass': acct_class,
                        'Amount': annual_amount
                    })
                    
                wb.close()
                logger.info(f"[BUDGET-PL] [OK] Successfully processed {row_count} rows from {file_path}")
                
            except FileNotFoundError as fnf:
                error_msg = f"FileNotFoundError: {str(fnf)}"
                logger.error(f"[BUDGET-PL] {error_msg}")
                raise HTTPException(status_code=500, detail=error_msg)
            except ValueError as ve:
                error_msg = f"ValueError (Column mapping): {str(ve)}"
                logger.error(f"[BUDGET-PL] {error_msg}")
                raise HTTPException(status_code=500, detail=error_msg)
            except Exception as file_error:
                error_msg = f"{type(file_error).__name__}: {str(file_error)}"
                logger.error(f"[BUDGET-PL] Error processing {file_path}: {error_msg}", exc_info=True)
                raise HTTPException(status_code=500, detail=error_msg)
        
        logger.info(f"[BUDGET-PL] [OK] Loaded {len(budget_entries)} budget entries for company={company}")
        
        return safe_json_serializable({
            "success": True,
            "data": budget_entries,
            "year": year,
            "company": company
        })
        
    except HTTPException:
        raise  # Re-raise HTTP exceptions as-is
    except Exception as e:
        error_msg = f"{type(e).__name__}: {str(e)}"
        logger.error(f"[BUDGET-PL] Unexpected error: {error_msg}", exc_info=True)
        raise HTTPException(status_code=500, detail=error_msg)

# ==============================================================================
# PRODUCTION / TONNAGE ENDPOINTS
# ==============================================================================

@app.get("/api/production/tonnage")
async def get_production_tonnage(
    year: int = Query(..., description="Fiscal year"),
    month: int = Query(..., description="Month (1-12)"),
    company: str = Query("PCH", description="Company code (PCH, CHA, CLE, TRA, PAS)")
):
    """
    Get detailed production tonnage data for a given period.
    Returns raw transaction-level data with lbs (displayed as "tonnage").
    """
    try:
        start_time = time.time()
        logger.info(f"[PRODUCTION-TONNAGE] Request for {company} - Year: {year}, Month: {month}")
        
        # Handle PAS (combined PCH + CHA)
        if company == "PAS":
            companies_to_query = ["PCH", "CHA"]
        else:
            companies_to_query = [company]
        
        # Calculate date range for the month
        from datetime import date as dt_date
        start_date = dt_date(year, month, 1)
        if month == 12:
            end_date = dt_date(year + 1, 1, 1)
        else:
            end_date = dt_date(year, month + 1, 1)
        
        all_data = []
        
        for comp in companies_to_query:
            engine = engines.get(comp)
            if not engine:
                continue
            
            try:
                # Normalized SQL Server query
                query = text("""
                    SELECT
                        hor.OrderNo,
                        hor.AssemblyId,
                        i.Descr AS ItemDescr,
                        i.ProductLine,
                        i.SalesCat,
                        op.WorkCenterId,
                        hr.IndLevel,
                        htd.TransDate,
                        htd.GlPeriod,
                        htd.FiscalYear,
                        htd.EmployeeId,
                        CASE 
                            WHEN hr.Description = 'Packaging' THEN 0
                            ELSE htd.QtyProduced
                        END AS Lbs,
                        ISNULL(htd.QtyScrapped, 0) AS Scrap,
                        hr.QTY AS QtyRequired,
                        ROUND(wc.OverheadPerPiece * htd.QtyProduced, 2) AS OhAbs,
                        CASE 
                            WHEN ISNULL(htd.LaborIn, 0) = 0 THEN 0
                            ELSE ROUND((htd.Labor / htd.LaborIn) * ISNULL(lb.HourlyRate, 0), 2)
                        END AS LaborAbs
                    FROM dbo.tblMpHistoryTimeDtl htd
                    LEFT JOIN dbo.tblMpHistoryRequirements hr 
                        ON htd.TransId = hr.TransId
                    LEFT JOIN dbo.tblMpHistoryOrderReleases hor 
                        ON hr.ReleaseId = hor.ReleaseId
                    LEFT JOIN dbo.tblInItem i 
                        ON hor.AssemblyId = i.ItemId
LEFT JOIN dbo.tblMrOperations op 
                    ON CASE 
                        WHEN hr.Description = 'Liquid Mixing Second Floor' THEN 'Liquid Mixing Level 2'
                        ELSE hr.Description
                    END = op.Descr
                    LEFT JOIN dbo.tblMrLabor lb 
                        ON op.LaborTypeId = lb.LaborTypeId
                    LEFT JOIN dbo.tblMrWorkCenter wc 
                        ON op.WorkCenterId = wc.WorkCenterId
                    WHERE htd.TransDate >= :start_date 
                        AND htd.TransDate < :end_date
                """)
                
                with engine.connect() as conn:
                    result = conn.execute(query, {
                        "start_date": start_date,
                        "end_date": end_date
                    })
                    
                    for row in result:
                        all_data.append({
                            "OrderNo": row[0] or "",
                            "AssemblyId": row[1] or "",
                            "ItemDescr": row[2] or "",
                            "ProductLine": row[3] or "",
                            "SalesCat": row[4] or "",
                            "WorkCenterId": row[5] or "",
                            "IndLevel": int(row[6]) if row[6] else 0,
                            "TransDate": row[7].isoformat() if row[7] else "",
                            "GlPeriod": int(row[8]) if row[8] else 0,
                            "FiscalYear": int(row[9]) if row[9] else 0,
                            "EmployeeId": row[10] or "",
                            "Lbs": float(row[11]) if row[11] else 0.0,
                            "Scrap": float(row[12]) if row[12] else 0.0,
                            "QtyRequired": float(row[13]) if row[13] else 0.0,
                            "OhAbs": float(row[14]) if row[14] else 0.0,
                            "LaborAbs": float(row[15]) if row[15] else 0.0
                        })
            
            except Exception as e:
                logger.error(f"[PRODUCTION-TONNAGE] Error for {comp}: {str(e)}")
        
        elapsed = time.time() - start_time
        logger.info(f"[PRODUCTION-TONNAGE] Retrieved {len(all_data)} records in {elapsed:.2f}s")
        
        return safe_json_serializable(all_data)
        
    except Exception as e:
        logger.error(f"[PRODUCTION-TONNAGE] Error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to fetch production tonnage: {str(e)}")


@app.get("/api/production/tonnage-by-product-line")
async def get_tonnage_by_product_line(
    year: int = Query(...),
    month: int = Query(...),
    company: str = Query("PCH")
):
    """Get tonnage aggregated by product line."""
    try:
        # Get detailed data
        detail_data = await get_production_tonnage(year=year, month=month, company=company)
        
        # Aggregate by product line
        by_line = {}
        for row in detail_data:
            line = row.get("ProductLine", "Unknown")
            if line not in by_line:
                by_line[line] = {"lbs": 0, "orders": set()}
            by_line[line]["lbs"] += row.get("Lbs", 0)
            by_line[line]["orders"].add(row.get("OrderNo"))
        
        result = [
            {"name": line, "lbs": data["lbs"], "orders": len(data["orders"])}
            for line, data in by_line.items()
        ]
        result.sort(key=lambda x: x["lbs"], reverse=True)
        
        return safe_json_serializable(result)
        
    except Exception as e:
        logger.error(f"[PRODUCTION-BY-PRODUCT-LINE] Error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/production/tonnage-by-work-center")
async def get_tonnage_by_work_center(
    year: int = Query(...),
    month: int = Query(...),
    company: str = Query("PCH")
):
    """Get tonnage aggregated by work center."""
    try:
        detail_data = await get_production_tonnage(year=year, month=month, company=company)
        
        by_center = {}
        for row in detail_data:
            center = row.get("WorkCenterId", "Unknown")
            if center not in by_center:
                by_center[center] = {"lbs": 0, "orders": set()}
            by_center[center]["lbs"] += row.get("Lbs", 0)
            by_center[center]["orders"].add(row.get("OrderNo"))
        
        result = [
            {"name": center, "lbs": data["lbs"], "orders": len(data["orders"])}
            for center, data in by_center.items()
        ]
        result.sort(key=lambda x: x["lbs"], reverse=True)
        
        return safe_json_serializable(result)
        
    except Exception as e:
        logger.error(f"[PRODUCTION-BY-WORK-CENTER] Error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/production/tonnage-by-period")
async def get_tonnage_by_period(
    year: int = Query(...),
    month: int = Query(...),
    company: str = Query("PCH")
):
    """Get trailing twelve months tonnage trends."""
    try:
        month_names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
        trends = []
        
        # Calculate 12 months backwards
        for i in range(11, -1, -1):
            target_month = month - i
            target_year = year
            
            if target_month <= 0:
                target_year = year - 1
                target_month = 12 + target_month
            
            month_label = f"{month_names[target_month - 1]} '{str(target_year)[-2:]}"
            
            # Get data for this month
            month_data = await get_production_tonnage(year=target_year, month=target_month, company=company)
            total_lbs = sum(row.get("Lbs", 0) for row in month_data)
            total_oh_abs = sum(row.get("OhAbs", 0) for row in month_data)
            total_labor_abs = sum(row.get("LaborAbs", 0) for row in month_data)
            total_scrap = sum(row.get("Scrap", 0) for row in month_data)
            order_count = len(set(row.get("OrderNo") for row in month_data if row.get("OrderNo")))
            
            trends.append({
                "month": month_label, 
                "lbs": total_lbs,
                "ohAbs": total_oh_abs,
                "laborAbs": total_labor_abs,
                "scrap": total_scrap,
                "orderCount": order_count
            })
        
        return safe_json_serializable(trends)
        
    except Exception as e:
        logger.error(f"[PRODUCTION-BY-PERIOD] Error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/production/tonnage-summary")
async def get_tonnage_summary(
    year: int = Query(...),
    month: int = Query(...),
    company: str = Query("PCH")
):
    """Get summary metrics for tonnage."""
    try:
        # Period data
        period_data = await get_production_tonnage(year=year, month=month, company=company)
        
        total_lbs = sum(row.get("Lbs", 0) for row in period_data)
        total_scrap = sum(row.get("Scrap", 0) for row in period_data)
        total_orders = len(set(row.get("OrderNo") for row in period_data))
        total_oh_abs = sum(row.get("OhAbs", 0) for row in period_data)
        total_labor_abs = sum(row.get("LaborAbs", 0) for row in period_data)
        
        # YTD data
        ytd_lbs = 0
        ytd_scrap = 0
        for m in range(1, month + 1):
            month_data = await get_production_tonnage(year=year, month=m, company=company)
            ytd_lbs += sum(row.get("Lbs", 0) for row in month_data)
            ytd_scrap += sum(row.get("Scrap", 0) for row in month_data)
        
        return safe_json_serializable({
            "totalLbs": total_lbs,
            "totalScrap": total_scrap,
            "ytdLbs": ytd_lbs,
            "ytdScrap": ytd_scrap,
            "totalOrders": total_orders,
            "totalOhAbs": total_oh_abs,
            "totalLaborAbs": total_labor_abs
        })
        
    except Exception as e:
        logger.error(f"[PRODUCTION-SUMMARY] Error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# ==============================================================================
# RAG ENDPOINTS
# ==============================================================================
from fastapi.responses import StreamingResponse

# Lazy-load RAG modules to avoid startup delay
_rag_processor = None
_rag_query_engine = None

def get_rag_processor():
    global _rag_processor
    if _rag_processor is None:
        try:
            from rag.document_processor import DocumentProcessor
            _rag_processor = DocumentProcessor()
        except Exception as exc:
            raise RuntimeError(f"RAG unavailable: {exc.__class__.__name__}: {exc}") from exc
    return _rag_processor

def get_rag_query_engine():
    global _rag_query_engine
    if _rag_query_engine is None:
        try:
            from rag.query_engine import QueryEngine
            _rag_query_engine = QueryEngine(get_rag_processor())
        except Exception as exc:
            raise RuntimeError(f"RAG unavailable: {exc.__class__.__name__}: {exc}") from exc
    return _rag_query_engine


def _rag_error_detail(exc: Exception) -> str:
    detail = str(exc)
    return detail if detail.startswith("RAG unavailable:") else f"RAG unavailable: {exc.__class__.__name__}: {detail}"


def raise_rag_http_error(exc: Exception, status_code: int = 503) -> None:
    raise HTTPException(status_code=status_code, detail=_rag_error_detail(exc)) from exc

class RagChatRequest(BaseModel):
    query: str
    history: Optional[List[Dict[str, str]]] = None
    stream: bool = True

class RagIndexRequest(BaseModel):
    path: Optional[str] = None
    force: bool = False
    unc_username: Optional[str] = None
    unc_password: Optional[str] = None

class UncConfigRequest(BaseModel):
    unc_username: str
    unc_password: str

@app.post("/api/rag/chat")
async def rag_chat(request: RagChatRequest):
    """Chat with documents using RAG."""
    try:
        engine = get_rag_query_engine()
        
        if request.stream:
            def generate():
                for chunk in engine.query_stream(request.query, request.history):
                    yield f"data: {orjson.dumps(chunk).decode()}\n\n"
                yield "data: [DONE]\n\n"
            
            return StreamingResponse(generate(), media_type="text/event-stream")
        else:
            result = engine.query(request.query, request.history)
            return safe_json_serializable(result)
    except Exception as e:
        logger.error(f"[RAG-CHAT] Error: {str(e)}")
        raise_rag_http_error(e)

@app.post("/api/rag/index")
async def rag_index(request: RagIndexRequest):
    """Index documents from file share."""
    try:
        # Load saved credentials if not provided in request
        unc_username = request.unc_username
        unc_password = request.unc_password
        
        if not unc_username or not unc_password:
            saved_creds = load_unc_credentials()
            if saved_creds:
                unc_username = unc_username or saved_creds.get("username")
                unc_password = unc_password or saved_creds.get("password")
        
        logger.info(f"[RAG-INDEX] Starting indexing with path={request.path}, force={request.force}, has_unc_creds={bool(unc_username)}")
        processor = get_rag_processor()
        result = await run_in_threadpool(processor.index_all, request.path, request.force, None, unc_username, unc_password)
        logger.info(f"[RAG-INDEX] Indexing complete: {result.get('indexed', 0)} indexed, {result.get('errors', 0)} errors")
        return safe_json_serializable(result)
    except Exception as e:
        logger.error(f"[RAG-INDEX] Error: {str(e)}\n{traceback.format_exc()}")
        raise_rag_http_error(e)

@app.get("/api/rag/index-stream")
async def rag_index_stream(
    path: Optional[str] = None,
    force: bool = False
):
    """
    Stream indexing progress in real-time using Server-Sent Events.
    Each document processed emits a progress event.
    """
    from fastapi.responses import StreamingResponse
    
    # Load saved credentials
    unc_username = None
    unc_password = None
    saved_creds = load_unc_credentials()
    if saved_creds:
        unc_username = saved_creds.get("username")
        unc_password = saved_creds.get("password")
    
    logger.info(f"[RAG-INDEX-STREAM] Starting streaming indexing with path={path}, force={force}")
    
    def generate():
        try:
            processor = get_rag_processor()
            
            for progress in processor.index_all_streaming(path, force, unc_username, unc_password):
                yield f"data: {orjson.dumps(progress).decode()}\n\n"
            
            yield "data: [DONE]\n\n"
        except Exception as e:
            logger.error(f"[RAG-INDEX-STREAM] Error: {str(e)}")
            yield f"data: {orjson.dumps({'type': 'error', 'message': _rag_error_detail(e)}).decode()}\n\n"
    
    return StreamingResponse(
        generate(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"
        }
    )

# ==============================================================================
# BACKGROUND INDEXING ENDPOINTS (Server-independent)
# ==============================================================================

@app.post("/api/rag/index-background")
async def rag_index_background(
    path: Optional[str] = None,
    force: bool = False
):
    """
    Trigger document indexing as a background task.
    Returns immediately - client should poll /api/rag/index-status for progress.
    """
    global _background_indexing_in_progress, _background_indexing_progress
    
    if _background_indexing_in_progress:
        raise HTTPException(status_code=409, detail="Indexing already in progress")
    
    # Load saved credentials
    saved_creds = load_unc_credentials()
    unc_username = saved_creds.get("username") if saved_creds else None
    unc_password = saved_creds.get("password") if saved_creds else None
    
    logger.info(f"[RAG-INDEX-BACKGROUND] Starting background indexing with path={path}, force={force}")
    
    # Start background task
    asyncio.create_task(run_background_indexing(path, force, unc_username, unc_password))
    
    return {"message": "Indexing started", "status": "started"}


async def run_background_indexing(path, force, unc_username, unc_password):
    """Background task for document indexing with progress tracking."""
    global _background_indexing_in_progress, _background_indexing_progress, _background_indexing_cancelled
    
    _background_indexing_in_progress = True
    _background_indexing_cancelled = False  # Reset cancellation flag
    _background_indexing_progress = {
        "phase": "starting",
        "started_at": datetime.now().isoformat(),
        "current": 0,
        "total": 0,
        "indexed": 0,
        "skipped": 0,
        "errors": 0,
        "current_file": "Starting...",
        "current_dir": "",
        "dirs_scanned": 0,
        "files_found": 0,
        "recent_files": []
    }
    
    try:
        processor = get_rag_processor()
        
        # Run in thread pool to not block
        def run_indexing():
            global _background_indexing_progress, _background_indexing_cancelled
            logger.info(f"[RAG-INDEX-BACKGROUND] run_indexing() started with path={path}")
            event_count = 0
            try:
                for progress in processor.index_all_streaming(path, force, unc_username, unc_password):
                    event_count += 1
                    progress_type = progress.get("type", "unknown")
                    logger.info(f"[RAG-INDEX-BACKGROUND] Event #{event_count}: {progress_type}")
                    
                    # Check for cancellation
                    if _background_indexing_cancelled:
                        _background_indexing_progress["phase"] = "cancelled"
                        _background_indexing_progress["current_file"] = "Indexing cancelled by user"
                        logger.info("[RAG-INDEX-BACKGROUND] Cancelled by user")
                        return  # Exit the loop
                    
                    # Update shared state based on progress type
                    if progress.get("type") == "scan_start":
                        _background_indexing_progress["phase"] = "scanning"
                        _background_indexing_progress["current_dir"] = progress.get("path", "")
                        _background_indexing_progress["current_file"] = f"Scanning: {progress.get('path', '')}"
                        
                    elif progress.get("type") == "scan_dir":
                        _background_indexing_progress["phase"] = "scanning"
                        _background_indexing_progress["dirs_scanned"] = progress.get("dirs_scanned", 0)
                        _background_indexing_progress["files_found"] = progress.get("files_found", 0)
                        _background_indexing_progress["current_dir"] = progress.get("directory", "")
                        _background_indexing_progress["current_file"] = f"Scanning: {progress.get('directory', '')}"
                        
                    elif progress.get("type") == "scan_progress":
                        _background_indexing_progress["files_found"] = progress.get("files_found", 0)
                        _background_indexing_progress["dirs_scanned"] = progress.get("dirs_scanned", 0)
                        _background_indexing_progress["current_file"] = f"Found: {progress.get('current_file', '')}"
                        
                    elif progress.get("type") == "scan_complete":
                        # Type-safe handling: scan_errors could be list or int (bug protection)
                        scan_errors_raw = progress.get("scan_errors", [])
                        if isinstance(scan_errors_raw, int):
                            logger.warning(f"[RAG-INDEX-BACKGROUND] scan_errors is int ({scan_errors_raw}), expected list. Progress: {progress}")
                            scan_error_count = scan_errors_raw
                            scan_errors_list = []
                        else:
                            scan_errors_list = scan_errors_raw or []
                            scan_error_count = len(scan_errors_list)
                        
                        total_docs = progress.get("total", 0)
                        
                        _background_indexing_progress["total"] = total_docs
                        _background_indexing_progress["files_found"] = total_docs
                        _background_indexing_progress["scan_errors"] = scan_errors_list
                        
                        # Capture scan errors - this is critical for debugging path issues
                        if scan_error_count > 0:
                            _background_indexing_progress["errors"] = scan_error_count
                            first_error = scan_errors_list[0] if scan_errors_list else f"{scan_error_count} scan error(s), check logs"
                            _background_indexing_progress["current_file"] = f"Scan issue: {first_error}"
                            if total_docs == 0:
                                _background_indexing_progress["phase"] = "error"
                                _background_indexing_progress["error"] = first_error
                                logger.error(f"[RAG-INDEX-BACKGROUND] Scan failed with {scan_error_count} errors: {scan_errors_list}")
                            else:
                                _background_indexing_progress["phase"] = "hashing"
                        else:
                            _background_indexing_progress["phase"] = "hashing" if total_docs > 0 else "complete"
                            _background_indexing_progress["current_file"] = "Computing file hashes..." if total_docs > 0 else "No documents found"
                    
                    elif progress.get("type") == "error":
                        # Handle explicit error events from the generator
                        error_msg = progress.get("error", "Unknown error")
                        error_type = progress.get("error_type", "")
                        _background_indexing_progress["phase"] = "error"
                        _background_indexing_progress["error"] = error_msg
                        _background_indexing_progress["error_type"] = error_type
                        _background_indexing_progress["current_file"] = f"Error: {error_msg}"
                        if progress.get("action_required"):
                            _background_indexing_progress["action_required"] = progress.get("action_required")
                        logger.error(f"[RAG-INDEX-BACKGROUND] Generator error event: {error_msg} (type={error_type})")
                    
                    elif progress.get("type") == "preflight_check":
                        _background_indexing_progress["phase"] = "preflight"
                        _background_indexing_progress["current_file"] = progress.get("message", "Preflight check...")
                        
                    elif progress.get("type") == "hash_start":
                        _background_indexing_progress["phase"] = "checking"
                        _background_indexing_progress["current"] = 0
                        _background_indexing_progress["current_file"] = "Checking files for changes..."
                        
                    elif progress.get("type") == "hash_progress":
                        _background_indexing_progress["phase"] = "checking"
                        _background_indexing_progress["current"] = progress.get("hashed", 0)
                        _background_indexing_progress["total"] = progress.get("total", 0)
                        _background_indexing_progress["current_file"] = f"Checking: {progress.get('current_file', '')}"
                        
                    elif progress.get("type") == "hash_complete":
                        unchanged = progress.get("unchanged", 0)
                        changed = progress.get("changed", 0)
                        checks_per_sec = progress.get("hashes_per_second", 0)
                        _background_indexing_progress["phase"] = "indexing" if changed > 0 else "complete"
                        _background_indexing_progress["skipped"] = unchanged
                        _background_indexing_progress["hashes_per_second"] = checks_per_sec
                        _background_indexing_progress["current_file"] = f"Check complete: {unchanged} unchanged, {changed} to process ({checks_per_sec}/s)"
                        # Initialize indexing counters for the next phase
                        _background_indexing_progress["current"] = 0
                        _background_indexing_progress["total"] = changed
                        if changed == 0:
                            _background_indexing_progress["completed_at"] = datetime.now().isoformat()
                        
                    elif progress.get("type") == "extraction_start":
                        # Initialize extraction phase with total count
                        _background_indexing_progress["phase"] = "extracting"
                        _background_indexing_progress["extraction_total"] = progress.get("total_docs", 0)
                        _background_indexing_progress["extraction_done"] = 0
                        _background_indexing_progress["extraction_errors"] = 0
                        _background_indexing_progress["extraction_started_at"] = time.time()
                        _background_indexing_progress["current_file"] = f"Starting extraction of {progress.get('total_docs', 0):,} documents..."
                    
                    elif progress.get("type") == "extraction_progress":
                        # Real-time extraction progress within a batch
                        _background_indexing_progress["phase"] = "extracting"
                        _background_indexing_progress["extraction_done"] = _background_indexing_progress.get("extraction_done", 0) + 1
                        if progress.get("status") == "error":
                            _background_indexing_progress["extraction_errors"] = _background_indexing_progress.get("extraction_errors", 0) + 1
                        # Calculate throughput
                        started_at = _background_indexing_progress.get("extraction_started_at", 0)
                        elapsed = time.time() - started_at if started_at else 0
                        done = _background_indexing_progress["extraction_done"]
                        _background_indexing_progress["docs_per_second"] = round(done / elapsed, 2) if elapsed > 0 else 0
                        _background_indexing_progress["current_file"] = f"Extracting: {progress.get('file', '')} ({progress.get('batch_position', 0)}/{progress.get('batch_size', 0)})"
                    
                    elif progress.get("type") == "embedding_start":
                        # Start of embedding phase
                        _background_indexing_progress["phase"] = "embedding"
                        _background_indexing_progress["chunks_total"] = progress.get("chunks_total", 0)
                        _background_indexing_progress["chunks_done"] = 0
                        _background_indexing_progress["current_file"] = f"Embedding {progress.get('chunks_total', 0)} chunks from {progress.get('docs_in_batch', 0)} docs..."
                    
                    elif progress.get("type") == "embedding_progress":
                        # Embedding progress update
                        _background_indexing_progress["phase"] = "embedding"
                        _background_indexing_progress["chunks_done"] = progress.get("chunks_done", 0)
                        _background_indexing_progress["chunks_total"] = progress.get("chunks_total", 0)
                        _background_indexing_progress["chunks_per_second"] = progress.get("chunks_per_second", 0)
                        _background_indexing_progress["eta_seconds"] = progress.get("eta_seconds", 0)
                        done = progress.get("chunks_done", 0)
                        total = progress.get("chunks_total", 0)
                        speed = progress.get("chunks_per_second", 0)
                        _background_indexing_progress["current_file"] = f"Embedding: {done:,} / {total:,} chunks ({speed:.0f}/sec)"
                    
                    elif progress.get("type") == "prefetch_complete":
                        # Track transfer method for frontend performance display
                        _background_indexing_progress["prefetch_method"] = progress.get("method")
                        _background_indexing_progress["prefetch_files"] = progress.get("files_copied", 0)
                        _background_indexing_progress["prefetch_elapsed"] = progress.get("elapsed", 0)
                    
                    elif progress.get("type") == "pipeline_status":
                        # Track producer-consumer pipeline state
                        _background_indexing_progress["pipeline_active"] = progress.get("active", False)
                        _background_indexing_progress["pipeline_buffer_depth"] = progress.get("buffer_depth", 0)
                        _background_indexing_progress["pipeline_buffer_size"] = progress.get("buffer_size", 20)
                    
                    elif progress.get("type") == "storage_progress":
                        # Storage phase progress
                        _background_indexing_progress["phase"] = "storing"
                        _background_indexing_progress["current_file"] = f"Storing: {progress.get('doc_name', '')} ({progress.get('doc_index', 0)}/{progress.get('docs_in_batch', 0)})"
                    
                    elif progress.get("type") == "batch_complete":
                        # Batch finished, back to indexing phase
                        _background_indexing_progress["phase"] = "indexing"
                        _background_indexing_progress["current_file"] = f"Batch complete: {progress.get('docs_in_batch', 0)} docs, {progress.get('chunks_total', 0)} chunks"
                        
                    elif progress.get("type") == "progress":
                        _background_indexing_progress["phase"] = "indexing"
                        _background_indexing_progress["current"] = progress.get("current", 0)
                        _background_indexing_progress["total"] = progress.get("total", 0)
                        _background_indexing_progress["current_file"] = progress.get("file", "")
                        
                        # Update counts based on status
                        status = progress.get("status", "")
                        if status == "success":
                            _background_indexing_progress["indexed"] += 1
                        elif status == "skipped":
                            _background_indexing_progress["skipped"] += 1
                        elif status == "error":
                            _background_indexing_progress["errors"] += 1
                        
                        # Add to recent files (keep last 10)
                        recent = {
                            "file": progress.get("file", ""),
                            "status": status,
                            "reason": progress.get("reason"),
                            "chunks": progress.get("chunks")
                        }
                        _background_indexing_progress["recent_files"] = _background_indexing_progress["recent_files"][-9:] + [recent]
                        
                    elif progress.get("type") == "complete":
                        _background_indexing_progress["completed_at"] = datetime.now().isoformat()
                        _background_indexing_progress["indexed"] = progress.get("indexed", 0)
                        _background_indexing_progress["skipped"] = progress.get("skipped", 0)
                        _background_indexing_progress["errors"] = progress.get("errors", 0)
                        _background_indexing_progress["total"] = progress.get("total", 0)
                        # Preserve scan_errors from this event or keep existing from scan_complete
                        if progress.get("scan_errors"):
                            _background_indexing_progress["scan_errors"] = progress.get("scan_errors")
                        
                        # Treat "complete with 0 docs and errors" as an error state
                        if progress.get("total", 0) == 0 and progress.get("errors", 0) > 0:
                            scan_errors = progress.get("scan_errors") or _background_indexing_progress.get("scan_errors") or []
                            _background_indexing_progress["phase"] = "error"
                            _background_indexing_progress["error"] = scan_errors[0] if scan_errors else "Scan failed with no documents found"
                        else:
                            _background_indexing_progress["phase"] = "complete"
                        
                logger.info(f"[RAG-INDEX-BACKGROUND] run_indexing() finished with {event_count} events")
            except Exception as e:
                logger.error(f"[RAG-INDEX-BACKGROUND] Error in run_indexing generator: {str(e)}\n{traceback.format_exc()}")
                error_detail = _rag_error_detail(e)
                _background_indexing_progress["phase"] = "error"
                _background_indexing_progress["error"] = error_detail
                _background_indexing_progress["current_file"] = f"Error: {error_detail}"
        
        await run_in_threadpool(run_indexing)
        
        # Guarantee a terminal phase on task completion
        final_phase = _background_indexing_progress.get("phase", "")
        if final_phase not in ("complete", "error", "cancelled"):
            logger.warning(f"[RAG-INDEX-BACKGROUND] Task ended in non-terminal phase '{final_phase}', forcing error")
            _background_indexing_progress["phase"] = "error"
            _background_indexing_progress["error"] = "Indexing stopped unexpectedly. Check backend logs for details."
            _background_indexing_progress["current_file"] = "Indexing stopped unexpectedly"
        
        logger.info(
            f"[RAG-INDEX-BACKGROUND] Complete - "
            f"Phase: {_background_indexing_progress.get('phase')}, "
            f"Indexed: {_background_indexing_progress.get('indexed', 0)}, "
            f"Skipped: {_background_indexing_progress.get('skipped', 0)}, "
            f"Errors: {_background_indexing_progress.get('errors', 0)}"
        )
        
    except Exception as e:
        logger.error(f"[RAG-INDEX-BACKGROUND] Error: {str(e)}\n{traceback.format_exc()}")
        error_detail = _rag_error_detail(e)
        _background_indexing_progress["phase"] = "error"
        _background_indexing_progress["error"] = error_detail
        _background_indexing_progress["current_file"] = f"Error: {error_detail}"
    finally:
        _background_indexing_in_progress = False
        _background_indexing_cancelled = False  # Reset flag


@app.post("/api/rag/index-cancel")
async def rag_index_cancel():
    """Cancel the current background indexing operation."""
    global _background_indexing_cancelled, _background_indexing_in_progress, _background_indexing_progress
    
    if not _background_indexing_in_progress:
        raise HTTPException(status_code=400, detail="No indexing operation in progress")
    
    _background_indexing_cancelled = True
    _background_indexing_progress["phase"] = "cancelling"
    _background_indexing_progress["current_file"] = "Cancellation requested..."
    
    return {"message": "Cancellation requested", "status": "cancelling"}


@app.get("/api/rag/index-status")
async def rag_index_status():
    """Get current background indexing status."""
    global _background_indexing_in_progress, _background_indexing_progress
    return {
        "in_progress": _background_indexing_in_progress,
        "progress": _background_indexing_progress
    }


@app.get("/api/rag/build-info")
async def rag_build_info():
    """Get runtime fingerprint to verify correct code is running."""
    from datetime import datetime
    import os

    main_path = __file__
    dp_path = None
    dp_mtime = None

    try:
        import rag.document_processor as dp_module
        dp_path = dp_module.__file__
        dp_mtime = datetime.fromtimestamp(os.path.getmtime(dp_path)).isoformat() if os.path.exists(dp_path) else None
    except Exception as e:
        return {
            "rag_document_processor_path": None,
            "rag_main_path": main_path,
            "server_time": datetime.now().isoformat(),
            "dp_mtime": None,
            "main_mtime": datetime.fromtimestamp(os.path.getmtime(main_path)).isoformat() if os.path.exists(main_path) else None,
            "rag_status": "unavailable",
            "rag_error": _rag_error_detail(e),
        }
    
    return {
        "rag_document_processor_path": dp_path,
        "rag_main_path": main_path,
        "server_time": datetime.now().isoformat(),
        "dp_mtime": dp_mtime,
        "main_mtime": datetime.fromtimestamp(os.path.getmtime(main_path)).isoformat() if os.path.exists(main_path) else None,
        "rag_status": "available",
    }


@app.get("/api/rag/status")
async def rag_status():
    """Get RAG index status."""
    try:
        processor = get_rag_processor()
        return safe_json_serializable(processor.get_status())
    except Exception as e:
        logger.error(f"[RAG-STATUS] Error: {str(e)}")
        raise_rag_http_error(e)

@app.get("/api/rag/ollama-status")
async def rag_ollama_status():
    """Check Ollama status."""
    try:
        engine = get_rag_query_engine()
        return safe_json_serializable(engine.check_ollama_status())
    except Exception as e:
        # Engine init failed, but we can still check Ollama directly
        try:
            from rag.config import RAGConfig
            import httpx
            response = httpx.get(f"{RAGConfig.OLLAMA_BASE_URL}/api/tags", timeout=5.0)
            response.raise_for_status()
            data = response.json()
            models = [m["name"] for m in data.get("models", [])]
            model_available = any(
                RAGConfig.OLLAMA_MODEL in m or m.startswith(RAGConfig.OLLAMA_MODEL)
                for m in models
            )
            return {
                "status": "online",
                "models": models,
                "target_model": RAGConfig.OLLAMA_MODEL,
                "model_available": model_available,
                "engine_error": str(e)
            }
        except Exception:
            return {"status": "error", "error": str(e), "models": [], "target_model": "", "model_available": False}

# ==============================================================================
# MODEL SELECTION & BENCHMARKING ENDPOINTS
# ==============================================================================

@app.get("/api/rag/models")
async def get_available_models():
    """Get list of available Ollama models and current configuration."""
    from rag.config import RAGConfig
    import httpx
    
    try:
        # Get installed models from Ollama
        installed_models = []
        try:
            response = httpx.get(f"{RAGConfig.OLLAMA_BASE_URL}/api/tags", timeout=10.0)
            response.raise_for_status()
            models_data = response.json().get("models", [])
            installed_models = [
                {
                    "name": m["name"],
                    "size": m.get("size", 0),
                    "modified_at": m.get("modified_at", ""),
                    "digest": m.get("digest", "")[:12] if m.get("digest") else "",
                    "details": m.get("details", {})
                }
                for m in models_data
            ]
        except Exception as e:
            logger.warning(f"[MODELS] Failed to fetch Ollama models: {e}")
        
        return safe_json_serializable({
            "current_model": RAGConfig.OLLAMA_MODEL,
            "installed_models": installed_models,
            "recommended_models": RAGConfig.RECOMMENDED_MODELS,
            "ollama_base_url": RAGConfig.OLLAMA_BASE_URL
        })
    except Exception as e:
        logger.error(f"[MODELS] Error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

class SetModelRequest(BaseModel):
    model: str

@app.post("/api/rag/models/current")
async def set_current_model(request: SetModelRequest):
    """Set the model to use for RAG queries."""
    from rag.config import RAGConfig
    import httpx
    
    try:
        model_name = request.model
        if not model_name:
            raise HTTPException(status_code=400, detail="Model name required")
        
        # Verify model is available in Ollama
        try:
            response = httpx.get(f"{RAGConfig.OLLAMA_BASE_URL}/api/tags", timeout=10.0)
            response.raise_for_status()
            available = [m["name"] for m in response.json().get("models", [])]
            
            # Check if model exists (exact or partial match)
            model_found = any(
                model_name == m or m.startswith(model_name) or model_name.startswith(m.split(":")[0])
                for m in available
            )
            
            if not model_found:
                raise HTTPException(
                    status_code=400, 
                    detail=f"Model '{model_name}' not found. Available: {', '.join(available[:5])}"
                )
        except httpx.RequestError as e:
            logger.warning(f"[MODELS] Could not verify model availability: {e}")
        
        # Update the config
        RAGConfig.OLLAMA_MODEL = model_name
        
        # Reset cached query engine to use new model
        global _rag_query_engine
        _rag_query_engine = None
        
        # Reset agent orchestrator to use new model
        global _agent_orchestrator
        _agent_orchestrator = None
        
        logger.info(f"[MODELS] Model changed to: {model_name}")
        
        return safe_json_serializable({
            "success": True,
            "current_model": model_name,
            "message": f"Model changed to {model_name}"
        })
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[MODELS] Error setting model: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

class BenchmarkRequest(BaseModel):
    models: Optional[List[str]] = None

@app.post("/api/rag/models/benchmark")
async def run_model_benchmark(request: BenchmarkRequest):
    """Run benchmark comparison on specified models."""
    from rag.config import RAGConfig
    from rag.benchmark_engine import BenchmarkEngine
    import httpx
    
    try:
        models = request.models
        
        # If no models specified, use installed models (up to 5)
        if not models:
            try:
                response = httpx.get(f"{RAGConfig.OLLAMA_BASE_URL}/api/tags", timeout=10.0)
                response.raise_for_status()
                models = [m["name"] for m in response.json().get("models", [])][:5]
            except Exception as e:
                raise HTTPException(status_code=400, detail=f"No models specified and could not fetch installed models: {e}")
        
        if not models:
            raise HTTPException(status_code=400, detail="No models available for benchmarking")
        
        logger.info(f"[BENCHMARK] Starting benchmark for {len(models)} models: {models}")
        
        benchmark = BenchmarkEngine()
        result = await benchmark.compare_models(models)
        
        logger.info(f"[BENCHMARK] Complete. Recommendation: {result.get('recommendation')}")
        
        return safe_json_serializable(result)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[BENCHMARK] Error: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/rag/models/benchmark/questions")
async def get_benchmark_questions():
    """Get the list of benchmark questions used for testing."""
    from rag.benchmark_engine import BenchmarkEngine
    
    try:
        benchmark = BenchmarkEngine()
        return safe_json_serializable({
            "questions": benchmark.get_benchmark_questions()
        })
    except Exception as e:
        logger.error(f"[BENCHMARK] Error getting questions: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/rag/documents")
async def rag_documents():
    """Get list of indexed documents."""
    try:
        processor = get_rag_processor()
        return safe_json_serializable(processor.get_documents())
    except Exception as e:
        raise_rag_http_error(e)

@app.delete("/api/rag/index")
async def rag_clear_index():
    """Clear and rebuild index."""
    try:
        processor = get_rag_processor()
        return safe_json_serializable(processor.clear_index())
    except Exception as e:
        raise_rag_http_error(e)

# ==============================================================================
# SCHEDULED INDEXING MANAGEMENT ENDPOINTS
# ==============================================================================

@app.get("/api/rag/schedule")
async def get_index_schedule():
    """Get scheduled indexing status and configuration."""
    from rag.config import RAGConfig
    
    try:
        job = scheduler.get_job('scheduled_indexing') if scheduler else None
        next_run = None
        job_state = "disabled"
        
        if job:
            next_run = job.next_run_time.isoformat() if job.next_run_time else None
            job_state = "active" if job.next_run_time else "paused"
        
        return safe_json_serializable({
            "enabled": RAGConfig.SCHEDULED_INDEX_ENABLED,
            "job_state": job_state,
            "schedule": {
                "hour": RAGConfig.SCHEDULED_INDEX_HOUR,
                "minute": RAGConfig.SCHEDULED_INDEX_MINUTE,
                "days": RAGConfig.SCHEDULED_INDEX_DAY_OF_WEEK,
                "display": f"{RAGConfig.SCHEDULED_INDEX_HOUR:02d}:{RAGConfig.SCHEDULED_INDEX_MINUTE:02d} ({RAGConfig.SCHEDULED_INDEX_DAY_OF_WEEK})"
            },
            "next_run": next_run,
            "last_run": getattr(app.state, 'last_scheduled_index', None)
        })
    except Exception as e:
        logger.error(f"[SCHEDULE] Error getting schedule status: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/rag/schedule/trigger")
async def trigger_scheduled_index():
    """Manually trigger the scheduled indexing job immediately."""
    try:
        job = scheduler.get_job('scheduled_indexing') if scheduler else None
        
        if not job:
            raise HTTPException(status_code=400, detail="Scheduled indexing is not configured")
        
        # Trigger immediately by modifying next run time
        job.modify(next_run_time=datetime.now())
        logger.info("[SCHEDULE] Manual indexing trigger requested")
        
        return {"message": "Indexing job triggered", "status": "started"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[SCHEDULE] Error triggering job: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/rag/schedule/toggle")
async def toggle_scheduled_index(enabled: bool = Query(..., description="Enable or disable scheduled indexing")):
    """Enable or disable scheduled indexing."""
    try:
        job = scheduler.get_job('scheduled_indexing') if scheduler else None
        
        if not job:
            raise HTTPException(status_code=400, detail="Scheduled indexing is not configured")
        
        if enabled:
            scheduler.resume_job('scheduled_indexing')
            logger.info("[SCHEDULE] Scheduled indexing resumed")
        else:
            scheduler.pause_job('scheduled_indexing')
            logger.info("[SCHEDULE] Scheduled indexing paused")
        
        return {"enabled": enabled, "message": f"Scheduled indexing {'enabled' if enabled else 'disabled'}"}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[SCHEDULE] Error toggling job: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/rag/document")
async def rag_serve_document(path: str = Query(..., description="Full path to document")):
    """Serve a document file from the indexed location."""
    from fastapi.responses import FileResponse
    from urllib.parse import unquote
    
    try:
        # Decode the URL-encoded path
        file_path = unquote(path)
        
        # Security check: ensure path is within allowed directories
        processor = get_rag_processor()
        allowed_base = processor.config.FILE_SHARE_PATH
        
        # Normalize paths for comparison
        real_path = os.path.realpath(file_path)
        real_base = os.path.realpath(allowed_base)
        
        if not real_path.startswith(real_base):
            raise HTTPException(status_code=403, detail="Access denied: path outside allowed directory")
        
        if not os.path.exists(file_path):
            raise HTTPException(status_code=404, detail="Document not found")
        
        # Determine content type based on extension
        ext = os.path.splitext(file_path)[1].lower()
        content_types = {
            '.pdf': 'application/pdf',
            '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            '.doc': 'application/msword',
            '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            '.xls': 'application/vnd.ms-excel',
            '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
            '.txt': 'text/plain',
            '.csv': 'text/csv',
            '.html': 'text/html',
            '.htm': 'text/html',
        }
        media_type = content_types.get(ext, 'application/octet-stream')
        
        return FileResponse(
            file_path,
            media_type=media_type,
            filename=os.path.basename(file_path)
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[RAG-DOCUMENT] Error serving document: {e}")
        raise_rag_http_error(e)

@app.post("/api/rag/test-paths")
async def rag_test_paths(request: RagIndexRequest):
    """Test all configured paths and return an array of results."""
    try:
        unc_username = request.unc_username
        unc_password = request.unc_password
        if not unc_username or not unc_password:
            saved_creds = load_unc_credentials()
            if saved_creds:
                unc_username = unc_username or saved_creds.get("username")
                unc_password = unc_password or saved_creds.get("password")

        processor = get_rag_processor()
        paths = processor.config.FILE_SHARE_PATHS or [processor.config.FILE_SHARE_PATH]
        logger.info(f"[RAG-TEST-PATHS] Testing {len(paths)} paths, has_unc_creds={bool(unc_username)}")

        results = []
        for p in paths:
            result = await run_in_threadpool(processor.test_path, p, unc_username, unc_password)
            results.append(safe_json_serializable(result))
        return results
    except Exception as e:
        logger.error(f"[RAG-TEST-PATHS] Error: {str(e)}\n{traceback.format_exc()}")
        raise_rag_http_error(e)

@app.post("/api/rag/test-path")
async def rag_test_path(request: RagIndexRequest):
    """
    Test if a path is accessible and summarize its contents.
    Useful for diagnosing permission/path issues before indexing.
    """
    try:
        # Load saved credentials if not provided in request
        unc_username = request.unc_username
        unc_password = request.unc_password
        
        if not unc_username or not unc_password:
            saved_creds = load_unc_credentials()
            if saved_creds:
                unc_username = unc_username or saved_creds.get("username")
                unc_password = unc_password or saved_creds.get("password")
        
        logger.info(f"[RAG-TEST-PATH] Testing path: {request.path}, has_unc_creds={bool(unc_username)}")
        processor = get_rag_processor()
        result = await run_in_threadpool(processor.test_path, request.path, unc_username, unc_password)
        logger.info(f"[RAG-TEST-PATH] Result: exists={result.get('exists')}, readable={result.get('readable')}, supported_count={result.get('supported_count')}")
        return safe_json_serializable(result)
    except Exception as e:
        logger.error(f"[RAG-TEST-PATH] Error: {str(e)}\n{traceback.format_exc()}")
        raise_rag_http_error(e)

# UNC Credentials file path - try home directory first for better write permissions
def get_unc_credentials_path() -> str:
    """Get a writable path for UNC credentials."""
    import getpass
    # Try user home directory first (more likely writable)
    home_path = os.path.expanduser("~/.probi_unc_credentials.json")
    home_dir = os.path.dirname(home_path)
    
    if os.path.isdir(home_dir) and os.access(home_dir, os.W_OK):
        return home_path
    
    # Fall back to api/rag directory
    return os.path.join(os.path.dirname(__file__), "rag", ".unc_credentials.json")

UNC_CREDENTIALS_FILE = get_unc_credentials_path()
logger.info(f"[UNC-CONFIG] Using credentials file path: {UNC_CREDENTIALS_FILE}")

def save_unc_credentials(username: str, password: str) -> tuple[bool, str]:
    """Save UNC credentials to a local file (simple obfuscation, not encryption).
    Returns (success, error_message)."""
    import base64
    try:
        # Simple obfuscation (not secure encryption, but better than plaintext)
        data = {
            "username": username,
            "password": base64.b64encode(password.encode()).decode()
        }
        creds_dir = os.path.dirname(UNC_CREDENTIALS_FILE)
        if creds_dir:
            os.makedirs(creds_dir, exist_ok=True)
        
        # Check if we can write to the directory
        if creds_dir and not os.access(creds_dir, os.W_OK):
            return False, f"No write permission to directory: {creds_dir}"
        
        with open(UNC_CREDENTIALS_FILE, 'wb') as f:
            f.write(orjson.dumps(data))
        logger.info(f"[UNC-CONFIG] Credentials saved for user: {username} at {UNC_CREDENTIALS_FILE}")
        return True, ""
    except PermissionError as e:
        error_msg = f"Permission denied writing to {UNC_CREDENTIALS_FILE}"
        logger.error(f"[UNC-CONFIG] {error_msg}: {e}")
        return False, error_msg
    except Exception as e:
        error_msg = f"Failed to save credentials: {str(e)}"
        logger.error(f"[UNC-CONFIG] {error_msg}")
        return False, error_msg

def load_unc_credentials() -> Optional[Dict[str, str]]:
    """Load UNC credentials from local file."""
    import base64
    try:
        if not os.path.exists(UNC_CREDENTIALS_FILE):
            return None
        with open(UNC_CREDENTIALS_FILE, 'rb') as f:
            data = orjson.loads(f.read())
        return {
            "username": data.get("username", ""),
            "password": base64.b64decode(data.get("password", "")).decode()
        }
    except Exception as e:
        logger.error(f"[UNC-CONFIG] Failed to load credentials: {e}")
        return None

@app.post("/api/rag/config")
async def rag_save_config(request: UncConfigRequest):
    """Save UNC credentials for network share access."""
    try:
        success, error_msg = save_unc_credentials(request.unc_username, request.unc_password)
        if success:
            return {"status": "success", "message": "Credentials saved", "unc_username": request.unc_username}
        else:
            raise HTTPException(status_code=500, detail=error_msg)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[RAG-CONFIG] Error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/rag/config")
async def rag_get_config():
    """Get UNC configuration status (does not return password)."""
    try:
        from rag.config import RAGConfig
        creds = load_unc_credentials()
        return {
            "unc_configured": creds is not None and bool(creds.get("username")),
            "unc_username": creds.get("username", "") if creds else "",
            "ollama_model": RAGConfig.OLLAMA_MODEL,
            "vision_model": RAGConfig.VISION_MODEL,
            "use_vision_for_ocr": RAGConfig.USE_VISION_FOR_OCR,
            "embedding_model": RAGConfig.EMBEDDING_MODEL,
            "embedding_dimension": RAGConfig.EMBEDDING_DIMENSION,
        }
    except Exception as e:
        logger.error(f"[RAG-CONFIG] Error: {str(e)}")
        return {"unc_configured": False, "unc_username": "", "vision_model": "llava:13b", "use_vision_for_ocr": True, "embedding_model": "mxbai-embed-large", "embedding_dimension": 1024}

@app.get("/api/rag/config/debug")
async def rag_config_debug():
    """Debug endpoint to check credential file path and permissions."""
    import getpass
    try:
        creds_dir = os.path.dirname(UNC_CREDENTIALS_FILE)
        return {
            "credentials_file_path": UNC_CREDENTIALS_FILE,
            "file_exists": os.path.exists(UNC_CREDENTIALS_FILE),
            "directory_exists": os.path.isdir(creds_dir) if creds_dir else True,
            "directory_writable": os.access(creds_dir, os.W_OK) if creds_dir else True,
            "current_user": getpass.getuser(),
            "home_directory": os.path.expanduser("~")
        }
    except Exception as e:
        return {"error": str(e)}

@app.get("/api/rag/test-pdf-extraction")
async def rag_test_pdf_extraction(
    path: str = Query(..., description="Full path to PDF file to test")
):
    """
    Test PDF extraction on a single file without indexing.
    Returns extraction results and diagnostic info for PyMuPDF + Tesseract.
    Handles UNC network paths by copying to local temp first.
    """
    import tempfile
    import shutil
    
    result = {
        "file": path,
        "exists": False,
        "is_unc": path.startswith('\\\\'),
        "pymupdf_installed": False,
        "tesseract_installed": False,
        "tesseract_path": None,
        "native_extraction": {"success": False, "chars": 0, "preview": "", "error": None},
        "ocr_extraction": {"success": False, "chars": 0, "preview": "", "error": None},
        "pages": 0
    }
    
    # Check file exists
    if not os.path.exists(path):
        result["error"] = f"File not found: {path}"
        return result
    result["exists"] = True
    
    # Handle UNC paths - copy to local temp
    local_path = path
    needs_cleanup = False
    
    if path.startswith('\\\\'):
        try:
            ext = os.path.splitext(path)[1]
            temp_fd, local_path = tempfile.mkstemp(suffix=ext)
            os.close(temp_fd)
            shutil.copy2(path, local_path)
            needs_cleanup = True
            result["temp_path"] = local_path
            logger.info(f"Copied UNC file to temp: {path} -> {local_path}")
        except Exception as e:
            result["error"] = f"Failed to copy UNC file: {str(e)}"
            return result
    
    try:
        # Check PyMuPDF
        try:
            import fitz
            result["pymupdf_installed"] = True
            result["pymupdf_version"] = fitz.version[0]
        except ImportError as e:
            result["pymupdf_error"] = str(e)
            return result
        
        # Check Tesseract
        try:
            import pytesseract
            from rag.config import RAGConfig
            
            # Show auto-detected path from config
            result["tesseract_config_path"] = RAGConfig.TESSERACT_CMD
            result["tesseract_search_paths"] = [
                r"C:\Program Files\Tesseract-OCR\tesseract.exe",
                r"C:\Program Files (x86)\Tesseract-OCR\tesseract.exe",
                r"C:\Tesseract-OCR\tesseract.exe",
            ]
            
            # Apply config path if available
            if RAGConfig.TESSERACT_CMD:
                pytesseract.pytesseract.tesseract_cmd = RAGConfig.TESSERACT_CMD
            
            result["tesseract_installed"] = True
            result["tesseract_path"] = pytesseract.pytesseract.tesseract_cmd
            result["tesseract_version"] = str(pytesseract.get_tesseract_version())
        except Exception as e:
            result["tesseract_error"] = str(e)
        
        # Try native extraction
        try:
            doc = fitz.open(local_path)
            result["pages"] = len(doc)
            
            text_parts = []
            for page in doc:
                text_parts.append(page.get_text("text"))
            
            native_text = "\n".join(text_parts)
            result["native_extraction"] = {
                "success": True,
                "chars": len(native_text),
                "preview": native_text[:500] if native_text else "(empty)",
                "error": None
            }
            doc.close()
        except Exception as e:
            result["native_extraction"]["error"] = str(e)
        
        # Try OCR extraction (first page only for speed)
        try:
            import pytesseract
            from PIL import Image
            import io
            
            doc = fitz.open(local_path)
            page = doc[0]
            
            # Render at 150 DPI
            pix = page.get_pixmap(matrix=fitz.Matrix(150/72, 150/72))
            img = Image.open(io.BytesIO(pix.tobytes("png")))
            
            ocr_text = pytesseract.image_to_string(img, lang='eng')
            result["ocr_extraction"] = {
                "success": True,
                "chars": len(ocr_text),
                "preview": ocr_text[:500] if ocr_text else "(empty)",
                "error": None,
                "note": "OCR tested on first page only"
            }
            doc.close()
        except Exception as e:
            result["ocr_extraction"]["error"] = str(e)
        
        return result
    
    finally:
        # Clean up temp file if we created one
        if needs_cleanup and local_path and os.path.exists(local_path):
            try:
                os.remove(local_path)
                logger.debug(f"Cleaned up temp file: {local_path}")
            except Exception as e:
                logger.warning(f"Failed to clean up temp file {local_path}: {e}")

@app.post("/api/rag/generate-db-docs")
async def rag_generate_db_docs():
    """
    Generate database documentation files for RAG indexing.
    Creates markdown files with schema, API, and business glossary information.
    """
    try:
        from rag.database_docs_generator import DatabaseDocsGenerator
        from rag.config import RAGConfig
        
        logger.info("[RAG-DB-DOCS] Starting database documentation generation...")
        
        # Create generator with our database engines
        generator = DatabaseDocsGenerator(
            engines=engines,
            output_path=RAGConfig.DATABASE_DOCS_OUTPUT_PATH
        )
        
        # Generate all documentation (pass app for API introspection)
        result = await run_in_threadpool(generator.generate_all_docs, app)
        
        logger.info(f"[RAG-DB-DOCS] Generation complete: {len(result.get('generated_files', []))} files created")
        
        return safe_json_serializable({
            "status": "success",
            "message": "Database documentation generated successfully",
            "output_path": str(RAGConfig.DATABASE_DOCS_OUTPUT_PATH),
            **result
        })
        
    except Exception as e:
        logger.error(f"[RAG-DB-DOCS] Error generating docs: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

# SQL Query Engine endpoint
_sql_query_engine = None

def get_sql_query_engine():
    global _sql_query_engine
    if _sql_query_engine is None:
        from rag.sql_query_engine import SQLQueryEngine
        _sql_query_engine = SQLQueryEngine()
    return _sql_query_engine

class SQLQueryRequest(BaseModel):
    query: str
    company: Optional[str] = "PAS"

@app.post("/api/rag/sql-query")
async def rag_sql_query(request: SQLQueryRequest):
    """
    Execute a natural language query against the database.
    Converts the query to SQL and returns formatted results.
    """
    try:
        engine = get_sql_query_engine()
        
        # Check if this is a data query
        if not engine.detect_data_query(request.query):
            return safe_json_serializable({
                "success": False,
                "message": "This doesn't appear to be a data query. For document questions, use /api/rag/chat instead.",
                "is_data_query": False
            })
        
        # Execute the query
        result = engine.execute_data_query(request.query)
        response_text = engine.generate_response(request.query, result)
        
        return safe_json_serializable({
            "success": result.get("success", False),
            "answer": response_text,
            "data": result.get("data"),
            "formatted": result.get("formatted"),
            "template_used": result.get("template_used"),
            "params": result.get("params"),
            "companies": result.get("companies"),
            "row_count": result.get("row_count", 0),
            "is_data_query": True
        })
        
    except Exception as e:
        logger.error(f"[RAG-SQL-QUERY] Error: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

# Agent Orchestrator endpoint
_agent_orchestrator = None

def get_agent_orchestrator():
    global _agent_orchestrator
    if _agent_orchestrator is None:
        from rag.agent_orchestrator import AgentOrchestrator
        _agent_orchestrator = AgentOrchestrator()
    return _agent_orchestrator

class AgentRequest(BaseModel):
    query: str
    history: Optional[List[Dict[str, str]]] = None
    stream: bool = True

@app.post("/api/rag/agent")
async def rag_agent(request: AgentRequest):
    """
    Process a query using the Agent Orchestrator.
    The agent automatically routes to the appropriate tool (documents, database, or both).
    """
    try:
        agent = get_agent_orchestrator()
        
        if request.stream:
            def generate():
                for event in agent.process_stream(request.query, request.history):
                    yield f"data: {orjson.dumps(event).decode()}\n\n"
                yield "data: [DONE]\n\n"
            
            return StreamingResponse(generate(), media_type="text/event-stream")
        else:
            result = agent.process(request.query, request.history)
            return safe_json_serializable(result)
    except Exception as e:
        logger.error(f"[RAG-AGENT] Error: {str(e)}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

# ==============================================================================
# CHAT STORAGE ENDPOINTS
# ==============================================================================

# Chat storage singleton
_chat_storage = None

def get_chat_storage():
    global _chat_storage
    if _chat_storage is None:
        from rag.chat_storage import ChatStorage
        _chat_storage = ChatStorage()
    return _chat_storage

class CreateConversationRequest(BaseModel):
    title: Optional[str] = None

class AddMessageRequest(BaseModel):
    role: str
    content: str
    sources: Optional[List[Dict[str, Any]]] = None
    tools_used: Optional[List[str]] = None
    is_data_query: bool = False

class UpdateTitleRequest(BaseModel):
    title: str

@app.get("/api/rag/conversations")
async def get_conversations(limit: int = Query(50, description="Maximum number of conversations to return")):
    """Get list of recent conversations."""
    try:
        storage = get_chat_storage()
        conversations = storage.get_conversations(limit)
        return safe_json_serializable(conversations)
    except Exception as e:
        logger.error(f"[CHAT-API] Error getting conversations: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/rag/conversations")
async def create_conversation(request: CreateConversationRequest):
    """Create a new conversation."""
    try:
        storage = get_chat_storage()
        conversation = storage.create_conversation(request.title)
        return safe_json_serializable(conversation)
    except Exception as e:
        logger.error(f"[CHAT-API] Error creating conversation: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/rag/conversations/{conversation_id}")
async def get_conversation(conversation_id: str):
    """Get a conversation with all its messages."""
    try:
        storage = get_chat_storage()
        conversation = storage.get_conversation(conversation_id)
        if not conversation:
            raise HTTPException(status_code=404, detail="Conversation not found")
        return safe_json_serializable(conversation)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[CHAT-API] Error getting conversation {conversation_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/rag/conversations/{conversation_id}/messages")
async def add_message(conversation_id: str, request: AddMessageRequest):
    """Add a message to a conversation."""
    try:
        storage = get_chat_storage()
        
        # Verify conversation exists
        conv = storage.get_conversation(conversation_id)
        if not conv:
            raise HTTPException(status_code=404, detail="Conversation not found")
        
        message = storage.add_message(
            conversation_id=conversation_id,
            role=request.role,
            content=request.content,
            sources=request.sources,
            tools_used=request.tools_used,
            is_data_query=request.is_data_query
        )
        
        # Auto-generate title from first user message
        if conv["message_count"] == 0 and request.role == "user":
            title = storage.generate_title_from_message(request.content)
            storage.update_conversation_title(conversation_id, title)
        
        return safe_json_serializable(message)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[CHAT-API] Error adding message: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.put("/api/rag/conversations/{conversation_id}/title")
async def update_conversation_title(conversation_id: str, request: UpdateTitleRequest):
    """Update a conversation's title."""
    try:
        storage = get_chat_storage()
        success = storage.update_conversation_title(conversation_id, request.title)
        if not success:
            raise HTTPException(status_code=404, detail="Conversation not found")
        return {"success": True}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[CHAT-API] Error updating title: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/api/rag/conversations/{conversation_id}")
async def delete_conversation(conversation_id: str):
    """Delete a conversation and all its messages."""
    try:
        storage = get_chat_storage()
        success = storage.delete_conversation(conversation_id)
        if not success:
            raise HTTPException(status_code=404, detail="Conversation not found")
        return {"success": True}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[CHAT-API] Error deleting conversation: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# ==============================================================================
# AR/AP ENDPOINTS
# ==============================================================================

@app.get("/api/ar-ap/ar-aging")
async def get_ar_aging(
    company: Optional[str] = Query(None, description="Company filter (PCH, CHA, CLE, PAS)")
):
    """
    Get current AR aging by customer using tblArCust data.
    Returns customer aging buckets with sales rep info.
    """
    start_time = time.time()
    
    try:
        # Determine which databases to query based on company
        if company is None or company == '' or company.upper() == 'PAS':
            db_list = ['PCH', 'CHA']
        else:
            db_list = [company.upper()]
        
        all_records = []
        
        for db_name in db_list:
            if db_name not in engines:
                logger.warning(f"[AR-AGING] Database {db_name} not in engines")
                continue
            
            try:
                query = text("""
                    SELECT
                        c.CustId,
                        c.CustName,
                        s.Name AS SalesRepName,
                        c.CreditLimit,
                        c.TermsCode,
                        c.CreditHold,
                        c.CurAmtDue,
                        c.BalAge1,
                        c.BalAge2,
                        c.BalAge3,
                        c.BalAge4,
                        (c.CurAmtDue + c.BalAge1 + c.BalAge2 + c.BalAge3 + c.BalAge4) AS TotalBalance
                    FROM tblArCust c
                    LEFT JOIN tblArSalesRep s ON c.SalesRepId1 = s.SalesRepID
                    WHERE (c.CurAmtDue + c.BalAge1 + c.BalAge2 + c.BalAge3 + c.BalAge4) <> 0
                    ORDER BY (c.CurAmtDue + c.BalAge1 + c.BalAge2 + c.BalAge3 + c.BalAge4) DESC
                """)
                
                with engines[db_name].connect() as conn:
                    result = conn.execute(query)
                    rows = result.fetchall()
                    
                    for row in rows:
                        all_records.append({
                            "CustId": str(row[0]).strip() if row[0] else '',
                            "CustName": str(row[1]).strip() if row[1] else '',
                            "SalesRepName": str(row[2]).strip() if row[2] else None,
                            "CreditLimit": safe_numeric_value(row[3]),
                            "TermsCode": str(row[4]).strip() if row[4] else '',
                            "CreditHold": bool(row[5]) if row[5] else False,
                            "CurAmtDue": safe_numeric_value(row[6]),
                            "BalAge1": safe_numeric_value(row[7]),
                            "BalAge2": safe_numeric_value(row[8]),
                            "BalAge3": safe_numeric_value(row[9]),
                            "BalAge4": safe_numeric_value(row[10]),
                            "TotalBalance": safe_numeric_value(row[11])
                        })
                        
                logger.info(f"[AR-AGING] Loaded {len(rows)} records from {db_name}")
                        
            except Exception as e:
                logger.error(f"[AR-AGING] Error querying {db_name}: {str(e)}")
                continue
        
        # Sort combined results by TotalBalance descending
        all_records.sort(key=lambda x: x['TotalBalance'], reverse=True)
        
        duration = time.time() - start_time
        logger.info(f"[AR-AGING] Completed in {duration:.2f}s - {len(all_records)} total records")
        
        return all_records
        
    except Exception as e:
        logger.error(f"[AR-AGING] Error: {str(e)}")
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Failed to load AR aging data: {str(e)}")

@app.get("/api/ar-ap/ar-aging-drilldown")
async def get_ar_aging_drilldown(
    cust_id: str = Query(..., description="Customer ID to get invoice details for"),
    company: Optional[str] = Query(None, description="Company filter (PCH, CHA, CLE, PAS)")
):
    """
    Get invoice-level AR aging details for a specific customer.
    Calculates days past due based on invoice date and terms.
    """
    start_time = time.time()
    
    try:
        # Determine which databases to query based on company
        if company is None or company == '' or company.upper() == 'PAS':
            db_list = ['PCH', 'CHA']
        else:
            db_list = [company.upper()]
        
        all_invoices = []
        
        for db_name in db_list:
            if db_name not in engines:
                continue
            
            try:
                query = text("""
                    SELECT
                        c.CustId,
                        c.CustName,
                        h.InvcNum,
                        h.InvcDate,
                        t.NetDueDays AS Terms,
                        (h.TaxSubtotal + h.NonTaxSubtotal + h.SalesTax) AS TotalInvc,
                        ISNULL(p.TotalPaid, 0) AS Pmt,
                        (DATEDIFF(day, h.InvcDate, GETDATE()) - ISNULL(t.NetDueDays, 30)) AS DaysPastDue,
                        CASE WHEN (DATEDIFF(day, h.InvcDate, GETDATE()) - ISNULL(t.NetDueDays, 30)) <= 0 
                            THEN (h.TaxSubtotal + h.NonTaxSubtotal + h.SalesTax - ISNULL(p.TotalPaid, 0)) 
                            ELSE 0 END AS CurrentAmt,
                        CASE WHEN (DATEDIFF(day, h.InvcDate, GETDATE()) - ISNULL(t.NetDueDays, 30)) BETWEEN 1 AND 30 
                            THEN (h.TaxSubtotal + h.NonTaxSubtotal + h.SalesTax - ISNULL(p.TotalPaid, 0)) 
                            ELSE 0 END AS Age1,
                        CASE WHEN (DATEDIFF(day, h.InvcDate, GETDATE()) - ISNULL(t.NetDueDays, 30)) BETWEEN 31 AND 60 
                            THEN (h.TaxSubtotal + h.NonTaxSubtotal + h.SalesTax - ISNULL(p.TotalPaid, 0)) 
                            ELSE 0 END AS Age2,
                        CASE WHEN (DATEDIFF(day, h.InvcDate, GETDATE()) - ISNULL(t.NetDueDays, 30)) BETWEEN 61 AND 90 
                            THEN (h.TaxSubtotal + h.NonTaxSubtotal + h.SalesTax - ISNULL(p.TotalPaid, 0)) 
                            ELSE 0 END AS Age3,
                        CASE WHEN (DATEDIFF(day, h.InvcDate, GETDATE()) - ISNULL(t.NetDueDays, 30)) > 90 
                            THEN (h.TaxSubtotal + h.NonTaxSubtotal + h.SalesTax - ISNULL(p.TotalPaid, 0)) 
                            ELSE 0 END AS Age4,
                        (h.TaxSubtotal + h.NonTaxSubtotal + h.SalesTax - ISNULL(p.TotalPaid, 0)) AS TotalBalance
                    FROM tblArCust AS c
                    RIGHT JOIN tblArHistHeader AS h ON c.CustId = h.CustId
                    LEFT JOIN (
                        SELECT CustId, InvcNum, SUM(ABS(ISNULL(PmtAmt, 0))) AS TotalPaid
                        FROM tblArHistPmt
                        GROUP BY CustId, InvcNum
                    ) AS p ON h.CustId = p.CustId AND h.InvcNum = p.InvcNum
                    LEFT JOIN tblArTermsCode AS t ON c.TermsCode = t.TermsCode
                    WHERE c.CustId = :cust_id
                    AND (h.TaxSubtotal + h.NonTaxSubtotal + h.SalesTax - ISNULL(p.TotalPaid, 0)) <> 0
                    ORDER BY h.InvcDate DESC
                """)
                
                with engines[db_name].connect() as conn:
                    result = conn.execute(query, {"cust_id": cust_id})
                    rows = result.fetchall()
                    
                    for row in rows:
                        all_invoices.append({
                            "CustId": str(row[0]).strip() if row[0] else '',
                            "CustName": str(row[1]).strip() if row[1] else '',
                            "InvcNum": str(row[2]).strip() if row[2] else '',
                            "InvcDate": row[3].isoformat() if row[3] else None,
                            "Terms": safe_numeric_value(row[4]) or 30,
                            "TotalInvc": safe_numeric_value(row[5]),
                            "Pmt": safe_numeric_value(row[6]),
                            "DaysPastDue": safe_numeric_value(row[7]),
                            "CurrentAmt": safe_numeric_value(row[8]),
                            "Age1": safe_numeric_value(row[9]),
                            "Age2": safe_numeric_value(row[10]),
                            "Age3": safe_numeric_value(row[11]),
                            "Age4": safe_numeric_value(row[12]),
                            "TotalBalance": safe_numeric_value(row[13])
                        })
                        
                logger.info(f"[AR-AGING-DRILLDOWN] Loaded {len(rows)} invoices from {db_name} for customer {cust_id}")
                        
            except Exception as e:
                logger.error(f"[AR-AGING-DRILLDOWN] Error querying {db_name}: {str(e)}")
                continue
        
        duration = time.time() - start_time
        logger.info(f"[AR-AGING-DRILLDOWN] Completed in {duration:.2f}s - {len(all_invoices)} invoices")
        
        return all_invoices
        
    except Exception as e:
        logger.error(f"[AR-AGING-DRILLDOWN] Error: {str(e)}")
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Failed to load AR aging drilldown: {str(e)}")

# ==============================================================================
# AP AGING ENDPOINTS
# ==============================================================================

@app.get("/api/ar-ap/ap-aging")
async def get_ap_aging(
    company: Optional[str] = Query(None, description="Company filter (PCH, CHA, CLE, PAS)")
):
    """
    Get current AP aging by vendor using tblApOpenInvoice data.
    Returns vendor aging buckets with terms info.
    """
    start_time = time.time()
    
    try:
        # Determine which databases to query based on company
        if company is None or company == '' or company.upper() == 'PAS':
            db_list = ['PCH', 'CHA']
        else:
            db_list = [company.upper()]
        
        all_records = []
        
        for db_name in db_list:
            if db_name not in engines:
                logger.warning(f"[AP-AGING] Database {db_name} not in engines")
                continue
            
            try:
                # Query to get AP aging by vendor, calculating aging buckets based on NetDueDate
                # Using InvoiceTotal as the balance amount since Balance column may not exist
                query = text("""
                    SELECT
                        i.VendorID,
                        v.Name AS VendorName,
                        i.TermsCode,
                        SUM(CASE WHEN DATEDIFF(day, i.NetDueDate, GETDATE()) <= 0 THEN i.BaseGrossAmtDue ELSE 0 END) AS CurAmtDue,
                        SUM(CASE WHEN DATEDIFF(day, i.NetDueDate, GETDATE()) BETWEEN 1 AND 30 THEN i.BaseGrossAmtDue ELSE 0 END) AS BalAge1,
                        SUM(CASE WHEN DATEDIFF(day, i.NetDueDate, GETDATE()) BETWEEN 31 AND 60 THEN i.BaseGrossAmtDue ELSE 0 END) AS BalAge2,
                        SUM(CASE WHEN DATEDIFF(day, i.NetDueDate, GETDATE()) BETWEEN 61 AND 90 THEN i.BaseGrossAmtDue ELSE 0 END) AS BalAge3,
                        SUM(CASE WHEN DATEDIFF(day, i.NetDueDate, GETDATE()) > 90 THEN i.BaseGrossAmtDue ELSE 0 END) AS BalAge4,
                        SUM(i.BaseGrossAmtDue) AS TotalBalance
                    FROM tblApOpenInvoice i
                    LEFT JOIN tblApVendor v ON i.VendorID = v.VendorID
                    WHERE i.Status = 1
                    GROUP BY i.VendorID, v.Name, i.TermsCode
                    HAVING SUM(i.BaseGrossAmtDue) <> 0
                    ORDER BY SUM(i.BaseGrossAmtDue) DESC
                """)
                
                with engines[db_name].connect() as conn:
                    result = conn.execute(query)
                    rows = result.fetchall()
                    
                    for row in rows:
                        all_records.append({
                            "VendorID": str(row[0]).strip() if row[0] else '',
                            "VendorName": str(row[1]).strip() if row[1] else '',
                            "TermsCode": str(row[2]).strip() if row[2] else '',
                            "CurAmtDue": safe_numeric_value(row[3]),
                            "BalAge1": safe_numeric_value(row[4]),
                            "BalAge2": safe_numeric_value(row[5]),
                            "BalAge3": safe_numeric_value(row[6]),
                            "BalAge4": safe_numeric_value(row[7]),
                            "TotalBalance": safe_numeric_value(row[8])
                        })
                        
                logger.info(f"[AP-AGING] Loaded {len(rows)} records from {db_name}")
                        
            except Exception as e:
                logger.error(f"[AP-AGING] Error querying {db_name}: {str(e)}")
                continue
        
        # Sort combined results by TotalBalance descending
        all_records.sort(key=lambda x: x['TotalBalance'], reverse=True)
        
        duration = time.time() - start_time
        logger.info(f"[AP-AGING] Completed in {duration:.2f}s - {len(all_records)} total records")
        
        return all_records
        
    except Exception as e:
        logger.error(f"[AP-AGING] Error: {str(e)}")
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Failed to load AP aging data: {str(e)}")


@app.get("/api/ar-ap/ap-aging-drilldown")
async def get_ap_aging_drilldown(
    vendor_id: str = Query(..., description="Vendor ID to get invoice details for"),
    company: Optional[str] = Query(None, description="Company filter (PCH, CHA, CLE, PAS)")
):
    """
    Get invoice-level AP aging details for a specific vendor.
    Uses tblApOpenInvoice and tblApVendor tables.
    """
    start_time = time.time()
    
    try:
        # Determine which databases to query based on company
        if company is None or company == '' or company.upper() == 'PAS':
            db_list = ['PCH', 'CHA']
        else:
            db_list = [company.upper()]
        
        all_invoices = []
        
        for db_name in db_list:
            if db_name not in engines:
                continue
            
            try:
                query = text("""
                    SELECT
                        i.VendorID,
                        v.Name AS VendorName,
                        i.InvoiceNum,
                        i.InvoiceDate,
                        i.TermsCode,
                        i.NetDueDate,
                        DATEDIFF(day, i.NetDueDate, GETDATE()) AS DaysPastDue,
                        i.BaseGrossAmtDue,
                        CASE WHEN DATEDIFF(day, i.NetDueDate, GETDATE()) <= 0 THEN i.BaseGrossAmtDue ELSE 0 END AS CurrentAmt,
                        CASE WHEN DATEDIFF(day, i.NetDueDate, GETDATE()) BETWEEN 1 AND 30 THEN i.BaseGrossAmtDue ELSE 0 END AS Age1,
                        CASE WHEN DATEDIFF(day, i.NetDueDate, GETDATE()) BETWEEN 31 AND 60 THEN i.BaseGrossAmtDue ELSE 0 END AS Age2,
                        CASE WHEN DATEDIFF(day, i.NetDueDate, GETDATE()) BETWEEN 61 AND 90 THEN i.BaseGrossAmtDue ELSE 0 END AS Age3,
                        CASE WHEN DATEDIFF(day, i.NetDueDate, GETDATE()) > 90 THEN i.BaseGrossAmtDue ELSE 0 END AS Age4,
                        i.BaseGrossAmtDue AS TotalBalance
                    FROM tblApOpenInvoice i
                    LEFT JOIN tblApVendor v ON i.VendorID = v.VendorID
                    WHERE i.VendorID = :vendor_id
                    AND i.Status = 1
                    AND i.BaseGrossAmtDue <> 0
                    ORDER BY i.InvoiceDate DESC
                """)
                
                with engines[db_name].connect() as conn:
                    result = conn.execute(query, {"vendor_id": vendor_id})
                    rows = result.fetchall()
                    
                    for row in rows:
                        all_invoices.append({
                            "VendorID": str(row[0]).strip() if row[0] else '',
                            "VendorName": str(row[1]).strip() if row[1] else '',
                            "InvoiceNum": str(row[2]).strip() if row[2] else '',
                            "InvoiceDate": row[3].isoformat() if row[3] else None,
                            "TermsCode": str(row[4]).strip() if row[4] else '',
                            "NetDueDate": row[5].isoformat() if row[5] else None,
                            "DaysPastDue": safe_numeric_value(row[6]),
                            "InvoiceTotal": safe_numeric_value(row[7]),
                            "CurrentAmt": safe_numeric_value(row[8]),
                            "Age1": safe_numeric_value(row[9]),
                            "Age2": safe_numeric_value(row[10]),
                            "Age3": safe_numeric_value(row[11]),
                            "Age4": safe_numeric_value(row[12]),
                            "TotalBalance": safe_numeric_value(row[13])
                        })
                        
                logger.info(f"[AP-AGING-DRILLDOWN] Loaded {len(rows)} invoices from {db_name} for vendor {vendor_id}")
                        
            except Exception as e:
                logger.error(f"[AP-AGING-DRILLDOWN] Error querying {db_name}: {str(e)}")
                continue
        
        duration = time.time() - start_time
        logger.info(f"[AP-AGING-DRILLDOWN] Completed in {duration:.2f}s - {len(all_invoices)} invoices")
        
        return all_invoices
        
    except Exception as e:
        logger.error(f"[AP-AGING-DRILLDOWN] Error: {str(e)}")
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Failed to load AP aging drilldown: {str(e)}")


# ==============================================================================
# LOGIN AUDIT ENDPOINTS
# ==============================================================================

from rag.login_audit_storage import (
    log_login as db_log_login, 
    get_login_history, 
    get_unique_users, 
    log_page_visit as db_log_page_visit,
    get_page_visit_history,
    get_page_visit_summary,
    DB_PATH as LOGIN_AUDIT_DB_PATH, 
    init_db as init_login_audit_db
)

# Ensure login audit DB is initialized
try:
    init_login_audit_db()
    logger.info(f"[LOGIN-AUDIT] Database initialized at: {LOGIN_AUDIT_DB_PATH}")
except Exception as e:
    logger.error(f"[LOGIN-AUDIT] Failed to initialize database: {e}")

class LoginAuditRequest(BaseModel):
    user_id: str
    user_email: str
    user_name: Optional[str] = None
    user_agent: Optional[str] = None
    is_session_resume: Optional[bool] = False

@app.post("/api/log-login")
async def log_login_endpoint(request: LoginAuditRequest, req: Request):
    """Log a successful user login or session resumption."""
    try:
        # Get client IP - handle proxy headers
        client_ip = req.headers.get("X-Forwarded-For", "").split(",")[0].strip()
        if not client_ip:
            client_ip = req.client.host if req.client else None
        
        login_type = "session_resume" if request.is_session_resume else "login"
        logger.info(f"[LOGIN-AUDIT] Logging {login_type} for {request.user_email} (IP: {client_ip})")
        
        record_id = db_log_login(
            user_id=request.user_id,
            user_email=request.user_email,
            user_name=request.user_name,
            ip_address=client_ip,
            user_agent=request.user_agent,
            login_type=login_type
        )
        
        logger.info(f"[LOGIN-AUDIT] Successfully logged {login_type} for {request.user_email} (Record ID: {record_id})")
        return {"status": "logged", "id": record_id, "login_type": login_type}
        
    except Exception as e:
        logger.error(f"[LOGIN-AUDIT] Failed to log login: {str(e)}")
        logger.error(f"[LOGIN-AUDIT] Full traceback:\n{traceback.format_exc()}")
        # Don't fail the login flow if audit logging fails
        return {"status": "error", "message": str(e)}

@app.get("/api/login-audit")
async def get_login_audit(
    days: int = Query(default=30, ge=1, le=365),
    limit: int = Query(default=100, ge=1, le=1000)
):
    """Get login audit history."""
    try:
        logins = get_login_history(days=days, limit=limit)
        unique_users = get_unique_users(days=days)
        
        logger.info(f"[LOGIN-AUDIT] Retrieved {len(logins)} logins, {len(unique_users)} unique users (last {days} days)")
        
        return {
            "logins": logins,
            "unique_users": unique_users,
            "days": days
        }
        
    except Exception as e:
        logger.error(f"[LOGIN-AUDIT] Failed to get audit history: {str(e)}")
        logger.error(f"[LOGIN-AUDIT] Full traceback:\n{traceback.format_exc()}")
        raise HTTPException(status_code=500, detail=f"Failed to get login audit: {str(e)}")

@app.get("/api/login-audit/test")
async def test_login_audit():
    """Test endpoint to verify login audit is working."""
    try:
        record_id = db_log_login(
            user_id="test-user",
            user_email="test@test.com",
            user_name="Test User",
            ip_address="127.0.0.1",
            user_agent="Test Agent",
            login_type="test"
        )
        
        history = get_login_history(days=1, limit=10)
        
        return {
            "status": "success",
            "record_id": record_id,
            "recent_records": len(history),
            "message": "Login audit is working correctly"
        }
    except Exception as e:
        logger.error(f"[LOGIN-AUDIT] Test failed: {str(e)}")
        return {"status": "error", "message": str(e)}

@app.get("/api/login-audit/health")
async def login_audit_health():
    """Health check for login audit database."""
    try:
        import sqlite3
        from pathlib import Path
        
        db_path = Path(LOGIN_AUDIT_DB_PATH)
        file_exists = db_path.exists()
        
        row_count = 0
        latest_login = None
        
        if file_exists:
            conn = sqlite3.connect(LOGIN_AUDIT_DB_PATH)
            cursor = conn.cursor()
            cursor.execute("SELECT COUNT(*) FROM login_audit")
            row_count = cursor.fetchone()[0]
            cursor.execute("SELECT MAX(login_time) FROM login_audit")
            latest_login = cursor.fetchone()[0]
            conn.close()
        
        return {
            "status": "ok",
            "db_path": str(db_path.absolute()),
            "file_exists": file_exists,
            "row_count": row_count,
            "latest_login_time": latest_login
        }
    except Exception as e:
        return {
            "status": "error",
            "error": str(e),
            "db_path": str(LOGIN_AUDIT_DB_PATH)
        }

# ==============================================================================
# PAGE VISIT TRACKING ENDPOINTS
# ==============================================================================

class PageVisitRequest(BaseModel):
    user_id: str
    user_email: str
    user_name: Optional[str] = None
    page_path: str
    page_title: str
    user_agent: Optional[str] = None

@app.post("/api/log-page-visit")
async def log_page_visit_endpoint(request: PageVisitRequest, req: Request):
    """Log a user page visit."""
    try:
        # Get client IP - handle proxy headers
        client_ip = req.headers.get("X-Forwarded-For", "").split(",")[0].strip()
        if not client_ip:
            client_ip = req.client.host if req.client else None
        
        record_id = db_log_page_visit(
            user_id=request.user_id,
            user_email=request.user_email,
            user_name=request.user_name,
            page_path=request.page_path,
            page_title=request.page_title,
            ip_address=client_ip,
            user_agent=request.user_agent
        )
        
        logger.debug(f"[PAGE-VISIT] Logged visit: {request.user_email} -> {request.page_path}")
        return {"status": "logged", "id": record_id}
        
    except Exception as e:
        logger.error(f"[PAGE-VISIT] Failed to log page visit: {str(e)}")
        # Don't fail - page tracking is non-critical
        return {"status": "error", "message": str(e)}

@app.get("/api/page-visits")
async def get_page_visits(
    days: int = Query(default=30, ge=1, le=365),
    limit: int = Query(default=500, ge=1, le=1000),
    user_email: Optional[str] = Query(default=None)
):
    """Get page visit history with summary."""
    try:
        visits = get_page_visit_history(days=days, limit=limit, user_email=user_email)
        summary = get_page_visit_summary(days=days)
        
        logger.info(f"[PAGE-VISIT] Retrieved {len(visits)} visits (last {days} days)")
        
        return {
            "visits": visits,
            "summary": summary,
            "days": days
        }
        
    except Exception as e:
        logger.error(f"[PAGE-VISIT] Failed to get page visits: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get page visits: {str(e)}")

# ==============================================================================
# SESSION TIMEOUT SETTINGS ENDPOINTS
# ==============================================================================

from rag.settings_storage import (
    get_session_timeout_settings,
    set_session_timeout_settings,
    init_db as init_settings_db
)

# Ensure settings DB is initialized
try:
    init_settings_db()
    logger.info("[SETTINGS] Application settings database initialized")
except Exception as e:
    logger.error(f"[SETTINGS] Failed to initialize settings database: {e}")

class SessionTimeoutSettingsRequest(BaseModel):
    timeout_minutes: int
    warning_seconds: int

@app.get("/api/settings/session-timeout")
async def get_session_timeout():
    """Get session timeout settings (public endpoint - needed for session timeout to work)."""
    try:
        settings = get_session_timeout_settings()
        return {
            "timeout_minutes": settings['timeout_minutes'],
            "warning_seconds": settings['warning_seconds']
        }
    except Exception as e:
        logger.error(f"[SETTINGS] Failed to get session timeout settings: {str(e)}")
        # Return defaults on error
        return {
            "timeout_minutes": 30,
            "warning_seconds": 60
        }

@app.post("/api/settings/session-timeout")
async def update_session_timeout(
    request: SessionTimeoutSettingsRequest,
    requester_email: str = Query(default=None)
):
    """Update session timeout settings (admin only)."""
    try:
        # Validate ranges
        if not (1 <= request.timeout_minutes <= 480):
            raise HTTPException(
                status_code=400, 
                detail="timeout_minutes must be between 1 and 480"
            )
        
        if not (10 <= request.warning_seconds <= 300):
            raise HTTPException(
                status_code=400, 
                detail="warning_seconds must be between 10 and 300"
            )
        
        # Ensure warning is less than timeout
        if request.warning_seconds >= request.timeout_minutes * 60:
            raise HTTPException(
                status_code=400,
                detail="warning_seconds must be less than total timeout"
            )
        
        set_session_timeout_settings(
            timeout_minutes=request.timeout_minutes,
            warning_seconds=request.warning_seconds,
            updated_by=requester_email
        )
        
        logger.info(
            f"[SETTINGS] Session timeout updated: {request.timeout_minutes}min / {request.warning_seconds}s "
            f"(by: {requester_email or 'unknown'})"
        )
        
        return {
            "status": "updated",
            "timeout_minutes": request.timeout_minutes,
            "warning_seconds": request.warning_seconds
        }
        
    except HTTPException:
        raise
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        logger.error(f"[SETTINGS] Failed to update session timeout: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to update settings: {str(e)}")

# ==============================================================================
# FINANCIAL PACKAGES CONFIGURATION ENDPOINTS
# ==============================================================================

from rag.financial_packages_storage import (
    get_all_packages as db_get_all_packages,
    get_package as db_get_package,
    create_package as db_create_package,
    update_package as db_update_package,
    delete_package as db_delete_package,
    get_available_options as db_get_package_options
)


class CreatePackageRequest(BaseModel):
    name: str
    entities: List[str]
    report_types: List[str]
    combine_to_pdf: bool = True
    user_email: str = None


class UpdatePackageRequest(BaseModel):
    name: str = None
    entities: List[str] = None
    report_types: List[str] = None
    combine_to_pdf: bool = None
    user_email: str = None


@app.get("/api/financial-packages")
async def get_financial_packages():
    """Get all financial package configurations."""
    try:
        packages = db_get_all_packages()
        return {"packages": packages}
    except Exception as e:
        logger.error(f"[FIN-PACKAGES] Failed to get packages: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get packages: {str(e)}")


@app.get("/api/financial-packages/options")
async def get_financial_package_options():
    """Get available entities and report types for package configuration."""
    try:
        options = db_get_package_options()
        return options
    except Exception as e:
        logger.error(f"[FIN-PACKAGES] Failed to get options: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get options: {str(e)}")


@app.get("/api/financial-packages/{package_id}")
async def get_financial_package(package_id: str):
    """Get a specific financial package configuration."""
    try:
        package = db_get_package(package_id)
        if not package:
            raise HTTPException(status_code=404, detail="Package not found")
        return package
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[FIN-PACKAGES] Failed to get package {package_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get package: {str(e)}")


@app.post("/api/financial-packages")
async def create_financial_package(request: CreatePackageRequest):
    """Create a new financial package configuration (admin only)."""
    try:
        # Check admin permission if user_email provided
        if request.user_email:
            if not db_is_admin(request.user_email):
                raise HTTPException(status_code=403, detail="Only admins can create packages")
        
        package = db_create_package(
            name=request.name,
            entities=request.entities,
            report_types=request.report_types,
            combine_to_pdf=request.combine_to_pdf,
            created_by=request.user_email
        )
        logger.info(f"[FIN-PACKAGES] Created package: {request.name}")
        return package
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[FIN-PACKAGES] Failed to create package: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to create package: {str(e)}")


@app.put("/api/financial-packages/{package_id}")
async def update_financial_package(package_id: str, request: UpdatePackageRequest):
    """Update an existing financial package configuration (admin only)."""
    try:
        # Check admin permission if user_email provided
        if request.user_email:
            if not db_is_admin(request.user_email):
                raise HTTPException(status_code=403, detail="Only admins can update packages")
        
        package = db_update_package(
            package_id=package_id,
            name=request.name,
            entities=request.entities,
            report_types=request.report_types,
            combine_to_pdf=request.combine_to_pdf,
            updated_by=request.user_email
        )
        if not package:
            raise HTTPException(status_code=404, detail="Package not found")
        
        logger.info(f"[FIN-PACKAGES] Updated package: {package_id}")
        return package
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[FIN-PACKAGES] Failed to update package {package_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to update package: {str(e)}")


@app.delete("/api/financial-packages/{package_id}")
async def delete_financial_package(
    package_id: str,
    user_email: str = Query(None)
):
    """Delete a financial package configuration (admin only)."""
    try:
        # Check admin permission if user_email provided
        if user_email:
            if not db_is_admin(user_email):
                raise HTTPException(status_code=403, detail="Only admins can delete packages")
        
        deleted = db_delete_package(package_id)
        if not deleted:
            raise HTTPException(status_code=404, detail="Package not found")
        
        logger.info(f"[FIN-PACKAGES] Deleted package: {package_id}")
        return {"status": "deleted", "package_id": package_id}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[FIN-PACKAGES] Failed to delete package {package_id}: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to delete package: {str(e)}")


# ==============================================================================
# ADMIN USER MANAGEMENT ENDPOINTS
# ==============================================================================

from rag.admin_storage import (
    is_admin as db_is_admin,
    is_global_admin as db_is_global_admin,
    get_role as db_get_role,
    get_all_admins as db_get_all_admins,
    add_admin as db_add_admin,
    remove_admin as db_remove_admin,
    update_admin_role as db_update_admin_role
)

class AddAdminRequest(BaseModel):
    email: str
    role: str = "admin"

@app.get("/api/admin/check")
async def check_admin_status(email: str = Query(...)):
    """Check if a user is an admin and return their role."""
    try:
        is_admin = db_is_admin(email)
        is_global = db_is_global_admin(email)
        role = db_get_role(email)
        
        return {
            "is_admin": is_admin,
            "is_global_admin": is_global,
            "role": role
        }
    except Exception as e:
        logger.error(f"[ADMIN] Failed to check admin status: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to check admin status: {str(e)}")

@app.get("/api/admin/list")
async def list_admins(requester_email: str = Query(...)):
    """List all admins (global_admin only)."""
    try:
        # Verify requester is a global admin
        if not db_is_global_admin(requester_email):
            raise HTTPException(status_code=403, detail="Only global admins can list admins")
        
        admins = db_get_all_admins()
        return {"admins": admins}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[ADMIN] Failed to list admins: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to list admins: {str(e)}")

@app.post("/api/admin/add")
async def add_admin_endpoint(request: AddAdminRequest, requester_email: str = Query(...)):
    """Add a new admin (global_admin only)."""
    try:
        # Verify requester is a global admin
        if not db_is_global_admin(requester_email):
            raise HTTPException(status_code=403, detail="Only global admins can add admins")
        
        admin = db_add_admin(
            email=request.email,
            role=request.role,
            added_by=requester_email
        )
        
        logger.info(f"[ADMIN] Added admin: {request.email} (role: {request.role}) by {requester_email}")
        return {"status": "added", "admin": admin}
        
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[ADMIN] Failed to add admin: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to add admin: {str(e)}")

@app.delete("/api/admin/remove")
async def remove_admin_endpoint(email: str = Query(...), requester_email: str = Query(...)):
    """Remove an admin (global_admin only)."""
    try:
        # Verify requester is a global admin
        if not db_is_global_admin(requester_email):
            raise HTTPException(status_code=403, detail="Only global admins can remove admins")
        
        removed = db_remove_admin(email)
        
        if removed:
            logger.info(f"[ADMIN] Removed admin: {email} by {requester_email}")
            return {"status": "removed", "email": email}
        else:
            raise HTTPException(status_code=404, detail=f"Admin not found: {email}")
        
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[ADMIN] Failed to remove admin: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to remove admin: {str(e)}")

# ==============================================================================
# USER ROLES ENDPOINTS
# ==============================================================================

from rag.user_roles_storage import (
    get_user_roles as db_get_user_roles,
    has_role as db_has_role,
    add_user_role as db_add_user_role,
    remove_user_role as db_remove_user_role,
    get_all_user_roles as db_get_all_user_roles
)

@app.get("/api/user/roles")
async def get_user_roles_endpoint(email: str = Query(...)):
    """Get all roles for a user."""
    try:
        roles = db_get_user_roles(email)
        return {"roles": roles, "email": email}
    except Exception as e:
        logger.error(f"[USER-ROLES] Failed to get roles: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get user roles: {str(e)}")

@app.post("/api/user/roles")
async def add_user_role_endpoint(
    email: str = Query(...),
    role: str = Query(...),
    requester_email: str = Query(...)
):
    """Add a role to a user (admin only)."""
    try:
        # Verify requester is an admin
        if not db_is_admin(requester_email):
            raise HTTPException(status_code=403, detail="Only admins can add user roles")
        
        result = db_add_user_role(email, role, requester_email)
        logger.info(f"[USER-ROLES] Added role {role} to {email} by {requester_email}")
        return {"status": "added", "result": result}
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[USER-ROLES] Failed to add role: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to add user role: {str(e)}")

@app.delete("/api/user/roles")
async def remove_user_role_endpoint(
    email: str = Query(...),
    role: str = Query(...),
    requester_email: str = Query(...)
):
    """Remove a role from a user (admin only)."""
    try:
        # Verify requester is an admin
        if not db_is_admin(requester_email):
            raise HTTPException(status_code=403, detail="Only admins can remove user roles")
        
        removed = db_remove_user_role(email, role)
        if removed:
            logger.info(f"[USER-ROLES] Removed role {role} from {email} by {requester_email}")
            return {"status": "removed", "email": email, "role": role}
        else:
            raise HTTPException(status_code=404, detail=f"Role not found for user")
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[USER-ROLES] Failed to remove role: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to remove user role: {str(e)}")

# ==============================================================================
# AR NOTES ENDPOINTS
# ==============================================================================

from rag.ar_notes_storage import (
    get_notes as db_get_ar_notes,
    add_note as db_add_ar_note,
    delete_note as db_delete_ar_note,
    get_customers_with_notes as db_get_customers_with_notes,
    update_note as db_update_ar_note
)

class AddArNoteRequest(BaseModel):
    customer_id: str
    entity_code: str = 'PAS'
    note_text: str
    user_email: str

@app.get("/api/ar/notes")
async def get_ar_notes_endpoint(
    customer_id: str = Query(...),
    entity_code: str = Query('PAS')
):
    """Get all notes for a customer."""
    try:
        notes = db_get_ar_notes(customer_id, entity_code)
        return notes
    except Exception as e:
        logger.error(f"[AR-NOTES] Failed to get notes: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get AR notes: {str(e)}")

@app.get("/api/ar/notes/customers")
async def get_customers_with_notes_endpoint(
    entity_code: str = Query('PAS')
):
    """Get list of customer IDs that have notes."""
    try:
        customer_ids = db_get_customers_with_notes(entity_code)
        return {"customer_ids": customer_ids}
    except Exception as e:
        logger.error(f"[AR-NOTES] Failed to get customers with notes: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get customers: {str(e)}")

@app.post("/api/ar/notes")
async def add_ar_note_endpoint(request: AddArNoteRequest):
    """Add a note for a customer (AR users and admins only)."""
    try:
        # Check if user has permission (ar_user role or admin)
        is_ar_user = db_has_role(request.user_email, 'ar_user')
        is_admin = db_is_admin(request.user_email)
        
        if not is_ar_user and not is_admin:
            raise HTTPException(status_code=403, detail="Only AR users and admins can add notes")
        
        note = db_add_ar_note(
            customer_id=request.customer_id,
            entity_code=request.entity_code,
            note_text=request.note_text,
            created_by=request.user_email
        )
        logger.info(f"[AR-NOTES] Added note for customer {request.customer_id} by {request.user_email}")
        return note
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[AR-NOTES] Failed to add note: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to add AR note: {str(e)}")

class UpdateArNoteRequest(BaseModel):
    note_text: str
    user_email: str

@app.put("/api/ar/notes/{note_id}")
async def update_ar_note_endpoint(note_id: int, request: UpdateArNoteRequest):
    """Update an existing note (AR users and admins only)."""
    try:
        # Check if user has permission (ar_user role or admin)
        is_ar_user = db_has_role(request.user_email, 'ar_user')
        is_admin = db_is_admin(request.user_email)
        
        if not is_ar_user and not is_admin:
            raise HTTPException(status_code=403, detail="Only AR users and admins can edit notes")
        
        updated = db_update_ar_note(note_id, request.note_text, request.user_email)
        if updated:
            logger.info(f"[AR-NOTES] Updated note {note_id} by {request.user_email}")
            return updated
        else:
            raise HTTPException(status_code=404, detail="Note not found")
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[AR-NOTES] Failed to update note: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to update AR note: {str(e)}")

@app.delete("/api/ar/notes/{note_id}")
async def delete_ar_note_endpoint(
    note_id: int,
    user_email: str = Query(...)
):
    """Delete a note (AR users and admins only)."""
    try:
        # Check if user has permission (ar_user role or admin)
        is_ar_user = db_has_role(user_email, 'ar_user')
        is_admin = db_is_admin(user_email)
        
        if not is_ar_user and not is_admin:
            raise HTTPException(status_code=403, detail="Only AR users and admins can delete notes")
        
        deleted = db_delete_ar_note(note_id)
        if deleted:
            logger.info(f"[AR-NOTES] Deleted note {note_id} by {user_email}")
            return {"status": "deleted", "note_id": note_id}
        else:
            raise HTTPException(status_code=404, detail="Note not found")
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[AR-NOTES] Failed to delete note: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to delete AR note: {str(e)}")

# ==============================================================================
# LABOR / PAYROLL ENDPOINTS (Paylocity Integration)
# ==============================================================================

from rag.labor_storage import (
    is_data_cached as labor_is_cached,
    get_cached_summary as labor_get_summary,
    get_cached_by_cost_center as labor_get_by_cc,
    get_cost_centers as labor_get_ccs,
    get_available_check_dates as labor_get_dates,
    get_summary_by_period as labor_get_summary_by_period,
    get_by_cost_center_by_period as labor_get_by_cc_period,
    get_cost_centers_for_year as labor_get_ccs_year,
    get_available_periods as labor_get_periods,
    store_payroll_data as labor_store,
    log_sync_start,
    log_sync_complete
)
from rag.paylocity_client import is_configured as paylocity_configured, get_client as get_paylocity_client

@app.get("/api/labor/config-status")
async def get_labor_config_status():
    """Check if Paylocity API is configured."""
    configured = paylocity_configured()
    return {
        "configured": configured,
        "message": "Paylocity API is configured" if configured else "Paylocity credentials not set"
    }

@app.get("/api/labor/available-periods")
async def get_labor_available_periods():
    """Get list of year/months that have data."""
    try:
        periods = labor_get_periods()
        return periods
    except Exception as e:
        logger.error(f"[LABOR] Failed to get available periods: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get available periods: {str(e)}")

@app.get("/api/labor/check-dates")
async def get_labor_check_dates():
    """Get list of available cached check dates (legacy)."""
    try:
        dates = labor_get_dates()
        return dates
    except Exception as e:
        logger.error(f"[LABOR] Failed to get check dates: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get check dates: {str(e)}")

@app.get("/api/labor/check-dates-in-range")
async def get_labor_check_dates_in_range(
    company: str = Query(...),
    year: int = Query(...),
    month: int = Query(...),
    period_type: str = Query('MTD')
):
    """Get list of check dates within a period range."""
    try:
        if company not in ['CLE', 'PAS']:
            raise HTTPException(status_code=400, detail="Company must be CLE or PAS")
        if period_type not in ['MTD', 'QTD', 'YTD']:
            raise HTTPException(status_code=400, detail="period_type must be MTD, QTD, or YTD")
        
        from rag.labor_storage import get_check_dates_in_range
        return get_check_dates_in_range(company, year, month, period_type)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[LABOR] Failed to get check dates in range: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get check dates: {str(e)}")

@app.get("/api/labor/summary")
async def get_labor_summary(
    company: str = Query(...),
    year: int = Query(...),
    month: int = Query(...),
    period_type: str = Query('MTD'),
    check_date: Optional[str] = Query(None)
):
    """Get aggregated labor summary for a company and period (MTD/QTD/YTD)."""
    try:
        if company not in ['CLE', 'PAS']:
            raise HTTPException(status_code=400, detail="Company must be CLE or PAS")
        if period_type not in ['MTD', 'QTD', 'YTD']:
            raise HTTPException(status_code=400, detail="period_type must be MTD, QTD, or YTD")
        if month < 1 or month > 12:
            raise HTTPException(status_code=400, detail="month must be between 1 and 12")
        
        summary = labor_get_summary_by_period(company, year, month, period_type, check_date)
        return summary
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[LABOR] Failed to get summary: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get summary: {str(e)}")

@app.get("/api/labor/by-cost-center")
async def get_labor_by_cost_center(
    company: str = Query(...),
    year: int = Query(...),
    month: int = Query(...),
    period_type: str = Query('MTD'),
    cost_center: Optional[str] = Query(None),
    check_date: Optional[str] = Query(None)
):
    """Get labor data broken down by cost center for a company and period."""
    try:
        if company not in ['CLE', 'PAS']:
            raise HTTPException(status_code=400, detail="Company must be CLE or PAS")
        if period_type not in ['MTD', 'QTD', 'YTD']:
            raise HTTPException(status_code=400, detail="period_type must be MTD, QTD, or YTD")
        
        data = labor_get_by_cc_period(
            company, year, month, period_type, 
            cost_center if cost_center and cost_center != 'ALL' else None,
            check_date
        )
        return data
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[LABOR] Failed to get cost center data: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get data: {str(e)}")

@app.get("/api/labor/cost-centers")
async def get_labor_cost_centers(
    company: str = Query(...),
    year: int = Query(...)
):
    """Get list of cost centers for a company and year."""
    try:
        if company not in ['CLE', 'PAS']:
            raise HTTPException(status_code=400, detail="Company must be CLE or PAS")
        centers = labor_get_ccs_year(company, year)
        return centers
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[LABOR] Failed to get cost centers: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get cost centers: {str(e)}")

@app.get("/api/labor/companies")
async def get_labor_companies():
    """Get list of companies available in Paylocity."""
    return ['CLE', 'PAS']

@app.get("/api/labor/available-periods")
async def get_labor_available_periods(company: str = Query(None)):
    """Get list of year/months that have data for a company."""
    try:
        from rag.labor_storage import get_available_periods
        periods = get_available_periods(company)
        return periods
    except Exception as e:
        logger.error(f"[LABOR] Failed to get available periods: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get periods: {str(e)}")

@app.get("/api/labor/by-employee")
async def get_labor_by_employee(
    company: str = Query(...),
    year: int = Query(...),
    month: int = Query(...),
    period_type: str = Query(...),
    cost_center: str = Query(...),
    check_date: Optional[str] = Query(None)
):
    """Get employee-level labor data for drill-down by cost center."""
    try:
        from rag.labor_storage import get_employees_by_cost_center
        employees = get_employees_by_cost_center(company, year, month, period_type, cost_center, check_date)
        return employees
    except Exception as e:
        logger.error(f"[LABOR] Failed to get employee data: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get employee data: {str(e)}")

@app.get("/api/labor/sync-history")
async def get_labor_sync_history(limit: int = Query(20)):
    """Get recent sync history log."""
    from rag.labor_storage import get_sync_history
    return get_sync_history(limit)

class LaborSyncRequest(BaseModel):
    company: str
    check_date: str

@app.post("/api/labor/sync")
async def sync_labor_data(request: LaborSyncRequest):
    """Sync payroll data from Paylocity for a specific company and check date."""
    company = request.company
    check_date = request.check_date
    
    # Validate company
    if company not in ['CLE', 'PAS']:
        raise HTTPException(status_code=400, detail="Company must be CLE or PAS")
    
    # Validate date format
    try:
        datetime.strptime(check_date, '%Y-%m-%d')
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD")
    
    # Check if configured for this company
    from rag.paylocity_client import is_configured, get_client
    if not is_configured(company):
        raise HTTPException(
            status_code=503, 
            detail=f"Paylocity API not configured for company {company}."
        )
    
    # Log sync start
    log_id = log_sync_start(company, check_date)
    
    try:
        # Get client for this company
        client = get_client(company)
        if not client:
            log_sync_complete(log_id, 'error', error_message="Failed to create client")
            raise HTTPException(status_code=500, detail="Failed to initialize Paylocity client")
        
        logger.info(f"[LABOR] Starting sync for {company}/{check_date}")
        
        # Run sync in thread pool (it's blocking I/O)
        # Now returns 3 values: data_list, employee_data, stats
        data_list, employee_data, stats = await run_in_threadpool(
            client.sync_payroll_data, 
            check_date
        )
        
        if not data_list:
            log_sync_complete(log_id, 'error', error_message="No data returned")
            raise HTTPException(status_code=404, detail="No payroll data found for this check date")
        
        # Store aggregated data in cache with company
        records_stored = labor_store(company, check_date, data_list)
        
        # Store employee-level data for drill-down
        from rag.labor_storage import store_employee_payroll_data
        employees_stored = store_employee_payroll_data(company, check_date, employee_data)
        
        log_sync_complete(
            log_id, 
            'success',
            employee_count=stats.get('employees_with_data', 0),
            cost_center_count=len(data_list)
        )
        
        logger.info(f"[LABOR] Sync complete: {company}/{check_date} - {records_stored} cost centers, {employees_stored} employees cached")
        
        return {
            "status": "success",
            "company": company,
            "message": f"Synced {records_stored} cost centers from {stats.get('employees_with_data', 0)} employees",
            "records": records_stored,
            "employees_cached": employees_stored,
            "stats": stats
        }
        
    except HTTPException:
        raise
    except Exception as e:
        error_msg = str(e)
        logger.error(f"[LABOR] Sync failed for {company}/{check_date}: {error_msg}")
        log_sync_complete(log_id, 'error', error_message=error_msg)
        raise HTTPException(status_code=500, detail=f"Sync failed: {error_msg}")

# ==============================================================================
# MAIN ENTRY POINT
# ==============================================================================
if __name__ == "__main__":
    _port = int(os.environ.get("PORT", "8000"))
    logger.info(f"Starting FastAPI server on port {_port}...")
    uvicorn.run(
        app,
        host="0.0.0.0",
        port=_port,
        timeout_keep_alive=300,
        limit_concurrency=1000,
        backlog=2048
    )
