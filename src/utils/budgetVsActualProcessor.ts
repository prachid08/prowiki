// Budget vs Actual Processor - Compares budget to actual performance
// Shows Period, Quarter, and YTD comparisons with variance analysis

import { GLJournalEntry2, CompanyData2 } from './incomeStatementProcessor2';

export interface BudgetEntry {
  Entity: string;
  Year: number;
  Period: number;
  AcctId: string;
  AcctName: string;
  AcctType: string;
  AcctClass: string;
  Amount: number;
}

export interface BudgetVsActualEntry {
  Entity: string;
  Year: number;
  Period: number;
  AcctId: string;
  AcctName: string;
  AcctType: string;
  AcctClass: string;
  BudgetAmount: number;
  ActualAmount: number;
}

/**
 * Process budget vs actual comparison data
 * Shows Period (selected month), Quarter (current Q), and YTD comparisons
 */
export function processBudgetVsActualData(
  budgetEntries: BudgetEntry[],
  actualEntries: GLJournalEntry2[],
  company: string,
  selectedPeriod: number
): Record<string, CompanyData2> {
  // Special handling for PAS - consolidate PCH and CHA
  if (company === 'PAS') {
    const consolidatedBudget = budgetEntries.filter(entry => 
      entry.Entity === 'PCH' || entry.Entity === 'CHA'
    );
    const consolidatedActual = actualEntries.filter(entry => 
      entry.Entity === 'PCH' || entry.Entity === 'CHA'
    );
    
    const result: Record<string, CompanyData2> = {
      'PAS': processEntityBudgetVsActual(consolidatedBudget, consolidatedActual, 'PAS', selectedPeriod)
    };
    return result;
  }

  // Filter by company
  const filteredBudget = budgetEntries.filter(entry => entry.Entity === company);
  const filteredActual = actualEntries.filter(entry => entry.Entity === company);
  
  const result: Record<string, CompanyData2> = {
    [company]: processEntityBudgetVsActual(filteredBudget, filteredActual, company, selectedPeriod)
  };
  
  return result;
}

function normalizeAccountType(accountType: string): string {
  const lower = accountType.toLowerCase().trim();
  
  if (lower.includes('cost of goods sold') || lower.includes('cost of goods sold')) {
    if (lower.includes('third party')) {
      return 'Cost of Goods Sold Third Party';
    }
    if (lower.includes('intercompany')) {
      return 'COGS Intercompany';
    }
  }
  
  if (lower.includes('sales')) {
    if (lower.includes('third party')) {
      return 'Sales Third Party';
    }
    if (lower.includes('intercompany')) {
      return 'Sales Intercompany';
    }
  }
  
  return accountType;
}

function getQuarterPeriods(selectedPeriod: number): number[] {
  // Q1: Jan-Mar (1-3), Q2: Apr-Jun (4-6), Q3: Jul-Sep (7-9), Q4: Oct-Dec (10-12)
  if (selectedPeriod <= 3) return [1, 2, 3];
  if (selectedPeriod <= 6) return [4, 5, 6];
  if (selectedPeriod <= 9) return [7, 8, 9];
  return [10, 11, 12];
}

