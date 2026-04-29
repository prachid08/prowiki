import { TrendingUp, TrendingDown } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface KpiCardProps {
  title: string;
  value: number;
  previousValue: number;
  format: "currency" | "number" | "percentage" | "ratio";
  trend: "up" | "down";
  change: number;
}

export function KpiCard({ title, value, previousValue, format, trend, change }: KpiCardProps) {
  const formatValue = (val: number) => {
    // Handle null/undefined values
    if (val === null || val === undefined || isNaN(val) || !isFinite(val)) {
      switch (format) {
        case "currency":
          return "$0";
        case "percentage":
          return "0.0%";
        case "ratio":
          return "0.00";
        case "number":
          return "0";
        default:
          return "0";
      }
    }

    switch (format) {
      case "currency":
        return new Intl.NumberFormat("en-US", {
          style: "currency",
          currency: "USD",
          minimumFractionDigits: 0,
          maximumFractionDigits: 0,
        }).format(val);
      case "percentage":
        return `${val.toFixed(1)}%`;
      case "ratio":
        return val.toFixed(2);
      case "number":
        return new Intl.NumberFormat("en-US", {
          minimumFractionDigits: 0,
          maximumFractionDigits: 0,
        }).format(val);
      default:
        return String(val || 0);
    }
  };

  const TrendIcon = trend === "up" ? TrendingUp : TrendingDown;

  return (
    <Card className="bg-gradient-to-br from-[#00B259] to-[#00D66B] border-0 text-white shadow-lg">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-white">
          {title}
        </CardTitle>
        <TrendIcon className="h-4 w-4 text-white/90" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold text-white">
          {formatValue(value)}
        </div>
        <p className="text-xs text-white/90 mt-1">
          Previous: {formatValue(previousValue)}
        </p>
      </CardContent>
    </Card>
  );
}