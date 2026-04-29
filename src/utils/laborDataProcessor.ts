/**
 * Labor Data Processor
 * 
 * Utilities for fetching and processing labor/payroll data from the API.
 * Supports multi-company filtering (CLE and PAS only - other companies don't exist in Paylocity).
 */

import { getApiUrl } from "@/config/api";

export interface LaborSummary {
  company?: string;
  year: number;
  month: number;
  period_type: string;
  gross: number;
  er_taxes: number;
  benefits: number;
  ot_hours: number;
  ot_dollars: number;
  regular_hours: number;
  regular_dollars: number;
  cost_center_count: number;
}

export interface CostCenterData {
  cost_center: string;
  gross: number;
  er_taxes: number;
  benefits: number;
  ot_hours: number;
  ot_dollars: number;
  regular_hours: number;
  regular_dollars: number;
}

export interface AvailablePeriod {
  company?: string;
  year: number;
  month: number;
  has_data: boolean;
}

export interface SyncResult {
  success: boolean;
  message: string;
  company?: string;
  records?: number;
  stats?: {
    employees_processed: number;
    employees_with_data: number;
    cost_centers: number;
    total_gross: number;
  };
}

export interface EmployeeData {
  employee_id: string;
  cost_center: string;
  gross: number;
  er_taxes: number;
  benefits: number;
  regular_hours: number;
  regular_dollars: number;
  ot_hours: number;
  ot_dollars: number;
}

/**
 * Load check dates within a period range
 */
export async function loadCheckDatesForPeriod(
  company: string,
  year: number,
  month: number,
  periodType: string
): Promise<string[]> {
  const params = new URLSearchParams({
    company,
    year: year.toString(),
    month: month.toString(),
    period_type: periodType
  });
  
  try {
    const response = await fetch(getApiUrl(`/api/labor/check-dates-in-range?${params}`));
    if (!response.ok) return [];
    return response.json();
  } catch {
    return [];
  }
}

/**
 * Load labor summary for a company and period
 */
export async function loadLaborSummary(
  company: string,
  year: number, 
  month: number, 
  periodType: string,
  checkDate?: string
): Promise<LaborSummary> {
  const params = new URLSearchParams({
    company,
    year: year.toString(),
    month: month.toString(),
    period_type: periodType
  });
  
  if (checkDate) {
    params.append('check_date', checkDate);
  }
  
  const response = await fetch(getApiUrl(`/api/labor/summary?${params}`));
  
  if (!response.ok) {
    throw new Error(`Failed to load labor summary: ${response.statusText}`);
  }
  
  return response.json();
}

/**
 * Load labor data by cost center for a company
 */
export async function loadLaborByCostCenter(
  company: string,
  year: number,
  month: number,
  periodType: string,
  costCenter?: string,
  checkDate?: string
): Promise<CostCenterData[]> {
  const params = new URLSearchParams({
    company,
    year: year.toString(),
    month: month.toString(),
    period_type: periodType
  });
  
  if (costCenter && costCenter !== 'ALL') {
    params.append('cost_center', costCenter);
  }
  
  if (checkDate) {
    params.append('check_date', checkDate);
  }
  
  const response = await fetch(getApiUrl(`/api/labor/by-cost-center?${params}`));
  
  if (!response.ok) {
    throw new Error(`Failed to load labor data: ${response.statusText}`);
  }
  
  return response.json();
}

/**
 * Load available periods with data for a company
 */
export async function loadAvailablePeriods(company?: string): Promise<AvailablePeriod[]> {
  const params = company ? `?company=${company}` : '';
  const response = await fetch(getApiUrl(`/api/labor/available-periods${params}`));
  
  if (!response.ok) {
    throw new Error(`Failed to load available periods: ${response.statusText}`);
  }
  
  return response.json();
}

/**
 * Load cost centers for a company and year
 */
