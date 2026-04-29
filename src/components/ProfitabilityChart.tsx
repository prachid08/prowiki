import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface ProfitabilityData {
  entity: string;
  grossMargin: number;
  netMargin: number;
}

interface ProfitabilityChartProps {
  data: ProfitabilityData[];
  title?: string;
  subtitle?: string;
}

export function ProfitabilityChart({ 
  data, 
  title = "Profitability by Entity", 
  subtitle = "Gross vs Net Margin %" 
}: ProfitabilityChartProps) {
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
          <LineChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--dashboard-border))" />
            <XAxis 
              dataKey="entity" 
              stroke="hsl(var(--dashboard-text-secondary))"
              fontSize={12}
            />
            <YAxis 
              stroke="hsl(var(--dashboard-text-secondary))"
              fontSize={12}
              tickFormatter={(value) => `${(value || 0).toFixed(1)}%`}
            />
            <Tooltip 
              formatter={(value: number) => [`${(value || 0).toFixed(1)}%`, ""]}
              labelStyle={{ color: "hsl(var(--dashboard-text-primary))" }}
              contentStyle={{ 
                backgroundColor: "hsl(var(--dashboard-surface-elevated))",
                border: "1px solid hsl(var(--dashboard-border))",
                borderRadius: "8px"
              }}
            />
            <Line 
              type="monotone" 
              dataKey="grossMargin" 
              name="Gross Margin"
              stroke="hsl(var(--dashboard-success))" 
              strokeWidth={3}
              dot={{ fill: "hsl(var(--dashboard-success))", strokeWidth: 2, r: 4 }}
            />
            <Line 
              type="monotone" 
              dataKey="netMargin" 
              name="Net Margin"
              stroke="hsl(var(--dashboard-primary))" 
              strokeWidth={3}
              dot={{ fill: "hsl(var(--dashboard-primary))", strokeWidth: 2, r: 4 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}