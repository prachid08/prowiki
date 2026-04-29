import { PieChart as RechartsPieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";
import { Card } from "@/components/ui/card";
import { formatCurrency } from "@/utils/formatters";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";

interface PieData {
  name: string;
  value: number;
  color: string;
}

interface PieChartProps {
  data: PieData[];
  title: string;
  subtitle?: string;
  onDownload?: () => void;
  total?: number;
}

export function PieChart({ data, title, subtitle, onDownload, total }: PieChartProps) {
  return (
    <Card className="p-6 bg-white border-l-4 border-[#00B259] shadow-lg">
      <div className="space-y-4">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-[#005596] text-lg font-semibold">
              {title}
            </h3>
            {subtitle && (
              <p className="text-[#00B259] text-sm">
                {subtitle}
              </p>
            )}
          </div>
          {onDownload && (
            <Button
              variant="ghost"
              size="icon"
              onClick={onDownload}
              className="h-8 w-8 hover:bg-[#005596]/10"
              title="Download data"
            >
              <Download className="h-4 w-4 text-[#005596]" />
            </Button>
          )}
        </div>
        
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <RechartsPieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                outerRadius={100}
                innerRadius={40}
                paddingAngle={2}
                dataKey="value"
              >
                {data.map((entry, index) => (
                  <Cell 
                    key={`cell-${index}`} 
                    fill={entry.color}
                    stroke="hsl(var(--dashboard-surface))"
                    strokeWidth={2}
                  />
                ))}
              </Pie>
              <Tooltip 
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const value = payload[0].value as number;
                    const percentage = total && total > 0 
                      ? ((value / total) * 100).toFixed(1) 
                      : '0.0';
                    return (
                      <div
                        style={{
                          backgroundColor: "hsl(var(--dashboard-surface))",
                          border: "1px solid hsl(var(--dashboard-secondary))",
                          borderRadius: "8px",
                          padding: "8px 12px",
                          color: "#ffffff"
                        }}
                      >
                        <p style={{ margin: 0, color: "#ffffff", fontWeight: "bold" }}>
                          {formatCurrency(value)} | {percentage}%
                        </p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Legend 
                wrapperStyle={{ 
                  color: "hsl(var(--dashboard-text-secondary))",
                  fontSize: "12px",
                  lineHeight: "1.2"
                }}
                iconSize={10}
              />
            </RechartsPieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </Card>
  );
}