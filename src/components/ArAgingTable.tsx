import { useState, useMemo, useEffect } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ArrowUp, ArrowDown, ArrowUpDown, Search, StickyNote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ArAgingRecord } from "@/utils/financialDataProcessor";
import { ArAgingDrillDownDialog } from "./ArAgingDrillDownDialog";
import { ArNotesDialog } from "./ArNotesDialog";
import { API_BASE_URL } from "@/config/api";

interface ArAgingTableProps {
  data: ArAgingRecord[];
  company?: string;
}

type SortField = 'CustName' | 'SalesRepName' | 'CreditLimit' | 'CurAmtDue' | 'BalAge1' | 'BalAge2' | 'BalAge3' | 'BalAge4' | 'TotalBalance';
type SortDirection = 'asc' | 'desc';

export function ArAgingTable({ data, company }: ArAgingTableProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [sortField, setSortField] = useState<SortField>('TotalBalance');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [drillDownOpen, setDrillDownOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<ArAgingRecord | null>(null);
  const [notesOpen, setNotesOpen] = useState(false);
  const [notesCustomer, setNotesCustomer] = useState<{ id: string; name: string } | null>(null);
  const [customersWithNotes, setCustomersWithNotes] = useState<Set<string>>(new Set());

  const formatCurrency = (value: number) => {
    if (value === 0) return "-";
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value);
  };

  // Fetch customers with notes to show indicator
  const fetchCustomersWithNotes = async () => {
    try {
      const entityCode = company?.toUpperCase() === 'PAS' ? 'PAS' : (company?.toUpperCase() || 'PAS');
      const response = await fetch(`${API_BASE_URL}/api/ar/notes/customers?entity_code=${entityCode}`);
      if (response.ok) {
        const data = await response.json();
        setCustomersWithNotes(new Set(data.customer_ids || []));
      }
    } catch (err) {
      console.error('[ArAgingTable] Error fetching customers with notes:', err);
    }
  };

  useEffect(() => {
    fetchCustomersWithNotes();
  }, [company]);

  const handleOpenNotes = (e: React.MouseEvent, custId: string, custName: string) => {
    e.stopPropagation();
    setNotesCustomer({ id: custId, name: custName });
    setNotesOpen(true);
  };

  const handleNotesClose = (open: boolean) => {
    setNotesOpen(open);
    if (!open) {
      // Refresh the customers with notes indicator
      fetchCustomersWithNotes();
    }
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const filteredAndSortedData = useMemo(() => {
    let result = [...data];

    // Filter
    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      result = result.filter(
        (row) =>
          row.CustName?.toLowerCase().includes(search) ||
          row.CustId?.toLowerCase().includes(search) ||
          row.SalesRepName?.toLowerCase().includes(search)
      );
    }

    // Sort
    result.sort((a, b) => {
      let aVal = a[sortField];
      let bVal = b[sortField];
      
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        aVal = aVal?.toLowerCase() || '';
        bVal = bVal?.toLowerCase() || '';
      }
      
      if (aVal === null || aVal === undefined) aVal = sortDirection === 'asc' ? Infinity : -Infinity;
      if (bVal === null || bVal === undefined) bVal = sortDirection === 'asc' ? Infinity : -Infinity;
      
      if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  }, [data, searchTerm, sortField, sortDirection]);

  // Calculate totals and percentages
  const totals = useMemo(() => {
    const sums = filteredAndSortedData.reduce(
      (acc, row) => ({
        CurAmtDue: acc.CurAmtDue + row.CurAmtDue,
        BalAge1: acc.BalAge1 + row.BalAge1,
        BalAge2: acc.BalAge2 + row.BalAge2,
        BalAge3: acc.BalAge3 + row.BalAge3,
        BalAge4: acc.BalAge4 + row.BalAge4,
        TotalBalance: acc.TotalBalance + row.TotalBalance
      }),
      { CurAmtDue: 0, BalAge1: 0, BalAge2: 0, BalAge3: 0, BalAge4: 0, TotalBalance: 0 }
    );
    
    const total = sums.TotalBalance || 1; // Avoid divide by zero
    return {
      ...sums,
      pctCurrent: (sums.CurAmtDue / total) * 100,
      pctAge1: (sums.BalAge1 / total) * 100,
      pctAge2: (sums.BalAge2 / total) * 100,
      pctAge3: (sums.BalAge3 / total) * 100,
      pctAge4: (sums.BalAge4 / total) * 100,
    };
  }, [filteredAndSortedData]);

  // Calculate customer counts per bucket
  const customerCounts = useMemo(() => {
    return {
      current: filteredAndSortedData.filter(row => row.CurAmtDue > 0).length,
      age1: filteredAndSortedData.filter(row => row.BalAge1 > 0).length,
      age2: filteredAndSortedData.filter(row => row.BalAge2 > 0).length,
      age3: filteredAndSortedData.filter(row => row.BalAge3 > 0).length,
      age4: filteredAndSortedData.filter(row => row.BalAge4 > 0).length,
      total: filteredAndSortedData.length
    };
  }, [filteredAndSortedData]);

  const SortableHeader = ({ field, children, align = 'left' }: { 
    field: SortField; 
    children: React.ReactNode;
    align?: 'left' | 'right';
  }) => (
    <div 
      className={`flex items-center gap-1 cursor-pointer hover:text-[#005596] select-none ${align === 'right' ? 'justify-end' : ''}`}
      onClick={() => handleSort(field)}
    >
      <span className="font-semibold">{children}</span>
      {sortField === field ? (
        sortDirection === 'asc' ? (
          <ArrowUp className="h-4 w-4" />
        ) : (
          <ArrowDown className="h-4 w-4" />
        )
      ) : (
        <ArrowUpDown className="h-4 w-4 opacity-30" />
      )}
    </div>
  );


  return (
    <div className="space-y-4">
      {/* Search */}
      <div className="flex items-center space-x-2">
        <Search className="h-4 w-4 text-muted-foreground" />
  <Input
    placeholder="Search by customer, ID, or sales rep..."
    value={searchTerm}
    onChange={(e) => setSearchTerm(e.target.value)}
    className="max-w-sm"
  />
</div>

      {/* Table */}
      <div className="rounded-md border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="w-[80px]">ID</TableHead>
              <TableHead className="min-w-[200px]">
                <SortableHeader field="CustName">Customer</SortableHeader>
              </TableHead>
              <TableHead className="w-[120px]">
                <SortableHeader field="SalesRepName">Sales Rep</SortableHeader>
              </TableHead>
              <TableHead className="text-right w-[100px]">
                <SortableHeader field="CreditLimit" align="right">Limit</SortableHeader>
              </TableHead>
              <TableHead className="w-[80px]">Terms</TableHead>
              <TableHead className="text-center w-[60px]">Hold</TableHead>
              <TableHead className="text-right w-[100px]">
                <SortableHeader field="CurAmtDue" align="right">Current</SortableHeader>
              </TableHead>
              <TableHead className="text-right w-[100px]">
                <SortableHeader field="BalAge1" align="right">1-30</SortableHeader>
              </TableHead>
              <TableHead className="text-right w-[100px]">
                <SortableHeader field="BalAge2" align="right">31-60</SortableHeader>
              </TableHead>
              <TableHead className="text-right w-[100px]">
                <SortableHeader field="BalAge3" align="right">61-90</SortableHeader>
              </TableHead>
              <TableHead className="text-right w-[100px]">
                <SortableHeader field="BalAge4" align="right">90+</SortableHeader>
              </TableHead>
              <TableHead className="text-right w-[120px]">
                <SortableHeader field="TotalBalance" align="right">Total</SortableHeader>
              </TableHead>
              <TableHead className="w-[50px] text-center">Notes</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredAndSortedData.map((row, index) => (
              <TableRow 
                key={row.CustId || index} 
                className="hover:bg-muted/30 h-7 cursor-pointer"
                onClick={() => {
                  setSelectedCustomer(row);
                  setDrillDownOpen(true);
                }}
              >
                <TableCell className="font-mono text-xs py-1 whitespace-nowrap">{row.CustId}</TableCell>
                <TableCell className="font-medium py-1 whitespace-nowrap">{row.CustName}</TableCell>
                <TableCell className="text-muted-foreground py-1 whitespace-nowrap">{row.SalesRepName || "-"}</TableCell>
                <TableCell className="text-right py-1 whitespace-nowrap">{formatCurrency(row.CreditLimit)}</TableCell>
                <TableCell className="py-1 whitespace-nowrap">{row.TermsCode || "-"}</TableCell>
                <TableCell className="text-center py-1 whitespace-nowrap">
                  {row.CreditHold && (
                    <Badge variant="destructive" className="text-xs">
                      HOLD
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="text-right py-1 whitespace-nowrap">{formatCurrency(row.CurAmtDue)}</TableCell>
                <TableCell className="text-right py-1 whitespace-nowrap">{formatCurrency(row.BalAge1)}</TableCell>
                <TableCell className="text-right py-1 whitespace-nowrap">{formatCurrency(row.BalAge2)}</TableCell>
                <TableCell className="text-right py-1 whitespace-nowrap">{formatCurrency(row.BalAge3)}</TableCell>
                <TableCell className="text-right py-1 whitespace-nowrap">{formatCurrency(row.BalAge4)}</TableCell>
                <TableCell className="text-right font-bold py-1 whitespace-nowrap">{formatCurrency(row.TotalBalance)}</TableCell>
                <TableCell className="text-center py-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0"
                    onClick={(e) => handleOpenNotes(e, row.CustId, row.CustName)}
                  >
                    <StickyNote 
                      className={`h-4 w-4 ${
                        customersWithNotes.has(row.CustId) 
                          ? 'text-[#00B259]' 
                          : 'text-muted-foreground'
                      }`} 
                    />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {/* Totals Row */}
            <TableRow className="bg-muted/70 font-bold border-t-2 h-7">
              <TableCell className="py-1"></TableCell>
              <TableCell className="py-1">TOTAL</TableCell>
              <TableCell className="py-1"></TableCell>
              <TableCell className="py-1"></TableCell>
              <TableCell className="py-1"></TableCell>
              <TableCell className="py-1"></TableCell>
              <TableCell className="text-right py-1">{formatCurrency(totals.CurAmtDue)}</TableCell>
              <TableCell className="text-right py-1">{formatCurrency(totals.BalAge1)}</TableCell>
              <TableCell className="text-right py-1">{formatCurrency(totals.BalAge2)}</TableCell>
              <TableCell className="text-right py-1">{formatCurrency(totals.BalAge3)}</TableCell>
              <TableCell className="text-right py-1">{formatCurrency(totals.BalAge4)}</TableCell>
              <TableCell className="text-right py-1">{formatCurrency(totals.TotalBalance)}</TableCell>
              <TableCell className="py-1"></TableCell>
            </TableRow>
            {/* Customer Count Row */}
            <TableRow className="bg-muted/50 h-7">
              <TableCell className="py-1"></TableCell>
              <TableCell className="py-1 font-medium text-muted-foreground">CUSTOMER COUNT</TableCell>
              <TableCell className="py-1"></TableCell>
              <TableCell className="py-1"></TableCell>
              <TableCell className="py-1"></TableCell>
              <TableCell className="py-1"></TableCell>
              <TableCell className="text-right py-1 text-muted-foreground">{customerCounts.current}</TableCell>
              <TableCell className="text-right py-1 text-muted-foreground">{customerCounts.age1}</TableCell>
              <TableCell className="text-right py-1 text-muted-foreground">{customerCounts.age2}</TableCell>
              <TableCell className="text-right py-1 text-muted-foreground">{customerCounts.age3}</TableCell>
              <TableCell className="text-right py-1 text-muted-foreground">{customerCounts.age4}</TableCell>
              <TableCell className="text-right py-1 text-muted-foreground">{customerCounts.total}</TableCell>
              <TableCell className="py-1"></TableCell>
            </TableRow>
            {/* Percentage Row */}
            <TableRow className="bg-muted/30 h-7">
              <TableCell className="py-1"></TableCell>
              <TableCell className="py-1 font-medium text-muted-foreground">% OF TOTAL</TableCell>
              <TableCell className="py-1"></TableCell>
              <TableCell className="py-1"></TableCell>
              <TableCell className="py-1"></TableCell>
              <TableCell className="py-1"></TableCell>
              <TableCell className="text-right py-1 text-muted-foreground">{totals.pctCurrent.toFixed(1)}%</TableCell>
              <TableCell className="text-right py-1 text-muted-foreground">{totals.pctAge1.toFixed(1)}%</TableCell>
              <TableCell className="text-right py-1 text-muted-foreground">{totals.pctAge2.toFixed(1)}%</TableCell>
              <TableCell className="text-right py-1 text-muted-foreground">{totals.pctAge3.toFixed(1)}%</TableCell>
              <TableCell className="text-right py-1 text-muted-foreground">{totals.pctAge4.toFixed(1)}%</TableCell>
              <TableCell className="text-right py-1 text-muted-foreground">100%</TableCell>
              <TableCell className="py-1"></TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>

      <ArAgingDrillDownDialog
        open={drillDownOpen}
        onOpenChange={setDrillDownOpen}
        customer={selectedCustomer}
        company={company}
      />

      {notesCustomer && (
        <ArNotesDialog
          open={notesOpen}
          onOpenChange={handleNotesClose}
          customerId={notesCustomer.id}
          customerName={notesCustomer.name}
          entityCode={company?.toUpperCase() === 'PAS' ? 'PAS' : (company?.toUpperCase() || 'PAS')}
        />
      )}
    </div>
  );
}
