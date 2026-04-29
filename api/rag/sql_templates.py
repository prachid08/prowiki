"""
SQL Templates for Common Financial Queries

Pre-defined safe query templates for common financial questions.
These templates ensure accuracy and security by using parameterized queries.
"""

from typing import Dict, Any, List
import re

# Query templates for common financial questions
QUERY_TEMPLATES = {
    "income_statement": {
        "description": "Get income statement summary for a period",
        "patterns": [
            r"(income|profit|loss|p&l|financial).*(statement|results?|summary)",
            r"(revenue|sales|expenses?|margin).*(\d{4})",
            r"how (much|did).*(make|earn|profit|revenue)",
        ],
        "template": """
            SELECT 
                t.[Desc] AS AcctType,
                SUM(j.DebitAmt - j.CreditAmt) AS Amount
            FROM tblGlJrnl j
            LEFT JOIN tblGlAcctHdr h ON j.AcctId = h.AcctId
            LEFT JOIN tblGlAcctType t ON h.AcctTypeId = t.AcctTypeId
            WHERE j.Year = :year 
                AND j.Period <= :period
                AND t.[Desc] IN ('Revenue', 'Cost of Goods Sold', 'Expense', 'Other Revenue', 'Other Expenses')
            GROUP BY t.[Desc]
            ORDER BY t.[Desc]
        """,
        "params": ["year", "period"],
        "aggregation": "income_statement"
    },
    
    "revenue_breakdown": {
        "description": "Get revenue breakdown by segment",
        "patterns": [
            r"revenue.*(by|breakdown|segment|type)",
            r"(sales|revenue).*breakdown",
        ],
        "template": """
            SELECT 
                h.Segment1 AS Segment,
                SUM(j.DebitAmt - j.CreditAmt) AS Revenue
            FROM tblGlJrnl j
            LEFT JOIN tblGlAcctHdr h ON j.AcctId = h.AcctId
            LEFT JOIN tblGlAcctType t ON h.AcctTypeId = t.AcctTypeId
            WHERE j.Year = :year 
                AND j.Period <= :period
                AND t.[Desc] = 'Revenue'
            GROUP BY h.Segment1
            ORDER BY Revenue DESC
        """,
        "params": ["year", "period"],
        "aggregation": "table"
    },
    
    "top_customers": {
        "description": "Get top customers by sales",
        "patterns": [
            r"top.*(customer|client|account)",
            r"(best|biggest|largest).*(customer|client)",
            r"customer.*ranking",
        ],
        "template": """
            SELECT TOP :limit
                h.CustID,
                h.CustName,
                SUM(d.Qty * d.UnitPrice) AS TotalSales,
                SUM(d.Qty) AS TotalQty,
                COUNT(DISTINCT h.SONo) AS OrderCount
            FROM tblArHistHeader h
            INNER JOIN tblArHistDetail d ON h.SONo = d.SONo AND h.Company = d.Company
            WHERE h.InvoiceDate >= :start_date
                AND h.InvoiceDate <= :end_date
            GROUP BY h.CustID, h.CustName
            ORDER BY TotalSales DESC
        """,
        "params": ["start_date", "end_date", "limit"],
        "defaults": {"limit": 10},
        "aggregation": "table"
    },
    
    "sales_by_rep": {
        "description": "Get sales by sales representative",
        "patterns": [
            r"sales.*(rep|representative|person)",
            r"(rep|representative).*(sales|performance|numbers)",
        ],
        "template": """
            SELECT 
                h.SalespersonID,
                h.SalespersonName,
                SUM(d.Qty * d.UnitPrice) AS TotalSales,
                SUM(d.Qty * d.UnitCost) AS TotalCost,
                SUM(d.Qty * d.UnitPrice) - SUM(d.Qty * d.UnitCost) AS GrossProfit,
                COUNT(DISTINCT h.SONo) AS OrderCount,
                COUNT(DISTINCT h.CustID) AS CustomerCount
            FROM tblArHistHeader h
            INNER JOIN tblArHistDetail d ON h.SONo = d.SONo AND h.Company = d.Company
            WHERE h.InvoiceDate >= :start_date
                AND h.InvoiceDate <= :end_date
            GROUP BY h.SalespersonID, h.SalespersonName
            ORDER BY TotalSales DESC
        """,
        "params": ["start_date", "end_date"],
        "aggregation": "table"
    },
    
    "monthly_sales_trend": {
        "description": "Get monthly sales trend",
        "patterns": [
            r"(monthly|month.by.month).*(sales|revenue|trend)",
            r"sales.*(trend|over.time|by.month)",
        ],
        "template": """
            SELECT 
                YEAR(h.InvoiceDate) AS Year,
                MONTH(h.InvoiceDate) AS Month,
                SUM(d.Qty * d.UnitPrice) AS TotalSales,
                SUM(d.Qty * d.UnitCost) AS TotalCost,
                SUM(d.Qty * d.UnitPrice) - SUM(d.Qty * d.UnitCost) AS GrossProfit
            FROM tblArHistHeader h
            INNER JOIN tblArHistDetail d ON h.SONo = d.SONo AND h.Company = d.Company
            WHERE h.InvoiceDate >= :start_date
                AND h.InvoiceDate <= :end_date
            GROUP BY YEAR(h.InvoiceDate), MONTH(h.InvoiceDate)
            ORDER BY Year, Month
        """,
        "params": ["start_date", "end_date"],
        "aggregation": "trend"
    },
    
    "product_sales": {
        "description": "Get sales by product",
        "patterns": [
            r"(product|item|sku).*(sales|revenue|performance)",
            r"(top|best).*(product|item|selling)",
            r"what.*(sell|sold|selling)",
        ],
        "template": """
            SELECT TOP :limit
                d.ItemID,
                d.ItemDesc,
                SUM(d.Qty) AS TotalQty,
                SUM(d.Qty * d.UnitPrice) AS TotalSales,
                SUM(d.Qty * d.UnitCost) AS TotalCost,
                SUM(d.Qty * d.UnitPrice) - SUM(d.Qty * d.UnitCost) AS GrossProfit
            FROM tblArHistHeader h
            INNER JOIN tblArHistDetail d ON h.SONo = d.SONo AND h.Company = d.Company
            WHERE h.InvoiceDate >= :start_date
                AND h.InvoiceDate <= :end_date
            GROUP BY d.ItemID, d.ItemDesc
            ORDER BY TotalSales DESC
        """,
        "params": ["start_date", "end_date", "limit"],
        "defaults": {"limit": 20},
        "aggregation": "table"
    },
    
    "gross_margin": {
        "description": "Get gross margin analysis",
        "patterns": [
            r"(gross|profit).*(margin|percentage)",
            r"margin.*(analysis|breakdown)",
            r"how.*(profitable|margin)",
        ],
        "template": """
            SELECT 
                SUM(d.Qty * d.UnitPrice) AS TotalSales,
                SUM(d.Qty * d.UnitCost) AS TotalCost,
                SUM(d.Qty * d.UnitPrice) - SUM(d.Qty * d.UnitCost) AS GrossProfit,
                CASE 
                    WHEN SUM(d.Qty * d.UnitPrice) > 0 
                    THEN (SUM(d.Qty * d.UnitPrice) - SUM(d.Qty * d.UnitCost)) / SUM(d.Qty * d.UnitPrice) * 100
                    ELSE 0 
                END AS GrossMarginPct
            FROM tblArHistHeader h
            INNER JOIN tblArHistDetail d ON h.SONo = d.SONo AND h.Company = d.Company
            WHERE h.InvoiceDate >= :start_date
                AND h.InvoiceDate <= :end_date
        """,
        "params": ["start_date", "end_date"],
        "aggregation": "summary"
    },
    
    "balance_sheet": {
        "description": "Get balance sheet summary",
        "patterns": [
            r"balance.*(sheet|position)",
            r"(asset|liabilit|equity).*(total|summary)",
            r"what.*(own|owe|worth)",
        ],
        "template": """
            SELECT 
                t.[Desc] AS AcctType,
                SUM(j.DebitAmt - j.CreditAmt) AS Balance
            FROM tblGlJrnl j
            LEFT JOIN tblGlAcctHdr h ON j.AcctId = h.AcctId
            LEFT JOIN tblGlAcctType t ON h.AcctTypeId = t.AcctTypeId
            WHERE j.Year = :year 
                AND j.Period <= :period
                AND t.[Desc] IN ('Assets', 'Liabilities', 'Equity')
            GROUP BY t.[Desc]
            ORDER BY t.[Desc]
        """,
        "params": ["year", "period"],
        "aggregation": "balance_sheet"
    },
    
    "ar_aging": {
        "description": "Get accounts receivable aging",
        "patterns": [
            r"(accounts?.receivable|ar).*(aging|outstanding)",
            r"who.*(owe|owes)",
            r"overdue.*(invoice|payment)",
        ],
        "template": """
            SELECT 
                CustID,
                CustName,
                SUM(CASE WHEN DATEDIFF(day, DueDate, GETDATE()) <= 0 THEN AmountDue ELSE 0 END) AS Current_,
                SUM(CASE WHEN DATEDIFF(day, DueDate, GETDATE()) BETWEEN 1 AND 30 THEN AmountDue ELSE 0 END) AS Days_1_30,
                SUM(CASE WHEN DATEDIFF(day, DueDate, GETDATE()) BETWEEN 31 AND 60 THEN AmountDue ELSE 0 END) AS Days_31_60,
                SUM(CASE WHEN DATEDIFF(day, DueDate, GETDATE()) BETWEEN 61 AND 90 THEN AmountDue ELSE 0 END) AS Days_61_90,
                SUM(CASE WHEN DATEDIFF(day, DueDate, GETDATE()) > 90 THEN AmountDue ELSE 0 END) AS Over_90,
                SUM(AmountDue) AS TotalDue
            FROM tblArOpenInvoice
            WHERE AmountDue > 0
            GROUP BY CustID, CustName
            HAVING SUM(AmountDue) > 0
            ORDER BY TotalDue DESC
        """,
        "params": [],
        "aggregation": "table"
    },
}

