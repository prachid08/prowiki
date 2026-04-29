"""
Financial Packages Storage Module

SQLite-based storage for financial package configurations.
Follows the same pattern as settings_storage.py for consistency.

A package defines:
- Name (e.g., "PAS Package")
- Entities (e.g., ["PAS", "PCH", "CHA", "TRA"])
- Report types (e.g., ["P&L Detail", "BS Detail"])
- Whether to combine into a single PDF or generate separate files
"""

import sqlite3
import os
import json
import uuid
from datetime import datetime
from typing import Dict, List, Optional

# SQLite database path (same directory as other DBs)
DB_PATH = os.path.join(os.path.dirname(__file__), 'financial_packages.db')

# Available entities and report types for validation
AVAILABLE_ENTITIES = ['PAS', 'PCH', 'CHA', 'CLE', 'TRA']
AVAILABLE_REPORT_TYPES = [
    'TTM P&L',           # FS01 - Income Statement - TTM Detail
    'TTM P&L Summary',   # FS02 - Income Statement - TTM Summary
    'BS Summary Styled', # FS03 - Balance Sheet - TTM Detail
    'P&L Detail TTM',    # FS04 - P&L Detail - TTM
    'P&L Detail',        # FS05 - P&L Detail
    'Cost Center',       # FS06 - Cost Center P&L
    'BS Summary',        # FS07 - BS Summary - TTM (Legacy)
    'BS Detail TTM',     # FS08 - BS Detail - TTM
    'BS Detail',         # FS09 - BS Detail
    'Trial Balance',     # FS10 - Trial Balance
    'Budget',            # FS11 - Budget
    'Budget vs Actual',  # FS12 - Budget vs Actual
    # FS13 excluded - Financial Package Generator itself
    'P&L Summary',       # FS14 - P&L Summary - TTM
]

# Default packages to seed
DEFAULT_PACKAGES = [
    {
        'id': 'pas_package',
        'name': 'PAS Package',
        'entities': ['PAS', 'PCH', 'CHA', 'TRA'],
        'report_types': ['P&L Detail', 'BS Detail', 'Cost Center', 'Trial Balance'],
        'combine_to_pdf': True
    },
    {
        'id': 'cle_package',
        'name': 'CLE Package',
        'entities': ['CLE'],
        'report_types': ['P&L Detail', 'BS Detail', 'Cost Center', 'Trial Balance'],
        'combine_to_pdf': True
    }
]


