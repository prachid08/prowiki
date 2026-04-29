import { Card, CardContent } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ReferenceLine } from "recharts";

interface DioTrendDataPoint {
  month: string;
  dio: number;
}

interface DioTrendChartProps {
  data: DioTrendDataPoint[];
}

export function DioTrendChart({ data }: DioTrendChartProps) {
  // Format the data for the chart
  const formattedData = data.map(point => ({
    month: point.month.substring(0, 3),
    dio: Math.round(point.dio * 10) / 10
  }));

  // Calculate average DIO for reference line
  const validDioValues = formattedData.filter(d => d.dio > 0).map(d => d.dio);
  const avgDio = validDioValues.length > 0 
    ? Math.round(validDioValues.reduce((sum, val) => sum + val, 0) / validDioValues.length * 10) / 10
    : 0;

  const chartConfig = {
    dio: {
      label: "DIO",
      color: "#10b981",
    },
  };

  // Check if all values are zero
  const allZeros = formattedData.every(d => d.dio === 0);

  if (allZeros) {
    return (
      <Card className="h-[200px] flex flex-col border-l-4 border-[#00B259] shadow-lg">
      <CardContent className="flex-1 flex flex-col justify-center p-6">
          <h3 className="text-lg font-semibold mb-2 text-[#005596]">DIO (Days Inventory Outstanding)</h3>
          <div className="rounded-lg border border-warning/50 bg-warning/10 p-3">
            <p className="text-xs text-muted-foreground">
              {allZeros 
                ? "No inventory data available for the selected period"
                : "Insufficient data to calculate DIO trend"}
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-[240px] flex flex-col border-l-4 border-[#00B259] shadow-lg">
      <CardContent className="flex-1 flex flex-col p-4">
        <h3 className="text-lg font-semibold mb-2 text-[#005596]">DIO (Days Inventory Outstanding)</h3>
        <ChartContainer config={chartConfig} className="h-[140px] w-full">
          <BarChart data={formattedData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted/30" />
            <XAxis 
              dataKey="month" 
              tick={{ fontSize: 10 }}
              tickLine={false}
            />
            <YAxis 
              tick={{ fontSize: 10 }}
              tickLine={false}
              axisLine={false}
            />
            <ChartTooltip
              content={<ChartTooltipContent />}
              formatter={(value) => [`${Number(value).toFixed(1)} days`, '']}
            />
            <Bar dataKey="dio" fill="#00B259" radius={[4, 4, 0, 0]} />
            {avgDio > 0 && (
            <ReferenceLine 
              y={avgDio} 
              stroke="#eab308" 
              strokeWidth={2}
            />
            )}
            <ReferenceLine 
              y={21} 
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
