import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Database, TrendingUp, TrendingDown } from "lucide-react";

interface DataTableProps {
  data: Record<string, unknown>[];
  title?: string;
  company?: string;
}

// Format value based on column name and type
function formatValue(value: unknown, columnName: string): string {
  if (value === null || value === undefined) return "—";
  
  const colLower = columnName.toLowerCase();
  
  // Format as currency
  if (
    colLower.includes("sales") ||
    colLower.includes("revenue") ||
    colLower.includes("cost") ||
    colLower.includes("profit") ||
    colLower.includes("amount") ||
    colLower.includes("price") ||
    colLower.includes("total")
  ) {
    const num = Number(value);
    if (isNaN(num)) return String(value);
    if (Math.abs(num) >= 1_000_000) {
      return `$${(num / 1_000_000).toFixed(2)}M`;
    } else if (Math.abs(num) >= 1_000) {
      return `$${(num / 1_000).toFixed(1)}K`;
    }
    return `$${num.toFixed(2)}`;
  }
  
  // Format as percentage
  if (colLower.includes("pct") || colLower.includes("margin") || colLower.includes("percent")) {
    const num = Number(value);
    if (isNaN(num)) return String(value);
    return `${num.toFixed(1)}%`;
  }
  
  // Format as quantity
  if (colLower.includes("qty") || colLower.includes("count") || colLower.includes("quantity")) {
    const num = Number(value);
    if (isNaN(num)) return String(value);
    return num.toLocaleString();
  }
  
  // Default number formatting
  if (typeof value === "number") {
    if (Math.abs(value) >= 1000) {
      return value.toLocaleString(undefined, { maximumFractionDigits: 2 });
    }
    return value.toFixed(2);
  }
  
  return String(value);
}

// Get trend indicator for numeric values
function getTrendIndicator(value: unknown, columnName: string) {
  const colLower = columnName.toLowerCase();
  if (!colLower.includes("change") && !colLower.includes("growth") && !colLower.includes("variance")) {
    return null;
  }
  
  const num = Number(value);
  if (isNaN(num) || num === 0) return null;
  
  if (num > 0) {
    return <TrendingUp className="inline h-4 w-4 text-green-500 ml-1" />;
  }
  return <TrendingDown className="inline h-4 w-4 text-red-500 ml-1" />;
}

export function DataTable({ data, title, company }: DataTableProps) {
  if (!data || data.length === 0) {
    return (
      <Card className="w-full">
        <CardContent className="py-8 text-center text-muted-foreground">
          No data available
        </CardContent>
      </Card>
    );
  }
  
  // Get columns from first row, filtering out internal columns
  const columns = Object.keys(data[0]).filter(key => !key.startsWith("_"));
  
  // Limit display rows
  const displayData = data.slice(0, 20);
  const hasMore = data.length > 20;
  
  return (
    <Card className="w-full overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-blue-500" />
            <CardTitle className="text-sm font-medium">
              {title || "Query Results"}
            </CardTitle>
          </div>
          <div className="flex items-center gap-2">
            {company && (
              <Badge variant="outline" className="text-xs">
                {company}
              </Badge>
            )}
            <Badge variant="secondary" className="text-xs">
              {data.length} rows
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                {columns.map((column) => (
                  <TableHead key={column} className="whitespace-nowrap text-xs font-semibold">
                    {column.replace(/([A-Z])/g, " $1").trim()}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {displayData.map((row, rowIndex) => (
                <TableRow key={rowIndex} className="hover:bg-muted/30">
                  {columns.map((column) => (
                    <TableCell key={column} className="text-sm whitespace-nowrap">
                      {formatValue(row[column], column)}
                      {getTrendIndicator(row[column], column)}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        {hasMore && (
          <div className="px-4 py-2 text-center text-xs text-muted-foreground border-t">
            Showing 20 of {data.length} rows
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// Summary card for single-value results
interface SummaryCardProps {
  data: Record<string, unknown>;
  title?: string;
  company?: string;
}

export function SummaryCard({ data, title, company }: SummaryCardProps) {
  const entries = Object.entries(data).filter(([key]) => !key.startsWith("_"));
  
  return (
    <Card className="w-full">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-blue-500" />
            <CardTitle className="text-sm font-medium">
              {title || "Summary"}
            </CardTitle>
          </div>
          {company && (
            <Badge variant="outline" className="text-xs">
              {company}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="grid gap-3">
        {entries.map(([key, value]) => (
          <div key={key} className="flex justify-between items-center py-1 border-b border-muted last:border-0">
            <span className="text-sm text-muted-foreground">
              {key.replace(/([A-Z])/g, " $1").trim()}
            </span>
            <span className="text-sm font-medium">
              {formatValue(value, key)}
              {getTrendIndicator(value, key)}
            </span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
