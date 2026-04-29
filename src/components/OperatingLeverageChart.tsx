import { Card, CardContent } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ReferenceLine } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { OperatingLeverageTrendDataPoint } from "@/utils/financialDataProcessor";

interface OperatingLeverageChartProps {
  data: OperatingLeverageTrendDataPoint[];
}

export function OperatingLeverageChart({ data }: OperatingLeverageChartProps) {
  const formattedData = data.map(item => ({
    ...item,
    month: item.month.substring(0, 3)
  }));

  const hasValidData = formattedData.length > 0 && formattedData.some(d => d.operating_leverage !== 0);

  // Calculate average Operating Leverage
  const averageOperatingLeverage = formattedData.reduce((sum, d) => sum + d.operating_leverage, 0) / formattedData.length;
  const avgOperatingLeverage = Number(averageOperatingLeverage.toFixed(1));

  // Fixed Y-axis range for Operating Leverage
  const ticks = [0, 1, 2, 3, 4, 5, 6, 7, 8];

  const chartConfig = {
    operating_leverage: {
      label: "Operating Leverage",
      color: "#00B259",
    },
  };

  return (
    <Card className="h-[240px] flex flex-col border-l-4 border-[#00B259] shadow-lg">
      <CardContent className="flex-1 flex flex-col p-4">
        <h3 className="text-lg font-semibold mb-2 text-[#005596]">Operating Leverage</h3>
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
                  domain={[0, 8]}
                  ticks={ticks}
                  tickFormatter={(value) => `${value}x`}
                />
                <ChartTooltip 
                  content={
                    <ChartTooltipContent 
                      formatter={(value) => `${Number(value).toFixed(1)}x`}
                    />
                  }
                />
                <Bar 
                  dataKey="operating_leverage" 
                  fill="#00B259"
                  radius={[4, 4, 0, 0]}
                />
                <ReferenceLine 
                  y={avgOperatingLeverage} 
                  stroke="#eab308" 
                  strokeWidth={2}
                />
                <ReferenceLine 
                  y={3.0} 
                  stroke="#ef4444" 
                  strokeDasharray="3 3"
                  strokeWidth={1.5}
                />
              </BarChart>
            </ChartContainer>
            <div className="flex items-center justify-center gap-4 mt-2 text-[10px] text-muted-foreground">
              <div className="flex items-center gap-1">
                <div className="w-3 h-0.5" style={{ borderTop: '2px solid #eab308' }} />
                <span>Average</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-3 h-0.5" style={{ borderTop: '2px dashed #ef4444' }} />
                <span>Target</span>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center border border-warning/50 rounded-md bg-warning/5">
            <p className="text-sm text-muted-foreground">No operating leverage data available for the selected period</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
