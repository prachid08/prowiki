import { FinancialDataProcessor } from './dataProcessor';
import { getApiUrl } from '@/config/api';
import { IncomeStatementProcessor2, GLJournalEntry2, CompanyData2, processDetailedTTMBalanceSheetData, processBalanceSheetSummaryData, processDetailedBalanceSheetData, processBalanceSheetSummaryStyled } from './incomeStatementProcessor2';

// Example function to load and process your GL journal data
export async function loadAndProcessFinancialData(jsonFilePath: string) {
  try {
    // Load the JSON file output from your Python script
    const response = await fetch(jsonFilePath);
    const glData = await response.json();
    
    // Process the GL journal entries into dashboard format
    const processor = new FinancialDataProcessor(glData);
    return processor.processData();
  } catch (error) {
    console.error('Error loading financial data:', error);
    throw error;
  }
}

/**
 * Load aggregated financial statements from the backend (OPTIMIZED)
 * Uses the new /api/financials/statements-aggregated endpoint for faster loading
 */
export async function loadAggregatedFinancialStatements(
  year: number,
  endingMonth: number,
  company: string,
  statementType: 'income' | 'income_detail' = 'income'
): Promise<any> {
  try {
    console.log(`[LOAD-AGGREGATED] Fetching ${statementType} for ${company}, ${year}-${endingMonth}`);
    const startTime = performance.now();
    
    const url = getApiUrl(`/api/financials/statements-aggregated?year=${year}&ending_month=${endingMonth}&company=${company}&statement_type=${statementType}`);
    
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const aggregatedData = await response.json();
    const elapsed = performance.now() - startTime;
    
    console.log(`[LOAD-AGGREGATED] Received data in ${elapsed.toFixed(0)}ms`);
    
    return aggregatedData;
  } catch (error) {
    console.error('[LOAD-AGGREGATED] Error loading aggregated statements:', error);
    throw error;
  }
}

/**
 * Load financial statements using old method (for backward compatibility)
 * Fetches raw GL data and processes on frontend
 */
