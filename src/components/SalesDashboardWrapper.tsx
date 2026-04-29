import { ErrorBoundary } from "@/components/ErrorBoundary";
import { SalesDashboard } from "@/components/SalesDashboard";

export function SalesDashboardWrapper() {
  return (
    <ErrorBoundary
      fallback={
        <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
          <div className="text-center">
            <h3 className="text-lg font-semibold text-destructive mb-2">Sales Dashboard Error</h3>
            <p className="text-muted-foreground">
              The sales dashboard encountered an error. Please refresh the page to try again.
            </p>
          </div>
        </div>
      }
    >
      <SalesDashboard />
    </ErrorBoundary>
  );
}