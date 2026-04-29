import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart } from "recharts";
import { Card } from "@/components/ui/card";

interface RevenueData {
  month: string;
  revenue: number;
  target: number;
}

interface RevenueChartProps {
  data: RevenueData[];
}

export function RevenueChart({ data }: RevenueChartProps) {
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  return (
    <Card className="p-6 bg-dashboard-surface-elevated border-dashboard-secondary">
      <div className="space-y-4">
        <div>
          <h3 className="text-dashboard-text-primary text-lg font-semibold">
            Revenue vs Target
          </h3>
          <p className="text-dashboard-text-secondary text-sm">
            Monthly performance tracking
          </p>
        </div>
        
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <defs>
                <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(var(--dashboard-primary))" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="hsl(var(--dashboard-primary))" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="targetGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(var(--dashboard-accent))" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="hsl(var(--dashboard-accent))" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--dashboard-secondary))" />
              <XAxis 
                dataKey="month" 
                stroke="hsl(var(--dashboard-text-secondary))"
                fontSize={12}
              />
              <YAxis 
                stroke="hsl(var(--dashboard-text-secondary))"
                fontSize={12}
                tickFormatter={formatCurrency}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: "hsl(var(--dashboard-surface))",
                  border: "1px solid hsl(var(--dashboard-secondary))",
                  borderRadius: "8px",
                  color: "hsl(var(--dashboard-text-primary))"
                }}
                formatter={(value: number) => [formatCurrency(value), ""]}
                labelStyle={{ color: "hsl(var(--dashboard-text-secondary))" }}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="hsl(var(--dashboard-primary))"
                fillOpacity={1}
                fill="url(#revenueGradient)"
                strokeWidth={3}
                name="Revenue"
              />
              <Area
                type="monotone"
                dataKey="target"
                stroke="hsl(var(--dashboard-accent))"
                fillOpacity={1}
                fill="url(#targetGradient)"
                strokeWidth={2}
                strokeDasharray="5 5"
                name="Target"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </Card>
  );
}