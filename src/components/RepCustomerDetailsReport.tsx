import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Download, FileText, FileSpreadsheet, FileX } from "lucide-react";
import { TerritoryReportData, RepPerformance } from "@/utils/salesDataProcessor";
import { loadTerritoryReport } from "@/utils/salesDataProcessor";
import { formatCurrency, formatPercentage } from "@/utils/formatters";
import { exportRepCustomerToCSV, exportRepCustomerToXLSX, exportRepCustomerToPDF } from "@/utils/exportUtils";
import { useToast } from "@/hooks/use-toast";

interface RepCustomerDetailsReportProps {
  availableReps: RepPerformance[];
  currentYear?: number;
  currentPeriod?: number;
  includeIntercompany?: boolean;
  cachedTerritoryData?: any[];
}

export function RepCustomerDetailsReport({ 
  availableReps, 
  currentYear, 
  currentPeriod,
  includeIntercompany = false,
  cachedTerritoryData = []
}: RepCustomerDetailsReportProps) {
  const [selectedRepId, setSelectedRepId] = useState<string>('');
  const [territoryData, setTerritoryData] = useState<TerritoryReportData[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const { toast } = useToast();


  // Sort reps by Rep ID (numeric order)
  const sortedReps = [...availableReps].sort((a, b) => {
    const aId = parseInt(a.repID) || 0;
    const bId = parseInt(b.repID) || 0;
    return aId - bId;
  });

  // Default to Rep 100 when reps are available
  useEffect(() => {
    if (sortedReps.length > 0 && !selectedRepId) {
      const rep100 = sortedReps.find(rep => rep.repID === '100');
      if (rep100) {
        setSelectedRepId('100');
      } else {
        setSelectedRepId(sortedReps[0].repID);
      }
    }
  }, [sortedReps, selectedRepId]);

  // Load data when selection changes - use cached data if available
  useEffect(() => {
    if (!currentYear || !currentPeriod) return;
    
    // Check if we have cached data
    if (cachedTerritoryData && cachedTerritoryData.length > 0) {
      console.log(`[TERRITORY] Using cached data: ${cachedTerritoryData.length} records`);
      setTerritoryData(cachedTerritoryData);
      setLoading(false);
      setError(null);
      return;
    }
    
    // Fetch from API using new GET-based approach
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        console.log(`[TERRITORY] Fetching territory report for year: ${currentYear}, period: ${currentPeriod}, includeIntercompany: ${includeIntercompany}`);
        
        // Call the updated loadTerritoryReport function with query parameters
        const data = await loadTerritoryReport(
          currentYear,
          currentPeriod,
          '', // company
          includeIntercompany
        );
        
        console.log(`[TERRITORY] Received ${data.length} records`);
        setTerritoryData(data);
      } catch (error) {
        console.error('Error loading territory data:', error);
        setError(`Failed to load territory data: ${error instanceof Error ? error.message : 'Unknown error'}`);
        setTerritoryData([]);
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, [currentYear, currentPeriod, includeIntercompany, cachedTerritoryData]);

  // Filter data by selected rep
  const filteredData = selectedRepId === 'ALL' 
    ? territoryData 
    : territoryData.filter(row => row.repID === selectedRepId);

  // Group data by rep for "All Reps" view
  const groupedByRep: {[repId: string]: TerritoryReportData[]} = {};
  if (selectedRepId === 'ALL') {
    territoryData.forEach(row => {
      if (!groupedByRep[row.repID]) {
        groupedByRep[row.repID] = [];
      }
      groupedByRep[row.repID].push(row);
    });
  }

  // Calculate totals for a dataset
  const calculateTotals = (data: TerritoryReportData[]) => {
    return data.reduce(
      (totals, customer) => ({
        periodSales: totals.periodSales + customer.periodSales,
        ytdSales: totals.ytdSales + customer.ytdSales,
        prevYtdSales: totals.prevYtdSales + customer.prevYtdSales,
        ytdMargin: totals.ytdMargin + customer.ytdMargin,
        totalOrders: totals.totalOrders + customer.totalOrders,
      }),
      { periodSales: 0, ytdSales: 0, prevYtdSales: 0, ytdMargin: 0, totalOrders: 0 }
    );
  };

  const getPercentages = (totals: any) => {
    // YoY Percentage with better zero handling
    const yoyPercentage = totals.prevYtdSales > 0.01  // Use threshold to avoid division by near-zero
      ? ((totals.ytdSales - totals.prevYtdSales) / totals.prevYtdSales * 100)
      : 0;

    // Margin Percentage with better zero handling and bounds checking
    let marginPercentage = 0;
    if (totals.ytdSales > 0.01) {  // Use threshold to avoid division by near-zero
      marginPercentage = (totals.ytdMargin / totals.ytdSales * 100);
      
      // Clamp to reasonable range (-100% to 100%)
      if (marginPercentage > 100) marginPercentage = 100;
      if (marginPercentage < -100) marginPercentage = -100;
    }

    return { yoyPercentage, marginPercentage };
  };

  const repTotals = calculateTotals(filteredData);
  const { yoyPercentage: repYoyPercentage, marginPercentage: repMarginPercentage } = getPercentages(repTotals);

  // Calculate grand totals for "All Reps"
  const grandTotals = selectedRepId === 'ALL' 
    ? calculateTotals(territoryData)  // Include ALL reps from territory data (both current and previous year)
    : repTotals;
  const { yoyPercentage: grandYoyPercentage, marginPercentage: grandMarginPercentage } = getPercentages(grandTotals);

  const selectedRep = availableReps.find(rep => rep.repID === selectedRepId);
  
  // Generate period header
  const getPeriodHeader = () => {
    if (!currentPeriod || !currentYear) return 'Current Period Sales';
    
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 
                   'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthName = months[currentPeriod - 1] || 'Period';
    const yearShort = currentYear.toString().slice(-2);
    return `${monthName} ${yearShort} Sales`;
  };
  
  const periodHeader = getPeriodHeader();


  // Export handlers
  const handleExport = async (format: 'csv' | 'xlsx' | 'pdf') => {
    if (!selectedRepId || filteredData.length === 0) {
      toast({
        title: "No Data Available",
        description: "Please select a rep and ensure data is loaded before exporting.",
        variant: "destructive"
      });
      return;
    }

    setExporting(true);
    try {
      const exportData = {
        customerDetails: selectedRepId !== 'ALL' ? filteredData : undefined,
        allRepsData: selectedRepId === 'ALL' ? groupedByRep : undefined,
        selectedRepId,
        selectedRepName: selectedRep?.repName,
        currentYear,
        currentPeriod,
        periodHeader
      };

      switch (format) {
        case 'csv':
          exportRepCustomerToCSV(exportData);
          break;
        case 'xlsx':
          exportRepCustomerToXLSX(exportData);
          break;
        case 'pdf':
          exportRepCustomerToPDF(exportData);
          break;
      }

      toast({
        title: "Export Successful",
        description: `Territory report exported to ${format.toUpperCase()} successfully.`
      });
    } catch (error) {
      console.error('Export error:', error);
      toast({
        title: "Export Failed",
        description: error instanceof Error ? error.message : 'Failed to export data. Please try again.',
        variant: "destructive"
      });
    } finally {
      setExporting(false);
    }
  };

  return (
    <Card className="shadow-lg bg-white border-t-4 border-[#00B259]">
      <CardHeader className="bg-gradient-to-r from-[#00B259] to-[#00D66B]">
        <div className="flex items-center justify-between w-full">
          <CardTitle className="text-white">Territory Sales Report</CardTitle>
          <div className="flex items-center gap-4">
            <div className="w-64">
              <Select value={selectedRepId} onValueChange={setSelectedRepId}>
                <SelectTrigger className="border-2 border-[#005596] [&>span]:text-[#005596]">
                  <SelectValue placeholder="Select a sales rep..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Reps</SelectItem>
                  {sortedReps.map((rep) => (
                    <SelectItem key={rep.repID} value={rep.repID}>
                      {rep.repName} ({rep.repID})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            {selectedRepId && !loading && !error && filteredData.length > 0 && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" disabled={exporting} className="h-10 w-10 p-0 border-2 border-[#005596] text-[#005596] hover:bg-[#005596] hover:text-white">
                    <Download className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => handleExport('csv')}>
                    <FileText className="w-4 h-4 mr-2" />
                    Export to CSV
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleExport('xlsx')}>
                    <FileSpreadsheet className="w-4 h-4 mr-2" />
                    Export to Excel
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleExport('pdf')}>
                    <FileX className="w-4 h-4 mr-2" />
                    Export to PDF
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>
      </CardHeader>

      {selectedRepId && (
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
            </div>
          ) : error ? (
            <div className="text-center py-8">
              <div className="text-destructive font-medium mb-2">Error Loading Data</div>
              <div className="text-muted-foreground text-sm">{error}</div>
            </div>
          ) : selectedRepId === 'ALL' ? (
            <div>
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-200">
                    <TableHead className="text-[#005596] font-semibold">Rep ID</TableHead>
                    <TableHead className="text-[#005596] font-semibold">Rep Name</TableHead>
                    <TableHead className="text-[#005596] font-semibold">Customer Name</TableHead>
                    <TableHead className="text-right text-[#005596] font-semibold">{periodHeader}</TableHead>
                    <TableHead className="text-right text-[#005596] font-semibold">YTD Sales</TableHead>
                    <TableHead className="text-right text-[#005596] font-semibold">{currentYear ? `${currentYear - 1} YTD Sales` : 'Prev YTD Sales'}</TableHead>
                    <TableHead className="text-right text-[#005596] font-semibold">YoY Δ %</TableHead>
                    <TableHead className="text-right text-[#005596] font-semibold">YTD Margin</TableHead>
                    <TableHead className="text-right text-[#005596] font-semibold">Margin %</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {Object.keys(groupedByRep).length > 0 ? (
                    <>
                      {sortedReps.map((rep, repIndex) => {
                        const repData = groupedByRep[rep.repID];
                        if (!repData || repData.length === 0) {
                          return null;
                        }
                        
                        const repTotalsForRep = calculateTotals(repData);
                        const { yoyPercentage: repYoyPercForRep, marginPercentage: repMarginPercForRep } = getPercentages(repTotalsForRep);
                        
                        return (
                          <React.Fragment key={rep.repID}>
                            {repData.map((customer, custIndex) => (
                              <TableRow key={`${customer.repID}-${customer.custId}-${custIndex}`}>
                                <TableCell className="font-medium">{customer.repID}</TableCell>
                                <TableCell>{customer.repName}</TableCell>
                                <TableCell>{customer.customerName}</TableCell>
                                <TableCell className="text-right">
                                  {formatCurrency(customer.periodSales)}
                                </TableCell>
                                <TableCell className="text-right">
                                  {formatCurrency(customer.ytdSales)}
                                </TableCell>
                                <TableCell className="text-right">
                                  {formatCurrency(customer.prevYtdSales)}
                                </TableCell>
                                <TableCell className="text-right">
                                  {formatPercentage(customer.yoyPercentage)}
                                </TableCell>
                                <TableCell className="text-right">
                                  {formatCurrency(customer.ytdMargin)}
                                </TableCell>
                                <TableCell className="text-right">
                                  <Badge variant="outline">
                                    {formatPercentage(customer.marginPercentage)}
                                  </Badge>
                                </TableCell>
                              </TableRow>
                            ))}
                            
                            {/* Rep Subtotal Row */}
                            <TableRow className="bg-gray-200">
                              <TableCell className="font-semibold">{rep.repID}</TableCell>
                              <TableCell className="font-semibold">Subtotal - {rep.repName}</TableCell>
                              <TableCell className="font-semibold"></TableCell>
                              <TableCell className="text-right font-semibold">
                                {formatCurrency(repTotalsForRep.periodSales)}
                              </TableCell>
                              <TableCell className="text-right font-semibold">
                                {formatCurrency(repTotalsForRep.ytdSales)}
                              </TableCell>
                              <TableCell className="text-right font-semibold">
                                {formatCurrency(repTotalsForRep.prevYtdSales)}
                              </TableCell>
                              <TableCell className="text-right font-semibold">
                                {formatPercentage(repYoyPercForRep)}
                              </TableCell>
                              <TableCell className="text-right font-semibold">
                                {formatCurrency(repTotalsForRep.ytdMargin)}
                              </TableCell>
                              <TableCell className="text-right font-semibold">
                                <Badge variant="outline">
                                  {formatPercentage(repMarginPercForRep)}
                                </Badge>
                              </TableCell>
                            </TableRow>
                            
                            {/* Separator between reps */}
                            {repIndex < sortedReps.filter(r => groupedByRep[r.repID]?.length > 0).length - 1 && (
                              <TableRow>
                                <TableCell colSpan={9} className="p-0">
                                  <Separator />
                                </TableCell>
                              </TableRow>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </>
                  ) : (
                    <TableRow>
                      <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                        No customer data found for any representatives for the current period.
                        <div className="text-xs mt-1">Period: {currentPeriod}, Year: {currentYear}</div>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
                
                {/* Grand Total Footer for All Reps */}
                {Object.keys(groupedByRep).length > 0 && (
                  <TableFooter>
                    <TableRow className="bg-gray-200">
                      <TableCell className="font-bold"></TableCell>
                      <TableCell className="font-bold">Grand Total - All Reps</TableCell>
                      <TableCell className="font-bold"></TableCell>
                      <TableCell className="text-right font-bold">
                        {formatCurrency(grandTotals.periodSales)}
                      </TableCell>
                      <TableCell className="text-right font-bold">
                        {formatCurrency(grandTotals.ytdSales)}
                      </TableCell>
                      <TableCell className="text-right font-bold">
                        {formatCurrency(grandTotals.prevYtdSales)}
                      </TableCell>
                      <TableCell className="text-right font-bold">
                        {formatPercentage(grandYoyPercentage)}
                      </TableCell>
                      <TableCell className="text-right font-bold">
                        {formatCurrency(grandTotals.ytdMargin)}
                      </TableCell>
                      <TableCell className="text-right font-bold">
                        <Badge variant="outline">
                          {formatPercentage(grandMarginPercentage)}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  </TableFooter>
                )}
              </Table>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-200">
                  <TableHead className="text-[#005596] font-semibold">Rep ID</TableHead>
                  <TableHead className="text-[#005596] font-semibold">Rep Name</TableHead>
                  <TableHead className="text-[#005596] font-semibold">Customer Name</TableHead>
                  <TableHead className="text-right text-[#005596] font-semibold">{periodHeader}</TableHead>
                  <TableHead className="text-right text-[#005596] font-semibold">YTD Sales</TableHead>
                  <TableHead className="text-right text-[#005596] font-semibold">{currentYear ? `${currentYear - 1} YTD Sales` : 'Prev YTD Sales'}</TableHead>
                  <TableHead className="text-right text-[#005596] font-semibold">YoY Δ %</TableHead>
                  <TableHead className="text-right text-[#005596] font-semibold">YTD Margin</TableHead>
                  <TableHead className="text-right text-[#005596] font-semibold">Margin %</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredData.length > 0 ? (
                  filteredData.map((customer, index) => (
                    <TableRow key={`${customer.repID}-${customer.custId}-${index}`}>
                      <TableCell className="font-medium">{customer.repID}</TableCell>
                      <TableCell>{customer.repName}</TableCell>
                      <TableCell>{customer.customerName}</TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(customer.periodSales)}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(customer.ytdSales)}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(customer.prevYtdSales)}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatPercentage(customer.yoyPercentage)}
                      </TableCell>
                      <TableCell className="text-right">
                        {formatCurrency(customer.ytdMargin)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Badge variant="outline">
                          {formatPercentage(customer.marginPercentage)}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                      No customer data found for {availableReps.find(rep => rep.repID === selectedRepId)?.repName} ({selectedRepId}) for the current period.
                      <div className="text-xs mt-1">Period: {currentPeriod}, Year: {currentYear}</div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
              {filteredData.length > 0 && (
                <TableFooter>
                  <TableRow className="bg-gray-200">
                    <TableCell className="font-medium">{selectedRepId}</TableCell>
                    <TableCell className="font-medium">Total for {availableReps.find(rep => rep.repID === selectedRepId)?.repName}</TableCell>
                    <TableCell className="font-medium"></TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(repTotals.periodSales)}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(repTotals.ytdSales)}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(repTotals.prevYtdSales)}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatPercentage(repYoyPercentage)}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(repTotals.ytdMargin)}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      <Badge variant="outline">
                        {formatPercentage(repMarginPercentage)}
                      </Badge>
                    </TableCell>
                  </TableRow>
                </TableFooter>
              )}
            </Table>
          )}
        </CardContent>
      )}
    </Card>
  );
}