# Allowed tables for security (whitelist)
ALLOWED_TABLES = {
    "tblGlJrnl",           # General Ledger Journal
    "tblArHistHeader",     # AR History Header
    "tblArHistDetail",     # AR History Detail
    "tblArOpenInvoice",    # Open AR Invoices
    "tblApOpenInvoice",    # Open AP Invoices
    "tblInvMaster",        # Inventory Master
    "tblInvHistory",       # Inventory History
    "tblSoPendingHeader",  # Pending Sales Orders
    "tblSoPendingDetail",  # Pending Sales Order Details
}

# Column mappings for common fields
COLUMN_MAPPINGS = {
    "customer": ["CustID", "CustName", "CustomerID", "CustomerName"],
    "sales_rep": ["SalespersonID", "SalespersonName", "RepID", "RepName"],
    "product": ["ItemID", "ItemDesc", "ProductID", "ProductName"],
    "amount": ["Amount", "TotalSales", "Revenue", "Sales"],
    "date": ["InvoiceDate", "OrderDate", "TransDate", "Date"],
}

# Month name to number mapping
MONTH_MAP = {
    "january": 1, "february": 2, "march": 3, "april": 4,
    "may": 5, "june": 6, "july": 7, "august": 8,
    "september": 9, "october": 10, "november": 11, "december": 12,
    "jan": 1, "feb": 2, "mar": 3, "apr": 4,
    "jun": 6, "jul": 7, "aug": 8, "sep": 9,
    "oct": 10, "nov": 11, "dec": 12
}