export async function loadFinancialStatements2(
  year: number, 
  endingMonth: number, 
  company: string
): Promise<Record<string, CompanyData2>> {
  try {
    console.log(`[LOAD-FINANCIAL] Loading data for company=${company}, year=${year}, ending_month=${endingMonth}`);
    
    const url = getApiUrl(`/api/financials/statements?year=${year}&ending_month=${endingMonth}&company=${company}`);
    
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}, response: ${await response.text()}`);
    }
    
    const glData: GLJournalEntry2[] = await response.json();
    
    console.log(`[LOAD-FINANCIAL] Received ${glData.length} GL records from API`);
    
    const processor = new IncomeStatementProcessor2(glData);
    const result = processor.processFinancialStatements(year, endingMonth);
    
    console.log(`[LOAD-FINANCIAL] Processed financial statements for companies:`, Object.keys(result));
    
    return result;
  } catch (error) {
    console.error('[LOAD-FINANCIAL] Error loading financial statements:', error);
    throw error;
  }
}

/**
 * Load detailed financial statements (P&L Detail)
 */
export async function loadDetailedFinancialStatements2(
  year: number,
  endingMonth: number,
  company: string
): Promise<Record<string, CompanyData2>> {
  try {
    console.log(`[LOAD-DETAILED] Loading detailed data for company=${company}, year=${year}, ending_month=${endingMonth}`);
    
    const url = getApiUrl(`/api/financials/statements?year=${year}&ending_month=${endingMonth}&company=${company}`);
    
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const glData: GLJournalEntry2[] = await response.json();
    
    const processor = new IncomeStatementProcessor2(glData);
    const result = processor.processDetailedFinancialStatements(year, endingMonth);
    
    return result;
  } catch (error) {
    console.error('[LOAD-DETAILED] Error loading detailed financial statements:', error);
    throw error;
  }
}

/**
 * Load Cost Center P&L statements
 */
export async function loadCostCenterFinancialStatements(
  year: number,
  endingMonth: number,
  company: string
): Promise<Record<string, CompanyData2>> {
  try {
    console.log(`[LOAD-COST-CENTER] Loading cost center data for company=${company}, year=${year}, ending_month=${endingMonth}`);
    
    const url = getApiUrl(`/api/financials/statements?year=${year}&ending_month=${endingMonth}&company=${company}`);
    
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const glData: GLJournalEntry2[] = await response.json();
    
    const processor = new IncomeStatementProcessor2(glData);
    const result = processor.processCostCenterFinancialStatements(year, endingMonth);
    
    return result;
  } catch (error) {
    console.error('[LOAD-COST-CENTER] Error loading cost center statements:', error);
    throw error;
  }
}

/**
 * Load detailed TTM financial statements (P&L Detail - TTM)
 */
export async function loadDetailedTTMFinancialStatements2(
  year: number,
  endingMonth: number,
  company: string
): Promise<Record<string, CompanyData2>> {
  try {
    console.log(`[LOAD-DETAILED-TTM] Loading detailed TTM data for company=${company}, year=${year}, ending_month=${endingMonth}`);
    
    const url = getApiUrl(`/api/financials/statements?year=${year}&ending_month=${endingMonth}&company=${company}`);
    
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const glData: GLJournalEntry2[] = await response.json();
    
    const processor = new IncomeStatementProcessor2(glData);
    const result = processor.processDetailedTTMFinancialStatements(year, endingMonth);
    
    return result;
  } catch (error) {
    console.error('[LOAD-DETAILED-TTM] Error loading detailed TTM statements:', error);
    throw error;
  }
}

/**
 * Load detailed TTM balance sheet statements (BS Detail - TTM)
 */
export async function loadDetailedTTMBalanceSheetStatements2(
  year: number,
  endingMonth: number,
  company: string
): Promise<Record<string, CompanyData2>> {
  try {
    console.log(`[LOAD-BS-TTM] Loading BS Detail TTM for ${company}, year ${year}, ending month ${endingMonth}`);
    
    // Load raw balance sheet data from API for BOTH current year and prior year
    const [bsResponse, bsPriorResponse] = await Promise.all([
      fetch(getApiUrl(`/api/financials/balance-sheet?year=${year}&company=${company}`)),
      fetch(getApiUrl(`/api/financials/balance-sheet?year=${year - 1}&company=${company}`))
    ]);
    
    if (!bsResponse.ok) {
      throw new Error(`Balance Sheet API request failed: ${bsResponse.status}`);
    }
    if (!bsPriorResponse.ok) {
      throw new Error(`Prior year Balance Sheet API request failed: ${bsPriorResponse.status}`);
    }
    
    const currentYearData = await bsResponse.json();
    const priorYearData = await bsPriorResponse.json();
    
    // Combine both years of data
    const rawBSData = [...currentYearData, ...priorYearData];
    
    // Load income statement data for Net Income calculation
    const glResponse = await fetch(getApiUrl(`/api/financials/statements?year=${year}&ending_month=${endingMonth}&company=${company}`));
    if (!glResponse.ok) {
      throw new Error(`GL API request failed: ${glResponse.status}`);
    }
    const glData: GLJournalEntry2[] = await glResponse.json();
    
    // Process with detailed TTM logic
    const result = processDetailedTTMBalanceSheetData(rawBSData, year, endingMonth, glData);
    
    console.log(`[LOAD-BS-TTM] Processed companies: ${Object.keys(result).join(', ')}`);
    return result;
  } catch (error) {
    console.error('[LOAD-BS-TTM] Error loading detailed TTM balance sheet statements:', error);
    throw error;
  }
}

/**
 * Load detailed balance sheet statements (BS Detail - Single Period)
 */
export async function loadDetailedBalanceSheetStatements2(
  year: number,
  endingMonth: number,
  company: string
): Promise<Record<string, CompanyData2>> {
  try {
    console.log(`[LOAD-BS-DETAIL] Loading BS Detail for ${company}, year ${year}, ending month ${endingMonth}`);
    
    // Load raw balance sheet data from API for current year only
    const bsResponse = await fetch(getApiUrl(`/api/financials/balance-sheet?year=${year}&company=${company}`));
    
    if (!bsResponse.ok) {
      throw new Error(`Balance Sheet API request failed: ${bsResponse.status}`);
    }
    
    const rawBSData = await bsResponse.json();
    
    // Load income statement data for Net Income calculation
    const glResponse = await fetch(getApiUrl(`/api/financials/statements?year=${year}&ending_month=${endingMonth}&company=${company}`));
    if (!glResponse.ok) {
      throw new Error(`GL API request failed: ${glResponse.status}`);
    }
    const glData: GLJournalEntry2[] = await glResponse.json();
    
    // Process with detailed single-period logic
    const result = processDetailedBalanceSheetData(rawBSData, year, endingMonth, glData);
    
    console.log(`[LOAD-BS-DETAIL] Processed companies: ${Object.keys(result).join(', ')}`);
    return result;
  } catch (error) {
    console.error('[LOAD-BS-DETAIL] Error loading detailed balance sheet statements:', error);
    throw error;
  }
}

/**
 * Load Balance Sheet Summary Styled (FS03) - Uses FS07 data with FS01-style formatting
 * Transforms FS07 (BS Summary) output into A/L/E styled layout
 */
export async function loadBalanceSheetSummaryStyled(
  year: number,
  endingMonth: number,
  company: string
): Promise<Record<string, CompanyData2>> {
  try {
    console.log(`[LOAD-BS-STYLED] Loading BS Summary Styled for ${company}, year ${year}, ending month ${endingMonth}`);
    
    // Use the exact same data loading as FS07 (loadBalanceSheetSummary)
    // This guarantees we get the correct Balance Sheet data
    const [bsResponse, bsPriorResponse] = await Promise.all([
      fetch(getApiUrl(`/api/financials/balance-sheet?year=${year}&company=${company}`)),
      fetch(getApiUrl(`/api/financials/balance-sheet?year=${year - 1}&company=${company}`))
    ]);
    
    if (!bsResponse.ok) {
      throw new Error(`Balance Sheet API request failed: ${bsResponse.status}`);
    }
    if (!bsPriorResponse.ok) {
      throw new Error(`Prior year Balance Sheet API request failed: ${bsPriorResponse.status}`);
    }
    
    const currentYearData = await bsResponse.json();
    const priorYearData = await bsPriorResponse.json();
    
    // Combine both years of data
    const rawBSData = [...currentYearData, ...priorYearData];
    
    console.log(`[LOAD-BS-STYLED] Total BS records: ${rawBSData.length}`);
    if (rawBSData.length > 0) {
      const uniqueClasses = [...new Set(rawBSData.map((r: any) => r.AcctClass))];
      console.log(`[LOAD-BS-STYLED] Unique AcctClass values:`, uniqueClasses);
    }
    
    // Load income statement data for Net Income calculation (same as FS07)
    const glResponse = await fetch(getApiUrl(`/api/financials/statements?year=${year}&ending_month=${endingMonth}&company=${company}`));
    if (!glResponse.ok) {
      throw new Error(`GL API request failed: ${glResponse.status}`);
    }
    const glData: GLJournalEntry2[] = await glResponse.json();
    
    // Process with styled BS processor (A/L/E markers for FS01-style layout)
    const result = processBalanceSheetSummaryStyled(rawBSData, year, endingMonth, glData);
    
    console.log(`[LOAD-BS-STYLED] Processed companies: ${Object.keys(result).join(', ')}`);
    return result;
  } catch (error) {
    console.error('[LOAD-BS-STYLED] Error loading BS Summary Styled:', error);
    throw error;
  }
}

/**
 * Load balance sheet summary statements (BS Summary - TTM)
 */
export async function loadBalanceSheetSummary(
  year: number,
  endingMonth: number,
  company: string
): Promise<Record<string, CompanyData2>> {
  try {
    console.log(`[LOAD-BS-SUMMARY] Loading BS Summary TTM for ${company}, year ${year}, ending month ${endingMonth}`);
    
    // Load raw balance sheet data from API for BOTH current year and prior year
    const [bsResponse, bsPriorResponse] = await Promise.all([
      fetch(getApiUrl(`/api/financials/balance-sheet?year=${year}&company=${company}`)),
      fetch(getApiUrl(`/api/financials/balance-sheet?year=${year - 1}&company=${company}`))
    ]);
    
    if (!bsResponse.ok) {
      throw new Error(`Balance Sheet API request failed: ${bsResponse.status}`);
    }
    if (!bsPriorResponse.ok) {
      throw new Error(`Prior year Balance Sheet API request failed: ${bsPriorResponse.status}`);
    }
    
    const currentYearData = await bsResponse.json();
    const priorYearData = await bsPriorResponse.json();
    
    // Combine both years of data
    const rawBSData = [...currentYearData, ...priorYearData];
    
    // Load income statement data for Net Income calculation
    const glResponse = await fetch(getApiUrl(`/api/financials/statements?year=${year}&ending_month=${endingMonth}&company=${company}`));
    if (!glResponse.ok) {
      throw new Error(`GL API request failed: ${glResponse.status}`);
    }
    const glData: GLJournalEntry2[] = await glResponse.json();
    
    // Process with summary logic (aggregated by account type)
    const result = processBalanceSheetSummaryData(rawBSData, year, endingMonth, glData);
    
    console.log(`[LOAD-BS-SUMMARY] Processed companies: ${Object.keys(result).join(', ')}`);
    return result;
  } catch (error) {
    console.error('[LOAD-BS-SUMMARY] Error loading balance sheet summary:', error);
    throw error;
  }
}

/**
 * Load Trial Balance data
 */
export async function loadTrialBalanceData(
  year: number,
  month: number,
  company: string
): Promise<Record<string, CompanyData2>> {
  try {
    console.log(`[LOAD-TB] Loading Trial Balance for ${company}, ${year}-${month}`);
    
    const url = getApiUrl(`/api/financials/trial-balance?year=${year}&month=${month}&company=${company}`);
    
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const trialBalanceData = await response.json();
    
    console.log(`[LOAD-TB] Received ${trialBalanceData?.length || 0} trial balance records from API`);
    
    // Log sample of first 3 records to see actual values
    if (trialBalanceData && trialBalanceData.length > 0) {
      console.log(`[LOAD-TB] Sample records (first 3):`, trialBalanceData.slice(0, 3));
      
      // Check if any records have non-zero values
      const hasNonZeroValues = trialBalanceData.some((entry: any) => 
        entry.BeginningBalance !== 0 || entry.Debits !== 0 || entry.Credits !== 0 || entry.EndingBalance !== 0
      );
      console.log(`[LOAD-TB] Data has non-zero values: ${hasNonZeroValues}`);
    } else {
      console.warn(`[LOAD-TB] No trial balance data received from API!`);
    }
    
    // Process the data into CSV format for display
    const { TrialBalanceProcessor } = await import('./trialBalanceProcessor');
    const processor = new TrialBalanceProcessor(trialBalanceData);
    const result = processor.processTrialBalance(year, month);
    
    console.log(`[LOAD-TB] Trial Balance data processed successfully`);
    return result;
  } catch (error) {
    console.error('[LOAD-TB] Error loading trial balance:', error);
    throw error;
  }
}

/**
 * Load budget P&L data for 2025
 * Supports PCH, CHA, and PAS (consolidated)
 */
export async function loadBudgetPLData(
  year: number,
  month: number,
  company: string
): Promise<Record<string, CompanyData2>> {
  try {
    console.log(`[BUDGET-PL] Loading budget data for ${company}, year ${year}`);
    
    const url = getApiUrl(`/api/financials/budget-pl?year=${year}&company=${company}`);
    const response = await fetch(url);
    
    if (!response.ok) {
      let errorMessage = response.statusText;
      try {
        const errorData = await response.json();
        errorMessage = errorData.detail || errorMessage;
      } catch (e) {
        // If response body isn't JSON, use statusText
      }
      throw new Error(`Failed to load budget data: ${errorMessage}`);
    }
    
    const result = await response.json();
    
    if (!result.success) {
      throw new Error('Budget data load failed');
    }
    
    console.log(`[BUDGET-PL] Received ${result.data.length} budget entries`);
    
    // Process the budget data using budgetDataProcessor
    const { processBudgetPLData } = await import('./budgetDataProcessor');
    const processedData = processBudgetPLData(result.data, company, month);
    
    console.log(`[BUDGET-PL] Processed budget data for ${Object.keys(processedData).length} entities`);
    
    return processedData;
  } catch (error) {
    console.error('[BUDGET-PL] Error loading budget data:', error);
    throw error;
  }
}

/**
 * Load budget vs actual comparison data
 * Combines budget and actual P&L data for Period, Quarter, and YTD comparison
 */
export async function loadBudgetVsActualData(
  year: number,
  month: number,
  company: string
): Promise<Record<string, CompanyData2>> {
  try {
    console.log(`[LOAD-BUDGET-VS-ACTUAL] Loading for ${company}, ${year}-${month}`);
    
    // Load budget data
    const budgetUrl = getApiUrl(`/api/financials/budget-pl?year=${year}&company=${company}`);
    const budgetResponse = await fetch(budgetUrl);
    if (!budgetResponse.ok) {
      throw new Error(`Budget HTTP error! status: ${budgetResponse.status}`);
    }
    const budgetResult = await budgetResponse.json();
    
    // Load actual P&L data (detailed)
    const actualUrl = getApiUrl(`/api/financials/statements?year=${year}&ending_month=${month}&company=${company}`);
    const actualResponse = await fetch(actualUrl);
    if (!actualResponse.ok) {
      throw new Error(`Actual HTTP error! status: ${actualResponse.status}`);
    }
    const actualData: GLJournalEntry2[] = await actualResponse.json();
    
    // Process combined data
    const { processBudgetVsActualData } = await import('./budgetVsActualProcessor');
    const processedData = processBudgetVsActualData(
      budgetResult.data,
      actualData,
      company,
      month
    );
    
    console.log(`[LOAD-BUDGET-VS-ACTUAL] Processed comparison data for ${Object.keys(processedData).length} entities`);
    
    return processedData;
  } catch (error) {
    console.error('[LOAD-BUDGET-VS-ACTUAL] Error:', error);
    throw error;
  }
}

/**
 * Get available years from backend
 */
export async function getAvailableYears2(): Promise<number[]> {
  try {
    const url = getApiUrl('/api/financials/available-years');
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    return data.years || [];
  } catch (error) {
    console.error('[LOAD-YEARS] Error loading available years:', error);
    return [new Date().getFullYear(), new Date().getFullYear() - 1];
  }
}

/**
 * Load segment descriptions from tblGlSegment
 * Returns a mapping of segment ID to description (e.g., {"0002": "PCH Plant Staff"})
 */
export async function loadSegmentDescriptions(
  company: string,
  segmentType: number = 2
): Promise<Record<string, string>> {
  try {
    const url = getApiUrl(`/api/financials/segments?company=${company}&segment_type=${segmentType}`);
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    return data.segments || {};
  } catch (error) {
    console.error('[LOAD-SEGMENTS] Error loading segment descriptions:', error);
    return {};
  }
}

/**
 * Load comprehensive financial package data for all companies
 * Used for bulk PDF generation
 */
export async function loadFinancialPackageData(
  year: number,
  month: number
): Promise<any> {
  const url = getApiUrl(`/financials/financial-package?year=${year}&month=${month}`);
  console.log('[FINANCIAL-PACKAGE] Loading data from:', url);

  try {
    const response = await fetch(url);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[FINANCIAL-PACKAGE] Error response:', errorText);
      throw new Error(`Failed to load financial package: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    console.log('[FINANCIAL-PACKAGE] Loaded data for companies:', Object.keys(data.companies || {}));
    return data;
  } catch (error) {
    console.error('[FINANCIAL-PACKAGE] Failed to load financial package:', error);
    throw error;
  }
}

