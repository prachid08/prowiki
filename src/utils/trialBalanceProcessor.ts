// formatCurrency removed - raw values stored in CSV, formatted in display component

export interface TrialBalanceEntry {
  Entity: string;
  Year: number;
  Period: number;
  AcctId: string;
  AcctName: string;
  AcctType: string;
  AcctClass: string;
  BeginningBalance: number;
  Debits: number;
  Credits: number;
  EndingBalance: number;
}

// Helper function to identify contra-asset accounts (same logic as incomeStatementProcessor2.ts)
function isContraAssetAccount(accountType: string): boolean {
  const normalized = accountType.trim().toLowerCase().replace(/\s+/g, ' ');
  const contraAssetTypes = [
    'accumulated depreciation',
    'allowance for doubtful accounts',
    'allowance for bad debts',
    'reserve for inventory obsolescence'
  ];
  return contraAssetTypes.includes(normalized);
}

interface CompanyData2 {
  title: string;
  csv: string;
}

export class TrialBalanceProcessor {
  private data: TrialBalanceEntry[];
  
  constructor(data: TrialBalanceEntry[]) {
    this.data = data;
  }
  
  processTrialBalance(year: number, month: number): Record<string, CompanyData2> {
    console.log(`[TB-PROCESSOR] Processing ${this.data.length} trial balance entries`);
    
    // Group data by Entity (company)
    const dataByEntity: Record<string, TrialBalanceEntry[]> = {};
    
    this.data.forEach(entry => {
      const entity = entry.Entity;
      if (!dataByEntity[entity]) {
        dataByEntity[entity] = [];
      }
      dataByEntity[entity].push(entry);
    });
    
    const result: Record<string, CompanyData2> = {};
    
    // Process each entity separately
    Object.entries(dataByEntity).forEach(([entity, entries]) => {
      const csv = this.generateCSV(entries, entity, year, month);
      console.log(`[TB-PROCESSOR] ${entity}: Processing ${entries.length} accounts`);
      const uniqueClasses = [...new Set(entries.map(e => e.AcctClass))].sort();
      console.log(`[TB-PROCESSOR] ${entity}: Classes found:`, uniqueClasses);
      const accountRange = entries.map(e => parseFloat(e.AcctId)).filter(n => !isNaN(n));
      if (accountRange.length > 0) {
        console.log(`[TB-PROCESSOR] ${entity}: Account ID range: ${Math.min(...accountRange)} to ${Math.max(...accountRange)}`);
      }
      result[entity] = {
        title: `${entity} Trial Balance`,
        csv
      };
    });
    
    // For PAS, combine PCH and CHA if both exist
    if (dataByEntity['PCH'] && dataByEntity['CHA']) {
      const combinedData = this.aggregateEntities([...dataByEntity['PCH'], ...dataByEntity['CHA']], 'PAS');
      const combinedCSV = this.generateCSV(combinedData, 'PAS', year, month);
      result['PAS'] = {
        title: 'PAS Trial Balance',
        csv: combinedCSV
      };
    }
    
    console.log(`[TB-PROCESSOR] Generated Trial Balance for entities: ${Object.keys(result).join(', ')}`);
    
    return result;
  }
  
