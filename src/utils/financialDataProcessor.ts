export interface GLJournalEntryAPI {
  CompId: string;
  AcctId: string;
  AcctName: string;
  Period: number;
  Year: number;
  SumOfDebitAmt: number;
  SumOfCreditAmt: number;
  Amount: number;
  AcctClass: string;
  AcctType: string;
}

export interface FinancialStatementsAPI {
  [companyCode: string]: {
    title: string;
    csv: string;
  };
}


// API Configuration - use relative path for Vite proxy
const API_BASE_URL = '/api';

// Global request tracking
let currentRequestId = 0;
const activeRequests = new Map<string, AbortController>();

// API utility function for financial endpoints
async function apiRequest<T>(endpoint: string, params?: Record<string, string | undefined>, requestKey?: string): Promise<T> {
  // Cancel previous request with same key if it exists
  if (requestKey && activeRequests.has(requestKey)) {
    console.log(`[CANCELLED] Cancelling previous financial request: ${requestKey}`);
    activeRequests.get(requestKey)?.abort();
    activeRequests.delete(requestKey);
  }

  let url = `${API_BASE_URL}${endpoint}`;
  
  if (params) {
    const filteredParams = Object.fromEntries(
      Object.entries(params).filter(([_, value]) => value !== undefined)
    );
    const searchParams = new URLSearchParams(filteredParams);
    url += `?${searchParams.toString()}`;
  }

  const requestId = ++currentRequestId;
  console.log(`[FINANCIAL-REQUEST] [${requestId}] API Request: ${endpoint}`, params);
  console.log(`[FINANCIAL-URL] [${requestId}] Full URL: ${url}`);
  
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      console.log(`[FINANCIAL-TIMEOUT] [${requestId}] Request timeout for: ${url}`);
      controller.abort();
    }, 30000); // 30 second timeout for complex queries
    
    if (requestKey) {
      activeRequests.set(requestKey, controller);
    }
    
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
    });
    
    clearTimeout(timeoutId);
    
    console.log(`[FINANCIAL-RESPONSE] [${requestId}] Response received:`, {
      url: url,
      status: response.status,
      statusText: response.statusText
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[FINANCIAL-ERROR] [${requestId}] HTTP error response:`, errorText);
      throw new Error(`HTTP error! status: ${response.status}, response: ${errorText}`);
    }
    
    const responseText = await response.text();
    console.log(`[FINANCIAL-DATA] [${requestId}] Response length: ${responseText.length} chars`);
    
    try {
      const data = JSON.parse(responseText);
      console.log(`[FINANCIAL-SUCCESS] [${requestId}] Success for ${endpoint}:`, { 
        dataType: Array.isArray(data) ? `array[${data.length}]` : typeof data
      });
      
      return data;
    } catch (parseError) {
      console.error(`[FINANCIAL-ERROR] [${requestId}] JSON parse error for ${endpoint}:`, parseError);
      throw new Error(`Failed to parse JSON response from ${endpoint}: ${parseError}`);
    }
  } catch (error) {
    if (error.name === 'AbortError') {
      console.log(`[FINANCIAL-CANCELLED] [${requestId}] Request cancelled: ${endpoint}`);
      throw new Error('Request cancelled');
    }
    console.error(`[FINANCIAL-ERROR] [${requestId}] API error for ${endpoint}:`, error);
    throw error;
  } finally {
    if (requestKey) {
      activeRequests.delete(requestKey);
    }
  }
}

// API functions for financial data
export const loadGLData = async (year?: number, period?: number, company?: string): Promise<GLJournalEntryAPI[]> => {
  const params: Record<string, string | undefined> = {
    year: year?.toString(),
    period: period?.toString(),
    company
  };

  return apiRequest<GLJournalEntryAPI[]>('/financials/gl-data', params, 'loadGLData');
};

export const loadFinancialStatementsAPI = async (year?: number, ending_month?: number, company?: string): Promise<FinancialStatementsAPI> => {
  const params: Record<string, string | undefined> = {
    year: year?.toString(),
    ending_month: ending_month?.toString(),
    company
  };

  return apiRequest<FinancialStatementsAPI>('/financials/statements', params, 'loadFinancialStatements');
};

export const getAvailableYearsAPI = async (): Promise<number[]> => {
  return apiRequest<number[]>('/financials/available-years', undefined, 'getAvailableYears');
};

export const loadBalanceSheetStatementsAPI = async (year?: number, company?: string): Promise<any[]> => {
  const params: Record<string, string | undefined> = {
    year: year?.toString(),
    company
  };

  return apiRequest<any[]>('/financials/balance-sheet', params, 'loadBalanceSheet');
};

export const checkFinancialHealthAPI = async (): Promise<{ status: string; message: string }> => {
  return apiRequest<{ status: string; message: string }>('/financials/health', undefined, 'checkFinancialHealth');
};

// KPI API functions
export interface DsoApiResponse {
  dso_by_entity: {
    [entity: string]: {
      entity: string;
      current_ar: number;
      three_month_sales: number;
      annualized_sales: number;
      dso: number;
      sales_breakdown?: {
        [month: string]: number;
      };
    };
  };
  consolidated: {
    entity: string;
    current_ar: number;
    three_month_sales: number;
    annualized_sales: number;
    dso: number;
  } | null;
  details: {
    year: number;
    month: number;
    ar_month: number;
    sales_months: number[];
  };
}

export const loadDsoData = async (year: number, month: number, company?: string): Promise<DsoApiResponse> => {
  const params: Record<string, string | undefined> = {
    year: year.toString(),
    month: month.toString(),
    company
  };

  return apiRequest<DsoApiResponse>('/kpi/dso-data', params, 'loadDsoData');
};

export interface DsoTrendDataPoint {
  month: string;
  dso: number;
}

export const loadDsoTrendData = async (
  year: number, 
  ending_month: number, 
  company?: string
): Promise<DsoTrendDataPoint[]> => {
  const params: Record<string, string | undefined> = {
    year: year.toString(),
    ending_month: ending_month.toString(),
    company
  };

  return apiRequest<DsoTrendDataPoint[]>('/kpi/dso-trend', params, 'loadDsoTrend');
};

export interface ArTrendDataPoint {
  month: string;
  ar: number;
}

export const loadArTrendData = async (
  year: number, 
  ending_month: number, 
  company?: string
): Promise<ArTrendDataPoint[]> => {
  const params: Record<string, string | undefined> = {
    year: year.toString(),
    ending_month: ending_month.toString(),
    company
  };

  return apiRequest<ArTrendDataPoint[]>('/kpi/ar-trend', params, 'loadArTrend');
};

// ==============================================================================
// AP (Accounts Payable) Trend API
// ==============================================================================
export interface ApTrendDataPoint {
  month: string;
  ap: number;
}

export const loadApTrendData = async (
  year: number, 
  ending_month: number, 
  company?: string
): Promise<ApTrendDataPoint[]> => {
  const params: Record<string, string | undefined> = {
    year: year.toString(),
    ending_month: ending_month.toString(),
    company
  };

  return apiRequest<ApTrendDataPoint[]>('/kpi/ap-trend', params, 'loadApTrend');
};

// ==============================================================================
// Inventory Trend API
// ==============================================================================
export interface InventoryTrendDataPoint {
  month: string;
  inventory: number;
}

export const loadInventoryTrendData = async (
  year: number, 
  ending_month: number, 
  company?: string
): Promise<InventoryTrendDataPoint[]> => {
  const params: Record<string, string | undefined> = {
    year: year.toString(),
    ending_month: ending_month.toString(),
    company
  };

  return apiRequest<InventoryTrendDataPoint[]>('/kpi/inventory-trend', params, 'loadInventoryTrend');
};

// DIO API functions
export interface DioApiResponse {
  dio_by_entity: {
    [entity: string]: {
      entity: string;
      current_inventory: number;
      three_month_cogs: number;
      annualized_cogs: number;
      dio: number;
      cogs_breakdown?: {
        [month: string]: number;
      };
    };
  };
  consolidated: {
    entity: string;
    current_inventory: number;
    three_month_cogs: number;
    annualized_cogs: number;
    dio: number;
  } | null;
  details: {
    year: number;
    month: number;
    inventory_month: number;
    cogs_months: number[];
  };
}

export const loadDioData = async (year: number, month: number, company?: string): Promise<DioApiResponse> => {
  const params: Record<string, string | undefined> = {
    year: year.toString(),
    month: month.toString(),
    company
  };

  return apiRequest<DioApiResponse>('/kpi/dio-data', params, 'loadDioData');
};

export interface DioTrendDataPoint {
  month: string;
  dio: number;
}

export const loadDioTrendData = async (
  year: number, 
  ending_month: number, 
  company?: string
): Promise<DioTrendDataPoint[]> => {
  const params: Record<string, string | undefined> = {
    year: year.toString(),
    ending_month: ending_month.toString(),
    company
  };

  return apiRequest<DioTrendDataPoint[]>('/kpi/dio-trend', params, 'loadDioTrend');
};

// DPO API functions
export interface DpoApiResponse {
  dpo_by_entity: {
    [entity: string]: {
      entity: string;
      current_ap: number;
      three_month_cogs: number;
      annualized_cogs: number;
      dpo: number;
      cogs_breakdown?: {
        [month: string]: number;
      };
    };
  };
  consolidated: {
    entity: string;
    current_ap: number;
    three_month_cogs: number;
    annualized_cogs: number;
    dpo: number;
  } | null;
  details: {
    year: number;
    month: number;
    ap_month: number;
    cogs_months: number[];
  };
}

export const loadDpoData = async (year: number, month: number, company?: string): Promise<DpoApiResponse> => {
  const params: Record<string, string | undefined> = {
    year: year.toString(),
    month: month.toString(),
    company
  };

  return apiRequest<DpoApiResponse>('/kpi/dpo-data', params, 'loadDpoData');
};

export interface DpoTrendDataPoint {
  month: string;
  dpo: number;
}

export const loadDpoTrendData = async (
  year: number, 
  ending_month: number, 
  company?: string
): Promise<DpoTrendDataPoint[]> => {
  const params: Record<string, string | undefined> = {
    year: year.toString(),
    ending_month: ending_month.toString(),
    company
  };

  return apiRequest<DpoTrendDataPoint[]>('/kpi/dpo-trend', params, 'loadDpoTrend');
};

// Working Capital to Sales Ratio API functions
export interface WcSalesApiResponse {
  wc_sales_by_entity: {
    [entity: string]: {
      entity: string;
      current_ar: number;
      current_inventory: number;
      current_ap: number;
      working_capital: number;
      three_month_sales: number;
      annualized_sales: number;
      wct: number; // Working Capital Turns
    };
  };
  consolidated: {
    entity: string;
    current_ar: number;
    current_inventory: number;
    current_ap: number;
    working_capital: number;
    three_month_sales: number;
    annualized_sales: number;
    wct: number; // Working Capital Turns
  } | null;
  details: {
    year: number;
    month: number;
    balance_month: number;
    sales_months: number[];
  };
}

export const loadWcSalesData = async (
  year: number,
  month: number,
  company?: string
): Promise<WcSalesApiResponse> => {
  const params: Record<string, string | undefined> = {
    year: year.toString(),
    month: month.toString(),
    company
  };

  return apiRequest<WcSalesApiResponse>('/kpi/wc-sales-data', params, 'loadWcSalesData');
};

export interface WcSalesTrendDataPoint {
  month: string;
  wct: number; // Working Capital Turns
  working_capital: number;
  annualized_sales: number;
}

export interface WorkingCapitalTrendDataPoint {
  month: string;
  working_capital: number;
}

export const loadWcSalesTrendData = async (
  year: number,
  ending_month: number,
  company?: string
): Promise<WcSalesTrendDataPoint[]> => {
  const params: Record<string, string | undefined> = {
    year: year.toString(),
    ending_month: ending_month.toString(),
    company
  };

  return apiRequest<WcSalesTrendDataPoint[]>('/kpi/wc-sales-trend', params, 'loadWcSalesTrend');
};

// ==============================================================================
// Quick Ratio API
// ==============================================================================
export interface QuickRatioApiResponse {
  quick_ratio_by_entity: {
    [entity: string]: {
      entity: string;
      cash: number;
      ar: number;
      allowance: number;
      quick_assets: number;
      ap: number;
      accrued: number;
      other_liabilities: number;
      current_liabilities: number;
      quick_ratio: number;
    };
  };
  consolidated: {
    entity: string;
    cash: number;
    ar: number;
    allowance: number;
    quick_assets: number;
    ap: number;
    accrued: number;
    other_liabilities: number;
    current_liabilities: number;
    quick_ratio: number;
  } | null;
  details: {
    year: number;
    month: number;
  };
}

export interface QuickRatioTrendDataPoint {
  month: string;
  quick_ratio: number;
}

export const loadQuickRatioData = async (
  year: number, 
  month: number, 
  company?: string
): Promise<QuickRatioApiResponse> => {
  const params: Record<string, string | undefined> = {
    year: year.toString(),
    month: month.toString(),
    company
  };

  return apiRequest<QuickRatioApiResponse>('/kpi/quick-ratio', params, 'loadQuickRatio');
};

export const loadQuickRatioTrendData = async (
  year: number, 
  ending_month: number, 
  company?: string
): Promise<QuickRatioTrendDataPoint[]> => {
  const params: Record<string, string | undefined> = {
    year: year.toString(),
    ending_month: ending_month.toString(),
    company
  };

  return apiRequest<QuickRatioTrendDataPoint[]>('/kpi/quick-ratio-trend', params, 'loadQuickRatioTrend');
};

// ==============================================================================
// ROE (Return on Equity) API
// ==============================================================================
export interface RoeApiResponse {
  roe_by_entity: {
    [entity: string]: {
      entity: string;
      net_income: number;
      shareholders_equity: number;
      roe: number;
    };
  };
  consolidated: {
    entity: string;
    net_income: number;
    shareholders_equity: number;
    roe: number;
  } | null;
  details: {
    year: number;
    month: number;
    previous_year: number;
    previous_month: number;
  };
}

export interface RoeTrendDataPoint {
  month: string;
  roe: number;
}

export const loadRoeData = async (
  year: number, 
  month: number, 
  company?: string
): Promise<RoeApiResponse> => {
  const params: Record<string, string | undefined> = {
    year: year.toString(),
    month: month.toString(),
    company
  };

  return apiRequest<RoeApiResponse>('/kpi/roe', params, 'loadRoe');
};

export const loadRoeTrendData = async (
  year: number, 
  ending_month: number, 
  company?: string
): Promise<RoeTrendDataPoint[]> => {
  const params: Record<string, string | undefined> = {
    year: year.toString(),
    ending_month: ending_month.toString(),
    company
  };

  return apiRequest<RoeTrendDataPoint[]>('/kpi/roe-trend', params, 'loadRoeTrend');
};

// ==============================================================================
// AGGREGATED KPI DASHBOARD (PERFORMANCE OPTIMIZATION)
// ==============================================================================

export interface KpiDashboardResponse {
  dso: DsoApiResponse;
  dso_trend: DsoTrendDataPoint[];
  ar_trend: ArTrendDataPoint[];
  dio: DioApiResponse;
  dio_trend: DioTrendDataPoint[];
  inventory_trend: InventoryTrendDataPoint[];
  gross_margin_trend: GrossMarginTrendDataPoint[];
  dpo: DpoApiResponse;
  dpo_trend: DpoTrendDataPoint[];
  ap_trend: ApTrendDataPoint[];
  wc_sales: WcSalesApiResponse;
  wc_sales_trend: WcSalesTrendDataPoint[];
  working_capital_trend: WorkingCapitalTrendDataPoint[];
  quick_ratio_trend: QuickRatioTrendDataPoint[];
  roe: RoeApiResponse;
  roe_trend: RoeTrendDataPoint[];
  operating_leverage_trend: OperatingLeverageTrendDataPoint[];
  metadata: {
    year: number;
    month: number;
    company: string | null;
    timestamp: string;
  };
}

/**
 * Load all KPI dashboard data in a single API call
 * Reduces 15 separate API calls to 1, improving load time by 80-90%
 */
export async function loadKpiDashboard(
  year: number,
  month: number,
  company?: string
): Promise<KpiDashboardResponse> {
  const params: Record<string, string | undefined> = {
    year: year.toString(),
    month: month.toString(),
    company
  };

  const response = await apiRequest<KpiDashboardResponse>(
    '/kpi/dashboard',
    params,
    'loadKpiDashboard'
  );

  return response;
}

// ==============================================================================
// Gross Margin Trend
// ==============================================================================
export interface GrossMarginTrendDataPoint {
  month: string;
  gross_margin_pct: number;
}

export const loadGrossMarginTrendData = async (
  year: number, 
  ending_month: number, 
  company?: string
): Promise<GrossMarginTrendDataPoint[]> => {
  const params: Record<string, string | undefined> = {
    year: year.toString(),
    ending_month: ending_month.toString(),
    company
  };

  return apiRequest<GrossMarginTrendDataPoint[]>('/kpi/gross-margin-trend', params, 'loadGrossMarginTrend');
};

// ==============================================================================
// Operating Leverage Trend
// ==============================================================================
export interface OperatingLeverageTrendDataPoint {
  month: string;
  operating_leverage: number;
  gross_margin: number;
  operating_income: number;
}

export const loadOperatingLeverageTrendData = async (
  year: number, 
  ending_month: number, 
  company?: string
): Promise<OperatingLeverageTrendDataPoint[]> => {
  const params: Record<string, string | undefined> = {
    year: year.toString(),
    ending_month: ending_month.toString(),
    company
  };

  return apiRequest<OperatingLeverageTrendDataPoint[]>('/kpi/operating-leverage-trend', params, 'loadOperatingLeverageTrend');
};

// ==============================================================================
// AR AGING API
// ==============================================================================

export interface ArAgingRecord {
  CustId: string;
  CustName: string;
  SalesRepName: string | null;
  CreditLimit: number;
  TermsCode: string;
  CreditHold: boolean;
  CurAmtDue: number;
  BalAge1: number;
  BalAge2: number;
  BalAge3: number;
  BalAge4: number;
  TotalBalance: number;
}

export interface ArAgingInvoice {
  CustId: string;
  CustName: string;
  InvcNum: string;
  InvcDate: string | null;
  Terms: number;
  TotalInvc: number;
  Pmt: number;
  DaysPastDue: number;
  CurrentAmt: number;
  Age1: number;
  Age2: number;
  Age3: number;
  Age4: number;
  TotalBalance: number;
}

export const loadArAgingData = async (company?: string): Promise<ArAgingRecord[]> => {
  const params: Record<string, string | undefined> = { company };
  return apiRequest<ArAgingRecord[]>('/ar-ap/ar-aging', params, 'loadArAging');
};

export const loadArAgingDrillDown = async (custId: string, company?: string): Promise<ArAgingInvoice[]> => {
  const params: Record<string, string | undefined> = { 
    cust_id: custId,
    company 
  };
  return apiRequest<ArAgingInvoice[]>('/ar-ap/ar-aging-drilldown', params, 'loadArAgingDrillDown');
};

// ==============================================================================
// AP AGING API
// ==============================================================================

export interface ApAgingRecord {
  VendorID: string;
  VendorName: string;
  TermsCode: string;
  CurAmtDue: number;
  BalAge1: number;
  BalAge2: number;
  BalAge3: number;
  BalAge4: number;
  TotalBalance: number;
}

export interface ApAgingInvoice {
  VendorID: string;
  VendorName: string;
  InvoiceNum: string;
  InvoiceDate: string | null;
  TermsCode: string;
  NetDueDate: string | null;
  DaysPastDue: number;
  InvoiceTotal: number;
  CurrentAmt: number;
  Age1: number;
  Age2: number;
  Age3: number;
  Age4: number;
  TotalBalance: number;
}

export const loadApAgingData = async (company?: string): Promise<ApAgingRecord[]> => {
  const params: Record<string, string | undefined> = { company };
  return apiRequest<ApAgingRecord[]>('/ar-ap/ap-aging', params, 'loadApAging');
};

export const loadApAgingDrillDown = async (vendorId: string, company?: string): Promise<ApAgingInvoice[]> => {
  const params: Record<string, string | undefined> = { 
    vendor_id: vendorId,
    company 
  };
  return apiRequest<ApAgingInvoice[]>('/ar-ap/ap-aging-drilldown', params, 'loadApAgingDrillDown');
};