# Company code mappings
COMPANY_MAP = {
    "pas": ["PCH", "CHA"],  # PAS = PCH + CHA combined
    "pch": ["PCH"],
    "cha": ["CHA"],
    "cle": ["CLE"],
    "tra": ["TRA"],
    "proactive": ["PCH", "CHA"],  # Alias for PAS
}


def find_matching_template(query: str) -> tuple[str, Dict[str, Any]] | None:
    """Find a matching template for the given query."""
    query_lower = query.lower()
    
    for template_name, template_info in QUERY_TEMPLATES.items():
        for pattern in template_info["patterns"]:
            if re.search(pattern, query_lower, re.IGNORECASE):
                return template_name, template_info
    
    return None


def extract_date_params(query: str) -> Dict[str, Any]:
    """Extract date parameters from query."""
    from datetime import date, datetime
    
    params = {}
    query_lower = query.lower()
    
    # Extract year
    year_match = re.search(r'\b(20\d{2})\b', query)
    if year_match:
        params["year"] = int(year_match.group(1))
    else:
        params["year"] = date.today().year
    
    # Extract month
    for month_name, month_num in MONTH_MAP.items():
        if month_name in query_lower:
            params["period"] = month_num
            break
    
    if "period" not in params:
        # Check for "ytd" or "year to date"
        if "ytd" in query_lower or "year to date" in query_lower:
            params["period"] = date.today().month
        else:
            params["period"] = date.today().month
    
    # Calculate start and end dates
    params["start_date"] = f"{params['year']}-01-01"
    params["end_date"] = f"{params['year']}-{params['period']:02d}-28"  # Safe end of month
    
    return params


def extract_company(query: str) -> List[str]:
    """Extract company code(s) from query."""
    query_lower = query.lower()
    
    for company_name, company_codes in COMPANY_MAP.items():
        if company_name in query_lower:
            return company_codes
    
    # Default to PAS (all companies)
    return ["PCH", "CHA"]


def format_currency(value: float) -> str:
    """Format a number as currency."""
    if value >= 1_000_000:
        return f"${value/1_000_000:.2f}M"
    elif value >= 1_000:
        return f"${value/1_000:.1f}K"
    else:
        return f"${value:.2f}"


def format_percentage(value: float) -> str:
    """Format a number as percentage."""
    return f"{value:.1f}%"
