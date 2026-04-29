/**
 * Formats a number as USD currency. Handles null/undefined/non-numeric values.
 * @param value - The value to format.
 * @returns The formatted currency string or an empty string.
 */
export function formatCurrency(value: string | number | null | undefined): string {
  // Handle all falsy values and non-numeric inputs
  if (value === null || value === undefined || value === '' || 
      (typeof value === 'string' && value.trim() === '')) {
    return '$0';
  }
  
  // Convert to string safely
  let stringValue: string;
  try {
    stringValue = typeof value === 'number' ? value.toString() : String(value);
  } catch (error) {
    return '$0';
  }
  
  const num = parseFloat(stringValue);
  if (isNaN(num) || !isFinite(num)) {
    return '$0';
  }
  const isNegative = num < 0;
  const formatted = Math.abs(num).toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  });
  return isNegative ? `($${formatted})` : `$${formatted}`;
}

/**
 * Formats a number as USD currency with cents. Handles null/undefined/non-numeric values.
 * @param value - The value to format.
 * @returns The formatted currency string with 2 decimal places.
 */
export function formatCurrencyWithCents(value: string | number | null | undefined): string {
  // Handle all falsy values and non-numeric inputs
  if (value === null || value === undefined || value === '' || 
      (typeof value === 'string' && value.trim() === '')) {
    return '$0.00';
  }
  
  // Convert to string safely
  let stringValue: string;
  try {
    stringValue = typeof value === 'number' ? value.toString() : String(value);
  } catch (error) {
    return '$0.00';
  }
  
  const num = parseFloat(stringValue);
  if (isNaN(num) || !isFinite(num)) {
    return '$0.00';
  }
  
  const isNegative = num < 0;
  const formatted = Math.abs(num).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  
  return isNegative ? `($${formatted})` : `$${formatted}`;
}

/**
 * Formats a number as a percentage. Handles null/undefined/non-numeric values.
 * @param value - The percentage value to format.
 * @returns The formatted percentage string.
 */
export function formatPercentage(value: number | null | undefined): string {
  // Handle null, undefined, NaN, and non-finite values
  if (value === null || value === undefined || isNaN(value) || !isFinite(value)) {
    return '0.0%';
  }
  
  // Clamp extremely large values to reasonable range
  let clampedValue = value;
  if (Math.abs(value) > 10000) {  // If percentage is > 10,000%, something is wrong
    clampedValue = 0;
  } else if (value > 100) {
    clampedValue = 100;
  } else if (value < -100) {
    clampedValue = -100;
  }
  
  // Format with exactly 1 decimal place
  return `${clampedValue.toFixed(1)}%`;
}

/**
 * Formats a number with comma separators and specified decimal places.
 * Handles null/undefined/non-numeric values.
 * @param value - The value to format.
 * @param decimals - Number of decimal places (default: 1).
 * @returns The formatted number string.
 */
export function formatNumber(value: number | null | undefined, decimals: number = 1): string {
  if (value === null || value === undefined || isNaN(value) || !isFinite(value)) {
    return '0.0';
  }
  
  return value.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
}

/**
 * Parses raw CSV text into a 2D array.
 * Handles quoted values that contain commas.
 * @param csvText - The string of CSV data.
 * @returns A 2D array representing the CSV.
 */
export function parseCSV(csvText: string): string[][] {
  return csvText.split('\n').map(row => {
    const cells: string[] = [];
    let current = '';
    let inQuotes = false;
    
    for (let i = 0; i < row.length; i++) {
      const char = row[i];
      
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        cells.push(current);
        current = '';
      } else {
        current += char;
      }
    }
    cells.push(current);
    
    return cells;
  });
}

/**
 * Formats a number as Lbs (pounds) with comma separators.
 * @param value - The value to format.
 * @returns The formatted string with "Lbs" suffix.
 */
export function formatLbs(value: number | null | undefined): string {
  if (value === null || value === undefined || isNaN(value) || !isFinite(value)) {
    return '0 Lbs';
  }
  
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0
  }).format(value) + ' Lbs';
}

/**
 * Formats a number as USD currency in thousands (K) for values > $999.99.
 * Values <= $999.99 are shown as full amounts.
 * @param value - The value to format.
 * @returns The formatted currency string (e.g., $2,345.7K or $500).
 */
export function formatCurrencyInThousands(value: number | null | undefined): string {
  if (value === null || value === undefined || isNaN(value) || !isFinite(value)) {
    return '$0';
  }
  
  const absValue = Math.abs(value);
  const isNegative = value < 0;
  
  if (absValue > 999.99) {
    // Show in thousands with 1 decimal
    const inK = absValue / 1000;
    const formatted = inK.toLocaleString('en-US', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1
    });
    return isNegative ? `($${formatted}K)` : `$${formatted}K`;
  }
  
  // Under $1000, show full amount
  const formatted = absValue.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  });
  return isNegative ? `($${formatted})` : `$${formatted}`;
}