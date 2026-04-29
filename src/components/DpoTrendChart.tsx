import { Card, CardContent } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, ReferenceLine } from "recharts";

interface DpoTrendDataPoint {
  month: string;
  dpo: number;
}

interface DpoTrendChartProps {
  data: DpoTrendDataPoint[];
}

export function DpoTrendChart({ data }: DpoTrendChartProps) {
  // Format the data for the chart
  const formattedData = data.map(point => ({
    month: point.month.substring(0, 3),
    dpo: Math.round(point.dpo * 10) / 10
  }));

  const chartConfig = {
    dpo: {
      label: "DPO",
      color: "#10b981",
    },
  };

  // Calculate average DPO
  const averageDpo = formattedData.reduce((sum, d) => sum + d.dpo, 0) / formattedData.length;
  const avgDpo = Number(averageDpo.toFixed(1));

  // Check if data is empty or all zeros
  const hasValidData = data.length > 0 && data.some(d => d.dpo > 0);
  const allZeros = data.length > 0 && data.every(d => d.dpo === 0);

  if (!hasValidData) {
    return (
      <Card className="h-[200px] flex flex-col border-l-4 border-[#00B259] shadow-lg">
      <CardContent className="flex-1 flex flex-col justify-center p-6">
          <h3 className="text-lg font-semibold mb-2 text-[#005596]">DPO (Days Payable Outstanding)</h3>
          <div className="rounded-lg border border-warning/50 bg-warning/10 p-3">
            <p className="text-xs text-muted-foreground">
              {allZeros 
                ? "DPO calculation returned all zeros."
                : "No DPO trend data available."}
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-[240px] flex flex-col border-l-4 border-[#00B259] shadow-lg">
      <CardContent className="flex-1 flex flex-col p-4">
        <h3 className="text-lg font-semibold mb-2 text-[#005596]">DPO (Days Payable Outstanding)</h3>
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
            />
            <ChartTooltip
              content={<ChartTooltipContent />}
              formatter={(value) => [`${Number(value).toFixed(1)} days`, '']}
            />
            <Bar 
              dataKey="dpo" 
              fill="#00B259" 
              radius={[4, 4, 0, 0]} 
            />
            <ReferenceLine 
              y={avgDpo} 
              stroke="#eab308" 
              strokeWidth={2}
            />
            <ReferenceLine 
              y={35} 
              stroke="#ef4444" 
              strokeDasharray="3 3"
              strokeWidth={1.5}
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
