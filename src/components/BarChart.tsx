import { BarChart as RechartsBarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Card } from "@/components/ui/card";

interface BarData {
  metric: string;
  current: number;
  target: number;
}

interface BarChartProps {
  data: BarData[];
  title: string;
  subtitle?: string;
}

export function BarChart({ data, title, subtitle }: BarChartProps) {
  return (
    <Card className="p-6 bg-dashboard-surface-elevated border-dashboard-secondary">
      <div className="space-y-4">
        <div>
          <h3 className="text-dashboard-text-primary text-lg font-semibold">
            {title}
          </h3>
          {subtitle && (
            <p className="text-dashboard-text-secondary text-sm">
              {subtitle}
            </p>
          )}
        </div>
        
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <RechartsBarChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--dashboard-secondary))" />
              <XAxis 
                dataKey="metric" 
                stroke="hsl(var(--dashboard-text-secondary))"
                fontSize={12}
              />
              <YAxis 
                stroke="hsl(var(--dashboard-text-secondary))"
                fontSize={12}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: "hsl(var(--dashboard-surface))",
                  border: "1px solid hsl(var(--dashboard-secondary))",
                  borderRadius: "8px",
                  color: "hsl(var(--dashboard-text-primary))"
                }}
                formatter={(value: number) => [`${value}%`, ""]}
                labelStyle={{ color: "hsl(var(--dashboard-text-secondary))" }}
              />
              <Bar 
                dataKey="current" 
                fill="hsl(var(--dashboard-primary))" 
                radius={[4, 4, 0, 0]}
                name="Current"
              />
              <Bar 
                dataKey="target" 
                fill="hsl(var(--dashboard-accent))" 
                radius={[4, 4, 0, 0]}
                name="Target"
                fillOpacity={0.7}
              />
            </RechartsBarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </Card>
  );
}