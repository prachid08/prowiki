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
import { ApAgingRecord, ApAgingInvoice, loadApAgingDrillDown } from "@/utils/financialDataProcessor";

interface ApAgingDrillDownDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vendor: ApAgingRecord | null;
  company?: string;
}

export function ApAgingDrillDownDialog({ 
  open, 
  onOpenChange, 
  vendor,
  company 
}: ApAgingDrillDownDialogProps) {
  const [invoices, setInvoices] = useState<ApAgingInvoice[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open && vendor) {
      setLoading(true);
      setError(null);
      loadApAgingDrillDown(vendor.VendorID, company)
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
  }, [open, vendor, company]);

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
        InvoiceTotal: acc.InvoiceTotal + inv.InvoiceTotal,
        CurrentAmt: acc.CurrentAmt + inv.CurrentAmt,
        Age1: acc.Age1 + inv.Age1,
        Age2: acc.Age2 + inv.Age2,
        Age3: acc.Age3 + inv.Age3,
        Age4: acc.Age4 + inv.Age4,
        TotalBalance: acc.TotalBalance + inv.TotalBalance
      }),
      { InvoiceTotal: 0, CurrentAmt: 0, Age1: 0, Age2: 0, Age3: 0, Age4: 0, TotalBalance: 0 }
    );
  }, [invoices]);

  const handleExport = () => {
    if (!vendor || invoices.length === 0) return;

    const headers = [
      "Invoice #", "Invoice Date", "Terms", "Net Due Date", "Days Past Due", 
      "Invoice Total", "Current", "1-30", "31-60", "61-90", "90+", "Balance"
    ];
    
    const rows = invoices.map(inv => [
      inv.InvoiceNum,
      inv.InvoiceDate || "",
      inv.TermsCode,
      inv.NetDueDate || "",
      inv.DaysPastDue,
      inv.InvoiceTotal.toFixed(2),
      inv.CurrentAmt.toFixed(2),
      inv.Age1.toFixed(2),
      inv.Age2.toFixed(2),
      inv.Age3.toFixed(2),
      inv.Age4.toFixed(2),
      inv.TotalBalance.toFixed(2)
    ]);

    // Add totals row
    rows.push([
      "TOTAL", "", "", "", "",
      totals.InvoiceTotal.toFixed(2),
      totals.CurrentAmt.toFixed(2),
      totals.Age1.toFixed(2),
      totals.Age2.toFixed(2),
      totals.Age3.toFixed(2),
      totals.Age4.toFixed(2),
      totals.TotalBalance.toFixed(2)
    ]);

    const csvContent = [
      `AP Aging Detail - ${vendor.VendorName} (${vendor.VendorID})`,
      "",
      headers.join(","),
      ...rows.map(row => row.join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `AP_Aging_${vendor.VendorID}_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-lg">
                {vendor?.VendorName || "Vendor"} - Invoice Details
              </DialogTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Vendor ID: {vendor?.VendorID} • {invoices.length} open invoice{invoices.length !== 1 ? 's' : ''}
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
              No open invoices found for this vendor.
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="w-[100px]">Invoice #</TableHead>
                    <TableHead className="w-[100px]">Invoice Date</TableHead>
                    <TableHead className="w-[60px]">Terms</TableHead>
                    <TableHead className="w-[100px]">Net Due</TableHead>
                    <TableHead className="text-right w-[80px]">Days Past</TableHead>
                    <TableHead className="text-right w-[100px]">Invoice Total</TableHead>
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
                    <TableRow key={`${inv.InvoiceNum}-${idx}`} className="h-7">
                      <TableCell className="font-mono text-xs py-1">{inv.InvoiceNum}</TableCell>
                      <TableCell className="text-xs py-1">{formatDate(inv.InvoiceDate)}</TableCell>
                      <TableCell className="py-1">{inv.TermsCode}</TableCell>
                      <TableCell className="text-xs py-1">{formatDate(inv.NetDueDate)}</TableCell>
                      <TableCell className={`text-right py-1 ${inv.DaysPastDue > 0 ? 'text-destructive' : 'text-muted-foreground'}`}>
                        {inv.DaysPastDue}
                      </TableCell>
                      <TableCell className="text-right py-1">{formatCurrency(inv.InvoiceTotal)}</TableCell>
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
                    <TableCell className="py-1"></TableCell>
                    <TableCell className="py-1"></TableCell>
                    <TableCell className="text-right py-1">{formatCurrency(totals.InvoiceTotal)}</TableCell>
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
