"""
Labor Storage Module

SQLite-based storage for caching Paylocity payroll data.
Aggregates data by company and cost center - no employee-level data is stored.
Supports multiple companies (CLE, PAS).
"""

import sqlite3
import os
from datetime import datetime
from typing import Dict, List, Optional, Tuple

# SQLite database path (same directory as other DBs)
DB_PATH = os.path.join(os.path.dirname(__file__), 'labor_cache.db')


def get_connection():
    """Get a connection to the SQLite database."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    """Initialize the database with required tables."""
    try:
        conn = get_connection()
        cursor = conn.cursor()
        
        # Check if payroll_cache exists and has company column
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='payroll_cache'")
        table_exists = cursor.fetchone() is not None
        
        if table_exists:
            # Check if company column exists
            cursor.execute("PRAGMA table_info(payroll_cache)")
            columns = [row[1] for row in cursor.fetchall()]
            
            if 'company' not in columns:
                # Drop and recreate table with company column
                print("[LABOR-STORAGE] Migrating database: adding company column...")
                cursor.execute("DROP TABLE IF EXISTS payroll_cache")
                table_exists = False
        
        if not table_exists:
            # Create payroll_cache table with company column
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS payroll_cache (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    company TEXT NOT NULL,
                    check_date TEXT NOT NULL,
                    cost_center TEXT NOT NULL,
                    gross REAL DEFAULT 0,
                    er_taxes REAL DEFAULT 0,
                    benefits REAL DEFAULT 0,
                    ot_hours REAL DEFAULT 0,
                    ot_dollars REAL DEFAULT 0,
                    regular_hours REAL DEFAULT 0,
                    regular_dollars REAL DEFAULT 0,
                    cached_at TEXT NOT NULL,
                    UNIQUE(company, check_date, cost_center)
                )
            ''')
        else:
            # Check for new columns and add if missing
            cursor.execute("PRAGMA table_info(payroll_cache)")
            columns = [row[1] for row in cursor.fetchall()]
            
            if 'regular_hours' not in columns:
                print("[LABOR-STORAGE] Migrating database: adding regular_hours column...")
                cursor.execute("ALTER TABLE payroll_cache ADD COLUMN regular_hours REAL DEFAULT 0")
            if 'regular_dollars' not in columns:
                print("[LABOR-STORAGE] Migrating database: adding regular_dollars column...")
                cursor.execute("ALTER TABLE payroll_cache ADD COLUMN regular_dollars REAL DEFAULT 0")
        
        # Create sync log table (add company if not exists)
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS payroll_sync_log (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                company TEXT,
                check_date TEXT NOT NULL,
                sync_started TEXT NOT NULL,
                sync_completed TEXT,
                status TEXT DEFAULT 'in_progress',
                employee_count INTEGER DEFAULT 0,
                cost_center_count INTEGER DEFAULT 0,
                error_message TEXT
            )
        ''')
        
        # Add company column to sync_log if missing
        cursor.execute("PRAGMA table_info(payroll_sync_log)")
        sync_columns = [row[1] for row in cursor.fetchall()]
        if 'company' not in sync_columns:
            cursor.execute("ALTER TABLE payroll_sync_log ADD COLUMN company TEXT DEFAULT 'CLE'")
        
        # Create employee-level cache table for drill-down
        # Check if payroll_employee_cache needs migration (cost_center in unique constraint)
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='payroll_employee_cache'")
        emp_table_exists = cursor.fetchone() is not None
        
        if emp_table_exists:
            # Check if the unique constraint includes cost_center by examining table structure
            # We need to recreate the table if the old constraint was UNIQUE(company, check_date, employee_id)
            cursor.execute("SELECT sql FROM sqlite_master WHERE type='table' AND name='payroll_employee_cache'")
            create_sql = cursor.fetchone()
            if create_sql and 'UNIQUE(company, check_date, employee_id)' in create_sql[0]:
                # Old schema detected - need to migrate
                print("[LABOR-STORAGE] Migrating payroll_employee_cache: adding cost_center to unique constraint...")
                cursor.execute("DROP TABLE payroll_employee_cache")
                emp_table_exists = False
        
        if not emp_table_exists:
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS payroll_employee_cache (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    company TEXT NOT NULL,
                    check_date TEXT NOT NULL,
                    employee_id TEXT NOT NULL,
                    cost_center TEXT NOT NULL,
                    gross REAL DEFAULT 0,
                    er_taxes REAL DEFAULT 0,
                    benefits REAL DEFAULT 0,
                    regular_hours REAL DEFAULT 0,
                    regular_dollars REAL DEFAULT 0,
                    ot_hours REAL DEFAULT 0,
                    ot_dollars REAL DEFAULT 0,
                    cached_at TEXT NOT NULL,
                    UNIQUE(company, check_date, employee_id, cost_center)
                )
            ''')
        
        # Create index for faster lookups
        cursor.execute('''
            CREATE INDEX IF NOT EXISTS idx_payroll_cache_company_check_date 
            ON payroll_cache(company, check_date)
        ''')
        
        cursor.execute('''
            CREATE INDEX IF NOT EXISTS idx_payroll_employee_cache_lookup 
            ON payroll_employee_cache(company, check_date, cost_center)
        ''')
        
        conn.commit()
        conn.close()
        print(f"[LABOR-STORAGE] Database initialized at: {DB_PATH}")
    except Exception as e:
        print(f"[LABOR-STORAGE] ERROR: Failed to initialize database: {e}")
        import traceback
        traceback.print_exc()
        raise


def get_date_range_for_period(year: int, month: int, period_type: str) -> Tuple[str, str]:
    """
    Calculate start/end date range for aggregation based on period type.
    
    Args:
        year: The year
        month: The month (1-12)
        period_type: 'MTD', 'QTD', or 'YTD'
    
    Returns:
        Tuple of (start_date, end_date) in YYYY-MM-DD format
    """
    if period_type == 'MTD':
        start_date = f"{year}-{month:02d}-01"
        if month == 12:
            end_date = f"{year + 1}-01-01"
        else:
            end_date = f"{year}-{month + 1:02d}-01"
    elif period_type == 'QTD':
        quarter_start_months = {
            1: 1, 2: 1, 3: 1,
            4: 4, 5: 4, 6: 4,
            7: 7, 8: 7, 9: 7,
            10: 10, 11: 10, 12: 10
        }
        start_month = quarter_start_months[month]
        start_date = f"{year}-{start_month:02d}-01"
        if month == 12:
            end_date = f"{year + 1}-01-01"
        else:
            end_date = f"{year}-{month + 1:02d}-01"
    else:  # YTD
        start_date = f"{year}-01-01"
        if month == 12:
            end_date = f"{year + 1}-01-01"
        else:
            end_date = f"{year}-{month + 1:02d}-01"
    
    return start_date, end_date


def is_data_cached(company: str, check_date: str) -> bool:
    """Check if data exists for a given company and check date."""
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute(
        'SELECT COUNT(*) as count FROM payroll_cache WHERE company = ? AND check_date = ?', 
        (company, check_date)
    )
    row = cursor.fetchone()
    conn.close()
    
    return row['count'] > 0


def get_check_dates_in_range(
    company: str,
    year: int,
    month: int,
    period_type: str
) -> List[str]:
    """
    Get list of unique check dates within a period range.
    
    Args:
        company: Company code (CLE or PAS)
        year: The year
        month: The month (1-12)
        period_type: 'MTD', 'QTD', or 'YTD'
    
    Returns:
        List of check dates in YYYY-MM-DD format, sorted descending
    """
    start_date, end_date = get_date_range_for_period(year, month, period_type)
    
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute('''
        SELECT DISTINCT check_date 
        FROM payroll_cache 
        WHERE company = ? AND check_date >= ? AND check_date < ?
        ORDER BY check_date DESC
    ''', (company, start_date, end_date))
    
    rows = cursor.fetchall()
    conn.close()
    
    return [row['check_date'] for row in rows]


def get_summary_by_period(
    company: str,
    year: int,
    month: int,
    period_type: str,
    check_date: Optional[str] = None
) -> Dict:
    """
    Get aggregated summary totals for a company and period.
    
    Args:
        company: Company code (CLE or PAS)
        year: The year
        month: The month (1-12)
        period_type: 'MTD', 'QTD', or 'YTD'
        check_date: Optional specific check date to filter to (YYYY-MM-DD)
    
    Returns:
        Dict with aggregated totals
    """
    conn = get_connection()
    cursor = conn.cursor()
    
    if check_date:
        # Filter to specific check date
        cursor.execute('''
            SELECT 
                SUM(gross) as total_gross,
                SUM(er_taxes) as total_er_taxes,
                SUM(benefits) as total_benefits,
                SUM(ot_hours) as total_ot_hours,
                SUM(ot_dollars) as total_ot_dollars,
                SUM(regular_hours) as total_regular_hours,
                SUM(regular_dollars) as total_regular_dollars,
                COUNT(DISTINCT cost_center) as cost_center_count
            FROM payroll_cache 
            WHERE company = ? AND check_date = ?
        ''', (company, check_date))
    else:
        # Use date range for period
        start_date, end_date = get_date_range_for_period(year, month, period_type)
        cursor.execute('''
            SELECT 
                SUM(gross) as total_gross,
                SUM(er_taxes) as total_er_taxes,
                SUM(benefits) as total_benefits,
                SUM(ot_hours) as total_ot_hours,
                SUM(ot_dollars) as total_ot_dollars,
                SUM(regular_hours) as total_regular_hours,
                SUM(regular_dollars) as total_regular_dollars,
                COUNT(DISTINCT cost_center) as cost_center_count
            FROM payroll_cache 
            WHERE company = ? AND check_date >= ? AND check_date < ?
        ''', (company, start_date, end_date))
    
    row = cursor.fetchone()
    conn.close()
    
    if row and row['total_gross'] is not None:
        return {
            'company': company,
            'year': year,
            'month': month,
            'period_type': period_type,
            'gross': row['total_gross'] or 0,
            'er_taxes': row['total_er_taxes'] or 0,
            'benefits': row['total_benefits'] or 0,
            'ot_hours': row['total_ot_hours'] or 0,
            'ot_dollars': row['total_ot_dollars'] or 0,
            'regular_hours': row['total_regular_hours'] or 0,
            'regular_dollars': row['total_regular_dollars'] or 0,
            'cost_center_count': row['cost_center_count'] or 0
        }
    
    return {
        'company': company,
        'year': year,
        'month': month,
        'period_type': period_type,
        'gross': 0,
        'er_taxes': 0,
        'benefits': 0,
        'ot_hours': 0,
        'ot_dollars': 0,
        'regular_hours': 0,
        'regular_dollars': 0,
        'cost_center_count': 0
    }


def get_by_cost_center_by_period(
    company: str,
    year: int, 
    month: int, 
    period_type: str, 
    cost_center: Optional[str] = None,
    check_date: Optional[str] = None
) -> List[Dict]:
    """
    Get data broken down by cost center for a company and period.
    
    Args:
        company: Company code (CLE or PAS)
        year: The year
        month: The month (1-12)
        period_type: 'MTD', 'QTD', or 'YTD'
        cost_center: Optional specific cost center to filter
        check_date: Optional specific check date to filter to (YYYY-MM-DD)
    
    Returns:
        List of dicts with cost center breakdowns
    """
    conn = get_connection()
    cursor = conn.cursor()
    
    if check_date:
        # Filter to specific check date
        if cost_center:
            cursor.execute('''
                SELECT 
                    cost_center,
                    SUM(gross) as gross,
                    SUM(er_taxes) as er_taxes,
                    SUM(benefits) as benefits,
                    SUM(ot_hours) as ot_hours,
                    SUM(ot_dollars) as ot_dollars,
                    SUM(regular_hours) as regular_hours,
                    SUM(regular_dollars) as regular_dollars
                FROM payroll_cache 
                WHERE company = ? AND check_date = ? AND cost_center = ?
                GROUP BY cost_center
                ORDER BY cost_center
            ''', (company, check_date, cost_center))
        else:
            cursor.execute('''
                SELECT 
                    cost_center,
                    SUM(gross) as gross,
                    SUM(er_taxes) as er_taxes,
                    SUM(benefits) as benefits,
                    SUM(ot_hours) as ot_hours,
                    SUM(ot_dollars) as ot_dollars,
                    SUM(regular_hours) as regular_hours,
                    SUM(regular_dollars) as regular_dollars
                FROM payroll_cache 
                WHERE company = ? AND check_date = ?
                GROUP BY cost_center
                ORDER BY cost_center
            ''', (company, check_date))
    else:
        # Use date range for period
        start_date, end_date = get_date_range_for_period(year, month, period_type)
        if cost_center:
            cursor.execute('''
                SELECT 
                    cost_center,
                    SUM(gross) as gross,
                    SUM(er_taxes) as er_taxes,
                    SUM(benefits) as benefits,
                    SUM(ot_hours) as ot_hours,
                    SUM(ot_dollars) as ot_dollars,
                    SUM(regular_hours) as regular_hours,
                    SUM(regular_dollars) as regular_dollars
                FROM payroll_cache 
                WHERE company = ? AND check_date >= ? AND check_date < ? AND cost_center = ?
                GROUP BY cost_center
                ORDER BY cost_center
            ''', (company, start_date, end_date, cost_center))
        else:
            cursor.execute('''
                SELECT 
                    cost_center,
                    SUM(gross) as gross,
                    SUM(er_taxes) as er_taxes,
                    SUM(benefits) as benefits,
                    SUM(ot_hours) as ot_hours,
                    SUM(ot_dollars) as ot_dollars,
                    SUM(regular_hours) as regular_hours,
                    SUM(regular_dollars) as regular_dollars
                FROM payroll_cache 
                WHERE company = ? AND check_date >= ? AND check_date < ?
                GROUP BY cost_center
                ORDER BY cost_center
            ''', (company, start_date, end_date))
    
    rows = cursor.fetchall()
    conn.close()
    
    return [
        {
            'cost_center': row['cost_center'],
            'gross': row['gross'] or 0,
            'er_taxes': row['er_taxes'] or 0,
            'benefits': row['benefits'] or 0,
            'ot_hours': row['ot_hours'] or 0,
            'ot_dollars': row['ot_dollars'] or 0,
            'regular_hours': row['regular_hours'] or 0,
            'regular_dollars': row['regular_dollars'] or 0
        }
        for row in rows
    ]


def get_cost_centers_for_year(company: str, year: int) -> List[str]:
    """Get list of all cost centers that have data for a given company and year."""
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute('''
        SELECT DISTINCT cost_center 
        FROM payroll_cache 
        WHERE company = ? AND check_date >= ? AND check_date < ?
        ORDER BY cost_center
    ''', (company, f'{year}-01-01', f'{year + 1}-01-01'))
    
    rows = cursor.fetchall()
    conn.close()
    
    return [row['cost_center'] for row in rows]


def get_available_periods(company: str = None) -> List[Dict]:
    """
    Get list of year/months that have data.
    
    Args:
        company: Optional company filter. If None, returns periods for all companies.
    """
    conn = get_connection()
    cursor = conn.cursor()
    
    if company:
        cursor.execute('''
            SELECT DISTINCT 
                company,
                CAST(strftime('%Y', check_date) AS INTEGER) as year,
                CAST(strftime('%m', check_date) AS INTEGER) as month
            FROM payroll_cache 
            WHERE company = ?
            ORDER BY year DESC, month DESC
        ''', (company,))
    else:
        cursor.execute('''
            SELECT DISTINCT 
                company,
                CAST(strftime('%Y', check_date) AS INTEGER) as year,
                CAST(strftime('%m', check_date) AS INTEGER) as month
            FROM payroll_cache 
            ORDER BY company, year DESC, month DESC
        ''')
    
    rows = cursor.fetchall()
    conn.close()
    
    return [
        {
            'company': row['company'],
            'year': row['year'],
            'month': row['month'],
            'has_data': True
        }
        for row in rows
    ]


# Legacy functions for backward compatibility
def get_cached_summary(check_date: str) -> Dict:
    """Get aggregated summary totals for a check date (legacy)."""
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute('''
        SELECT 
            SUM(gross) as total_gross,
            SUM(er_taxes) as total_er_taxes,
            SUM(benefits) as total_benefits,
            SUM(ot_hours) as total_ot_hours,
            SUM(ot_dollars) as total_ot_dollars,
            COUNT(DISTINCT cost_center) as cost_center_count
        FROM payroll_cache 
        WHERE check_date = ?
    ''', (check_date,))
    
    row = cursor.fetchone()
    conn.close()
    
    if row and row['total_gross'] is not None:
        return {
            'check_date': check_date,
            'gross': row['total_gross'] or 0,
            'er_taxes': row['total_er_taxes'] or 0,
            'benefits': row['total_benefits'] or 0,
            'ot_hours': row['total_ot_hours'] or 0,
            'ot_dollars': row['total_ot_dollars'] or 0,
            'cost_center_count': row['cost_center_count'] or 0
        }
    
    return {
        'check_date': check_date,
        'gross': 0,
        'er_taxes': 0,
        'benefits': 0,
        'ot_hours': 0,
        'ot_dollars': 0,
        'cost_center_count': 0
    }


def get_cached_by_cost_center(check_date: str, cost_center: Optional[str] = None) -> List[Dict]:
    """Get data broken down by cost center (legacy)."""
    conn = get_connection()
    cursor = conn.cursor()
    
    if cost_center:
        cursor.execute('''
            SELECT cost_center, gross, er_taxes, benefits, ot_hours, ot_dollars
            FROM payroll_cache 
            WHERE check_date = ? AND cost_center = ?
            ORDER BY cost_center
        ''', (check_date, cost_center))
    else:
        cursor.execute('''
            SELECT cost_center, gross, er_taxes, benefits, ot_hours, ot_dollars
            FROM payroll_cache 
            WHERE check_date = ?
            ORDER BY cost_center
        ''', (check_date,))
    
    rows = cursor.fetchall()
    conn.close()
    
    return [
        {
            'cost_center': row['cost_center'],
            'gross': row['gross'] or 0,
            'er_taxes': row['er_taxes'] or 0,
            'benefits': row['benefits'] or 0,
            'ot_hours': row['ot_hours'] or 0,
            'ot_dollars': row['ot_dollars'] or 0
        }
        for row in rows
    ]


def get_cost_centers(check_date: str) -> List[str]:
    """Get list of cost centers for a check date (legacy)."""
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute('''
        SELECT DISTINCT cost_center 
        FROM payroll_cache 
        WHERE check_date = ?
        ORDER BY cost_center
    ''', (check_date,))
    
    rows = cursor.fetchall()
    conn.close()
    
    return [row['cost_center'] for row in rows]


def store_payroll_data(company: str, check_date: str, data_list: List[Dict]) -> int:
    """
    Store aggregated payroll data (replaces existing data for the company and check date).
    
    Args:
        company: Company code (CLE or PAS)
        check_date: The payroll check date (YYYY-MM-DD)
        data_list: List of dicts with cost_center, gross, er_taxes, benefits, ot_hours, ot_dollars
    
    Returns:
        Number of records stored
    """
    conn = get_connection()
    cursor = conn.cursor()
    
    # Delete existing data for this company and check date
    cursor.execute('DELETE FROM payroll_cache WHERE company = ? AND check_date = ?', (company, check_date))
    
    now = datetime.now().isoformat()
    
    # Insert new data
    for item in data_list:
        cursor.execute('''
            INSERT INTO payroll_cache 
            (company, check_date, cost_center, gross, er_taxes, benefits, ot_hours, ot_dollars, regular_hours, regular_dollars, cached_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', (
            company,
            check_date,
            item.get('cost_center', '000-Unknown'),
            item.get('gross', 0),
            item.get('er_taxes', 0),
            item.get('benefits', 0),
            item.get('ot_hours', 0),
            item.get('ot_dollars', 0),
            item.get('regular_hours', 0),
            item.get('regular_dollars', 0),
            now
        ))
    
    conn.commit()
    conn.close()
    
    return len(data_list)


def get_available_check_dates() -> List[Dict]:
    """Get list of all cached check dates with sync status."""
    conn = get_connection()
    cursor = conn.cursor()
    
    # Get unique check dates from cache
    cursor.execute('''
        SELECT DISTINCT check_date, 
               MAX(cached_at) as last_synced,
               COUNT(DISTINCT cost_center) as cost_center_count,
               SUM(gross) as total_gross
        FROM payroll_cache 
        GROUP BY check_date
        ORDER BY check_date DESC
    ''')
    
    rows = cursor.fetchall()
    conn.close()
    
    return [
        {
            'check_date': row['check_date'],
            'last_synced': row['last_synced'],
            'cost_center_count': row['cost_center_count'],
            'total_gross': row['total_gross'] or 0
        }
        for row in rows
    ]


def log_sync_start(company: str, check_date: str) -> int:
    """Log the start of a sync operation. Returns the log ID."""
    conn = get_connection()
    cursor = conn.cursor()
    
    now = datetime.now().isoformat()
    
    cursor.execute('''
        INSERT INTO payroll_sync_log (company, check_date, sync_started, status)
        VALUES (?, ?, ?, 'in_progress')
    ''', (company, check_date, now))
    
    log_id = cursor.lastrowid
    conn.commit()
    conn.close()
    
    return log_id


def log_sync_complete(log_id: int, status: str, employee_count: int = 0, 
                      cost_center_count: int = 0, error_message: str = None):
    """Log the completion of a sync operation."""
    conn = get_connection()
    cursor = conn.cursor()
    
    now = datetime.now().isoformat()
    
    cursor.execute('''
        UPDATE payroll_sync_log 
        SET sync_completed = ?,
            status = ?,
            employee_count = ?,
            cost_center_count = ?,
            error_message = ?
        WHERE id = ?
    ''', (now, status, employee_count, cost_center_count, error_message, log_id))
    
    conn.commit()
    conn.close()


def get_sync_history(limit: int = 10) -> List[Dict]:
    """Get recent sync history."""
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute('''
        SELECT id, company, check_date, sync_started, sync_completed, status, 
               employee_count, cost_center_count, error_message
        FROM payroll_sync_log 
        ORDER BY sync_started DESC
        LIMIT ?
    ''', (limit,))
    
    rows = cursor.fetchall()
    conn.close()
    
    return [
        {
            'id': row['id'],
            'company': row['company'],
            'check_date': row['check_date'],
            'sync_started': row['sync_started'],
            'sync_completed': row['sync_completed'],
            'status': row['status'],
            'employee_count': row['employee_count'],
            'cost_center_count': row['cost_center_count'],
            'error_message': row['error_message']
        }
        for row in rows
    ]


def clear_cache(check_date: Optional[str] = None):
    """Clear cached data. If check_date provided, only clears that date."""
    conn = get_connection()
    cursor = conn.cursor()
    
    if check_date:
        cursor.execute('DELETE FROM payroll_cache WHERE check_date = ?', (check_date,))
    else:
        cursor.execute('DELETE FROM payroll_cache')
    
    conn.commit()
    conn.close()


def store_employee_payroll_data(company: str, check_date: str, employee_list: List[Dict]) -> int:
    """
    Store employee-level payroll data for drill-down.
    
    Args:
        company: Company code (CLE or PAS)
        check_date: The payroll check date (YYYY-MM-DD)
        employee_list: List of dicts with employee_id, cost_center, gross, etc.
    
    Returns:
        Number of records stored
    """
    if not employee_list:
        return 0
    
    conn = get_connection()
    cursor = conn.cursor()
    
    # Delete existing employee data for this company and check date
    cursor.execute('DELETE FROM payroll_employee_cache WHERE company = ? AND check_date = ?', (company, check_date))
    
    now = datetime.now().isoformat()
    
    # Insert new employee data
    for emp in employee_list:
        cursor.execute('''
            INSERT INTO payroll_employee_cache 
            (company, check_date, employee_id, cost_center, gross, er_taxes, benefits, 
             regular_hours, regular_dollars, ot_hours, ot_dollars, cached_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', (
            company,
            check_date,
            emp.get('employee_id', 'UNKNOWN'),
            emp.get('cost_center', '000-Unknown'),
            emp.get('gross', 0),
            emp.get('er_taxes', 0),
            emp.get('benefits', 0),
            emp.get('regular_hours', 0),
            emp.get('regular_dollars', 0),
            emp.get('ot_hours', 0),
            emp.get('ot_dollars', 0),
            now
        ))
    
    conn.commit()
    conn.close()
    
    return len(employee_list)


def get_employees_by_cost_center(
    company: str,
    year: int,
    month: int,
    period_type: str,
    cost_center: str,
    check_date: Optional[str] = None
) -> List[Dict]:
    """
    Get employee-level data for a cost center aggregated by period.
    
    Args:
        company: Company code (CLE or PAS)
        year: The year
        month: The month (1-12)
        period_type: 'MTD', 'QTD', or 'YTD'
        cost_center: The cost center to filter by
        check_date: Optional specific check date to filter to (YYYY-MM-DD)
    
    Returns:
        List of dicts with employee-level payroll data
    """
    conn = get_connection()
    cursor = conn.cursor()
    
    if check_date:
        # Filter to specific check date
        cursor.execute('''
            SELECT 
                employee_id,
                cost_center,
                SUM(gross) as gross,
                SUM(er_taxes) as er_taxes,
                SUM(benefits) as benefits,
                SUM(regular_hours) as regular_hours,
                SUM(regular_dollars) as regular_dollars,
                SUM(ot_hours) as ot_hours,
                SUM(ot_dollars) as ot_dollars
            FROM payroll_employee_cache 
            WHERE company = ? AND check_date = ? AND cost_center = ?
            GROUP BY employee_id, cost_center
            ORDER BY employee_id
        ''', (company, check_date, cost_center))
    else:
        # Use period range (existing behavior)
        start_date, end_date = get_date_range_for_period(year, month, period_type)
        cursor.execute('''
            SELECT 
                employee_id,
                cost_center,
                SUM(gross) as gross,
                SUM(er_taxes) as er_taxes,
                SUM(benefits) as benefits,
                SUM(regular_hours) as regular_hours,
                SUM(regular_dollars) as regular_dollars,
                SUM(ot_hours) as ot_hours,
                SUM(ot_dollars) as ot_dollars
            FROM payroll_employee_cache 
            WHERE company = ? AND check_date >= ? AND check_date < ? AND cost_center = ?
            GROUP BY employee_id, cost_center
            ORDER BY employee_id
        ''', (company, start_date, end_date, cost_center))
    
    rows = cursor.fetchall()
    conn.close()
    
    return [
        {
            'employee_id': row['employee_id'],
            'cost_center': row['cost_center'],
            'gross': row['gross'] or 0,
            'er_taxes': row['er_taxes'] or 0,
            'benefits': row['benefits'] or 0,
            'regular_hours': row['regular_hours'] or 0,
            'regular_dollars': row['regular_dollars'] or 0,
            'ot_hours': row['ot_hours'] or 0,
            'ot_dollars': row['ot_dollars'] or 0
        }
        for row in rows
    ]


# Initialize database on module import
init_db()
