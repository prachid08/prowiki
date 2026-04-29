// Income Statement Processor v2 - Optimized for performance
// Processes GL journal entries into financial statements

import { getMonthName } from './kpiDataProcessor';
import { pLineMapping, sectionOrder, sectionHeaders, getMappedAccountIds } from './pnlMappingConfig';

export interface GLJournalEntry2 {
  Entity: string;
  Year: number;
  Period: number;
  AcctId: string;
  AcctName: string;
  AcctType: string;
  AcctClass: string;
  Amount: number;
  AcctTypeId?: number;
}

export interface AccountTypeMapping {
  normalizedName: string;
  originalTypes?: string[];
  acctTypeIdRange?: { min: number; max: number };  // For Other Income (800-889)
  acctTypeId?: number;                // For Income Tax (890)
  acctNamePattern?: string;           // For Depreciation/Amortization filtering
}

export interface AccountTypeMappingsByCategory {
  revenue: AccountTypeMapping[];
  cogs: AccountTypeMapping[];
  expenses: AccountTypeMapping[];
  otherIncome: AccountTypeMapping[];
  otherExpenses: AccountTypeMapping[];
}

export interface CompanyData2 {
  title: string;
  csv: string;
  accountTypeMappings?: AccountTypeMappingsByCategory;
}

/**
 * Helper function to normalize account type names for display
 * Currently returns account type as-is from the database
 */
function normalizeAccountType(accountType: string): string {
  return accountType;
}

/**
 * Helper function to check if a journal entry is Depreciation & Amortization
 */
function isDepreciation(entry: GLJournalEntry2): boolean {
  const acctName = (entry.AcctName || '').toLowerCase().trim();
  return acctName.includes('depreciation');
}

function isAmortization(entry: GLJournalEntry2): boolean {
  const acctName = (entry.AcctName || '').toLowerCase().trim();
  // Check for both correct spelling and common misspelling "amoritization"
  return acctName.includes('amortization') || acctName.includes('amoritization');
}

function isDepreciationAmortization(entry: GLJournalEntry2): boolean {
  return isDepreciation(entry) || isAmortization(entry);
}

/**
 * Helper function to check if an account type is a contra asset account
 */
function isContraAssetAccount(accountType: string): boolean {
  // Normalize: trim, lowercase, collapse multiple spaces to single space
  const normalized = accountType.trim().toLowerCase().replace(/\s+/g, ' ');
  
  const contraAssetTypes = [
    'accumulated depreciation',
    'allowance for doubtful accounts',
    'allowance for bad debts',
    'reserve for inventory obsolescence'
  ];
  
  return contraAssetTypes.includes(normalized);
}

/**
 * Helper function to categorize equity accounts into Members' Equity or Retained Earnings
 */
function categorizeEquityByAccountName(accountName: string): 'members' | 'retained' | null {
  const normalized = accountName.trim().toLowerCase();
  
  const membersEquityAccounts = [
    'common stock',
    "member's capital",
    "member's draw",
    'income summary',
    'current earnings'
  ];
  
  const retainedEarningsAccounts = [
    'retained earnings'
  ];
  
  if (membersEquityAccounts.includes(normalized)) return 'members';
  if (retainedEarningsAccounts.includes(normalized)) return 'retained';
  return null;
}

/**
 * Build a mapping of normalized account types to their original account types
 * This is needed for drill-down functionality to reverse the normalization
 */
function buildAccountTypeMapping(
  typeGroups: Map<string, string[]>
): AccountTypeMapping[] {
  return Array.from(typeGroups.entries()).map(([normalizedName, originalTypes]) => ({
    normalizedName,
    originalTypes
  }));
}

/**
 * Income Statement Processor Class
 * Handles processing of GL journal entries into financial statements
 */
export class IncomeStatementProcessor2 {
  private glData: GLJournalEntry2[];

  constructor(glData: GLJournalEntry2[]) {
    this.glData = glData;
  }

  /**
   * Process financial statements for all companies (P&L Summary - TTM)
   */
  processFinancialStatements(selectedYear: number, endingMonth: number): Record<string, CompanyData2> {
    const companies = ['PCH', 'CHA', 'CLE', 'TRA'];
    const result: Record<string, CompanyData2> = {};

    // Process each company
    companies.forEach(entity => {
      result[entity] = this.processCompanyFinancialStatement(entity, selectedYear, endingMonth);
    });

    // Create consolidated PAS data (PCH + CHA)
    result['PAS'] = this.processConsolidatedFinancialStatement(selectedYear, endingMonth);

    return result;
  }

  /**
   * Process detailed financial statements for all companies (P&L Detail)
   */
  processDetailedFinancialStatements(selectedYear: number, endingMonth: number): Record<string, CompanyData2> {
    const companies = ['PCH', 'CHA', 'CLE', 'TRA'];
    const result: Record<string, CompanyData2> = {};

    // Process each company with detailed view
    companies.forEach(entity => {
      result[entity] = this.processDetailedCompanyFinancialStatement(entity, selectedYear, endingMonth);
    });

    // Create consolidated PAS data (PCH + CHA) with detailed view
    result['PAS'] = this.processDetailedConsolidatedFinancialStatement(selectedYear, endingMonth);

    return result;
  }

  /**
   * Process detailed TTM financial statements for all companies (P&L Detail - TTM)
   */
  processDetailedTTMFinancialStatements(selectedYear: number, endingMonth: number): Record<string, CompanyData2> {
    const companies = ['PCH', 'CHA', 'CLE', 'TRA'];
    const result: Record<string, CompanyData2> = {};

    // Process each company with detailed TTM view
    companies.forEach(entity => {
      result[entity] = this.processDetailedTTMCompanyFinancialStatement(entity, selectedYear, endingMonth);
    });

    // Create consolidated PAS data (PCH + CHA) with detailed TTM view
    result['PAS'] = this.processDetailedTTMConsolidatedFinancialStatement(selectedYear, endingMonth);

    return result;
  }

  /**
   * Process Cost Center P&L statements (grouped by last 4 digits of account ID)
   */
  processCostCenterFinancialStatements(selectedYear: number, endingMonth: number): Record<string, CompanyData2> {
    const companies = ['PCH', 'CHA', 'CLE', 'TRA'];
    const result: Record<string, CompanyData2> = {};

    // Process each company with cost center view
    companies.forEach(entity => {
      result[entity] = this.processCostCenterByCompany(entity, selectedYear, endingMonth);
    });

    // Create consolidated PAS data (PCH + CHA) with cost center view
    result['PAS'] = this.processConsolidatedCostCenter(selectedYear, endingMonth);

    return result;
  }

  /**
   * Process a single company's financial statement (P&L Summary - TTM)
   */
  private processCompanyFinancialStatement(entity: string, selectedYear: number, endingMonth: number): CompanyData2 {
    // Filter data for this company
    const companyData = this.glData.filter(entry => entry.Entity === entity);

    // Generate 12-month trailing period
    const displayPeriods = this.generate12MonthPeriod(selectedYear, endingMonth);

    // Filter for P&L accounts only (exclude Balance Sheet accounts)
    const plData = companyData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      const acctType = (entry.AcctType || '').toLowerCase();
      return (
        acctClass === 'sales' || 
        acctClass.includes('expense') || 
        acctClass === 'expenses' ||
        acctClass === 'expensses' ||
        acctClass === 'cost of goods sold' ||
        acctClass === 'cogs' ||
        acctClass === 'income' ||
        acctClass === 'other income' ||
        acctClass === 'taxes' ||
        acctType.includes('cost of goods sold') ||
        acctType.includes('cogs')
      );
    });

    // Separate data by AcctClass FIRST
    const revenueData = plData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      return acctClass === 'sales';
    });

    const cogsData = plData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      return acctClass === 'cost of goods sold' || acctClass === 'cogs';
    });

    const expenseData = plData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      const acctId = (entry.AcctId || '').trim();
      
      // Include expenses but exclude income taxes
      const isExpense = acctClass.includes('expense') || acctClass === 'expenses' || acctClass === 'expensses';
      const isTax = acctClass === 'taxes' || acctId.startsWith('85000');
      
      return isExpense && !isTax;
    });

    // Helper to check if an entry is an interest expense account
    const isInterestExpense = (entry: GLJournalEntry2): boolean => {
      const acctType = (entry.AcctType || '').toLowerCase();
      const acctName = (entry.AcctName || '').toLowerCase();
      const acctId = (entry.AcctId || '').trim();
      
      // Exclude accounts 720200000 (Interest Charges/Late Fees) and 770000000 (Interest Expense)
      // These should stay in Other Expense under G&A
      if (acctId === '720200000' || acctId === '770000000') {
        return false;
      }
      
      return acctType.includes('interest') || acctName.includes('interest');
    };

    // Separate D&A and Interest from regular expenses BEFORE processing
    const depreciationData = expenseData.filter(entry => isDepreciation(entry));
    const amortizationData = expenseData.filter(entry => isAmortization(entry));
    const regularExpenseData = expenseData.filter(entry => !isDepreciationAmortization(entry) && !isInterestExpense(entry));

    // Discover account types within each category
    const revenueTypes = [...new Set(revenueData.map(row => row.AcctType))].filter(Boolean);
    const cogsTypes = [...new Set(cogsData.map(row => row.AcctType))].filter(Boolean);
    const expenseTypes = [...new Set(regularExpenseData.map(row => row.AcctType))].filter(Boolean);

    // Create normalization groups for each category
    const revenueTypeGroups = new Map<string, string[]>();
    revenueTypes.forEach(type => {
      const normalized = normalizeAccountType(type);
      if (!revenueTypeGroups.has(normalized)) {
        revenueTypeGroups.set(normalized, []);
      }
      revenueTypeGroups.get(normalized)!.push(type);
    });

    const cogsTypeGroups = new Map<string, string[]>();
    cogsTypes.forEach(type => {
      const normalized = normalizeAccountType(type);
      if (!cogsTypeGroups.has(normalized)) {
        cogsTypeGroups.set(normalized, []);
      }
      cogsTypeGroups.get(normalized)!.push(type);
    });

    const expenseTypeGroups = new Map<string, string[]>();
    expenseTypes.forEach(type => {
      const normalized = normalizeAccountType(type);
      if (!expenseTypeGroups.has(normalized)) {
        expenseTypeGroups.set(normalized, []);
      }
      expenseTypeGroups.get(normalized)!.push(type);
    });


    // Headers: Account Type, 12 months, 2 YTD columns
    const monthHeaders = displayPeriods.map(p => p.key);
    const headers = ['Account', ...monthHeaders, `YTD ${selectedYear}`, `YTD ${selectedYear - 1}`];

    let csvLines = [headers.join(',')];

    // Helper to get minimum AcctTypeId for a normalized type
    const getMinAcctTypeId = (normalizedType: string, typeGroups: Map<string, string[]>, sourceData: GLJournalEntry2[]): number => {
      const originalTypes = typeGroups.get(normalizedType) || [];
      const entries = sourceData.filter(e => originalTypes.includes(e.AcctType));
      if (entries.length === 0) return 999999;
      return Math.min(...entries.map(e => e.AcctTypeId || 999999));
    };

    // Get normalized types for each category, sorted by AcctTypeId
    const normalizedRevenueTypes = Array.from(revenueTypeGroups.keys()).sort((a, b) => {
      const aId = getMinAcctTypeId(a, revenueTypeGroups, revenueData);
      const bId = getMinAcctTypeId(b, revenueTypeGroups, revenueData);
      return aId - bId;
    });
    // Custom COGS priority: IC COGS Elimination comes right after COGS Intercompany
    const getCogsPriority = (type: string): number => {
      if (type === 'Cost of Goods Sold Third Party') return 1;
      if (type === 'COGS Intercompany') return 2;
      if (type === 'IC COGS Elimination') return 3;
      if (type === 'Labor Variance') return 4;
      if (type === 'Material Variance') return 5;
      return 10;
    };
    const normalizedCogsTypes = Array.from(cogsTypeGroups.keys()).sort((a, b) => getCogsPriority(a) - getCogsPriority(b));
    const normalizedExpenseTypes = Array.from(expenseTypeGroups.keys()).sort((a, b) => {
      const aId = getMinAcctTypeId(a, expenseTypeGroups, regularExpenseData);
      const bId = getMinAcctTypeId(b, expenseTypeGroups, regularExpenseData);
      return aId - bId;
    });

    // ===== REVENUE SECTION =====
    const revenueTotals = new Array(14).fill(0);

    normalizedRevenueTypes.forEach(normalizedType => {
      // Get all original account types that map to this normalized type
      const originalTypes = revenueTypeGroups.get(normalizedType) || [];
      const typeData = revenueData.filter(entry => originalTypes.includes(entry.AcctType));
      if (typeData.length === 0) return;
      
      const values: (number | string)[] = [];
      
      // Process 12 months
      displayPeriods.forEach(period => {
        const periodData = typeData.filter(d => d.Year === period.year && d.Period === period.period);
        const sum = periodData.reduce((acc, entry) => acc + (-entry.Amount), 0);
        values.push(sum === 0 ? 0 : sum);
        
        const idx = displayPeriods.indexOf(period);
        if (typeof sum === 'number') revenueTotals[idx] += sum;
      });
      
      // YTD current
      const ytdCurrent = typeData
        .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
        .reduce((acc, entry) => acc + (-entry.Amount), 0);
      values.push(ytdCurrent === 0 ? 0 : ytdCurrent);
      revenueTotals[12] += (typeof ytdCurrent === 'number' ? ytdCurrent : 0);
      
      // YTD prior
      const ytdPrior = typeData
        .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
        .reduce((acc, entry) => acc + (-entry.Amount), 0);
      values.push(ytdPrior === 0 ? 0 : ytdPrior);
      revenueTotals[13] += (typeof ytdPrior === 'number' ? ytdPrior : 0);
      
      csvLines.push(`${normalizedType},${values.join(',')}`);
    });

    csvLines.push(`Total Revenue,${revenueTotals.map(v => v === 0 ? 0 : v).join(',')}`);

    // ===== COGS SECTION =====
    csvLines.push('');
    const cogsTotals = new Array(14).fill(0);

    normalizedCogsTypes.forEach(normalizedType => {
      // Get all original account types that map to this normalized type
      const originalTypes = cogsTypeGroups.get(normalizedType) || [];
      const typeData = cogsData.filter(entry => originalTypes.includes(entry.AcctType));
      if (typeData.length === 0) return;
      
      const values: (number | string)[] = [];
      
      // Process 12 months
      displayPeriods.forEach(period => {
        const periodData = typeData.filter(d => d.Year === period.year && d.Period === period.period);
        const sum = periodData.reduce((acc, entry) => acc + entry.Amount, 0);
        values.push(sum === 0 ? 0 : sum);
        
        const idx = displayPeriods.indexOf(period);
        if (typeof sum === 'number') cogsTotals[idx] += sum;
      });
      
      // YTD current
      const ytdCurrent = typeData
        .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
        .reduce((acc, entry) => acc + entry.Amount, 0);
      values.push(ytdCurrent === 0 ? 0 : ytdCurrent);
      cogsTotals[12] += (typeof ytdCurrent === 'number' ? ytdCurrent : 0);
      
      // YTD prior
      const ytdPrior = typeData
        .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
        .reduce((acc, entry) => acc + entry.Amount, 0);
      values.push(ytdPrior === 0 ? 0 : ytdPrior);
      cogsTotals[13] += (typeof ytdPrior === 'number' ? ytdPrior : 0);
      
      csvLines.push(`${normalizedType},${values.join(',')}`);
    });

    csvLines.push(`Total COGS,${cogsTotals.map(v => v === 0 ? 0 : v).join(',')}`);

    // Gross Margin = Revenue - COGS
    const grossProfit = revenueTotals.map((r, i) => r - cogsTotals[i]);
    csvLines.push('');
    csvLines.push(`Gross Margin,${grossProfit.map(v => v === 0 ? 0 : v).join(',')}`);

    
    // Calculate Gross Margin % = (Gross Margin / Revenue) * 100
    const grossMarginPercent = revenueTotals.map((r, i) => {
      if (r === 0) return '';
      return ((grossProfit[i] / r) * 100).toFixed(1);
    });
    csvLines.push(`Gross Margin %,${grossMarginPercent.join(',')}`);

    // ===== EXPENSES SECTION =====
    csvLines.push('');
    const expenseTotals = new Array(14).fill(0);
    
    // Calculate depreciation and amortization totals separately
    const depreciationTotals = new Array(14).fill(0);
    const amortizationTotals = new Array(14).fill(0);
    
    displayPeriods.forEach((period, idx) => {
      depreciationTotals[idx] = depreciationData
        .filter(d => d.Year === period.year && d.Period === period.period)
        .reduce((acc, e) => acc + e.Amount, 0);
      
      amortizationTotals[idx] = amortizationData
        .filter(d => d.Year === period.year && d.Period === period.period)
        .reduce((acc, e) => acc + e.Amount, 0);
    });
    
    // YTD current year
    depreciationTotals[12] = depreciationData
      .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
      .reduce((acc, entry) => acc + entry.Amount, 0);
    amortizationTotals[12] = amortizationData
      .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
      .reduce((acc, entry) => acc + entry.Amount, 0);
    
    // YTD prior year
    depreciationTotals[13] = depreciationData
      .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
      .reduce((acc, entry) => acc + entry.Amount, 0);
    amortizationTotals[13] = amortizationData
      .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
      .reduce((acc, entry) => acc + entry.Amount, 0);
    
    // Combined D&A totals for EBIT calculation
    const daTotals = depreciationTotals.map((d, i) => d + amortizationTotals[i]);

    // Process regular expenses (D&A already excluded)
    normalizedExpenseTypes.forEach(normalizedType => {
      // Get all original account types that map to this normalized type
      const originalTypes = expenseTypeGroups.get(normalizedType) || [];
      const typeData = regularExpenseData.filter(entry => originalTypes.includes(entry.AcctType));
      if (typeData.length === 0) return;
      
      const values: (number | string)[] = [];
      
      // Process 12 months
      displayPeriods.forEach(period => {
        const periodData = typeData.filter(d => d.Year === period.year && d.Period === period.period);
        const sum = periodData.reduce((acc, entry) => acc + entry.Amount, 0);
        values.push(sum === 0 ? 0 : sum);
        
        const idx = displayPeriods.indexOf(period);
        if (typeof sum === 'number') {
          expenseTotals[idx] += sum;
        }
      });
      
      // YTD current
      const ytdCurrent = typeData
        .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
        .reduce((acc, entry) => acc + entry.Amount, 0);
      values.push(ytdCurrent === 0 ? 0 : ytdCurrent);
      expenseTotals[12] += (typeof ytdCurrent === 'number' ? ytdCurrent : 0);
      
      // YTD prior
      const ytdPrior = typeData
        .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
        .reduce((acc, entry) => acc + entry.Amount, 0);
      values.push(ytdPrior === 0 ? 0 : ytdPrior);
      expenseTotals[13] += (typeof ytdPrior === 'number' ? ytdPrior : 0);
      
      csvLines.push(`${normalizedType},${values.join(',')}`);
    });

    csvLines.push(`Total Operating Expenses,${expenseTotals.map(v => v === 0 ? 0 : v).join(',')}`);
    csvLines.push('');

    // EBITDA = Gross Profit - Operating Expenses (before D&A)
    const ebitda = grossProfit.map((gp, i) => gp - expenseTotals[i]);
    csvLines.push(`EBITDA,${ebitda.map(v => v === 0 ? 0 : v).join(',')}`);
    csvLines.push('');

    // D&A line
      csvLines.push(`Depreciation,${depreciationTotals.map(v => v === 0 ? 0 : v).join(',')}`);
      csvLines.push(`Amortization,${amortizationTotals.map(v => v === 0 ? 0 : v).join(',')}`);
    csvLines.push('');

    // EBIT = EBITDA - D&A
    const ebit = ebitda.map((eb, i) => eb - daTotals[i]);
    csvLines.push(`EBIT,${ebit.map(v => v === 0 ? 0 : v).join(',')}`);

    csvLines.push('');

    // isInterestExpense helper is already defined earlier in this method

    // Other income - calculate from data using AcctClass, EXCLUDING interest expense
    const otherIncomeData = plData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      const isOtherIncome = acctClass === 'income' || acctClass === 'other income';
      return isOtherIncome && !isInterestExpense(entry);
    });
    const otherIncome = new Array(14).fill(0);
    
    displayPeriods.forEach((period, idx) => {
      const periodSum = otherIncomeData
        .filter(d => d.Year === period.year && d.Period === period.period)
        .reduce((acc, entry) => acc + (-entry.Amount), 0);
      otherIncome[idx] = periodSum;
    });
    
    // YTD current
    const otherIncomeYtdCurrent = otherIncomeData
      .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
      .reduce((acc, entry) => acc + (-entry.Amount), 0);
    otherIncome[12] = otherIncomeYtdCurrent;
    
    // YTD prior
    const otherIncomeYtdPrior = otherIncomeData
      .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
      .reduce((acc, entry) => acc + (-entry.Amount), 0);
    otherIncome[13] = otherIncomeYtdPrior;
    
    csvLines.push(`Other Income,${otherIncome.map(v => v === 0 ? 0 : v).join(',')}`);

    // Interest Expense - calculate from interest-related accounts
    const interestExpenseData = plData.filter(entry => isInterestExpense(entry));
    const interestExpense = new Array(14).fill(0);
    
    displayPeriods.forEach((period, idx) => {
      const periodSum = interestExpenseData
        .filter(d => d.Year === period.year && d.Period === period.period)
        .reduce((acc, entry) => acc + entry.Amount, 0);
      interestExpense[idx] = periodSum;
    });
    
    // YTD current
    const interestExpenseYtdCurrent = interestExpenseData
      .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
      .reduce((acc, entry) => acc + entry.Amount, 0);
    interestExpense[12] = interestExpenseYtdCurrent;
    
    // YTD prior
    const interestExpenseYtdPrior = interestExpenseData
      .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
      .reduce((acc, entry) => acc + entry.Amount, 0);
    interestExpense[13] = interestExpenseYtdPrior;
    
    csvLines.push(`Interest Expense,${interestExpense.map(v => v === 0 ? 0 : v).join(',')}`);

    // Income Before Tax = EBIT + Other Income - Interest Expense
    const incomeBeforeTax = ebit.map((eb, i) => eb + otherIncome[i] - interestExpense[i]);
    csvLines.push(`Income Before Tax,${incomeBeforeTax.map(v => v === 0 ? 0 : v).join(',')}`);


    // Income Tax - calculate from data
    const incomeTaxData = plData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      return acctClass === 'taxes';
    });
    const incomeTax = new Array(14).fill(0);
    
    displayPeriods.forEach((period, idx) => {
      const periodSum = incomeTaxData
        .filter(d => d.Year === period.year && d.Period === period.period)
        .reduce((acc, entry) => acc + entry.Amount, 0);
      incomeTax[idx] = periodSum;
    });
    
    // YTD current
    const incomeTaxYtdCurrent = incomeTaxData
      .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
      .reduce((acc, entry) => acc + entry.Amount, 0);
    incomeTax[12] = incomeTaxYtdCurrent;
    
    // YTD prior
    const incomeTaxYtdPrior = incomeTaxData
      .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
      .reduce((acc, entry) => acc + entry.Amount, 0);
    incomeTax[13] = incomeTaxYtdPrior;
    
    csvLines.push('');
    csvLines.push(`Income Tax,${incomeTax.map(v => v === 0 ? 0 : v).join(',')}`);
    csvLines.push('');

    const netIncome = incomeBeforeTax.map((ibt, i) => ibt - incomeTax[i]);
    csvLines.push(`Net Income,${netIncome.map(v => v === 0 ? 0 : v).join(',')}`);


    // Calculate Profit Margin % = (Net Income / Revenue) * 100
    const profitMarginPercent = revenueTotals.map((r, i) => {
      if (r === 0) return '';
      return ((netIncome[i] / r) * 100).toFixed(1);
    });
    csvLines.push(`Profit Margin %,${profitMarginPercent.join(',')}`);

    // Build account type mappings for drill-down
    const accountTypeMappings: AccountTypeMappingsByCategory = {
      revenue: buildAccountTypeMapping(revenueTypeGroups),
      cogs: buildAccountTypeMapping(cogsTypeGroups),
      expenses: [
        ...buildAccountTypeMapping(expenseTypeGroups),
        // Add D&A mappings for drill-down using AcctName pattern
        {
          normalizedName: 'Depreciation',
          acctNamePattern: 'depreciation'
        },
        {
          normalizedName: 'Amortization',
          acctNamePattern: 'amortization'
        }
      ],
      otherIncome: [
        {
          normalizedName: 'Other Income',
          acctTypeIdRange: { min: 800, max: 889 }
        },
        {
          normalizedName: 'Interest Expense',
          acctNamePattern: 'interest'
        }
      ],
      otherExpenses: [{
        normalizedName: 'Income Tax',
        acctTypeId: 890
      }]
    };

    return {
      title: `${entity} P&L Summary - TTM`,
      csv: csvLines.join('\n'),
      accountTypeMappings
    };
  }

  /**
   * Process consolidated financial statement (PAS = PCH + CHA) (P&L Summary - TTM)
   */
  private processConsolidatedFinancialStatement(selectedYear: number, endingMonth: number): CompanyData2 {
    // Combine PCH and CHA data
    const consolidatedData = this.glData.filter(entry => entry.Entity === 'PCH' || entry.Entity === 'CHA');

    // Generate 12-month trailing period
    const displayPeriods = this.generate12MonthPeriod(selectedYear, endingMonth);

    // Filter for P&L accounts only (exclude Balance Sheet accounts)
    const plData = consolidatedData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      const acctType = (entry.AcctType || '').toLowerCase();
      return (
        acctClass === 'sales' || 
        acctClass.includes('expense') || 
        acctClass === 'expenses' ||
        acctClass === 'expensses' ||
        acctClass === 'cost of goods sold' ||
        acctClass === 'cogs' ||
        acctClass === 'income' ||
        acctClass === 'other income' ||
        acctClass === 'taxes' ||
        acctType.includes('cost of goods sold') ||
        acctType.includes('cogs')
      );
    });

    // Separate data by AcctClass FIRST
    const revenueData = plData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      return acctClass === 'sales';
    });

    const cogsData = plData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      return acctClass === 'cost of goods sold' || acctClass === 'cogs';
    });

    const expenseData = plData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      const acctId = (entry.AcctId || '').trim();
      
      // Include expenses but exclude income taxes
      const isExpense = acctClass.includes('expense') || acctClass === 'expenses' || acctClass === 'expensses';
      const isTax = acctClass === 'taxes' || acctId.startsWith('85000');
      
      return isExpense && !isTax;
    });

    // Helper to check if an entry is an interest expense account
    const isInterestExpense = (entry: GLJournalEntry2): boolean => {
      const acctType = (entry.AcctType || '').toLowerCase();
      const acctName = (entry.AcctName || '').toLowerCase();
      const acctId = (entry.AcctId || '').trim();
      
      // Exclude accounts 720200000 (Interest Charges/Late Fees) and 770000000 (Interest Expense)
      // These should stay in Other Expense under G&A
      if (acctId === '720200000' || acctId === '770000000') {
        return false;
      }
      
      return acctType.includes('interest') || acctName.includes('interest');
    };

    // Separate D&A and Interest from regular expenses BEFORE processing
    const depreciationData = expenseData.filter(entry => isDepreciation(entry));
    const amortizationData = expenseData.filter(entry => isAmortization(entry));
    const regularExpenseData = expenseData.filter(entry => !isDepreciationAmortization(entry) && !isInterestExpense(entry));

    // Discover account types within each category
    const revenueTypes = [...new Set(revenueData.map(row => row.AcctType))].filter(Boolean);
    const cogsTypes = [...new Set(cogsData.map(row => row.AcctType))].filter(Boolean);
    const expenseTypes = [...new Set(regularExpenseData.map(row => row.AcctType))].filter(Boolean);

    // Create normalization groups for each category
    const revenueTypeGroups = new Map<string, string[]>();
    revenueTypes.forEach(type => {
      const normalized = normalizeAccountType(type);
      if (!revenueTypeGroups.has(normalized)) {
        revenueTypeGroups.set(normalized, []);
      }
      revenueTypeGroups.get(normalized)!.push(type);
    });

    const cogsTypeGroups = new Map<string, string[]>();
    cogsTypes.forEach(type => {
      const normalized = normalizeAccountType(type);
      if (!cogsTypeGroups.has(normalized)) {
        cogsTypeGroups.set(normalized, []);
      }
      cogsTypeGroups.get(normalized)!.push(type);
    });

    const expenseTypeGroups = new Map<string, string[]>();
    expenseTypes.forEach(type => {
      const normalized = normalizeAccountType(type);
      if (!expenseTypeGroups.has(normalized)) {
        expenseTypeGroups.set(normalized, []);
      }
      expenseTypeGroups.get(normalized)!.push(type);
    });


    // Headers
    const monthHeaders = displayPeriods.map(p => p.key);
    const headers = ['Account', ...monthHeaders, `YTD ${selectedYear}`, `YTD ${selectedYear - 1}`];

    let csvLines = [headers.join(',')];

    // Helper to get minimum AcctTypeId for a normalized type
    const getMinAcctTypeId = (normalizedType: string, typeGroups: Map<string, string[]>, sourceData: GLJournalEntry2[]): number => {
      const originalTypes = typeGroups.get(normalizedType) || [];
      const entries = sourceData.filter(e => originalTypes.includes(e.AcctType));
      if (entries.length === 0) return 999999;
      return Math.min(...entries.map(e => e.AcctTypeId || 999999));
    };

    // Get normalized types for each category, sorted by AcctTypeId
    const normalizedRevenueTypes = Array.from(revenueTypeGroups.keys()).sort((a, b) => {
      const aId = getMinAcctTypeId(a, revenueTypeGroups, revenueData);
      const bId = getMinAcctTypeId(b, revenueTypeGroups, revenueData);
      return aId - bId;
    });
    // Custom COGS priority: IC COGS Elimination comes right after COGS Intercompany
    const getCogsPriority = (type: string): number => {
      if (type === 'Cost of Goods Sold Third Party') return 1;
      if (type === 'COGS Intercompany') return 2;
      if (type === 'IC COGS Elimination') return 3;
      if (type === 'Labor Variance') return 4;
      if (type === 'Material Variance') return 5;
      return 10;
    };
    const normalizedCogsTypes = Array.from(cogsTypeGroups.keys()).sort((a, b) => getCogsPriority(a) - getCogsPriority(b));
    const normalizedExpenseTypes = Array.from(expenseTypeGroups.keys()).sort((a, b) => {
      const aId = getMinAcctTypeId(a, expenseTypeGroups, regularExpenseData);
      const bId = getMinAcctTypeId(b, expenseTypeGroups, regularExpenseData);
      return aId - bId;
    });

    // ===== REVENUE SECTION =====
    const revenueTotals = new Array(14).fill(0);

    normalizedRevenueTypes.forEach(normalizedType => {
      // Get all original account types that map to this normalized type
      const originalTypes = revenueTypeGroups.get(normalizedType) || [];
      const typeData = revenueData.filter(entry => originalTypes.includes(entry.AcctType));
      if (typeData.length === 0) return;
      
      const values: (number | string)[] = [];
      
      // Process 12 months
      displayPeriods.forEach(period => {
        const periodData = typeData.filter(d => d.Year === period.year && d.Period === period.period);
        const sum = periodData.reduce((acc, entry) => acc + (-entry.Amount), 0);
        values.push(sum === 0 ? 0 : sum);

        
        const idx = displayPeriods.indexOf(period);
        if (typeof sum === 'number') revenueTotals[idx] += sum;
      });
      
      // YTD current
      const ytdCurrent = typeData
        .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
        .reduce((acc, entry) => acc + (-entry.Amount), 0);
      values.push(ytdCurrent === 0 ? 0 : ytdCurrent);

      revenueTotals[12] += (typeof ytdCurrent === 'number' ? ytdCurrent : 0);
      
      // YTD prior
      const ytdPrior = typeData
        .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
        .reduce((acc, entry) => acc + (-entry.Amount), 0);
      values.push(ytdPrior === 0 ? 0 : ytdPrior);

      revenueTotals[13] += (typeof ytdPrior === 'number' ? ytdPrior : 0);
      
      csvLines.push(`${normalizedType},${values.join(',')}`);
    });

    // Calculate IC Sales Elimination for consolidated PAS
    const icSalesData = revenueData.filter(entry => {
      const normalized = normalizeAccountType(entry.AcctType);
      return normalized === 'Sales Intercompany';
    });

    if (icSalesData.length > 0) {
      const icSalesElimination = new Array(14).fill(0);
      
        // Calculate elimination for each period
        displayPeriods.forEach((period, idx) => {
          const periodData = icSalesData.filter(d => d.Year === period.year && d.Period === period.period);
          const sum = periodData.reduce((acc, entry) => acc + (-entry.Amount), 0);
          icSalesElimination[idx] = -sum; // Negate for elimination
        });

        // YTD current
        const ytdCurrent = icSalesData
          .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + (-entry.Amount), 0);
        icSalesElimination[12] = -ytdCurrent;

        // YTD prior
        const ytdPrior = icSalesData
          .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + (-entry.Amount), 0);
        icSalesElimination[13] = -ytdPrior;
      
      csvLines.push(`IC Sales Elimination,${icSalesElimination.map(v => v === 0 ? 0 : v).join(',')}`);

      // Update revenue totals
      icSalesElimination.forEach((val, idx) => {
        revenueTotals[idx] += val;
      });
    }

    csvLines.push(`Total Revenue,${revenueTotals.map(v => v === 0 ? 0 : v).join(',')}`);

    // ===== COGS SECTION =====
    csvLines.push('');
    const cogsTotals = new Array(14).fill(0);

    // Pre-calculate IC COGS Elimination for consolidated PAS
    const icCogsData = cogsData.filter(entry => {
      const normalized = normalizeAccountType(entry.AcctType);
      return normalized === 'COGS Intercompany';
    });
    const icCogsElimination = new Array(14).fill(0);
    const hasIcCogsElimination = icCogsData.length > 0;
    
    if (hasIcCogsElimination) {
      displayPeriods.forEach((period, idx) => {
        const periodData = icCogsData.filter(d => d.Year === period.year && d.Period === period.period);
        const sum = periodData.reduce((acc, entry) => acc + entry.Amount, 0);
        icCogsElimination[idx] = -sum;
      });
      const ytdCurrent = icCogsData
        .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
        .reduce((acc, entry) => acc + entry.Amount, 0);
      icCogsElimination[12] = -ytdCurrent;
      const ytdPrior = icCogsData
        .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
        .reduce((acc, entry) => acc + entry.Amount, 0);
      icCogsElimination[13] = -ytdPrior;
    }

    // Add IC COGS Elimination to the sorted types if it exists
    const cogsTypesWithElimination = hasIcCogsElimination 
      ? [...normalizedCogsTypes, 'IC COGS Elimination'].sort((a, b) => getCogsPriority(a) - getCogsPriority(b))
      : normalizedCogsTypes;

    cogsTypesWithElimination.forEach(normalizedType => {
      // Handle IC COGS Elimination specially
      if (normalizedType === 'IC COGS Elimination') {
        csvLines.push(`IC COGS Elimination,${icCogsElimination.map(v => v === 0 ? 0 : v).join(',')}`);
        icCogsElimination.forEach((val, idx) => {
          cogsTotals[idx] += val;
        });
        return;
      }

      // Get all original account types that map to this normalized type
      const originalTypes = cogsTypeGroups.get(normalizedType) || [];
      const typeData = cogsData.filter(entry => originalTypes.includes(entry.AcctType));
      if (typeData.length === 0) return;
      
      const values: (number | string)[] = [];
      
      // Process 12 months
      displayPeriods.forEach(period => {
        const periodData = typeData.filter(d => d.Year === period.year && d.Period === period.period);
        const sum = periodData.reduce((acc, entry) => acc + entry.Amount, 0);
        values.push(sum === 0 ? 0 : sum);

        
        const idx = displayPeriods.indexOf(period);
        if (typeof sum === 'number') cogsTotals[idx] += sum;
      });
      
      // YTD current
      const ytdCurrent = typeData
        .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
        .reduce((acc, entry) => acc + entry.Amount, 0);
      values.push(ytdCurrent === 0 ? 0 : ytdCurrent);

      cogsTotals[12] += (typeof ytdCurrent === 'number' ? ytdCurrent : 0);
      
      // YTD prior
      const ytdPrior = typeData
        .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
        .reduce((acc, entry) => acc + entry.Amount, 0);
      values.push(ytdPrior === 0 ? 0 : ytdPrior);

      cogsTotals[13] += (typeof ytdPrior === 'number' ? ytdPrior : 0);
      
      csvLines.push(`${normalizedType},${values.join(',')}`);
    });

    csvLines.push(`Total COGS,${cogsTotals.map(v => v === 0 ? 0 : v).join(',')}`);

    // Gross Margin = Revenue - COGS
    const grossProfit = revenueTotals.map((r, i) => r - cogsTotals[i]);
    csvLines.push('');
    csvLines.push(`Gross Margin,${grossProfit.map(v => v === 0 ? 0 : v).join(',')}`);

    
    // Calculate Gross Margin % = (Gross Margin / Revenue) * 100
    const grossMarginPercent = revenueTotals.map((r, i) => {
      if (r === 0) return '';
      return ((grossProfit[i] / r) * 100).toFixed(1);
    });
    csvLines.push(`Gross Margin %,${grossMarginPercent.join(',')}`);

    // ===== EXPENSES SECTION =====
    csvLines.push('');
    const expenseTotals = new Array(14).fill(0);
    
    // Calculate depreciation and amortization totals separately
    const depreciationTotals = new Array(14).fill(0);
    const amortizationTotals = new Array(14).fill(0);
    
    displayPeriods.forEach((period, idx) => {
      depreciationTotals[idx] = depreciationData
        .filter(d => d.Year === period.year && d.Period === period.period)
        .reduce((acc, e) => acc + e.Amount, 0);
      
      amortizationTotals[idx] = amortizationData
        .filter(d => d.Year === period.year && d.Period === period.period)
        .reduce((acc, e) => acc + e.Amount, 0);
    });
    
    // YTD current year
    depreciationTotals[12] = depreciationData
      .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
      .reduce((acc, entry) => acc + entry.Amount, 0);
    amortizationTotals[12] = amortizationData
      .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
      .reduce((acc, entry) => acc + entry.Amount, 0);
    
    // YTD prior year
    depreciationTotals[13] = depreciationData
      .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
      .reduce((acc, entry) => acc + entry.Amount, 0);
    amortizationTotals[13] = amortizationData
      .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
      .reduce((acc, entry) => acc + entry.Amount, 0);
    
    // Combined D&A totals for EBIT calculation
    const daTotals = depreciationTotals.map((d, i) => d + amortizationTotals[i]);

    // Process regular expenses (D&A already excluded)
    normalizedExpenseTypes.forEach(normalizedType => {
      // Get all original account types that map to this normalized type
      const originalTypes = expenseTypeGroups.get(normalizedType) || [];
      const typeData = regularExpenseData.filter(entry => originalTypes.includes(entry.AcctType));
      if (typeData.length === 0) return;
      
      const values: (number | string)[] = [];
      
      // Process 12 months
      displayPeriods.forEach(period => {
        const periodData = typeData.filter(d => d.Year === period.year && d.Period === period.period);
        const sum = periodData.reduce((acc, entry) => acc + entry.Amount, 0);
        values.push(sum === 0 ? 0 : sum);

        
        const idx = displayPeriods.indexOf(period);
        if (typeof sum === 'number') {
          expenseTotals[idx] += sum;
        }
      });
      
      // YTD current
      const ytdCurrent = typeData
        .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
        .reduce((acc, entry) => acc + entry.Amount, 0);
      values.push(ytdCurrent === 0 ? 0 : ytdCurrent);

      expenseTotals[12] += (typeof ytdCurrent === 'number' ? ytdCurrent : 0);
      
      // YTD prior
      const ytdPrior = typeData
        .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
        .reduce((acc, entry) => acc + entry.Amount, 0);
      values.push(ytdPrior === 0 ? 0 : ytdPrior);

      expenseTotals[13] += (typeof ytdPrior === 'number' ? ytdPrior : 0);
      
      csvLines.push(`${normalizedType},${values.join(',')}`);
    });

    csvLines.push(`Total Operating Expenses,${expenseTotals.map(v => v === 0 ? 0 : v).join(',')}`);
    csvLines.push('');

    // EBITDA = Gross Profit - Operating Expenses (before D&A)
    const ebitda = grossProfit.map((gp, i) => gp - expenseTotals[i]);
    csvLines.push(`EBITDA,${ebitda.map(v => v === 0 ? 0 : v).join(',')}`);
    csvLines.push('');

    // D&A line
      csvLines.push(`Depreciation,${depreciationTotals.map(v => v === 0 ? 0 : v).join(',')}`);
      csvLines.push(`Amortization,${amortizationTotals.map(v => v === 0 ? 0 : v).join(',')}`);
    csvLines.push('');

    // EBIT = EBITDA - D&A
    const ebit = ebitda.map((eb, i) => eb - daTotals[i]);
    csvLines.push(`EBIT,${ebit.map(v => v === 0 ? 0 : v).join(',')}`);

    csvLines.push('');

    // isInterestExpense helper is already defined earlier in this method

    // Other income - calculate from data using AcctClass, EXCLUDING interest expense
    const otherIncomeData = plData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      const isOtherIncome = acctClass === 'income' || acctClass === 'other income';
      return isOtherIncome && !isInterestExpense(entry);
    });
    const otherIncome = new Array(14).fill(0);
    
    displayPeriods.forEach((period, idx) => {
      const periodSum = otherIncomeData
        .filter(d => d.Year === period.year && d.Period === period.period)
        .reduce((acc, entry) => acc + (-entry.Amount), 0);
      otherIncome[idx] = periodSum;
    });
    
    // YTD current
    const otherIncomeYtdCurrent = otherIncomeData
      .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
      .reduce((acc, entry) => acc + (-entry.Amount), 0);
    otherIncome[12] = otherIncomeYtdCurrent;
    
    // YTD prior
    const otherIncomeYtdPrior = otherIncomeData
      .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
      .reduce((acc, entry) => acc + (-entry.Amount), 0);
    otherIncome[13] = otherIncomeYtdPrior;
    
    csvLines.push(`Other Income,${otherIncome.map(v => v === 0 ? 0 : v).join(',')}`);

    // Interest Expense - calculate from interest-related accounts
    const interestExpenseData = plData.filter(entry => isInterestExpense(entry));
    const interestExpense = new Array(14).fill(0);
    
    displayPeriods.forEach((period, idx) => {
      const periodSum = interestExpenseData
        .filter(d => d.Year === period.year && d.Period === period.period)
        .reduce((acc, entry) => acc + entry.Amount, 0);
      interestExpense[idx] = periodSum;
    });
    
    // YTD current
    const interestExpenseYtdCurrent = interestExpenseData
      .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
      .reduce((acc, entry) => acc + entry.Amount, 0);
    interestExpense[12] = interestExpenseYtdCurrent;
    
    // YTD prior
    const interestExpenseYtdPrior = interestExpenseData
      .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
      .reduce((acc, entry) => acc + entry.Amount, 0);
    interestExpense[13] = interestExpenseYtdPrior;
    
    csvLines.push(`Interest Expense,${interestExpense.map(v => v === 0 ? 0 : v).join(',')}`);

    // Income Before Tax = EBIT + Other Income - Interest Expense
    const incomeBeforeTax = ebit.map((eb, i) => eb + otherIncome[i] - interestExpense[i]);
    csvLines.push(`Income Before Tax,${incomeBeforeTax.map(v => v === 0 ? 0 : v).join(',')}`);


    // Income Tax - calculate from data
    const incomeTaxData = plData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      return acctClass === 'taxes';
    });
    const incomeTax = new Array(14).fill(0);
    
    displayPeriods.forEach((period, idx) => {
      const periodSum = incomeTaxData
        .filter(d => d.Year === period.year && d.Period === period.period)
        .reduce((acc, entry) => acc + entry.Amount, 0);
      incomeTax[idx] = periodSum;
    });
    
    // YTD current
    const incomeTaxYtdCurrent = incomeTaxData
      .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
      .reduce((acc, entry) => acc + entry.Amount, 0);
    incomeTax[12] = incomeTaxYtdCurrent;
    
    // YTD prior
    const incomeTaxYtdPrior = incomeTaxData
      .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
      .reduce((acc, entry) => acc + entry.Amount, 0);
    incomeTax[13] = incomeTaxYtdPrior;
    
    csvLines.push('');
    csvLines.push(`Income Tax,${incomeTax.map(v => v === 0 ? 0 : v).join(',')}`);
    csvLines.push('');

    const netIncome = incomeBeforeTax.map((ibt, i) => ibt - incomeTax[i]);
    csvLines.push(`Net Income,${netIncome.map(v => v === 0 ? 0 : v).join(',')}`);


    // Calculate Profit Margin % = (Net Income / Revenue) * 100
    const profitMarginPercent = revenueTotals.map((r, i) => {
      if (r === 0) return '';
      return ((netIncome[i] / r) * 100).toFixed(1);
    });
    csvLines.push(`Profit Margin %,${profitMarginPercent.join(',')}`);

    // Build account type mappings for drill-down
    const accountTypeMappings: AccountTypeMappingsByCategory = {
      revenue: buildAccountTypeMapping(revenueTypeGroups),
      cogs: buildAccountTypeMapping(cogsTypeGroups),
      expenses: [
        ...buildAccountTypeMapping(expenseTypeGroups),
        // Add D&A mappings for drill-down using AcctName pattern
        {
          normalizedName: 'Depreciation',
          acctNamePattern: 'depreciation'
        },
        {
          normalizedName: 'Amortization',
          acctNamePattern: 'amortization'
        }
      ],
      otherIncome: [
        {
          normalizedName: 'Other Income',
          acctTypeIdRange: { min: 800, max: 889 }
        },
        {
          normalizedName: 'Interest Expense',
          acctNamePattern: 'interest'
        }
      ],
      otherExpenses: [{
        normalizedName: 'Income Tax',
        acctTypeId: 890
      }]
    };

    return {
      title: 'PAS Consolidated P&L Summary - TTM',
      csv: csvLines.join('\n'),
      accountTypeMappings
    };
  }

  /**
   * Process detailed company financial statement (P&L Detail)
   */
  private processDetailedCompanyFinancialStatement(entity: string, selectedYear: number, endingMonth: number): CompanyData2 {
    // Filter data for this company
    const companyData = this.glData.filter(entry => entry.Entity === entity);

    // Filter for P&L accounts only (exclude Balance Sheet accounts)
    const plData = companyData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      const acctType = (entry.AcctType || '').toLowerCase();
      return (
        acctClass === 'sales' || 
        acctClass.includes('expense') || 
        acctClass === 'expenses' ||
        acctClass === 'expensses' ||
        acctClass === 'cost of goods sold' ||
        acctClass === 'cogs' ||
        acctClass === 'income' ||
        acctClass === 'other income' ||
        acctClass === 'taxes' ||
        acctType.includes('cost of goods sold') ||
        acctType.includes('cogs')
      );
    });

    // Separate data by AcctClass FIRST
    const revenueData = plData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      return acctClass === 'sales';
    });

    const cogsData = plData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      return acctClass === 'cost of goods sold' || acctClass === 'cogs';
    });

    const expenseData = plData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      const acctId = (entry.AcctId || '').trim();
      
      // Include expenses but exclude income taxes
      const isExpense = acctClass.includes('expense') || acctClass === 'expenses' || acctClass === 'expensses';
      const isTax = acctClass === 'taxes' || acctId.startsWith('85000');
      
      return isExpense && !isTax;
    });

    // Separate D&A from regular expenses BEFORE processing
    const depreciationData = plData.filter(entry => isDepreciation(entry));
    const amortizationData = plData.filter(entry => isAmortization(entry));
    const regularExpenseData = expenseData.filter(entry => !isDepreciationAmortization(entry));

    const otherIncomeData = plData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      return acctClass === 'income' || acctClass === 'other income';
    });

    // Discover account types within each category
    const revenueTypes = [...new Set(revenueData.map(row => row.AcctType))].filter(Boolean);
    const cogsTypes = [...new Set(cogsData.map(row => row.AcctType))].filter(Boolean);
    const expenseTypes = [...new Set(regularExpenseData.map(row => row.AcctType))].filter(Boolean);
    const otherIncomeTypes = [...new Set(otherIncomeData.map(row => row.AcctType))].filter(Boolean);

    // Create normalization groups for each category
    const revenueTypeGroups = new Map<string, string[]>();
    revenueTypes.forEach(type => {
      const normalized = normalizeAccountType(type);
      if (!revenueTypeGroups.has(normalized)) {
        revenueTypeGroups.set(normalized, []);
      }
      revenueTypeGroups.get(normalized)!.push(type);
    });

    const cogsTypeGroups = new Map<string, string[]>();
    cogsTypes.forEach(type => {
      const normalized = normalizeAccountType(type);
      if (!cogsTypeGroups.has(normalized)) {
        cogsTypeGroups.set(normalized, []);
      }
      cogsTypeGroups.get(normalized)!.push(type);
    });

    const expenseTypeGroups = new Map<string, string[]>();
    expenseTypes.forEach(type => {
      const normalized = normalizeAccountType(type);
      if (!expenseTypeGroups.has(normalized)) {
        expenseTypeGroups.set(normalized, []);
      }
      expenseTypeGroups.get(normalized)!.push(type);
    });

    const otherIncomeTypeGroups = new Map<string, string[]>();
    otherIncomeTypes.forEach(type => {
      const normalized = normalizeAccountType(type);
      if (!otherIncomeTypeGroups.has(normalized)) {
        otherIncomeTypeGroups.set(normalized, []);
      }
      otherIncomeTypeGroups.get(normalized)!.push(type);
    });

    // Collect income tax account types
    const incomeTaxData = plData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      return acctClass === 'taxes';
    });
    const incomeTaxTypes = [...new Set(incomeTaxData.map(row => row.AcctType))].filter(Boolean);

    const incomeTaxTypeGroups = new Map<string, string[]>();
    incomeTaxTypes.forEach(type => {
      const normalized = 'Income Taxes';
      if (!incomeTaxTypeGroups.has(normalized)) {
        incomeTaxTypeGroups.set(normalized, []);
      }
      incomeTaxTypeGroups.get(normalized)!.push(type);
    });

    // Get normalized types for each category
    const normalizedRevenueTypes = Array.from(revenueTypeGroups.keys());
    const normalizedCogsTypes = Array.from(cogsTypeGroups.keys());
    const normalizedExpenseTypes = Array.from(expenseTypeGroups.keys());
    const normalizedOtherIncomeTypes = Array.from(otherIncomeTypeGroups.keys());
    const normalizedIncomeTaxTypes = Array.from(incomeTaxTypeGroups.keys());

    // Combine all normalized types for processing
    const normalizedAccountTypes = [
      ...normalizedRevenueTypes,
      ...normalizedCogsTypes,
      ...normalizedExpenseTypes
      // Other Income types are NOT processed as detailed sections
      // Income Tax types are NOT processed as detailed sections
      // They are calculated as summary totals later
    ];

    // Combine all type groups for later lookup
    const accountTypeGroups = new Map<string, string[]>([
      ...revenueTypeGroups.entries(),
      ...cogsTypeGroups.entries(),
      ...expenseTypeGroups.entries(),
      ...otherIncomeTypeGroups.entries(),
      ...incomeTaxTypeGroups.entries()
    ]);

    // Headers: Account, Current Month, % Sales, YTD Current, % Sales, YTD Prior
    const monthName = this.getMonthName(endingMonth);
    const headers = ['Account', `${monthName} ${selectedYear}`, '% Sales', `YTD ${selectedYear}`, '% Sales', `YTD ${selectedYear - 1}`];

    let csvLines = [headers.join(',')];

    // Track totals for calculations
    const totals: Record<string, number[]> = {};

    // First pass: calculate total sales revenue for % calculations
    const totalSalesRevenue = [0, 0, 0]; // [currentMonth, ytdCurrent, ytdPrior]

    normalizedRevenueTypes.forEach(normalizedType => {
      const originalTypes = accountTypeGroups.get(normalizedType) || [];
      const typeData = plData.filter(entry => originalTypes.includes(entry.AcctType));
      
      typeData.forEach(entry => {
        const isRevenue = true;
        const amount = isRevenue ? -entry.Amount : entry.Amount;
        
        // Current month
        if (entry.Year === selectedYear && entry.Period === endingMonth) {
          totalSalesRevenue[0] += amount;
        }
        // YTD current
        if (entry.Year === selectedYear && entry.Period >= 1 && entry.Period <= endingMonth) {
          totalSalesRevenue[1] += amount;
        }
        // YTD prior
        if (entry.Year === selectedYear - 1 && entry.Period >= 1 && entry.Period <= endingMonth) {
          totalSalesRevenue[2] += amount;
        }
      });
    });

    // Helper function to calculate % Sales
    const calculatePercentSales = (value: number, index: 0 | 1 | 2): string => {
      const salesBase = totalSalesRevenue[index];
      if (salesBase === 0) return '';
      return ((value / salesBase) * 100).toFixed(1);
    };

    // Helper functions to identify account types
    const isRevenueType = (acctType: string): boolean => {
      const lower = acctType.toLowerCase();
      return lower.includes('sales') || lower.includes('revenue') || lower.includes('income');
    };
    
    const isCogsType = (acctType: string): boolean => {
      const lower = acctType.toLowerCase();
      return lower.includes('cost of goods') || lower.includes('cogs');
    };

    // Helper function to process a revenue or COGS type
    const processType = (normalizedType: string, isRevenue: boolean) => {
      // Get all original account types that map to this normalized type
      const originalTypes = accountTypeGroups.get(normalizedType) || [];
      const typeData = plData.filter(entry => originalTypes.includes(entry.AcctType));
      
      if (typeData.length === 0) return;

      // Get unique accounts with their IDs, sorted by Account ID
      const uniqueAccounts = Array.from(
        new Map(typeData.map(entry => [entry.AcctName, entry.AcctId || ''])).entries()
      ).sort((a, b) => {
        const idA = a[1] || '';
        const idB = b[1] || '';
        return idA.localeCompare(idB);
      });
      const accountNames = uniqueAccounts.map(([name]) => name);

      // Add section header
      csvLines.push(`"  ${normalizedType}",,,,,`);

      const typeTotals = [0, 0, 0];

      accountNames.forEach(accountName => {
        const accountData = typeData.filter(entry => entry.AcctName === accountName);

        // Current month
        const currentMonth = accountData
          .filter(d => d.Year === selectedYear && d.Period === endingMonth)
          .reduce((acc, entry) => acc + (isRevenue ? -entry.Amount : entry.Amount), 0);

        // YTD current year
        const ytdCurrent = accountData
          .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + (isRevenue ? -entry.Amount : entry.Amount), 0);

        // YTD prior year
        const ytdPrior = accountData
          .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + (isRevenue ? -entry.Amount : entry.Amount), 0);

        typeTotals[0] += currentMonth;
        typeTotals[1] += ytdCurrent;
        typeTotals[2] += ytdPrior;

        const pctCurrentMonth = calculatePercentSales(currentMonth, 0);
        const pctYtdCurrent = calculatePercentSales(ytdCurrent, 1);
        
        // Filter out $0 rows
        if (currentMonth === 0 && ytdCurrent === 0 && ytdPrior === 0) {
          return;
        }
        
        csvLines.push(`"  ${accountName}",${currentMonth === 0 ? 0 : currentMonth},${pctCurrentMonth},${ytdCurrent === 0 ? 0 : ytdCurrent},${pctYtdCurrent},${ytdPrior === 0 ? 0 : ytdPrior}`);
      });

      totals[normalizedType] = typeTotals;

      // Type total row
      const pctTotalCurrent = calculatePercentSales(typeTotals[0], 0);
      const pctTotalYtd = calculatePercentSales(typeTotals[1], 1);
      csvLines.push(`"Total ${normalizedType}",${typeTotals[0] === 0 ? 0 : typeTotals[0]},${pctTotalCurrent},${typeTotals[1] === 0 ? 0 : typeTotals[1]},${pctTotalYtd},${typeTotals[2] === 0 ? 0 : typeTotals[2]}`);
      csvLines.push(',,,,,');
    };

    // Get unique AcctClass values from revenue and COGS data only
    const revenueAcctClasses = [...new Set(revenueData.map(entry => entry.AcctClass))].filter(Boolean);
    const cogsAcctClasses = [...new Set(cogsData.map(entry => entry.AcctClass))].filter(Boolean);

    // Process Revenue AcctClass values
    revenueAcctClasses.forEach(accountClass => {
      const classData = revenueData.filter(entry => entry.AcctClass === accountClass);
      
      if (classData.length === 0) return;
      
      // Add class header
      csvLines.push(`${accountClass.toUpperCase()},,,,,`);
      csvLines.push(',,,,,');
      
      // Process Revenue types within this class
      const revenueTypes = [...new Set(classData.map(e => e.AcctType))];
      revenueTypes.forEach(acctType => {
        // Find the normalized type for this AcctType
        let normalizedType = '';
        for (const [normType, origTypes] of revenueTypeGroups.entries()) {
          if (origTypes.includes(acctType)) {
            normalizedType = normType;
            break;
          }
        }
        if (normalizedType && normalizedRevenueTypes.includes(normalizedType)) {
          processType(normalizedType, true);
        }
      });
    });

    // Process COGS AcctClass values
    cogsAcctClasses.forEach(accountClass => {
      const classData = cogsData.filter(entry => entry.AcctClass === accountClass);
      
      if (classData.length === 0) return;
      
      // Add class header
      csvLines.push(`${accountClass.toUpperCase()},,,,,`);
      csvLines.push(',,,,,');
      
      // Process COGS types within this class
      const cogsTypes = [...new Set(classData.map(e => e.AcctType))];
      cogsTypes.forEach(acctType => {
        // Find the normalized type for this AcctType
        let normalizedType = '';
        for (const [normType, origTypes] of cogsTypeGroups.entries()) {
          if (origTypes.includes(acctType)) {
            normalizedType = normType;
            break;
          }
        }
        if (normalizedType && normalizedCogsTypes.includes(normalizedType)) {
          processType(normalizedType, false);
        }
      });
    });

    // Calculate Gross Margin immediately after COGS
    // Sum all revenue types
    const revenue = [0, 0, 0];
    normalizedRevenueTypes.forEach(type => {
      if (totals[type]) {
        totals[type].forEach((val, idx) => {
          revenue[idx] += val;
        });
      }
    });

    // Sum all COGS types
    const cogs = [0, 0, 0];
    normalizedCogsTypes.forEach(type => {
      if (totals[type]) {
        totals[type].forEach((val, idx) => {
          cogs[idx] += val;
        });
      }
    });

    const grossProfit = revenue.map((r, i) => r - cogs[i]);

    const gpPctCurrent = calculatePercentSales(grossProfit[0], 0);
    const gpPctYtd = calculatePercentSales(grossProfit[1], 1);
    csvLines.push(`"Gross Margin",${grossProfit[0] === 0 ? 0 : grossProfit[0]},${gpPctCurrent},${grossProfit[1] === 0 ? 0 : grossProfit[1]},${gpPctYtd},${grossProfit[2] === 0 ? 0 : grossProfit[2]}`);

    // Calculate Gross Margin % = (Gross Margin / Revenue) * 100
    const grossMarginPercent = revenue.map((r, i) => {
      if (r === 0) return '';
      return ((grossProfit[i] / r) * 100).toFixed(1);
    });
    csvLines.push(`"Gross Margin %",${grossMarginPercent[0]},,${grossMarginPercent[1]},,${grossMarginPercent[2]}`);
    csvLines.push(',,,,,');

    // Process Expense types (excluding D&A)
    normalizedExpenseTypes.forEach(normalizedType => {
      // Get all original account types that map to this normalized type
      const originalTypes = expenseTypeGroups.get(normalizedType) || [];
      const typeData = regularExpenseData.filter(entry => {
        // Explicit D&A check as safety net
        if (isDepreciationAmortization(entry)) {
          return false;
        }
        return originalTypes.includes(entry.AcctType);
      });
      
      if (typeData.length === 0) return;

      // Get unique accounts with their IDs, sorted by Account ID
      const uniqueAccounts = Array.from(
        new Map(typeData.map(entry => [entry.AcctName, entry.AcctId || ''])).entries()
      ).sort((a, b) => {
        const idA = a[1] || '';
        const idB = b[1] || '';
        return idA.localeCompare(idB);
      });
      const accountNames = uniqueAccounts.map(([name]) => name);

      // Add section header
      csvLines.push(`"${normalizedType}",,,,,`);

      const typeTotals = [0, 0, 0];

      accountNames.forEach(accountName => {
        const accountData = typeData.filter(entry => entry.AcctName === accountName);
        
        // Current month
        const currentMonth = accountData
          .filter(d => d.Year === selectedYear && d.Period === endingMonth)
          .reduce((acc, entry) => acc + entry.Amount, 0);

        // YTD current year
        const ytdCurrent = accountData
          .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + entry.Amount, 0);

        // YTD prior year
        const ytdPrior = accountData
          .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + entry.Amount, 0);

        typeTotals[0] += currentMonth;
        typeTotals[1] += ytdCurrent;
        typeTotals[2] += ytdPrior;

        const pctCurrentMonth = calculatePercentSales(currentMonth, 0);
        const pctYtdCurrent = calculatePercentSales(ytdCurrent, 1);
        
        // Filter out $0 rows
        if (currentMonth === 0 && ytdCurrent === 0 && ytdPrior === 0) {
          return;
        }
        
        csvLines.push(`"  ${accountName}",${currentMonth === 0 ? 0 : currentMonth},${pctCurrentMonth},${ytdCurrent === 0 ? 0 : ytdCurrent},${pctYtdCurrent},${ytdPrior === 0 ? 0 : ytdPrior}`);
      });

      totals[normalizedType] = typeTotals;

      // Type total row
      const pctTotalCurrent = calculatePercentSales(typeTotals[0], 0);
      const pctTotalYtd = calculatePercentSales(typeTotals[1], 1);
      csvLines.push(`"Total ${normalizedType}",${typeTotals[0] === 0 ? 0 : typeTotals[0]},${pctTotalCurrent},${typeTotals[1] === 0 ? 0 : typeTotals[1]},${pctTotalYtd},${typeTotals[2] === 0 ? 0 : typeTotals[2]}`);
      csvLines.push(',,,,,');
    });

    // Operating expenses - dynamically filter expense account types using AcctClass
    const totalOpExpenses = [0, 0, 0];
    normalizedExpenseTypes.forEach(type => {
      if (totals[type]) {
        totals[type].forEach((val, idx) => {
          totalOpExpenses[idx] += val;
        });
      }
    });

    const tePctCurrent = calculatePercentSales(totalOpExpenses[0], 0);
    const tePctYtd = calculatePercentSales(totalOpExpenses[1], 1);
    csvLines.push(`"Total Operating Expenses",${totalOpExpenses[0] === 0 ? 0 : totalOpExpenses[0]},${tePctCurrent},${totalOpExpenses[1] === 0 ? 0 : totalOpExpenses[1]},${tePctYtd},${totalOpExpenses[2] === 0 ? 0 : totalOpExpenses[2]}`);
    csvLines.push(',,,,,');

    // Calculate EBITDA = Gross Profit - Operating Expenses (excluding D&A)
    const ebitda = grossProfit.map((gp, i) => gp - totalOpExpenses[i]);
    const ebitdaPctCurrent = calculatePercentSales(ebitda[0], 0);
    const ebitdaPctYtd = calculatePercentSales(ebitda[1], 1);
    csvLines.push(`"EBITDA",${ebitda[0] === 0 ? 0 : ebitda[0]},${ebitdaPctCurrent},${ebitda[1] === 0 ? 0 : ebitda[1]},${ebitdaPctYtd},${ebitda[2] === 0 ? 0 : ebitda[2]}`);
    csvLines.push(',,,,,');

    // Calculate D&A totals
    const depreciation = [0, 0, 0];
    depreciationData.forEach(entry => {
      if (entry.Year === selectedYear && entry.Period === endingMonth) {
        depreciation[0] += entry.Amount;
      }
      if (entry.Year === selectedYear && entry.Period >= 1 && entry.Period <= endingMonth) {
        depreciation[1] += entry.Amount;
      }
      if (entry.Year === selectedYear - 1 && entry.Period >= 1 && entry.Period <= endingMonth) {
        depreciation[2] += entry.Amount;
      }
    });

    const amortization = [0, 0, 0];
    amortizationData.forEach(entry => {
      if (entry.Year === selectedYear && entry.Period === endingMonth) {
        amortization[0] += entry.Amount;
      }
      if (entry.Year === selectedYear && entry.Period >= 1 && entry.Period <= endingMonth) {
        amortization[1] += entry.Amount;
      }
      if (entry.Year === selectedYear - 1 && entry.Period >= 1 && entry.Period <= endingMonth) {
        amortization[2] += entry.Amount;
      }
    });

    // Process Depreciation Section
    csvLines.push(`"Depreciation",,,,,`);
    
    const depreciationAccounts = Array.from(
      new Map(depreciationData.map(entry => [entry.AcctName, entry.AcctId || ''])).entries()
    ).sort((a, b) => {
      const idA = a[1] || '';
      const idB = b[1] || '';
      return idA.localeCompare(idB);
    });

    const depreciationTotals = [0, 0, 0];

    depreciationAccounts.forEach(([accountName, accountId]) => {
      const accountData = depreciationData.filter(entry => entry.AcctName === accountName);
      
      // Current month
      const currentMonth = accountData
        .filter(d => d.Year === selectedYear && d.Period === endingMonth)
        .reduce((acc, entry) => acc + entry.Amount, 0);

      // YTD current year
      const ytdCurrent = accountData
        .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
        .reduce((acc, entry) => acc + entry.Amount, 0);

      // YTD prior year
      const ytdPrior = accountData
        .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
        .reduce((acc, entry) => acc + entry.Amount, 0);

      depreciationTotals[0] += currentMonth;
      depreciationTotals[1] += ytdCurrent;
      depreciationTotals[2] += ytdPrior;

      const pctCurrentMonth = calculatePercentSales(currentMonth, 0);
      const pctYtdCurrent = calculatePercentSales(ytdCurrent, 1);
      
      // Filter out $0 rows
      if (currentMonth === 0 && ytdCurrent === 0 && ytdPrior === 0) {
        return;
      }
      
      csvLines.push(`"  ${accountName}",${currentMonth === 0 ? 0 : currentMonth},${pctCurrentMonth},${ytdCurrent === 0 ? 0 : ytdCurrent},${pctYtdCurrent},${ytdPrior === 0 ? 0 : ytdPrior}`);
    });

    const depPctCurrent = calculatePercentSales(depreciationTotals[0], 0);
    const depPctYtd = calculatePercentSales(depreciationTotals[1], 1);
    csvLines.push(`"Total Depreciation",${depreciationTotals[0] === 0 ? 0 : depreciationTotals[0]},${depPctCurrent},${depreciationTotals[1] === 0 ? 0 : depreciationTotals[1]},${depPctYtd},${depreciationTotals[2] === 0 ? 0 : depreciationTotals[2]}`);
    csvLines.push(',,,,,');

    // Process Amortization Section
    csvLines.push(`"Amortization",,,,,`);
    
    const amortizationAccounts = Array.from(
      new Map(amortizationData.map(entry => [entry.AcctName, entry.AcctId || ''])).entries()
    ).sort((a, b) => {
      const idA = a[1] || '';
      const idB = b[1] || '';
      return idA.localeCompare(idB);
    });

    const amortizationTotals = [0, 0, 0];

    amortizationAccounts.forEach(([accountName, accountId]) => {
      const accountData = amortizationData.filter(entry => entry.AcctName === accountName);
      
      // Current month
      const currentMonth = accountData
        .filter(d => d.Year === selectedYear && d.Period === endingMonth)
        .reduce((acc, entry) => acc + entry.Amount, 0);

      // YTD current year
      const ytdCurrent = accountData
        .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
        .reduce((acc, entry) => acc + entry.Amount, 0);

      // YTD prior year
      const ytdPrior = accountData
        .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
        .reduce((acc, entry) => acc + entry.Amount, 0);

      amortizationTotals[0] += currentMonth;
      amortizationTotals[1] += ytdCurrent;
      amortizationTotals[2] += ytdPrior;

      const pctCurrentMonth = calculatePercentSales(currentMonth, 0);
      const pctYtdCurrent = calculatePercentSales(ytdCurrent, 1);
      
      csvLines.push(`"  ${accountName}",${currentMonth === 0 ? 0 : currentMonth},${pctCurrentMonth},${ytdCurrent === 0 ? 0 : ytdCurrent},${pctYtdCurrent},${ytdPrior === 0 ? 0 : ytdPrior}`);
    });

    const amortPctCurrent = calculatePercentSales(amortizationTotals[0], 0);
    const amortPctYtd = calculatePercentSales(amortizationTotals[1], 1);
    csvLines.push(`"Total Amortization",${amortizationTotals[0] === 0 ? 0 : amortizationTotals[0]},${amortPctCurrent},${amortizationTotals[1] === 0 ? 0 : amortizationTotals[1]},${amortPctYtd},${amortizationTotals[2] === 0 ? 0 : amortizationTotals[2]}`);
    csvLines.push(',,,,,');

    // Calculate EBIT = EBITDA - D&A
    const operatingIncome = ebitda.map((ebitdaVal, i) => ebitdaVal - depreciation[i] - amortization[i]);
    const ebitPctCurrent = calculatePercentSales(operatingIncome[0], 0);
    const ebitPctYtd = calculatePercentSales(operatingIncome[1], 1);
    csvLines.push(`"EBIT",${operatingIncome[0] === 0 ? 0 : operatingIncome[0]},${ebitPctCurrent},${operatingIncome[1] === 0 ? 0 : operatingIncome[1]},${ebitPctYtd},${operatingIncome[2] === 0 ? 0 : operatingIncome[2]}`);
    csvLines.push(',,,,,');

    // Process Other Income types in detail
    normalizedOtherIncomeTypes.forEach(normalizedType => {
      // Get all original account types that map to this normalized type
      const originalTypes = otherIncomeTypeGroups.get(normalizedType) || [];
      const typeData = otherIncomeData.filter(entry => originalTypes.includes(entry.AcctType));
      
      if (typeData.length === 0) return;

      // Get unique accounts with their IDs, sorted by Account ID
      const uniqueAccounts = Array.from(
        new Map(typeData.map(entry => [entry.AcctName, entry.AcctId || ''])).entries()
      ).sort((a, b) => {
        const idA = a[1] || '';
        const idB = b[1] || '';
        return idA.localeCompare(idB);
      });
      const accountNames = uniqueAccounts.map(([name]) => name);

      // Add section header
      csvLines.push(`"${normalizedType.toUpperCase()}",,,,,`);

      const typeTotals = [0, 0, 0];

      accountNames.forEach(accountName => {
        // Filter out Income Taxes accounts from Other Income section
        if (accountName.toLowerCase().includes('income tax')) return;
        
        const accountData = typeData.filter(entry => entry.AcctName === accountName);
        
        // Current month (negative for Other Income)
        const currentMonth = -accountData
          .filter(d => d.Year === selectedYear && d.Period === endingMonth)
          .reduce((acc, entry) => acc + entry.Amount, 0);

        // YTD current year (negative for Other Income)
        const ytdCurrent = -accountData
          .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + entry.Amount, 0);

        // YTD prior year (negative for Other Income)
        const ytdPrior = -accountData
          .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + entry.Amount, 0);

        const pctCurrentMonth = calculatePercentSales(currentMonth, 0);
        const pctYtdCurrent = calculatePercentSales(ytdCurrent, 1);
        
        // Filter out $0 rows
        if (currentMonth === 0 && ytdCurrent === 0 && ytdPrior === 0) {
          return;
        }
        
        csvLines.push(`"  ${accountName}",${currentMonth === 0 ? 0 : currentMonth},${pctCurrentMonth},${ytdCurrent === 0 ? 0 : ytdCurrent},${pctYtdCurrent},${ytdPrior === 0 ? 0 : ytdPrior}`);

        typeTotals[0] += currentMonth;
        typeTotals[1] += ytdCurrent;
        typeTotals[2] += ytdPrior;
      });

      // Store in totals object for summary calculation
      totals[normalizedType] = typeTotals;
    });

    // Add blank line before total
    csvLines.push(',,,,,');

    // Other income - dynamically sum all other income account types
    const totalOtherIncome = [0, 0, 0];
    normalizedOtherIncomeTypes.forEach(type => {
      if (totals[type]) {
        totals[type].forEach((val, idx) => {
          totalOtherIncome[idx] += val;
        });
      }
    });
    const oiPctCurrent = calculatePercentSales(totalOtherIncome[0], 0);
    const oiPctYtd = calculatePercentSales(totalOtherIncome[1], 1);
    csvLines.push(`"Total OTHER INCOME",${totalOtherIncome[0] === 0 ? 0 : totalOtherIncome[0]},${oiPctCurrent},${totalOtherIncome[1] === 0 ? 0 : totalOtherIncome[1]},${oiPctYtd},${totalOtherIncome[2] === 0 ? 0 : totalOtherIncome[2]}`);
    csvLines.push(',,,,,');

    const incomeBeforeTax = operatingIncome.map((oi, i) => oi + totalOtherIncome[i]);
    const ibtPctCurrent = calculatePercentSales(incomeBeforeTax[0], 0);
    const ibtPctYtd = calculatePercentSales(incomeBeforeTax[1], 1);
    csvLines.push(`"Income Before Tax",${incomeBeforeTax[0] === 0 ? 0 : incomeBeforeTax[0]},${ibtPctCurrent},${incomeBeforeTax[1] === 0 ? 0 : incomeBeforeTax[1]},${ibtPctYtd},${incomeBeforeTax[2] === 0 ? 0 : incomeBeforeTax[2]}`);
    csvLines.push(',,,,,');

    // Process Income Tax types in detail
    normalizedIncomeTaxTypes.forEach(normalizedType => {
      // Get all original account types that map to this normalized type
      const originalTypes = incomeTaxTypeGroups.get(normalizedType) || [];
      const typeData = incomeTaxData.filter(entry => originalTypes.includes(entry.AcctType));
      
      if (typeData.length === 0) return;

      // Get unique accounts with their IDs, sorted by Account ID
      const uniqueAccounts = Array.from(
        new Map(typeData.map(entry => [entry.AcctName, entry.AcctId || ''])).entries()
      ).sort((a, b) => {
        const idA = a[1] || '';
        const idB = b[1] || '';
        return idA.localeCompare(idB);
      });
      const accountNames = uniqueAccounts.map(([name]) => name);

      // Add section header
      csvLines.push(`"INCOME TAXES",,,,,`);

      const typeTotals = [0, 0, 0];

      accountNames.forEach(accountName => {
        // Filter out Income of Subsidiary accounts from Taxes section
        if (accountName.toLowerCase().includes('income of subsidiary') || accountName.toLowerCase().includes('subsidiary')) return;
        
        const accountData = typeData.filter(entry => entry.AcctName === accountName);
        
        // Current month
        const currentMonth = accountData
          .filter(d => d.Year === selectedYear && d.Period === endingMonth)
          .reduce((acc, entry) => acc + entry.Amount, 0);

        // YTD current year
        const ytdCurrent = accountData
          .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + entry.Amount, 0);

        // YTD prior year
        const ytdPrior = accountData
          .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + entry.Amount, 0);

        const pctCurrentMonth = calculatePercentSales(currentMonth, 0);
        const pctYtdCurrent = calculatePercentSales(ytdCurrent, 1);
        
        // Filter out $0 rows
        if (currentMonth === 0 && ytdCurrent === 0 && ytdPrior === 0) {
          return;
        }
        
        csvLines.push(`"  ${accountName}",${currentMonth === 0 ? 0 : currentMonth},${pctCurrentMonth},${ytdCurrent === 0 ? 0 : ytdCurrent},${pctYtdCurrent},${ytdPrior === 0 ? 0 : ytdPrior}`);

        typeTotals[0] += currentMonth;
        typeTotals[1] += ytdCurrent;
        typeTotals[2] += ytdPrior;
      });

      // Store in totals object for summary calculation
      totals[normalizedType] = typeTotals;
    });

    // Add blank line before total
    csvLines.push(',,,,,');

    const incomeTax = totals['Income Taxes'] || [0, 0, 0];
    const itPctCurrent = calculatePercentSales(incomeTax[0], 0);
    const itPctYtd = calculatePercentSales(incomeTax[1], 1);
    csvLines.push(`"Total Income Tax",${incomeTax[0] === 0 ? 0 : incomeTax[0]},${itPctCurrent},${incomeTax[1] === 0 ? 0 : incomeTax[1]},${itPctYtd},${incomeTax[2] === 0 ? 0 : incomeTax[2]}`);
    csvLines.push(',,,,,');

    const netIncome = incomeBeforeTax.map((ibt, i) => ibt - incomeTax[i]);
    const niPctCurrent = calculatePercentSales(netIncome[0], 0);
    const niPctYtd = calculatePercentSales(netIncome[1], 1);
    csvLines.push(`"Net Income",${netIncome[0] === 0 ? 0 : netIncome[0]},${niPctCurrent},${netIncome[1] === 0 ? 0 : netIncome[1]},${niPctYtd},${netIncome[2] === 0 ? 0 : netIncome[2]}`);
    csvLines.push(',,,,,');

    // Calculate Profit Margin % = (Net Income / Revenue) * 100
    const revenueTotals = revenue.map((v, i) => v);
    const profitMarginPercent = revenueTotals.map((r, i) => {
      if (r === 0) return '';
      return ((netIncome[i] / r) * 100).toFixed(1);
    });
    csvLines.push(`Profit Margin %,${profitMarginPercent.join(',')}`);

    // Build account type mappings for drill-down
    const accountTypeMappings: AccountTypeMappingsByCategory = {
      revenue: buildAccountTypeMapping(revenueTypeGroups),
      cogs: buildAccountTypeMapping(cogsTypeGroups),
      expenses: [
        ...buildAccountTypeMapping(expenseTypeGroups),
        {
          normalizedName: 'Depreciation',
          acctNamePattern: 'depreciation'
        },
        {
          normalizedName: 'Amortization',
          acctNamePattern: 'amortization'
        }
      ],
      otherIncome: [...buildAccountTypeMapping(otherIncomeTypeGroups), {
        normalizedName: 'Other Income',
        acctTypeIdRange: { min: 800, max: 889 }
      }],
      otherExpenses: [{
        normalizedName: 'Income Tax',
        acctTypeId: 890
      }]
    };

    return {
      title: `${entity} P&L Detail`,
      csv: csvLines.join('\n'),
      accountTypeMappings
    };
  }

  /**
   * Process detailed consolidated financial statement (PAS = PCH + CHA) (P&L Detail)
   */
  private processDetailedConsolidatedFinancialStatement(selectedYear: number, endingMonth: number): CompanyData2 {
    // Combine PCH and CHA data
    const consolidatedData = this.glData.filter(entry => entry.Entity === 'PCH' || entry.Entity === 'CHA');

    // Filter for P&L accounts only (exclude Balance Sheet accounts)
    const plData = consolidatedData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      const acctType = (entry.AcctType || '').toLowerCase();
      return (
        acctClass === 'sales' || 
        acctClass.includes('expense') || 
        acctClass === 'expenses' ||
        acctClass === 'expensses' ||
        acctClass === 'cost of goods sold' ||
        acctClass === 'cogs' ||
        acctClass === 'income' ||
        acctClass === 'other income' ||
        acctClass === 'taxes' ||
        acctType.includes('cost of goods sold') ||
        acctType.includes('cogs')
      );
    });

    // Separate data by AcctClass FIRST
    const revenueData = plData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      return acctClass === 'sales';
    });

    const cogsData = plData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      return acctClass === 'cost of goods sold' || acctClass === 'cogs';
    });

    const expenseData = plData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      const acctId = (entry.AcctId || '').trim();
      
      // Include expenses but exclude income taxes
      const isExpense = acctClass.includes('expense') || acctClass === 'expenses' || acctClass === 'expensses';
      const isTax = acctClass === 'taxes' || acctId.startsWith('85000');
      
      return isExpense && !isTax;
    });

    // Separate D&A from regular expenses BEFORE processing
    const depreciationData = plData.filter(entry => isDepreciation(entry));
    const amortizationData = plData.filter(entry => isAmortization(entry));
    const regularExpenseData = expenseData.filter(entry => !isDepreciationAmortization(entry));

    const otherIncomeData = plData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      return acctClass === 'income' || acctClass === 'other income';
    });

    // Discover account types within each category
    const revenueTypes = [...new Set(revenueData.map(row => row.AcctType))].filter(Boolean);
    const cogsTypes = [...new Set(cogsData.map(row => row.AcctType))].filter(Boolean);
    const expenseTypes = [...new Set(regularExpenseData.map(row => row.AcctType))].filter(Boolean);
    const otherIncomeTypes = [...new Set(otherIncomeData.map(row => row.AcctType))].filter(Boolean);

    // Create normalization groups for each category
    const revenueTypeGroups = new Map<string, string[]>();
    revenueTypes.forEach(type => {
      const normalized = normalizeAccountType(type);
      if (!revenueTypeGroups.has(normalized)) {
        revenueTypeGroups.set(normalized, []);
      }
      revenueTypeGroups.get(normalized)!.push(type);
    });

    const cogsTypeGroups = new Map<string, string[]>();
    cogsTypes.forEach(type => {
      const normalized = normalizeAccountType(type);
      if (!cogsTypeGroups.has(normalized)) {
        cogsTypeGroups.set(normalized, []);
      }
      cogsTypeGroups.get(normalized)!.push(type);
    });

    const expenseTypeGroups = new Map<string, string[]>();
    expenseTypes.forEach(type => {
      const normalized = normalizeAccountType(type);
      if (!expenseTypeGroups.has(normalized)) {
        expenseTypeGroups.set(normalized, []);
      }
      expenseTypeGroups.get(normalized)!.push(type);
    });

    const otherIncomeTypeGroups = new Map<string, string[]>();
    otherIncomeTypes.forEach(type => {
      const normalized = normalizeAccountType(type);
      if (!otherIncomeTypeGroups.has(normalized)) {
        otherIncomeTypeGroups.set(normalized, []);
      }
      otherIncomeTypeGroups.get(normalized)!.push(type);
    });

    // Collect income tax account types
    const incomeTaxData = plData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      return acctClass === 'taxes';
    });
    const incomeTaxTypes = [...new Set(incomeTaxData.map(row => row.AcctType))].filter(Boolean);

    const incomeTaxTypeGroups = new Map<string, string[]>();
    incomeTaxTypes.forEach(type => {
      const normalized = 'Income Taxes';
      if (!incomeTaxTypeGroups.has(normalized)) {
        incomeTaxTypeGroups.set(normalized, []);
      }
      incomeTaxTypeGroups.get(normalized)!.push(type);
    });

    // Get normalized types for each category
    const normalizedRevenueTypes = Array.from(revenueTypeGroups.keys());
    const normalizedCogsTypes = Array.from(cogsTypeGroups.keys());
    const normalizedExpenseTypes = Array.from(expenseTypeGroups.keys());
    const normalizedOtherIncomeTypes = Array.from(otherIncomeTypeGroups.keys());
    const normalizedIncomeTaxTypes = Array.from(incomeTaxTypeGroups.keys());

    // Combine all normalized types for processing
    const normalizedAccountTypes = [
      ...normalizedRevenueTypes,
      ...normalizedCogsTypes,
      ...normalizedExpenseTypes
      // Other Income types are NOT processed as detailed sections
      // Income Tax types are NOT processed as detailed sections
      // They are calculated as summary totals later
    ];

    // Combine all type groups for later lookup
    const accountTypeGroups = new Map<string, string[]>([
      ...revenueTypeGroups.entries(),
      ...cogsTypeGroups.entries(),
      ...expenseTypeGroups.entries(),
      ...otherIncomeTypeGroups.entries(),
      ...incomeTaxTypeGroups.entries()
    ]);

    // Headers
    const monthName = this.getMonthName(endingMonth);
    const headers = ['Account', `${monthName} ${selectedYear}`, '% Sales', `YTD ${selectedYear}`, '% Sales', `YTD ${selectedYear - 1}`];

    let csvLines = [headers.join(',')];

    // Track totals for calculations
    const totals: Record<string, number[]> = {};

    // First pass: calculate total sales revenue for % calculations
    const totalSalesRevenue = [0, 0, 0]; // [currentMonth, ytdCurrent, ytdPrior]

    normalizedRevenueTypes.forEach(normalizedType => {
      const originalTypes = accountTypeGroups.get(normalizedType) || [];
      const typeData = plData.filter(entry => originalTypes.includes(entry.AcctType));
      
      typeData.forEach(entry => {
        const isRevenue = true;
        const amount = isRevenue ? -entry.Amount : entry.Amount;
        
        // Current month
        if (entry.Year === selectedYear && entry.Period === endingMonth) {
          totalSalesRevenue[0] += amount;
        }
        // YTD current
        if (entry.Year === selectedYear && entry.Period >= 1 && entry.Period <= endingMonth) {
          totalSalesRevenue[1] += amount;
        }
        // YTD prior
        if (entry.Year === selectedYear - 1 && entry.Period >= 1 && entry.Period <= endingMonth) {
          totalSalesRevenue[2] += amount;
        }
      });
    });

    // Helper function to calculate % Sales
    const calculatePercentSales = (value: number, index: 0 | 1 | 2): string => {
      const salesBase = totalSalesRevenue[index];
      if (salesBase === 0) return '';
      return ((value / salesBase) * 100).toFixed(1);
    };

    // Helper functions to identify account types
    const isRevenueType = (acctType: string): boolean => {
      const lower = acctType.toLowerCase();
      return lower.includes('sales') || lower.includes('revenue') || lower.includes('income');
    };
    
    const isCogsType = (acctType: string): boolean => {
      const lower = acctType.toLowerCase();
      return lower.includes('cost of goods') || lower.includes('cogs');
    };

    // Helper function to process a revenue or COGS type
    const processType = (normalizedType: string, isRevenue: boolean, sourceData: GLJournalEntry2[], typeGroups: Map<string, string[]>) => {
      // Get all original account types that map to this normalized type
      const originalTypes = typeGroups.get(normalizedType) || [];
      const typeData = sourceData.filter(entry => originalTypes.includes(entry.AcctType));
      
      if (typeData.length === 0) return;

      // Get unique accounts with their IDs, sorted by Account ID
      const uniqueAccounts = Array.from(
        new Map(typeData.map(entry => [entry.AcctName, entry.AcctId || ''])).entries()
      ).sort((a, b) => {
        const idA = a[1] || '';
        const idB = b[1] || '';
        return idA.localeCompare(idB);
      });
      const accountNames = uniqueAccounts.map(([name]) => name);

      // Add section header
      csvLines.push(`"  ${normalizedType}",,,,,`);

      const typeTotals = [0, 0, 0];

      accountNames.forEach(accountName => {
        const accountData = typeData.filter(entry => entry.AcctName === accountName);

        // Current month
        const currentMonth = accountData
          .filter(d => d.Year === selectedYear && d.Period === endingMonth)
          .reduce((acc, entry) => acc + (isRevenue ? -entry.Amount : entry.Amount), 0);

        // YTD current year
        const ytdCurrent = accountData
          .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + (isRevenue ? -entry.Amount : entry.Amount), 0);

        // YTD prior year
        const ytdPrior = accountData
          .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + (isRevenue ? -entry.Amount : entry.Amount), 0);

        typeTotals[0] += currentMonth;
        typeTotals[1] += ytdCurrent;
        typeTotals[2] += ytdPrior;

        const pctCurrentMonth = calculatePercentSales(currentMonth, 0);
        const pctYtdCurrent = calculatePercentSales(ytdCurrent, 1);
        
        // Filter out $0 rows
        if (currentMonth === 0 && ytdCurrent === 0 && ytdPrior === 0) {
          return;
        }
        
        csvLines.push(`"  ${accountName}",${currentMonth === 0 ? 0 : currentMonth},${pctCurrentMonth},${ytdCurrent === 0 ? 0 : ytdCurrent},${pctYtdCurrent},${ytdPrior === 0 ? 0 : ytdPrior}`);
      });

      totals[normalizedType] = typeTotals;

      const pctTotalCurrent = calculatePercentSales(typeTotals[0], 0);
      const pctTotalYtd = calculatePercentSales(typeTotals[1], 1);
      csvLines.push(`"Total ${normalizedType}",${typeTotals[0] === 0 ? 0 : typeTotals[0]},${pctTotalCurrent},${typeTotals[1] === 0 ? 0 : typeTotals[1]},${pctTotalYtd},${typeTotals[2] === 0 ? 0 : typeTotals[2]}`);
      csvLines.push(',,,,,');
    };

    // Track which classes have been processed to avoid duplicate headers
    const processedClasses = new Set<string>();
    
    // Process Revenue types directly by normalized types
    normalizedRevenueTypes.forEach(normalizedType => {
      // Get all original account types that map to this normalized type
      const originalTypes = revenueTypeGroups.get(normalizedType) || [];
      const typeData = revenueData.filter(entry => originalTypes.includes(entry.AcctType));
      
      if (typeData.length === 0) return;
      
      // Get AcctClass for this type (should be consistent across all entries)
      const acctClass = typeData[0]?.AcctClass || '';
      
      // Only add class header once per class
      if (!processedClasses.has(acctClass)) {
        csvLines.push(`${acctClass.toUpperCase()},,,,,`);
        csvLines.push(',,,,,');
        processedClasses.add(acctClass);
      }
      
      processType(normalizedType, true, revenueData, revenueTypeGroups);
      
      // Add IC Sales Elimination after Sales Intercompany
      if (normalizedType === 'Sales Intercompany' && totals['Sales Intercompany']) {
        const typeTotals = totals['Sales Intercompany'];
        const icSalesElimination = typeTotals.map(v => -v);
        totals['IC Sales Elimination'] = icSalesElimination;
        const pctIcSalesCurrent = calculatePercentSales(icSalesElimination[0], 0);
        const pctIcSalesYtd = calculatePercentSales(icSalesElimination[1], 1);
        csvLines.push(`"IC Sales Elimination",${icSalesElimination[0] === 0 ? 0 : icSalesElimination[0]},${pctIcSalesCurrent},${icSalesElimination[1] === 0 ? 0 : icSalesElimination[1]},${pctIcSalesYtd},${icSalesElimination[2] === 0 ? 0 : icSalesElimination[2]}`);
      }
    });

    // Process COGS types directly by normalized types  
    normalizedCogsTypes.forEach(normalizedType => {
      // Get all original account types that map to this normalized type
      const originalTypes = cogsTypeGroups.get(normalizedType) || [];
      const typeData = cogsData.filter(entry => originalTypes.includes(entry.AcctType));
      
      if (typeData.length === 0) return;
      
      // Get AcctClass for this type
      const acctClass = typeData[0]?.AcctClass || '';
      
      // Only add class header once per class
      if (!processedClasses.has(acctClass)) {
        csvLines.push(`${acctClass.toUpperCase()},,,,,`);
        csvLines.push(',,,,,');
        processedClasses.add(acctClass);
      }
      
      processType(normalizedType, false, cogsData, cogsTypeGroups);
      
      // Add IC COGS Elimination after COGS Intercompany
      if (normalizedType === 'COGS Intercompany' && totals['COGS Intercompany']) {
        const typeTotals = totals['COGS Intercompany'];
        const icCogsElimination = typeTotals.map(v => -v);
        totals['IC COGS Elimination'] = icCogsElimination;
        const pctIcCogsCurrent = calculatePercentSales(icCogsElimination[0], 0);
        const pctIcCogsYtd = calculatePercentSales(icCogsElimination[1], 1);
        csvLines.push(`"IC COGS Elimination",${icCogsElimination[0] === 0 ? 0 : icCogsElimination[0]},${pctIcCogsCurrent},${icCogsElimination[1] === 0 ? 0 : icCogsElimination[1]},${pctIcCogsYtd},${icCogsElimination[2] === 0 ? 0 : icCogsElimination[2]}`);
      }
    });

    // Calculate Gross Margin immediately after COGS (including IC eliminations)
    const defaultArray3 = [0, 0, 0];
    const revenue = this.getTotalsIgnoreCase(totals, 'Sales Third Party', defaultArray3)
      .map((val, i) => 
        val + 
        (this.getTotalsIgnoreCase(totals, 'Sales Intercompany', defaultArray3)[i] || 0) + 
        (this.getTotalsIgnoreCase(totals, 'IC Sales Elimination', defaultArray3)[i] || 0)
      );
    const cogs = this.getTotalsIgnoreCase(totals, 'Cost of Goods Sold Third Party', defaultArray3)
      .map((val, i) => 
        val + 
        (this.getTotalsIgnoreCase(totals, 'COGS Intercompany', defaultArray3)[i] || 0) + 
        (this.getTotalsIgnoreCase(totals, 'IC COGS Elimination', defaultArray3)[i] || 0) + 
        (this.getTotalsIgnoreCase(totals, 'Labor Variance', defaultArray3)[i] || 0) + 
        (this.getTotalsIgnoreCase(totals, 'Material Variance', defaultArray3)[i] || 0)
      );
    const grossProfit = revenue.map((r, i) => r - cogs[i]);

    const gpPctCurrent = calculatePercentSales(grossProfit[0], 0);
    const gpPctYtd = calculatePercentSales(grossProfit[1], 1);
    csvLines.push(`"Gross Margin",${grossProfit[0] === 0 ? 0 : grossProfit[0]},${gpPctCurrent},${grossProfit[1] === 0 ? 0 : grossProfit[1]},${gpPctYtd},${grossProfit[2] === 0 ? 0 : grossProfit[2]}`);
    
    // Calculate Gross Margin % = (Gross Margin / Revenue) * 100
    const grossMarginPercent = revenue.map((r, i) => {
      if (r === 0) return '';
      return ((grossProfit[i] / r) * 100).toFixed(1);
    });
    csvLines.push(`"Gross Margin %",${grossMarginPercent[0]},,${grossMarginPercent[1]},,${grossMarginPercent[2]}`);
    csvLines.push(',,,,,');

    // Process Expense types in detail (excluding D&A)
    normalizedExpenseTypes.forEach(normalizedType => {
      // Get all original account types that map to this normalized type
      const originalTypes = expenseTypeGroups.get(normalizedType) || [];
      const typeData = regularExpenseData.filter(entry => {
        // Explicit D&A check as safety net
        if (isDepreciationAmortization(entry)) {
          return false;
        }
        return originalTypes.includes(entry.AcctType);
      });
      
      if (typeData.length === 0) return;

      // Get unique accounts with their IDs, sorted by Account ID
      const uniqueAccounts = Array.from(
        new Map(typeData.map(entry => [entry.AcctName, entry.AcctId || ''])).entries()
      ).sort((a, b) => {
        const idA = a[1] || '';
        const idB = b[1] || '';
        return idA.localeCompare(idB);
      });
      const accountNames = uniqueAccounts.map(([name]) => name);

      // Add section header
      csvLines.push(`"${normalizedType}",,,,,`);

      const typeTotals = [0, 0, 0];

      accountNames.forEach(accountName => {
        const accountData = typeData.filter(entry => entry.AcctName === accountName);
        
        // Current month
        const currentMonth = accountData
          .filter(d => d.Year === selectedYear && d.Period === endingMonth)
          .reduce((acc, entry) => acc + entry.Amount, 0);

        // YTD current year
        const ytdCurrent = accountData
          .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + entry.Amount, 0);

        // YTD prior year
        const ytdPrior = accountData
          .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + entry.Amount, 0);

        const pctCurrentMonth = calculatePercentSales(currentMonth, 0);
        const pctYtdCurrent = calculatePercentSales(ytdCurrent, 1);
        
        // Filter out $0 rows
        if (currentMonth === 0 && ytdCurrent === 0 && ytdPrior === 0) {
          return;
        }
        
        csvLines.push(`"  ${accountName}",${currentMonth === 0 ? 0 : currentMonth},${pctCurrentMonth},${ytdCurrent === 0 ? 0 : ytdCurrent},${pctYtdCurrent},${ytdPrior === 0 ? 0 : ytdPrior}`);

        typeTotals[0] += currentMonth;
        typeTotals[1] += ytdCurrent;
        typeTotals[2] += ytdPrior;
      });

      // Add type total
      const pctTotalCurrent = calculatePercentSales(typeTotals[0], 0);
      const pctTotalYtd = calculatePercentSales(typeTotals[1], 1);
      csvLines.push(`"Total ${normalizedType}",${typeTotals[0] === 0 ? 0 : typeTotals[0]},${pctTotalCurrent},${typeTotals[1] === 0 ? 0 : typeTotals[1]},${pctTotalYtd},${typeTotals[2] === 0 ? 0 : typeTotals[2]}`);

      totals[normalizedType] = typeTotals;
      csvLines.push(',,,,,');
    });

    // Operating expenses - dynamically filter expense account types using AcctClass
    const totalOpExpenses = [0, 0, 0];
    normalizedExpenseTypes.forEach(type => {
      if (totals[type]) {
        totals[type].forEach((val, idx) => {
          totalOpExpenses[idx] += val;
        });
      }
    });

    const toePctCurrent = calculatePercentSales(totalOpExpenses[0], 0);
    const toePctYtd = calculatePercentSales(totalOpExpenses[1], 1);
    csvLines.push(`"Total Operating Expenses",${totalOpExpenses[0] === 0 ? 0 : totalOpExpenses[0]},${toePctCurrent},${totalOpExpenses[1] === 0 ? 0 : totalOpExpenses[1]},${toePctYtd},${totalOpExpenses[2] === 0 ? 0 : totalOpExpenses[2]}`);
    csvLines.push(',,,,,');

    // Calculate EBITDA = Gross Profit - Operating Expenses (excluding D&A)
    const ebitda = grossProfit.map((gp, i) => gp - totalOpExpenses[i]);
    const ebitdaPctCurrent = calculatePercentSales(ebitda[0], 0);
    const ebitdaPctYtd = calculatePercentSales(ebitda[1], 1);
    csvLines.push(`"EBITDA",${ebitda[0] === 0 ? 0 : ebitda[0]},${ebitdaPctCurrent},${ebitda[1] === 0 ? 0 : ebitda[1]},${ebitdaPctYtd},${ebitda[2] === 0 ? 0 : ebitda[2]}`);
    csvLines.push(',,,,,');

    // Calculate D&A totals
    const depreciation = [0, 0, 0];
    depreciationData.forEach(entry => {
      if (entry.Year === selectedYear && entry.Period === endingMonth) {
        depreciation[0] += entry.Amount;
      }
      if (entry.Year === selectedYear && entry.Period >= 1 && entry.Period <= endingMonth) {
        depreciation[1] += entry.Amount;
      }
      if (entry.Year === selectedYear - 1 && entry.Period >= 1 && entry.Period <= endingMonth) {
        depreciation[2] += entry.Amount;
      }
    });

    const amortization = [0, 0, 0];
    amortizationData.forEach(entry => {
      if (entry.Year === selectedYear && entry.Period === endingMonth) {
        amortization[0] += entry.Amount;
      }
      if (entry.Year === selectedYear && entry.Period >= 1 && entry.Period <= endingMonth) {
        amortization[1] += entry.Amount;
      }
      if (entry.Year === selectedYear - 1 && entry.Period >= 1 && entry.Period <= endingMonth) {
        amortization[2] += entry.Amount;
      }
    });

    // Process Depreciation Section
    csvLines.push(`"Depreciation",,,,,`);
    
    const depreciationAccounts = Array.from(
      new Map(depreciationData.map(entry => [entry.AcctName, entry.AcctId || ''])).entries()
    ).sort((a, b) => {
      const idA = a[1] || '';
      const idB = b[1] || '';
      return idA.localeCompare(idB);
    });

    const depreciationTotals = [0, 0, 0];

    depreciationAccounts.forEach(([accountName, accountId]) => {
      const accountData = depreciationData.filter(entry => entry.AcctName === accountName);
      
      // Current month
      const currentMonth = accountData
        .filter(d => d.Year === selectedYear && d.Period === endingMonth)
        .reduce((acc, entry) => acc + entry.Amount, 0);

      // YTD current year
      const ytdCurrent = accountData
        .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
        .reduce((acc, entry) => acc + entry.Amount, 0);

      // YTD prior year
      const ytdPrior = accountData
        .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
        .reduce((acc, entry) => acc + entry.Amount, 0);

      depreciationTotals[0] += currentMonth;
      depreciationTotals[1] += ytdCurrent;
      depreciationTotals[2] += ytdPrior;

      const pctCurrentMonth = calculatePercentSales(currentMonth, 0);
      const pctYtdCurrent = calculatePercentSales(ytdCurrent, 1);
      
      // Filter out $0 rows
      if (currentMonth === 0 && ytdCurrent === 0 && ytdPrior === 0) {
        return;
      }
      
      csvLines.push(`"  ${accountName}",${currentMonth === 0 ? 0 : currentMonth},${pctCurrentMonth},${ytdCurrent === 0 ? 0 : ytdCurrent},${pctYtdCurrent},${ytdPrior === 0 ? 0 : ytdPrior}`);
    });

    const depPctCurrent = calculatePercentSales(depreciationTotals[0], 0);
    const depPctYtd = calculatePercentSales(depreciationTotals[1], 1);
    csvLines.push(`"Total Depreciation",${depreciationTotals[0] === 0 ? 0 : depreciationTotals[0]},${depPctCurrent},${depreciationTotals[1] === 0 ? 0 : depreciationTotals[1]},${depPctYtd},${depreciationTotals[2] === 0 ? 0 : depreciationTotals[2]}`);
    csvLines.push(',,,,,');

    // Process Amortization Section
    csvLines.push(`"Amortization",,,,,`);
    
    const amortizationAccounts = Array.from(
      new Map(amortizationData.map(entry => [entry.AcctName, entry.AcctId || ''])).entries()
    ).sort((a, b) => {
      const idA = a[1] || '';
      const idB = b[1] || '';
      return idA.localeCompare(idB);
    });

    const amortizationTotals = [0, 0, 0];

    amortizationAccounts.forEach(([accountName, accountId]) => {
      const accountData = amortizationData.filter(entry => entry.AcctName === accountName);
      
      // Current month
      const currentMonth = accountData
        .filter(d => d.Year === selectedYear && d.Period === endingMonth)
        .reduce((acc, entry) => acc + entry.Amount, 0);

      // YTD current year
      const ytdCurrent = accountData
        .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
        .reduce((acc, entry) => acc + entry.Amount, 0);

      // YTD prior year
      const ytdPrior = accountData
        .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
        .reduce((acc, entry) => acc + entry.Amount, 0);

      amortizationTotals[0] += currentMonth;
      amortizationTotals[1] += ytdCurrent;
      amortizationTotals[2] += ytdPrior;

      const pctCurrentMonth = calculatePercentSales(currentMonth, 0);
      const pctYtdCurrent = calculatePercentSales(ytdCurrent, 1);
      
      csvLines.push(`"  ${accountName}",${currentMonth === 0 ? 0 : currentMonth},${pctCurrentMonth},${ytdCurrent === 0 ? 0 : ytdCurrent},${pctYtdCurrent},${ytdPrior === 0 ? 0 : ytdPrior}`);
    });

    const amortPctCurrent = calculatePercentSales(amortizationTotals[0], 0);
    const amortPctYtd = calculatePercentSales(amortizationTotals[1], 1);
    csvLines.push(`"Total Amortization",${amortizationTotals[0] === 0 ? 0 : amortizationTotals[0]},${amortPctCurrent},${amortizationTotals[1] === 0 ? 0 : amortizationTotals[1]},${amortPctYtd},${amortizationTotals[2] === 0 ? 0 : amortizationTotals[2]}`);
    csvLines.push(',,,,,');

    // Calculate EBIT = EBITDA - D&A
    const operatingIncome = ebitda.map((ebitdaVal, i) => ebitdaVal - depreciation[i] - amortization[i]);
    const ebitPctCurrent = calculatePercentSales(operatingIncome[0], 0);
    const ebitPctYtd = calculatePercentSales(operatingIncome[1], 1);
    csvLines.push(`"EBIT",${operatingIncome[0] === 0 ? 0 : operatingIncome[0]},${ebitPctCurrent},${operatingIncome[1] === 0 ? 0 : operatingIncome[1]},${ebitPctYtd},${operatingIncome[2] === 0 ? 0 : operatingIncome[2]}`);
    csvLines.push(',,,,,');

    // Process Other Income types in detail
    normalizedOtherIncomeTypes.forEach(normalizedType => {
      // Get all original account types that map to this normalized type
      const originalTypes = otherIncomeTypeGroups.get(normalizedType) || [];
      const typeData = otherIncomeData.filter(entry => originalTypes.includes(entry.AcctType));
      
      if (typeData.length === 0) return;

      // Get unique accounts with their IDs, sorted by Account ID
      const uniqueAccounts = Array.from(
        new Map(typeData.map(entry => [entry.AcctName, entry.AcctId || ''])).entries()
      ).sort((a, b) => {
        const idA = a[1] || '';
        const idB = b[1] || '';
        return idA.localeCompare(idB);
      });
      const accountNames = uniqueAccounts.map(([name]) => name);

      // Add section header
      csvLines.push(`"${normalizedType.toUpperCase()}",,,,,`);

      const typeTotals = [0, 0, 0];

      accountNames.forEach(accountName => {
        // Filter out Income Taxes accounts from Other Income section
        if (accountName.toLowerCase().includes('income tax')) return;
        
        const accountData = typeData.filter(entry => entry.AcctName === accountName);
        
        // Current month (negative for Other Income)
        const currentMonth = -accountData
          .filter(d => d.Year === selectedYear && d.Period === endingMonth)
          .reduce((acc, entry) => acc + entry.Amount, 0);

        // YTD current year (negative for Other Income)
        const ytdCurrent = -accountData
          .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + entry.Amount, 0);

        // YTD prior year (negative for Other Income)
        const ytdPrior = -accountData
          .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + entry.Amount, 0);

        const pctCurrentMonth = calculatePercentSales(currentMonth, 0);
        const pctYtdCurrent = calculatePercentSales(ytdCurrent, 1);
        
        // Filter out $0 rows
        if (currentMonth === 0 && ytdCurrent === 0 && ytdPrior === 0) {
          return;
        }
        
        csvLines.push(`"  ${accountName}",${currentMonth === 0 ? 0 : currentMonth},${pctCurrentMonth},${ytdCurrent === 0 ? 0 : ytdCurrent},${pctYtdCurrent},${ytdPrior === 0 ? 0 : ytdPrior}`);

        typeTotals[0] += currentMonth;
        typeTotals[1] += ytdCurrent;
        typeTotals[2] += ytdPrior;
      });

      // Store in totals object for summary calculation
      totals[normalizedType] = typeTotals;
    });

    // Add blank line before total
    csvLines.push(',,,,,');

    // Other income - dynamically sum all other income account types
    const totalOtherIncome = [0, 0, 0];
    normalizedOtherIncomeTypes.forEach(type => {
      if (totals[type]) {
        totals[type].forEach((val, idx) => {
          totalOtherIncome[idx] += val;
        });
      }
    });
    const oiPctCurrent = calculatePercentSales(totalOtherIncome[0], 0);
    const oiPctYtd = calculatePercentSales(totalOtherIncome[1], 1);
    csvLines.push(`"Total OTHER INCOME",${totalOtherIncome[0] === 0 ? 0 : totalOtherIncome[0]},${oiPctCurrent},${totalOtherIncome[1] === 0 ? 0 : totalOtherIncome[1]},${oiPctYtd},${totalOtherIncome[2] === 0 ? 0 : totalOtherIncome[2]}`);
    csvLines.push(',,,,,');

    const incomeBeforeTax = operatingIncome.map((oi, i) => oi + totalOtherIncome[i]);
    const ibtPctCurrent = calculatePercentSales(incomeBeforeTax[0], 0);
    const ibtPctYtd = calculatePercentSales(incomeBeforeTax[1], 1);
    csvLines.push(`"Income Before Tax",${incomeBeforeTax[0] === 0 ? 0 : incomeBeforeTax[0]},${ibtPctCurrent},${incomeBeforeTax[1] === 0 ? 0 : incomeBeforeTax[1]},${ibtPctYtd},${incomeBeforeTax[2] === 0 ? 0 : incomeBeforeTax[2]}`);
    csvLines.push(',,,,,');

    // Process Income Tax types in detail
    normalizedIncomeTaxTypes.forEach(normalizedType => {
      // Get all original account types that map to this normalized type
      const originalTypes = incomeTaxTypeGroups.get(normalizedType) || [];
      const typeData = incomeTaxData.filter(entry => originalTypes.includes(entry.AcctType));
      
      if (typeData.length === 0) return;

      // Get unique accounts with their IDs, sorted by Account ID
      const uniqueAccounts = Array.from(
        new Map(typeData.map(entry => [entry.AcctName, entry.AcctId || ''])).entries()
      ).sort((a, b) => {
        const idA = a[1] || '';
        const idB = b[1] || '';
        return idA.localeCompare(idB);
      });
      const accountNames = uniqueAccounts.map(([name]) => name);

      // Add section header
      csvLines.push(`"INCOME TAXES",,,,,`);

      const typeTotals = [0, 0, 0];

      accountNames.forEach(accountName => {
        // Filter out Income of Subsidiary accounts from Taxes section
        if (accountName.toLowerCase().includes('income of subsidiary') || accountName.toLowerCase().includes('subsidiary')) return;
        
        const accountData = typeData.filter(entry => entry.AcctName === accountName);
        
        // Current month
        const currentMonth = accountData
          .filter(d => d.Year === selectedYear && d.Period === endingMonth)
          .reduce((acc, entry) => acc + entry.Amount, 0);

        // YTD current year
        const ytdCurrent = accountData
          .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + entry.Amount, 0);

        // YTD prior year
        const ytdPrior = accountData
          .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + entry.Amount, 0);

        const pctCurrentMonth = calculatePercentSales(currentMonth, 0);
        const pctYtdCurrent = calculatePercentSales(ytdCurrent, 1);

        csvLines.push(`"  ${accountName}",${currentMonth === 0 ? 0 : currentMonth},${pctCurrentMonth},${ytdCurrent === 0 ? 0 : ytdCurrent},${pctYtdCurrent},${ytdPrior === 0 ? 0 : ytdPrior}`);

        typeTotals[0] += currentMonth;
        typeTotals[1] += ytdCurrent;
        typeTotals[2] += ytdPrior;
      });

      // Store in totals object for summary calculation
      totals[normalizedType] = typeTotals;
    });

    // Add blank line before total
    csvLines.push(',,,,,');

    const incomeTax = totals['Income Taxes'] || [0, 0, 0];
    const itPctCurrent = calculatePercentSales(incomeTax[0], 0);
    const itPctYtd = calculatePercentSales(incomeTax[1], 1);
    csvLines.push(`"Total Income Tax",${incomeTax[0] === 0 ? 0 : incomeTax[0]},${itPctCurrent},${incomeTax[1] === 0 ? 0 : incomeTax[1]},${itPctYtd},${incomeTax[2] === 0 ? 0 : incomeTax[2]}`);
    csvLines.push(',,,,,');

    const netIncome = incomeBeforeTax.map((ibt, i) => ibt - incomeTax[i]);
    const niPctCurrent = calculatePercentSales(netIncome[0], 0);
    const niPctYtd = calculatePercentSales(netIncome[1], 1);
    csvLines.push(`"Net Income",${netIncome[0] === 0 ? 0 : netIncome[0]},${niPctCurrent},${netIncome[1] === 0 ? 0 : netIncome[1]},${niPctYtd},${netIncome[2] === 0 ? 0 : netIncome[2]}`);
    csvLines.push(',,,,,');

    // Calculate Profit Margin % = (Net Income / Revenue) * 100
    const revenueTotals = revenue.map((v, i) => v);
    const profitMarginPercent = revenueTotals.map((r, i) => {
      if (r === 0) return '';
      return ((netIncome[i] / r) * 100).toFixed(1);
    });
    csvLines.push(`Profit Margin %,${profitMarginPercent[0]},,${profitMarginPercent[1]},,${profitMarginPercent[2]}`);

    // Build account type mappings for drill-down
    const accountTypeMappings: AccountTypeMappingsByCategory = {
      revenue: buildAccountTypeMapping(revenueTypeGroups),
      cogs: buildAccountTypeMapping(cogsTypeGroups),
      expenses: [
        ...buildAccountTypeMapping(expenseTypeGroups),
        {
          normalizedName: 'Depreciation',
          acctNamePattern: 'depreciation'
        },
        {
          normalizedName: 'Amortization',
          acctNamePattern: 'amortization'
        }
      ],
      otherIncome: [...buildAccountTypeMapping(otherIncomeTypeGroups), {
        normalizedName: 'Other Income',
        acctTypeIdRange: { min: 800, max: 889 }
      }],
      otherExpenses: [{
        normalizedName: 'Income Tax',
        acctTypeId: 890
      }]
    };

    return {
      title: 'PAS Consolidated P&L Detail',
      csv: csvLines.join('\n'),
      accountTypeMappings
    };
  }

  /**
   * Case-insensitive lookup for totals object
   * Handles database variations like "Cost Of Goods Sold" vs "Cost of Goods Sold"
   */
  private getTotalsIgnoreCase(
    totals: Record<string, number[]>, 
    searchKey: string, 
    defaultValue: number[]
  ): number[] {
    // Try exact match first
    if (totals[searchKey]) return totals[searchKey];
    
    // Try case-insensitive match
    const lowerSearchKey = searchKey.toLowerCase();
    for (const key of Object.keys(totals)) {
      if (key.toLowerCase() === lowerSearchKey) {
        return totals[key];
      }
    }
    
    return defaultValue;
  }

  /**
   * Process detailed TTM company financial statement (P&L Detail - TTM)
   */
  private processDetailedTTMCompanyFinancialStatement(entity: string, selectedYear: number, endingMonth: number): CompanyData2 {
    // Filter data for this company
    const companyData = this.glData.filter(entry => entry.Entity === entity);

    // Generate 12-month trailing period
    const displayPeriods = this.generate12MonthPeriod(selectedYear, endingMonth);

    // Filter for P&L accounts only (exclude Balance Sheet accounts)
    const plData = companyData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      const acctType = (entry.AcctType || '').toLowerCase();
      const acctId = (entry.AcctId || '').trim();
      
      return (
        acctClass === 'sales' || 
        acctClass.includes('expense') || 
        acctClass === 'expenses' ||
        acctClass === 'expensses' ||
        acctClass === 'cost of goods sold' ||
        acctClass === 'cogs' ||
        acctClass === 'income' ||
        acctClass === 'other income' ||
        acctClass === 'taxes' ||
        acctType.includes('cost of goods sold') ||
        acctType.includes('cogs')
      );
    });

    // Separate data by AcctClass FIRST
    const revenueData = plData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      return acctClass === 'sales';
    });

    const cogsData = plData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      return acctClass === 'cost of goods sold' || acctClass === 'cogs';
    });

    const expenseData = plData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      const acctType = (entry.AcctType || '').toLowerCase().trim();
      const acctId = (entry.AcctId || '').trim();
      
      // Include expenses but exclude income taxes AND other expense
      const isExpense = acctClass.includes('expense') || acctClass === 'expenses' || acctClass === 'expensses';
      const isTax = acctClass === 'taxes' || acctId.startsWith('85000');
      const isOtherExpense = acctType.includes('other expense');
      
      return isExpense && !isTax && !isOtherExpense;
    });

    // Separate D&A from regular expenses BEFORE processing
    const depreciationData = plData.filter(entry => isDepreciation(entry));
    const amortizationData = plData.filter(entry => isAmortization(entry));
    const regularExpenseData = expenseData.filter(entry => !isDepreciationAmortization(entry));

    // Collect Other Expense accounts (Sales Tax Expense, AR Suspense, etc.)
    const otherExpenseData = plData.filter(entry => {
      const acctType = (entry.AcctType || '').toLowerCase().trim();
      return acctType.includes('other expense');
    });

    const otherIncomeData = plData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      return acctClass === 'income' || acctClass === 'other income';
    });

    // Discover account types within each category
    const revenueTypes = [...new Set(revenueData.map(row => row.AcctType))].filter(Boolean);
    const cogsTypes = [...new Set(cogsData.map(row => row.AcctType))].filter(Boolean);
    const expenseTypes = [...new Set(regularExpenseData.map(row => row.AcctType))].filter(Boolean);
    const otherIncomeTypes = [...new Set(otherIncomeData.map(row => row.AcctType))].filter(Boolean);

    // Create normalization groups for each category
    const revenueTypeGroups = new Map<string, string[]>();
    revenueTypes.forEach(type => {
      const normalized = normalizeAccountType(type);
      if (!revenueTypeGroups.has(normalized)) {
        revenueTypeGroups.set(normalized, []);
      }
      revenueTypeGroups.get(normalized)!.push(type);
    });

    const cogsTypeGroups = new Map<string, string[]>();
    cogsTypes.forEach(type => {
      const normalized = normalizeAccountType(type);
      if (!cogsTypeGroups.has(normalized)) {
        cogsTypeGroups.set(normalized, []);
      }
      cogsTypeGroups.get(normalized)!.push(type);
    });

    const expenseTypeGroups = new Map<string, string[]>();
    expenseTypes.forEach(type => {
      const normalized = normalizeAccountType(type);
      if (!expenseTypeGroups.has(normalized)) {
        expenseTypeGroups.set(normalized, []);
      }
      expenseTypeGroups.get(normalized)!.push(type);
    });

    const otherIncomeTypeGroups = new Map<string, string[]>();
    otherIncomeTypes.forEach(type => {
      const normalized = normalizeAccountType(type);
      if (!otherIncomeTypeGroups.has(normalized)) {
        otherIncomeTypeGroups.set(normalized, []);
      }
      otherIncomeTypeGroups.get(normalized)!.push(type);
    });

    const otherExpenseTypes = [...new Set(otherExpenseData.map(row => row.AcctType))].filter(Boolean);

    const otherExpenseTypeGroups = new Map<string, string[]>();
    otherExpenseTypes.forEach(type => {
      const normalized = normalizeAccountType(type);
      if (!otherExpenseTypeGroups.has(normalized)) {
        otherExpenseTypeGroups.set(normalized, []);
      }
      otherExpenseTypeGroups.get(normalized)!.push(type);
    });

    // Collect income tax account types
    const incomeTaxData = plData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      return acctClass === 'taxes';
    });
    const incomeTaxTypes = [...new Set(incomeTaxData.map(row => row.AcctType))].filter(Boolean);

    const incomeTaxTypeGroups = new Map<string, string[]>();
    incomeTaxTypes.forEach(type => {
      const normalized = 'Income Taxes';
      if (!incomeTaxTypeGroups.has(normalized)) {
        incomeTaxTypeGroups.set(normalized, []);
      }
      incomeTaxTypeGroups.get(normalized)!.push(type);
    });

    // Helper to get minimum AcctTypeId for a normalized type
    const getMinAcctTypeId = (normalizedType: string, typeGroups: Map<string, string[]>, sourceData: GLJournalEntry2[]): number => {
      const originalTypes = typeGroups.get(normalizedType) || [];
      const entries = sourceData.filter(e => originalTypes.includes(e.AcctType));
      if (entries.length === 0) return 999999;
      return Math.min(...entries.map(e => e.AcctTypeId || 999999));
    };

    // DEBUG: Check if AcctTypeId is being received from API
    console.log('[DEBUG-SORT] Sample cogsData AcctTypeId values:', 
      cogsData.slice(0, 10).map(e => ({ AcctType: e.AcctType, AcctTypeId: e.AcctTypeId }))
    );

    // Get normalized types for each category and sort by AcctTypeId
    const normalizedRevenueTypes = Array.from(revenueTypeGroups.keys()).sort((a, b) => {
      const aId = getMinAcctTypeId(a, revenueTypeGroups, revenueData);
      const bId = getMinAcctTypeId(b, revenueTypeGroups, revenueData);
      return aId - bId;
    });
    const normalizedCogsTypes = Array.from(cogsTypeGroups.keys()).sort((a, b) => {
      const aId = getMinAcctTypeId(a, cogsTypeGroups, cogsData);
      const bId = getMinAcctTypeId(b, cogsTypeGroups, cogsData);
      return aId - bId;
    });

    // DEBUG: Log sorted COGS types with their AcctTypeId values
    console.log('[DEBUG-SORT] COGS types sorted by AcctTypeId:', 
      normalizedCogsTypes.map(t => ({
        type: t,
        acctTypeId: getMinAcctTypeId(t, cogsTypeGroups, cogsData)
      }))
    );
    const normalizedExpenseTypes = Array.from(expenseTypeGroups.keys()).sort((a, b) => {
      const aId = getMinAcctTypeId(a, expenseTypeGroups, regularExpenseData);
      const bId = getMinAcctTypeId(b, expenseTypeGroups, regularExpenseData);
      return aId - bId;
    });
    const normalizedOtherIncomeTypes = Array.from(otherIncomeTypeGroups.keys());
    const normalizedOtherExpenseTypes = Array.from(otherExpenseTypeGroups.keys());
    const normalizedIncomeTaxTypes = Array.from(incomeTaxTypeGroups.keys());

    // Combine all normalized types for processing
    const normalizedAccountTypes = [
      ...normalizedRevenueTypes,
      ...normalizedCogsTypes,
      ...normalizedExpenseTypes
      // Other Income types are NOT processed as detailed sections
      // Income Tax types are NOT processed as detailed sections
      // They are calculated as summary totals later
    ];

    // Combine all type groups for later lookup
    const accountTypeGroups = new Map<string, string[]>([
      ...revenueTypeGroups.entries(),
      ...cogsTypeGroups.entries(),
      ...expenseTypeGroups.entries(),
      ...otherExpenseTypeGroups.entries(),
      ...otherIncomeTypeGroups.entries(),
      ...incomeTaxTypeGroups.entries()
    ]);

    // Headers: Account ID, Account, 12 months, 2 YTD columns
    const monthHeaders = displayPeriods.map(p => p.key);
    const headers = ['Account ID', 'Account', ...monthHeaders, `YTD ${selectedYear}`, `YTD ${selectedYear - 1}`];

    let csvLines = [headers.join(',')];

    // Track totals for calculations
    const totals: Record<string, number[]> = {};

    // Process Revenue types
    normalizedRevenueTypes.forEach(normalizedType => {
      // Get all original account types that map to this normalized type
      const originalTypes = accountTypeGroups.get(normalizedType) || [];
      const typeData = plData.filter(entry => originalTypes.includes(entry.AcctType));
      
      if (typeData.length === 0) return;

      // Get unique accounts with their IDs, sorted by Account ID
      const uniqueAccounts = Array.from(
        new Map(typeData.map(entry => [entry.AcctName, entry.AcctId || ''])).entries()
      ).sort((a, b) => {
        const idA = a[1] || '';
        const idB = b[1] || '';
        return idA.localeCompare(idB);
      });
      const accountNames = uniqueAccounts.map(([name]) => name);

      // Add section header with marker
      csvLines.push(`"[SUBHEADER]","  ${normalizedType}"` + ','.repeat(headers.length - 2));

      const typeTotals = new Array(14).fill(0);

      accountNames.forEach(accountName => {
        const accountData = typeData.filter(entry => entry.AcctName === accountName);
        const accountId = accountData[0]?.AcctId || '';
        
        const isRevenue = true;

        const values: (string | number)[] = [];

        // Process 12 months of data
        displayPeriods.forEach((period, idx) => {
          const periodData = accountData.filter(d => d.Year === period.year && d.Period === period.period);
          const sum = periodData.reduce((acc, entry) => acc + (isRevenue ? -entry.Amount : entry.Amount), 0);
          values.push(sum === 0 ? 0 : sum);

          typeTotals[idx] += sum;
        });

        // YTD current year
        const ytdCurrent = accountData
          .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + (isRevenue ? -entry.Amount : entry.Amount), 0);
        values.push(ytdCurrent === 0 ? 0 : ytdCurrent);

        typeTotals[12] += ytdCurrent;

        // YTD prior year
        const ytdPrior = accountData
          .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + (isRevenue ? -entry.Amount : entry.Amount), 0);
        values.push(ytdPrior === 0 ? 0 : ytdPrior);

        typeTotals[13] += ytdPrior;

        csvLines.push(`"${accountId}","    ${accountName}",${values.join(',')}`);
      });

      // Add type total with marker
      csvLines.push(`"[SUBTOTAL]","  Total ${normalizedType}",${typeTotals.map(v => v === 0 ? 0 : v).join(',')}`);

      totals[normalizedType] = typeTotals;
    });

    // Process COGS types
    normalizedCogsTypes.forEach(normalizedType => {
      // Get all original account types that map to this normalized type
      const originalTypes = accountTypeGroups.get(normalizedType) || [];
      const typeData = plData.filter(entry => originalTypes.includes(entry.AcctType));
      
      if (typeData.length === 0) return;

      // Get unique accounts with their IDs, sorted by Account ID
      const uniqueAccounts = Array.from(
        new Map(typeData.map(entry => [entry.AcctName, entry.AcctId || ''])).entries()
      ).sort((a, b) => {
        const idA = a[1] || '';
        const idB = b[1] || '';
        return idA.localeCompare(idB);
      });
      const accountNames = uniqueAccounts.map(([name]) => name);

      // Add section header with marker
      csvLines.push(`"[SUBHEADER]","  ${normalizedType}"` + ','.repeat(headers.length - 2));

      const typeTotals = new Array(14).fill(0);

      accountNames.forEach(accountName => {
        const accountData = typeData.filter(entry => entry.AcctName === accountName);
        const accountId = accountData[0]?.AcctId || '';

        const values: (string | number)[] = [];

        // Process 12 months of data
        displayPeriods.forEach((period, idx) => {
          const periodData = accountData.filter(d => d.Year === period.year && d.Period === period.period);
          const sum = periodData.reduce((acc, entry) => acc + entry.Amount, 0);
          values.push(sum === 0 ? 0 : sum);

          typeTotals[idx] += sum;
        });

        // YTD current year
        const ytdCurrent = accountData
          .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + entry.Amount, 0);
        values.push(ytdCurrent === 0 ? 0 : ytdCurrent);

        typeTotals[12] += ytdCurrent;

        // YTD prior year
        const ytdPrior = accountData
          .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + entry.Amount, 0);
        values.push(ytdPrior === 0 ? 0 : ytdPrior);

        typeTotals[13] += ytdPrior;

        csvLines.push(`"${accountId}","    ${accountName}",${values.join(',')}`);
      });

      // Add type total with marker
      csvLines.push(`"[SUBTOTAL]","  Total ${normalizedType}",${typeTotals.map(v => v === 0 ? 0 : v).join(',')}`);

      totals[normalizedType] = typeTotals;
    });

    // Calculate Gross Margin immediately after COGS
    const defaultArray14 = new Array(14).fill(0);
    const revenue = this.getTotalsIgnoreCase(totals, 'Sales Third Party', defaultArray14)
      .map((val, i) => val + (this.getTotalsIgnoreCase(totals, 'Sales Intercompany', defaultArray14)[i] || 0));
    const cogs = this.getTotalsIgnoreCase(totals, 'Cost of Goods Sold Third Party', defaultArray14)
      .map((val, i) => 
        val + 
        (this.getTotalsIgnoreCase(totals, 'COGS Intercompany', defaultArray14)[i] || 0) + 
        (this.getTotalsIgnoreCase(totals, 'Labor Variance', defaultArray14)[i] || 0) + 
        (this.getTotalsIgnoreCase(totals, 'Material Variance', defaultArray14)[i] || 0)
      );
    const grossProfit = revenue.map((r, i) => r - cogs[i]);

    csvLines.push(`"[MARGIN]","Gross Margin",${grossProfit.map(v => v === 0 ? 0 : v).join(',')}`);

    // Calculate Gross Margin % = (Gross Margin / Revenue) * 100
    const grossMarginPercent = revenue.map((r, i) => {
      if (r === 0) return '';
      return ((grossProfit[i] / r) * 100).toFixed(1);
    });
    csvLines.push(`"[PCT]","Gross Margin %",${grossMarginPercent.join(',')}`);
    csvLines.push(','.repeat(headers.length - 1));

    // Process Expense types
    normalizedExpenseTypes.forEach(normalizedType => {
      // Get all original account types that map to this normalized type
      const originalTypes = accountTypeGroups.get(normalizedType) || [];
      const typeData = regularExpenseData.filter(entry => {
        const acctId = (entry.AcctId || '').trim();
        // Exclude 770100000 - it belongs only in Interest Expense section
        if (acctId === '770100000') {
          return false;
        }
        // Explicit D&A check as safety net
        if (isDepreciationAmortization(entry)) {
          return false;
        }
        return originalTypes.includes(entry.AcctType);
      });
      
      if (typeData.length === 0) return;

      // Get unique accounts with their IDs, sorted by Account ID
      const uniqueAccounts = Array.from(
        new Map(typeData.map(entry => [entry.AcctName, entry.AcctId || ''])).entries()
      ).sort((a, b) => {
        const idA = a[1] || '';
        const idB = b[1] || '';
        return idA.localeCompare(idB);
      });
      const accountNames = uniqueAccounts.map(([name]) => name);

      // Add section header with marker
      csvLines.push(`"[SUBHEADER]","  ${normalizedType}"` + ','.repeat(headers.length - 2));

      const typeTotals = new Array(14).fill(0);

      accountNames.forEach(accountName => {
        const accountData = typeData.filter(entry => entry.AcctName === accountName);
        const accountId = accountData[0]?.AcctId || '';

        const values: (string | number)[] = [];

        // Process 12 months of data
        displayPeriods.forEach((period, idx) => {
          const periodData = accountData.filter(d => d.Year === period.year && d.Period === period.period);
          const sum = periodData.reduce((acc, entry) => acc + entry.Amount, 0);
          values.push(sum === 0 ? 0 : sum);
          typeTotals[idx] += sum;
        });

        // YTD current year
        const ytdCurrent = accountData
          .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + entry.Amount, 0);
        values.push(ytdCurrent === 0 ? 0 : ytdCurrent);
        typeTotals[12] += ytdCurrent;

        // YTD prior year
        const ytdPrior = accountData
          .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + entry.Amount, 0);
        values.push(ytdPrior === 0 ? 0 : ytdPrior);
        typeTotals[13] += ytdPrior;

        csvLines.push(`"${accountId}","    ${accountName}",${values.join(',')}`);
      });

      // Add type total with marker
      csvLines.push(`"[SUBTOTAL]","  Total ${normalizedType}",${typeTotals.map(v => v === 0 ? 0 : v).join(',')}`);

      totals[normalizedType] = typeTotals;
    });

    // Process Other Expense types (Sales Tax Expense, AR Suspense, etc.)
    normalizedOtherExpenseTypes.forEach(normalizedType => {
      const originalTypes = otherExpenseTypeGroups.get(normalizedType) || [];
      const typeData = plData.filter(entry => {
        const acctId = (entry.AcctId || '').trim();
        // Exclude 770100000 - it belongs only in Interest Expense section
        if (acctId === '770100000') {
          return false;
        }
        // Exclude D&A accounts - they belong in the dedicated D&A sections
        if (isDepreciationAmortization(entry)) {
          return false;
        }
        return originalTypes.includes(entry.AcctType);
      });
      
      if (typeData.length === 0) return;

      const uniqueAccounts = Array.from(
        new Map(typeData.map(entry => [entry.AcctName, entry.AcctId || ''])).entries()
      ).sort((a, b) => {
        const idA = a[1] || '';
        const idB = b[1] || '';
        return idA.localeCompare(idB);
      });
      const accountNames = uniqueAccounts.map(([name]) => name);

      // Add section header with marker
      csvLines.push(`"[SUBHEADER]","  ${normalizedType}"` + ','.repeat(headers.length - 2));

      const typeTotals = new Array(14).fill(0);

      accountNames.forEach(accountName => {
        const accountData = typeData.filter(entry => entry.AcctName === accountName);
        const accountId = accountData[0]?.AcctId || '';

        const values: (string | number)[] = [];

        // Process 12 months
        displayPeriods.forEach((period, idx) => {
          const periodData = accountData.filter(d => d.Year === period.year && d.Period === period.period);
          const sum = periodData.reduce((acc, entry) => acc + entry.Amount, 0);
          values.push(sum === 0 ? 0 : sum);
          typeTotals[idx] += sum;
        });

        // YTD current year
        const ytdCurrent = accountData
          .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + entry.Amount, 0);
        values.push(ytdCurrent === 0 ? 0 : ytdCurrent);
        typeTotals[12] += ytdCurrent;

        // YTD prior year
        const ytdPrior = accountData
          .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + entry.Amount, 0);
        values.push(ytdPrior === 0 ? 0 : ytdPrior);
        typeTotals[13] += ytdPrior;

        csvLines.push(`"${accountId}","    ${accountName}",${values.join(',')}`);
      });

      // Add type total with marker
      csvLines.push(`"[SUBTOTAL]","  Total ${normalizedType}",${typeTotals.map(v => v === 0 ? 0 : v).join(',')}`);

      totals[normalizedType] = typeTotals;
    });

    // Operating expenses - dynamically filter expense account types using AcctClass
    const totalOpExpenses = new Array(14).fill(0);
    normalizedExpenseTypes.forEach(type => {
      if (totals[type]) {
        totals[type].forEach((val, idx) => {
          totalOpExpenses[idx] += val;
        });
      }
    });

    // Calculate Total Other Expense (separate from operating expenses)
    const totalOtherExpense = new Array(14).fill(0);
    normalizedOtherExpenseTypes.forEach(type => {
      if (totals[type]) {
        totals[type].forEach((val, idx) => {
          totalOtherExpense[idx] += val;
        });
      }
    });

    csvLines.push(`"[TOTAL]","Total Operating Expenses",${totalOpExpenses.map(v => v === 0 ? 0 : v).join(',')}`);
    csvLines.push(','.repeat(headers.length - 1));

    // Calculate D&A totals separately
    const depreciationTotals = new Array(14).fill(0);
    displayPeriods.forEach((period, idx) => {
      const periodData = depreciationData.filter(d => d.Year === period.year && d.Period === period.period);
      depreciationTotals[idx] = periodData.reduce((acc, entry) => acc + entry.Amount, 0);
    });
    depreciationTotals[12] = depreciationData
      .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
      .reduce((acc, entry) => acc + entry.Amount, 0);
    depreciationTotals[13] = depreciationData
      .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
      .reduce((acc, entry) => acc + entry.Amount, 0);

    const amortizationTotals = new Array(14).fill(0);
    displayPeriods.forEach((period, idx) => {
      const periodData = amortizationData.filter(d => d.Year === period.year && d.Period === period.period);
      amortizationTotals[idx] = periodData.reduce((acc, entry) => acc + entry.Amount, 0);
    });
    amortizationTotals[12] = amortizationData
      .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
      .reduce((acc, entry) => acc + entry.Amount, 0);
    amortizationTotals[13] = amortizationData
      .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
      .reduce((acc, entry) => acc + entry.Amount, 0);

    // Calculate EBITDA = Gross Profit - Operating Expenses (excluding D&A) - Other Expenses
    const ebitda = grossProfit.map((gp, i) => gp - totalOpExpenses[i] - totalOtherExpense[i]);
    csvLines.push(`"[MARGIN]","EBITDA",${ebitda.map(v => v === 0 ? 0 : v).join(',')}`);
    csvLines.push(','.repeat(headers.length - 1));

    // Process Depreciation Section
    csvLines.push(`"[SUBHEADER]","Depreciation"` + ','.repeat(headers.length - 2));
    
    const depreciationAccounts = Array.from(
      new Map(depreciationData.map(entry => [entry.AcctName, entry.AcctId || ''])).entries()
    ).sort((a, b) => {
      const idA = a[1] || '';
      const idB = b[1] || '';
      return idA.localeCompare(idB);
    });

    const calculatedDepreciationTotals = new Array(14).fill(0);

    depreciationAccounts.forEach(([accountName, accountId]) => {
      const accountData = depreciationData.filter(entry => entry.AcctName === accountName);
      
      const values: (string | number)[] = [];

      // Process 12 months
      displayPeriods.forEach((period, idx) => {
        const periodData = accountData.filter(d => d.Year === period.year && d.Period === period.period);
        const sum = periodData.reduce((acc, entry) => acc + entry.Amount, 0);
        values.push(sum === 0 ? 0 : sum);
        calculatedDepreciationTotals[idx] += sum;
      });

      // YTD current year
      const ytdCurrent = accountData
        .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
        .reduce((acc, entry) => acc + entry.Amount, 0);
      values.push(ytdCurrent === 0 ? 0 : ytdCurrent);
      calculatedDepreciationTotals[12] += ytdCurrent;

      // YTD prior year
      const ytdPrior = accountData
        .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
        .reduce((acc, entry) => acc + entry.Amount, 0);
      values.push(ytdPrior === 0 ? 0 : ytdPrior);
      calculatedDepreciationTotals[13] += ytdPrior;

      csvLines.push(`"${accountId}","    ${accountName}",${values.join(',')}`);
    });

    csvLines.push(`"[SUBTOTAL]","Total Depreciation",${calculatedDepreciationTotals.map(v => v === 0 ? 0 : v).join(',')}`);
    csvLines.push(','.repeat(headers.length - 1));

    // Process Amortization Section
    csvLines.push(`"[SUBHEADER]","Amortization"` + ','.repeat(headers.length - 2));
    
    const amortizationAccounts = Array.from(
      new Map(amortizationData.map(entry => [entry.AcctName, entry.AcctId || ''])).entries()
    ).sort((a, b) => {
      const idA = a[1] || '';
      const idB = b[1] || '';
      return idA.localeCompare(idB);
    });

    const calculatedAmortizationTotals = new Array(14).fill(0);

    amortizationAccounts.forEach(([accountName, accountId]) => {
      const accountData = amortizationData.filter(entry => entry.AcctName === accountName);
      
      const values: (string | number)[] = [];

      // Process 12 months
      displayPeriods.forEach((period, idx) => {
        const periodData = accountData.filter(d => d.Year === period.year && d.Period === period.period);
        const sum = periodData.reduce((acc, entry) => acc + entry.Amount, 0);
        values.push(sum === 0 ? 0 : sum);
        calculatedAmortizationTotals[idx] += sum;
      });

      // YTD current year
      const ytdCurrent = accountData
        .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
        .reduce((acc, entry) => acc + entry.Amount, 0);
      values.push(ytdCurrent === 0 ? 0 : ytdCurrent);
      calculatedAmortizationTotals[12] += ytdCurrent;

      // YTD prior year
      const ytdPrior = accountData
        .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
        .reduce((acc, entry) => acc + entry.Amount, 0);
      values.push(ytdPrior === 0 ? 0 : ytdPrior);
      calculatedAmortizationTotals[13] += ytdPrior;

      csvLines.push(`"${accountId}","    ${accountName}",${values.join(',')}`);
    });

    csvLines.push(`"[SUBTOTAL]","Total Amortization",${calculatedAmortizationTotals.map(v => v === 0 ? 0 : v).join(',')}`);
    csvLines.push(','.repeat(headers.length - 1));

    // Calculate EBIT = EBITDA - D&A
    const operatingIncome = ebitda.map((e, i) => e - depreciationTotals[i] - amortizationTotals[i]);
    csvLines.push(`"[MARGIN]","EBIT",${operatingIncome.map(v => v === 0 ? 0 : v).join(',')}`);

    // Process Other Income types (including Income in Subsidiary)
    normalizedOtherIncomeTypes.forEach(normalizedType => {
      const originalTypes = accountTypeGroups.get(normalizedType) || [];
      const typeData = plData.filter(entry => originalTypes.includes(entry.AcctType));
      
      if (typeData.length === 0) return;

      // Add blank line and section header for this type
      csvLines.push(','.repeat(headers.length - 1));
      csvLines.push(`"[SUBHEADER]","  ${normalizedType}"` + ','.repeat(headers.length - 2));

      const uniqueAccounts = Array.from(
        new Map(typeData.map(entry => [entry.AcctName, entry.AcctId || ''])).entries()
      ).filter(([accountName]) => {
        // Exclude tax-related accounts from Other Income section
        const nameLower = accountName.toLowerCase();
        return !nameLower.includes('income tax') && !nameLower.includes('tax expense');
      }).sort((a, b) => {
        const idA = a[1] || '';
        const idB = b[1] || '';
        return idA.localeCompare(idB);
      });
      const accountNames = uniqueAccounts.map(([name]) => name);

      const typeTotals = new Array(14).fill(0);

      accountNames.forEach(accountName => {
        const accountData = typeData.filter(entry => entry.AcctName === accountName);
        const accountId = accountData[0]?.AcctId || '';
        const isRevenue = true; // Other Income acts like revenue (credit balance)

        const values: (string | number)[] = [];

        // Process 12 months
        displayPeriods.forEach((period, idx) => {
          const periodData = accountData.filter(d => d.Year === period.year && d.Period === period.period);
          const sum = periodData.reduce((acc, entry) => acc + (isRevenue ? -entry.Amount : entry.Amount), 0);
          values.push(sum === 0 ? 0 : sum);
          typeTotals[idx] += sum;
        });

        // YTD current
        const ytdCurrent = accountData
          .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + (isRevenue ? -entry.Amount : entry.Amount), 0);
        values.push(ytdCurrent === 0 ? 0 : ytdCurrent);
        typeTotals[12] += ytdCurrent;

        // YTD prior
        const ytdPrior = accountData
          .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + (isRevenue ? -entry.Amount : entry.Amount), 0);
        values.push(ytdPrior === 0 ? 0 : ytdPrior);
        typeTotals[13] += ytdPrior;

        csvLines.push(`"${accountId}","    ${accountName}",${values.join(',')}`);
      });

      // Add total line for this type (NO blank line before it)
      csvLines.push(`"[SUBTOTAL]","  Total ${normalizedType}",${typeTotals.map(v => v === 0 ? 0 : v).join(',')}`);
      totals[normalizedType] = typeTotals;
    });

    // Calculate total Other Income from all processed types (for EBT calculation)
    const totalOtherIncome = new Array(14).fill(0);
    normalizedOtherIncomeTypes.forEach(type => {
      if (totals[type]) {
        totals[type].forEach((val, idx) => {
          totalOtherIncome[idx] += val;
        });
      }
    });

    // Interest Expense Section
    csvLines.push(','.repeat(headers.length - 1));
    csvLines.push(`"[SUBHEADER]","  Interest Expense"` + ','.repeat(headers.length - 2));

    // Collect all interest-related accounts (both expense and income)
    const interestData = plData.filter(entry => {
      const acctType = (entry.AcctType || '').toLowerCase();
      const acctName = (entry.AcctName || '').toLowerCase();
      const acctClass = (entry.AcctClass || '').toLowerCase();
      const acctId = (entry.AcctId || '').trim();
      
      // Exclude accounts 720200000 (Interest Charges/Late Fees) and 770000000 (Interest Expense)
      // These should stay in Other Expense under G&A
      if (acctId === '720200000' || acctId === '770000000') {
        return false;
      }
      
      return acctType.includes('interest') || 
             acctName.includes('interest') ||
             (acctClass === 'other expense' && acctName.includes('interest'));
    });

    const interestTotals = new Array(14).fill(0);

    // Get unique interest accounts sorted by Account ID
    const uniqueInterestAccounts = Array.from(
      new Map(interestData.map(entry => [entry.AcctName, entry.AcctId || ''])).entries()
    ).sort((a, b) => {
      const idA = a[1] || '';
      const idB = b[1] || '';
      return idA.localeCompare(idB);
    });

    uniqueInterestAccounts.forEach(([accountName, accountId]) => {
      const accountData = interestData.filter(entry => entry.AcctName === accountName);
      const values: (string | number)[] = [];
      
      // Determine if this is income (credit) or expense (debit)
      const acctType = (accountData[0]?.AcctType || '').toLowerCase();
      const isIncome = acctType.includes('income') || accountName.toLowerCase().includes('income');
      
      // Process 12 months
      displayPeriods.forEach((period, idx) => {
        const periodData = accountData.filter(d => d.Year === period.year && d.Period === period.period);
        const sum = periodData.reduce((acc, entry) => acc + entry.Amount, 0);
        // Interest Income should show as negative (offset to expense)
        const displayValue = isIncome ? -sum : sum;
        values.push(displayValue === 0 ? 0 : displayValue);
        interestTotals[idx] += displayValue;
      });
      
      // YTD current year
      const ytdCurrent = accountData
        .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
        .reduce((acc, entry) => acc + entry.Amount, 0);
      const ytdCurrentDisplay = isIncome ? -ytdCurrent : ytdCurrent;
      values.push(ytdCurrentDisplay === 0 ? 0 : ytdCurrentDisplay);
      interestTotals[12] += ytdCurrentDisplay;
      
      // YTD prior year
      const ytdPrior = accountData
        .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
        .reduce((acc, entry) => acc + entry.Amount, 0);
      const ytdPriorDisplay = isIncome ? -ytdPrior : ytdPrior;
      values.push(ytdPriorDisplay === 0 ? 0 : ytdPriorDisplay);
      interestTotals[13] += ytdPriorDisplay;
      
      csvLines.push(`"${accountId}","    ${accountName}",${values.join(',')}`);
    });

    csvLines.push(`"[SUBTOTAL]","  Total Interest Expense",${interestTotals.map(v => v === 0 ? 0 : v).join(',')}`);

    // Calculate EBT = Operating Income + Other Income - Interest Expense
    const ebt = operatingIncome.map((oi, i) => oi + totalOtherIncome[i] - interestTotals[i]);
    csvLines.push(`"[MARGIN]","EBT",${ebt.map(v => v === 0 ? 0 : v).join(',')}`);

    // Process Income Tax types
    csvLines.push(','.repeat(headers.length - 1));
    csvLines.push(`"[SUBHEADER]","  Taxes"` + ','.repeat(headers.length - 2));

    // Initialize cumulative tax total
    const cumulativeTaxTotals = new Array(14).fill(0);

    normalizedIncomeTaxTypes.forEach(normalizedType => {
      const originalTypes = accountTypeGroups.get(normalizedType) || [];
      const typeData = plData.filter(entry => originalTypes.includes(entry.AcctType));
      
      if (typeData.length === 0) return;

      const uniqueAccounts = Array.from(
        new Map(typeData.map(entry => [entry.AcctName, entry.AcctId || ''])).entries()
      ).filter(([accountName]) => {
        // Exclude subsidiary-related accounts from Income Tax section
        const nameLower = accountName.toLowerCase();
        return !nameLower.includes('subsidiary') && !nameLower.includes('subsid');
      }).sort((a, b) => {
        const idA = a[1] || '';
        const idB = b[1] || '';
        return idA.localeCompare(idB);
      });
      const accountNames = uniqueAccounts.map(([name]) => name);

      const typeTotals = new Array(14).fill(0);

      accountNames.forEach(accountName => {
        const accountData = typeData.filter(entry => entry.AcctName === accountName);
        const accountId = accountData[0]?.AcctId || '';

        const values: (string | number)[] = [];

        // Process 12 months
        displayPeriods.forEach((period, idx) => {
          const periodData = accountData.filter(d => d.Year === period.year && d.Period === period.period);
          const sum = periodData.reduce((acc, entry) => acc + entry.Amount, 0);
          values.push(sum === 0 ? 0 : sum);
          typeTotals[idx] += sum;
        });

        // YTD current
        const ytdCurrent = accountData
          .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + entry.Amount, 0);
        values.push(ytdCurrent === 0 ? 0 : ytdCurrent);
        typeTotals[12] += ytdCurrent;

        // YTD prior
        const ytdPrior = accountData
          .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + entry.Amount, 0);
        values.push(ytdPrior === 0 ? 0 : ytdPrior);
        typeTotals[13] += ytdPrior;

        csvLines.push(`"${accountId}","    ${accountName}",${values.join(',')}`);
      });

      // Store and accumulate totals
      totals[normalizedType] = typeTotals;
      typeTotals.forEach((val, idx) => {
        cumulativeTaxTotals[idx] += val;
      });
    });

    // Store cumulative tax total
    totals['Income Taxes'] = cumulativeTaxTotals;

    csvLines.push(','.repeat(headers.length - 1));
    csvLines.push(`"[TOTAL]","Income Tax",${cumulativeTaxTotals.map(v => v === 0 ? 0 : v).join(',')}`);

    const netIncome = ebt.map((ebtVal, i) => ebtVal - cumulativeTaxTotals[i]);
    csvLines.push(`"[MARGIN]","Net Income",${netIncome.map(v => v === 0 ? 0 : v).join(',')}`);

    // Calculate Profit Margin % = (Net Income / Revenue) * 100
    const revenueTotals = revenue.map((v, i) => v);
    const profitMarginPercent = revenueTotals.map((r, i) => {
      if (r === 0) return '';
      return ((netIncome[i] / r) * 100).toFixed(1);
    });
    csvLines.push(`"[PCT]","Profit Margin %",${profitMarginPercent.join(',')}`);

    // Build account type mappings for drill-down
    const accountTypeMappings: AccountTypeMappingsByCategory = {
      revenue: buildAccountTypeMapping(revenueTypeGroups),
      cogs: buildAccountTypeMapping(cogsTypeGroups),
      expenses: [
        ...buildAccountTypeMapping(expenseTypeGroups),
        {
          normalizedName: 'Depreciation',
          acctNamePattern: 'depreciation'
        },
        {
          normalizedName: 'Amortization',
          acctNamePattern: 'amortization'
        }
      ],
      otherIncome: [...buildAccountTypeMapping(otherIncomeTypeGroups), {
        normalizedName: 'Other Income',
        acctTypeIdRange: { min: 800, max: 889 }
      }],
      otherExpenses: [...buildAccountTypeMapping(otherExpenseTypeGroups), {
        normalizedName: 'Income Tax',
        acctTypeId: 890
      }]
    };

    return {
      title: `${entity} P&L Detail - TTM`,
      csv: csvLines.join('\n'),
      accountTypeMappings
    };
  }

  /**
   * Process detailed TTM consolidated financial statement (PAS = PCH + CHA) (P&L Detail - TTM)
   */
  private processDetailedTTMConsolidatedFinancialStatement(selectedYear: number, endingMonth: number): CompanyData2 {
    // Combine PCH and CHA data
    const consolidatedData = this.glData.filter(entry => entry.Entity === 'PCH' || entry.Entity === 'CHA');

    // Generate 12-month trailing period
    const displayPeriods = this.generate12MonthPeriod(selectedYear, endingMonth);

    // Filter for P&L accounts only (exclude Balance Sheet accounts)
    const plData = consolidatedData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      const acctType = (entry.AcctType || '').toLowerCase();
      const acctId = (entry.AcctId || '').trim();
      
      return (
        acctClass === 'sales' || 
        acctClass.includes('expense') || 
        acctClass === 'expenses' ||
        acctClass === 'expensses' ||
        acctClass === 'cost of goods sold' ||
        acctClass === 'cogs' ||
        acctClass === 'income' ||
        acctClass === 'other income' ||
        acctClass === 'taxes' ||
        acctType.includes('cost of goods sold') ||
        acctType.includes('cogs')
      );
    });

    // Separate data by AcctClass FIRST
    const revenueData = plData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      return acctClass === 'sales';
    });

    const cogsData = plData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      return acctClass === 'cost of goods sold' || acctClass === 'cogs';
    });

    const expenseData = plData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      const acctId = (entry.AcctId || '').trim();
      const acctType = (entry.AcctType || '').toLowerCase().trim();
      const acctName = (entry.AcctName || '').toLowerCase();
      
      // Include expenses but exclude income taxes, interest, AND other expense
      const isExpense = acctClass.includes('expense') || acctClass === 'expenses' || acctClass === 'expensses';
      const isTax = acctClass === 'taxes' || acctId.startsWith('85000');
      const isInterest = acctType.includes('interest') || acctName.includes('interest');
      const isOtherExpense = acctType.includes('other expense');
      
      return isExpense && !isTax && !isInterest && !isOtherExpense;
    });

    // Separate D&A from regular expenses BEFORE processing
    const depreciationData = plData.filter(entry => isDepreciation(entry));
    const amortizationData = plData.filter(entry => isAmortization(entry));
    const regularExpenseData = expenseData.filter(entry => !isDepreciationAmortization(entry));

    // Collect Other Expense accounts (Sales Tax Expense, AR Suspense, etc.)
    const otherExpenseData = plData.filter(entry => {
      const acctType = (entry.AcctType || '').toLowerCase().trim();
      return acctType.includes('other expense');
    });

    const otherIncomeData = plData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      return acctClass === 'income' || acctClass === 'other income';
    });

    // Discover account types within each category
    const revenueTypes = [...new Set(revenueData.map(row => row.AcctType))].filter(Boolean);
    const cogsTypes = [...new Set(cogsData.map(row => row.AcctType))].filter(Boolean);
    const expenseTypes = [...new Set(regularExpenseData.map(row => row.AcctType))].filter(Boolean);
    const otherExpenseTypes = [...new Set(otherExpenseData.map(row => row.AcctType))].filter(Boolean);
    const otherIncomeTypes = [...new Set(otherIncomeData.map(row => row.AcctType))].filter(Boolean);

    // Create normalization groups for each category
    const revenueTypeGroups = new Map<string, string[]>();
    revenueTypes.forEach(type => {
      const normalized = normalizeAccountType(type);
      if (!revenueTypeGroups.has(normalized)) {
        revenueTypeGroups.set(normalized, []);
      }
      revenueTypeGroups.get(normalized)!.push(type);
    });

    const cogsTypeGroups = new Map<string, string[]>();
    cogsTypes.forEach(type => {
      const normalized = normalizeAccountType(type);
      if (!cogsTypeGroups.has(normalized)) {
        cogsTypeGroups.set(normalized, []);
      }
      cogsTypeGroups.get(normalized)!.push(type);
    });

    const expenseTypeGroups = new Map<string, string[]>();
    expenseTypes.forEach(type => {
      const normalized = normalizeAccountType(type);
      if (!expenseTypeGroups.has(normalized)) {
        expenseTypeGroups.set(normalized, []);
      }
      expenseTypeGroups.get(normalized)!.push(type);
    });

    const otherExpenseTypeGroups = new Map<string, string[]>();
    otherExpenseTypes.forEach(type => {
      const normalized = normalizeAccountType(type);
      if (!otherExpenseTypeGroups.has(normalized)) {
        otherExpenseTypeGroups.set(normalized, []);
      }
      otherExpenseTypeGroups.get(normalized)!.push(type);
    });

    const otherIncomeTypeGroups = new Map<string, string[]>();
    otherIncomeTypes.forEach(type => {
      const normalized = normalizeAccountType(type);
      if (!otherIncomeTypeGroups.has(normalized)) {
        otherIncomeTypeGroups.set(normalized, []);
      }
      otherIncomeTypeGroups.get(normalized)!.push(type);
    });

    // Collect income tax account types
    const incomeTaxData = plData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      return acctClass === 'taxes';
    });
    const incomeTaxTypes = [...new Set(incomeTaxData.map(row => row.AcctType))].filter(Boolean);

    const incomeTaxTypeGroups = new Map<string, string[]>();
    incomeTaxTypes.forEach(type => {
      const normalized = 'Income Taxes';
      if (!incomeTaxTypeGroups.has(normalized)) {
        incomeTaxTypeGroups.set(normalized, []);
      }
      incomeTaxTypeGroups.get(normalized)!.push(type);
    });

    // Helper to get minimum AcctTypeId for a normalized type
    const getMinAcctTypeId = (normalizedType: string, typeGroups: Map<string, string[]>, sourceData: GLJournalEntry2[]): number => {
      const originalTypes = typeGroups.get(normalizedType) || [];
      const entries = sourceData.filter(e => originalTypes.includes(e.AcctType));
      if (entries.length === 0) return 999999;
      return Math.min(...entries.map(e => e.AcctTypeId || 999999));
    };

    // Get normalized types for each category and sort by AcctTypeId
    const normalizedRevenueTypes = Array.from(revenueTypeGroups.keys()).sort((a, b) => {
      const aId = getMinAcctTypeId(a, revenueTypeGroups, revenueData);
      const bId = getMinAcctTypeId(b, revenueTypeGroups, revenueData);
      return aId - bId;
    });
    const normalizedCogsTypes = Array.from(cogsTypeGroups.keys()).sort((a, b) => {
      const aId = getMinAcctTypeId(a, cogsTypeGroups, cogsData);
      const bId = getMinAcctTypeId(b, cogsTypeGroups, cogsData);
      return aId - bId;
    });
    const normalizedExpenseTypes = Array.from(expenseTypeGroups.keys()).sort((a, b) => {
      const aId = getMinAcctTypeId(a, expenseTypeGroups, regularExpenseData);
      const bId = getMinAcctTypeId(b, expenseTypeGroups, regularExpenseData);
      return aId - bId;
    });
    const normalizedOtherExpenseTypes = Array.from(otherExpenseTypeGroups.keys()).sort((a, b) => {
      const aId = getMinAcctTypeId(a, otherExpenseTypeGroups, otherExpenseData);
      const bId = getMinAcctTypeId(b, otherExpenseTypeGroups, otherExpenseData);
      return aId - bId;
    });
    const normalizedOtherIncomeTypes = Array.from(otherIncomeTypeGroups.keys()).sort((a, b) => {
      const aId = getMinAcctTypeId(a, otherIncomeTypeGroups, otherIncomeData);
      const bId = getMinAcctTypeId(b, otherIncomeTypeGroups, otherIncomeData);
      return aId - bId;
    });
    const normalizedIncomeTaxTypes = Array.from(incomeTaxTypeGroups.keys());

    console.log('[DEBUG-CONSOLIDATED-SORT] COGS types sorted by AcctTypeId:', 
      normalizedCogsTypes.map(t => ({
        type: t,
        acctTypeId: getMinAcctTypeId(t, cogsTypeGroups, cogsData)
      }))
    );

    // Combine all normalized types for processing
    const normalizedAccountTypes = [
      ...normalizedRevenueTypes,
      ...normalizedCogsTypes,
      ...normalizedExpenseTypes,
      ...normalizedOtherIncomeTypes,
      ...normalizedIncomeTaxTypes
    ];

    // Combine all type groups for later lookup
    const accountTypeGroups = new Map<string, string[]>([
      ...revenueTypeGroups.entries(),
      ...cogsTypeGroups.entries(),
      ...expenseTypeGroups.entries(),
      ...otherExpenseTypeGroups.entries(),
      ...otherIncomeTypeGroups.entries(),
      ...incomeTaxTypeGroups.entries()
    ]);

    // Headers
    const monthHeaders = displayPeriods.map(p => p.key);
    const headers = ['Account ID', 'Account', ...monthHeaders, `YTD ${selectedYear}`, `YTD ${selectedYear - 1}`];

    let csvLines = [headers.join(',')];

    // Track totals for calculations
    const totals: Record<string, number[]> = {};

    // Process Revenue types
    normalizedRevenueTypes.forEach(normalizedType => {
      // Get all original account types that map to this normalized type
      const originalTypes = accountTypeGroups.get(normalizedType) || [];
      const typeData = plData.filter(entry => originalTypes.includes(entry.AcctType));
      
      if (typeData.length === 0) return;

      // Get unique accounts with their IDs, sorted by Account ID
      const uniqueAccounts = Array.from(
        new Map(typeData.map(entry => [entry.AcctName, entry.AcctId || ''])).entries()
      ).sort((a, b) => {
        const idA = a[1] || '';
        const idB = b[1] || '';
        return idA.localeCompare(idB);
      });
      const accountNames = uniqueAccounts.map(([name]) => name);

      // Add section header with marker
      csvLines.push(`"[SUBHEADER]","  ${normalizedType}"` + ','.repeat(headers.length - 2));

      const typeTotals = new Array(14).fill(0);

      accountNames.forEach(accountName => {
        const accountData = typeData.filter(entry => entry.AcctName === accountName);
        const accountId = accountData[0]?.AcctId || '';
        
        const isRevenue = true;

        const values: (string | number)[] = [];

        // Process 12 months of data
        displayPeriods.forEach((period, idx) => {
          const periodData = accountData.filter(d => d.Year === period.year && d.Period === period.period);
          const sum = periodData.reduce((acc, entry) => acc + (isRevenue ? -entry.Amount : entry.Amount), 0);
          values.push(sum === 0 ? 0 : sum);
          typeTotals[idx] += sum;
        });

        // YTD current year
        const ytdCurrent = accountData
          .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + (isRevenue ? -entry.Amount : entry.Amount), 0);
        values.push(ytdCurrent === 0 ? 0 : ytdCurrent);
        typeTotals[12] += ytdCurrent;

        // YTD prior year
        const ytdPrior = accountData
          .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + (isRevenue ? -entry.Amount : entry.Amount), 0);
        values.push(ytdPrior === 0 ? 0 : ytdPrior);
        typeTotals[13] += ytdPrior;

        csvLines.push(`"${accountId}","    ${accountName}",${values.join(',')}`);
      });

      // Add type total with marker
      csvLines.push(`"[SUBTOTAL]","  Total ${normalizedType}",${typeTotals.map(v => v === 0 ? 0 : v).join(',')}`);

      totals[normalizedType] = typeTotals;
    });

    // Add IC Sales Elimination for consolidated PAS
    const icSalesData = revenueData.filter(entry => {
      const normalized = normalizeAccountType(entry.AcctType);
      return normalized === 'Sales Intercompany';
    });

    if (icSalesData.length > 0) {
      const icSalesElimination = new Array(14).fill(0);
      
        // Calculate elimination for each period
        displayPeriods.forEach((period, idx) => {
          const periodData = icSalesData.filter(d => d.Year === period.year && d.Period === period.period);
          const sum = periodData.reduce((acc, entry) => acc + (-entry.Amount), 0);
          icSalesElimination[idx] = -sum; // Negate for elimination
        });

        // YTD current
        const ytdCurrent = icSalesData
          .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + (-entry.Amount), 0);
        icSalesElimination[12] = -ytdCurrent;

        // YTD prior
        const ytdPrior = icSalesData
          .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + (-entry.Amount), 0);
        icSalesElimination[13] = -ytdPrior;
      
      totals['IC Sales Elimination'] = icSalesElimination;
      csvLines.push(`,IC Sales Elimination,${icSalesElimination.map(v => v === 0 ? '' : v).join(',')}`);
    }

    // Process COGS types
    normalizedCogsTypes.forEach(normalizedType => {
      // Get all original account types that map to this normalized type
      const originalTypes = accountTypeGroups.get(normalizedType) || [];
      const typeData = plData.filter(entry => originalTypes.includes(entry.AcctType));
      
      if (typeData.length === 0) return;

      // Get unique accounts with their IDs, sorted by Account ID
      const uniqueAccounts = Array.from(
        new Map(typeData.map(entry => [entry.AcctName, entry.AcctId || ''])).entries()
      ).sort((a, b) => {
        const idA = a[1] || '';
        const idB = b[1] || '';
        return idA.localeCompare(idB);
      });
      const accountNames = uniqueAccounts.map(([name]) => name);

      // Add section header with marker
      csvLines.push(`"[SUBHEADER]","  ${normalizedType}"` + ','.repeat(headers.length - 2));

      const typeTotals = new Array(14).fill(0);

      accountNames.forEach(accountName => {
        const accountData = typeData.filter(entry => entry.AcctName === accountName);
        const accountId = accountData[0]?.AcctId || '';

        const values: (string | number)[] = [];

        // Process 12 months of data
        displayPeriods.forEach((period, idx) => {
          const periodData = accountData.filter(d => d.Year === period.year && d.Period === period.period);
          const sum = periodData.reduce((acc, entry) => acc + entry.Amount, 0);
          values.push(sum === 0 ? 0 : sum);
          typeTotals[idx] += sum;
        });

        // YTD current year
        const ytdCurrent = accountData
          .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + entry.Amount, 0);
        values.push(ytdCurrent === 0 ? 0 : ytdCurrent);
        typeTotals[12] += ytdCurrent;

        // YTD prior year
        const ytdPrior = accountData
          .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + entry.Amount, 0);
        values.push(ytdPrior === 0 ? 0 : ytdPrior);
        typeTotals[13] += ytdPrior;

        csvLines.push(`"${accountId}","    ${accountName}",${values.join(',')}`);
      });

      // Add IC COGS Elimination before total if this is COGS Intercompany
      if (normalizedType === 'COGS Intercompany') {
        const icCogsData = cogsData.filter(entry => {
          const normalized = normalizeAccountType(entry.AcctType);
          return normalized === 'COGS Intercompany';
        });

        if (icCogsData.length > 0) {
          const icCogsElimination = new Array(14).fill(0);
          
          // Calculate elimination for each period
          displayPeriods.forEach((period, idx) => {
            const periodData = icCogsData.filter(d => d.Year === period.year && d.Period === period.period);
            const sum = periodData.reduce((acc, entry) => acc + entry.Amount, 0);
            icCogsElimination[idx] = -sum; // Negate for elimination
          });
          
          // YTD current
          const ytdCurrent = icCogsData
            .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
            .reduce((acc, entry) => acc + entry.Amount, 0);
          icCogsElimination[12] = -ytdCurrent;
          
          // YTD prior
          const ytdPrior = icCogsData
            .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
            .reduce((acc, entry) => acc + entry.Amount, 0);
          icCogsElimination[13] = -ytdPrior;
          
          totals['IC COGS Elimination'] = icCogsElimination;
        }
      }

      // Add type total with marker
      csvLines.push(`"[SUBTOTAL]","  Total ${normalizedType}",${typeTotals.map(v => v === 0 ? 0 : v).join(',')}`);

      totals[normalizedType] = typeTotals;

      // Add IC COGS Elimination after total if this is COGS Intercompany
      if (normalizedType === 'COGS Intercompany') {
        // IC COGS Elimination should equal the negative of Total COGS Intercompany
        const icCogsElimination = typeTotals.map(v => -v);
        totals['IC COGS Elimination'] = icCogsElimination;
        csvLines.push(`,IC COGS Elimination,${icCogsElimination.map(v => v === 0 ? 0 : v).join(',')}`);
      }
    });

    // Calculate Gross Margin immediately after COGS (including IC eliminations)
    const defaultArray14Consolidated = new Array(14).fill(0);
    const revenue = this.getTotalsIgnoreCase(totals, 'Sales Third Party', defaultArray14Consolidated)
      .map((val, i) => 
        val + 
        (this.getTotalsIgnoreCase(totals, 'Sales Intercompany', defaultArray14Consolidated)[i] || 0) + 
        (this.getTotalsIgnoreCase(totals, 'IC Sales Elimination', defaultArray14Consolidated)[i] || 0)
      );
    const cogs = this.getTotalsIgnoreCase(totals, 'Cost of Goods Sold Third Party', defaultArray14Consolidated)
      .map((val, i) => 
        val + 
        (this.getTotalsIgnoreCase(totals, 'COGS Intercompany', defaultArray14Consolidated)[i] || 0) + 
        (this.getTotalsIgnoreCase(totals, 'IC COGS Elimination', defaultArray14Consolidated)[i] || 0) + 
        (this.getTotalsIgnoreCase(totals, 'Labor Variance', defaultArray14Consolidated)[i] || 0) + 
        (this.getTotalsIgnoreCase(totals, 'Material Variance', defaultArray14Consolidated)[i] || 0)
      );
    const grossProfit = revenue.map((r, i) => r - cogs[i]);

    csvLines.push(`"[MARGIN]","Gross Margin",${grossProfit.map(v => v === 0 ? '' : v).join(',')}`);
    
    // Calculate Gross Margin % = (Gross Margin / Revenue) * 100
    const grossMarginPercent = revenue.map((r, i) => {
      if (r === 0) return '';
      return ((grossProfit[i] / r) * 100).toFixed(1);
    });
    csvLines.push(`"[PCT]","Gross Margin %",${grossMarginPercent.join(',')}`);
    csvLines.push(','.repeat(headers.length - 1));

    // Process Expense types in specific order: Sales expenses first, then G&A
    const salesExpenseTypes = normalizedExpenseTypes.filter(type => {
      const typeLower = type.toLowerCase();
      return typeLower.includes('personnel') || typeLower.includes('benefit');
    });

    const gaExpenseTypes = normalizedExpenseTypes.filter(type => {
      const typeLower = type.toLowerCase();
      return !typeLower.includes('personnel') && !typeLower.includes('benefit');
    });

    // Combine in desired order: Sales first, then G&A
    const orderedExpenseTypes = [...salesExpenseTypes, ...gaExpenseTypes];

    orderedExpenseTypes.forEach(normalizedType => {
      // Get all original account types that map to this normalized type
      const originalTypes = accountTypeGroups.get(normalizedType) || [];
      const typeData = regularExpenseData.filter(entry => {
        const acctId = (entry.AcctId || '').trim();
        // Exclude 770100000 - it belongs only in Interest Expense section
        if (acctId === '770100000') {
          return false;
        }
        // Explicit D&A check as safety net
        if (isDepreciationAmortization(entry)) {
          return false;
        }
        return originalTypes.includes(entry.AcctType);
      });
      
      if (typeData.length === 0) return;

      // Get unique accounts with their IDs, sorted by Account ID
      const uniqueAccounts = Array.from(
        new Map(typeData.map(entry => [entry.AcctName, entry.AcctId || ''])).entries()
      ).sort((a, b) => {
        const idA = a[1] || '';
        const idB = b[1] || '';
        return idA.localeCompare(idB);
      });
      const accountNames = uniqueAccounts.map(([name]) => name);

      // Add section header with marker
      csvLines.push(`"[SUBHEADER]","  ${normalizedType}"` + ','.repeat(headers.length - 2));

      const typeTotals = new Array(14).fill(0);

      accountNames.forEach(accountName => {
        const accountData = typeData.filter(entry => entry.AcctName === accountName);
        const accountId = accountData[0]?.AcctId || '';

        const values: (string | number)[] = [];

        // Process 12 months of data
        displayPeriods.forEach((period, idx) => {
          const periodData = accountData.filter(d => d.Year === period.year && d.Period === period.period);
          const sum = periodData.reduce((acc, entry) => acc + entry.Amount, 0);
          values.push(sum === 0 ? 0 : sum);
          typeTotals[idx] += sum;
        });

        // YTD current year
        const ytdCurrent = accountData
          .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + entry.Amount, 0);
        values.push(ytdCurrent === 0 ? 0 : ytdCurrent);
        typeTotals[12] += ytdCurrent;

        // YTD prior year
        const ytdPrior = accountData
          .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + entry.Amount, 0);
        values.push(ytdPrior === 0 ? 0 : ytdPrior);
        typeTotals[13] += ytdPrior;

        csvLines.push(`"${accountId}","    ${accountName}",${values.join(',')}`);
      });

      // Add type total with marker
      csvLines.push(`"[SUBTOTAL]","  Total ${normalizedType}",${typeTotals.map(v => v === 0 ? 0 : v).join(',')}`);

      totals[normalizedType] = typeTotals;
    });

    // Process Other Expense types (Sales Tax Expense, AR Suspense, etc.)
    normalizedOtherExpenseTypes.forEach(normalizedType => {
      const originalTypes = otherExpenseTypeGroups.get(normalizedType) || [];
      const typeData = plData.filter(entry => {
        const acctId = (entry.AcctId || '').trim();
        // Exclude 770100000 - it belongs only in Interest Expense section
        if (acctId === '770100000') {
          return false;
        }
        // Exclude D&A accounts - they belong in the dedicated D&A sections
        if (isDepreciationAmortization(entry)) {
          return false;
        }
        return originalTypes.includes(entry.AcctType);
      });
      
      if (typeData.length === 0) return;

      const uniqueAccounts = Array.from(
        new Map(typeData.map(entry => [entry.AcctName, entry.AcctId || ''])).entries()
      ).sort((a, b) => {
        const idA = a[1] || '';
        const idB = b[1] || '';
        return idA.localeCompare(idB);
      });
      const accountNames = uniqueAccounts.map(([name]) => name);

      // Add section header with marker
      csvLines.push(`"[SUBHEADER]","  ${normalizedType}"` + ','.repeat(headers.length - 2));

      const typeTotals = new Array(14).fill(0);

      accountNames.forEach(accountName => {
        const accountData = typeData.filter(entry => entry.AcctName === accountName);
        const accountId = accountData[0]?.AcctId || '';

        const values: (string | number)[] = [];

        // Process 12 months
        displayPeriods.forEach((period, idx) => {
          const periodData = accountData.filter(d => d.Year === period.year && d.Period === period.period);
          const sum = periodData.reduce((acc, entry) => acc + entry.Amount, 0);
          values.push(sum === 0 ? 0 : sum);
          typeTotals[idx] += sum;
        });

        // YTD current year
        const ytdCurrent = accountData
          .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + entry.Amount, 0);
        values.push(ytdCurrent === 0 ? 0 : ytdCurrent);
        typeTotals[12] += ytdCurrent;

        // YTD prior year
        const ytdPrior = accountData
          .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + entry.Amount, 0);
        values.push(ytdPrior === 0 ? 0 : ytdPrior);
        typeTotals[13] += ytdPrior;

        csvLines.push(`"${accountId}","    ${accountName}",${values.join(',')}`);
      });

      // Add type total with marker
      csvLines.push(`"[SUBTOTAL]","  Total ${normalizedType}",${typeTotals.map(v => v === 0 ? 0 : v).join(',')}`);

      totals[normalizedType] = typeTotals;
    });

    // Operating expenses - include regular expenses AND other expenses
    const totalOpExpenses = new Array(14).fill(0);
    normalizedExpenseTypes.forEach(type => {
      if (totals[type]) {
        totals[type].forEach((val, idx) => {
          totalOpExpenses[idx] += val;
        });
      }
    });
    normalizedOtherExpenseTypes.forEach(type => {
      if (totals[type]) {
        totals[type].forEach((val, idx) => {
          totalOpExpenses[idx] += val;
        });
      }
    });

    csvLines.push(`"[TOTAL]","Total Operating Expenses",${totalOpExpenses.map(v => v === 0 ? 0 : v).join(',')}`);
    csvLines.push(','.repeat(headers.length - 1));

    // Calculate D&A totals separately
    const depreciationTotals = new Array(14).fill(0);
    displayPeriods.forEach((period, idx) => {
      const periodData = depreciationData.filter(d => d.Year === period.year && d.Period === period.period);
      depreciationTotals[idx] = periodData.reduce((acc, entry) => acc + entry.Amount, 0);
    });
    depreciationTotals[12] = depreciationData
      .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
      .reduce((acc, entry) => acc + entry.Amount, 0);
    depreciationTotals[13] = depreciationData
      .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
      .reduce((acc, entry) => acc + entry.Amount, 0);

    const amortizationTotals = new Array(14).fill(0);
    displayPeriods.forEach((period, idx) => {
      const periodData = amortizationData.filter(d => d.Year === period.year && d.Period === period.period);
      amortizationTotals[idx] = periodData.reduce((acc, entry) => acc + entry.Amount, 0);
    });
    amortizationTotals[12] = amortizationData
      .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
      .reduce((acc, entry) => acc + entry.Amount, 0);
    amortizationTotals[13] = amortizationData
      .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
      .reduce((acc, entry) => acc + entry.Amount, 0);

    // Calculate EBITDA = Gross Profit - Operating Expenses (excluding D&A)
    const ebitda = grossProfit.map((gp, i) => gp - totalOpExpenses[i]);
    csvLines.push(`"[MARGIN]","EBITDA",${ebitda.map(v => v === 0 ? 0 : v).join(',')}`);
    csvLines.push(','.repeat(headers.length - 1));

    // Process Depreciation Section
    csvLines.push(`"[SUBHEADER]","Depreciation"` + ','.repeat(headers.length - 2));
    
    const depreciationAccounts = Array.from(
      new Map(depreciationData.map(entry => [entry.AcctName, entry.AcctId || ''])).entries()
    ).sort((a, b) => {
      const idA = a[1] || '';
      const idB = b[1] || '';
      return idA.localeCompare(idB);
    });

    const calculatedDepreciationTotals = new Array(14).fill(0);

    depreciationAccounts.forEach(([accountName, accountId]) => {
      const accountData = depreciationData.filter(entry => entry.AcctName === accountName);
      
      const values: (string | number)[] = [];

      // Process 12 months
      displayPeriods.forEach((period, idx) => {
        const periodData = accountData.filter(d => d.Year === period.year && d.Period === period.period);
        const sum = periodData.reduce((acc, entry) => acc + entry.Amount, 0);
        values.push(sum === 0 ? 0 : sum);
        calculatedDepreciationTotals[idx] += sum;
      });

      // YTD current year
      const ytdCurrent = accountData
        .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
        .reduce((acc, entry) => acc + entry.Amount, 0);
      values.push(ytdCurrent === 0 ? 0 : ytdCurrent);
      calculatedDepreciationTotals[12] += ytdCurrent;

      // YTD prior year
      const ytdPrior = accountData
        .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
        .reduce((acc, entry) => acc + entry.Amount, 0);
      values.push(ytdPrior === 0 ? 0 : ytdPrior);
      calculatedDepreciationTotals[13] += ytdPrior;

      csvLines.push(`"${accountId}","    ${accountName}",${values.join(',')}`);
    });

    csvLines.push(`"[SUBTOTAL]","Total Depreciation",${calculatedDepreciationTotals.map(v => v === 0 ? 0 : v).join(',')}`);
    csvLines.push(','.repeat(headers.length - 1));

    // Process Amortization Section
    csvLines.push(`"[SUBHEADER]","Amortization"` + ','.repeat(headers.length - 2));
    
    const amortizationAccounts = Array.from(
      new Map(amortizationData.map(entry => [entry.AcctName, entry.AcctId || ''])).entries()
    ).sort((a, b) => {
      const idA = a[1] || '';
      const idB = b[1] || '';
      return idA.localeCompare(idB);
    });

    const calculatedAmortizationTotals = new Array(14).fill(0);

    amortizationAccounts.forEach(([accountName, accountId]) => {
      const accountData = amortizationData.filter(entry => entry.AcctName === accountName);
      
      const values: (string | number)[] = [];

      // Process 12 months
      displayPeriods.forEach((period, idx) => {
        const periodData = accountData.filter(d => d.Year === period.year && d.Period === period.period);
        const sum = periodData.reduce((acc, entry) => acc + entry.Amount, 0);
        values.push(sum === 0 ? 0 : sum);
        calculatedAmortizationTotals[idx] += sum;
      });

      // YTD current year
      const ytdCurrent = accountData
        .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
        .reduce((acc, entry) => acc + entry.Amount, 0);
      values.push(ytdCurrent === 0 ? 0 : ytdCurrent);
      calculatedAmortizationTotals[12] += ytdCurrent;

      // YTD prior year
      const ytdPrior = accountData
        .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
        .reduce((acc, entry) => acc + entry.Amount, 0);
      values.push(ytdPrior === 0 ? 0 : ytdPrior);
      calculatedAmortizationTotals[13] += ytdPrior;

      csvLines.push(`"${accountId}","    ${accountName}",${values.join(',')}`);
    });

    csvLines.push(`"[SUBTOTAL]","Total Amortization",${calculatedAmortizationTotals.map(v => v === 0 ? 0 : v).join(',')}`);
    csvLines.push(','.repeat(headers.length - 1));

    // Calculate EBIT = EBITDA - D&A
    const operatingIncome = ebitda.map((e, i) => e - depreciationTotals[i] - amortizationTotals[i]);
    csvLines.push(`"[MARGIN]","EBIT",${operatingIncome.map(v => v === 0 ? 0 : v).join(',')}`);

    // Process Other Income types (including Income in Subsidiary)
    csvLines.push(','.repeat(headers.length - 1));
    normalizedOtherIncomeTypes.forEach(normalizedType => {
      const originalTypes = accountTypeGroups.get(normalizedType) || [];
      const typeData = plData.filter(entry => originalTypes.includes(entry.AcctType));
      
      if (typeData.length === 0) return;

      const uniqueAccounts = Array.from(
        new Map(typeData.map(entry => [entry.AcctName, entry.AcctId || ''])).entries()
      ).filter(([accountName]) => {
        // Exclude tax-related accounts from Other Income section
        const nameLower = accountName.toLowerCase();
        return !nameLower.includes('tax');
      }).sort((a, b) => {
        const idA = a[1] || '';
        const idB = b[1] || '';
        return idA.localeCompare(idB);
      });
      const accountNames = uniqueAccounts.map(([name]) => name);

      csvLines.push(`"[SUBHEADER]","  ${normalizedType}"` + ','.repeat(headers.length - 2));

      const typeTotals = new Array(14).fill(0);

      accountNames.forEach(accountName => {
        const accountData = typeData.filter(entry => entry.AcctName === accountName);
        const accountId = accountData[0]?.AcctId || '';
        
        const isRevenue = true; // Other Income acts like revenue (credit balance)

        const values: (string | number)[] = [];

        // Process 12 months
        displayPeriods.forEach((period, idx) => {
          const periodData = accountData.filter(d => d.Year === period.year && d.Period === period.period);
          const sum = periodData.reduce((acc, entry) => acc + (isRevenue ? -entry.Amount : entry.Amount), 0);
          values.push(sum === 0 ? 0 : sum);
          typeTotals[idx] += sum;
        });

        // YTD current
        const ytdCurrent = accountData
          .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + (isRevenue ? -entry.Amount : entry.Amount), 0);
        values.push(ytdCurrent === 0 ? 0 : ytdCurrent);
        typeTotals[12] += ytdCurrent;

        // YTD prior
        const ytdPrior = accountData
          .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + (isRevenue ? -entry.Amount : entry.Amount), 0);
        values.push(ytdPrior === 0 ? 0 : ytdPrior);
        typeTotals[13] += ytdPrior;

        csvLines.push(`"${accountId}","    ${accountName}",${values.join(',')}`);
      });

      csvLines.push(`"[SUBTOTAL]","  Total ${normalizedType}",${typeTotals.map(v => v === 0 ? 0 : v).join(',')}`);
      totals[normalizedType] = typeTotals;
    });

    // Process Interest Expense
    csvLines.push(','.repeat(headers.length - 1));
    const interestExpenseData = plData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      const acctType = (entry.AcctType || '').toLowerCase();
      const acctName = (entry.AcctName || '').toLowerCase();
      const acctId = (entry.AcctId || '').trim();
      
      // Exclude accounts 720200000 (Interest Charges/Late Fees) and 770000000 (Interest Expense)
      // These should stay in Other Expense under G&A
      if (acctId === '720200000' || acctId === '770000000') {
        return false;
      }
      
      return (acctClass.includes('expense') || acctClass === 'expenses' || acctClass === 'expensses') && 
             (acctType.includes('interest') || acctName.includes('interest'));
    });

    const interestTotals = new Array(14).fill(0);

    if (interestExpenseData.length > 0) {
      csvLines.push(`"[SUBHEADER]","  Interest Expense"` + ','.repeat(headers.length - 2));
      
      const uniqueInterestAccounts = Array.from(
        new Map(interestExpenseData.map(entry => [entry.AcctName, entry.AcctId || ''])).entries()
      ).sort((a, b) => (a[1] || '').localeCompare(b[1] || ''));

      uniqueInterestAccounts.forEach(([accountName, accountId]) => {
        const accountData = interestExpenseData.filter(entry => entry.AcctName === accountName);
        const values: (string | number)[] = [];

        // Process 12 months
        displayPeriods.forEach((period, idx) => {
          const periodData = accountData.filter(d => d.Year === period.year && d.Period === period.period);
          const sum = periodData.reduce((acc, entry) => acc + entry.Amount, 0);
          values.push(sum === 0 ? 0 : sum);
          interestTotals[idx] += sum;
        });

        // YTD current
        const ytdCurrent = accountData
          .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + entry.Amount, 0);
        values.push(ytdCurrent === 0 ? 0 : ytdCurrent);
        interestTotals[12] += ytdCurrent;

        // YTD prior
        const ytdPrior = accountData
          .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + entry.Amount, 0);
        values.push(ytdPrior === 0 ? 0 : ytdPrior);
        interestTotals[13] += ytdPrior;

        csvLines.push(`"${accountId}","    ${accountName}",${values.join(',')}`);
      });

      csvLines.push(`"[SUBTOTAL]","  Total Interest Expense",${interestTotals.map(v => v === 0 ? 0 : v).join(',')}`);
    }
    
    totals['Interest Expense'] = interestTotals;

    // Calculate and display EBT = EBIT + Other Income - Interest Expense
    // Calculate total Other Income from all processed types dynamically
    const totalOtherIncome = new Array(14).fill(0);
    console.log('[DEBUG-CONSOLIDATED-TTM] normalizedOtherIncomeTypes:', normalizedOtherIncomeTypes);
    console.log('[DEBUG-CONSOLIDATED-TTM] totals keys:', Object.keys(totals));
    normalizedOtherIncomeTypes.forEach(type => {
      console.log('[DEBUG-CONSOLIDATED-TTM] Looking up type:', type, 'found:', !!totals[type], totals[type]);
      if (totals[type]) {
        totals[type].forEach((val, idx) => {
          totalOtherIncome[idx] += val;
        });
      }
    });
    console.log('[DEBUG-CONSOLIDATED-TTM] totalOtherIncome result:', totalOtherIncome);
    const interestExpense = totals['Interest Expense'] || new Array(14).fill(0);
    const ebt = operatingIncome.map((oi, i) => oi + totalOtherIncome[i] - interestExpense[i]);
    
    csvLines.push(','.repeat(headers.length - 1));
    csvLines.push(`"[MARGIN]","EBT",${ebt.map(v => v === 0 ? '' : v).join(',')}`);

    // Process Income Tax types
    csvLines.push(','.repeat(headers.length - 1));
    csvLines.push(`"[SUBHEADER]","  Taxes"` + ','.repeat(headers.length - 2));
    
    // Initialize cumulative tax total across all tax types
    const cumulativeTaxTotals = new Array(14).fill(0);
    
    normalizedIncomeTaxTypes.forEach(normalizedType => {
      const originalTypes = accountTypeGroups.get(normalizedType) || [];
      const typeData = plData.filter(entry => originalTypes.includes(entry.AcctType));
      
      if (typeData.length === 0) return;

      const uniqueAccounts = Array.from(
        new Map(typeData.map(entry => [entry.AcctName, entry.AcctId || ''])).entries()
      ).filter(([accountName]) => {
        // Exclude subsidiary-related accounts from Income Tax section
        const nameLower = accountName.toLowerCase();
        return !nameLower.includes('subsidiary') && !nameLower.includes('subsid');
      }).sort((a, b) => {
        const idA = a[1] || '';
        const idB = b[1] || '';
        return idA.localeCompare(idB);
      });
      const accountNames = uniqueAccounts.map(([name]) => name);

      const typeTotals = new Array(14).fill(0);

      accountNames.forEach(accountName => {
        const accountData = typeData.filter(entry => entry.AcctName === accountName);
        const accountId = accountData[0]?.AcctId || '';

        const values: (string | number)[] = [];

        // Process 12 months
        displayPeriods.forEach((period, idx) => {
          const periodData = accountData.filter(d => d.Year === period.year && d.Period === period.period);
          const sum = periodData.reduce((acc, entry) => acc + entry.Amount, 0);
          values.push(sum === 0 ? 0 : sum);
          typeTotals[idx] += sum;
        });

        // YTD current
        const ytdCurrent = accountData
          .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + entry.Amount, 0);
        values.push(ytdCurrent === 0 ? 0 : ytdCurrent);
        typeTotals[12] += ytdCurrent;

        // YTD prior
        const ytdPrior = accountData
          .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
          .reduce((acc, entry) => acc + entry.Amount, 0);
        values.push(ytdPrior === 0 ? 0 : ytdPrior);
        typeTotals[13] += ytdPrior;

        csvLines.push(`"${accountId}","    ${accountName}",${values.join(',')}`);
      });

      csvLines.push(`"[SUBTOTAL]","  Total Taxes",${typeTotals.map(v => v === 0 ? 0 : v).join(',')}`);
      totals[normalizedType] = typeTotals;
      
      // Add this type's totals to the cumulative total
      typeTotals.forEach((val, idx) => {
        cumulativeTaxTotals[idx] += val;
      });
    });
    
    // Store cumulative tax total for Net Income calculation
    totals['Income Taxes'] = cumulativeTaxTotals;

    // Calculate Net Income = EBT - Income Tax
    const incomeTax = totals['Income Taxes'] || new Array(14).fill(0);
    const netIncome = ebt.map((e, i) => e - Math.abs(incomeTax[i]));
    
    csvLines.push(','.repeat(headers.length - 1));
    csvLines.push(`"[MARGIN]","Net Income",${netIncome.map(v => v === 0 ? '' : v).join(',')}`);

    // Calculate Profit Margin % = (Net Income / Revenue) * 100
    const revenueTotals = revenue.map((v, i) => v);
    const profitMarginPercent = revenueTotals.map((r, i) => {
      if (r === 0) return '';
      return ((netIncome[i] / r) * 100).toFixed(1);
    });
    csvLines.push(`"[PCT]","Profit Margin %",${profitMarginPercent.join(',')}`);

    // Build account type mappings for drill-down
    const accountTypeMappings: AccountTypeMappingsByCategory = {
      revenue: buildAccountTypeMapping(revenueTypeGroups),
      cogs: buildAccountTypeMapping(cogsTypeGroups),
      expenses: [
        ...buildAccountTypeMapping(expenseTypeGroups),
        {
          normalizedName: 'Depreciation',
          acctNamePattern: 'depreciation'
        },
        {
          normalizedName: 'Amortization',
          acctNamePattern: 'amortization'
        }
      ],
      otherIncome: [...buildAccountTypeMapping(otherIncomeTypeGroups), {
        normalizedName: 'Other Income',
        acctTypeIdRange: { min: 800, max: 889 }
      }],
      otherExpenses: [...buildAccountTypeMapping(otherExpenseTypeGroups), {
        normalizedName: 'Income Tax',
        acctTypeId: 890
      }]
    };

    return {
      title: 'PAS Consolidated P&L Detail - TTM',
      csv: csvLines.join('\n'),
      accountTypeMappings
    };
  }

  /**
   * Process Cost Center P&L for a single company
   */
  private processCostCenterByCompany(entity: string, selectedYear: number, endingMonth: number): CompanyData2 {
    // Filter data for this company
    const companyData = this.glData.filter(entry => entry.Entity === entity);
    
    // Filter for P&L accounts only
    const plData = companyData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      const acctType = (entry.AcctType || '').toLowerCase();
      return (
        acctClass === 'sales' || 
        acctClass.includes('expense') || 
        acctClass === 'expenses' ||
        acctClass === 'expensses' ||
        acctClass === 'cost of goods sold' ||
        acctClass === 'cogs' ||
        acctClass === 'income' ||
        acctClass === 'other income' ||
        acctClass === 'taxes' ||
        acctType.includes('cost of goods sold') ||
        acctType.includes('cogs')
      );
    });
    
    // Extract cost centers (last 4 digits of account ID)
    const costCenters = new Set<string>();
    plData.forEach(entry => {
      const acctId = (entry.AcctId || '').trim();
      if (acctId.length >= 4) {
        const costCenter = acctId.slice(-4);
        costCenters.add(costCenter);
      }
    });
    
    // Sort cost centers for consistent ordering
    const sortedCostCenters = Array.from(costCenters).sort();
    
    // Generate CSV header
    const monthName = this.getMonthName(endingMonth);
    const headers = ['ACCOUNT', `${monthName} ${selectedYear}`, '% Sales', `YTD ${selectedYear}`, '% Sales', `YTD ${selectedYear - 1}`];
    const csvLines: string[] = [headers.map(h => `"${h}"`).join(',')];
    
    // Process each cost center
    sortedCostCenters.forEach((costCenter, index) => {
      // Add separator between cost centers (except before first)
      if (index > 0) {
        csvLines.push(',,,,,');
        csvLines.push(',,,,,');
      }
      
      // Filter data for this cost center
      const costCenterData = plData.filter(entry => {
        const acctId = (entry.AcctId || '').trim();
        return acctId.slice(-4) === costCenter;
      });
      
      // Generate P&L for this cost center
      const costCenterCsv = this.generateCostCenterPL(
        costCenter, 
        costCenterData, 
        selectedYear, 
        endingMonth
      );
      
      csvLines.push(...costCenterCsv);
    });
    
    return {
      title: `${entity} - Cost Center P&L - ${getMonthName(endingMonth)} ${selectedYear}`,
      csv: csvLines.join('\n')
    };
  }

  /**
   * Generate P&L statement for a single cost center
   */
  private generateCostCenterPL(
    costCenter: string, 
    costCenterData: GLJournalEntry2[], 
    selectedYear: number, 
    endingMonth: number
  ): string[] {
    const csvLines: string[] = [];
    
    // Cost Center Header
    csvLines.push(`"Cost Center: ${costCenter}",,,,,`);
    csvLines.push(',,,,,');
    
    // Separate data by category
    const revenueData = costCenterData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      return acctClass === 'sales';
    });
    
    const cogsData = costCenterData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      return acctClass === 'cost of goods sold' || acctClass === 'cogs';
    });
    
    const expenseData = costCenterData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      const acctId = (entry.AcctId || '').trim();
      const isExpense = acctClass.includes('expense') || acctClass === 'expenses' || acctClass === 'expensses';
      const isTax = acctClass === 'taxes' || acctId.startsWith('85000');
      return isExpense && !isTax;
    });
    
    const otherIncomeData = costCenterData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      return acctClass === 'income' || acctClass === 'other income';
    });
    
    const incomeTaxData = costCenterData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      return acctClass === 'taxes';
    });
    
    // Calculate sales totals first for % calculations
    const totalSalesRevenue = [0, 0, 0]; // [currentMonth, ytdCurrent, ytdPrior]
    
    revenueData.forEach(entry => {
      const amount = -entry.Amount;
      if (entry.Year === selectedYear && entry.Period === endingMonth) {
        totalSalesRevenue[0] += amount;
      }
      if (entry.Year === selectedYear && entry.Period >= 1 && entry.Period <= endingMonth) {
        totalSalesRevenue[1] += amount;
      }
      if (entry.Year === selectedYear - 1 && entry.Period >= 1 && entry.Period <= endingMonth) {
        totalSalesRevenue[2] += amount;
      }
    });
    
    // Helper function to calculate % Sales
    const calculatePercentSales = (value: number, index: 0 | 1 | 2): string => {
      const salesBase = totalSalesRevenue[index];
      if (salesBase === 0) return '';
      return ((value / salesBase) * 100).toFixed(1);
    };
    
    // Track totals for calculations
    const totals: Record<string, number[]> = {};
    
    // Process Revenue by account type
    if (revenueData.length > 0) {
      const revenueTypes = [...new Set(revenueData.map(row => row.AcctType))].filter(Boolean);
      const revenueTypeGroups = new Map<string, string[]>();
      
      revenueTypes.forEach(type => {
        const normalized = normalizeAccountType(type);
        if (!revenueTypeGroups.has(normalized)) {
          revenueTypeGroups.set(normalized, []);
        }
        revenueTypeGroups.get(normalized)!.push(type);
      });
      
      const revenueAcctClasses = [...new Set(revenueData.map(entry => entry.AcctClass))].filter(Boolean);
      
      revenueAcctClasses.forEach(accountClass => {
        csvLines.push(`"${accountClass.toUpperCase()}",,,,,`);
        csvLines.push(',,,,,');
        
        const classData = revenueData.filter(entry => entry.AcctClass === accountClass);
        const classTypes = [...new Set(classData.map(e => e.AcctType))];
        
        classTypes.forEach(acctType => {
          let normalizedType = '';
          for (const [normType, origTypes] of revenueTypeGroups.entries()) {
            if (origTypes.includes(acctType)) {
              normalizedType = normType;
              break;
            }
          }
          
          if (normalizedType) {
            const originalTypes = revenueTypeGroups.get(normalizedType) || [];
            const typeData = revenueData.filter(entry => originalTypes.includes(entry.AcctType));
            
            if (typeData.length > 0) {
              csvLines.push(`"${normalizedType}",,,,,`);
              
              const uniqueAccounts = Array.from(
                new Map(typeData.map(entry => [entry.AcctName, entry])).values()
              ).sort((a, b) => (a.AcctId || '').localeCompare(b.AcctId || ''));
              
              const typeTotals = [0, 0, 0];
              
              uniqueAccounts.forEach(account => {
                const accountData = typeData.filter(entry => entry.AcctName === account.AcctName);
                
                const currentMonth = accountData
                  .filter(d => d.Year === selectedYear && d.Period === endingMonth)
                  .reduce((acc, entry) => acc + (-entry.Amount), 0);
                
                const ytdCurrent = accountData
                  .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
                  .reduce((acc, entry) => acc + (-entry.Amount), 0);
                
                const ytdPrior = accountData
                  .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
                  .reduce((acc, entry) => acc + (-entry.Amount), 0);
                
                typeTotals[0] += currentMonth;
                typeTotals[1] += ytdCurrent;
                typeTotals[2] += ytdPrior;
                
                if (currentMonth !== 0 || ytdCurrent !== 0 || ytdPrior !== 0) {
                  const pctCurrentMonth = calculatePercentSales(currentMonth, 0);
                  const pctYtdCurrent = calculatePercentSales(ytdCurrent, 1);
                  csvLines.push(`"  ${account.AcctName}",${currentMonth === 0 ? 0 : currentMonth},${pctCurrentMonth},${ytdCurrent === 0 ? 0 : ytdCurrent},${pctYtdCurrent},${ytdPrior === 0 ? 0 : ytdPrior}`);
                }
              });
              
              totals[normalizedType] = typeTotals;
              const pctTotalCurrent = calculatePercentSales(typeTotals[0], 0);
              const pctTotalYtd = calculatePercentSales(typeTotals[1], 1);
              csvLines.push(`"Total ${normalizedType}",${typeTotals[0] === 0 ? 0 : typeTotals[0]},${pctTotalCurrent},${typeTotals[1] === 0 ? 0 : typeTotals[1]},${pctTotalYtd},${typeTotals[2] === 0 ? 0 : typeTotals[2]}`);
              csvLines.push(',,,,,');
            }
          }
        });
      });
    }
    
    // Calculate total revenue
    const totalRevenue = Object.keys(totals)
      .filter(key => revenueData.some(e => normalizeAccountType(e.AcctType) === key))
      .reduce((acc, key) => acc.map((v, i) => v + totals[key][i]), [0, 0, 0]);
    
    // Process COGS by account type
    if (cogsData.length > 0) {
      const cogsTypes = [...new Set(cogsData.map(row => row.AcctType))].filter(Boolean);
      const cogsTypeGroups = new Map<string, string[]>();
      
      cogsTypes.forEach(type => {
        const normalized = normalizeAccountType(type);
        if (!cogsTypeGroups.has(normalized)) {
          cogsTypeGroups.set(normalized, []);
        }
        cogsTypeGroups.get(normalized)!.push(type);
      });
      
      const cogsAcctClasses = [...new Set(cogsData.map(entry => entry.AcctClass))].filter(Boolean);
      
      cogsAcctClasses.forEach(accountClass => {
        csvLines.push(`"${accountClass.toUpperCase()}",,,,,`);
        csvLines.push(',,,,,');
        
        const classData = cogsData.filter(entry => entry.AcctClass === accountClass);
        const classTypes = [...new Set(classData.map(e => e.AcctType))];
        
        classTypes.forEach(acctType => {
          let normalizedType = '';
          for (const [normType, origTypes] of cogsTypeGroups.entries()) {
            if (origTypes.includes(acctType)) {
              normalizedType = normType;
              break;
            }
          }
          
          if (normalizedType) {
            const originalTypes = cogsTypeGroups.get(normalizedType) || [];
            const typeData = cogsData.filter(entry => originalTypes.includes(entry.AcctType));
            
            if (typeData.length > 0) {
              csvLines.push(`"${normalizedType}",,,,,`);
              
              const uniqueAccounts = Array.from(
                new Map(typeData.map(entry => [entry.AcctName, entry])).values()
              ).sort((a, b) => (a.AcctId || '').localeCompare(b.AcctId || ''));
              
              const typeTotals = [0, 0, 0];
              
              uniqueAccounts.forEach(account => {
                const accountData = typeData.filter(entry => entry.AcctName === account.AcctName);
                
                const currentMonth = accountData
                  .filter(d => d.Year === selectedYear && d.Period === endingMonth)
                  .reduce((acc, entry) => acc + entry.Amount, 0);
                
                const ytdCurrent = accountData
                  .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
                  .reduce((acc, entry) => acc + entry.Amount, 0);
                
                const ytdPrior = accountData
                  .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
                  .reduce((acc, entry) => acc + entry.Amount, 0);
                
                typeTotals[0] += currentMonth;
                typeTotals[1] += ytdCurrent;
                typeTotals[2] += ytdPrior;
                
                if (currentMonth !== 0 || ytdCurrent !== 0 || ytdPrior !== 0) {
                  const pctCurrentMonth = calculatePercentSales(currentMonth, 0);
                  const pctYtdCurrent = calculatePercentSales(ytdCurrent, 1);
                  csvLines.push(`"  ${account.AcctName}",${currentMonth === 0 ? 0 : currentMonth},${pctCurrentMonth},${ytdCurrent === 0 ? 0 : ytdCurrent},${pctYtdCurrent},${ytdPrior === 0 ? 0 : ytdPrior}`);
                }
              });
              
              totals[normalizedType] = typeTotals;
              const pctTotalCurrent = calculatePercentSales(typeTotals[0], 0);
              const pctTotalYtd = calculatePercentSales(typeTotals[1], 1);
              csvLines.push(`"Total ${normalizedType}",${typeTotals[0] === 0 ? 0 : typeTotals[0]},${pctTotalCurrent},${typeTotals[1] === 0 ? 0 : typeTotals[1]},${pctTotalYtd},${typeTotals[2] === 0 ? 0 : typeTotals[2]}`);
              csvLines.push(',,,,,');
            }
          }
        });
      });
    }
    
    // Calculate total COGS
    const totalCOGS = Object.keys(totals)
      .filter(key => cogsData.some(e => normalizeAccountType(e.AcctType) === key))
      .reduce((acc, key) => acc.map((v, i) => v + totals[key][i]), [0, 0, 0]);
    
    // Calculate and display Gross Margin
    const grossMargin = totalRevenue.map((r, i) => r - totalCOGS[i]);
    const pctGrossMarginCurrent = calculatePercentSales(grossMargin[0], 0);
    const pctGrossMarginYtd = calculatePercentSales(grossMargin[1], 1);
    csvLines.push(`"GROSS MARGIN",${grossMargin[0] === 0 ? 0 : grossMargin[0]},${pctGrossMarginCurrent},${grossMargin[1] === 0 ? 0 : grossMargin[1]},${pctGrossMarginYtd},${grossMargin[2] === 0 ? 0 : grossMargin[2]}`);
    csvLines.push(',,,,,');
    
    // Process Expenses by type
    if (expenseData.length > 0) {
      const expenseTypes = [...new Set(expenseData.map(row => row.AcctType))].filter(Boolean);
      const expenseTypeGroups = new Map<string, string[]>();
      
      expenseTypes.forEach(type => {
        const normalized = normalizeAccountType(type);
        if (!expenseTypeGroups.has(normalized)) {
          expenseTypeGroups.set(normalized, []);
        }
        expenseTypeGroups.get(normalized)!.push(type);
      });
      
      csvLines.push(`"EXPENSES",,,,,`);
      csvLines.push(',,,,,');
      
      const normalizedExpenseTypes = Array.from(expenseTypeGroups.keys()).sort();
      
      normalizedExpenseTypes.forEach(normalizedType => {
        const originalTypes = expenseTypeGroups.get(normalizedType) || [];
        const typeData = expenseData.filter(entry => originalTypes.includes(entry.AcctType));
        
        if (typeData.length > 0) {
          csvLines.push(`"${normalizedType}",,,,,`);
          
          const uniqueAccounts = Array.from(
            new Map(typeData.map(entry => [entry.AcctName, entry])).values()
          ).sort((a, b) => (a.AcctId || '').localeCompare(b.AcctId || ''));
          
          const typeTotals = [0, 0, 0];
          
          uniqueAccounts.forEach(account => {
            const accountData = typeData.filter(entry => entry.AcctName === account.AcctName);
            
            const currentMonth = accountData
              .filter(d => d.Year === selectedYear && d.Period === endingMonth)
              .reduce((acc, entry) => acc + entry.Amount, 0);
            
            const ytdCurrent = accountData
              .filter(d => d.Year === selectedYear && d.Period >= 1 && d.Period <= endingMonth)
              .reduce((acc, entry) => acc + entry.Amount, 0);
            
            const ytdPrior = accountData
              .filter(d => d.Year === selectedYear - 1 && d.Period >= 1 && d.Period <= endingMonth)
              .reduce((acc, entry) => acc + entry.Amount, 0);
            
            typeTotals[0] += currentMonth;
            typeTotals[1] += ytdCurrent;
            typeTotals[2] += ytdPrior;
            
            if (currentMonth !== 0 || ytdCurrent !== 0 || ytdPrior !== 0) {
              const pctCurrentMonth = calculatePercentSales(currentMonth, 0);
              const pctYtdCurrent = calculatePercentSales(ytdCurrent, 1);
              csvLines.push(`"  ${account.AcctName}",${currentMonth === 0 ? 0 : currentMonth},${pctCurrentMonth},${ytdCurrent === 0 ? 0 : ytdCurrent},${pctYtdCurrent},${ytdPrior === 0 ? 0 : ytdPrior}`);
            }
          });
          
          totals[normalizedType] = typeTotals;
          const pctTotalCurrent = calculatePercentSales(typeTotals[0], 0);
          const pctTotalYtd = calculatePercentSales(typeTotals[1], 1);
          csvLines.push(`"Total ${normalizedType}",${typeTotals[0] === 0 ? 0 : typeTotals[0]},${pctTotalCurrent},${typeTotals[1] === 0 ? 0 : typeTotals[1]},${pctTotalYtd},${typeTotals[2] === 0 ? 0 : typeTotals[2]}`);
          csvLines.push(',,,,,');
        }
      });
    }
    
    // Calculate Total Operating Expenses
    const totalExpenses = Object.keys(totals)
      .filter(key => expenseData.some(e => normalizeAccountType(e.AcctType) === key))
      .reduce((acc, key) => acc.map((v, i) => v + totals[key][i]), [0, 0, 0]);
    
    const pctTotalExpensesCurrent = calculatePercentSales(totalExpenses[0], 0);
    const pctTotalExpensesYtd = calculatePercentSales(totalExpenses[1], 1);
    csvLines.push(`"TOTAL OPERATING EXPENSES",${totalExpenses[0] === 0 ? 0 : totalExpenses[0]},${pctTotalExpensesCurrent},${totalExpenses[1] === 0 ? 0 : totalExpenses[1]},${pctTotalExpensesYtd},${totalExpenses[2] === 0 ? 0 : totalExpenses[2]}`);
    csvLines.push(',,,,,');
    
    // Calculate Income from Operations
    const operatingIncome = grossMargin.map((gm, i) => gm - totalExpenses[i]);
    const pctOperatingIncomeCurrent = calculatePercentSales(operatingIncome[0], 0);
    const pctOperatingIncomeYtd = calculatePercentSales(operatingIncome[1], 1);
    csvLines.push(`"INCOME FROM OPERATIONS",${operatingIncome[0] === 0 ? 0 : operatingIncome[0]},${pctOperatingIncomeCurrent},${operatingIncome[1] === 0 ? 0 : operatingIncome[1]},${pctOperatingIncomeYtd},${operatingIncome[2] === 0 ? 0 : operatingIncome[2]}`);
    csvLines.push(',,,,,');
    
    // Process Other Income
    const otherIncome = [0, 0, 0];
    otherIncomeData.forEach(entry => {
      const amount = -entry.Amount;
      if (entry.Year === selectedYear && entry.Period === endingMonth) {
        otherIncome[0] += amount;
      }
      if (entry.Year === selectedYear && entry.Period >= 1 && entry.Period <= endingMonth) {
        otherIncome[1] += amount;
      }
      if (entry.Year === selectedYear - 1 && entry.Period >= 1 && entry.Period <= endingMonth) {
        otherIncome[2] += amount;
      }
    });
    
    if (otherIncome[0] !== 0 || otherIncome[1] !== 0 || otherIncome[2] !== 0) {
      csvLines.push(`"OTHER INCOME",,,,,`);
      csvLines.push(`"Other Income",${otherIncome[0] === 0 ? 0 : otherIncome[0]},,${otherIncome[1] === 0 ? 0 : otherIncome[1]},,${otherIncome[2] === 0 ? 0 : otherIncome[2]}`);
      csvLines.push(',,,,,');
    }
    
    // Income Before Tax
    const incomeBeforeTax = operatingIncome.map((oi, i) => oi + otherIncome[i]);
    csvLines.push(`"INCOME BEFORE TAX",${incomeBeforeTax[0] === 0 ? 0 : incomeBeforeTax[0]},,${incomeBeforeTax[1] === 0 ? 0 : incomeBeforeTax[1]},,${incomeBeforeTax[2] === 0 ? 0 : incomeBeforeTax[2]}`);
    csvLines.push(',,,,,');
    
    // Income Tax
    const incomeTax = [0, 0, 0];
    incomeTaxData.forEach(entry => {
      const amount = entry.Amount;
      if (entry.Year === selectedYear && entry.Period === endingMonth) {
        incomeTax[0] += amount;
      }
      if (entry.Year === selectedYear && entry.Period >= 1 && entry.Period <= endingMonth) {
        incomeTax[1] += amount;
      }
      if (entry.Year === selectedYear - 1 && entry.Period >= 1 && entry.Period <= endingMonth) {
        incomeTax[2] += amount;
      }
    });
    
    if (incomeTax[0] !== 0 || incomeTax[1] !== 0 || incomeTax[2] !== 0) {
      csvLines.push(`"INCOME TAX",${incomeTax[0] === 0 ? 0 : incomeTax[0]},,${incomeTax[1] === 0 ? 0 : incomeTax[1]},,${incomeTax[2] === 0 ? 0 : incomeTax[2]}`);
      csvLines.push(',,,,,');
    }
    
    // Net Income
    const netIncome = incomeBeforeTax.map((ibt, i) => ibt - incomeTax[i]);
    const pctNetIncomeCurrent = calculatePercentSales(netIncome[0], 0);
    const pctNetIncomeYtd = calculatePercentSales(netIncome[1], 1);
    csvLines.push(`"NET INCOME",${netIncome[0] === 0 ? 0 : netIncome[0]},${pctNetIncomeCurrent},${netIncome[1] === 0 ? 0 : netIncome[1]},${pctNetIncomeYtd},${netIncome[2] === 0 ? 0 : netIncome[2]}`);
    
    return csvLines;
  }

  /**
   * Process Cost Center P&L for consolidated PAS (PCH + CHA)
   */
  private processConsolidatedCostCenter(selectedYear: number, endingMonth: number): CompanyData2 {
    // Filter data for PCH and CHA
    const consolidatedData = this.glData.filter(entry => 
      entry.Entity === 'PCH' || entry.Entity === 'CHA'
    );
    
    // Filter for P&L accounts only
    const plData = consolidatedData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      const acctType = (entry.AcctType || '').toLowerCase();
      return (
        acctClass === 'sales' || 
        acctClass.includes('expense') || 
        acctClass === 'expenses' ||
        acctClass === 'expensses' ||
        acctClass === 'cost of goods sold' ||
        acctClass === 'cogs' ||
        acctClass === 'income' ||
        acctClass === 'other income' ||
        acctClass === 'taxes' ||
        acctType.includes('cost of goods sold') ||
        acctType.includes('cogs')
      );
    });
    
    // Extract cost centers (last 4 digits of account ID)
    const costCenters = new Set<string>();
    plData.forEach(entry => {
      const acctId = (entry.AcctId || '').trim();
      if (acctId.length >= 4) {
        const costCenter = acctId.slice(-4);
        costCenters.add(costCenter);
      }
    });
    
    // Sort cost centers for consistent ordering
    const sortedCostCenters = Array.from(costCenters).sort();
    
    // Generate CSV header
    const monthName = this.getMonthName(endingMonth);
    const headers = ['ACCOUNT', `${monthName} ${selectedYear}`, '% Sales', `YTD ${selectedYear}`, '% Sales', `YTD ${selectedYear - 1}`];
    const csvLines: string[] = [headers.map(h => `"${h}"`).join(',')];
    
    // Process each cost center
    sortedCostCenters.forEach((costCenter, index) => {
      // Add separator between cost centers (except before first)
      if (index > 0) {
        csvLines.push(',,,,,');
        csvLines.push(',,,,,');
      }
      
      // Filter data for this cost center
      const costCenterData = plData.filter(entry => {
        const acctId = (entry.AcctId || '').trim();
        return acctId.slice(-4) === costCenter;
      });
      
      // Generate P&L for this cost center
      const costCenterCsv = this.generateCostCenterPL(
        costCenter, 
        costCenterData, 
        selectedYear, 
        endingMonth
      );
      
      csvLines.push(...costCenterCsv);
    });
    
    return {
      title: `PAS - Cost Center P&L - ${getMonthName(endingMonth)} ${selectedYear}`,
      csv: csvLines.join('\n')
    };
  }

  /**
   * Generate 12-month trailing period
   */
  private generate12MonthPeriod(selectedYear: number, endingMonth: number): Array<{year: number, period: number, key: string}> {
    const periods: Array<{year: number, period: number, key: string}> = [];
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    for (let i = 11; i >= 0; i--) {
      const targetMonth = endingMonth - i;
      let year = selectedYear;
      let month = targetMonth;
      
      if (targetMonth <= 0) {
        year = selectedYear - 1;
        month = targetMonth + 12;
      }
      
      const shortYear = year.toString().slice(-2);
      const key = `${monthNames[month - 1]}-${shortYear}`;
      periods.push({ year, period: month, key });
    }
    
    return periods;
  }

  /**
   * Get month name from month number
   */
  private getMonthName(month: number): string {
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
                       'July', 'August', 'September', 'October', 'November', 'December'];
    return monthNames[month - 1] || '';
  }

  /**
   * Process Base Account P&L statements
   * Groups accounts by first 5 digits (base account number) instead of full 9-digit account ID
   * Allows filtering by cost center (last 4 digits)
   * Returns both processed data and available cost centers
   */
  processBaseAccountFinancialStatements(
    selectedYear: number, 
    endingMonth: number,
    costCenterFilter: string = 'All',
    summaryMode: boolean = false
  ): { data: Record<string, CompanyData2>; costCenters: string[] } {
    const companies = ['PCH', 'CHA', 'CLE', 'TRA'];
    const data: Record<string, CompanyData2> = {};
    
    // First, extract all available cost centers from all companies
    const allCostCenters = new Set<string>();
    this.glData.forEach(entry => {
      const acctId = (entry.AcctId || '').trim();
      if (acctId.length >= 4) {
        allCostCenters.add(acctId.slice(-4));
      }
    });
    const sortedCostCenters = Array.from(allCostCenters).sort();

    // Process each company
    companies.forEach(entity => {
      data[entity] = this.processBaseAccountByCompany(entity, selectedYear, endingMonth, costCenterFilter, summaryMode);
    });

    // Create consolidated PAS data (PCH + CHA)
    data['PAS'] = this.processConsolidatedBaseAccount(selectedYear, endingMonth, costCenterFilter, summaryMode);

    return { data, costCenters: sortedCostCenters };
  }

  /**
   * Process Base Account P&L for a single company
   */
  private processBaseAccountByCompany(
    entity: string, 
    selectedYear: number, 
    endingMonth: number,
    costCenterFilter: string,
    summaryMode: boolean = false
  ): CompanyData2 {
    // Filter data for this company
    let companyData = this.glData.filter(entry => entry.Entity === entity);
    
    // Filter for P&L accounts only
    let plData = companyData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      const acctType = (entry.AcctType || '').toLowerCase();
      return (
        acctClass === 'sales' || 
        acctClass.includes('expense') || 
        acctClass === 'expenses' ||
        acctClass === 'expensses' ||
        acctClass === 'cost of goods sold' ||
        acctClass === 'cogs' ||
        acctClass === 'income' ||
        acctClass === 'other income' ||
        acctClass === 'taxes' ||
        acctType.includes('cost of goods sold') ||
        acctType.includes('cogs')
      );
    });
    
    // Apply cost center filter if not "All"
    if (costCenterFilter !== 'All') {
      plData = plData.filter(entry => {
        const acctId = (entry.AcctId || '').trim();
        return acctId.slice(-4) === costCenterFilter;
      });
    }
    
    // Generate CSV using base account grouping
    const csvLines = this.generateBaseAccountPL(plData, selectedYear, endingMonth, summaryMode);
    
    const reportName = summaryMode ? 'Base Account P&L Summary' : 'Base Account P&L';
    const title = costCenterFilter === 'All' 
      ? `${entity} - ${reportName} - ${getMonthName(endingMonth)} ${selectedYear}`
      : `${entity} - ${reportName} (CC: ${costCenterFilter}) - ${getMonthName(endingMonth)} ${selectedYear}`;
    
    return {
      title,
      csv: csvLines.join('\n')
    };
  }

  /**
   * Process Base Account P&L for consolidated PAS (PCH + CHA)
   */
  private processConsolidatedBaseAccount(
    selectedYear: number, 
    endingMonth: number,
    costCenterFilter: string,
    summaryMode: boolean = false
  ): CompanyData2 {
    // Filter data for PCH and CHA
    let consolidatedData = this.glData.filter(entry => 
      entry.Entity === 'PCH' || entry.Entity === 'CHA'
    );
    
    // Filter for P&L accounts only
    let plData = consolidatedData.filter(entry => {
      const acctClass = (entry.AcctClass || '').toLowerCase();
      const acctType = (entry.AcctType || '').toLowerCase();
      return (
        acctClass === 'sales' || 
        acctClass.includes('expense') || 
        acctClass === 'expenses' ||
        acctClass === 'expensses' ||
        acctClass === 'cost of goods sold' ||
        acctClass === 'cogs' ||
        acctClass === 'income' ||
        acctClass === 'other income' ||
        acctClass === 'taxes' ||
        acctType.includes('cost of goods sold') ||
        acctType.includes('cogs')
      );
    });
    
    // Apply cost center filter if not "All"
    if (costCenterFilter !== 'All') {
      plData = plData.filter(entry => {
        const acctId = (entry.AcctId || '').trim();
        return acctId.slice(-4) === costCenterFilter;
      });
    }
    
    // Generate CSV using base account grouping
    const csvLines = this.generateBaseAccountPL(plData, selectedYear, endingMonth, summaryMode);
    
    const reportName = summaryMode ? 'Base Account P&L Summary' : 'Base Account P&L';
    const title = costCenterFilter === 'All' 
      ? `PAS - ${reportName} - ${getMonthName(endingMonth)} ${selectedYear}`
      : `PAS - ${reportName} (CC: ${costCenterFilter}) - ${getMonthName(endingMonth)} ${selectedYear}`;
    
    return {
      title,
      csv: csvLines.join('\n')
    };
  }

  /**
   * Generate Base Account P&L CSV using P-Mapping structure
   * Accounts are mapped to P-lines for flexible report structure
   * Unmapped accounts are displayed in a separate section
   */
  private generateBaseAccountPL(
    plData: GLJournalEntry2[],
    selectedYear: number,
    endingMonth: number,
    summaryMode: boolean = false
  ): string[] {
    // P-mapping configuration imported at top of file
    
    const csvLines: string[] = [];
    
    // Generate 12-month trailing periods (like P&L Detail TTM)
    const periods = this.generate12MonthPeriod(selectedYear, endingMonth);
    
    // Headers: Account ID, Account, 12 months, YTD current, YTD prior
    const monthHeaders = periods.map(p => {
      const monthShort = this.getMonthName(p.period).substring(0, 3);
      const yearShort = String(p.year).substring(2);
      return `${monthShort}-${yearShort}`;
    });
    const headers = ['Account ID', 'Account', ...monthHeaders, `YTD ${selectedYear}`, `YTD ${selectedYear - 1}`];
    csvLines.push(headers.map(h => `"${h}"`).join(','));
    
    // Group data by base account (first 5 digits)
    const baseAccountMap = new Map<string, {
      baseAcctId: string;
      acctName: string;
      acctClass: string;
      acctType: string;
      acctTypeId: number;
      entries: GLJournalEntry2[];
    }>();
    
    plData.forEach(entry => {
      const acctId = (entry.AcctId || '').trim();
      const baseAcctId = acctId.length >= 5 ? acctId.substring(0, 5) : acctId;
      
      if (!baseAccountMap.has(baseAcctId)) {
        baseAccountMap.set(baseAcctId, {
          baseAcctId,
          acctName: entry.AcctName || `Account ${baseAcctId}`,
          acctClass: entry.AcctClass,
          acctType: entry.AcctType,
          acctTypeId: entry.AcctTypeId || 999999,
          entries: []
        });
      }
      
      baseAccountMap.get(baseAcctId)!.entries.push(entry);
    });
    
    // Row type markers for styling in FinancialTable2
    // Detail mode: [HEADER] = section header, [SUBTOTAL] = P-line subtotal, [TOTAL] = major total, [MARGIN] = key margin, [PCT] = percentage
    // Summary mode: [SUM_HEADER] = demoted section header, [SUM_SUBTOTAL] = demoted P-line subtotal, [SUM_TOTAL] = demoted total
    
    // Helper to format a 14-column row with optional row type marker
    // In summary mode, demote the row type markers
    const formatRow = (label: string, values: number[], acctId: string = '', rowType: string = ''): string => {
      const valuesStr = values.map(v => v === 0 ? 0 : v).join(',');
      // In summary mode, convert row types to demoted versions
      let effectiveRowType = rowType;
      if (summaryMode) {
        if (rowType === '[HEADER]') effectiveRowType = '[SUM_HEADER]';
        else if (rowType === '[SUBTOTAL]') effectiveRowType = '[SUM_SUBTOTAL]';
        else if (rowType === '[TOTAL]') effectiveRowType = '[SUM_TOTAL]';
        // MARGIN and PCT remain the same
      }
      const markedId = effectiveRowType ? `${effectiveRowType}${acctId}` : acctId;
      return `"${markedId}","${label}",${valuesStr}`;
    };
    
    // Helper to format a percentage row
    const formatPercentRow = (label: string, values: number[]): string => {
      const valuesStr = values.map(v => {
        if (!isFinite(v) || isNaN(v)) return '0%';
        return `${(v * 100).toFixed(1)}%`;
      }).join(',');
      return `"[PCT]","${label}",${valuesStr}`;
    };
    
    // Empty row helper (14 columns)
    const emptyRow = ','.repeat(15);
    
    // Calculate account totals for 14 columns (12 months + 2 YTD)
    const calculateAccountTotals = (baseAcctId: string, isCredit: boolean): number[] => {
      const totals: number[] = new Array(14).fill(0);
      const account = baseAccountMap.get(baseAcctId);
      if (!account) return totals;
      
      account.entries.forEach(entry => {
        const amount = isCredit ? -entry.Amount : entry.Amount;
        
        // 12 monthly columns
        periods.forEach((p, idx) => {
          if (entry.Year === p.year && entry.Period === p.period) {
            totals[idx] += amount;
          }
        });
        
        // YTD current year
        if (entry.Year === selectedYear && entry.Period >= 1 && entry.Period <= endingMonth) {
          totals[12] += amount;
        }
        // YTD prior year
        if (entry.Year === selectedYear - 1 && entry.Period >= 1 && entry.Period <= endingMonth) {
          totals[13] += amount;
        }
      });
      return totals;
    };
    
    // Build set of mapped account IDs
    const mappedAccountIds = getMappedAccountIds() as Set<string>;
    
    // Track P-line values for formula calculations
    const pLineValues = new Map<string, number[]>();
    
    // Track which accounts have been processed
    const processedAccountIds = new Set<string>();
    
    // Process each section in order
    sectionOrder.forEach((section: string) => {
      const sectionPLines = pLineMapping.filter((p: any) => p.section === section);
      if (sectionPLines.length === 0) return;
      
      // Add section header if defined (with [HEADER] or [SUM_HEADER] marker depending on mode)
      const sectionHeader = sectionHeaders[section];
      if (sectionHeader) {
        const headerMarker = summaryMode ? '[SUM_HEADER]' : '[HEADER]';
        csvLines.push(`"${headerMarker}","${sectionHeader}"${','.repeat(14)}`);
      }
      
      // Process each P-line in section
      sectionPLines.forEach((pLine: any) => {
        if (pLine.type === 'subtotal') {
          // Subtotal: sum accounts and display them
          const pLineTotals: number[] = new Array(14).fill(0);
          const isCredit = pLine.isCredit ?? false;
          
          // Determine which accounts to process:
          // Hybrid mode: combine override accounts + natural grouping by typeId
          let accountsToProcess: string[] = [];
          
          // First, add any explicit override accounts
          if (pLine.accountIds && pLine.accountIds.length > 0) {
            accountsToProcess = [...pLine.accountIds];
          }
          
          // Then, add accounts matching typeId (natural grouping)
          if (pLine.typeId) {
            baseAccountMap.forEach((account, acctId) => {
              if (account.acctTypeId === pLine.typeId && 
                  !processedAccountIds.has(acctId) &&
                  !accountsToProcess.includes(acctId)) {  // Avoid duplicates
                accountsToProcess.push(acctId);
              }
            });
          }
          
          // Sort for consistent display
          accountsToProcess.sort();
          
          // Process each account mapped to this P-line
          accountsToProcess.forEach((acctId: string) => {
            const account = baseAccountMap.get(acctId);
            if (account) {
              const acctTotals = calculateAccountTotals(acctId, isCredit);
              const hasNonZero = acctTotals.some((v: number) => v !== 0);
              
              // In summary mode, skip individual account detail rows
              if (hasNonZero && !summaryMode) {
                // Add account detail row (only in detail mode)
                csvLines.push(formatRow(`    ${account.acctName}`, acctTotals, acctId));
              }
              
              // Add to P-line total
              acctTotals.forEach((v, i) => pLineTotals[i] += v);
              processedAccountIds.add(acctId);
            }
          });
          
          // Get the type description from an account matching the P-line's typeId
          let displayLabel = pLine.label; // Default to config label
          if (pLine.typeId) {
            // Find an account with matching acctTypeId from processed accounts
            for (const acctId of accountsToProcess) {
              const account = baseAccountMap.get(acctId);
              if (account && account.acctTypeId === pLine.typeId && account.acctType) {
                displayLabel = account.acctType;
                break;
              }
            }
          }
          
          // Add P-line subtotal row with [SUBTOTAL] marker
          csvLines.push(formatRow(`  ${displayLabel}`, pLineTotals, pLine.code, '[SUBTOTAL]'));
          pLineValues.set(pLine.code, pLineTotals);
          
        } else if (pLine.type === 'calculated' && pLine.formula) {
          // Calculated: evaluate formula using P-line values
          // Use [MARGIN] for margin lines, [TOTAL] for total lines
          const result = this.evaluatePLineFormula(pLine.formula, pLineValues);
          const rowType = pLine.isMargin ? '[MARGIN]' : (pLine.isTotal ? '[TOTAL]' : '');
          csvLines.push(formatRow(pLine.label, result, pLine.code, rowType));
          pLineValues.set(pLine.code, result);
          
        } else if (pLine.type === 'percentage' && pLine.formula) {
          // Percentage: evaluate formula and format as %
          const result = this.evaluatePLineFormula(pLine.formula, pLineValues);
          csvLines.push(formatPercentRow(pLine.label, result));
          pLineValues.set(pLine.code, result);
        }
      });
      
      // Add empty row after section (except for margin sections)
      if (sectionHeader) {
        csvLines.push(emptyRow);
      }
    });
    
    // Add UNMAPPED ACCOUNTS section (skip in summary mode)
    if (!summaryMode) {
      const allBaseAcctIds = Array.from(baseAccountMap.keys());
      const unmappedAccountIds = allBaseAcctIds.filter(id => !processedAccountIds.has(id));
      
      if (unmappedAccountIds.length > 0) {
        csvLines.push(emptyRow);
        csvLines.push(`"[HEADER]","UNMAPPED ACCOUNTS"${','.repeat(14)}`);
        
        // Group unmapped by AcctClass for organization
        const unmappedByClass = new Map<string, typeof unmappedAccountIds>();
        unmappedAccountIds.forEach(acctId => {
          const account = baseAccountMap.get(acctId);
          if (account) {
            const acctClass = account.acctClass || 'Other';
            if (!unmappedByClass.has(acctClass)) {
              unmappedByClass.set(acctClass, []);
            }
            unmappedByClass.get(acctClass)!.push(acctId);
          }
        });
        
        unmappedByClass.forEach((acctIds, acctClass) => {
          csvLines.push(`,"  ${acctClass}"${','.repeat(13)}`);
          
          acctIds.sort().forEach(acctId => {
            const account = baseAccountMap.get(acctId);
            if (account) {
              // Determine if credit based on class
              const isCredit = account.acctClass.toLowerCase() === 'sales' || 
                              account.acctClass.toLowerCase() === 'income' ||
                              account.acctClass.toLowerCase() === 'other income';
              const totals = calculateAccountTotals(acctId, isCredit);
              const hasNonZero = totals.some(v => v !== 0);
              
              if (hasNonZero) {
                csvLines.push(formatRow(`    ${account.acctName} [typeId:${account.acctTypeId}]`, totals, acctId));
              }
            }
          });
        });
      }
    }
    
    return csvLines;
  }
  
  /**
   * Evaluate a P-line formula like "P5 - P9" or "-P2"
   */
  private evaluatePLineFormula(formula: string, pLineValues: Map<string, number[]>): number[] {
    const result: number[] = new Array(14).fill(0);
    
    // Parse formula: supports +, -, *, / operations
    // Examples: "P5 - P9", "-P2", "P10 / P5", "P10 - P12 - P13 - P14"
    const tokens = formula.match(/[+-]?\s*[A-Z0-9_]+|\+|-|\*|\//g) || [];
    
    let currentOp = '+';
    tokens.forEach(token => {
      token = token.trim();
      if (token === '+' || token === '-' || token === '*' || token === '/') {
        currentOp = token;
      } else {
        // Extract P-code (handle negative prefix like "-P2")
        let negate = false;
        let pCode = token;
        if (token.startsWith('-')) {
          negate = true;
          pCode = token.substring(1).trim();
        } else if (token.startsWith('+')) {
          pCode = token.substring(1).trim();
        }
        
        const values = pLineValues.get(pCode) || new Array(14).fill(0);
        
        for (let i = 0; i < 14; i++) {
          let val = values[i];
          if (negate) val = -val;
          
          switch (currentOp) {
            case '+': result[i] += val; break;
            case '-': result[i] -= val; break;
            case '*': result[i] *= val; break;
            case '/': result[i] = val !== 0 ? result[i] / val : 0; break;
          }
        }
        
        // Reset op to + after processing a value (for multi-term formulas)
        if (!negate && currentOp !== '/') currentOp = '+';
      }
    });
    
    return result;
  }

  /**
   * Process a section of base accounts for TTM format, grouped by AcctType (like P&L Detail TTM)
   * Each AcctType gets a header row, followed by base accounts sorted by ID
   */
  private processBaseAccountSectionByTypeTTM(
    accounts: Array<{
      baseAcctId: string;
      acctName: string;
      acctClass: string;
      acctType: string;
      acctTypeId: number;
      entries: GLJournalEntry2[];
    }>,
    periods: Array<{ year: number; period: number; key: string }>,
    selectedYear: number,
    endingMonth: number,
    isRevenue: boolean,
    csvLines: string[]
  ): number[] {
    const sectionTotals = new Array(14).fill(0); // 12 months + 2 YTD
    
    // Group accounts by AcctType
    const acctTypeGroups = new Map<string, typeof accounts>();
    accounts.forEach(account => {
      const acctType = account.acctType || 'Other';
      if (!acctTypeGroups.has(acctType)) {
        acctTypeGroups.set(acctType, []);
      }
      acctTypeGroups.get(acctType)!.push(account);
    });
    
    // Sort AcctTypes by minimum AcctTypeId
    const sortedAcctTypes = Array.from(acctTypeGroups.keys()).sort((a, b) => {
      const aAccounts = acctTypeGroups.get(a) || [];
      const bAccounts = acctTypeGroups.get(b) || [];
      const aMinId = Math.min(...aAccounts.map(acc => acc.acctTypeId));
      const bMinId = Math.min(...bAccounts.map(acc => acc.acctTypeId));
      return aMinId - bMinId;
    });
    
    // Process each AcctType group
    sortedAcctTypes.forEach(acctType => {
      const typeAccounts = acctTypeGroups.get(acctType) || [];
      if (typeAccounts.length === 0) return;
      
      // Add AcctType header
      csvLines.push(`,"  ${acctType}"${','.repeat(13)}`);
      
      const typeTotals = new Array(14).fill(0);
      
      // Sort accounts within type by base account ID
      const sortedTypeAccounts = [...typeAccounts].sort((a, b) => 
        a.baseAcctId.localeCompare(b.baseAcctId)
      );
      
      sortedTypeAccounts.forEach(account => {
        const entries = account.entries;
        const values = new Array(14).fill(0);
        
        entries.forEach(entry => {
          const amount = isRevenue ? -entry.Amount : entry.Amount;
          
          // 12 monthly columns
          periods.forEach((p, idx) => {
            if (entry.Year === p.year && entry.Period === p.period) {
              values[idx] += amount;
            }
          });
          
          // YTD current year
          if (entry.Year === selectedYear && entry.Period >= 1 && entry.Period <= endingMonth) {
            values[12] += amount;
          }
          // YTD prior year
          if (entry.Year === selectedYear - 1 && entry.Period >= 1 && entry.Period <= endingMonth) {
            values[13] += amount;
          }
        });
        
        // Add to type totals
        values.forEach((v, i) => typeTotals[i] += v);
        
        // Only add rows with non-zero values
        const hasNonZero = values.some(v => v !== 0);
        if (hasNonZero) {
          const valuesStr = values.map(v => v === 0 ? 0 : v).join(',');
          csvLines.push(`"${account.baseAcctId}","    ${account.acctName}",${valuesStr}`);
        }
      });
      
      // Add type total row
      csvLines.push(`,"  Total ${acctType}",${typeTotals.map(v => v === 0 ? 0 : v).join(',')}`);
      
      // Add to section totals
      typeTotals.forEach((v, i) => sectionTotals[i] += v);
    });
    
    return sectionTotals;
  }
}

// BS Detail - TTM Processing Functions

/**
 * Generate 12-month trailing period for Balance Sheet
 */
function generate12MonthPeriodBS(selectedYear: number, endingMonth: number): Array<{year: number, period: number, key: string}> {
  const periods: Array<{year: number, period: number, key: string}> = [];
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  
  for (let i = 11; i >= 0; i--) {
    const targetMonth = endingMonth - i;
    let year = selectedYear;
    let month = targetMonth;
    
    if (targetMonth <= 0) {
      year = selectedYear - 1;
      month = targetMonth + 12;
    }
    
    const shortYear = year.toString().slice(-2);
    const key = `${monthNames[month - 1]}-${shortYear}`;
    periods.push({ year, period: month, key });
  }
  
  return periods;
}

/**
 * Calculate Net Income for a specific period
 */
function calculateNetIncomeForPeriod(
  entity: string,
  incomeStatementData: GLJournalEntry2[],
  year: number,
  period: number
): number {
  // Filter for this entity, period, AND P&L accounts only
  const entityData = incomeStatementData.filter(entry => {
    // Entity and period filter
    const entityMatch = entity === 'PAS' 
      ? (entry.Entity === 'PCH' || entry.Entity === 'CHA')
      : entry.Entity === entity;
    
    if (!entityMatch || entry.Year !== year || entry.Period !== period) {
      return false;
    }
    
    // P&L accounts only (exclude Balance Sheet accounts)
    const acctClass = (entry.AcctClass || '').toLowerCase();
    const acctType = entry.AcctType || '';
    // Use the same normalizeAccountType() function that P&L uses
    const normalizedAcctType = normalizeAccountType(acctType);

    // Exclude intercompany transactions for consolidated PAS entity
    // Check BOTH AcctClass AND AcctType since intercompany can be in either field
    // TEMPORARILY DISABLED FOR DEBUGGING
    // if (entity === 'PAS') {
    //   if (acctClass.includes('intercompany') || 
    //       normalizedAcctType === 'Sales Intercompany' || 
    //       normalizedAcctType === 'COGS Intercompany') {
    //     return false; // Exclude ALL intercompany transactions from Net Income
    //   }
    // }
    
    return (
      acctClass === 'sales' || 
      acctClass.includes('expense') || 
      acctClass === 'expenses' ||
      acctClass === 'expensses' ||
      acctClass === 'cost of goods sold' ||
      acctClass === 'cogs' ||
      acctClass === 'income' ||
      acctClass === 'other income' ||
      acctClass === 'taxes' ||
      normalizedAcctType.toLowerCase().includes('cost of goods sold') ||
      normalizedAcctType.toLowerCase().includes('cogs')
    );
  });
  
  // Calculate Net Income: Revenue - COGS - Expenses + Other Income - Taxes
  // Credits (revenue/income) are negative in GL, debits (expenses/cogs/taxes) are positive
  // Using -Amount correctly handles both: negating credits makes them positive, negating debits subtracts them
  let netIncome = 0;
  
  entityData.forEach(entry => {
    netIncome -= entry.Amount;
  });
  
  return netIncome;
}

/**
 * Calculate Net Income TTM for display periods
 */
function calculateNetIncomeTTM(
  entity: string, 
  incomeStatementData: GLJournalEntry2[], 
  selectedYear: number, 
  endingMonth: number,
  displayPeriods: Array<{year: number, period: number, key: string}>
): (string | number)[] {
  const values: (string | number)[] = [];
  
  // For each display period, calculate CUMULATIVE YTD Net Income
  displayPeriods.forEach(period => {
    // Calculate cumulative from January of this period's year to the current period month
    let cumulativeYTD = 0;
    for (let m = 1; m <= period.period; m++) {
      cumulativeYTD += calculateNetIncomeForPeriod(entity, incomeStatementData, period.year, m);
    }
    values.push(cumulativeYTD === 0 ? 0 : cumulativeYTD);
  });
  
  // YTD current year: cumulative from Jan to endingMonth
  let ytdCurrent = 0;
  for (let m = 1; m <= endingMonth; m++) {
    ytdCurrent += calculateNetIncomeForPeriod(entity, incomeStatementData, selectedYear, m);
  }
  values.push(ytdCurrent === 0 ? 0 : ytdCurrent);
  
  // YTD prior year: cumulative from Jan to endingMonth of prior year
  let ytdPrior = 0;
  for (let m = 1; m <= endingMonth; m++) {
    ytdPrior += calculateNetIncomeForPeriod(entity, incomeStatementData, selectedYear - 1, m);
  }
  values.push(ytdPrior === 0 ? 0 : ytdPrior);
  
  return values;
}

/**
 * Process detailed TTM company balance sheet
 */
function processDetailedTTMCompanyBalanceSheet(
  entity: string, 
  rawBSData: any[], 
  selectedYear: number, 
  endingMonth: number, 
  incomeStatementData?: GLJournalEntry2[]
): CompanyData2 {
  // Filter data for this company
  const companyData = rawBSData.filter(row => row.Entity === entity);
  
  // Generate 12-month trailing period
  const displayPeriods = generate12MonthPeriodBS(selectedYear, endingMonth);
  
  // Account classes in balance sheet order
  const accountClasses = ['Assets', 'Liabilities', 'Equity'];
  
  // Headers: Account ID, Account, 12 months, 2 YTD columns
  const monthHeaders = displayPeriods.map(p => p.key);
  const headers = ['Account ID', 'Account', ...monthHeaders, `YTD ${selectedYear}`, `YTD ${selectedYear - 1}`];
  
  let csvLines = [headers.join(',')];
  
  const classTotals: Record<string, number[]> = {};
  
  // Cash sweep constants
  const CASH_ACCT_ID = '100000000';
  const LOC_ACCT_ID = '260000000';
  
  // Track account values for cash sweep (14 values per account: 12 months + 2 YTD)
  const accountValuesMap = new Map<string, { accountId: string; accountName: string; accountType: string; accountClass: string; values: number[]; hasData: boolean }>();
  
  // Step 1: Collect Assets and Liabilities data (for cash sweep)
  ['Assets', 'Liabilities'].forEach(accountClass => {
    const classData = companyData.filter(row => row.AcctClass === accountClass);
    const accountTypes = [...new Set(classData.map(row => row.AcctType))].filter(Boolean);
    
    classTotals[accountClass] = new Array(14).fill(0);
    
    accountTypes.forEach(accountType => {
      const typeData = classData.filter(row => row.AcctType === accountType);
      const accountNames = [...new Set(typeData.map(row => row.AcctName))].filter(Boolean);
      
      accountNames.forEach(accountName => {
        const accountData = typeData.filter(row => row.AcctName === accountName);
        const accountId = (accountData[0]?.AcctId || '').toString().trim();
        
        const values: number[] = [];
        let hasNonZeroBalance = false;
        
        // Process 12 months of data
        displayPeriods.forEach((period) => {
          const periodData = accountData.find(d => d.Year === period.year && d.Period === period.period);
          let balance = periodData ? (periodData.PeriodBalance || periodData.MonthlyBalance || 0) : 0;
          
          // Apply negative multiplier for contra asset accounts
          if (accountClass === 'Assets' && isContraAssetAccount(accountType)) {
            balance = -balance;
          }
          
          values.push(balance);
          if (balance !== 0) hasNonZeroBalance = true;
        });
        
        // YTD current year
        const ytdCurrentData = accountData.find(d => d.Year === selectedYear && d.Period === endingMonth);
        let ytdCurrent = ytdCurrentData ? (ytdCurrentData.PeriodBalance || ytdCurrentData.MonthlyBalance || 0) : 0;
        if (accountClass === 'Assets' && isContraAssetAccount(accountType)) {
          ytdCurrent = -ytdCurrent;
        }
        values.push(ytdCurrent);
        if (ytdCurrent !== 0) hasNonZeroBalance = true;
        
        // YTD prior year
        const ytdPriorData = accountData.find(d => d.Year === selectedYear - 1 && d.Period === endingMonth);
        let ytdPrior = ytdPriorData ? (ytdPriorData.PeriodBalance || ytdPriorData.MonthlyBalance || 0) : 0;
        if (accountClass === 'Assets' && isContraAssetAccount(accountType)) {
          ytdPrior = -ytdPrior;
        }
        values.push(ytdPrior);
        if (ytdPrior !== 0) hasNonZeroBalance = true;
        
        // Store in map for cash sweep
        const key = `${accountClass}-${accountId}-${accountName}`;
        accountValuesMap.set(key, {
          accountId,
          accountName,
          accountType,
          accountClass,
          values,
          hasData: hasNonZeroBalance
        });
      });
    });
  });
  
  // Apply cash sweep to collected data
  let cashAccount: { accountId: string; accountName: string; accountType: string; values: number[] } | null = null;
  let locAccount: { accountId: string; accountName: string; accountType: string; values: number[] } | null = null;
  
  accountValuesMap.forEach((account, key) => {
    if (account.accountId === CASH_ACCT_ID && account.accountClass === 'Assets') {
      cashAccount = account;
    }
    if (account.accountId === LOC_ACCT_ID && account.accountClass === 'Liabilities') {
      locAccount = account;
    }
  });
  
  // Apply sweep: if cash is negative, zero it and add to LOC
  if (cashAccount) {
    for (let i = 0; i < cashAccount.values.length; i++) {
      if (cashAccount.values[i] < 0) {
        const deficit = -cashAccount.values[i];
        
        // Add to LOC
        if (locAccount) {
          locAccount.values[i] += deficit;
          // Update hasData in map
          accountValuesMap.forEach((account, key) => {
            if (account.accountId === LOC_ACCT_ID && account.accountClass === 'Liabilities') {
              account.hasData = true;
            }
          });
        } else {
          // Create LOC account if it doesn't exist
          const key = `Liabilities-${LOC_ACCT_ID}-Nicolet LOC`;
          const newLocAccount = {
            accountId: LOC_ACCT_ID,
            accountName: 'Nicolet LOC',
            accountType: 'Line of Credit',
            accountClass: 'Liabilities',
            values: new Array(14).fill(0),
            hasData: true
          };
          newLocAccount.values[i] = deficit;
          accountValuesMap.set(key, newLocAccount);
          locAccount = newLocAccount;
        }
        
        // Zero out cash
        cashAccount.values[i] = 0;
      }
    }
  }
  
  // Step 3: Write to CSV in correct order: Assets, Liabilities, Equity
  
  // Write Assets
  const assetsData = companyData.filter(row => row.AcctClass === 'Assets');
  // Get account types from accountValuesMap (includes cash-swept accounts)
  const assetsTypes = [...new Set(
    Array.from(accountValuesMap.values())
      .filter(acc => acc.accountClass === 'Assets' && acc.hasData)
      .map(acc => acc.accountType)
  )].filter(Boolean);
  
  csvLines.push('ASSETS');
  
  classTotals['Assets'] = new Array(14).fill(0);
  const assetsTypeTotals: Record<string, number[]> = {};
  
  assetsTypes.forEach(accountType => {
    assetsTypeTotals[accountType] = new Array(14).fill(0);
    let typeHasData = false;
    
    const accountsForType: any[] = [];
    accountValuesMap.forEach((account) => {
      if (account.accountClass === 'Assets' && account.accountType === accountType && account.hasData) {
        accountsForType.push(account);
      }
    });
    
    if (accountsForType.length > 0) {
      csvLines.push(`[TYPE],  ${accountType}`);
      
      accountsForType.forEach(account => {
        csvLines.push(`"${account.accountId}","    ${account.accountName}",${account.values.map(v => v === 0 ? 0 : v).join(',')}`);
        account.values.forEach((val: number, idx: number) => {
          assetsTypeTotals[accountType][idx] += val;
        });
        typeHasData = true;
      });
      
      if (typeHasData) {
        csvLines.push(`,  Total ${accountType},${assetsTypeTotals[accountType].map(v => v === 0 ? 0 : v).join(',')}`);
        assetsTypeTotals[accountType].forEach((val, idx) => {
          classTotals['Assets'][idx] += val;
        });
      }
    }
  });
  
  csvLines.push(`,Total Assets,${classTotals['Assets'].map(v => v === 0 ? 0 : v).join(',')}`);
  
  // Write Liabilities
  const liabilitiesData = companyData.filter(row => row.AcctClass === 'Liabilities');
  // Get account types from accountValuesMap (includes cash-swept LOC accounts)
  const liabilitiesTypes = [...new Set(
    Array.from(accountValuesMap.values())
      .filter(acc => acc.accountClass === 'Liabilities' && acc.hasData)
      .map(acc => acc.accountType)
  )].filter(Boolean);
  
  csvLines.push(','.repeat(headers.length - 1));
  csvLines.push('LIABILITIES');
  
  classTotals['Liabilities'] = new Array(14).fill(0);
  const liabilitiesTypeTotals: Record<string, number[]> = {};
  
  liabilitiesTypes.forEach(accountType => {
    liabilitiesTypeTotals[accountType] = new Array(14).fill(0);
    let typeHasData = false;
    
    const accountsForType: any[] = [];
    accountValuesMap.forEach((account) => {
      if (account.accountClass === 'Liabilities' && account.accountType === accountType && account.hasData) {
        accountsForType.push(account);
      }
    });
    
    if (accountsForType.length > 0) {
      csvLines.push(`[TYPE],  ${accountType}`);
      
      accountsForType.forEach(account => {
        csvLines.push(`"${account.accountId}","    ${account.accountName}",${account.values.map(v => v === 0 ? 0 : v).join(',')}`);
        account.values.forEach((val: number, idx: number) => {
          liabilitiesTypeTotals[accountType][idx] += val;
        });
        typeHasData = true;
      });
      
      if (typeHasData) {
        csvLines.push(`,  Total ${accountType},${liabilitiesTypeTotals[accountType].map(v => v === 0 ? 0 : v).join(',')}`);
        liabilitiesTypeTotals[accountType].forEach((val, idx) => {
          classTotals['Liabilities'][idx] += val;
        });
      }
    }
  });
  
  csvLines.push(`,Total Liabilities,${classTotals['Liabilities'].map(v => v === 0 ? 0 : v).join(',')}`);
  
  // Write Equity
  const equityData = companyData.filter(row => row.AcctClass === 'Equity');
  const allEquityAccounts = [...new Set(equityData.map(row => row.AcctName))].filter(Boolean);
  
  csvLines.push(','.repeat(headers.length - 1));
  csvLines.push('EQUITY');
  
  classTotals['Equity'] = new Array(14).fill(0);
  const equityTypeTotals: Record<string, number[]> = {};
  
  // Members' Equity subsection
  csvLines.push("----------Members' Equity----------");
  const membersEquityAccounts = allEquityAccounts.filter(acctName => categorizeEquityByAccountName(acctName) === 'members');
  const membersEquityTotals = new Array(14).fill(0);
  
  const membersAccountsByType = new Map<string, string[]>();
  membersEquityAccounts.forEach(acctName => {
    const accountRows = equityData.filter(row => row.AcctName === acctName);
    const accountType = accountRows[0]?.AcctType || 'Other';
    if (!membersAccountsByType.has(accountType)) {
      membersAccountsByType.set(accountType, []);
    }
    membersAccountsByType.get(accountType)!.push(acctName);
  });
  
  membersAccountsByType.forEach((accounts, accountType) => {
    equityTypeTotals[accountType] = new Array(14).fill(0);
    let typeHasData = false;
    
    csvLines.push(`[TYPE],  ${accountType}`);
    
    accounts.forEach(accountName => {
      const accountData = equityData.filter(row => row.AcctName === accountName);
      const accountId = accountData[0]?.AcctId || '';
      
      const values: (string | number)[] = [];
      let hasNonZeroBalance = false;
      
      displayPeriods.forEach((period, idx) => {
        const periodData = accountData.find(d => d.Year === period.year && d.Period === period.period);
        const balance = periodData ? (periodData.PeriodBalance || periodData.MonthlyBalance || 0) : 0;
        values.push(balance === 0 ? 0 : balance);
        equityTypeTotals[accountType][idx] += balance;
        if (balance !== 0) hasNonZeroBalance = true;
      });
      
      const ytdCurrentData = accountData.find(d => d.Year === selectedYear && d.Period === endingMonth);
      const ytdCurrent = ytdCurrentData ? (ytdCurrentData.PeriodBalance || ytdCurrentData.MonthlyBalance || 0) : 0;
      values.push(ytdCurrent === 0 ? 0 : ytdCurrent);
      equityTypeTotals[accountType][12] += ytdCurrent;
      if (ytdCurrent !== 0) hasNonZeroBalance = true;
      
      const ytdPriorData = accountData.find(d => d.Year === selectedYear - 1 && d.Period === endingMonth);
      const ytdPrior = ytdPriorData ? (ytdPriorData.PeriodBalance || ytdPriorData.MonthlyBalance || 0) : 0;
      values.push(ytdPrior === 0 ? 0 : ytdPrior);
      equityTypeTotals[accountType][13] += ytdPrior;
      if (ytdPrior !== 0) hasNonZeroBalance = true;
      
      if (hasNonZeroBalance) {
        typeHasData = true;
        csvLines.push(`"${accountId}","    ${accountName}",${values.join(',')}`);
      }
    });
    
    if (typeHasData) {
      equityTypeTotals[accountType].forEach((val, idx) => {
        membersEquityTotals[idx] += val;
      });
    }
  });
  
  csvLines.push(`,  Total Members' Equity,${membersEquityTotals.map(v => v === 0 ? 0 : v).join(',')}`);
  csvLines.push(','.repeat(headers.length - 1));
  
  // Retained Earnings subsection
  csvLines.push("----------Retained Earnings----------");
  const retainedEquityAccounts = allEquityAccounts.filter(acctName => categorizeEquityByAccountName(acctName) === 'retained');
  const retainedTotals = new Array(14).fill(0);
  
  const retainedAccountsByType = new Map<string, string[]>();
  retainedEquityAccounts.forEach(acctName => {
    const accountRows = equityData.filter(row => row.AcctName === acctName);
    const accountType = accountRows[0]?.AcctType || 'Other';
    if (!retainedAccountsByType.has(accountType)) {
      retainedAccountsByType.set(accountType, []);
    }
    retainedAccountsByType.get(accountType)!.push(acctName);
  });
  
  retainedAccountsByType.forEach((accounts, accountType) => {
    equityTypeTotals[accountType] = new Array(14).fill(0);
    let typeHasData = false;
    
    accounts.forEach(accountName => {
      const accountData = equityData.filter(row => row.AcctName === accountName);
      const accountId = accountData[0]?.AcctId || '';
      
      const values: (string | number)[] = [];
      let hasNonZeroBalance = false;
      
      displayPeriods.forEach((period, idx) => {
        const periodData = accountData.find(d => d.Year === period.year && d.Period === period.period);
        const balance = periodData ? (periodData.PeriodBalance || periodData.MonthlyBalance || 0) : 0;
        values.push(balance === 0 ? 0 : balance);
        equityTypeTotals[accountType][idx] += balance;
        if (balance !== 0) hasNonZeroBalance = true;
      });
      
      const ytdCurrentData = accountData.find(d => d.Year === selectedYear && d.Period === endingMonth);
      const ytdCurrent = ytdCurrentData ? (ytdCurrentData.PeriodBalance || ytdCurrentData.MonthlyBalance || 0) : 0;
      values.push(ytdCurrent === 0 ? 0 : ytdCurrent);
      equityTypeTotals[accountType][12] += ytdCurrent;
      if (ytdCurrent !== 0) hasNonZeroBalance = true;
      
      const ytdPriorData = accountData.find(d => d.Year === selectedYear - 1 && d.Period === endingMonth);
      const ytdPrior = ytdPriorData ? (ytdPriorData.PeriodBalance || ytdPriorData.MonthlyBalance || 0) : 0;
      values.push(ytdPrior === 0 ? 0 : ytdPrior);
      equityTypeTotals[accountType][13] += ytdPrior;
      if (ytdPrior !== 0) hasNonZeroBalance = true;
      
      if (hasNonZeroBalance) {
        typeHasData = true;
        csvLines.push(`"${accountId}","    ${accountName}",${values.join(',')}`);
      }
    });
    
    if (typeHasData) {
      equityTypeTotals[accountType].forEach((val, idx) => {
        retainedTotals[idx] += val;
      });
    }
  });
  
  csvLines.push(`,  Total Retained Earnings,${retainedTotals.map(v => v === 0 ? 0 : v).join(',')}`);
  
  // Add Year-to-date Net Income
  let netIncomeValues = new Array(14).fill(0);
  if (incomeStatementData && incomeStatementData.length > 0) {
    netIncomeValues = calculateNetIncomeTTM(entity, incomeStatementData, selectedYear, endingMonth, displayPeriods);
    csvLines.push(`,  Year-to-date Net Income,${netIncomeValues.join(',')}`);
  }
  
  // Calculate Total Equity
  const totalEquityValues = membersEquityTotals.map((m, idx) => 
    m + retainedTotals[idx] + (typeof netIncomeValues[idx] === 'number' ? netIncomeValues[idx] : 0)
  );
  classTotals['Equity'] = totalEquityValues;
  
  csvLines.push(','.repeat(headers.length - 1));
  csvLines.push(`,TOTAL EQUITY,${totalEquityValues.map(v => v === 0 ? 0 : v).join(',')}`);
  
  // Add Total Liabilities & Equity
  const totalLE = classTotals['Liabilities'].map((l, idx) => l + classTotals['Equity'][idx]);
  csvLines.push(','.repeat(headers.length - 1));
  csvLines.push(`,Total Liabilities & Equity,${totalLE.map(v => v === 0 ? 0 : v).join(',')}`);

  return {
    title: `${entity} BS Detail - TTM`,
    csv: csvLines.join('\n')
  };
}

/**
 * Process detailed TTM consolidated balance sheet (PAS = PCH + CHA)
 */
/**
 * Helper function to apply cash sweep to entity data
 */
function applyCashSweepToEntityData(
  entityData: any[], 
  displayPeriods: any[], 
  selectedYear: number, 
  endingMonth: number
): Map<string, { accountId: string; accountName: string; accountType: string; accountClass: string; values: number[]; hasData: boolean }> {
  const CASH_ACCT_ID = '100000000';
  const LOC_ACCT_ID = '260000000';
  
  const accountValuesMap = new Map<string, { accountId: string; accountName: string; accountType: string; accountClass: string; values: number[]; hasData: boolean }>();
  
  // Collect Assets and Liabilities data
  ['Assets', 'Liabilities'].forEach(accountClass => {
    const classData = entityData.filter(row => row.AcctClass === accountClass);
    const accountTypes = [...new Set(classData.map(row => row.AcctType))].filter(Boolean);
    
    accountTypes.forEach(accountType => {
      const typeData = classData.filter(row => row.AcctType === accountType);
      const accountNames = [...new Set(typeData.map(row => row.AcctName))].filter(Boolean);
      
      accountNames.forEach(accountName => {
        const accountData = typeData.filter(row => row.AcctName === accountName);
        const accountId = (accountData[0]?.AcctId || '').toString().trim();
        
        const values: number[] = [];
        let hasNonZeroBalance = false;
        
        // Process 12 months of data
        displayPeriods.forEach((period) => {
          const periodData = accountData.find(d => d.Year === period.year && d.Period === period.period);
          let balance = periodData ? (periodData.PeriodBalance || periodData.MonthlyBalance || 0) : 0;
          
          // Apply negative multiplier for contra asset accounts
          if (accountClass === 'Assets' && isContraAssetAccount(accountType)) {
            balance = -balance;
          }
          
          values.push(balance);
          if (balance !== 0) hasNonZeroBalance = true;
        });
        
        // YTD current year
        const ytdCurrentData = accountData.find(d => d.Year === selectedYear && d.Period === endingMonth);
        let ytdCurrent = ytdCurrentData ? (ytdCurrentData.PeriodBalance || ytdCurrentData.MonthlyBalance || 0) : 0;
        if (accountClass === 'Assets' && isContraAssetAccount(accountType)) {
          ytdCurrent = -ytdCurrent;
        }
        values.push(ytdCurrent);
        if (ytdCurrent !== 0) hasNonZeroBalance = true;
        
        // YTD prior year
        const ytdPriorData = accountData.find(d => d.Year === selectedYear - 1 && d.Period === endingMonth);
        let ytdPrior = ytdPriorData ? (ytdPriorData.PeriodBalance || ytdPriorData.MonthlyBalance || 0) : 0;
        if (accountClass === 'Assets' && isContraAssetAccount(accountType)) {
          ytdPrior = -ytdPrior;
        }
        values.push(ytdPrior);
        if (ytdPrior !== 0) hasNonZeroBalance = true;
        
        // Store in map
        const key = `${accountClass}-${accountId}-${accountName}`;
        accountValuesMap.set(key, {
          accountId,
          accountName,
          accountType,
          accountClass,
          values,
          hasData: hasNonZeroBalance
        });
      });
    });
  });
  
  // Apply cash sweep
  let cashAccount: { accountId: string; accountName: string; accountType: string; values: number[] } | null = null;
  let locAccount: { accountId: string; accountName: string; accountType: string; values: number[] } | null = null;
  
  accountValuesMap.forEach((account) => {
    if (account.accountId === CASH_ACCT_ID && account.accountClass === 'Assets') {
      cashAccount = account;
    }
    if (account.accountId === LOC_ACCT_ID && account.accountClass === 'Liabilities') {
      locAccount = account;
    }
  });
  
  // Apply sweep: if cash is negative, zero it and add to LOC
  if (cashAccount) {
    for (let i = 0; i < cashAccount.values.length; i++) {
      if (cashAccount.values[i] < 0) {
        const deficit = -cashAccount.values[i];
        
        // Add to LOC
        if (locAccount) {
          locAccount.values[i] += deficit;
          accountValuesMap.forEach((account) => {
            if (account.accountId === LOC_ACCT_ID && account.accountClass === 'Liabilities') {
              account.hasData = true;
            }
          });
        } else {
          // Create LOC account if it doesn't exist
          const key = `Liabilities-${LOC_ACCT_ID}-Nicolet LOC`;
          const newLocAccount = {
            accountId: LOC_ACCT_ID,
            accountName: 'Nicolet LOC',
            accountType: 'Line of Credit',
            accountClass: 'Liabilities',
            values: new Array(14).fill(0),
            hasData: true
          };
          newLocAccount.values[i] = deficit;
          accountValuesMap.set(key, newLocAccount);
          locAccount = newLocAccount;
        }
        
        // Zero out cash
        cashAccount.values[i] = 0;
      }
    }
  }
  
  return accountValuesMap;
}

function processDetailedTTMConsolidatedBalanceSheet(
  rawBSData: any[], 
  selectedYear: number, 
  endingMonth: number, 
  incomeStatementData?: GLJournalEntry2[]
): CompanyData2 {
  // Generate 12-month trailing period
  const displayPeriods = generate12MonthPeriodBS(selectedYear, endingMonth);
  
  // Split data by entity
  const pchData = rawBSData.filter(row => row.Entity === 'PCH');
  const chaData = rawBSData.filter(row => row.Entity === 'CHA');
  
  // Apply cash sweep to each entity separately
  const pchValuesMap = applyCashSweepToEntityData(pchData, displayPeriods, selectedYear, endingMonth);
  const chaValuesMap = applyCashSweepToEntityData(chaData, displayPeriods, selectedYear, endingMonth);
  
  // Combine the swept values into PAS
  const accountValuesMap = new Map<string, { accountId: string; accountName: string; accountType: string; accountClass: string; values: number[]; hasData: boolean }>();
  
  // Add PCH accounts
  pchValuesMap.forEach((account, key) => {
    accountValuesMap.set(key, {
      accountId: account.accountId,
      accountName: account.accountName,
      accountType: account.accountType,
      accountClass: account.accountClass,
      values: [...account.values],
      hasData: account.hasData
    });
  });
  
  // Combine with CHA accounts
  chaValuesMap.forEach((account, key) => {
    if (accountValuesMap.has(key)) {
      // Account exists in both - combine values
      const existing = accountValuesMap.get(key)!;
      existing.values = existing.values.map((val, idx) => val + account.values[idx]);
      existing.hasData = existing.hasData || account.hasData;
    } else {
      // Account only in CHA - add it
      accountValuesMap.set(key, {
        accountId: account.accountId,
        accountName: account.accountName,
        accountType: account.accountType,
        accountClass: account.accountClass,
        values: [...account.values],
        hasData: account.hasData
      });
    }
  });
  
  // Get combined PAS data for Equity section
  const consolidatedData = rawBSData.filter(row => row.Entity === 'PCH' || row.Entity === 'CHA');
  const groupedData: Record<string, any> = {};
  
  consolidatedData.forEach(row => {
    const key = `${row.AcctClass}-${row.AcctType}-${row.AcctName}-${row.AcctId}-${row.Year}-${row.Period}`;
    
    if (!groupedData[key]) {
      groupedData[key] = {
        Entity: 'PAS',
        AcctClass: row.AcctClass,
        AcctType: row.AcctType,
        AcctName: row.AcctName,
        AcctId: row.AcctId,
        Year: row.Year,
        Period: row.Period,
        PeriodBalance: 0,
        MonthlyBalance: 0
      };
    }
    
    groupedData[key].PeriodBalance += (row.PeriodBalance || 0);
    groupedData[key].MonthlyBalance += (row.MonthlyBalance || 0);
  });
  
  const pasData = Object.values(groupedData);
  
  // Headers
  const monthHeaders = displayPeriods.map(p => p.key);
  const headers = ['Account ID', 'Account', ...monthHeaders, `YTD ${selectedYear}`, `YTD ${selectedYear - 1}`];
  
  let csvLines = [headers.join(',')];
  
  const classTotals: Record<string, number[]> = {};
  
  // Step 3: Write to CSV in correct order: Assets, Liabilities, Equity
  
  // Write Assets
  const assetsData = pasData.filter(row => row.AcctClass === 'Assets');
  // Get account types from accountValuesMap (includes cash-swept accounts)
  const assetsTypes = [...new Set(
    Array.from(accountValuesMap.values())
      .filter(acc => acc.accountClass === 'Assets' && acc.hasData)
      .map(acc => acc.accountType)
  )].filter(Boolean);
  
  csvLines.push(','.repeat(headers.length - 1));
  csvLines.push('ASSETS');
  
  classTotals['Assets'] = new Array(14).fill(0);
  const assetsTypeTotals: Record<string, number[]> = {};
  
  assetsTypes.forEach(accountType => {
    assetsTypeTotals[accountType] = new Array(14).fill(0);
    let typeHasData = false;
    
    const accountsForType: any[] = [];
    accountValuesMap.forEach((account) => {
      if (account.accountClass === 'Assets' && account.accountType === accountType && account.hasData) {
        accountsForType.push(account);
      }
    });
    
    if (accountsForType.length > 0) {
      csvLines.push(`,  ${accountType}` + ','.repeat(headers.length - 2));
      
      accountsForType.forEach(account => {
        csvLines.push(`"${account.accountId}","    ${account.accountName}",${account.values.map(v => v === 0 ? 0 : v).join(',')}`);
        account.values.forEach((val: number, idx: number) => {
          assetsTypeTotals[accountType][idx] += val;
        });
        typeHasData = true;
      });
      
      if (typeHasData) {
        csvLines.push(`,  Total ${accountType},${assetsTypeTotals[accountType].map(v => v === 0 ? 0 : v).join(',')}`);
        assetsTypeTotals[accountType].forEach((val, idx) => {
          classTotals['Assets'][idx] += val;
        });
      }
    }
  });
  
  csvLines.push(`,Total Assets,${classTotals['Assets'].map(v => v === 0 ? 0 : v).join(',')}`);
  
  // Write Liabilities
  const liabilitiesData = pasData.filter(row => row.AcctClass === 'Liabilities');
  // Get account types from accountValuesMap (includes cash-swept LOC accounts)
  const liabilitiesTypes = [...new Set(
    Array.from(accountValuesMap.values())
      .filter(acc => acc.accountClass === 'Liabilities' && acc.hasData)
      .map(acc => acc.accountType)
  )].filter(Boolean);
  
  csvLines.push(','.repeat(headers.length - 1));
  csvLines.push('LIABILITIES');
  
  classTotals['Liabilities'] = new Array(14).fill(0);
  const liabilitiesTypeTotals: Record<string, number[]> = {};
  
  liabilitiesTypes.forEach(accountType => {
    liabilitiesTypeTotals[accountType] = new Array(14).fill(0);
    let typeHasData = false;
    
    const accountsForType: any[] = [];
    accountValuesMap.forEach((account) => {
      if (account.accountClass === 'Liabilities' && account.accountType === accountType && account.hasData) {
        accountsForType.push(account);
      }
    });
    
    if (accountsForType.length > 0) {
      csvLines.push(`,  ${accountType}` + ','.repeat(headers.length - 2));
      
      accountsForType.forEach(account => {
        csvLines.push(`"${account.accountId}","    ${account.accountName}",${account.values.map(v => v === 0 ? 0 : v).join(',')}`);
        account.values.forEach((val: number, idx: number) => {
          liabilitiesTypeTotals[accountType][idx] += val;
        });
        typeHasData = true;
      });
      
      if (typeHasData) {
        csvLines.push(`,  Total ${accountType},${liabilitiesTypeTotals[accountType].map(v => v === 0 ? 0 : v).join(',')}`);
        liabilitiesTypeTotals[accountType].forEach((val, idx) => {
          classTotals['Liabilities'][idx] += val;
        });
      }
    }
  });
  
  csvLines.push(`,Total Liabilities,${classTotals['Liabilities'].map(v => v === 0 ? 0 : v).join(',')}`);
  
  // Write Equity
  const equityData = pasData.filter(row => row.AcctClass === 'Equity');
  const allEquityAccounts = [...new Set(equityData.map(row => row.AcctName))].filter(Boolean);
  
  csvLines.push(','.repeat(headers.length - 1));
  csvLines.push('EQUITY');
  
  classTotals['Equity'] = new Array(14).fill(0);
  const equityTypeTotals: Record<string, number[]> = {};
  
  // Members' Equity subsection
  csvLines.push("----------Members' Equity----------");
  const membersEquityAccounts = allEquityAccounts.filter(acctName => categorizeEquityByAccountName(acctName) === 'members');
  const membersEquityTotals = new Array(14).fill(0);
  
  const membersAccountsByType = new Map<string, string[]>();
  membersEquityAccounts.forEach(acctName => {
    const accountRows = equityData.filter(row => row.AcctName === acctName);
    const accountType = accountRows[0]?.AcctType || 'Other';
    if (!membersAccountsByType.has(accountType)) {
      membersAccountsByType.set(accountType, []);
    }
    membersAccountsByType.get(accountType)!.push(acctName);
  });
  
  membersAccountsByType.forEach((accounts, accountType) => {
    equityTypeTotals[accountType] = new Array(14).fill(0);
    let typeHasData = false;
    
    csvLines.push(`,  ${accountType}` + ','.repeat(headers.length - 2));
    
    accounts.forEach(accountName => {
      const accountData = equityData.filter(row => row.AcctName === accountName);
      const accountId = accountData[0]?.AcctId || '';
      
      const values: (string | number)[] = [];
      let hasNonZeroBalance = false;
      
      displayPeriods.forEach((period, idx) => {
        const periodData = accountData.find(d => d.Year === period.year && d.Period === period.period);
        const balance = periodData ? (periodData.PeriodBalance || periodData.MonthlyBalance || 0) : 0;
        values.push(balance === 0 ? 0 : balance);
        equityTypeTotals[accountType][idx] += balance;
        if (balance !== 0) hasNonZeroBalance = true;
      });
      
      const ytdCurrentData = accountData.find(d => d.Year === selectedYear && d.Period === endingMonth);
      const ytdCurrent = ytdCurrentData ? (ytdCurrentData.PeriodBalance || ytdCurrentData.MonthlyBalance || 0) : 0;
      values.push(ytdCurrent === 0 ? 0 : ytdCurrent);
      equityTypeTotals[accountType][12] += ytdCurrent;
      if (ytdCurrent !== 0) hasNonZeroBalance = true;
      
      const ytdPriorData = accountData.find(d => d.Year === selectedYear - 1 && d.Period === endingMonth);
      const ytdPrior = ytdPriorData ? (ytdPriorData.PeriodBalance || ytdPriorData.MonthlyBalance || 0) : 0;
      values.push(ytdPrior === 0 ? 0 : ytdPrior);
      equityTypeTotals[accountType][13] += ytdPrior;
      if (ytdPrior !== 0) hasNonZeroBalance = true;
      
      if (hasNonZeroBalance) {
        typeHasData = true;
        csvLines.push(`"${accountId}","    ${accountName}",${values.join(',')}`);
      }
    });
    
    if (typeHasData) {
      equityTypeTotals[accountType].forEach((val, idx) => {
        membersEquityTotals[idx] += val;
      });
    }
  });
  
  csvLines.push(`,  Total Members' Equity,${membersEquityTotals.map(v => v === 0 ? 0 : v).join(',')}`);
  csvLines.push(','.repeat(headers.length - 1));
  
  // Retained Earnings subsection
  csvLines.push("----------Retained Earnings----------");
  const retainedEquityAccounts = allEquityAccounts.filter(acctName => categorizeEquityByAccountName(acctName) === 'retained');
  const retainedTotals = new Array(14).fill(0);
  
  const retainedAccountsByType = new Map<string, string[]>();
  retainedEquityAccounts.forEach(acctName => {
    const accountRows = equityData.filter(row => row.AcctName === acctName);
    const accountType = accountRows[0]?.AcctType || 'Other';
    if (!retainedAccountsByType.has(accountType)) {
      retainedAccountsByType.set(accountType, []);
    }
    retainedAccountsByType.get(accountType)!.push(acctName);
  });
  
  retainedAccountsByType.forEach((accounts, accountType) => {
    equityTypeTotals[accountType] = new Array(14).fill(0);
    let typeHasData = false;
    
    accounts.forEach(accountName => {
      const accountData = equityData.filter(row => row.AcctName === accountName);
      const accountId = accountData[0]?.AcctId || '';
      
      const values: (string | number)[] = [];
      let hasNonZeroBalance = false;
      
      displayPeriods.forEach((period, idx) => {
        const periodData = accountData.find(d => d.Year === period.year && d.Period === period.period);
        const balance = periodData ? (periodData.PeriodBalance || periodData.MonthlyBalance || 0) : 0;
        values.push(balance === 0 ? 0 : balance);
        equityTypeTotals[accountType][idx] += balance;
        if (balance !== 0) hasNonZeroBalance = true;
      });
      
      const ytdCurrentData = accountData.find(d => d.Year === selectedYear && d.Period === endingMonth);
      const ytdCurrent = ytdCurrentData ? (ytdCurrentData.PeriodBalance || ytdCurrentData.MonthlyBalance || 0) : 0;
      values.push(ytdCurrent === 0 ? 0 : ytdCurrent);
      equityTypeTotals[accountType][12] += ytdCurrent;
      if (ytdCurrent !== 0) hasNonZeroBalance = true;
      
      const ytdPriorData = accountData.find(d => d.Year === selectedYear - 1 && d.Period === endingMonth);
      const ytdPrior = ytdPriorData ? (ytdPriorData.PeriodBalance || ytdPriorData.MonthlyBalance || 0) : 0;
      values.push(ytdPrior === 0 ? 0 : ytdPrior);
      equityTypeTotals[accountType][13] += ytdPrior;
      if (ytdPrior !== 0) hasNonZeroBalance = true;
      
      if (hasNonZeroBalance) {
        typeHasData = true;
        csvLines.push(`"${accountId}","    ${accountName}",${values.join(',')}`);
      }
    });
    
    if (typeHasData) {
      equityTypeTotals[accountType].forEach((val, idx) => {
        retainedTotals[idx] += val;
      });
    }
  });
  
  csvLines.push(`,  Total Retained Earnings,${retainedTotals.map(v => v === 0 ? 0 : v).join(',')}`);
  
  // Add Year-to-date Net Income
  let netIncomeValues = new Array(14).fill(0);
  if (incomeStatementData && incomeStatementData.length > 0) {
    netIncomeValues = calculateNetIncomeTTM('PAS', incomeStatementData, selectedYear, endingMonth, displayPeriods);
    csvLines.push(`,  Year-to-date Net Income,${netIncomeValues.join(',')}`);
  }
  
  // Calculate Total Equity
  const totalEquityValues = membersEquityTotals.map((m, idx) => 
    m + retainedTotals[idx] + (typeof netIncomeValues[idx] === 'number' ? netIncomeValues[idx] : 0)
  );
  classTotals['Equity'] = totalEquityValues;
  
  csvLines.push(','.repeat(headers.length - 1));
  csvLines.push(`,TOTAL EQUITY,${totalEquityValues.map(v => v === 0 ? 0 : v).join(',')}`);
  
  // Add Total Liabilities & Equity
  const totalLE = classTotals['Liabilities'].map((l, idx) => l + classTotals['Equity'][idx]);
  csvLines.push(','.repeat(headers.length - 1));
  csvLines.push(`,Total Liabilities & Equity,${totalLE.map(v => v === 0 ? 0 : v).join(',')}`);

  return {
    title: 'PAS BS Detail - TTM',
    csv: csvLines.join('\n')
  };
}

/**
 * Main processing function for BS Detail - TTM
 */
export function processDetailedTTMBalanceSheetData(
  rawBSData: any[], 
  selectedYear: number, 
  endingMonth: number, 
  incomeStatementData?: GLJournalEntry2[]
): Record<string, CompanyData2> {
  const companies = ['PCH', 'CHA', 'CLE', 'TRA'];
  const result: Record<string, CompanyData2> = {};

  // Process each company with detailed TTM view
  companies.forEach(entity => {
    result[entity] = processDetailedTTMCompanyBalanceSheet(entity, rawBSData, selectedYear, endingMonth, incomeStatementData);
  });

  // Create consolidated PAS data (PCH + CHA) with detailed TTM view
  result['PAS'] = processDetailedTTMConsolidatedBalanceSheet(rawBSData, selectedYear, endingMonth, incomeStatementData);

  return result;
}

/**
 * Apply cash sweep logic: If Cash On Hand is negative, set to 0 and add that amount to Nicolet LOC
 */
function applyCashSweep(
  assetsMap: Map<string, number[]>,
  liabilitiesMap: Map<string, number[]>,
  cashAcctType: string | null,
  locAcctType: string | null
): void {
  if (!cashAcctType) return;
  
  const cashValues = assetsMap.get(cashAcctType);
  
  if (cashValues) {
    for (let i = 0; i < cashValues.length; i++) {
      if (cashValues[i] < 0) {
        const deficit = -cashValues[i]; // Convert to positive
        
        // Add to LOC in liabilities
        if (locAcctType) {
          const locValues = liabilitiesMap.get(locAcctType);
          if (locValues) {
            locValues[i] += deficit;
          } else {
            const newLocValues = new Array(cashValues.length).fill(0);
            newLocValues[i] = deficit;
            liabilitiesMap.set(locAcctType, newLocValues);
          }
        }
        
        // Zero out cash
        cashValues[i] = 0;
      }
    }
  }
}

/**
 * Process company balance sheet summary (aggregated by account type)
 */
function processCompanyBalanceSheetSummary(
  entity: string,
  rawBSData: any[],
  selectedYear: number,
  endingMonth: number,
  incomeStatementData?: GLJournalEntry2[]
): CompanyData2 {
  // Filter data for this company
  const companyData = rawBSData.filter(row => row.Entity === entity);
  
  // Generate 12-month trailing period
  const displayPeriods = generate12MonthPeriodBS(selectedYear, endingMonth);
  
  // Account classes in balance sheet order
  const accountClasses = ['Assets', 'Liabilities', 'Equity'];
  
  // Headers: Account Type, 12 months, 2 YTD columns
  const monthHeaders = displayPeriods.map(p => p.key);
  const headers = ['Account Type', ...monthHeaders, `YTD ${selectedYear}`, `YTD ${selectedYear - 1}`];
  
  let csvLines = [headers.join(',')];
  
  const classTotals: Record<string, number[]> = {};
  
  // First pass: collect all account type totals for Assets and Liabilities
  const allAccountTypeTotals: Map<string, Map<string, number[]>> = new Map();
  
  // Define cash sweep account IDs
  const CASH_ACCT_ID = '100000000';
  const LOC_ACCT_ID = '260000000';
  
  // Store AcctType names for these accounts when found
  let cashAcctType: string | null = null;
  let locAcctType: string | null = null;
  
  accountClasses.forEach(accountClass => {
    const classData = companyData.filter(row => row.AcctClass === accountClass);
    const accountTypes = [...new Set(classData.map(row => row.AcctType))].filter(Boolean);
    
    classTotals[accountClass] = new Array(14).fill(0); // 12 months + 2 YTD
    
    if (accountClass !== 'Equity') {
      // Collect account type totals for Assets and Liabilities
      const accountTypeTotals = new Map<string, number[]>();
      
      accountTypes.forEach(accountType => {
        const typeData = classData.filter(row => row.AcctType === accountType);
        const typeTotals = new Array(14).fill(0);
        
        // Check if this account type contains our cash or LOC accounts
        typeData.forEach(row => {
          const acctId = (row.AcctId || '').toString().trim();
          if (acctId === CASH_ACCT_ID) {
            cashAcctType = accountType;
          } else if (acctId === LOC_ACCT_ID) {
            locAcctType = accountType;
          }
        });
        
        // Process 12 months of data
        displayPeriods.forEach((period, idx) => {
          typeData.forEach(row => {
            if (row.Year === period.year && row.Period === period.period) {
              let balance = row.PeriodBalance || row.MonthlyBalance || 0;
              
              // Apply negative multiplier for contra asset accounts
              if (accountClass === 'Assets' && isContraAssetAccount(accountType)) {
                balance = -balance;
              }
              
              typeTotals[idx] += balance;
            }
          });
        });
        
        // YTD current year
        typeData.forEach(row => {
          if (row.Year === selectedYear && row.Period === endingMonth) {
            let balance = row.PeriodBalance || row.MonthlyBalance || 0;
            if (accountClass === 'Assets' && isContraAssetAccount(accountType)) {
              balance = -balance;
            }
            typeTotals[12] += balance;
          }
        });
        
        // YTD prior year
        typeData.forEach(row => {
          if (row.Year === selectedYear - 1 && row.Period === endingMonth) {
            let balance = row.PeriodBalance || row.MonthlyBalance || 0;
            if (accountClass === 'Assets' && isContraAssetAccount(accountType)) {
              balance = -balance;
            }
            typeTotals[13] += balance;
          }
        });
        
        // Store if it has any non-zero values
        const hasNonZeroBalance = typeTotals.some(v => v !== 0);
        if (hasNonZeroBalance) {
          accountTypeTotals.set(accountType, typeTotals);
        }
      });
      
      allAccountTypeTotals.set(accountClass, accountTypeTotals);
    }
  });
  
  // Apply cash sweep: transfer negative cash to Nicolet LOC
  const assetsMap = allAccountTypeTotals.get('Assets');
  const liabilitiesMap = allAccountTypeTotals.get('Liabilities');
  if (assetsMap && liabilitiesMap) {
    applyCashSweep(assetsMap, liabilitiesMap, cashAcctType, locAcctType);
  }
  
  // Second pass: write CSV lines from collected data
  accountClasses.forEach(accountClass => {
    csvLines.push(','.repeat(headers.length - 1)); // Blank line
    
    const classData = companyData.filter(row => row.AcctClass === accountClass);
    const accountTypes = [...new Set(classData.map(row => row.AcctType))].filter(Boolean);
    
    // Special handling for Equity section with subsections
    if (accountClass === 'Equity') {
      csvLines.push('EQUITY');
      
      // Get all unique accounts in Equity class
      const allEquityAccounts = [...new Set(classData.map(row => row.AcctName))].filter(Boolean);
      
      // Members' Equity subsection
      csvLines.push("----------Members' Equity----------");
      const membersEquityAccounts = allEquityAccounts.filter(acctName => categorizeEquityByAccountName(acctName) === 'members');
      const membersEquityTotals = new Array(14).fill(0);
      
      // Aggregate all Members' Equity accounts
      membersEquityAccounts.forEach(accountName => {
        const accountData = classData.filter(row => row.AcctName === accountName);
        
        displayPeriods.forEach((period, idx) => {
          accountData.forEach(row => {
            if (row.Year === period.year && row.Period === period.period) {
              const balance = row.PeriodBalance || row.MonthlyBalance || 0;
              membersEquityTotals[idx] += balance;
            }
          });
        });
        
        accountData.forEach(row => {
          if (row.Year === selectedYear && row.Period === endingMonth) {
            const balance = row.PeriodBalance || row.MonthlyBalance || 0;
            membersEquityTotals[12] += balance;
          }
        });
        
        accountData.forEach(row => {
          if (row.Year === selectedYear - 1 && row.Period === endingMonth) {
            const balance = row.PeriodBalance || row.MonthlyBalance || 0;
            membersEquityTotals[13] += balance;
          }
        });
      });
      
      csvLines.push(`  Total Members' Equity,${membersEquityTotals.map(v => v === 0 ? 0 : v).join(',')}`);
      csvLines.push(','.repeat(headers.length - 1));
      
      // Retained Earnings subsection
      csvLines.push("----------Retained Earnings----------");
      const retainedEquityAccounts = allEquityAccounts.filter(acctName => categorizeEquityByAccountName(acctName) === 'retained');
      const retainedTotals = new Array(14).fill(0);
      
      // Aggregate all Retained Earnings accounts
      retainedEquityAccounts.forEach(accountName => {
        const accountData = classData.filter(row => row.AcctName === accountName);
        
        displayPeriods.forEach((period, idx) => {
          accountData.forEach(row => {
            if (row.Year === period.year && row.Period === period.period) {
              const balance = row.PeriodBalance || row.MonthlyBalance || 0;
              retainedTotals[idx] += balance;
            }
          });
        });
        
        accountData.forEach(row => {
          if (row.Year === selectedYear && row.Period === endingMonth) {
            const balance = row.PeriodBalance || row.MonthlyBalance || 0;
            retainedTotals[12] += balance;
          }
        });
        
        accountData.forEach(row => {
          if (row.Year === selectedYear - 1 && row.Period === endingMonth) {
            const balance = row.PeriodBalance || row.MonthlyBalance || 0;
            retainedTotals[13] += balance;
          }
        });
      });
      
      csvLines.push(`  Total Retained Earnings,${retainedTotals.map(v => v === 0 ? 0 : v).join(',')}`);
      
      // Add Year-to-date Net Income
      let netIncomeValues = new Array(14).fill(0);
      if (incomeStatementData && incomeStatementData.length > 0) {
        netIncomeValues = calculateNetIncomeTTM(entity, incomeStatementData, selectedYear, endingMonth, displayPeriods);
        csvLines.push(`  Year-to-date Net Income,${netIncomeValues.join(',')}`);
      }
      
      // Calculate Total Equity - add all three components separately
      const totalEquityValues = membersEquityTotals.map((m, idx) => 
        m + retainedTotals[idx] + (typeof netIncomeValues[idx] === 'number' ? netIncomeValues[idx] : 0)
      );
      classTotals[accountClass] = totalEquityValues;
      
      csvLines.push(','.repeat(headers.length - 1));
      csvLines.push(`TOTAL EQUITY,${totalEquityValues.map(v => v === 0 ? 0 : v).join(',')}`);
    } else {
      // Write collected account type totals for Assets and Liabilities
      const accountTypeTotals = allAccountTypeTotals.get(accountClass);
      if (accountTypeTotals) {
        accountTypeTotals.forEach((typeTotals, accountType) => {
          csvLines.push(`  ${accountType},${typeTotals.map(v => v === 0 ? 0 : v).join(',')}`);
          typeTotals.forEach((val, idx) => {
            classTotals[accountClass][idx] += val;
          });
        });
      }
      
      // Add class total
      csvLines.push(`Total ${accountClass},${classTotals[accountClass].map(v => v === 0 ? 0 : v).join(',')}`);
    }
  });
  
  // Add Total Liabilities & Equity
  const totalLE = classTotals['Liabilities'].map((l, idx) => l + classTotals['Equity'][idx]);
  csvLines.push(','.repeat(headers.length - 1));
  csvLines.push(`Total Liabilities & Equity,${totalLE.map(v => v === 0 ? 0 : v).join(',')}`);

  return {
    title: `${entity} BS Summary - TTM`,
    csv: csvLines.join('\n')
  };
}

/**
 * Process consolidated balance sheet summary (PAS = PCH + CHA)
 */
function processConsolidatedBalanceSheetSummary(
  rawBSData: any[],
  selectedYear: number,
  endingMonth: number,
  incomeStatementData?: GLJournalEntry2[]
): CompanyData2 {
  // Combine PCH and CHA data
  const consolidatedData = rawBSData.filter(row => row.Entity === 'PCH' || row.Entity === 'CHA');
  
  // Group by account to combine PCH and CHA balances
  const groupedData: Record<string, any> = {};
  
  consolidatedData.forEach(row => {
    const key = `${row.AcctClass}-${row.AcctType}-${row.AcctName}-${row.AcctId}-${row.Year}-${row.Period}`;
    
    if (!groupedData[key]) {
      groupedData[key] = {
        Entity: 'PAS',
        AcctClass: row.AcctClass,
        AcctType: row.AcctType,
        AcctName: row.AcctName,
        AcctId: row.AcctId,
        Year: row.Year,
        Period: row.Period,
        PeriodBalance: 0,
        MonthlyBalance: 0
      };
    }
    
    groupedData[key].PeriodBalance += (row.PeriodBalance || 0);
    groupedData[key].MonthlyBalance += (row.MonthlyBalance || 0);
  });
  
  const pasData = Object.values(groupedData);
  
  // Generate 12-month trailing period
  const displayPeriods = generate12MonthPeriodBS(selectedYear, endingMonth);
  
  // Account classes in balance sheet order
  const accountClasses = ['Assets', 'Liabilities', 'Equity'];
  
  // Headers
  const monthHeaders = displayPeriods.map(p => p.key);
  const headers = ['Account Type', ...monthHeaders, `YTD ${selectedYear}`, `YTD ${selectedYear - 1}`];
  
  let csvLines = [headers.join(',')];
  
  const classTotals: Record<string, number[]> = {};
  
  // First pass: collect all account type totals for Assets and Liabilities
  const allAccountTypeTotals: Map<string, Map<string, number[]>> = new Map();
  
  // Define cash sweep account IDs
  const CASH_ACCT_ID = '100000000';
  const LOC_ACCT_ID = '260000000';
  
  // Store AcctType names for these accounts when found
  let cashAcctType: string | null = null;
  let locAcctType: string | null = null;
  
  accountClasses.forEach(accountClass => {
    const classData = pasData.filter(row => row.AcctClass === accountClass);
    const accountTypes = [...new Set(classData.map(row => row.AcctType))].filter(Boolean);
    
    classTotals[accountClass] = new Array(14).fill(0);
    
    if (accountClass !== 'Equity') {
      // Collect account type totals for Assets and Liabilities
      const accountTypeTotals = new Map<string, number[]>();
      
      accountTypes.forEach(accountType => {
        const typeData = classData.filter(row => row.AcctType === accountType);
        const typeTotals = new Array(14).fill(0);
        
        // Check if this account type contains our cash or LOC accounts
        typeData.forEach(row => {
          const acctId = (row.AcctId || '').toString().trim();
          if (acctId === CASH_ACCT_ID) {
            cashAcctType = accountType;
          } else if (acctId === LOC_ACCT_ID) {
            locAcctType = accountType;
          }
        });
        
        // Process 12 months of data
        displayPeriods.forEach((period, idx) => {
          typeData.forEach(row => {
            if (row.Year === period.year && row.Period === period.period) {
              let balance = row.PeriodBalance || row.MonthlyBalance || 0;
              
              // Apply negative multiplier for contra asset accounts
              if (accountClass === 'Assets' && isContraAssetAccount(accountType)) {
                balance = -balance;
              }
              
              typeTotals[idx] += balance;
            }
          });
        });
        
        // YTD current year
        typeData.forEach(row => {
          if (row.Year === selectedYear && row.Period === endingMonth) {
            let balance = row.PeriodBalance || row.MonthlyBalance || 0;
            if (accountClass === 'Assets' && isContraAssetAccount(accountType)) {
              balance = -balance;
            }
            typeTotals[12] += balance;
          }
        });
        
        // YTD prior year
        typeData.forEach(row => {
          if (row.Year === selectedYear - 1 && row.Period === endingMonth) {
            let balance = row.PeriodBalance || row.MonthlyBalance || 0;
            if (accountClass === 'Assets' && isContraAssetAccount(accountType)) {
              balance = -balance;
            }
            typeTotals[13] += balance;
          }
        });
        
        // Store if it has any non-zero values
        const hasNonZeroBalance = typeTotals.some(v => v !== 0);
        if (hasNonZeroBalance) {
          accountTypeTotals.set(accountType, typeTotals);
        }
      });
      
      allAccountTypeTotals.set(accountClass, accountTypeTotals);
    }
  });
  
  // Apply cash sweep: transfer negative cash to Nicolet LOC
  const assetsMap = allAccountTypeTotals.get('Assets');
  const liabilitiesMap = allAccountTypeTotals.get('Liabilities');
  if (assetsMap && liabilitiesMap) {
    applyCashSweep(assetsMap, liabilitiesMap, cashAcctType, locAcctType);
  }
  
  // Second pass: write CSV lines from collected data
  accountClasses.forEach(accountClass => {
    csvLines.push(','.repeat(headers.length - 1)); // Blank line
    
    const classData = pasData.filter(row => row.AcctClass === accountClass);
    const accountTypes = [...new Set(classData.map(row => row.AcctType))].filter(Boolean);
    
    // Special handling for Equity section with subsections
    if (accountClass === 'Equity') {
      csvLines.push('EQUITY');
      
      // Get all unique accounts in Equity class
      const allEquityAccounts = [...new Set(classData.map(row => row.AcctName))].filter(Boolean);
      
      // Members' Equity subsection
      csvLines.push("----------Members' Equity----------");
      const membersEquityAccounts = allEquityAccounts.filter(acctName => categorizeEquityByAccountName(acctName) === 'members');
      const membersEquityTotals = new Array(14).fill(0);
      
      // Aggregate all Members' Equity accounts
      membersEquityAccounts.forEach(accountName => {
        const accountData = classData.filter(row => row.AcctName === accountName);
        
        displayPeriods.forEach((period, idx) => {
          accountData.forEach(row => {
            if (row.Year === period.year && row.Period === period.period) {
              const balance = row.PeriodBalance || row.MonthlyBalance || 0;
              membersEquityTotals[idx] += balance;
            }
          });
        });
        
        accountData.forEach(row => {
          if (row.Year === selectedYear && row.Period === endingMonth) {
            const balance = row.PeriodBalance || row.MonthlyBalance || 0;
            membersEquityTotals[12] += balance;
          }
        });
        
        accountData.forEach(row => {
          if (row.Year === selectedYear - 1 && row.Period === endingMonth) {
            const balance = row.PeriodBalance || row.MonthlyBalance || 0;
            membersEquityTotals[13] += balance;
          }
        });
      });
      
      csvLines.push(`  Total Members' Equity,${membersEquityTotals.map(v => v === 0 ? 0 : v).join(',')}`);
      csvLines.push(','.repeat(headers.length - 1));
      
      // Retained Earnings subsection
      csvLines.push("----------Retained Earnings----------");
      const retainedEquityAccounts = allEquityAccounts.filter(acctName => categorizeEquityByAccountName(acctName) === 'retained');
      const retainedTotals = new Array(14).fill(0);
      
      // Aggregate all Retained Earnings accounts
      retainedEquityAccounts.forEach(accountName => {
        const accountData = classData.filter(row => row.AcctName === accountName);
        
        displayPeriods.forEach((period, idx) => {
          accountData.forEach(row => {
            if (row.Year === period.year && row.Period === period.period) {
              const balance = row.PeriodBalance || row.MonthlyBalance || 0;
              retainedTotals[idx] += balance;
            }
          });
        });
        
        accountData.forEach(row => {
          if (row.Year === selectedYear && row.Period === endingMonth) {
            const balance = row.PeriodBalance || row.MonthlyBalance || 0;
            retainedTotals[12] += balance;
          }
        });
        
        accountData.forEach(row => {
          if (row.Year === selectedYear - 1 && row.Period === endingMonth) {
            const balance = row.PeriodBalance || row.MonthlyBalance || 0;
            retainedTotals[13] += balance;
          }
        });
      });
      
      csvLines.push(`  Total Retained Earnings,${retainedTotals.map(v => v === 0 ? 0 : v).join(',')}`);
      
      // Add Year-to-date Net Income
      let netIncomeValues = new Array(14).fill(0);
      if (incomeStatementData && incomeStatementData.length > 0) {
        netIncomeValues = calculateNetIncomeTTM('PAS', incomeStatementData, selectedYear, endingMonth, displayPeriods);
        csvLines.push(`  Year-to-date Net Income,${netIncomeValues.join(',')}`);
      }
      
      // Calculate Total Equity - add all three components separately
      const totalEquityValues = membersEquityTotals.map((m, idx) => 
        m + retainedTotals[idx] + (typeof netIncomeValues[idx] === 'number' ? netIncomeValues[idx] : 0)
      );
      classTotals[accountClass] = totalEquityValues;
      
      csvLines.push(','.repeat(headers.length - 1));
      csvLines.push(`TOTAL EQUITY,${totalEquityValues.map(v => v === 0 ? 0 : v).join(',')}`);
    } else {
      // Write collected account type totals for Assets and Liabilities
      const accountTypeTotals = allAccountTypeTotals.get(accountClass);
      if (accountTypeTotals) {
        accountTypeTotals.forEach((typeTotals, accountType) => {
          csvLines.push(`  ${accountType},${typeTotals.map(v => v === 0 ? 0 : v).join(',')}`);
          typeTotals.forEach((val, idx) => {
            classTotals[accountClass][idx] += val;
          });
        });
      }
      
      // Add class total
      csvLines.push(`Total ${accountClass},${classTotals[accountClass].map(v => v === 0 ? 0 : v).join(',')}`);
    }
  });
  
  // Add Total Liabilities & Equity
  const totalLE = classTotals['Liabilities'].map((l, idx) => l + classTotals['Equity'][idx]);
  csvLines.push(','.repeat(headers.length - 1));
  csvLines.push(`Total Liabilities & Equity,${totalLE.map(v => v === 0 ? 0 : v).join(',')}`);

  return {
    title: 'PAS Consolidated BS Summary - TTM',
    csv: csvLines.join('\n')
  };
}

/**
 * Main processing function for BS Summary - TTM
 */
export function processBalanceSheetSummaryData(
  rawBSData: any[],
  selectedYear: number,
  endingMonth: number,
  incomeStatementData?: GLJournalEntry2[]
): Record<string, CompanyData2> {
  const companies = ['PCH', 'CHA', 'CLE', 'TRA'];
  const result: Record<string, CompanyData2> = {};

  // Process each company with summary view
  companies.forEach(entity => {
    result[entity] = processCompanyBalanceSheetSummary(entity, rawBSData, selectedYear, endingMonth, incomeStatementData);
  });

  // Create consolidated PAS data (PCH + CHA) with summary view
  result['PAS'] = processConsolidatedBalanceSheetSummary(rawBSData, selectedYear, endingMonth, incomeStatementData);

  return result;
}

// ============================================================================
// BS Summary Styled - FS03 (FS07 data with FS01-style A/L/E markers)
// ============================================================================

/**
 * Process BS Summary Styled for a single company
 * Uses A/L/E row markers for FS01-style visual formatting
 */
function processCompanyBSSummaryStyled(
  entity: string,
  rawBSData: any[],
  selectedYear: number,
  endingMonth: number,
  incomeStatementData?: GLJournalEntry2[]
): CompanyData2 {
  // Filter data for this company
  const companyData = rawBSData.filter(row => row.Entity === entity);
  
  // Generate 12-month trailing period
  const displayPeriods = generate12MonthPeriodBS(selectedYear, endingMonth);
  
  // Account classes in balance sheet order
  const accountClasses = ['Assets', 'Liabilities', 'Equity'];
  
  // Headers: Account ID, Account Type, 12 months (no YTD for styled report)
  const monthHeaders = displayPeriods.map(p => p.key);
  const headers = ['Account ID', 'Account', ...monthHeaders];
  
  let csvLines = [headers.join(',')];
  
  const classTotals: Record<string, number[]> = {};
  
  // First pass: collect all account type totals for Assets and Liabilities
  const allAccountTypeTotals: Map<string, Map<string, number[]>> = new Map();
  
  // Define cash sweep account IDs
  const CASH_ACCT_ID = '100000000';
  const LOC_ACCT_ID = '260000000';
  
  // Store AcctType names for these accounts when found
  let cashAcctType: string | null = null;
  let locAcctType: string | null = null;
  
  accountClasses.forEach(accountClass => {
    const classData = companyData.filter(row => row.AcctClass === accountClass);
    const accountTypes = [...new Set(classData.map(row => row.AcctType))].filter(Boolean);
    
    classTotals[accountClass] = new Array(12).fill(0); // 12 months only
    
    if (accountClass !== 'Equity') {
      // Collect account type totals for Assets and Liabilities
      const accountTypeTotals = new Map<string, number[]>();
      
      accountTypes.forEach(accountType => {
        const typeData = classData.filter(row => row.AcctType === accountType);
        const typeTotals = new Array(12).fill(0);
        
        // Check if this account type contains our cash or LOC accounts
        typeData.forEach(row => {
          const acctId = (row.AcctId || '').toString().trim();
          if (acctId === CASH_ACCT_ID) {
            cashAcctType = accountType;
          } else if (acctId === LOC_ACCT_ID) {
            locAcctType = accountType;
          }
        });
        
        // Process 12 months of data
        displayPeriods.forEach((period, idx) => {
          typeData.forEach(row => {
            if (row.Year === period.year && row.Period === period.period) {
              let balance = row.PeriodBalance || row.MonthlyBalance || 0;
              
              // Apply negative multiplier for contra asset accounts
              if (accountClass === 'Assets' && isContraAssetAccount(accountType)) {
                balance = -balance;
              }
              
              typeTotals[idx] += balance;
            }
          });
        });
        
        // Store if it has any non-zero values
        const hasNonZeroBalance = typeTotals.some(v => v !== 0);
        if (hasNonZeroBalance) {
          accountTypeTotals.set(accountType, typeTotals);
        }
      });
      
      allAccountTypeTotals.set(accountClass, accountTypeTotals);
    }
  });
  
  // Apply cash sweep: transfer negative cash to Nicolet LOC
  const assetsMap = allAccountTypeTotals.get('Assets');
  const liabilitiesMap = allAccountTypeTotals.get('Liabilities');
  if (assetsMap && liabilitiesMap) {
    applyCashSweep(assetsMap, liabilitiesMap, cashAcctType, locAcctType);
  }
  
  // Second pass: write CSV lines with unified markers
  // Unified marker system: [HEADER], [SUBHEADER], [SUBTOTAL], [TOTAL]
  accountClasses.forEach(accountClass => {
    const classData = companyData.filter(row => row.AcctClass === accountClass);
    
    // Special handling for Equity section with subsections
    if (accountClass === 'Equity') {
      // Section header - unified [HEADER] marker
      csvLines.push(`[HEADER],EQUITY`);
      // Get all unique accounts in Equity class
      const allEquityAccounts = [...new Set(classData.map(row => row.AcctName))].filter(Boolean);
      
      // Members' Equity subsection - unified [SUBHEADER] marker
      csvLines.push(`[SUBHEADER],  Members' Equity`);
      const membersEquityAccounts = allEquityAccounts.filter(acctName => categorizeEquityByAccountName(acctName) === 'members');
      const membersEquityTotals = new Array(12).fill(0);
      
      // Aggregate all Members' Equity accounts
      membersEquityAccounts.forEach(accountName => {
        const accountData = classData.filter(row => row.AcctName === accountName);
        
        displayPeriods.forEach((period, idx) => {
          accountData.forEach(row => {
            if (row.Year === period.year && row.Period === period.period) {
              const balance = row.PeriodBalance || row.MonthlyBalance || 0;
              membersEquityTotals[idx] += balance;
            }
          });
        });
      });
      
      csvLines.push(`[SUBTOTAL],  Total Members' Equity,${membersEquityTotals.map(v => v === 0 ? 0 : v).join(',')}`);
      
      // Retained Earnings subsection - unified [SUBHEADER] marker
      csvLines.push(`[SUBHEADER],  Retained Earnings`);
      const retainedEquityAccounts = allEquityAccounts.filter(acctName => categorizeEquityByAccountName(acctName) === 'retained');
      const retainedTotals = new Array(12).fill(0);
      
      // Aggregate all Retained Earnings accounts
      retainedEquityAccounts.forEach(accountName => {
        const accountData = classData.filter(row => row.AcctName === accountName);
        
        displayPeriods.forEach((period, idx) => {
          accountData.forEach(row => {
            if (row.Year === period.year && row.Period === period.period) {
              const balance = row.PeriodBalance || row.MonthlyBalance || 0;
              retainedTotals[idx] += balance;
            }
          });
        });
      });
      
      csvLines.push(`[SUBTOTAL],  Total Retained Earnings,${retainedTotals.map(v => v === 0 ? 0 : v).join(',')}`);

      // Add Year-to-date Net Income
      let netIncomeValues = new Array(12).fill(0);
      if (incomeStatementData && incomeStatementData.length > 0) {
        netIncomeValues = calculateNetIncomeTTM(entity, incomeStatementData, selectedYear, endingMonth, displayPeriods);
        csvLines.push(`,  Year-to-date Net Income,${netIncomeValues.join(',')}`);
      }
      
      // Calculate Total Equity - add all three components separately
      const totalEquityValues = membersEquityTotals.map((m, idx) => 
        m + retainedTotals[idx] + (typeof netIncomeValues[idx] === 'number' ? netIncomeValues[idx] : 0)
      );
      classTotals[accountClass] = totalEquityValues;
      
      csvLines.push(`[TOTAL],TOTAL EQUITY,${totalEquityValues.map(v => v === 0 ? 0 : v).join(',')}`);
    } else {
      // Section header - unified [HEADER] marker
      const headerLabel = accountClass.toUpperCase();
      csvLines.push(`[HEADER],${headerLabel}`);
      
      // Write account type headers with individual account details
      const accountTypeTotals = allAccountTypeTotals.get(accountClass);
      const classData = companyData.filter(row => row.AcctClass === accountClass);
      
      if (accountTypeTotals) {
        accountTypeTotals.forEach((typeTotals, accountType) => {
          // Account type sub-header - unified [SUBHEADER] marker
          csvLines.push(`[SUBHEADER],  ${accountType}`);
          
          // Get all individual accounts for this type
          const typeData = classData.filter(row => row.AcctType === accountType);
          const accountNames = [...new Set(typeData.map(row => row.AcctName))].filter(Boolean);
          
          // Process each individual account
          accountNames.forEach(accountName => {
            const accountData = typeData.filter(row => row.AcctName === accountName);
            const accountId = accountData[0]?.AcctId || '';
            const accountValues = new Array(12).fill(0);
            
            displayPeriods.forEach((period, idx) => {
              accountData.forEach(row => {
                if (row.Year === period.year && row.Period === period.period) {
                  let balance = row.PeriodBalance || row.MonthlyBalance || 0;
                  // Apply negative multiplier for contra asset accounts
                  if (accountClass === 'Assets' && isContraAssetAccount(accountType)) {
                    balance = -balance;
                  }
                  accountValues[idx] += balance;
                }
              });
            });
            
            // Only output accounts with at least one non-zero value
            const hasNonZero = accountValues.some(v => v !== 0);
            if (hasNonZero) {
              csvLines.push(`${accountId},    ${accountName},${accountValues.map(v => v === 0 ? 0 : v).join(',')}`);
            }
          });
          
          // Account type subtotal - unified [SUBTOTAL] marker
          csvLines.push(`[SUBTOTAL],  Total ${accountType},${typeTotals.map(v => v === 0 ? 0 : v).join(',')}`);
          typeTotals.forEach((val, idx) => {
            classTotals[accountClass][idx] += val;
          });
        });
      }
      
      // Add class total - unified [MARGIN] marker for amber styling
      csvLines.push(`[MARGIN],Total ${accountClass},${classTotals[accountClass].map(v => v === 0 ? 0 : v).join(',')}`);
    }
  });
  
  // Add Total Liabilities & Equity
  const totalLE = classTotals['Liabilities'].map((l, idx) => l + classTotals['Equity'][idx]);
  csvLines.push(`[MARGIN],TOTAL LIABILITIES AND EQUITY,${totalLE.map(v => v === 0 ? 0 : v).join(',')}`);

  return {
    title: `${entity} - Balance Sheet Summary`,
    csv: csvLines.join('\n')
  };
}

/**
 * Process consolidated BS Summary Styled for PAS (PCH + CHA)
 */
function processConsolidatedBSSummaryStyled(
  rawBSData: any[],
  selectedYear: number,
  endingMonth: number,
  incomeStatementData?: GLJournalEntry2[]
): CompanyData2 {
  // Combine PCH and CHA data
  const consolidatedData = rawBSData.filter(row => row.Entity === 'PCH' || row.Entity === 'CHA');
  
  // Group by account to combine PCH and CHA balances
  const groupedData: Record<string, any> = {};
  
  consolidatedData.forEach(row => {
    const key = `${row.AcctClass}-${row.AcctType}-${row.AcctName}-${row.AcctId}-${row.Year}-${row.Period}`;
    
    if (!groupedData[key]) {
      groupedData[key] = {
        Entity: 'PAS',
        AcctClass: row.AcctClass,
        AcctType: row.AcctType,
        AcctName: row.AcctName,
        AcctId: row.AcctId,
        Year: row.Year,
        Period: row.Period,
        PeriodBalance: 0,
        MonthlyBalance: 0
      };
    }
    
    groupedData[key].PeriodBalance += (row.PeriodBalance || 0);
    groupedData[key].MonthlyBalance += (row.MonthlyBalance || 0);
  });
  
  const pasData = Object.values(groupedData);
  
  // Generate 12-month trailing period
  const displayPeriods = generate12MonthPeriodBS(selectedYear, endingMonth);
  
  // Account classes in balance sheet order
  const accountClasses = ['Assets', 'Liabilities', 'Equity'];
  
  // Headers
  const monthHeaders = displayPeriods.map(p => p.key);
  const headers = ['Account ID', 'Account', ...monthHeaders];
  
  let csvLines = [headers.join(',')];
  
  const classTotals: Record<string, number[]> = {};
  
  // First pass: collect all account type totals for Assets and Liabilities
  const allAccountTypeTotals: Map<string, Map<string, number[]>> = new Map();
  
  // Define cash sweep account IDs
  const CASH_ACCT_ID = '100000000';
  const LOC_ACCT_ID = '260000000';
  
  // Store AcctType names for these accounts when found
  let cashAcctType: string | null = null;
  let locAcctType: string | null = null;
  
  accountClasses.forEach(accountClass => {
    const classData = pasData.filter(row => row.AcctClass === accountClass);
    const accountTypes = [...new Set(classData.map(row => row.AcctType))].filter(Boolean);
    
    classTotals[accountClass] = new Array(12).fill(0);
    
    if (accountClass !== 'Equity') {
      // Collect account type totals for Assets and Liabilities
      const accountTypeTotals = new Map<string, number[]>();
      
      accountTypes.forEach(accountType => {
        const typeData = classData.filter(row => row.AcctType === accountType);
        const typeTotals = new Array(12).fill(0);
        
        // Check if this account type contains our cash or LOC accounts
        typeData.forEach(row => {
          const acctId = (row.AcctId || '').toString().trim();
          if (acctId === CASH_ACCT_ID) {
            cashAcctType = accountType;
          } else if (acctId === LOC_ACCT_ID) {
            locAcctType = accountType;
          }
        });
        
        // Process 12 months of data
        displayPeriods.forEach((period, idx) => {
          typeData.forEach(row => {
            if (row.Year === period.year && row.Period === period.period) {
              let balance = row.PeriodBalance || row.MonthlyBalance || 0;
              
              // Apply negative multiplier for contra asset accounts
              if (accountClass === 'Assets' && isContraAssetAccount(accountType)) {
                balance = -balance;
              }
              
              typeTotals[idx] += balance;
            }
          });
        });
        
        // Store if it has any non-zero values
        const hasNonZeroBalance = typeTotals.some(v => v !== 0);
        if (hasNonZeroBalance) {
          accountTypeTotals.set(accountType, typeTotals);
        }
      });
      
      allAccountTypeTotals.set(accountClass, accountTypeTotals);
    }
  });
  
  // Apply cash sweep: transfer negative cash to Nicolet LOC
  const assetsMap = allAccountTypeTotals.get('Assets');
  const liabilitiesMap = allAccountTypeTotals.get('Liabilities');
  if (assetsMap && liabilitiesMap) {
    applyCashSweep(assetsMap, liabilitiesMap, cashAcctType, locAcctType);
  }
  
  // Second pass: write CSV lines with unified markers
  // Unified marker system: [HEADER], [SUBHEADER], [SUBTOTAL], [TOTAL]
  accountClasses.forEach(accountClass => {
    const classData = pasData.filter(row => row.AcctClass === accountClass);
    
    // Special handling for Equity section with subsections
    if (accountClass === 'Equity') {
      // Section header - unified [HEADER] marker
      csvLines.push(`[HEADER],EQUITY`);
      
      // Get all unique accounts in Equity class
      const allEquityAccounts = [...new Set(classData.map(row => row.AcctName))].filter(Boolean);
      
      // Members' Equity subsection - unified [SUBHEADER] marker
      csvLines.push(`[SUBHEADER],  Members' Equity`);
      const membersEquityAccounts = allEquityAccounts.filter(acctName => categorizeEquityByAccountName(acctName) === 'members');
      const membersEquityTotals = new Array(12).fill(0);
      
      // Aggregate all Members' Equity accounts
      membersEquityAccounts.forEach(accountName => {
        const accountData = classData.filter(row => row.AcctName === accountName);
        
        displayPeriods.forEach((period, idx) => {
          accountData.forEach(row => {
            if (row.Year === period.year && row.Period === period.period) {
              const balance = row.PeriodBalance || row.MonthlyBalance || 0;
              membersEquityTotals[idx] += balance;
            }
          });
        });
      });
      
      csvLines.push(`[SUBTOTAL],  Total Members' Equity,${membersEquityTotals.map(v => v === 0 ? 0 : v).join(',')}`);
      
      // Retained Earnings subsection - unified [SUBHEADER] marker
      csvLines.push(`[SUBHEADER],  Retained Earnings`);
      const retainedEquityAccounts = allEquityAccounts.filter(acctName => categorizeEquityByAccountName(acctName) === 'retained');
      const retainedTotals = new Array(12).fill(0);
      
      // Aggregate all Retained Earnings accounts
      retainedEquityAccounts.forEach(accountName => {
        const accountData = classData.filter(row => row.AcctName === accountName);
        
        displayPeriods.forEach((period, idx) => {
          accountData.forEach(row => {
            if (row.Year === period.year && row.Period === period.period) {
              const balance = row.PeriodBalance || row.MonthlyBalance || 0;
              retainedTotals[idx] += balance;
            }
          });
        });
      });
      
      csvLines.push(`[SUBTOTAL],  Total Retained Earnings,${retainedTotals.map(v => v === 0 ? 0 : v).join(',')}`);
      
      // Add Year-to-date Net Income
      let netIncomeValues = new Array(12).fill(0);
      if (incomeStatementData && incomeStatementData.length > 0) {
        netIncomeValues = calculateNetIncomeTTM('PAS', incomeStatementData, selectedYear, endingMonth, displayPeriods);
        csvLines.push(`,  Year-to-date Net Income,${netIncomeValues.join(',')}`);
      }
      
      // Calculate Total Equity - add all three components separately
      const totalEquityValues = membersEquityTotals.map((m, idx) => 
        m + retainedTotals[idx] + (typeof netIncomeValues[idx] === 'number' ? netIncomeValues[idx] : 0)
      );
      classTotals[accountClass] = totalEquityValues;
      
      csvLines.push(`[MARGIN],TOTAL EQUITY,${totalEquityValues.map(v => v === 0 ? 0 : v).join(',')}`);
    } else {
      // Section header - unified [HEADER] marker
      const headerLabel = accountClass.toUpperCase();
      csvLines.push(`[HEADER],${headerLabel}`);
      
      // Write account type headers with individual account details
      const accountTypeTotals = allAccountTypeTotals.get(accountClass);
      const classData = pasData.filter(row => row.AcctClass === accountClass);
      
      if (accountTypeTotals) {
        accountTypeTotals.forEach((typeTotals, accountType) => {
          // Account type sub-header - unified [SUBHEADER] marker
          csvLines.push(`[SUBHEADER],  ${accountType}`);
          
          // Get all individual accounts for this type
          const typeData = classData.filter(row => row.AcctType === accountType);
          const accountNames = [...new Set(typeData.map(row => row.AcctName))].filter(Boolean);
          
          // Process each individual account
          accountNames.forEach(accountName => {
            const accountData = typeData.filter(row => row.AcctName === accountName);
            const accountId = accountData[0]?.AcctId || '';
            const accountValues = new Array(12).fill(0);
            
            displayPeriods.forEach((period, idx) => {
              accountData.forEach(row => {
                if (row.Year === period.year && row.Period === period.period) {
                  let balance = row.PeriodBalance || row.MonthlyBalance || 0;
                  // Apply negative multiplier for contra asset accounts
                  if (accountClass === 'Assets' && isContraAssetAccount(accountType)) {
                    balance = -balance;
                  }
                  accountValues[idx] += balance;
                }
              });
            });
            
            // Only output accounts with at least one non-zero value
            const hasNonZero = accountValues.some(v => v !== 0);
            if (hasNonZero) {
              csvLines.push(`${accountId},    ${accountName},${accountValues.map(v => v === 0 ? 0 : v).join(',')}`);
            }
          });
          
          // Account type subtotal - unified [SUBTOTAL] marker
          csvLines.push(`[SUBTOTAL],  Total ${accountType},${typeTotals.map(v => v === 0 ? 0 : v).join(',')}`);
          typeTotals.forEach((val, idx) => {
            classTotals[accountClass][idx] += val;
          });
        });
      }
      
      // Add class total - unified [MARGIN] marker for amber styling
      csvLines.push(`[MARGIN],Total ${accountClass},${classTotals[accountClass].map(v => v === 0 ? 0 : v).join(',')}`);
    }
  });
  
  // Add Total Liabilities & Equity
  const totalLE = classTotals['Liabilities'].map((l, idx) => l + classTotals['Equity'][idx]);
  csvLines.push(`[MARGIN],TOTAL LIABILITIES AND EQUITY,${totalLE.map(v => v === 0 ? 0 : v).join(',')}`);

  return {
    title: `PAS - Balance Sheet Summary`,
    csv: csvLines.join('\n')
  };
}

/**
 * Main processing function for BS Summary Styled - FS03
 * Uses FS07 data structure with FS01-style A/L/E markers for visual formatting
 */
export function processBalanceSheetSummaryStyled(
  rawBSData: any[],
  selectedYear: number,
  endingMonth: number,
  incomeStatementData?: GLJournalEntry2[]
): Record<string, CompanyData2> {
  const companies = ['PCH', 'CHA', 'CLE', 'TRA'];
  const result: Record<string, CompanyData2> = {};

  // Process each company with styled summary view
  companies.forEach(entity => {
    result[entity] = processCompanyBSSummaryStyled(entity, rawBSData, selectedYear, endingMonth, incomeStatementData);
  });

  // Create consolidated PAS data (PCH + CHA) with styled summary view
  result['PAS'] = processConsolidatedBSSummaryStyled(rawBSData, selectedYear, endingMonth, incomeStatementData);

  return result;
}

/**
 * Process detailed balance sheet for a single company (single period, non-TTM)
 */
function processDetailedCompanyBalanceSheet(
  entity: string,
  rawBSData: any[],
  selectedYear: number,
  endingMonth: number,
  incomeStatementData?: GLJournalEntry2[]
): CompanyData2 {
  // Filter data for this company
  const companyData = rawBSData.filter(row => row.Entity === entity);
  
  // Account classes in balance sheet order
  const accountClasses = ['Assets', 'Liabilities', 'Equity'];
  
  // Headers: Account ID, Account, Balance (3 columns only)
  const headers = ['Account ID', 'Account', 'Balance'];
  
  let csvLines = [headers.join(',')];
  
  const classTotals: Record<string, number> = {};
  
  // Cash sweep constants
  const CASH_ACCT_ID = '100000000';
  const LOC_ACCT_ID = '260000000';
  
  // Track account values for cash sweep
  const accountValuesMap = new Map<string, { accountId: string; accountName: string; accountType: string; accountClass: string; balance: number; hasData: boolean }>();
  
  // Store equity lines separately to write after Assets and Liabilities
  let equityLines: string[] = [];
  
  accountClasses.forEach(accountClass => {
    const classData = companyData.filter(row => row.AcctClass === accountClass);
    
    if (classData.length === 0) {
      return;
    }
    
    classTotals[accountClass] = 0;
    
    if (accountClass === 'Equity') {
      // Special handling for Equity section with Members' Equity and Retained Earnings
      // Store in equityLines instead of csvLines to write after Assets and Liabilities
      equityLines.push('EQUITY,,');
      
      const allEquityAccounts = [...new Set(classData.map(row => row.AcctName))].filter(Boolean);
      
      // Members' Equity subsection
      equityLines.push(',---------- Members\' Equity ----------,');
      const membersEquityAccounts = allEquityAccounts.filter(acctName => categorizeEquityByAccountName(acctName) === 'members');
      let membersEquityTotal = 0;
      
      // Process each account as a simple line item (no grouping by type)
      membersEquityAccounts.forEach(accountName => {
        const accountData = classData.filter(row => row.AcctName === accountName);
        const accountId = accountData[0]?.AcctId || '';
        const accountType = accountData[0]?.AcctType || '';
        
        const periodData = accountData.find(d => d.Year === selectedYear && d.Period === endingMonth);
        const balance = periodData ? (periodData.PeriodBalance || periodData.MonthlyBalance || 0) : 0;
        
        if (balance !== 0) {
          equityLines.push(`${accountId},${accountName},${balance === 0 ? 0 : balance}`);
          membersEquityTotal += balance;
        }
      });
      
      equityLines.push(',');
      equityLines.push(`,Total Members' Equity,${membersEquityTotal === 0 ? 0 : membersEquityTotal}`);
      equityLines.push(',');
      
      // Retained Earnings subsection
      equityLines.push(',---------- Retained Earnings ----------,');
      const retainedEquityAccounts = allEquityAccounts.filter(acctName => categorizeEquityByAccountName(acctName) === 'retained');
      let retainedTotal = 0;
      
      // Process each account as a simple line item (no grouping by type)
      retainedEquityAccounts.forEach(accountName => {
        const accountData = classData.filter(row => row.AcctName === accountName);
        const accountId = accountData[0]?.AcctId || '';
        const accountType = accountData[0]?.AcctType || '';
        
        const periodData = accountData.find(d => d.Year === selectedYear && d.Period === endingMonth);
        const balance = periodData ? (periodData.PeriodBalance || periodData.MonthlyBalance || 0) : 0;
        
        if (balance !== 0) {
          equityLines.push(`${accountId},${accountName},${balance === 0 ? 0 : balance}`);
          retainedTotal += balance;
        }
      });
      
      equityLines.push(',');
      equityLines.push(`,Total Retained Earnings,${retainedTotal === 0 ? 0 : retainedTotal}`);
      
      // Add Year-to-date Net Income (cumulative from Jan to endingMonth)
      if (incomeStatementData && incomeStatementData.length > 0) {
        let netIncome = 0;
        for (let m = 1; m <= endingMonth; m++) {
          netIncome += calculateNetIncomeForPeriod(entity, incomeStatementData, selectedYear, m);
        }
        
        equityLines.push(`,Year-to-date Net Income,${netIncome === 0 ? 0 : netIncome}`);
        retainedTotal += netIncome;
      }
      equityLines.push(',');
      
      const totalEquity = membersEquityTotal + retainedTotal;
      equityLines.push(`,TOTAL EQUITY,${totalEquity === 0 ? 0 : totalEquity}`);
      classTotals[accountClass] = totalEquity;
    } else {
      // Standard processing for Assets and Liabilities
      // Collect account data first (don't write CSV yet)
      const accountTypes = [...new Set(classData.map(row => row.AcctType))].filter(Boolean);
      
      accountTypes.forEach(accountType => {
        const typeData = classData.filter(row => row.AcctType === accountType);
        const accountNames = [...new Set(typeData.map(row => row.AcctName))].filter(Boolean);
        
        accountNames.forEach(accountName => {
          const accountData = typeData.filter(row => row.AcctName === accountName);
          const accountId = (accountData[0]?.AcctId || '').toString().trim();
          
          const periodData = accountData.find(d => d.Year === selectedYear && d.Period === endingMonth);
          let balance = periodData ? (periodData.PeriodBalance || periodData.MonthlyBalance || 0) : 0;
          
          // Apply negative multiplier for contra asset accounts
          if (accountClass === 'Assets' && isContraAssetAccount(accountType)) {
            balance = -balance;
          }
          
          // Store in map for cash sweep
          const key = `${accountClass}-${accountId}-${accountName}`;
          accountValuesMap.set(key, {
            accountId,
            accountName,
            accountType,
            accountClass,
            balance,
            hasData: balance !== 0
          });
        });
      });
    }
    
    csvLines.push(',');
  });
  
  // Apply cash sweep to collected data
  let cashAccount: { accountId: string; accountName: string; accountType: string; balance: number } | null = null;
  let locAccount: { accountId: string; accountName: string; accountType: string; balance: number } | null = null;
  
  accountValuesMap.forEach((account, key) => {
    if (account.accountId === CASH_ACCT_ID && account.accountClass === 'Assets') {
      cashAccount = account;
    }
    if (account.accountId === LOC_ACCT_ID && account.accountClass === 'Liabilities') {
      locAccount = account;
    }
  });
  
  // Apply sweep: if cash is negative, zero it and add to LOC
  if (cashAccount && cashAccount.balance < 0) {
    const deficit = -cashAccount.balance;
    
    // Add to LOC
    if (locAccount) {
      locAccount.balance += deficit;
      // Update hasData in map
      accountValuesMap.forEach((account, key) => {
        if (account.accountId === LOC_ACCT_ID && account.accountClass === 'Liabilities') {
          account.hasData = true;
        }
      });
    } else {
      // Create LOC account if it doesn't exist
      const key = `Liabilities-${LOC_ACCT_ID}-Nicolet LOC`;
      const newLocAccount = {
        accountId: LOC_ACCT_ID,
        accountName: 'Nicolet LOC',
        accountType: 'Line of Credit',
        accountClass: 'Liabilities',
        balance: deficit,
        hasData: true
      };
      accountValuesMap.set(key, newLocAccount);
    }
    
    // Zero out cash
    cashAccount.balance = 0;
    // Update hasData in map
    accountValuesMap.forEach((account, key) => {
      if (account.accountId === CASH_ACCT_ID && account.accountClass === 'Assets') {
        account.hasData = false;
      }
    });
  }
  
  // Now write CSV for Assets and Liabilities using the adjusted values
  ['Assets', 'Liabilities'].forEach(accountClass => {
    const classData = companyData.filter(row => row.AcctClass === accountClass);
    const accountTypes = [...new Set(classData.map(row => row.AcctType))].filter(Boolean);
    
    csvLines.push(accountClass.toUpperCase() + ',,');
    
    classTotals[accountClass] = 0;
    
    accountTypes.forEach(accountType => {
      let typeTotal = 0;
      const accountLines: string[] = [];
      
      // Get accounts for this type
      accountValuesMap.forEach((account, key) => {
        if (account.accountClass === accountClass && account.accountType === accountType && account.hasData) {
          accountLines.push(`${account.accountId},"    ${account.accountName}",${account.balance === 0 ? 0 : account.balance}`);
          typeTotal += account.balance;
        }
      });
      
      // Only add header and content if there are account lines
      if (accountLines.length > 0) {
        csvLines.push(`,  ${accountType},`);
        accountLines.forEach(line => csvLines.push(line));
        csvLines.push(`,  Total ${accountType},${typeTotal === 0 ? 0 : typeTotal}`);
        classTotals[accountClass] += typeTotal;
      }
    });
    
    csvLines.push(`,Total ${accountClass},${classTotals[accountClass] === 0 ? 0 : classTotals[accountClass]}`);
    csvLines.push(',');
  });
  
  // Now write the Equity section (stored earlier) after Assets and Liabilities
  equityLines.forEach(line => csvLines.push(line));
  csvLines.push(',');
  
  // Add Total Liabilities & Equity
  const totalLE = (classTotals['Liabilities'] || 0) + (classTotals['Equity'] || 0);
  csvLines.push(',');
  csvLines.push(`,TOTAL LIABILITIES AND EQUITY,${totalLE === 0 ? 0 : totalLE}`);
  
  const csv = csvLines.join('\n');
  const title = `${entity} - Balance Sheet Detail - As of Period Ending ${getMonthName(endingMonth)} ${selectedYear}`;
  
  return { title, csv };
}

/**
 * Process detailed consolidated balance sheet for PAS (PCH + CHA) - single period
 */
function processDetailedConsolidatedBalanceSheet(
  rawBSData: any[],
  selectedYear: number,
  endingMonth: number,
  incomeStatementData?: GLJournalEntry2[]
): CompanyData2 {
  // Filter for PCH and CHA
  const pasData = rawBSData.filter(row => row.Entity === 'PCH' || row.Entity === 'CHA');
  
  // Account classes in balance sheet order
  const accountClasses = ['Assets', 'Liabilities', 'Equity'];
  
  // Headers: Account ID, Account, Balance (3 columns only)
  const headers = ['Account ID', 'Account', 'Balance'];
  
  let csvLines = [headers.join(',')];
  
  const classTotals: Record<string, number> = {};
  
  // Cash sweep constants
  const CASH_ACCT_ID = '100000000';
  const LOC_ACCT_ID = '260000000';
  
  // Track account values for cash sweep
  const accountValuesMap = new Map<string, { accountId: string; accountName: string; accountType: string; accountClass: string; balance: number; hasData: boolean }>();
  
  // Track entity-level cash and LOC balances for per-entity cash sweep
  const entityCashBalances: Record<string, number> = {};
  const entityLocBalances: Record<string, number> = {};
  
  // Store equity lines separately to write after Assets and Liabilities
  let equityLines: string[] = [];
  
  accountClasses.forEach(accountClass => {
    const classData = pasData.filter(row => row.AcctClass === accountClass);
    
    if (classData.length === 0) {
      return;
    }
    
    classTotals[accountClass] = 0;
    
    if (accountClass === 'Equity') {
      // Special handling for Equity section with Members' Equity and Retained Earnings
      // Store in equityLines instead of csvLines to write after Assets and Liabilities
      equityLines.push('EQUITY,,');
      
      const allEquityAccounts = [...new Set(classData.map(row => row.AcctName))].filter(Boolean);
      
      // Members' Equity subsection
      equityLines.push(',---------- Members\' Equity ----------,');
      const membersEquityAccounts = allEquityAccounts.filter(acctName => categorizeEquityByAccountName(acctName) === 'members');
      let membersEquityTotal = 0;
      
      // Process each account as a simple line item (no grouping by type)
      membersEquityAccounts.forEach(accountName => {
        const accountData = classData.filter(row => row.AcctName === accountName);
        const accountId = accountData[0]?.AcctId || '';
        const accountType = accountData[0]?.AcctType || '';
        
        // Aggregate balances across PCH and CHA
        let balance = 0;
        ['PCH', 'CHA'].forEach(entity => {
          const entityData = accountData.filter(d => d.Entity === entity);
          const periodData = entityData.find(d => d.Year === selectedYear && d.Period === endingMonth);
          if (periodData) {
            balance += (periodData.PeriodBalance || periodData.MonthlyBalance || 0);
          }
        });
        
        if (balance !== 0) {
          equityLines.push(`${accountId},${accountName},${balance === 0 ? 0 : balance}`);
          membersEquityTotal += balance;
        }
      });
      
      equityLines.push(',');
      equityLines.push(`,Total Members' Equity,${membersEquityTotal === 0 ? 0 : membersEquityTotal}`);
      equityLines.push(',');
      
      // Retained Earnings subsection
      equityLines.push(',---------- Retained Earnings ----------,');
      const retainedEquityAccounts = allEquityAccounts.filter(acctName => categorizeEquityByAccountName(acctName) === 'retained');
      let retainedTotal = 0;
      
      // Process each account as a simple line item (no grouping by type)
      retainedEquityAccounts.forEach(accountName => {
        const accountData = classData.filter(row => row.AcctName === accountName);
        const accountId = accountData[0]?.AcctId || '';
        const accountType = accountData[0]?.AcctType || '';
        
        // Aggregate balances across PCH and CHA
        let balance = 0;
        ['PCH', 'CHA'].forEach(entity => {
          const entityData = accountData.filter(d => d.Entity === entity);
          const periodData = entityData.find(d => d.Year === selectedYear && d.Period === endingMonth);
          if (periodData) {
            balance += (periodData.PeriodBalance || periodData.MonthlyBalance || 0);
          }
        });
        
        if (balance !== 0) {
          equityLines.push(`${accountId},${accountName},${balance === 0 ? 0 : balance}`);
          retainedTotal += balance;
        }
      });
      
      equityLines.push(',');
      equityLines.push(`,Total Retained Earnings,${retainedTotal === 0 ? 0 : retainedTotal}`);
      
      // Add Year-to-date Net Income (cumulative from Jan to endingMonth, aggregated PCH + CHA)
      // Use PCH + CHA separately (not 'PAS') to avoid IC eliminations that would break BS balance
      if (incomeStatementData && incomeStatementData.length > 0) {
        let netIncome = 0;
        for (let m = 1; m <= endingMonth; m++) {
          netIncome += calculateNetIncomeForPeriod('PCH', incomeStatementData, selectedYear, m);
          netIncome += calculateNetIncomeForPeriod('CHA', incomeStatementData, selectedYear, m);
        }
        
        equityLines.push(`,Year-to-date Net Income,${netIncome === 0 ? 0 : netIncome}`);
        retainedTotal += netIncome;
      }
      equityLines.push(',');
      
      const totalEquity = membersEquityTotal + retainedTotal;
      equityLines.push(`,TOTAL EQUITY,${totalEquity === 0 ? 0 : totalEquity}`);
      classTotals[accountClass] = totalEquity;
    } else {
      // Standard processing for Assets and Liabilities
      // Collect account data first (don't write CSV yet)
      const accountTypes = [...new Set(classData.map(row => row.AcctType))].filter(Boolean);
      
      accountTypes.forEach(accountType => {
        const typeData = classData.filter(row => row.AcctType === accountType);
        const accountNames = [...new Set(typeData.map(row => row.AcctName))].filter(Boolean);
        
        accountNames.forEach(accountName => {
          const accountData = typeData.filter(row => row.AcctName === accountName);
          const accountId = (accountData[0]?.AcctId || '').toString().trim();
          
          // Apply cash sweep at entity level before consolidation
          // This ensures PAS = PCH + CHA exactly
          let balance = 0;
          ['PCH', 'CHA'].forEach(entity => {
            const entityData = accountData.filter(d => d.Entity === entity);
            const periodData = entityData.find(d => d.Year === selectedYear && d.Period === endingMonth);
            if (periodData) {
              let entityBalance = periodData.PeriodBalance || periodData.MonthlyBalance || 0;
              
              // Apply negative multiplier for contra asset accounts at entity level
              if (accountClass === 'Assets' && isContraAssetAccount(accountType)) {
                entityBalance = -entityBalance;
              }
              
              // Track entity-level cash and LOC for sweep
              if (accountId === CASH_ACCT_ID && accountClass === 'Assets') {
                entityCashBalances[entity] = (entityCashBalances[entity] || 0) + entityBalance;
              } else if (accountId === LOC_ACCT_ID && accountClass === 'Liabilities') {
                entityLocBalances[entity] = (entityLocBalances[entity] || 0) + entityBalance;
              }
              
              balance += entityBalance;
            }
          });
          
          // Skip contra asset adjustment here since we did it per-entity above
          // Store in map for cash sweep (will be adjusted after entity-level sweep)
          const key = `${accountClass}-${accountId}-${accountName}`;
          accountValuesMap.set(key, {
            accountId,
            accountName,
            accountType,
            accountClass,
            balance,
            hasData: balance !== 0
          });
        });
      });
    }
    
    csvLines.push(',');
  });
  
  // Apply cash sweep at entity level (PCH and CHA separately)
  // This ensures PAS totals = PCH totals + CHA totals exactly
  let totalCashAdjustment = 0;
  let totalLocAdjustment = 0;
  
  ['PCH', 'CHA'].forEach(entity => {
    const entityCash = entityCashBalances[entity] || 0;
    if (entityCash < 0) {
      const deficit = -entityCash;
      totalCashAdjustment += deficit; // Amount to subtract from consolidated cash
      totalLocAdjustment += deficit;  // Amount to add to consolidated LOC
    }
  });
  
  // Apply adjustments to consolidated values
  if (totalCashAdjustment > 0) {
    // Adjust cash account
    accountValuesMap.forEach((account, key) => {
      if (account.accountId === CASH_ACCT_ID && account.accountClass === 'Assets') {
        account.balance += totalCashAdjustment; // Add back the negative (zeroing entity deficits)
        account.hasData = account.balance !== 0;
      }
    });
    
    // Adjust LOC account
    let locFound = false;
    accountValuesMap.forEach((account, key) => {
      if (account.accountId === LOC_ACCT_ID && account.accountClass === 'Liabilities') {
        account.balance += totalLocAdjustment;
        account.hasData = true;
        locFound = true;
      }
    });
    
    // Create LOC account if it doesn't exist
    if (!locFound) {
      const key = `Liabilities-${LOC_ACCT_ID}-Nicolet LOC`;
      accountValuesMap.set(key, {
        accountId: LOC_ACCT_ID,
        accountName: 'Nicolet LOC',
        accountType: 'Line of Credit',
        accountClass: 'Liabilities',
        balance: totalLocAdjustment,
        hasData: true
      });
    }
  }
  
  // Now write CSV for Assets and Liabilities using the adjusted values
  ['Assets', 'Liabilities'].forEach(accountClass => {
    const classData = pasData.filter(row => row.AcctClass === accountClass);
    const accountTypes = [...new Set(classData.map(row => row.AcctType))].filter(Boolean);
    
    csvLines.push(accountClass.toUpperCase() + ',,');
    
    classTotals[accountClass] = 0;
    
    accountTypes.forEach(accountType => {
      let typeTotal = 0;
      const accountLines: string[] = [];
      
      // Get accounts for this type
      accountValuesMap.forEach((account, key) => {
        if (account.accountClass === accountClass && account.accountType === accountType && account.hasData) {
          accountLines.push(`${account.accountId},"    ${account.accountName}",${account.balance === 0 ? 0 : account.balance}`);
          typeTotal += account.balance;
        }
      });
      
      // Only add header and content if there are account lines
      if (accountLines.length > 0) {
        csvLines.push(`,  ${accountType},`);
        accountLines.forEach(line => csvLines.push(line));
        csvLines.push(`,  Total ${accountType},${typeTotal === 0 ? 0 : typeTotal}`);
        classTotals[accountClass] += typeTotal;
      }
    });
    
    csvLines.push(`,Total ${accountClass},${classTotals[accountClass] === 0 ? 0 : classTotals[accountClass]}`);
    csvLines.push(',');
  });
  
  // Now write the Equity section (stored earlier) after Assets and Liabilities
  equityLines.forEach(line => csvLines.push(line));
  csvLines.push(',');
  
  // Add Total Liabilities & Equity
  const totalLE = (classTotals['Liabilities'] || 0) + (classTotals['Equity'] || 0);
  csvLines.push(',');
  csvLines.push(`,TOTAL LIABILITIES AND EQUITY,${totalLE === 0 ? 0 : totalLE}`);
  
  const csv = csvLines.join('\n');
  const title = `PAS - Balance Sheet Detail - As of Period Ending ${getMonthName(endingMonth)} ${selectedYear}`;
  
  return { title, csv };
}

/**
 * Process detailed balance sheet data for all companies (single period, non-TTM)
 */
export function processDetailedBalanceSheetData(
  rawBSData: any[],
  selectedYear: number,
  endingMonth: number,
  incomeStatementData?: GLJournalEntry2[]
): Record<string, CompanyData2> {
  const companies = ['PCH', 'CHA', 'CLE', 'TRA'];
  const result: Record<string, CompanyData2> = {};

  // Process each company with detailed single-period view
  companies.forEach(entity => {
    result[entity] = processDetailedCompanyBalanceSheet(entity, rawBSData, selectedYear, endingMonth, incomeStatementData);
  });

  // Create consolidated PAS data (PCH + CHA) with detailed single-period view
  result['PAS'] = processDetailedConsolidatedBalanceSheet(rawBSData, selectedYear, endingMonth, incomeStatementData);

  return result;
}

// ============================================================================
// BS Detail New - Balance Sheet Detail with A/L/E Row Markers (FS03)
// ============================================================================

import { getRowTypePrefix, bsSectionHeaders } from './bsMappingConfig';

/**
 * Generate 12-month trailing period for Balance Sheet Detail New (no YTD)
 */
function generate12MonthPeriodBSNew(selectedYear: number, endingMonth: number): Array<{year: number, period: number, key: string}> {
  const periods: Array<{year: number, period: number, key: string}> = [];
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  
  for (let i = 11; i >= 0; i--) {
    const targetMonth = endingMonth - i;
    let year = selectedYear;
    let month = targetMonth;
    
    if (targetMonth <= 0) {
      year = selectedYear - 1;
      month = targetMonth + 12;
    }
    
    const shortYear = year.toString().slice(-2);
    const key = `${monthNames[month - 1]}-${shortYear}`;
    periods.push({ year, period: month, key });
  }
  
  return periods;
}

/**
 * Process Balance Sheet Detail New for a single company
 * Uses A/L/E row markers for styling
 */
function processCompanyBSDetailNew(
  entity: string,
  rawBSData: any[],
  selectedYear: number,
  endingMonth: number
): CompanyData2 {
  // Filter data for this company
  const companyData = rawBSData.filter(row => row.Entity === entity);
  
  // Generate 12-month trailing period (point-in-time, no YTD)
  const displayPeriods = generate12MonthPeriodBSNew(selectedYear, endingMonth);
  
  // Headers: Account ID, Account, 12 months (no YTD)
  const monthHeaders = displayPeriods.map(p => p.key);
  const headers = ['Account ID', 'Account', ...monthHeaders];
  
  let csvLines = [headers.join(',')];
  
  // Account classes in balance sheet order
  const accountClasses = ['Assets', 'Liabilities', 'Equity'];
  
  const classTotals: Record<string, number[]> = {};
  
  // Process each account class
  accountClasses.forEach(accountClass => {
    const prefix = getRowTypePrefix(accountClass);
    const classData = companyData.filter(row => row.AcctClass === accountClass);
    
    if (classData.length === 0) return;
    
    // Get unique account types, sorted by AcctTypeId
    const accountTypes = [...new Set(classData.map(row => row.AcctType))].filter(Boolean);
    const typeOrder = new Map<string, number>();
    classData.forEach(row => {
      if (row.AcctType && !typeOrder.has(row.AcctType)) {
        typeOrder.set(row.AcctType, row.AcctTypeId || 999999);
      }
    });
    accountTypes.sort((a, b) => (typeOrder.get(a) || 999999) - (typeOrder.get(b) || 999999));
    
    // Initialize class totals (12 values for 12 months)
    classTotals[accountClass] = new Array(12).fill(0);
    
    // Add section header row
    csvLines.push(','.repeat(headers.length - 1));
    csvLines.push(`[${prefix}_HEADER],${bsSectionHeaders[accountClass]}` + ','.repeat(headers.length - 2));
    
    // Process each account type within the class
    accountTypes.forEach(accountType => {
      const typeData = classData.filter(row => row.AcctType === accountType);
      
      // Get unique accounts within this type
      const accountNames = [...new Set(typeData.map(row => row.AcctName))].filter(Boolean);
      
      // Sort accounts by AcctId
      const accountOrder = new Map<string, string>();
      typeData.forEach(row => {
        if (row.AcctName && !accountOrder.has(row.AcctName)) {
          accountOrder.set(row.AcctName, row.AcctId || 'ZZZZZ');
        }
      });
      accountNames.sort((a, b) => (accountOrder.get(a) || 'ZZZZZ').localeCompare(accountOrder.get(b) || 'ZZZZZ'));
      
      if (accountNames.length === 0) return;
      
      // Add account type header
      csvLines.push(`,  ${accountType}` + ','.repeat(headers.length - 2));
      
      // Track type totals
      const typeTotals = new Array(12).fill(0);
      let typeHasData = false;
      
      // Process each account
      accountNames.forEach(accountName => {
        const accountData = typeData.filter(row => row.AcctName === accountName);
        const accountId = (accountData[0]?.AcctId || '').toString().trim();
        
        const values: number[] = [];
        let hasNonZero = false;
        
        // Process 12 months of point-in-time balances
        displayPeriods.forEach((period, idx) => {
          const periodData = accountData.find(d => d.Year === period.year && d.Period === period.period);
          let balance = periodData ? (periodData.PeriodBalance || periodData.MonthlyBalance || 0) : 0;
          
          // Apply negative multiplier for contra asset accounts
          if (accountClass === 'Assets' && isContraAssetAccount(accountType)) {
            balance = -balance;
          }
          
          values.push(balance);
          typeTotals[idx] += balance;
          if (balance !== 0) hasNonZero = true;
        });
        
        // Only add row if it has non-zero values
        if (hasNonZero) {
          csvLines.push(`"${accountId}","    ${accountName}",${values.map(v => v === 0 ? 0 : v).join(',')}`);
          typeHasData = true;
        }
      });
      
      // Add type subtotal if there was data
      if (typeHasData) {
        csvLines.push(`[${prefix}_SUBTOTAL],  Total ${accountType},${typeTotals.map(v => v === 0 ? 0 : v).join(',')}`);
        typeTotals.forEach((val, idx) => {
          classTotals[accountClass][idx] += val;
        });
      }
    });
    
    // Add class total row
    csvLines.push(`[${prefix}_TOTAL],Total ${accountClass},${classTotals[accountClass].map(v => v === 0 ? 0 : v).join(',')}`);
  });
  
  // Add Total Liabilities & Equity line
  const totalLE = classTotals['Liabilities']?.map((l, i) => l + (classTotals['Equity']?.[i] || 0)) || new Array(12).fill(0);
  csvLines.push(','.repeat(headers.length - 1));
  csvLines.push(`[TOTAL],TOTAL LIABILITIES AND EQUITY,${totalLE.map(v => v === 0 ? 0 : v).join(',')}`);
  
  const monthName = getMonthName(endingMonth);
  return {
    title: `${entity} - Balance Sheet Detail - ${monthName} ${selectedYear}`,
    csv: csvLines.join('\n')
  };
}

/**
 * Process consolidated Balance Sheet Detail New for PAS (PCH + CHA)
 */
function processConsolidatedBSDetailNew(
  rawBSData: any[],
  selectedYear: number,
  endingMonth: number
): CompanyData2 {
  // Filter data for PCH and CHA
  const companyData = rawBSData.filter(row => row.Entity === 'PCH' || row.Entity === 'CHA');
  
  // Generate 12-month trailing period (point-in-time, no YTD)
  const displayPeriods = generate12MonthPeriodBSNew(selectedYear, endingMonth);
  
  // Headers: Account ID, Account, 12 months (no YTD)
  const monthHeaders = displayPeriods.map(p => p.key);
  const headers = ['Account ID', 'Account', ...monthHeaders];
  
  let csvLines = [headers.join(',')];
  
  // Account classes in balance sheet order
  const accountClasses = ['Assets', 'Liabilities', 'Equity'];
  
  const classTotals: Record<string, number[]> = {};
  
  // Process each account class
  accountClasses.forEach(accountClass => {
    const prefix = getRowTypePrefix(accountClass);
    const classData = companyData.filter(row => row.AcctClass === accountClass);
    
    if (classData.length === 0) return;
    
    // Get unique account types, sorted by AcctTypeId
    const accountTypes = [...new Set(classData.map(row => row.AcctType))].filter(Boolean);
    const typeOrder = new Map<string, number>();
    classData.forEach(row => {
      if (row.AcctType && !typeOrder.has(row.AcctType)) {
        typeOrder.set(row.AcctType, row.AcctTypeId || 999999);
      }
    });
    accountTypes.sort((a, b) => (typeOrder.get(a) || 999999) - (typeOrder.get(b) || 999999));
    
    // Initialize class totals (12 values for 12 months)
    classTotals[accountClass] = new Array(12).fill(0);
    
    // Add section header row
    csvLines.push(','.repeat(headers.length - 1));
    csvLines.push(`[${prefix}_HEADER],${bsSectionHeaders[accountClass]}` + ','.repeat(headers.length - 2));
    
    // Process each account type within the class
    accountTypes.forEach(accountType => {
      const typeData = classData.filter(row => row.AcctType === accountType);
      
      // Get unique accounts within this type (combine by AcctName across entities)
      const accountNames = [...new Set(typeData.map(row => row.AcctName))].filter(Boolean);
      
      // Sort accounts by AcctId
      const accountOrder = new Map<string, string>();
      typeData.forEach(row => {
        if (row.AcctName && !accountOrder.has(row.AcctName)) {
          accountOrder.set(row.AcctName, row.AcctId || 'ZZZZZ');
        }
      });
      accountNames.sort((a, b) => (accountOrder.get(a) || 'ZZZZZ').localeCompare(accountOrder.get(b) || 'ZZZZZ'));
      
      if (accountNames.length === 0) return;
      
      // Add account type header
      csvLines.push(`,  ${accountType}` + ','.repeat(headers.length - 2));
      
      // Track type totals
      const typeTotals = new Array(12).fill(0);
      let typeHasData = false;
      
      // Process each account (consolidate across entities)
      accountNames.forEach(accountName => {
        const accountData = typeData.filter(row => row.AcctName === accountName);
        const accountId = (accountData[0]?.AcctId || '').toString().trim();
        
        const values: number[] = [];
        let hasNonZero = false;
        
        // Process 12 months of point-in-time balances (sum across entities)
        displayPeriods.forEach((period, idx) => {
          const periodDataList = accountData.filter(d => d.Year === period.year && d.Period === period.period);
          let balance = periodDataList.reduce((sum, d) => sum + (d.PeriodBalance || d.MonthlyBalance || 0), 0);
          
          // Apply negative multiplier for contra asset accounts
          if (accountClass === 'Assets' && isContraAssetAccount(accountType)) {
            balance = -balance;
          }
          
          values.push(balance);
          typeTotals[idx] += balance;
          if (balance !== 0) hasNonZero = true;
        });
        
        // Only add row if it has non-zero values
        if (hasNonZero) {
          csvLines.push(`"${accountId}","    ${accountName}",${values.map(v => v === 0 ? 0 : v).join(',')}`);
          typeHasData = true;
        }
      });
      
      // Add type subtotal if there was data
      if (typeHasData) {
        csvLines.push(`[${prefix}_SUBTOTAL],  Total ${accountType},${typeTotals.map(v => v === 0 ? 0 : v).join(',')}`);
        typeTotals.forEach((val, idx) => {
          classTotals[accountClass][idx] += val;
        });
      }
    });
    
    // Add class total row
    csvLines.push(`[${prefix}_TOTAL],Total ${accountClass},${classTotals[accountClass].map(v => v === 0 ? 0 : v).join(',')}`);
  });
  
  // Add Total Liabilities & Equity line
  const totalLE = classTotals['Liabilities']?.map((l, i) => l + (classTotals['Equity']?.[i] || 0)) || new Array(12).fill(0);
  csvLines.push(','.repeat(headers.length - 1));
  csvLines.push(`[TOTAL],TOTAL LIABILITIES AND EQUITY,${totalLE.map(v => v === 0 ? 0 : v).join(',')}`);
  
  const monthName = getMonthName(endingMonth);
  return {
    title: `PAS Consolidated - Balance Sheet Detail - ${monthName} ${selectedYear}`,
    csv: csvLines.join('\n')
  };
}

/**
 * Process Balance Sheet Detail New for all companies (FS03)
 * Uses A/L/E row markers, 12-month point-in-time columns (no YTD)
 */
export function processBalanceSheetDetailNew(
  rawBSData: any[],
  selectedYear: number,
  endingMonth: number
): Record<string, CompanyData2> {
  const companies = ['PCH', 'CHA', 'CLE', 'TRA'];
  const result: Record<string, CompanyData2> = {};

  // Process each company
  companies.forEach(entity => {
    result[entity] = processCompanyBSDetailNew(entity, rawBSData, selectedYear, endingMonth);
  });

  // Create consolidated PAS data (PCH + CHA)
  result['PAS'] = processConsolidatedBSDetailNew(rawBSData, selectedYear, endingMonth);

  return result;
}
