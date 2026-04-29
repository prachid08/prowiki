// KPI Data Processing Utilities

export interface DsoData {
  entity: string;
  current_ar: number;
  three_month_sales: number;
  annualized_sales: number;
  dso: number;
  sales_breakdown?: {
    [month: string]: number;
  };
}

export interface DsoResponse {
  dso_by_entity: {
    [entity: string]: DsoData;
  };
  consolidated: DsoData | null;
  details: {
    year: number;
    month: number;
    ar_month: number;
    sales_months: number[];
  };
}

/**
 * Process DSO data from API response for display
 */
export function processDsoData(data: DsoResponse, selectedEntity?: string): DsoData | null {
  if (!data) return null;

  // If specific entity selected, return that entity's data
  if (selectedEntity && data.dso_by_entity[selectedEntity]) {
    return data.dso_by_entity[selectedEntity];
  }

  // Otherwise return consolidated data
  return data.consolidated;
}

/**
 * Get DSO trend indication based on previous value
 */
export function getDsoTrend(currentDso: number, previousDso?: number): {
  trend: "up" | "down";
  change: number;
} {
  if (!previousDso || previousDso === 0) {
    return { trend: "up", change: 0 };
  }

  const change = ((currentDso - previousDso) / previousDso) * 100;
  
  // For DSO, lower is better, so "down" trend is good
  return {
    trend: currentDso < previousDso ? "down" : "up",
    change: Math.abs(change)
  };
}

/**
 * Format month number to month name
 */
export function getMonthName(month: number): string {
  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];
  return months[month - 1] || "";
}

// DIO Data Processing

export interface DioData {
  entity: string;
  current_inventory: number;
  three_month_cogs: number;
  annualized_cogs: number;
  dio: number;
  cogs_breakdown?: {
    [month: string]: number;
  };
}

export interface DioResponse {
  dio_by_entity: {
    [entity: string]: DioData;
  };
  consolidated: DioData | null;
  details: {
    year: number;
    month: number;
    inventory_month: number;
    cogs_months: number[];
  };
}

/**
 * Process DIO data from API response for display
 */
export function processDioData(data: DioResponse, selectedEntity?: string): DioData | null {
  if (!data) return null;

  // If specific entity selected, return that entity's data
  if (selectedEntity && data.dio_by_entity[selectedEntity]) {
    return data.dio_by_entity[selectedEntity];
  }

  // Otherwise return consolidated data
  return data.consolidated;
}

/**
 * Get DIO trend indication based on previous value
 */
export function getDioTrend(currentDio: number, previousDio?: number): {
  trend: "up" | "down";
  change: number;
} {
  if (!previousDio || previousDio === 0) {
    return { trend: "up", change: 0 };
  }

  const change = ((currentDio - previousDio) / previousDio) * 100;
  
  // For DIO, lower is better, so "down" trend is good
  return {
    trend: currentDio < previousDio ? "down" : "up",
    change: Math.abs(change)
  };
}

// DPO Data Processing

export interface DpoData {
  entity: string;
  current_ap: number;
  three_month_cogs: number;
  annualized_cogs: number;
  dpo: number;
  cogs_breakdown?: {
    [month: string]: number;
  };
}

export interface DpoResponse {
  dpo_by_entity: {
    [entity: string]: DpoData;
  };
  consolidated: DpoData | null;
  details: {
    year: number;
    month: number;
    ap_month: number;
    cogs_months: number[];
  };
}

/**
 * Process DPO data from API response for display
 */
export function processDpoData(data: DpoResponse, selectedEntity?: string): DpoData | null {
  if (!data) return null;

  // If specific entity selected, return that entity's data
  if (selectedEntity && data.dpo_by_entity[selectedEntity]) {
    return data.dpo_by_entity[selectedEntity];
  }

  // Otherwise return consolidated data
  return data.consolidated;
}

/**
 * Get DPO trend indication based on previous value
 */
