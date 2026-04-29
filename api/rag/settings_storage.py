"""
Settings Storage Module

SQLite-based key-value storage for application settings.
Follows the same pattern as admin_storage.py for consistency.

Default Settings:
- session_timeout_minutes: 30
- session_warning_seconds: 60
"""

import sqlite3
import os
from datetime import datetime
from typing import Dict, Optional

# SQLite database path (same directory as other DBs)
DB_PATH = os.path.join(os.path.dirname(__file__), 'app_settings.db')

# Default settings
DEFAULT_SETTINGS = {
    "session_timeout_minutes": "30",
    "session_warning_seconds": "60"
}

def get_connection():
    """Get a connection to the SQLite database."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    """Initialize the database with required tables and default settings."""
    try:
        conn = get_connection()
        cursor = conn.cursor()
        
        # Create app_settings table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS app_settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                updated_by TEXT
            )
        ''')
        
        conn.commit()
        
        # Seed default settings if they don't exist
        for key, default_value in DEFAULT_SETTINGS.items():
            cursor.execute('SELECT COUNT(*) as count FROM app_settings WHERE key = ?', (key,))
            row = cursor.fetchone()
            
            if row['count'] == 0:
                cursor.execute('''
                    INSERT INTO app_settings (key, value, updated_at, updated_by)
                    VALUES (?, ?, ?, ?)
                ''', (key, default_value, datetime.now().isoformat(), 'system'))
                print(f"[SETTINGS] Seeded default setting: {key} = {default_value}")
        
        conn.commit()
        conn.close()
        print(f"[SETTINGS] Database initialized at: {DB_PATH}")
    except Exception as e:
        print(f"[SETTINGS] ERROR: Failed to initialize database: {e}")
        import traceback
        traceback.print_exc()
        raise

def get_setting(key: str) -> Optional[str]:
    """
    Get a setting value by key.
    
    Args:
        key: Setting key
    
    Returns:
        Setting value or None if not found
    """
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute('SELECT value FROM app_settings WHERE key = ?', (key,))
    row = cursor.fetchone()
    conn.close()
    
    return row['value'] if row else None

def set_setting(key: str, value: str, updated_by: str = None) -> None:
    """
    Set a setting value.
    
    Args:
        key: Setting key
        value: Setting value
        updated_by: Email of user making the change
    """
    conn = get_connection()
    cursor = conn.cursor()
    
    now = datetime.now().isoformat()
    
    cursor.execute('''
        INSERT INTO app_settings (key, value, updated_at, updated_by)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(key) DO UPDATE SET
            value = excluded.value,
            updated_at = excluded.updated_at,
            updated_by = excluded.updated_by
    ''', (key, value, now, updated_by))
    
    conn.commit()
    conn.close()

def get_all_settings() -> Dict[str, dict]:
    """
    Get all settings.
    
    Returns:
        Dict with setting key as key and {value, updated_at, updated_by} as value
    """
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute('SELECT key, value, updated_at, updated_by FROM app_settings')
    rows = cursor.fetchall()
    conn.close()
    
    return {
        row['key']: {
            'value': row['value'],
            'updated_at': row['updated_at'],
            'updated_by': row['updated_by']
        }
        for row in rows
    }

def get_session_timeout_settings() -> Dict[str, int]:
    """
    Get session timeout settings as integers.
    
    Returns:
        Dict with timeout_minutes and warning_seconds
    """
    timeout_str = get_setting('session_timeout_minutes')
    warning_str = get_setting('session_warning_seconds')
    
    return {
        'timeout_minutes': int(timeout_str) if timeout_str else 30,
        'warning_seconds': int(warning_str) if warning_str else 60
    }

def set_session_timeout_settings(timeout_minutes: int, warning_seconds: int, updated_by: str = None) -> None:
    """
    Set session timeout settings.
    
    Args:
        timeout_minutes: Inactivity timeout in minutes (1-480)
        warning_seconds: Warning duration in seconds (10-300)
        updated_by: Email of admin making the change
    
    Raises:
        ValueError: If values are out of valid range
    """
    if not (1 <= timeout_minutes <= 480):
        raise ValueError(f"timeout_minutes must be between 1 and 480, got {timeout_minutes}")
    
    if not (10 <= warning_seconds <= 300):
        raise ValueError(f"warning_seconds must be between 10 and 300, got {warning_seconds}")
    
    set_setting('session_timeout_minutes', str(timeout_minutes), updated_by)
    set_setting('session_warning_seconds', str(warning_seconds), updated_by)

# Initialize database on module import
init_db()
