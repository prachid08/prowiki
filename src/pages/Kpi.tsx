import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { DsoTrendChart } from "@/components/DsoTrendChart";
import { DioTrendChart } from "@/components/DioTrendChart";
import { DpoTrendChart } from "@/components/DpoTrendChart";
import { ArTrendChart } from "@/components/ArTrendChart";
import { ApTrendChart } from "@/components/ApTrendChart";
import { InventoryTrendChart } from "@/components/InventoryTrendChart";
import { GrossMarginTrendChart } from "@/components/GrossMarginTrendChart";
import { WctTrendChart } from "@/components/WctTrendChart";
import { WorkingCapitalTrendChart } from "@/components/WorkingCapitalTrendChart";
import { OperatingLeverageChart } from "@/components/OperatingLeverageChart";
import { QuickRatioTrendChart } from "@/components/QuickRatioTrendChart";
import { RoeTrendChart } from "@/components/RoeTrendChart";
import { loadKpiDashboard } from "@/utils/financialDataProcessor";
import { useQuery } from "@tanstack/react-query";
import { 
  processDsoData, 
  processDioData,
  processDpoData,
  processWcSalesData,
  processRoeData
} from "@/utils/kpiDataProcessor";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";

const Kpi = () => {
  const { toast } = useToast();
  const [selectedEntity, setSelectedEntity] = useState<string>("PAS");
  const [selectedYear, setSelectedYear] = useState<number>(2025);
  const [selectedMonth, setSelectedMonth] = useState<number>(10);
  
  const availableYears = [2023, 2024, 2025];

  const entities = [
    { value: "PAS", label: "PAS" },
    { value: "PCH", label: "PCH" },
    { value: "CHA", label: "CHA" },
    { value: "CLE", label: "CLE" },
    { value: "TRA", label: "TRA" }
  ];

  const months = [
    { value: 1, label: "January" },
    { value: 2, label: "February" },
    { value: 3, label: "March" },
    { value: 4, label: "April" },
    { value: 5, label: "May" },
    { value: 6, label: "June" },
    { value: 7, label: "July" },
    { value: 8, label: "August" },
    { value: 9, label: "September" },
    { value: 10, label: "October" },
    { value: 11, label: "November" },
    { value: 12, label: "December" }
  ];

  // Use React Query for efficient data fetching with caching
  const {
    data: kpiData,
    isLoading,
    error,
    refetch
  } = useQuery({
    queryKey: ['kpi-dashboard', selectedYear, selectedMonth, selectedEntity],
    queryFn: () => loadKpiDashboard(selectedYear, selectedMonth, selectedEntity),
    staleTime: 0, // Force fresh data
    gcTime: 5 * 60 * 1000, // Keep in cache for 5 minutes
    enabled: selectedMonth >= 4, // Only fetch if month is valid
    retry: 2
  });

  // Show validation error for invalid months
  if (selectedMonth < 4) {
    return (
      <div className="w-full p-4 sm:p-6 lg:p-8 space-y-6">
          <div className="flex flex-col space-y-4 sm:flex-row sm:items-center sm:justify-between sm:space-y-0">
            <h1 className="text-3xl font-bold text-[#005596]">Key Performance Indicators</h1>
            <div className="flex flex-col space-y-2 sm:flex-row sm:space-y-0 sm:space-x-2">
              <div className="space-y-1">
                <label className="text-sm font-medium text-[#005596]">Entity</label>
                <Select value={selectedEntity} onValueChange={setSelectedEntity}>
                  <SelectTrigger className="w-[120px] border-2 border-[#00B259] [&>span]:text-[#00B259]">
                    <SelectValue placeholder="Select Entity" />
                  </SelectTrigger>
                  <SelectContent>
                    {[
                      { value: "PAS", label: "PAS" },
                      { value: "PCH", label: "PCH" },
                      { value: "CHA", label: "CHA" },
                      { value: "CLE", label: "CLE" },
                      { value: "TRA", label: "TRA" }
                    ].map((entity) => (
                      <SelectItem key={entity.value} value={entity.value}>
                        {entity.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium text-[#005596]">Year</label>
                <Select value={selectedYear.toString()} onValueChange={(value) => setSelectedYear(parseInt(value))}>
                  <SelectTrigger className="w-[120px] border-2 border-[#00B259] [&>span]:text-[#00B259]">
                    <SelectValue placeholder="Year" />
                  </SelectTrigger>
                  <SelectContent>
                    {[2023, 2024, 2025].map((year) => (
                      <SelectItem key={year} value={year.toString()}>
                        {year}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-sm font-medium text-[#005596]">Month</label>
                <Select value={selectedMonth.toString()} onValueChange={(value) => setSelectedMonth(parseInt(value))}>
                  <SelectTrigger className="w-[120px] border-2 border-[#00B259] [&>span]:text-[#00B259]">
                    <SelectValue placeholder="Month" />
                  </SelectTrigger>
                  <SelectContent>
                    {[
                      { value: 1, label: "January" },
                      { value: 2, label: "February" },
                      { value: 3, label: "March" },
                      { value: 4, label: "April" },
                      { value: 5, label: "May" },
                      { value: 6, label: "June" },
                      { value: 7, label: "July" },
                      { value: 8, label: "August" },
                      { value: 9, label: "September" },
                      { value: 10, label: "October" },
                      { value: 11, label: "November" },
                      { value: 12, label: "December" }
                    ].map((month) => (
                      <SelectItem key={month.value} value={month.value.toString()}>
                        {month.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <Card>
            <CardContent className="flex items-center justify-center py-12">
              <p className="text-destructive">Month must be April or later to calculate KPIs (needs 3 prior months of data)</p>
            </CardContent>
          </Card>
      </div>
    );
  }

  // Handle refresh with toast feedback
  const handleRefresh = async () => {
    try {
      await refetch();
      toast({
        title: "Data Refreshed",
        description: "KPI data has been updated successfully",
      });
    } catch (error) {
      toast({
        title: "Error Refreshing Data",
        description: "Failed to refresh KPI metrics. Please try again.",
        variant: "destructive"
      });
    }
  };

  // Show error state
  if (error) {
    toast({
      title: "Error Loading Data",
      description: "Failed to load KPI metrics. Please try again.",
      variant: "destructive"
    });
  }

  // Process data from aggregated response
  const dsoData = kpiData ? processDsoData(kpiData.dso, selectedEntity) : null;
  const dioData = kpiData ? processDioData(kpiData.dio, selectedEntity) : null;
  const dpoData = kpiData ? processDpoData(kpiData.dpo, selectedEntity) : null;
  const wcSalesData = kpiData ? processWcSalesData(kpiData.wc_sales, selectedEntity) : null;
  const roeData = kpiData ? processRoeData(kpiData.roe, selectedEntity) : null;

  return (
    <div className="w-full p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col space-y-4 sm:flex-row sm:items-center sm:justify-between sm:space-y-0 sticky top-0 z-40 bg-white -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 -mt-4 sm:-mt-6 lg:-mt-8 pt-4 sm:pt-6 lg:pt-8 pb-4 border-b border-gray-200">
          <div>
            <h1 className="text-3xl font-bold text-[#005596]">Key Performance Indicators</h1>
          </div>
          
          {/* Controls */}
          <div className="flex flex-col space-y-2 sm:flex-row sm:items-end sm:space-y-0 sm:space-x-2">
            <div className="flex flex-col space-y-1">
              <Button
                variant="outline"
                onClick={handleRefresh}
                disabled={isLoading}
                className="h-10 w-10 p-0 border-2 border-[#00B259] text-[#00B259] hover:bg-[#00B259] hover:text-white"
              >
                <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
              </Button>
            </div>
            
            <div className="flex flex-col space-y-1">
              <label className="text-sm font-medium text-[#005596]">Entity</label>
              <Select value={selectedEntity} onValueChange={setSelectedEntity}>
                <SelectTrigger className="w-[120px] border-2 border-[#00B259] [&>span]:text-[#00B259]">
                  <SelectValue placeholder="Select Entity" />
                </SelectTrigger>
                <SelectContent>
                  {entities.map((entity) => (
                    <SelectItem key={entity.value} value={entity.value}>
                      {entity.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col space-y-1">
              <label className="text-sm font-medium text-[#005596]">Year</label>
              <Select value={selectedYear.toString()} onValueChange={(value) => setSelectedYear(parseInt(value))}>
                <SelectTrigger className="w-[120px] border-2 border-[#00B259] [&>span]:text-[#00B259]">
                  <SelectValue placeholder="Year" />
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

            <div className="flex flex-col space-y-1">
              <label className="text-sm font-medium text-[#005596]">Month</label>
              <Select value={selectedMonth.toString()} onValueChange={(value) => setSelectedMonth(parseInt(value))}>
                <SelectTrigger className="w-[120px] border-2 border-[#00B259] [&>span]:text-[#00B259]">
                  <SelectValue placeholder="Month" />
                </SelectTrigger>
                <SelectContent>
                  {months.map((month) => (
                    <SelectItem key={month.value} value={month.value.toString()}>
                      {month.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

      {/* KPI Metrics */}
      {isLoading ? (
        <div className="space-y-6">
          <div className="grid gap-6 md:grid-cols-3">
            {[...Array(3)].map((_, i) => (
              <Card key={i}>
                <CardContent className="p-6">
                  <Skeleton className="h-48 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {[...Array(3)].map((_, i) => (
              <Card key={i}>
                <CardContent className="p-6">
                  <Skeleton className="h-48 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      ) : error ? (
        <Card>
          <CardContent className="flex items-center justify-center py-12">
            <p className="text-destructive">Failed to load KPI data. Please try again.</p>
          </CardContent>
        </Card>
      ) : kpiData && (dsoData || dioData || dpoData || wcSalesData || roeData) ? (
        <div className="space-y-6">
          {/* DSO Metrics Row */}
          {dsoData && (
            <div className="grid gap-6 md:grid-cols-3">
              <DsoTrendChart data={kpiData.dso_trend} />
              <ArTrendChart data={kpiData.ar_trend} />
              <QuickRatioTrendChart data={kpiData.quick_ratio_trend} />
            </div>
          )}
          
          {/* DPO Metrics Row */}
          {dpoData && (
            <div className="grid gap-6 md:grid-cols-3">
              <DpoTrendChart data={kpiData.dpo_trend} />
              <ApTrendChart data={kpiData.ap_trend} />
              <RoeTrendChart data={kpiData.roe_trend} />
            </div>
          )}
          
          {/* DIO Metrics Row */}
          {dioData && (
            <div className="grid gap-6 md:grid-cols-3">
              <DioTrendChart data={kpiData.dio_trend} />
              <InventoryTrendChart data={kpiData.inventory_trend} />
              <GrossMarginTrendChart data={kpiData.gross_margin_trend} />
            </div>
          )}
          
          {/* WCT (Working Capital Turns) Metrics Row */}
          <div className="grid gap-6 md:grid-cols-3">
            {wcSalesData && <WctTrendChart data={kpiData.wc_sales_trend} />}
            {kpiData.working_capital_trend && kpiData.working_capital_trend.length > 0 && (
              <WorkingCapitalTrendChart data={kpiData.working_capital_trend} />
            )}
            {kpiData.operating_leverage_trend && kpiData.operating_leverage_trend.length > 0 && (
              <OperatingLeverageChart data={kpiData.operating_leverage_trend} />
            )}
          </div>
        </div>
      ) : (
        <Card>
          <CardContent className="flex items-center justify-center py-12">
            <p className="text-muted-foreground">No data available for selected filters</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default Kpi;