/**
 * Load GL journal entries for drill-down functionality
 */
export async function loadJournalDrillDown(
  company: string,
  year: number,
  period: number,
  acctId?: string,
  acctType?: string,
  originalAccountTypes?: string[],
  acctTypeIdRange?: { min: number; max: number },
  acctTypeIdExact?: number,
  acctNamePattern?: string
): Promise<any[]> {
  try {
    console.log(`[LOAD-JOURNAL] Fetching drill-down data for ${company}, ${year}-${period}, acctId=${acctId}, acctType=${acctType}, originalAccountTypes=`, originalAccountTypes, ', acctTypeIdRange=', acctTypeIdRange, ', acctTypeIdExact=', acctTypeIdExact, ', acctNamePattern=', acctNamePattern);
    
    // Build params object only with defined values
    const paramsObj: Record<string, string> = {
      company,
      year: year.toString(),
      period: period.toString()
    };

    // Priority: acctId > acctNamePattern > acctTypeIdExact > acctTypeIdRange > originalAccountTypes > acctType
    if (acctId && acctId !== 'undefined') {
      paramsObj.acct_id = acctId;
      console.log(`[LOAD-JOURNAL] Using acct_id filter: ${acctId}`);
    } else if (acctNamePattern) {
      paramsObj.acct_name_pattern = acctNamePattern;
      console.log(`[LOAD-JOURNAL] Using AcctName pattern filter: ${acctNamePattern}`);
    } else if (acctTypeIdExact !== undefined) {
      paramsObj.acct_type_id = acctTypeIdExact.toString();
      console.log(`[LOAD-JOURNAL] Using exact AcctTypeId filter: ${acctTypeIdExact}`);
    } else if (acctTypeIdRange) {
      paramsObj.acct_type_id_min = acctTypeIdRange.min.toString();
      paramsObj.acct_type_id_max = acctTypeIdRange.max.toString();
      console.log(`[LOAD-JOURNAL] Using AcctTypeId range filter: ${acctTypeIdRange.min}-${acctTypeIdRange.max}`);
    } else if (originalAccountTypes && originalAccountTypes.length > 0) {
      // Pass multiple account types as comma-separated string
      paramsObj.acct_types = originalAccountTypes.join(',');
      console.log(`[LOAD-JOURNAL] Using acct_types filter (${originalAccountTypes.length} types):`, originalAccountTypes);
    } else if (acctType && acctType !== 'undefined') {
      paramsObj.acct_type = acctType;
      console.log(`[LOAD-JOURNAL] Using acct_type filter: ${acctType}`);
    }

    const params = new URLSearchParams(paramsObj);
    const url = getApiUrl(`/api/financials/journal-drill-down?${params}`);
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const result = await response.json();
    console.log(`[LOAD-JOURNAL] Received ${result.total_records} journal entries`);
    
    return result.data || [];
  } catch (error) {
    console.error('[LOAD-JOURNAL] Error loading journal entries:', error);
    throw error;
  }
}

