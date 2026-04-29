import { parseCSV, formatCurrency, formatPercentage } from './formatters';
import { RepCustomerDetail } from './salesDataProcessor';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx-js-style';
// Map Location Export Interface
export interface MapLocationExport {
  city: string;
  state: string;
  custId: string;
  customerName: string;
  entity: string;
  postalCode: string;
  sales: number;
}

// State to region mapping for export
const STATE_TO_REGION_EXPORT: Record<string, string> = {
  CT: 'Northeast', ME: 'Northeast', MA: 'Northeast', NH: 'Northeast', 
  RI: 'Northeast', VT: 'Northeast', NJ: 'Northeast', NY: 'Northeast', PA: 'Northeast',
  IL: 'Midwest', IN: 'Midwest', MI: 'Midwest', OH: 'Midwest', WI: 'Midwest',
  IA: 'Midwest', KS: 'Midwest', MN: 'Midwest', MO: 'Midwest', NE: 'Midwest', 
  ND: 'Midwest', SD: 'Midwest',
  DE: 'South', FL: 'South', GA: 'South', MD: 'South', NC: 'South', SC: 'South',
  VA: 'South', WV: 'South', AL: 'South', KY: 'South', MS: 'South', TN: 'South',
  AR: 'South', LA: 'South', OK: 'South', TX: 'South', DC: 'South',
  AZ: 'West', CO: 'West', ID: 'West', MT: 'West', NV: 'West', NM: 'West',
  UT: 'West', WY: 'West', AK: 'West', CA: 'West', HI: 'West', OR: 'West', WA: 'West'
};

/**
 * Export map customer locations to CSV format
 */
// Target Marker Export Interface
export interface TargetMarkerExport {
  city: string;
  state: string;
  count: number;
  targets: Array<{ name: string; zip: string }>;
}

/**
 * Export all target data to CSV format
 */
export function exportAllTargetsToCSV(targetMarkers: TargetMarkerExport[]): void {
  // Flatten all targets with their locations, sorted alphabetically
  const allTargets = targetMarkers
    .flatMap(marker => 
      marker.targets.map(t => ({
        name: t.name,
        city: marker.city,
        state: marker.state,
        zip: t.zip
      }))
    )
    .sort((a, b) => a.name.localeCompare(b.name));

  const totalCount = allTargets.length;
  const locationCount = targetMarkers.length;

  // Metadata rows
  const metadataRows: string[][] = [
    ['Target Prospect List'],
    [`Total Targets: ${totalCount}`],
    [`Locations: ${locationCount}`],
    [`Generated: ${new Date().toLocaleDateString()}`],
    [],
  ];

  // Headers
  const headers = ['#', 'Target Name', 'City', 'State', 'ZIP Code'];

  // Data rows
  const dataRows = allTargets.map((target, index) => [
    (index + 1).toString(),
    target.name,
    target.city,
    target.state,
    target.zip
  ]);

  // Build CSV content
  const csvContent = [...metadataRows, headers, ...dataRows]
    .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n');

  // Create and download file
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `target_prospects_${new Date().toISOString().split('T')[0]}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
}

export function exportMapLocationsToCSV(
  data: MapLocationExport[],
  filters: { entity?: string; year?: number; period?: number; periodType?: string }
): void {
  // Metadata rows
  const metadataRows: string[][] = [
    ['Regional Sales Map - Customer Locations'],
    filters.entity ? [`Entity: ${filters.entity}`] : [],
    filters.year && filters.period ? [`Period: ${filters.periodType || 'Monthly'} ${filters.period}/${filters.year}`] : [],
    [`Generated: ${new Date().toLocaleDateString()}`],
    [`Total Records: ${data.length}`],
    [],
  ].filter(row => row.length > 0);

  // Headers
  const headers = ['City', 'State', 'Region', 'Customer ID', 'Customer Name', 'Entity', 'Postal Code', 'Sales'];

  // Data rows with region mapping
  const dataRows = data.map(row => [
    row.city,
    row.state,
    STATE_TO_REGION_EXPORT[row.state] || 'Unknown',
    row.custId,
    row.customerName,
    row.entity,
    row.postalCode,
    formatCurrency(row.sales)
  ]);

  // Build CSV content
  const csvContent = [...metadataRows, headers, ...dataRows]
    .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n');

  // Create and download file
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `map_customer_locations_${filters.entity || 'ALL'}_${filters.year || ''}_${filters.period || ''}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
}

export interface CompanyData2 {
  csv: string;
  title: string;
}

// Pie Chart Export Interface
export interface PieChartData {
  name: string;
  value: number;
  color: string;
}

/**
 * Export journal entries to CSV format
 */
