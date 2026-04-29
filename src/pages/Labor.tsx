import { useEffect, useState, useCallback, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { RefreshCw, Download, DollarSign, Building2, Heart, Clock, Banknote, AlertCircle, FileText, ArrowUp, ArrowDown, ArrowUpDown } from "lucide-react";
import { formatCurrency, formatNumber } from "@/utils/formatters";
import { useToast } from "@/hooks/use-toast";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import {
  loadLaborSummary,
  loadLaborByCostCenter,
  loadAvailablePeriods,
  loadCostCenters,
  loadCheckDatesForPeriod,
  checkPaylocityConfig,
  type LaborSummary,
  type CostCenterData,
  type AvailablePeriod
} from "@/utils/laborDataProcessor";
import { loadSegmentDescriptions } from "@/utils/loadFinancialData";
import { LaborDrillDownDialog } from "@/components/LaborDrillDownDialog";

const Labor = () => {
  const { toast } = useToast();
  
  // Current date defaults
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;
  
  // Filter states - Company dropdown is first
  const [selectedCompany, setSelectedCompany] = useState<string>("CLE");
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [selectedMonth, setSelectedMonth] = useState<number>(currentMonth);
  const [selectedPeriod, setSelectedPeriod] = useState<string>("MTD");
  const [selectedCostCenter, setSelectedCostCenter] = useState<string>("ALL");
  const [selectedCheckDate, setSelectedCheckDate] = useState<string>("ALL");
  const [availableCheckDates, setAvailableCheckDates] = useState<string[]>([]);
  
  // Data states
  const [isLoading, setIsLoading] = useState(false);
  const [summary, setSummary] = useState<LaborSummary | null>(null);
  const [costCenterData, setCostCenterData] = useState<CostCenterData[]>([]); // For table (may be filtered by pay date)
  const [costCenterDataFull, setCostCenterDataFull] = useState<CostCenterData[]>([]); // For KPIs (always full period)
  const [availablePeriods, setAvailablePeriods] = useState<AvailablePeriod[]>([]);
  const [availableCostCenters, setAvailableCostCenters] = useState<string[]>([]);
  const [isConfigured, setIsConfigured] = useState<boolean>(true);
  const [segmentDescriptions, setSegmentDescriptions] = useState<Record<string, string>>({});
  
  // Sorting states
  const [sortColumn, setSortColumn] = useState<keyof CostCenterData | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc' | null>(null);
  
  // Drill-down dialog state
  const [selectedCostCenterForDrill, setSelectedCostCenterForDrill] = useState<CostCenterData | null>(null);
  const [drillDownOpen, setDrillDownOpen] = useState(false);

  // Available companies (only those in Paylocity)
  const availableCompanies = [
    { value: "CLE", label: "CLE" },
    { value: "PAS", label: "PAS" }
  ];

  // Available years (current and 2 previous)
  const availableYears = [currentYear, currentYear - 1, currentYear - 2].sort((a, b) => b - a);

  // Month options (3-char uppercase)
  const months = [
    { value: 1, label: "JAN" },
    { value: 2, label: "FEB" },
    { value: 3, label: "MAR" },
    { value: 4, label: "APR" },
    { value: 5, label: "MAY" },
    { value: 6, label: "JUN" },
    { value: 7, label: "JUL" },
    { value: 8, label: "AUG" },
    { value: 9, label: "SEP" },
    { value: 10, label: "OCT" },
    { value: 11, label: "NOV" },
    { value: 12, label: "DEC" }
  ];

  // Period type options
  const periodOptions = [
    { value: "MTD", label: "MTD" },
    { value: "QTD", label: "QTD" },
    { value: "YTD", label: "YTD" }
  ];

  // Company full names for subtitle display
  const companyFullNames: Record<string, string> = {
    'CLE': 'ProCleaning Solutions USA',
    'PAS': 'ProActive Solutions USA'
  };

  // Check Paylocity configuration on mount
  useEffect(() => {
    checkPaylocityConfig().then(result => {
      setIsConfigured(result.configured);
    });
  }, []);

  // Load available periods when company changes
  useEffect(() => {
    loadAvailablePeriods(selectedCompany)
      .then(periods => {
        setAvailablePeriods(periods);
      })
      .catch(console.error);
  }, [selectedCompany]);

  // Load cost centers when company or year changes
  useEffect(() => {
    loadCostCenters(selectedCompany, selectedYear)
      .then(centers => {
        setAvailableCostCenters(centers);
        // Reset cost center filter if current selection is not in new list
        if (selectedCostCenter !== "ALL" && !centers.includes(selectedCostCenter)) {
          setSelectedCostCenter("ALL");
        }
      })
      .catch(console.error);
  }, [selectedCompany, selectedYear]);

  // Load available check dates when main filters change
  useEffect(() => {
    loadCheckDatesForPeriod(selectedCompany, selectedYear, selectedMonth, selectedPeriod)
      .then(dates => {
        setAvailableCheckDates(dates);
        // Reset check date if current selection not in list
        if (selectedCheckDate !== "ALL" && !dates.includes(selectedCheckDate)) {
          setSelectedCheckDate("ALL");
        }
      })
      .catch(console.error);
  }, [selectedCompany, selectedYear, selectedMonth, selectedPeriod]);

  // Load segment descriptions when company changes (segment type 2 = cost centers)
  useEffect(() => {
    loadSegmentDescriptions(selectedCompany, 2)
      .then(segments => {
        setSegmentDescriptions(segments);
      })
      .catch(err => {
        console.warn('[LABOR] Could not load segment descriptions:', err);
      });
  }, [selectedCompany]);

  // Format check date for display (YYYY-MM-DD -> "Jan 24")
  const formatDisplayDate = (dateStr: string) => {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  // Load data when filters change
  const loadData = useCallback(async () => {
    setIsLoading(true);
    const checkDateParam = selectedCheckDate !== "ALL" ? selectedCheckDate : undefined;
    try {
      // For KPIs: always load full period (no check date filter)
      // For table: apply check date filter if selected
      const needsSeparateFetch = checkDateParam !== undefined;
      
      const [summaryData, ccDataFull, ccDataFiltered] = await Promise.all([
        // KPIs: always full period
        loadLaborSummary(selectedCompany, selectedYear, selectedMonth, selectedPeriod),
        // Cost center data for KPIs (full period, respects cost center filter)
        needsSeparateFetch 
          ? loadLaborByCostCenter(selectedCompany, selectedYear, selectedMonth, selectedPeriod, selectedCostCenter)
          : Promise.resolve([]),
        // Table data (may be filtered by pay date)
        loadLaborByCostCenter(selectedCompany, selectedYear, selectedMonth, selectedPeriod, selectedCostCenter, checkDateParam)
      ]);
      
      setSummary(summaryData);
      setCostCenterDataFull(needsSeparateFetch ? ccDataFull : ccDataFiltered);
      setCostCenterData(ccDataFiltered);
    } catch (error) {
      console.error("Failed to load labor data:", error);
      toast({
        title: "Error",
        description: "Failed to load labor data",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  }, [selectedCompany, selectedYear, selectedMonth, selectedPeriod, selectedCostCenter, selectedCheckDate, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Export handler
  const handleExport = (format: 'csv' | 'pdf') => {
    if (costCenterData.length === 0) return;
    
    const headers = ["Cost Center", "Gross Payroll", "Employer Taxes", "Benefits", "Reg Hours", "Reg Dollars", "OT Hours", "OT Dollars"];
    const rows = costCenterData.map(row => [
      row.cost_center,
      formatCurrency(row.gross),
      formatCurrency(row.er_taxes),
      formatCurrency(row.benefits),
      formatNumber(row.regular_hours, 1),
      formatCurrency(row.regular_dollars),
      formatNumber(row.ot_hours, 1),
      formatCurrency(row.ot_dollars)
    ]);

    const filename = `labor_${selectedCompany}_${selectedYear}_${selectedMonth}_${selectedPeriod}_${selectedCostCenter}`;

    if (format === 'csv') {
      const csvRows = costCenterData.map(row => [
        row.cost_center,
        row.gross,
        row.er_taxes,
        row.benefits,
        row.regular_hours,
        row.regular_dollars,
        row.ot_hours,
        row.ot_dollars
      ]);
      
      const csvContent = [
        headers.join(","),
        ...csvRows.map(r => r.map(cell => `"${cell}"`).join(","))
      ].join("\n");
      
      const blob = new Blob([csvContent], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${filename}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      
      toast({
        title: "Export Complete",
        description: "Labor data exported to CSV"
      });
    } else {
      // PDF Export
      const doc = new jsPDF({ orientation: 'landscape' });
      
      // Title
      doc.setFontSize(16);
      doc.setTextColor(0, 85, 150);
      doc.text(`Labor Cost Report - ${selectedCompany}`, 14, 15);
      
      // Subtitle
      doc.setFontSize(10);
      doc.setTextColor(100, 100, 100);
      doc.text(`${getPeriodLabel()} | Cost Center: ${selectedCostCenter}`, 14, 22);
      
      autoTable(doc, {
        head: [headers],
        body: rows,
        startY: 28,
        theme: 'plain',
        headStyles: {
          fillColor: [0, 85, 150],
          textColor: [255, 255, 255],
          fontStyle: 'bold',
          lineWidth: { bottom: 0.5 }
        },
        bodyStyles: {
          lineWidth: { bottom: 0.1 },
          lineColor: [220, 220, 220]
        },
        alternateRowStyles: {
          fillColor: [248, 248, 248]
        }
      });
      
      doc.save(`${filename}.pdf`);
      
      toast({
        title: "Export Complete",
        description: "Labor data exported to PDF"
      });
    }
  };

  // Calculate display values based on filter - KPIs always use full period data
  const displaySummary = selectedCostCenter === "ALL" && summary
    ? summary
    : costCenterDataFull.length > 0
    ? {
        gross: costCenterDataFull.reduce((sum, row) => sum + row.gross, 0),
        er_taxes: costCenterDataFull.reduce((sum, row) => sum + row.er_taxes, 0),
        benefits: costCenterDataFull.reduce((sum, row) => sum + row.benefits, 0),
        ot_hours: costCenterDataFull.reduce((sum, row) => sum + row.ot_hours, 0),
        ot_dollars: costCenterDataFull.reduce((sum, row) => sum + row.ot_dollars, 0),
        regular_hours: costCenterDataFull.reduce((sum, row) => sum + row.regular_hours, 0),
        regular_dollars: costCenterDataFull.reduce((sum, row) => sum + row.regular_dollars, 0)
      }
    : null;

  // Get period display label
  const getPeriodLabel = () => {
    const monthLabel = months.find(m => m.value === selectedMonth)?.label || '';
    switch (selectedPeriod) {
      case 'MTD':
        return `${monthLabel} ${selectedYear}`;
      case 'QTD':
        const quarter = Math.ceil(selectedMonth / 3);
        return `Q${quarter} ${selectedYear} (through ${monthLabel})`;
      case 'YTD':
        return `YTD ${selectedYear} (through ${monthLabel})`;
      default:
        return `${monthLabel} ${selectedYear}`;
    }
  };

  // Check if we have data for the selected company and period
  const hasDataForPeriod = availablePeriods.some(p => 
    p.year === selectedYear && (p.company === selectedCompany || !p.company)
  );

  // Sort handler
  const handleSort = (column: keyof CostCenterData) => {
    if (sortColumn === column) {
      if (sortDirection === 'asc') {
        setSortDirection('desc');
      } else if (sortDirection === 'desc') {
        setSortColumn(null);
        setSortDirection(null);
      }
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
  };

  // Sorted data with useMemo
  const sortedCostCenterData = useMemo(() => {
    if (!sortColumn || !sortDirection) return costCenterData;
    
    return [...costCenterData].sort((a, b) => {
      const aVal = a[sortColumn];
      const bVal = b[sortColumn];
      
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
      }
      
      const strA = String(aVal).toLowerCase();
      const strB = String(bVal).toLowerCase();
      return sortDirection === 'asc' 
        ? strA.localeCompare(strB) 
        : strB.localeCompare(strA);
    });
  }, [costCenterData, sortColumn, sortDirection]);

  // SortableHeader component
  const SortableHeader = ({ column, label, align = 'left' }: { 
    column: keyof CostCenterData; 
    label: string; 
    align?: 'left' | 'right';
  }) => (
    <TableHead 
      className={`text-[#005596] font-semibold cursor-pointer hover:bg-gray-100 select-none sticky top-0 z-10 bg-gray-50 ${align === 'right' ? 'text-right' : ''}`}
      onClick={() => handleSort(column)}
    >
      <div className={`flex items-center gap-1 ${align === 'right' ? 'justify-end' : ''}`}>
        <span>{label}</span>
        {sortColumn === column ? (
          sortDirection === 'asc' ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />
        ) : (
          <ArrowUpDown className="h-4 w-4 opacity-30" />
        )}
      </div>
    </TableHead>
  );

  return (
    <div className="w-full p-4 sm:p-6 lg:p-8 space-y-6">
        
        {/* Header */}
        <div className="flex flex-col space-y-4 sm:flex-row sm:items-start sm:justify-between sm:space-y-0 border-b-2 border-[#005596] pb-4 sticky top-0 z-40 bg-white -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 -mt-4 sm:-mt-6 lg:-mt-8 pt-4 sm:pt-6 lg:pt-8">
          <div>
            <h1 className="text-3xl font-bold text-[#005596]">
              Labor
            </h1>
            <h2 className="text-lg font-normal text-gray-700 mt-1">
              {companyFullNames[selectedCompany] || selectedCompany}
            </h2>
          </div>
          
          {/* Unified Filter Panel */}
          <div className="flex flex-wrap items-center gap-3 px-4 py-3 rounded-lg border-2 border-[#00B259] bg-white shadow-sm">
            {/* Company */}
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-[#005596]">Company</label>
              <Select value={selectedCompany} onValueChange={setSelectedCompany}>
                <SelectTrigger className="w-[80px] h-9 border border-gray-300 focus:border-[#00B259] [&>span]:text-gray-700">
                  <SelectValue placeholder="Company" />
                </SelectTrigger>
                <SelectContent className="bg-white">
                  {availableCompanies.map(c => (
                    <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            {/* Divider */}
            <div className="h-8 w-px bg-gray-300" />
            
            {/* Cost Center */}
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-[#005596]">Cost Ctr</label>
              <Select value={selectedCostCenter} onValueChange={setSelectedCostCenter}>
                <SelectTrigger className="w-[100px] h-9 border border-gray-300 focus:border-[#00B259] [&>span]:text-gray-700">
                  <SelectValue placeholder="All" />
                </SelectTrigger>
                <SelectContent className="bg-white">
                  <SelectItem value="ALL">ALL</SelectItem>
                  {availableCostCenters.map(cc => (
                    <SelectItem key={cc} value={cc} textValue={cc}>
                      {segmentDescriptions[cc] ? `${cc} - ${segmentDescriptions[cc]}` : cc}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            {/* Divider */}
            <div className="h-8 w-px bg-gray-300" />
            
            {/* Year */}
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-[#005596]">Year</label>
              <Select value={selectedYear.toString()} onValueChange={(value) => setSelectedYear(parseInt(value))}>
                <SelectTrigger className="w-[72px] h-9 border border-gray-300 focus:border-[#00B259] [&>span]:text-gray-700">
                  <SelectValue placeholder="Year" />
                </SelectTrigger>
                <SelectContent className="bg-white">
                  {availableYears.map(year => (
                    <SelectItem key={year} value={year.toString()}>{year}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            {/* Divider */}
            <div className="h-8 w-px bg-gray-300" />
            
            {/* Month */}
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-[#005596]">Month</label>
              <Select value={selectedMonth.toString()} onValueChange={(value) => setSelectedMonth(parseInt(value))}>
                <SelectTrigger className="w-[72px] h-9 border border-gray-300 focus:border-[#00B259] [&>span]:text-gray-700">
                  <SelectValue placeholder="Month" />
                </SelectTrigger>
                <SelectContent className="bg-white">
                  {months.map(month => (
                    <SelectItem key={month.value} value={month.value.toString()}>{month.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            {/* Divider */}
            <div className="h-8 w-px bg-gray-300" />
            
            {/* Period Type (MTD/QTD/YTD) */}
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-[#005596]">View</label>
              <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
                <SelectTrigger className="w-[72px] h-9 border border-gray-300 focus:border-[#00B259] [&>span]:text-gray-700">
                  <SelectValue placeholder="Period" />
                </SelectTrigger>
                <SelectContent className="bg-white">
                  {periodOptions.map(opt => (
                    <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            
            {/* Action buttons - pushed to right */}
            <div className="ml-auto flex items-center gap-2">
              <Button
                variant="ghost"
                onClick={loadData}
                disabled={isLoading}
                className="h-9 w-9 p-0 text-[#00B259] hover:bg-[#00B259]/10"
                title="Refresh data"
              >
                <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button 
                    variant="ghost" 
                    className="h-9 w-9 p-0 text-[#00B259] hover:bg-[#00B259]/10"
                    disabled={isLoading || costCenterData.length === 0}
                  >
                    <Download className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="bg-white">
                  <DropdownMenuItem onClick={() => handleExport('csv')}>
                    <FileText className="mr-2 h-4 w-4" />
                    Export CSV
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleExport('pdf')}>
                    <FileText className="mr-2 h-4 w-4" />
                    Export PDF
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>

        {/* Configuration Warning */}
        {!isConfigured && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5" />
            <div>
              <p className="text-yellow-800 font-medium">
                Paylocity API Not Configured
              </p>
              <p className="text-yellow-700 text-sm mt-1">
                Please set PROD_WEBLINK_ID and PROD_WEBLINK_SECRET environment variables in api/.env
              </p>
            </div>
          </div>
        )}

        {/* No Data State */}
        {!hasDataForPeriod && availablePeriods.length > 0 && !isLoading && (
          <div className="text-center py-12">
            <Building2 className="h-16 w-16 mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-medium text-gray-600 mb-2">No Data for {selectedYear}</h3>
            <p className="text-gray-500 mb-4">
              Payroll data for {selectedYear} has not been synced yet. Data syncs automatically each night.
            </p>
          </div>
        )}

        {/* Empty State - No Data at All */}
        {availablePeriods.length === 0 && !isLoading && isConfigured && (
          <div className="text-center py-12">
            <Building2 className="h-16 w-16 mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-medium text-gray-600 mb-2">No Payroll Data Available</h3>
            <p className="text-gray-500 mb-4">
              Payroll data will be synced automatically each night from Paylocity.
            </p>
          </div>
        )}

        {/* KPI Widget Cards */}
        {displaySummary && (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
            <Card className="bg-gradient-to-br from-[#00B259] to-[#00D66B] border-0 text-white shadow-lg">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-white">Gross Payroll</CardTitle>
                <DollarSign className="h-5 w-5 text-white/80" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-white">
                  {formatCurrency(displaySummary.gross)}
                </div>
                <p className="text-xs text-white/90 mt-1">
                  {getPeriodLabel()}
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-[#00B259] to-[#00D66B] border-0 text-white shadow-lg">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-white">Employer Taxes</CardTitle>
                <Building2 className="h-5 w-5 text-white/80" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-white">
                  {formatCurrency(displaySummary.er_taxes)}
                </div>
                <p className="text-xs text-white/90 mt-1">
                  FUTA, SUTA, ER SS/Medicare
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-[#00B259] to-[#00D66B] border-0 text-white shadow-lg">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-white">Benefits</CardTitle>
                <Heart className="h-5 w-5 text-white/80" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-white">
                  {formatCurrency(displaySummary.benefits)}
                </div>
                <p className="text-xs text-white/90 mt-1">
                  Medical, Dental, Life, etc.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-[#00B259] to-[#00D66B] border-0 text-white shadow-lg">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-white">Reg Hours</CardTitle>
                <Clock className="h-5 w-5 text-white/80" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-white">
                  {formatNumber(displaySummary.regular_hours, 1)}
                </div>
                <p className="text-xs text-white/90 mt-1">
                  Regular hours worked
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-[#00B259] to-[#00D66B] border-0 text-white shadow-lg">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-white">Reg Dollars</CardTitle>
                <Banknote className="h-5 w-5 text-white/80" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-white">
                  {formatCurrency(displaySummary.regular_dollars)}
                </div>
                <p className="text-xs text-white/90 mt-1">
                  Regular pay amount
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-[#00B259] to-[#00D66B] border-0 text-white shadow-lg">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-white">OT Hours</CardTitle>
                <Clock className="h-5 w-5 text-white/80" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-white">
                  {formatNumber(displaySummary.ot_hours, 1)}
                </div>
                <p className="text-xs text-white/90 mt-1">
                  Overtime hours worked
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-[#00B259] to-[#00D66B] border-0 text-white shadow-lg">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-white">OT Dollars</CardTitle>
                <Banknote className="h-5 w-5 text-white/80" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-white">
                  {formatCurrency(displaySummary.ot_dollars)}
                </div>
                <p className="text-xs text-white/90 mt-1">
                  Overtime pay amount
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Payroll Summary Table */}
        {costCenterData.length > 0 && (
          <Card className="border-t-4 border-[#00B259] shadow-lg bg-white">
            <CardHeader className="bg-gradient-to-r from-[#00B259] to-[#00D66B] flex flex-row items-center justify-between py-3">
              <CardTitle className="text-white">Payroll Summary</CardTitle>
              
              {/* Pay Date sub-filter in report header */}
              <div className="flex items-center gap-2">
                <label className="text-sm font-medium text-white">Pay Date</label>
                <Select value={selectedCheckDate} onValueChange={setSelectedCheckDate}>
                  <SelectTrigger className="w-[100px] h-8 bg-white/20 border-white/30 text-white [&>span]:text-white hover:bg-white/30">
                    <SelectValue placeholder="All dates" />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="ALL">ALL</SelectItem>
                    {availableCheckDates.map(date => (
                      <SelectItem key={date} value={date}>
                        {formatDisplayDate(date)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                  <TableHeader>
                    <TableRow className="bg-gray-50">
                      <SortableHeader column="cost_center" label="Cost Center" />
                      <TableHead className="text-[#005596] font-semibold sticky top-0 z-10 bg-gray-50">
                        Description
                      </TableHead>
                      <SortableHeader column="gross" label="Gross Payroll" align="right" />
                      <SortableHeader column="er_taxes" label="ER Taxes" align="right" />
                      <SortableHeader column="benefits" label="Benefits" align="right" />
                      <SortableHeader column="regular_hours" label="Reg Hours" align="right" />
                      <SortableHeader column="regular_dollars" label="Reg Dollars" align="right" />
                      <SortableHeader column="ot_hours" label="OT Hours" align="right" />
                      <SortableHeader column="ot_dollars" label="OT Dollars" align="right" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedCostCenterData.map((row, idx) => (
                      <TableRow 
                        key={idx} 
                        className={`${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'} cursor-pointer hover:bg-blue-50 transition-colors`}
                        onClick={() => {
                          setSelectedCostCenterForDrill(row);
                          setDrillDownOpen(true);
                        }}
                      >
                        <TableCell className="font-medium">{row.cost_center}</TableCell>
                        <TableCell className="text-gray-600">
                          {segmentDescriptions[row.cost_center] || ''}
                        </TableCell>
                        <TableCell className="text-right">{formatCurrency(row.gross)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(row.er_taxes)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(row.benefits)}</TableCell>
                        <TableCell className="text-right">{formatNumber(row.regular_hours, 1)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(row.regular_dollars)}</TableCell>
                        <TableCell className="text-right">{formatNumber(row.ot_hours, 1)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(row.ot_dollars)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                  <TableFooter>
                    <TableRow className="bg-gray-200 font-bold">
                      <TableCell className="text-[#005596]">
                        Total ({costCenterData.length} cost centers)
                      </TableCell>
                      <TableCell></TableCell>
                      <TableCell className="text-right text-[#005596]">
                        {formatCurrency(costCenterData.reduce((sum, row) => sum + row.gross, 0))}
                      </TableCell>
                      <TableCell className="text-right text-[#005596]">
                        {formatCurrency(costCenterData.reduce((sum, row) => sum + row.er_taxes, 0))}
                      </TableCell>
                      <TableCell className="text-right text-[#005596]">
                        {formatCurrency(costCenterData.reduce((sum, row) => sum + row.benefits, 0))}
                      </TableCell>
                      <TableCell className="text-right text-[#005596]">
                        {formatNumber(costCenterData.reduce((sum, row) => sum + row.regular_hours, 0), 1)}
                      </TableCell>
                      <TableCell className="text-right text-[#005596]">
                        {formatCurrency(costCenterData.reduce((sum, row) => sum + row.regular_dollars, 0))}
                      </TableCell>
                      <TableCell className="text-right text-[#005596]">
                        {formatNumber(costCenterData.reduce((sum, row) => sum + row.ot_hours, 0), 1)}
                      </TableCell>
                      <TableCell className="text-right text-[#005596]">
                        {formatCurrency(costCenterData.reduce((sum, row) => sum + row.ot_dollars, 0))}
                      </TableCell>
                    </TableRow>
                  </TableFooter>
                </Table>
            </CardContent>
          </Card>
        )}

        {/* Drill-Down Dialog */}
        <LaborDrillDownDialog
          open={drillDownOpen}
          onOpenChange={setDrillDownOpen}
          costCenter={selectedCostCenterForDrill}
          company={selectedCompany}
          year={selectedYear}
          month={selectedMonth}
          periodType={selectedPeriod}
          checkDate={selectedCheckDate}
          segmentDescription={segmentDescriptions[selectedCostCenterForDrill?.cost_center || '']}
        />
    </div>
  );
};

export default Labor;
