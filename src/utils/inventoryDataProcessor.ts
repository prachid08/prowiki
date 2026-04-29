import { getApiUrl } from '@/config/api';

export interface InventoryDetailedData {
  GLAcctInv: string;
  Descr: string;
  ItemId: string;
  LocId: string;
  ItemDescr: string;
  ProductLine: string;
  SalesCat: string;
  BalanceQty: number;
  TotalValue_Standard: number;
  TotalValue_Average: number;
  TotalValue_Last: number;
  TotalValue_Base: number;
  TotalValue_Landed: number;
  TotalValue_FIFO: number;
  ThreeMonthCOGS?: number;  // 3-month COGS from this location for DIO calculation
  DIO?: number | null;       // Days Inventory Outstanding (null = no sales)
}

export interface InventorySummaryMetrics {
  totalItems: number;
  totalLocations: number;
  totalValueStandard: number;
  totalValueAverage: number;
  totalValueLast: number;
  totalValueBase: number;
  totalValueLanded: number;
  totalValueFIFO: number;
  costVariance: {
    standardVsAverage: number;
    standardVsLast: number;
  };
}

export interface InventoryByAccount {
  glAcctInv: string;
  description: string;
  totalValue: number;
  itemCount: number;
}

export interface InventoryTTMTotal {
  month: string;
  totalValue: number;
}

export interface InventoryTTMByType {
  month: string;
  [inventoryType: string]: string | number; // Dynamic keys for each inventory type
}

export interface InventoryCOGSAdj {
  month: string;
  totalCOGSAdj: number;
}

export interface ExpiredLotsData {
  Company: string;
  ItemId: string;
  LocId: string;
  LotNum: string;
  InitialDate: string | null;
  MFGDate: string | null;
  ExpDate: string;
  TotalQuantity: number;
  TotalCostBalance: number;
}

export interface DioDrillDownRecord {
  Company: string;
  ItemId: string;
  LocId: string;
  SumYear: number;
  GLPeriod: number;
  Source: number;
  SourceDesc: string;
  PostRun: string;
  Qty: number;
  CostExt: number;
}

/**
 * Load detailed inventory data from the API
 * @param company - Company code: 'PAS' (PCH+CHA combined), 'PCH', 'CHA', 'CLE', or 'TRA'
 */
export const loadInventoryDetailedData = async (
  year: number,
  period: number,
  company: string
): Promise<InventoryDetailedData[]> => {
  const url = getApiUrl(`/api/inventory/data?year=${year}&period=${period}&company=${company}`);
  
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch inventory data: ${response.statusText}`);
  }

  const data = await response.json();
  return data;
};

/**
 * Load expired lots data from the API
 * @param company - Company code: 'PAS' (PCH+CHA combined), 'PCH', 'CHA', 'CLE', or 'TRA'
 */
export const loadExpiredLotsData = async (
  company: string
): Promise<ExpiredLotsData[]> => {
  const url = getApiUrl(`/api/inventory/expired-lots?company=${company}`);
  
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch expired lots data: ${response.statusText}`);
  }

  const data = await response.json();
  return data;
};

/**
 * Calculate summary metrics from detailed inventory data
 */
export const calculateInventorySummary = (
  data: InventoryDetailedData[],
  costingMethod: 'Standard' | 'Average' | 'Last' | 'Base' | 'Landed' | 'FIFO'
): InventorySummaryMetrics => {
  const uniqueItems = new Set(data.map(item => item.ItemId)).size;
  const uniqueLocations = new Set(data.map(item => item.LocId)).size;
  
  const totalValueStandard = data.reduce((sum, item) => sum + (item.TotalValue_Standard || 0), 0);
  const totalValueAverage = data.reduce((sum, item) => sum + (item.TotalValue_Average || 0), 0);
  const totalValueLast = data.reduce((sum, item) => sum + (item.TotalValue_Last || 0), 0);
  const totalValueBase = data.reduce((sum, item) => sum + (item.TotalValue_Base || 0), 0);
  const totalValueLanded = data.reduce((sum, item) => sum + (item.TotalValue_Landed || 0), 0);
  const totalValueFIFO = data.reduce((sum, item) => sum + (item.TotalValue_FIFO || 0), 0);
  
  const standardVsAverage = totalValueStandard !== 0 
    ? ((totalValueAverage - totalValueStandard) / totalValueStandard) * 100 
    : 0;
  
  const standardVsLast = totalValueStandard !== 0 
    ? ((totalValueLast - totalValueStandard) / totalValueStandard) * 100 
    : 0;
  
  return {
    totalItems: uniqueItems,
    totalLocations: uniqueLocations,
    totalValueStandard,
    totalValueAverage,
    totalValueLast,
    totalValueBase,
    totalValueLanded,
    totalValueFIFO,
    costVariance: {
      standardVsAverage,
      standardVsLast,
    },
  };
};

/**
 * Aggregate inventory by GL Account
 */
