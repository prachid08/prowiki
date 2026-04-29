import { useState, useEffect } from "react";
import { Calendar, Download, Filter, RefreshCw, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { KpiCard } from "./KpiCard";
import { EntityRevenueChart } from "./EntityRevenueChart";
import { ProfitabilityChart } from "./ProfitabilityChart";
import { PieChart } from "./PieChart";
import { loadAndProcessFinancialData } from "@/utils/loadFinancialData";

export function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState(new Date());

  // Load financial data from output.json
  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const financialData = await loadAndProcessFinancialData('/data/output.json');
      setData(financialData);
      setLastUpdated(new Date());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load financial data');
      console.error('Error loading financial data:', err);
    } finally {
      setLoading(false);
    }
  };

  // Load data on component mount
  useEffect(() => {
    loadData();
  }, []);

  // Refresh data function
  const refreshData = () => {
    loadData();
  };

  const exportData = () => {
    if (!data) return;
    const dataStr = JSON.stringify(data, null, 2);
    const dataBlob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "dashboard-data.json";
    link.click();
  };

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-dashboard-surface flex items-center justify-center">
        <div className="text-center space-y-4">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto text-dashboard-primary" />
          <p className="text-dashboard-text-secondary">Loading financial data...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen bg-dashboard-surface flex items-center justify-center">
        <div className="text-center space-y-4 max-w-md">
          <AlertCircle className="w-8 h-8 mx-auto text-dashboard-danger" />
          <h2 className="text-dashboard-text-primary text-xl font-semibold">Failed to Load Data</h2>
          <p className="text-dashboard-text-secondary">{error}</p>
          <p className="text-dashboard-text-muted text-sm">
            Make sure your output.json file is placed in the /public/data/ folder
          </p>
          <Button onClick={refreshData} className="bg-dashboard-primary hover:bg-dashboard-primary-light text-white">
            <RefreshCw className="w-4 h-4 mr-2" />
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  // No data state
  if (!data) {
    return (
      <div className="min-h-screen bg-dashboard-surface flex items-center justify-center">
        <div className="text-center space-y-4">
          <p className="text-dashboard-text-secondary">No data available</p>
          <Button onClick={refreshData} className="bg-dashboard-primary hover:bg-dashboard-primary-light text-white">
            <RefreshCw className="w-4 h-4 mr-2" />
            Load Data
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dashboard-surface">
      {/* Header */}
      <div className="border-b border-dashboard-secondary bg-dashboard-surface-elevated">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-dashboard-text-primary">
                KPI Dashboard
              </h1>
              <p className="text-dashboard-text-secondary">
                Last updated: {lastUpdated.toLocaleString()}
              </p>
            </div>
            
            <div className="flex items-center space-x-3">
              <Button
                variant="outline"
                size="sm"
                onClick={refreshData}
                disabled={loading}
                className="border-dashboard-secondary text-dashboard-text-secondary hover:bg-dashboard-surface-hover"
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                {loading ? 'Loading...' : 'Refresh'}
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                className="border-dashboard-secondary text-dashboard-text-secondary hover:bg-dashboard-surface-hover"
              >
                <Calendar className="w-4 h-4 mr-2" />
                Date Range
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                className="border-dashboard-secondary text-dashboard-text-secondary hover:bg-dashboard-surface-hover"
              >
                <Filter className="w-4 h-4 mr-2" />
                Filters
              </Button>
              
              <Button
                size="sm"
                onClick={exportData}
                className="bg-dashboard-primary hover:bg-dashboard-primary-light text-white"
              >
                <Download className="w-4 h-4 mr-2" />
                Export
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="p-6 space-y-6">
        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {data.kpis.map((kpi) => (
            <KpiCard
              key={kpi.id}
              title={kpi.title}
              value={kpi.value}
              previousValue={kpi.previousValue}
              format={kpi.format as "currency" | "number" | "percentage"}
              trend={kpi.trend as "up" | "down"}
              change={kpi.change}
            />
          ))}
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <EntityRevenueChart data={data.chartData.entityRevenue} />
          <ProfitabilityChart data={data.chartData.profitability} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <PieChart 
            data={data.chartData.accountClasses}
            title="Account Classes"
            subtitle="Financial breakdown by account class"
          />
          <EntityRevenueChart 
            data={data.chartData.entityExpenses}
            title="Expenses by Entity"
            subtitle="Current vs Previous Year Expenses"
          />
        </div>

        {/* Data Source Info */}
        <Card className="p-6 bg-dashboard-surface-elevated border-dashboard-secondary">
          <div className="space-y-4">
            <h3 className="text-dashboard-text-primary text-lg font-semibold">
              Live SQL Server Data Integration
            </h3>
            <div className="text-dashboard-text-secondary space-y-2">
              <p>
                <strong>Status:</strong> Connected to your SQL Server GL journal entries
              </p>
              <p>
                <strong>Data Source:</strong> <code>/data/output.json</code> (generated from your Python script)
              </p>
              <div className="text-dashboard-text-muted text-sm space-y-1">
                <p>• Entities: Automatically detected from your GL data</p>
                <p>• KPIs: Calculated from your journal entries in real-time</p>
                <p>• Charts: Dynamic visualization of your financial metrics</p>
                <p>• Last Updated: {lastUpdated.toLocaleString()}</p>
              </div>
              <p className="text-dashboard-accent text-sm">
                To update data: Run your Python script and place the new <code>output.json</code> in the <code>/public/data/</code> folder
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}