/**
 * P&L Mapping Configuration
 * 
 * This defines the P-line structure for the Base Account P&L report.
 * Accounts are mapped to P-lines by their base account ID (first 5 digits).
 * Any accounts not mapped will appear in an "UNMAPPED ACCOUNTS" section.
 */

export interface PLineConfig {
  code: string;           // P-line code (e.g., 'P1', 'P5', 'P10')
  label: string;          // Display label
  type: 'detail' | 'subtotal' | 'calculated' | 'percentage';
  section: string;        // Section grouping (Revenue, COGS, Margin, Variances, OpEx, EBITDA, etc.)
  accountIds?: string[];  // Base account IDs that map to this P-line (for detail/subtotal types)
  formula?: string;       // Formula for calculated/percentage types (e.g., 'P5 - P9')
  isCredit?: boolean;     // Whether accounts are credit-balance (revenue/income)
  indent?: number;        // Indentation level for display (0 = none, 1 = section, 2 = detail)
  isMargin?: boolean;     // Key margin/total lines (GM1, GM2, EBITDA, EBIT, EBT, Net Income)
  isTotal?: boolean;      // Major subtotal lines (Total Revenue, COGS at Standard, Total OpEx)
  typeId?: number;        // Account type ID from the system
}

// Section order for the P&L report
export const sectionOrder = [
  'Revenue',
  'COGS', 
  'Margin1',
  'Manufacturing Variances',
  'Margin2',
  'OpEx',
  'EBITDA',
  'DA',
  'EBIT',
  'OtherIncome',
  'Interest',
  'EBT',
  'Taxes',
  'NetIncome'
];

/**
 * P-Line Mapping Configuration
 * Based on Proposed_COA_v2.xlsx
 */
export const pLineMapping: PLineConfig[] = [
  // ========== REVENUE SECTION ==========
  { code: 'P1', label: 'Sales Third Party', type: 'subtotal', section: 'Revenue',
    accountIds: ['40000', '41000', '42000', '45000'], isCredit: true, indent: 1, typeId: 400 },
  
  { code: 'P2', label: 'Total Sales Intercompany', type: 'subtotal', section: 'Revenue',
    accountIds: ['48000', '48010'], isCredit: true, indent: 1, typeId: 405 },
  
  { code: 'P4', label: 'IC Sales Elimination', type: 'calculated', section: 'Revenue',
    formula: '-P2', indent: 1 },
  
  { code: 'P5', label: 'Total Revenue', type: 'calculated', section: 'Revenue',
    formula: 'P1', indent: 0, isTotal: true },

  // ========== COGS SECTION ==========
  { code: 'P6', label: 'Total COGS Third Party', type: 'subtotal', section: 'COGS',
    accountIds: ['50000', '50001', '50002'], isCredit: false, indent: 1, typeId: 500 },
  
  { code: 'P7', label: 'Total COGS Intercompany', type: 'subtotal', section: 'COGS',
    accountIds: ['59000', '59010'], isCredit: false, indent: 1, typeId: 510 },
  
  { code: 'P8', label: 'IC COGS Elimination', type: 'calculated', section: 'COGS',
    formula: '-P7', indent: 1 },
  
  { code: 'P9', label: 'COGS at Standard', type: 'calculated', section: 'COGS',
    formula: 'P6', indent: 0, isTotal: true },

  // ========== GM1 MARGIN SECTION ==========
  { code: 'P10', label: 'GM1', type: 'calculated', section: 'Margin1',
    formula: 'P5 - P9', indent: 0, isMargin: true },
  
  { code: 'P11', label: 'GM1 %', type: 'percentage', section: 'Margin1',
    formula: 'P10 / P5', indent: 0 },

  // ========== VARIANCES SECTION ==========
  // Natural grouping: accounts group by acctTypeId matching typeId
  // Override: add specific accountIds to force accounts into this P-line
  { code: 'P12', label: 'Labor Variance', type: 'subtotal', section: 'Manufacturing Variances',
    accountIds: [], isCredit: false, indent: 1, typeId: 515 },
  
  { code: 'P13', label: 'Material Variance', type: 'subtotal', section: 'Manufacturing Variances',
    accountIds: ['78200'], isCredit: false, indent: 1, typeId: 520 },
  
  { code: 'P14', label: 'Overhead Variance', type: 'subtotal', section: 'Manufacturing Variances',
    accountIds: ['78000', '79000', '79010', '79020', '79030', '79040'], isCredit: false, indent: 1, typeId: 525 },

  // ========== GM2 MARGIN SECTION ==========
  { code: 'P15', label: 'GM2', type: 'calculated', section: 'Margin2',
    formula: 'P10 - P12 - P13 - P14', indent: 0, isMargin: true },
  
  { code: 'P16', label: 'GM2 %', type: 'percentage', section: 'Margin2',
    formula: 'P15 / P5', indent: 0 },

  // ========== OPERATING EXPENSES SECTION ==========
  // Natural grouping: accounts group by acctTypeId matching typeId
  // Override: add specific accountIds to force accounts into this P-line
  { code: 'P18', label: 'Selling Expense', type: 'subtotal', section: 'OpEx',
    accountIds: [], isCredit: false, indent: 1, typeId: 620 },
  
  { code: 'P20', label: 'General & Administrative', type: 'subtotal', section: 'OpEx',
    accountIds: [], isCredit: false, indent: 1, typeId: 625 },
  
  { code: 'P21', label: 'R&D', type: 'subtotal', section: 'OpEx',
    accountIds: [], isCredit: false, indent: 1, typeId: 630 },
  
  { code: 'P22', label: 'Allocations', type: 'subtotal', section: 'OpEx',
    accountIds: [], isCredit: false, indent: 1, typeId: 635 },
  
  { code: 'P23', label: 'Miscellaneous Expense', type: 'subtotal', section: 'OpEx',
    accountIds: [], isCredit: false, indent: 1, typeId: 640 },
  
  { code: 'P24', label: 'Total Operating Expenses', type: 'calculated', section: 'OpEx',
    formula: 'P18 + P20 + P21 + P22 + P23', indent: 0, isTotal: true },

  // ========== EBITDA SECTION ==========
  { code: 'P25', label: 'EBITDA', type: 'calculated', section: 'EBITDA',
    formula: 'P15 - P24', indent: 0, isMargin: true },

  // ========== DEPRECIATION & AMORTIZATION SECTION ==========
  { code: 'P28', label: 'Depreciation & Amortization', type: 'subtotal', section: 'DA',
    accountIds: ['70700', '70710'], isCredit: false, indent: 0, typeId: 645 },

  // ========== EBIT SECTION ==========
  { code: 'P30', label: 'EBIT', type: 'calculated', section: 'EBIT',
    formula: 'P25 - P28', indent: 0, isMargin: true },

  // ========== OTHER INCOME SECTION ==========
  { code: 'P32', label: 'Other Income (Expense)', type: 'subtotal', section: 'OtherIncome',
    accountIds: ['80000'], isCredit: true, indent: 0, typeId: 800 },

  // ========== INTEREST EXPENSE SECTION ==========
  { code: 'P33', label: 'Interest Expense', type: 'subtotal', section: 'Interest',
    accountIds: ['77010'], isCredit: false, indent: 0, typeId: 650 },

  // ========== EBT SECTION ==========
  { code: 'P35', label: 'EBT', type: 'calculated', section: 'EBT',
    formula: 'P30 + P32 - P33', indent: 0, isMargin: true },

  // ========== TAXES SECTION ==========
  { code: 'P37', label: 'Income Taxes', type: 'subtotal', section: 'Taxes',
    accountIds: ['85000'], isCredit: false, indent: 0 },

  // ========== NET INCOME SECTION ==========
  { code: 'P40', label: 'Net Income', type: 'calculated', section: 'NetIncome',
    formula: 'P35 - P37', indent: 0, isMargin: true },
  
  { code: 'P45', label: 'ROS %', type: 'percentage', section: 'NetIncome',
    formula: 'P40 / P5', indent: 0 },
];