  private generateCSV(entries: TrialBalanceEntry[], entity: string, year: number, month: number): string {
    const rows: string[][] = [];
    
    // Header row
    rows.push([
      'Account ID',
      'Account Name',
      'Beginning Balance',
      'Debits',
      'Credits',
      'Ending Balance'
    ]);
    
    // Group by Account Class, then by Account Type
    const dataByClass = this.groupByClass(entries);
    
    // Define the standard Trial Balance account class order
    // Assets first, then Liabilities, Equity, Revenue/Sales, Expenses
    const classOrder = ['Assets', 'Liabilities', 'Equity', 'Revenue', 'Sales', 'Expenses'];

    // Get all classes from data and sort by defined order
    const allClasses = Object.keys(dataByClass).sort((a, b) => {
      const indexA = classOrder.findIndex(c => a.toLowerCase().includes(c.toLowerCase()));
      const indexB = classOrder.findIndex(c => b.toLowerCase().includes(c.toLowerCase()));
      
      // If both are in the defined order, sort by that order
      if (indexA !== -1 && indexB !== -1) {
        return indexA - indexB;
      }
      // If only one is in the defined order, it comes first
      if (indexA !== -1) return -1;
      if (indexB !== -1) return 1;
      // Otherwise, sort alphabetically
      return a.localeCompare(b);
    });
    
    let grandTotalBegBal = 0;
    let grandTotalDebits = 0;
    let grandTotalCredits = 0;
    let grandTotalEndBal = 0;
    
    allClasses.forEach(acctClass => {
      if (!dataByClass[acctClass] || dataByClass[acctClass].length === 0) {
        return; // Skip if no data for this class
      }
      
      // Add Account Class header
      rows.push([acctClass.toUpperCase(), '', '', '', '', '']);
      
      const typeData = this.groupByType(dataByClass[acctClass]);
      // Sort types by the minimum account ID within each type
      const sortedTypes = Object.keys(typeData).sort((a, b) => {
        const minA = Math.min(...typeData[a].map(acc => parseFloat(acc.AcctId) || Infinity));
        const minB = Math.min(...typeData[b].map(acc => parseFloat(acc.AcctId) || Infinity));
        return minA - minB;
      });
      
      let classTotalBegBal = 0;
      let classTotalDebits = 0;
      let classTotalCredits = 0;
      let classTotalEndBal = 0;
      
      sortedTypes.forEach(acctType => {
        const accounts = typeData[acctType].sort((a, b) => {
          // Parse account IDs as numbers for proper numeric sorting
          const numA = parseFloat(a.AcctId);
          const numB = parseFloat(b.AcctId);
          
          // If both are valid numbers, sort numerically
          if (!isNaN(numA) && !isNaN(numB)) {
            return numA - numB;
          }
          
          // Otherwise fall back to string comparison
          return a.AcctId.localeCompare(b.AcctId);
        });
        
        // Add Account Type row
        rows.push([`  ${acctType}`, '', '', '', '', '']);
        
        let typeTotalBegBal = 0;
        let typeTotalDebits = 0;
        let typeTotalCredits = 0;
        let typeTotalEndBal = 0;
        
        // Add individual accounts
        accounts.forEach(account => {
          // Determine if this is a credit-balance account class
          // Credit-balance: Liabilities, Equity, Revenue
          // Debit-balance: Assets, Expenses
          const isCreditBalanceClass = ['Liabilities', 'Equity', 'Revenue', 'Sales'].some(
            cls => account.AcctClass.toLowerCase().includes(cls.toLowerCase())
          );
          
          // Handle contra-asset accounts (show as negative)
          const isContra = account.AcctClass === 'Assets' && isContraAssetAccount(account.AcctType);
          const displayMultiplier = isContra ? -1 : 1;
          
          // Calculate ending balance based on natural balance of account class
          // Credit-balance accounts: Credits increase, Debits decrease
          // Debit-balance accounts: Debits increase, Credits decrease
          // Contra-assets: Credits increase (like credit-balance accounts)
          let endingBalance: number;
          
          if (isCreditBalanceClass || isContra) {
            // Credit-balance or contra-asset: Credits ADD, Debits SUBTRACT
            endingBalance = account.BeginningBalance + account.Credits - account.Debits;
          } else {
            // Debit-balance: Debits ADD, Credits SUBTRACT
            endingBalance = account.BeginningBalance + account.Debits - account.Credits;
          }
          
          // Apply display multiplier (negative for contra-assets only)
          const beginBal = account.BeginningBalance * displayMultiplier;
          const endBal = endingBalance * displayMultiplier;
          
          rows.push([
            `    ${account.AcctId}`,
            account.AcctName,
            beginBal.toString(),
            account.Debits.toString(),
            account.Credits.toString(),
            endBal.toString()
          ]);
          
          typeTotalBegBal += beginBal;
          typeTotalDebits += account.Debits;
          typeTotalCredits += account.Credits;
          typeTotalEndBal += endBal;
        });
        
        // Add Account Type subtotal
        rows.push([
          `  Total ${acctType}`,
          '',
          typeTotalBegBal.toString(),
          typeTotalDebits.toString(),
          typeTotalCredits.toString(),
          typeTotalEndBal.toString()
        ]);
        
        // Add blank row after type subtotal
        rows.push(['', '', '', '', '', '']);
        
        classTotalBegBal += typeTotalBegBal;
        classTotalDebits += typeTotalDebits;
        classTotalCredits += typeTotalCredits;
        classTotalEndBal += typeTotalEndBal;
      });
      
      // Add Account Class total
      rows.push([
        `TOTAL ${acctClass.toUpperCase()}`,
        '',
        classTotalBegBal.toString(),
        classTotalDebits.toString(),
        classTotalCredits.toString(),
        classTotalEndBal.toString()
      ]);
      
      // Add blank row after class total
      rows.push(['', '', '', '', '', '']);
      
      grandTotalBegBal += classTotalBegBal;
      grandTotalDebits += classTotalDebits;
      grandTotalCredits += classTotalCredits;
      grandTotalEndBal += classTotalEndBal;
    });
    
    // Add blank row before grand total
    rows.push(['', '', '', '', '', '']);
    
    // Add GRAND TOTAL row showing that debits equal credits
    rows.push([
      'GRAND TOTAL',
      '',
      grandTotalBegBal.toString(),
      grandTotalDebits.toString(),
      grandTotalCredits.toString(),
      grandTotalEndBal.toString()
    ]);
    
    // For YTD Trial Balance: Debits should equal Credits
    const debitCreditDifference = grandTotalDebits - grandTotalCredits;
    const isBalanced = Math.abs(debitCreditDifference) < 0.01; // Allow for rounding
    
    rows.push(['', '', '', '', '', '']);
    rows.push([
      'VERIFICATION',
      isBalanced ? '✓ Balanced' : `⚠ Out of Balance: ${Math.abs(debitCreditDifference).toFixed(2)}`,
      '',
      `Total Debits: ${grandTotalDebits.toFixed(2)}`,
      `Total Credits: ${grandTotalCredits.toFixed(2)}`,
      ''
    ]);
    
    // Convert rows to CSV string - quote cells containing commas
    return rows.map(row => 
      row.map(cell => cell.includes(',') ? `"${cell}"` : cell).join(',')
    ).join('\n');
  }
  
