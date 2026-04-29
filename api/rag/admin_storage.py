"""
Admin Storage Module

SQLite-based storage for admin user management with role hierarchy.
Follows the same pattern as login_audit_storage.py for consistency.

Role Hierarchy:
- global_admin: Full access, can manage other admins, view all settings
- admin: Limited admin access for specific features (future use)
"""

import sqlite3
import os
from datetime import datetime
from typing import List, Dict, Optional, Literal

# SQLite database path (same directory as login_audit.db)
DB_PATH = os.path.join(os.path.dirname(__file__), 'admin_users.db')

# Initial global admin email - auto-seeded on first run
INITIAL_GLOBAL_ADMIN = "bryand@proactivesolutionsusa.com"

# Role type
RoleType = Literal["global_admin", "admin"]

def get_connection():
    """Get a connection to the SQLite database."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    """Initialize the database with required tables and seed initial admin."""
    conn = get_connection()
    cursor = conn.cursor()
    
    # Create admin_users table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS admin_users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_email TEXT NOT NULL UNIQUE,
            role TEXT NOT NULL DEFAULT 'admin',
            added_at TEXT NOT NULL,
            added_by TEXT
        )
    ''')
    
    # Create index for email lookups
    cursor.execute('''
        CREATE INDEX IF NOT EXISTS idx_admin_email 
        ON admin_users(user_email)
    ''')
    
    conn.commit()
    
    # Check if initial admin exists, if not seed it
    cursor.execute('SELECT COUNT(*) as count FROM admin_users')
    row = cursor.fetchone()
    
    if row['count'] == 0:
        # Seed the initial global admin
        cursor.execute('''
            INSERT INTO admin_users (user_email, role, added_at, added_by)
            VALUES (?, ?, ?, ?)
        ''', (
            INITIAL_GLOBAL_ADMIN,
            'global_admin',
            datetime.now().isoformat(),
            'system'
        ))
        conn.commit()
        print(f"[ADMIN] Seeded initial global admin: {INITIAL_GLOBAL_ADMIN}")
    
    conn.close()

def is_admin(email: str) -> bool:
    """
    Check if the given email belongs to any admin (global_admin or admin).
    
    Args:
        email: User's email address (case-insensitive)
    
    Returns:
        True if user is an admin of any role
    """
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute('''
        SELECT COUNT(*) as count FROM admin_users
        WHERE LOWER(user_email) = LOWER(?)
    ''', (email,))
    
    row = cursor.fetchone()
    conn.close()
    
    return row['count'] > 0

def is_global_admin(email: str) -> bool:
    """
    Check if the given email belongs to a global admin.
    
    Args:
        email: User's email address (case-insensitive)
    
    Returns:
        True if user is a global admin
    """
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute('''
        SELECT COUNT(*) as count FROM admin_users
        WHERE LOWER(user_email) = LOWER(?) AND role = 'global_admin'
    ''', (email,))
    
    row = cursor.fetchone()
    conn.close()
    
    return row['count'] > 0

def get_role(email: str) -> Optional[str]:
    """
    Get the admin role for the given email.
    
    Args:
        email: User's email address (case-insensitive)
    
    Returns:
        Role string ('global_admin' or 'admin') or None if not an admin
    """
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute('''
        SELECT role FROM admin_users
        WHERE LOWER(user_email) = LOWER(?)
    ''', (email,))
    
    row = cursor.fetchone()
    conn.close()
    
    return row['role'] if row else None

def get_all_admins() -> List[Dict]:
    """
    Get all admin users.
    
    Returns:
        List of admin records with email, role, added_at, added_by
    """
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute('''
        SELECT user_email, role, added_at, added_by
        FROM admin_users
        ORDER BY 
            CASE role WHEN 'global_admin' THEN 0 ELSE 1 END,
            added_at ASC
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

def add_admin(email: str, role: RoleType, added_by: str) -> Dict:
    """
    Add a new admin user.
    
    Args:
        email: Email address of the new admin
        role: Role to assign ('global_admin' or 'admin')
        added_by: Email of the admin adding this user
    
    Returns:
        The created admin record
    
    Raises:
        ValueError: If user is already an admin or invalid role
    """
    if role not in ('global_admin', 'admin'):
        raise ValueError(f"Invalid role: {role}")
    
    if is_admin(email):
        raise ValueError(f"User {email} is already an admin")
    
    conn = get_connection()
    cursor = conn.cursor()
    
    now = datetime.now().isoformat()
    
    cursor.execute('''
        INSERT INTO admin_users (user_email, role, added_at, added_by)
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

def update_admin_role(email: str, new_role: RoleType, updated_by: str) -> bool:
    """
    Update an admin user's role.
    
    Args:
        email: Email of the admin to update
        new_role: New role to assign
        updated_by: Email of the admin making the change
    
    Returns:
        True if updated successfully
    
    Raises:
        ValueError: If trying to demote the last global admin
    """
    if new_role not in ('global_admin', 'admin'):
        raise ValueError(f"Invalid role: {new_role}")
    
    # Check if this would remove the last global admin
    current_role = get_role(email)
    if current_role == 'global_admin' and new_role != 'global_admin':
        conn = get_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT COUNT(*) as count FROM admin_users WHERE role = 'global_admin'")
        row = cursor.fetchone()
        conn.close()
        
        if row['count'] <= 1:
            raise ValueError("Cannot demote the last global admin")
    
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute('''
        UPDATE admin_users SET role = ?
        WHERE LOWER(user_email) = LOWER(?)
    ''', (new_role, email))
    
    updated = cursor.rowcount > 0
    conn.commit()
    conn.close()
    
    return updated

def remove_admin(email: str) -> bool:
    """
    Remove an admin user.
    
    Args:
        email: Email of the admin to remove
    
    Returns:
        True if removed successfully
    
    Raises:
        ValueError: If trying to remove the last global admin
    """
    # Check if this is the last global admin
    if is_global_admin(email):
        conn = get_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT COUNT(*) as count FROM admin_users WHERE role = 'global_admin'")
        row = cursor.fetchone()
        conn.close()
        
        if row['count'] <= 1:
            raise ValueError("Cannot remove the last global admin")
    
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute('''
        DELETE FROM admin_users
        WHERE LOWER(user_email) = LOWER(?)
    ''', (email,))
    
    removed = cursor.rowcount > 0
    conn.commit()
    conn.close()
    
    return removed

# Initialize database on module import
init_db()
