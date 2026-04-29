export interface SalesOrder {
  Company: string;
  TransID: string;
  PostRun: string;
  EntryNum: number;
  CompositeId: string;
  CustId?: string;
  CustName: string;
  State: string;
  PriceExt: number;
  Sales: number; // Calculated field: PriceExt * TransType (accounts for credit memos)
  CostExt: number;
  FiscalYear: number;
  GLPeriod: number;
  PartId: string;
  ItemDesc?: string;
  Desc?: string;
  QtyShipSell: number;
  UnitsBase: string;
  repID?: string;
  repName?: string;
  TransType: number; // For credit memo handling
  CatId?: string; // Product category ID
  CategoryDescription?: string; // Product category name
  ShipVia?: string; // Transportation/shipping method
  ShipToCity?: string; // Ship-to city for map
  ShipToPostalCode?: string; // Ship-to postal code for map
  ShipToName?: string; // Ship-to name for map
}

export interface CategoryPerformance {
  categoryId: string;
  categoryName: string;
  totalRevenue: number;
  totalOrders: number;
  totalCost: number;
  grossMargin: number;
  marginPercentage: number;
}

/**
 * Aggregate category performance from raw sales orders (frontend-side)
 * This avoids the need to wait for the heavy /sales/products endpoint
 */
export function aggregateCategoriesFromRaw(salesOrders: SalesOrder[]): CategoryPerformance[] {
  // Group by category
  const categoryMap = new Map<string, {
    revenue: number;
    cost: number;
    orderIds: Set<string>;
  }>();
  
  salesOrders.forEach(order => {
    const categoryName = order.CategoryDescription || order.CatId || 'Uncategorized';
    
    if (!categoryMap.has(categoryName)) {
      categoryMap.set(categoryName, {
        revenue: 0,
        cost: 0,
        orderIds: new Set()
      });
    }
    
    const category = categoryMap.get(categoryName)!;
    category.revenue += order.Sales || 0;
    category.cost += order.CostExt || 0;
    category.orderIds.add(order.TransID);
  });
  
  // Convert to CategoryPerformance array
  const categories: CategoryPerformance[] = Array.from(categoryMap.entries()).map(([name, data]) => ({
    categoryId: name,
    categoryName: name,
    totalRevenue: data.revenue,
    totalCost: data.cost,
    totalOrders: data.orderIds.size,
    grossMargin: data.revenue - data.cost,
    marginPercentage: data.revenue > 0 ? ((data.revenue - data.cost) / data.revenue) * 100 : 0
  }));
  
  // Sort by revenue descending
  return categories.sort((a, b) => b.totalRevenue - a.totalRevenue);
}

/**
 * Aggregate product performance from raw sales orders (frontend-side)
 * This avoids the need to wait for the heavy /sales/products endpoint
 */
export function aggregateProductsFromRaw(salesOrders: SalesOrder[]): ProductPerformance[] {
  // Group by product (PartId)
  const productMap = new Map<string, {
    itemName: string;
    revenue: number;
    cost: number;
    quantitiesByUnit: Map<string, number>;
  }>();
  
  salesOrders.forEach(order => {
    const itemID = order.PartId;
    const itemName = (order as any).Desc || order.ItemDesc || 'Unknown';
    const unit = order.UnitsBase || 'EA';
    
    if (!productMap.has(itemID)) {
      productMap.set(itemID, {
        itemName: itemName,
        revenue: 0,
        cost: 0,
        quantitiesByUnit: new Map()
      });
    }
    
    const product = productMap.get(itemID)!;
    product.revenue += order.Sales || 0;
    product.cost += order.CostExt || 0;
    
    // Aggregate quantities by unit
    const currentQty = product.quantitiesByUnit.get(unit) || 0;
    product.quantitiesByUnit.set(unit, currentQty + (order.QtyShipSell || 0));
  });
  
  // Convert to ProductPerformance array
  const products: ProductPerformance[] = Array.from(productMap.entries()).map(([itemID, data]) => {
    const grossMargin = data.revenue - data.cost;
    const marginPercentage = data.revenue > 0 ? (grossMargin / data.revenue) * 100 : 0;
    
    // Convert Map to Record for quantitiesByUnit
    const quantitiesByUnit: Record<string, number> = {};
    data.quantitiesByUnit.forEach((qty, unit) => {
      quantitiesByUnit[unit] = qty;
    });
    
    return {
      itemID,
      itemName: data.itemName,
      totalRevenue: data.revenue,
      totalCost: data.cost,
      grossMargin,
      marginPercentage,
      quantitiesByUnit
    };
  });
  
  // Sort by revenue descending
  return products.sort((a, b) => b.totalRevenue - a.totalRevenue);
}

/**
 * Aggregate location data from raw sales orders for the map
 * This replaces the separate loadCustomerLocations API call
 */
export function aggregateLocationsFromSalesData(salesOrders: SalesOrder[]): {
  locations: {
    CustId: string;
    ShipToName: string;
    ShipToCity: string;
    State: string;
    ShipToPostalCode: string;
    Sales: number;
    Entity: string;
    Orders: number;
  }[];
  state_summary: {
    State: string;
    revenue: number;
    locations: number;
    orders: number;
  }[];
} {
  // Group by CustId + ShipToCity + State to get unique customer locations
  const locationMap = new Map<string, {
    CustId: string;
    ShipToName: string;
    ShipToCity: string;
    State: string;
    ShipToPostalCode: string;
    Sales: number;
    Entity: string;
    orderIds: Set<string>;
  }>();
  
  salesOrders.forEach(order => {
    // Skip if missing location data
    if (!order.ShipToCity || !order.State) return;
    
    const key = `${order.CustId || order.CustName}-${order.ShipToCity}-${order.State}`;
    
    if (!locationMap.has(key)) {
      locationMap.set(key, {
        CustId: order.CustId || order.CustName,
        ShipToName: order.ShipToName || order.CustName,
        ShipToCity: order.ShipToCity,
        State: order.State,
        ShipToPostalCode: order.ShipToPostalCode || '',
        Sales: 0,
        Entity: order.Company,
        orderIds: new Set()
      });
    }
    
    const loc = locationMap.get(key)!;
    loc.Sales += order.Sales || 0;
    loc.orderIds.add(order.TransID);
  });
  
  // Build state summary
  const stateMap = new Map<string, { revenue: number; locations: number; orders: number }>();
  locationMap.forEach(loc => {
    if (!stateMap.has(loc.State)) {
      stateMap.set(loc.State, { revenue: 0, locations: 0, orders: 0 });
    }
    const state = stateMap.get(loc.State)!;
    state.revenue += loc.Sales;
    state.locations += 1;
    state.orders += loc.orderIds.size;
  });
  
  const state_summary = Array.from(stateMap.entries()).map(([State, data]) => ({
    State,
    revenue: data.revenue,
    locations: data.locations,
    orders: data.orders
  }));
  
  return {
    locations: Array.from(locationMap.values()).map(loc => ({
      CustId: loc.CustId,
      ShipToName: loc.ShipToName,
      ShipToCity: loc.ShipToCity,
      State: loc.State,
      ShipToPostalCode: loc.ShipToPostalCode,
      Sales: loc.Sales,
      Entity: loc.Entity,
      Orders: loc.orderIds.size
    })),
    state_summary
  };
}

