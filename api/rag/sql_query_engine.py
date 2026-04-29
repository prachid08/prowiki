"""
SQL Query Engine for RAG System

Handles:
- Detection of data queries vs document queries
- SQL generation from natural language
- Query validation and safety checks
- Query execution against SQL Server
- Response formatting
"""

import logging
import re
import json
from datetime import date, datetime
from typing import Dict, Any, List, Optional, Tuple
import urllib.parse

logger = logging.getLogger(__name__)


class SQLQueryEngine:
    """Handles text-to-SQL queries for financial data."""
    
    # Keywords that indicate a data query vs document query
    DATA_QUERY_KEYWORDS = {
        # Financial terms
        "revenue", "sales", "profit", "income", "expenses", "margin", "cost",
        "ebitda", "budget", "forecast", "financial", "results", "earnings",
        "gross", "net", "operating", "cogs",
        # Time terms
        "ytd", "year to date", "monthly", "quarterly", "period",
        "january", "february", "march", "april", "may", "june",
        "july", "august", "september", "october", "november", "december",
        # Entity terms
        "customer", "rep", "representative", "salesperson", "product", "item",
        "top", "bottom", "ranking", "best", "worst",
        # Aggregation terms  
        "total", "sum", "average", "by", "breakdown", "trend",
        # Question patterns
        "how much", "what were", "what was", "show me", "give me",
    }
    
    # Dangerous SQL patterns to block
    DANGEROUS_PATTERNS = [
        r'\bDROP\b', r'\bDELETE\b', r'\bTRUNCATE\b', r'\bUPDATE\b',
        r'\bINSERT\b', r'\bALTER\b', r'\bCREATE\b', r'\bEXEC\b',
        r'\bEXECUTE\b', r'\bGRANT\b', r'\bREVOKE\b', r'\bDENY\b',
        r'\bxp_', r'\bsp_', r'--', r';.*SELECT',  # SQL injection patterns
    ]
    
    def __init__(self):
        """Initialize the SQL Query Engine."""
        from .config import RAGConfig
        from .sql_templates import (
            QUERY_TEMPLATES, ALLOWED_TABLES, find_matching_template,
            extract_date_params, extract_company, format_currency, format_percentage
        )
        
        self.config = RAGConfig
        self.templates = QUERY_TEMPLATES
        self.allowed_tables = ALLOWED_TABLES
        self.find_template = find_matching_template
        self.extract_dates = extract_date_params
        self.extract_company = extract_company
        self.format_currency = format_currency
        self.format_percentage = format_percentage
        
        logger.info("SQLQueryEngine initialized")
    
    def detect_data_query(self, query: str) -> bool:
        """Detect if a query is asking for live database data vs documents."""
        query_lower = query.lower()
        
        # Check for data query keywords
        keyword_matches = sum(1 for kw in self.DATA_QUERY_KEYWORDS if kw in query_lower)
        
        # Require at least 2 keyword matches for confidence
        if keyword_matches >= 2:
            logger.info(f"Detected data query with {keyword_matches} keyword matches")
            return True
        
        # Check for specific numeric/data patterns
        if re.search(r'(how much|what were|what was|show me)\s+.*(sales|revenue|profit)', query_lower):
            return True
        
        # Check for date + financial combination
        year_match = re.search(r'\b20\d{2}\b', query)
        month_match = any(m in query_lower for m in [
            'january', 'february', 'march', 'april', 'may', 'june',
            'july', 'august', 'september', 'october', 'november', 'december'
        ])
        financial_match = any(f in query_lower for f in ['financial', 'revenue', 'sales', 'profit', 'results'])
        
        if (year_match or month_match) and financial_match:
            return True
        
        return False
    
    def validate_sql(self, sql: str) -> Tuple[bool, str]:
        """Validate SQL for safety. Returns (is_safe, error_message)."""
        sql_upper = sql.upper()
        
        # Must be a SELECT statement
        if not sql_upper.strip().startswith('SELECT'):
            return False, "Only SELECT queries are allowed"
        
        # Check for dangerous patterns
        for pattern in self.DANGEROUS_PATTERNS:
            if re.search(pattern, sql_upper):
                return False, f"Query contains forbidden pattern: {pattern}"
        
        # Must not have multiple statements
        if ';' in sql and sql.strip().rstrip(';').count(';') > 0:
            return False, "Multiple SQL statements not allowed"
        
        return True, ""
    
    def execute_template_query(
        self, 
        template_name: str, 
        template_info: Dict[str, Any],
        query: str
    ) -> Dict[str, Any]:
        """Execute a pre-defined template query."""
        from sqlalchemy import create_engine, text
        
        # Extract parameters from query
        params = self.extract_dates(query)
        companies = self.extract_company(query)
        
        # Add defaults
        defaults = template_info.get("defaults", {})
        for key, value in defaults.items():
            if key not in params:
                params[key] = value
        
        logger.info(f"Executing template '{template_name}' with params: {params}, companies: {companies}")
        
        # Build the SQL
        sql_template = template_info["template"].strip()
        
        # Execute against each company and combine results
        all_results = []
        
        for company in companies:
            try:
                engine = self._get_engine(company)
                with engine.connect() as conn:
                    result = conn.execute(text(sql_template), params)
                    rows = result.fetchall()
                    columns = result.keys()
                    
                    for row in rows:
                        row_dict = dict(zip(columns, row))
                        row_dict["_company"] = company
                        all_results.append(row_dict)
                        
            except Exception as e:
                logger.error(f"Error executing query on {company}: {e}")
                continue
        
        # Aggregate results based on template type
        aggregation_type = template_info.get("aggregation", "table")
        formatted_result = self._format_results(all_results, aggregation_type, companies)
        
        return {
            "success": True,
            "template_used": template_name,
            "params": params,
            "companies": companies,
            "row_count": len(all_results),
            "data": all_results,
            "formatted": formatted_result
        }
    
    def _get_engine(self, company: str):
        """Get SQLAlchemy engine for a company database."""
        from sqlalchemy import create_engine
        
        DB_USER = "PAS-ODBC"
        DB_PASS = "@f9kRb9)oyxpAs"
        DB_SERVER = "proactivesolutions.ppg.apteancloud.com,1433"
        
        quoted_params = urllib.parse.quote_plus(
            f"DRIVER={{ODBC Driver 17 for SQL Server}};"
            f"SERVER={DB_SERVER};"
            f"DATABASE={company};"
            f"UID={DB_USER};"
            f"PWD={DB_PASS};"
            f"MARS_Connection=yes;"
        )
        
        return create_engine(
            f"mssql+pyodbc:///?odbc_connect={quoted_params}",
            fast_executemany=True,
            pool_pre_ping=True,
            execution_options={"timeout": 30}
        )
    
    def _format_results(
        self, 
        results: List[Dict], 
        aggregation_type: str,
        companies: List[str]
    ) -> Dict[str, Any]:
        """Format query results based on aggregation type."""
        if not results:
            return {"type": "empty", "message": "No data found for the specified criteria"}
        
        company_label = "PAS" if set(companies) == {"PCH", "CHA"} else companies[0]
        
        if aggregation_type == "income_statement":
            # Aggregate by AcctType across companies
            # Map actual AcctType descriptions to codes
            ACCT_TYPE_MAP = {
                'Revenue': 'REV',
                'Cost of Goods Sold': 'COGS',
                'Expense': 'EXP',
                'Other Revenue': 'OREV',
                'Other Expenses': 'OEXP',
            }
            
            totals = {}
            for row in results:
                acct_type_desc = row.get("AcctType", "Unknown")
                acct_type = ACCT_TYPE_MAP.get(acct_type_desc, acct_type_desc)
                amount = float(row.get("Amount", 0) or 0)
                totals[acct_type] = totals.get(acct_type, 0) + amount
            
            logger.info(f"Income statement totals: {totals}")
            
            revenue = totals.get("REV", 0)
            cogs = totals.get("COGS", 0)
            expenses = totals.get("EXP", 0)
            other_rev = totals.get("OREV", 0)
            other_exp = totals.get("OEXP", 0)
            
            gross_profit = revenue - cogs
            operating_income = gross_profit - expenses
            net_income = operating_income + other_rev - other_exp
            
            margin = (gross_profit / revenue * 100) if revenue else 0
            
            return {
                "type": "income_statement",
                "company": company_label,
                "summary": {
                    "revenue": revenue,
                    "cogs": cogs,
                    "gross_profit": gross_profit,
                    "gross_margin_pct": margin,
                    "operating_expenses": expenses,
                    "operating_income": operating_income,
                    "other_income": other_rev,
                    "other_expenses": other_exp,
                    "net_income": net_income,
                },
                "formatted_text": f"""
**{company_label} Financial Summary**

| Metric | Amount |
|--------|--------|
| Revenue | {self.format_currency(revenue)} |
| COGS | {self.format_currency(cogs)} |
| **Gross Profit** | **{self.format_currency(gross_profit)}** ({self.format_percentage(margin)} margin) |
| Operating Expenses | {self.format_currency(expenses)} |
| **Operating Income** | **{self.format_currency(operating_income)}** |
| Other Income | {self.format_currency(other_rev)} |
| Other Expenses | {self.format_currency(other_exp)} |
| **Net Income** | **{self.format_currency(net_income)}** |
"""
            }
        
        elif aggregation_type == "balance_sheet":
            # Map actual AcctType descriptions to codes
            BS_ACCT_MAP = {
                'Assets': 'ASSET',
                'Liabilities': 'LIAB',
                'Equity': 'EQU',
            }
            
            totals = {}
            for row in results:
                acct_type_desc = row.get("AcctType", "Unknown")
                acct_type = BS_ACCT_MAP.get(acct_type_desc, acct_type_desc)
                balance = float(row.get("Balance", 0) or 0)
                totals[acct_type] = totals.get(acct_type, 0) + balance
            
            logger.info(f"Balance sheet totals: {totals}")
            
            assets = totals.get("ASSET", 0)
            liabilities = totals.get("LIAB", 0)
            equity = totals.get("EQU", 0)
            
            return {
                "type": "balance_sheet",
                "company": company_label,
                "summary": {
                    "total_assets": assets,
                    "total_liabilities": liabilities,
                    "total_equity": equity,
                },
                "formatted_text": f"""
**{company_label} Balance Sheet Summary**

| Category | Amount |
|----------|--------|
| Total Assets | {self.format_currency(assets)} |
| Total Liabilities | {self.format_currency(liabilities)} |
| Total Equity | {self.format_currency(equity)} |
"""
            }
        
        elif aggregation_type == "summary":
            # Single row summary
            if results:
                row = results[0] if len(companies) == 1 else self._aggregate_rows(results)
                return {
                    "type": "summary",
                    "company": company_label,
                    "data": row,
                    "formatted_text": self._format_summary_row(row, company_label)
                }
        
        elif aggregation_type == "trend":
            # Time series data - aggregate by period across companies
            period_totals = {}
            for row in results:
                key = (row.get("Year"), row.get("Month"))
                if key not in period_totals:
                    period_totals[key] = {"Year": key[0], "Month": key[1], "TotalSales": 0, "TotalCost": 0, "GrossProfit": 0}
                period_totals[key]["TotalSales"] += float(row.get("TotalSales", 0) or 0)
                period_totals[key]["TotalCost"] += float(row.get("TotalCost", 0) or 0)
                period_totals[key]["GrossProfit"] += float(row.get("GrossProfit", 0) or 0)
            
            trend_data = sorted(period_totals.values(), key=lambda x: (x["Year"], x["Month"]))
            
            return {
                "type": "trend",
                "company": company_label,
                "data": trend_data,
                "formatted_text": self._format_trend_table(trend_data, company_label)
            }
        
        else:  # "table" type
            # Aggregate table data across companies if needed
            if len(companies) > 1:
                results = self._aggregate_table_results(results)
            
            return {
                "type": "table",
                "company": company_label,
                "row_count": len(results),
                "columns": list(results[0].keys()) if results else [],
                "data": results[:100],  # Limit to 100 rows
                "formatted_text": self._format_table(results[:20], company_label)
            }
    
    def _aggregate_rows(self, rows: List[Dict]) -> Dict:
        """Aggregate numeric values across multiple rows."""
        if not rows:
            return {}
        
        result = {}
        for key in rows[0].keys():
            if key.startswith("_"):
                continue
            values = [r.get(key, 0) for r in rows]
            if all(isinstance(v, (int, float)) for v in values if v is not None):
                result[key] = sum(float(v or 0) for v in values)
            else:
                result[key] = values[0] if values else None
        return result
    
    def _aggregate_table_results(self, rows: List[Dict]) -> List[Dict]:
        """Aggregate table results by a common key (excluding _company)."""
        if not rows:
            return []
        
        # Find the likely grouping key (first non-numeric column)
        group_key = None
        for key in rows[0].keys():
            if key.startswith("_"):
                continue
            if not isinstance(rows[0].get(key), (int, float)):
                group_key = key
                break
        
        if not group_key:
            return rows
        
        # Group and aggregate
        groups = {}
        for row in rows:
            key_val = row.get(group_key)
            if key_val not in groups:
                groups[key_val] = {k: v for k, v in row.items() if not k.startswith("_")}
            else:
                for k, v in row.items():
                    if k.startswith("_") or k == group_key:
                        continue
                    if isinstance(v, (int, float)):
                        groups[key_val][k] = groups[key_val].get(k, 0) + (v or 0)
        
        return list(groups.values())
    
    def _format_summary_row(self, row: Dict, company: str) -> str:
        """Format a summary row as markdown."""
        lines = [f"**{company} Summary**\n"]
        for key, value in row.items():
            if key.startswith("_"):
                continue
            if isinstance(value, float):
                if "pct" in key.lower() or "margin" in key.lower() or "percent" in key.lower():
                    lines.append(f"- **{key}**: {self.format_percentage(value)}")
                else:
                    lines.append(f"- **{key}**: {self.format_currency(value)}")
            else:
                lines.append(f"- **{key}**: {value}")
        return "\n".join(lines)
    
    def _format_trend_table(self, data: List[Dict], company: str) -> str:
        """Format trend data as markdown table."""
        if not data:
            return "No trend data available"
        
        months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
        
        lines = [f"**{company} Monthly Sales Trend**\n"]
        lines.append("| Month | Sales | Cost | Gross Profit |")
        lines.append("|-------|-------|------|--------------|")
        
        for row in data:
            month_name = months[row.get("Month", 1) - 1]
            year = row.get("Year", "")
            sales = self.format_currency(row.get("TotalSales", 0))
            cost = self.format_currency(row.get("TotalCost", 0))
            profit = self.format_currency(row.get("GrossProfit", 0))
            lines.append(f"| {month_name} {year} | {sales} | {cost} | {profit} |")
        
        return "\n".join(lines)
    
    def _format_table(self, data: List[Dict], company: str) -> str:
        """Format table data as markdown."""
        if not data:
            return "No data available"
        
        # Filter out internal columns
        columns = [k for k in data[0].keys() if not k.startswith("_")]
        
        lines = [f"**{company} Data**\n"]
        
        # Header
        header = "| " + " | ".join(columns) + " |"
        separator = "|" + "|".join(["---" for _ in columns]) + "|"
        lines.append(header)
        lines.append(separator)
        
        # Rows
        for row in data[:20]:  # Limit display
            cells = []
            for col in columns:
                val = row.get(col, "")
                if isinstance(val, float):
                    if any(x in col.lower() for x in ["sales", "cost", "profit", "amount", "revenue", "price"]):
                        cells.append(self.format_currency(val))
                    elif any(x in col.lower() for x in ["pct", "margin", "percent"]):
                        cells.append(self.format_percentage(val))
                    else:
                        cells.append(f"{val:,.2f}")
                else:
                    cells.append(str(val) if val is not None else "")
            lines.append("| " + " | ".join(cells) + " |")
        
        if len(data) > 20:
            lines.append(f"\n*...and {len(data) - 20} more rows*")
        
        return "\n".join(lines)
    
    def execute_data_query(self, query: str) -> Dict[str, Any]:
        """Execute a data query and return formatted results."""
        logger.info(f"Executing data query: {query[:100]}...")
        
        # Try to find a matching template
        match = self.find_template(query)
        
        if match:
            template_name, template_info = match
            logger.info(f"Found matching template: {template_name}")
            
            try:
                result = self.execute_template_query(template_name, template_info, query)
                return result
            except Exception as e:
                logger.error(f"Error executing template query: {e}")
                return {
                    "success": False,
                    "error": str(e),
                    "message": "Failed to execute database query. Please try rephrasing your question."
                }
        else:
            # No template match - explain what we can answer
            return {
                "success": False,
                "error": "no_template_match",
                "message": """I can answer questions about your financial data, but I need a bit more context. 

Try asking about:
- **Income Statement**: "What were PAS financial results for November 2025?"
- **Sales by Customer**: "Show me top 10 customers by sales this year"
- **Sales by Rep**: "What are sales by rep for 2025?"
- **Product Sales**: "Top selling products in October 2025"
- **Monthly Trends**: "Show monthly sales trend for 2025"
- **Gross Margin**: "What's our gross margin for Q3 2025?"

Please rephrase your question or ask about one of these topics."""
            }
    
    def query_tool(self, question: str, period: str = None, company: str = None) -> Dict[str, Any]:
        """Tool-compatible wrapper for SQL queries."""
        # Build query context from parameters
        query = question
        if period:
            query += f" for {period}"
        if company:
            query += f" {company}"
        
        result = self.execute_data_query(query)
        
        return {
            "success": result.get("success", False),
            "data": result.get("data", []),
            "formatted": result.get("formatted", {}),
            "row_count": result.get("row_count", 0),
            "template_used": result.get("template_used"),
            "error": result.get("error") if not result.get("success") else None
        }
    
    def generate_response(self, query: str, result: Dict[str, Any]) -> str:
        """Generate a natural language response from query results."""
        if not result.get("success"):
            return result.get("message", "Unable to process the query.")
        
        formatted = result.get("formatted", {})
        
        if formatted.get("type") == "empty":
            return formatted.get("message", "No data found.")
        
        # Use the pre-formatted text
        response = formatted.get("formatted_text", "")
        
        # Add source indicator
        response += "\n\n*[DATA] Data from live database*"
        
        return response
