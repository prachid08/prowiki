/**
 * Processor for aggregated financial statement data from backend
 * Converts backend aggregated data into CSV format for display
 */

import { formatPercentage } from './formatters';

export interface AggregatedFinancialData {
  company: string;
  year: number;
  ending_month: number;
  statement_type: string;
  periods: string[];
  aggregated_data: Record<string, Record<string, number>>;
  ytd_current: Record<string, number>;
  ytd_prior: Record<string, number>;
}

export function convertAggregatedToCSV(data: AggregatedFinancialData): string {
  const { periods, aggregated_data, ytd_current, ytd_prior, company, year } = data;
  
  // Helper to get row data
  const getRowData = (category: string): string[] => {
    const monthlyValues = periods.map(period => {
      const value = aggregated_data[category]?.[period] || 0;
      return value.toFixed(2);
    });
    
    const ytdCurrent = (ytd_current[category] || 0).toFixed(2);
    const ytdPrior = (ytd_prior[category] || 0).toFixed(2);
    
    return [...monthlyValues, ytdCurrent, ytdPrior];
  };
  
  // Helper to calculate totals
  const calculateTotal = (categories: string[]): string[] => {
    const totals: number[] = [];
    
    // Monthly totals
    periods.forEach((period, idx) => {
      const monthTotal = categories.reduce((sum, cat) => {
        return sum + (aggregated_data[cat]?.[period] || 0);
      }, 0);
      totals[idx] = monthTotal;
    });
    
    // YTD current
    const ytdCurrentTotal = categories.reduce((sum, cat) => {
      return sum + (ytd_current[cat] || 0);
    }, 0);
    totals.push(ytdCurrentTotal);
    
    // YTD prior
    const ytdPriorTotal = categories.reduce((sum, cat) => {
      return sum + (ytd_prior[cat] || 0);
    }, 0);
    totals.push(ytdPriorTotal);
    
    return totals.map(v => v.toFixed(2));
  };
  
  // Build CSV
  const ytdCurrentLabel = `YTD ${year}`;
  const ytdPriorLabel = `YTD ${year - 1}`;
  const headers = ['Account', ...periods, ytdCurrentLabel, ytdPriorLabel];
  const csvLines = [headers.join(',')];
  
  // Revenue Section
  csvLines.push('Revenue,' + new Array(periods.length + 2).fill('').join(','));
  
  csvLines.push(`  Sales Third Party,${getRowData('Sales Third Party').join(',')}`);
  
  if (company !== 'CLE') {
    csvLines.push(`  Sales Intercompany,${getRowData('Sales Intercompany').join(',')}`);
    
    // IC Elimination (negative of intercompany)
    const icSalesElim = getRowData('Sales Intercompany').map(v => (-parseFloat(v)).toFixed(2));
    csvLines.push(`  IC Sales Elimination,${icSalesElim.join(',')}`);
  }
  
  const revenueCategories = company === 'CLE' 
    ? ['Sales Third Party']
    : ['Sales Third Party', 'Sales Intercompany'];
  
  const totalRevenue = calculateTotal(revenueCategories);
  // Subtract IC elimination
  if (company !== 'CLE') {
    const icSalesElim = getRowData('Sales Intercompany');
    for (let i = 0; i < totalRevenue.length; i++) {
      totalRevenue[i] = (parseFloat(totalRevenue[i]) - parseFloat(icSalesElim[i])).toFixed(2);
    }
  }
  csvLines.push(`Total Revenue,${totalRevenue.join(',')}`);
  
  // COGS Section
  csvLines.push('Cost of Goods Sold,' + new Array(periods.length + 2).fill('').join(','));
  
  csvLines.push(`  Cost Of Goods Sold Third Party,${getRowData('Cost Of Goods Sold Third Party').join(',')}`);
  csvLines.push(`  Cost Of Goods Sold Intercompany,${getRowData('Cost Of Goods Sold Intercompany').join(',')}`);
  
  // IC COGS Elimination
  const icCogsElim = getRowData('Cost Of Goods Sold Intercompany').map(v => (-parseFloat(v)).toFixed(2));
  csvLines.push(`  IC COGS Elimination,${icCogsElim.join(',')}`);
  
  const cogsCategories = ['Cost Of Goods Sold Third Party', 'Cost Of Goods Sold Intercompany'];
  const totalCOGS = calculateTotal(cogsCategories);
  // Subtract IC elimination
  for (let i = 0; i < totalCOGS.length; i++) {
    totalCOGS[i] = (parseFloat(totalCOGS[i]) - parseFloat(icCogsElim[i])).toFixed(2);
  }
  csvLines.push(`Total Cost of Goods Sold,${totalCOGS.join(',')}`);
  
  // Gross Profit
  const grossProfit = totalRevenue.map((rev, idx) => 
    (parseFloat(rev) - parseFloat(totalCOGS[idx])).toFixed(2)
  );
  csvLines.push(`Gross Profit,${grossProfit.join(',')}`);
  
  const grossProfitPercent = totalRevenue.map((rev, idx) => {
    const revVal = parseFloat(rev);
    const gpVal = parseFloat(grossProfit[idx]);
    return revVal !== 0 ? formatPercentage((gpVal / revVal) * 100) : '0.00%';
  });
  csvLines.push(`Gross Profit %,${grossProfitPercent.join(',')}`);
  
  // Operating Expenses
  csvLines.push('Operating Expenses,' + new Array(periods.length + 2).fill('').join(','));
  
  // Add expense categories based on what's available
  const expenseCategories = [
    'Expenses Personnel Sales',
    'Expenses Personnel Benefits',
    'Expenses Sales Personnel',
    'Expenses Sales Benefits',
    'Transportation',
    'Occupancy',
    'Administration'
  ];
  
  expenseCategories.forEach(category => {
    if (aggregated_data[category]) {
      csvLines.push(`  ${category},${getRowData(category).join(',')}`);
    }
  });
  
  const availableExpenses = expenseCategories.filter(cat => aggregated_data[cat]);
  const totalExpenses = calculateTotal(availableExpenses);
  csvLines.push(`Total Operating Expenses,${totalExpenses.join(',')}`);
  
  // Operating Income
  const operatingIncome = grossProfit.map((gp, idx) => 
    (parseFloat(gp) - parseFloat(totalExpenses[idx])).toFixed(2)
  );
  csvLines.push(`Operating Income,${operatingIncome.join(',')}`);
  
  return csvLines.join('\n');
}
