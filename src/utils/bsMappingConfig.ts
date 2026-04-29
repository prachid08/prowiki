/**
 * Balance Sheet Mapping Configuration
 * 
 * This defines the structure for the Balance Sheet Detail report (FS03).
 * Accounts are grouped by AcctClass (Assets, Liabilities, Equity) and then by AcctType.
 * Row markers (A, L, E) are used for styling and future mapping adjustments.
 */

export interface BSLineConfig {
  code: string;           // Line code (e.g., 'A1', 'L1', 'E1')
  label: string;          // Display label
  type: 'detail' | 'subtotal' | 'header' | 'total';
  section: 'Assets' | 'Liabilities' | 'Equity';
  classMapping: 'A' | 'L' | 'E';
  typeId?: number;        // Account type ID for natural grouping
  isTotal?: boolean;      // Major total lines
}

// Section order for the Balance Sheet report
export const bsSectionOrder = ['Assets', 'Liabilities', 'Equity'];

// Map AcctClass to row type marker prefix
export const classToPrefixMap: Record<string, 'A' | 'L' | 'E'> = {
  'Assets': 'A',
  'Liabilities': 'L',
  'Equity': 'E'
};

/**
 * Get the row type prefix based on AcctClass
 */
export function getRowTypePrefix(acctClass: string): 'A' | 'L' | 'E' {
  const normalized = acctClass.trim();
  return classToPrefixMap[normalized] || 'A';
}

/**
 * Section header labels for display
 */
export const bsSectionHeaders: Record<string, string> = {
  'Assets': 'ASSETS',
  'Liabilities': 'LIABILITIES',
  'Equity': 'EQUITY'
};

/**
 * Row type marker formats for FinancialTable2 styling
 * 
 * [A_HEADER] - Assets section header
 * [A_SUBTOTAL] - Asset account type subtotal
 * [A_TOTAL] - Total Assets
 * [L_HEADER] - Liabilities section header
 * [L_SUBTOTAL] - Liability account type subtotal
 * [L_TOTAL] - Total Liabilities
 * [E_HEADER] - Equity section header
 * [E_SUBTOTAL] - Equity account type subtotal
 * [E_TOTAL] - Total Equity
 * [TOTAL] - Total Liabilities and Equity (balance check line)
 */
export type BSRowMarker = 
  | '[A_HEADER]' 
  | '[A_SUBTOTAL]' 
  | '[A_TOTAL]'
  | '[L_HEADER]' 
  | '[L_SUBTOTAL]' 
  | '[L_TOTAL]'
  | '[E_HEADER]' 
  | '[E_SUBTOTAL]' 
  | '[E_TOTAL]'
  | '[TOTAL]';

/**
 * Build row marker based on class and type
 */
export function buildBSRowMarker(classPrefix: 'A' | 'L' | 'E', markerType: 'HEADER' | 'SUBTOTAL' | 'TOTAL'): BSRowMarker {
  return `[${classPrefix}_${markerType}]` as BSRowMarker;
}
