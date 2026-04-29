import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ArrowUpDown, Search, Download, FileText } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { formatCurrency, formatCurrencyWithCents } from "@/utils/formatters";
import type { BackOrder } from "@/utils/salesDataProcessor";

interface BackOrdersReportProps {
  data: BackOrder[];
}

type SortField = 'TransID' | 'PartId' | 'CustName' | 'QtyOrdSell' | 'QtyShipSell' | 'QtyBackordSell' | 'BackorderValue' | 'RepName' | 'PostRun';
type SortDirection = 'asc' | 'desc';

export function BackOrdersReport({ data }: BackOrdersReportProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [sortField, setSortField] = useState<SortField>('BackorderValue');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const { toast } = useToast();

  // Filter and sort data
  const filteredData = useMemo(() => {
    let filtered = data.filter(item => {
      const searchLower = searchTerm.toLowerCase();
      return (
        item.TransID?.toLowerCase().includes(searchLower) ||
        item.PartId?.toLowerCase().includes(searchLower) ||
        item.ItemDesc?.toLowerCase().includes(searchLower) ||
        item.RepName?.toLowerCase().includes(searchLower) ||
        item.CustName?.toLowerCase().includes(searchLower)
      );
    });

    // Sort
    filtered.sort((a, b) => {
      let aVal = a[sortField];
      let bVal = b[sortField];
      
      if (typeof aVal === 'string') aVal = aVal.toLowerCase();
      if (typeof bVal === 'string') bVal = bVal.toLowerCase();
      
      if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });

    return filtered;
  }, [data, searchTerm, sortField, sortDirection]);

  // Calculate summary metrics
  const summaryMetrics = useMemo(() => {
    const totalLines = filteredData.length;
    const totalBackorderValue = filteredData.reduce((sum, item) => sum + (item.BackorderValue || 0), 0);
    const uniqueItems = new Set(filteredData.map(item => item.PartId)).size;
    const uniqueSalesOrders = new Set(filteredData.map(item => item.TransID)).size;
    
    // Group quantities by UoM
    const qtyByUoM: Record<string, number> = {};
    filteredData.forEach(item => {
      const uom = item.UnitsSell || 'UNKNOWN';
      qtyByUoM[uom] = (qtyByUoM[uom] || 0) + (item.QtyBackordSell || 0);
    });
    
    return {
      totalLines,
      totalBackorderValue,
      qtyByUoM,
      uniqueItems,
      uniqueSalesOrders
    };
  }, [filteredData]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const escapeCSVField = (field: any): string => {
    const str = String(field ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const exportToCSV = () => {
    const headers = ['SO #', 'Line #', 'Item', 'Description', 'Customer', 'UoM', 'Qty Ordered', 'Qty Shipped', 'Qty Backordered', 'Unit Price', 'Backorder Value', 'Rep Name', 'Post Run'];
    const rows = filteredData.map(item => [
      item.TransID,
      item.EntryNum,
      item.PartId,
      item.ItemDesc,
      item.CustName,
      item.UnitsSell,
      item.QtyOrdSell,
      item.QtyShipSell,
      item.QtyBackordSell,
      (item.UnitPriceSell || 0).toFixed(2),
      item.BackorderValue,
      item.RepName,
      item.PostRun
    ]);
    
    const csvContent = [
      headers.map(h => escapeCSVField(h)).join(','),
      ...rows.map(row => row.map(cell => escapeCSVField(cell)).join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `backorders_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
    
    toast({ title: "Export Complete", description: "Back orders exported to CSV" });
  };

  const exportToPDF = async () => {
    const { default: jsPDF } = await import('jspdf');
    const { default: autoTable } = await import('jspdf-autotable');
    
    const doc = new jsPDF({ orientation: 'landscape' });
    
    // Title
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('Back Orders Report', 14, 15);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 22);
    doc.text(`Total Lines: ${filteredData.length} | Total Value: ${formatCurrency(summaryMetrics.totalBackorderValue)}`, 14, 28);
    
    const headers = ['SO #', 'Line', 'Item', 'Description', 'Customer', 'UoM', 'Qty Ord', 'Qty Ship', 'Qty B/O', 'Unit Price', 'B/O Value', 'Rep', 'Post Run'];
    const rows = filteredData.map(item => [
      item.TransID || '',
      item.EntryNum || '',
      item.PartId || '',
      (item.ItemDesc || '').substring(0, 30),
      (item.CustName || '').substring(0, 25),
      item.UnitsSell || '',
      item.QtyOrdSell?.toLocaleString() || '',
      item.QtyShipSell?.toLocaleString() || '',
      item.QtyBackordSell?.toLocaleString() || '',
      formatCurrencyWithCents(item.UnitPriceSell || 0),
      formatCurrency(item.BackorderValue || 0),
      (item.RepName || '').substring(0, 15),
      item.PostRun || ''
    ]);
    
    autoTable(doc, {
      head: [headers],
      body: rows,
      startY: 34,
      theme: 'plain',
      styles: {
        fontSize: 7,
        cellPadding: { top: 2, right: 2, bottom: 2, left: 2 },
        lineWidth: 0,
      },
      headStyles: {
        fillColor: [255, 255, 255],
        textColor: [0, 0, 0],
        fontStyle: 'bold',
        fontSize: 8,
      },
      didDrawCell: (data) => {
        // Bold line under header
        if (data.section === 'head' && data.row.index === 0) {
          const { x, y, width, height } = data.cell;
          doc.setLineWidth(0.5);
          doc.setDrawColor(0, 0, 0);
          doc.line(x, y + height, x + width, y + height);
        }
        // Thin line between body rows
        if (data.section === 'body') {
          const { x, y, width, height } = data.cell;
          doc.setLineWidth(0.1);
          doc.setDrawColor(180, 180, 180);
          doc.line(x, y + height, x + width, y + height);
        }
      },
    });
    
    doc.save(`backorders_${new Date().toISOString().split('T')[0]}.pdf`);
    toast({ title: "Export Complete", description: "Back orders exported to PDF" });
  };

  const SortButton = ({ field, children }: { field: SortField; children: React.ReactNode }) => (
    <Button
      variant="ghost"
      size="sm"
      className="h-8 px-1 font-semibold hover:bg-gray-100 whitespace-nowrap"
      onClick={() => handleSort(field)}
    >
      {children}
      <ArrowUpDown className="ml-1 h-3 w-3 flex-shrink-0" />
    </Button>
  );

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="flex flex-wrap gap-3">
        {/* Card 1: Sales Orders */}
        <Card className="bg-gray-100 flex-1">
          <CardContent className="p-3">
            <div className="text-xs text-gray-600">Sales Orders</div>
            <div className="text-lg font-semibold text-gray-700">{summaryMetrics.uniqueSalesOrders.toLocaleString()}</div>
          </CardContent>
        </Card>
        {/* Card 2: Lines */}
        <Card className="bg-gray-100 flex-1">
          <CardContent className="p-3">
            <div className="text-xs text-gray-600">Lines</div>
            <div className="text-lg font-semibold text-gray-700">{summaryMetrics.totalLines.toLocaleString()}</div>
          </CardContent>
        </Card>
        {/* Card 3: Value */}
        <Card className="bg-gray-100 flex-1">
          <CardContent className="p-3">
            <div className="text-xs text-gray-600">Value</div>
            <div className="text-lg font-semibold text-gray-700">{formatCurrency(summaryMetrics.totalBackorderValue)}</div>
          </CardContent>
        </Card>
        {/* Cards 4+: Individual UoM cards */}
        {Object.entries(summaryMetrics.qtyByUoM)
          .sort(([, a], [, b]) => b - a)
          .map(([uom, qty]) => (
            <Card key={uom} className="bg-gray-100 flex-1">
              <CardContent className="p-3">
                <div className="text-xs text-gray-600">{uom}</div>
                <div className="text-lg font-semibold text-gray-700">
                  {qty.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                </div>
              </CardContent>
            </Card>
          ))}
      </div>

      {/* Main Table Card */}
      <Card className="border-l-4 border-[#00B259] shadow-lg bg-white">
        <CardHeader className="border-b bg-gray-50 flex flex-row items-center justify-between">
          <CardTitle className="text-[#005596]">Back Orders</CardTitle>
          <div className="flex items-center gap-4">
            <div className="relative">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by item, SO #, rep..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8 w-64"
              />
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-9 w-9 p-0">
                  <Download className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="bg-white">
                <DropdownMenuItem onClick={exportToCSV}>
                  <FileText className="mr-2 h-4 w-4" />
                  Export CSV
                </DropdownMenuItem>
                <DropdownMenuItem onClick={exportToPDF}>
                  <FileText className="mr-2 h-4 w-4" />
                  Export PDF
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="max-h-[600px] overflow-auto">
            <Table className="w-full">
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead className="sticky top-0 bg-gray-50 z-10 shadow-sm whitespace-nowrap">
                    <SortButton field="TransID">SO #</SortButton>
                  </TableHead>
                  <TableHead className="sticky top-0 bg-gray-50 z-10 shadow-sm whitespace-nowrap text-center">Line #</TableHead>
                  <TableHead className="sticky top-0 bg-gray-50 z-10 shadow-sm whitespace-nowrap">
                    <SortButton field="PartId">Item</SortButton>
                  </TableHead>
                  <TableHead className="sticky top-0 bg-gray-50 z-10 shadow-sm whitespace-nowrap max-w-[200px]">Description</TableHead>
                  <TableHead className="sticky top-0 bg-gray-50 z-10 shadow-sm whitespace-nowrap max-w-[180px]">
                    <SortButton field="CustName">Customer</SortButton>
                  </TableHead>
                  <TableHead className="sticky top-0 bg-gray-50 z-10 shadow-sm whitespace-nowrap text-center">UoM</TableHead>
                  <TableHead className="sticky top-0 bg-gray-50 z-10 shadow-sm whitespace-nowrap text-right">
                    <SortButton field="QtyOrdSell">Qty Ord</SortButton>
                  </TableHead>
                  <TableHead className="sticky top-0 bg-gray-50 z-10 shadow-sm whitespace-nowrap text-right">
                    <SortButton field="QtyShipSell">Qty Ship</SortButton>
                  </TableHead>
                  <TableHead className="sticky top-0 bg-gray-50 z-10 shadow-sm whitespace-nowrap text-right">
                    <SortButton field="QtyBackordSell">Qty B/O</SortButton>
                  </TableHead>
                  <TableHead className="sticky top-0 bg-gray-50 z-10 shadow-sm whitespace-nowrap text-right">Unit Price</TableHead>
                  <TableHead className="sticky top-0 bg-gray-50 z-10 shadow-sm whitespace-nowrap text-right">
                    <SortButton field="BackorderValue">B/O Value</SortButton>
                  </TableHead>
                  <TableHead className="sticky top-0 bg-gray-50 z-10 shadow-sm whitespace-nowrap max-w-[100px]">
                    <SortButton field="RepName">Rep</SortButton>
                  </TableHead>
                  <TableHead className="sticky top-0 bg-gray-50 z-10 shadow-sm whitespace-nowrap">
                    <SortButton field="PostRun">Post Run</SortButton>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="text-xs">
                {filteredData.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={13} className="text-center py-8 text-muted-foreground">
                      {searchTerm ? 'No matching back orders found' : 'No back orders found'}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredData.map((item, index) => (
                    <TableRow key={`${item.TransID}-${item.EntryNum}-${index}`} className="hover:bg-gray-50">
                      <TableCell className="px-2 py-2 font-mono whitespace-nowrap">{item.TransID}</TableCell>
                      <TableCell className="px-2 py-2 text-center whitespace-nowrap">{item.EntryNum}</TableCell>
                      <TableCell className="px-2 py-2 font-medium whitespace-nowrap">{item.PartId}</TableCell>
                      <TableCell className="px-2 py-2 max-w-[200px] truncate" title={item.ItemDesc}>
                        {item.ItemDesc}
                      </TableCell>
                      <TableCell className="px-2 py-2 max-w-[180px] truncate" title={item.CustName}>
                        {item.CustName || '-'}
                      </TableCell>
                      <TableCell className="px-2 py-2 text-center whitespace-nowrap">{item.UnitsSell || '-'}</TableCell>
                      <TableCell className="px-2 py-2 text-right whitespace-nowrap">{item.QtyOrdSell?.toLocaleString()}</TableCell>
                      <TableCell className="px-2 py-2 text-right whitespace-nowrap">{item.QtyShipSell?.toLocaleString()}</TableCell>
                      <TableCell className="px-2 py-2 text-right font-semibold text-red-600 whitespace-nowrap">
                        {item.QtyBackordSell?.toLocaleString()}
                      </TableCell>
                      <TableCell className="px-2 py-2 text-right whitespace-nowrap">{formatCurrencyWithCents(item.UnitPriceSell || 0)}</TableCell>
                      <TableCell className="px-2 py-2 text-right font-semibold whitespace-nowrap">
                        {formatCurrency(item.BackorderValue || 0)}
                      </TableCell>
                      <TableCell className="px-2 py-2 max-w-[100px] truncate" title={item.RepName}>{item.RepName}</TableCell>
                      <TableCell className="px-2 py-2 text-muted-foreground whitespace-nowrap">{item.PostRun}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
          {filteredData.length > 0 && (
            <div className="p-4 border-t bg-gray-50 text-sm text-muted-foreground">
              Showing {filteredData.length} of {data.length} back order records
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
