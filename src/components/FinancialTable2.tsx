import { formatCurrency, parseCSV } from '../utils/formatters';
import { CompanyData2 } from '../utils/incomeStatementProcessor2';

interface FinancialTableProps {
  data: CompanyData2;
  reportType?: string;
  onCellClick?: (cellData: {
    acctId?: string;
    acctType?: string;
    description: string;
    value: number;
    columnIndex: number;
  }) => void;
}

export function FinancialTable2({ data, reportType, onCellClick }: FinancialTableProps) {
  const parsedCsv = parseCSV(data.csv);
  const headers = parsedCsv[0];
  const rows = parsedCsv.slice(1);

  // Check if this table has Account ID column
  const hasAccountId = headers[0] === 'Account ID';
  
  // Determine if this is a summary report (many columns) or detail report (fewer columns)
  const isSummaryReport = headers.length > 10;
  
  // Determine if this is Trial Balance
  const isTrialBalance = reportType === 'Trial Balance';
  
  // Determine if this is a detail report (P&L Detail, BS Detail, or Cost Center)
  const isDetailReport = reportType === 'BS Detail' || reportType === 'P&L Detail' || reportType === 'Cost Center';
  
  // Identify P&L Detail specifically for styling
  const isPLDetail = reportType === 'P&L Detail';
  
  // Identify TTM styled reports that use unified marker system
  const isTTMDetailMode = reportType === 'TTM P&L' || reportType === 'BS Summary Styled' || reportType === 'P&L Detail TTM';
  const isTTMSummaryMode = reportType === 'TTM P&L Summary';
  const isTTMStyledReport = isTTMDetailMode || isTTMSummaryMode;
  
  // Legacy aliases for backward compatibility (to be removed after full refactor)
  const isBaseAccountPL = reportType === 'TTM P&L';
  const isBaseAccountPLSummary = reportType === 'TTM P&L Summary';
  const isBSSummaryStyled = reportType === 'BS Summary Styled';
  
  // Determine if this is BS Summary or P&L Summary (no header rows needed)
  const isBSSummary = reportType === 'BS Summary';
  const isPLSummary = reportType === 'P&L Summary';
  
  // Helper function to handle cell clicks
  const handleCellClick = (row: string[], cellIndex: number, value: string) => {
    if (!onCellClick) return;
    
    // Don't allow clicks on header rows, total rows, or non-numeric cells
    const descriptionIndex = hasAccountId ? 1 : 0;
    const description = row[descriptionIndex] || '';
    const isSubItem = description.startsWith('  ');
    const isHeaderRow = hasAccountId
      ? ((row[0] || '').trim() === '' || row[0] === row[1]) && (row[1] || '').trim() !== '' && row.slice(2).every(cell => !cell || (cell || '').trim() === '' || cell === '$0' || cell === '0')
      : row.slice(1).every(cell => !cell || (cell || '').trim() === '' || cell === '$0' || cell === '0');
    const isTotalRow = description.toLowerCase().startsWith('total ') ||
                      description.toLowerCase().includes('net income') ||
                      description.toLowerCase().includes('gross margin') ||
                      description.toLowerCase().includes('operating income') ||
                      description.toLowerCase().includes('income before tax') ||
                      description.toLowerCase().includes('profit margin');
    
    if (isHeaderRow || isTotalRow) return;
    if (cellIndex === 0) return; // Don't click on account ID/description column
    
    const numericValue = parseFloat(value.replace(/[$,()]/g, '').replace('-', '0')) || 0;
    
    // Extract account ID for detail reports (first column)
    const acctId = hasAccountId ? row[0] : undefined;
    
    // For summary reports, extract account type from description
    const acctType = !hasAccountId ? (description || '').trim() : undefined;
    
    onCellClick({
      acctId,
      acctType,
      description: (description || '').trim(),
      value: numericValue,
      columnIndex: cellIndex
    });
  };
  
  const textSize = isSummaryReport ? 'text-xs' : 'text-xs lg:text-sm';
  
  // Apply 40% reduced padding for Trial Balance and Detail reports, normal padding for all other reports
  const cellPadding = isSummaryReport 
    ? 'px-1 py-1.5' 
    : isTrialBalance || isDetailReport
      ? 'px-1 sm:px-2 py-0.5 sm:py-1.5'
      : 'px-1 sm:px-2 py-1.5 sm:py-2.5';
  
  const headerPadding = isSummaryReport 
    ? 'px-1 py-2' 
    : isTrialBalance || isDetailReport
      ? 'px-1 sm:px-2 py-1 sm:py-2'
      : 'px-1 sm:px-2 py-2 sm:py-3';

  // For Cost Center reports, suppress empty sections
  const descriptionIndex = hasAccountId ? 1 : 0;
  const visibleRows = new Set<number>();
  
  if (reportType === 'Cost Center' || reportType === 'BS Detail' || reportType === 'BS Detail TTM') {
    // Helper function to check if a section has any data rows with non-zero values
    const hasDataInSection = (startIndex: number): boolean => {
      for (let i = startIndex + 1; i < rows.length; i++) {
        const currentRow = rows[i];
        const currentDesc = currentRow[descriptionIndex] || '';
        
        // Check if we hit another header or Cost Center header
        const isNextHeader = hasAccountId
          ? ((currentRow[0] || '').trim() === '' || currentRow[0] === currentRow[1] || (currentRow[1] || '').startsWith('Cost Center:')) && 
            (currentRow[1] || '').trim() !== '' && 
            currentRow.slice(2).every(cell => !cell || (cell || '').trim() === '' || cell === '$0' || cell === '0' || cell === '%')
          : ((currentDesc || '').trim() !== '' && currentRow.slice(1).every(cell => !cell || (cell || '').trim() === '' || cell === '$0' || cell === '0' || cell === '%'));
        
        // Check if blank separator row
        const isNextBlank = (currentDesc || '').trim() === '' && 
          currentRow.slice(hasAccountId ? 2 : 1).every(cell => !cell || (cell || '').trim() === '' || cell === '%');
        
        // If we hit another header or blank, section ends
        if (isNextHeader || isNextBlank) break;
        
        // Check if this row has any non-zero values (skip first 2 columns: Account ID and Description)
        const hasValues = currentRow.slice(hasAccountId ? 2 : 1).some(cell => {
          if (!cell || (cell || '').trim() === '' || cell === '%') return false;
          const val = parseFloat((cell || '').replace(/[$,()%]/g, ''));
          return !isNaN(val) && val !== 0;
        });
        
        if (hasValues) return true;
      }
      return false;
    };
    
    // Build set of visible row indices
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const desc = row[descriptionIndex] || '';
      
      // Check if this is a header row
      const isHeader = hasAccountId
        ? ((row[0] || '').trim() === '' || row[0] === row[1] || (row[1] || '').startsWith('Cost Center:')) && 
          (row[1] || '').trim() !== '' && 
          row.slice(2).every(cell => !cell || (cell || '').trim() === '' || cell === '$0' || cell === '0' || cell === '%')
        : ((desc || '').trim() !== '' && row.slice(1).every(cell => !cell || (cell || '').trim() === '' || cell === '$0' || cell === '0' || cell === '%'));
      
      // Cost Center headers are always shown
      if ((desc || '').startsWith('Cost Center:')) {
        visibleRows.add(i);
        continue;
      }
      
      // For section headers, only show if the section has data
      if (isHeader) {
        if (hasDataInSection(i)) {
          visibleRows.add(i);
        }
      } else {
        // For data rows, check if their parent section is visible by looking backwards
        let parentSectionVisible = false;
        for (let j = i - 1; j >= 0; j--) {
          const prevRow = rows[j];
          const prevDesc = prevRow[descriptionIndex] || '';
          const isPrevHeader = hasAccountId
            ? ((prevRow[0] || '').trim() === '' || prevRow[0] === prevRow[1] || (prevRow[1] || '').startsWith('Cost Center:')) && 
              (prevRow[1] || '').trim() !== '' && 
              prevRow.slice(2).every(cell => !cell || (cell || '').trim() === '' || cell === '$0' || cell === '0' || cell === '%')
            : ((prevDesc || '').trim() !== '' && prevRow.slice(1).every(cell => !cell || (cell || '').trim() === '' || cell === '$0' || cell === '0' || cell === '%'));
          
          if (isPrevHeader) {
            parentSectionVisible = visibleRows.has(j);
            break;
          }
          
          // Stop at Cost Center headers
          if ((prevDesc || '').startsWith('Cost Center:')) {
            parentSectionVisible = true;
            break;
          }
        }
        
        if (parentSectionVisible) {
          visibleRows.add(i);
        }
      }
    }
  } else {
    // For non-Cost Center reports, show all rows
    for (let i = 0; i < rows.length; i++) {
      visibleRows.add(i);
    }
  }

  return (
    <div>
      <div className="w-full">
        <table className="w-full divide-y divide-border" style={{ tableLayout: 'fixed' }}>
          <thead className={isDetailReport && !isPLDetail ? "" : "bg-[#00B259]"}>
            <tr>
              {headers.map((header, index) => (
                <th
                  key={index}
                  scope="col"
                  className={`${headerPadding} text-xs font-semibold ${isDetailReport && !isPLDetail ? 'text-muted-foreground' : 'text-white'} uppercase tracking-wider ${
                    (hasAccountId && index <= 1) || (!hasAccountId && index === 0) ? 'text-left' : 'text-right'
                  } ${index === 0 ? 'border-l-4 border-l-[#00B259]' : ''}`}
                   style={hasAccountId
                    ? (index === 0 ? { width: '10%' } : index === 1 ? { width: '24%' } : { width: `${66 / Math.max(1, headers.length - 2)}%` })
                    : (index === 0 ? { width: '28%' } : { width: `${72 / Math.max(1, headers.length - 1)}%` })}
                >
                  <div className={(hasAccountId && index <= 1) || (!hasAccountId && index === 0) ? 'truncate' : ''} title={header}>
                    {header}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-background divide-y divide-border">
            {(() => {
              let previousWasBlankSeparator = false;
              const rowElements = [];
              
              // Check if first visible row is already a blue separator to avoid duplicates
              const firstVisibleRowIndex = rows.findIndex((_, idx) => visibleRows.has(idx));
              const firstVisibleRow = firstVisibleRowIndex >= 0 ? rows[firstVisibleRowIndex] : null;
              const descriptionIndex = hasAccountId ? 1 : 0;

              let firstRowIsBlankSeparator = false;
              if (firstVisibleRow) {
                const firstDescription = (firstVisibleRow[descriptionIndex] || '').trim();
                const isBlankSep = firstDescription === '' && 
                  firstVisibleRow.slice(hasAccountId ? 2 : 1).every(cell => !cell || (cell || '').trim() === '' || cell === '%');
                const isIncomeTaxLine = firstDescription === '' && (
                  (firstVisibleRowIndex < rows.length - 1 && rows[firstVisibleRowIndex + 1]?.[descriptionIndex]?.toLowerCase().includes('income tax'))
                );
                firstRowIsBlankSeparator = isBlankSep || isIncomeTaxLine;
              }
              
              // Add blue separator row beneath main header for all web view reports (unless first row is already a separator)
              // BUT skip blue separators for Base Account P&L, Base Account P&L Summary, and BS Summary Styled - they use different styling
              if (reportType && reportType !== 'Financial Package' && !isBaseAccountPL && !isBaseAccountPLSummary && !isBSSummaryStyled && !firstRowIsBlankSeparator) {
                rowElements.push(
                  <tr key="header-separator" className="bg-[#71c2ff]">
                    <td colSpan={headers.length} className="py-1"></td>
                  </tr>
                );
              }
              
              // Helper to check if a row is a styled marker row
              const checkIsMarkerRow = (r: string[]) => {
                const id = (r[0] || '').trim();
                return id.startsWith('[HEADER]') || id.startsWith('[SUBHEADER]') || 
                       id.startsWith('[SUBTOTAL]') || id.startsWith('[TOTAL]') || 
                       id.startsWith('[MARGIN]') || id.startsWith('[PCT]') ||
                       id.startsWith('[SUM_HEADER]') || id.startsWith('[SUM_SUBTOTAL]') || 
                       id.startsWith('[SUM_TOTAL]');
              };
              
              // Helper to get value cells, trimming any trailing empty cells beyond expected count
              const getValueCells = (r: string[], startIndex: number, expectedCount: number) => {
                const cells = r.slice(startIndex);
                // If we have more cells than expected headers, trim to expected count
                if (cells.length > expectedCount) {
                  return cells.slice(0, expectedCount);
                }
                return cells;
              };
              
              // Track if last rendered row was a marker (for separator insertion)
              let lastRenderedWasMarker = false;
              let lastRenderedWasBlank = false;
              
              // Add all data rows using for loop to allow separator insertion
              for (let rowIndex = 0; rowIndex < rows.length; rowIndex++) {
                const row = rows[rowIndex];
                
                // Skip rows not in visible set
                if (!visibleRows.has(rowIndex)) continue;
                
                // Adjust for Account ID column
                const descriptionIndex = hasAccountId ? 1 : 0;
                const description = row[descriptionIndex] || '';
                const isSubItem = description.startsWith('  ');
                
                // === UNIFIED ROW TYPE DETECTION FOR TTM STYLED REPORTS ===
                // All TTM reports (FS01, FS02, FS03) use unified marker system:
                // Detail mode: [HEADER], [SUBHEADER], [SUBTOTAL], [TOTAL], [MARGIN], [PCT]
                // Summary mode: [SUM_HEADER], [SUM_SUBTOTAL], [SUM_TOTAL], [MARGIN], [PCT]
                const acctIdCol = (row[0] || '').trim();
                
                const currentIsMarker = checkIsMarkerRow(row);
                
                // Check for blank separator rows
                const isBlankRow = (description || '').trim() === '' && 
                  row.slice(2).every(cell => !cell || (cell || '').trim() === '' || cell === '0');
                
                // Insert 2px separator between consecutive marker rows
                if (isTTMStyledReport && currentIsMarker && lastRenderedWasMarker && !lastRenderedWasBlank) {
                  rowElements.push(
                    <tr key={`marker-sep-${rowIndex}`} className="bg-background">
                      <td colSpan={headers.length} className="p-0 !border-t-0">
                        <div className="h-[2px] w-full bg-gray-300" />
                      </td>
                    </tr>
                  );
                }
              
              // Detail mode markers (TTM P&L and BS Summary Styled)
              const isHeader = isTTMDetailMode && acctIdCol.startsWith('[HEADER]');
              const isSubheader = isTTMDetailMode && acctIdCol.startsWith('[SUBHEADER]');
              const isSubtotal = isTTMDetailMode && acctIdCol.startsWith('[SUBTOTAL]');
              const isTotal = isTTMDetailMode && acctIdCol.startsWith('[TOTAL]');
              const isMargin = isTTMStyledReport && acctIdCol.startsWith('[MARGIN]');
              const isPct = isTTMStyledReport && acctIdCol.startsWith('[PCT]');
              
              // Summary mode markers (TTM P&L Summary)
              const isSumHeader = isTTMSummaryMode && acctIdCol.startsWith('[SUM_HEADER]');
              const isSumSubtotal = isTTMSummaryMode && acctIdCol.startsWith('[SUM_SUBTOTAL]');
              const isSumTotal = isTTMSummaryMode && acctIdCol.startsWith('[SUM_TOTAL]');
              
              // Strip marker from display (e.g., "[SUBTOTAL]P1" -> "P1", "[HEADER]" -> "")
              const cleanAcctId = acctIdCol.replace(/^\[(HEADER|SUBHEADER|SUBTOTAL|TOTAL|MARGIN|PCT|SUM_HEADER|SUM_SUBTOTAL|SUM_TOTAL)\]/, '');
              
              // === UNIFIED TTM STYLED REPORT RENDERING ===
              // Single rendering block for all TTM styled reports (FS01, FS02, FS03)
              if (isTTMStyledReport) {
                // Check for blank separator rows first (already defined above)
                
                if (isBlankRow) {
                  rowElements.push(
                    <tr key={rowIndex} className="bg-background">
                      <td colSpan={headers.length} className="py-1"></td>
                    </tr>
                  );
                  lastRenderedWasBlank = true;
                  lastRenderedWasMarker = false;
                  continue;
                }
                
                // === HEADER: Section header (e.g., Revenue, COGS, ASSETS, LIABILITIES) ===
                // Detail mode: Green background, white text, full width
                // Summary mode: Gray background with green left accent, demoted
                if (isHeader || isSumHeader) {
                  const headerClass = isHeader 
                    ? "bg-[#00B259]"
                    : "bg-[#eceef1] border-t border-t-gray-400";
                  const textClass = isHeader 
                    ? "px-2 py-1.5 text-sm font-bold text-white border-l-4 border-l-[#00B259]"
                    : "px-2 py-1 text-sm font-semibold text-foreground border-l-4 border-l-[#00B259]";
                  
                  rowElements.push(
                    <tr key={rowIndex} className={headerClass}>
                      <td className={textClass} colSpan={headers.length}>
                        {(description || '').trim()}
                      </td>
                    </tr>
                  );
                  lastRenderedWasMarker = true;
                  lastRenderedWasBlank = false;
                  continue;
                }
                
                // === SUBHEADER: Account type header (e.g., Cash On Hand, Accounts Receivable) ===
                // Shows category name without values, no background
                if (isSubheader) {
                  rowElements.push(
                    <tr key={rowIndex} className="bg-background">
                      <td className="px-2 py-0.5 text-xs text-gray-400"></td>
                      <td className="px-2 py-0.5 text-xs font-medium text-gray-600" colSpan={headers.length - 1}>
                        {(description || '').trim()}
                      </td>
                    </tr>
                  );
                  lastRenderedWasMarker = true;
                  lastRenderedWasBlank = false;
                  continue;
                }
                
                // === SUBTOTAL: P-line subtotal (e.g., Total Cash On Hand, Total COGS) ===
                // Detail mode: Gray background with green left accent, semibold, clickable
                // Summary mode: White background, normal weight, clickable (demoted)
                if (isSubtotal || isSumSubtotal) {
                  const rowClass = isSubtotal 
                    ? "bg-gray-50/40"
                    : "bg-background hover:bg-gray-50";
                  const cellBorder = isSubtotal ? "border-b border-b-gray-400" : "";
                  const tdClass = isSubtotal
                    ? `px-2 py-1 text-xs text-gray-600 ${cellBorder}`
                    : "px-2 py-0.5 text-xs text-gray-500";
                  const descClass = isSubtotal
                    ? `px-2 py-1 text-xs font-semibold text-foreground ${cellBorder}`
                    : "px-2 py-0.5 text-xs text-foreground";
                  const valueClass = isSubtotal
                    ? `px-2 py-1 text-xs font-semibold text-foreground text-right ${cellBorder}`
                    : "px-2 py-0.5 text-xs text-foreground text-right";
                  
                  rowElements.push(
                    <tr key={rowIndex} className={rowClass}>
                      <td className={tdClass}>{cleanAcctId}</td>
                      <td className={descClass}>{(description || '').trim()}</td>
                      {getValueCells(row, 2, headers.length - 2).map((cell, cellIndex) => {
                        const value = (cell || '').trim();
                        const numericValue = parseFloat(value.replace(/[$,()]/g, (m) => m === '(' ? '-' : '').replace(')', '')) || 0;
                        const isClickable = onCellClick && numericValue !== 0 && value !== '';
                        return (
                          <td 
                            key={cellIndex} 
                            className={`${valueClass} ${isClickable ? 'cursor-pointer hover:bg-blue-100 transition-colors' : ''}`}
                            onClick={isClickable ? () => onCellClick({
                              acctId: cleanAcctId,
                              acctType: cleanAcctId,
                              description: (description || '').trim(),
                              value: numericValue,
                              columnIndex: cellIndex + 2
                            }) : undefined}
                          >
                            {formatCurrency(value)}
                          </td>
                        );
                      })}
                    </tr>
                  );
                  lastRenderedWasMarker = true;
                  lastRenderedWasBlank = false;
                  continue;
                }
                
                // === TOTAL: Major total (e.g., Total Assets, Total Revenue, Net Income) ===
                // Detail mode: Dark gray background with dark left accent, bold
                // Summary mode: Gray background with green accent, semibold (demoted)
                if (isTotal || isSumTotal) {
                  const totalCellBorder = isTotal ? "border-b-2 border-b-gray-500" : "";
                  const rowClass = isTotal 
                    ? "bg-background"
                    : "bg-[#eceef1] border-t border-t-gray-400";
                  const tdClass = isTotal
                    ? `px-2 py-1.5 text-xs text-gray-600 ${totalCellBorder}`
                    : "px-2 py-1 text-xs text-gray-600 border-l-4 border-l-[#00B259]";
                  const descClass = isTotal
                    ? `px-2 py-1.5 text-xs font-bold text-foreground ${totalCellBorder}`
                    : "px-2 py-1 text-xs font-semibold text-foreground";
                  const valueClass = isTotal
                    ? `px-2 py-1.5 text-xs font-bold text-foreground text-right ${totalCellBorder}`
                    : "px-2 py-1 text-xs font-semibold text-foreground text-right";
                  
                  rowElements.push(
                    <tr key={rowIndex} className={rowClass}>
                      <td className={tdClass}>{cleanAcctId}</td>
                      <td className={descClass}>{(description || '').trim()}</td>
                      {getValueCells(row, 2, headers.length - 2).map((cell, cellIndex) => {
                        const value = (cell || '').trim();
                        return (
                          <td key={cellIndex} className={valueClass}>
                            {formatCurrency(value)}
                          </td>
                        );
                      })}
                    </tr>
                  );
                  lastRenderedWasMarker = true;
                  lastRenderedWasBlank = false;
                  continue;
                }
                
                // === MARGIN: Key margin rows (e.g., Gross Margin, Net Income, Class Totals) ===
                // Amber background with green left accent, bold, green top border
                if (isMargin) {
                  rowElements.push(
                    <tr key={rowIndex} className="bg-amber-50 border-t-2 border-t-[#00B259]">
                      <td className="px-2 py-1.5 text-xs text-gray-600 border-l-4 border-l-[#00B259]">{cleanAcctId}</td>
                      <td className="px-2 py-1.5 text-xs font-bold text-foreground">{(description || '').trim()}</td>
                      {getValueCells(row, 2, headers.length - 2).map((cell, cellIndex) => {
                        const value = (cell || '').trim();
                        return (
                          <td key={cellIndex} className="px-2 py-1.5 text-xs font-bold text-foreground text-right">
                            {formatCurrency(value)}
                          </td>
                        );
                      })}
                    </tr>
                  );
                  lastRenderedWasMarker = true;
                  lastRenderedWasBlank = false;
                  continue;
                }
                
                // === PCT: Percentage rows (e.g., Gross Margin %, Profit Margin %) ===
                // Gray background, italic text
                if (isPct) {
                  rowElements.push(
                    <tr key={rowIndex} className="bg-gray-100">
                      <td className="px-2 py-1 text-xs text-gray-500">
                        <div className="ml-2 pl-2 border-l-2 border-dashed border-gray-300">{cleanAcctId}</div>
                      </td>
                      <td className="pl-4 py-1 text-xs italic text-gray-600">{(description || '').trim()}</td>
                      {getValueCells(row, 2, headers.length - 2).map((cell, cellIndex) => {
                        const value = (cell || '').trim();
                        return (
                          <td key={cellIndex} className="px-2 py-1 text-xs italic text-gray-600 text-right">
                            {value}
                          </td>
                        );
                      })}
                    </tr>
                  );
                  lastRenderedWasMarker = true;
                  lastRenderedWasBlank = false;
                  continue;
                }
                
                // === Regular detail row (white background with hover) ===
                // Individual accounts within a section
                rowElements.push(
                  <tr key={rowIndex} className="bg-background hover:bg-gray-50">
                    <td className="px-2 py-0.5 text-xs text-gray-500">
                      <div className="ml-2 pl-2 border-l-2 border-dashed border-gray-300">{cleanAcctId}</div>
                    </td>
                    <td className="pl-4 py-0.5 text-xs text-foreground">{(description || '').trim()}</td>
                    {getValueCells(row, 2, headers.length - 2).map((cell, cellIndex) => {
                      const value = (cell || '').trim();
                      const numericValue = parseFloat(value.replace(/[$,()]/g, (m) => m === '(' ? '-' : '').replace(')', '')) || 0;
                      const isClickable = onCellClick && numericValue !== 0 && value !== '';
                      return (
                        <td 
                          key={cellIndex} 
                          className={`px-2 py-0.5 text-xs text-foreground text-right ${
                            isClickable ? 'cursor-pointer hover:bg-blue-50 transition-colors' : ''
                          }`}
                          onClick={isClickable ? () => onCellClick({
                            acctId: cleanAcctId,
                            acctType: undefined,
                            description: (description || '').trim(),
                            value: numericValue,
                            columnIndex: cellIndex + 2
                          }) : undefined}
                        >
                          {formatCurrency(value)}
                        </td>
                      );
                    })}
                  </tr>
                );
                lastRenderedWasMarker = false;
                lastRenderedWasBlank = false;
                continue;
              }
              
              // === ORIGINAL LOGIC FOR OTHER REPORT TYPES ===
              
              // Skip dashed subsection separators for BS Summary (e.g., "----------Members' Equity----------")
              const isDashedSeparator = (description || '').trim().startsWith('---') || 
                                        (description || '').trim().endsWith('---');
              if (isDashedSeparator && isBSSummary) {
                continue; // Skip these rows entirely
              }
              
              
              // Skip EQUITY header for BS Summary
              if ((description || '').trim().toUpperCase() === 'EQUITY' && isBSSummary) {
                continue; // Skip this row entirely
              }
              
              // Check if this is a blank separator row FIRST (before all-zeros check)
              const isBlankSeparatorRow = (description || '').trim() === '' && 
                row.slice(hasAccountId ? 2 : 1).every(cell => !cell || (cell || '').trim() === '' || cell === '%');
              
              // For P&L Summary and BS Summary, skip rows where all numeric values are zero
              // BUT don't skip blank separator rows - they're intentional visual separators
              if ((isBSSummary || isPLSummary) && !isBlankSeparatorRow) {
                const numericCells = row.slice(hasAccountId ? 2 : 1);
                const allZeros = numericCells.every(cell => {
                  if (!cell || (cell || '').trim() === '' || cell === '%') return true;
                  const cleanValue = (cell || '').replace(/[$,()%]/g, '').trim();
                  const numValue = parseFloat(cleanValue);
                  return isNaN(numValue) || numValue === 0;
                });
                
                // Don't skip total/summary rows even if they happen to be zero
                const isSummaryLine = description.toLowerCase().startsWith('total ') ||
                                      description.toLowerCase().includes('net income') ||
                                      description.toLowerCase().includes('gross margin') ||
                                      description.toLowerCase().includes('profit margin') ||
                                      description.toLowerCase().includes('depreciation') ||
                                      description.toLowerCase().includes('amortization') ||
                                      description.toLowerCase().includes('ebitda') ||
                                      description.toLowerCase().includes('ebit');
                
                if (allZeros && !isSummaryLine) {
                  continue; // Skip this all-zero row
                }
              }
              
              // Header row: Account ID empty, Account has text (section name), rest are empty
              // BUT: Don't apply header styling to P&L Summary or BS Summary - these are flat reports with no detail sections
    const isHeaderRow = (isBSSummary || isPLSummary) 
      ? false  // Never treat rows as headers for summary reports
      : hasAccountId
        ? ((row[0] || '').trim() === '' || row[0] === row[1] || (row[1] || '').startsWith('Cost Center:')) && (row[1] || '').trim() !== '' && row.slice(2).every(cell => !cell || (cell || '').trim() === '' || cell === '$0' || cell === '0' || cell === '%')
        : ((description || '').trim() !== '' && row.slice(1).every(cell => !cell || (cell || '').trim() === '' || cell === '$0' || cell === '0' || cell === '%'));
              const isTotalRow = description.toLowerCase().startsWith('total ') ||
                                description.toLowerCase().includes('net income') ||
                                description.toLowerCase().includes('gross margin') ||
                                description.toLowerCase().includes('operating income') ||
                                description.toLowerCase().includes('income before tax') ||
                                description.toLowerCase().includes('profit margin');
              
              
              // Check if this is a blank line before or after Income Tax
              const isIncomeTaxShadedLine = (description || '').trim() === '' && (
                // Check previous row for Income Tax
                (rowIndex > 0 && rows[rowIndex - 1]?.[descriptionIndex]?.toLowerCase().includes('income tax')) ||
                // Check next row for Income Tax
                (rowIndex < rows.length - 1 && rows[rowIndex + 1]?.[descriptionIndex]?.toLowerCase().includes('income tax'))
              );

              // Detect if this is a class heading (ASSETS, LIABILITIES, EQUITY, or TOTAL variants)
              const isClassHeading = description.toUpperCase() === description && 
                (description === 'ASSETS' || 
                 description === 'LIABILITIES' || 
                 description === 'EQUITY' || 
                 description.startsWith('TOTAL '));

              if (isHeaderRow) {
                rowElements.push(
                  <tr key={rowIndex} className="bg-gray-200">
                  <td
                    className={`px-1 sm:px-2 py-0.5 ${
                      isClassHeading 
                        ? 'text-sm lg:text-base font-bold' 
                        : 'text-xs lg:text-sm font-semibold'
                    } text-foreground`}
                    colSpan={headers.length}
                  >
                      {(description || '').trim()}
                    </td>
                  </tr>
                );
                continue;
              }
              
              // Render shaded blank line for Income Tax separator (skip for Base Account P&L)
              if (isIncomeTaxShadedLine && !isBaseAccountPL) {
                rowElements.push(
                  <tr key={rowIndex} className="bg-[#71c2ff]">
                    <td colSpan={headers.length} className={isTrialBalance ? "py-0.5" : "py-1"}></td>
                  </tr>
                );
                continue;
              }
              
              // Render blank separator rows (rows with empty description and only % in numeric cells)
              // Skip for Base Account P&L - handled above
              if (isBlankSeparatorRow && !isBaseAccountPL) {
                // Skip consecutive blank separators - only render if previous row was NOT a blank separator
                if (previousWasBlankSeparator) {
                  continue;
                }
                previousWasBlankSeparator = true;
                rowElements.push(
                  <tr key={rowIndex} className="bg-[#71c2ff]">
                    <td colSpan={headers.length} className="py-1"></td>
                  </tr>
                );
                continue;
              }
              
              // Reset flag for non-blank-separator rows
              previousWasBlankSeparator = false;

              rowElements.push(
                <tr key={rowIndex}>
                  {hasAccountId && (
                    /* Account ID column */
                    <td className={`${cellPadding} ${textSize} text-foreground text-left`}>
                      <div className="truncate" title={row[0] || ''}>
                        {row[0] || ''}
                      </div>
                    </td>
                  )}
                  
                  {/* Description column */}
                  <td
                     className={`${cellPadding} ${textSize} ${
                      isSubItem ? (isSummaryReport ? 'pl-2' : 'pl-2 sm:pl-4 lg:pl-6') : ''
                    } ${
                      isTotalRow ? 'font-semibold' : 'font-medium'
                     } text-foreground overflow-hidden text-ellipsis`}
                     style={hasAccountId ? { width: '24%' } : { width: '28%' }}
                   >
                     <div className="truncate" title={(description || '').trim()}>
                       {(description || '').trim()}
                     </div>
                  </td>

                   {/* Numeric value columns */}
                  {row.slice(hasAccountId ? 2 : 1).map((cell, cellIndex) => {
                    const value = (cell || '').trim();
                    const actualHeaderIndex = cellIndex + (hasAccountId ? 2 : 1);
                    const columnHeader = headers[actualHeaderIndex] || '';
                    const isPercentSalesColumn = columnHeader === '% Sales';
                    const trimmedDesc = (description || '').trim().toLowerCase();
                const isPercentage = columnHeader.includes('%') || 
                                    trimmedDesc.includes('%');
                    let displayValue = '';
                    let textColor = 'text-foreground';

                    if (isPercentSalesColumn && value && !isNaN(parseFloat(value))) {
                      // Format % Sales column
                      displayValue = `${parseFloat(value).toFixed(1)}%`;
                    } else if (isPercentage) {
                      // For percentage rows, strip currency symbols and format with one decimal place
                      const numValue = parseFloat(value.replace(/[$,()]/g, ''));
                      displayValue = !isNaN(numValue) ? `${numValue.toFixed(1)}%` : value;
                    } else if (value === '') {
                      // Don't format empty cells (section headers)
                      displayValue = '';
                    } else {
                      displayValue = formatCurrency(value);
                    }

                    // Determine if cell should be clickable
                    const isNumericCell = !isNaN(parseFloat(value.replace(/[$,()]/g, ''))) && value !== '-' && value !== '';
                    const isClickable = isNumericCell && onCellClick && !isTotalRow && !isHeaderRow && cellIndex + (hasAccountId ? 2 : 1) !== 0;

                    return (
                      <td
                        key={cellIndex}
                className={`${cellPadding} ${textSize} ${textColor} text-right ${
                  isTotalRow ? 'font-semibold' : ''
                } ${
                  isClickable ? 'cursor-pointer hover:bg-blue-50 dark:hover:bg-blue-950 transition-colors' : ''
                }`}
                        onClick={isClickable ? () => handleCellClick(row, cellIndex + (hasAccountId ? 2 : 1), value) : undefined}
                         style={hasAccountId
                          ? { width: `${66 / Math.max(1, headers.length - 2)}%` }
                          : { width: `${72 / Math.max(1, headers.length - 1)}%` }}
                      >
                        <div className="truncate" title={displayValue}>
                          {displayValue}
                        </div>
                      </td>
                    );
                  })}
                  </tr>
              );
              } // end for loop
              
              return rowElements;
            })()}
          </tbody>
        </table>
      </div>
    </div>
  );
}