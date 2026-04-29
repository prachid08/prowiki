import { BarChart as RechartsBarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface EntityRevenueData {
  entity: string;
  current: number;
  previous: number;
}

interface EntityRevenueChartProps {
  data: EntityRevenueData[];
  title?: string;
  subtitle?: string;
}

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
};

export function EntityRevenueChart({ 
  data, 
  title = "Revenue by Entity - June YTD", 
  subtitle = "June YTD 2025 vs June YTD 2024" 
}: EntityRevenueChartProps) {
  return (
    <Card className="bg-dashboard-surface-elevated border-dashboard-secondary">
      <CardHeader>
        <CardTitle className="text-dashboard-text-primary">{title}</CardTitle>
        {subtitle && (
          <p className="text-dashboard-text-secondary text-sm">{subtitle}</p>
        )}
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <RechartsBarChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--dashboard-border))" />
            <XAxis 
              dataKey="entity" 
              stroke="hsl(var(--dashboard-text-secondary))"
              fontSize={12}
            />
            <YAxis 
              stroke="hsl(var(--dashboard-text-secondary))"
              fontSize={12}
              tickFormatter={formatCurrency}
            />
            <Tooltip 
              formatter={(value: number) => [formatCurrency(value), ""]}
              labelStyle={{ color: "hsl(var(--dashboard-text-primary))" }}
              contentStyle={{ 
                backgroundColor: "hsl(var(--dashboard-surface-elevated))",
                border: "1px solid hsl(var(--dashboard-border))",
                borderRadius: "8px"
              }}
            />
            <Bar 
              dataKey="current" 
              name="June YTD 2025"
              fill="hsl(var(--dashboard-success))"
              radius={[4, 4, 0, 0]}
            />
            <Bar 
              dataKey="previous" 
              name="June YTD 2024"
              fill="hsl(var(--dashboard-primary))"
              radius={[4, 4, 0, 0]}
            />
          </RechartsBarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}