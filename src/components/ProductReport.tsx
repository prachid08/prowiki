import { useState, useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ProductPerformance, CategoryPerformance } from "@/utils/salesDataProcessor";
import { formatCurrency, formatPercentage } from "@/utils/formatters";
import { PieChart } from "@/components/PieChart";
import { Search, Download, ArrowUp, ArrowDown, ArrowUpDown } from "lucide-react";

// Color palette for pie chart
const CATEGORY_COLORS = [
  'hsl(var(--dashboard-primary))',
  'hsl(var(--dashboard-accent))',
  '#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b',
  '#10b981', '#6366f1', '#14b8a6', '#f97316'
];

const othersColor = '#94a3b8';

const recordLimitOptions = [
  { label: 'Top 10', value: '10' },
  { label: 'Top 15', value: '15' },
  { label: 'Top 25', value: '25' },
  { label: 'Top 50', value: '50' },
  { label: 'Top 100', value: '100' },
  { label: 'All Products', value: 'All' },
];

// Helper to escape CSV fields
const escapeCSVField = (field: string | number | undefined): string => {
  if (field === undefined || field === null) return '';
  const str = String(field);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

type SortField = 'itemID' | 'itemName' | 'totalRevenue' | 'grossMargin' | 'marginPercentage' | string;

interface ProductReportProps {
  data: ProductPerformance[];
  categories: CategoryPerformance[];
}

export function ProductReport({ data, categories }: ProductReportProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [recordLimit, setRecordLimit] = useState<string>('15');
  const [sortField, setSortField] = useState<SortField>('totalRevenue');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  // Sort categories by revenue (descending) and take top 10
  const sortedCategories = [...categories].sort((a, b) => b.totalRevenue - a.totalRevenue);
  const top10Categories = sortedCategories.slice(0, 10);
  const remainingCategories = sortedCategories.slice(10);

  // Calculate "Other" category revenue if there are more than 10 categories
  const otherRevenue = remainingCategories.reduce((sum, cat) => sum + cat.totalRevenue, 0);

  // Prepare pie chart data with top 10 + Other
  const categoryPieData = top10Categories.map((cat, index) => ({
    name: cat.categoryName,
    value: cat.totalRevenue,
    color: CATEGORY_COLORS[index % CATEGORY_COLORS.length]
  }));

  // Add "Other" category if there are remaining categories
  if (remainingCategories.length > 0) {
    categoryPieData.push({
      name: 'Other',
      value: otherRevenue,
      color: othersColor
    });
  }

  // Calculate total category revenue for subtitle
  const totalCategoryRevenue = categories.reduce((sum, cat) => sum + cat.totalRevenue, 0);

  // Deduplicate products by itemID (aggregate values)
  const deduplicatedData = useMemo(() => {
    const productMap = new Map<string, ProductPerformance>();
    
    data.forEach(product => {
      const key = product.itemID || '';
      if (productMap.has(key)) {
        // Merge with existing entry
        const existing = productMap.get(key)!;
        existing.totalRevenue += product.totalRevenue;
        existing.grossMargin += product.grossMargin;
        // Merge quantities by unit
        Object.entries(product.quantitiesByUnit || {}).forEach(([unit, qty]) => {
          existing.quantitiesByUnit = existing.quantitiesByUnit || {};
          existing.quantitiesByUnit[unit] = (existing.quantitiesByUnit[unit] || 0) + qty;
        });
        // Recalculate margin percentage
        existing.marginPercentage = existing.totalRevenue > 0 
          ? (existing.grossMargin / existing.totalRevenue) * 100 
          : 0;
      } else {
        // Create new entry (clone to avoid mutation)
        productMap.set(key, {
          ...product,
          quantitiesByUnit: { ...(product.quantitiesByUnit || {}) }
        });
      }
    });
    
    return Array.from(productMap.values());
  }, [data]);

  // Filter and sort data
  const filteredAndSortedData = useMemo(() => {
    // 1. Filter by search term - match ALL terms (AND logic)
    let filtered = deduplicatedData.filter(product => {
      if (!searchTerm.trim()) return true;
      
      // Split search into terms and require ALL to match
      const searchTerms = searchTerm.toLowerCase().split(/\s+/).filter(t => t.length > 0);
      const searchableText = `${product.itemID || ''} ${product.itemName || ''}`.toLowerCase();
      
      // Every search term must be found somewhere in itemID or itemName
      return searchTerms.every(term => searchableText.includes(term));
    });

    // 2. Sort by selected column
    filtered = [...filtered].sort((a, b) => {
      let valA: any;
      let valB: any;

      // Handle unit quantity columns (format: "qty_UNIT")
      if (sortField.startsWith('qty_')) {
        const unit = sortField.replace('qty_', '');
        valA = (a.quantitiesByUnit || {})[unit] || 0;
        valB = (b.quantitiesByUnit || {})[unit] || 0;
      } else {
        valA = a[sortField as keyof ProductPerformance];
        valB = b[sortField as keyof ProductPerformance];
      }

      // Numeric comparison for numbers, string comparison for strings
      if (typeof valA === 'number' && typeof valB === 'number') {
        return sortDirection === 'asc' ? valA - valB : valB - valA;
      }
      return sortDirection === 'asc' 
        ? String(valA || '').localeCompare(String(valB || ''))
        : String(valB || '').localeCompare(String(valA || ''));
    });

    return filtered;
  }, [deduplicatedData, searchTerm, sortField, sortDirection]);

  // Apply record limit
  const displayedProducts = useMemo(() => {
    if (recordLimit === 'All') return filteredAndSortedData;
    return filteredAndSortedData.slice(0, parseInt(recordLimit));
  }, [filteredAndSortedData, recordLimit]);

  // Get all unique units from displayed products
  const allUnits = useMemo(() => {
    const displayedQuantitiesByUnit: Record<string, number> = {};
    displayedProducts.forEach(product => {
      Object.entries(product.quantitiesByUnit || {}).forEach(([unit, qty]) => {
        displayedQuantitiesByUnit[unit] = (displayedQuantitiesByUnit[unit] || 0) + qty;
      });
    });

    return Array.from(
      new Set(displayedProducts.flatMap(product => Object.keys(product.quantitiesByUnit || {})))
    ).filter(unit => (displayedQuantitiesByUnit[unit] || 0) > 0).sort();
  }, [displayedProducts]);

  // Calculate footer totals for displayed products
  const footerTotals = useMemo(() => {
    const totalRevenue = displayedProducts.reduce((sum, p) => sum + p.totalRevenue, 0);
    const totalMargin = displayedProducts.reduce((sum, p) => sum + p.grossMargin, 0);
    const quantitiesByUnit: Record<string, number> = {};
    
    displayedProducts.forEach(product => {
      Object.entries(product.quantitiesByUnit || {}).forEach(([unit, qty]) => {
        quantitiesByUnit[unit] = (quantitiesByUnit[unit] || 0) + qty;
      });
    });

    return {
      totalRevenue,
      totalMargin,
      marginPercentage: totalRevenue > 0 ? (totalMargin / totalRevenue) * 100 : 0,
      quantitiesByUnit
    };
  }, [displayedProducts]);

  // Handle sort
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  // Sortable header component
  const SortableHeader = ({ field, children, align = 'left' }: { field: SortField; children: React.ReactNode; align?: 'left' | 'right' }) => (
    <TableHead 
      className={`text-[#005596] font-semibold cursor-pointer hover:bg-gray-100 select-none whitespace-nowrap ${align === 'right' ? 'text-right' : ''}`}
      onClick={() => handleSort(field)}
    >
      <div className={`flex items-center gap-1 ${align === 'right' ? 'justify-end' : ''}`}>
        <span>{children}</span>
        {sortField === field ? (
          sortDirection === 'asc' ? <ArrowUp className="h-4 w-4" /> : <ArrowDown className="h-4 w-4" />
        ) : (
          <ArrowUpDown className="h-4 w-4 opacity-30" />
        )}
      </div>
    </TableHead>
  );

  // Export to CSV
  const exportToCSV = () => {
    const headers = ['#', 'Item ID', 'Product Name', 'Revenue', ...allUnits.map(u => `Qty (${u})`), 'Margin', 'Margin %'];
    const rows = displayedProducts.map((product, index) => [
      index + 1,
      escapeCSVField(product.itemID),
      escapeCSVField(product.itemName),
      product.totalRevenue.toFixed(2),
      ...allUnits.map(unit => (product.quantitiesByUnit || {})[unit] || 0),
      product.grossMargin.toFixed(2),
      product.marginPercentage.toFixed(2) + '%'
    ]);

    // Add totals row
    rows.push([
      'TOTAL',
      '-',
      `All Products (${displayedProducts.length})`,
      footerTotals.totalRevenue.toFixed(2),
      ...allUnits.map(unit => footerTotals.quantitiesByUnit[unit] || 0),
      footerTotals.totalMargin.toFixed(2),
      footerTotals.marginPercentage.toFixed(2) + '%'
    ]);

    const csvContent = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `top_products_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  // Total products count (deduplicated)
  const totalProducts = deduplicatedData.length;

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Product Segmentation</h2>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {categoryPieData.length > 0 ? (
          <PieChart 
            data={categoryPieData} 
            title="Category"
            subtitle={`Total: ${formatCurrency(totalCategoryRevenue)}`}
          />
        ) : (
          <Card>
            <CardContent className="text-center text-muted-foreground py-8">
              No category data available
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Total Products</CardTitle>
            <CardDescription>Unique product count</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalProducts.toLocaleString()}</div>
            <p className="text-sm text-muted-foreground mt-2">
              Products sold
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Best Margin Product</CardTitle>
            <CardDescription>Highest margin percentage</CardDescription>
          </CardHeader>
          <CardContent>
            {data.length > 0 && (
              <div className="space-y-2">
                <div className="text-lg font-semibold line-clamp-2">
                  {[...data].sort((a, b) => b.marginPercentage - a.marginPercentage)[0].itemName}
                </div>
                <div className="text-2xl font-bold text-dashboard-success">
                  {formatPercentage([...data].sort((a, b) => b.marginPercentage - a.marginPercentage)[0].marginPercentage)}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="shadow-lg bg-white border-t-4 border-[#00B259]">
        <CardHeader className="bg-gradient-to-r from-[#00B259] to-[#00D66B]">
          <div className="flex items-center justify-between gap-3">
            <CardTitle className="text-white">Top Products by Revenue</CardTitle>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#005596]" />
                <Input
                  placeholder="Search by item ID, name..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9 h-10 w-[250px] border-2 border-[#005596] bg-white"
                />
              </div>
              <Select value={recordLimit} onValueChange={setRecordLimit}>
                <SelectTrigger className="h-10 w-[130px] border-2 border-[#005596] bg-white [&>span]:text-[#005596]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {recordLimitOptions.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button 
                variant="outline" 
                size="icon"
                onClick={exportToCSV}
                className="h-10 w-10 border-2 border-[#005596] bg-white text-[#005596] hover:bg-[#005596] hover:text-white"
                title="Export to CSV"
              >
                <Download className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="max-h-[600px] overflow-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead className="w-12 text-[#005596] font-semibold">#</TableHead>
                  <SortableHeader field="itemID">Item ID</SortableHeader>
                  <SortableHeader field="itemName">Product Name</SortableHeader>
                  <SortableHeader field="totalRevenue" align="right">Revenue</SortableHeader>
                  {allUnits.map(unit => (
                    <SortableHeader key={unit} field={`qty_${unit}`} align="right">
                      Qty ({unit})
                    </SortableHeader>
                  ))}
                  <SortableHeader field="grossMargin" align="right">Margin</SortableHeader>
                  <SortableHeader field="marginPercentage" align="right">Margin %</SortableHeader>
                </TableRow>
              </TableHeader>
              <TableBody>
                {displayedProducts.map((product, index) => (
                  <TableRow 
                    key={`${product.itemID}-${index}`}
                    className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}
                  >
                    <TableCell className="font-medium">{index + 1}</TableCell>
                    <TableCell className="font-mono text-sm">{product.itemID}</TableCell>
                    <TableCell className="font-medium max-w-xs truncate" title={product.itemName}>
                      {product.itemName}
                    </TableCell>
                    <TableCell className="text-right">
                      {formatCurrency(product.totalRevenue)}
                    </TableCell>
                    {allUnits.map(unit => (
                      <TableCell key={unit} className="text-right">
                        {(product.quantitiesByUnit || {})[unit]?.toLocaleString() || '-'}
                      </TableCell>
                    ))}
                    <TableCell className="text-right">
                      {formatCurrency(product.grossMargin)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge variant="outline">
                        {formatPercentage(product.marginPercentage)}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow className="bg-gray-200">
                  <TableCell className="font-bold">TOTAL</TableCell>
                  <TableCell>-</TableCell>
                  <TableCell className="font-bold">All Products</TableCell>
                  <TableCell className="text-right font-bold">
                    {formatCurrency(footerTotals.totalRevenue)}
                  </TableCell>
                  {allUnits.map(unit => (
                    <TableCell key={unit} className="text-right font-bold">
                      {footerTotals.quantitiesByUnit[unit]?.toLocaleString() || '-'}
                    </TableCell>
                  ))}
                  <TableCell className="text-right font-bold">
                    {formatCurrency(footerTotals.totalMargin)}
                  </TableCell>
                  <TableCell className="text-right font-bold">
                    {formatPercentage(footerTotals.marginPercentage)}
                  </TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </div>
          <div className="mt-3 text-sm text-muted-foreground">
            Showing {displayedProducts.length} of {filteredAndSortedData.length} products
            {searchTerm && ` (filtered from ${deduplicatedData.length} total)`}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