/**
 * Build a map of base account ID to P-code for quick lookups
 */
export function buildAccountToPLineMap(): Map<string, string> {
  const map = new Map<string, string>();
  
  pLineMapping
    .filter(p => p.type === 'subtotal' && p.accountIds)
    .forEach(p => {
      p.accountIds!.forEach(acctId => {
        // Only map if not already mapped (first mapping wins)
        if (!map.has(acctId)) {
          map.set(acctId, p.code);
        }
      });
    });
  
  return map;
}

/**
 * Get all base account IDs that are mapped to any P-line
 */
export function getMappedAccountIds(): Set<string> {
  const set = new Set<string>();
  
  pLineMapping
    .filter(p => p.accountIds)
    .forEach(p => {
      p.accountIds!.forEach(acctId => set.add(acctId));
    });
  
  return set;
}

/**
 * Get unmapped accounts from a list of base account IDs
 */
export function getUnmappedAccounts(allBaseAcctIds: string[]): string[] {
  const mappedIds = getMappedAccountIds();
  return allBaseAcctIds.filter(id => !mappedIds.has(id));
}

/**
 * Get P-lines by section
 */
export function getPLinesBySection(section: string): PLineConfig[] {
  return pLineMapping.filter(p => p.section === section);
}

/**
 * Get a P-line by code
 */
export function getPLineByCode(code: string): PLineConfig | undefined {
  return pLineMapping.find(p => p.code === code);
}

/**
 * Get section header labels
 */
export const sectionHeaders: Record<string, string> = {
  'Revenue': 'REVENUE',
  'COGS': 'COST OF GOODS SOLD',
  'Margin1': '',  // No header for margin calculations
  'Manufacturing Variances': 'MANUFACTURING VARIANCES',
  'Margin2': '',
  'OpEx': 'OPERATING EXPENSES',
  'EBITDA': '',
  'DA': 'DEPRECIATION & AMORTIZATION',
  'EBIT': '',
  'OtherIncome': 'OTHER INCOME',
  'Interest': 'INTEREST EXPENSE',
  'EBT': '',
  'Taxes': 'INCOME TAXES',
  'NetIncome': ''
};