export interface ShippingAnalysis {
  shippingMethod: string;
  totalRevenue: number;
  totalOrders: number;
  totalCost: number;
  averageOrderValue: number;
}

export interface SalesMetrics {
  totalRevenue: number;
  totalCost: number;
  grossMargin: number;
  marginPercentage: number;
  totalOrders: number;
  totalCustomers: number;
  averageOrderValue: number;
  totalTransactions: number;
}

export interface RepPerformance {
  repID: string;
  repName: string;
  totalRevenue: number;
  totalOrders: number;
  totalCost: number;
  grossMargin: number;
  marginPercentage: number;
  ytdRevenue: number;
  ytdOrders: number;
  ytdCost: number;
  ytdGrossMargin: number;
  ytdMarginPercentage: number;
}


export interface CustomerAnalysis {
  CustName: string;
  totalRevenue: number;
  totalOrders: number;
  totalCost: number;
  grossMargin: number;
  marginPercentage: number;
  state: string;
}

export interface ProductPerformance {
  itemID: string;
  itemName: string;
  totalRevenue: number;
  quantitiesByUnit: Record<string, number>;
  totalCost: number;
  grossMargin: number;
  marginPercentage: number;
}

export interface MonthlySales {
  month: string;
  revenue: number;
  orders: number;
  margin: number;
}

export interface BackOrder {
  PostRun: string;
  TransID: string;
  EntryNum: number;
  PartId: string;
  ItemDesc: string;
  CustName: string;
  QtyOrdSell: number;
  UnitsSell: string;
  QtyShipSell: number;
  QtyBackordSell: number;
  UnitPriceSell: number;
  UnitCostSell: number;
  ActShipDate: string | null;
  Rep1Id: string;
  RepName: string;
  BackorderValue: number;
  VoidYn?: number;
}

export interface RepCustomerDetail {
  repID: string;
  repName: string;
  custId: string;
  customerName: string;
  periodSales: number;
  ytdSales: number;
  prevYtdSales: number;
  yoyPercentage: number;
  ytdMargin: number;
  marginPercentage: number;
  totalOrders: number;
}

// New Territory Report interface (uses Sales Dashboard query)
export interface TerritoryReportData {
  repID: string;
  repName: string;
  custId: string;
  customerName: string;
  periodSales: number;        // Current period sales
  ytdSales: number;           // Year-to-date sales
  prevYtdSales: number;       // Previous year YTD sales
  yoyPercentage: number;      // Year-over-year percentage change
  ytdMargin: number;          // YTD margin (dollar amount)
  marginPercentage: number;   // Margin percentage
  totalOrders: number;        // Number of orders
}

export class SalesDataProcessor {
  private salesData: SalesOrder[] = [];

  constructor(salesData: SalesOrder[]) {
    this.salesData = salesData;
  }

  public processData() {
    return {
      metrics: this.calculateOverallMetrics(),
      repPerformance: this.calculateRepPerformance(),
      customerAnalysis: this.calculateCustomerAnalysis(),
      productPerformance: this.calculateProductPerformance(),
      monthlySales: this.calculateMonthlySales(),
      stateBreakdown: this.calculateStateBreakdown(),
    };
  }

  private calculateOverallMetrics(): SalesMetrics {
    try {
      const totalRevenue = this.salesData.reduce((sum, item) => {
        const revenue = parseFloat(String(item.Sales || item.PriceExt || 0)) || 0;
        return sum + revenue;
      }, 0);
      
      const totalCost = this.salesData.reduce((sum, item) => {
        const cost = parseFloat(String(item.CostExt || 0)) || 0;
        return sum + cost;
      }, 0);
      
      const grossMargin = totalRevenue - totalCost;
      const uniqueOrders = new Set(this.salesData.map(item => String(item.CompositeId)).filter(id => id && id !== 'undefined')).size;
      const uniqueCustomers = new Set(this.salesData.map(item => String(item.CustName)).filter(name => name && name !== 'undefined')).size;
      
      return {
        totalRevenue,
        totalCost,
        grossMargin,
        marginPercentage: totalRevenue > 0 ? (grossMargin / totalRevenue) * 100 : 0,
        totalOrders: uniqueOrders,
        totalCustomers: uniqueCustomers,
        averageOrderValue: uniqueOrders > 0 ? totalRevenue / uniqueOrders : 0,
        totalTransactions: this.salesData.length,
      };
    } catch (error) {
      console.error('Error calculating overall metrics:', error);
      return {
        totalRevenue: 0,
        totalCost: 0,
        grossMargin: 0,
        marginPercentage: 0,
        totalOrders: 0,
        totalCustomers: 0,
        averageOrderValue: 0,
        totalTransactions: 0,
      };
    }
  }