export function exportJournalEntriesToCSV(
  entries: Array<{
    CompId?: string;
    EntryDate: string;
    PostRun: string;
    Reference: string;
    JEDescription: string;
    SourceCode: string;
    AcctId: string;
    AcctName: string;
    AcctType: string;
    DebitAmt: number;
    CreditAmt: number;
    Amount: number;
  }>,
  filters: {
    company: string;
    year: number;
    period: number;
    description: string;
    acctId?: string;
    acctType?: string;
  }
): void {
  // Calculate totals
  const totalDebits = entries.reduce((sum, e) => sum + (e.DebitAmt || 0), 0);
  const totalCredits = entries.reduce((sum, e) => sum + (e.CreditAmt || 0), 0);
  const netAmount = totalDebits - totalCredits;

  // Create CSV content with metadata
  let csvContent = `Journal Entry Details - ${filters.description}\n`;
  csvContent += `Company: ${filters.company}\n`;
  csvContent += `Year: ${filters.year}\n`;
  csvContent += `Period: ${filters.period}\n`;
  if (filters.acctId) csvContent += `Account ID: ${filters.acctId}\n`;
  if (filters.acctType) csvContent += `Account Type: ${filters.acctType}\n`;
  csvContent += `Generated: ${new Date().toLocaleString()}\n`;
  csvContent += `Total Transactions: ${entries.length}\n\n`;

  // Add column headers
  csvContent += 'Database,Entry Date,Post Run,Reference,Description,Source Code,Account ID,Account Name,Account Type,Debit Amount,Credit Amount,Net Amount\n';

  // Add data rows
  entries.forEach(entry => {
    const row = [
      entry.CompId || '',
      new Date(entry.EntryDate).toLocaleDateString(),
      entry.PostRun || '',
      `"${entry.Reference || ''}"`,
      `"${entry.JEDescription || ''}"`,
      entry.SourceCode || '',
      entry.AcctId || '',
      `"${entry.AcctName || ''}"`,
      `"${entry.AcctType || ''}"`,
      entry.DebitAmt !== 0 ? entry.DebitAmt.toFixed(2) : '',
      entry.CreditAmt !== 0 ? entry.CreditAmt.toFixed(2) : '',
      entry.Amount.toFixed(2)
    ];
    csvContent += row.join(',') + '\n';
  });

  // Add totals row
  csvContent += `\nTotals:,,,,,,,,,"${totalDebits.toFixed(2)}","${totalCredits.toFixed(2)}","${netAmount.toFixed(2)}"\n`;

  // Download the file
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  const filename = `journal_entries_${filters.company}_${filters.year}_P${filters.period}_${filters.description.replace(/[^a-z0-9]/gi, '_')}_${new Date().toISOString().split('T')[0]}.csv`;
  
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// Pie Chart CSV Export
export const exportPieChartToCSV = (
  data: PieChartData[], 
  title: string, 
  metadata?: { year?: number; period?: number; total?: number }
) => {
  try {
    // Calculate total and percentages
    const total = data.reduce((sum, item) => sum + item.value, 0);
    
    // Metadata rows
    const metadataRows = [
      [title],
      metadata?.total ? [`Total: ${formatCurrency(metadata.total)}`] : [`Total: ${formatCurrency(total)}`],
      metadata?.year && metadata?.period ? [`Period: ${metadata.period}/${metadata.year}`] : [],
      [`Generated: ${new Date().toLocaleDateString()}`],
      [], // Empty row
    ].filter(row => row.length > 0);

    // Header row
    const headers = ['Name', 'Value', 'Percentage'];
    
    // Data rows
    const dataRows = data.map(item => [
      item.name,
      formatCurrency(item.value),
      formatPercentage(total > 0 ? (item.value / total) * 100 : 0)
    ]);

    // Combine all rows
    const csvData = [...metadataRows, headers, ...dataRows];
    
    // Convert to CSV string
    const csvContent = csvData.map(row => 
      row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')
    ).join('\n');
    
    // Create and download file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    // Generate filename
    const sanitizedTitle = title.replace(/[^a-z0-9]/gi, '_');
    const filename = metadata?.year && metadata?.period 
      ? `${sanitizedTitle}_${metadata.year}_${metadata.period}.csv`
      : `${sanitizedTitle}.csv`;
    
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Error generating pie chart CSV:', error);
    throw new Error('Failed to generate CSV file. Please try again.');
  }
};

// Cell style definitions for xlsx-js-style
const createCellStyle = (type: 'title' | 'header' | 'sectionHeader' | 'subtotal' | 'margin' | 'pct' | 'normal') => {
  const baseStyle = {
    font: { name: 'Calibri', sz: 11 },
    alignment: { vertical: 'center' }
  };
  
  switch (type) {
    case 'title':
      return {
        font: { name: 'Calibri', sz: 14, bold: true },
        alignment: { vertical: 'center' }
      };
    case 'header':
      return {
        font: { name: 'Calibri', sz: 11, bold: true },
        alignment: { vertical: 'center' },
        border: { bottom: { style: 'thick', color: { rgb: '000000' } } }
      };
    case 'sectionHeader':
      return {
        font: { name: 'Calibri', sz: 11, bold: true },
        alignment: { vertical: 'center' },
        border: { top: { style: 'thick', color: { rgb: '000000' } } }
      };
    case 'subtotal':
      return {
        font: { name: 'Calibri', sz: 11, bold: true },
        alignment: { vertical: 'center' },
        border: { bottom: { style: 'thin', color: { rgb: '000000' } } }
      };
    case 'margin':
      return {
        font: { name: 'Calibri', sz: 11, bold: true },
        alignment: { vertical: 'center' },
        border: { 
          top: { style: 'thick', color: { rgb: '000000' } },
          bottom: { style: 'thick', color: { rgb: '000000' } }
        }
      };
    case 'pct':
      return {
        font: { name: 'Calibri', sz: 11, italic: true },
        alignment: { vertical: 'center' }
      };
    case 'normal':
    default:
      return {
        ...baseStyle,
        border: { bottom: { style: 'thin', color: { rgb: 'CCCCCC' } } }
      };
  }
};

// XLSX export function with full styling - borders, bold, italic text
export const exportToXLSX = (data: CompanyData2, company: string, year: string, month: string, statementType: string = 'P&L Summary', costCenter?: string, costCenterName?: string) => {
  try {
    const parsedData = parseCSV(data.csv);
    
    // Build styled output rows (each cell is an object with value and style)
    const outputRows: any[][] = [];
    
    // Add title row with bold styling
    const titleStyle = createCellStyle('title');
    const isTTMPL = statementType === 'TTM P&L';
    const isTTMPLSummary = statementType === 'TTM P&L Summary';
    const isBSSummaryStyled = statementType === 'BS Summary Styled';
    const excelTitle = isTTMPL 
      ? 'Income Statement - TTM Detail' 
      : isTTMPLSummary 
        ? 'Income Statement - TTM Summary'
        : isBSSummaryStyled
          ? 'Balance Sheet - TTM Detail'
          : `${company} - ${statementType}`;
    outputRows.push([{ v: excelTitle, s: titleStyle }]);
    
    // Add company subtitle for TTM P&L, TTM P&L Summary, and BS Summary Styled reports
    if (isTTMPL || isTTMPLSummary || isBSSummaryStyled) {
      const companyNames: Record<string, string> = {
        'PAS': 'ProActive Solutions USA',
        'CHA': 'ProChaska',
        'PCH': 'ProChemicals',
        'PCS': 'ProCleaning Solutions USA',
        'CLE': 'ProCleaning Solutions USA',
        'TRA': 'ProTransport'
      };
      const fullCompanyName = companyNames[company] || company;
      // Only show cost center suffix for P&L reports
      const costCenterSuffix = !isBSSummaryStyled && costCenter && costCenter !== 'All' && costCenterName 
        ? ` - ${costCenterName}` 
        : '';
      outputRows.push([{ v: `${fullCompanyName}${costCenterSuffix}`, s: { font: { sz: 12 }, alignment: { vertical: 'center' } } }]);
    }
    
    // Add metadata rows
    outputRows.push([{ v: `Year: ${year} | Month: ${month}`, s: { font: { sz: 10 } } }]);
    outputRows.push([{ v: `Generated: ${new Date().toLocaleDateString()}`, s: { font: { sz: 10 } } }]);
    outputRows.push([]); // Empty separator row
    
    // Get headers (first row of CSV)
    const headers = parsedData[0] || [];
    
    // Style headers with bold and thick bottom border
    const headerStyle = createCellStyle('header');
    const styledHeaders = headers.map((h) => {
      const clean = (h || '').replace(/^\[(HEADER|SUBHEADER|SUBTOTAL|TOTAL|MARGIN|PCT)\]/, '').trim();
      return { v: clean, s: headerStyle };
    });
    outputRows.push(styledHeaders);
    
    // Process data rows with appropriate styling
    for (let i = 1; i < parsedData.length; i++) {
      const row = parsedData[i];
      const firstCol = (row[0] || '').trim();
      
      // Detect row type from marker (including SUM_ prefixed markers for TTM Summary and SUBHEADER for P&L Detail TTM)
      const isHeader = firstCol.startsWith('[HEADER]') || firstCol.startsWith('[SUM_HEADER]');
      const isSubheader = firstCol.startsWith('[SUBHEADER]');
      const isSubtotal = firstCol.startsWith('[SUBTOTAL]') || firstCol.startsWith('[SUM_SUBTOTAL]');
      const isTotal = firstCol.startsWith('[TOTAL]') || firstCol.startsWith('[SUM_TOTAL]');
      const isMargin = firstCol.startsWith('[MARGIN]');
      const isPct = firstCol.startsWith('[PCT]');
      
      // Determine cell style based on row type
      let cellStyle: any;
      if (isHeader) {
        cellStyle = createCellStyle('sectionHeader');
      } else if (isSubheader) {
        cellStyle = createCellStyle('normal'); // Subheaders use normal styling
      } else if (isSubtotal || isTotal) {
        cellStyle = createCellStyle('subtotal');
      } else if (isMargin) {
        cellStyle = createCellStyle('margin');
      } else if (isPct) {
        cellStyle = createCellStyle('pct');
      } else {
        cellStyle = createCellStyle('normal');
      }
      
      // Build styled row
      const styledRow = row.map((cell, colIndex) => {
        const cellStr = (cell || '').trim();
        
        let displayValue: string | number = cellStr;
        
        if (colIndex === 0) {
          // First column - strip marker (including SUM_ prefixed markers for TTM Summary and SUBHEADER for P&L Detail TTM)
          displayValue = cellStr.replace(/^\[(HEADER|SUBHEADER|SUBTOTAL|TOTAL|MARGIN|PCT|SUM_HEADER|SUM_SUBTOTAL|SUM_TOTAL)\]/, '').trim();
        } else if (colIndex === 1 && headers.length > 3) {
          // Description column - keep as text
          displayValue = cellStr;
        } else if (colIndex >= 2 || (colIndex === 1 && headers.length <= 3)) {
          // Numeric columns
          if (!cellStr || cellStr === '0' || cellStr === '$0.00' || cellStr === '-') {
            displayValue = '';
          } else if (isPct) {
            // Keep percentage as formatted string
            displayValue = cellStr;
          } else {
            // Parse as number
            let cleanValue = cellStr
              .replace(/[$,]/g, '')
              .replace(/^\(/, '-')
              .replace(/\)$/, '');
            
            const numValue = parseFloat(cleanValue);
            if (!isNaN(numValue)) {
              displayValue = numValue;
            }
          }
        }
        
        // Determine if this is a numeric column (monetary data columns)
        const isNumericColumn = colIndex >= 2 || (colIndex === 1 && headers.length <= 3);
        const isNumericValue = typeof displayValue === 'number';
        
        // Build effective style - clone to avoid mutating shared style object
        const effectiveStyle: any = { ...cellStyle };
        
        // Right-align numeric columns
        if (isNumericColumn) {
          effectiveStyle.alignment = { 
            ...(effectiveStyle.alignment || {}), 
            horizontal: 'right', 
            vertical: 'center' 
          };
        }
        
        // Add number format for numeric values
        if (isNumericValue) {
          effectiveStyle.numFmt = '#,##0.00_);(#,##0.00)';
        }
        
        // Create cell object with explicit type
        const cellObj: any = { 
          v: displayValue, 
          t: isNumericValue ? 'n' : 's',
          s: effectiveStyle 
        };
        
        return cellObj;
      });
      
      outputRows.push(styledRow);
    }
    
    // Create worksheet from styled array
    const ws = XLSX.utils.aoa_to_sheet(outputRows);
    
    // Get range for column widths
    const range = XLSX.utils.decode_range(ws['!ref'] || 'A1');
    
      // Set column widths - optimized for actual content
      const colWidths: { wch: number }[] = [];
      for (let C = range.s.c; C <= range.e.c; ++C) {
        if (C === 0) {
          colWidths.push({ wch: 10 }); // Account ID column
        } else if (C === 1 && headers.length > 3) {
          colWidths.push({ wch: 32 }); // Description column
        } else {
          colWidths.push({ wch: 14 }); // Data columns
        }
      }
    ws['!cols'] = colWidths;
    
    // Create workbook and add worksheet
    const wb = XLSX.utils.book_new();
    const sheetName = statementType.replace(/[\/\\*?\[\]:]/g, '_').substring(0, 31);
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
    
    // Generate filename
    const typeAbbr = statementType === 'P&L Summary' ? 'PL_Summary' : 
                     statementType === 'P&L Detail' ? 'PL_Detail' :
                     statementType === 'P&L Detail TTM' ? 'PL_Detail_TTM' :
                     statementType === 'TTM P&L' ? 'TTM_PL' :
                     statementType === 'TTM P&L Summary' ? 'TTM_PL_Summary' :
                     statementType === 'BS Summary' ? 'BS_Summary' :
                     statementType === 'BS Summary Styled' ? 'BS_Summary_Styled' :
                     statementType === 'BS Detail' ? 'BS_Detail' :
                     statementType === 'BS Detail TTM' ? 'BS_Detail_TTM' :
                     statementType === 'Trial Balance' ? 'Trial_Balance' :
                     statementType === 'Budget' ? 'Budget' :
                     statementType === 'Budget vs Actual' ? 'Budget_vs_Actual' :
                     statementType === 'Cost Center' ? 'Cost_Center' : 'Statement';
    
    // Write to file and trigger download
    XLSX.writeFile(wb, `${company}_${typeAbbr}_${year}_${month}.xlsx`);
  } catch (error) {
    console.error('Error generating XLSX:', error);
    throw new Error('Failed to generate Excel file. Please try again.');
  }
};

// Keep CSV export for backwards compatibility
export const exportToCSV = (data: CompanyData2, company: string, year: string, month: string, statementType: string = 'P&L Summary') => {
  // Redirect to XLSX export
  exportToXLSX(data, company, year, month, statementType);
};

/**
 * Generate a PDF file directly using jsPDF library
 * This function creates an actual PDF file and triggers automatic download
 */
export const generatePDFFile = async (
  data: CompanyData2,
  company: string,
  year: string,
  month: string,
  statementType: string = 'P&L Summary'
): Promise<void> => {
  const parsedData = parseCSV(data.csv);
  
  // First row is headers, rest are data rows
  const headers = parsedData[0] || [];
  const rawRows = parsedData.slice(1);
  
  // Detect report type based on headers and structure
  const columnCount = headers.length;
  const hasAccountId = headers[0] === 'Account ID';
  const isPLDetail = (headers[0] === 'Account' || headers[0] === 'ACCOUNT') && columnCount === 6;
  const isBSDetail = statementType === 'BS Detail' && hasAccountId && columnCount === 3;
  const isCostCenter = statementType === 'Cost Center' && headers[0] === 'ACCOUNT';
  
  // Row type detection functions (mirroring printToPDF logic)
  const detectBSDetailRowType = (row: string[]): string => {
    if (!isBSDetail) return 'normal';
    
    // Check for class headers - BS Detail has 3 columns with class name in column 1
    if (row.length >= 3) {
      const accountId = (row[0] || '').trim();
      const accountName = (row[1] || '').trim();
      const balance = (row[2] || '').trim();
      
      if (!accountId && !balance && accountName) {
        if (accountName === 'ASSETS' || accountName === 'LIABILITIES' || accountName === 'EQUITY') {
          return 'class-header';
        }
      }
    }
    
    const accountId = (row[0] || '').trim();
    const accountName = (row[1] || '').trim();
    const balance = (row[2] || '').trim();
    
    if (!accountId && !accountName && !balance) {
      return 'blank-row';
    }
    
    if (!accountId && accountName && !balance) {
      const cleanName = accountName.trim();
      if (!cleanName.startsWith('Total')) {
        return 'type-header';
      }
    }
    
    if (!accountId && accountName) {
      const cleanName = accountName.trim();
      if (cleanName.startsWith('Total ') || 
          cleanName === 'TOTAL EQUITY' || 
          cleanName.includes('Total Assets') ||
          cleanName.includes('Total Liabilities')) {
        return 'total-row';
      }
    }
    
    if (accountId) {
      return 'account-line';
    }
    
    return 'normal';
  };
  
  const detectPLDetailRowType = (row: string[]): string => {
    if (row.length < 4) return 'normal';
    
    const accountName = (row[0] || '').trim();
    // Check ALL value columns for P&L Detail (6 columns: Account, CM, CM%, YTD, YTD%, Prior)
    const col1 = (row[1] || '').trim(); // Current Month
    const col2 = (row[2] || '').trim(); // Current Month %
    const col3 = (row[3] || '').trim(); // YTD Current
    const col4 = (row[4] || '').trim(); // YTD Current %
    const col5 = (row[5] || '').trim(); // YTD Prior
    
    // Check if ALL columns are empty (blank row)
    if (!accountName && !col1 && !col2 && !col3 && !col4 && !col5) {
      return 'blank-row';
    }
    
    // Cost center header detection
    if (accountName.startsWith('Cost Center:') && !col1 && !col2 && !col3) {
      return 'cost-center-header';
    }
    
    // Helper to check if value is zero or empty
    const isZeroOrEmpty = (val: string) => {
      if (!val || val.trim() === '' || val === '%') return true;
      const numValue = parseFloat(val.replace(/[$,()%]/g, ''));
      return !isNaN(numValue) && numValue === 0;
    };
    
    // Check if ALL value columns are zero/empty
    const allValuesEmpty = isZeroOrEmpty(col1) && isZeroOrEmpty(col2) && 
                          isZeroOrEmpty(col3) && isZeroOrEmpty(col4) && 
                          isZeroOrEmpty(col5);
    
    if (accountName && allValuesEmpty) {
      const trimmedName = accountName.trim();
      
      // Class header (all caps, no indentation)
      if (trimmedName === trimmedName.toUpperCase() && 
          !row[0].startsWith('  ') && 
          !trimmedName.startsWith('Total ')) {
        return 'class-header';
      }
      
      // Special lines (totals, calculated values)
      const isSpecialLine = trimmedName.startsWith('Total ') || 
                           trimmedName === 'Gross Margin' || 
                           trimmedName === 'EBIT' || 
                           trimmedName === 'Net Income' ||
                           trimmedName.includes('Gross Margin %');
      
      if (isSpecialLine) {
        return 'normal';
      }
      
      // Section headers have 2-space indentation AND all values empty
      const has2SpaceIndent = row[0].startsWith('  ') && !row[0].startsWith('    ');
      
      if (has2SpaceIndent) {
        return 'section-header';
      }
    }
    
    if (accountName === 'Gross Margin' || 
        accountName === 'EBIT' || 
        accountName === 'Net Income' ||
        accountName === 'INCOME FROM OPERATIONS' ||
        accountName === 'INCOME BEFORE TAX' ||
        accountName.includes('Gross Margin %')) {
      return 'grand-total';
    }
    
    if (accountName.startsWith('Total ')) {
      return 'type-total';
    }
    
    return 'account-line';
  };
  
  const detectPLSummaryRowType = (row: string[]): string => {
    const accountName = (row[0] || '').trim();
    
    // Check if all value columns are empty (blank separator row)
    const allValuesEmpty = row.slice(1).every(cell => !cell || cell.trim() === '');
    if (!accountName && allValuesEmpty) {
      return 'separator';
    }
    
    // Total rows
    if (accountName.startsWith('Total ')) {
      return 'total-row';
    }
    
    // Calculated/margin rows
    const marginKeywords = ['Gross Margin', 'EBIT', 'Income Before Tax', 'Net Income', 'Profit Margin'];
    if (marginKeywords.some(keyword => accountName.includes(keyword))) {
      return 'margin-row';
    }
    
    return 'detail-row';
  };
  
  const detectPLDetailTTMRowType = (row: string[]): string => {
    const accountName = (row[1] || '').trim(); // Column 1 is Account Description
    
    // Check if all value columns are empty (blank separator row)
    const allValuesEmpty = row.slice(2).every(cell => !cell || cell.trim() === '');
    if (!accountName && allValuesEmpty) {
      return 'separator';
    }
    
    // Total rows
    if (accountName.startsWith('Total ')) {
      return 'total-row';
    }
    
    // Calculated/margin rows
    const marginKeywords = ['Gross Margin', 'EBIT', 'Income Before Tax', 'Net Income', 'Profit Margin'];
    if (marginKeywords.some(keyword => accountName.includes(keyword))) {
      return 'margin-row';
    }
    
    return 'detail-row';
  };
  
  // Classify rows
  const isPLSummary = statementType === 'P&L Summary';
  const classifiedRows = rawRows.map(row => {
    let rowType = 'normal';
    
    if (isPLDetail || isCostCenter) {
      rowType = detectPLDetailRowType(row);
    } else if (isBSDetail) {
      rowType = detectBSDetailRowType(row);
    } else if (isPLSummary) {
      rowType = detectPLSummaryRowType(row);
    }
    
    return { data: row, type: rowType };
  });
  
  // Apply formatting to cell values with indentation handling
  const formattedRows = classifiedRows.map(({ data: row, type: rowType }) => {
    // Get row description to check for percentage rows
    const rowDescription = (row[0] || '').trim().toLowerCase();
    const isPercentageRow = rowDescription.includes('gross margin') ||
                            rowDescription.includes('profit margin') ||
                            rowDescription.includes('ros %') ||
                            rowDescription.endsWith('%');
    
    return row.map((cellValue, i) => {
      const header = headers[i] || '';
      
      // For first column in P&L Detail, preserve and enhance indentation
      if (i === 0 && (isPLDetail || isCostCenter)) {
        // Count leading spaces
        const leadingSpaces = cellValue.match(/^\s*/)?.[0].length || 0;
        const trimmedValue = cellValue.trim();
        
        // Apply indentation based on row type
        if (rowType === 'class-header') {
          return trimmedValue; // No indent for class headers
        } else if (rowType === 'section-header' || rowType === 'type-header') {
          return '  ---------- ' + trimmedValue + ' ----------'; // Small indent with dashes
        } else if (rowType === 'type-total') {
          return '    ' + trimmedValue; // Medium indent
        } else if (rowType === 'grand-total') {
          return '    ' + trimmedValue; // Medium indent
        } else if (rowType === 'account-line') {
          return '      ' + trimmedValue; // Large indent
        }
        
        // Preserve original indentation for other types
        return '  '.repeat(Math.floor(leadingSpaces / 2)) + trimmedValue;
      }
      
      // For BS Detail - clear Account ID column for total rows
      if (i === 0 && isBSDetail && rowType === 'total-row') {
        return '';
      }
      
      // For BS Detail account name column
      if (i === 1 && isBSDetail && rowType !== 'class-header') {
        const trimmedValue = cellValue.trim();
        if (rowType === 'type-header') {
          return '---------- ' + trimmedValue + ' ----------';
        } else if (rowType === 'total-row') {
          return '    ' + trimmedValue; // Show total text indented in account name column
        } else if (rowType === 'account-line') {
          return '  ' + trimmedValue;
        }
      }
      
      // Skip formatting for empty cells
      if (!cellValue || cellValue.trim() === '') {
        return cellValue;
      }
      
      // Try to parse as number
      const numValue = parseFloat(cellValue.toString().replace(/[$,()]/g, ''));
      
      // Skip if not a valid number
      if (isNaN(numValue)) {
        return cellValue;
      }
      
      // Apply percentage formatting for percentage rows (detected by row description)
      if (isPercentageRow && i > 0) {
        return formatPercentage(numValue);
      }
      
      // Apply percentage formatting for percentage columns
      if (header.includes('%') || header.toLowerCase().includes('margin %') || header.toLowerCase().includes('sales %')) {
        return formatPercentage(numValue);
      }
      
      // Apply currency formatting for numeric columns (but NOT for Account ID column)
      if (i !== 0 && (
          header.includes('Amount') || header.includes('Balance') || 
          header.includes('Sales') || header.includes('YTD') || 
          header.includes('MTD') || header.includes('Period') ||
          header.includes('Revenue') || header.includes('Cost') ||
          header.includes('Expense') || header.includes('Income') ||
          header.includes('Assets') || header.includes('Liabilities') ||
          header.includes('Equity') || header.includes('Debits') || 
          header.includes('Credits') || /\d{4}/.test(header) ||
          /(January|February|March|April|May|June|July|August|September|October|November|December)/i.test(header))) {
        return formatCurrency(numValue);
      }
      
      return cellValue;
    });
  });


  // Initialize PDF in landscape mode for financial statements
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });
  
  // Add header
  pdf.setFontSize(16);
  pdf.text(`${company} - ${statementType}`, 14, 15);
  pdf.setFontSize(10);
  pdf.text(`Year: ${year} | Month: ${month}`, 14, 22);
  pdf.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 27);
  
  // Determine which columns should be right-aligned (numeric columns)
  const columnStyles: { [key: number]: any } = {};
  headers.forEach((header, i) => {
    // Skip first column (Account names)
    if (i === 0) return;
    
    // Right-align columns that contain currency/numbers
    const hasNumericKeyword = header.includes('Amount') || header.includes('Balance') || 
        header.includes('Margin') || header.includes('YTD') ||
        header.includes('MTD') || header.includes('Period') ||
        header.includes('Debits') || header.includes('Credits');
    
    // Check if header contains year (2024, 2025, etc.) or month names
    const hasYearPattern = /\d{4}/.test(header);
    const hasMonthName = /(January|February|March|April|May|June|July|August|September|October|November|December)/i.test(header);
    
    // Check if first row has numeric content in this column
    const hasNumericContent = rawRows[0]?.[i] && !isNaN(parseFloat(rawRows[0][i].replace(/[$,()]/g, '')));
    
    if (hasNumericKeyword || hasYearPattern || hasMonthName || hasNumericContent) {
      columnStyles[i] = { halign: 'right' };
    }
  });
  
  // Generate table using autoTable with sophisticated styling
  autoTable(pdf, {
    head: [headers], // Always show headers
    body: formattedRows,
    startY: 35,
    theme: 'plain',
    tableLineWidth: 0,
    styles: {
      fontSize: 7,
      cellPadding: { top: 1, right: 3, bottom: 1, left: 3 },
      lineWidth: 0,  // No grid lines - matching printToPDF format
      lineColor: [255, 255, 255],  // White (invisible) for any default lines
    },
    bodyStyles: {},
    headStyles: {
      fillColor: [255, 255, 255],
      textColor: [0, 0, 0],
      fontStyle: 'bold',
      halign: 'center',
      fontSize: 8,
      cellPadding: { top: 3, right: 3, bottom: 3, left: 3 },
      lineWidth: 0,  // No header border
      lineColor: [255, 255, 255],
    },
    columnStyles: isBSDetail ? {
      0: { cellWidth: 30, halign: 'left' },   // Account ID - narrower
      1: { cellWidth: 70, halign: 'left' },   // Account Name - more compact
      2: { cellWidth: 35, halign: 'right' }   // Balance - narrower, right-aligned
    } : columnStyles,
    margin: { left: 10, right: 10 },
    didParseCell: (data) => {
      if (data.section === 'body') {
        const rowIndex = data.row.index;
        const rowType = classifiedRows[rowIndex]?.type;
        const colIndex = data.column.index;
        
        // Apply row-type specific styling
        if (rowType === 'class-header') {
          data.cell.styles.fontStyle = 'bold';
          data.cell.styles.fontSize = 11;
          data.cell.styles.cellPadding = { top: 4, right: 3, bottom: 2, left: 0 };
          
          // Make class header span all columns
          if (colIndex === 0) {
            data.cell.colSpan = headers.length;
          } else {
            // Hide other cells in the row
            data.cell.styles.fillColor = [255, 255, 255];
            data.cell.styles.textColor = [255, 255, 255];
          }
        } else if (rowType === 'section-header' || rowType === 'type-header') {
          data.cell.styles.fontSize = 9;
          data.cell.styles.cellPadding = { top: 2, right: 3, bottom: 2, left: 3 };
        } else if (rowType === 'cost-center-header') {
          data.cell.styles.fontStyle = 'bold';
          data.cell.styles.fontSize = 10;
          data.cell.styles.cellPadding = { top: 4, right: 3, bottom: 2, left: 0 };
          
          if (colIndex === 0) {
            data.cell.colSpan = headers.length;
          }
        } else if (rowType === 'type-total') {
          data.cell.styles.cellPadding = { top: 2, right: 3, bottom: 1, left: 3 };
        } else if (rowType === 'grand-total') {
          data.cell.styles.fontStyle = 'bold';
          data.cell.styles.cellPadding = { top: 4, right: 3, bottom: 2, left: 3 };
        } else if (rowType === 'total-row') {
          data.cell.styles.fontStyle = 'bold';
          data.cell.styles.cellPadding = { top: 2, right: 3, bottom: 1, left: 3 };
        } else if (rowType === 'blank-row') {
          data.cell.styles.cellPadding = { top: 0.5, right: 0, bottom: 0.5, left: 0 };
          data.cell.styles.fontSize = 1; // Minimal font for blank rows
        } else if (rowType === 'account-line') {
          data.cell.styles.cellPadding = { top: 1.5, right: 3, bottom: 1.5, left: 3 };
        } else if (rowType === 'separator') {
          data.cell.styles.cellPadding = { top: 1, right: 0, bottom: 1, left: 0 };
          data.cell.styles.fontSize = 1; // Minimal font for separators
        } else if (rowType === 'margin-row') {
          data.cell.styles.fontStyle = 'bold';
          data.cell.styles.cellPadding = { top: 2, right: 3, bottom: 1, left: 3 };
        } else if (rowType === 'detail-row') {
          data.cell.styles.cellPadding = { top: 1.5, right: 3, bottom: 1.5, left: 3 };
        }
      }
    },
    willDrawCell: (data) => {
      // Draw header underline (single line below header row)
      if (data.section === 'head') {
        const { x, y, width, height } = data.cell;
        pdf.setLineWidth(0.3);
        pdf.setDrawColor(0, 0, 0);
        pdf.line(x, y + height, x + width, y + height);
      }
      
      // For P&L Summary: Draw light horizontal lines between rows
      if (isPLSummary && data.section === 'body') {
        const { x, y, width, height } = data.cell;
        const rowType = classifiedRows[data.row.index]?.type;
        
        // Draw light gray horizontal line at bottom of each cell (except separator rows)
        if (rowType !== 'separator') {
          pdf.setLineWidth(0.1);
          pdf.setDrawColor(200, 200, 200);
          pdf.line(x, y + height, x + width, y + height);
        }
      }
      
      if (data.section === 'body') {
        const rowIndex = data.row.index;
        const rowType = classifiedRows[rowIndex]?.type;
        const colIndex = data.column.index;
        
        // For P&L Summary: Draw single horizontal line ABOVE separator rows (on numeric columns only)
        if (isPLSummary && rowType === 'separator' && colIndex > 0) {
          const { x, y, width } = data.cell;
          pdf.setLineWidth(0.5);
          pdf.setDrawColor(0, 0, 0);
          // Draw bold line at TOP of separator cell
          pdf.line(x, y, x + width, y);
        }
        
        // Draw horizontal line ABOVE total rows (on numeric columns only)
        if ((rowType === 'type-total' || rowType === 'grand-total' || rowType === 'total-row') && 
            (isBSDetail ? colIndex > 1 : colIndex > 0)) { // For BS Detail, only draw on balance column
          const { x, y, width } = data.cell;
          pdf.setLineWidth(0.3);
          pdf.setDrawColor(0, 0, 0);
          // Draw line at TOP of cell
          pdf.line(x, y, x + width, y);
        }
        
        // Also draw underline before total rows
        if (rowIndex < classifiedRows.length - 1) {
          const nextRowType = classifiedRows[rowIndex + 1]?.type;
          if ((nextRowType === 'type-total' || nextRowType === 'grand-total' || nextRowType === 'total-row') && 
              (isBSDetail ? colIndex > 1 : colIndex > 0) && 
              rowType === 'account-line') {
            const { x, y, width } = data.cell;
            pdf.setLineWidth(0.3);
            pdf.setDrawColor(0, 0, 0);
            // Draw line at BOTTOM of cell (before total)
            pdf.line(x, y + data.cell.height, x + width, y + data.cell.height);
          }
        }
      }
    },
  });
  
  // Generate filename
  const fileName = `${company}_${statementType.replace(/[^a-z0-9]/gi, '_')}_${year}_${month}.pdf`;
  
  // Trigger download
  pdf.save(fileName);
};

// Interface for Financial Package configuration
interface FinancialPackageConfig {
  id: string;
  name: string;
  entities: string[];
  report_types: string[];
  combine_to_pdf: boolean;
}

// Map report type names to processing keys
const REPORT_TYPE_MAP: Record<string, { key: string; name: string; statementType: string }> = {
  'TTM P&L': { key: 'ttm_pl', name: 'TTM_PL', statementType: 'TTM P&L' },
  'TTM P&L Summary': { key: 'ttm_pl_summary', name: 'TTM_PL_Summary', statementType: 'TTM P&L Summary' },
  'BS Summary Styled': { key: 'bs_summary_styled', name: 'BS_Summary_Styled', statementType: 'BS Summary Styled' },
  'P&L Detail TTM': { key: 'pl_detail_ttm', name: 'PL_Detail_TTM', statementType: 'P&L Detail TTM' },
  'P&L Detail': { key: 'pl_detail', name: 'PL_Detail', statementType: 'P&L Detail' },
  'Cost Center': { key: 'cost_center', name: 'Cost_Center', statementType: 'Cost Center' },
  'BS Summary': { key: 'bs_summary', name: 'BS_Summary', statementType: 'BS Summary' },
  'BS Detail TTM': { key: 'bs_detail_ttm', name: 'BS_Detail_TTM', statementType: 'BS Detail TTM' },
  'BS Detail': { key: 'bs_detail', name: 'BS_Detail', statementType: 'BS Detail' },
  'Trial Balance': { key: 'trial_balance', name: 'Trial_Balance', statementType: 'Trial Balance' },
  'Budget': { key: 'budget', name: 'Budget', statementType: 'Budget' },
  'Budget vs Actual': { key: 'budget_vs_actual', name: 'Budget_vs_Actual', statementType: 'Budget vs Actual' },
  'P&L Summary': { key: 'pl_summary', name: 'PL_Summary', statementType: 'P&L Summary' }
};

