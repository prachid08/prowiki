"""
Budget Processor for RAG System

Loads budget data from Excel files and compares against actual results
to calculate variances and identify items over/under budget.
"""

import logging
import os
from typing import Dict, Any, List, Optional
from datetime import datetime

logger = logging.getLogger(__name__)


class BudgetProcessor:
    """Processes budget files and compares with actuals."""
    
    def __init__(self):
        self.budget_data = {}
        self.budget_files = [
            "public/data/2025_CHA_Budget.xlsx",
            "public/data/2025_PCH_Budget.xlsx"
        ]
        self._load_budgets()
    
    def _load_budgets(self):
        """Load budget data from Excel files."""
        try:
            import openpyxl
        except ImportError:
            logger.warning("openpyxl not installed, budget comparison limited")
            return
        
        for file_path in self.budget_files:
            if not os.path.exists(file_path):
                logger.warning(f"Budget file not found: {file_path}")
                continue
            
            try:
                wb = openpyxl.load_workbook(file_path, data_only=True)
                entity = "CHA" if "CHA" in file_path else "PCH"
                
                self.budget_data[entity] = {
                    "file": file_path,
                    "sheets": {},
                    "line_items": []
                }
                
                for sheet_name in wb.sheetnames:
                    ws = wb[sheet_name]
                    rows = []
                    headers = []
                    
                    for row_idx, row in enumerate(ws.iter_rows(values_only=True)):
                        if row_idx == 0:
                            headers = [str(c) if c else f"col_{i}" for i, c in enumerate(row)]
                        else:
                            if any(cell is not None for cell in row):
                                row_dict = {}
                                for i, cell in enumerate(row):
                                    if i < len(headers):
                                        row_dict[headers[i]] = cell
                                rows.append(row_dict)
                    
                    self.budget_data[entity]["sheets"][sheet_name] = {
                        "headers": headers,
                        "rows": rows
                    }
                    
                    # Extract line items for easier matching
                    for row in rows:
                        for key, value in row.items():
                            if isinstance(value, (int, float)) and value != 0:
                                line_item = row.get(headers[0], "Unknown") if headers else "Unknown"
                                self.budget_data[entity]["line_items"].append({
                                    "entity": entity,
                                    "sheet": sheet_name,
                                    "line_item": str(line_item),
                                    "period": key,
                                    "budget_amount": value
                                })
                
                logger.info(f"Loaded budget for {entity}: {len(self.budget_data[entity]['line_items'])} line items")
                
            except Exception as e:
                logger.error(f"Error loading budget file {file_path}: {e}")
    
    def get_budget_for_item(
        self, 
        line_item: str, 
        entity: Optional[str] = None,
        period: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        """Get budget amount for a specific line item."""
        results = []
        
        entities = [entity] if entity else self.budget_data.keys()
        
        for ent in entities:
            if ent not in self.budget_data:
                continue
            
            for item in self.budget_data[ent]["line_items"]:
                item_name = item["line_item"].lower()
                search_term = line_item.lower()
                
                if search_term in item_name or item_name in search_term:
                    if period is None or period.lower() in item["period"].lower():
                        results.append(item)
        
        return results
    
    def compare_to_budget(
        self, 
        actuals: List[Dict[str, Any]],
        variance_threshold: float = 0.10  # 10% threshold
    ) -> Dict[str, Any]:
        """
        Compare actual results against budget.
        
        Args:
            actuals: List of dicts with 'line_item', 'actual', and optionally 'entity', 'period'
            variance_threshold: Threshold for flagging significant variances
            
        Returns:
            Dict with comparison results and summary
        """
        comparisons = []
        total_budget = 0
        total_actual = 0
        favorable_count = 0
        unfavorable_count = 0
        
        for actual in actuals:
            line_item = actual.get("line_item", actual.get("description", ""))
            actual_amount = actual.get("actual", actual.get("amount", 0))
            entity = actual.get("entity")
            period = actual.get("period")
            
            if not line_item:
                continue
            
            # Find matching budget
            budget_items = self.get_budget_for_item(line_item, entity, period)
            
            if budget_items:
                # Use first match for now
                budget_item = budget_items[0]
                budget_amount = budget_item["budget_amount"]
                
                if isinstance(budget_amount, (int, float)) and budget_amount != 0:
                    variance_dollars = actual_amount - budget_amount
                    variance_percent = (variance_dollars / abs(budget_amount)) * 100
                    
                    # Determine if favorable (depends on item type)
                    is_revenue = any(kw in line_item.lower() for kw in ['revenue', 'sales', 'income'])
                    is_favorable = variance_dollars > 0 if is_revenue else variance_dollars < 0
                    
                    status = "favorable" if is_favorable else "unfavorable"
                    if abs(variance_percent) < variance_threshold * 100:
                        status = "on_track"
                    
                    if is_favorable:
                        favorable_count += 1
                    else:
                        unfavorable_count += 1
                    
                    total_budget += budget_amount
                    total_actual += actual_amount
                    
                    comparisons.append({
                        "line_item": line_item,
                        "entity": budget_item.get("entity", entity),
                        "period": budget_item.get("period", period),
                        "budget": budget_amount,
                        "actual": actual_amount,
                        "variance_dollars": round(variance_dollars, 2),
                        "variance_percent": round(variance_percent, 2),
                        "status": status,
                        "significant": abs(variance_percent) >= variance_threshold * 100
                    })
        
        # Calculate overall variance
        overall_variance_dollars = total_actual - total_budget if total_budget else 0
        overall_variance_percent = (overall_variance_dollars / total_budget * 100) if total_budget else 0
        
        return {
            "comparisons": comparisons,
            "summary": {
                "total_budget": round(total_budget, 2),
                "total_actual": round(total_actual, 2),
                "total_variance_dollars": round(overall_variance_dollars, 2),
                "total_variance_percent": round(overall_variance_percent, 2),
                "favorable_count": favorable_count,
                "unfavorable_count": unfavorable_count,
                "items_compared": len(comparisons)
            }
        }
    
    def get_items_over_budget(self, threshold_percent: float = 10.0) -> List[Dict[str, Any]]:
        """Get all items that are over budget by more than threshold."""
        # This would need actual data to compare - placeholder for now
        return []
    
    def get_budget_summary(self, entity: Optional[str] = None) -> Dict[str, Any]:
        """Get a summary of budget data available."""
        if entity and entity in self.budget_data:
            data = self.budget_data[entity]
            return {
                "entity": entity,
                "file": data["file"],
                "sheets": list(data["sheets"].keys()),
                "line_item_count": len(data["line_items"])
            }
        
        return {
            "entities": list(self.budget_data.keys()),
            "total_line_items": sum(len(d["line_items"]) for d in self.budget_data.values())
        }
