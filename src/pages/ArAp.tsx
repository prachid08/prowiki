import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { RefreshCw, Download, FileText } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { ArAgingTable } from "@/components/ArAgingTable";
import { ApAgingTable } from "@/components/ApAgingTable";
import { ArTrendChart } from "@/components/ArTrendChart";
import { ApTrendChart } from "@/components/ApTrendChart";
import { DsoTrendChart } from "@/components/DsoTrendChart";
import { DpoTrendChart } from "@/components/DpoTrendChart";
import { QuickRatioTrendChart } from "@/components/QuickRatioTrendChart";
import { WorkingCapitalTrendChart } from "@/components/WorkingCapitalTrendChart";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  loadArAgingData,
  loadApAgingData,
  loadArTrendData,
  loadApTrendData,
  loadDsoTrendData,
  loadDpoTrendData,
  loadQuickRatioTrendData,
  ArAgingRecord,
  ApAgingRecord
} from "@/utils/financialDataProcessor";

// Helper function to escape CSV fields containing commas, quotes, or newlines
const escapeCSVField = (field: string | number): string => {
  const str = String(field);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

const ArAp = () => {
  const { toast } = useToast();
  
  // Default to current year and month
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;
  
  const [selectedEntity, setSelectedEntity] = useState<string>("PAS");
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [selectedMonth, setSelectedMonth] = useState<number>(currentMonth);
  const [activeView, setActiveView] = useState<'ar' | 'ap'>('ar');

  // Dynamic years list including current year
  const availableYears = [currentYear, currentYear - 1, currentYear - 2].sort((a, b) => b - a);

  const entities = [
    { value: "PAS", label: "PAS" },
    { value: "PCH", label: "PCH" },
    { value: "CHA", label: "CHA" },
    { value: "CLE", label: "CLE" },
    { value: "TRA", label: "TRA" }
  ];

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

  // Query for AR aging data
  const {
    data: arAgingData,
    isLoading: isLoadingArAging,
    error: arAgingError,
    refetch: refetchArAging
  } = useQuery({
    queryKey: ['ar-aging', selectedEntity],
    queryFn: () => loadArAgingData(selectedEntity === 'PAS' ? undefined : selectedEntity),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    enabled: activeView === 'ar'
  });

  // Query for AP aging data
  const {
    data: apAgingData,
    isLoading: isLoadingApAging,
    error: apAgingError,
    refetch: refetchApAging
  } = useQuery({
    queryKey: ['ap-aging', selectedEntity],
    queryFn: () => loadApAgingData(selectedEntity === 'PAS' ? undefined : selectedEntity),
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    enabled: activeView === 'ap'
  });

  // Query for AR trend data
  const {
    data: arTrendData,
    isLoading: isLoadingArTrend
  } = useQuery({
    queryKey: ['ar-trend', selectedYear, selectedMonth, selectedEntity],
    queryFn: () => loadArTrendData(selectedYear, selectedMonth, selectedEntity),
    staleTime: 5 * 60 * 1000,
    enabled: selectedMonth >= 4
  });

  // Query for AP trend data
  const {
    data: apTrendData,
    isLoading: isLoadingApTrend
  } = useQuery({
    queryKey: ['ap-trend', selectedYear, selectedMonth, selectedEntity],
    queryFn: () => loadApTrendData(selectedYear, selectedMonth, selectedEntity),
    staleTime: 5 * 60 * 1000,
    enabled: selectedMonth >= 4
  });

  // Query for DSO trend data
  const {
    data: dsoTrendData,
    isLoading: isLoadingDsoTrend
  } = useQuery({
    queryKey: ['dso-trend', selectedYear, selectedMonth, selectedEntity],
    queryFn: () => loadDsoTrendData(selectedYear, selectedMonth, selectedEntity),
    staleTime: 5 * 60 * 1000,
    enabled: selectedMonth >= 4
  });

  // Query for DPO trend data
  const {
    data: dpoTrendData,
    isLoading: isLoadingDpoTrend
  } = useQuery({
    queryKey: ['dpo-trend', selectedYear, selectedMonth, selectedEntity],
    queryFn: () => loadDpoTrendData(selectedYear, selectedMonth, selectedEntity),
    staleTime: 5 * 60 * 1000,
    enabled: selectedMonth >= 4
  });

  // Query for Quick Ratio trend data
  const {
    data: quickRatioTrendData,
    isLoading: isLoadingQuickRatio
  } = useQuery({
    queryKey: ['quick-ratio-trend', selectedYear, selectedMonth, selectedEntity],
    queryFn: () => loadQuickRatioTrendData(selectedYear, selectedMonth, selectedEntity),
    staleTime: 5 * 60 * 1000,
    enabled: selectedMonth >= 4
  });

  const isLoadingAging = activeView === 'ar' ? isLoadingArAging : isLoadingApAging;
  const isLoading = isLoadingAging || isLoadingArTrend || isLoadingApTrend || 
                    isLoadingDsoTrend || isLoadingDpoTrend || isLoadingQuickRatio;

  // Calculate summary metrics from AR aging data
  const arSummaryMetrics = arAgingData ? {
    totalAr: arAgingData.reduce((sum, r) => sum + r.TotalBalance, 0),
    currentAr: arAgingData.reduce((sum, r) => sum + r.CurAmtDue, 0),
    age1: arAgingData.reduce((sum, r) => sum + r.BalAge1, 0),
    age2: arAgingData.reduce((sum, r) => sum + r.BalAge2, 0),
    age3: arAgingData.reduce((sum, r) => sum + r.BalAge3, 0),
    age4: arAgingData.reduce((sum, r) => sum + r.BalAge4, 0),
    creditHoldCount: arAgingData.filter(r => r.CreditHold).length
  } : null;

  // Calculate summary metrics from AP aging data
  const apSummaryMetrics = apAgingData ? {
    totalAp: apAgingData.reduce((sum, r) => sum + r.TotalBalance, 0),
    currentAp: apAgingData.reduce((sum, r) => sum + r.CurAmtDue, 0),
    age1: apAgingData.reduce((sum, r) => sum + r.BalAge1, 0),
    age2: apAgingData.reduce((sum, r) => sum + r.BalAge2, 0),
    age3: apAgingData.reduce((sum, r) => sum + r.BalAge3, 0),
    age4: apAgingData.reduce((sum, r) => sum + r.BalAge4, 0),
    vendorCount: apAgingData.length
  } : null;

  const formatCurrencyK = (value: number) => {
    const absValue = Math.abs(value);
    const isNegative = value < 0;
    
    if (absValue > 999.99) {
      const inK = absValue / 1000;
      const formatted = inK.toLocaleString('en-US', {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1
      });
      return isNegative ? `($${formatted}K)` : `$${formatted}K`;
    }
    
    const formatted = absValue.toLocaleString('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    });
    return isNegative ? `($${formatted})` : `$${formatted}`;
  };

  const handleRefresh = async () => {
    try {
      if (activeView === 'ar') {
        await refetchArAging();
      } else {
        await refetchApAging();
      }
      toast({
        title: "Data Refreshed",
        description: `${activeView === 'ar' ? 'AR' : 'AP'} data has been updated successfully`,
      });
    } catch (error) {
      toast({
        title: "Error Refreshing Data",
        description: `Failed to refresh ${activeView === 'ar' ? 'AR' : 'AP'} data. Please try again.`,
        variant: "destructive"
      });
    }
  };

  const handleExportArAging = (format: 'csv' | 'pdf') => {
    if (!arAgingData || arAgingData.length === 0) return;

    const headers = [
      "ID", "Customer", "Sales Rep", "Limit", "Terms", "Hold",
      "Current", "1-30", "31-60", "61-90", "90+", "Total"
    ];
    
    const rows = arAgingData.map(row => [
      row.CustId,
      row.CustName,
      row.SalesRepName || "",
      row.CreditLimit.toFixed(2),
      row.TermsCode || "",
      row.CreditHold ? "Yes" : "No",
      row.CurAmtDue.toFixed(2),
      row.BalAge1.toFixed(2),
      row.BalAge2.toFixed(2),
      row.BalAge3.toFixed(2),
      row.BalAge4.toFixed(2),
      row.TotalBalance.toFixed(2)
    ]);

    if (format === 'csv') {
      const csvContent = [
        headers.map(h => escapeCSVField(h)).join(","),
        ...rows.map(row => row.map(cell => escapeCSVField(cell)).join(","))
      ].join("\n");

      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `AR_Aging_${selectedEntity}_${new Date().toISOString().split('T')[0]}.csv`;
      link.click();
      
      toast({
        title: "Export Complete",
        description: "AR Aging data exported to CSV",
      });
    } else if (format === 'pdf') {
      import('jspdf').then(({ default: jsPDF }) => {
        import('jspdf-autotable').then(() => {
          const doc = new jsPDF({ orientation: 'landscape' });
          
          doc.setFontSize(16);
          doc.text(`AR Aging Report - ${selectedEntity}`, 14, 15);
          doc.setFontSize(10);
          doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 22);

          (doc as any).autoTable({
            head: [headers],
            body: rows,
            startY: 28,
            styles: { fontSize: 8 },
            headStyles: { fillColor: [0, 178, 89] }
          });

          doc.save(`AR_Aging_${selectedEntity}_${new Date().toISOString().split('T')[0]}.pdf`);
          
          toast({
            title: "Export Complete",
            description: "AR Aging data exported to PDF",
          });
        });
      });
    }
  };

  const handleExportApAging = (format: 'csv' | 'pdf') => {
    if (!apAgingData || apAgingData.length === 0) return;

    const headers = [
      "ID", "Vendor", "Terms", "Current", "1-30", "31-60", "61-90", "90+", "Total"
    ];
    
    const rows = apAgingData.map(row => [
      row.VendorID,
      row.VendorName,
      row.TermsCode || "",
      row.CurAmtDue.toFixed(2),
      row.BalAge1.toFixed(2),
      row.BalAge2.toFixed(2),
      row.BalAge3.toFixed(2),
      row.BalAge4.toFixed(2),
      row.TotalBalance.toFixed(2)
    ]);

    if (format === 'csv') {
      const csvContent = [
        headers.map(h => escapeCSVField(h)).join(","),
        ...rows.map(row => row.map(cell => escapeCSVField(cell)).join(","))
      ].join("\n");

      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `AP_Aging_${selectedEntity}_${new Date().toISOString().split('T')[0]}.csv`;
      link.click();
      
      toast({
        title: "Export Complete",
        description: "AP Aging data exported to CSV",
      });
    } else if (format === 'pdf') {
      import('jspdf').then(({ default: jsPDF }) => {
        import('jspdf-autotable').then(() => {
          const doc = new jsPDF({ orientation: 'landscape' });
          
          doc.setFontSize(16);
          doc.text(`AP Aging Report - ${selectedEntity}`, 14, 15);
          doc.setFontSize(10);
          doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 22);

          (doc as any).autoTable({
            head: [headers],
            body: rows,
            startY: 28,
            styles: { fontSize: 8 },
            headStyles: { fillColor: [0, 178, 89] }
          });

          doc.save(`AP_Aging_${selectedEntity}_${new Date().toISOString().split('T')[0]}.pdf`);
          
          toast({
            title: "Export Complete",
            description: "AP Aging data exported to PDF",
          });
        });
      });
    }
  };

  // Get current summary metrics and aging data based on active view
  const summaryMetrics = activeView === 'ar' ? arSummaryMetrics : apSummaryMetrics;
  const agingData = activeView === 'ar' ? arAgingData : apAgingData;
  const agingError = activeView === 'ar' ? arAgingError : apAgingError;

  // Entity full names for subtitle
  const entityFullNames: Record<string, string> = {
    'PAS': 'ProActive Solutions USA',
    'CHA': 'ProChaska',
    'PCH': 'ProChemicals',
    'CLE': 'ProCleaning Solutions USA',
    'TRA': 'ProTransport'
  };

  const handleExport = (format: 'csv' | 'pdf') => {
    if (activeView === 'ar') {
      handleExportArAging(format);
    } else {
      handleExportApAging(format);
    }
  };

  return (
    <div className="w-full p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col space-y-4 sm:flex-row sm:items-start sm:justify-between sm:space-y-0 border-b-2 border-[#005596] pb-4 sticky top-0 z-40 bg-white -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 -mt-4 sm:-mt-6 lg:-mt-8 pt-4 sm:pt-6 lg:pt-8">
          <div>
            <h1 className="text-3xl font-bold text-[#005596]">
              {activeView === 'ar' ? 'Accounts Receivable' : 'Accounts Payable'}
            </h1>
            <h2 className="text-lg font-normal text-gray-700 mt-1">
              {entityFullNames[selectedEntity] || selectedEntity}
            </h2>
          </div>
          
          {/* Unified Filter Panel */}
          <div className="flex flex-wrap items-center gap-3 px-4 py-3 rounded-lg border-2 border-[#00B259] bg-white shadow-sm">
            {/* AR/AP Toggle */}
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-[#005596]">View</label>
              <div className="inline-flex rounded-lg bg-gray-100 p-1 border border-gray-300">
                <button
                  className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                    activeView === 'ar' 
                      ? 'bg-[#00B259] text-white shadow-sm' 
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                  onClick={() => setActiveView('ar')}
                >
                  AR
                </button>
                <button
                  className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                    activeView === 'ap' 
                      ? 'bg-[#00B259] text-white shadow-sm' 
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                  onClick={() => setActiveView('ap')}
                >
                  AP
                </button>
              </div>
            </div>
            
            {/* Divider */}
            <div className="h-8 w-px bg-gray-300" />
            
            {/* Entity */}
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-[#005596]">Entity</label>
              <Select value={selectedEntity} onValueChange={setSelectedEntity}>
                <SelectTrigger className="w-[70px] h-9 border border-gray-300 focus:border-[#00B259] [&>span]:text-gray-700">
                  <SelectValue placeholder="Select Entity" />
                </SelectTrigger>
                <SelectContent className="bg-white">
                  {entities.map((entity) => (
                    <SelectItem key={entity.value} value={entity.value}>
                      {entity.label}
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
                  {availableYears.map((year) => (
                    <SelectItem key={year} value={year.toString()}>
                      {year}
                    </SelectItem>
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
                  {months.map((month) => (
                    <SelectItem key={month.value} value={month.value.toString()}>
                      {month.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            {/* Action buttons */}
            <div className="ml-auto flex items-center gap-2">
              <Button
                variant="ghost"
                onClick={handleRefresh}
                disabled={isLoading}
                className="h-9 w-9 p-0 text-[#00B259] hover:bg-[#00B259]/10"
              >
                <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="h-9 w-9 p-0 text-[#00B259] hover:bg-[#00B259]/10">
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

        {/* Summary Cards */}
        <div className={`grid gap-4 ${activeView === 'ar' ? 'grid-cols-2 md:grid-cols-4 lg:grid-cols-7' : 'grid-cols-2 md:grid-cols-3 lg:grid-cols-6'}`}>
          <Card className="border-0 text-white shadow-lg bg-gradient-to-br from-[#00B259] to-[#00D66B]">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-white">
                {activeView === 'ar' ? 'Total AR' : 'Total AP'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoadingAging ? (
                <Skeleton className="h-8 w-24 bg-white/20" />
              ) : (
                <>
                  <div className="text-2xl font-bold text-white">
                    {activeView === 'ar' 
                      ? formatCurrencyK(arSummaryMetrics?.totalAr || 0)
                      : formatCurrencyK(apSummaryMetrics?.totalAp || 0)
                    }
                  </div>
                  <p className="text-xs text-white/90 mt-1">
                    {activeView === 'ar' ? 'All customers' : 'All vendors'}
                  </p>
                </>
              )}
            </CardContent>
          </Card>

          <Card className="border-0 text-white shadow-lg bg-gradient-to-br from-[#00B259] to-[#00D66B]">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-white">Current</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoadingAging ? (
                <Skeleton className="h-8 w-24 bg-white/20" />
              ) : (
                <>
                  <div className="text-2xl font-bold text-white">
                    {activeView === 'ar' 
                      ? formatCurrencyK(arSummaryMetrics?.currentAr || 0)
                      : formatCurrencyK(apSummaryMetrics?.currentAp || 0)
                    }
                  </div>
                  <p className="text-xs text-white/90 mt-1">Not yet due</p>
                </>
              )}
            </CardContent>
          </Card>

          <Card className="border-0 text-white shadow-lg bg-gradient-to-br from-[#00B259] to-[#00D66B]">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-white">1-30 Days</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoadingAging ? (
                <Skeleton className="h-8 w-24 bg-white/20" />
              ) : (
                <>
                  <div className="text-2xl font-bold text-white">
                    {formatCurrencyK(summaryMetrics?.age1 || 0)}
                  </div>
                  <p className="text-xs text-white/90 mt-1">Past due</p>
                </>
              )}
            </CardContent>
          </Card>

          <Card className="border-0 text-white shadow-lg bg-gradient-to-br from-[#00B259] to-[#00D66B]">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-white">31-60 Days</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoadingAging ? (
                <Skeleton className="h-8 w-24 bg-white/20" />
              ) : (
                <>
                  <div className="text-2xl font-bold text-white">
                    {formatCurrencyK(summaryMetrics?.age2 || 0)}
                  </div>
                  <p className="text-xs text-white/90 mt-1">Past due</p>
                </>
              )}
            </CardContent>
          </Card>

          <Card className="border-0 text-white shadow-lg bg-gradient-to-br from-[#00B259] to-[#00D66B]">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-white">61-90 Days</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoadingAging ? (
                <Skeleton className="h-8 w-24 bg-white/20" />
              ) : (
                <>
                  <div className="text-2xl font-bold text-white">
                    {formatCurrencyK(summaryMetrics?.age3 || 0)}
                  </div>
                  <p className="text-xs text-white/90 mt-1">Past due</p>
                </>
              )}
            </CardContent>
          </Card>

          <Card className="border-0 text-white shadow-lg bg-gradient-to-br from-[#00B259] to-[#00D66B]">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-white">90+ Days</CardTitle>
            </CardHeader>
            <CardContent>
              {isLoadingAging ? (
                <Skeleton className="h-8 w-24 bg-white/20" />
              ) : (
                <>
                  <div className="text-2xl font-bold text-white">
                    {formatCurrencyK(summaryMetrics?.age4 || 0)}
                  </div>
                  <p className="text-xs text-white/90 mt-1">Past due</p>
                </>
              )}
            </CardContent>
          </Card>

          {/* Credit Holds card - only show for AR */}
          {activeView === 'ar' && (
            <Card className="bg-gradient-to-br from-[#00B259] to-[#00D66B] border-0 text-white shadow-lg">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-white">Credit Holds</CardTitle>
              </CardHeader>
              <CardContent>
                {isLoadingAging ? (
                  <Skeleton className="h-8 w-24 bg-white/20" />
                ) : (
                  <>
                    <div className="text-2xl font-bold text-white">{arSummaryMetrics?.creditHoldCount || 0}</div>
                    <p className="text-xs text-white/90 mt-1">Customers on hold</p>
                  </>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* AR/AP Aging Table - Conditional Rendering */}
        {activeView === 'ar' ? (
          <Card className="border-t-4 border-[#00B259] shadow-lg bg-white">
            <CardHeader className="bg-gradient-to-r from-[#00B259] to-[#00D66B] flex flex-row items-center justify-between">
              <CardTitle className="text-white">AR Aging</CardTitle>
              {arAgingData && arAgingData.length > 0 && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" className="h-10 w-10 p-0 border-2 border-white bg-white/10 text-white hover:bg-white hover:text-[#00B259]">
                      <Download className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => handleExportArAging('csv')}>
                      <FileText className="w-4 h-4 mr-2" />
                      Export to CSV
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleExportArAging('pdf')}>
                      <FileText className="w-4 h-4 mr-2" />
                      Export to PDF
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </CardHeader>
            <CardContent>
              {isLoadingArAging ? (
                <Skeleton className="h-64 w-full" />
              ) : arAgingError ? (
                <p className="text-destructive text-center py-8">Failed to load AR aging data</p>
              ) : arAgingData && arAgingData.length > 0 ? (
                <ArAgingTable data={arAgingData} company={selectedEntity} />
              ) : (
                <p className="text-muted-foreground text-center py-8">No AR aging data available</p>
              )}
            </CardContent>
          </Card>
        ) : (
          <Card className="border-t-4 border-[#00B259] shadow-lg bg-white">
            <CardHeader className="bg-gradient-to-r from-[#00B259] to-[#00D66B] flex flex-row items-center justify-between">
              <CardTitle className="text-white">AP Aging</CardTitle>
              {apAgingData && apAgingData.length > 0 && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" className="h-10 w-10 p-0 border-2 border-white bg-white/10 text-white hover:bg-white hover:text-[#00B259]">
                      <Download className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => handleExportApAging('csv')}>
                      <FileText className="w-4 h-4 mr-2" />
                      Export to CSV
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleExportApAging('pdf')}>
                      <FileText className="w-4 h-4 mr-2" />
                      Export to PDF
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </CardHeader>
            <CardContent>
              {isLoadingApAging ? (
                <Skeleton className="h-64 w-full" />
              ) : apAgingError ? (
                <p className="text-destructive text-center py-8">Failed to load AP aging data</p>
              ) : apAgingData && apAgingData.length > 0 ? (
                <ApAgingTable data={apAgingData} company={selectedEntity} />
              ) : (
                <p className="text-muted-foreground text-center py-8">No AP aging data available</p>
              )}
            </CardContent>
          </Card>
        )}

        {/* Trend Charts - Row 1 */}
        <div className="grid gap-6 md:grid-cols-3">
          {isLoadingArTrend ? (
            <Card><CardContent className="p-6"><Skeleton className="h-48 w-full" /></CardContent></Card>
          ) : arTrendData ? (
            <ArTrendChart data={arTrendData} />
          ) : null}
          
          {isLoadingDsoTrend ? (
            <Card><CardContent className="p-6"><Skeleton className="h-48 w-full" /></CardContent></Card>
          ) : dsoTrendData ? (
            <DsoTrendChart data={dsoTrendData} />
          ) : null}
          
          {isLoadingQuickRatio ? (
            <Card><CardContent className="p-6"><Skeleton className="h-48 w-full" /></CardContent></Card>
          ) : quickRatioTrendData ? (
            <QuickRatioTrendChart data={quickRatioTrendData} />
          ) : null}
        </div>

        {/* Trend Charts - Row 2 */}
        <div className="grid gap-6 md:grid-cols-3">
          {isLoadingApTrend ? (
            <Card><CardContent className="p-6"><Skeleton className="h-48 w-full" /></CardContent></Card>
          ) : apTrendData ? (
            <ApTrendChart data={apTrendData} />
          ) : null}
          
          {isLoadingDpoTrend ? (
            <Card><CardContent className="p-6"><Skeleton className="h-48 w-full" /></CardContent></Card>
          ) : dpoTrendData ? (
            <DpoTrendChart data={dpoTrendData} />
          ) : null}
          
          <Card className="flex items-center justify-center">
            <CardContent className="p-6 text-center">
              <p className="text-muted-foreground">Additional metrics coming soon</p>
            </CardContent>
          </Card>
        </div>
    </div>
  );
};

export default ArAp;