/**
 * Generate financial package PDFs based on selected package configurations
 */
export const generateFinancialPackage = async (
  packageData: any,
  packages: FinancialPackageConfig[],
  onProgress?: (current: number, total: number, fileName: string, status: 'processing' | 'success' | 'error') => void
): Promise<{ successful: number; failed: number; errors: string[] }> => {
  
  // Calculate total PDFs to generate
  let total = 0;
  for (const pkg of packages) {
    if (pkg.combine_to_pdf) {
      total += 1; // Single combined PDF per package
    } else {
      total += pkg.entities.length * pkg.report_types.length;
    }
  }

  let current = 0;
  let successful = 0;
  let failed = 0;
  const errors: string[] = [];

  // Process each selected package
  for (const pkg of packages) {
    if (pkg.combine_to_pdf) {
      // Generate combined PDF for this package
      current++;
      const fileName = `${pkg.name.replace(/\s+/g, '_')}_${packageData.year}_${String(packageData.month).padStart(2, '0')}.pdf`;
      
      try {
        onProgress?.(current, total, fileName, 'processing');
        
        // Collect all report data for combining into single PDF
        const allReportsData: Array<{csvData: CompanyData2; entity: string; reportType: string}> = [];
        const failedReports: string[] = [];
        
        console.log(`[FINANCIAL-PACKAGE] Processing package: ${pkg.name}`);
        console.log(`[FINANCIAL-PACKAGE] Entities: ${pkg.entities.join(', ')}`);
        console.log(`[FINANCIAL-PACKAGE] Report types: ${pkg.report_types.join(', ')}`);
        console.log(`[FINANCIAL-PACKAGE] Available companies in data:`, Object.keys(packageData.companies || {}));
        
        for (const entity of pkg.entities) {
          for (const reportTypeName of pkg.report_types) {
            const reportConfig = REPORT_TYPE_MAP[reportTypeName];
            if (!reportConfig) {
              console.error(`[FINANCIAL-PACKAGE] Unknown report type: ${reportTypeName}`);
              failedReports.push(`${entity}/${reportTypeName}: Unknown report type`);
              continue;
            }
            
            console.log(`[FINANCIAL-PACKAGE] Generating: ${entity}/${reportTypeName} (key: ${reportConfig.key})`);
            const csvData = await processReportData(packageData, entity, reportConfig, packageData.year, packageData.month);
            if (csvData && csvData.csv) {
              console.log(`[FINANCIAL-PACKAGE] ✓ Success: ${entity}/${reportTypeName} - ${csvData.csv.length} chars`);
              allReportsData.push({
                csvData,
                entity,
                reportType: reportTypeName
              });
            } else {
              console.warn(`[FINANCIAL-PACKAGE] ✗ Failed: ${entity}/${reportTypeName} - No data generated`);
              failedReports.push(`${entity}/${reportTypeName}: No data`);
            }
          }
        }
        
        console.log(`[FINANCIAL-PACKAGE] Summary: ${allReportsData.length} successful, ${failedReports.length} failed`);
        
        if (allReportsData.length === 0) {
          console.error(`[FINANCIAL-PACKAGE] All reports failed:`, failedReports);
          const details = failedReports.length > 0 
            ? ` (${failedReports.join('; ')})` 
            : '';
          throw new Error(`No valid reports to combine${details}`);
        }
        
        // Generate combined PDF using jsPDF (auto-download, no print dialog)
        await generateCombinedPDFFromData(allReportsData, pkg.name, packageData.year, packageData.month);
        
        successful++;
        onProgress?.(current, total, fileName, 'success');
        
        // Log any partial failures
        if (failedReports.length > 0) {
          console.warn(`[FINANCIAL-PACKAGE] ${fileName}: ${failedReports.length} reports skipped:`, failedReports);
        }
        
      } catch (error) {
        failed++;
        const errorMsg = error instanceof Error ? error.message : 'Unknown error';
        errors.push(`${fileName}: ${errorMsg}`);
        console.error(`[FINANCIAL-PACKAGE] Error generating combined ${fileName}:`, error);
        onProgress?.(current, total, fileName, 'error');
      }
      
    } else {
      // Generate individual PDFs for each entity/report combination
      for (const entity of pkg.entities) {
        const companyData = packageData.companies?.[entity];
        
        for (const reportTypeName of pkg.report_types) {
          current++;
          const reportConfig = REPORT_TYPE_MAP[reportTypeName];
          
          if (!reportConfig) {
            failed++;
            const fileName = `${entity}_${reportTypeName.replace(/\s+/g, '_')}_${packageData.year}_${String(packageData.month).padStart(2, '0')}.pdf`;
            errors.push(`${fileName}: Unknown report type "${reportTypeName}"`);
            onProgress?.(current, total, fileName, 'error');
            continue;
          }
          
          const fileName = `${entity}_${reportConfig.name}_${packageData.year}_${String(packageData.month).padStart(2, '0')}.pdf`;
          
          try {
            onProgress?.(current, total, fileName, 'processing');
            
            if (!companyData || companyData.error) {
              throw new Error(companyData?.error || 'No data available for this entity');
            }
            
            const csvData = await processReportData(packageData, entity, reportConfig, packageData.year, packageData.month);
            
            if (!csvData || !csvData.csv) {
              throw new Error('Failed to generate report data');
            }
            
            // Generate PDF
            await generatePDFFile(
              csvData,
              entity,
              String(packageData.year),
              String(packageData.month).padStart(2, '0'),
              reportConfig.statementType
            );
            
            successful++;
            onProgress?.(current, total, fileName, 'success');
            
            // Add delay between PDFs to prevent browser freezing
            await new Promise(resolve => setTimeout(resolve, 500));
            
          } catch (error) {
            failed++;
            const errorMsg = error instanceof Error ? error.message : 'Unknown error';
            errors.push(`${fileName}: ${errorMsg}`);
            console.error(`[FINANCIAL-PACKAGE] Error generating ${fileName}:`, error);
            onProgress?.(current, total, fileName, 'error');
          }
        }
      }
    }
  }

  return { successful, failed, errors };
};

/**
 * Process report data based on report type
 * Supports all 13 report types (FS01-FS12, FS14)
 */
async function processReportData(
  packageData: any,
  company: string,
  reportConfig: { key: string; name: string; statementType: string },
  year: number,
  month: number
): Promise<CompanyData2 | null> {
  const companyData = packageData.companies?.[company];
  if (!companyData) {
    console.warn(`[FINANCIAL-PACKAGE] No data available for company: ${company}`);
    return null;
  }
  
  try {
    let csvData: CompanyData2 | null = null;
    const plData = companyData.pl_detail || [];
    const bsData = companyData.bs_detail || [];
    
    console.log(`[FINANCIAL-PACKAGE] Processing ${reportConfig.key} for ${company} - PL records: ${plData.length}, BS records: ${bsData.length}`);
    
    // Log entity distribution for debugging
    if (plData.length > 0) {
      const entities = [...new Set(plData.map((r: any) => r.Entity))];
      console.log(`[FINANCIAL-PACKAGE] Available entities in PL data: ${entities.join(', ')}`);
    }
    
    switch (reportConfig.key) {
      // FS01: TTM P&L (uses detailed TTM processor)
      case 'ttm_pl': {
        if (!plData.length) {
          console.warn(`[FINANCIAL-PACKAGE] No P&L data for TTM P&L - ${company}`);
          return null;
        }
        const { IncomeStatementProcessor2 } = await import('./incomeStatementProcessor2');
        const processor = new IncomeStatementProcessor2(plData);
        const result = company === 'PAS' 
          ? { 'PAS': processor.processDetailedTTMFinancialStatements(year, month)['PAS'] }
          : processor.processDetailedTTMFinancialStatements(year, month);
        console.log(`[FINANCIAL-PACKAGE] TTM P&L result for ${company}:`, result[company] ? 'Has data' : 'No data', result[company]?.csv?.length || 0, 'chars');
        csvData = { 
          csv: result[company]?.csv || '', 
          title: result[company]?.title || `TTM P&L - ${company}` 
        };
        break;
      }
      
      // FS02: TTM P&L Summary (uses summary processor)
      case 'ttm_pl_summary': {
        if (!plData.length) return null;
        const { IncomeStatementProcessor2 } = await import('./incomeStatementProcessor2');
        const processor = new IncomeStatementProcessor2(plData);
        const result = processor.processFinancialStatements(year, month);
        csvData = { 
          csv: result[company]?.csv || '', 
          title: result[company]?.title || `TTM P&L Summary - ${company}` 
        };
        break;
      }
      
      // FS03: BS Summary Styled (uses styled balance sheet processor)
      case 'bs_summary_styled': {
        if (!bsData.length) return null;
        const { processBalanceSheetSummaryStyled } = await import('./incomeStatementProcessor2');
        const result = processBalanceSheetSummaryStyled(bsData, year, month, plData);
        csvData = { 
          csv: result[company]?.csv || '', 
          title: result[company]?.title || `Balance Sheet Summary (Styled) - ${company}` 
        };
        break;
      }
      
      // FS04: P&L Detail TTM (same as FS01)
      case 'pl_detail_ttm': {
        if (!plData.length) return null;
        const { IncomeStatementProcessor2 } = await import('./incomeStatementProcessor2');
        const processor = new IncomeStatementProcessor2(plData);
        const result = processor.processDetailedTTMFinancialStatements(year, month);
        csvData = { 
          csv: result[company]?.csv || '', 
          title: result[company]?.title || `P&L Detail TTM - ${company}` 
        };
        break;
      }
      
      // FS05: P&L Detail
      case 'pl_detail': {
        if (!plData.length) return null;
        const { IncomeStatementProcessor2 } = await import('./incomeStatementProcessor2');
        const processor = new IncomeStatementProcessor2(plData);
        const result = processor.processDetailedFinancialStatements(year, month);
        csvData = { 
          csv: result[company]?.csv || '', 
          title: result[company]?.title || `P&L Detail - ${company}` 
        };
        break;
      }
      
      // FS06: Cost Center P&L
      case 'cost_center': {
        const ccData = companyData.cost_center || plData;
        if (!ccData.length) return null;
        const { IncomeStatementProcessor2 } = await import('./incomeStatementProcessor2');
        const processor = new IncomeStatementProcessor2(ccData);
        const result = processor.processCostCenterFinancialStatements(year, month);
        csvData = { 
          csv: result[company]?.csv || '', 
          title: result[company]?.title || `Cost Center P&L - ${company}` 
        };
        break;
      }
      
      // FS07: BS Summary (uses summary processor)
      case 'bs_summary': {
        if (!bsData.length) return null;
        const { processBalanceSheetSummaryData } = await import('./incomeStatementProcessor2');
        const result = processBalanceSheetSummaryData(bsData, year, month, plData);
        csvData = { 
          csv: result[company]?.csv || '', 
          title: result[company]?.title || `Balance Sheet Summary - ${company}` 
        };
        break;
      }
      
      // FS08: BS Detail TTM
      case 'bs_detail_ttm': {
        if (!bsData.length) return null;
        const { processDetailedTTMBalanceSheetData } = await import('./incomeStatementProcessor2');
        const result = processDetailedTTMBalanceSheetData(bsData, year, month, plData);
        csvData = { 
          csv: result[company]?.csv || '', 
          title: result[company]?.title || `Balance Sheet Detail TTM - ${company}` 
        };
        break;
      }
      
      // FS09: BS Detail
      case 'bs_detail': {
        if (!bsData.length) return null;
        const { processDetailedBalanceSheetData } = await import('./incomeStatementProcessor2');
        const result = processDetailedBalanceSheetData(bsData, year, month, plData);
        csvData = { 
          csv: result[company]?.csv || '', 
          title: result[company]?.title || `Balance Sheet Detail - ${company}` 
        };
        break;
      }
      
      // FS10: Trial Balance
      case 'trial_balance': {
        const tbData = companyData.trial_balance || [];
        if (!tbData.length) return null;
        const { TrialBalanceProcessor } = await import('./trialBalanceProcessor');
        const processor = new TrialBalanceProcessor(tbData);
        const result = processor.processTrialBalance(year, month);
        csvData = { 
          csv: result[company]?.csv || '', 
          title: result[company]?.title || `Trial Balance - ${company}` 
        };
        break;
      }
      
      // FS11: Budget (requires separate budget data)
      case 'budget': {
        // Budget data needs to be fetched separately - not included in package data
        console.warn(`[FINANCIAL-PACKAGE] Budget report requires separate data fetch - not supported in batch mode yet`);
        return null;
      }
      
      // FS12: Budget vs Actual (requires separate budget data)
      case 'budget_vs_actual': {
        // Budget vs Actual needs budget data - not included in package data
        console.warn(`[FINANCIAL-PACKAGE] Budget vs Actual report requires separate data fetch - not supported in batch mode yet`);
        return null;
      }
      
      // FS14: P&L Summary (uses processFinancialStatements)
      case 'pl_summary': {
        if (!plData.length) return null;
        const { IncomeStatementProcessor2 } = await import('./incomeStatementProcessor2');
        const processor = new IncomeStatementProcessor2(plData);
        const result = processor.processFinancialStatements(year, month);
        csvData = { 
          csv: result[company]?.csv || '', 
          title: result[company]?.title || `P&L Summary - ${company}` 
        };
        break;
      }
      
      default:
        console.warn(`[FINANCIAL-PACKAGE] Unknown report type: ${reportConfig.key}`);
        return null;
    }
    
    // Validate we got data
    if (!csvData?.csv) {
      console.warn(`[FINANCIAL-PACKAGE] No CSV data generated for ${reportConfig.key} / ${company}`);
      return null;
    }
    
    return csvData;
  } catch (error) {
    console.error(`[FINANCIAL-PACKAGE] Error processing ${reportConfig.key} for ${company}:`, error);
    return null;
  }
}

/**
 * Generate HTML for a single report (for combined PDF)
 */
function generateReportHTML(
  data: CompanyData2,
  company: string,
  reportType: string,
  year: number,
  month: number
): string {
  const parsedData = parseCSV(data.csv);
  const monthNames = ['', 'JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  
  let html = `
    <div class="report-page">
      <h2 style="margin: 0 0 10px 0; font-size: 14px; font-weight: bold; text-align: center;">
        ${company} - ${reportType}
      </h2>
      <p style="margin: 0 0 15px 0; font-size: 11px; text-align: center; color: #666;">
        Period Ending ${monthNames[month]} ${year}
      </p>
      <table style="width: 100%; border-collapse: collapse; font-size: 9px;">
  `;
  
  parsedData.forEach((row, idx) => {
    const isHeader = idx === 0;
    html += '<tr>';
    row.forEach((cell, cellIdx) => {
      const tag = isHeader ? 'th' : 'td';
      const align = cellIdx === 0 ? 'left' : 'right';
      const style = `text-align: ${align}; padding: 2px 5px; ${isHeader ? 'font-weight: bold; border-bottom: 1px solid #000;' : ''}`;
      html += `<${tag} style="${style}">${cell}</${tag}>`;
    });
    html += '</tr>';
  });
  
  html += '</table></div>';
  return html;
}

/**
 * Generate combined PDF with all reports using jsPDF (auto-download)
 * This replaces the print-dialog approach with direct PDF generation
 */
// Display name mapping for report types in combined PDF
const REPORT_TYPE_DISPLAY_NAMES: Record<string, string> = {
  'TTM P&L': 'Income Statement - TTM Detail',
  'TTM P&L Summary': 'Income Statement - TTM Summary',
  'BS Summary Styled': 'Balance Sheet - TTM Detail',
  'P&L Detail TTM': 'P&L Detail - TTM',
  'P&L Detail': 'P&L Detail',
  'Cost Center': 'Cost Center P&L',
  'BS Summary': 'BS Summary - TTM',
  'BS Detail TTM': 'BS Detail - TTM',
  'BS Detail': 'BS Detail',
  'Trial Balance': 'Trial Balance',
  'Budget': 'Budget',
  'Budget vs Actual': 'Budget vs Actual',
  'P&L Summary': 'P&L Summary - TTM'
};


// Helper function to format numeric values with commas and 2 decimals
function formatPDFNumericValue(value: string): string {
  const trimmed = value.trim();
  // Check if it's a number (possibly negative, possibly with existing formatting)
  const cleaned = trimmed.replace(/,/g, '').replace(/\$/g, '');
  const num = parseFloat(cleaned);
  
  if (isNaN(num) || !isFinite(num) || trimmed === '') {
    return trimmed; // Return as-is if not numeric
  }
  
  // Format with commas and 2 decimal places
  const isNegative = num < 0;
  const formatted = Math.abs(num).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  
  return isNegative ? `(${formatted})` : formatted;
}

async function generateCombinedPDFFromData(
  reports: Array<{csvData: CompanyData2; entity: string; reportType: string}>,
  packageName: string,
  year: number,
  month: number
): Promise<void> {
  const jsPDF = (await import('jspdf')).default;
  const autoTable = (await import('jspdf-autotable')).default;
  
  const monthNames = ['', 'JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  
  // Create landscape PDF
  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'letter'
  });
  
  const pageWidth = pdf.internal.pageSize.getWidth();
  
  reports.forEach((report, index) => {
    if (index > 0) {
      pdf.addPage();
    }
    
    // Parse CSV data
    const parsedData = parseCSV(report.csvData.csv);
    if (parsedData.length === 0) {
      console.warn(`[FINANCIAL-PACKAGE] Empty data for ${report.entity}/${report.reportType}`);
      return;
    }
    
    const headers = parsedData[0] || [];
    const rows = parsedData.slice(1);
    
    // Calculate optimal font size based on column count
    const columnCount = headers.length;
    const baseFontSize = columnCount > 12 ? 5 : columnCount > 8 ? 5.5 : columnCount > 5 ? 6 : 7;
    const headerFontSize = baseFontSize + 0.5;
    
    // Add title centered with display name
    pdf.setFontSize(12);
    pdf.setFont('helvetica', 'bold');
    const displayName = REPORT_TYPE_DISPLAY_NAMES[report.reportType] || report.reportType;
    const title = `${report.entity} - ${displayName}`;
    const titleWidth = pdf.getTextWidth(title);
    pdf.text(title, (pageWidth - titleWidth) / 2, 12);
    
    // Add period subtitle
    pdf.setFontSize(9);
    pdf.setFont('helvetica', 'normal');
    const subtitle = `Period Ending ${monthNames[month]} ${year}`;
    const subtitleWidth = pdf.getTextWidth(subtitle);
    pdf.text(subtitle, (pageWidth - subtitleWidth) / 2, 18);
    
    // Add table using autoTable with enhanced formatting
    autoTable(pdf, {
      startY: 22,
      head: [headers],
      body: rows,
      theme: 'plain',
      tableWidth: 'auto',
      styles: { 
        fontSize: baseFontSize, 
        cellPadding: { top: 1, right: 1.5, bottom: 1, left: 1.5 },
        overflow: 'ellipsize',  // Prevent text wrapping
        halign: 'right',
        minCellWidth: 8,
      },
      headStyles: { 
        fontStyle: 'bold',
        halign: 'center',
        fontSize: headerFontSize,
        cellPadding: { top: 1.5, right: 1.5, bottom: 1.5, left: 1.5 },
      },
      columnStyles: {
        0: { halign: 'left', cellWidth: 'auto' }, // First column left-aligned (account names)
        1: { halign: 'left', cellWidth: 'auto' }  // Second column left-aligned (account descriptions)
      },
      margin: { left: 8, right: 8 },
      didParseCell: (data) => {
        // Format numeric cells with commas and 2 decimals (columns after first 2)
        if (data.section === 'body' && data.column.index > 1) {
          const cellText = data.cell.text?.[0] || '';
          data.cell.text = [formatPDFNumericValue(cellText)];
        }
        
        // Apply styling based on row markers
        const firstCell = data.row.raw?.[0]?.toString() || '';
        if (firstCell.includes('[HEADER]') || firstCell.includes('[SUBHEADER]')) {
          data.cell.styles.fontStyle = 'bold';
        }
        if (firstCell.includes('[SUBTOTAL]') || firstCell.includes('[TOTAL]') || firstCell.includes('[MARGIN]')) {
          data.cell.styles.fontStyle = 'bold';
        }
        // Clean markers from display
        if (typeof data.cell.text === 'object' && data.cell.text.length > 0) {
          data.cell.text[0] = data.cell.text[0]
            .replace(/\[HEADER\]/g, '')
            .replace(/\[SUBHEADER\]/g, '')
            .replace(/\[SUBTOTAL\]/g, '')
            .replace(/\[TOTAL\]/g, '')
            .replace(/\[MARGIN\]/g, '')
            .replace(/\[PCT\]/g, '')
            .trim();
        }
      },
      willDrawCell: (data) => {
        // Draw bold header underline
        if (data.section === 'head') {
          const { x, y, width, height } = data.cell;
          pdf.setLineWidth(0.3);
          pdf.setDrawColor(0, 0, 0);
          pdf.line(x, y + height, x + width, y + height);
        }
        
        if (data.section === 'body') {
          const { x, y, width, height } = data.cell;
          const firstCell = data.row.raw?.[0]?.toString() || '';
          const colIndex = data.column.index;
          
          // Check for total/subtotal markers
          const isTotalRow = firstCell.includes('[TOTAL]') || 
                             firstCell.includes('[SUBTOTAL]') || 
                             firstCell.includes('[MARGIN]');
          const isHeaderRow = firstCell.includes('[HEADER]') || 
                              firstCell.includes('[SUBHEADER]');
          
          // Draw bold line ABOVE total rows (on numeric columns only)
          if (isTotalRow && colIndex > 1) {
            pdf.setLineWidth(0.3);
            pdf.setDrawColor(0, 0, 0);
            pdf.line(x, y, x + width, y);  // Line at TOP of cell
          }
          
          // Draw light gray row lines for non-header rows
          if (!isHeaderRow) {
            pdf.setLineWidth(0.1);
            pdf.setDrawColor(200, 200, 200);
            pdf.line(x, y + height, x + width, y + height);
          }
          
          // Draw thicker line after header rows
          if (isHeaderRow && colIndex === 0) {
            pdf.setLineWidth(0.15);
            pdf.setDrawColor(100, 100, 100);
            pdf.line(x, y + height, x + width, y + height);
          }
        }
      }
    });
  });
  
  // Auto-download the PDF
  const fileName = `${packageName.replace(/\s+/g, '_')}_${year}_${String(month).padStart(2, '0')}.pdf`;
  pdf.save(fileName);
  console.log(`[FINANCIAL-PACKAGE] Combined PDF saved: ${fileName}`);
}

