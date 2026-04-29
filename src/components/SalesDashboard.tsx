import { useState, useEffect, useRef, useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/PageHeader";
import { loadSalesData, loadSalesMetrics, loadRepPerformance, loadCustomerAnalysis, loadProductPerformance, loadMonthlySales, loadStateBreakdown, loadTerritoryReport, loadCombinedRepsTerritory, clearBackendCache, cancelAllActiveRequests, aggregateCategoriesFromRaw, aggregateProductsFromRaw, aggregateLocationsFromSalesData, loadBackOrders, type SalesOrder, type CustomerLocationData, type BackOrder } from "@/utils/salesDataProcessor";
import { calculatePeriodRange, getAvailableYearsFromSalesData, mapSalesDataToEntity, formatPeriodDisplay, getPreviousPeriodParams, formatPreviousPeriodLabel, type PeriodType } from "@/utils/salesPeriodCalculations";
import { loadTargets, type TargetLocation } from "@/utils/targetDataProcessor";
import { loadSalespeople, type SalespersonLocation } from "@/utils/salespersonDataProcessor";
import { KpiCard } from "@/components/KpiCard";
import { SalesRepReport } from "@/components/SalesRepReport";
import { API_BASE_URL } from "@/config/api";

import { CustomerReport } from "@/components/CustomerReport";
import { ProductReport } from "@/components/ProductReport";
import { BackOrdersReport } from "@/components/BackOrdersReport";
import { RegionalSalesMap } from "@/components/RegionalSalesMap";
import { ErrorBoundary } from "@/components/ErrorBoundary";


import { Loader2, Download, RefreshCw } from "lucide-react";
import type { SalesMetrics, RepPerformance, CustomerAnalysis, ProductPerformance, MonthlySales, CategoryPerformance } from '@/utils/salesDataProcessor';
import { formatCurrency, formatPercentage } from "@/utils/formatters";
import { useToast } from "@/hooks/use-toast";

interface SalesData {
  metrics: SalesMetrics | null;
  reps: RepPerformance[] | null;
  customers: CustomerAnalysis[] | null;
  products: ProductPerformance[] | null;
  categories: CategoryPerformance[] | null;
  monthlySales: MonthlySales[] | null;
  states: Array<{ state: string; revenue: number; orders: number; customers: number }> | null;
  territoryData: any[] | null;
  locationData: CustomerLocationData | null;
  backorders: BackOrder[] | null;
}

interface LoadingStates {
  metrics: boolean;
  reps: boolean;
  customers: boolean;
  products: boolean;
  backorders: boolean;
  states: boolean;
  locations: boolean;
}

export function SalesDashboard() {
  // Simple static year options (current year and two prior years)
  const currentYear = new Date().getFullYear();
  const availableYears = [currentYear, currentYear - 1, currentYear - 2]; // e.g., [2025, 2024, 2023]
  
  const currentMonth = (() => {
    const now = new Date();
    return now.getMonth() + 1;
  })();

  // Selection state - default to current year and month
  const [selectedCompany, setSelectedCompany] = useState<string>('PAS');
  const [selectedRep, setSelectedRep] = useState<string>('All');
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [selectedMonth, setSelectedMonth] = useState<number>(currentMonth); // Defaults to current month
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodType>('Monthly');
  const [includeIntercompany, setIncludeIntercompany] = useState<boolean>(false);

  // Data state with fallback metrics
  const defaultMetrics: SalesMetrics = {
    totalRevenue: 0,
    totalCost: 0,
    grossMargin: 0,
    marginPercentage: 0,
    totalOrders: 0,
    totalCustomers: 0,
    averageOrderValue: 0,
    totalTransactions: 0
  };

  const [salesData, setSalesData] = useState<SalesData>({
    metrics: defaultMetrics,
    reps: null,
    customers: null,
    products: null,
    categories: null,
    monthlySales: null,
    states: null,
    territoryData: null,
    locationData: null,
    backorders: null,
  });
  const [loading, setLoading] = useState<LoadingStates>({
    metrics: true,
    reps: true,
    customers: true,
    products: true,
    backorders: true,
    states: true,
    locations: true,
  });
  
  const [error, setError] = useState<string | null>(null);
  const [exportLoading, setExportLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [lastDataHash, setLastDataHash] = useState<string>('');
  const [handleRefreshData, setHandleRefreshData] = useState<(() => void) | null>(null);
  const loadingRef = useRef(false);
  const [targets, setTargets] = useState<TargetLocation[]>([]);
  const [salespeople, setSalespeople] = useState<SalespersonLocation[]>([]);
  const [repList, setRepList] = useState<Array<{repID: string, repName: string}>>([]);
  const [previousMetrics, setPreviousMetrics] = useState<SalesMetrics | null>(null);
  
  const { toast } = useToast();

  // Load targets and salespeople on mount
  useEffect(() => {
    loadTargets().then(data => {
      console.log(`[TARGETS] Loaded ${data.length} targets for map`);
      setTargets(data);
    });
    loadSalespeople().then(data => {
      console.log(`[SALESPEOPLE] Loaded ${data.length} salespeople for map`);
      setSalespeople(data);
    });
  }, []);

  // Load rep list on mount and when company changes - uses fast direct table query
  useEffect(() => {
    fetch(`${API_BASE_URL}/api/reps/list?company=${selectedCompany}`)
      .then(res => res.json())
      .then(data => {
        console.log(`[REPS] Loaded ${data.length} reps for dropdown (${selectedCompany})`);
        console.log('[REPS] Rep IDs from API:', data.map((r: any) => `"${r.repID}"`).join(', '));
        setRepList(data);
      })
      .catch(err => console.error('[REPS] Failed to load rep list:', err));
  }, [selectedCompany]);

  // No complex initialization needed - using static years

  // Clear data when ANY filter changes to prevent showing stale data
  useEffect(() => {
    console.log(`[FILTER-CHANGE] Filters changed - clearing old data and resetting loading states`);
    // Cancel any in-flight requests immediately
    cancelAllActiveRequests();
    // Clear all data
    setSalesData({
      metrics: null,
      reps: null,
      customers: null,
      products: null,
      categories: null,
      monthlySales: null,
      states: null,
      territoryData: null,
      locationData: null,
      backorders: null,
    });
    setError(null);
    // Reset loading states to show skeletons
    setLoading({
      metrics: true,
      reps: true,
      customers: true,
      products: true,
      backorders: true,
      states: true,
      locations: true,
    });
    // Reset loading ref so new data can load
    loadingRef.current = false;
  }, [selectedCompany, selectedYear, selectedMonth, selectedPeriod, includeIntercompany, selectedRep]);

  // Reload data when selections change
  useEffect(() => {
    // Flag to track if this effect has been cleaned up
    let isCancelled = false;

    // Prevent duplicate API calls while loading
    if (loadingRef.current) {
      console.log('[SKIP] Already loading data, skipping duplicate request');
      return;
    }

    // Validate parameters before making API calls
    if (!selectedYear || !selectedMonth || !selectedCompany) {
      console.warn('[WARNING] Missing required parameters:', { selectedYear, selectedMonth, selectedCompany });
      return;
    }

    const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
    
    // Generate a simple hash for data comparison
    const generateDataHash = (data: SalesData): string => {
      const key = JSON.stringify({
        metrics: data.metrics?.totalRevenue || 0,
        repsCount: data.reps?.length || 0,
        customersCount: data.customers?.length || 0,
        productsCount: data.products?.length || 0,
        monthlySalesCount: data.monthlySales?.length || 0
      });
      return btoa(key);
    };

    // Clear backend cache and refresh data
    const refreshDataFunction = async () => {
      setRefreshing(true);
      try {
        console.log('[REQUEST] Clearing backend cache...');
        await clearBackendCache();
        console.log('[SUCCESS] Backend cache cleared');
        
        // Wait a moment then fetch fresh data
        setTimeout(() => {
          loadDataSequentially(true); // Force cache bust
        }, 500);
      } catch (error) {
        console.error('[ERROR] Failed to clear cache:', error);
        toast({
          title: "Cache Clear Failed",
          description: "Could not clear backend cache. Trying to fetch fresh data anyway.",
          variant: "destructive"
        });
        loadDataSequentially(true); // Try anyway
      } finally {
        setRefreshing(false);
      }
    };

    // Store the refresh function in state so it can be accessed by the button
    setHandleRefreshData(() => refreshDataFunction);
    
    const retryApiCall = async <T,>(
      apiCall: () => Promise<T>, 
      maxRetries: number = 2,
      delayMs: number = 1000
    ): Promise<T | null> => {
      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
          const result = await apiCall();
          return result;
        } catch (error: any) {
          // Only skip retries for AbortError (60s timeout), not for backend 500 errors
          if (error?.name === 'AbortError') {
            console.log(`[REQUEST] Request timed out (AbortError), not retrying`);
            return null;
          }
          
          console.error(`[REQUEST] Attempt ${attempt}/${maxRetries} failed:`, error);
          if (attempt === maxRetries) {
            console.error(`[REQUEST] All ${maxRetries} attempts failed, giving up`);
            return null;
          }
          await delay(delayMs * attempt);
        }
      }
      return null;
    };

    const loadDataSequentially = async (bustCache: boolean = false) => {
      // Check if effect was cancelled before starting
      if (isCancelled) {
        console.log('[CANCELLED] Effect was cleaned up, aborting data load');
        return;
      }

      loadingRef.current = true;
      try {
        console.log(`[REQUEST] Starting SMART LOADING for: ${selectedCompany}, Year: ${selectedYear}, Month: ${selectedMonth}, Period: ${selectedPeriod}`);

        // Reset error state
        setError(null);

        // Clean company parameter  
        const cleanCompany = selectedCompany;
        
        // Validate parameters
        if (!selectedYear || !selectedMonth) {
          throw new Error('Invalid year or month selected');
        }

        let hasAnyData = false;

        // ============= PHASE 1: CRITICAL DATA (LOAD IMMEDIATELY) =============
        console.log(`[PHASE 1] Loading critical data (metrics, trends, states, products)...`);
        
        // Set loading states for Phase 1
        setLoading(prev => ({
          ...prev,
          metrics: true,
          trends: true,
          states: true,
          products: true,
          locations: true
        }));

        // Calculate previous period parameters for comparison
        const prevPeriod = getPreviousPeriodParams(selectedYear, selectedMonth, selectedPeriod);
        console.log(`[PREV-PERIOD] Loading previous period metrics: Year=${prevPeriod.year}, Month=${prevPeriod.month}, Period=${selectedPeriod}`);

        const phase1Start = performance.now();
        const [metricsResult, prevMetricsResult, monthlySalesResult, statesResult, productsResult, locationsResult] = await Promise.allSettled([
          // Current Metrics
          (async () => {
            console.log(`[METRICS] Loading sales metrics...`);
            const metrics = await loadSalesMetrics(selectedYear, selectedMonth, cleanCompany, includeIntercompany, selectedPeriod, selectedRep, 'loadSalesMetrics_current');
            return metrics;
          })(),
          
          // Previous Period Metrics
          (async () => {
            console.log(`[PREV-METRICS] Loading previous period metrics...`);
            const metrics = await loadSalesMetrics(prevPeriod.year, prevPeriod.month, cleanCompany, includeIntercompany, selectedPeriod, selectedRep, 'loadSalesMetrics_previous');
            return metrics;
          })(),
          
          // Monthly Sales
          (async () => {
            console.log(`[VALIDATION] Loading monthly sales trends...`);
            const monthlySales = await loadMonthlySales(selectedYear, selectedMonth, cleanCompany, selectedPeriod, bustCache, includeIntercompany, selectedRep);
            return monthlySales;
          })(),
          
          // State Breakdown
          (async () => {
            console.log(`[STATES] Loading state breakdown...`);
            const states = await loadStateBreakdown(selectedYear, selectedMonth, cleanCompany, selectedPeriod, bustCache, includeIntercompany, selectedRep);
            return states;
          })(),
          
          // Products & Categories
          (async () => {
            console.log(`[PRODUCTS] Loading products and categories with period=${selectedPeriod}...`);
            const response = await loadProductPerformance(selectedYear, selectedMonth, cleanCompany, includeIntercompany, selectedRep, selectedPeriod);
            return response;
          })(),
          
          // Customer Locations (derived from raw sales data with ShipToCity, ShipToPostalCode, ShipToName)
          (async () => {
            console.log(`[LOCATIONS] Loading raw sales data for map locations...`);
            const rawSalesData = await loadSalesData(selectedYear, selectedMonth, undefined, cleanCompany, bustCache, includeIntercompany, selectedPeriod, selectedRep);
            // Derive location data from raw sales data
            const locationData = aggregateLocationsFromSalesData(rawSalesData);
            console.log(`[LOCATIONS] Aggregated ${locationData.locations.length} locations from ${rawSalesData.length} sales records`);
            return locationData;
          })()
        ]);

        const phase1Elapsed = performance.now() - phase1Start;
        console.log(`[PHASE 1] Critical data loaded in ${phase1Elapsed.toFixed(0)}ms`);

        // Process Phase 1 results
        let metrics = defaultMetrics;
        let prevMetrics: SalesMetrics | null = null;
        let monthlySales: MonthlySales[] = [];
        let states: Array<{ state: string; revenue: number; orders: number; customers: number }> = [];
        let products: ProductPerformance[] = [];
        let categories: CategoryPerformance[] = [];
        let locationData: CustomerLocationData | null = null;

        // Process current metrics
        if (metricsResult.status === 'fulfilled' && metricsResult.value) {
          const metricsRaw = metricsResult.value;
          if (metricsRaw && typeof metricsRaw === 'object') {
            metrics = {
              totalRevenue: Number(metricsRaw.totalRevenue || 0),
              totalCost: Number(metricsRaw.totalCost || 0),
              grossMargin: Number(metricsRaw.grossMargin || 0),
              marginPercentage: Number(metricsRaw.marginPercentage || 0),
              totalOrders: Number(metricsRaw.totalOrders || 0),
              totalCustomers: Number(metricsRaw.totalCustomers || 0),
              averageOrderValue: Number(metricsRaw.averageOrderValue || 0),
              totalTransactions: Number(metricsRaw.totalTransactions || 0)
            };
            hasAnyData = true;
          }
        }

        // Process previous period metrics
        if (prevMetricsResult.status === 'fulfilled' && prevMetricsResult.value) {
          const metricsRaw = prevMetricsResult.value;
          if (metricsRaw && typeof metricsRaw === 'object') {
            prevMetrics = {
              totalRevenue: Number(metricsRaw.totalRevenue || 0),
              totalCost: Number(metricsRaw.totalCost || 0),
              grossMargin: Number(metricsRaw.grossMargin || 0),
              marginPercentage: Number(metricsRaw.marginPercentage || 0),
              totalOrders: Number(metricsRaw.totalOrders || 0),
              totalCustomers: Number(metricsRaw.totalCustomers || 0),
              averageOrderValue: Number(metricsRaw.averageOrderValue || 0),
              totalTransactions: Number(metricsRaw.totalTransactions || 0)
            };
            console.log(`[PREV-METRICS] Previous period metrics loaded:`, prevMetrics);
          }
        }
        
        // Update previous metrics state
        setPreviousMetrics(prevMetrics);

        // Process monthly sales
        if (monthlySalesResult.status === 'fulfilled' && monthlySalesResult.value) {
          monthlySales = Array.isArray(monthlySalesResult.value) ? monthlySalesResult.value : [];
          if (monthlySales.length > 0) hasAnyData = true;
        }

        // Process states
        if (statesResult.status === 'fulfilled' && statesResult.value) {
          states = Array.isArray(statesResult.value) ? statesResult.value : [];
          if (states.length > 0) hasAnyData = true;
        }

        // Process products and categories
        if (productsResult.status === 'fulfilled' && productsResult.value) {
          const productsData = productsResult.value as any;
          products = Array.isArray(productsData.products) ? productsData.products : [];
          categories = Array.isArray(productsData.categories) ? productsData.categories : [];
          console.log(`[PRODUCTS] Loaded ${products.length} products and ${categories.length} categories`);
          if (products.length > 0 || categories.length > 0) hasAnyData = true;
        }

        // Process customer locations
        if (locationsResult.status === 'fulfilled' && locationsResult.value) {
          locationData = locationsResult.value;
          console.log(`[LOCATIONS] Loaded ${locationData.state_summary?.length || 0} states with location data`);
          if (locationData.state_summary && locationData.state_summary.length > 0) hasAnyData = true;
        } else if (locationsResult.status === 'rejected') {
          console.error(`[ERROR] Location loading failed:`, locationsResult.reason);
        }

        // Update UI with Phase 1 data immediately
        setSalesData(prev => ({
          ...prev,
          metrics,
          monthlySales,
          states,
          categories,
          products,
          locationData
        }));

        setLoading(prev => ({
          ...prev,
          metrics: false,
          states: false,
          products: false,
          locations: false
        }));

        console.log(`[PHASE 1] UI updated with critical data`);

        // Check if effect was cancelled after Phase 1
        if (isCancelled) {
          console.log('[CANCELLED] Effect was cleaned up after Phase 1, skipping Phase 2');
          loadingRef.current = false;
          return;
        }

        // ============= PHASE 2: HEAVY DATA (LOAD IN BACKGROUND) =============
        console.log(`[PHASE 2] Loading heavy data in background (combined reps+territory, customers, backorders)...`);
        
        // Keep loading states active for Phase 2 (products already loaded in Phase 1)
        setLoading(prev => ({
          ...prev,
          reps: true,
          customers: true,
          backorders: true
        }));

        const phase2Start = performance.now();
        const [combinedResult, customersResult, backordersResult] = await Promise.allSettled([
          // Combined Reps + Territory (single query for both!)
          (async () => {
            console.log(`[COMBINED] Loading unified reps+territory data... (single query)`);
            const combined = await loadCombinedRepsTerritory(selectedYear, selectedMonth, cleanCompany, includeIntercompany, selectedRep);
            return combined;
          })(),
          
          // Customer Analysis
          (async () => {
            console.log(`[BUSINESS] Loading customer analysis...`);
            const customers = await loadCustomerAnalysis(selectedYear, selectedMonth, cleanCompany, includeIntercompany, selectedRep);
            return customers;
          })(),
          
          // Back Orders
          (async () => {
            console.log(`[BACKORDERS] Loading back orders...`);
            const backorders = await loadBackOrders(cleanCompany, selectedRep);
            return backorders;
          })()
        ]);

        const phase2Elapsed = performance.now() - phase2Start;
        console.log(`[PHASE 2] Heavy data loaded in ${phase2Elapsed.toFixed(0)}ms`);

        // Process Phase 2 results
        let reps: RepPerformance[] = [];
        let customers: CustomerAnalysis[] = [];
        let territoryData: any[] = [];

        // Process combined reps+territory result
        if (combinedResult.status === 'fulfilled' && combinedResult.value) {
          const combined = combinedResult.value;
          reps = Array.isArray(combined.reps) ? combined.reps : [];
          territoryData = Array.isArray(combined.territory) ? combined.territory : [];
          
          if (reps.length > 0 || territoryData.length > 0) hasAnyData = true;
          
          console.log(`[COMBINED] Successfully loaded ${reps.length} reps and ${territoryData.length} territories from unified endpoint`);
        } else if (combinedResult.status === 'rejected') {
          console.error(`[ERROR] Combined reps+territory loading failed:`, combinedResult.reason);
          // Log error but don't show blocking toast - other reports continue loading
        }

        // Process customers
        if (customersResult.status === 'fulfilled' && customersResult.value) {
          customers = Array.isArray(customersResult.value) ? customersResult.value : [];
          if (customers.length > 0) hasAnyData = true;
        } else if (customersResult.status === 'rejected') {
          console.error(`[ERROR] Customer loading failed:`, customersResult.reason);
        }

        // Process backorders
        let backorders: BackOrder[] = [];
        if (backordersResult.status === 'fulfilled' && backordersResult.value) {
          backorders = Array.isArray(backordersResult.value) ? backordersResult.value : [];
          console.log(`[BACKORDERS] Successfully loaded ${backorders.length} back order records`);
        } else if (backordersResult.status === 'rejected') {
          console.error(`[ERROR] Backorders loading failed:`, backordersResult.reason);
        }

        // Update UI with Phase 2 data (products and categories already set in Phase 1)
        setSalesData(prev => ({
          ...prev,
          reps,
          customers,
          territoryData,
          backorders
        }));

        setLoading({
          metrics: false,
          reps: false,
          customers: false,
          products: false,
          backorders: false,
          states: false,
          locations: false
        });

        console.log(`[COMPLETE] All data loaded successfully`);

        if (!hasAnyData) {
          setError('No data available for the selected parameters');
        }

      } catch (error: any) {
        console.error('[ERROR] Fatal error loading data:', error);
        setError(error.message || 'Failed to load sales data');
        setLoading({
          metrics: false,
          reps: false,
          customers: false,
          products: false,
          backorders: false,
          states: false,
          locations: false
        });
      } finally {
        loadingRef.current = false;
      }
    };

    // Add small debounce to prevent excessive API calls during rapid filter changes
    const debounceTimer = setTimeout(() => {
      if (!isCancelled) {
        loadDataSequentially();
      }
    }, 150);

    // Cleanup function to cancel ongoing operations
    return () => {
      console.log('[CLEANUP] Effect dependencies changed, cancelling operations');
      isCancelled = true;
      loadingRef.current = false;
      clearTimeout(debounceTimer);
      cancelAllActiveRequests();
    };
  }, [selectedCompany, selectedYear, selectedMonth, selectedPeriod, includeIntercompany, selectedRep]);

  const handleExportCSV = async () => {
    try {
      setExportLoading(true);
      
      const params = new URLSearchParams();
      params.append('year', String(selectedYear || currentYear));
      params.append('period', String(selectedMonth || currentMonth));
      params.append('period_type', selectedPeriod);
      params.append('include_intercompany', String(includeIntercompany));
      
      if (selectedCompany && selectedCompany !== 'PAS') {
        const companyValue = typeof selectedCompany === 'string' ? selectedCompany : String(selectedCompany);
        params.append('company', companyValue);
      }
      
      const url = `/api/sales/data?${params.toString()}`;
      console.log('[CSV DEBUG] Export URL:', url);
      console.log('[CSV DEBUG] Period Type:', selectedPeriod);
      console.log('[CSV DEBUG] Include Intercompany:', includeIntercompany);
      
      const response = await fetch(url);
      if (!response.ok) {
        const errorText = await response.text();
        console.error('CSV Export Error Response:', errorText);
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }
      
      const jsonData = await response.json();
      console.log('[CSV DEBUG] API Response:', {
        dataType: typeof jsonData,
        isArray: Array.isArray(jsonData),
        dataLength: jsonData?.length || 0,
        firstRecordKeys: jsonData?.[0] ? Object.keys(jsonData[0]) : [],
        periodType: selectedPeriod
      });
      
      // Convert JSON to CSV
      if (!jsonData || jsonData.length === 0) {
        throw new Error('No data available for export');
      }
      
      const headers = Object.keys(jsonData[0]);
      console.log('[CSV DEBUG] Headers for CSV:', headers);
      
      const csvContent = [
        headers.join(','),
        ...jsonData.map(row => headers.map(header => `"${row[header] || ''}"`).join(','))
      ].join('\n');
      
      console.log('[CSV DEBUG] CSV content length:', csvContent.length);
      
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const downloadUrl = window.URL.createObjectURL(blob);
      
      // Create a temporary link and trigger download
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = `sales_data_${selectedCompany}_${formatPeriodDisplay(selectedYear, selectedMonth, selectedPeriod)}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      // Clean up the blob URL
      window.URL.revokeObjectURL(downloadUrl);
      
      toast({
        title: "Export Successful",
        description: `Exported ${jsonData.length} records for ${selectedPeriod} period`,
      });
      
    } catch (error) {
      console.error('Error exporting CSV:', error);
      setError('Failed to export CSV. Please try again.');
      toast({
        title: "Export Failed",
        description: error instanceof Error ? error.message : 'Unknown error occurred',
        variant: "destructive",
      });
    } finally {
      setExportLoading(false);
    }
  };

  const companyOptions = [
    { value: 'PAS', label: 'PAS' },
    { value: 'PCH', label: 'PCH' },
    { value: 'CHA', label: 'CHA' },
    { value: 'CLE', label: 'CLE' }
  ];

  // Build rep options from repList loaded on mount (fast) for immediate dropdown population
  const repOptions = useMemo(() => {
    if (!repList || repList.length === 0) return [];
    return repList
      .map(rep => ({
        value: rep.repID,
        label: `${rep.repID} - ${rep.repName}`
      }))
      .sort((a, b) => a.value.localeCompare(b.value));
  }, [repList]);

  const monthOptions = [
    { value: 1, label: 'JAN' },
    { value: 2, label: 'FEB' },
    { value: 3, label: 'MAR' },
    { value: 4, label: 'APR' },
    { value: 5, label: 'MAY' },
    { value: 6, label: 'JUN' },
    { value: 7, label: 'JUL' },
    { value: 8, label: 'AUG' },
    { value: 9, label: 'SEP' },
    { value: 10, label: 'OCT' },
    { value: 11, label: 'NOV' },
    { value: 12, label: 'DEC' }
  ];

  const periodOptions: { value: PeriodType; label: string }[] = [
    { value: 'Monthly', label: 'MTD' },
    { value: 'QTD', label: 'QTD' },
    { value: 'YTD', label: 'YTD' }
  ];

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <div className="text-center">
          <h3 className="text-lg font-semibold text-destructive mb-2">Error Loading Data</h3>
          <p className="text-muted-foreground">{error}</p>
        </div>
        <Button onClick={() => window.location.reload()} variant="outline">
          <RefreshCw className="w-4 h-4 mr-2 text-[#00B259]" />
          Try Again
        </Button>
      </div>
    );
  }

  // Simple check for required state
  if (selectedYear === undefined || selectedMonth === undefined) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center space-y-4">
          <RefreshCw className="h-8 w-8 animate-spin text-[#00B259] mx-auto" />
          <p className="text-muted-foreground">Initializing dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Page Header with unified filter panel */}
        <PageHeader
          sticky
          title="Sales Dashboard"
          subtitle={(() => {
            const companyNames: Record<string, string> = {
              'PAS': 'ProActive Solutions USA',
              'CHA': 'ProChaska',
              'PCH': 'ProChemicals',
              'PCS': 'ProCleaning Solutions USA',
              'TRA': 'ProTransport'
            };
            return companyNames[selectedCompany] || selectedCompany;
          })()}
          
          // Filter visibility
          showReportTypeFilter={false}
          showCompanyFilter={true}
          showRepFilter={true}
          showCostCenterFilter={false}
          showYearFilter={true}
          showMonthFilter={true}
          showPeriodFilter={true}
          
          // Company filter
          selectedCompany={selectedCompany}
          onCompanyChange={(value) => {
            console.log(`[DEBUG] Company selection changed:`, { from: selectedCompany, to: value });
            setSelectedCompany(value);
          }}
          companyOptions={companyOptions}
          
          // Rep filter
          selectedRep={selectedRep}
          onRepChange={setSelectedRep}
          repOptions={repOptions}
          
          // Year filter
          selectedYear={selectedYear}
          onYearChange={(value) => {
            console.log(`[DEBUG] Year selection changed:`, { from: selectedYear, to: value });
            setSelectedYear(value);
          }}
          availableYears={availableYears}
          
          // Month filter
          selectedMonth={selectedMonth}
          onMonthChange={(value) => {
            console.log(`[DEBUG] Month selection changed:`, { from: selectedMonth, to: value });
            setSelectedMonth(value);
          }}
          monthOptions={monthOptions}
          
          // Period filter (View: MTD/QTD/YTD/Monthly)
          selectedPeriod={selectedPeriod}
          onPeriodChange={(value) => {
            console.log(`[DEBUG] Period selection changed:`, { from: selectedPeriod, to: value });
            setSelectedPeriod(value as PeriodType);
          }}
          periodOptions={periodOptions}
          
          // Actions
          onRefresh={() => handleRefreshData && handleRefreshData()}
          isRefreshing={refreshing || loading.metrics}
          onExport={handleExportCSV}
          exportLoading={exportLoading}
        />

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {loading.metrics ? (
          <>
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-32 w-full" />
          </>
        ) : salesData.metrics ? (
          <>
            <KpiCard
              title="Total Revenue"
              value={salesData.metrics.totalRevenue || 0}
              previousValue={previousMetrics?.totalRevenue || 0}
              format="currency"
              trend={(salesData.metrics.totalRevenue || 0) >= (previousMetrics?.totalRevenue || 0) ? "up" : "down"}
              change={previousMetrics?.totalRevenue ? (((salesData.metrics.totalRevenue || 0) - previousMetrics.totalRevenue) / previousMetrics.totalRevenue) * 100 : 0}
            />
            <KpiCard
              title="Gross Margin"
              value={salesData.metrics.marginPercentage || 0}
              previousValue={previousMetrics?.marginPercentage || 0}
              format="percentage"
              trend={(salesData.metrics.marginPercentage || 0) >= (previousMetrics?.marginPercentage || 0) ? "up" : "down"}
              change={(salesData.metrics.marginPercentage || 0) - (previousMetrics?.marginPercentage || 0)}
            />
            <KpiCard
              title="Total Orders"
              value={salesData.metrics.totalOrders || 0}
              previousValue={previousMetrics?.totalOrders || 0}
              format="number"
              trend={(salesData.metrics.totalOrders || 0) >= (previousMetrics?.totalOrders || 0) ? "up" : "down"}
              change={previousMetrics?.totalOrders ? (((salesData.metrics.totalOrders || 0) - previousMetrics.totalOrders) / previousMetrics.totalOrders) * 100 : 0}
            />
            <KpiCard
              title="Avg Order Value"
              value={salesData.metrics.averageOrderValue || 0}
              previousValue={previousMetrics?.averageOrderValue || 0}
              format="currency"
              trend={(salesData.metrics.averageOrderValue || 0) >= (previousMetrics?.averageOrderValue || 0) ? "up" : "down"}
              change={previousMetrics?.averageOrderValue ? (((salesData.metrics.averageOrderValue || 0) - previousMetrics.averageOrderValue) / previousMetrics.averageOrderValue) * 100 : 0}
            />
          </>
        ) : (
          <div className="col-span-4 text-center text-muted-foreground">
            Failed to load metrics data
          </div>
        )}
      </div>

      {/* Reports Tabs */}
      <Tabs defaultValue="overview" className="space-y-6">
            <TabsList className="inline-flex w-full justify-center gap-2 bg-gray-200 p-1.5 rounded-xl shadow-md border border-gray-300">
              <TabsTrigger value="overview" className="flex-1 px-4 py-2.5 text-sm font-medium rounded-lg transition-all duration-200 text-gray-600 hover:text-[#005596] hover:bg-white/60 data-[state=active]:bg-white data-[state=active]:text-[#005596] data-[state=active]:shadow-lg data-[state=active]:border data-[state=active]:border-gray-200">
                Overview
              </TabsTrigger>
              <TabsTrigger value="reps" className="flex-1 px-4 py-2.5 text-sm font-medium rounded-lg transition-all duration-200 text-gray-600 hover:text-[#005596] hover:bg-white/60 data-[state=active]:bg-white data-[state=active]:text-[#005596] data-[state=active]:shadow-lg data-[state=active]:border data-[state=active]:border-gray-200">
                Sales Reps
              </TabsTrigger>
              <TabsTrigger value="customers" className="flex-1 px-4 py-2.5 text-sm font-medium rounded-lg transition-all duration-200 text-gray-600 hover:text-[#005596] hover:bg-white/60 data-[state=active]:bg-white data-[state=active]:text-[#005596] data-[state=active]:shadow-lg data-[state=active]:border data-[state=active]:border-gray-200">
                Customers
              </TabsTrigger>
              <TabsTrigger value="products" className="flex-1 px-4 py-2.5 text-sm font-medium rounded-lg transition-all duration-200 text-gray-600 hover:text-[#005596] hover:bg-white/60 data-[state=active]:bg-white data-[state=active]:text-[#005596] data-[state=active]:shadow-lg data-[state=active]:border data-[state=active]:border-gray-200">
                Products
              </TabsTrigger>
              <TabsTrigger value="backorders" className="flex-1 px-4 py-2.5 text-sm font-medium rounded-lg transition-all duration-200 text-gray-600 hover:text-[#005596] hover:bg-white/60 data-[state=active]:bg-white data-[state=active]:text-[#005596] data-[state=active]:shadow-lg data-[state=active]:border data-[state=active]:border-gray-200">
                Back Orders
              </TabsTrigger>
            </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="border-l-4 border-[#00B259] shadow-lg bg-white">
              <CardHeader className="border-b bg-gray-50">
                <CardTitle className="text-[#005596]">Sales Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {loading.metrics ? (
                  <>
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-6 w-full" />
                  </>
                ) : salesData.metrics ? (
                  <>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Total Revenue:</span>
                      <span className="font-medium">{formatCurrency(salesData.metrics.totalRevenue)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Total Cost:</span>
                      <span className="font-medium">{formatCurrency(salesData.metrics.totalCost)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Gross Margin:</span>
                      <span className="font-medium">{formatCurrency(salesData.metrics.grossMargin)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Margin %:</span>
                      <span className="font-medium">{formatPercentage(salesData.metrics.marginPercentage)}</span>
                    </div>
                  </>
                ) : (
                  <div className="text-center text-muted-foreground py-4">
                    Failed to load sales summary
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="border-l-4 border-[#00B259] shadow-lg bg-white">
              <CardHeader className="border-b bg-gray-50">
                <CardTitle className="text-[#005596]">Order Statistics</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {loading.metrics ? (
                  <>
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-6 w-full" />
                  </>
                ) : salesData.metrics ? (
                  <>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Total Orders:</span>
                      <span className="font-medium">{salesData.metrics.totalOrders?.toLocaleString() || '0'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Avg Order Value:</span>
                      <span className="font-medium">{formatCurrency(salesData.metrics.averageOrderValue)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Total Shipments:</span>
                      <span className="font-medium">{salesData.metrics.totalTransactions?.toLocaleString() || '0'}</span>
                    </div>
                  </>
                ) : (
                  <div className="text-center text-muted-foreground py-4">
                    Failed to load order statistics
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Regional Sales Map */}
          <RegionalSalesMap 
            cityData={salesData.locationData?.locations || []}
            targetData={targets}
            salespeopleData={salespeople}
            selectedRep={selectedRep}
            loading={loading.locations}
            filters={{
              entity: selectedCompany,
              year: selectedYear,
              period: selectedMonth,
              periodType: selectedPeriod
            }}
          />
        </TabsContent>

        <TabsContent value="reps">
          {loading.reps ? (
            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Loading Sales Representatives</CardTitle>
                  <CardDescription>Processing sales rep data, this may take up to 60 seconds for large datasets...</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-6 w-3/4" />
                    <Skeleton className="h-32 w-full" />
                    <Skeleton className="h-6 w-1/2" />
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : salesData.reps ? (
                  <SalesRepReport 
                    data={salesData.reps} 
                    currentYear={selectedYear}
                    currentPeriod={selectedMonth}
                    includeIntercompany={includeIntercompany}
                    cachedTerritoryData={salesData.territoryData || []}
                  />
          ) : (
            <div className="text-center text-muted-foreground py-8">
              Failed to load sales representative data
            </div>
          )}
        </TabsContent>

        <TabsContent value="customers">
          {loading.customers ? (
            <div className="space-y-4">
              <Skeleton className="h-64 w-full" />
            </div>
          ) : salesData.customers ? (
            <CustomerReport 
              customerData={salesData.customers}
              stateData={salesData.states || []}
              territoryData={salesData.territoryData || []}
              currentYear={selectedYear}
              currentPeriod={selectedMonth}
            />
          ) : (
          <div className="text-center text-muted-foreground py-8">
            Failed to load customer analysis data
          </div>
        )}
      </TabsContent>

      <TabsContent value="products">
        {loading.products ? (
          <div className="space-y-4">
            <Skeleton className="h-64 w-full" />
          </div>
        ) : salesData.products ? (
          <ProductReport data={salesData.products} categories={salesData.categories || []} />
        ) : (
          <div className="text-center text-muted-foreground py-8">
            Failed to load product performance data
          </div>
        )}
      </TabsContent>

      <TabsContent value="backorders">
        {loading.backorders ? (
          <div className="flex items-center justify-center min-h-[600px] w-full bg-slate-50 rounded-lg border border-gray-200">
            <div className="flex flex-col items-center gap-4">
              <Loader2 className="h-8 w-8 animate-spin text-[#005596]" />
              <span className="text-sm text-muted-foreground">Loading back orders...</span>
            </div>
          </div>
        ) : salesData.backorders ? (
          <BackOrdersReport data={salesData.backorders} />
        ) : (
          <div className="text-center text-muted-foreground py-8">
            Failed to load back orders data
          </div>
        )}
      </TabsContent>
    </Tabs>
    </div>
  );
}