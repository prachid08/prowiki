import { Card, CardContent } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ReferenceLine, Legend } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { QuickRatioTrendDataPoint } from "@/utils/financialDataProcessor";

interface QuickRatioTrendChartProps {
  data: QuickRatioTrendDataPoint[];
}

export function QuickRatioTrendChart({ data }: QuickRatioTrendChartProps) {
  // Format data to use 3-letter month abbreviations
  const formattedData = data.map(item => ({
    ...item,
    month: item.month.substring(0, 3)
  }));

  const hasValidData = formattedData.length > 0 && formattedData.some(d => d.quick_ratio > 0);

  // Calculate average quick ratio
  const averageQuickRatio = formattedData.reduce((sum, d) => sum + d.quick_ratio, 0) / formattedData.length;
  const avgQuickRatio = Number(averageQuickRatio.toFixed(2));

  const chartConfig = {
    quick_ratio: {
      label: "Quick Ratio",
      color: "#00B259",
    },
  };

  return (
    <Card className="h-[240px] flex flex-col border-l-4 border-[#00B259] shadow-lg">
      <CardContent className="flex-1 flex flex-col p-4">
        <h3 className="text-lg font-semibold mb-2 text-[#005596]">Quick Ratio</h3>
        {hasValidData ? (
          <>
            <ChartContainer config={chartConfig} className="h-[140px] w-full">
              <BarChart 
                data={formattedData}
                margin={{ top: 5, right: 5, left: -20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis 
                  dataKey="month" 
                  className="text-[10px]"
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  className="text-[10px]"
                  tickLine={false}
                  axisLine={false}
                  domain={[0, 2.5]}
                  ticks={[0, 0.5, 1.0, 1.5, 2.0, 2.5]}
                  interval={0}
                  tickFormatter={(value) => value.toFixed(1)}
                />
                <ChartTooltip 
                  content={
                    <ChartTooltipContent 
                      formatter={(value) => Number(value).toFixed(2)}
                    />
                  }
                />
                <Bar 
                  dataKey="quick_ratio" 
                  fill="#00B259"
                  radius={[4, 4, 0, 0]}
                />
                <ReferenceLine 
                  y={avgQuickRatio} 
                  stroke="#eab308" 
                  strokeWidth={2}
                  label={{
                    value: `Avg: ${avgQuickRatio.toFixed(2)}`,
                    position: 'right',
                    fill: '#eab308',
                    fontSize: 10,
                    fontWeight: 600
                  }}
                />
                <ReferenceLine 
                  y={2.1} 
                  stroke="#ef4444" 
                  strokeDasharray="3 3"
                  strokeWidth={1.5}
                  label={{ 
                    value: 'Target: 2.1', 
                    fill: '#ef4444', 
                    fontSize: 10,
                    position: 'right',
                    fontWeight: 600
                  }}
                />
              </BarChart>
            </ChartContainer>
            <div className="flex items-center justify-center gap-4 mt-2 text-[10px] text-muted-foreground">
              <div className="flex items-center gap-1">
                <div className="w-4 h-[2px] border-t-2" style={{ borderColor: '#eab308' }} />
                <span>Average</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-4 h-[2px] border-t-2 border-dashed" style={{ borderColor: '#ef4444' }} />
                <span>Target</span>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center border border-warning/50 rounded-md bg-warning/5">
            <p className="text-sm text-muted-foreground">No Quick Ratio data available</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