// Print function for PDF-like output
export const printToPDF = async (data: CompanyData2, company: string, year: string, month: string, statementType: string = 'P&L Summary', costCenter?: string, costCenterName?: string) => {
  try {
    const parsedData = parseCSV(data.csv);
    
    // Create a new window for printing
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      throw new Error('Popup blocked. Please allow popups for this site.');
    }
    
    // Calculate column count for dynamic sizing
    const columnCount = parsedData[0]?.length || 0;
    const hasAccountId = parsedData[0]?.[0] === 'Account ID';
    const isDetailTTMReport = (statementType === 'P&L Detail TTM' || statementType === 'BS Detail TTM') && hasAccountId && columnCount >= 12;
    const isBSDetailTTM = statementType === 'BS Detail TTM' && hasAccountId && columnCount >= 12;
    const isBSDetail = statementType === 'BS Detail' && hasAccountId && columnCount === 3;
    const isCostCenter = statementType === 'Cost Center' && parsedData[0]?.[0] === 'ACCOUNT' && columnCount === 6;
    const isPLDetail = (statementType === 'P&L Detail' && parsedData[0]?.[0] === 'Account' && columnCount === 6) || isCostCenter;
    const isPLSummary = statementType === 'P&L Summary';
    const isBSSummary = statementType === 'BS Summary';
    const isTrialBalance = statementType === 'Trial Balance' && columnCount === 6;
    const isSummaryReport = columnCount <= 5;
    const isTTMPL = statementType === 'TTM P&L' && hasAccountId && columnCount >= 12;
    const isTTMPLSummary = statementType === 'TTM P&L Summary';
    const isBSSummaryStyled = statementType === 'BS Summary Styled' && hasAccountId && columnCount >= 12;
    
    // Dynamic font sizes based on column count - optimized for better density
    const headerFontSize = isBSDetail || isPLDetail ? '9px' : isPLSummary || isBSSummary ? '8.5px' : isDetailTTMReport || isTTMPL || isBSSummaryStyled ? '8px' : isTrialBalance ? '8px' : columnCount <= 5 ? '9px' : columnCount <= 8 ? '8px' : '7px';
    const cellFontSize = isBSDetail || isPLDetail ? '8px' : isPLSummary || isBSSummary ? '7.5px' : isDetailTTMReport || isTTMPL || isBSSummaryStyled ? '7px' : isTrialBalance ? '7px' : columnCount <= 5 ? '8px' : columnCount <= 8 ? '7px' : '6px';
    const cellPadding = isBSDetail || isPLDetail ? '4px 6px' : isPLSummary || isBSSummary ? '2px 4px' : isDetailTTMReport || isTTMPL || isBSSummaryStyled ? '3px 4px' : isTrialBalance ? '3px 4px' : columnCount <= 5 ? '4px 6px' : columnCount <= 8 ? '3px 4px' : '2px 3px';
    
    // Calculate optimal column widths based on content (Excel-style auto-sizing)
    const calculateOptimalWidths = (): { pixelWidths: number[]; scaleFactor: number } => {
      if (isBSDetail) {
        // Special handling for BS Detail (2 columns: Account Name, Balance)
        const accountNameWidth = 320;
        const balanceWidth = 110;
        
        const pixelWidths = [accountNameWidth, balanceWidth];
        const totalContentWidth = pixelWidths.reduce((sum, w) => sum + w, 0);
        const estimatedPageWidth = 550;
        const calculatedScale = estimatedPageWidth / totalContentWidth;
        const scaleFactor = Math.min(Math.max(calculatedScale, 1.0), 1.5);
        
        return { pixelWidths, scaleFactor };
      } else if (isPLDetail) {
        // Special handling for P&L Detail and Cost Center (6 columns: Account, Current Month, % Sales, YTD Current, % Sales, YTD Prior)
        const accountNameWidth = 280;
        const numericColumnWidth = 85;
        const percentColumnWidth = 60;
        
        const pixelWidths = [accountNameWidth, numericColumnWidth, percentColumnWidth, numericColumnWidth, percentColumnWidth, numericColumnWidth];
        const totalContentWidth = pixelWidths.reduce((sum, w) => sum + w, 0);
        const estimatedPageWidth = 650;
        const calculatedScale = estimatedPageWidth / totalContentWidth;
        const scaleFactor = Math.min(Math.max(calculatedScale, 1.0), 1.5);
        
        return { pixelWidths, scaleFactor };
      } else if (isPLSummary) {
        // Special handling for P&L Summary - many time period columns
        const descriptionWidth = 180;  // Description column (narrower than other reports)
        const numericColumnWidth = 55;  // Narrow columns for monthly data
        
        // First column is description, rest are numeric
        const numericColumnCount = columnCount - 1;
        const pixelWidths = [
          descriptionWidth,
          ...Array(numericColumnCount).fill(numericColumnWidth)
        ];
        
        const totalContentWidth = pixelWidths.reduce((sum, w) => sum + w, 0);
        const estimatedPageWidth = 750;
        const calculatedScale = estimatedPageWidth / totalContentWidth;
        // Use minimal scaling for P&L Summary - prefer readable text over filling page
        const scaleFactor = Math.min(Math.max(calculatedScale, 1.0), 1.3);
        
        return { pixelWidths, scaleFactor };
      } else if (isBSSummary) {
        // Special handling for BS Summary - many time period columns (same as P&L Summary)
        const descriptionWidth = 180;
        const numericColumnWidth = 55;
        
        const numericColumnCount = columnCount - 1;
        const pixelWidths = [
          descriptionWidth,
          ...Array(numericColumnCount).fill(numericColumnWidth)
        ];
        
        const totalContentWidth = pixelWidths.reduce((sum, w) => sum + w, 0);
        const estimatedPageWidth = 750;
        const calculatedScale = estimatedPageWidth / totalContentWidth;
        const scaleFactor = Math.min(Math.max(calculatedScale, 1.0), 1.3);
        
        return { pixelWidths, scaleFactor };
      } else if (isTrialBalance) {
        // Special handling for Trial Balance (6 columns)
        const accountIdWidth = 80;
        const accountNameWidth = 200;
        const numericColumnWidth = 90; // Beginning, Debits, Credits, Ending
        
        const pixelWidths = [
          accountIdWidth,
          accountNameWidth,
          numericColumnWidth,
          numericColumnWidth,
          numericColumnWidth,
          numericColumnWidth
        ];
        
        const totalContentWidth = pixelWidths.reduce((sum, w) => sum + w, 0);
        const estimatedPageWidth = 750;
        const calculatedScale = estimatedPageWidth / totalContentWidth;
        const scaleFactor = Math.min(Math.max(calculatedScale, 1.2), 2.0);
        
        return { pixelWidths, scaleFactor };
      } else if (isDetailTTMReport) {
        // Special handling for P&L Detail - TTM reports
        const accountIdWidth = 70;  // Fixed width for Account ID
        const accountNameWidth = 200; // Fixed width for Account name
        
        // Calculate width for numeric columns
        const numericColumnCount = columnCount - 2; // Exclude Account ID and Account name
        const availableWidth = 650; // Total target width
        const usedWidth = accountIdWidth + accountNameWidth;
        const remainingWidth = availableWidth - usedWidth;
        const numericColWidth = Math.max(Math.floor(remainingWidth / numericColumnCount), 45);
        
        const pixelWidths = [
          accountIdWidth,
          accountNameWidth,
          ...Array(numericColumnCount).fill(numericColWidth)
        ];
        
        const totalContentWidth = pixelWidths.reduce((sum, w) => sum + w, 0);
        const estimatedPageWidth = 750;
        const calculatedScale = estimatedPageWidth / totalContentWidth;
        const scaleFactor = Math.min(Math.max(calculatedScale, 1.3), 2.5);
        
        return { pixelWidths, scaleFactor };
      } else if (isTTMPL) {
        // Special handling for TTM P&L reports
        const accountIdWidth = 60;  // P-line codes are short
        const accountNameWidth = 180; // Account descriptions
        const numericColumnCount = columnCount - 2;
        const numericColWidth = 50;  // Monthly columns
        
        const pixelWidths = [
          accountIdWidth,
          accountNameWidth,
          ...Array(numericColumnCount).fill(numericColWidth)
        ];
        
        const totalContentWidth = pixelWidths.reduce((sum, w) => sum + w, 0);
        const estimatedPageWidth = 750;
        const calculatedScale = estimatedPageWidth / totalContentWidth;
        const scaleFactor = Math.min(Math.max(calculatedScale, 1.3), 2.5);
        
        return { pixelWidths, scaleFactor };
      } else if (isTTMPLSummary) {
        // Special handling for TTM P&L Summary reports (same column layout as TTM Detail)
        const accountIdWidth = 60;  // P-line codes are short
        const accountNameWidth = 180; // Account descriptions
        const numericColumnCount = columnCount - 2;
        const numericColWidth = 50;  // Monthly columns
        
        const pixelWidths = [
          accountIdWidth,
          accountNameWidth,
          ...Array(numericColumnCount).fill(numericColWidth)
        ];
        
        const totalContentWidth = pixelWidths.reduce((sum, w) => sum + w, 0);
        const estimatedPageWidth = 750;
        const calculatedScale = estimatedPageWidth / totalContentWidth;
        const scaleFactor = Math.min(Math.max(calculatedScale, 1.3), 2.5);
        
        return { pixelWidths, scaleFactor };
      } else if (isBSSummaryStyled) {
        // Special handling for BS Summary Styled reports (same column layout as TTM P&L)
        const accountIdWidth = 60;  // Account ID codes
        const accountNameWidth = 180; // Account descriptions
        const numericColumnCount = columnCount - 2;
        const numericColWidth = 50;  // Monthly columns
        
        const pixelWidths = [
          accountIdWidth,
          accountNameWidth,
          ...Array(numericColumnCount).fill(numericColWidth)
        ];
        
        const totalContentWidth = pixelWidths.reduce((sum, w) => sum + w, 0);
        const estimatedPageWidth = 750;
        const calculatedScale = estimatedPageWidth / totalContentWidth;
        const scaleFactor = Math.min(Math.max(calculatedScale, 1.3), 2.5);
        
        return { pixelWidths, scaleFactor };
      }
      // Original logic for other report types
      // Measure longest content in each column
      const maxLengths: number[] = new Array(columnCount).fill(0);
      
      parsedData.forEach((row) => {
        row.forEach((cell, colIndex) => {
          const content = cell.trim();
          // Account for different character widths (numbers are narrower than letters)
          const effectiveLength = content.replace(/[$,()]/g, '').length;
          maxLengths[colIndex] = Math.max(maxLengths[colIndex], effectiveLength);
        });
      });
      
      // Analyze actual content for true visual width calculation
      const analyzeColumnContent = (colIndex: number): { longestContent: string; visualWidth: number } => {
        let longestContent = '';
        parsedData.forEach(row => {
          if (row[colIndex] && row[colIndex].length > longestContent.length) {
            longestContent = row[colIndex];
          }
        });
        
        // Calculate visual width based on content type
        // Numbers/currency are narrower (~3px/char), text is wider (~4px/char)
        const isCurrency = longestContent.includes('$') || longestContent.includes('(') || !isNaN(Number(longestContent.replace(/[,$()]/g, '')));
        const charWidth = isCurrency ? 3 : 4;
        const padding = 2; // minimal padding
        
        const visualWidth = longestContent.length * charWidth + padding;
        return { longestContent, visualWidth };
      };
      
      // Calculate content-aware widths for each column
      const pixelWidths = maxLengths.map((len, index) => {
        const { longestContent, visualWidth } = analyzeColumnContent(index);
        
        // Absolute minimum: 25px to prevent unreadable columns
        const finalWidth = Math.max(visualWidth, 25);
        
        // Debug logging
        console.log(`Column ${index}: "${longestContent}" → ${finalWidth}px`);
        
        return finalWidth;
      });
      
      // Calculate aggressive scale factor to maximize page width usage for print
      const totalContentWidth = pixelWidths.reduce((sum, w) => sum + w, 0);
      const estimatedPageWidth = 700; // More realistic usable page width for landscape
      const calculatedScale = estimatedPageWidth / totalContentWidth;
      // Use aggressive scaling: minimum 1.5x, maximum 3.0x
      const scaleFactor = Math.min(Math.max(calculatedScale, 1.5), 3.0);
      
      return { pixelWidths, scaleFactor };
    };
    
    // Helper function to detect BS Detail row types
    const detectBSDetailRowType = (row: string[]): string => {
      if (!isBSDetail) return 'normal';
      
      // Class header: Single column row with just class name (no commas in CSV)
      if (row.length === 1 && row[0]) {
        const cellValue = row[0].trim();
        if (cellValue === 'ASSETS' || cellValue === 'LIABILITIES' || cellValue === 'EQUITY') {
          return 'class-header';
        }
      }
      
      const accountId = (row[0] || '').trim();
      const accountName = (row[1] || '').trim();
      const balance = (row[2] || '').trim();
      
      // Blank separator row
      if (!accountId && !accountName && !balance) {
        return 'blank-row';
      }
      
      // Type section header: No Account ID, has account name with 2 spaces prefix, no balance
      if (!accountId && accountName && !balance) {
        // Remove leading spaces to check if it's a total or type header
        const cleanName = accountName.trim();
        if (!cleanName.startsWith('Total')) {
          return 'type-header';
        }
      }
      
      // Total row: No Account ID, starts with "Total " or contains specific totals
      if (!accountId && accountName) {
        const cleanName = accountName.trim();
        if (cleanName.startsWith('Total ') || 
            cleanName === 'TOTAL EQUITY' || 
            cleanName.includes('Total Assets') ||
            cleanName.includes('Total Liabilities')) {
          return 'total-row';
        }
      }
      
      // Regular account line: has Account ID
      if (accountId) {
        return 'account-line';
      }
      
      return 'normal';
    };
    
    // P&L Detail row type detection
    const detectPLDetailRowType = (row: string[]): string => {
      if (row.length < 4) return 'normal';
      
      const accountName = (row[0] || '').trim();
      const currentMonth = (row[1] || '').trim();
      const ytdCurrent = (row[2] || '').trim();
      const ytdPrior = (row[3] || '').trim();
      
      // Blank separator row
      if (!accountName && !currentMonth && !ytdCurrent && !ytdPrior) {
        return 'blank-row';
      }
      
      // Cost Center header: Starts with "Cost Center:" and has no numeric values
      if (accountName.startsWith('Cost Center:') && !currentMonth && !ytdCurrent && !ytdPrior) {
        return 'cost-center-header';
      }
      
      // Helper to check if a value is zero or empty
      const isZeroOrEmpty = (val: string) => {
        if (!val || val.trim() === '' || val === '%') return true;
        const numValue = parseFloat(val.replace(/[$,()%]/g, ''));
        return !isNaN(numValue) && numValue === 0;
      };
      
      // Helper to check if a value is truly empty (not numeric zero)
      const isTrulyEmpty = (val: string) => {
        return !val || val.trim() === '' || val.trim() === '%';
      };
      
      // Class header: All uppercase, no indentation, zero/empty values (e.g., "SALES", "COST OF GOODS SOLD")
      if (accountName && isTrulyEmpty(currentMonth) && isTrulyEmpty(ytdCurrent) && isTrulyEmpty(ytdPrior)) {
        const trimmedName = accountName.trim();
        // Class header: all uppercase and doesn't start with spaces or "Total"
        if (trimmedName === trimmedName.toUpperCase() && 
            !row[0].startsWith('  ') && 
            !trimmedName.startsWith('Total ')) {
          return 'class-header';
        }
      }
      
  // Type header (section header): Has indentation OR is mixed-case with TRULY EMPTY values (not zeros)
  if (accountName && isTrulyEmpty(currentMonth) && isTrulyEmpty(ytdCurrent) && isTrulyEmpty(ytdPrior)) {
    const cleanName = accountName.trim();
    const isIndented = row[0].startsWith('  ');
    const isMixedCase = cleanName !== cleanName.toUpperCase(); // Not all uppercase
    const isSpecialLine = cleanName.startsWith('Total ') || 
                         cleanName === 'Gross Margin' || 
                         cleanName === 'EBIT' || 
                         cleanName === 'Net Income' ||
                         cleanName.includes('Gross Margin %');
    
    // Section header if: (indented OR mixed-case) AND not a special line
    if ((isIndented || isMixedCase) && !isSpecialLine) {
      return 'section-header';
    }
  }
      
      // Grand totals (bold items)
      if (accountName === 'Gross Margin' || 
          accountName === 'EBIT' || 
          accountName === 'Net Income' ||
          accountName === 'INCOME FROM OPERATIONS' ||
          accountName === 'INCOME BEFORE TAX' ||
          accountName.includes('Gross Margin %')) {
        return 'grand-total';
      }
      
      // Type totals: starts with "Total "
      if (accountName.startsWith('Total ')) {
        return 'type-total';
      }
      
      // Regular account line
      return 'account-line';
    };
    
    const detectPLDetailTTMRowType = (row: string[]): string => {
      const accountName = (row[1] || '').trim(); // Column 1 is Account Description
      
      // Check if all value columns are empty (blank separator row)
      const allValuesEmpty = row.slice(2).every(cell => !cell || cell.trim() === '');
      if (!accountName && allValuesEmpty) {
        return 'separator';
      }
      
      // Total rows
      if (accountName.startsWith('Total ')) {
        return 'total-row';
      }
      
      // Calculated/margin rows
      const marginKeywords = ['Gross Margin', 'EBIT', 'Income Before Tax', 'Net Income', 'Profit Margin'];
      if (marginKeywords.some(keyword => accountName.includes(keyword))) {
        return 'margin-row';
      }
      
      return 'detail-row';
    };
    
    // P&L Summary row type detection for printToPDF
    const detectPLSummaryRowTypeForPrint = (row: string[]): string => {
      const description = (row[0] || '').trim();
      
      // Separator row: empty description with all empty values
      const allValuesEmpty = row.slice(1).every(cell => !cell || cell.trim() === '' || cell.trim() === '%');
      if (!description && allValuesEmpty) {
        return 'separator';
      }
      
      // Total rows
      if (description.startsWith('Total ')) {
        return 'total-row';
      }
      
      // Margin/calculated rows (should be bold)
      const marginKeywords = ['Gross Margin', 'EBIT', 'Income Before Tax', 'Net Income', 'Profit Margin'];
      if (marginKeywords.some(keyword => description.includes(keyword))) {
        return 'total-row'; // Use same styling as totals
      }
      
      return 'detail-row';
    };
    
    // BS Summary row type detection - same logic as P&L Summary
    const detectBSSummaryRowTypeForPrint = (row: string[]): string => {
      const description = (row[0] || '').trim();
      
      // Separator row: empty description with all empty values
      const allValuesEmpty = row.slice(1).every(cell => !cell || cell.trim() === '' || cell.trim() === '%');
      if (!description && allValuesEmpty) {
        return 'separator';
      }
      
      // Total rows
      if (description.startsWith('Total ') || description === 'TOTAL EQUITY') {
        return 'total-row';
      }
      
      return 'detail-row';
    };
    
    // BS Detail TTM row type detection - colorless with line-based hierarchy
    const detectBSDetailTTMRowType = (row: string[]): string => {
      const accountId = (row[0] || '').trim();
      const accountName = (row[1] || '').trim();
      
      // Check if all value columns are empty
      const allValuesEmpty = row.slice(2).every(cell => !cell || cell.trim() === '');
      
      // Blank separator row
      if (!accountId && !accountName && allValuesEmpty) {
        return 'separator';
      }
      
      // Class headers: ASSETS, LIABILITIES, EQUITY (no Account ID, all caps, no values)
      if (!accountId && accountName && allValuesEmpty) {
        if (accountName === 'ASSETS' || accountName === 'LIABILITIES' || accountName === 'EQUITY') {
          return 'class-header';
        }
      }
      
      // Type headers: Account type names with no Account ID, no values
      if (!accountId && accountName && allValuesEmpty && !accountName.startsWith('Total')) {
        return 'type-header';
      }
      
      // Grand totals: Total Assets, Total Liabilities & Equity, TOTAL EQUITY
      const grandTotalNames = ['Total Assets', 'Total Liabilities & Equity', 'TOTAL EQUITY'];
      if (!accountId && grandTotalNames.some(name => accountName.includes(name))) {
        return 'grand-total';
      }
      
      // Subtotal rows: Start with "Total "
      if (!accountId && accountName.startsWith('Total ')) {
        return 'total-row';
      }
      
      return 'detail-row';
    };
    
    // TTM P&L row type detection based on markers in Account ID column
    // Also used for P&L Detail TTM (FS04) which uses the same marker system
    const isPLDetailTTM = isDetailTTMReport && statementType === 'P&L Detail TTM';
    const detectTTMPLRowType = (row: string[]): string => {
      if (!isTTMPL && !isTTMPLSummary && !isPLDetailTTM) return 'normal';
      
      const acctIdCol = (row[0] || '').trim();
      const description = (row[1] || '').trim();
      
      // Standard markers (TTM Detail and P&L Detail TTM)
      if (acctIdCol.startsWith('[HEADER]')) return 'header-row';
      if (acctIdCol.startsWith('[SUBHEADER]')) return 'subheader-row';
      if (acctIdCol.startsWith('[SUBTOTAL]')) return 'subtotal-row';
      if (acctIdCol.startsWith('[TOTAL]')) return 'total-row';
      if (acctIdCol.startsWith('[MARGIN]')) return 'margin-row';
      if (acctIdCol.startsWith('[PCT]')) return 'pct-row';
      
      // SUM_ prefixed markers (TTM Summary)
      if (acctIdCol.startsWith('[SUM_HEADER]')) return 'header-row';
      if (acctIdCol.startsWith('[SUM_SUBTOTAL]')) return 'subtotal-row';
      if (acctIdCol.startsWith('[SUM_TOTAL]')) return 'total-row';
      
      // Check for blank row
      if (!description && row.slice(2).every(cell => !cell || cell.trim() === '' || cell === '0')) {
        return 'blank-row';
      }
      
      return 'detail-row';
    };
    
    // BS Summary Styled row type detection based on markers in Account ID column (matching TTM P&L)
    const detectBSSummaryStyledRowType = (row: string[]): string => {
      if (!isBSSummaryStyled) return 'normal';
      
      const acctIdCol = (row[0] || '').trim();
      const description = (row[1] || '').trim();
      
      // Marker-based detection (same system as TTM P&L)
      if (acctIdCol.startsWith('[HEADER]')) return 'header-row';
      if (acctIdCol.startsWith('[SUBTOTAL]')) return 'subtotal-row';
      if (acctIdCol.startsWith('[TOTAL]')) return 'total-row';
      if (acctIdCol.startsWith('[MARGIN]')) return 'margin-row';
      
      // Check for blank row
      if (!description && row.slice(2).every(cell => !cell || cell.trim() === '' || cell === '0')) {
        return 'blank-row';
      }
      
      return 'detail-row';
    };
    
    const { pixelWidths, scaleFactor } = calculateOptimalWidths();
    // Pre-calculate scaled widths to avoid CSS transform issues
    const scaledWidths = pixelWidths.map(w => Math.round(w * scaleFactor));
    
    // Generate HTML content
    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>${company} - ${statementType}</title>
          <style>
            * { box-sizing: border-box; }
            body { 
              font-family: Arial, sans-serif; 
              margin: 0;
              padding: 10px;
            }
            .header { 
              margin-bottom: 12px; 
            }
            .header h1 { 
              margin: 0; 
              font-size: 14px;
              font-weight: bold;
            }
            .header h2.company-subtitle {
              margin: 4px 0 8px 0;
              font-size: 13px;
              font-weight: normal;
              color: #333;
            }
            .header p { 
              margin: 3px 0; 
              color: #666; 
              font-size: 10px;
            }
            table { 
              width: ${scaledWidths.reduce((sum, w) => sum + w, 0)}px;
              table-layout: ${isPLSummary || isBSSummary ? 'auto' : 'fixed'};
              border-collapse: collapse; 
              margin-top: 10px;
            }
            th, td { 
              border: ${isBSDetail || isPLDetail || isPLSummary || isBSSummary ? 'none' : '1px solid #ddd'};
              padding: ${cellPadding};
              text-align: left; 
              font-size: ${cellFontSize};
              overflow: hidden;
              line-height: ${isDetailTTMReport || isBSDetail ? '1.4' : '1.3'};
              vertical-align: top;
            }
            th { 
              background-color: ${isBSDetail || isPLDetail || isPLSummary || isBSSummary ? 'transparent' : '#f5f5f5'};
              font-weight: bold;
              font-size: ${headerFontSize};
            }
            
            /* Column-specific styling */
            ${isDetailTTMReport ? `
            /* Width constraints for all columns - position-based */
            ${scaledWidths.map((width, index) => `
            th:nth-child(${index + 1}), td:nth-child(${index + 1}) {
              width: ${width}px;
              min-width: ${width}px;
              max-width: ${width}px;
            }
            `).join('')}
            
            /* Account ID column - formatting only */
            .account-id-col {
              white-space: normal;
              word-wrap: break-word;
              text-align: left;
              min-height: 18px;
            }
            
            /* Account name column - formatting only */
            .account-name-col {
              white-space: normal;
              word-wrap: break-word;
              text-align: left;
              min-height: 18px;
            }
            
            /* Numeric columns - formatting only */
            .numeric-col {
              white-space: nowrap;
              text-align: right;
              text-overflow: ellipsis;
            }
            ` : `
            /* Width constraints for all columns - position-based */
            ${scaledWidths.map((width, index) => `
            th:nth-child(${index + 1}), td:nth-child(${index + 1}) {
              width: ${width}px;
              min-width: ${width}px;
              max-width: ${width}px;
            }
            `).join('')}
            
            /* First column - formatting only */
            .first-col {
              white-space: normal;
              word-wrap: break-word;
            }
            
            /* Data columns - formatting only */
            .data-col {
              white-space: nowrap;
              text-overflow: ellipsis;
            }
            `}
            .currency { 
              text-align: right; 
            }
            
            /* BS Detail specific styles */
            ${isBSDetail ? `
            /* Remove all borders for BS Detail */
            table {
              border: none !important;
              width: ${scaledWidths.reduce((sum, w) => sum + w, 0)}px !important;
              max-width: ${scaledWidths.reduce((sum, w) => sum + w, 0)}px !important;
            }
            
            th, td {
              border: none !important;
            }
            
            .bs-class-header {
              font-weight: bold;
              font-size: 11px;
              text-align: left;
              padding: 12px 0 6px 0;
              background: white !important;
            }
            
            .bs-type-header {
              font-weight: normal;
              font-size: 9px;
              text-align: left;
              padding: 8px 0 8px 10px;
              background: white !important;
            }
            
            .bs-account-line {
              padding: 2px 0;
            }
            
            .bs-account-name {
              text-align: left;
              padding: 2px 0 2px 10px;
              width: 85%;
            }
            
            .bs-balance {
              text-align: right;
              padding: 2px 10px 2px 0;
              width: 15%;
              max-width: 140px;
              position: relative;
            }
            
            .bs-account-line.before-total .bs-balance {
              padding-bottom: 4px;
            }
            
            .bs-account-line.before-total .bs-balance::after {
              content: '';
              position: absolute;
              right: 10px;
              bottom: 4px;
              width: 100px;
              height: 0;
              border-bottom: 1px solid #000;
            }
            
            .bs-total-row {
              font-weight: normal;
              padding-top: 4px;
            }
            
            .bs-total-row .bs-account-name {
              padding-left: 40px;
            }
            
            .bs-total-row .bs-balance {
              padding-top: 4px;
              padding-bottom: 4px;
            }
            
            .bs-total-row .bs-balance::after {
              content: '';
              position: absolute;
              right: 10px;
              bottom: 0;
              width: 100px;
              height: 0;
              border-bottom: 1px solid #000;
            }
            
            .bs-grand-total {
              font-weight: bold;
            }
            
            .bs-grand-total .bs-account-name {
              padding-left: 40px;
            }
            
            .bs-grand-total .bs-balance {
              padding-top: 4px;
              padding-bottom: 4px;
            }
            
            .bs-grand-total .bs-balance::after {
              content: '';
              position: absolute;
              right: 10px;
              bottom: 0;
              width: 100px;
              height: 0;
              border-bottom: 1px solid #000;
            }
            
            .bs-blank-row {
              height: 8px;
            }
            ` : ''}
            
            /* P&L Summary specific styles */
            ${isPLSummary ? `
            /* Remove all borders for P&L Summary */
            table {
              border: none !important;
              table-layout: auto !important;
            }
            
            th, td {
              border: none !important;
            }
            
            /* Header alignment - center for all headers */
            th {
              text-align: center !important;
            }
            
            /* First column (description) left-aligned */
            th:first-child {
              text-align: left !important;
            }
            
            /* Add horizontal dividers between rows */
            tbody tr {
              border-bottom: 1px solid #e5e5e5;
            }
            
            /* Remove divider from blank rows */
            tbody tr:has(td:empty) {
              border-bottom: none;
            }
            
            /* Header styling */
            thead tr {
              border-bottom: 2px solid #000;
            }
            
            /* Description column cells left-aligned, numeric columns right-aligned */
            td:first-child {
              text-align: left;
            }
            
            td:not(:first-child) {
              text-align: right;
              padding-right: 4px;
            }
            
            /* Total rows styling */
            tr.total-row {
              font-weight: bold;
              border-top: 1px solid #000;
              border-bottom: 2px solid #000;
            }
            
            /* Separator rows */
            tr.separator-row {
              border-top: 2px solid #000;
              border-bottom: none;
            }
            ` : ''}
            
            /* BS Summary specific styles - same as P&L Summary */
            ${isBSSummary ? `
            /* Remove all borders */
            table {
              border: none !important;
              table-layout: auto !important;
            }
            
            th, td {
              border: none !important;
            }
            
            /* Header alignment - center for all headers */
            th {
              text-align: center !important;
            }
            
            /* First column (description) left-aligned */
            th:first-child {
              text-align: left !important;
            }
            
            /* Add horizontal dividers between rows */
            tbody tr {
              border-bottom: 1px solid #e5e5e5;
            }
            
            /* Remove divider from blank rows */
            tbody tr:has(td:empty) {
              border-bottom: none;
            }
            
            /* Header styling */
            thead tr {
              border-bottom: 2px solid #000;
            }
            
            /* Description column cells left-aligned, numeric columns right-aligned */
            td:first-child {
              text-align: left;
            }
            
            td:not(:first-child) {
              text-align: right;
              padding-right: 4px;
            }
            
            /* Total rows styling */
            tr.total-row {
              font-weight: bold;
              border-top: 1px solid #000;
              border-bottom: 2px solid #000;
            }
            
            /* Separator rows */
            tr.separator-row {
              border-top: 2px solid #000;
              border-bottom: none;
            }
            ` : ''}
            
            /* BS Detail TTM specific styles - colorless with lines */
            ${isBSDetailTTM ? `
            /* Remove all cell borders */
            table {
              border: none !important;
              table-layout: auto !important;
            }
            
            th, td {
              border: none !important;
              color: #000 !important;
            }
            
            /* Header styling */
            thead tr {
              border-bottom: 2px solid #000;
            }
            
            th {
              text-align: center !important;
              font-weight: bold;
            }
            
            th:nth-child(1), th:nth-child(2) {
              text-align: left !important;
            }
            
            /* Add light row dividers */
            tbody tr {
              border-bottom: 1px solid #e5e5e5;
            }
            
            /* First two columns left-aligned */
            td:nth-child(1), td:nth-child(2) {
              text-align: left;
            }
            
            /* Numeric columns right-aligned */
            td:nth-child(n+3) {
              text-align: right;
              padding-right: 4px;
            }
            
            /* Class headers (ASSETS, LIABILITIES, EQUITY) - bold */
            tr.class-header-row td {
              font-weight: bold;
              padding-top: 8px;
              border-bottom: none;
            }
            
            /* Type headers (Cash On Hand, etc.) - italic */
            tr.type-header-row td {
              font-style: italic;
              border-bottom: none;
            }
            
            /* Subtotal rows - bold with single top border */
            tr.total-row td {
              font-weight: bold;
              border-top: 1px solid #000;
              border-bottom: none;
            }
            
            /* Grand total rows - bold with double underline */
            tr.grand-total-row td {
              font-weight: bold;
              border-top: 1px solid #000;
              border-bottom: 3px double #000;
            }
            
            /* Separator rows */
            tr.separator-row {
              border-top: 2px solid #000;
              border-bottom: none;
            }
            
            tr.separator-row td {
              border: none;
            }
            ` : ''}
            
            /* P&L Detail TTM specific styles - line-based matching TTM P&L (FS01) */
            ${isDetailTTMReport && statementType === 'P&L Detail TTM' ? `
            /* Remove all borders, use lines for structure */
            table {
              border: none !important;
              table-layout: fixed !important;
              width: 100% !important;
            }
            
            th, td {
              border: none !important;
              background: transparent !important;
              color: #000 !important;
            }
            
            /* Column widths matching Excel */
            th:nth-child(1), td:nth-child(1) {
              width: 60px !important;
              min-width: 60px !important;
              max-width: 60px !important;
            }
            
            th:nth-child(2), td:nth-child(2) {
              width: 180px !important;
              min-width: 180px !important;
              max-width: 180px !important;
            }
            
            th:nth-child(n+3), td:nth-child(n+3) {
              width: 70px !important;
              min-width: 70px !important;
              max-width: 70px !important;
            }
            
            /* Header alignment */
            th {
              text-align: center !important;
              font-weight: bold;
              font-size: 7px;
            }
            
            th:nth-child(1), th:nth-child(2) {
              text-align: left !important;
            }
            
            /* Header styling - thick bottom border */
            thead tr {
              border-bottom: 2px solid #000;
            }
            
            /* First two columns left-aligned */
            td:nth-child(1), td:nth-child(2) {
              text-align: left;
            }
            
            /* Numeric columns right-aligned */
            td:nth-child(n+3) {
              text-align: right;
              padding-right: 4px;
            }
            
            /* Header row - bold with top border (section headers like REVENUE, COGS) */
            tr.ttm-header-row td {
              font-weight: bold;
              border-top: 2px solid #000 !important;
              padding-top: 6px;
            }
            
            /* Subheader row - normal weight (account type headers) */
            tr.ttm-subheader-row td {
              font-weight: normal;
            }
            
            /* Subtotal row - semibold with thin top border */
            tr.ttm-subtotal-row td {
              font-weight: 600;
              border-top: 1px solid #000 !important;
            }
            
            /* Total row - bold with borders */
            tr.ttm-total-row td {
              font-weight: bold;
              border-top: 1px solid #000 !important;
              border-bottom: 2px solid #000 !important;
            }
            
            /* Margin row - bold with thick borders */
            tr.ttm-margin-row td {
              font-weight: bold;
              border-top: 2px solid #000 !important;
              border-bottom: 2px solid #000 !important;
              padding-top: 4px;
              padding-bottom: 4px;
            }
            
            /* Percentage row - italic, smaller */
            tr.ttm-pct-row td {
              font-style: italic;
              color: #555 !important;
              font-size: 7px;
            }
            
            /* Detail row - normal weight */
            tr.ttm-detail-row td {
              font-weight: normal;
            }
            
            /* Blank row */
            tr.ttm-blank-row {
              height: 6px;
              border-bottom: none;
            }
            tr.ttm-blank-row td {
              border: none !important;
            }
            ` : ''}
            
            /* P&L Detail and Cost Center specific styles */
            ${isPLDetail ? `
            /* Remove all borders for P&L Detail */
            table {
              border: none !important;
              width: ${scaledWidths.reduce((sum, w) => sum + w, 0)}px !important;
              max-width: ${scaledWidths.reduce((sum, w) => sum + w, 0)}px !important;
            }
            
            th, td {
              border: none !important;
            }
            
      .pl-section-header {
        font-weight: normal;
        font-size: 9px;
              text-align: left;
              padding: 8px 0 8px 10px;
              background: white !important;
            }
            
            .pl-class-header {
              font-weight: bold;
              font-size: 11px;
              text-align: left;
              padding: 12px 0 6px 0;
              background: white !important;
            }
            
      .pl-cost-center-header {
        font-weight: bold;
        font-size: 10px;
        text-align: left;
        padding: 10px 0 6px 0;
        background: white !important;
      }
            
            .pl-account-line {
              padding: 2px 0;
            }
            
            .pl-account-name {
              text-align: left;
              padding: 2px 0 2px 20px;
              white-space: nowrap;
            }
            
            .pl-numeric {
              text-align: right;
              padding: 2px 10px 2px 0;
              position: relative;
            }
            
            .pl-percent {
              text-align: right;
              padding: 2px 10px 2px 0;
            }
            
            .pl-account-line.before-total .pl-numeric {
              padding-bottom: 4px;
            }
            
            .pl-account-line.before-total .pl-numeric::after {
              content: '';
              position: absolute;
              right: 10px;
              bottom: 4px;
              width: 100px;
              height: 0;
              border-bottom: 1px solid #000;
            }
            
            .pl-type-total {
              font-weight: normal;
              padding-top: 4px;
            }
            
            .pl-type-total .pl-account-name {
              padding-left: 40px;
            }
            
            .pl-type-total .pl-numeric {
              padding-top: 4px;
              padding-bottom: 4px;
            }
            
            .pl-type-total .pl-numeric::after {
              content: '';
              position: absolute;
              right: 10px;
              bottom: 0;
              width: 100px;
              height: 0;
              border-bottom: 1px solid #000;
            }
            
            .pl-grand-total {
              font-weight: bold;
            }
            
            .pl-grand-total .pl-account-name {
              padding-left: 40px;
            }
            
            .pl-grand-total .pl-numeric {
              padding-top: 4px;
              padding-bottom: 4px;
              position: relative;
            }
            
            .pl-grand-total .pl-numeric::after {
              content: '';
              position: absolute;
              right: 10px;
              bottom: 0;
              width: 100px;
              height: 0;
              border-bottom: 1px solid #000;
            }
            
            .pl-blank-row {
              height: 8px;
            }
            ` : ''}
            
            /* TTM P&L specific styles - line-based, no colors (matches Excel) */
            ${isTTMPL ? `
            /* Remove all borders, use lines for structure */
            table {
              border: none !important;
              table-layout: fixed !important;
              width: 100% !important;
            }
            
            th, td {
              border: none !important;
              background: transparent !important;
              color: #000 !important;
            }
            
            /* Column widths matching Excel */
            th:nth-child(1), td:nth-child(1) {
              width: 60px !important;
              min-width: 60px !important;
              max-width: 60px !important;
            }
            
            th:nth-child(2), td:nth-child(2) {
              width: 180px !important;
              min-width: 180px !important;
              max-width: 180px !important;
            }
            
            th:nth-child(n+3), td:nth-child(n+3) {
              width: 70px !important;
              min-width: 70px !important;
              max-width: 70px !important;
            }
            
            /* Header alignment */
            th {
              text-align: center !important;
              font-weight: bold;
              font-size: 7px;
            }
            
            th:nth-child(1), th:nth-child(2) {
              text-align: left !important;
            }
            
            /* Header styling - thick bottom border */
            thead tr {
              border-bottom: 2px solid #000;
            }
            
            /* First two columns left-aligned */
            td:nth-child(1), td:nth-child(2) {
              text-align: left;
            }
            
            /* Numeric columns right-aligned */
            td:nth-child(n+3) {
              text-align: right;
              padding-right: 4px;
            }
            
            /* Header row - bold with top border */
            tr.ttm-header-row td {
              font-weight: bold;
              border-top: 2px solid #000 !important;
              padding-top: 6px;
            }
            
            /* Subtotal row - semibold with thin top border */
            tr.ttm-subtotal-row td {
              font-weight: 600;
              border-top: 1px solid #000 !important;
            }
            
            /* Total row - bold with borders */
            tr.ttm-total-row td {
              font-weight: bold;
              border-top: 1px solid #000 !important;
              border-bottom: 2px solid #000 !important;
            }
            
            /* Margin row - bold with thick borders */
            tr.ttm-margin-row td {
              font-weight: bold;
              border-top: 2px solid #000 !important;
              border-bottom: 2px solid #000 !important;
              padding-top: 4px;
              padding-bottom: 4px;
            }
            
            /* Percentage row - italic, smaller */
            tr.ttm-pct-row td {
              font-style: italic;
              color: #555 !important;
              font-size: 7px;
            }
            
            /* Detail row - normal weight */
            tr.ttm-detail-row td {
              font-weight: normal;
            }
            
            /* Blank row */
            tr.ttm-blank-row {
              height: 6px;
              border-bottom: none;
            }
            tr.ttm-blank-row td {
              border: none !important;
            }
            ` : ''}
            
            /* TTM P&L Summary specific styles - same structure as TTM P&L Detail */
            ${isTTMPLSummary ? `
            /* Remove all borders, use lines for structure */
            table {
              border: none !important;
              table-layout: fixed !important;
              width: 100% !important;
            }
            
            th, td {
              border: none !important;
              background: transparent !important;
              color: #000 !important;
            }
            
            /* Column widths matching TTM Detail */
            th:nth-child(1), td:nth-child(1) {
              width: 60px !important;
              min-width: 60px !important;
              max-width: 60px !important;
            }
            
            th:nth-child(2), td:nth-child(2) {
              width: 180px !important;
              min-width: 180px !important;
              max-width: 180px !important;
            }
            
            th:nth-child(n+3), td:nth-child(n+3) {
              width: 70px !important;
              min-width: 70px !important;
              max-width: 70px !important;
            }
            
            /* Header alignment */
            th {
              text-align: center !important;
              font-weight: bold;
              font-size: 7px;
            }
            
            th:nth-child(1), th:nth-child(2) {
              text-align: left !important;
            }
            
            /* Header styling - thick bottom border */
            thead tr {
              border-bottom: 2px solid #000;
            }
            
            /* First two columns left-aligned */
            td:nth-child(1), td:nth-child(2) {
              text-align: left;
            }
            
            /* Numeric columns right-aligned */
            td:nth-child(n+3) {
              text-align: right;
              padding-right: 4px;
            }
            
            /* Header row - bold with top border */
            tr.ttm-header-row td {
              font-weight: bold;
              border-top: 2px solid #000 !important;
              padding-top: 6px;
            }
            
            /* Subtotal row - semibold with thin top border */
            tr.ttm-subtotal-row td {
              font-weight: 600;
              border-top: 1px solid #000 !important;
            }
            
            /* Total row - bold with borders */
            tr.ttm-total-row td {
              font-weight: bold;
              border-top: 1px solid #000 !important;
              border-bottom: 2px solid #000 !important;
            }
            
            /* Margin row - bold with thick borders */
            tr.ttm-margin-row td {
              font-weight: bold;
              border-top: 2px solid #000 !important;
              border-bottom: 2px solid #000 !important;
              padding-top: 4px;
              padding-bottom: 4px;
            }
            
            /* Percentage row - italic, smaller */
            tr.ttm-pct-row td {
              font-style: italic;
              color: #555 !important;
              font-size: 7px;
            }
            
            /* Detail row - normal weight */
            tr.ttm-detail-row td {
              font-weight: normal;
            }
            
            /* Blank row */
            tr.ttm-blank-row {
              height: 6px;
              border-bottom: none;
            }
            tr.ttm-blank-row td {
              border: none !important;
            }
            ` : ''}
            
            /* BS Summary Styled specific styles - line-based, matching TTM P&L (FS01) format */
            ${isBSSummaryStyled ? `
            /* Remove all borders, use lines for structure */
            table {
              border: none !important;
              table-layout: fixed !important;
              width: 100% !important;
            }
            
            th, td {
              border: none !important;
              background: transparent !important;
              color: #000 !important;
            }
            
            /* Column widths matching TTM P&L */
            th:nth-child(1), td:nth-child(1) {
              width: 60px !important;
              min-width: 60px !important;
              max-width: 60px !important;
            }
            
            th:nth-child(2), td:nth-child(2) {
              width: 180px !important;
              min-width: 180px !important;
              max-width: 180px !important;
            }
            
            th:nth-child(n+3), td:nth-child(n+3) {
              width: 70px !important;
              min-width: 70px !important;
              max-width: 70px !important;
            }
            
            /* Header alignment */
            th {
              text-align: center !important;
              font-weight: bold;
              font-size: 7px;
            }
            
            th:nth-child(1), th:nth-child(2) {
              text-align: left !important;
            }
            
            /* Header styling - thick bottom border */
            thead tr {
              border-bottom: 2px solid #000;
            }
            
            /* First two columns left-aligned */
            td:nth-child(1), td:nth-child(2) {
              text-align: left;
            }
            
            /* Numeric columns right-aligned */
            td:nth-child(n+3) {
              text-align: right;
              padding-right: 4px;
            }
            
            /* Header row - bold with top border (section headers like ASSETS, LIABILITIES, EQUITY) */
            tr.bs-header-row td {
              font-weight: bold;
              border-top: 2px solid #000 !important;
              padding-top: 6px;
            }
            
            /* Subtotal row - semibold with thin top border */
            tr.bs-subtotal-row td {
              font-weight: 600;
              border-top: 1px solid #000 !important;
            }
            
            /* Total row - bold with borders (Total Assets, Total Liabilities & Equity) */
            tr.bs-total-row td {
              font-weight: bold;
              border-top: 1px solid #000 !important;
              border-bottom: 2px solid #000 !important;
            }
            
            /* Margin row - bold with thick borders */
            tr.bs-margin-row td {
              font-weight: bold;
              border-top: 2px solid #000 !important;
              border-bottom: 2px solid #000 !important;
              padding-top: 4px;
              padding-bottom: 4px;
            }
            
            /* Detail row - normal weight */
            tr.bs-detail-row td {
              font-weight: normal;
            }
            
            /* Blank row */
            tr.bs-blank-row {
              height: 6px;
              border-bottom: none;
            }
            tr.bs-blank-row td {
              border: none !important;
            }
            ` : ''}
            
            @page {
              size: landscape;
              margin: 0.25in;
            }
            
        @media print { 
          html, body { 
            margin: 0 !important;
            padding: 0.2in !important;
            width: 100% !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .content-wrapper {
            width: 100% !important;
            max-width: 100% !important;
          }
          .no-print { 
            display: none !important; 
          }
          table {
            page-break-inside: auto !important;
            table-layout: fixed !important;
            width: 100% !important;
            max-width: 100% !important;
            font-size: 7px !important;
          }
          thead {
            display: table-header-group;
          }
          tbody {
            display: table-row-group;
          }
          tr {
            page-break-inside: avoid;
            page-break-after: auto;
          }
          th {
            background-color: transparent !important;
            page-break-inside: avoid;
          }
          td {
            page-break-inside: avoid;
          }
          .account-id-col, .account-name-col, .numeric-col {
            overflow: visible !important;
            height: auto;
          }
        }
            
            @media screen {
              body {
                max-width: 1400px;
                margin: 20px auto;
              }
            }
          </style>
        </head>
        <body>
          <button class="no-print" onclick="window.print()" style="position: fixed; top: 10px; right: 10px; z-index: 1000; margin: 0; padding: 10px 20px; background: #007bff; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 14px; box-shadow: 0 2px 4px rgba(0,0,0,0.2);">Print PDF</button>
          <div class="content-wrapper">
            <div class="header">
              <h1>${isTTMPL ? 'Income Statement - TTM Detail' : isTTMPLSummary ? 'Income Statement - TTM Summary' : isBSSummaryStyled ? 'Balance Sheet - TTM Detail' : `${company} - ${statementType}`}</h1>
              ${(isTTMPL || isTTMPLSummary || isBSSummaryStyled) ? `<h2 class="company-subtitle">${(() => {
                const companyNames: Record<string, string> = {
                  'PAS': 'ProActive Solutions USA',
                  'CHA': 'ProChaska',
                  'PCH': 'ProChemicals',
                  'PCS': 'ProCleaning Solutions USA',
                  'CLE': 'ProCleaning Solutions USA',
                  'TRA': 'ProTransport'
                };
                const fullCompanyName = companyNames[company] || company;
                // Only show cost center suffix for P&L reports, not for BS reports
                const costCenterSuffix = !isBSSummaryStyled && costCenter && costCenter !== 'All' && costCenterName 
                  ? ` - ${costCenterName}` 
                  : '';
                return `${fullCompanyName}${costCenterSuffix}`;
              })()}</h2>` : ''}
              <p>Year: ${year} | Month: ${month}</p>
              <p>Generated: ${new Date().toLocaleDateString()}</p>
            </div>
            <table>
              ${isBSDetail ? '' : isPLDetail ? `
              <thead>
                <tr>
                  ${parsedData[0]?.map((header, index) => 
                    `<th style="width: ${scaledWidths[index]}px; min-width: ${scaledWidths[index]}px; max-width: ${scaledWidths[index]}px; text-align: ${index === 0 ? 'left' : 'right'}; padding: ${index === 0 ? '4px 0 4px 20px' : '4px 10px 4px 0'}; font-weight: bold; border-bottom: 1px solid #000;">${header}</th>`
                  ).join('') || ''}
                </tr>
              </thead>
              ` : `
              <thead>
                <tr>
                  ${parsedData[0]?.map((header, index) => {
                    let columnClass = '';
                    if (isDetailTTMReport || isBSSummaryStyled) {
                      columnClass = index === 0 ? 'account-id-col' : (index === 1 ? 'account-name-col' : 'numeric-col');
                    } else if (isTrialBalance) {
                      columnClass = index === 0 ? 'account-id-col' : index === 1 ? 'account-name-col' : 'numeric-col currency';
                    } else {
                      columnClass = index === 0 ? 'first-col' : 'data-col';
                    }
                    return `<th class="${columnClass}" style="width: ${scaledWidths[index]}px; min-width: ${scaledWidths[index]}px; max-width: ${scaledWidths[index]}px;">${header}</th>`;
                  }).join('') || ''}
                </tr>
              </thead>
              `}
              <tbody>
                ${parsedData.slice(1).map((row, index) => {
                  // Filter out unwanted rows for BS Summary
                  if (isBSSummary) {
                    const description = (row[0] || '').toString().trim();
                    
                    // Skip dashed separator rows (e.g., "----------Members' Equity----------")
                    const isDashedSeparator = description.startsWith('---') || description.endsWith('---');
                    if (isDashedSeparator) {
                      return ''; // Skip this row
                    }
                    
                    // Skip EQUITY header row
                    if (description.toUpperCase() === 'EQUITY') {
                      return ''; // Skip this row
                    }
                  }
                  
                  let rowClass = '';
                  let rowType = 'normal';
                  
            if (isBSDetail) {
              rowType = detectBSDetailRowType(row);
              
              // Class headers span all columns
              if (rowType === 'class-header') {
                return `<tr><td colspan="2" class="bs-class-header">${row[0]}</td></tr>`;
              }
              
              // Type headers span all columns with dashes
              if (rowType === 'type-header') {
                const typeName = (row[1] || '').trim();
                const formattedHeader = `------------ ${typeName} ------------`;
                return `<tr><td colspan="2" class="bs-type-header">${formattedHeader}</td></tr>`;
              }
              
              // Blank rows
              if (rowType === 'blank-row') {
                return `<tr><td colspan="2" class="bs-blank-row">&nbsp;</td></tr>`;
              }
              
        // Total rows and account lines - render as 2 columns (skip Account ID)
        if (rowType === 'total-row') {
          const accountName = row[1] || '';
          const isGrandTotal = accountName.includes('TOTAL EQUITY') || 
                              accountName.includes('Total Assets') ||
                              accountName.includes('Total Liabilities');
          rowClass = isGrandTotal ? 'bs-grand-total' : 'bs-total-row';
          
          // Render only Account and Balance columns
          const formattedAccountName = accountName.trim(); // CSS padding-left handles indent
          const balance = formatCurrency(row[2] || '');
          
          return `
            <tr class="${rowClass}">
              <td class="bs-account-name">${formattedAccountName}</td>
              <td class="bs-balance">${balance}</td>
            </tr>
          `;
        } else {
          // Regular account line
          const accountName = row[1] || '';
          const formattedAccountName = accountName.trim(); // Just trim, no indent
          const balance = formatCurrency(row[2] || '');
          
          // Check if next row is a total row
          const nextRow = parsedData.slice(1)[index + 1];
          const isBeforeTotal = nextRow && detectBSDetailRowType(nextRow) === 'total-row';
          const lineClass = isBeforeTotal ? 'bs-account-line before-total' : 'bs-account-line';
          
          return `
            <tr class="${lineClass}">
              <td class="bs-account-name">${formattedAccountName}</td>
              <td class="bs-balance">${balance}</td>
            </tr>
          `;
        }
            }
            
            // TTM P&L row handling (includes TTM Detail, TTM Summary, and P&L Detail TTM)
            if (isTTMPL || isTTMPLSummary || isPLDetailTTM) {
              const ttmRowType = detectTTMPLRowType(row);
              const colCount = row.length;
              
              // Clean the account ID by removing markers (including SUM_ prefixed markers, SUBHEADER, and optional *N suffix)
              const cleanAcctId = (row[0] || '').replace(/^\[(HEADER|SUBHEADER|SUBTOTAL|TOTAL|MARGIN|PCT|SUM_HEADER|SUM_SUBTOTAL|SUM_TOTAL)\](\*\d+)?/, '').trim();
              const description = (row[1] || '').trim();
              
              // Blank rows
              if (ttmRowType === 'blank-row') {
                return `<tr class="ttm-blank-row"><td colspan="${colCount}">&nbsp;</td></tr>`;
              }
              
              // Format numeric cells - no $ sign, commas, 2 decimals, parentheses for negatives
              const formatTTMCell = (val: string | number, isPct: boolean = false) => {
                if (isPct) {
                  const numVal = parseFloat(String(val).replace(/[$,()%]/g, '') || '0');
                  return isNaN(numVal) ? '' : formatPercentage(numVal);
                }
                // Parse the value
                if (val === undefined || val === null || val === '') return '';
                let numValue: number;
                if (typeof val === 'string') {
                  const cleaned = val.replace(/[$,]/g, '').replace(/^\((.+)\)$/, '-$1');
                  numValue = parseFloat(cleaned);
                } else {
                  numValue = val;
                }
                if (isNaN(numValue) || numValue === 0) return '';
                const absValue = Math.abs(numValue);
                const formatted = absValue.toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2
                });
                return numValue < 0 ? `(${formatted})` : formatted;
              };
              
              // Determine row class based on type
              let ttmRowClass = 'ttm-detail-row';
              const isPctRow = ttmRowType === 'pct-row';
              
              switch (ttmRowType) {
                case 'header-row': ttmRowClass = 'ttm-header-row'; break;
                case 'subheader-row': ttmRowClass = 'ttm-subheader-row'; break;
                case 'subtotal-row': ttmRowClass = 'ttm-subtotal-row'; break;
                case 'total-row': ttmRowClass = 'ttm-total-row'; break;
                case 'margin-row': ttmRowClass = 'ttm-margin-row'; break;
                case 'pct-row': ttmRowClass = 'ttm-pct-row'; break;
                default: ttmRowClass = 'ttm-detail-row';
              }
              
              // Generate row with all columns
              const isHeaderRow = ttmRowType === 'header-row';
              const isSubheaderRow = ttmRowType === 'subheader-row';
              
              const cells = row.map((cell, cellIndex) => {
                // Get width, defaulting to auto if scaledWidths doesn't have enough entries
                const widthStyle = scaledWidths[cellIndex] ? `width: ${scaledWidths[cellIndex]}px;` : '';
                
                if (cellIndex === 0) {
                  // Account ID column - clean markers
                  return `<td style="${widthStyle}">${cleanAcctId}</td>`;
                } else if (cellIndex === 1) {
                  // Description column
                  return `<td style="${widthStyle}">${description}</td>`;
                } else {
                  // Numeric columns - header and subheader rows should show blank, not $0
                  if (isHeaderRow || isSubheaderRow) {
                    return `<td style="${widthStyle}"></td>`;
                  }
                  const formattedValue = formatTTMCell(cell, isPctRow);
                  return `<td style="${widthStyle}">${formattedValue}</td>`;
                }
              }).join('');
              
              return `<tr class="${ttmRowClass}">${cells}</tr>`;
            }
            
            // BS Summary Styled row handling (same structure as TTM P&L)
            if (isBSSummaryStyled) {
              const bsRowType = detectBSSummaryStyledRowType(row);
              const colCount = row.length;
              
              // Clean the account ID by removing markers
              const cleanAcctId = (row[0] || '').replace(/^\[(HEADER|SUBTOTAL|TOTAL|MARGIN)\](\*\d+)?/, '').trim();
              const description = (row[1] || '').trim();
              
              // Blank rows
              if (bsRowType === 'blank-row') {
                return `<tr class="bs-blank-row"><td colspan="${colCount}">&nbsp;</td></tr>`;
              }
              
              // Format numeric cells - no $ sign, commas, 2 decimals, parentheses for negatives
              const formatBSCell = (val: string | number) => {
                if (val === undefined || val === null || val === '') return '';
                let numValue: number;
                if (typeof val === 'string') {
                  const cleaned = val.replace(/[$,]/g, '').replace(/^\((.+)\)$/, '-$1');
                  numValue = parseFloat(cleaned);
                } else {
                  numValue = val;
                }
                if (isNaN(numValue) || numValue === 0) return '';
                const absValue = Math.abs(numValue);
                const formatted = absValue.toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2
                });
                return numValue < 0 ? `(${formatted})` : formatted;
              };
              
              // Determine row class based on type
              let bsRowClass = 'bs-detail-row';
              const isHeaderRow = bsRowType === 'header-row';
              
              switch (bsRowType) {
                case 'header-row': bsRowClass = 'bs-header-row'; break;
                case 'subtotal-row': bsRowClass = 'bs-subtotal-row'; break;
                case 'total-row': bsRowClass = 'bs-total-row'; break;
                case 'margin-row': bsRowClass = 'bs-margin-row'; break;
                default: bsRowClass = 'bs-detail-row';
              }
              
              // Generate row with all columns
              const cells = row.map((cell, cellIndex) => {
                const widthStyle = scaledWidths[cellIndex] ? `width: ${scaledWidths[cellIndex]}px;` : '';
                
                if (cellIndex === 0) {
                  // Account ID column - clean markers
                  return `<td style="${widthStyle}">${cleanAcctId}</td>`;
                } else if (cellIndex === 1) {
                  // Description column
                  return `<td style="${widthStyle}">${description}</td>`;
                } else {
                  // Numeric columns - header rows should show blank
                  if (isHeaderRow) {
                    return `<td style="${widthStyle}"></td>`;
                  }
                  const formattedValue = formatBSCell(cell);
                  return `<td style="${widthStyle}">${formattedValue}</td>`;
                }
              }).join('');
              
              return `<tr class="${bsRowClass}">${cells}</tr>`;
            }
            
            let isFirstCostCenter = true;
            
            if (isPLDetail) {
              rowType = detectPLDetailRowType(row);
              
              // Class headers span all columns
              if (rowType === 'class-header') {
                return `<tr><td colspan="6" class="pl-class-header">${row[0]}</td></tr>`;
              }
              
              // Type headers (section headers) span all columns with dashes
              if (rowType === 'section-header') {
                const sectionName = (row[0] || '').trim();
                const formattedHeader = `---------- ${sectionName} ----------`;
                return `<tr><td colspan="6" class="pl-section-header">${formattedHeader}</td></tr>`;
              }
              
              // Cost Center headers span all columns
              if (rowType === 'cost-center-header') {
                const pageBreakStyle = isFirstCostCenter ? '' : 'page-break-before: always; break-before: page;';
                isFirstCostCenter = false;
                return `<tr style="${pageBreakStyle}"><td colspan="6" class="pl-cost-center-header">${row[0]}</td></tr>`;
              }
              
              // Blank rows
              if (rowType === 'blank-row') {
                return `<tr><td colspan="6" class="pl-blank-row">&nbsp;</td></tr>`;
              }
              
              // Helper to detect percentage rows by description
              const rowDesc = (row[0] || '').trim().toLowerCase();
              const isPctRow = rowDesc.includes('%');
              
              // Helper to format numeric cell based on row type
              const formatCell = (val: string | number) => {
                if (isPctRow) {
                  const numVal = parseFloat(String(val).replace(/[$,()]/g, '') || '0');
                  return isNaN(numVal) ? '' : formatPercentage(numVal);
                }
                return formatCurrency(val);
              };
              
              // Type totals
              if (rowType === 'type-total') {
                return `
                  <tr class="pl-type-total">
                    <td class="pl-account-name">${row[0].trim()}</td>
                    <td class="pl-numeric">${formatCell(row[1])}</td>
                    <td class="pl-percent">${row[2] || ''}</td>
                    <td class="pl-numeric">${formatCell(row[3])}</td>
                    <td class="pl-percent">${row[4] || ''}</td>
                    <td class="pl-numeric">${formatCell(row[5])}</td>
                  </tr>
                `;
              }
              
              // Grand totals (bold)
              if (rowType === 'grand-total') {
                return `
                  <tr class="pl-grand-total">
                    <td class="pl-account-name">${row[0].trim()}</td>
                    <td class="pl-numeric">${formatCell(row[1])}</td>
                    <td class="pl-percent">${row[2] || ''}</td>
                    <td class="pl-numeric">${formatCell(row[3])}</td>
                    <td class="pl-percent">${row[4] || ''}</td>
                    <td class="pl-numeric">${formatCell(row[5])}</td>
                  </tr>
                `;
              }
              
              // Regular account line
              const nextRow = parsedData.slice(1)[index + 1];
              const isBeforeTotal = nextRow && detectPLDetailRowType(nextRow) === 'type-total';
              const lineClass = isBeforeTotal ? 'pl-account-line before-total' : 'pl-account-line';
              
              return `
                <tr class="${lineClass}">
                  <td class="pl-account-name">${row[0].trim()}</td>
                  <td class="pl-numeric">${formatCell(row[1])}</td>
                  <td class="pl-percent">${row[2] || ''}</td>
                  <td class="pl-numeric">${formatCell(row[3])}</td>
                  <td class="pl-percent">${row[4] || ''}</td>
                  <td class="pl-numeric">${formatCell(row[5])}</td>
                </tr>
              `;
            }
            
            // For P&L Summary - detect and apply row types
            if (isPLSummary) {
              const rowTypeSummary = detectPLSummaryRowTypeForPrint(row);
              
              if (rowTypeSummary === 'separator') {
                // Render separator row with border
                return `<tr class="separator-row"><td colspan="${row.length}">&nbsp;</td></tr>`;
              }
              
              if (rowTypeSummary === 'total-row') {
                rowClass = 'total-row';
              }
            }
            
            // For BS Summary - detect and apply row types  
            if (isBSSummary) {
              const rowTypeSummary = detectBSSummaryRowTypeForPrint(row);
              
              if (rowTypeSummary === 'separator') {
                // Render separator row with border
                return `<tr class="separator-row"><td colspan="${row.length}">&nbsp;</td></tr>`;
              }
              
              if (rowTypeSummary === 'total-row') {
                rowClass = 'total-row';
              }
            }
            
            // For BS Detail TTM - detect and apply row types
            if (isBSDetailTTM) {
              const rowTypeTTM = detectBSDetailTTMRowType(row);
              
              if (rowTypeTTM === 'separator') {
                return `<tr class="separator-row"><td colspan="${row.length}">&nbsp;</td></tr>`;
              }
              
              if (rowTypeTTM === 'class-header') {
                rowClass = 'class-header-row';
              } else if (rowTypeTTM === 'type-header') {
                rowClass = 'type-header-row';
              } else if (rowTypeTTM === 'grand-total') {
                rowClass = 'grand-total-row';
              } else if (rowTypeTTM === 'total-row') {
                rowClass = 'total-row';
              }
            }
                  
                  return `
                  <tr class="${rowClass}">
                    ${row.map((cell, index) => {
                      let columnClass = '';
                      let cellContent = cell;
                      
                      if (isBSDetail) {
                        if (index === 0) {
                          columnClass = 'account-id-col';
                        } else if (index === 1) {
                          columnClass = 'account-name-col';
                          // Preserve indentation by converting leading spaces to non-breaking spaces
                          const leadingSpaces = cell.match(/^\s*/)?.[0].length || 0;
                          cellContent = '&nbsp;'.repeat(leadingSpaces) + cell.trim();
                        } else {
                          columnClass = 'numeric-col currency';
                          cellContent = formatCurrency(cell);
                        }
                      } else if (isDetailTTMReport) {
                        // Detect row type for P&L Detail TTM
                        if (statementType === 'P&L Detail TTM') {
                          rowType = detectPLDetailTTMRowType(row);
                          
                          // Apply row classes based on type
                          if (rowType === 'separator') {
                            rowClass = 'separator-row';
                          } else if (rowType === 'total-row') {
                            rowClass = 'total-row';
                          } else if (rowType === 'margin-row') {
                            rowClass = 'margin-row';
                          }
                        }
                        
                        if (index === 0) {
                          columnClass = 'account-id-col';
                        } else if (index === 1) {
                          columnClass = 'account-name-col';
                          // Preserve indentation by converting leading spaces to non-breaking spaces
                          const leadingSpaces = cell.match(/^\s*/)?.[0].length || 0;
                          cellContent = '&nbsp;'.repeat(leadingSpaces) + cell.trim();
                        } else {
                          columnClass = 'numeric-col currency';
                          cellContent = formatCurrency(cell);
                        }
                      } else {
                        // Check if this is a percentage row (account name ends with %)
                        const accountName = (row[0] || '').trim();
                        const isPercentageRow = accountName.endsWith('%');
                        
                        if (index === 0) {
                          // First column is always the account name
                          columnClass = 'first-col';
                          cellContent = cell;
                        } else if (cell && !isNaN(parseFloat(cell))) {
                          if (isPercentageRow) {
                            // Format as percentage with one decimal place
                            const numValue = parseFloat(cell);
                            cellContent = `${numValue.toFixed(1)}%`;
                            columnClass = 'data-col';
                          } else {
                            // Format as currency
                            cellContent = formatCurrency(cell);
                            columnClass = 'data-col currency';
                          }
                        } else {
                          columnClass = 'data-col';
                          cellContent = cell;
                        }
                      }
                      
                      return `<td class="${columnClass}" style="width: ${scaledWidths[index]}px; min-width: ${scaledWidths[index]}px; max-width: ${scaledWidths[index]}px;" title="${cell.trim()}">${cellContent}</td>`;
                    }).join('')}
                  </tr>
                `;
                }).join('')}
              </tbody>
            </table>
          </div>
          
        </body>
      </html>
    `;
    
    printWindow.document.write(htmlContent);
    printWindow.document.close();
    printWindow.focus();
  } catch (error) {
    console.error('Error generating print view:', error);
    throw new Error('Failed to generate print view. Please try again.');
  }
};

// Rep Customer Details Export Functions
export interface RepCustomerExportData {
  customerDetails?: RepCustomerDetail[];
  allRepsData?: {[repId: string]: RepCustomerDetail[]};
  selectedRepId: string;
  selectedRepName?: string;
  currentYear?: number;
  currentPeriod?: number;
  periodHeader: string;
}

// CSV Export for Rep Customer Details
export const exportRepCustomerToCSV = (data: RepCustomerExportData) => {
  try {
    const { customerDetails, allRepsData, selectedRepId, selectedRepName, currentYear, currentPeriod, periodHeader } = data;
    
    // Metadata rows
    const reportTitle = selectedRepId === 'ALL' ? 'Rep Customer Details - All Reps' : `Rep Customer Details - ${selectedRepName || selectedRepId}`;
    const metadataRows = [
      [reportTitle],
      [`Period: ${periodHeader} | Year: ${currentYear || 'N/A'}`],
      [`Generated: ${new Date().toLocaleDateString()}`],
      [], // Empty row
    ];

    // Header row
    const headers = [
      'Rep ID', 'Rep Name', 'Customer Name', periodHeader, 'YTD Sales', 
      `${currentYear ? currentYear - 1 : 'Prev'} YTD Sales`, 'YoY Δ %', 'YTD Margin', 'Margin %'
    ];

    const csvRows = [...metadataRows, headers];

    if (selectedRepId === 'ALL' && allRepsData) {
      // Export all reps data with subtotals
      Object.entries(allRepsData).forEach(([repId, customers]) => {
        customers.forEach(customer => {
          csvRows.push([
            customer.repID,
            customer.repName,
            customer.customerName,
            formatCurrency(customer.periodSales),
            formatCurrency(customer.ytdSales),
            formatCurrency(customer.prevYtdSales),
            formatPercentage(customer.yoyPercentage),
            formatCurrency(customer.ytdMargin),
            formatPercentage(customer.marginPercentage)
          ]);
        });

        // Add subtotal row
        const repTotals = customers.reduce((totals, customer) => ({
          periodSales: totals.periodSales + customer.periodSales,
          ytdSales: totals.ytdSales + customer.ytdSales,
          prevYtdSales: totals.prevYtdSales + customer.prevYtdSales,
          ytdMargin: totals.ytdMargin + customer.ytdMargin,
        }), { periodSales: 0, ytdSales: 0, prevYtdSales: 0, ytdMargin: 0 });

        const yoyPercentage = repTotals.prevYtdSales > 0 ? ((repTotals.ytdSales - repTotals.prevYtdSales) / repTotals.prevYtdSales * 100) : 0;
        const marginPercentage = repTotals.ytdSales > 0 ? (repTotals.ytdMargin / repTotals.ytdSales * 100) : 0;

        csvRows.push([
          repId,
          `Subtotal - ${customers[0]?.repName || ''}`,
          '',
          formatCurrency(repTotals.periodSales),
          formatCurrency(repTotals.ytdSales),
          formatCurrency(repTotals.prevYtdSales),
          formatPercentage(yoyPercentage),
          formatCurrency(repTotals.ytdMargin),
          formatPercentage(marginPercentage)
        ]);
        csvRows.push([]); // Empty row between reps
      });

      // Add grand total
      const grandTotals = Object.values(allRepsData).flat().reduce((totals, customer) => ({
        periodSales: totals.periodSales + customer.periodSales,
        ytdSales: totals.ytdSales + customer.ytdSales,
        prevYtdSales: totals.prevYtdSales + customer.prevYtdSales,
        ytdMargin: totals.ytdMargin + customer.ytdMargin,
      }), { periodSales: 0, ytdSales: 0, prevYtdSales: 0, ytdMargin: 0 });

      const grandYoyPercentage = grandTotals.prevYtdSales > 0 ? ((grandTotals.ytdSales - grandTotals.prevYtdSales) / grandTotals.prevYtdSales * 100) : 0;
      const grandMarginPercentage = grandTotals.ytdSales > 0 ? (grandTotals.ytdMargin / grandTotals.ytdSales * 100) : 0;

      csvRows.push([
        '',
        'Grand Total - All Reps',
        '',
        formatCurrency(grandTotals.periodSales),
        formatCurrency(grandTotals.ytdSales),
        formatCurrency(grandTotals.prevYtdSales),
        formatPercentage(grandYoyPercentage),
        formatCurrency(grandTotals.ytdMargin),
        formatPercentage(grandMarginPercentage)
      ]);
    } else if (customerDetails) {
      // Export single rep data
      customerDetails.forEach(customer => {
        csvRows.push([
          customer.repID,
          customer.repName,
          customer.customerName,
          formatCurrency(customer.periodSales),
          formatCurrency(customer.ytdSales),
          formatCurrency(customer.prevYtdSales),
          formatPercentage(customer.yoyPercentage),
          formatCurrency(customer.ytdMargin),
          formatPercentage(customer.marginPercentage)
        ]);
      });

      // Add total row
      if (customerDetails.length > 0) {
        const totals = customerDetails.reduce((totals, customer) => ({
          periodSales: totals.periodSales + customer.periodSales,
          ytdSales: totals.ytdSales + customer.ytdSales,
          prevYtdSales: totals.prevYtdSales + customer.prevYtdSales,
          ytdMargin: totals.ytdMargin + customer.ytdMargin,
        }), { periodSales: 0, ytdSales: 0, prevYtdSales: 0, ytdMargin: 0 });

        const yoyPercentage = totals.prevYtdSales > 0 ? ((totals.ytdSales - totals.prevYtdSales) / totals.prevYtdSales * 100) : 0;
        const marginPercentage = totals.ytdSales > 0 ? (totals.ytdMargin / totals.ytdSales * 100) : 0;

        csvRows.push([]);
        csvRows.push([
          customerDetails[0].repID,
          `Total - ${customerDetails[0].repName}`,
          '',
          formatCurrency(totals.periodSales),
          formatCurrency(totals.ytdSales),
          formatCurrency(totals.prevYtdSales),
          formatPercentage(yoyPercentage),
          formatCurrency(totals.ytdMargin),
          formatPercentage(marginPercentage)
        ]);
      }
    }

    // Convert to CSV string
    const csvContent = csvRows.map(row => 
      row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')
    ).join('\n');

    // Generate filename
    const repName = selectedRepId === 'ALL' ? 'AllReps' : (selectedRepName || selectedRepId).replace(/[^a-zA-Z0-9]/g, '');
    const filename = `RepCustomerDetails_${repName}_${currentPeriod || 'Period'}_${currentYear || 'Year'}.csv`;

    // Create and download file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Error generating CSV:', error);
    throw new Error('Failed to generate CSV file. Please try again.');
  }
};

// Native CSV Export for Rep Customer Details (XLSX replacement)
export const exportRepCustomerToXLSX = (data: RepCustomerExportData) => {
  try {
    const { customerDetails, allRepsData, selectedRepId, selectedRepName, currentYear, currentPeriod, periodHeader } = data;
    
    // Create CSV content using native JavaScript
    const headers = [
      'Rep ID', 'Rep Name', 'Customer Name', periodHeader, 'YTD Sales', 
      `${currentYear ? currentYear - 1 : 'Prev'} YTD Sales`, 'YoY Δ %', 'YTD Margin', 'Margin %'
    ];

    let csvRows: string[] = [];
    csvRows.push(headers.join(','));

    if (selectedRepId === 'ALL' && allRepsData) {
      // Export all reps data
      Object.entries(allRepsData).forEach(([repId, customers]) => {
        // Add rep header
        csvRows.push(`"Rep ${repId}","","","","","","","",""`);
        
        customers.forEach(customer => {
          const row = [
            `"${customer.repID || ''}"`,
            `"${customer.repName || ''}"`,
            `"${customer.customerName || ''}"`,
            `"${formatCurrency(customer.periodSales)}"`,
            `"${formatCurrency(customer.ytdSales)}"`,
            `"${formatCurrency(customer.prevYtdSales)}"`,
            `"${formatPercentage(customer.yoyPercentage)}"`,
            `"${formatCurrency(customer.ytdMargin)}"`,
            `"${formatPercentage(customer.marginPercentage)}"`
          ];
          csvRows.push(row.join(','));
        });

        // Add subtotal for rep
        const repTotals = customers.reduce((totals, customer) => ({
          periodSales: totals.periodSales + customer.periodSales,
          ytdSales: totals.ytdSales + customer.ytdSales,
          prevYtdSales: totals.prevYtdSales + customer.prevYtdSales,
          ytdMargin: totals.ytdMargin + customer.ytdMargin,
        }), { periodSales: 0, ytdSales: 0, prevYtdSales: 0, ytdMargin: 0 });

        const yoyPercentage = repTotals.prevYtdSales > 0 ? ((repTotals.ytdSales - repTotals.prevYtdSales) / repTotals.prevYtdSales * 100) : 0;
        const marginPercentage = repTotals.ytdSales > 0 ? (repTotals.ytdMargin / repTotals.ytdSales * 100) : 0;

        csvRows.push(`"${repId}","Total - ${customers[0]?.repName || ''}","","${formatCurrency(repTotals.periodSales)}","${formatCurrency(repTotals.ytdSales)}","${formatCurrency(repTotals.prevYtdSales)}","${formatPercentage(yoyPercentage)}","${formatCurrency(repTotals.ytdMargin)}","${formatPercentage(marginPercentage)}"`);
        csvRows.push(''); // Empty line between reps
      });
    } else if (customerDetails) {
      // Export single rep data
      customerDetails.forEach(customer => {
        const row = [
          `"${customer.repID || ''}"`,
          `"${customer.repName || ''}"`,
          `"${customer.customerName || ''}"`,
          `"${formatCurrency(customer.periodSales)}"`,
          `"${formatCurrency(customer.ytdSales)}"`,
          `"${formatCurrency(customer.prevYtdSales)}"`,
          `"${formatPercentage(customer.yoyPercentage)}"`,
          `"${formatCurrency(customer.ytdMargin)}"`,
          `"${formatPercentage(customer.marginPercentage)}"`
        ];
        csvRows.push(row.join(','));
      });
    }

    // Create and download CSV file using native browser APIs
    const csvContent = csvRows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const downloadUrl = window.URL.createObjectURL(blob);
    
    // Create temporary link and trigger download
    const link = document.createElement('a');
    link.href = downloadUrl;
    const repName = selectedRepId === 'ALL' ? 'AllReps' : (selectedRepName || selectedRepId).replace(/[^a-zA-Z0-9]/g, '');
    link.download = `RepCustomerDetails_${repName}_${currentPeriod || 'Period'}_${currentYear || 'Year'}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    // Clean up the blob URL
    window.URL.revokeObjectURL(downloadUrl);
  } catch (error) {
    console.error('Error generating CSV:', error);
    throw new Error('Failed to generate CSV file. Please try again.');
  }
};