export async function loadCostCenters(company: string, year: number): Promise<string[]> {
  const response = await fetch(getApiUrl(`/api/labor/cost-centers?company=${company}&year=${year}`));
  
  if (!response.ok) {
    throw new Error(`Failed to load cost centers: ${response.statusText}`);
  }
  
  return response.json();
}

/**
 * Get available companies in Paylocity
 */
export async function loadAvailableCompanies(): Promise<string[]> {
  const response = await fetch(getApiUrl('/api/labor/companies'));
  
  if (!response.ok) {
    // Fallback to hardcoded list if endpoint fails
    return ['CLE', 'PAS'];
  }
  
  return response.json();
}

/**
 * Check if Paylocity is configured
 */
export async function checkPaylocityConfig(): Promise<{ configured: boolean; message?: string }> {
  try {
    const response = await fetch(getApiUrl('/api/labor/config-status'));
    
    if (!response.ok) {
      return { configured: false, message: 'Unable to check configuration' };
    }
    
    return response.json();
  } catch {
    return { configured: false, message: 'API not available' };
  }
}

/**
 * Manually trigger a sync from Paylocity for a specific company and date
 * Uses a 5-minute timeout to handle large datasets (CLE)
 */
export async function syncPayrollData(
  company: string,
  checkDate: string
): Promise<SyncResult> {
  // Create AbortController for 5-minute timeout (CLE can take several minutes)
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 300000); // 5 minute limit
  
  try {
    const response = await fetch(getApiUrl('/api/labor/sync'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ company, check_date: checkDate }),
      signal: controller.signal
    });
    
    clearTimeout(timeoutId);
    
    // Check content type before parsing
    const contentType = response.headers.get('content-type') || '';
    
    if (!response.ok) {
      // If response is JSON, parse the error
      if (contentType.includes('application/json')) {
        const error = await response.json();
        throw new Error(error.detail || 'Sync failed');
      }
      
      // If response is HTML or other, provide helpful message
      if (contentType.includes('text/html')) {
        throw new Error(
          'Sync timed out at server level. Data may have partially synced - try refreshing the page.'
        );
      }
      
      throw new Error(`Sync failed: ${response.status} ${response.statusText}`);
    }
    
    // Verify response is JSON before parsing
    if (!contentType.includes('application/json')) {
      throw new Error('Invalid response format from server');
    }
    
    return response.json();
  } catch (err) {
    clearTimeout(timeoutId);
    
    // Handle abort (timeout)
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Sync timed out after 5 minutes. Data may have partially synced - try refreshing the Labor page.');
    }
    
    // Handle network errors (server completely unreachable)
    if (err instanceof TypeError && err.message.includes('fetch')) {
      throw new Error('Cannot connect to backend. Ensure the API server is running.');
    }
    throw err;
  }
}

/**
 * Load employee-level data for drill-down by cost center
 */
export async function loadEmployeesByCC(
  company: string,
  year: number,
  month: number,
  periodType: string,
  costCenter: string,
  checkDate?: string
): Promise<EmployeeData[]> {
  const params = new URLSearchParams({
    company,
    year: year.toString(),
    month: month.toString(),
    period_type: periodType,
    cost_center: costCenter
  });
  
  // Add check_date if specified (for filtering to a specific pay date)
  if (checkDate) {
    params.append('check_date', checkDate);
  }
  
  try {
    const response = await fetch(getApiUrl(`/api/labor/by-employee?${params}`));
    
    const contentType = response.headers.get('content-type') || '';
    
    if (!response.ok) {
      if (contentType.includes('text/html')) {
        throw new Error('Backend unavailable. Run a manual sync from Admin Settings first.');
      }
      throw new Error(`Failed to load employee data: ${response.statusText}`);
    }
    
    if (!contentType.includes('application/json')) {
      throw new Error('Invalid response format');
    }
    
    return response.json();
  } catch (err) {
    if (err instanceof TypeError && err.message.includes('fetch')) {
      throw new Error('Cannot connect to backend server');
    }
    throw err;
  }
}
