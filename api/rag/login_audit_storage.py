"""
Login Audit Storage Module

SQLite-based storage for tracking user login events.
Similar pattern to chat_storage.py for consistency.
"""

import sqlite3
import os
from datetime import datetime
from typing import List, Dict, Optional

# SQLite database path (same directory as chat_history.db)
DB_PATH = os.path.join(os.path.dirname(__file__), 'login_audit.db')

def get_connection():
    """Get a connection to the SQLite database."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    """Initialize the database with required tables and migrate schema if needed."""
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS login_audit (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id TEXT NOT NULL,
            user_email TEXT NOT NULL,
            user_name TEXT,
            login_time TEXT NOT NULL,
            ip_address TEXT,
            user_agent TEXT,
            login_type TEXT DEFAULT 'login'
        )
    ''')
    
    # --- SCHEMA MIGRATION: Add login_type column if missing ---
    cursor.execute("PRAGMA table_info(login_audit)")
    columns = [col[1] for col in cursor.fetchall()]
    
    if 'login_type' not in columns:
        cursor.execute("ALTER TABLE login_audit ADD COLUMN login_type TEXT DEFAULT 'login'")
        print("[LOGIN-AUDIT] Migrated: Added login_type column to existing database")
    
    # Create page_visits table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS page_visits (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id TEXT NOT NULL,
            user_email TEXT NOT NULL,
            user_name TEXT,
            page_path TEXT NOT NULL,
            page_title TEXT NOT NULL,
            visit_time TEXT NOT NULL,
            ip_address TEXT,
            user_agent TEXT
        )
    ''')
    
    # Create indexes for common queries
    cursor.execute('''
        CREATE INDEX IF NOT EXISTS idx_login_time 
        ON login_audit(login_time DESC)
    ''')
    cursor.execute('''
        CREATE INDEX IF NOT EXISTS idx_user_email 
        ON login_audit(user_email)
    ''')
    
    # Create indexes for page_visits
    cursor.execute('''
        CREATE INDEX IF NOT EXISTS idx_page_visit_time 
        ON page_visits(visit_time DESC)
    ''')
    cursor.execute('''
        CREATE INDEX IF NOT EXISTS idx_page_visit_email 
        ON page_visits(user_email)
    ''')
    cursor.execute('''
        CREATE INDEX IF NOT EXISTS idx_page_visit_path 
        ON page_visits(page_path)
    ''')
    
    conn.commit()
    conn.close()
    print(f"[LOGIN-AUDIT] Database initialized at: {DB_PATH}")

def log_login(
    user_id: str,
    user_email: str,
    user_name: Optional[str] = None,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None,
    login_type: str = "login"
) -> int:
    """
    Log a successful user login or session resumption with deduplication.
    
    Prevents duplicate records from multiple logging points (main.tsx + AuthCallback)
    by checking for recent records from the same user within 30 seconds.
    
    Args:
        user_id: Azure AD Object ID
        user_email: User's email address
        user_name: User's display name (optional)
        ip_address: Client IP address (optional)
        user_agent: Browser user agent string (optional)
        login_type: Type of login event - 'login' for fresh logins, 'session_resume' for cached sessions
    
    Returns:
        The ID of the inserted or existing record
    """
    conn = get_connection()
    cursor = conn.cursor()
    
    # Check for duplicate within last 30 seconds (prevents double-logging)
    from datetime import timedelta
    cutoff = (datetime.now() - timedelta(seconds=30)).isoformat()
    cursor.execute('''
        SELECT id FROM login_audit 
        WHERE user_email = ? AND login_time >= ?
        LIMIT 1
    ''', (user_email, cutoff))
    
    existing = cursor.fetchone()
    if existing:
        conn.close()
        return existing[0]  # Return existing record ID
    
    # Insert new record
    cursor.execute('''
        INSERT INTO login_audit (user_id, user_email, user_name, login_time, ip_address, user_agent, login_type)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    ''', (
        user_id,
        user_email,
        user_name,
        datetime.now().isoformat(),
        ip_address,
        user_agent,
        login_type
    ))
    
    record_id = cursor.lastrowid
    conn.commit()
    conn.close()
    
    return record_id

def get_login_history(
    days: int = 30,
    limit: int = 100,
    user_email: Optional[str] = None
) -> List[Dict]:
    """
    Get login history records.
    
    Args:
        days: Number of days to look back (default 30)
        limit: Maximum number of records to return (default 100)
        user_email: Filter by specific user email (optional)
    
    Returns:
        List of login records as dictionaries
    """
    conn = get_connection()
    cursor = conn.cursor()
    
    # Calculate cutoff date
    cutoff = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
    from datetime import timedelta
    cutoff = cutoff - timedelta(days=days)
    cutoff_str = cutoff.isoformat()
    
    if user_email:
        cursor.execute('''
            SELECT user_email, user_name, login_time, ip_address, user_agent, login_type
            FROM login_audit
            WHERE login_time >= ? AND user_email = ?
            ORDER BY login_time DESC
            LIMIT ?
        ''', (cutoff_str, user_email, limit))
    else:
        cursor.execute('''
            SELECT user_email, user_name, login_time, ip_address, user_agent, login_type
            FROM login_audit
            WHERE login_time >= ?
            ORDER BY login_time DESC
            LIMIT ?
        ''', (cutoff_str, limit))
    
    rows = cursor.fetchall()
    conn.close()
    
    return [
        {
            "email": row["user_email"],
            "name": row["user_name"],
            "login_time": row["login_time"],
            "ip_address": row["ip_address"],
            "user_agent": row["user_agent"],
            "login_type": row["login_type"] if "login_type" in row.keys() else "login"
        }
        for row in rows
    ]

def get_unique_users(days: int = 30) -> List[Dict]:
    """
    Get unique users who logged in within the specified period.
    
    Args:
        days: Number of days to look back (default 30)
    
    Returns:
        List of unique users with their last login time
    """
    conn = get_connection()
    cursor = conn.cursor()
    
    from datetime import timedelta
    cutoff = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
    cutoff = cutoff - timedelta(days=days)
    cutoff_str = cutoff.isoformat()
    
    cursor.execute('''
        SELECT user_email, user_name, MAX(login_time) as last_login, COUNT(*) as login_count
        FROM login_audit
        WHERE login_time >= ?
        GROUP BY user_email
        ORDER BY last_login DESC
    ''', (cutoff_str,))
    
    rows = cursor.fetchall()
    conn.close()
    
    return [
        {
            "email": row["user_email"],
            "name": row["user_name"],
            "last_login": row["last_login"],
            "login_count": row["login_count"]
        }
        for row in rows
    ]

# ==============================================================================
# PAGE VISIT TRACKING
# ==============================================================================

def log_page_visit(
    user_id: str,
    user_email: str,
    page_path: str,
    page_title: str,
    user_name: Optional[str] = None,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None
) -> int:
    """
    Log a user page visit.
    
    Args:
        user_id: Azure AD Object ID
        user_email: User's email address
        page_path: Route path (e.g., /sales, /kpi)
        page_title: Friendly page name (e.g., "Sales Dashboard")
        user_name: User's display name (optional)
        ip_address: Client IP address (optional)
        user_agent: Browser user agent string (optional)
    
    Returns:
        The ID of the inserted record
    """
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute('''
        INSERT INTO page_visits (user_id, user_email, user_name, page_path, page_title, visit_time, ip_address, user_agent)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ''', (
        user_id,
        user_email,
        user_name,
        page_path,
        page_title,
        datetime.now().isoformat(),
        ip_address,
        user_agent
    ))
    
    record_id = cursor.lastrowid
    conn.commit()
    conn.close()
    
    return record_id

def get_page_visit_history(
    days: int = 30,
    limit: int = 500,
    user_email: Optional[str] = None
) -> List[Dict]:
    """
    Get page visit history records.
    
    Args:
        days: Number of days to look back (default 30)
        limit: Maximum number of records to return (default 500)
        user_email: Filter by specific user email (optional)
    
    Returns:
        List of page visit records as dictionaries
    """
    conn = get_connection()
    cursor = conn.cursor()
    
    from datetime import timedelta
    cutoff = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
    cutoff = cutoff - timedelta(days=days)
    cutoff_str = cutoff.isoformat()
    
    if user_email:
        cursor.execute('''
            SELECT user_email, user_name, page_path, page_title, visit_time, ip_address, user_agent
            FROM page_visits
            WHERE visit_time >= ? AND user_email = ?
            ORDER BY visit_time DESC
            LIMIT ?
        ''', (cutoff_str, user_email, limit))
    else:
        cursor.execute('''
            SELECT user_email, user_name, page_path, page_title, visit_time, ip_address, user_agent
            FROM page_visits
            WHERE visit_time >= ?
            ORDER BY visit_time DESC
            LIMIT ?
        ''', (cutoff_str, limit))
    
    rows = cursor.fetchall()
    conn.close()
    
    return [
        {
            "email": row["user_email"],
            "name": row["user_name"],
            "page_path": row["page_path"],
            "page_title": row["page_title"],
            "visit_time": row["visit_time"],
            "ip_address": row["ip_address"],
            "user_agent": row["user_agent"]
        }
        for row in rows
    ]

def get_page_visit_summary(days: int = 30) -> Dict:
    """
    Get summary statistics for page visits.
    
    Args:
        days: Number of days to look back (default 30)
    
    Returns:
        Dictionary with total_visits and visits_by_page
    """
    conn = get_connection()
    cursor = conn.cursor()
    
    from datetime import timedelta
    cutoff = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
    cutoff = cutoff - timedelta(days=days)
    cutoff_str = cutoff.isoformat()
    
    # Total visits
    cursor.execute('''
        SELECT COUNT(*) as total
        FROM page_visits
        WHERE visit_time >= ?
    ''', (cutoff_str,))
    total_visits = cursor.fetchone()["total"]
    
    # Visits by page
    cursor.execute('''
        SELECT page_title, page_path, COUNT(*) as visit_count
        FROM page_visits
        WHERE visit_time >= ?
        GROUP BY page_path
        ORDER BY visit_count DESC
    ''', (cutoff_str,))
    
    visits_by_page = [
        {
            "page_title": row["page_title"],
            "page_path": row["page_path"],
            "visit_count": row["visit_count"]
        }
        for row in cursor.fetchall()
    ]
    
    # Unique visitors
    cursor.execute('''
        SELECT COUNT(DISTINCT user_email) as unique_visitors
        FROM page_visits
        WHERE visit_time >= ?
    ''', (cutoff_str,))
    unique_visitors = cursor.fetchone()["unique_visitors"]
    
    conn.close()
    
    return {
        "total_visits": total_visits,
        "unique_visitors": unique_visitors,
        "visits_by_page": visits_by_page
    }

# Initialize database on module import
init_db()
