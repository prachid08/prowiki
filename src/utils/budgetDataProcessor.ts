// Budget Data Processor - Processes budget Excel data into financial statement format
// Uses the same structure as incomeStatementProcessor2.ts for consistency

import { GLJournalEntry2, CompanyData2, AccountTypeMapping, AccountTypeMappingsByCategory } from './incomeStatementProcessor2';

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

/**
 * Process budget data into the same structure as detailed P&L
 * This reuses the exact same logic to ensure consistency in display
 */
export function processBudgetPLData(
  budgetEntries: BudgetEntry[],
  company: string,
  selectedPeriod: number
): Record<string, CompanyData2> {
  // Convert BudgetEntry to GLJournalEntry2 format
  const glEntries: GLJournalEntry2[] = budgetEntries.map(entry => ({
    Entity: entry.Entity,
    Year: entry.Year,
    Period: entry.Period,
    AcctId: entry.AcctId,
    AcctName: entry.AcctName,
    AcctType: entry.AcctType.trim(),
    AcctClass: entry.AcctClass,
    Amount: entry.Amount,
    DebitAmt: 0,
    CreditAmt: 0
  }));

  // Special handling for PAS - consolidate at entry level
  if (company === 'PAS') {
    // Combine PCH and CHA entries
    const consolidatedEntries = glEntries.filter(entry => 
      entry.Entity === 'PCH' || entry.Entity === 'CHA'
    );
    
    // Process as single consolidated entity (keep all entries including intercompany)
    const result: Record<string, CompanyData2> = {
      'PAS': processEntityBudgetData(consolidatedEntries, 'PAS', selectedPeriod)
    };
    
    return result;
  }

  // Filter by company if not ALL
  let filteredEntries = glEntries;
  if (company !== 'ALL') {
    filteredEntries = glEntries.filter(entry => entry.Entity === company);
  }

  // Group by entity
  const byEntity: Record<string, GLJournalEntry2[]> = {};
  filteredEntries.forEach(entry => {
    if (!byEntity[entry.Entity]) {
      byEntity[entry.Entity] = [];
    }
    byEntity[entry.Entity].push(entry);
  });

  // Process each entity
  const result: Record<string, CompanyData2> = {};
  
  for (const [entity, entries] of Object.entries(byEntity)) {
    result[entity] = processEntityBudgetData(entries, entity, selectedPeriod);
  }

  return result;
}