export function getDpoTrend(currentDpo: number, previousDpo?: number): {
  trend: "up" | "down";
  change: number;
} {
  if (!previousDpo || previousDpo === 0) {
    return { trend: "up", change: 0 };
  }

  const change = ((currentDpo - previousDpo) / previousDpo) * 100;
  
  // For DPO, higher is better (taking longer to pay), so "up" trend is good
  return {
    trend: currentDpo > previousDpo ? "up" : "down",
    change: Math.abs(change)
  };
}

// Working Capital to Sales Ratio Data Processing

export interface WcSalesData {
  entity: string;
  current_ar: number;
  current_inventory: number;
  current_ap: number;
  working_capital: number;
  three_month_sales: number;
  annualized_sales: number;
  wct: number; // Working Capital Turns (Sales/WC)
}

export interface WcSalesResponse {
  wc_sales_by_entity: {
    [entity: string]: WcSalesData;
  };
  consolidated: WcSalesData | null;
  details: {
    year: number;
    month: number;
    balance_month: number;
    sales_months: number[];
  };
}

/**
 * Process WC/Sales data from API response for display
 */
export function processWcSalesData(
  data: WcSalesResponse,
  selectedEntity?: string
): WcSalesData | null {
  if (!data) {
    console.error("[WC-SALES-PROCESSOR] No data provided");
    return null;
  }

  // If a specific entity is selected
  if (selectedEntity && selectedEntity !== "PAS") {
    const entityData = data.wc_sales_by_entity[selectedEntity];
    if (!entityData) {
      console.warn(`[WC-SALES-PROCESSOR] No data found for entity: ${selectedEntity}`);
      return null;
    }
    return entityData;
  }

  // If PAS (consolidated) or no entity selected, return consolidated
  if (data.consolidated) {
    return data.consolidated;
  }

  console.warn("[WC-SALES-PROCESSOR] No consolidated data available");
  return null;
}

/**
 * Get WCT (Working Capital Turns) trend indication based on previous value
 */
export function getWctTrend(currentWct: number, previousWct?: number): {
  trend: "up" | "down";
  change: number;
} {
  if (!previousWct || previousWct === 0) {
    return { trend: "up", change: 0 };
  }

  const change = ((currentWct - previousWct) / previousWct) * 100;
  
  // For WCT (Working Capital Turns), higher is better (more sales per dollar of working capital)
  return {
    trend: currentWct >= previousWct ? "up" : "down",
    change: Math.abs(change)
  };
}

// ROE (Return on Equity) Data Processing

export interface RoeData {
  entity: string;
  net_income: number;
  shareholders_equity: number;
  roe: number;
  previous_roe?: number;
}

export interface RoeResponse {
  roe_by_entity: {
    [entity: string]: RoeData;
  };
  consolidated: RoeData | null;
  details: {
    year: number;
    month: number;
    previous_year: number;
    previous_month: number;
  };
}

/**
 * Process ROE data from API response for display
 */
export function processRoeData(data: RoeResponse, selectedEntity?: string): RoeData | null {
  if (!data) return null;

  // If specific entity selected, return that entity's data
  if (selectedEntity && selectedEntity !== "PAS" && data.roe_by_entity[selectedEntity]) {
    return data.roe_by_entity[selectedEntity];
  }

  // Otherwise return consolidated data
  return data.consolidated;
}

/**
 * Get ROE trend indication based on previous value
 */
export function getRoeTrend(currentRoe: number, previousRoe?: number): {
  trend: "up" | "down";
  change: number;
} {
  if (!previousRoe || previousRoe === 0) {
    return { trend: "up", change: 0 };
  }

  const change = ((currentRoe - previousRoe) / previousRoe) * 100;
  
  // For ROE, higher is better
  return {
    trend: currentRoe >= previousRoe ? "up" : "down",
    change: Math.abs(change)
  };
}