// PDF Export for Rep Customer Details (using native browser print)
export const exportRepCustomerToPDF = (data: RepCustomerExportData) => {
  try {
    const { customerDetails, allRepsData, selectedRepId, selectedRepName, currentYear, currentPeriod, periodHeader } = data;
    
    // Create a new window for printing
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      throw new Error('Popup blocked. Please allow popups for this site.');
    }
    
    // Build table rows HTML
    let tableRowsHTML = '';
    
    if (selectedRepId === 'ALL' && allRepsData) {
      // Add all reps data with subtotals
      Object.entries(allRepsData).forEach(([repId, customers]) => {
        customers.forEach(customer => {
          tableRowsHTML += `
            <tr>
              <td>${customer.repID}</td>
              <td>${customer.repName}</td>
              <td>${customer.customerName}</td>
              <td class="currency">${formatCurrency(customer.periodSales)}</td>
              <td class="currency">${formatCurrency(customer.ytdSales)}</td>
              <td class="currency">${formatCurrency(customer.prevYtdSales)}</td>
              <td class="currency">${formatPercentage(customer.yoyPercentage)}</td>
              <td class="currency">${formatCurrency(customer.ytdMargin)}</td>
              <td class="currency">${formatPercentage(customer.marginPercentage)}</td>
            </tr>
          `;
        });

        // Add subtotal row
        const repTotals = customers.reduce((totals, customer) => ({
          periodSales: totals.periodSales + customer.periodSales,
          ytdSales: totals.ytdSales + customer.ytdSales,
          prevYtdSales: totals.prevYtdSales + customer.prevYtdSales,
          ytdMargin: totals.ytdMargin + customer.ytdMargin,
        }), { periodSales: 0, ytdSales: 0, prevYtdSales: 0, ytdMargin: 0 });

        const yoyPercentage = repTotals.prevYtdSales > 0 ? ((repTotals.ytdSales - repTotals.prevYtdSales) / repTotals.prevYtdSales * 100) : 0;
        const marginPercentage = repTotals.ytdSales > 0 ? (repTotals.ytdMargin / repTotals.ytdSales * 100) : 0;

        tableRowsHTML += `
          <tr class="subtotal-row">
            <td>${repId}</td>
            <td><strong>Subtotal - ${customers[0]?.repName || ''}</strong></td>
            <td></td>
            <td class="currency"><strong>${formatCurrency(repTotals.periodSales)}</strong></td>
            <td class="currency"><strong>${formatCurrency(repTotals.ytdSales)}</strong></td>
            <td class="currency"><strong>${formatCurrency(repTotals.prevYtdSales)}</strong></td>
            <td class="currency"><strong>${formatPercentage(yoyPercentage)}</strong></td>
            <td class="currency"><strong>${formatCurrency(repTotals.ytdMargin)}</strong></td>
            <td class="currency"><strong>${formatPercentage(marginPercentage)}</strong></td>
          </tr>
          <tr class="spacer"><td colspan="9"></td></tr>
        `;
      });

      // Add grand total
      const grandTotals = Object.values(allRepsData).flat().reduce((totals, customer) => ({
        periodSales: totals.periodSales + customer.periodSales,
        ytdSales: totals.ytdSales + customer.ytdSales,
        prevYtdSales: totals.prevYtdSales + customer.prevYtdSales,
        ytdMargin: totals.ytdMargin + customer.ytdMargin,
      }), { periodSales: 0, ytdSales: 0, prevYtdSales: 0, ytdMargin: 0 });

      const grandYoyPercentage = grandTotals.prevYtdSales > 0 ? ((grandTotals.ytdSales - grandTotals.prevYtdSales) / grandTotals.prevYtdSales * 100) : 0;
      const grandMarginPercentage = grandTotals.ytdSales > 0 ? (grandTotals.ytdMargin / grandTotals.ytdSales * 100) : 0;

      tableRowsHTML += `
        <tr class="grand-total-row">
          <td></td>
          <td><strong>Grand Total - All Reps</strong></td>
          <td></td>
          <td class="currency"><strong>${formatCurrency(grandTotals.periodSales)}</strong></td>
          <td class="currency"><strong>${formatCurrency(grandTotals.ytdSales)}</strong></td>
          <td class="currency"><strong>${formatCurrency(grandTotals.prevYtdSales)}</strong></td>
          <td class="currency"><strong>${formatPercentage(grandYoyPercentage)}</strong></td>
          <td class="currency"><strong>${formatCurrency(grandTotals.ytdMargin)}</strong></td>
          <td class="currency"><strong>${formatPercentage(grandMarginPercentage)}</strong></td>
        </tr>
      `;
    } else if (customerDetails) {
      // Single rep data
      customerDetails.forEach(customer => {
        tableRowsHTML += `
          <tr>
            <td>${customer.repID}</td>
            <td>${customer.repName}</td>
            <td>${customer.customerName}</td>
            <td class="currency">${formatCurrency(customer.periodSales)}</td>
            <td class="currency">${formatCurrency(customer.ytdSales)}</td>
            <td class="currency">${formatCurrency(customer.prevYtdSales)}</td>
            <td class="currency">${formatPercentage(customer.yoyPercentage)}</td>
            <td class="currency">${formatCurrency(customer.ytdMargin)}</td>
            <td class="currency">${formatPercentage(customer.marginPercentage)}</td>
          </tr>
        `;
      });

      // Add total row for single rep
      if (customerDetails.length > 0) {
        const totals = customerDetails.reduce((totals, customer) => ({
          periodSales: totals.periodSales + customer.periodSales,
          ytdSales: totals.ytdSales + customer.ytdSales,
          prevYtdSales: totals.prevYtdSales + customer.prevYtdSales,
          ytdMargin: totals.ytdMargin + customer.ytdMargin,
        }), { periodSales: 0, ytdSales: 0, prevYtdSales: 0, ytdMargin: 0 });

        const yoyPercentage = totals.prevYtdSales > 0 ? ((totals.ytdSales - totals.prevYtdSales) / totals.prevYtdSales * 100) : 0;
        const marginPercentage = totals.ytdSales > 0 ? (totals.ytdMargin / totals.ytdSales * 100) : 0;

        tableRowsHTML += `
          <tr class="spacer"><td colspan="9"></td></tr>
          <tr class="total-row">
            <td>${customerDetails[0].repID}</td>
            <td><strong>Total - ${customerDetails[0].repName}</strong></td>
            <td></td>
            <td class="currency"><strong>${formatCurrency(totals.periodSales)}</strong></td>
            <td class="currency"><strong>${formatCurrency(totals.ytdSales)}</strong></td>
            <td class="currency"><strong>${formatCurrency(totals.prevYtdSales)}</strong></td>
            <td class="currency"><strong>${formatPercentage(yoyPercentage)}</strong></td>
            <td class="currency"><strong>${formatCurrency(totals.ytdMargin)}</strong></td>
            <td class="currency"><strong>${formatPercentage(marginPercentage)}</strong></td>
          </tr>
        `;
      }
    }
    
    // Generate HTML content
    const reportTitle = selectedRepId === 'ALL' ? 'Rep Customer Details - All Reps' : `Rep Customer Details - ${selectedRepName || selectedRepId}`;
    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>${reportTitle}</title>
          <style>
            @page { 
              size: letter portrait;
              margin: 0.25in 0.2in;
            }
            
            body { 
              font-family: Arial, sans-serif; 
              margin: 0;
              padding: 8px;
              font-size: 10px;
            }
            
            .header { 
              margin-bottom: 12px; 
            }
            
            .header h1 { 
              margin: 0; 
              font-size: 16px;
              font-weight: bold;
            }
            
            .header p { 
              margin: 3px 0; 
              color: #666; 
              font-size: 10px;
            }
            
            table { 
              width: 100%; 
              border-collapse: collapse; 
              margin-top: 12px; 
              font-size: 10px;
              table-layout: fixed;
            }
            
            th, td { 
              border: 1px solid #ddd; 
              padding: 4px 2px;
              text-align: left; 
              overflow: hidden;
              text-overflow: ellipsis;
              white-space: nowrap;
            }
            
            th:nth-child(1), td:nth-child(1) { width: 6%; text-align: center; }
            th:nth-child(2), td:nth-child(2) { width: 13%; }
            th:nth-child(3), td:nth-child(3) { width: 20%; }
            th:nth-child(4), td:nth-child(4) { width: 11%; text-align: right; }
            th:nth-child(5), td:nth-child(5) { width: 11%; text-align: right; }
            th:nth-child(6), td:nth-child(6) { width: 11%; text-align: right; }
            th:nth-child(7), td:nth-child(7) { width: 8%; text-align: right; }
            th:nth-child(8), td:nth-child(8) { width: 11%; text-align: right; }
            th:nth-child(9), td:nth-child(9) { width: 9%; text-align: right; }
            
            th { 
              background-color: #f5f5f5; 
              font-weight: bold; 
              font-size: 9px;
              padding: 4px 2px;
            }
            
            .currency { 
              text-align: right; 
              font-family: 'Courier New', monospace;
            }
            
            .subtotal-row, .total-row, .grand-total-row { 
              background-color: #f0f0f0; 
              font-weight: bold;
              page-break-inside: avoid;
            }
            
            .spacer { 
              height: 6px;
              border: none; 
            }
            
            .spacer td { 
              border: none; 
            }
            
            @media print { 
              body { 
                margin: 0;
                padding: 8px;
              }
              .no-print { 
                display: none; 
              }
              @page {
                size: letter portrait;
                margin: 0.25in 0.2in;
              }
              tr { 
                page-break-inside: avoid; 
              }
              .spacer {
                page-break-after: auto;
              }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>${reportTitle}</h1>
            <p>Period: ${periodHeader} | Year: ${currentYear || 'N/A'}</p>
            <p>Generated: ${new Date().toLocaleDateString()}</p>
          </div>
          <table>
            <thead>
              <tr>
                <th>Rep ID</th>
                <th>Rep Name</th>
                <th>Customer Name</th>
                <th>${periodHeader}</th>
                <th>YTD Sales</th>
                <th>${currentYear ? currentYear - 1 : 'Prev'} YTD</th>
                <th>YoY Δ %</th>
                <th>YTD Margin</th>
                <th>Margin %</th>
              </tr>
            </thead>
            <tbody>
              ${tableRowsHTML}
            </tbody>
          </table>
          <button class="no-print" onclick="window.print()" style="margin-top: 20px; padding: 10px 20px; background: #007bff; color: white; border: none; border-radius: 4px; cursor: pointer;">Print PDF</button>
        </body>
      </html>
    `;
    
    printWindow.document.write(htmlContent);
    printWindow.document.close();
    printWindow.focus();
  } catch (error) {
    console.error('Error generating print view:', error);
    throw new Error('Failed to generate print view. Please try again.');
  }
};

/**
 * Export TTM COGS Adjustments data to CSV
 */
export const exportTTMCOGSAdjToCSV = (
  data: Array<{ month: string; totalCOGSAdj: number }>,
  company: string,
  year: number,
  month: number
) => {
  try {
    // Create CSV header
    const header = ['Month', 'COGS Adjustments'];
    
    // Create CSV rows
    const rows = data.map(item => [
      item.month,
      item.totalCOGSAdj.toFixed(2)
    ]);
    
    // Combine header and rows
    const csvData = [
      [`${company} - TTM COGS Adjustments`],
      [`Period Ending: ${year}-${month.toString().padStart(2, '0')}`],
      [`Generated: ${new Date().toLocaleString()}`],
      [],
      header,
      ...rows
    ];
    
    // Convert to CSV string
    const csvContent = csvData.map(row => 
      row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')
    ).join('\n');
    
    // Create and download file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', `${company}_TTM_COGS_Adj_${year}_${month}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Error exporting COGS Adjustments CSV:', error);
    throw new Error('Failed to export COGS Adjustments data to CSV.');
  }
};

