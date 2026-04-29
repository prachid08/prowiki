import { useEffect, useState, useCallback, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { RefreshCw, Download, ArrowUp, ArrowDown, ArrowUpDown } from "lucide-react";
import { formatCurrency, formatNumber, formatLbs } from "@/utils/formatters";
import {
  loadProductionTonnageData,
  loadTonnageByProductLine,
  loadTonnageByWorkCenter,
  loadTonnageTrends,
  loadTonnageSummary,
  type ProductionTonnageData,
  type TonnageByGroup,
  type TonnageSummary
} from "@/utils/productionDataProcessor";

const Production = () => {
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;

  const [selectedCompany, setSelectedCompany] = useState<string>("PCH");
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [selectedMonth, setSelectedMonth] = useState<number>(currentMonth);
  const [isLoading, setIsLoading] = useState(false);

  // Sorting states
  const [sortColumn, setSortColumn] = useState<keyof ProductionTonnageData | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc' | null>(null);

  // Data states
  const [detailData, setDetailData] = useState<ProductionTonnageData[]>([]);
  const [byProductLine, setByProductLine] = useState<TonnageByGroup[]>([]);
  const [byWorkCenter, setByWorkCenter] = useState<TonnageByGroup[]>([]);
  const [trends, setTrends] = useState<{ month: string; lbs: number; ohAbs: number; laborAbs: number; scrap: number }[]>([]);
  const [summary, setSummary] = useState<TonnageSummary>({
    totalLbs: 0,
    totalScrap: 0,
    ytdLbs: 0,
    ytdScrap: 0,
    totalOrders: 0,
    totalOhAbs: 0,
    totalLaborAbs: 0
  });

  // Sort handler
  const handleSort = (column: keyof ProductionTonnageData) => {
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

  // Sorted data
  const sortedDetailData = useMemo(() => {
    if (!sortColumn || !sortDirection) return detailData;
    
    return [...detailData].sort((a, b) => {
      const aVal = a[sortColumn];
      const bVal = b[sortColumn];
      
      // Handle dates
      if (sortColumn === 'TransDate') {
        const dateA = new Date(aVal as string).getTime();
        const dateB = new Date(bVal as string).getTime();
        return sortDirection === 'asc' ? dateA - dateB : dateB - dateA;
      }
      
      // Handle numbers
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
      }
      
      // Handle strings
      const strA = String(aVal).toLowerCase();
      const strB = String(bVal).toLowerCase();
      return sortDirection === 'asc' 
        ? strA.localeCompare(strB) 
        : strB.localeCompare(strA);
    });
  }, [detailData, sortColumn, sortDirection]);

  // Sortable header component
  const SortableHeader = ({ column, label, align = 'left' }: { 
    column: keyof ProductionTonnageData; 
    label: string; 
    align?: 'left' | 'right' 
  }) => (
    <TableHead 
      className={`text-[#005596] font-semibold cursor-pointer hover:bg-gray-100 select-none ${align === 'right' ? 'text-right' : ''}`}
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

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [detailResponse, productLineResponse, workCenterResponse, trendsResponse, summaryResponse] = 
        await Promise.all([
          loadProductionTonnageData(selectedYear, selectedMonth, selectedCompany),
          loadTonnageByProductLine(selectedYear, selectedMonth, selectedCompany),
          loadTonnageByWorkCenter(selectedYear, selectedMonth, selectedCompany),
          loadTonnageTrends(selectedYear, selectedMonth, selectedCompany),
          loadTonnageSummary(selectedYear, selectedMonth, selectedCompany)
        ]);

      setDetailData(detailResponse);
      setByProductLine(productLineResponse);
      setByWorkCenter(workCenterResponse);
      setTrends(trendsResponse);
      setSummary(summaryResponse);
    } catch (error) {
      console.error("Failed to load production data:", error);
    } finally {
      setIsLoading(false);
    }
  }, [selectedYear, selectedMonth, selectedCompany]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const periodLabel = `${monthNames[selectedMonth - 1]} ${selectedYear}`;

  return (
    <div className="w-full p-4 sm:p-6 lg:p-8 space-y-6">
        
        {/* Header with filters */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-[#005596] pb-4">
          <div>
            <h1 className="text-2xl font-bold text-[#005596]">
              {selectedCompany} Production Tonnage Reports
            </h1>
          </div>
          
          <div className="mt-4 sm:mt-0 flex flex-col sm:flex-row gap-2">
            <div className="flex flex-col space-y-1">
              <label className="text-sm font-medium text-[#005596]">Company</label>
              <Select value={selectedCompany} onValueChange={setSelectedCompany}>
                <SelectTrigger className="w-full sm:w-[100px] border-2 border-[#00B259] [&>span]:text-[#00B259]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PAS">PAS</SelectItem>
                  <SelectItem value="PCH">PCH</SelectItem>
                  <SelectItem value="CHA">CHA</SelectItem>
                  <SelectItem value="CLE">CLE</SelectItem>
                  <SelectItem value="TRA">TRA</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col space-y-1">
              <label className="text-sm font-medium text-[#005596]">Year</label>
              <Select value={selectedYear.toString()} onValueChange={(v) => setSelectedYear(Number(v))}>
                <SelectTrigger className="w-full sm:w-[100px] border-2 border-[#00B259] [&>span]:text-[#00B259]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[2023, 2024, 2025, 2026].map(year => (
                    <SelectItem key={year} value={year.toString()}>{year}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col space-y-1">
              <label className="text-sm font-medium text-[#005596]">Month</label>
              <Select value={selectedMonth.toString()} onValueChange={(v) => setSelectedMonth(Number(v))}>
                <SelectTrigger className="w-full sm:w-[130px] border-2 border-[#00B259] [&>span]:text-[#00B259]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {monthNames.map((name, idx) => (
                    <SelectItem key={idx + 1} value={(idx + 1).toString()}>{name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Current Selection Display */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <div className="flex flex-col space-y-1">
            <h2 className="text-lg font-semibold text-[#005596]">
              {selectedCompany} - {periodLabel}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <Button 
              onClick={() => {
              const headers = ["Date", "Order #", "Assembly", "Description", "Product Line", "Work Center", "Tonnage (Lbs)", "Scrap (Lbs)", "OH Absorbed", "Labor Absorbed"];
                const rows = detailData.map(row => [
                  new Date(row.TransDate).toLocaleDateString(),
                  row.OrderNo,
                  row.AssemblyId,
                  row.ItemDescr,
                  row.ProductLine,
                  row.WorkCenterId,
                  row.Lbs,
                  row.Scrap,
                  row.OhAbs,
                  row.LaborAbs
                ]);
                const csvContent = [headers.join(","), ...rows.map(r => r.map(cell => `"${cell}"`).join(","))].join("\n");
                const blob = new Blob([csvContent], { type: "text/csv" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `production_${selectedCompany}_${selectedYear}_${monthNames[selectedMonth - 1]}.csv`;
                a.click();
                URL.revokeObjectURL(url);
              }}
              disabled={isLoading || detailData.length === 0}
              variant="outline"
              className="h-10 w-10 p-0 border-2 border-[#00B259] text-[#00B259] hover:bg-[#00B259] hover:text-white"
              title="Download period data"
            >
              <Download className="h-4 w-4" />
            </Button>
            <Button 
              onClick={loadData} 
              disabled={isLoading}
              variant="outline"
              className="h-10 w-10 p-0 border-2 border-[#00B259] text-[#00B259] hover:bg-[#00B259] hover:text-white"
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>

        {/* Summary KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
          <Card className="bg-gradient-to-br from-[#00B259] to-[#00D66B] border-0 text-white shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-white">Period Tonnage</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">{formatLbs(summary.totalLbs)}</div>
              <p className="text-xs text-white/90 mt-1">{periodLabel}</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-[#00B259] to-[#00D66B] border-0 text-white shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-white">Period Scrap</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">{formatLbs(summary.totalScrap)}</div>
              <p className="text-xs text-white/90 mt-1">{periodLabel}</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-[#00B259] to-[#00D66B] border-0 text-white shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-white">YTD Tonnage</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">{formatLbs(summary.ytdLbs)}</div>
              <p className="text-xs text-white/90 mt-1">{selectedYear}</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-[#00B259] to-[#00D66B] border-0 text-white shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-white">YTD Scrap</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">{formatLbs(summary.ytdScrap)}</div>
              <p className="text-xs text-white/90 mt-1">{selectedYear}</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-[#00B259] to-[#00D66B] border-0 text-white shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-white">Overhead Absorbed</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">{formatCurrency(detailData.reduce((sum, row) => sum + row.OhAbs, 0))}</div>
              <p className="text-xs text-white/90 mt-1">{periodLabel}</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-[#00B259] to-[#00D66B] border-0 text-white shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-white">Labor Absorbed</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">{formatCurrency(summary.totalLaborAbs)}</div>
              <p className="text-xs text-white/90 mt-1">{periodLabel}</p>
            </CardContent>
          </Card>
        </div>

        {/* Charts Section */}
        <Tabs defaultValue="trends" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3 bg-gradient-to-r from-[#71C2FF]/80 to-[#71C2FF]/60 p-2 rounded-lg shadow-md border border-[#71C2FF]">
            <TabsTrigger 
              value="trends"
              className="data-[state=active]:bg-[#005596] data-[state=active]:text-white data-[state=active]:shadow-lg data-[state=inactive]:text-[#005596] data-[state=inactive]:hover:bg-white/50 transition-all duration-200 font-medium rounded-md"
            >
              Monthly Trends
            </TabsTrigger>
            <TabsTrigger 
              value="product-line" 
              className="data-[state=active]:bg-[#005596] data-[state=active]:text-white data-[state=active]:shadow-lg data-[state=inactive]:text-[#005596] data-[state=inactive]:hover:bg-white/50 transition-all duration-200 font-medium rounded-md"
            >
              By Product Line
            </TabsTrigger>
            <TabsTrigger 
              value="work-center"
              className="data-[state=active]:bg-[#005596] data-[state=active]:text-white data-[state=active]:shadow-lg data-[state=inactive]:text-[#005596] data-[state=inactive]:hover:bg-white/50 transition-all duration-200 font-medium rounded-md"
            >
              By Work Center
            </TabsTrigger>
          </TabsList>

          <TabsContent value="trends">
            {/* Row 1: Production Orders and Tonnage */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="border-l-4 border-[#00B259] shadow-lg bg-white">
                <CardHeader>
                  <CardTitle className="text-[#005596]">Production Orders</CardTitle>
                </CardHeader>
                <CardContent>
                  <ChartContainer
                    config={{
                      orderCount: {
                        label: "Orders",
                        color: "#00B259"
                      }
                    }}
                    className="h-[350px]"
                  >
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={trends} margin={{ top: 10, right: 10, left: 0, bottom: 30 }}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis 
                          dataKey="month" 
                          scale="point" 
                          padding={{ left: 0, right: 0 }} 
                          interval={0}
                          tick={{ fontSize: 11 }}
                          angle={-45}
                          textAnchor="end"
                          height={60}
                        />
                        <YAxis tickFormatter={(val) => formatNumber(val, 0)} />
                        <ChartTooltip 
                          content={<ChartTooltipContent />}
                          formatter={(value: number) => [`${formatNumber(value, 0)} Orders`]}
                        />
                        <Area 
                          type="monotone" 
                          dataKey="orderCount" 
                          fill="#00B259" 
                          stroke="#00994d" 
                          strokeWidth={2}
                          name="Orders"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </ChartContainer>
                </CardContent>
              </Card>

              <Card className="border-l-4 border-[#00B259] shadow-lg bg-white">
                <CardHeader>
                  <CardTitle className="text-[#005596]">Monthly Tonnage</CardTitle>
                </CardHeader>
                <CardContent>
                  <ChartContainer
                    config={{
                      lbs: {
                        label: "Tonnage (Lbs)",
                        color: "#00B259"
                      }
                    }}
                    className="h-[350px]"
                  >
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={trends} margin={{ top: 10, right: 10, left: 0, bottom: 30 }}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis 
                          dataKey="month" 
                          scale="point" 
                          padding={{ left: 0, right: 0 }} 
                          interval={0}
                          tick={{ fontSize: 11 }}
                          angle={-45}
                          textAnchor="end"
                          height={60}
                        />
                        <YAxis tickFormatter={(val) => formatNumber(val, 0)} />
                        <ChartTooltip 
                          content={<ChartTooltipContent />}
                          formatter={(value: number) => [`${formatNumber(value, 0)} Lbs`]}
                        />
                        <Area 
                          type="monotone" 
                          dataKey="lbs" 
                          fill="#00B259" 
                          stroke="#005596" 
                          strokeWidth={2}
                          name="Tonnage (Lbs)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </ChartContainer>
                </CardContent>
              </Card>
            </div>

            {/* Row 2: Absorption and Scrap */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
              <Card className="border-l-4 border-[#00B259] shadow-lg bg-white">
                <CardHeader>
                  <CardTitle className="text-[#005596]">Monthly Absorption</CardTitle>
                </CardHeader>
                <CardContent>
                  <ChartContainer
                    config={{
                      ohAbs: {
                        label: "Overhead Absorbed",
                        color: "#005596"
                      },
                      laborAbs: {
                        label: "Labor Absorbed",
                        color: "#00B259"
                      }
                    }}
                    className="h-[350px]"
                  >
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={trends} margin={{ top: 10, right: 10, left: 0, bottom: 30 }}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis 
                          dataKey="month" 
                          scale="point" 
                          padding={{ left: 0, right: 0 }} 
                          interval={0}
                          tick={{ fontSize: 11 }}
                          angle={-45}
                          textAnchor="end"
                          height={60}
                        />
                        <YAxis tickFormatter={(val) => formatCurrency(val)} />
                        <ChartTooltip 
                          content={<ChartTooltipContent />}
                          formatter={(value: number, name: string) => {
                            const label = name.includes("Overhead") ? "OH Absorbed" : "Labor Absorbed";
                            return [`${formatCurrency(value)} ${label}`];
                          }}
                        />
                        <Area 
                          type="monotone" 
                          dataKey="ohAbs" 
                          stackId="1"
                          fill="#005596" 
                          stroke="#005596" 
                          strokeWidth={2}
                          name="Overhead Absorbed"
                        />
                        <Area 
                          type="monotone" 
                          dataKey="laborAbs" 
                          stackId="1"
                          fill="#00B259" 
                          stroke="#00B259" 
                          strokeWidth={2}
                          name="Labor Absorbed"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </ChartContainer>
                </CardContent>
              </Card>

              <Card className="border-l-4 border-[#00B259] shadow-lg bg-white">
                <CardHeader>
                  <CardTitle className="text-[#005596]">Monthly Scrap</CardTitle>
                </CardHeader>
                <CardContent>
                  <ChartContainer
                    config={{
                      scrap: {
                        label: "Scrap (Lbs)",
                        color: "#00B259"
                      }
                    }}
                    className="h-[350px]"
                  >
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={trends} margin={{ top: 10, right: 10, left: 0, bottom: 30 }}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis 
                          dataKey="month" 
                          scale="point" 
                          padding={{ left: 0, right: 0 }} 
                          interval={0}
                          tick={{ fontSize: 11 }}
                          angle={-45}
                          textAnchor="end"
                          height={60}
                        />
                        <YAxis tickFormatter={(val) => formatNumber(val, 0)} />
                        <ChartTooltip 
                          content={<ChartTooltipContent />}
                          formatter={(value: number) => [`${formatNumber(value, 0)} Lbs`]}
                        />
                        <Area 
                          type="monotone" 
                          dataKey="scrap" 
                          fill="#00B259" 
                          stroke="#00994d" 
                          strokeWidth={2}
                          name="Scrap (Lbs)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </ChartContainer>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="product-line">
            <Card className="border-l-4 border-[#00B259] shadow-lg bg-white">
              <CardHeader>
                <CardTitle className="text-[#005596]">Tonnage by Product Line</CardTitle>
              </CardHeader>
              <CardContent>
                <ChartContainer
                  config={{
                    lbs: {
                      label: "Tonnage (Lbs)",
                      color: "#00B259"
                    }
                  }}
                  className="h-[400px]"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={byProductLine} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" tickFormatter={(val) => formatNumber(val, 0)} />
                      <YAxis dataKey="name" type="category" width={150} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar dataKey="lbs" fill="#00B259" name="Tonnage (Lbs)" />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartContainer>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="work-center">
            <Card className="border-l-4 border-[#00B259] shadow-lg bg-white">
              <CardHeader>
                <CardTitle className="text-[#005596]">Tonnage by Work Center</CardTitle>
              </CardHeader>
              <CardContent>
                <ChartContainer
                  config={{
                    lbs: {
                      label: "Tonnage (Lbs)",
                      color: "#005596"
                    }
                  }}
                  className="h-[400px]"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={byWorkCenter} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" tickFormatter={(val) => formatNumber(val, 0)} />
                      <YAxis dataKey="name" type="category" width={150} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar dataKey="lbs" fill="#005596" name="Tonnage (Lbs)" />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartContainer>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Detailed Data Table */}
        <Card className="border-t-4 border-[#00B259] shadow-lg bg-white">
          <CardHeader className="bg-gradient-to-r from-[#00B259] to-[#00D66B] flex flex-row items-center justify-between">
            <CardTitle className="text-white">Production Detail - {periodLabel}</CardTitle>
            <Button 
              onClick={() => {
                const headers = ["Date", "Order #", "Assembly", "Description", "Product Line", "Work Center", "Tonnage (Lbs)", "Scrap (Lbs)", "OH Absorbed", "Labor Absorbed"];
                const rows = detailData.map(row => [
                  new Date(row.TransDate).toLocaleDateString(),
                  row.OrderNo,
                  row.AssemblyId,
                  row.ItemDescr,
                  row.ProductLine,
                  row.WorkCenterId,
                  row.Lbs,
                  row.Scrap,
                  row.OhAbs,
                  row.LaborAbs
                ]);
                const csvContent = [headers.join(","), ...rows.map(r => r.map(cell => `"${cell}"`).join(","))].join("\n");
                const blob = new Blob([csvContent], { type: "text/csv" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `production_detail_${selectedCompany}_${selectedYear}_${monthNames[selectedMonth - 1]}.csv`;
                a.click();
                URL.revokeObjectURL(url);
              }}
              disabled={isLoading || detailData.length === 0}
              variant="outline"
              className="h-10 w-10 p-0 border-2 border-[#005596] bg-white text-[#005596] hover:bg-[#005596] hover:text-white"
              title="Export Production Detail"
            >
              <Download className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent className="p-0">
            <div className="max-h-[500px] overflow-y-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50">
                    <SortableHeader column="TransDate" label="Date" />
                    <SortableHeader column="OrderNo" label="Order #" />
                    <SortableHeader column="AssemblyId" label="Assembly" />
                    <SortableHeader column="ItemDescr" label="Description" />
                    <SortableHeader column="ProductLine" label="Product Line" />
                    <SortableHeader column="WorkCenterId" label="Work Center" />
                    <SortableHeader column="Lbs" label="Tonnage (Lbs)" align="right" />
                    <SortableHeader column="Scrap" label="Scrap (Lbs)" align="right" />
                    <SortableHeader column="OhAbs" label="OH Absorbed" align="right" />
                    <SortableHeader column="LaborAbs" label="Labor Absorbed" align="right" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedDetailData.map((row, idx) => (
                    <TableRow key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                      <TableCell>{new Date(row.TransDate).toLocaleDateString()}</TableCell>
                      <TableCell>{row.OrderNo}</TableCell>
                      <TableCell>{row.AssemblyId}</TableCell>
                      <TableCell className="max-w-[200px] truncate">{row.ItemDescr}</TableCell>
                      <TableCell>{row.ProductLine}</TableCell>
                      <TableCell>{row.WorkCenterId}</TableCell>
                      <TableCell className="text-right font-medium">{formatNumber(row.Lbs, 0)}</TableCell>
                      <TableCell className="text-right font-medium">{formatNumber(row.Scrap, 0)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(row.OhAbs)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(row.LaborAbs)}</TableCell>
                    </TableRow>
                  ))}
                  {sortedDetailData.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={10} className="text-center text-muted-foreground">
                        {isLoading ? "Loading..." : "No data available"}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
                {detailData.length > 0 && (
                  <TableFooter>
                    <TableRow className="bg-gray-200 font-bold">
                      <TableCell colSpan={6} className="text-[#005596]">
                        Total ({detailData.length.toLocaleString()} records)
                      </TableCell>
                      <TableCell className="text-right text-[#005596]">
                        {formatNumber(detailData.reduce((sum, row) => sum + row.Lbs, 0), 0)}
                      </TableCell>
                      <TableCell className="text-right text-[#005596]">
                        {formatNumber(detailData.reduce((sum, row) => sum + row.Scrap, 0), 0)}
                      </TableCell>
                      <TableCell className="text-right text-[#005596]">
                        {formatCurrency(detailData.reduce((sum, row) => sum + row.OhAbs, 0))}
                      </TableCell>
                      <TableCell className="text-right text-[#005596]">
                        {formatCurrency(detailData.reduce((sum, row) => sum + row.LaborAbs, 0))}
                      </TableCell>
                    </TableRow>
                  </TableFooter>
                )}
              </Table>
            </div>
          </CardContent>
        </Card>

    </div>
  );
};

export default Production;
