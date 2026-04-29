"""
User Roles Storage Module

SQLite-based storage for managing multiple roles per user.
Separate from admin_storage.py to support feature-specific roles.

Roles:
- ar_user: Can add/edit AR notes
- ap_user: Can add/edit AP notes (future)
- More roles can be added as needed
"""

import sqlite3
import os
from datetime import datetime
from typing import List, Dict, Optional

# SQLite database path (same directory as other DBs)
DB_PATH = os.path.join(os.path.dirname(__file__), 'user_roles.db')

# Valid role types
VALID_ROLES = ['ar_user', 'ap_user', 'inventory_user', 'sales_user']

# Initial AR user - auto-seeded on first run
INITIAL_AR_USER = "melissareinhold@proactivesolutionsusa.com"

def get_connection():
    """Get a connection to the SQLite database."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    """Initialize the database with required tables and seed initial users."""
    conn = get_connection()
    cursor = conn.cursor()
    
    # Create user_roles table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS user_roles (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_email TEXT NOT NULL,
            role TEXT NOT NULL,
            added_at TEXT NOT NULL,
            added_by TEXT,
            UNIQUE(user_email, role)
        )
    ''')
    
    # Create index for email lookups
    cursor.execute('''
        CREATE INDEX IF NOT EXISTS idx_user_roles_email 
        ON user_roles(user_email)
    ''')
    
    conn.commit()
    
    # Seed initial AR user if not exists
    cursor.execute('''
        SELECT COUNT(*) as count FROM user_roles 
        WHERE LOWER(user_email) = LOWER(?) AND role = ?
    ''', (INITIAL_AR_USER, 'ar_user'))
    row = cursor.fetchone()
    
    if row['count'] == 0:
        cursor.execute('''
            INSERT INTO user_roles (user_email, role, added_at, added_by)
            VALUES (?, ?, ?, ?)
        ''', (
            INITIAL_AR_USER.lower(),
            'ar_user',
            datetime.now().isoformat(),
            'system'
        ))
        conn.commit()
        print(f"[USER-ROLES] Seeded initial AR user: {INITIAL_AR_USER}")
    
    conn.close()

def get_user_roles(email: str) -> List[str]:
    """
    Get all roles for a user.
    
    Args:
        email: User's email address (case-insensitive)
    
    Returns:
        List of role strings
    """
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute('''
        SELECT role FROM user_roles
        WHERE LOWER(user_email) = LOWER(?)
    ''', (email,))
    
    rows = cursor.fetchall()
    conn.close()
    
    return [row['role'] for row in rows]

def has_role(email: str, role: str) -> bool:
    """
    Check if a user has a specific role.
    
    Args:
        email: User's email address (case-insensitive)
        role: Role to check
    
    Returns:
        True if user has the role
    """
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute('''
        SELECT COUNT(*) as count FROM user_roles
        WHERE LOWER(user_email) = LOWER(?) AND role = ?
    ''', (email, role))
    
    row = cursor.fetchone()
    conn.close()
    
    return row['count'] > 0

def add_user_role(email: str, role: str, added_by: str) -> Dict:
    """
    Add a role to a user.
    
    Args:
        email: Email address of the user
        role: Role to assign
        added_by: Email of the admin adding this role
    
    Returns:
        The created role record
    
    Raises:
        ValueError: If role is invalid or user already has the role
    """
    if role not in VALID_ROLES:
        raise ValueError(f"Invalid role: {role}. Valid roles: {VALID_ROLES}")
    
    if has_role(email, role):
        raise ValueError(f"User {email} already has role: {role}")
    
    conn = get_connection()
    cursor = conn.cursor()
    
    now = datetime.now().isoformat()
    
    cursor.execute('''
        INSERT INTO user_roles (user_email, role, added_at, added_by)
        VALUES (?, ?, ?, ?)
    ''', (email.lower(), role, now, added_by.lower()))
    
    conn.commit()
    conn.close()
    
    return {
        "email": email.lower(),
        "role": role,
        "added_at": now,
        "added_by": added_by.lower()
    }

def remove_user_role(email: str, role: str) -> bool:
    """
    Remove a role from a user.
    
    Args:
        email: Email of the user
        role: Role to remove
    
    Returns:
        True if removed successfully
    """
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute('''
        DELETE FROM user_roles
        WHERE LOWER(user_email) = LOWER(?) AND role = ?
    ''', (email, role))
    
    removed = cursor.rowcount > 0
    conn.commit()
    conn.close()
    
    return removed

def get_all_users_with_role(role: str) -> List[Dict]:
    """
    Get all users with a specific role.
    
    Args:
        role: Role to filter by
    
    Returns:
        List of user records with the role
    """
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute('''
        SELECT user_email, role, added_at, added_by
        FROM user_roles
        WHERE role = ?
        ORDER BY added_at ASC
    ''', (role,))
    
    rows = cursor.fetchall()
    conn.close()
    
    return [
        {
            "email": row["user_email"],
            "role": row["role"],
            "added_at": row["added_at"],
            "added_by": row["added_by"]
        }
        for row in rows
    ]

def get_all_user_roles() -> List[Dict]:
    """
    Get all user role assignments.
    
    Returns:
        List of all user role records
    """
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute('''
        SELECT user_email, role, added_at, added_by
        FROM user_roles
        ORDER BY user_email ASC, role ASC
    ''')
    
    rows = cursor.fetchall()
    conn.close()
    
    return [
        {
            "email": row["user_email"],
            "role": row["role"],
            "added_at": row["added_at"],
            "added_by": row["added_by"]
        }
        for row in rows
    ]

# Initialize database on module import
init_db()
