import { Card, CardContent } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ReferenceLine } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { GrossMarginTrendDataPoint } from "@/utils/financialDataProcessor";

interface GrossMarginTrendChartProps {
  data: GrossMarginTrendDataPoint[];
}

export function GrossMarginTrendChart({ data }: GrossMarginTrendChartProps) {
  const formattedData = data.map(item => ({
    ...item,
    month: item.month.substring(0, 3)
  }));

  const hasValidData = formattedData.length > 0 && formattedData.some(d => d.gross_margin_pct !== 0);

  // Calculate average Gross Margin
  const averageGrossMargin = formattedData.reduce((sum, d) => sum + d.gross_margin_pct, 0) / formattedData.length;
  const avgGrossMargin = Number(averageGrossMargin.toFixed(1));

  // Calculate dynamic Y-axis range based on actual data
  const marginValues = formattedData.map(d => d.gross_margin_pct).filter(v => v > 0);
  const minMargin = Math.min(...marginValues);
  const maxMargin = Math.max(...marginValues);

  // Add padding (10% on each side) for visual breathing room
  const range = maxMargin - minMargin;
  const padding = Math.max(range * 0.1, 2); // At least 2% padding
  let minY = Math.max(0, minMargin - padding);
  let maxY = maxMargin + padding;

  // Ensure minimum range of 5% for readability
  const minRange = 5;
  if (maxY - minY < minRange) {
    const center = (minY + maxY) / 2;
    minY = Math.max(0, center - minRange / 2);
    maxY = center + minRange / 2;
  }

  // Round to clean 5% increments for professional tick marks
  minY = Math.floor(minY / 5) * 5;
  maxY = Math.ceil(maxY / 5) * 5;

  // Generate ticks at 5% or 2.5% intervals depending on range
  const tickInterval = (maxY - minY) <= 10 ? 2.5 : 5;
  const dynamicTicks = [];
  for (let i = minY; i <= maxY; i += tickInterval) {
    dynamicTicks.push(Number(i.toFixed(1)));
  }

  const chartConfig = {
    gross_margin_pct: {
      label: "Gross Margin %",
      color: "#00B259",
    },
  };

  return (
    <Card className="h-[240px] flex flex-col border-l-4 border-[#00B259] shadow-lg">
      <CardContent className="flex-1 flex flex-col p-4">
        <h3 className="text-lg font-semibold mb-2 text-[#005596]">Gross Margin %</h3>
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
                  domain={[minY, maxY]}
                  ticks={dynamicTicks}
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
                  dataKey="gross_margin_pct" 
                  fill="#00B259"
                  radius={[4, 4, 0, 0]}
                />
                <ReferenceLine 
                  y={avgGrossMargin} 
                  stroke="#eab308" 
                  strokeWidth={2}
                />
                {30 >= minY && 30 <= maxY && (
                  <ReferenceLine 
                    y={30} 
                    stroke="#ef4444" 
                    strokeDasharray="3 3"
                    strokeWidth={1.5}
                  />
                )}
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
            <p className="text-sm text-muted-foreground">No gross margin data available for the selected period</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
