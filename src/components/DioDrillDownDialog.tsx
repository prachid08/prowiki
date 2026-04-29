import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from '@/components/ui/table';
import { Download, Loader2 } from 'lucide-react';
import { formatCurrency, formatNumber } from '@/utils/formatters';
import { loadDioDrillDown, type DioDrillDownRecord, type InventoryDetailedData } from '@/utils/inventoryDataProcessor';

interface DioDrillDownDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: InventoryDetailedData | null;
  company: string;
  year: number;
  period: number;
  costingMethod: 'Standard' | 'Average' | 'Last' | 'Base' | 'Landed' | 'FIFO';
}

export function DioDrillDownDialog({
  open,
  onOpenChange,
  item,
  company,
  year,
  period,
  costingMethod,
}: DioDrillDownDialogProps) {
  const [records, setRecords] = useState<DioDrillDownRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open && item) {
      loadData();
    } else {
      setRecords([]);
      setError(null);
    }
  }, [open, item, company, year, period]);

  const loadData = async () => {
    if (!item) return;

    setIsLoading(true);
    setError(null);

    try {
      const data = await loadDioDrillDown(company, year, period, item.ItemId, item.LocId);
      setRecords(data);
    } catch (err) {
      console.error('Error loading DIO drill-down data:', err);
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setIsLoading(false);
    }
  };

  const getInventoryValue = (): number => {
    if (!item) return 0;
    switch (costingMethod) {
      case 'Standard': return item.TotalValue_Standard;
      case 'Average': return item.TotalValue_Average;
      case 'Last': return item.TotalValue_Last;
      case 'Base': return item.TotalValue_Base;
      case 'Landed': return item.TotalValue_Landed;
      case 'FIFO': return item.TotalValue_FIFO;
      default: return 0;
    }
  };

  const totalCOGS = records.reduce((sum, r) => sum + (r.CostExt || 0), 0);
  const totalQty = records.reduce((sum, r) => sum + Math.abs(r.Qty || 0), 0);
  const annualizedCOGS = totalCOGS * 4;
  const inventoryValue = getInventoryValue();
  const calculatedDIO = annualizedCOGS > 0 ? (inventoryValue / annualizedCOGS) * 365 : null;

  const getMonthName = (period: number): string => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return months[period - 1] || '';
  };

  const handleExportCSV = () => {
    if (records.length === 0 || !item) return;

    const headers = ['Year', 'Period', 'Month', 'Source', 'Source Description', 'Post Run', 'Quantity', 'COGS Amount'];
    const rows = records.map(r => [
      r.SumYear,
      r.GLPeriod,
      getMonthName(r.GLPeriod),
      r.Source,
      r.SourceDesc,
      r.PostRun,
      Math.abs(r.Qty),
      r.CostExt
    ]);

    // Add totals row
    rows.push(['', '', '', '', '', 'TOTAL', totalQty, totalCOGS]);

    const csvContent = [
      `DIO Drill-Down - ${item.ItemId} at ${item.LocId}`,
      `Item Description: ${item.ItemDescr}`,
      `Company: ${company}`,
      `Period: ${getMonthName(period)} ${year}`,
      `Inventory Value: ${formatCurrency(inventoryValue)}`,
      `3-Month COGS: ${formatCurrency(totalCOGS)}`,
      `Annualized COGS: ${formatCurrency(annualizedCOGS)}`,
      `DIO: ${calculatedDIO ? calculatedDIO.toFixed(1) + ' days' : 'N/A'}`,
      '',
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `dio_drilldown_${item.ItemId}_${item.LocId}_${year}_${period}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(link.href);
  };

  if (!item) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-[#005596]">
            DIO Detail - {item.ItemId}
          </DialogTitle>
          <div className="text-sm text-muted-foreground">
            {item.ItemDescr} at <span className="font-medium">{item.LocId}</span>
          </div>
        </DialogHeader>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 my-4">
          <div className="bg-gray-100 p-3 rounded-lg">
            <div className="text-xs text-gray-600">Inventory Value</div>
            <div className="text-lg font-semibold text-gray-700">{formatCurrency(inventoryValue)}</div>
          </div>
          <div className="bg-gray-100 p-3 rounded-lg">
            <div className="text-xs text-gray-600">3-Month COGS</div>
            <div className="text-lg font-semibold text-gray-700">{formatCurrency(totalCOGS)}</div>
          </div>
          <div className="bg-gray-100 p-3 rounded-lg">
            <div className="text-xs text-gray-600">Annualized COGS</div>
            <div className="text-lg font-semibold text-gray-700">{formatCurrency(annualizedCOGS)}</div>
          </div>
          <div className="bg-gray-100 p-3 rounded-lg">
            <div className="text-xs text-gray-600">Calculated DIO</div>
            <div className="text-lg font-semibold text-gray-700">
              {calculatedDIO ? `${calculatedDIO.toFixed(1)} days` : 'N/A'}
            </div>
          </div>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-[#005596]" />
            <span className="ml-2 text-gray-600">Loading COGS records...</span>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
            {error}
          </div>
        )}

        {/* Data Table */}
        {!isLoading && !error && (
          <>
            {records.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No COGS records found in the trailing 3-month period.
              </div>
            ) : (
              <div className="border rounded-lg overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-gray-100">
                      <TableHead className="font-semibold">Period</TableHead>
                      <TableHead className="font-semibold">Source</TableHead>
                      <TableHead className="font-semibold">Post Run</TableHead>
                      <TableHead className="text-right font-semibold">Quantity</TableHead>
                      <TableHead className="text-right font-semibold">COGS Amount</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {records.map((record, idx) => (
                      <TableRow key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                        <TableCell>
                          {getMonthName(record.GLPeriod)} '{String(record.SumYear).slice(-2)}
                        </TableCell>
                        <TableCell>
                          <span className="text-xs px-2 py-1 bg-blue-100 text-blue-800 rounded">
                            {record.SourceDesc}
                          </span>
                        </TableCell>
                        <TableCell className="font-mono text-sm">{record.PostRun}</TableCell>
                        <TableCell className="text-right">{formatNumber(Math.abs(record.Qty))}</TableCell>
                        <TableCell className="text-right">{formatCurrency(record.CostExt)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                  <TableFooter>
                    <TableRow className="bg-gray-200 font-semibold">
                      <TableCell colSpan={3}>Total ({records.length} records)</TableCell>
                      <TableCell className="text-right">{formatNumber(totalQty)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(totalCOGS)}</TableCell>
                    </TableRow>
                  </TableFooter>
                </Table>
              </div>
            )}

            {/* Export Button */}
            {records.length > 0 && (
              <div className="flex justify-end mt-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleExportCSV}
                  className="flex items-center gap-2"
                >
                  <Download className="h-4 w-4" />
                  Export to CSV
                </Button>
              </div>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
