import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Card } from "@/components/ui/card";

interface UserData {
  month: string;
  users: number;
}

interface UserGrowthChartProps {
  data: UserData[];
}

export function UserGrowthChart({ data }: UserGrowthChartProps) {
  const formatNumber = (value: number) => {
    return new Intl.NumberFormat("en-US").format(value);
  };

  return (
    <Card className="p-6 bg-dashboard-surface-elevated border-dashboard-secondary">
      <div className="space-y-4">
        <div>
          <h3 className="text-dashboard-text-primary text-lg font-semibold">
            User Growth Trend
          </h3>
          <p className="text-dashboard-text-secondary text-sm">
            Monthly active user growth
          </p>
        </div>
        
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--dashboard-secondary))" />
              <XAxis 
                dataKey="month" 
                stroke="hsl(var(--dashboard-text-secondary))"
                fontSize={12}
              />
              <YAxis 
                stroke="hsl(var(--dashboard-text-secondary))"
                fontSize={12}
                tickFormatter={formatNumber}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: "hsl(var(--dashboard-surface))",
                  border: "1px solid hsl(var(--dashboard-secondary))",
                  borderRadius: "8px",
                  color: "hsl(var(--dashboard-text-primary))"
                }}
                formatter={(value: number) => [formatNumber(value), "Users"]}
                labelStyle={{ color: "hsl(var(--dashboard-text-secondary))" }}
              />
              <Line
                type="monotone"
                dataKey="users"
                stroke="hsl(var(--dashboard-success))"
                strokeWidth={3}
                dot={{ 
                  fill: "hsl(var(--dashboard-success))", 
                  strokeWidth: 2,
                  r: 6
                }}
                activeDot={{ 
                  r: 8, 
                  fill: "hsl(var(--dashboard-success))",
                  stroke: "hsl(var(--dashboard-surface))",
                  strokeWidth: 2
                }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </Card>
  );
}