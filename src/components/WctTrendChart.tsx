import { Card, CardContent } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ReferenceLine } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";

interface WctTrendDataPoint {
  month: string;
  wct: number;
  working_capital: number;
  annualized_sales: number;
}

interface WctTrendChartProps {
  data: WctTrendDataPoint[];
}

export function WctTrendChart({ data }: WctTrendChartProps) {
  const chartConfig = {
    wct: {
      label: "WCT (Working Capital Turns)",
      color: "#8b5cf6",
    },
  };

  if (!data || data.length === 0) {
    return (
      <Card className="h-[200px] flex flex-col border-l-4 border-[#00B259] shadow-lg">
        <CardContent className="flex-1 flex flex-col justify-center p-6">
          <h3 className="text-lg font-semibold mb-2 text-[#005596]">WCT (Working Capital Turns)</h3>
          <div className="text-muted-foreground">
            No trend data available
          </div>
        </CardContent>
      </Card>
    );
  }

  // Format data for display and calculate WCT from WC/Sales ratio
  const formattedData = data.map(point => ({
    ...point,
    month: point.month.substring(0, 3),
    // Transform WC/Sales ratio (percentage) to WCT (turns)
    // If wc_sales_ratio is 5%, then WCT = 100/5 = 20x turns
    wct: point.wct || (100 / ((point as any).wc_sales_ratio || 5))
  }));

  // Calculate average WCT
  const avgWct = formattedData.reduce((sum, point) => sum + point.wct, 0) / formattedData.length;

  return (
    <Card className="h-[240px] flex flex-col border-l-4 border-[#00B259] shadow-lg">
      <CardContent className="flex-1 flex flex-col p-4">
        <h3 className="text-lg font-semibold mb-2 text-[#005596]">WCT (Working Capital Turns)</h3>
        <ChartContainer config={chartConfig} className="h-[140px] w-full">
          <BarChart data={formattedData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis 
              dataKey="month" 
              tick={{ fontSize: 10 }}
              interval={0}
              tickLine={false}
              axisLine={false}
            />
            <YAxis 
              tick={{ fontSize: 10 }}
              tickLine={false}
              axisLine={false}
            />
            <ChartTooltip 
              content={<ChartTooltipContent />}
              formatter={(value) => [`${Number(value).toFixed(2)}x`, '']}
            />
            <Bar 
              dataKey="wct" 
              fill="#00B259"
              radius={[4, 4, 0, 0]}
            />
            <ReferenceLine 
              y={avgWct} 
              stroke="#eab308" 
              strokeWidth={2}
              label={{ 
                value: `Avg: ${avgWct.toFixed(2)}x`, 
                fill: '#eab308',
                fontSize: 12,
                fontWeight: 600,
                position: 'right'
              }}
            />
            <ReferenceLine 
              y={20} 
              stroke="#ef4444" 
              strokeDasharray="3 3"
              strokeWidth={1.5}
              label={{
                value: `Target: 20x`,
                position: 'right',
                fill: '#ef4444',
                fontSize: 12,
                fontWeight: 600
              }}
            />
          </BarChart>
        </ChartContainer>
        <div className="flex items-center justify-center gap-4 mt-2 text-[10px] text-muted-foreground">
          <div className="flex items-center gap-1">
            <div className="w-3 h-0.5 border-t-2" style={{ borderColor: '#eab308' }}></div>
            <span>Average</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-0.5 border-t-2 border-dashed" style={{ borderColor: '#ef4444' }}></div>
            <span>Target</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
