import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { RepPerformance } from "@/utils/salesDataProcessor";
import { formatCurrency, formatPercentage } from "@/utils/formatters";
import { RepCustomerDetailsReport } from "@/components/RepCustomerDetailsReport";
import { PieChart } from "@/components/PieChart";
import { exportPieChartToCSV } from "@/utils/exportUtils";
import { useToast } from "@/hooks/use-toast";

interface SalesRepReportProps {
  data: RepPerformance[];
  currentYear?: number;
  currentPeriod?: number;
  includeIntercompany?: boolean;
  cachedTerritoryData?: any[];
}

export function SalesRepReport({ data, currentYear, currentPeriod, includeIntercompany = false, cachedTerritoryData = [] }: SalesRepReportProps) {
  const { toast } = useToast();
  
  // Debug: Log raw API response first
  console.log('[SALES-REP-DEBUG] Raw API response:', {
    dataLength: data?.length || 0,
    firstItem: data?.[0],
    sampleFields: data?.[0] ? Object.keys(data[0]) : [],
    allData: data
  });

  // Transform and validate data - handle multiple possible field name formats
  const transformedData = data.map((rep: any) => {
    // Handle different possible field names from API
    const repID = rep.repID || rep.RepId || rep.rep_id || rep.Rep1Id || '';
    const repName = rep.repName || rep.Name || rep.rep_name || rep.SalesRepName || '';
    
    const transformed = {
      repID,
      repName,
      totalRevenue: Number(rep.totalRevenue || rep.TotalRevenue || rep.total_revenue || 0) || 0,
      totalOrders: Number(rep.totalOrders || rep.TotalOrders || rep.total_orders || 0) || 0,
      totalCost: Number(rep.totalCost || rep.TotalCost || rep.total_cost || 0) || 0,
      grossMargin: Number(rep.grossMargin || rep.GrossMargin || rep.gross_margin || 0) || 0,
      marginPercentage: Number(rep.marginPercentage || rep.MarginPercentage || rep.margin_percentage || 0) || 0,
      ytdRevenue: Number(rep.ytdRevenue || rep.YtdRevenue || rep.ytd_revenue || 0) || 0,
      ytdOrders: Number(rep.ytdOrders || rep.YtdOrders || rep.ytd_orders || 0) || 0,
      ytdCost: Number(rep.ytdCost || rep.YtdCost || rep.ytd_cost || 0) || 0,
      ytdGrossMargin: Number(rep.ytdGrossMargin || rep.YtdGrossMargin || rep.ytd_gross_margin || 0) || 0,
      ytdMarginPercentage: Number(rep.ytdMarginPercentage || rep.YtdMarginPercentage || rep.ytd_margin_percentage || 0) || 0
    };
    
    console.log('[SALES-REP-DEBUG] Transformed item:', { original: rep, transformed });
    return transformed;
  });

  // Relaxed filtering - only filter out completely invalid entries
  const validData = transformedData.filter(rep => {
    const isValid = rep.repName && rep.repName.trim() !== '' && 
                   rep.repID && rep.repID.trim() !== '' && 
                   typeof rep.totalRevenue === 'number' && 
                   !isNaN(rep.totalRevenue);
    
    if (!isValid) {
      console.log('[SALES-REP-DEBUG] Filtering out invalid rep:', rep);
    }
    
    return isValid;
  });
  
  const allReps = validData
    .sort((a, b) => b.totalRevenue - a.totalRevenue);
  
  // Calculate totals for the footer
  const totalRevenue = validData.reduce((sum, rep) => sum + rep.totalRevenue, 0);
  const totalYtdRevenue = validData.reduce((sum, rep) => sum + rep.ytdRevenue, 0);
  const totalOrders = validData.reduce((sum, rep) => sum + rep.totalOrders, 0);
  const totalMargin = validData.reduce((sum, rep) => sum + rep.grossMargin, 0);
  const averageMarginPercentage = totalRevenue > 0 ? (totalMargin / totalRevenue) * 100 : 0;
  
  // Log comprehensive data for debugging
  console.log('[SALES-REP-DEBUG] Processing results:', { 
    originalCount: data.length, 
    validCount: validData.length,
    filteredOutCount: data.length - validData.length,
    sampleRawData: data.slice(0, 2),
    sampleTransformed: transformedData.slice(0, 2),
    sampleValid: validData.slice(0, 2),
    allValidReps: validData.map(r => ({ name: r.repName, id: r.repID, revenue: r.totalRevenue }))
  });

  // Additional debugging for zero revenue cases
  if (validData.length === 0 && data.length > 0) {
    console.error('[SALES-REP-ERROR] All reps filtered out! Checking why:', {
      firstRep: transformedData[0],
      issues: transformedData.map(rep => ({
        repName: rep.repName,
        repID: rep.repID,
        hasName: !!rep.repName && rep.repName.trim() !== '',
        hasID: !!rep.repID && rep.repID.trim() !== '',
        revenueIsNumber: typeof rep.totalRevenue === 'number',
        revenueNotNaN: !isNaN(rep.totalRevenue)
      }))
    });
  }

  // Prepare pie chart data
  const colors = [
    'hsl(var(--dashboard-primary))',
    'hsl(var(--dashboard-accent))',
    '#3b82f6',
    '#8b5cf6',
    '#ec4899',
    '#f59e0b',
    '#10b981',
    '#6366f1',
    '#14b8a6',
    '#f97316'
  ];

  const topReps = allReps.slice(0, 10);
  const otherReps = allReps.slice(10);
  const otherRevenue = otherReps.reduce((sum, rep) => sum + rep.totalRevenue, 0);

  const pieData = topReps.map((rep, index) => ({
    name: rep.repName,
    value: rep.totalRevenue,
    color: colors[index % colors.length]
  }));

  if (otherReps.length > 0) {
    pieData.push({
      name: 'Others',
      value: otherRevenue,
      color: '#94a3b8'
    });
  }

  // Format period for chart title
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const periodTitle = currentYear && currentPeriod 
    ? `${monthNames[currentPeriod - 1]} ${currentYear} Sales by Rep`
    : 'Sales by Rep';

  // Prepare YTD pie chart data
  const allRepsYtd = [...validData].sort((a, b) => b.ytdRevenue - a.ytdRevenue);
  const topRepsYtd = allRepsYtd.slice(0, 10);
  const otherRepsYtd = allRepsYtd.slice(10);
  const otherYtdRevenue = otherRepsYtd.reduce((sum, rep) => sum + rep.ytdRevenue, 0);

  const pieDataYtd = topRepsYtd.map((rep, index) => ({
    name: rep.repName,
    value: rep.ytdRevenue,
    color: colors[index % colors.length]
  }));

  if (otherRepsYtd.length > 0) {
    pieDataYtd.push({
      name: 'Others',
      value: otherYtdRevenue,
      color: '#94a3b8'
    });
  }

  const ytdTitle = currentYear 
    ? `${currentYear} YTD Sales by Rep`
    : 'YTD Sales by Rep';

  // Prepare Previous Year YTD pie chart data
  const prevYearByRep = new Map<string, { repName: string; prevYtdRevenue: number }>();

  cachedTerritoryData?.forEach((record: any) => {
    const key = record.repID || record.RepId || record.rep_id || '';
    const repName = record.repName || record.Name || record.rep_name || '';
    const prevYtdSales = Number(record.prevYtdSales || record.PrevYtdSales || record.prev_ytd_sales || 0) || 0;
    
    if (key && repName) {
      if (!prevYearByRep.has(key)) {
        prevYearByRep.set(key, {
          repName,
          prevYtdRevenue: 0
        });
      }
      const rep = prevYearByRep.get(key)!;
      rep.prevYtdRevenue += prevYtdSales;
    }
  });

  const prevYearReps = Array.from(prevYearByRep.entries())
    .map(([repID, data]) => ({
      repID,
      repName: data.repName,
      prevYtdRevenue: data.prevYtdRevenue
    }))
    .sort((a, b) => b.prevYtdRevenue - a.prevYtdRevenue);

  const topRepsPrevYear = prevYearReps.slice(0, 10);
  const otherRepsPrevYear = prevYearReps.slice(10);
  const otherPrevYearRevenue = otherRepsPrevYear.reduce((sum, rep) => sum + rep.prevYtdRevenue, 0);

  const pieDataPrevYear = topRepsPrevYear.map((rep, index) => ({
    name: rep.repName,
    value: rep.prevYtdRevenue,
    color: colors[index % colors.length]
  }));

  if (otherRepsPrevYear.length > 0) {
    pieDataPrevYear.push({
      name: 'Others',
      value: otherPrevYearRevenue,
      color: '#94a3b8'
    });
  }

  const prevYear = currentYear ? currentYear - 1 : new Date().getFullYear() - 1;
  const prevYearTitle = `${prevYear} YTD Sales by Rep`;
  const totalPrevYearRevenue = prevYearReps.reduce((sum, rep) => sum + rep.prevYtdRevenue, 0);

  // Export handlers
  const handleExportCurrentPeriod = () => {
    try {
      exportPieChartToCSV(pieData, periodTitle, {
        year: currentYear,
        period: currentPeriod,
        total: totalRevenue
      });
      toast({
        title: "Export Successful",
        description: "Current period data exported to CSV",
      });
    } catch (error) {
      toast({
        title: "Export Failed",
        description: "Failed to export data. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleExportYTD = () => {
    try {
      exportPieChartToCSV(pieDataYtd, ytdTitle, {
        year: currentYear,
        total: totalYtdRevenue
      });
      toast({
        title: "Export Successful",
        description: "YTD data exported to CSV",
      });
    } catch (error) {
      toast({
        title: "Export Failed",
        description: "Failed to export data. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleExportPrevYear = () => {
    try {
      exportPieChartToCSV(pieDataPrevYear, prevYearTitle, {
        year: prevYear,
        total: totalPrevYearRevenue
      });
      toast({
        title: "Export Successful",
        description: "Previous year data exported to CSV",
      });
    } catch (error) {
      toast({
        title: "Export Failed",
        description: "Failed to export data. Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col space-y-2">
        <h2 className="text-2xl font-bold text-[#005596]">Sales Rep Performance</h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <PieChart
          data={pieData}
          title={periodTitle}
          subtitle={`Total: ${formatCurrency(totalRevenue)} across ${validData.length} reps`}
          onDownload={handleExportCurrentPeriod}
        />

        <PieChart
          data={pieDataYtd}
          title={ytdTitle}
          subtitle={`Total: ${formatCurrency(totalYtdRevenue)} across ${validData.length} reps`}
          onDownload={handleExportYTD}
        />

        <PieChart
          data={pieDataPrevYear}
          title={prevYearTitle}
          subtitle={`Total: ${formatCurrency(totalPrevYearRevenue)} across ${prevYearReps.length} reps`}
          onDownload={handleExportPrevYear}
        />
      </div>

      <RepCustomerDetailsReport 
        availableReps={validData}
        currentYear={currentYear}
        currentPeriod={currentPeriod}
        includeIntercompany={includeIntercompany}
        cachedTerritoryData={cachedTerritoryData}
      />
    </div>
  );
}