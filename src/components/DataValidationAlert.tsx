import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertTriangle, Calendar, Database } from "lucide-react";

interface DataValidationAlertProps {
  selectedYear: number;
  selectedMonth: number;
  hasData: boolean;
  dataDateRange?: string[];
  onSelectValidDate?: (year: number, month: number) => void;
}

export function DataValidationAlert({ 
  selectedYear, 
  selectedMonth, 
  hasData, 
  dataDateRange,
  onSelectValidDate 
}: DataValidationAlertProps) {
  if (hasData) return null;

  return (
    <Alert variant="destructive" className="mb-4">
      <AlertTriangle className="h-4 w-4" />
      <AlertTitle className="flex items-center gap-2">
        <Calendar className="h-4 w-4" />
        No Data Available
      </AlertTitle>
      <AlertDescription className="space-y-2">
        <p>
          No sales data found for <strong>{selectedYear}-{selectedMonth.toString().padStart(2, '0')}</strong>
        </p>
        {dataDateRange && dataDateRange.length > 0 && (
          <div className="text-sm">
            <p className="font-medium flex items-center gap-1 mb-1">
              <Database className="h-3 w-3" />
              Available data periods:
            </p>
            <div className="bg-muted/50 p-2 rounded text-xs font-mono">
              {dataDateRange.slice(0, 10).join(', ')}
              {dataDateRange.length > 10 && ` ... and ${dataDateRange.length - 10} more`}
            </div>
          </div>
        )}
        <p className="text-sm text-muted-foreground">
          Try selecting a different year or month from the available data periods above.
        </p>
      </AlertDescription>
    </Alert>
  );
}