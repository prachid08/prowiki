import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { CustomerAnalysis } from "@/utils/salesDataProcessor";
import { formatCurrency } from "@/utils/formatters";
import { PieChart } from "./PieChart";

interface CustomerReportProps {
  customerData: CustomerAnalysis[];
  stateData: Array<{ state: string; revenue: number; orders: number; customers: number }>;
  territoryData?: any[];
  currentYear?: number;
  currentPeriod?: number;
}

export function CustomerReport({ customerData, stateData, territoryData = [], currentYear, currentPeriod }: CustomerReportProps) {
  const topCustomers = customerData.slice(0, 10);
  const topStates = stateData.sort((a, b) => b.revenue - a.revenue).slice(0, 10);

  // Colors matching Sales Rep report
  const colors = [
    'hsl(var(--dashboard-primary))',
    'hsl(var(--dashboard-accent))',
    '#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b',
    '#10b981', '#6366f1', '#14b8a6', '#f97316'
  ];
  const othersColor = '#94a3b8';

  // Customer segmentation thresholds (based on rolling 12-month sales)
  const getCustomerSegment = (rolling12MonthSales: number): 'A' | 'B' | 'C' | 'D' => {
    if (rolling12MonthSales >= 200000) return 'A';
    if (rolling12MonthSales >= 60000) return 'B';
    if (rolling12MonthSales >= 5000) return 'C';
    return 'D';
  };

  // Segment colors
  const segmentColors: Record<string, string> = {
    A: '#00B259',  // Green - best customers (>= $200k)
    B: '#005596',  // Blue - strong customers ($60k-$199,999)
    C: '#f59e0b',  // Orange - developing ($5k-$59,999)
    D: '#94a3b8',  // Gray - small/infrequent (< $5k)
  };

  // Aggregate customers by segment - use rolling 12-month for classification, period sales for chart value
  const customerRolling12Map = new Map<string, number>();
  const customerPeriodMap = new Map<string, number>();
  const customerYtdMap = new Map<string, number>();
  const customerPrevYtdMap = new Map<string, number>();

  territoryData.forEach((record: any) => {
    const customer = record.customerName || 'Unknown';
    const rolling12 = record.rolling12MonthSales || 0;
    customerRolling12Map.set(customer, (customerRolling12Map.get(customer) || 0) + rolling12);
    customerPeriodMap.set(customer, (customerPeriodMap.get(customer) || 0) + (record.periodSales || 0));
    customerYtdMap.set(customer, (customerYtdMap.get(customer) || 0) + (record.ytdSales || 0));
    customerPrevYtdMap.set(customer, (customerPrevYtdMap.get(customer) || 0) + (record.prevYtdSales || 0));
  });

  // Create customer segmentation data - aggregate period sales by segment
  const segmentSales: Record<string, number> = { A: 0, B: 0, C: 0, D: 0 };
  const segmentCounts: Record<string, number> = { A: 0, B: 0, C: 0, D: 0 };

  customerRolling12Map.forEach((rolling12, customer) => {
    const segment = getCustomerSegment(rolling12);
    const periodSales = customerPeriodMap.get(customer) || 0;
    segmentSales[segment] += periodSales;
    segmentCounts[segment]++;
  });

  const segmentData = ['A', 'B', 'C', 'D'].map(segment => ({
    name: `${segment} (${segmentCounts[segment]})`,
    value: segmentSales[segment],
    color: segmentColors[segment]
  })).filter(item => item.value > 0 || segmentCounts[item.name[0]] > 0);

  const totalSegmentSales = Object.values(segmentSales).reduce((sum, v) => sum + v, 0);

  // Create YTD segmentation data - aggregate YTD sales by segment
  const ytdSegmentSales: Record<string, number> = { A: 0, B: 0, C: 0, D: 0 };

  customerRolling12Map.forEach((rolling12, customer) => {
    const segment = getCustomerSegment(rolling12);
    const ytdSales = customerYtdMap.get(customer) || 0;
    ytdSegmentSales[segment] += ytdSales;
  });

  const ytdSegmentData = ['A', 'B', 'C', 'D'].map(segment => ({
    name: `${segment} (${segmentCounts[segment]})`,
    value: ytdSegmentSales[segment],
    color: segmentColors[segment]
  })).filter(item => item.value > 0 || segmentCounts[item.name[0]] > 0);

  const totalYtdSegmentSales = Object.values(ytdSegmentSales).reduce((sum, v) => sum + v, 0);

  // Helper function to format customer names (first two words)
  const formatCustomerName = (name: string): string => {
    if (name === 'Others' || name === 'Unknown') return name;
    const words = name.trim().split(/\s+/);
    return words.slice(0, 2).join(' ');
  };

  // Helper function to create pie chart data
  const createPieData = (dataMap: Map<string, number>) => {
    const sorted = Array.from(dataMap.entries())
      .sort((a, b) => b[1] - a[1]);
    
    const top10 = sorted.slice(0, 10);
    const others = sorted.slice(10).reduce((sum, [_, value]) => sum + value, 0);
    
    const pieData = top10.map(([name, value], index) => ({
      name: formatCustomerName(name),
      value,
      color: colors[index % colors.length]
    }));
    
    if (others > 0) {
      pieData.push({
        name: 'Others',
        value: others,
        color: othersColor
      });
    }
    
    return pieData;
  };

  const ytdData = createPieData(customerYtdMap);
  const periodData = createPieData(customerPeriodMap);

  const totalYtd = ytdData.reduce((sum, item) => sum + item.value, 0);
  const totalPeriodSales = periodData.reduce((sum, item) => sum + item.value, 0);

  // Format period label
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const periodLabel = currentPeriod && currentYear 
    ? `${monthNames[currentPeriod - 1]} ${currentYear}`
    : 'Current Period';

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-[#005596]">Customer Segmentation</h2>

      {/* Four Pie Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <PieChart
          data={periodData}
          title={`${periodLabel} Sales by Customer`}
          subtitle={`Total: ${formatCurrency(totalPeriodSales)}`}
          total={totalPeriodSales}
        />
        <PieChart
          data={segmentData}
          title={`${periodLabel} Sales by Segment`}
          subtitle={`Total: ${formatCurrency(totalSegmentSales)}`}
          total={totalSegmentSales}
        />
        <PieChart
          data={ytdData}
          title={`${currentYear || 'YTD'} YTD Sales by Customer`}
          subtitle={`Total: ${formatCurrency(totalYtd)}`}
          total={totalYtd}
        />
        <PieChart
          data={ytdSegmentData}
          title={`${currentYear || 'YTD'} YTD Sales by Segment`}
          subtitle={`Total: ${formatCurrency(totalYtdSegmentSales)}`}
          total={totalYtdSegmentSales}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-[#005596]">Top Customers</CardTitle>
            <CardDescription className="text-[#00B259]">
              Top 10 customers by revenue
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">#</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>State</TableHead>
                  <TableHead className="text-right">Revenue</TableHead>
                  <TableHead className="text-right">Orders</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                 {topCustomers.map((customer, index) => (
                  <TableRow key={customer.CustName}>
                    <TableCell className="font-medium">{index + 1}</TableCell>
                    <TableCell className="font-medium">{customer.CustName}</TableCell>
                     <TableCell>
                       <Badge variant="outline">
                         {customer.state || 'Unknown'}
                       </Badge>
                     </TableCell>
                    <TableCell className="text-right">
                      {formatCurrency(customer.totalRevenue)}
                    </TableCell>
                    <TableCell className="text-right">
                      {customer.totalOrders.toLocaleString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-[#005596]">Sales by State</CardTitle>
            <CardDescription className="text-[#00B259]">
              Geographic revenue distribution
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">#</TableHead>
                  <TableHead>State</TableHead>
                  <TableHead className="text-right">Revenue</TableHead>
                  <TableHead className="text-right">Customers</TableHead>
                  <TableHead className="text-right">Orders</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {topStates.map((state, index) => (
                  <TableRow key={state.state}>
                    <TableCell className="font-medium">{index + 1}</TableCell>
                    <TableCell className="font-medium">{state.state}</TableCell>
                    <TableCell className="text-right">
                      {formatCurrency(state.revenue)}
                    </TableCell>
                    <TableCell className="text-right">
                      {state.customers.toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right">
                      {state.orders.toLocaleString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}