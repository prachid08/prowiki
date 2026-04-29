import { Card, CardContent } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, ReferenceLine } from "recharts";

interface WcTrendDataPoint {
  month: string;
  working_capital: number;
}

interface WorkingCapitalTrendChartProps {
  data: WcTrendDataPoint[];
}

export function WorkingCapitalTrendChart({ data }: WorkingCapitalTrendChartProps) {
  const chartConfig = {
    wc: {
      label: "WC",
      color: "#8b5cf6",
    },
  };

  // Format month to 3-letter abbreviation
  const formattedData = data.map(d => ({
    ...d,
    month: d.month.substring(0, 3),
    wc: d.working_capital
  }));

  // Calculate average working capital
  const averageWc = formattedData.reduce((sum, d) => sum + d.wc, 0) / formattedData.length;
  const avgWc = Number(averageWc.toFixed(0));

  // Check if data is empty or all zeros
  const hasValidData = data.length > 0 && data.some(d => d.working_capital !== 0);
  const allZeros = data.length > 0 && data.every(d => d.working_capital === 0);

  // Format currency for display
  const formatCurrency = (value: number) => {
    if (value >= 1000000) {
      return `$${(value / 1000000).toFixed(1)}M`;
    } else if (value >= 1000) {
      return `$${(value / 1000).toFixed(0)}K`;
    }
    return `$${value.toFixed(0)}`;
  };

  if (!hasValidData) {
    return (
      <Card className="h-[240px] flex flex-col border-l-4 border-[#00B259] shadow-lg">
        <CardContent className="flex-1 flex flex-col justify-center p-6">
          <h3 className="text-lg font-semibold mb-2 text-[#005596]">Working Capital</h3>
          <div className="rounded-lg border border-warning/50 bg-warning/10 p-3">
            <p className="text-xs text-muted-foreground">
              {allZeros 
                ? "Working capital calculation returned all zeros."
                : "No working capital trend data available."}
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-[240px] flex flex-col border-l-4 border-[#00B259] shadow-lg">
      <CardContent className="flex-1 flex flex-col p-4">
        <h3 className="text-lg font-semibold mb-2 text-[#005596]">Working Capital</h3>
        <ChartContainer config={chartConfig} className="h-[140px] w-full">
          <BarChart data={formattedData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted/30" />
            <XAxis
              dataKey="month"
              tickLine={false}
              axisLine={false}
              className="text-[10px]"
              tick={{ fill: 'hsl(var(--muted-foreground))' }}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              className="text-[10px]"
              domain={[0, 'auto']}
              tick={{ fill: 'hsl(var(--muted-foreground))' }}
              tickFormatter={formatCurrency}
            />
            <ChartTooltip
              content={<ChartTooltipContent />}
              formatter={(value) => [`$${Number(value).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`, '']}
            />
            <Bar
              dataKey="wc"
              fill="#00B259"
              radius={[4, 4, 0, 0]}
            />
            <ReferenceLine 
              y={avgWc} 
              stroke="#eab308" 
              strokeWidth={2}
              label={{
                value: `Avg: ${formatCurrency(avgWc)}`,
                position: 'right',
                fill: '#eab308',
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
        </div>
      </CardContent>
    </Card>
  );
}