function normalizeAccountType(accountType: string): string {
  const lower = accountType.toLowerCase().trim();
  
  // Normalize COGS variations (budget uses "Cost Of" with capital O)
  if (lower.includes('cost of goods sold') || lower.includes('cost of goods sold')) {
    if (lower.includes('third party')) {
      return 'Cost of Goods Sold Third Party';
    }
    if (lower.includes('intercompany')) {
      return 'COGS Intercompany';
    }
  }
  
  // Normalize Sales variations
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

function processEntityBudgetData(entries: GLJournalEntry2[], entity: string, selectedPeriod: number): CompanyData2 {
  // Group by AcctType -> AcctId -> Period
  const dataMap = new Map<string, Map<string, Map<number, number>>>();
  
  entries.forEach(entry => {
    const acctType = normalizeAccountType(entry.AcctType.trim());
    if (!dataMap.has(acctType)) {
      dataMap.set(acctType, new Map());
    }
    
    const typeMap = dataMap.get(acctType)!;
    if (!typeMap.has(entry.AcctId)) {
      typeMap.set(entry.AcctId, new Map());
    }
    
    const acctMap = typeMap.get(entry.AcctId)!;
    const currentAmount = acctMap.get(entry.Period) || 0;
    acctMap.set(entry.Period, currentAmount + entry.Amount);
  });

  // Build CSV with hierarchical structure
  const lines: string[] = [];
  
  // Headers: Account ID, Account, Jan-Dec, YTD, Budget Year (Period 13)
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const budgetYear = entries[0]?.Year || 2025;
  lines.push(['Account ID', 'Account', ...monthNames, 'YTD', budgetYear.toString()].join(','));

  const accountTypeMappings: Record<string, AccountTypeMapping[]> = {
    revenue: [],
    cogs: [],
    expenses: [],
    otherIncome: [],
    otherExpenses: []
  };

  // Separate account types by category
  const revenueTypes: string[] = [];
  const cogsTypes: string[] = [];
  const expenseTypes: string[] = [];

  for (const acctType of dataMap.keys()) {
    const firstEntry = entries.find(e => normalizeAccountType(e.AcctType.trim()) === acctType);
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

  // Track totals for calculations
  let totalRevenue: Map<number, number> = new Map();
  let totalCOGS: Map<number, number> = new Map();
  let totalExpenses: Map<number, number> = new Map();
  
  // Track intercompany totals for PAS IC Eliminations
  const isPASConsolidated = entity === 'PAS';

  // Process Revenue
  if (revenueTypes.length > 0) {
    revenueTypes.forEach(acctType => {
      const typeMap = dataMap.get(acctType)!;
      const typeTotal: Map<number, number> = new Map();

      // Add account type header (section name in Account column, empty Account ID and values)
      lines.push(`,  ${acctType}` + ','.repeat(14)); // Empty Account ID, section name in Account column, 14 empty values

      // Add individual accounts
      for (const [acctId, periodMap] of typeMap) {
        const acctName = entries.find(e => e.AcctId === acctId)?.AcctName || acctId;
        const values: number[] = [];

        // Periods 1-12 (months)
        let ytdAmount = 0;
        for (let period = 1; period <= 12; period++) {
          const amount = periodMap.get(period) || 0; // Revenue as positive
          values.push(amount);
          if (period <= selectedPeriod) {
            ytdAmount += amount;
          }
          const currentTotal = typeTotal.get(period) || 0;
          typeTotal.set(period, currentTotal + amount);
        }

        // YTD (sum of Jan-Dec)
        values.push(ytdAmount);

        // Period 13 (annual)
        const annualAmount = periodMap.get(13) || 0;
        values.push(annualAmount);
        const currentTotal = typeTotal.get(13) || 0;
        typeTotal.set(13, currentTotal + annualAmount);

        lines.push(`${acctId},    ${acctName},${values.join(',')}`);
      }

      // Add type subtotal with YTD
      const subtotalValues: number[] = [];
      let subtotalYTD = 0;
      for (let period = 1; period <= 12; period++) {
        const amount = typeTotal.get(period) || 0;
        subtotalValues.push(amount);
        if (period <= selectedPeriod) {
          subtotalYTD += amount;
        }
        const currentRevTotal = totalRevenue.get(period) || 0;
        totalRevenue.set(period, currentRevTotal + amount);
      }
      subtotalValues.push(subtotalYTD); // YTD
      subtotalValues.push(typeTotal.get(13) || 0); // Annual
      
      const currentRevTotal13 = totalRevenue.get(13) || 0;
      totalRevenue.set(13, currentRevTotal13 + (typeTotal.get(13) || 0));
      
      lines.push(`,  Total ${acctType},${subtotalValues.join(',')}`);

      // Add IC Sales Elimination for PAS consolidated
      if (isPASConsolidated && acctType.toLowerCase().includes('intercompany') && acctType.toLowerCase().includes('sales')) {
        const icElimValues: number[] = [];
        let icElimYTD = 0;
        for (let period = 1; period <= 12; period++) {
          const amount = -(typeTotal.get(period) || 0); // Negate for elimination
          icElimValues.push(amount);
          if (period <= selectedPeriod) {
            icElimYTD += amount;
          }
        }
        icElimValues.push(icElimYTD); // YTD
        icElimValues.push(-(typeTotal.get(13) || 0)); // Annual (negated)
        
        lines.push(`,IC Sales Elimination,${icElimValues.join(',')}`);
        
        // Add IC Elimination to total revenue
        for (let period = 1; period <= 12; period++) {
          const currentRev = totalRevenue.get(period) || 0;
          totalRevenue.set(period, currentRev + icElimValues[period - 1]);
        }
        const currentRev13 = totalRevenue.get(13) || 0;
        totalRevenue.set(13, currentRev13 + icElimValues[13]);
      }

      // Store mapping
      accountTypeMappings.revenue.push({
        normalizedName: acctType,
        originalTypes: [acctType]
      });
    });

    // Total Revenue with YTD
    const revValues: number[] = [];
    let revenueYTD = 0;
    for (let period = 1; period <= 12; period++) {
      const amount = totalRevenue.get(period) || 0;
      revValues.push(amount);
      if (period <= selectedPeriod) {
        revenueYTD += amount;
      }
    }
    revValues.push(revenueYTD); // YTD
    revValues.push(totalRevenue.get(13) || 0); // Annual
    lines.push('');
  }

  // Process COGS
  if (cogsTypes.length > 0) {
    cogsTypes.forEach(acctType => {
      const typeMap = dataMap.get(acctType)!;
      const typeTotal: Map<number, number> = new Map();

      lines.push(`,  ${acctType}` + ','.repeat(14));

      for (const [acctId, periodMap] of typeMap) {
        const acctName = entries.find(e => e.AcctId === acctId)?.AcctName || acctId;
        const values: number[] = [];
        let ytdAmount = 0;

        for (let period = 1; period <= 12; period++) {
          const amount = periodMap.get(period) || 0;
          values.push(amount);
          if (period <= selectedPeriod) {
            ytdAmount += amount;
          }
          const currentTotal = typeTotal.get(period) || 0;
          typeTotal.set(period, currentTotal + amount);
        }

        values.push(ytdAmount); // YTD

        const annualAmount = periodMap.get(13) || 0;
        values.push(annualAmount);
        const currentTotal = typeTotal.get(13) || 0;
        typeTotal.set(13, currentTotal + annualAmount);

        lines.push(`${acctId},    ${acctName},${values.join(',')}`);
      }

      const subtotalValues: number[] = [];
      let subtotalYTD = 0;
      for (let period = 1; period <= 12; period++) {
        const amount = typeTotal.get(period) || 0;
        subtotalValues.push(amount);
        if (period <= selectedPeriod) {
          subtotalYTD += amount;
        }
        const currentCogsTotal = totalCOGS.get(period) || 0;
        totalCOGS.set(period, currentCogsTotal + amount);
      }
      subtotalValues.push(subtotalYTD); // YTD
      subtotalValues.push(typeTotal.get(13) || 0); // Annual
      
      const currentCogsTotal13 = totalCOGS.get(13) || 0;
      totalCOGS.set(13, currentCogsTotal13 + (typeTotal.get(13) || 0));
      
      lines.push(`,  Total ${acctType},${subtotalValues.join(',')}`);

      // Add IC COGS Elimination for PAS consolidated
      if (isPASConsolidated && acctType.toLowerCase().includes('intercompany') && acctType.toLowerCase().includes('cogs')) {
        const icElimValues: number[] = [];
        let icElimYTD = 0;
        for (let period = 1; period <= 12; period++) {
          const amount = -(typeTotal.get(period) || 0); // Negate for elimination
          icElimValues.push(amount);
          if (period <= selectedPeriod) {
            icElimYTD += amount;
          }
        }
        icElimValues.push(icElimYTD); // YTD
        icElimValues.push(-(typeTotal.get(13) || 0)); // Annual (negated)
        
        lines.push(`,IC COGS Elimination,${icElimValues.join(',')}`);
        
        // Add IC Elimination to total COGS
        for (let period = 1; period <= 12; period++) {
          const currentCOGS = totalCOGS.get(period) || 0;
          totalCOGS.set(period, currentCOGS + icElimValues[period - 1]);
        }
        const currentCOGS13 = totalCOGS.get(13) || 0;
        totalCOGS.set(13, currentCOGS13 + icElimValues[13]);
      }

      accountTypeMappings.cogs.push({
        normalizedName: acctType,
        originalTypes: [acctType]
      });
    });

    const cogsValues: number[] = [];
    let cogsYTD = 0;
    for (let period = 1; period <= 12; period++) {
      const amount = totalCOGS.get(period) || 0;
      cogsValues.push(amount);
      if (period <= selectedPeriod) {
        cogsYTD += amount;
      }
    }
    cogsValues.push(cogsYTD); // YTD
    cogsValues.push(totalCOGS.get(13) || 0); // Annual
    lines.push(`,Total COGS,${cogsValues.join(',')}`);
    lines.push('');
  }

  // Gross Margin with YTD
  const grossMarginValues: number[] = [];
  let grossMarginYTD = 0;
  for (let period = 1; period <= 12; period++) {
    const rev = totalRevenue.get(period) || 0;
    const cogs = totalCOGS.get(period) || 0;
    const gm = rev - cogs;
    grossMarginValues.push(gm);
    if (period <= selectedPeriod) {
      grossMarginYTD += gm;
    }
  }
  grossMarginValues.push(grossMarginYTD); // YTD
  const revAnnual = totalRevenue.get(13) || 0;
  const cogsAnnual = totalCOGS.get(13) || 0;
  grossMarginValues.push(revAnnual - cogsAnnual); // Annual
  lines.push(`,Gross Margin,${grossMarginValues.join(',')}`);
  
  // Calculate Gross Margin % = (Gross Margin / Revenue) * 100
  const grossMarginPercent: (string | number)[] = [];
  for (let period = 1; period <= 12; period++) {
    const rev = totalRevenue.get(period) || 0;
    if (rev === 0) {
      grossMarginPercent.push('');
    } else {
      const gm = grossMarginValues[period - 1];
      grossMarginPercent.push(((gm / rev) * 100).toFixed(1));
    }
  }
  // YTD %
  let revenueYTDCalc = 0;
  for (let period = 1; period <= selectedPeriod; period++) {
    revenueYTDCalc += totalRevenue.get(period) || 0;
  }
  if (revenueYTDCalc === 0) {
    grossMarginPercent.push('');
  } else {
    const gmYTD = grossMarginValues[12];
    grossMarginPercent.push(((gmYTD / revenueYTDCalc) * 100).toFixed(1));
  }
  // Annual %
  if (revAnnual === 0) {
    grossMarginPercent.push('');
  } else {
    const gmAnnual = grossMarginValues[13];
    grossMarginPercent.push(((gmAnnual / revAnnual) * 100).toFixed(1));
  }
  lines.push(`,Gross Margin %,${grossMarginPercent.join(',')}`);
  
  lines.push('');

  // Process Expenses
  if (expenseTypes.length > 0) {
    expenseTypes.forEach(acctType => {
      const typeMap = dataMap.get(acctType)!;
      const typeTotal: Map<number, number> = new Map();

      lines.push(`,  ${acctType}` + ','.repeat(14));

      for (const [acctId, periodMap] of typeMap) {
        const acctName = entries.find(e => e.AcctId === acctId)?.AcctName || acctId;
        const values: number[] = [];
        let ytdAmount = 0;

        for (let period = 1; period <= 12; period++) {
          const amount = periodMap.get(period) || 0;
          values.push(amount);
          if (period <= selectedPeriod) {
            ytdAmount += amount;
          }
          const currentTotal = typeTotal.get(period) || 0;
          typeTotal.set(period, currentTotal + amount);
        }

        values.push(ytdAmount); // YTD

        const annualAmount = periodMap.get(13) || 0;
        values.push(annualAmount);
        const currentTotal = typeTotal.get(13) || 0;
        typeTotal.set(13, currentTotal + annualAmount);

        lines.push(`${acctId},    ${acctName},${values.join(',')}`);
      }

      const subtotalValues: number[] = [];
      let subtotalYTD = 0;
      for (let period = 1; period <= 12; period++) {
        const amount = typeTotal.get(period) || 0;
        subtotalValues.push(amount);
        if (period <= selectedPeriod) {
          subtotalYTD += amount;
        }
        const currentExpTotal = totalExpenses.get(period) || 0;
        totalExpenses.set(period, currentExpTotal + amount);
      }
      subtotalValues.push(subtotalYTD); // YTD
      subtotalValues.push(typeTotal.get(13) || 0); // Annual
      
      const currentExpTotal13 = totalExpenses.get(13) || 0;
      totalExpenses.set(13, currentExpTotal13 + (typeTotal.get(13) || 0));
      
      lines.push(`,  Total ${acctType},${subtotalValues.join(',')}`);

      accountTypeMappings.expenses.push({
        normalizedName: acctType,
        originalTypes: [acctType]
      });
    });

    const expValues: number[] = [];
    let expensesYTD = 0;
    for (let period = 1; period <= 12; period++) {
      const amount = totalExpenses.get(period) || 0;
      expValues.push(amount);
      if (period <= selectedPeriod) {
        expensesYTD += amount;
      }
    }
    expValues.push(expensesYTD); // YTD
    expValues.push(totalExpenses.get(13) || 0); // Annual
    lines.push(`,Total Operating Expenses,${expValues.join(',')}`);
    lines.push('');
  }

  // Calculate EBIT = Gross Margin - Operating Expenses
  const ebitValues: number[] = [];
  for (let period = 1; period <= 12; period++) {
    const gm = grossMarginValues[period - 1] || 0;
    const exp = totalExpenses.get(period) || 0;
    ebitValues.push(gm - exp);
  }
  let expensesYTDCalc = 0;
  for (let period = 1; period <= selectedPeriod; period++) {
    expensesYTDCalc += totalExpenses.get(period) || 0;
  }
  ebitValues.push(grossMarginValues[12] - expensesYTDCalc); // YTD
  ebitValues.push(grossMarginValues[13] - (totalExpenses.get(13) || 0)); // Annual
  lines.push(`,EBIT,${ebitValues.join(',')}`);
  lines.push('');

  // Other Income (if any accounts exist with AcctClass = 'Income' or 'Other Income')
  const otherIncomeEntries = entries.filter(e => {
    const acctClass = e.AcctClass.toLowerCase();
    return acctClass === 'income' || acctClass === 'other income';
  });

  let otherIncomeValues: number[] = new Array(14).fill(0);
  if (otherIncomeEntries.length > 0) {
    const otherIncomeMap = new Map<number, number>();
    otherIncomeEntries.forEach(entry => {
      const current = otherIncomeMap.get(entry.Period) || 0;
      otherIncomeMap.set(entry.Period, current + entry.Amount);
    });
    
    // Build values array
    let ytdOtherIncome = 0;
    for (let period = 1; period <= 12; period++) {
      const amount = otherIncomeMap.get(period) || 0;
      otherIncomeValues[period - 1] = amount;
      if (period <= selectedPeriod) {
        ytdOtherIncome += amount;
      }
    }
    otherIncomeValues[12] = ytdOtherIncome;
    otherIncomeValues[13] = otherIncomeMap.get(13) || 0;
  }
  lines.push(`,Other Income,${otherIncomeValues.join(',')}`);

  // Income Before Tax = EBIT + Other Income
  const incomeBeforeTaxValues: number[] = [];
  for (let i = 0; i < 14; i++) {
    incomeBeforeTaxValues.push(ebitValues[i] + otherIncomeValues[i]);
  }
  lines.push(`,Income Before Tax,${incomeBeforeTaxValues.join(',')}`);

  // Income Tax (if any accounts exist with AcctClass = 'Taxes')
  const incomeTaxEntries = entries.filter(e => {
    const acctClass = e.AcctClass.toLowerCase();
    return acctClass === 'taxes';
  });

  let incomeTaxValues: number[] = new Array(14).fill(0);
  if (incomeTaxEntries.length > 0) {
    const incomeTaxMap = new Map<number, number>();
    incomeTaxEntries.forEach(entry => {
      const current = incomeTaxMap.get(entry.Period) || 0;
      incomeTaxMap.set(entry.Period, current + entry.Amount);
    });
    
    // Build values array
    let ytdIncomeTax = 0;
    for (let period = 1; period <= 12; period++) {
      const amount = incomeTaxMap.get(period) || 0;
      incomeTaxValues[period - 1] = amount;
      if (period <= selectedPeriod) {
        ytdIncomeTax += amount;
      }
    }
    incomeTaxValues[12] = ytdIncomeTax;
    incomeTaxValues[13] = incomeTaxMap.get(13) || 0;
  }
  lines.push(`,Income Tax,${incomeTaxValues.join(',')}`);

  // Net Income = Income Before Tax - Income Tax
  const netIncomeValues: number[] = [];
  for (let i = 0; i < 14; i++) {
    netIncomeValues.push(incomeBeforeTaxValues[i] - incomeTaxValues[i]);
  }
  lines.push(`,Net Income,${netIncomeValues.join(',')}`);

  // Calculate Profit Margin % = (Net Income / Revenue) * 100
  const profitMarginPercent: (string | number)[] = [];
  for (let period = 1; period <= 12; period++) {
    const rev = totalRevenue.get(period) || 0;
    if (rev === 0) {
      profitMarginPercent.push('');
    } else {
      const ni = netIncomeValues[period - 1];
      profitMarginPercent.push(((ni / rev) * 100).toFixed(1));
    }
  }
  // YTD %
  let revenueYTDCalc2 = 0;
  for (let period = 1; period <= selectedPeriod; period++) {
    revenueYTDCalc2 += totalRevenue.get(period) || 0;
  }
  if (revenueYTDCalc2 === 0) {
    profitMarginPercent.push('');
  } else {
    const niYTD = netIncomeValues[12];
    profitMarginPercent.push(((niYTD / revenueYTDCalc2) * 100).toFixed(1));
  }
  // Annual %
  if (revAnnual === 0) {
    profitMarginPercent.push('');
  } else {
    const niAnnual = netIncomeValues[13];
    profitMarginPercent.push(((niAnnual / revAnnual) * 100).toFixed(1));
  }
  lines.push(`,Profit Margin %,${profitMarginPercent.join(',')}`);

  // DEBUG: Log the generated CSV structure
  console.log('═══════════════════════════════════════════════');
  console.log(`[BUDGET] Entity: ${entity}`);
  console.log(`[BUDGET] Total lines generated: ${lines.length}`);
  console.log('[BUDGET] First 20 lines of CSV:');
  lines.slice(0, 20).forEach((line, i) => {
    console.log(`  Line ${i}: "${line}"`);
    const cells = line.split(',');
    console.log(`    Parsed: [${cells.slice(0, 5).map(c => `"${c}"`).join(', ')}${cells.length > 5 ? ', ...' : ''}] (${cells.length} cells)`);
  });
  console.log('[BUDGET] Sample Revenue section:');
  const revenueStart = lines.findIndex(l => l === 'REVENUE');
  if (revenueStart >= 0) {
    lines.slice(revenueStart, Math.min(revenueStart + 15, lines.length)).forEach((line, i) => {
      console.log(`  Line ${revenueStart + i}: "${line}"`);
    });
  }
  console.log('═══════════════════════════════════════════════');

  return {
    title: `${entity} Budget`,
    csv: lines.join('\n'),
    accountTypeMappings: {
      revenue: accountTypeMappings.revenue,
      cogs: accountTypeMappings.cogs,
      expenses: accountTypeMappings.expenses,
      otherIncome: accountTypeMappings.otherIncome,
      otherExpenses: accountTypeMappings.otherExpenses
    }
  };
}

function consolidateBudgetData(companyDataList: CompanyData2[], consolidatedName: string): CompanyData2 {
  // Parse CSV from each company
  const allRows: Map<string, number[]> = new Map();

  companyDataList.forEach(companyData => {
    const lines = companyData.csv.split('\n');
    
    lines.forEach((line, idx) => {
      if (idx === 0) return; // Skip header
      if (!line.trim()) return; // Skip empty lines
      
      const parts = line.split(',');
      if (parts.length < 2) return;
      
      const description = parts[0];
      const values = parts.slice(1).map(v => parseFloat(v) || 0);
      
      if (!allRows.has(description)) {
        allRows.set(description, new Array(14).fill(0)); // 12 months + YTD + Annual
      }
      
      const existing = allRows.get(description)!;
      values.forEach((val, idx) => {
        existing[idx] = (existing[idx] || 0) + val;
      });
    });
  });

  // Rebuild CSV
  const lines: string[] = [];
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  // Extract year from first company's CSV data
  const firstCompanyData = companyDataList[0]?.csv?.split('\n')[1];
  const budgetYear = firstCompanyData ? firstCompanyData.split(',')[0] || '2025' : '2025';
  lines.push(['Account ID', 'Account', ...monthNames, 'YTD', budgetYear].join(','));

  allRows.forEach((values, description) => {
    // For consolidated data, preserve the empty Account ID for all rows (since we don't have individual account IDs)
    lines.push(`,${description},${values.join(',')}`);
  });

  // Merge account type mappings
  const mergedMappings: AccountTypeMappingsByCategory = {
    revenue: [],
    cogs: [],
    expenses: [],
    otherIncome: [],
    otherExpenses: []
  };

  companyDataList.forEach(cd => {
    if (cd.accountTypeMappings) {
      Object.keys(mergedMappings).forEach(key => {
        const mappings = cd.accountTypeMappings![key as keyof AccountTypeMappingsByCategory] || [];
        mappings.forEach(mapping => {
          if (!mergedMappings[key as keyof AccountTypeMappingsByCategory].find(m => m.normalizedName === mapping.normalizedName)) {
            mergedMappings[key as keyof AccountTypeMappingsByCategory].push(mapping);
          }
        });
      });
    }
  });

  return {
    title: `${consolidatedName} Budget`,
    csv: lines.join('\n'),
    accountTypeMappings: mergedMappings
  };
}