  private groupByClass(entries: TrialBalanceEntry[]): Record<string, TrialBalanceEntry[]> {
    const grouped: Record<string, TrialBalanceEntry[]> = {};
    
    entries.forEach(entry => {
      const acctClass = entry.AcctClass || 'Other';
      if (!grouped[acctClass]) {
        grouped[acctClass] = [];
      }
      grouped[acctClass].push(entry);
    });
    
    return grouped;
  }
  
  private groupByType(entries: TrialBalanceEntry[]): Record<string, TrialBalanceEntry[]> {
    const grouped: Record<string, TrialBalanceEntry[]> = {};
    
    entries.forEach(entry => {
      const acctType = entry.AcctType || 'Other';
      if (!grouped[acctType]) {
        grouped[acctType] = [];
      }
      grouped[acctType].push(entry);
    });
    
    return grouped;
  }
  
  private aggregateEntities(entries: TrialBalanceEntry[], newEntity: string): TrialBalanceEntry[] {
    console.log(`[TB-PROCESSOR] Aggregating ${entries.length} entries for ${newEntity}`);
    
    // Group entries by AcctId only - accounts should be unique by ID
    const accountMap: Record<string, TrialBalanceEntry> = {};
    
    entries.forEach((entry, index) => {
      const acctId = entry.AcctId?.trim();
      
      if (!acctId) {
        console.warn(`[TB-PROCESSOR] Entry ${index} has no AcctId, skipping:`, entry);
        return;
      }
      
      if (!accountMap[acctId]) {
        // First time seeing this account
        console.log(`[TB-PROCESSOR] New account ${acctId}: ${entry.AcctName}`);
        accountMap[acctId] = {
          ...entry,
          Entity: newEntity
        };
      } else {
        // Account already exists, sum the values
        console.log(`[TB-PROCESSOR] Aggregating duplicate account ${acctId}:`);
        console.log(`  - Existing: BegBal=${accountMap[acctId].BeginningBalance}, Debits=${accountMap[acctId].Debits}, Credits=${accountMap[acctId].Credits}, EndBal=${accountMap[acctId].EndingBalance}`);
        console.log(`  - Adding: BegBal=${entry.BeginningBalance}, Debits=${entry.Debits}, Credits=${entry.Credits}, EndBal=${entry.EndingBalance}`);
        
        accountMap[acctId].BeginningBalance += entry.BeginningBalance;
        accountMap[acctId].Debits += entry.Debits;
        accountMap[acctId].Credits += entry.Credits;
        accountMap[acctId].EndingBalance += entry.EndingBalance;
        
        console.log(`  - Result: BegBal=${accountMap[acctId].BeginningBalance}, Debits=${accountMap[acctId].Debits}, Credits=${accountMap[acctId].Credits}, EndBal=${accountMap[acctId].EndingBalance}`);
        
        // Warn if metadata differs
        if (accountMap[acctId].AcctName !== entry.AcctName) {
          console.warn(`[TB-PROCESSOR] Account name mismatch for ${acctId}: "${accountMap[acctId].AcctName}" vs "${entry.AcctName}"`);
        }
        if (accountMap[acctId].AcctType !== entry.AcctType) {
          console.warn(`[TB-PROCESSOR] Account type mismatch for ${acctId}: "${accountMap[acctId].AcctType}" vs "${entry.AcctType}"`);
        }
        if (accountMap[acctId].AcctClass !== entry.AcctClass) {
          console.warn(`[TB-PROCESSOR] Account class mismatch for ${acctId}: "${accountMap[acctId].AcctClass}" vs "${entry.AcctClass}"`);
        }
      }
    });
    
    const result = Object.values(accountMap);
    console.log(`[TB-PROCESSOR] Aggregation complete: ${entries.length} entries -> ${result.length} unique accounts`);
    
    return result;
  }
}