  private calculateRepPerformance(): RepPerformance[] {
    try {
      const repMap = new Map<string, { revenue: number; orders: Set<string>; cost: number }>();
      
      this.salesData.forEach(item => {
        try {
        const repId = String(item.repID || '').trim();
        const repName = String(item.repName || '').trim();
          
          if (!repId || !repName) {
            console.warn('Skipping item with missing rep info:', item);
            return;
          }
          
          const key = `${repId}-${repName}`;
          if (!repMap.has(key)) {
            repMap.set(key, { revenue: 0, orders: new Set(), cost: 0 });
          }
          
          const rep = repMap.get(key)!;
          const revenue = parseFloat(String(item.Sales || item.PriceExt || 0)) || 0;
          const cost = parseFloat(String(item.CostExt || 0)) || 0;
          const transId = String(item.TransID || '');
          
          rep.revenue += revenue;
          rep.cost += cost;
          const compositeId = String(item.CompositeId || '');
          if (compositeId) {
            rep.orders.add(compositeId);
          }
        } catch (error) {
          console.error('Error processing sales item for rep performance:', error, item);
        }
      });

      return Array.from(repMap.entries()).map(([key, data]) => {
        try {
        const [repID, repName] = key.split('-');
        const grossMargin = data.revenue - data.cost;
        return {
          repID,
          repName,
            totalRevenue: data.revenue,
            totalOrders: data.orders.size,
            totalCost: data.cost,
            grossMargin,
            marginPercentage: data.revenue > 0 ? (grossMargin / data.revenue) * 100 : 0,
            // Default YTD values for legacy client-side processing
            ytdRevenue: 0,
            ytdOrders: 0,
            ytdCost: 0,
            ytdGrossMargin: 0,
            ytdMarginPercentage: 0,
          };
        } catch (error) {
          console.error('Error mapping rep data:', error, key, data);
          return null;
        }
      }).filter((rep): rep is NonNullable<typeof rep> => rep !== null)
        .sort((a, b) => b.totalRevenue - a.totalRevenue);
    } catch (error) {
      console.error('Error calculating rep performance:', error);
      return [];
    }
  }

  private calculateCustomerAnalysis(): CustomerAnalysis[] {
    const customerMap = new Map<string, { revenue: number; orders: Set<string>; cost: number; state: string }>();
    
    this.salesData.forEach(item => {
      if (!customerMap.has(item.CustName)) {
        customerMap.set(item.CustName, { revenue: 0, orders: new Set(), cost: 0, state: item.State || 'Unknown' });
      }
      const customer = customerMap.get(item.CustName)!;
      customer.revenue += item.Sales || item.PriceExt;
      customer.cost += item.CostExt;
      customer.orders.add(item.CompositeId);
      // Update state if we have a valid one (in case customer data comes from multiple states)
      if (item.State && item.State !== 'Unknown') {
        customer.state = item.State;
      }
    });

    return Array.from(customerMap.entries()).map(([CustName, data]) => {
      const grossMargin = data.revenue - data.cost;
      return {
        CustName,
        totalRevenue: data.revenue,
        totalOrders: data.orders.size,
        totalCost: data.cost,
        grossMargin,
        marginPercentage: data.revenue > 0 ? (grossMargin / data.revenue) * 100 : 0,
        state: data.state,
      };
    }).sort((a, b) => b.totalRevenue - a.totalRevenue);
  }

  private calculateProductPerformance(): ProductPerformance[] {
    // Now we have detail-level data with real product information
    const productMap = new Map<string, { 
      itemID: string; 
      itemName: string; 
      revenue: number; 
      quantitiesByUnit: Record<string, number>; 
      cost: number; 
    }>();
    
    this.salesData.forEach(item => {
      // Validate required fields
      if (!item.PartId || !item.ItemDesc) {
        return; // Skip invalid entries
      }
      
      const key = item.PartId;
      const unit = item.UnitsBase || 'EA'; // Default to 'EA' if no unit specified
      
      if (!productMap.has(key)) {
        productMap.set(key, { 
          itemID: item.PartId,
          itemName: item.ItemDesc,
          revenue: 0, 
          quantitiesByUnit: {}, 
          cost: 0 
        });
      }
      const product = productMap.get(key)!;
      product.revenue += item.Sales || item.PriceExt || 0;
      product.cost += item.CostExt || 0;
      
      // Track quantities by unit
      if (!product.quantitiesByUnit[unit]) {
        product.quantitiesByUnit[unit] = 0;
      }
      product.quantitiesByUnit[unit] += item.QtyShipSell || 0;
    });

    return Array.from(productMap.values()).map(data => {
      const grossMargin = data.revenue - data.cost;
      return {
        itemID: data.itemID,
        itemName: data.itemName,
        totalRevenue: data.revenue,
        quantitiesByUnit: data.quantitiesByUnit,
        totalCost: data.cost,
        grossMargin,
        marginPercentage: data.revenue > 0 ? (grossMargin / data.revenue) * 100 : 0,
      };
    }).sort((a, b) => b.totalRevenue - a.totalRevenue);
  }

  public calculateMonthlySales(): MonthlySales[] {
    const monthMap = new Map<string, { revenue: number; orders: Set<string>; cost: number }>();
    
    this.salesData.forEach(item => {
      const monthKey = `${item.FiscalYear}-${String(item.GLPeriod).padStart(2, '0')}`;
      
      if (!monthMap.has(monthKey)) {
        monthMap.set(monthKey, { revenue: 0, orders: new Set(), cost: 0 });
      }
      const month = monthMap.get(monthKey)!;
      month.revenue += item.Sales || item.PriceExt;
      month.cost += item.CostExt;
      month.orders.add(item.CompositeId);
    });

    return Array.from(monthMap.entries()).map(([month, data]) => ({
      month,
      revenue: data.revenue,
      orders: data.orders.size,
      margin: data.revenue - data.cost,
    })).sort((a, b) => a.month.localeCompare(b.month));
  }

  private calculateStateBreakdown() {
    const stateMap = new Map<string, { revenue: number; orders: Set<string>; customers: Set<string> }>();
    
    this.salesData.forEach(item => {
      if (!stateMap.has(item.State)) {
        stateMap.set(item.State, { revenue: 0, orders: new Set(), customers: new Set() });
      }
      const state = stateMap.get(item.State)!;
      state.revenue += item.Sales || item.PriceExt;
      state.orders.add(item.CompositeId);
      state.customers.add(item.CustName);
    });

    return Array.from(stateMap.entries()).map(([state, data]) => ({
      state,
      revenue: data.revenue,
      orders: data.orders.size,
      customers: data.customers.size,
    })).sort((a, b) => b.revenue - a.revenue);
  }
}

// API Configuration - always use relative base; Vite proxies in dev
const API_BASE_URL = '/api';

// Global request tracking for cancellation and deduplication
let currentRequestId = 0;
const activeRequests = new Map<string, AbortController>();

/**
 * Cancel all active API requests - call this when filters change
 * to prevent stale data from being loaded
 */
export function cancelAllActiveRequests(): void {
  if (activeRequests.size > 0) {
    console.log(`[CANCEL-ALL] Cancelling ${activeRequests.size} active requests`);
    activeRequests.forEach((controller, key) => {
      console.log(`[CANCEL-ALL] Cancelling: ${key}`);
      controller.abort();
    });
    activeRequests.clear();
  }
}