/**
 * Export TTM Inventory by Type data to CSV
 */
export const exportTTMInventoryByTypeToCSV = (
  data: Array<Record<string, any>>,
  company: string,
  year: number,
  month: number
) => {
  try {
    if (data.length === 0) {
      throw new Error('No data available to export');
    }
    
    // Get all columns (month + inventory types)
    const columns = Object.keys(data[0]);
    const monthColumn = 'month';
    const inventoryTypes = columns.filter(col => col !== monthColumn);
    
    // Create CSV header
    const header = ['Month', ...inventoryTypes];
    
    // Create CSV rows
    const rows = data.map(item => [
      item.month,
      ...inventoryTypes.map(type => (item[type] || 0).toFixed(2))
    ]);
    
    // Combine header and rows
    const csvData = [
      [`${company} - TTM Inventory by Type`],
      [`Period Ending: ${year}-${month.toString().padStart(2, '0')}`],
      [`Generated: ${new Date().toLocaleString()}`],
      [],
      header,
      ...rows
    ];
    
    // Convert to CSV string
    const csvContent = csvData.map(row => 
      row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')
    ).join('\n');
    
    // Create and download file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', `${company}_TTM_Inventory_By_Type_${year}_${month}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Error exporting Inventory by Type CSV:', error);
    throw new Error('Failed to export Inventory by Type data to CSV.');
  }
};

