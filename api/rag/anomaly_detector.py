"""
Anomaly Detector for RAG System

Uses statistical methods to detect outliers and unusual values
in financial data, including z-score, IQR, and trend analysis.
"""

import logging
from typing import Dict, Any, List, Optional
from statistics import mean, stdev, median
from datetime import datetime

logger = logging.getLogger(__name__)


class AnomalyDetector:
    """Detects anomalies in financial data using statistical methods."""
    
    # Severity thresholds
    SEVERITY_LOW = 1.5    # 1.5 standard deviations
    SEVERITY_MEDIUM = 2.0  # 2 standard deviations
    SEVERITY_HIGH = 2.5    # 2.5 standard deviations
    
    def __init__(self):
        pass
    
    def _calculate_z_score(self, value: float, values: List[float]) -> float:
        """Calculate z-score for a value compared to a list of values."""
        if len(values) < 2:
            return 0.0
        
        try:
            avg = mean(values)
            std = stdev(values)
            
            if std == 0:
                return 0.0
            
            return (value - avg) / std
        except Exception:
            return 0.0
    
    def _calculate_iqr_bounds(self, values: List[float]) -> tuple:
        """Calculate IQR-based bounds for outlier detection."""
        if len(values) < 4:
            return min(values), max(values)
        
        sorted_values = sorted(values)
        n = len(sorted_values)
        
        q1_idx = n // 4
        q3_idx = (3 * n) // 4
        
        q1 = sorted_values[q1_idx]
        q3 = sorted_values[q3_idx]
        iqr = q3 - q1
        
        lower_bound = q1 - 1.5 * iqr
        upper_bound = q3 + 1.5 * iqr
        
        return lower_bound, upper_bound
    
    def _get_severity(self, z_score: float) -> str:
        """Determine severity based on z-score."""
        abs_z = abs(z_score)
        
        if abs_z >= self.SEVERITY_HIGH:
            return "high"
        elif abs_z >= self.SEVERITY_MEDIUM:
            return "medium"
        elif abs_z >= self.SEVERITY_LOW:
            return "low"
        else:
            return "none"
    
    def detect_outliers(
        self, 
        data: List[Dict[str, Any]],
        value_key: str,
        label_key: Optional[str] = None,
        method: str = "both"  # "zscore", "iqr", or "both"
    ) -> List[Dict[str, Any]]:
        """
        Detect outliers in a dataset.
        
        Args:
            data: List of data points (dicts)
            value_key: Key to use for numeric values
            label_key: Key to use for labels (optional)
            method: Detection method ("zscore", "iqr", or "both")
            
        Returns:
            List of anomalies with severity and explanation
        """
        if not data or len(data) < 3:
            return []
        
        # Extract numeric values
        values = []
        valid_data = []
        
        for item in data:
            value = item.get(value_key)
            if isinstance(value, (int, float)) and value is not None:
                values.append(float(value))
                valid_data.append(item)
        
        if len(values) < 3:
            return []
        
        anomalies = []
        avg = mean(values)
        lower_bound, upper_bound = self._calculate_iqr_bounds(values)
        
        for i, item in enumerate(valid_data):
            value = values[i]
            z_score = self._calculate_z_score(value, values)
            severity = self._get_severity(z_score)
            
            is_zscore_anomaly = severity != "none"
            is_iqr_anomaly = value < lower_bound or value > upper_bound
            
            is_anomaly = False
            if method == "zscore":
                is_anomaly = is_zscore_anomaly
            elif method == "iqr":
                is_anomaly = is_iqr_anomaly
            else:  # both
                is_anomaly = is_zscore_anomaly or is_iqr_anomaly
            
            if is_anomaly:
                label = item.get(label_key, f"Item {i}") if label_key else f"Item {i}"
                direction = "above" if value > avg else "below"
                percent_diff = ((value - avg) / avg * 100) if avg != 0 else 0
                
                anomalies.append({
                    "label": label,
                    "value": value,
                    "expected_range": f"{lower_bound:.2f} - {upper_bound:.2f}",
                    "average": round(avg, 2),
                    "z_score": round(z_score, 2),
                    "percent_from_average": round(percent_diff, 2),
                    "direction": direction,
                    "severity": severity if is_zscore_anomaly else "medium",
                    "explanation": f"{abs(percent_diff):.1f}% {direction} average ({avg:.2f})",
                    "detection_method": "z-score" if is_zscore_anomaly else "IQR"
                })
        
        # Sort by severity (high first)
        severity_order = {"high": 0, "medium": 1, "low": 2}
        anomalies.sort(key=lambda x: severity_order.get(x["severity"], 3))
        
        return anomalies
    
    def detect_period_changes(
        self,
        data: List[Dict[str, Any]],
        value_key: str,
        period_key: str,
        label_key: Optional[str] = None,
        threshold_percent: float = 20.0  # Flag changes > 20%
    ) -> List[Dict[str, Any]]:
        """
        Detect significant period-over-period changes.
        
        Args:
            data: List of data points sorted by period
            value_key: Key for numeric values
            period_key: Key for period identifier
            label_key: Key for item labels
            threshold_percent: Threshold for significant change
            
        Returns:
            List of significant changes
        """
        if len(data) < 2:
            return []
        
        changes = []
        
        # Group by label if provided
        if label_key:
            groups = {}
            for item in data:
                label = item.get(label_key, "Unknown")
                if label not in groups:
                    groups[label] = []
                groups[label].append(item)
            
            for label, items in groups.items():
                if len(items) < 2:
                    continue
                
                # Sort by period
                sorted_items = sorted(items, key=lambda x: str(x.get(period_key, "")))
                
                for i in range(1, len(sorted_items)):
                    prev = sorted_items[i - 1]
                    curr = sorted_items[i]
                    
                    prev_val = prev.get(value_key, 0)
                    curr_val = curr.get(value_key, 0)
                    
                    if isinstance(prev_val, (int, float)) and isinstance(curr_val, (int, float)):
                        if prev_val != 0:
                            change_pct = ((curr_val - prev_val) / abs(prev_val)) * 100
                            
                            if abs(change_pct) >= threshold_percent:
                                changes.append({
                                    "label": label,
                                    "previous_period": prev.get(period_key),
                                    "current_period": curr.get(period_key),
                                    "previous_value": prev_val,
                                    "current_value": curr_val,
                                    "change_dollars": round(curr_val - prev_val, 2),
                                    "change_percent": round(change_pct, 2),
                                    "direction": "increase" if change_pct > 0 else "decrease",
                                    "severity": "high" if abs(change_pct) >= 50 else "medium"
                                })
        else:
            # Compare sequential periods
            sorted_data = sorted(data, key=lambda x: str(x.get(period_key, "")))
            
            for i in range(1, len(sorted_data)):
                prev = sorted_data[i - 1]
                curr = sorted_data[i]
                
                prev_val = prev.get(value_key, 0)
                curr_val = curr.get(value_key, 0)
                
                if isinstance(prev_val, (int, float)) and isinstance(curr_val, (int, float)):
                    if prev_val != 0:
                        change_pct = ((curr_val - prev_val) / abs(prev_val)) * 100
                        
                        if abs(change_pct) >= threshold_percent:
                            changes.append({
                                "previous_period": prev.get(period_key),
                                "current_period": curr.get(period_key),
                                "previous_value": prev_val,
                                "current_value": curr_val,
                                "change_dollars": round(curr_val - prev_val, 2),
                                "change_percent": round(change_pct, 2),
                                "direction": "increase" if change_pct > 0 else "decrease",
                                "severity": "high" if abs(change_pct) >= 50 else "medium"
                            })
        
        # Sort by absolute change percent
        changes.sort(key=lambda x: abs(x["change_percent"]), reverse=True)
        
        return changes
    
    def analyze_data(
        self,
        data: List[Dict[str, Any]],
        value_key: str,
        label_key: Optional[str] = None,
        period_key: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Perform comprehensive anomaly analysis on data.
        
        Args:
            data: List of data points
            value_key: Key for numeric values
            label_key: Key for labels (optional)
            period_key: Key for periods (optional)
            
        Returns:
            Complete analysis results
        """
        # Extract numeric values for statistics
        values = []
        for item in data:
            value = item.get(value_key)
            if isinstance(value, (int, float)):
                values.append(float(value))
        
        if not values:
            return {
                "outliers": [],
                "period_changes": [],
                "statistics": {},
                "summary": "No numeric data to analyze"
            }
        
        # Calculate statistics
        stats = {
            "count": len(values),
            "mean": round(mean(values), 2),
            "median": round(median(values), 2),
            "min": round(min(values), 2),
            "max": round(max(values), 2),
            "range": round(max(values) - min(values), 2)
        }
        
        if len(values) >= 2:
            stats["std_dev"] = round(stdev(values), 2)
        
        # Detect outliers
        outliers = self.detect_outliers(data, value_key, label_key)
        
        # Detect period changes if period key provided
        period_changes = []
        if period_key:
            period_changes = self.detect_period_changes(
                data, value_key, period_key, label_key
            )
        
        # Generate summary
        summary_parts = []
        if outliers:
            high_count = sum(1 for o in outliers if o["severity"] == "high")
            if high_count:
                summary_parts.append(f"{high_count} high-severity outlier(s) detected")
            else:
                summary_parts.append(f"{len(outliers)} outlier(s) detected")
        
        if period_changes:
            summary_parts.append(f"{len(period_changes)} significant period change(s)")
        
        if not summary_parts:
            summary_parts.append("No significant anomalies detected")
        
        return {
            "outliers": outliers,
            "period_changes": period_changes,
            "statistics": stats,
            "summary": "; ".join(summary_parts)
        }
