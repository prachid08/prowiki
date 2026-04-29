"""
Agent Orchestrator for RAG System

Transforms ProWiki from a simple RAG chatbot into an intelligent agent that
can orchestrate multiple tools to answer complex questions:
- Document Search (RAG)
- Database Queries (SQL Engine)  
- Cross-referencing (combine sources)
- Calculations (derived metrics)
- Chart Generation (visualizations)
- Budget Comparison (actuals vs budget)
- Anomaly Detection (outliers and significant changes)
- Export (PDF/Excel generation)
"""

import logging
from rag.orjson_compat import orjson
import re
from typing import Dict, Any, List, Optional, Generator
from datetime import date
import httpx

logger = logging.getLogger(__name__)


class AgentOrchestrator:
    """Orchestrates tool calls to answer complex questions."""
    
    # Tool definitions for the LLM
    TOOLS = [
        {
            "name": "search_documents",
            "description": "Search company documents, policies, procedures, SOPs, and internal documentation. Use for questions about company processes, policies, guidelines, or any document-based information.",
            "when_to_use": "User asks about policies, procedures, how-to guides, company documentation"
        },
        {
            "name": "query_database", 
            "description": "Query live financial data from database including sales, revenue, costs, profits, margins, customer data, and product data. Use for questions about actual numbers, trends, or performance metrics.",
            "when_to_use": "User asks for specific numbers, financial data, sales figures, comparisons over time"
        },
        {
            "name": "compare_sources",
            "description": "Compare information from both documents and database. Use when the user wants to verify actual performance against policies, budgets, or guidelines.",
            "when_to_use": "User asks to compare actual results to policies/budgets, or verify compliance"
        },
        {
            "name": "calculate",
            "description": "Perform calculations on data including YoY growth, percentages, averages, variances, and comparisons. Use after getting data from database for derived metrics.",
            "when_to_use": "User asks for growth rates, percentages, averages, ratios, or derived calculations"
        },
        {
            "name": "generate_chart",
            "description": "Create a chart visualization from data. Returns chart configuration for rendering trends, comparisons, or distributions.",
            "when_to_use": "User asks to visualize, chart, graph, plot, or show trends visually"
        },
        {
            "name": "compare_to_budget",
            "description": "Compare actual results against budget for variance analysis. Returns budget vs actual with variance dollars and percentages.",
            "when_to_use": "User mentions budget, variance, vs plan, tracking, forecast vs actual, over/under budget"
        },
        {
            "name": "detect_anomalies",
            "description": "Analyze data for unusual values, outliers, or significant changes. Uses statistical methods to flag items that deviate significantly from normal.",
            "when_to_use": "User asks about outliers, unusual, anomalies, what stands out, anything wrong, significant changes"
        },
        {
            "name": "export_to_excel",
            "description": "Generate an Excel spreadsheet from query results for download.",
            "when_to_use": "User says excel, spreadsheet, download data, export to xlsx"
        },
        {
            "name": "export_to_pdf",
            "description": "Generate a formatted PDF report from query results for download.",
            "when_to_use": "User says export, download, PDF, report, print"
        }
    ]
    
    def __init__(self):
        from .config import RAGConfig
        from .query_engine import QueryEngine
        from .sql_query_engine import SQLQueryEngine
        from .budget_processor import BudgetProcessor
        from .anomaly_detector import AnomalyDetector
        from .export_generator import ExportGenerator
        
        self.config = RAGConfig
        self.query_engine = QueryEngine()
        self.sql_engine = SQLQueryEngine()
        self.budget_processor = BudgetProcessor()
        self.anomaly_detector = AnomalyDetector()
        self.export_generator = ExportGenerator()
        self.last_query_result = None  # Store last result for export
        
        logger.info("AgentOrchestrator initialized with tools: " + 
                   ", ".join([t["name"] for t in self.TOOLS]))
    
    def _build_router_prompt(self, query: str, history: List[Dict[str, str]] = None) -> str:
        """Build a prompt that helps the LLM decide which tools to use."""
        current_date = date.today().strftime('%B %d, %Y')
        
        history_context = ""
        if history:
            history_context = "\n\nRECENT CONVERSATION:\n"
            for msg in history[-4:]:
                role = msg.get("role", "user").upper()
                content = msg.get("content", "")[:200]
                history_context += f"{role}: {content}\n"
        
        return f"""You are a routing agent for ProWiki. Today is {current_date}.

Your job is to analyze the user's question and decide which tool(s) to use.

AVAILABLE TOOLS:
1. search_documents - Search company documents, policies, SOPs, procedures
   Keywords: policy, procedure, SOP, how to, guide, process, standard, rule
   
2. query_database - Query live financial data (sales, revenue, costs, profits)
   Keywords: revenue, sales, profit, margin, cost, how much, total, monthly, YTD, budget, forecast
   
3. compare_sources - Compare documents against database data
   Keywords: compare, verify, compliance, actual vs, budget vs, target vs

4. calculate - Perform calculations (growth, percentages, averages, variance)
   Keywords: growth, percentage, %, average, ratio, variance, YoY, MoM, change

5. generate_chart - Create visual charts from data
   Keywords: chart, graph, plot, visualize, show me a, trend, display

RULES:
- Choose ONE primary tool based on the user's intent
- If asking about numbers/data -> query_database
- If asking about policies/procedures -> search_documents  
- If asking to compare/verify -> compare_sources
- If asking for calculations/growth/percentages -> calculate (will auto-fetch data first)
- If asking for visualization -> generate_chart (will auto-fetch data first)
- Consider conversation history for follow-up questions
{history_context}

USER QUESTION: {query}

Respond with ONLY a JSON object:
{{"tool": "tool_name", "reasoning": "one sentence explanation"}}"""

    def _route_query(self, query: str, history: List[Dict[str, str]] = None) -> Dict[str, Any]:
        """Use the LLM to decide which tool(s) to use."""
        # Quick keyword-based routing for obvious cases (faster)
        query_lower = query.lower()
        
        # Export queries (check first - high priority)
        export_excel_keywords = ['excel', 'spreadsheet', 'xlsx', 'download data', 'export data']
        if any(kw in query_lower for kw in export_excel_keywords):
            return {"tool": "export_to_excel", "reasoning": "Request to export data to Excel"}
        
        export_pdf_keywords = ['pdf', 'export', 'download report', 'print', 'generate report']
        if any(kw in query_lower for kw in export_pdf_keywords) and 'excel' not in query_lower:
            return {"tool": "export_to_pdf", "reasoning": "Request to export/download as PDF"}
        
        # Budget comparison queries
        budget_keywords = ['budget', 'variance', 'vs plan', 'vs budget', 'over budget', 
                          'under budget', 'tracking', 'forecast vs actual', 'budgeted']
        if any(kw in query_lower for kw in budget_keywords):
            return {"tool": "compare_to_budget", "reasoning": "Request for budget comparison"}
        
        # Anomaly detection queries
        anomaly_keywords = ['outlier', 'unusual', 'anomaly', 'anomalies', 'what stands out',
                           'anything wrong', 'abnormal', 'unexpected', 'significant change',
                           'flag', 'investigate', 'suspicious']
        if any(kw in query_lower for kw in anomaly_keywords):
            return {"tool": "detect_anomalies", "reasoning": "Request for anomaly detection"}
        
        # Chart/visualization queries (check first - high priority)
        chart_keywords = ['chart', 'graph', 'plot', 'visualize', 'visualization', 
                         'show me a trend', 'display trend', 'draw', 'diagram']
        if any(kw in query_lower for kw in chart_keywords):
            return {"tool": "generate_chart", "reasoning": "Request for data visualization"}
        
        # Calculation queries
        calc_keywords = ['growth', 'percentage', 'percent', '%', 'average', 'avg', 
                        'ratio', 'variance', 'yoy', 'mom', 'change from', 'increase', 
                        'decrease', 'difference between']
        if sum(1 for kw in calc_keywords if kw in query_lower) >= 1:
            # Check if it's a calculation request vs just mentioning a percentage
            calc_verbs = ['calculate', 'compute', 'what is the', 'what was the', 'how much']
            if any(v in query_lower for v in calc_verbs) or 'growth' in query_lower or 'yoy' in query_lower:
                return {"tool": "calculate", "reasoning": "Request for calculated metrics"}
        
        # Document-focused queries
        doc_keywords = ['policy', 'procedure', 'sop', 'standard', 'how do i', 'how to', 
                       'what is the process', 'where can i find', 'documentation', 'guide']
        if any(kw in query_lower for kw in doc_keywords):
            if not any(kw in query_lower for kw in ['sales', 'revenue', 'profit', 'cost', 'margin']):
                return {"tool": "search_documents", "reasoning": "Question about policies/procedures"}
        
        # Data-focused queries
        data_keywords = ['how much', 'total', 'revenue', 'sales', 'profit', 'margin', 'cost',
                        'budget', 'forecast', 'ytd', 'monthly', 'quarterly', 'trend']
        if sum(1 for kw in data_keywords if kw in query_lower) >= 2:
            return {"tool": "query_database", "reasoning": "Question about financial data"}
        
        # Comparison queries
        compare_keywords = ['compare', 'versus', 'vs', 'actual vs', 'budget vs', 'target vs',
                           'compliance', 'verify', 'check against']
        if any(kw in query_lower for kw in compare_keywords):
            return {"tool": "compare_sources", "reasoning": "Question comparing data to documents"}
        
        # For ambiguous cases, use LLM to decide
        try:
            prompt = self._build_router_prompt(query, history)
            response = httpx.post(
                f"{self.config.OLLAMA_BASE_URL}/api/generate",
                json={
                    "model": self.config.OLLAMA_MODEL,
                    "prompt": prompt,
                    "stream": False,
                    "options": {"temperature": 0.1}  # Low temp for deterministic routing
                },
                timeout=30.0
            )
            response.raise_for_status()
            result = response.json().get("response", "")
            
            # Parse JSON from response
            json_match = re.search(r'\{[^}]+\}', result)
            if json_match:
                routing = orjson.loads(json_match.group())
                return routing
        except Exception as e:
            logger.warning(f"LLM routing failed, using fallback: {e}")
        
        # Default to document search if no clear signal
        return {"tool": "search_documents", "reasoning": "Default: searching documents"}

    def _execute_calculate(self, query: str, data: Dict[str, Any] = None) -> Dict[str, Any]:
        """Execute calculation tool - first fetch data, then calculate."""
        # First, get the data we need
        sql_result = self.sql_engine.execute_data_query(query)
        
        if not sql_result.get("success"):
            return {
                "tool": "calculate",
                "success": False,
                "answer": "Could not retrieve data for calculation.",
                "sources": [],
                "data_query": True
            }
        
        # Build a calculation prompt
        current_date = date.today().strftime('%B %d, %Y')
        rows = sql_result.get("rows", [])
        columns = sql_result.get("columns", [])
        
        # Format data for the LLM
        data_preview = ""
        if rows and columns:
            data_preview = f"Columns: {', '.join(columns)}\n"
            for row in rows[:20]:  # Limit to 20 rows
                data_preview += f"{row}\n"
        
        calc_prompt = f"""You are a financial analyst assistant. Today is {current_date}.

USER QUESTION: {query}

DATA FROM DATABASE:
{data_preview}

Based on this data, perform the requested calculation(s). Show your work:
1. State what values you're using
2. Show the formula
3. Provide the result with appropriate formatting (%, $, etc.)

If calculating YoY growth: ((current - previous) / previous) * 100
If calculating percentages: (part / whole) * 100
If calculating averages: sum / count

Provide a clear, formatted response."""

        try:
            response = httpx.post(
                f"{self.config.OLLAMA_BASE_URL}/api/generate",
                json={
                    "model": self.config.OLLAMA_MODEL,
                    "prompt": calc_prompt,
                    "stream": False
                },
                timeout=60.0
            )
            response.raise_for_status()
            answer = response.json().get("response", "")
            
            return {
                "tool": "calculate",
                "success": True,
                "answer": answer,
                "sources": [],
                "data_query": True,
                "sql_result": sql_result
            }
        except Exception as e:
            logger.error(f"Calculation failed: {e}")
            return {
                "tool": "calculate",
                "success": False,
                "answer": f"Calculation error: {str(e)}",
                "sources": [],
                "data_query": True
            }

    def _execute_chart(self, query: str) -> Dict[str, Any]:
        """Execute chart generation tool - fetch data and create chart config."""
        # First, get the data we need
        sql_result = self.sql_engine.execute_data_query(query)
        
        if not sql_result.get("success"):
            return {
                "tool": "generate_chart",
                "success": False,
                "answer": "Could not retrieve data for chart.",
                "sources": [],
                "data_query": True
            }
        
        rows = sql_result.get("rows", [])
        columns = sql_result.get("columns", [])
        
        if not rows or not columns:
            return {
                "tool": "generate_chart",
                "success": False,
                "answer": "No data available to chart.",
                "sources": [],
                "data_query": True
            }
        
        # Determine chart type based on query and data
        query_lower = query.lower()
        chart_type = "bar"  # default
        
        if any(kw in query_lower for kw in ['trend', 'over time', 'monthly', 'yearly', 'timeline']):
            chart_type = "line"
        elif any(kw in query_lower for kw in ['distribution', 'breakdown', 'percentage', 'share', 'pie']):
            chart_type = "pie"
        elif any(kw in query_lower for kw in ['compare', 'top', 'ranking', 'bar']):
            chart_type = "bar"
        
        # Build chart data from SQL results
        chart_data = []
        for row in rows[:50]:  # Limit to 50 data points
            if isinstance(row, (list, tuple)):
                data_point = {}
                for i, col in enumerate(columns):
                    if i < len(row):
                        # Clean column name for chart key
                        clean_key = col.lower().replace(' ', '_')
                        value = row[i]
                        # Convert to number if possible
                        if isinstance(value, str):
                            try:
                                value = float(value.replace(',', '').replace('$', ''))
                            except:
                                pass
                        data_point[clean_key] = value
                chart_data.append(data_point)
        
        if not chart_data:
            return {
                "tool": "generate_chart",
                "success": False,
                "answer": "Could not format data for chart.",
                "sources": [],
                "data_query": True
            }
        
        # Determine x and y keys
        x_key = columns[0].lower().replace(' ', '_') if columns else "name"
        y_keys = [c.lower().replace(' ', '_') for c in columns[1:] if c] if len(columns) > 1 else ["value"]
        
        # Filter to only numeric y keys
        numeric_y_keys = []
        for key in y_keys:
            if chart_data and key in chart_data[0]:
                val = chart_data[0][key]
                if isinstance(val, (int, float)):
                    numeric_y_keys.append(key)
        
        if not numeric_y_keys:
            # Try to find any numeric column
            for key in chart_data[0].keys():
                if isinstance(chart_data[0][key], (int, float)):
                    numeric_y_keys.append(key)
                    break
        
        # Build chart config
        chart_config = {
            "type": chart_type,
            "title": f"Chart: {query[:50]}..." if len(query) > 50 else f"Chart: {query}",
            "data": chart_data,
            "xKey": x_key,
            "yKey": numeric_y_keys[0] if len(numeric_y_keys) == 1 else None,
            "yKeys": numeric_y_keys if len(numeric_y_keys) > 1 else None,
            "nameKey": x_key if chart_type == "pie" else None,
            "valueKey": numeric_y_keys[0] if chart_type == "pie" else None
        }
        
        # Generate a text summary too
        summary_prompt = f"""Briefly describe this data in 1-2 sentences:
Columns: {', '.join(columns)}
First few rows: {rows[:3]}"""

        try:
            response = httpx.post(
                f"{self.config.OLLAMA_BASE_URL}/api/generate",
                json={
                    "model": self.config.OLLAMA_MODEL,
                    "prompt": summary_prompt,
                    "stream": False,
                    "options": {"num_predict": 100}
                },
                timeout=30.0
            )
            response.raise_for_status()
            summary = response.json().get("response", "Here's the visualization of your data:")
        except:
            summary = "Here's the visualization of your data:"
        
        return {
            "tool": "generate_chart",
            "success": True,
            "answer": summary,
            "sources": [],
            "data_query": True,
            "sql_result": sql_result,
            "chart_config": chart_config
        }

    def _execute_budget_comparison(self, query: str) -> Dict[str, Any]:
        """Execute budget comparison tool - fetch actuals and compare to budget."""
        # First, get actual data
        sql_result = self.sql_engine.execute_data_query(query)
        
        if not sql_result.get("success"):
            return {
                "tool": "compare_to_budget",
                "success": False,
                "answer": "Could not retrieve actual data for budget comparison.",
                "sources": [],
                "data_query": True
            }
        
        rows = sql_result.get("rows", [])
        columns = sql_result.get("columns", [])
        
        # Convert rows to dicts for comparison
        actuals = []
        for row in rows:
            if isinstance(row, (list, tuple)):
                actual = {}
                for i, col in enumerate(columns):
                    if i < len(row):
                        actual[col.lower().replace(' ', '_')] = row[i]
                # Try to identify line item and amount
                if len(columns) >= 2:
                    actual["line_item"] = str(row[0]) if row[0] else ""
                    # Find first numeric value as amount
                    for val in row[1:]:
                        if isinstance(val, (int, float)):
                            actual["actual"] = val
                            break
                actuals.append(actual)
        
        # Compare to budget
        comparison = self.budget_processor.compare_to_budget(actuals)
        
        # Format response
        comparisons = comparison.get("comparisons", [])
        summary = comparison.get("summary", {})
        
        if not comparisons:
            return {
                "tool": "compare_to_budget",
                "success": True,
                "answer": "Could not find matching budget items for the requested data. Budget files may not contain matching line items.",
                "sources": [],
                "data_query": True,
                "sql_result": sql_result
            }
        
        # Build formatted response
        response_parts = ["**Budget vs Actual Comparison**\n"]
        
        # Summary
        response_parts.append(f"**Summary:** {summary.get('items_compared', 0)} items compared")
        response_parts.append(f"- Total Budget: ${summary.get('total_budget', 0):,.2f}")
        response_parts.append(f"- Total Actual: ${summary.get('total_actual', 0):,.2f}")
        response_parts.append(f"- Total Variance: ${summary.get('total_variance_dollars', 0):,.2f} ({summary.get('total_variance_percent', 0):.1f}%)")
        response_parts.append(f"- Favorable: {summary.get('favorable_count', 0)} | Unfavorable: {summary.get('unfavorable_count', 0)}\n")
        
        # Table of comparisons
        response_parts.append("| Line Item | Budget | Actual | Variance | Status |")
        response_parts.append("|-----------|--------|--------|----------|--------|")
        
        for comp in comparisons[:15]:  # Limit to 15 items
            status_emoji = "[OK]" if comp['status'] == 'favorable' else "[X]" if comp['status'] == 'unfavorable' else "[!]"
            response_parts.append(
                f"| {comp['line_item'][:30]} | ${comp['budget']:,.0f} | ${comp['actual']:,.0f} | "
                f"{comp['variance_percent']:+.1f}% | {status_emoji} {comp['status']} |"
            )
        
        return {
            "tool": "compare_to_budget",
            "success": True,
            "answer": "\n".join(response_parts),
            "sources": [],
            "data_query": True,
            "sql_result": sql_result,
            "budget_comparison": comparison
        }

    def _execute_anomaly_detection(self, query: str) -> Dict[str, Any]:
        """Execute anomaly detection tool - analyze data for outliers and significant changes."""
        # First, get the data
        sql_result = self.sql_engine.execute_data_query(query)
        
        if not sql_result.get("success"):
            return {
                "tool": "detect_anomalies",
                "success": False,
                "answer": "Could not retrieve data for anomaly detection.",
                "sources": [],
                "data_query": True
            }
        
        rows = sql_result.get("rows", [])
        columns = sql_result.get("columns", [])
        
        if not rows or len(rows) < 3:
            return {
                "tool": "detect_anomalies",
                "success": True,
                "answer": "Not enough data points for meaningful anomaly detection. Need at least 3 data points.",
                "sources": [],
                "data_query": True,
                "sql_result": sql_result
            }
        
        # Convert to dicts
        data = []
        for row in rows:
            if isinstance(row, (list, tuple)):
                item = {}
                for i, col in enumerate(columns):
                    if i < len(row):
                        item[col.lower().replace(' ', '_')] = row[i]
                data.append(item)
        
        # Find the first numeric column as value key and first text column as label
        value_key = None
        label_key = None
        period_key = None
        
        if data:
            for key, val in data[0].items():
                if isinstance(val, (int, float)) and value_key is None:
                    value_key = key
                elif isinstance(val, str):
                    if label_key is None:
                        label_key = key
                    elif 'month' in key or 'period' in key or 'date' in key or 'year' in key:
                        period_key = key
        
        if not value_key:
            return {
                "tool": "detect_anomalies",
                "success": True,
                "answer": "Could not identify numeric values for anomaly detection.",
                "sources": [],
                "data_query": True,
                "sql_result": sql_result
            }
        
        # Run analysis
        analysis = self.anomaly_detector.analyze_data(data, value_key, label_key, period_key)
        
        # Format response
        response_parts = ["**Anomaly Detection Results**\n"]
        
        # Statistics
        stats = analysis.get("statistics", {})
        response_parts.append(f"**Data Statistics:**")
        response_parts.append(f"- Count: {stats.get('count', 0)} | Mean: ${stats.get('mean', 0):,.2f} | Median: ${stats.get('median', 0):,.2f}")
        response_parts.append(f"- Range: ${stats.get('min', 0):,.2f} - ${stats.get('max', 0):,.2f}\n")
        
        # Outliers
        outliers = analysis.get("outliers", [])
        if outliers:
            response_parts.append(f"**Outliers Detected ({len(outliers)}):**")
            for o in outliers[:10]:
                severity_emoji = "[HIGH]" if o['severity'] == 'high' else "[MED]" if o['severity'] == 'medium' else "[LOW]"
                response_parts.append(
                    f"{severity_emoji} **{o['label']}**: ${o['value']:,.2f} ({o['explanation']})"
                )
        else:
            response_parts.append("[OK] **No significant outliers detected**")
        
        # Period changes
        period_changes = analysis.get("period_changes", [])
        if period_changes:
            response_parts.append(f"\n**Significant Period Changes ({len(period_changes)}):**")
            for pc in period_changes[:10]:
                direction_emoji = "[UP]" if pc['direction'] == 'increase' else "[DOWN]"
                label_str = f" ({pc['label']})" if 'label' in pc else ""
                response_parts.append(
                    f"{direction_emoji} {pc['previous_period']} -> {pc['current_period']}{label_str}: "
                    f"{pc['change_percent']:+.1f}% (${pc['change_dollars']:+,.0f})"
                )
        
        response_parts.append(f"\n**Summary:** {analysis.get('summary', 'Analysis complete.')}")
        
        return {
            "tool": "detect_anomalies",
            "success": True,
            "answer": "\n".join(response_parts),
            "sources": [],
            "data_query": True,
            "sql_result": sql_result,
            "anomaly_analysis": analysis
        }

    def _execute_export_excel(self, query: str) -> Dict[str, Any]:
        """Execute Excel export tool."""
        # Check if we have recent query results to export
        if self.last_query_result and self.last_query_result.get("sql_result"):
            sql_result = self.last_query_result["sql_result"]
        else:
            # Run a query to get data
            sql_result = self.sql_engine.execute_data_query(query)
        
        if not sql_result.get("success"):
            return {
                "tool": "export_to_excel",
                "success": False,
                "answer": "No data available to export. Please run a query first.",
                "sources": [],
                "data_query": True
            }
        
        rows = sql_result.get("rows", [])
        columns = sql_result.get("columns", [])
        
        # Convert to dicts
        data = []
        for row in rows:
            if isinstance(row, (list, tuple)):
                item = {}
                for i, col in enumerate(columns):
                    if i < len(row):
                        item[col] = row[i]
                data.append(item)
        
        # Export
        export_result = self.export_generator.export_to_excel(
            data=data,
            columns=columns,
            title="ProWiki Data Export",
            query=query
        )
        
        if export_result.get("success"):
            download_url = self.export_generator.get_export_url(export_result["file_path"])
            return {
                "tool": "export_to_excel",
                "success": True,
                "answer": f"[OK] **Excel Export Ready**\n\nExported {export_result.get('row_count', 0)} rows to spreadsheet.\n\n[DOWNLOAD] [Download: {export_result.get('filename')}]({download_url})",
                "sources": [],
                "data_query": True,
                "export_url": download_url,
                "export_file": export_result.get("filename")
            }
        else:
            return {
                "tool": "export_to_excel",
                "success": False,
                "answer": f"Export failed: {export_result.get('error', 'Unknown error')}",
                "sources": [],
                "data_query": True
            }

    def _execute_export_pdf(self, query: str) -> Dict[str, Any]:
        """Execute PDF export tool."""
        # Check if we have recent query results to export
        content = ""
        data = None
        columns = None
        
        if self.last_query_result:
            content = self.last_query_result.get("answer", "")
            if self.last_query_result.get("sql_result"):
                sql_result = self.last_query_result["sql_result"]
                rows = sql_result.get("rows", [])
                columns = sql_result.get("columns", [])
                
                # Convert to dicts
                data = []
                for row in rows:
                    if isinstance(row, (list, tuple)):
                        item = {}
                        for i, col in enumerate(columns):
                            if i < len(row):
                                item[col] = row[i]
                        data.append(item)
        
        if not content and not data:
            # Generate some data
            sql_result = self.sql_engine.execute_data_query(query)
            if sql_result.get("success"):
                content = self.sql_engine.generate_response(query, sql_result)
                rows = sql_result.get("rows", [])
                columns = sql_result.get("columns", [])
                data = []
                for row in rows:
                    if isinstance(row, (list, tuple)):
                        item = {}
                        for i, col in enumerate(columns):
                            if i < len(row):
                                item[col] = row[i]
                        data.append(item)
        
        if not content and not data:
            return {
                "tool": "export_to_pdf",
                "success": False,
                "answer": "No data available to export. Please run a query first.",
                "sources": [],
                "data_query": True
            }
        
        # Export
        export_result = self.export_generator.export_to_pdf(
            content=content,
            data=data,
            columns=columns,
            title="ProWiki Report",
            query=query
        )
        
        if export_result.get("success"):
            download_url = self.export_generator.get_export_url(export_result["file_path"])
            format_note = " (text format)" if export_result.get("format") == "text" else ""
            return {
                "tool": "export_to_pdf",
                "success": True,
                "answer": f"[OK] **Report Export Ready{format_note}**\n\n[DOWNLOAD] [Download: {export_result.get('filename')}]({download_url})",
                "sources": [],
                "data_query": True,
                "export_url": download_url,
                "export_file": export_result.get("filename")
            }
        else:
            return {
                "tool": "export_to_pdf",
                "success": False,
                "answer": f"Export failed: {export_result.get('error', 'Unknown error')}",
                "sources": [],
                "data_query": True
            }

    def _execute_tool(self, tool_name: str, query: str, history: List[Dict[str, str]] = None) -> Dict[str, Any]:
        """Execute a specific tool and return results."""
        if tool_name == "search_documents":
            result = self.query_engine.query(query, history)
            return {
                "tool": "search_documents",
                "success": True,
                "answer": result.get("answer", ""),
                "sources": result.get("sources", []),
                "data_query": False
            }
        
        elif tool_name == "query_database":
            # Use SQL engine
            sql_result = self.sql_engine.execute_data_query(query)
            response_text = self.sql_engine.generate_response(query, sql_result)
            return {
                "tool": "query_database",
                "success": sql_result.get("success", False),
                "answer": response_text,
                "sources": [],
                "data_query": True,
                "sql_result": sql_result if sql_result.get("success") else None
            }
        
        elif tool_name == "compare_sources":
            # Execute both tools and combine
            doc_result = self.query_engine.query(query, history)
            sql_result = self.sql_engine.execute_data_query(query)
            sql_response = self.sql_engine.generate_response(query, sql_result)
            
            # Combine the results
            combined_answer = self._combine_comparison_results(
                query, 
                doc_result.get("answer", ""),
                doc_result.get("sources", []),
                sql_response,
                sql_result
            )
            
            return {
                "tool": "compare_sources",
                "success": True,
                "answer": combined_answer,
                "sources": doc_result.get("sources", []),
                "data_query": True,
                "sql_result": sql_result if sql_result.get("success") else None
            }
        
        elif tool_name == "calculate":
            return self._execute_calculate(query)
        
        elif tool_name == "generate_chart":
            return self._execute_chart(query)
        
        elif tool_name == "compare_to_budget":
            return self._execute_budget_comparison(query)
        
        elif tool_name == "detect_anomalies":
            return self._execute_anomaly_detection(query)
        
        elif tool_name == "export_to_excel":
            return self._execute_export_excel(query)
        
        elif tool_name == "export_to_pdf":
            return self._execute_export_pdf(query)
        
        else:
            return {
                "tool": tool_name,
                "success": False,
                "answer": f"Unknown tool: {tool_name}",
                "sources": []
            }

    def _combine_comparison_results(
        self,
        query: str,
        doc_answer: str,
        doc_sources: List[Dict],
        sql_answer: str,
        sql_result: Dict
    ) -> str:
        """Combine document and database results for comparison queries."""
        # Use LLM to synthesize the comparison
        current_date = date.today().strftime('%B %d, %Y')
        
        synthesis_prompt = f"""You are analyzing company data. Today is {current_date}.

USER QUESTION: {query}

DOCUMENT INFORMATION:
{doc_answer}

DATABASE INFORMATION:
{sql_answer}

Provide a concise comparison that:
1. States what the documents/policies say
2. States what the actual data shows
3. Highlights any gaps or alignments
4. Provides a clear conclusion

Be brief and actionable."""

        try:
            response = httpx.post(
                f"{self.config.OLLAMA_BASE_URL}/api/generate",
                json={
                    "model": self.config.OLLAMA_MODEL,
                    "prompt": synthesis_prompt,
                    "stream": False
                },
                timeout=60.0
            )
            response.raise_for_status()
            return response.json().get("response", "")
        except Exception as e:
            logger.error(f"Synthesis failed: {e}")
            # Fallback: concatenate results
            return f"**From Documents:**\n{doc_answer}\n\n**From Database:**\n{sql_answer}"

    def process(
        self, 
        query: str, 
        history: List[Dict[str, str]] = None
    ) -> Dict[str, Any]:
        """Process a query using the agent orchestrator."""
        logger.info(f"Agent processing query: {query[:50]}...")
        
        # Step 1: Route the query
        routing = self._route_query(query, history)
        tool_name = routing.get("tool", "search_documents")
        reasoning = routing.get("reasoning", "")
        
        logger.info(f"Agent routed to '{tool_name}': {reasoning}")
        
        # Step 2: Execute the tool
        result = self._execute_tool(tool_name, query, history)
        
        # Add routing info to result
        result["tools_used"] = [tool_name]
        result["routing_reasoning"] = reasoning
        
        return result

    def process_stream(
        self, 
        query: str, 
        history: List[Dict[str, str]] = None
    ) -> Generator[Dict[str, Any], None, None]:
        """Process a query and stream the response."""
        logger.info(f"Agent streaming query: {query[:50]}...")
        
        # Step 1: Route the query
        routing = self._route_query(query, history)
        tool_name = routing.get("tool", "search_documents")
        reasoning = routing.get("reasoning", "")
        
        logger.info(f"Agent routed to '{tool_name}': {reasoning}")
        
        # Yield routing info first
        yield {
            "type": "routing",
            "tool": tool_name,
            "reasoning": reasoning
        }
        
        # Step 2: Execute based on tool
        if tool_name == "search_documents":
            # Stream from query engine
            for event in self.query_engine.query_stream(query, history):
                yield event
            
        elif tool_name == "query_database":
            # SQL queries are instant, wrap in stream format
            sql_result = self.sql_engine.execute_data_query(query)
            response_text = self.sql_engine.generate_response(query, sql_result)
            
            yield {
                "type": "sources",
                "sources": [],
                "data_query": True
            }
            
            yield {
                "type": "token",
                "content": response_text
            }
            
            yield {
                "type": "done",
                "model": "SQL Query Engine",
                "tools_used": [tool_name],
                "data_query": True,
                "sql_result": sql_result if sql_result.get("success") else None
            }
            
        elif tool_name == "compare_sources":
            # For comparison, we need both results first
            doc_result = self.query_engine.query(query, history)
            sql_result = self.sql_engine.execute_data_query(query)
            sql_response = self.sql_engine.generate_response(query, sql_result)
            
            # Yield sources from documents
            yield {
                "type": "sources",
                "sources": doc_result.get("sources", []),
                "data_query": True
            }
            
            # Combine and stream the response
            combined = self._combine_comparison_results(
                query,
                doc_result.get("answer", ""),
                doc_result.get("sources", []),
                sql_response,
                sql_result
            )
            
            # Stream the combined response
            yield {
                "type": "token",
                "content": combined
            }
            
            yield {
                "type": "done",
                "model": f"{self.config.OLLAMA_MODEL} + SQL",
                "tools_used": ["search_documents", "query_database"],
                "data_query": True
            }
        
        elif tool_name == "calculate":
            # Execute calculation tool
            calc_result = self._execute_calculate(query)
            
            yield {
                "type": "sources",
                "sources": [],
                "data_query": True
            }
            
            yield {
                "type": "token",
                "content": calc_result.get("answer", "Calculation completed.")
            }
            
            yield {
                "type": "done",
                "model": f"{self.config.OLLAMA_MODEL} + Calculator",
                "tools_used": ["query_database", "calculate"],
                "data_query": True,
                "sql_result": calc_result.get("sql_result")
            }
        
        elif tool_name == "generate_chart":
            # Execute chart generation tool
            chart_result = self._execute_chart(query)
            
            yield {
                "type": "sources",
                "sources": [],
                "data_query": True
            }
            
            yield {
                "type": "token",
                "content": chart_result.get("answer", "Here's your chart:")
            }
            
            yield {
                "type": "done",
                "model": f"{self.config.OLLAMA_MODEL} + Chart",
                "tools_used": ["query_database", "generate_chart"],
                "data_query": True,
                "sql_result": chart_result.get("sql_result"),
                "chart_config": chart_result.get("chart_config")
            }
        
        elif tool_name == "compare_to_budget":
            # Execute budget comparison tool
            budget_result = self._execute_budget_comparison(query)
            self.last_query_result = budget_result
            
            yield {
                "type": "sources",
                "sources": [],
                "data_query": True
            }
            
            yield {
                "type": "token",
                "content": budget_result.get("answer", "Budget comparison completed.")
            }
            
            yield {
                "type": "done",
                "model": f"{self.config.OLLAMA_MODEL} + Budget",
                "tools_used": ["query_database", "compare_to_budget"],
                "data_query": True,
                "sql_result": budget_result.get("sql_result")
            }
        
        elif tool_name == "detect_anomalies":
            # Execute anomaly detection tool
            anomaly_result = self._execute_anomaly_detection(query)
            self.last_query_result = anomaly_result
            
            yield {
                "type": "sources",
                "sources": [],
                "data_query": True
            }
            
            yield {
                "type": "token",
                "content": anomaly_result.get("answer", "Anomaly detection completed.")
            }
            
            yield {
                "type": "done",
                "model": f"{self.config.OLLAMA_MODEL} + Anomaly Detector",
                "tools_used": ["query_database", "detect_anomalies"],
                "data_query": True,
                "sql_result": anomaly_result.get("sql_result")
            }
        
        elif tool_name == "export_to_excel":
            # Execute Excel export tool
            export_result = self._execute_export_excel(query)
            
            yield {
                "type": "sources",
                "sources": [],
                "data_query": True
            }
            
            yield {
                "type": "token",
                "content": export_result.get("answer", "Export completed.")
            }
            
            yield {
                "type": "done",
                "model": "Export Engine",
                "tools_used": ["export_to_excel"],
                "data_query": True,
                "export_url": export_result.get("export_url"),
                "export_file": export_result.get("export_file")
            }
        
        elif tool_name == "export_to_pdf":
            # Execute PDF export tool
            export_result = self._execute_export_pdf(query)
            
            yield {
                "type": "sources",
                "sources": [],
                "data_query": True
            }
            
            yield {
                "type": "token",
                "content": export_result.get("answer", "Export completed.")
            }
            
            yield {
                "type": "done",
                "model": "Export Engine",
                "tools_used": ["export_to_pdf"],
                "data_query": True,
                "export_url": export_result.get("export_url"),
                "export_file": export_result.get("export_file")
            }
        
        else:
            yield {
                "type": "error",
                "error": f"Unknown tool: {tool_name}"
            }
