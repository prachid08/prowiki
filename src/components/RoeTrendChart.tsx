import { Card, CardContent } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ReferenceLine } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { RoeTrendDataPoint } from "@/utils/financialDataProcessor";

interface RoeTrendChartProps {
  data: RoeTrendDataPoint[];
}

export function RoeTrendChart({ data }: RoeTrendChartProps) {
  const formattedData = data.map(item => ({
    ...item,
    month: item.month.substring(0, 3)
  }));

  const hasValidData = formattedData.length > 0 && formattedData.some(d => d.roe !== 0);

  // Calculate average ROE
  const averageRoe = formattedData.reduce((sum, d) => sum + d.roe, 0) / formattedData.length;
  const avgRoe = Number(averageRoe.toFixed(1));

  // Fixed Y-axis range to match other KPI metrics
  const ticks = [0, 5, 10, 15];

  const chartConfig = {
    roe: {
      label: "ROE %",
      color: "#00B259",
    },
  };

  return (
    <Card className="h-[240px] flex flex-col border-l-4 border-[#00B259] shadow-lg">
      <CardContent className="flex-1 flex flex-col p-4">
        <h3 className="text-lg font-semibold mb-2 text-[#005596]">ROE (Return on Equity)</h3>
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
                  domain={[0, 15]}
                  ticks={ticks}
                  tickFormatter={(value) => `${value}%`}
                />
                <ChartTooltip 
                  content={
                    <ChartTooltipContent 
                      formatter={(value) => `${Number(value).toFixed(1)}%`}
                    />
                  }
                />
                <Bar 
                  dataKey="roe" 
                  fill="#00B259"
                  radius={[4, 4, 0, 0]}
                />
            <ReferenceLine 
              y={avgRoe} 
              stroke="#eab308" 
              strokeWidth={2}
            />
            <ReferenceLine 
              y={15} 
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
            <p className="text-sm text-muted-foreground">No ROE data available</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
