"""
Export Generator for RAG System

Generates PDF and Excel exports from query results.
"""

import logging
import os
import json
import uuid
from typing import Dict, Any, List, Optional
from datetime import datetime

logger = logging.getLogger(__name__)

# Create exports directory
EXPORTS_DIR = "exports"
os.makedirs(EXPORTS_DIR, exist_ok=True)


class ExportGenerator:
    """Generates PDF and Excel exports from data."""
    
    def __init__(self):
        self.exports_dir = EXPORTS_DIR
    
    def _generate_filename(self, prefix: str, extension: str) -> str:
        """Generate unique filename for export."""
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        unique_id = str(uuid.uuid4())[:8]
        return f"{prefix}_{timestamp}_{unique_id}.{extension}"
    
    def export_to_excel(
        self,
        data: List[Dict[str, Any]],
        columns: Optional[List[str]] = None,
        title: str = "Export",
        query: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Export data to Excel file.
        
        Args:
            data: List of data rows
            columns: Column headers (optional, inferred from data if not provided)
            title: Title for the export
            query: Original query (for metadata)
            
        Returns:
            Dict with success status and file path
        """
        try:
            import openpyxl
            from openpyxl.styles import Font, PatternFill, Alignment
        except ImportError:
            return {
                "success": False,
                "error": "openpyxl not installed",
                "file_path": None
            }
        
        try:
            # Create workbook
            wb = openpyxl.Workbook()
            ws = wb.active
            ws.title = "Data Export"
            
            # Add title
            ws.merge_cells('A1:F1')
            ws['A1'] = title
            ws['A1'].font = Font(size=14, bold=True)
            
            # Add metadata
            ws['A2'] = f"Generated: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}"
            ws['A2'].font = Font(size=10, italic=True)
            
            if query:
                ws['A3'] = f"Query: {query[:100]}..."
                ws['A3'].font = Font(size=10, italic=True)
            
            # Determine columns
            if not columns and data:
                columns = list(data[0].keys())
            
            if not columns:
                return {
                    "success": False,
                    "error": "No columns to export",
                    "file_path": None
                }
            
            # Add header row
            header_row = 5
            header_fill = PatternFill(start_color="366092", end_color="366092", fill_type="solid")
            header_font = Font(color="FFFFFF", bold=True)
            
            for col_idx, col_name in enumerate(columns, 1):
                cell = ws.cell(row=header_row, column=col_idx, value=col_name)
                cell.fill = header_fill
                cell.font = header_font
                cell.alignment = Alignment(horizontal="center")
            
            # Add data rows
            for row_idx, row in enumerate(data, header_row + 1):
                for col_idx, col_name in enumerate(columns, 1):
                    value = row.get(col_name, "")
                    # Handle different data types
                    if isinstance(value, (int, float)):
                        ws.cell(row=row_idx, column=col_idx, value=value)
                    else:
                        ws.cell(row=row_idx, column=col_idx, value=str(value))
            
            # Auto-adjust column widths
            for col_idx, col_name in enumerate(columns, 1):
                max_length = len(str(col_name))
                for row in data[:100]:  # Sample first 100 rows
                    value = row.get(col_name, "")
                    max_length = max(max_length, len(str(value)))
                
                ws.column_dimensions[openpyxl.utils.get_column_letter(col_idx)].width = min(max_length + 2, 50)
            
            # Save file
            filename = self._generate_filename("export", "xlsx")
            file_path = os.path.join(self.exports_dir, filename)
            wb.save(file_path)
            
            logger.info(f"Excel export saved: {file_path}")
            
            return {
                "success": True,
                "file_path": file_path,
                "filename": filename,
                "row_count": len(data),
                "column_count": len(columns)
            }
            
        except Exception as e:
            logger.error(f"Excel export failed: {e}")
            return {
                "success": False,
                "error": str(e),
                "file_path": None
            }
    
    def export_to_pdf(
        self,
        content: str,
        data: Optional[List[Dict[str, Any]]] = None,
        columns: Optional[List[str]] = None,
        title: str = "Report",
        query: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Export content/data to PDF file.
        
        Args:
            content: Text content for the report
            data: Optional table data
            columns: Column headers for table
            title: Report title
            query: Original query (for metadata)
            
        Returns:
            Dict with success status and file path
        """
        try:
            from reportlab.lib import colors
            from reportlab.lib.pagesizes import letter
            from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
            from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
            from reportlab.lib.units import inch
        except ImportError:
            # Fallback to simple text file if reportlab not available
            return self._export_to_text(content, data, columns, title, query)
        
        try:
            filename = self._generate_filename("report", "pdf")
            file_path = os.path.join(self.exports_dir, filename)
            
            doc = SimpleDocTemplate(file_path, pagesize=letter)
            styles = getSampleStyleSheet()
            elements = []
            
            # Add title
            title_style = ParagraphStyle(
                'CustomTitle',
                parent=styles['Heading1'],
                fontSize=18,
                spaceAfter=20
            )
            elements.append(Paragraph(title, title_style))
            
            # Add metadata
            meta_style = ParagraphStyle(
                'Meta',
                parent=styles['Normal'],
                fontSize=9,
                textColor=colors.gray
            )
            elements.append(Paragraph(
                f"Generated: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}",
                meta_style
            ))
            
            if query:
                elements.append(Paragraph(f"Query: {query[:100]}...", meta_style))
            
            elements.append(Spacer(1, 20))
            
            # Add content
            if content:
                # Split content into paragraphs
                for para in content.split('\n\n'):
                    if para.strip():
                        elements.append(Paragraph(para.strip(), styles['Normal']))
                        elements.append(Spacer(1, 10))
            
            # Add table if data provided
            if data and columns:
                elements.append(Spacer(1, 20))
                elements.append(Paragraph("Data Table", styles['Heading2']))
                elements.append(Spacer(1, 10))
                
                # Build table data
                table_data = [columns]  # Header row
                for row in data[:100]:  # Limit to 100 rows
                    row_values = [str(row.get(col, ""))[:50] for col in columns]  # Truncate long values
                    table_data.append(row_values)
                
                # Create table
                table = Table(table_data)
                table.setStyle(TableStyle([
                    ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#366092')),
                    ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
                    ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
                    ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                    ('FONTSIZE', (0, 0), (-1, 0), 10),
                    ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
                    ('BACKGROUND', (0, 1), (-1, -1), colors.white),
                    ('TEXTCOLOR', (0, 1), (-1, -1), colors.black),
                    ('FONTSIZE', (0, 1), (-1, -1), 9),
                    ('GRID', (0, 0), (-1, -1), 0.5, colors.gray),
                    ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
                ]))
                elements.append(table)
            
            # Build PDF
            doc.build(elements)
            
            logger.info(f"PDF export saved: {file_path}")
            
            return {
                "success": True,
                "file_path": file_path,
                "filename": filename
            }
            
        except Exception as e:
            logger.error(f"PDF export failed: {e}")
            return self._export_to_text(content, data, columns, title, query)
    
    def _export_to_text(
        self,
        content: str,
        data: Optional[List[Dict[str, Any]]] = None,
        columns: Optional[List[str]] = None,
        title: str = "Report",
        query: Optional[str] = None
    ) -> Dict[str, Any]:
        """Fallback text export."""
        try:
            filename = self._generate_filename("report", "txt")
            file_path = os.path.join(self.exports_dir, filename)
            
            with open(file_path, 'w') as f:
                f.write(f"{title}\n")
                f.write("=" * len(title) + "\n\n")
                f.write(f"Generated: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n")
                if query:
                    f.write(f"Query: {query}\n")
                f.write("\n" + "-" * 50 + "\n\n")
                
                if content:
                    f.write(content)
                    f.write("\n\n")
                
                if data and columns:
                    f.write("\nData:\n")
                    f.write(" | ".join(columns) + "\n")
                    f.write("-" * 50 + "\n")
                    for row in data[:100]:
                        row_values = [str(row.get(col, "")) for col in columns]
                        f.write(" | ".join(row_values) + "\n")
            
            return {
                "success": True,
                "file_path": file_path,
                "filename": filename,
                "format": "text"
            }
            
        except Exception as e:
            logger.error(f"Text export failed: {e}")
            return {
                "success": False,
                "error": str(e),
                "file_path": None
            }
    
    def get_export_url(self, file_path: str) -> str:
        """Generate URL for downloading export."""
        # In production, this would return a proper URL
        # For now, return the relative path
        return f"/api/exports/{os.path.basename(file_path)}"
