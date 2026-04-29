"""
Database Documentation Generator for RAG System

Generates markdown documentation files from database schemas and API endpoints
to enable the AI to answer questions about data structure and available queries.
"""

import os
import logging
from datetime import datetime
from typing import Dict, List, Any, Optional
from pathlib import Path
from sqlalchemy import text
from sqlalchemy.engine import Engine

logger = logging.getLogger(__name__)


class DatabaseDocsGenerator:
    """Generates markdown documentation from database schemas and API endpoints."""
    
    # Business glossary - company codes and common terms
    BUSINESS_GLOSSARY = {
        "companies": {
            "PAS": "Proactive Solutions - Combined totals of PCH + CHA (consolidated view)",
            "PCH": "Portland Chemical - Primary manufacturing facility in Portland",
            "CHA": "Charlotte - Charlotte, NC facility",
            "CLE": "Cleveland - Cleveland, OH facility", 
            "TRA": "Transportation/Logistics - Shipping and logistics operations"
        },
        "metrics": {
            "MarginPercentage": "(Revenue - Cost) / Revenue * 100 - Gross profit margin as a percentage",
            "DSO": "Days Sales Outstanding - Average AR / Daily Sales - measures how quickly customers pay",
            "DPO": "Days Payable Outstanding - Average AP / Daily Purchases - measures payment to suppliers",
            "DIO": "Days Inventory Outstanding - Average Inventory / Daily COGS - inventory turnover measure",
            "CCC": "Cash Conversion Cycle - DSO + DIO - DPO - time to convert inventory to cash",
            "ExtPrice": "Extended Price - Unit price multiplied by quantity (line item total)",
            "COGS": "Cost of Goods Sold - Direct costs attributable to production",
            "GP": "Gross Profit - Revenue minus COGS",
            "WCT": "Working Capital Turnover - Revenue / Working Capital",
            "QuickRatio": "(Current Assets - Inventory) / Current Liabilities"
        },
        "periods": {
            "Period": "Month number (1-12) in the fiscal year",
            "YTD": "Year-to-Date - Cumulative total from start of fiscal year through current period",
            "MTD": "Month-to-Date - Current month's values only",
            "Prior Year": "Same period in the previous fiscal year for comparison"
        },
        "sales_terms": {
            "Intercompany": "Sales between PAS entities (PCH, CHA, CLE, TRA) - often excluded from external reporting",
            "SalesPerson": "Sales representative assigned to the account",
            "Territory": "Geographic region assigned to a sales rep",
            "Customer Class": "Customer categorization (e.g., by size or industry)",
            "Ship-To": "Physical delivery location (may differ from Bill-To)",
            "Bill-To": "Billing/invoicing address"
        }
    }
    
    # Key tables to document with their descriptions
    KEY_TABLES = {
        "tblArInvoiceHeader": "AR invoice headers with customer, dates, and totals",
        "tblArInvoiceDetail": "AR invoice line items with products, quantities, and pricing",
        "tblArCustomer": "Customer master data including addresses and contacts",
        "tblInItem": "Inventory item master with product details and costs",
        "tblMpHistoryTimeDtl": "Manufacturing production time/labor details",
        "tblMpHistoryMatDtl": "Manufacturing material usage details",
        "tblGlAccounts": "General Ledger chart of accounts",
        "tblGlTransactions": "GL transaction details",
        "tblApVendor": "Accounts Payable vendor master",
        "tblApInvoice": "AP invoice records",
        "tblSoHeader": "Sales order headers",
        "tblSoDetail": "Sales order line items"
    }

    def __init__(self, engines: Dict[str, Engine], output_path: str):
        """
        Initialize the documentation generator.
        
        Args:
            engines: Dictionary of database engines keyed by company code
            output_path: Directory path where documentation will be saved
        """
        self.engines = engines
        self.output_path = Path(output_path)
        self.output_path.mkdir(parents=True, exist_ok=True)
        
    def generate_all_docs(self, app=None) -> Dict[str, Any]:
        """
        Generate all documentation files.
        
        Args:
            app: Optional FastAPI app instance for API endpoint introspection
            
        Returns:
            Dictionary with generation results and statistics
        """
        results = {
            "generated_files": [],
            "errors": [],
            "timestamp": datetime.now().isoformat(),
            "tables_documented": 0,
            "endpoints_documented": 0
        }
        
        try:
            # Generate database schema documentation
            schema_file = self._generate_schema_docs()
            results["generated_files"].append(schema_file)
            logger.info(f"Generated schema documentation: {schema_file}")
        except Exception as e:
            results["errors"].append(f"Schema docs failed: {str(e)}")
            logger.error(f"Failed to generate schema docs: {e}")
            
        try:
            # Generate API endpoints documentation
            if app:
                api_file = self._generate_api_docs(app)
                results["generated_files"].append(api_file)
                logger.info(f"Generated API documentation: {api_file}")
        except Exception as e:
            results["errors"].append(f"API docs failed: {str(e)}")
            logger.error(f"Failed to generate API docs: {e}")
            
        try:
            # Generate business glossary
            glossary_file = self._generate_business_glossary()
            results["generated_files"].append(glossary_file)
            logger.info(f"Generated business glossary: {glossary_file}")
        except Exception as e:
            results["errors"].append(f"Glossary failed: {str(e)}")
            logger.error(f"Failed to generate glossary: {e}")
            
        try:
            # Generate data dictionary
            dict_file = self._generate_data_dictionary()
            results["generated_files"].append(dict_file)
            logger.info(f"Generated data dictionary: {dict_file}")
        except Exception as e:
            results["errors"].append(f"Data dictionary failed: {str(e)}")
            logger.error(f"Failed to generate data dictionary: {e}")
            
        return results
    
    def _generate_schema_docs(self) -> str:
        """Generate database schema documentation."""
        output_file = self.output_path / "database_schema.md"
        
        content = [
            "# Database Schema Documentation",
            f"Generated: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}",
            "",
            "## Overview",
            "This document describes the database schema for the Proactive Solutions ERP system.",
            "The system consists of four databases: PCH, CHA, CLE, and TRA.",
            "",
        ]
        
        tables_count = 0
        
        for db_name, engine in self.engines.items():
            content.append(f"## {db_name} Database")
            content.append("")
            
            try:
                # Get all tables
                tables = self._get_tables(engine)
                
                for table_name in tables:
                    # Focus on key tables or tables starting with known prefixes
                    if table_name in self.KEY_TABLES or table_name.startswith(('tblAr', 'tblAp', 'tblIn', 'tblGl', 'tblSo', 'tblMp')):
                        columns = self._get_table_columns(engine, table_name)
                        if columns:
                            tables_count += 1
                            desc = self.KEY_TABLES.get(table_name, "")
                            content.append(f"### {table_name}")
                            if desc:
                                content.append(f"_{desc}_")
                            content.append("")
                            content.append("| Column | Type | Nullable | Description |")
                            content.append("|--------|------|----------|-------------|")
                            
                            for col in columns:
                                col_desc = self._get_column_description(col['column_name'])
                                content.append(f"| {col['column_name']} | {col['data_type']} | {col['is_nullable']} | {col_desc} |")
                            
                            content.append("")
                            
            except Exception as e:
                content.append(f"_Error reading schema: {str(e)}_")
                content.append("")
                logger.error(f"Error reading {db_name} schema: {e}")
        
        with open(output_file, 'w', encoding='utf-8') as f:
            f.write('\n'.join(content))
            
        return str(output_file)
    
    def _get_tables(self, engine: Engine) -> List[str]:
        """Get list of table names from database."""
        query = text("""
            SELECT TABLE_NAME 
            FROM INFORMATION_SCHEMA.TABLES 
            WHERE TABLE_TYPE = 'BASE TABLE'
            ORDER BY TABLE_NAME
        """)
        
        with engine.connect() as conn:
            result = conn.execute(query)
            return [row[0] for row in result.fetchall()]
    
    def _get_table_columns(self, engine: Engine, table_name: str) -> List[Dict]:
        """Get column information for a table."""
        query = text("""
            SELECT 
                COLUMN_NAME,
                DATA_TYPE,
                IS_NULLABLE,
                CHARACTER_MAXIMUM_LENGTH,
                NUMERIC_PRECISION,
                NUMERIC_SCALE
            FROM INFORMATION_SCHEMA.COLUMNS
            WHERE TABLE_NAME = :table_name
            ORDER BY ORDINAL_POSITION
        """)
        
        with engine.connect() as conn:
            result = conn.execute(query, {"table_name": table_name})
            columns = []
            for row in result.fetchall():
                data_type = row[1]
                if row[3]:  # Character length
                    data_type = f"{data_type}({row[3]})"
                elif row[4]:  # Numeric precision
                    if row[5]:
                        data_type = f"{data_type}({row[4]},{row[5]})"
                    else:
                        data_type = f"{data_type}({row[4]})"
                        
                columns.append({
                    "column_name": row[0],
                    "data_type": data_type,
                    "is_nullable": "YES" if row[2] == "YES" else "NO"
                })
            return columns
    
    def _get_column_description(self, column_name: str) -> str:
        """Get a description for common column names."""
        descriptions = {
            "InvoiceNo": "Invoice number (unique identifier)",
            "ItemId": "Product/item identifier",
            "CustomerId": "Customer identifier (FK to customer table)",
            "VendorId": "Vendor identifier (FK to vendor table)",
            "QtyShipped": "Quantity shipped in units",
            "QtyInvoiced": "Quantity billed to customer",
            "QtyOrdered": "Quantity ordered by customer",
            "ExtPrice": "Extended price (unit price * quantity)",
            "UnitPrice": "Price per unit",
            "Cost": "Cost of goods sold for this line",
            "InvoiceDate": "Date invoice was created",
            "DueDate": "Payment due date",
            "ShipDate": "Date order was shipped",
            "OrderDate": "Date order was placed",
            "Period": "Fiscal period (month 1-12)",
            "FiscalYear": "Fiscal year",
            "SalesPersonId": "Sales representative ID",
            "ShipToState": "Shipping destination state",
            "ShipToCity": "Shipping destination city",
            "ShipToZip": "Shipping destination ZIP code",
            "Description": "Item or line description",
            "AccountNo": "GL account number",
            "Debit": "Debit amount",
            "Credit": "Credit amount",
            "Balance": "Account balance",
        }
        return descriptions.get(column_name, "")
    
    def _generate_api_docs(self, app) -> str:
        """Generate API endpoint documentation from FastAPI app."""
        output_file = self.output_path / "api_endpoints.md"
        
        content = [
            "# API Endpoints Documentation",
            f"Generated: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}",
            "",
            "## Overview",
            "This document describes the available API endpoints for the Proactive Solutions dashboard.",
            "",
        ]
        
        # Group endpoints by prefix
        endpoints_by_category = {}
        
        for route in app.routes:
            if hasattr(route, 'path') and hasattr(route, 'methods'):
                path = route.path
                
                # Skip internal/utility endpoints
                if path.startswith('/docs') or path.startswith('/openapi') or path == '/':
                    continue
                    
                # Categorize by path prefix
                parts = path.split('/')
                if len(parts) >= 3:
                    category = parts[2].title()  # e.g., 'sales', 'kpi', 'financials'
                else:
                    category = "General"
                    
                if category not in endpoints_by_category:
                    endpoints_by_category[category] = []
                    
                methods = [m for m in route.methods if m != 'HEAD']
                
                # Get docstring if available
                description = ""
                if hasattr(route, 'endpoint') and route.endpoint.__doc__:
                    description = route.endpoint.__doc__.strip().split('\n')[0]
                
                endpoints_by_category[category].append({
                    "path": path,
                    "methods": methods,
                    "description": description,
                    "name": route.name if hasattr(route, 'name') else ""
                })
        
        # Write categorized endpoints
        for category in sorted(endpoints_by_category.keys()):
            content.append(f"## {category} Endpoints")
            content.append("")
            
            for endpoint in endpoints_by_category[category]:
                methods_str = ", ".join(endpoint["methods"])
                content.append(f"### {methods_str} `{endpoint['path']}`")
                if endpoint["description"]:
                    content.append(f"_{endpoint['description']}_")
                content.append("")
        
        with open(output_file, 'w', encoding='utf-8') as f:
            f.write('\n'.join(content))
            
        return str(output_file)
    
    def _generate_business_glossary(self) -> str:
        """Generate business glossary documentation."""
        output_file = self.output_path / "business_glossary.md"
        
        content = [
            "# Business Glossary",
            f"Generated: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}",
            "",
            "## Overview",
            "This glossary defines business terms, company codes, and metrics used in the Proactive Solutions systems.",
            "",
        ]
        
        # Companies section
        content.append("## Company Codes")
        content.append("")
        content.append("| Code | Description |")
        content.append("|------|-------------|")
        for code, desc in self.BUSINESS_GLOSSARY["companies"].items():
            content.append(f"| **{code}** | {desc} |")
        content.append("")
        
        # Metrics section
        content.append("## Financial & Performance Metrics")
        content.append("")
        for metric, desc in self.BUSINESS_GLOSSARY["metrics"].items():
            content.append(f"### {metric}")
            content.append(f"{desc}")
            content.append("")
        
        # Period terms
        content.append("## Period & Time Terms")
        content.append("")
        content.append("| Term | Description |")
        content.append("|------|-------------|")
        for term, desc in self.BUSINESS_GLOSSARY["periods"].items():
            content.append(f"| **{term}** | {desc} |")
        content.append("")
        
        # Sales terms
        content.append("## Sales & Customer Terms")
        content.append("")
        for term, desc in self.BUSINESS_GLOSSARY["sales_terms"].items():
            content.append(f"### {term}")
            content.append(f"{desc}")
            content.append("")
        
        with open(output_file, 'w', encoding='utf-8') as f:
            f.write('\n'.join(content))
            
        return str(output_file)
    
    def _generate_data_dictionary(self) -> str:
        """Generate data dictionary with field descriptions and relationships."""
        output_file = self.output_path / "data_dictionary.md"
        
        content = [
            "# Data Dictionary",
            f"Generated: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}",
            "",
            "## Overview",
            "This data dictionary describes common fields, their meanings, and relationships between tables.",
            "",
            "## Common Field Patterns",
            "",
            "### Identifier Fields",
            "- Fields ending in `Id` are typically primary or foreign keys",
            "- `InvoiceNo` - Links invoice headers to details",
            "- `CustomerId` - Links to customer master (`tblArCustomer`)",
            "- `ItemId` - Links to item master (`tblInItem`)",
            "- `VendorId` - Links to vendor master (`tblApVendor`)",
            "",
            "### Date Fields",
            "- `InvoiceDate` - When the invoice was created",
            "- `DueDate` - When payment is expected",
            "- `ShipDate` - When goods were shipped",
            "- `OrderDate` - When order was placed",
            "- `PostDate` - When transaction was posted to GL",
            "",
            "### Amount Fields",
            "- `ExtPrice` - Extended price (quantity * unit price)",
            "- `UnitPrice` - Price per unit",
            "- `Cost` - Cost of goods (for margin calculations)",
            "- `Debit` / `Credit` - GL transaction amounts",
            "",
            "### Quantity Fields",
            "- `QtyOrdered` - Original quantity ordered",
            "- `QtyShipped` - Quantity actually shipped",
            "- `QtyInvoiced` - Quantity billed",
            "- `QtyOnHand` - Current inventory quantity",
            "",
            "## Table Relationships",
            "",
            "### Sales/AR Flow",
            "```",
            "tblSoHeader (Sales Order)",
            "    |-- tblSoDetail (Line Items)",
            "            |-- tblArInvoiceHeader (Invoice)",
            "                    |-- tblArInvoiceDetail (Invoice Lines)",
            "```",
            "",
            "### Customer Hierarchy",
            "```",
            "tblArCustomer",
            "    |-- Ship-To addresses (multiple)",
            "    |-- Bill-To address",
            "```",
            "",
            "### Inventory/Manufacturing",
            "```",
            "tblInItem (Items)",
            "    |-- tblMpHistoryTimeDtl (Labor)",
            "    |-- tblMpHistoryMatDtl (Materials)",
            "```",
            "",
            "## Data Quality Notes",
            "",
            "- **NULL values**: Many numeric fields may be NULL; treat as 0 for calculations",
            "- **Intercompany**: Transactions between PAS entities are flagged; often excluded from external reports",
            "- **Historical data**: Data is available from 2020 forward",
            "- **Period alignment**: Fiscal periods align with calendar months (Period 1 = January)",
            ""
        ]
        
        with open(output_file, 'w', encoding='utf-8') as f:
            f.write('\n'.join(content))
            
        return str(output_file)
