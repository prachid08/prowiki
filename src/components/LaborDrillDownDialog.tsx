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
import { Download, Loader2, ArrowUp, ArrowDown, ArrowUpDown } from "lucide-react";
import { formatCurrency, formatNumber } from "@/utils/formatters";
import { loadEmployeesByCC, EmployeeData, CostCenterData } from "@/utils/laborDataProcessor";

interface LaborDrillDownDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  costCenter: CostCenterData | null;
  company: string;
  year: number;
  month: number;
  periodType: string;
  checkDate?: string;
  segmentDescription?: string;
}

export function LaborDrillDownDialog({ 
  open, 
  onOpenChange, 
  costCenter,
  company,
  year,
  month,
  periodType,
  checkDate,
  segmentDescription
}: LaborDrillDownDialogProps) {
  const [employees, setEmployees] = useState<EmployeeData[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sortColumn, setSortColumn] = useState<keyof EmployeeData | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc' | null>(null);

  // Month labels
  const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

  useEffect(() => {
    if (open && costCenter) {
      setLoading(true);
      setError(null);
      // Pass checkDate to filter employee data (undefined or 'ALL' means full period)
      const checkDateParam = checkDate && checkDate !== 'ALL' ? checkDate : undefined;
      loadEmployeesByCC(company, year, month, periodType, costCenter.cost_center, checkDateParam)
        .then((data) => {
          setEmployees(data);
          setLoading(false);
        })
        .catch((err) => {
          setError(err.message || "Failed to load employee details");
          setLoading(false);
        });
    } else {
      setEmployees([]);
    }
  }, [open, costCenter, company, year, month, periodType, checkDate]);

  const totals = useMemo(() => {
    return employees.reduce(
      (acc, emp) => ({
        gross: acc.gross + emp.gross,
        er_taxes: acc.er_taxes + emp.er_taxes,
        benefits: acc.benefits + emp.benefits,
        regular_hours: acc.regular_hours + emp.regular_hours,
        regular_dollars: acc.regular_dollars + emp.regular_dollars,
        ot_hours: acc.ot_hours + emp.ot_hours,
        ot_dollars: acc.ot_dollars + emp.ot_dollars
      }),
      { gross: 0, er_taxes: 0, benefits: 0, regular_hours: 0, regular_dollars: 0, ot_hours: 0, ot_dollars: 0 }
    );
  }, [employees]);

  // Sort handler
  const handleSort = (column: keyof EmployeeData) => {
    if (sortColumn === column) {
      if (sortDirection === 'asc') {
        setSortDirection('desc');
      } else if (sortDirection === 'desc') {
        setSortColumn(null);
        setSortDirection(null);
      }
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
  };

  // Sorted data
  const sortedEmployees = useMemo(() => {
    if (!sortColumn || !sortDirection) return employees;
    
    return [...employees].sort((a, b) => {
      const aVal = a[sortColumn];
      const bVal = b[sortColumn];
      
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
      }
      
      const strA = String(aVal).toLowerCase();
      const strB = String(bVal).toLowerCase();
      return sortDirection === 'asc' 
        ? strA.localeCompare(strB) 
        : strB.localeCompare(strA);
    });
  }, [employees, sortColumn, sortDirection]);

  // Sortable header component
  const SortableHeader = ({ column, label, align = 'left' }: { 
    column: keyof EmployeeData; 
    label: string; 
    align?: 'left' | 'right';
  }) => (
    <TableHead 
      className={`text-[#005596] font-semibold cursor-pointer hover:bg-gray-100 select-none whitespace-nowrap ${align === 'right' ? 'text-right' : ''}`}
      onClick={() => handleSort(column)}
    >
      <div className={`flex items-center gap-1 ${align === 'right' ? 'justify-end' : ''}`}>
        <span>{label}</span>
        {sortColumn === column ? (
          sortDirection === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />
        ) : (
          <ArrowUpDown className="h-3 w-3 opacity-30" />
        )}
      </div>
    </TableHead>
  );

  const handleExport = () => {
    if (!costCenter || employees.length === 0) return;

    const headers = [
      "Employee ID", "Gross Payroll", "ER Taxes", "Benefits", 
      "Reg Hours", "Reg Dollars", "OT Hours", "OT Dollars"
    ];
    
    const rows = employees.map(emp => [
      emp.employee_id,
      emp.gross.toFixed(2),
      emp.er_taxes.toFixed(2),
      emp.benefits.toFixed(2),
      emp.regular_hours.toFixed(1),
      emp.regular_dollars.toFixed(2),
      emp.ot_hours.toFixed(1),
      emp.ot_dollars.toFixed(2)
    ]);

    // Add totals row
    rows.push([
      "TOTAL",
      totals.gross.toFixed(2),
      totals.er_taxes.toFixed(2),
      totals.benefits.toFixed(2),
      totals.regular_hours.toFixed(1),
      totals.regular_dollars.toFixed(2),
      totals.ot_hours.toFixed(1),
      totals.ot_dollars.toFixed(2)
    ]);

    const title = segmentDescription 
      ? `${costCenter.cost_center} - ${segmentDescription}` 
      : costCenter.cost_center;

    const csvContent = [
      `Labor Detail - ${title}`,
      `${months[month - 1]} ${year} (${periodType})`,
      "",
      headers.join(","),
      ...rows.map(row => row.join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `Labor_${company}_${costCenter.cost_center}_${year}_${month}_${periodType}.csv`;
    link.click();
  };

  const title = segmentDescription 
    ? `${costCenter?.cost_center} - ${segmentDescription}` 
    : costCenter?.cost_center || "Cost Center";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[1200px] max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-lg text-[#005596]">
                Cost Center {title}
              </DialogTitle>
              <p className="text-sm text-muted-foreground mt-1">
                {employees.length} employee{employees.length !== 1 ? 's' : ''} for {
                  checkDate && checkDate !== 'ALL' 
                    ? new Date(checkDate + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
                    : `${months[month - 1]} ${year} (${periodType})`
                }
              </p>
            </div>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleExport}
              disabled={loading || employees.length === 0}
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
          ) : employees.length === 0 ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground">
              No employee data found for this cost center. Run a sync to populate employee-level data.
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <SortableHeader column="employee_id" label="Employee ID" />
                    <SortableHeader column="gross" label="Gross Payroll" align="right" />
                    <SortableHeader column="er_taxes" label="ER Taxes" align="right" />
                    <SortableHeader column="benefits" label="Benefits" align="right" />
                    <SortableHeader column="regular_hours" label="Reg Hours" align="right" />
                    <SortableHeader column="regular_dollars" label="Reg Dollars" align="right" />
                    <SortableHeader column="ot_hours" label="OT Hours" align="right" />
                    <SortableHeader column="ot_dollars" label="OT Dollars" align="right" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedEmployees.map((emp, idx) => (
                    <TableRow key={emp.employee_id} className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                      <TableCell className="font-mono text-sm">{emp.employee_id}</TableCell>
                      <TableCell className="text-right">{formatCurrency(emp.gross)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(emp.er_taxes)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(emp.benefits)}</TableCell>
                      <TableCell className="text-right">{formatNumber(emp.regular_hours, 1)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(emp.regular_dollars)}</TableCell>
                      <TableCell className="text-right">{formatNumber(emp.ot_hours, 1)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(emp.ot_dollars)}</TableCell>
                    </TableRow>
                  ))}
                  {/* Totals Row */}
                  <TableRow className="bg-gray-200 font-bold border-t-2">
                    <TableCell className="text-[#005596]">TOTAL</TableCell>
                    <TableCell className="text-right text-[#005596]">{formatCurrency(totals.gross)}</TableCell>
                    <TableCell className="text-right text-[#005596]">{formatCurrency(totals.er_taxes)}</TableCell>
                    <TableCell className="text-right text-[#005596]">{formatCurrency(totals.benefits)}</TableCell>
                    <TableCell className="text-right text-[#005596]">{formatNumber(totals.regular_hours, 1)}</TableCell>
                    <TableCell className="text-right text-[#005596]">{formatCurrency(totals.regular_dollars)}</TableCell>
                    <TableCell className="text-right text-[#005596]">{formatNumber(totals.ot_hours, 1)}</TableCell>
                    <TableCell className="text-right text-[#005596]">{formatCurrency(totals.ot_dollars)}</TableCell>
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