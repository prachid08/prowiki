"""
AR Notes Storage Module

SQLite-based storage for AR customer notes.
Notes are tied to customer + entity and ordered by creation date (newest first).
"""

import sqlite3
import os
from datetime import datetime
from typing import List, Dict, Optional

# SQLite database path (same directory as other DBs)
DB_PATH = os.path.join(os.path.dirname(__file__), 'ar_notes.db')

# Maximum note length
MAX_NOTE_LENGTH = 270

def get_connection():
    """Get a connection to the SQLite database."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    """Initialize the database with required tables."""
    conn = get_connection()
    cursor = conn.cursor()
    
    # Create ar_notes table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS ar_notes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            customer_id TEXT NOT NULL,
            entity_code TEXT NOT NULL,
            note_text TEXT NOT NULL,
            created_at TEXT NOT NULL,
            created_by TEXT NOT NULL
        )
    ''')
    
    # Create index for customer lookups
    cursor.execute('''
        CREATE INDEX IF NOT EXISTS idx_ar_notes_customer 
        ON ar_notes(customer_id, entity_code)
    ''')
    
    conn.commit()
    conn.close()
    print("[AR-NOTES] Database initialized")

def get_notes(customer_id: str, entity_code: str = 'PAS') -> List[Dict]:
    """
    Get all notes for a customer, ordered by newest first.
    
    Args:
        customer_id: Customer ID
        entity_code: Entity code (PCH, CHA, PAS, etc.)
    
    Returns:
        List of note records
    """
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute('''
        SELECT id, customer_id, entity_code, note_text, created_at, created_by
        FROM ar_notes
        WHERE customer_id = ? AND entity_code = ?
        ORDER BY created_at DESC
    ''', (customer_id, entity_code))
    
    rows = cursor.fetchall()
    conn.close()
    
    return [
        {
            "id": row["id"],
            "customer_id": row["customer_id"],
            "entity_code": row["entity_code"],
            "note_text": row["note_text"],
            "created_at": row["created_at"],
            "created_by": row["created_by"]
        }
        for row in rows
    ]

def add_note(customer_id: str, entity_code: str, note_text: str, created_by: str) -> Dict:
    """
    Add a new note for a customer.
    
    Args:
        customer_id: Customer ID
        entity_code: Entity code (PCH, CHA, PAS, etc.)
        note_text: Note content (max 500 characters)
        created_by: Email of the user creating the note
    
    Returns:
        The created note record
    
    Raises:
        ValueError: If note exceeds max length or is empty
    """
    # Validate note text
    if not note_text or not note_text.strip():
        raise ValueError("Note text cannot be empty")
    
    note_text = note_text.strip()
    if len(note_text) > MAX_NOTE_LENGTH:
        raise ValueError(f"Note exceeds maximum length of {MAX_NOTE_LENGTH} characters")
    
    conn = get_connection()
    cursor = conn.cursor()
    
    now = datetime.now().isoformat()
    
    cursor.execute('''
        INSERT INTO ar_notes (customer_id, entity_code, note_text, created_at, created_by)
        VALUES (?, ?, ?, ?, ?)
    ''', (customer_id, entity_code, note_text, now, created_by.lower()))
    
    note_id = cursor.lastrowid
    conn.commit()
    conn.close()
    
    return {
        "id": note_id,
        "customer_id": customer_id,
        "entity_code": entity_code,
        "note_text": note_text,
        "created_at": now,
        "created_by": created_by.lower()
    }

def delete_note(note_id: int) -> bool:
    """
    Delete a note by ID.
    
    Args:
        note_id: ID of the note to delete
    
    Returns:
        True if deleted successfully
    """
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute('DELETE FROM ar_notes WHERE id = ?', (note_id,))
    
    deleted = cursor.rowcount > 0
    conn.commit()
    conn.close()
    
    return deleted

def get_note_by_id(note_id: int) -> Optional[Dict]:
    """
    Get a single note by ID.
    
    Args:
        note_id: ID of the note
    
    Returns:
        Note record or None if not found
    """
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute('''
        SELECT id, customer_id, entity_code, note_text, created_at, created_by
        FROM ar_notes
        WHERE id = ?
    ''', (note_id,))
    
    row = cursor.fetchone()
    conn.close()
    
    if row:
        return {
            "id": row["id"],
            "customer_id": row["customer_id"],
            "entity_code": row["entity_code"],
            "note_text": row["note_text"],
            "created_at": row["created_at"],
            "created_by": row["created_by"]
        }
    return None

def get_customers_with_notes(entity_code: str = 'PAS') -> List[str]:
    """
    Get list of customer IDs that have notes.
    
    Args:
        entity_code: Entity code to filter by
    
    Returns:
        List of customer IDs with at least one note
    """
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute('''
        SELECT DISTINCT customer_id
        FROM ar_notes
        WHERE entity_code = ?
    ''', (entity_code,))
    
    rows = cursor.fetchall()
    conn.close()
    
    return [row["customer_id"] for row in rows]

def update_note(note_id: int, note_text: str, updated_by: str) -> Optional[Dict]:
    """
    Update an existing note.
    
    Args:
        note_id: ID of the note to update
        note_text: New note content (max 1000 characters)
        updated_by: Email of the user updating the note
    
    Returns:
        The updated note record or None if not found
    
    Raises:
        ValueError: If note exceeds max length or is empty
    """
    # Validate note text
    if not note_text or not note_text.strip():
        raise ValueError("Note text cannot be empty")
    
    note_text = note_text.strip()
    if len(note_text) > MAX_NOTE_LENGTH:
        raise ValueError(f"Note exceeds maximum length of {MAX_NOTE_LENGTH} characters")
    
    conn = get_connection()
    cursor = conn.cursor()
    
    # First check if note exists
    cursor.execute('SELECT * FROM ar_notes WHERE id = ?', (note_id,))
    existing = cursor.fetchone()
    
    if not existing:
        conn.close()
        return None
    
    # Update the note
    cursor.execute('''
        UPDATE ar_notes 
        SET note_text = ?
        WHERE id = ?
    ''', (note_text, note_id))
    
    conn.commit()
    
    # Fetch updated record
    cursor.execute('''
        SELECT id, customer_id, entity_code, note_text, created_at, created_by
        FROM ar_notes
        WHERE id = ?
    ''', (note_id,))
    
    row = cursor.fetchone()
    conn.close()
    
    if row:
        return {
            "id": row["id"],
            "customer_id": row["customer_id"],
            "entity_code": row["entity_code"],
            "note_text": row["note_text"],
            "created_at": row["created_at"],
            "created_by": row["created_by"]
        }
    return None

# Initialize database on module import
init_db()