// API utility functions with improved debugging and request cancellation
async function apiRequest<T>(endpoint: string, params?: Record<string, string | undefined>, requestKey?: string, bustCache: boolean = false): Promise<T> {
  // Cancel previous request with same key if it exists
  if (requestKey && activeRequests.has(requestKey)) {
    console.log(`[CANCELLED] Cancelling previous request: ${requestKey}`);
    activeRequests.get(requestKey)?.abort();
    activeRequests.delete(requestKey);
  }
  // Determine timeout based on endpoint complexity
  const isRepsEndpoint = endpoint.includes('/reps');
  const isSlowEndpoint = endpoint.includes('/products') || endpoint.includes('/territory') || endpoint.includes('/states');
  const timeout = isRepsEndpoint ? 180000 : (isSlowEndpoint ? 180000 : 120000); // 3 min for slow endpoints, 2 min default // 120s for reps, 90s for other slow endpoints, 60s default

  // Validate critical parameters
  if (params?.year && params?.period) {
    console.log(`[VALIDATION] Requesting data for Year: ${params.year}, Period: ${params.period}`);
    
    // Ensure year is reasonable
    const year = parseInt(params.year);
    if (year < 2020 || year > 2025) {
      console.warn(`[WARNING] Unusual year requested: ${year}`);
    }
    
    // Ensure period is valid month
    const period = parseInt(params.period);
    if (period < 1 || period > 12) {
      console.warn(`[WARNING] Invalid period/month: ${period}`);
    }
  }

  // Add aggressive cache-busting parameters
  const finalParams = bustCache 
    ? { 
        ...params, 
        _t: Date.now().toString(),
        _cache_bust: Math.random().toString(36).substring(7),
        _force_fresh: 'true'
      }
    : params;

  let url = `${API_BASE_URL}${endpoint}`;
  
  if (finalParams) {
  // Filter out undefined values but keep explicit nulls as empty strings
  const filteredParams = Object.fromEntries(
    Object.entries(finalParams).filter(([_, value]) => value !== undefined)
  );
  const searchParams = new URLSearchParams(filteredParams);
  url += `?${searchParams.toString()}`;
  
  // Debug intercompany parameter
  if (finalParams?.include_intercompany !== undefined) {
    console.log(`[INTERCOMPANY] API call includes parameter: include_intercompany=${finalParams.include_intercompany}`);
  }
  }

  const requestId = ++currentRequestId;
  console.log(`[REQUEST] [${requestId}] API Request to ${endpoint} (timeout: ${timeout}ms)`, {
    originalParams: params,
    finalParams: finalParams,
    bustCache
  });
  console.log(`[URL] [${requestId}] Full URL: ${url}`);
  
  try {
    // Create AbortController for timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      console.log(`[TIMEOUT] [${requestId}] Request timeout after ${timeout}ms for: ${url}`);
      controller.abort();
    }, timeout);
    
    // Store controller for potential cancellation
    if (requestKey) {
      activeRequests.set(requestKey, controller);
    }
    
    // Create the fetch promise
    const fetchPromise = (async () => {
    
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
    });
    
    clearTimeout(timeoutId);
    
    console.log(`[RESPONSE] [${requestId}] Response received:`, {
      url: url,
      status: response.status,
      statusText: response.statusText
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[ERROR] [${requestId}] ❌ HTTP ${response.status} for ${endpoint}`);
      console.error(`[ERROR] [${requestId}] URL: ${url}`);
      console.error(`[ERROR] [${requestId}] Error body:`, errorText);
      throw new Error(`HTTP ${response.status} for ${endpoint}: ${errorText}`);
    }
    
    const responseText = await response.text();
    console.log(`[DATA] [${requestId}] Response length: ${responseText.length} chars`);
    
    try {
      const data = JSON.parse(responseText);
      console.log(`[SUCCESS] [${requestId}] Success for ${endpoint}:`, { 
        dataType: Array.isArray(data) ? `array[${data.length}]` : typeof data,
        revenue: data?.totalRevenue || (Array.isArray(data) ? `${data.length} items` : 'N/A'),
        fullData: data
      });
      
      // Add extra validation for metrics endpoint
      if (endpoint === '/sales/metrics' && data && typeof data === 'object') {
        console.log(`[METRICS-DEBUG] Raw metrics data:`, {
          totalRevenue: data.totalRevenue,
          totalOrders: data.totalOrders,
          totalCustomers: data.totalCustomers,
          totalTransactions: data.totalTransactions,
          dataKeys: Object.keys(data)
        });
      }
      
      return data;
    } catch (parseError) {
      console.error(`[ERROR] [${requestId}] JSON parse error for ${endpoint}:`, parseError);
      console.error(`[ERROR] [${requestId}] Response text (first 500 chars):`, responseText.substring(0, 500));
      console.error(`[ERROR] [${requestId}] Response starts with: "${responseText.substring(0, 100)}"`);
      
      // Check if it's HTML
      if (responseText.trim().startsWith('<!DOCTYPE') || responseText.trim().startsWith('<html')) {
        throw new Error(`API returned HTML instead of JSON for ${endpoint}. This usually means the backend server is not running or returning an error page. Check that the FastAPI server is running on port 8000.`);
      }
      
      throw new Error(`Failed to parse JSON response from ${endpoint}. Response starts with: ${responseText.substring(0, 100)}`);
    }
    })();

    const result = await fetchPromise;
    return result;
  } catch (error) {
    if (error.name === 'AbortError') {
      console.log(`[CANCELLED] [${requestId}] Request cancelled: ${endpoint}`);
      throw new Error('Request cancelled');
    }
    console.error(`[ERROR] [${requestId}] API error for ${endpoint}:`, error);
    throw error;
  }
}

// Updated API-based functions with cache busting support
export const loadSalesData = async (year?: number, period?: number, limit?: number, company?: string, bustCache?: boolean, includeIntercompany?: boolean, periodType?: string, repId?: string): Promise<SalesOrder[]> => {
  const params: Record<string, string | undefined> = {
    year: year?.toString(),
    period: period?.toString(),
    limit: limit?.toString(),
    company,
    include_intercompany: includeIntercompany?.toString(),
    period_type: periodType,
    rep_id: repId && repId !== 'All' ? repId : undefined
  };

  return apiRequest<SalesOrder[]>('/sales/data', params, 'loadSalesData', bustCache);
};

export const loadSalesMetrics = async (year?: number, period?: number, company?: string, includeIntercompany?: boolean, periodType?: string, repId?: string, requestKey: string = 'loadSalesMetrics'): Promise<SalesMetrics> => {
  const params: Record<string, string | undefined> = {
    year: year?.toString(),
    period: period?.toString(),
    company,
    include_intercompany: includeIntercompany?.toString(),
    period_type: periodType,
    rep_id: repId && repId !== 'All' ? repId : undefined
  };

  return apiRequest<SalesMetrics>('/sales/metrics', params, requestKey);
};

// Helper function to aggregate multiple monthly metrics into a single result
function aggregateMetrics(monthlyResults: SalesMetrics[]): SalesMetrics {
  const totals = monthlyResults.reduce((acc, monthly) => ({
    totalRevenue: acc.totalRevenue + monthly.totalRevenue,
    totalCost: acc.totalCost + monthly.totalCost,
    grossMargin: acc.grossMargin + monthly.grossMargin,
    totalOrders: acc.totalOrders + monthly.totalOrders,
    totalCustomers: acc.totalCustomers + monthly.totalCustomers,
    totalTransactions: acc.totalTransactions + monthly.totalTransactions
  }), {
    totalRevenue: 0,
    totalCost: 0,
    grossMargin: 0,
    totalOrders: 0,
    totalCustomers: 0,
    totalTransactions: 0
  });

  return {
    ...totals,
    marginPercentage: totals.totalRevenue > 0 ? (totals.grossMargin / totals.totalRevenue) * 100 : 0,
    averageOrderValue: totals.totalOrders > 0 ? totals.totalRevenue / totals.totalOrders : 0
  };
}

export const loadRepPerformance = async (year?: number, period?: number, company?: string, includeIntercompany?: boolean, repId?: string): Promise<RepPerformance[]> => {
  const params: Record<string, string | undefined> = {
    year: year?.toString(),
    period: period?.toString(),
    company,
    include_intercompany: includeIntercompany?.toString(),
    rep_id: repId && repId !== 'All' ? repId : undefined
  };

  return apiRequest<RepPerformance[]>('/sales/reps', params, 'loadRepPerformance');
};

// Helper function to aggregate multiple monthly rep performance data
function aggregateRepPerformance(monthlyResults: RepPerformance[][]): RepPerformance[] {
  const repMap = new Map<string, RepPerformance>();

  console.log(`🔧 [REP AGGREGATION] Starting aggregation of ${monthlyResults.length} monthly results`);

  monthlyResults.forEach((monthlyReps, monthIndex) => {
    console.log(`📅 [REP AGGREGATION] Processing month ${monthIndex + 1}: ${monthlyReps.length} reps`);
    
    monthlyReps.forEach(rep => {
      const key = `${rep.repID}-${rep.repName}`;
      if (!repMap.has(key)) {
        repMap.set(key, {
          repID: rep.repID,
          repName: rep.repName,
          totalRevenue: 0,
          totalOrders: 0,
          totalCost: 0,
          grossMargin: 0,
          marginPercentage: 0,
          ytdRevenue: 0,
          ytdOrders: 0,
          ytdCost: 0,
          ytdGrossMargin: 0,
          ytdMarginPercentage: 0
        });
      }
      
      const aggregated = repMap.get(key)!;
      const beforeRevenue = aggregated.ytdRevenue;
      
      // Aggregate period data (this will be the total for the last period)
      aggregated.totalRevenue = rep.totalRevenue; // Use latest period's revenue
      aggregated.totalOrders = rep.totalOrders; // Use latest period's orders
      aggregated.totalCost = rep.totalCost;
      aggregated.grossMargin = rep.grossMargin;
      
      // For YTD aggregation: If the API already provides YTD data, use it; otherwise accumulate monthly data
      if (rep.ytdRevenue && rep.ytdRevenue > 0) {
        // API provides YTD data directly - use the latest/highest YTD value
        aggregated.ytdRevenue = Math.max(aggregated.ytdRevenue, rep.ytdRevenue);
        aggregated.ytdOrders = Math.max(aggregated.ytdOrders, rep.ytdOrders || 0);
        aggregated.ytdCost = Math.max(aggregated.ytdCost, rep.ytdCost || 0);
        aggregated.ytdGrossMargin = Math.max(aggregated.ytdGrossMargin, rep.ytdGrossMargin || 0);
        console.log(`📊 [REP AGGREGATION] ${rep.repName} - Using API YTD: ${rep.ytdRevenue}`);
      } else {
        // API doesn't provide YTD data - accumulate monthly period data
        aggregated.ytdRevenue += rep.totalRevenue;
        aggregated.ytdOrders += rep.totalOrders;
        aggregated.ytdCost += rep.totalCost;
        aggregated.ytdGrossMargin += rep.grossMargin;
        console.log(`📊 [REP AGGREGATION] ${rep.repName} - Accumulating monthly: ${beforeRevenue} + ${rep.totalRevenue} = ${aggregated.ytdRevenue}`);
      }
    });
  });

  const result = Array.from(repMap.values()).map(rep => ({
    ...rep,
    marginPercentage: rep.totalRevenue > 0 ? (rep.grossMargin / rep.totalRevenue) * 100 : 0,
    ytdMarginPercentage: rep.ytdRevenue > 0 ? (rep.ytdGrossMargin / rep.ytdRevenue) * 100 : 0
  })).sort((a, b) => b.totalRevenue - a.totalRevenue);

  console.log(`✅ [REP AGGREGATION] Final result: ${result.length} reps aggregated:`,
    result.slice(0, 2).map(rep => ({
      name: rep.repName,
      totalRevenue: rep.totalRevenue,
      ytdRevenue: rep.ytdRevenue,
      ytdOrders: rep.ytdOrders
    }))
  );

  return result;
}

export const loadCustomerAnalysis = async (year?: number, period?: number, company?: string, includeIntercompany?: boolean, repId?: string): Promise<CustomerAnalysis[]> => {
  const params: Record<string, string | undefined> = {
    year: year?.toString(),
    period: period?.toString(),
    company,
    include_intercompany: includeIntercompany?.toString(),
    rep_id: repId && repId !== 'All' ? repId : undefined
  };

  return apiRequest<CustomerAnalysis[]>('/sales/customers', params, 'loadCustomerAnalysis');
};

// Helper function to aggregate multiple monthly customer analysis data
function aggregateCustomerAnalysis(monthlyResults: CustomerAnalysis[][]): CustomerAnalysis[] {
  console.log('[AGGREGATION] Starting customer aggregation with monthly results:', monthlyResults.length);
  const customerMap = new Map<string, CustomerAnalysis>();

  monthlyResults.forEach((monthlyCustomers, monthIndex) => {
    console.log(`[AGGREGATION] Processing month ${monthIndex + 1} with ${monthlyCustomers.length} customers`);
    monthlyCustomers.forEach(customer => {
      console.log(`[AGGREGATION] Processing customer: ${customer.CustName}, state: ${customer.state}`);
      
      if (!customerMap.has(customer.CustName)) {
        customerMap.set(customer.CustName, {
          CustName: customer.CustName,
          totalRevenue: 0,
          totalOrders: 0,
          totalCost: 0,
          grossMargin: 0,
          marginPercentage: 0,
          state: customer.state || 'Unknown'
        });
        console.log(`[AGGREGATION] Created new customer entry for ${customer.CustName} with initial state: ${customer.state || 'Unknown'}`);
      }
      
      const aggregated = customerMap.get(customer.CustName)!;
      aggregated.totalRevenue += customer.totalRevenue;
      aggregated.totalOrders += customer.totalOrders;
      aggregated.totalCost += customer.totalCost;
      aggregated.grossMargin += customer.grossMargin;
      
      // FIXED: Always prioritize valid states over "Unknown", regardless of current state
      if (customer.state && customer.state !== 'Unknown' && customer.state.trim() !== '') {
        const oldState = aggregated.state;
        aggregated.state = customer.state;
        console.log(`[AGGREGATION] Updated state for ${customer.CustName}: ${oldState} → ${customer.state}`);
      }
    });
  });

  const result = Array.from(customerMap.values()).map(customer => ({
    ...customer,
    marginPercentage: customer.totalRevenue > 0 ? (customer.grossMargin / customer.totalRevenue) * 100 : 0
  })).sort((a, b) => b.totalRevenue - a.totalRevenue);

  console.log('[AGGREGATION] Final aggregated customers:', result.map(c => ({ name: c.CustName, state: c.state })));
  return result;
}

export interface ProductPerformanceResponse {
  products: ProductPerformance[];
  categories: CategoryPerformance[];
}

export const loadProductPerformance = async (year?: number, period?: number, company?: string, includeIntercompany?: boolean, repId?: string, periodType?: string): Promise<ProductPerformanceResponse> => {
  const params: Record<string, string | undefined> = {
    year: year?.toString(),
    period: period?.toString(),
    company,
    include_intercompany: includeIntercompany?.toString(),
    rep_id: repId && repId !== 'All' ? repId : undefined,
    period_type: periodType
  };

  return apiRequest<ProductPerformanceResponse>('/sales/products', params, 'loadProductPerformance');
};

// Helper function to aggregate multiple monthly product performance data
function aggregateProductPerformance(monthlyResults: ProductPerformance[][]): ProductPerformance[] {
  const productMap = new Map<string, ProductPerformance>();

  monthlyResults.forEach(monthlyProducts => {
    monthlyProducts.forEach(product => {
      const key = `${product.itemID}-${product.itemName}`;
      if (!productMap.has(key)) {
        productMap.set(key, {
          itemID: product.itemID,
          itemName: product.itemName,
          totalRevenue: 0,
          quantitiesByUnit: {},
          totalCost: 0,
          grossMargin: 0,
          marginPercentage: 0
        });
      }
      
      const aggregated = productMap.get(key)!;
      aggregated.totalRevenue += product.totalRevenue;
      aggregated.totalCost += product.totalCost || 0;
      aggregated.grossMargin += product.grossMargin;
      
      // Aggregate quantities by unit
      Object.entries(product.quantitiesByUnit || {}).forEach(([unit, qty]) => {
        if (!aggregated.quantitiesByUnit[unit]) {
          aggregated.quantitiesByUnit[unit] = 0;
        }
        aggregated.quantitiesByUnit[unit] += qty;
      });
    });
  });

  // Calculate percentages after aggregation
  return Array.from(productMap.values()).map(product => ({
    ...product,
    marginPercentage: product.totalRevenue > 0 ? (product.grossMargin / product.totalRevenue) * 100 : 0
  })).sort((a, b) => b.totalRevenue - a.totalRevenue);
}

export const loadStateBreakdown = async (year?: number, period?: number, company?: string, periodType?: string, bustCache?: boolean, includeIntercompany?: boolean, repId?: string): Promise<Array<{ state: string; revenue: number; orders: number; customers: number }>> => {
  if (periodType === 'YTD' && period && year) {
    // YTD: Sum all monthly data from January through selected month
    const monthlyPromises = [];
    for (let month = 1; month <= period; month++) {
      monthlyPromises.push(
        apiRequest<Array<{ state: string; revenue: number; orders: number; customers: number }>>('/sales/states', {
          year: year.toString(),
          period: month.toString(),
          company,
          include_intercompany: includeIntercompany?.toString(),
          rep_id: repId && repId !== 'All' ? repId : undefined
        }, `loadStateBreakdown_ytd_${month}`, bustCache)
      );
    }
    
    const monthlyResults = await Promise.all(monthlyPromises);
    return aggregateStateBreakdown(monthlyResults);
  }
  
  if (periodType === 'QTD' && period && year) {
    // QTD: Sum monthly data for the quarter containing the selected month
    const quarterStart = Math.floor((period - 1) / 3) * 3 + 1;
    const monthlyPromises = [];
    
    for (let month = quarterStart; month <= period; month++) {
      monthlyPromises.push(
        apiRequest<Array<{ state: string; revenue: number; orders: number; customers: number }>>('/sales/states', {
          year: year.toString(),
          period: month.toString(),
          company,
          include_intercompany: includeIntercompany?.toString(),
          rep_id: repId && repId !== 'All' ? repId : undefined
        }, `loadStateBreakdown_qtd_${month}`, bustCache)
      );
    }
    
    const monthlyResults = await Promise.all(monthlyPromises);
    return aggregateStateBreakdown(monthlyResults);
  }

  // Monthly: Direct API call
  const params: Record<string, string | undefined> = {
    year: year?.toString(),
    period: period?.toString(),
    company,
    include_intercompany: includeIntercompany?.toString(),
    rep_id: repId && repId !== 'All' ? repId : undefined
  };

  return apiRequest<Array<{ state: string; revenue: number; orders: number; customers: number }>>('/sales/states', params, 'loadStateBreakdown', bustCache);
};

export interface CustomerLocationData {
  locations: {
    CustId: string;
    ShipToName: string;
    ShipToCity: string;
    State: string;
    ShipToPostalCode: string;
    Sales: number;
    Entity: string;
    Orders: number;
  }[];
  state_summary: {
    State: string;
    revenue: number;
    locations: number;
    orders: number;
  }[];
}

// Helper function to aggregate multiple monthly location data
function aggregateLocationData(monthlyResults: CustomerLocationData[]): CustomerLocationData {
  const locationMap = new Map<string, {
    CustId: string;
    ShipToName: string;
    ShipToCity: string;
    State: string;
    ShipToPostalCode: string;
    Sales: number;
    Entity: string;
    Orders: number;
  }>();

  const stateSummaryMap = new Map<string, {
    State: string;
    revenue: number;
    locations: number;
    orders: number;
  }>();

  monthlyResults.forEach(result => {
    // Aggregate locations by customer+city (sum sales and orders)
    result.locations.forEach(loc => {
      const key = `${loc.CustId}-${loc.ShipToCity}-${loc.State}`;
      if (!locationMap.has(key)) {
        locationMap.set(key, { ...loc, Sales: 0, Orders: 0 });
      }
      const entry = locationMap.get(key)!;
      entry.Sales += loc.Sales;
      entry.Orders += loc.Orders || 0;
    });

    // Aggregate state summary
    result.state_summary.forEach(state => {
      if (!stateSummaryMap.has(state.State)) {
        stateSummaryMap.set(state.State, { ...state, revenue: 0, locations: 0, orders: 0 });
      }
      const entry = stateSummaryMap.get(state.State)!;
      entry.revenue += state.revenue;
      entry.orders += state.orders;
      entry.locations = Math.max(entry.locations, state.locations);
    });
  });

  return {
    locations: Array.from(locationMap.values()),
    state_summary: Array.from(stateSummaryMap.values())
  };
}

export const loadCustomerLocations = async (
  year: number,
  period: number,
  company: string = 'PAS',
  periodType: string = 'Monthly'
): Promise<CustomerLocationData> => {
  try {
    if (periodType === 'YTD' && period && year) {
      // YTD: Load all months from January to selected month
      const monthlyPromises = [];
      for (let month = 1; month <= period; month++) {
        monthlyPromises.push(
          apiRequest<CustomerLocationData>(
            '/sales/customer-locations',
            {
              year: year.toString(),
              period: month.toString(),
              company,
              include_intercompany: 'false'
            },
            `customer_locations_ytd_${year}_${month}_${company}`
          )
        );
      }
      const monthlyResults = await Promise.all(monthlyPromises);
      return aggregateLocationData(monthlyResults);
    }

    if (periodType === 'QTD' && period && year) {
      // QTD: Load months for the quarter
      const quarterStart = Math.floor((period - 1) / 3) * 3 + 1;
      const monthlyPromises = [];
      for (let month = quarterStart; month <= period; month++) {
        monthlyPromises.push(
          apiRequest<CustomerLocationData>(
            '/sales/customer-locations',
            {
              year: year.toString(),
              period: month.toString(),
              company,
              include_intercompany: 'false'
            },
            `customer_locations_qtd_${year}_${month}_${company}`
          )
        );
      }
      const monthlyResults = await Promise.all(monthlyPromises);
      return aggregateLocationData(monthlyResults);
    }

    // Monthly: Direct API call
    const result = await apiRequest<CustomerLocationData>(
      '/sales/customer-locations',
      {
        year: year.toString(),
        period: period.toString(),
        company,
        include_intercompany: 'false'
      },
      `customer_locations_${year}_${period}_${company}`
    );
    return result;
  } catch (error) {
    console.error('[CUSTOMER-LOCATIONS] Error loading customer locations:', error);
    return { locations: [], state_summary: [] };
  }
};

// Helper function to aggregate multiple monthly state breakdown data
function aggregateStateBreakdown(monthlyResults: Array<{ state: string; revenue: number; orders: number; customers: number }>[]): Array<{ state: string; revenue: number; orders: number; customers: number }> {
  const stateMap = new Map<string, { revenue: number; orders: number; customers: number }>();

  monthlyResults.forEach(monthlyStates => {
    monthlyStates.forEach(state => {
      if (!stateMap.has(state.state)) {
        stateMap.set(state.state, {
          revenue: 0,
          orders: 0,
          customers: 0
        });
      }
      
      const aggregated = stateMap.get(state.state)!;
      aggregated.revenue += state.revenue;
      aggregated.orders += state.orders;
      aggregated.customers += state.customers;
    });
  });

  return Array.from(stateMap.entries()).map(([state, data]) => ({
    state,
    ...data
  })).sort((a, b) => b.revenue - a.revenue);
}

// Clear backend cache function
export const clearBackendCache = (): Promise<{ message: string }> => 
  apiRequest<{ message: string }>('/cache/clear', {}, 'clear-cache');

export const loadMonthlySales = async (year?: number, period?: number, company?: string, periodType?: string, bustCache?: boolean, includeIntercompany?: boolean, repId?: string): Promise<MonthlySales[]> => {
  try {
    // Determine which data to load based on period type
    let salesData;
    if (periodType === 'YTD') {
      // For YTD, load all data up to the selected period
      salesData = await loadSalesData(year, period, undefined, company, bustCache, includeIntercompany, undefined, repId);
    } else if (periodType === 'Monthly') {
      // For monthly, load only the specific period
      salesData = await loadSalesData(year, period, undefined, company, bustCache, includeIntercompany, undefined, repId);
    } else if (periodType === 'QTD') {
      // For QTD, load data for the entire quarter up to selected month
      salesData = await loadSalesData(year, period, undefined, company, bustCache, includeIntercompany, undefined, repId);
    } else {
      salesData = await loadSalesData(year, period, undefined, company, bustCache, includeIntercompany, undefined, repId);
    }

    if (!salesData || salesData.length === 0) {
      console.warn('No sales data returned for monthly calculations');
      return [];
    }
    const processor = new SalesDataProcessor(salesData);
    return processor.calculateMonthlySales();
  } catch (error) {
    console.error('Error loading monthly sales:', error);
    return [];
  }
};

// Interface for unified dataset response
export interface UnifiedDatasetResponse {
  period_data: SalesOrder[];
  current_ytd_data: SalesOrder[];
  previous_ytd_data: SalesOrder[];
  metadata: any;
}

// Load unified dataset (all sales data in one call)
export const loadUnifiedDataset = async (
  year: number, 
  period: number, 
  company?: string, 
  includeIntercompany?: boolean,
  bustCache?: boolean
): Promise<UnifiedDatasetResponse> => {
  const params: Record<string, string | undefined> = {
    year: year.toString(),
    period: period.toString(),
    company,
    include_intercompany: includeIntercompany?.toString(),
    cache_bust: bustCache ? Date.now().toString() : undefined
  };

  return apiRequest<UnifiedDatasetResponse>('/sales/unified-dataset', params, 'unified-dataset', bustCache);
};


// Legacy function for backward compatibility - WARNING: Now uses simplified POST endpoints
// This function is deprecated and should not be used for new code
export async function processSalesData(year?: number, period?: number) {
  console.warn('[DEPRECATED] processSalesData is deprecated. Use unified-dataset endpoint instead.');
  
  // This function can no longer work properly without pre-loaded data
  // Return empty data structure
  return {
    overallMetrics: {
      totalRevenue: 0,
      totalCost: 0,
      grossMargin: 0,
      marginPercentage: 0,
      totalOrders: 0,
      totalCustomers: 0,
      averageOrderValue: 0,
      totalTransactions: 0
    },
    repPerformance: [],
    customerAnalysis: [],
    productPerformance: [],
    monthlySales: [],
    stateBreakdown: []
  };
}


// Load rep customer details (DEPRECATED - use loadTerritoryReport instead)
export async function loadRepCustomerDetails(repId?: string, year?: number, period?: number, includeIntercompany?: boolean): Promise<RepCustomerDetail[]> {
  const params: Record<string, string | undefined> = {};
  
  if (repId) params.rep_id = repId;
  if (year) params.year = year.toString();
  if (period) params.period = period.toString();
  if (includeIntercompany !== undefined) params.include_intercompany = includeIntercompany.toString();
  
  const endpoint = '/sales/reps/customer-details';
  console.log(`[REP-CUSTOMERS] Loading customer details for rep: ${repId || 'all'}, year: ${year}, period: ${period}, includeIntercompany: ${includeIntercompany}`);
  console.log(`[REP-CUSTOMERS] Full API endpoint: ${endpoint}`, params);
  
  try {
    const data = await apiRequest<RepCustomerDetail[]>(endpoint, params, `rep-customers-${repId || 'all'}-${year}-${period}-${includeIntercompany}`);
    console.log(`[REP-CUSTOMERS] ✅ Loaded ${data.length} customer detail records`);
    console.log(`[REP-CUSTOMERS] Response is array:`, Array.isArray(data));
    
    if (data && data.length > 0) {
      console.log(`[REP-CUSTOMERS] Sample first record:`, data[0]);
      console.log(`[REP-CUSTOMERS] First record keys:`, Object.keys(data[0]));
      console.log(`[REP-CUSTOMERS] First record types:`, {
        repID: typeof data[0].repID,
        repName: typeof data[0].repName,
        custId: typeof data[0].custId,
        customerName: typeof data[0].customerName,
        periodSales: typeof data[0].periodSales,
        ytdSales: typeof data[0].ytdSales,
        prevYtdSales: typeof data[0].prevYtdSales,
        yoyPercentage: typeof data[0].yoyPercentage
      });
      console.log(`[REP-CUSTOMERS] Total YTD Sales from frontend:`, data.reduce((sum, c) => sum + (c.ytdSales || 0), 0));
    } else {
      console.warn(`[REP-CUSTOMERS] ⚠️ Empty data array received from API`);
    }
    
    return data;
  } catch (error) {
    console.error('[REP-CUSTOMERS] ❌ Error loading customer details:', error);
    console.error('[REP-CUSTOMERS] Error type:', error instanceof Error ? error.constructor.name : typeof error);
    console.error('[REP-CUSTOMERS] Error message:', error instanceof Error ? error.message : JSON.stringify(error));
    if (error instanceof Error && error.stack) {
      console.error('[REP-CUSTOMERS] Error stack:', error.stack);
    }
    return [];
  }
}

// Load combined reps and territory data from unified endpoint (eliminates duplicate queries)
export async function loadCombinedRepsTerritory(
  year: number,
  period: number,
  company?: string,
  includeIntercompany?: boolean,
  repId?: string
): Promise<{ reps: RepPerformance[]; territory: any[] }> {
  const params: Record<string, string | undefined> = {
    year: year.toString(),
    period: period.toString(),
    company: company,
    include_intercompany: includeIntercompany?.toString(),
    rep_id: repId && repId !== 'All' ? repId : undefined
  };

  console.log(`[COMBINED] Loading unified reps+territory data for year=${year}, period=${period}, company=${company}, rep_id=${repId}`);
  return apiRequest<{ reps: RepPerformance[]; territory: any[] }>('/sales/combined-reps-territory', params, 'combined-reps-territory');
}

// Load territory report data from database query
export async function loadTerritoryReport(
  year?: number,
  period?: number,
  company?: string,
  includeIntercompany?: boolean
): Promise<TerritoryReportData[]> {
  const params: Record<string, string | undefined> = {
    year: year?.toString(),
    period: period?.toString(),
    company,
    include_intercompany: includeIntercompany?.toString()
  };

  return apiRequest<TerritoryReportData[]>('/sales/territory-report', params, 'loadTerritoryReport');
}

// Load back orders from AR History Detail
export async function loadBackOrders(
  company?: string,
  repId?: string
): Promise<BackOrder[]> {
  const params: Record<string, string | undefined> = {
    company,
    rep_id: repId && repId !== 'All' ? repId : undefined
  };

  console.log(`[BACKORDERS] Loading back orders for company=${company}, rep_id=${repId}`);
  
  try {
    const data = await apiRequest<BackOrder[]>('/sales/backorders', params, 'loadBackOrders');
    console.log(`[BACKORDERS] Loaded ${data.length} back order records`);
    return data;
  } catch (error) {
    console.error('[BACKORDERS] Error loading back orders:', error);
    return [];
  }
}

// Legacy function for backward compatibility - now uses API endpoints
