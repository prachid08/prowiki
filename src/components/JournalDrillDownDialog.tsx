import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Download, Loader2 } from 'lucide-react';
import { loadJournalDrillDown } from '@/utils/loadFinancialData';
import { exportJournalEntriesToCSV } from '@/utils/exportUtils';
import { formatCurrencyWithCents } from '@/utils/formatters';
import { useToast } from '@/hooks/use-toast';

export interface JournalEntry {
  CompId: string;
  LinkID: string;
  PostRun: string;
  EntryDate: string;
  Reference: string;
  JEDescription: string;
  SourceCode: string;
  AcctId: string;
  AcctName: string;
  AcctType: string;
  AcctClass: string;
  Period: number;
  Year: number;
  DebitAmt: number;
  CreditAmt: number;
  Amount: number;
}

interface JournalDrillDownDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  company: string;
  year: number;
  period: number;
  acctId?: string;
  acctType?: string;
  originalAccountTypes?: string[];
  acctTypeIdRange?: { min: number; max: number };
  acctTypeIdExact?: number;
  acctNamePattern?: string;
  cellDescription: string;
  expectedValue?: number;
}

export function JournalDrillDownDialog({
  open,
  onOpenChange,
  company,
  year,
  period,
  acctId,
  acctType,
  originalAccountTypes,
  acctTypeIdRange,
  acctTypeIdExact,
  acctNamePattern,
  cellDescription,
  expectedValue
}: JournalDrillDownDialogProps) {
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (open) {
      loadEntries();
    }
  }, [open, company, year, period, acctId, acctType, originalAccountTypes, acctTypeIdRange, acctTypeIdExact, acctNamePattern]);

  const loadEntries = async () => {
    setLoading(true);
    try {
      const data = await loadJournalDrillDown(
        company, 
        year, 
        period, 
        acctId, 
        originalAccountTypes && originalAccountTypes.length > 0 ? undefined : acctType,
        originalAccountTypes,
        acctTypeIdRange,
        acctTypeIdExact,
        acctNamePattern
      );
      setEntries(data);
    } catch (error) {
      console.error('Error loading journal entries:', error);
      toast({
        title: "Error",
        description: "Failed to load transaction details. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleExport = () => {
    try {
      exportJournalEntriesToCSV(entries, {
        company,
        year,
        period,
        description: cellDescription,
        acctId,
        acctType
      });
      toast({
        title: "Success",
        description: "Transaction details exported to CSV"
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to export data",
        variant: "destructive"
      });
    }
  };

  // Calculate totals
  const totalDebits = entries.reduce((sum, entry) => sum + (entry.DebitAmt || 0), 0);
  const totalCredits = entries.reduce((sum, entry) => sum + (entry.CreditAmt || 0), 0);
  const netAmount = totalDebits - totalCredits;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[95vw] max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Transaction Details: {cellDescription}</DialogTitle>
          <DialogDescription>
            Company: {company} | Year: {year} | Period: {period}
            {acctId ? ` | Account: ${acctId}` : 
             acctNamePattern ? ` | Filter: AcctName contains "${acctNamePattern}"` :
             acctTypeIdExact !== undefined ? ` | AcctTypeId: ${acctTypeIdExact}` :
             acctTypeIdRange ? ` | AcctTypeId: ${acctTypeIdRange.min}-${acctTypeIdRange.max}` :
             originalAccountTypes && originalAccountTypes.length > 1 ? ` (${originalAccountTypes.length} account types combined)` : 
             acctType ? ` | Account Type: ${acctType}` : ''}
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <span className="ml-2 text-muted-foreground">Loading transaction details...</span>
          </div>
        ) : entries.length === 0 ? (
          <div className="flex items-center justify-center py-12 text-muted-foreground">
            No transactions found for this account.
          </div>
        ) : (
          <>
            <div className="flex justify-between items-center mb-2">
              <div className="text-sm text-muted-foreground">
                {entries.length} transaction{entries.length !== 1 ? 's' : ''} found
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExport}
              >
                <Download className="h-4 w-4 mr-2" />
                Export CSV
              </Button>
            </div>

            <ScrollArea className="border rounded-md h-[calc(90vh-280px)] min-h-[300px] w-full">
              <Table className="min-w-[1450px]">
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[55px]">Database</TableHead>
                    <TableHead className="w-[90px]">Entry Date</TableHead>
                    <TableHead className="w-[70px]">Post Run</TableHead>
                    <TableHead className="w-[100px]">Reference</TableHead>
                    <TableHead className="w-[180px]">Description</TableHead>
                    <TableHead className="w-[70px]">Source</TableHead>
                    <TableHead className="w-[90px]">Account ID</TableHead>
                    <TableHead className="w-[150px]">Account Name</TableHead>
                    <TableHead className="w-[130px]">Account Type</TableHead>
                    <TableHead className="text-right w-[105px]">Debit</TableHead>
                    <TableHead className="text-right w-[105px]">Credit</TableHead>
                    <TableHead className="text-right w-[105px]">Net Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {entries.map((entry, index) => (
                    <TableRow key={`${entry.LinkID}-${entry.PostRun}-${index}`}>
                      <TableCell className="text-sm font-mono">{entry.CompId}</TableCell>
                      <TableCell className="text-sm">
                        {new Date(entry.EntryDate).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-sm font-mono">{entry.PostRun}</TableCell>
                      <TableCell className="text-sm">{entry.Reference}</TableCell>
                      <TableCell className="text-sm">{entry.JEDescription}</TableCell>
                      <TableCell className="text-sm">{entry.SourceCode}</TableCell>
                      <TableCell className="text-sm font-mono">{entry.AcctId}</TableCell>
                      <TableCell className="text-sm">{entry.AcctName}</TableCell>
                      <TableCell className="text-sm">{entry.AcctType}</TableCell>
                      <TableCell className="text-right text-sm font-mono">
                        {entry.DebitAmt !== 0 ? formatCurrencyWithCents(entry.DebitAmt) : ''}
                      </TableCell>
                      <TableCell className="text-right text-sm font-mono">
                        {entry.CreditAmt !== 0 ? formatCurrencyWithCents(entry.CreditAmt) : ''}
                      </TableCell>
                      <TableCell className="text-right text-sm font-mono">
                        {formatCurrencyWithCents(entry.Amount)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
            
            {/* Totals section - always visible */}
            <div className="border rounded-md mt-2 bg-muted/50">
              <Table>
                <TableBody>
                  <TableRow className="font-semibold hover:bg-muted/50">
                    <TableCell colSpan={9} className="text-right py-2">Totals:</TableCell>
                    <TableCell className="text-right font-mono w-[105px] py-2">
                      {formatCurrencyWithCents(totalDebits)}
                    </TableCell>
                    <TableCell className="text-right font-mono w-[105px] py-2">
                      {formatCurrencyWithCents(totalCredits)}
                    </TableCell>
                    <TableCell className="text-right font-mono w-[105px] py-2">
                      {formatCurrencyWithCents(netAmount)}
                    </TableCell>
                  </TableRow>
                  {expectedValue !== undefined && Math.abs(netAmount - expectedValue) > 0.01 && (
                    <TableRow className="hover:bg-muted/50">
                      <TableCell colSpan={12} className="text-center py-2 text-sm text-amber-600">
                        ⚠️ Note: Total ({formatCurrencyWithCents(netAmount)}) differs from cell value ({formatCurrencyWithCents(expectedValue)})
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
