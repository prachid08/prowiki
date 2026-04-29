import { format, startOfQuarter, endOfQuarter, startOfYear } from 'date-fns';

export type PeriodType = 'Monthly' | 'QTD' | 'YTD';

export interface DateRange {
  startDate: string;
  endDate: string;
}

/**
 * Calculate date range based on period type and selected year/month
 */
export function calculatePeriodRange(
  year: number,
  month: number,
  periodType: PeriodType
): DateRange {
  // Use the actual selected year from the UI
  const selectedDate = new Date(year, month - 1, 1); // month - 1 because Date constructor uses 0-based months
  
  console.log(`calculatePeriodRange: year=${year}, month=${month}, periodType=${periodType}`);
  
  switch (periodType) {
    case 'Monthly': {
      const startDate = format(selectedDate, 'yyyy-MM-01');
      const lastDay = new Date(year, month, 0).getDate(); // Get last day of the month
      const endDate = format(new Date(year, month - 1, lastDay), 'yyyy-MM-dd');
      console.log(`Monthly range: ${startDate} to ${endDate}`);
      return { startDate, endDate };
    }
    
    case 'QTD': {
      const quarterStart = startOfQuarter(selectedDate);
      const endDate = format(new Date(year, month - 1, new Date(year, month, 0).getDate()), 'yyyy-MM-dd');
      const startDate = format(quarterStart, 'yyyy-MM-dd');
      console.log(`QTD range: ${startDate} to ${endDate}`);
      return { startDate, endDate };
    }
    
    case 'YTD': {
      const yearStart = startOfYear(selectedDate);
      const endDate = format(new Date(year, month - 1, new Date(year, month, 0).getDate()), 'yyyy-MM-dd');
      const startDate = format(yearStart, 'yyyy-MM-dd');
      console.log(`YTD range: ${startDate} to ${endDate}`);
      return { startDate, endDate };
    }
    
    default:
      throw new Error(`Unsupported period type: ${periodType}`);
  }
}

/**
 * Get available years from sales data
 */
export function getAvailableYearsFromSalesData(salesData: Array<{ InvDate: string | number }>): number[] {
  const years = new Set<number>();
  
  salesData.forEach(item => {
    const date = new Date(item.InvDate);
    if (!isNaN(date.getTime())) {
      years.add(date.getFullYear());
    }
  });
  
  return Array.from(years).sort((a, b) => b - a); // Sort descending (newest first)
}

/**
 * Create entity mapping function for sales data
 * Since sales data doesn't have entity field, we'll default to PAS
 * This can be enhanced later with proper mapping logic
 */
export function mapSalesDataToEntity(salesData: any[], selectedCompany: string): any[] {
  // For now, return all data for any company selection
  // In the future, this could map based on RepID ranges, Customer patterns, or State groupings
  return salesData;
}

/**
 * Format period display text
 */
export function formatPeriodDisplay(
  year: number,
  month: number,
  periodType: PeriodType
): string {
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  
  const monthName = monthNames[month - 1];
  
  switch (periodType) {
    case 'Monthly':
      return `${monthName} ${year}`;
    case 'QTD':
      const quarter = Math.ceil(month / 3);
      return `Q${quarter} ${year} (through ${monthName})`;
    case 'YTD':
      return `YTD ${year} (through ${monthName})`;
    default:
      return `${monthName} ${year}`;
  }
}

/**
 * Calculate parameters for the previous period based on period type
 * - Monthly: previous month
 * - QTD: same month in previous quarter
 * - YTD: same month in previous year
 */
export function getPreviousPeriodParams(
  year: number,
  month: number,
  periodType: PeriodType
): { year: number; month: number } {
  switch (periodType) {
    case 'Monthly':
      // Previous month
      if (month === 1) {
        return { year: year - 1, month: 12 };
      }
      return { year, month: month - 1 };
    
    case 'QTD':
      // Previous quarter (same relative position within quarter)
      if (month <= 3) {
        // Q1 -> Q4 of previous year
        return { year: year - 1, month: month + 9 };
      }
      // Q2/Q3/Q4 -> previous quarter same year
      return { year, month: month - 3 };
    
    case 'YTD':
      // Same period last year
      return { year: year - 1, month };
    
    default:
      return { year: year - 1, month };
  }
}

/**
 * Format the previous period label for display
 */
export function formatPreviousPeriodLabel(
  year: number,
  month: number,
  periodType: PeriodType
): string {
  const prevParams = getPreviousPeriodParams(year, month, periodType);
  return formatPeriodDisplay(prevParams.year, prevParams.month, periodType);
}