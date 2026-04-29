import { useState, useEffect, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Download, Loader2 } from "lucide-react";
import { ArAgingRecord, ArAgingInvoice, loadArAgingDrillDown } from "@/utils/financialDataProcessor";

interface ArAgingDrillDownDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customer: ArAgingRecord | null;
  company?: string;
}

export function ArAgingDrillDownDialog({ 
  open, 
  onOpenChange, 
  customer,
  company 
}: ArAgingDrillDownDialogProps) {
  const [invoices, setInvoices] = useState<ArAgingInvoice[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open && customer) {
      setLoading(true);
      setError(null);
      loadArAgingDrillDown(customer.CustId, company)
        .then((data) => {
          setInvoices(data);
          setLoading(false);
        })
        .catch((err) => {
          setError(err.message || "Failed to load invoice details");
          setLoading(false);
        });
    } else {
      setInvoices([]);
    }
  }, [open, customer, company]);

  const formatCurrency = (value: number) => {
    if (value === 0) return "-";
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value);
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return "-";
    try {
      return new Date(dateStr).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    } catch {
      return dateStr;
    }
  };

  const totals = useMemo(() => {
    return invoices.reduce(
      (acc, inv) => ({
        TotalInvc: acc.TotalInvc + inv.TotalInvc,
        Pmt: acc.Pmt + inv.Pmt,
        CurrentAmt: acc.CurrentAmt + inv.CurrentAmt,
        Age1: acc.Age1 + inv.Age1,
        Age2: acc.Age2 + inv.Age2,
        Age3: acc.Age3 + inv.Age3,
        Age4: acc.Age4 + inv.Age4,
        TotalBalance: acc.TotalBalance + inv.TotalBalance
      }),
      { TotalInvc: 0, Pmt: 0, CurrentAmt: 0, Age1: 0, Age2: 0, Age3: 0, Age4: 0, TotalBalance: 0 }
    );
  }, [invoices]);

  const handleExport = () => {
    if (!customer || invoices.length === 0) return;

    const headers = [
      "Invoice #", "Invoice Date", "Terms", "Invoice Total", "Payments",
      "Days Past Due", "Current", "1-30", "31-60", "61-90", "90+", "Balance"
    ];
    
    const rows = invoices.map(inv => [
      inv.InvcNum,
      inv.InvcDate || "",
      inv.Terms,
      inv.TotalInvc.toFixed(2),
      inv.Pmt.toFixed(2),
      inv.DaysPastDue,
      inv.CurrentAmt.toFixed(2),
      inv.Age1.toFixed(2),
      inv.Age2.toFixed(2),
      inv.Age3.toFixed(2),
      inv.Age4.toFixed(2),
      inv.TotalBalance.toFixed(2)
    ]);

    // Add totals row
    rows.push([
      "TOTAL", "", "",
      totals.TotalInvc.toFixed(2),
      totals.Pmt.toFixed(2),
      "",
      totals.CurrentAmt.toFixed(2),
      totals.Age1.toFixed(2),
      totals.Age2.toFixed(2),
      totals.Age3.toFixed(2),
      totals.Age4.toFixed(2),
      totals.TotalBalance.toFixed(2)
    ]);

    const csvContent = [
      `AR Aging Detail - ${customer.CustName} (${customer.CustId})`,
      "",
      headers.join(","),
      ...rows.map(row => row.join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `AR_Aging_${customer.CustId}_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-lg">
                {customer?.CustName || "Customer"} - Invoice Details
              </DialogTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Customer ID: {customer?.CustId} • {invoices.length} open invoice{invoices.length !== 1 ? 's' : ''}
              </p>
            </div>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleExport}
              disabled={loading || invoices.length === 0}
            >
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-auto mt-4">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : error ? (
            <div className="flex items-center justify-center py-12 text-destructive">
              {error}
            </div>
          ) : invoices.length === 0 ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground">
              No open invoices found for this customer.
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="w-[100px]">Invoice #</TableHead>
                    <TableHead className="w-[100px]">Date</TableHead>
                    <TableHead className="text-right w-[60px]">Terms</TableHead>
                    <TableHead className="text-right w-[100px]">Invoice Total</TableHead>
                    <TableHead className="text-right w-[90px]">Payments</TableHead>
                    <TableHead className="text-right w-[80px]">Days Past</TableHead>
                    <TableHead className="text-right w-[90px]">Current</TableHead>
                    <TableHead className="text-right w-[80px]">1-30</TableHead>
                    <TableHead className="text-right w-[80px]">31-60</TableHead>
                    <TableHead className="text-right w-[80px]">61-90</TableHead>
                    <TableHead className="text-right w-[80px]">90+</TableHead>
                    <TableHead className="text-right w-[100px]">Balance</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoices.map((inv, idx) => (
                    <TableRow key={`${inv.InvcNum}-${idx}`} className="h-7">
                      <TableCell className="font-mono text-xs py-1">{inv.InvcNum}</TableCell>
                      <TableCell className="text-xs py-1">{formatDate(inv.InvcDate)}</TableCell>
                      <TableCell className="text-right py-1">{inv.Terms}</TableCell>
                      <TableCell className="text-right py-1">{formatCurrency(inv.TotalInvc)}</TableCell>
                      <TableCell className="text-right py-1">{formatCurrency(inv.Pmt)}</TableCell>
                      <TableCell className={`text-right py-1 ${inv.DaysPastDue > 0 ? 'text-destructive' : 'text-muted-foreground'}`}>
                        {inv.DaysPastDue}
                      </TableCell>
                      <TableCell className="text-right py-1">{formatCurrency(inv.CurrentAmt)}</TableCell>
                      <TableCell className="text-right py-1">{formatCurrency(inv.Age1)}</TableCell>
                      <TableCell className="text-right py-1">{formatCurrency(inv.Age2)}</TableCell>
                      <TableCell className="text-right py-1">{formatCurrency(inv.Age3)}</TableCell>
                      <TableCell className="text-right py-1">{formatCurrency(inv.Age4)}</TableCell>
                      <TableCell className="text-right font-bold py-1">{formatCurrency(inv.TotalBalance)}</TableCell>
                    </TableRow>
                  ))}
                  {/* Totals Row */}
                  <TableRow className="bg-muted/70 font-bold border-t-2 h-8">
                    <TableCell className="py-1">TOTAL</TableCell>
                    <TableCell className="py-1"></TableCell>
                    <TableCell className="py-1"></TableCell>
                    <TableCell className="text-right py-1">{formatCurrency(totals.TotalInvc)}</TableCell>
                    <TableCell className="text-right py-1">{formatCurrency(totals.Pmt)}</TableCell>
                    <TableCell className="py-1"></TableCell>
                    <TableCell className="text-right py-1">{formatCurrency(totals.CurrentAmt)}</TableCell>
                    <TableCell className="text-right py-1">{formatCurrency(totals.Age1)}</TableCell>
                    <TableCell className="text-right py-1">{formatCurrency(totals.Age2)}</TableCell>
                    <TableCell className="text-right py-1">{formatCurrency(totals.Age3)}</TableCell>
                    <TableCell className="text-right py-1">{formatCurrency(totals.Age4)}</TableCell>
                    <TableCell className="text-right py-1">{formatCurrency(totals.TotalBalance)}</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}