def get_connection():
    """Get a connection to the SQLite database."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    """Initialize the database with required tables and default packages."""
    conn = get_connection()
    cursor = conn.cursor()
    
    # Create financial_packages table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS financial_packages (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            entities TEXT NOT NULL,
            report_types TEXT NOT NULL,
            combine_to_pdf INTEGER NOT NULL DEFAULT 1,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            created_by TEXT,
            updated_by TEXT
        )
    ''')
    
    conn.commit()
    
    # Seed default packages if table is empty
    cursor.execute('SELECT COUNT(*) as count FROM financial_packages')
    row = cursor.fetchone()
    
    if row['count'] == 0:
        now = datetime.now().isoformat()
        for package in DEFAULT_PACKAGES:
            cursor.execute('''
                INSERT INTO financial_packages 
                (id, name, entities, report_types, combine_to_pdf, created_at, updated_at, created_by)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ''', (
                package['id'],
                package['name'],
                json.dumps(package['entities']),
                json.dumps(package['report_types']),
                1 if package['combine_to_pdf'] else 0,
                now,
                now,
                'system'
            ))
            print(f"[FIN-PACKAGES] Seeded default package: {package['name']}")
    
    conn.commit()
    conn.close()


def get_all_packages() -> List[Dict]:
    """
    Get all financial package configurations.
    
    Returns:
        List of package configurations
    """
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute('''
        SELECT id, name, entities, report_types, combine_to_pdf, 
               created_at, updated_at, created_by, updated_by
        FROM financial_packages
        ORDER BY name
    ''')
    rows = cursor.fetchall()
    conn.close()
    
    packages = []
    for row in rows:
        packages.append({
            'id': row['id'],
            'name': row['name'],
            'entities': json.loads(row['entities']),
            'report_types': json.loads(row['report_types']),
            'combine_to_pdf': bool(row['combine_to_pdf']),
            'created_at': row['created_at'],
            'updated_at': row['updated_at'],
            'created_by': row['created_by'],
            'updated_by': row['updated_by']
        })
    
    return packages


def get_package(package_id: str) -> Optional[Dict]:
    """
    Get a specific package by ID.
    
    Args:
        package_id: Package ID
    
    Returns:
        Package configuration or None if not found
    """
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute('''
        SELECT id, name, entities, report_types, combine_to_pdf,
               created_at, updated_at, created_by, updated_by
        FROM financial_packages
        WHERE id = ?
    ''', (package_id,))
    row = cursor.fetchone()
    conn.close()
    
    if not row:
        return None
    
    return {
        'id': row['id'],
        'name': row['name'],
        'entities': json.loads(row['entities']),
        'report_types': json.loads(row['report_types']),
        'combine_to_pdf': bool(row['combine_to_pdf']),
        'created_at': row['created_at'],
        'updated_at': row['updated_at'],
        'created_by': row['created_by'],
        'updated_by': row['updated_by']
    }


def create_package(
    name: str,
    entities: List[str],
    report_types: List[str],
    combine_to_pdf: bool = True,
    created_by: str = None
) -> Dict:
    """
    Create a new financial package configuration.
    
    Args:
        name: Package display name
        entities: List of entity codes (e.g., ['PAS', 'PCH'])
        report_types: List of report types (e.g., ['P&L Detail', 'BS Detail'])
        combine_to_pdf: Whether to combine all reports into a single PDF
        created_by: Email of user creating the package
    
    Returns:
        Created package configuration
    
    Raises:
        ValueError: If validation fails
    """
    # Validate entities
    invalid_entities = [e for e in entities if e not in AVAILABLE_ENTITIES]
    if invalid_entities:
        raise ValueError(f"Invalid entities: {invalid_entities}. Valid options: {AVAILABLE_ENTITIES}")
    
    # Validate report types
    invalid_reports = [r for r in report_types if r not in AVAILABLE_REPORT_TYPES]
    if invalid_reports:
        raise ValueError(f"Invalid report types: {invalid_reports}. Valid options: {AVAILABLE_REPORT_TYPES}")
    
    if not name or len(name.strip()) == 0:
        raise ValueError("Package name is required")
    
    if not entities:
        raise ValueError("At least one entity is required")
    
    if not report_types:
        raise ValueError("At least one report type is required")
    
    # Generate ID from name
    package_id = name.lower().replace(' ', '_').replace('-', '_')
    package_id = ''.join(c for c in package_id if c.isalnum() or c == '_')
    
    # Ensure uniqueness by appending UUID if needed
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute('SELECT COUNT(*) as count FROM financial_packages WHERE id = ?', (package_id,))
    if cursor.fetchone()['count'] > 0:
        package_id = f"{package_id}_{uuid.uuid4().hex[:6]}"
    
    now = datetime.now().isoformat()
    
    cursor.execute('''
        INSERT INTO financial_packages 
        (id, name, entities, report_types, combine_to_pdf, created_at, updated_at, created_by)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ''', (
        package_id,
        name.strip(),
        json.dumps(entities),
        json.dumps(report_types),
        1 if combine_to_pdf else 0,
        now,
        now,
        created_by
    ))
    
    conn.commit()
    conn.close()
    
    print(f"[FIN-PACKAGES] Created package: {name} (ID: {package_id})")
    
    return get_package(package_id)


def update_package(
    package_id: str,
    name: str = None,
    entities: List[str] = None,
    report_types: List[str] = None,
    combine_to_pdf: bool = None,
    updated_by: str = None
) -> Optional[Dict]:
    """
    Update an existing financial package configuration.
    
    Args:
        package_id: ID of package to update
        name: New display name (optional)
        entities: New list of entity codes (optional)
        report_types: New list of report types (optional)
        combine_to_pdf: New combine setting (optional)
        updated_by: Email of user making the update
    
    Returns:
        Updated package configuration or None if not found
    
    Raises:
        ValueError: If validation fails
    """
    existing = get_package(package_id)
    if not existing:
        return None
    
    # Use existing values for fields not provided
    new_name = name.strip() if name else existing['name']
    new_entities = entities if entities is not None else existing['entities']
    new_report_types = report_types if report_types is not None else existing['report_types']
    new_combine = combine_to_pdf if combine_to_pdf is not None else existing['combine_to_pdf']
    
    # Validate entities
    invalid_entities = [e for e in new_entities if e not in AVAILABLE_ENTITIES]
    if invalid_entities:
        raise ValueError(f"Invalid entities: {invalid_entities}. Valid options: {AVAILABLE_ENTITIES}")
    
    # Validate report types
    invalid_reports = [r for r in new_report_types if r not in AVAILABLE_REPORT_TYPES]
    if invalid_reports:
        raise ValueError(f"Invalid report types: {invalid_reports}. Valid options: {AVAILABLE_REPORT_TYPES}")
    
    if not new_name:
        raise ValueError("Package name is required")
    
    if not new_entities:
        raise ValueError("At least one entity is required")
    
    if not new_report_types:
        raise ValueError("At least one report type is required")
    
    conn = get_connection()
    cursor = conn.cursor()
    
    now = datetime.now().isoformat()
    
    cursor.execute('''
        UPDATE financial_packages
        SET name = ?, entities = ?, report_types = ?, combine_to_pdf = ?,
            updated_at = ?, updated_by = ?
        WHERE id = ?
    ''', (
        new_name,
        json.dumps(new_entities),
        json.dumps(new_report_types),
        1 if new_combine else 0,
        now,
        updated_by,
        package_id
    ))
    
    conn.commit()
    conn.close()
    
    print(f"[FIN-PACKAGES] Updated package: {new_name} (ID: {package_id})")
    
    return get_package(package_id)


def delete_package(package_id: str) -> bool:
    """
    Delete a financial package configuration.
    
    Args:
        package_id: ID of package to delete
    
    Returns:
        True if deleted, False if not found
    """
    conn = get_connection()
    cursor = conn.cursor()
    
    cursor.execute('DELETE FROM financial_packages WHERE id = ?', (package_id,))
    deleted = cursor.rowcount > 0
    
    conn.commit()
    conn.close()
    
    if deleted:
        print(f"[FIN-PACKAGES] Deleted package: {package_id}")
    
    return deleted


def get_available_options() -> Dict:
    """
    Get the available entities and report types for package configuration.
    
    Returns:
        Dict with 'entities' and 'report_types' lists
    """
    return {
        'entities': AVAILABLE_ENTITIES,
        'report_types': AVAILABLE_REPORT_TYPES
    }


# Initialize database on module import
init_db()
