import { useState, useMemo } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { ArrowUp, ArrowDown, ArrowUpDown, Search } from "lucide-react";
import { ApAgingRecord } from "@/utils/financialDataProcessor";
import { ApAgingDrillDownDialog } from "./ApAgingDrillDownDialog";

interface ApAgingTableProps {
  data: ApAgingRecord[];
  company?: string;
}

type SortField = 'VendorName' | 'TermsCode' | 'CurAmtDue' | 'BalAge1' | 'BalAge2' | 'BalAge3' | 'BalAge4' | 'TotalBalance';
type SortDirection = 'asc' | 'desc';

export function ApAgingTable({ data, company }: ApAgingTableProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [sortField, setSortField] = useState<SortField>('TotalBalance');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [drillDownOpen, setDrillDownOpen] = useState(false);
  const [selectedVendor, setSelectedVendor] = useState<ApAgingRecord | null>(null);

  const formatCurrency = (value: number) => {
    if (value === 0) return "-";
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value);
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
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
          row.VendorName?.toLowerCase().includes(search) ||
          row.VendorID?.toLowerCase().includes(search)
      );
    }

    // Sort with hardened type handling
    const numericFields: SortField[] = ['CurAmtDue', 'BalAge1', 'BalAge2', 'BalAge3', 'BalAge4', 'TotalBalance'];
    const isNumericField = numericFields.includes(sortField);

    result.sort((a, b) => {
      const aRaw = a[sortField];
      const bRaw = b[sortField];
      
      // Handle null/undefined first
      const aIsNull = aRaw === null || aRaw === undefined || aRaw === '';
      const bIsNull = bRaw === null || bRaw === undefined || bRaw === '';
      
      if (aIsNull && bIsNull) return 0;
      if (aIsNull) return sortDirection === 'asc' ? 1 : -1;
      if (bIsNull) return sortDirection === 'asc' ? -1 : 1;
      
      // Numeric comparison with coercion
      if (isNumericField) {
        const aNum = Number(aRaw) || 0;
        const bNum = Number(bRaw) || 0;
        return sortDirection === 'asc' ? aNum - bNum : bNum - aNum;
      }
      
      // String comparison (for VendorName, TermsCode)
      const aStr = String(aRaw).toLowerCase();
      const bStr = String(bRaw).toLowerCase();
      const comparison = aStr.localeCompare(bStr);
      return sortDirection === 'asc' ? comparison : -comparison;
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

  // Calculate vendor counts per bucket
  const vendorCounts = useMemo(() => {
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
          placeholder="Search by vendor name or ID..."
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
                <SortableHeader field="VendorName">Vendor</SortableHeader>
              </TableHead>
              <TableHead className="w-[80px]">
                <SortableHeader field="TermsCode">Terms</SortableHeader>
              </TableHead>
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
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredAndSortedData.map((row, index) => (
              <TableRow 
                key={`${row.VendorID}-${row.TermsCode || ''}-${index}`}
                className="hover:bg-muted/30 h-7 cursor-pointer"
                onClick={() => {
                  setSelectedVendor(row);
                  setDrillDownOpen(true);
                }}
              >
                <TableCell className="font-mono text-xs py-1 whitespace-nowrap">{row.VendorID}</TableCell>
                <TableCell className="font-medium py-1 whitespace-nowrap">{row.VendorName}</TableCell>
                <TableCell className="py-1 whitespace-nowrap">{row.TermsCode || "-"}</TableCell>
                <TableCell className="text-right py-1 whitespace-nowrap">{formatCurrency(row.CurAmtDue)}</TableCell>
                <TableCell className="text-right py-1 whitespace-nowrap">{formatCurrency(row.BalAge1)}</TableCell>
                <TableCell className="text-right py-1 whitespace-nowrap">{formatCurrency(row.BalAge2)}</TableCell>
                <TableCell className="text-right py-1 whitespace-nowrap">{formatCurrency(row.BalAge3)}</TableCell>
                <TableCell className="text-right py-1 whitespace-nowrap">{formatCurrency(row.BalAge4)}</TableCell>
                <TableCell className="text-right font-bold py-1 whitespace-nowrap">{formatCurrency(row.TotalBalance)}</TableCell>
              </TableRow>
            ))}
            {/* Totals Row */}
            <TableRow className="bg-muted/70 font-bold border-t-2 h-7">
              <TableCell className="py-1"></TableCell>
              <TableCell className="py-1">TOTAL</TableCell>
              <TableCell className="py-1"></TableCell>
              <TableCell className="text-right py-1">{formatCurrency(totals.CurAmtDue)}</TableCell>
              <TableCell className="text-right py-1">{formatCurrency(totals.BalAge1)}</TableCell>
              <TableCell className="text-right py-1">{formatCurrency(totals.BalAge2)}</TableCell>
              <TableCell className="text-right py-1">{formatCurrency(totals.BalAge3)}</TableCell>
              <TableCell className="text-right py-1">{formatCurrency(totals.BalAge4)}</TableCell>
              <TableCell className="text-right py-1">{formatCurrency(totals.TotalBalance)}</TableCell>
            </TableRow>
            {/* Vendor Count Row */}
            <TableRow className="bg-muted/50 h-7">
              <TableCell className="py-1"></TableCell>
              <TableCell className="py-1 font-medium text-muted-foreground">VENDOR COUNT</TableCell>
              <TableCell className="py-1"></TableCell>
              <TableCell className="text-right py-1 text-muted-foreground">{vendorCounts.current}</TableCell>
              <TableCell className="text-right py-1 text-muted-foreground">{vendorCounts.age1}</TableCell>
              <TableCell className="text-right py-1 text-muted-foreground">{vendorCounts.age2}</TableCell>
              <TableCell className="text-right py-1 text-muted-foreground">{vendorCounts.age3}</TableCell>
              <TableCell className="text-right py-1 text-muted-foreground">{vendorCounts.age4}</TableCell>
              <TableCell className="text-right py-1 text-muted-foreground">{vendorCounts.total}</TableCell>
            </TableRow>
            {/* Percentage Row */}
            <TableRow className="bg-muted/30 h-7">
              <TableCell className="py-1"></TableCell>
              <TableCell className="py-1 font-medium text-muted-foreground">% OF TOTAL</TableCell>
              <TableCell className="py-1"></TableCell>
              <TableCell className="text-right py-1 text-muted-foreground">{totals.pctCurrent.toFixed(1)}%</TableCell>
              <TableCell className="text-right py-1 text-muted-foreground">{totals.pctAge1.toFixed(1)}%</TableCell>
              <TableCell className="text-right py-1 text-muted-foreground">{totals.pctAge2.toFixed(1)}%</TableCell>
              <TableCell className="text-right py-1 text-muted-foreground">{totals.pctAge3.toFixed(1)}%</TableCell>
              <TableCell className="text-right py-1 text-muted-foreground">{totals.pctAge4.toFixed(1)}%</TableCell>
              <TableCell className="text-right py-1 text-muted-foreground">100%</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>

      <ApAgingDrillDownDialog
        open={drillDownOpen}
        onOpenChange={setDrillDownOpen}
        vendor={selectedVendor}
        company={company}
      />
    </div>
  );
}