/**
 * Load Base Account P&L statements (grouped by first 5 digits of account ID)
 * Returns both processed data and available cost centers for filtering
 * @param summaryMode - If true, generates summary report without account detail
 */
export async function loadBaseAccountFinancialStatements(
  year: number,
  endingMonth: number,
  company: string,
  costCenterFilter: string = 'All',
  summaryMode: boolean = false
): Promise<{ data: Record<string, CompanyData2>; costCenters: string[] }> {
  try {
    console.log(`[LOAD-BASE-ACCOUNT] Loading base account data for company=${company}, year=${year}, ending_month=${endingMonth}, costCenter=${costCenterFilter}, summaryMode=${summaryMode}`);
    
    const url = getApiUrl(`/api/financials/statements?year=${year}&ending_month=${endingMonth}&company=${company}`);
    
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const glData: GLJournalEntry2[] = await response.json();
    
    const processor = new IncomeStatementProcessor2(glData);
    const result = processor.processBaseAccountFinancialStatements(year, endingMonth, costCenterFilter, summaryMode);
    
    return result;
  } catch (error) {
    console.error('[LOAD-BASE-ACCOUNT] Error loading base account statements:', error);
    throw error;
  }
}

// Usage example:
// const financialData = await loadAndProcessFinancialData('/data/output.json');
// setData(financialData);