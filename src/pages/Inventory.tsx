import { useState, useEffect, useCallback } from 'react';
import { Tooltip as UITooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DatabaseStatus } from '@/components/DatabaseStatus';
import { 
  loadInventoryDetailedData, 
  loadExpiredLotsData,
  calculateInventorySummary, 
  aggregateInventoryByAccount,
  loadInventoryTTMCOGSAdj,
  loadInventoryTTMByType,
  type InventoryDetailedData,
  type ExpiredLotsData,
  type InventoryCOGSAdj,
  type InventoryTTMByType
} from '@/utils/inventoryDataProcessor';
import { getAvailableYears2 } from '@/utils/loadFinancialData';
import { formatCurrency, formatNumber } from '@/utils/formatters';
import { exportTTMCOGSAdjToCSV, exportTTMInventoryByTypeToCSV, exportInventoryDetailedDataToCSV } from '@/utils/exportUtils';
import { RefreshCw, TrendingUp, Package, MapPin, Download, AlertTriangle, ArrowUp, ArrowDown, ArrowUpDown } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { BarChart, Bar, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DioDrillDownDialog } from '@/components/DioDrillDownDialog';

const Inventory = () => {
  const { toast } = useToast();
  const [selectedCostingMethod, setSelectedCostingMethod] = useState<'Standard' | 'Average' | 'Last' | 'Base' | 'Landed' | 'FIFO'>('FIFO');
  const [selectedCompany, setSelectedCompany] = useState<string>('PAS');
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth() + 1);
  const [selectedInventoryType, setSelectedInventoryType] = useState<string>('All');
  const [selectedProductLine, setSelectedProductLine] = useState<string>('All');
  const [selectedSalesCategory, setSelectedSalesCategory] = useState<string>('All');
  const [selectedRecordLimit, setSelectedRecordLimit] = useState<number | 'All'>(50);
  const [availableYears, setAvailableYears] = useState<number[]>([]);
  const [inventoryData, setInventoryData] = useState<InventoryDetailedData[]>([]);
  const [ttmCOGSAdjData, setTtmCOGSAdjData] = useState<InventoryCOGSAdj[]>([]);
  const [ttmByTypeData, setTtmByTypeData] = useState<InventoryTTMByType[]>([]);
  const [expiredLotsData, setExpiredLotsData] = useState<ExpiredLotsData[]>([]);
  const [isLoadingExpiredLots, setIsLoadingExpiredLots] = useState(false);
  const [expiredLotsError, setExpiredLotsError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Inventory Details sorting
  const [inventorySortColumn, setInventorySortColumn] = useState<keyof InventoryDetailedData | null>(null);
  const [inventorySortDirection, setInventorySortDirection] = useState<'asc' | 'desc'>('asc');

  // Expired Lots sorting
  const [expiredLotsSortColumn, setExpiredLotsSortColumn] = useState<keyof ExpiredLotsData | null>(null);
  const [expiredLotsSortDirection, setExpiredLotsSortDirection] = useState<'asc' | 'desc'>('asc');

  // DIO Drill-down dialog state
  const [dioDrillDownOpen, setDioDrillDownOpen] = useState(false);
  const [selectedDioItem, setSelectedDioItem] = useState<InventoryDetailedData | null>(null);

  useEffect(() => {
    const loadYears = async () => {
      try {
        const years = await getAvailableYears2();
        setAvailableYears(years);
        if (years.length > 0 && !years.includes(selectedYear)) {
          setSelectedYear(years[0]);
        }
      } catch (err) {
        console.error('Error loading available years:', err);
        const currentYear = new Date().getFullYear();
        setAvailableYears([currentYear, currentYear - 1]);
        setSelectedYear(currentYear);
      }
    };

    loadYears();
  }, []);

  const loadData = useCallback(async () => {
    if (availableYears.length === 0) {
      return;
    }
    
    try {
      setIsLoading(true);
      setError(null);
      
      console.log(`[INVENTORY] Loading data for ${selectedCompany}, ${selectedYear}-${selectedMonth}`);
      const startTime = performance.now();
      
      const data = await loadInventoryDetailedData(selectedYear, selectedMonth, selectedCompany);
      
      const elapsed = performance.now() - startTime;
      console.log(`[INVENTORY] Data loaded in ${elapsed.toFixed(0)}ms`);
      
      setInventoryData(data);
    } catch (err: any) {
      console.error('Error loading inventory data:', err);
      setError(`Failed to load inventory data: ${err.message || 'Unknown error'}`);
      setInventoryData([]);
    } finally {
      setIsLoading(false);
    }
  }, [availableYears, selectedYear, selectedMonth, selectedCompany]);

  const refreshData = async () => {
    if (availableYears.length === 0) return;
    
    try {
      setIsRefreshing(true);
      setError(null);
      
      const data = await loadInventoryDetailedData(selectedYear, selectedMonth, selectedCompany);
      setInventoryData(data);
      
      toast({
        title: "Success",
        description: "Inventory data refreshed successfully",
      });
    } catch (err: any) {
      console.error('Error refreshing data:', err);
      toast({
        title: "Refresh Failed",
        description: err.message || "Failed to refresh data",
        variant: "destructive",
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  const fetchExpiredLotsData = async () => {
    if (!selectedCompany) return;
    
    setIsLoadingExpiredLots(true);
    setExpiredLotsError(null);
    
    try {
      const data = await loadExpiredLotsData(selectedCompany);
      setExpiredLotsData(data);
      
      toast({
        title: "Success",
        description: `Loaded ${data.length} expired lot records`,
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to load expired lots data';
      setExpiredLotsError(errorMessage);
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLoadingExpiredLots(false);
    }
  };

  const handleExportInventoryData = () => {
    if (filteredAndSortedData.length === 0) {
      toast({
        title: "No data to export",
        description: "No inventory data available for export.",
        variant: "destructive",
      });
      return;
    }

    try {
      const dataToExport = selectedRecordLimit === 'All' 
        ? filteredAndSortedData 
        : filteredAndSortedData.slice(0, selectedRecordLimit);
      
      exportInventoryDetailedDataToCSV(
        dataToExport,
        selectedCompany,
        selectedYear,
        selectedMonth,
        selectedCostingMethod,
        {
          inventoryType: selectedInventoryType !== 'All' ? selectedInventoryType : undefined,
          productLine: selectedProductLine !== 'All' ? selectedProductLine : undefined,
          salesCategory: selectedSalesCategory !== 'All' ? selectedSalesCategory : undefined,
        }
      );

      toast({
        title: "Export successful",
        description: `Exported ${dataToExport.length} inventory items to CSV.`,
      });
    } catch (error) {
      console.error('Error exporting inventory data:', error);
      toast({
        title: "Export failed",
        description: "Failed to export inventory data.",
        variant: "destructive",
      });
    }
  };

  const handleExportCOGSAdj = () => {
    try {
      if (ttmCOGSAdjData.length === 0) {
        toast({
          title: "No Data",
          description: "No COGS Adjustments data available to export.",
          variant: "destructive",
        });
        return;
      }
      
      exportTTMCOGSAdjToCSV(
        ttmCOGSAdjData,
        selectedCompany,
        selectedYear,
        selectedMonth
      );
      
      toast({
        title: "Export Successful",
        description: "COGS Adjustments data exported to CSV.",
      });
    } catch (error) {
      toast({
        title: "Export Failed",
        description: error instanceof Error ? error.message : "Failed to export data.",
        variant: "destructive",
      });
    }
  };

  const handleExportInventoryByType = () => {
    try {
      if (ttmByTypeData.length === 0) {
        toast({
          title: "No Data",
          description: "No Inventory by Type data available to export.",
          variant: "destructive",
        });
        return;
      }
      
      exportTTMInventoryByTypeToCSV(
        ttmByTypeData,
        selectedCompany,
        selectedYear,
        selectedMonth
      );
      
      toast({
        title: "Export Successful",
        description: "Inventory by Type data exported to CSV.",
      });
    } catch (error) {
      toast({
        title: "Export Failed",
        description: error instanceof Error ? error.message : "Failed to export data.",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Load TTM COGS Adjustments data
  useEffect(() => {
    const loadTTMCOGSAdjData = async () => {
      if (selectedYear && selectedMonth && selectedCompany) {
        try {
          const data = await loadInventoryTTMCOGSAdj(
            selectedCompany,
            selectedYear,
            selectedMonth
          );
          setTtmCOGSAdjData(data);
        } catch (err) {
          console.error('Error loading TTM COGS Adjustments data:', err);
        }
      }
    };
    
    loadTTMCOGSAdjData();
  }, [selectedYear, selectedMonth, selectedCompany]);

  // Load TTM by type data
  useEffect(() => {
    const loadTTMByTypeData = async () => {
      if (selectedYear && selectedMonth && selectedCompany && selectedCostingMethod) {
        try {
          const data = await loadInventoryTTMByType(
            selectedCompany,
            selectedYear,
            selectedMonth,
            selectedCostingMethod
          );
          setTtmByTypeData(data);
        } catch (err) {
          console.error('Error loading TTM by type data:', err);
        }
      }
    };
    
    loadTTMByTypeData();
  }, [selectedYear, selectedMonth, selectedCompany, selectedCostingMethod]);

  const recordLimitOptions = [
    { label: 'Top 25', value: 25 },
    { label: 'Top 50', value: 50 },
    { label: 'Top 100', value: 100 },
    { label: 'Top 250', value: 250 },
    { label: 'Top 500', value: 500 },
    { label: 'All Items', value: 'All' },
  ];

  const costingMethodOptions = [
    { value: 'Standard', label: 'Standard Cost' },
    { value: 'Average', label: 'Average Cost' },
    { value: 'Last', label: 'Last Cost' },
    { value: 'Base', label: 'Base Cost' },
    { value: 'Landed', label: 'Landed Cost' },
    { value: 'FIFO', label: 'FIFO Cost' }
  ];

  const companyOptions = [
    { value: 'PAS', label: 'PAS' },
    { value: 'PCH', label: 'PCH' },
    { value: 'CHA', label: 'CHA' },
    { value: 'CLE', label: 'CLE' },
    { value: 'TRA', label: 'TRA' }
  ];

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

  const inventoryTypeOptions = [
    { value: 'All', label: 'All Types' },
    ...Array.from(new Set(inventoryData.map(item => item.Descr)))
      .filter(descr => descr)
      .sort()
      .map(descr => ({ value: descr, label: descr }))
  ];

  const productLineOptions = [
    { value: 'All', label: 'All Product Lines' },
    ...Array.from(new Set(inventoryData.map(item => item.ProductLine)))
      .filter(line => line)
      .sort()
      .map(line => ({ value: line, label: line }))
  ];

  const salesCategoryOptions = [
    { value: 'All', label: 'All Categories' },
    ...Array.from(new Set(inventoryData.map(item => item.SalesCat)))
      .filter(cat => cat)
      .sort()
      .map(cat => ({ value: cat, label: cat }))
  ];

  const summary = inventoryData.length > 0
    ? calculateInventorySummary(inventoryData, selectedCostingMethod)
    : null;

  const byAccount = inventoryData.length > 0
    ? aggregateInventoryByAccount(inventoryData, selectedCostingMethod)
    : [];

  // Define colors for different inventory types in stacked area chart
  const inventoryTypeColors = [
    '#00B259', // Green
    '#005596', // Blue
    '#FF6B35', // Orange
    '#4ECDC4', // Teal
    '#FFD700', // Gold/Yellow (Packaging)
    '#F38181', // Pink
    '#AA96DA', // Purple
    '#FCBAD3', // Light pink
  ];

  // Get all unique inventory types from the data
  const inventoryTypes = ttmByTypeData.length > 0 
    ? Object.keys(ttmByTypeData[0]).filter(key => key !== 'month')
    : [];

  // Sort handlers
  const handleInventorySort = (column: keyof InventoryDetailedData) => {
    if (inventorySortColumn === column) {
      setInventorySortDirection(inventorySortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setInventorySortColumn(column);
      setInventorySortDirection('asc');
    }
  };

  const handleExpiredLotsSort = (column: keyof ExpiredLotsData) => {
    if (expiredLotsSortColumn === column) {
      setExpiredLotsSortDirection(expiredLotsSortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setExpiredLotsSortColumn(column);
      setExpiredLotsSortDirection('asc');
    }
  };

  // Sortable header for Inventory Details
  const InventorySortableHeader = ({ column, children, align = 'left' }: { 
    column: keyof InventoryDetailedData; 
    children: React.ReactNode;
    align?: 'left' | 'right';
  }) => (
    <TableHead 
      className={`text-[#005596] font-semibold cursor-pointer hover:bg-gray-100 select-none ${align === 'right' ? 'text-right' : ''}`}
      onClick={() => handleInventorySort(column)}
    >
      <div className={`flex items-center gap-1 ${align === 'right' ? 'justify-end' : ''}`}>
        <span>{children}</span>
        {inventorySortColumn === column ? (
          inventorySortDirection === 'asc' ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />
        ) : (
          <ArrowUpDown className="h-4 w-4 opacity-30" />
        )}
      </div>
    </TableHead>
  );

  // Sortable header for Expired Lots
  const ExpiredLotsSortableHeader = ({ column, children, align = 'left' }: { 
    column: keyof ExpiredLotsData; 
    children: React.ReactNode;
    align?: 'left' | 'right';
  }) => (
    <TableHead 
      className={`font-semibold text-gray-700 cursor-pointer hover:bg-gray-100 select-none ${align === 'right' ? 'text-right' : ''}`}
      onClick={() => handleExpiredLotsSort(column)}
    >
      <div className={`flex items-center gap-1 ${align === 'right' ? 'justify-end' : ''}`}>
        <span>{children}</span>
        {expiredLotsSortColumn === column ? (
          expiredLotsSortDirection === 'asc' ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />
        ) : (
          <ArrowUpDown className="h-4 w-4 opacity-30" />
        )}
      </div>
    </TableHead>
  );

  const filteredAndSortedData = (() => {
    let filtered = inventoryData;
    
    // Filter out items with zero quantity AND zero value
    filtered = filtered.filter(item => {
      if (item.BalanceQty !== 0) return true;
      
      let value = 0;
      switch (selectedCostingMethod) {
        case 'Standard': value = item.TotalValue_Standard; break;
        case 'Average': value = item.TotalValue_Average; break;
        case 'Last': value = item.TotalValue_Last; break;
        case 'Base': value = item.TotalValue_Base; break;
        case 'Landed': value = item.TotalValue_Landed; break;
        case 'FIFO': value = item.TotalValue_FIFO; break;
      }
      
      return value !== 0;
    });
    
    // Filter by Inventory Type
    if (selectedInventoryType !== 'All') {
      filtered = filtered.filter(item => item.Descr === selectedInventoryType);
    }
    
    // Filter by Product Line
    if (selectedProductLine !== 'All') {
      filtered = filtered.filter(item => item.ProductLine === selectedProductLine);
    }
    
    // Filter by Sales Category
    if (selectedSalesCategory !== 'All') {
      filtered = filtered.filter(item => item.SalesCat === selectedSalesCategory);
    }
    
    // Custom column sorting
    if (inventorySortColumn) {
      return [...filtered].sort((a, b) => {
        const valA = a[inventorySortColumn];
        const valB = b[inventorySortColumn];
        
        if (valA == null && valB == null) return 0;
        if (valA == null) return 1;
        if (valB == null) return -1;
        
        if (typeof valA === 'number' && typeof valB === 'number') {
          return inventorySortDirection === 'asc' ? valA - valB : valB - valA;
        }
        
        const strA = String(valA).toLowerCase();
        const strB = String(valB).toLowerCase();
        return inventorySortDirection === 'asc' 
          ? strA.localeCompare(strB) 
          : strB.localeCompare(strA);
      });
    }
    
    // Default: sort by value descending
    return filtered.sort((a, b) => {
      let valueA = 0, valueB = 0;
      switch (selectedCostingMethod) {
        case 'Standard': 
          valueA = a.TotalValue_Standard; 
          valueB = b.TotalValue_Standard; 
          break;
        case 'Average': 
          valueA = a.TotalValue_Average; 
          valueB = b.TotalValue_Average; 
          break;
        case 'Last': 
          valueA = a.TotalValue_Last; 
          valueB = b.TotalValue_Last; 
          break;
        case 'Base': 
          valueA = a.TotalValue_Base; 
          valueB = b.TotalValue_Base; 
          break;
        case 'Landed': 
          valueA = a.TotalValue_Landed; 
          valueB = b.TotalValue_Landed; 
          break;
        case 'FIFO':
          valueA = a.TotalValue_FIFO;
          valueB = b.TotalValue_FIFO;
          break;
      }
      return valueB - valueA;
    });
  })();

  // Sorted expired lots data
  const sortedExpiredLotsData = (() => {
    if (!expiredLotsSortColumn) return expiredLotsData;
    
    return [...expiredLotsData].sort((a, b) => {
      const valA = a[expiredLotsSortColumn];
      const valB = b[expiredLotsSortColumn];
      
      if (valA == null && valB == null) return 0;
      if (valA == null) return 1;
      if (valB == null) return -1;
      
      if (typeof valA === 'number' && typeof valB === 'number') {
        return expiredLotsSortDirection === 'asc' ? valA - valB : valB - valA;
      }
      
      const strA = String(valA).toLowerCase();
      const strB = String(valB).toLowerCase();
      return expiredLotsSortDirection === 'asc' 
        ? strA.localeCompare(strB) 
        : strB.localeCompare(strA);
    });
  })();

  // Calculate totals from ALL filtered data (not just top 100)
  const totalQuantity = filteredAndSortedData.reduce((sum, item) => sum + item.BalanceQty, 0);

  const totalValue = filteredAndSortedData.reduce((sum, item) => {
    let value = 0;
    switch (selectedCostingMethod) {
      case 'Standard': value = item.TotalValue_Standard; break;
      case 'Average': value = item.TotalValue_Average; break;
      case 'Last': value = item.TotalValue_Last; break;
      case 'Base': value = item.TotalValue_Base; break;
      case 'Landed': value = item.TotalValue_Landed; break;
      case 'FIFO': value = item.TotalValue_FIFO; break;
    }
    return sum + value;
  }, 0);

  const getCurrentValue = () => {
    if (!summary) return 0;
    switch (selectedCostingMethod) {
      case 'Standard': return summary.totalValueStandard;
      case 'Average': return summary.totalValueAverage;
      case 'Last': return summary.totalValueLast;
      case 'Base': return summary.totalValueBase;
      case 'Landed': return summary.totalValueLanded;
      case 'FIFO': return summary.totalValueFIFO;
      default: return 0;
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  return (
    <div className="w-full p-4 sm:p-6 lg:p-8 space-y-6">
        <DatabaseStatus />
        
        {/* Header with Title and Filters */}
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b-2 border-[#005596] pb-4 mb-6 sticky top-0 z-40 bg-white -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 -mt-4 sm:-mt-6 lg:-mt-8 pt-4 sm:pt-6 lg:pt-8">
          {/* Left side - Title and Subtitle */}
          <div className="flex-shrink-0">
            <h1 className="text-3xl font-bold text-[#005596]">Inventory</h1>
            <h2 className="text-lg font-normal text-gray-700 mt-1">
              {(() => {
                const companyNames: Record<string, string> = {
                  'PAS': 'ProActive Solutions USA',
                  'CHA': 'ProChaska',
                  'PCH': 'ProChemicals',
                  'PCS': 'ProCleaning Solutions USA',
                  'TRA': 'ProTransport'
                };
                return companyNames[selectedCompany] || selectedCompany;
              })()}
            </h2>
          </div>
          
          {/* Right side - Unified Filter Panel */}
          <div className="flex flex-wrap items-center gap-3 px-4 py-3 rounded-lg border-2 border-[#00B259] bg-white shadow-sm">
            {/* Costing Method */}
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-[#005596] whitespace-nowrap">Costing</label>
              <Select value={selectedCostingMethod} onValueChange={(value: any) => setSelectedCostingMethod(value)}>
                <SelectTrigger className="w-[100px] h-9 border border-gray-300 focus:border-[#00B259] [&>span]:text-gray-700">
                  <SelectValue placeholder="Costing Method" />
                </SelectTrigger>
                <SelectContent>
                  {costingMethodOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="h-8 w-px bg-gray-300" />
            
            {/* Company */}
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-[#005596]">Company</label>
              <Select value={selectedCompany} onValueChange={setSelectedCompany}>
                <SelectTrigger className="w-[80px] h-9 border border-gray-300 focus:border-[#00B259] [&>span]:text-gray-700">
                  <SelectValue placeholder="Company" />
                </SelectTrigger>
                <SelectContent>
                  {companyOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="h-8 w-px bg-gray-300" />
            
            {/* Year */}
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-[#005596]">Year</label>
              <Select value={selectedYear?.toString() || ''} onValueChange={(value) => setSelectedYear(parseInt(value))}>
                <SelectTrigger className="w-[80px] h-9 border border-gray-300 focus:border-[#00B259] [&>span]:text-gray-700">
                  <SelectValue placeholder="Select Year" />
                </SelectTrigger>
                <SelectContent>
                  {availableYears.map((year) => (
                    <SelectItem key={year} value={year.toString()}>
                      {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="h-8 w-px bg-gray-300" />
            
            {/* Month */}
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-[#005596]">Month</label>
              <Select value={selectedMonth?.toString() || ''} onValueChange={(value) => setSelectedMonth(parseInt(value))}>
                <SelectTrigger className="w-[100px] h-9 border border-gray-300 focus:border-[#00B259] [&>span]:text-gray-700">
                  <SelectValue placeholder="Ending Month" />
                </SelectTrigger>
                <SelectContent>
                  {monthOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value.toString()}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            {/* Action Buttons - Right Aligned */}
            <div className="ml-auto flex items-center gap-2">
              <Button
                variant="ghost"
                onClick={refreshData}
                disabled={isRefreshing || isLoading}
                className="h-9 w-9 p-0 text-[#00B259] hover:bg-[#00B259]/10"
              >
                <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              </Button>
              <Button
                variant="ghost"
                onClick={handleExportInventoryData}
                disabled={isLoading || filteredAndSortedData.length === 0}
                className="h-9 w-9 p-0 text-[#00B259] hover:bg-[#00B259]/10"
              >
                <Download className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <div className="mb-4 p-4 bg-red-50 border-l-4 border-red-500 rounded shadow-md">
            <p className="text-red-700 text-sm font-medium">{error}</p>
          </div>
        )}

        {/* Loading State */}
        {isLoading ? (
          <div className="flex items-center justify-center py-12 bg-white rounded-lg shadow-md">
            <RefreshCw className="h-8 w-8 animate-spin text-[#00B259]" />
            <span className="ml-2 text-[#005596] font-medium">Loading inventory data...</span>
          </div>
        ) : (
          <>
            {/* KPI Cards */}
            {summary && (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <Card className="bg-gradient-to-br from-[#00B259] to-[#00D66B] border-0 text-white shadow-lg">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium text-white">Total Inventory Value</CardTitle>
                    <TrendingUp className="h-4 w-4 text-white/90" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-white">{formatCurrency(getCurrentValue())}</div>
                    <p className="text-xs text-white/90 mt-1">
                      {selectedCostingMethod} Cost Method
                    </p>
                  </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-[#00B259] to-[#00D66B] border-0 text-white shadow-lg">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium text-white">Cost Variance</CardTitle>
                    <TrendingUp className="h-4 w-4 text-white/90" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-white">
                      {summary.costVariance.standardVsAverage.toFixed(1)}%
                    </div>
                    <p className="text-xs text-white/90 mt-1">
                      Standard vs Average
                    </p>
                  </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-[#00B259] to-[#00D66B] border-0 text-white shadow-lg">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium text-white">Unique Items</CardTitle>
                    <Package className="h-4 w-4 text-white/90" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-white">{summary.totalItems.toLocaleString()}</div>
                    <p className="text-xs text-white/90 mt-1">
                      In inventory
                    </p>
                  </CardContent>
                </Card>

                <Card className="bg-gradient-to-br from-[#00B259] to-[#00D66B] border-0 text-white shadow-lg">
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium text-white">Locations</CardTitle>
                    <MapPin className="h-4 w-4 text-white/90" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-white">{summary.totalLocations}</div>
                    <p className="text-xs text-white/90 mt-1">
                      Warehouse locations
                    </p>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
              {/* TTM Inventory by Type - Stacked Area Chart */}
              <Card className="border-l-4 border-[#00B259] shadow-lg bg-white">
                <CardHeader className="border-b bg-gray-50">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-[#005596]">TTM Inventory by Type</CardTitle>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={handleExportInventoryByType}
                      disabled={ttmByTypeData.length === 0}
                      className="h-8 w-8 text-[#005596] hover:text-[#00B259] hover:bg-[#00B259]/10"
                      title="Export to CSV"
                    >
                      <Download className="h-4 w-4" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="pt-6">
                  <ResponsiveContainer width="100%" height={350}>
                    <AreaChart data={ttmByTypeData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis 
                        dataKey="month" 
                        tick={{ fill: '#6b7280', fontSize: 11 }} 
                        angle={-45}
                        textAnchor="end"
                        height={80}
                      />
                      <YAxis 
                        tickFormatter={(value) => `$${(value / 1000000).toFixed(1)}M`} 
                        tick={{ fill: '#6b7280' }} 
                      />
                      <Tooltip 
                        formatter={(value: number) => formatCurrency(value)}
                        contentStyle={{ 
                          backgroundColor: 'white', 
                          border: '1px solid #ccc',
                          borderRadius: '4px'
                        }}
                        labelStyle={{ fontWeight: 'bold' }}
                      />
                      <Legend 
                        wrapperStyle={{ paddingTop: '20px' }}
                        formatter={(value) => value.replace(/_/g, ' ')}
                      />
                      {inventoryTypes.map((type, index) => (
                        <Area
                          key={type}
                          type="monotone"
                          dataKey={type}
                          stackId="1"
                          stroke={inventoryTypeColors[index % inventoryTypeColors.length]}
                          fill={inventoryTypeColors[index % inventoryTypeColors.length]}
                          fillOpacity={0.8}
                          strokeWidth={1}
                          name={type}
                        />
                      ))}
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

            {/* TTM COGS Adjustments */}
            <Card className="border-l-4 border-[#00B259] shadow-lg bg-white">
              <CardHeader className="border-b bg-gray-50">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-[#005596]">TTM COGS Adjustments</CardTitle>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleExportCOGSAdj}
                    disabled={ttmCOGSAdjData.length === 0}
                    className="h-8 w-8 text-[#005596] hover:text-[#00B259] hover:bg-[#00B259]/10"
                    title="Export to CSV"
                  >
                    <Download className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
                <CardContent className="pt-6">
                  <ResponsiveContainer width="100%" height={350}>
                    <BarChart data={ttmCOGSAdjData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis 
                        dataKey="month" 
                        tick={{ fill: '#6b7280', fontSize: 11 }} 
                        angle={-45}
                        textAnchor="end"
                        height={80}
                      />
                      <YAxis 
                        tickFormatter={(value) => `$${(value / 1000).toFixed(0)}K`} 
                        tick={{ fill: '#6b7280' }} 
                      />
                      <Tooltip 
                        formatter={(value: number) => formatCurrency(value)}
                        contentStyle={{ 
                          backgroundColor: 'white', 
                          border: '1px solid #ccc',
                          borderRadius: '4px'
                        }}
                        labelStyle={{ fontWeight: 'bold' }}
                      />
                      <Bar 
                        dataKey="totalCOGSAdj" 
                        fill="#00B259" 
                        name="COGS Adjustments"
                        radius={[8, 8, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            {/* Reports Tabs */}
            <Tabs 
              defaultValue="inventory-details" 
              className="space-y-6"
              onValueChange={(value) => {
                if (value === "expired-lots" && expiredLotsData.length === 0 && !isLoadingExpiredLots) {
                  fetchExpiredLotsData();
                }
              }}
            >
              <TabsList className="inline-flex w-full justify-center gap-2 bg-gray-200 p-1.5 rounded-xl shadow-md border border-gray-300">
                <TabsTrigger 
                  value="inventory-details" 
                  className="flex-1 px-4 py-2.5 text-sm font-medium rounded-lg transition-all duration-200 text-gray-600 hover:text-[#005596] hover:bg-white/60 data-[state=active]:bg-white data-[state=active]:text-[#005596] data-[state=active]:shadow-lg data-[state=active]:border data-[state=active]:border-gray-200"
                >
                  Inventory Details
                </TabsTrigger>
                <TabsTrigger 
                  value="expired-lots" 
                  className="flex-1 px-4 py-2.5 text-sm font-medium rounded-lg transition-all duration-200 text-gray-600 hover:text-[#005596] hover:bg-white/60 data-[state=active]:bg-white data-[state=active]:text-[#005596] data-[state=active]:shadow-lg data-[state=active]:border data-[state=active]:border-gray-200"
                >
                  Expired Lots
                </TabsTrigger>
              </TabsList>

              <TabsContent value="inventory-details" className="space-y-6">
                {/* Detailed Table */}
                <Card className="shadow-lg bg-white border-t-4 border-[#00B259]">
              <CardHeader className="bg-gradient-to-r from-[#00B259] to-[#00D66B]">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <CardTitle className="text-white">
                      Inventory Details
                    </CardTitle>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={handleExportInventoryData}
                      disabled={isLoading || filteredAndSortedData.length === 0}
                      className="h-10 w-10 border-2 border-[#005596] bg-white text-[#005596] hover:bg-[#005596] hover:text-white"
                      title="Export Inventory Data"
                    >
                      <Download className="h-4 w-4" />
                    </Button>
                    <Select 
                      value={selectedRecordLimit.toString()} 
                      onValueChange={(value) => setSelectedRecordLimit(value === 'All' ? 'All' : parseInt(value))}
                    >
                      <SelectTrigger className="h-10 w-24 border-2 border-[#005596] bg-white [&>span]:text-[#005596]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {recordLimitOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value.toString()}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Select value={selectedInventoryType} onValueChange={setSelectedInventoryType}>
                      <SelectTrigger className="w-32 border-2 border-[#005596] bg-white [&>span]:text-[#005596]">
                        <SelectValue placeholder="All Types" />
                      </SelectTrigger>
                      <SelectContent>
                        {inventoryTypeOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    
                    <Select value={selectedProductLine} onValueChange={setSelectedProductLine}>
                      <SelectTrigger className="w-36 border-2 border-[#005596] bg-white [&>span]:text-[#005596]">
                        <SelectValue placeholder="All Product Lines" />
                      </SelectTrigger>
                      <SelectContent>
                        {productLineOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    
                    <Select value={selectedSalesCategory} onValueChange={setSelectedSalesCategory}>
                      <SelectTrigger className="w-36 border-2 border-[#005596] bg-white [&>span]:text-[#005596]">
                        <SelectValue placeholder="All Categories" />
                      </SelectTrigger>
                      <SelectContent>
                        {salesCategoryOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-gray-50">
                        <InventorySortableHeader column="GLAcctInv">GL Account</InventorySortableHeader>
                        <InventorySortableHeader column="Descr">GL Description</InventorySortableHeader>
                        <InventorySortableHeader column="ItemId">Item ID</InventorySortableHeader>
                        <InventorySortableHeader column="ItemDescr">Item Description</InventorySortableHeader>
                        <InventorySortableHeader column="ProductLine">Product Line</InventorySortableHeader>
                        <InventorySortableHeader column="SalesCat">Sales Category</InventorySortableHeader>
                        <InventorySortableHeader column="LocId">Location</InventorySortableHeader>
                        <InventorySortableHeader column="BalanceQty" align="right">Quantity</InventorySortableHeader>
                        <TableHead className="text-right text-[#005596] font-semibold">Value</TableHead>
                        <InventorySortableHeader column="DIO" align="right">DIO</InventorySortableHeader>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(selectedRecordLimit === 'All' 
                        ? filteredAndSortedData 
                        : filteredAndSortedData.slice(0, selectedRecordLimit)
                      ).map((item, idx) => {
                        let value = 0;
                        switch (selectedCostingMethod) {
                          case 'Standard': value = item.TotalValue_Standard; break;
                          case 'Average': value = item.TotalValue_Average; break;
                          case 'Last': value = item.TotalValue_Last; break;
                          case 'Base': value = item.TotalValue_Base; break;
                          case 'Landed': value = item.TotalValue_Landed; break;
                          case 'FIFO': value = item.TotalValue_FIFO; break;
                        }
                        
                        
                        return (
                          <TableRow 
                            key={idx}
                            className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50 hover:bg-green-50'}
                          >
                            <TableCell>{item.GLAcctInv}</TableCell>
                            <TableCell>{item.Descr}</TableCell>
                            <TableCell>{item.ItemId}</TableCell>
                            <TableCell>{item.ItemDescr}</TableCell>
                            <TableCell>{item.ProductLine}</TableCell>
                            <TableCell>{item.SalesCat}</TableCell>
                            <TableCell>{item.LocId}</TableCell>
                            <TableCell className="text-right">{formatNumber(item.BalanceQty)}</TableCell>
                            <TableCell className="text-right">{formatCurrency(value)}</TableCell>
                            <TableCell className="text-right">
                              <TooltipProvider>
                                <UITooltip>
                                  <TooltipTrigger asChild>
                                    <span 
                                      className={`${item.DIO != null ? 'cursor-pointer hover:underline' : 'cursor-help text-gray-400'}`}
                                      onClick={(e) => {
                                        if (item.DIO != null) {
                                          e.stopPropagation();
                                          setSelectedDioItem(item);
                                          setDioDrillDownOpen(true);
                                        }
                                      }}
                                    >
                                      {item.DIO != null ? item.DIO.toFixed(1) : '-'}
                                    </span>
                                  </TooltipTrigger>
                                  <TooltipContent side="left" className="max-w-xs bg-white border shadow-lg p-3">
                                    {item.DIO != null && item.ThreeMonthCOGS ? (
                                      <div className="text-xs space-y-1 text-gray-800">
                                        <div className="font-semibold mb-2 text-gray-900">DIO Calculation (Click for details)</div>
                                        <div>Inventory Value: <span className="font-medium">{formatCurrency(value)}</span></div>
                                        <div>3-Month COGS: <span className="font-medium">{formatCurrency(item.ThreeMonthCOGS)}</span></div>
                                        <div>Annualized COGS: <span className="font-medium">{formatCurrency(item.ThreeMonthCOGS * 4)}</span></div>
                                        <div className="border-t border-gray-200 pt-2 mt-2">
                                          <div className="font-mono text-[10px] text-gray-600">
                                            ({formatCurrency(value)} / {formatCurrency(item.ThreeMonthCOGS * 4)}) × 365
                                          </div>
                                        </div>
                                        <div className="font-semibold text-gray-900">= {item.DIO.toFixed(1)} days</div>
                                      </div>
                                    ) : (
                                      <div className="text-xs text-gray-600">
                                        No sales recorded at this location<br />
                                        in the trailing 3-month period
                                      </div>
                                    )}
                                  </TooltipContent>
                                </UITooltip>
                              </TooltipProvider>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                    <TableFooter>
                      <TableRow className="bg-gray-200">
                        <TableCell colSpan={7} className="font-bold">
                          Total ({filteredAndSortedData.length.toLocaleString()} items)
                        </TableCell>
                        <TableCell className="text-right font-bold">
                          {formatNumber(totalQuantity)}
                        </TableCell>
                        <TableCell className="text-right font-bold">
                          {formatCurrency(totalValue)}
                        </TableCell>
                        <TableCell className="text-right font-bold">-</TableCell>
                      </TableRow>
                    </TableFooter>
                  </Table>
                </div>
                {selectedRecordLimit !== 'All' && filteredAndSortedData.length > selectedRecordLimit && (
                  <p className="text-sm text-gray-600 mt-4 text-center">
                    Showing {selectedRecordLimit} of {filteredAndSortedData.length.toLocaleString()} items
                  </p>
                )}
              </CardContent>
            </Card>
              </TabsContent>

              <TabsContent value="expired-lots" className="space-y-6">
                {/* Expired Lots Report */}
                <Card className="shadow-lg bg-white border-t-4 border-[#00B259]">
                  <CardHeader className="bg-gradient-to-r from-[#00B259] to-[#00D66B]">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <AlertTriangle className="w-6 h-6 text-white" />
                        <CardTitle className="text-white text-lg">Expired Lots Report</CardTitle>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={fetchExpiredLotsData}
                          disabled={isLoadingExpiredLots || !selectedCompany}
                          className="h-10 w-10 border-2 border-[#005596] bg-white text-[#005596] hover:bg-[#005596] hover:text-white"
                          title="Refresh Data"
                        >
                          <RefreshCw className={`h-4 w-4 ${isLoadingExpiredLots ? 'animate-spin' : ''}`} />
                        </Button>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => {
                            toast({ title: "Export", description: "Export functionality coming soon" });
                          }}
                          disabled={expiredLotsData.length === 0}
                          className="h-10 w-10 border-2 border-[#005596] bg-white text-[#005596] hover:bg-[#005596] hover:text-white"
                          title="Export Data"
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="pt-6">
                    {isLoadingExpiredLots ? (
                      <div className="flex items-center justify-center py-12">
                        <div className="text-center">
                          <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-4 text-[#00B259]" />
                          <p className="text-sm text-gray-500">Loading expired lots data...</p>
                        </div>
                      </div>
                    ) : expiredLotsError ? (
                      <div className="flex items-center justify-center py-12">
                        <div className="text-center">
                          <AlertTriangle className="w-8 h-8 mx-auto mb-4 text-[#00B259]" />
                          <p className="text-sm text-red-600 mb-4">{expiredLotsError}</p>
                          <Button onClick={fetchExpiredLotsData} variant="outline" size="sm">
                            <RefreshCw className="w-4 h-4 mr-2" />
                            Try Again
                          </Button>
                        </div>
                      </div>
                    ) : expiredLotsData.length === 0 ? (
                      <div className="flex items-center justify-center py-12">
                        <div className="text-center">
                          <Package className="w-8 h-8 mx-auto mb-4 text-gray-400" />
                          <p className="text-sm text-gray-500">No expired lots found</p>
                          <p className="text-xs text-gray-400 mt-1">Click Refresh to load data</p>
                        </div>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <Table>
                          <TableHeader>
                            <TableRow className="bg-gray-50">
                              <ExpiredLotsSortableHeader column="Company">Company</ExpiredLotsSortableHeader>
                              <ExpiredLotsSortableHeader column="ItemId">Item ID</ExpiredLotsSortableHeader>
                              <ExpiredLotsSortableHeader column="LocId">Location</ExpiredLotsSortableHeader>
                              <ExpiredLotsSortableHeader column="LotNum">Lot Number</ExpiredLotsSortableHeader>
                              <ExpiredLotsSortableHeader column="InitialDate">Initial Date</ExpiredLotsSortableHeader>
                              <ExpiredLotsSortableHeader column="MFGDate">MFG Date</ExpiredLotsSortableHeader>
                              <ExpiredLotsSortableHeader column="ExpDate">Exp Date</ExpiredLotsSortableHeader>
                              <ExpiredLotsSortableHeader column="TotalQuantity" align="right">Quantity</ExpiredLotsSortableHeader>
                              <ExpiredLotsSortableHeader column="TotalCostBalance" align="right">Cost Balance</ExpiredLotsSortableHeader>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {sortedExpiredLotsData.map((item, idx) => (
                              <TableRow key={idx} className="hover:bg-gray-50">
                                <TableCell className="font-medium">{item.Company}</TableCell>
                                <TableCell>{item.ItemId}</TableCell>
                                <TableCell>{item.LocId}</TableCell>
                                <TableCell>{item.LotNum}</TableCell>
                                <TableCell>
                                  {item.InitialDate ? new Date(item.InitialDate).toLocaleDateString() : '-'}
                                </TableCell>
                                <TableCell>
                                  {item.MFGDate ? new Date(item.MFGDate).toLocaleDateString() : '-'}
                                </TableCell>
                                <TableCell className="text-red-600 font-medium">
                                  {new Date(item.ExpDate).toLocaleDateString()}
                                </TableCell>
                                <TableCell className="text-right">
                                  {item.TotalQuantity?.toLocaleString(undefined, { 
                                    minimumFractionDigits: 1, 
                                    maximumFractionDigits: 1 
                                  })}
                                </TableCell>
                                <TableCell className="text-right font-medium">
                                  ${item.TotalCostBalance?.toLocaleString(undefined, { 
                                    minimumFractionDigits: 2, 
                                    maximumFractionDigits: 2 
                                  })}
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                          <TableFooter>
                            <TableRow className="bg-gray-200">
                              <TableCell colSpan={7} className="font-bold">
                                Total ({expiredLotsData.length.toLocaleString()} items)
                              </TableCell>
                              <TableCell className="text-right font-bold">
                                {expiredLotsData.reduce((sum, item) => sum + (item.TotalQuantity || 0), 0)
                                  .toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
                              </TableCell>
                              <TableCell className="text-right font-bold">
                                ${expiredLotsData.reduce((sum, item) => sum + (item.TotalCostBalance || 0), 0)
                                  .toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </TableCell>
                            </TableRow>
                          </TableFooter>
                        </Table>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </>
        )}
      {/* DIO Drill-Down Dialog */}
      <DioDrillDownDialog
        open={dioDrillDownOpen}
        onOpenChange={setDioDrillDownOpen}
        item={selectedDioItem}
        company={selectedCompany}
        year={selectedYear}
        period={selectedMonth}
        costingMethod={selectedCostingMethod}
      />
    </div>
  );
};

export default Inventory;