function processEntityBudgetVsActual(
  budgetEntries: BudgetEntry[],
  actualEntries: GLJournalEntry2[],
  entity: string,
  selectedPeriod: number
): CompanyData2 {
  // Combine budget and actual data by AcctType -> AcctId -> Period
  const dataMap = new Map<string, Map<string, { budget: Map<number, number>, actual: Map<number, number>, acctName: string }>>();
  
  // Process budget entries
  budgetEntries.forEach(entry => {
    const acctType = normalizeAccountType(entry.AcctType.trim());
    if (!dataMap.has(acctType)) {
      dataMap.set(acctType, new Map());
    }
    
    const typeMap = dataMap.get(acctType)!;
    if (!typeMap.has(entry.AcctId)) {
      typeMap.set(entry.AcctId, { budget: new Map(), actual: new Map(), acctName: entry.AcctName });
    }
    
    const acctData = typeMap.get(entry.AcctId)!;
    const currentBudget = acctData.budget.get(entry.Period) || 0;
    acctData.budget.set(entry.Period, currentBudget + entry.Amount);
  });
  
  // Process actual entries
  actualEntries.forEach(entry => {
    const acctType = normalizeAccountType(entry.AcctType.trim());
    if (!dataMap.has(acctType)) {
      dataMap.set(acctType, new Map());
    }
    
    const typeMap = dataMap.get(acctType)!;
    if (!typeMap.has(entry.AcctId)) {
      typeMap.set(entry.AcctId, { budget: new Map(), actual: new Map(), acctName: entry.AcctName });
    }
    
    const acctData = typeMap.get(entry.AcctId)!;
    const currentActual = acctData.actual.get(entry.Period) || 0;
    acctData.actual.set(entry.Period, currentActual + entry.Amount);
  });

  // Build CSV
  const lines: string[] = [];
  const budgetYear = budgetEntries[0]?.Year || 2025;
  
  // Headers: Account ID, Account, Period (Budget/Actual/Var/Var%), Quarter (Budget/Actual/Var/Var%), YTD (Budget/Actual/Var/Var%)
  lines.push('Account ID,Account,Period Budget,Period Actual,Period Var,Period Var %,Quarter Budget,Quarter Actual,Quarter Var,Quarter Var %,YTD Budget,YTD Actual,YTD Var,YTD Var %');

  // Separate account types by category
  const revenueTypes: string[] = [];
  const cogsTypes: string[] = [];
  const expenseTypes: string[] = [];

  for (const acctType of dataMap.keys()) {
    const firstBudgetEntry = budgetEntries.find(e => normalizeAccountType(e.AcctType.trim()) === acctType);
    const firstActualEntry = actualEntries.find(e => normalizeAccountType(e.AcctType.trim()) === acctType);
    const firstEntry = firstBudgetEntry || firstActualEntry;
    if (!firstEntry) continue;

    const acctClass = firstEntry.AcctClass.toLowerCase();
    
    if (acctClass === 'sales') {
      revenueTypes.push(acctType);
    } else if (acctClass === 'cost of goods sold' || acctClass === 'cogs') {
      cogsTypes.push(acctType);
    } else if (acctClass.includes('expense') || acctClass === 'expenses') {
      expenseTypes.push(acctType);
    }
  }

  const quarterPeriods = getQuarterPeriods(selectedPeriod);
  const isPASConsolidated = entity === 'PAS';

  // Track totals for calculations
  const totalRevenue = { period: 0, quarter: 0, ytd: 0 };
  const totalRevenueBudget = { period: 0, quarter: 0, ytd: 0 };
  const totalCOGS = { period: 0, quarter: 0, ytd: 0 };
  const totalCOGSBudget = { period: 0, quarter: 0, ytd: 0 };
  const totalExpenses = { period: 0, quarter: 0, ytd: 0 };
  const totalExpensesBudget = { period: 0, quarter: 0, ytd: 0 };

  // Process Revenue
  lines.push(',Revenue' + ','.repeat(12));
  
  revenueTypes.forEach(acctType => {
    const typeMap = dataMap.get(acctType)!;
    let typeTotals = { 
      periodBudget: 0, periodActual: 0,
      quarterBudget: 0, quarterActual: 0,
      ytdBudget: 0, ytdActual: 0
    };

    lines.push(`,  ${acctType}` + ','.repeat(12));

    for (const [acctId, acctData] of typeMap) {
      const acctName = acctData.acctName;
      
      // Period (selected month)
      const periodBudget = acctData.budget.get(selectedPeriod) || 0;
      const periodActual = -(acctData.actual.get(selectedPeriod) || 0); // Revenue as positive
      const periodVar = periodActual - periodBudget;
      const periodVarPct = periodBudget !== 0 ? ((periodVar / periodBudget) * 100).toFixed(1) : '';
      
      // Quarter: Difference between end of quarter and end of previous quarter
      const lastPeriodOfQuarter = Math.max(...quarterPeriods.filter(p => p <= selectedPeriod));
      const periodBeforeQuarter = Math.min(...quarterPeriods) - 1;
      
      let quarterBudget = acctData.budget.get(lastPeriodOfQuarter) || 0;
      let quarterActual = -(acctData.actual.get(lastPeriodOfQuarter) || 0);
      
      if (periodBeforeQuarter > 0) {
        quarterBudget -= (acctData.budget.get(periodBeforeQuarter) || 0);
        quarterActual -= -(acctData.actual.get(periodBeforeQuarter) || 0);
      }
      const quarterVar = quarterActual - quarterBudget;
      const quarterVarPct = quarterBudget !== 0 ? ((quarterVar / quarterBudget) * 100).toFixed(1) : '';
      
      // YTD: Use selected period value directly (already cumulative)
      const ytdBudget = acctData.budget.get(selectedPeriod) || 0;
      const ytdActual = -(acctData.actual.get(selectedPeriod) || 0);
      const ytdVar = ytdActual - ytdBudget;
      const ytdVarPct = ytdBudget !== 0 ? ((ytdVar / ytdBudget) * 100).toFixed(1) : '';
      
      lines.push(`${acctId},    ${acctName},${periodBudget},${periodActual},${periodVar},${periodVarPct},${quarterBudget},${quarterActual},${quarterVar},${quarterVarPct},${ytdBudget},${ytdActual},${ytdVar},${ytdVarPct}`);
      
      typeTotals.periodBudget += periodBudget;
      typeTotals.periodActual += periodActual;
      typeTotals.quarterBudget += quarterBudget;
      typeTotals.quarterActual += quarterActual;
      typeTotals.ytdBudget += ytdBudget;
      typeTotals.ytdActual += ytdActual;
    }

    // Add type subtotal
    const periodVar = typeTotals.periodActual - typeTotals.periodBudget;
    const periodVarPct = typeTotals.periodBudget !== 0 ? ((periodVar / typeTotals.periodBudget) * 100).toFixed(1) : '';
    const quarterVar = typeTotals.quarterActual - typeTotals.quarterBudget;
    const quarterVarPct = typeTotals.quarterBudget !== 0 ? ((quarterVar / typeTotals.quarterBudget) * 100).toFixed(1) : '';
    const ytdVar = typeTotals.ytdActual - typeTotals.ytdBudget;
    const ytdVarPct = typeTotals.ytdBudget !== 0 ? ((ytdVar / typeTotals.ytdBudget) * 100).toFixed(1) : '';
    
    lines.push(`,  Total ${acctType},${typeTotals.periodBudget},${typeTotals.periodActual},${periodVar},${periodVarPct},${typeTotals.quarterBudget},${typeTotals.quarterActual},${quarterVar},${quarterVarPct},${typeTotals.ytdBudget},${typeTotals.ytdActual},${ytdVar},${ytdVarPct}`);
    
    // Handle IC Elimination for PAS
    if (isPASConsolidated && acctType.toLowerCase().includes('intercompany') && acctType.toLowerCase().includes('sales')) {
      const icPeriodVar = -typeTotals.periodActual - (-typeTotals.periodBudget);
      const icPeriodVarPct = typeTotals.periodBudget !== 0 ? ((icPeriodVar / (-typeTotals.periodBudget)) * 100).toFixed(1) : '';
      const icQuarterVar = -typeTotals.quarterActual - (-typeTotals.quarterBudget);
      const icQuarterVarPct = typeTotals.quarterBudget !== 0 ? ((icQuarterVar / (-typeTotals.quarterBudget)) * 100).toFixed(1) : '';
      const icYtdVar = -typeTotals.ytdActual - (-typeTotals.ytdBudget);
      const icYtdVarPct = typeTotals.ytdBudget !== 0 ? ((icYtdVar / (-typeTotals.ytdBudget)) * 100).toFixed(1) : '';
      
      lines.push(`,IC Sales Elimination,${-typeTotals.periodBudget},${-typeTotals.periodActual},${icPeriodVar},${icPeriodVarPct},${-typeTotals.quarterBudget},${-typeTotals.quarterActual},${icQuarterVar},${icQuarterVarPct},${-typeTotals.ytdBudget},${-typeTotals.ytdActual},${icYtdVar},${icYtdVarPct}`);
      
      totalRevenueBudget.period += -typeTotals.periodBudget;
      totalRevenue.period += -typeTotals.periodActual;
      totalRevenueBudget.quarter += -typeTotals.quarterBudget;
      totalRevenue.quarter += -typeTotals.quarterActual;
      totalRevenueBudget.ytd += -typeTotals.ytdBudget;
      totalRevenue.ytd += -typeTotals.ytdActual;
    }
    
    totalRevenueBudget.period += typeTotals.periodBudget;
    totalRevenue.period += typeTotals.periodActual;
    totalRevenueBudget.quarter += typeTotals.quarterBudget;
    totalRevenue.quarter += typeTotals.quarterActual;
    totalRevenueBudget.ytd += typeTotals.ytdBudget;
    totalRevenue.ytd += typeTotals.ytdActual;
  });

  const revPeriodVar = totalRevenue.period - totalRevenueBudget.period;
  const revPeriodVarPct = totalRevenueBudget.period !== 0 ? ((revPeriodVar / totalRevenueBudget.period) * 100).toFixed(1) : '';
  const revQuarterVar = totalRevenue.quarter - totalRevenueBudget.quarter;
  const revQuarterVarPct = totalRevenueBudget.quarter !== 0 ? ((revQuarterVar / totalRevenueBudget.quarter) * 100).toFixed(1) : '';
  const revYtdVar = totalRevenue.ytd - totalRevenueBudget.ytd;
  const revYtdVarPct = totalRevenueBudget.ytd !== 0 ? ((revYtdVar / totalRevenueBudget.ytd) * 100).toFixed(1) : '';
  
  lines.push(`,Total Revenue,${totalRevenueBudget.period},${totalRevenue.period},${revPeriodVar},${revPeriodVarPct},${totalRevenueBudget.quarter},${totalRevenue.quarter},${revQuarterVar},${revQuarterVarPct},${totalRevenueBudget.ytd},${totalRevenue.ytd},${revYtdVar},${revYtdVarPct}`);
  lines.push('');

  // Process COGS
  cogsTypes.forEach(acctType => {
    const typeMap = dataMap.get(acctType)!;
    let typeTotals = { 
      periodBudget: 0, periodActual: 0,
      quarterBudget: 0, quarterActual: 0,
      ytdBudget: 0, ytdActual: 0
    };

    lines.push(`,  ${acctType}` + ','.repeat(12));

    for (const [acctId, acctData] of typeMap) {
      const acctName = acctData.acctName;
      
      const periodBudget = acctData.budget.get(selectedPeriod) || 0;
      const periodActual = acctData.actual.get(selectedPeriod) || 0;
      const periodVar = periodActual - periodBudget;
      const periodVarPct = periodBudget !== 0 ? ((periodVar / periodBudget) * 100).toFixed(1) : '';
      
      // Quarter: Difference between end of quarter and end of previous quarter
      const lastPeriodOfQuarter = Math.max(...quarterPeriods.filter(p => p <= selectedPeriod));
      const periodBeforeQuarter = Math.min(...quarterPeriods) - 1;
      
      let quarterBudget = acctData.budget.get(lastPeriodOfQuarter) || 0;
      let quarterActual = acctData.actual.get(lastPeriodOfQuarter) || 0;
      
      if (periodBeforeQuarter > 0) {
        quarterBudget -= (acctData.budget.get(periodBeforeQuarter) || 0);
        quarterActual -= acctData.actual.get(periodBeforeQuarter) || 0;
      }
      const quarterVar = quarterActual - quarterBudget;
      const quarterVarPct = quarterBudget !== 0 ? ((quarterVar / quarterBudget) * 100).toFixed(1) : '';
      
      // YTD: Use selected period value directly (already cumulative)
      const ytdBudget = acctData.budget.get(selectedPeriod) || 0;
      const ytdActual = acctData.actual.get(selectedPeriod) || 0;
      const ytdVar = ytdActual - ytdBudget;
      const ytdVarPct = ytdBudget !== 0 ? ((ytdVar / ytdBudget) * 100).toFixed(1) : '';
      
      lines.push(`${acctId},    ${acctName},${periodBudget},${periodActual},${periodVar},${periodVarPct},${quarterBudget},${quarterActual},${quarterVar},${quarterVarPct},${ytdBudget},${ytdActual},${ytdVar},${ytdVarPct}`);
      
      typeTotals.periodBudget += periodBudget;
      typeTotals.periodActual += periodActual;
      typeTotals.quarterBudget += quarterBudget;
      typeTotals.quarterActual += quarterActual;
      typeTotals.ytdBudget += ytdBudget;
      typeTotals.ytdActual += ytdActual;
    }

    const periodVar = typeTotals.periodActual - typeTotals.periodBudget;
    const periodVarPct = typeTotals.periodBudget !== 0 ? ((periodVar / typeTotals.periodBudget) * 100).toFixed(1) : '';
    const quarterVar = typeTotals.quarterActual - typeTotals.quarterBudget;
    const quarterVarPct = typeTotals.quarterBudget !== 0 ? ((quarterVar / typeTotals.quarterBudget) * 100).toFixed(1) : '';
    const ytdVar = typeTotals.ytdActual - typeTotals.ytdBudget;
    const ytdVarPct = typeTotals.ytdBudget !== 0 ? ((ytdVar / typeTotals.ytdBudget) * 100).toFixed(1) : '';
    
    lines.push(`,  Total ${acctType},${typeTotals.periodBudget},${typeTotals.periodActual},${periodVar},${periodVarPct},${typeTotals.quarterBudget},${typeTotals.quarterActual},${quarterVar},${quarterVarPct},${typeTotals.ytdBudget},${typeTotals.ytdActual},${ytdVar},${ytdVarPct}`);
    
    if (isPASConsolidated && acctType.toLowerCase().includes('intercompany') && acctType.toLowerCase().includes('cogs')) {
      const icPeriodVar = -typeTotals.periodActual - (-typeTotals.periodBudget);
      const icPeriodVarPct = typeTotals.periodBudget !== 0 ? ((icPeriodVar / (-typeTotals.periodBudget)) * 100).toFixed(1) : '';
      const icQuarterVar = -typeTotals.quarterActual - (-typeTotals.quarterBudget);
      const icQuarterVarPct = typeTotals.quarterBudget !== 0 ? ((icQuarterVar / (-typeTotals.quarterBudget)) * 100).toFixed(1) : '';
      const icYtdVar = -typeTotals.ytdActual - (-typeTotals.ytdBudget);
      const icYtdVarPct = typeTotals.ytdBudget !== 0 ? ((icYtdVar / (-typeTotals.ytdBudget)) * 100).toFixed(1) : '';
      
      lines.push(`,IC COGS Elimination,${-typeTotals.periodBudget},${-typeTotals.periodActual},${icPeriodVar},${icPeriodVarPct},${-typeTotals.quarterBudget},${-typeTotals.quarterActual},${icQuarterVar},${icQuarterVarPct},${-typeTotals.ytdBudget},${-typeTotals.ytdActual},${icYtdVar},${icYtdVarPct}`);
      
      totalCOGSBudget.period += -typeTotals.periodBudget;
      totalCOGS.period += -typeTotals.periodActual;
      totalCOGSBudget.quarter += -typeTotals.quarterBudget;
      totalCOGS.quarter += -typeTotals.quarterActual;
      totalCOGSBudget.ytd += -typeTotals.ytdBudget;
      totalCOGS.ytd += -typeTotals.ytdActual;
    }
    
    totalCOGSBudget.period += typeTotals.periodBudget;
    totalCOGS.period += typeTotals.periodActual;
    totalCOGSBudget.quarter += typeTotals.quarterBudget;
    totalCOGS.quarter += typeTotals.quarterActual;
    totalCOGSBudget.ytd += typeTotals.ytdBudget;
    totalCOGS.ytd += typeTotals.ytdActual;
  });

  const cogsPeriodVar = totalCOGS.period - totalCOGSBudget.period;
  const cogsPeriodVarPct = totalCOGSBudget.period !== 0 ? ((cogsPeriodVar / totalCOGSBudget.period) * 100).toFixed(1) : '';
  const cogsQuarterVar = totalCOGS.quarter - totalCOGSBudget.quarter;
  const cogsQuarterVarPct = totalCOGSBudget.quarter !== 0 ? ((cogsQuarterVar / totalCOGSBudget.quarter) * 100).toFixed(1) : '';
  const cogsYtdVar = totalCOGS.ytd - totalCOGSBudget.ytd;
  const cogsYtdVarPct = totalCOGSBudget.ytd !== 0 ? ((cogsYtdVar / totalCOGSBudget.ytd) * 100).toFixed(1) : '';
  
  lines.push(`,Total COGS,${totalCOGSBudget.period},${totalCOGS.period},${cogsPeriodVar},${cogsPeriodVarPct},${totalCOGSBudget.quarter},${totalCOGS.quarter},${cogsQuarterVar},${cogsQuarterVarPct},${totalCOGSBudget.ytd},${totalCOGS.ytd},${cogsYtdVar},${cogsYtdVarPct}`);
  lines.push('');

  // Gross Margin
  const gmBudgetPeriod = totalRevenueBudget.period - totalCOGSBudget.period;
  const gmActualPeriod = totalRevenue.period - totalCOGS.period;
  const gmPeriodVar = gmActualPeriod - gmBudgetPeriod;
  const gmPeriodVarPct = gmBudgetPeriod !== 0 ? ((gmPeriodVar / gmBudgetPeriod) * 100).toFixed(1) : '';
  
  const gmBudgetQuarter = totalRevenueBudget.quarter - totalCOGSBudget.quarter;
  const gmActualQuarter = totalRevenue.quarter - totalCOGS.quarter;
  const gmQuarterVar = gmActualQuarter - gmBudgetQuarter;
  const gmQuarterVarPct = gmBudgetQuarter !== 0 ? ((gmQuarterVar / gmBudgetQuarter) * 100).toFixed(1) : '';
  
  const gmBudgetYtd = totalRevenueBudget.ytd - totalCOGSBudget.ytd;
  const gmActualYtd = totalRevenue.ytd - totalCOGS.ytd;
  const gmYtdVar = gmActualYtd - gmBudgetYtd;
  const gmYtdVarPct = gmBudgetYtd !== 0 ? ((gmYtdVar / gmBudgetYtd) * 100).toFixed(1) : '';
  
  lines.push(`,Gross Margin,${gmBudgetPeriod},${gmActualPeriod},${gmPeriodVar},${gmPeriodVarPct},${gmBudgetQuarter},${gmActualQuarter},${gmQuarterVar},${gmQuarterVarPct},${gmBudgetYtd},${gmActualYtd},${gmYtdVar},${gmYtdVarPct}`);
  
  // GM %
  const gmPctBudgetPeriod = totalRevenueBudget.period !== 0 ? ((gmBudgetPeriod / totalRevenueBudget.period) * 100).toFixed(1) : '';
  const gmPctActualPeriod = totalRevenue.period !== 0 ? ((gmActualPeriod / totalRevenue.period) * 100).toFixed(1) : '';
  const gmPctBudgetQuarter = totalRevenueBudget.quarter !== 0 ? ((gmBudgetQuarter / totalRevenueBudget.quarter) * 100).toFixed(1) : '';
  const gmPctActualQuarter = totalRevenue.quarter !== 0 ? ((gmActualQuarter / totalRevenue.quarter) * 100).toFixed(1) : '';
  const gmPctBudgetYtd = totalRevenueBudget.ytd !== 0 ? ((gmBudgetYtd / totalRevenueBudget.ytd) * 100).toFixed(1) : '';
  const gmPctActualYtd = totalRevenue.ytd !== 0 ? ((gmActualYtd / totalRevenue.ytd) * 100).toFixed(1) : '';
  
  lines.push(`,Gross Margin %,${gmPctBudgetPeriod},${gmPctActualPeriod},,,,${gmPctBudgetQuarter},${gmPctActualQuarter},,,,${gmPctBudgetYtd},${gmPctActualYtd},,`);
  lines.push('');

  // Process Expenses
  expenseTypes.forEach(acctType => {
    const typeMap = dataMap.get(acctType)!;
    let typeTotals = { 
      periodBudget: 0, periodActual: 0,
      quarterBudget: 0, quarterActual: 0,
      ytdBudget: 0, ytdActual: 0
    };

    lines.push(`,  ${acctType}` + ','.repeat(12));

    for (const [acctId, acctData] of typeMap) {
      const acctName = acctData.acctName;
      
      const periodBudget = acctData.budget.get(selectedPeriod) || 0;
      const periodActual = acctData.actual.get(selectedPeriod) || 0;
      const periodVar = periodActual - periodBudget;
      const periodVarPct = periodBudget !== 0 ? ((periodVar / periodBudget) * 100).toFixed(1) : '';
      
      // Quarter: Difference between end of quarter and end of previous quarter
      const lastPeriodOfQuarter = Math.max(...quarterPeriods.filter(p => p <= selectedPeriod));
      const periodBeforeQuarter = Math.min(...quarterPeriods) - 1;
      
      let quarterBudget = acctData.budget.get(lastPeriodOfQuarter) || 0;
      let quarterActual = acctData.actual.get(lastPeriodOfQuarter) || 0;
      
      if (periodBeforeQuarter > 0) {
        quarterBudget -= (acctData.budget.get(periodBeforeQuarter) || 0);
        quarterActual -= acctData.actual.get(periodBeforeQuarter) || 0;
      }
      const quarterVar = quarterActual - quarterBudget;
      const quarterVarPct = quarterBudget !== 0 ? ((quarterVar / quarterBudget) * 100).toFixed(1) : '';
      
      // YTD: Use selected period value directly (already cumulative)
      const ytdBudget = acctData.budget.get(selectedPeriod) || 0;
      const ytdActual = acctData.actual.get(selectedPeriod) || 0;
      const ytdVar = ytdActual - ytdBudget;
      const ytdVarPct = ytdBudget !== 0 ? ((ytdVar / ytdBudget) * 100).toFixed(1) : '';
      
      lines.push(`${acctId},    ${acctName},${periodBudget},${periodActual},${periodVar},${periodVarPct},${quarterBudget},${quarterActual},${quarterVar},${quarterVarPct},${ytdBudget},${ytdActual},${ytdVar},${ytdVarPct}`);
      
      typeTotals.periodBudget += periodBudget;
      typeTotals.periodActual += periodActual;
      typeTotals.quarterBudget += quarterBudget;
      typeTotals.quarterActual += quarterActual;
      typeTotals.ytdBudget += ytdBudget;
      typeTotals.ytdActual += ytdActual;
    }

    const periodVar = typeTotals.periodActual - typeTotals.periodBudget;
    const periodVarPct = typeTotals.periodBudget !== 0 ? ((periodVar / typeTotals.periodBudget) * 100).toFixed(1) : '';
    const quarterVar = typeTotals.quarterActual - typeTotals.quarterBudget;
    const quarterVarPct = typeTotals.quarterBudget !== 0 ? ((quarterVar / typeTotals.quarterBudget) * 100).toFixed(1) : '';
    const ytdVar = typeTotals.ytdActual - typeTotals.ytdBudget;
    const ytdVarPct = typeTotals.ytdBudget !== 0 ? ((ytdVar / typeTotals.ytdBudget) * 100).toFixed(1) : '';
    
    lines.push(`,  Total ${acctType},${typeTotals.periodBudget},${typeTotals.periodActual},${periodVar},${periodVarPct},${typeTotals.quarterBudget},${typeTotals.quarterActual},${quarterVar},${quarterVarPct},${typeTotals.ytdBudget},${typeTotals.ytdActual},${ytdVar},${ytdVarPct}`);
    
    totalExpensesBudget.period += typeTotals.periodBudget;
    totalExpenses.period += typeTotals.periodActual;
    totalExpensesBudget.quarter += typeTotals.quarterBudget;
    totalExpenses.quarter += typeTotals.quarterActual;
    totalExpensesBudget.ytd += typeTotals.ytdBudget;
    totalExpenses.ytd += typeTotals.ytdActual;
  });

  const expPeriodVar = totalExpenses.period - totalExpensesBudget.period;
  const expPeriodVarPct = totalExpensesBudget.period !== 0 ? ((expPeriodVar / totalExpensesBudget.period) * 100).toFixed(1) : '';
  const expQuarterVar = totalExpenses.quarter - totalExpensesBudget.quarter;
  const expQuarterVarPct = totalExpensesBudget.quarter !== 0 ? ((expQuarterVar / totalExpensesBudget.quarter) * 100).toFixed(1) : '';
  const expYtdVar = totalExpenses.ytd - totalExpensesBudget.ytd;
  const expYtdVarPct = totalExpensesBudget.ytd !== 0 ? ((expYtdVar / totalExpensesBudget.ytd) * 100).toFixed(1) : '';
  
  lines.push(`,Total Operating Expenses,${totalExpensesBudget.period},${totalExpenses.period},${expPeriodVar},${expPeriodVarPct},${totalExpensesBudget.quarter},${totalExpenses.quarter},${expQuarterVar},${expQuarterVarPct},${totalExpensesBudget.ytd},${totalExpenses.ytd},${expYtdVar},${expYtdVarPct}`);
  lines.push('');

  // EBIT
  const ebitBudgetPeriod = gmBudgetPeriod - totalExpensesBudget.period;
  const ebitActualPeriod = gmActualPeriod - totalExpenses.period;
  const ebitPeriodVar = ebitActualPeriod - ebitBudgetPeriod;
  const ebitPeriodVarPct = ebitBudgetPeriod !== 0 ? ((ebitPeriodVar / ebitBudgetPeriod) * 100).toFixed(1) : '';
  
  const ebitBudgetQuarter = gmBudgetQuarter - totalExpensesBudget.quarter;
  const ebitActualQuarter = gmActualQuarter - totalExpenses.quarter;
  const ebitQuarterVar = ebitActualQuarter - ebitBudgetQuarter;
  const ebitQuarterVarPct = ebitBudgetQuarter !== 0 ? ((ebitQuarterVar / ebitBudgetQuarter) * 100).toFixed(1) : '';
  
  const ebitBudgetYtd = gmBudgetYtd - totalExpensesBudget.ytd;
  const ebitActualYtd = gmActualYtd - totalExpenses.ytd;
  const ebitYtdVar = ebitActualYtd - ebitBudgetYtd;
  const ebitYtdVarPct = ebitBudgetYtd !== 0 ? ((ebitYtdVar / ebitBudgetYtd) * 100).toFixed(1) : '';
  
  lines.push(`,EBIT,${ebitBudgetPeriod},${ebitActualPeriod},${ebitPeriodVar},${ebitPeriodVarPct},${ebitBudgetQuarter},${ebitActualQuarter},${ebitQuarterVar},${ebitQuarterVarPct},${ebitBudgetYtd},${ebitActualYtd},${ebitYtdVar},${ebitYtdVarPct}`);
  
  // Net Income %
  const niPctBudgetPeriod = totalRevenueBudget.period !== 0 ? ((ebitBudgetPeriod / totalRevenueBudget.period) * 100).toFixed(1) : '';
  const niPctActualPeriod = totalRevenue.period !== 0 ? ((ebitActualPeriod / totalRevenue.period) * 100).toFixed(1) : '';
  const niPctBudgetQuarter = totalRevenueBudget.quarter !== 0 ? ((ebitBudgetQuarter / totalRevenueBudget.quarter) * 100).toFixed(1) : '';
  const niPctActualQuarter = totalRevenue.quarter !== 0 ? ((ebitActualQuarter / totalRevenue.quarter) * 100).toFixed(1) : '';
  const niPctBudgetYtd = totalRevenueBudget.ytd !== 0 ? ((ebitBudgetYtd / totalRevenueBudget.ytd) * 100).toFixed(1) : '';
  const niPctActualYtd = totalRevenue.ytd !== 0 ? ((ebitActualYtd / totalRevenue.ytd) * 100).toFixed(1) : '';
  
  lines.push(`,Net Income %,${niPctBudgetPeriod},${niPctActualPeriod},,,,${niPctBudgetQuarter},${niPctActualQuarter},,,,${niPctBudgetYtd},${niPctActualYtd},,`);

  const csv = lines.join('\n');
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  
  return {
    title: `Budget vs Actual - ${entity} - ${budgetYear} ${monthNames[selectedPeriod - 1]}`,
    csv,
    accountTypeMappings: undefined
  };
}