export const aggregateInventoryByAccount = (
  data: InventoryDetailedData[],
  costingMethod: 'Standard' | 'Average' | 'Last' | 'Base' | 'Landed' | 'FIFO'
): InventoryByAccount[] => {
  const accountMap = new Map<string, InventoryByAccount>();
  
  data.forEach(item => {
    const key = item.GLAcctInv;
    let value = 0;
    
    switch (costingMethod) {
      case 'Standard':
        value = item.TotalValue_Standard || 0;
        break;
      case 'Average':
        value = item.TotalValue_Average || 0;
        break;
      case 'Last':
        value = item.TotalValue_Last || 0;
        break;
      case 'Base':
        value = item.TotalValue_Base || 0;
        break;
      case 'Landed':
        value = item.TotalValue_Landed || 0;
        break;
      case 'FIFO':
        value = item.TotalValue_FIFO || 0;
        break;
    }
    
    if (accountMap.has(key)) {
      const existing = accountMap.get(key)!;
      existing.totalValue += value;
      existing.itemCount += 1;
    } else {
      accountMap.set(key, {
        glAcctInv: item.GLAcctInv,
        description: item.Descr,
        totalValue: value,
        itemCount: 1,
      });
    }
  });
  
  return Array.from(accountMap.values()).sort((a, b) => b.totalValue - a.totalValue);
};

/**
 * Get top N items by value
 */
export const getTopItemsByValue = (
  data: InventoryDetailedData[],
  costingMethod: 'Standard' | 'Average' | 'Last' | 'Base' | 'Landed' | 'FIFO',
  limit: number = 10
): Array<{ itemId: string; locId: string; value: number; qty: number }> => {
  const items = data.map(item => {
    let value = 0;
    
    switch (costingMethod) {
      case 'Standard':
        value = item.TotalValue_Standard || 0;
        break;
      case 'Average':
        value = item.TotalValue_Average || 0;
        break;
      case 'Last':
        value = item.TotalValue_Last || 0;
        break;
      case 'Base':
        value = item.TotalValue_Base || 0;
        break;
      case 'Landed':
        value = item.TotalValue_Landed || 0;
        break;
      case 'FIFO':
        value = item.TotalValue_FIFO || 0;
        break;
    }
    
    return {
      itemId: item.ItemId,
      locId: item.LocId,
      value: Math.abs(value),
      qty: item.BalanceQty,
    };
  });
  
  return items
    .sort((a, b) => b.value - a.value)
    .slice(0, limit);
};

/**
 * Load TTM total inventory data from the API
 * @param company - Company code: 'PAS' (PCH+CHA combined), 'PCH', 'CHA', 'CLE', or 'TRA'
 */
export const loadInventoryTTMTotal = async (
  company: string,
  year: number,
  endingMonth: number,
  costingMethod: string
): Promise<InventoryTTMTotal[]> => {
  const url = getApiUrl(
    `/api/inventory/ttm-total?year=${year}&ending_month=${endingMonth}&company=${company}&costing_method=${costingMethod}`
  );
  
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch TTM inventory data: ${response.statusText}`);
  }

  const data = await response.json();
  return data;
};

/**
 * Load TTM COGS adjustments data from the API
 * @param company - Company code: 'PAS' (PCH+CHA combined), 'PCH', 'CHA', 'CLE', or 'TRA'
 */
export const loadInventoryTTMCOGSAdj = async (
  company: string,
  year: number,
  endingMonth: number
): Promise<InventoryCOGSAdj[]> => {
  const url = getApiUrl(
    `/api/inventory/ttm-cogs-adj?year=${year}&ending_month=${endingMonth}&company=${company}`
  );
  
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch TTM COGS adjustments data: ${response.statusText}`);
  }

  const data = await response.json();
  return data;
};

/**
 * Load TTM inventory data by type from the API
 * @param company - Company code: 'PAS' (PCH+CHA combined), 'PCH', 'CHA', 'CLE', or 'TRA'
 */
export const loadInventoryTTMByType = async (
  company: string,
  year: number,
  endingMonth: number,
  costingMethod: string
): Promise<InventoryTTMByType[]> => {
  const url = getApiUrl(
    `/api/inventory/ttm-by-type?year=${year}&ending_month=${endingMonth}&company=${company}&costing_method=${costingMethod}`
  );
  
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch TTM inventory by type data: ${response.statusText}`);
  }

  const data = await response.json();
  return data;
};

/**
 * Load DIO drill-down data - COGS history records for a specific item/location
 * @param company - Company code
 * @param year - Selected year
 * @param period - Selected month (1-12)
 * @param itemId - Item ID to drill down
 * @param locId - Location ID
 */
export const loadDioDrillDown = async (
  company: string,
  year: number,
  period: number,
  itemId: string,
  locId: string
): Promise<DioDrillDownRecord[]> => {
  const url = getApiUrl(
    `/api/inventory/dio-drilldown?company=${company}&year=${year}&period=${period}&item_id=${encodeURIComponent(itemId)}&loc_id=${encodeURIComponent(locId)}`
  );
  
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch DIO drill-down data: ${response.statusText}`);
  }

  const data = await response.json();
  return data;
};