/**
 * Export Inventory Detailed Data to CSV
 */
export const exportInventoryDetailedDataToCSV = (
  data: Array<{
    GLAcctInv: string;
    Descr: string;
    ItemId: string;
    LocId: string;
    ItemDescr: string;
    ProductLine: string;
    SalesCat: string;
    BalanceQty: number;
    TotalValue_Standard: number;
    TotalValue_Average: number;
    TotalValue_Last: number;
    TotalValue_Base: number;
    TotalValue_Landed: number;
    TotalValue_FIFO: number;
  }>,
  company: string,
  year: number,
  month: number,
  costingMethod: string,
  filters?: {
    inventoryType?: string;
    productLine?: string;
    salesCategory?: string;
  }
) => {
  try {
    if (data.length === 0) {
      throw new Error('No data available to export');
    }

    // Determine which value column to use based on costing method (default to FIFO)
    const getValueForMethod = (item: typeof data[0]) => {
      switch (costingMethod) {
        case 'Standard': return item.TotalValue_Standard;
        case 'Average': return item.TotalValue_Average;
        case 'Last': return item.TotalValue_Last;
        case 'Base': return item.TotalValue_Base;
        case 'Landed': return item.TotalValue_Landed;
        case 'FIFO':
        default: return item.TotalValue_FIFO;
      }
    };

    // Create metadata header
    const metadata = [
      [`Inventory Detail - ${company} - ${costingMethod} Cost`],
      [`Year: ${year}`],
      [`Month: ${month}`],
      [`Costing Method: ${costingMethod}`],
    ];

    // Add filters if applied
    const filtersApplied = [];
    if (filters?.inventoryType) filtersApplied.push(`Inventory Type: ${filters.inventoryType}`);
    if (filters?.productLine) filtersApplied.push(`Product Line: ${filters.productLine}`);
    if (filters?.salesCategory) filtersApplied.push(`Sales Category: ${filters.salesCategory}`);
    
    if (filtersApplied.length > 0) {
      metadata.push([`Filters Applied: ${filtersApplied.join(', ')}`]);
    }

    metadata.push(
      [`Generated: ${new Date().toLocaleString()}`],
      [`Total Items: ${data.length}`],
      [] // Empty row
    );

    // Create header row
    const headers = [
      'GL Account',
      'GL Description',
      'Item ID',
      'Item Description',
      'Product Line',
      'Sales Category',
      'Location',
      'Quantity',
      'Value'
    ];

    // Create data rows
    const dataRows = data.map(item => [
      item.GLAcctInv,
      item.Descr,
      item.ItemId,
      item.ItemDescr,
      item.ProductLine || '',
      item.SalesCat || '',
      item.LocId,
      item.BalanceQty.toFixed(2),
      getValueForMethod(item).toFixed(2)
    ]);

    // Calculate totals
    const totalQty = data.reduce((sum, item) => sum + item.BalanceQty, 0);
    const totalValue = data.reduce((sum, item) => sum + getValueForMethod(item), 0);

    // Add totals row
    const totalsRow = [
      'Totals:',
      '',
      '',
      '',
      '',
      '',
      '',
      totalQty.toFixed(2),
      totalValue.toFixed(2)
    ];

    // Combine all rows
    const csvData = [
      ...metadata,
      headers,
      ...dataRows,
      totalsRow
    ];

    // Convert to CSV string
    const csvContent = csvData.map(row => 
      row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')
    ).join('\n');

    // Create and download file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    const timestamp = new Date().toISOString().split('T')[0];
    link.setAttribute('href', url);
    link.setAttribute('download', `inventory_detail_${company}_${year}_${month}_${costingMethod}_${timestamp}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Error exporting Inventory Detail CSV:', error);
    throw new Error('Failed to export Inventory Detail data to CSV.');
  }
};