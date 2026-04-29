import { useState, useEffect, useCallback } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Button } from './ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu';
import { FinancialTable2 } from './FinancialTable2';
import { JournalDrillDownDialog } from './JournalDrillDownDialog';
import { DatabaseStatus } from './DatabaseStatus';
import { Progress } from './ui/progress';
import { Checkbox } from './ui/checkbox';
import { ScrollArea } from './ui/scroll-area';
import { loadFinancialStatements2, loadDetailedFinancialStatements2, loadDetailedTTMFinancialStatements2, loadDetailedTTMBalanceSheetStatements2, loadDetailedBalanceSheetStatements2, loadBalanceSheetSummary, loadTrialBalanceData, getAvailableYears2, loadBudgetPLData, loadBudgetVsActualData, loadCostCenterFinancialStatements, loadFinancialPackageData, loadBaseAccountFinancialStatements, loadSegmentDescriptions, loadBalanceSheetSummaryStyled } from '../utils/loadFinancialData';
import { exportToXLSX, printToPDF, generateFinancialPackage } from '../utils/exportUtils';
import { Download, FileText, FileSpreadsheet, RefreshCw, Package, FileStack } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { API_BASE_URL } from '@/config/api';

// Interface for Financial Package from backend
interface FinancialPackage {
  id: string;
  name: string;
  entities: string[];
  report_types: string[];
  combine_to_pdf: boolean;
}

interface AccountTypeMapping {
  normalizedName: string;
  originalTypes?: string[];
  acctTypeIdRange?: { min: number; max: number };
  acctTypeId?: number;
  acctNamePattern?: string;  // Pattern to match AcctName (for D&A filtering)
}

interface AccountTypeMappingsByCategory {
  revenue: AccountTypeMapping[];
  cogs: AccountTypeMapping[];
  expenses: AccountTypeMapping[];
  otherIncome: AccountTypeMapping[];
  otherExpenses: AccountTypeMapping[];
}

interface CompanyData2 {
  title: string;
  csv: string;
  accountTypeMappings?: AccountTypeMappingsByCategory;
}

export function IncomeStatementViewer2() {
  const { toast } = useToast();
  const [selectedStatementType, setSelectedStatementType] = useState<string>('TTM P&L');
  const [selectedCompany, setSelectedCompany] = useState<string>('PAS');
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth() + 1);
  const [availableYears, setAvailableYears] = useState<number[]>([]);
  const [financialData, setFinancialData] = useState<Record<string, CompanyData2>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [accountTypeMappings, setAccountTypeMappings] = useState<AccountTypeMappingsByCategory | null>(null);
  
  // Base Account P&L cost center filter state
  const [selectedCostCenter, setSelectedCostCenter] = useState<string>('All');
  const [availableCostCenters, setAvailableCostCenters] = useState<string[]>([]);
  const [segmentDescriptions, setSegmentDescriptions] = useState<Record<string, string>>({});
  
  // Drill-down dialog state
  const [drillDownOpen, setDrillDownOpen] = useState(false);
  const [drillDownData, setDrillDownData] = useState<{
    company: string;
    year: number;
    period: number;
    acctId?: string;
    acctType?: string;
    originalAccountTypes?: string[];
    acctTypeIdRange?: { min: number; max: number };
    acctTypeIdExact?: number;
    acctNamePattern?: string;
    description: string;
    expectedValue: number;
  } | null>(null);
  
  // Financial Package generation state
  const [isGeneratingPackage, setIsGeneratingPackage] = useState(false);
  const [packageProgress, setPackageProgress] = useState({ current: 0, total: 0, fileName: '', status: 'processing' as 'processing' | 'success' | 'error' });
  const [packageLog, setPackageLog] = useState<Array<{ fileName: string; status: 'processing' | 'success' | 'error' }>>([]);
  
  // Financial Package selection state
  const [availablePackages, setAvailablePackages] = useState<FinancialPackage[]>([]);
  const [selectedPackageIds, setSelectedPackageIds] = useState<string[]>([]);
  const [loadingPackages, setLoadingPackages] = useState(false);

  useEffect(() => {
    const loadYears = async () => {
      try {
        const years = await getAvailableYears2();
        // Ensure 2023 is always included as an option
        const yearsWithRequired = Array.from(new Set([...years, 2023])).sort((a, b) => b - a);
        setAvailableYears(yearsWithRequired);
        if (yearsWithRequired.length > 0 && !yearsWithRequired.includes(selectedYear)) {
          setSelectedYear(yearsWithRequired[0]); // Default to the newest year
        }
      } catch (err) {
        console.error('Error loading available years:', err);
        setError('Failed to connect to backend server. Please ensure the API is running.');
        // Fallback to years including 2023
        const currentYear = new Date().getFullYear();
        setAvailableYears([currentYear, currentYear - 1, 2023].sort((a, b) => b - a));
        setSelectedYear(currentYear);
      }
    };

    loadYears();
  }, []);

  const loadData = useCallback(async () => {
    if (availableYears.length === 0) {
      console.log('[VIEWER] Skipping load - no years available yet');
      return;
    }
    
    try {
      setIsLoading(true);
      setError(null);
      
      console.log(`[VIEWER] Loading ${selectedStatementType} for ${selectedCompany}, ${selectedYear}-${selectedMonth}`);
      const startTime = performance.now();
      
      let data: Record<string, CompanyData2> = {};
      
      if (selectedStatementType === 'P&L Summary') {
        // Use old proven endpoint for P&L Summary
        const result = await loadFinancialStatements2(selectedYear, selectedMonth, selectedCompany);
        data[selectedCompany] = result[selectedCompany];
        
        const elapsed = performance.now() - startTime;
        console.log(`[VIEWER] Data loaded and processed in ${elapsed.toFixed(0)}ms`);
      } else if (selectedStatementType === 'P&L Detail') {
        // Use old proven endpoint for P&L Detail
        const result = await loadDetailedFinancialStatements2(selectedYear, selectedMonth, selectedCompany);
        data[selectedCompany] = result[selectedCompany];
        
        const elapsed = performance.now() - startTime;
        console.log(`[VIEWER] Data loaded and processed in ${elapsed.toFixed(0)}ms`);
      } else if (selectedStatementType === 'Cost Center') {
        // Load Cost Center P&L
        const result = await loadCostCenterFinancialStatements(selectedYear, selectedMonth, selectedCompany);
        data[selectedCompany] = result[selectedCompany];
        
        const elapsed = performance.now() - startTime;
        console.log(`[VIEWER] Cost Center data loaded in ${elapsed.toFixed(0)}ms`);
      } else if (selectedStatementType === 'P&L Detail TTM') {
        // Use detailed TTM processor for P&L Detail - TTM
        const result = await loadDetailedTTMFinancialStatements2(selectedYear, selectedMonth, selectedCompany);
        data[selectedCompany] = result[selectedCompany];
        
        const elapsed = performance.now() - startTime;
        console.log(`[VIEWER] P&L Detail TTM data loaded and processed in ${elapsed.toFixed(0)}ms`);
      } else if (selectedStatementType === 'BS Summary') {
        // Use summary processor for BS Summary - TTM
        const result = await loadBalanceSheetSummary(selectedYear, selectedMonth, selectedCompany);
        data[selectedCompany] = result[selectedCompany];
        
        const elapsed = performance.now() - startTime;
        console.log(`[VIEWER] BS Summary TTM data loaded and processed in ${elapsed.toFixed(0)}ms`);
      } else if (selectedStatementType === 'BS Detail TTM') {
        // Use detailed TTM processor for BS Detail - TTM
        const result = await loadDetailedTTMBalanceSheetStatements2(selectedYear, selectedMonth, selectedCompany);
        data[selectedCompany] = result[selectedCompany];
        
        const elapsed = performance.now() - startTime;
        console.log(`[VIEWER] BS Detail TTM data loaded and processed in ${elapsed.toFixed(0)}ms`);
      } else if (selectedStatementType === 'BS Detail') {
        // Use detailed single-period processor for BS Detail
        const result = await loadDetailedBalanceSheetStatements2(selectedYear, selectedMonth, selectedCompany);
        data[selectedCompany] = result[selectedCompany];
        
        const elapsed = performance.now() - startTime;
        console.log(`[VIEWER] BS Detail data loaded and processed in ${elapsed.toFixed(0)}ms`);
      } else if (selectedStatementType === 'BS Summary Styled') {
        // Load BS Summary Styled (FS03) - FS07 data with FS01 styling
        const result = await loadBalanceSheetSummaryStyled(selectedYear, selectedMonth, selectedCompany);
        data[selectedCompany] = result[selectedCompany];
        
        const elapsed = performance.now() - startTime;
        console.log(`[VIEWER] BS Summary Styled data loaded and processed in ${elapsed.toFixed(0)}ms`);
      } else if (selectedStatementType === 'Trial Balance') {
        // Load Trial Balance data
        const result = await loadTrialBalanceData(selectedYear, selectedMonth, selectedCompany);
        data[selectedCompany] = result[selectedCompany];
        
        const elapsed = performance.now() - startTime;
        console.log(`[VIEWER] Trial Balance data loaded in ${elapsed.toFixed(0)}ms`);
      } else if (selectedStatementType === 'Budget') {
        // Load Budget P&L data - use selected year
        const result = await loadBudgetPLData(selectedYear, selectedMonth, selectedCompany);
        data[selectedCompany] = result[selectedCompany];
        
        const elapsed = performance.now() - startTime;
        console.log(`[VIEWER] Budget P&L data loaded in ${elapsed.toFixed(0)}ms`);
      } else if (selectedStatementType === 'Budget vs Actual') {
        // Load Budget vs Actual comparison
        const result = await loadBudgetVsActualData(selectedYear, selectedMonth, selectedCompany);
        data[selectedCompany] = result[selectedCompany];
        
        const elapsed = performance.now() - startTime;
        console.log(`[VIEWER] Budget vs Actual data loaded in ${elapsed.toFixed(0)}ms`);
      } else if (selectedStatementType === 'TTM P&L') {
        // Load TTM P&L with cost center filtering
        const result = await loadBaseAccountFinancialStatements(selectedYear, selectedMonth, selectedCompany, selectedCostCenter, false);
        data[selectedCompany] = result.data[selectedCompany];
        
        // Update available cost centers
        setAvailableCostCenters(result.costCenters);
        
        // Fetch segment descriptions for displaying in dropdown
        try {
          const segments = await loadSegmentDescriptions(selectedCompany, 2);
          setSegmentDescriptions(segments);
        } catch (err) {
          console.warn('[VIEWER] Could not load segment descriptions:', err);
        }
        
        const elapsed = performance.now() - startTime;
        console.log(`[VIEWER] TTM P&L data loaded in ${elapsed.toFixed(0)}ms`);
      } else if (selectedStatementType === 'TTM P&L Summary') {
        // Load TTM P&L Summary (no account detail) with cost center filtering
        const result = await loadBaseAccountFinancialStatements(selectedYear, selectedMonth, selectedCompany, selectedCostCenter, true);
        data[selectedCompany] = result.data[selectedCompany];
        
        // Update available cost centers
        setAvailableCostCenters(result.costCenters);
        
        // Fetch segment descriptions for displaying in dropdown
        try {
          const segments = await loadSegmentDescriptions(selectedCompany, 2);
          setSegmentDescriptions(segments);
        } catch (err) {
          console.warn('[VIEWER] Could not load segment descriptions:', err);
        }
        
        const elapsed = performance.now() - startTime;
        console.log(`[VIEWER] TTM P&L Summary data loaded in ${elapsed.toFixed(0)}ms`);
      } else {
        // Other statement types show placeholder for now
        setIsLoading(false);
        setError(null);
        setFinancialData({});
        return;
      }
      
      setFinancialData(data);
      setAccountTypeMappings(data[selectedCompany]?.accountTypeMappings || null);
    } catch (err: any) {
      console.error('Error loading financial data:', err);
      if (err.message && err.message.includes('500')) {
        setError('Some databases may be unavailable. Check the status indicator above for details.');
      } else if (err.message && err.message.includes('timeout')) {
        setError('Request timed out. The backend server may be slow or unresponsive.');
      } else if (err.message && err.message.includes('cancelled')) {
        setError(null); // Don't show error for cancelled requests
      } else {
        setError(`Failed to load financial data: ${err.message || 'Unknown error'}`);
      }
      setFinancialData({});
    } finally {
      setIsLoading(false);
    }
  }, [availableYears, selectedYear, selectedMonth, selectedStatementType, selectedCompany, selectedCostCenter]);

  const refreshData = async () => {
    if (availableYears.length === 0) return;
    
    try {
      setIsRefreshing(true);
      setError(null);
      
      let data: Record<string, CompanyData2> = {};
      
      if (selectedStatementType === 'P&L Summary') {
        // Use old proven endpoint for P&L Summary
        const result = await loadFinancialStatements2(selectedYear, selectedMonth, selectedCompany);
        data[selectedCompany] = result[selectedCompany];
      } else if (selectedStatementType === 'P&L Detail') {
        // Use old proven endpoint for P&L Detail
        const result = await loadDetailedFinancialStatements2(selectedYear, selectedMonth, selectedCompany);
        data[selectedCompany] = result[selectedCompany];
      } else if (selectedStatementType === 'Cost Center') {
        // Load Cost Center P&L
        const result = await loadCostCenterFinancialStatements(selectedYear, selectedMonth, selectedCompany);
        data[selectedCompany] = result[selectedCompany];
      } else if (selectedStatementType === 'P&L Detail TTM') {
        // Use detailed TTM processor for P&L Detail - TTM
        const result = await loadDetailedTTMFinancialStatements2(selectedYear, selectedMonth, selectedCompany);
        data[selectedCompany] = result[selectedCompany];
      } else if (selectedStatementType === 'BS Summary') {
        // Use summary processor for BS Summary - TTM
        const result = await loadBalanceSheetSummary(selectedYear, selectedMonth, selectedCompany);
        data[selectedCompany] = result[selectedCompany];
      } else if (selectedStatementType === 'BS Detail TTM') {
        // Use detailed TTM processor for BS Detail - TTM
        const result = await loadDetailedTTMBalanceSheetStatements2(selectedYear, selectedMonth, selectedCompany);
        data[selectedCompany] = result[selectedCompany];
      } else if (selectedStatementType === 'BS Detail') {
        // Use detailed single-period processor for BS Detail
        const result = await loadDetailedBalanceSheetStatements2(selectedYear, selectedMonth, selectedCompany);
        data[selectedCompany] = result[selectedCompany];
      } else if (selectedStatementType === 'BS Summary Styled') {
        // Refresh BS Summary Styled with A/L/E markers
        const result = await loadBalanceSheetSummaryStyled(selectedYear, selectedMonth, selectedCompany);
        data[selectedCompany] = result[selectedCompany];
      } else if (selectedStatementType === 'Trial Balance') {
        // Refresh Trial Balance data
        const result = await loadTrialBalanceData(selectedYear, selectedMonth, selectedCompany);
        data[selectedCompany] = result[selectedCompany];
      } else if (selectedStatementType === 'Budget') {
        // Refresh Budget P&L data - use selected year
        const result = await loadBudgetPLData(selectedYear, selectedMonth, selectedCompany);
        data[selectedCompany] = result[selectedCompany];
      } else if (selectedStatementType === 'TTM P&L') {
        // Refresh TTM P&L with cost center filtering
        const result = await loadBaseAccountFinancialStatements(selectedYear, selectedMonth, selectedCompany, selectedCostCenter, false);
        data[selectedCompany] = result.data[selectedCompany];
        setAvailableCostCenters(result.costCenters);
      } else if (selectedStatementType === 'TTM P&L Summary') {
        // Refresh TTM P&L Summary with cost center filtering
        const result = await loadBaseAccountFinancialStatements(selectedYear, selectedMonth, selectedCompany, selectedCostCenter, true);
        data[selectedCompany] = result.data[selectedCompany];
        setAvailableCostCenters(result.costCenters);
      } else {
        // Other statement types show placeholder for now
        setIsRefreshing(false);
        setError(null);
        setFinancialData({});
        return;
      }
      
      setFinancialData(data);
      setAccountTypeMappings(data[selectedCompany]?.accountTypeMappings || null);
      toast({
        title: "Success",
        description: "Financial data refreshed successfully",
      });
    } catch (err: any) {
      console.error('Error refreshing financial data:', err);
      if (err.message && err.message.includes('500')) {
        setError('Some databases may be unavailable. Check the status indicator above for details.');
      } else if (err.message && err.message.includes('timeout')) {
        setError('Request timed out. The backend server may be slow or unresponsive.');
      } else if (err.message && err.message.includes('cancelled')) {
        setError(null); // Don't show error for cancelled requests
      } else {
        setError(`Failed to refresh financial data: ${err.message || 'Unknown error'}`);
      }
      setFinancialData({});
      toast({
        title: "Refresh Failed",
        description: err.message || "Failed to refresh financial data",
        variant: "destructive",
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Fetch available financial packages when FS13 is selected
  const fetchAvailablePackages = useCallback(async () => {
    setLoadingPackages(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/financial-packages`);
      if (!response.ok) throw new Error('Failed to fetch packages');
      const data = await response.json();
      setAvailablePackages(data.packages || []);
      // Default: select all packages
      setSelectedPackageIds(data.packages?.map((p: FinancialPackage) => p.id) || []);
    } catch (error) {
      console.error('Failed to fetch packages:', error);
      toast({
        title: "Failed to Load Packages",
        description: "Could not load configured financial packages",
        variant: "destructive",
      });
    } finally {
      setLoadingPackages(false);
    }
  }, [toast]);

  useEffect(() => {
    if (selectedStatementType === 'Financial Package') {
      fetchAvailablePackages();
    }
  }, [selectedStatementType, fetchAvailablePackages]);

  // Toggle package selection
  const togglePackageSelection = (packageId: string) => {
    setSelectedPackageIds(prev =>
      prev.includes(packageId)
        ? prev.filter(id => id !== packageId)
        : [...prev, packageId]
    );
  };

  // Calculate package summary
  const getPackageSummary = () => {
    const selectedPackages = availablePackages.filter(p => selectedPackageIds.includes(p.id));
    
    const totalFiles = selectedPackages.reduce((sum, pkg) => {
      if (pkg.combine_to_pdf) {
        return sum + 1; // Single combined PDF per package
      }
      return sum + (pkg.entities.length * pkg.report_types.length);
    }, 0);
    
    const totalReports = selectedPackages.reduce((sum, pkg) =>
      sum + (pkg.entities.length * pkg.report_types.length), 0
    );
    
    return { packagesCount: selectedPackages.length, totalFiles, totalReports };
  };

const statementTypeOptions = [
  { value: 'TTM P&L', code: 'FS01', label: 'FS01', menuLabel: 'Income Statement - TTM Detail' },
  { value: 'TTM P&L Summary', code: 'FS02', label: 'FS02', menuLabel: 'Income Statement - TTM Summary' },
  { value: 'BS Summary Styled', code: 'FS03', label: 'FS03', menuLabel: 'Balance Sheet - TTM Detail' },
  { value: 'P&L Detail TTM', code: 'FS04', label: 'FS04', menuLabel: 'P&L Detail - TTM' },
  { value: 'P&L Detail', code: 'FS05', label: 'FS05', menuLabel: 'P&L Detail' },
  { value: 'Cost Center', code: 'FS06', label: 'FS06', menuLabel: 'Cost Center P&L' },
  { value: 'BS Summary', code: 'FS07', label: 'FS07', menuLabel: 'BS Summary - TTM (Legacy)' },
  { value: 'BS Detail TTM', code: 'FS08', label: 'FS08', menuLabel: 'BS Detail - TTM' },
  { value: 'BS Detail', code: 'FS09', label: 'FS09', menuLabel: 'BS Detail' },
  { value: 'Trial Balance', code: 'FS10', label: 'FS10', menuLabel: 'Trial Balance' },
  { value: 'Budget', code: 'FS11', label: 'FS11', menuLabel: 'Budget' },
  { value: 'Budget vs Actual', code: 'FS12', label: 'FS12', menuLabel: 'Budget vs Actual' },
  { value: 'Financial Package', code: 'FS13', label: 'FS13', menuLabel: 'Financial Package' },
  { value: 'P&L Summary', code: 'FS14', label: 'FS14', menuLabel: 'P&L Summary - TTM' }
];

const getStatementTypeLabel = (value: string) => {
  const option = statementTypeOptions.find(opt => opt.value === value);
  return option ? option.label : value;
};

const companyOptions = (selectedStatementType === 'Budget' || selectedStatementType === 'Budget vs Actual')
    ? [
        { value: 'PAS', label: 'PAS' },
        { value: 'PCH', label: 'PCH' },
        { value: 'CHA', label: 'CHA' }
      ]
    : [
        { value: 'PAS', label: 'PAS' },
        { value: 'PCH', label: 'PCH' },
        { value: 'CHA', label: 'CHA' },
        { value: 'CLE', label: 'CLE' },
        { value: 'TRA', label: 'TRA' }
      ];

  const monthOptions = [
    { value: 1, label: 'JAN' },
    { value: 2, label: 'FEB' },
    { value: 3, label: 'MAR' },
    { value: 4, label: 'APR' },
    { value: 5, label: 'MAY' },
    { value: 6, label: 'JUN' },
    { value: 7, label: 'JUL' },
    { value: 8, label: 'AUG' },
    { value: 9, label: 'SEP' },
    { value: 10, label: 'OCT' },
    { value: 11, label: 'NOV' },
    { value: 12, label: 'DEC' }
  ];

  const selectedData = financialData[selectedCompany];

  const handleExportPDF = async () => {
    if (selectedData && (selectedStatementType === 'TTM P&L' || selectedStatementType === 'TTM P&L Summary' || selectedStatementType === 'P&L Summary' || selectedStatementType === 'P&L Detail' || selectedStatementType === 'P&L Detail TTM' || selectedStatementType === 'Cost Center' || selectedStatementType === 'BS Summary' || selectedStatementType === 'BS Detail' || selectedStatementType === 'BS Detail TTM' || selectedStatementType === 'Trial Balance' || selectedStatementType === 'Budget' || selectedStatementType === 'Budget vs Actual' || selectedStatementType === 'BS Summary Styled')) {
      try {
        const year = selectedYear.toString();
        await printToPDF(selectedData, selectedCompany, year, monthOptions.find(m => m.value === selectedMonth)?.label || '', selectedStatementType, selectedCostCenter, segmentDescriptions[selectedCostCenter]);
        toast({
          title: "Success",
          description: "Print view opened successfully",
        });
      } catch (error) {
        toast({
          title: "Export Failed",
          description: error.message || "Failed to open print view",
          variant: "destructive",
        });
      }
    }
  };

  const handleExportXLSX = () => {
    if (selectedData && (selectedStatementType === 'TTM P&L' || selectedStatementType === 'TTM P&L Summary' || selectedStatementType === 'P&L Summary' || selectedStatementType === 'P&L Detail' || selectedStatementType === 'P&L Detail TTM' || selectedStatementType === 'Cost Center' || selectedStatementType === 'BS Summary' || selectedStatementType === 'BS Detail' || selectedStatementType === 'BS Detail TTM' || selectedStatementType === 'Trial Balance' || selectedStatementType === 'Budget' || selectedStatementType === 'Budget vs Actual' || selectedStatementType === 'BS Summary Styled')) {
      try {
        const year = selectedYear.toString();
        exportToXLSX(selectedData, selectedCompany, year, monthOptions.find(m => m.value === selectedMonth)?.label || '', selectedStatementType, selectedCostCenter, segmentDescriptions[selectedCostCenter]);
        toast({
          title: "Success", 
          description: "Excel file downloaded successfully",
        });
      } catch (error) {
        toast({
          title: "Export Failed",
          description: error.message || "Failed to export Excel file",
          variant: "destructive",
        });
      }
    }
  };
  
  const handleGenerateFinancialPackage = async () => {
    // Get selected packages
    const selectedPackages = availablePackages.filter(p => selectedPackageIds.includes(p.id));
    
    if (selectedPackages.length === 0) {
      toast({
        title: "No Packages Selected",
        description: "Please select at least one package to generate",
        variant: "destructive",
      });
      return;
    }
    
    const { totalFiles } = getPackageSummary();
    
    try {
      setIsGeneratingPackage(true);
      setPackageProgress({ current: 0, total: totalFiles, fileName: '', status: 'processing' });
      setPackageLog([]);
      
      toast({
        title: "Starting Financial Package Generation",
        description: `Generating ${totalFiles} PDFs from ${selectedPackages.length} package(s)...`,
      });
      
      // Fetch the comprehensive package data
      const packageData = await loadFinancialPackageData(selectedYear, selectedMonth);
      
      toast({
        title: "Data Loaded",
        description: "Generating PDFs for selected packages...",
      });
      
      // Generate PDFs using selected packages configuration
      const result = await generateFinancialPackage(
        packageData,
        selectedPackages,
        (current, total, fileName, status) => {
          setPackageProgress({ current, total, fileName, status });
          setPackageLog(prev => [...prev, { fileName, status }]);
        }
      );
      
      setIsGeneratingPackage(false);
      
      if (result.failed > 0) {
        toast({
          title: "Package Generation Completed with Errors",
          description: `Successfully generated ${result.successful} PDFs. ${result.failed} failed. Check the log for details.`,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Financial Package Complete!",
          description: `Successfully generated all ${result.successful} PDF reports`,
        });
      }
    } catch (error) {
      setIsGeneratingPackage(false);
      toast({
        title: "Package Generation Failed",
        description: error.message || "Failed to generate financial package",
        variant: "destructive",
      });
    }
  };

  const canExport = selectedData && (selectedStatementType === 'P&L Summary' || selectedStatementType === 'P&L Detail' || selectedStatementType === 'P&L Detail TTM' || selectedStatementType === 'Cost Center' || selectedStatementType === 'BS Summary' || selectedStatementType === 'BS Detail' || selectedStatementType === 'BS Detail TTM' || selectedStatementType === 'Trial Balance' || selectedStatementType === 'Budget' || selectedStatementType === 'Budget vs Actual' || selectedStatementType === 'TTM P&L' || selectedStatementType === 'TTM P&L Summary' || selectedStatementType === 'BS Summary Styled') && !isLoading;

  // Helper function to extract year and period from column index
  const getYearAndPeriodFromColumnIndex = useCallback((columnIndex: number): { year: number; period: number } => {
    if (!selectedData?.csv) return { year: selectedYear, period: selectedMonth };
    
    // Parse CSV headers
    const lines = selectedData.csv.split('\n');
    if (lines.length === 0) return { year: selectedYear, period: selectedMonth };
    
    const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
    const header = headers[columnIndex]?.toLowerCase() || '';
    
    console.log('[PERIOD] Column index:', columnIndex, 'Header:', header);
    
    // Month abbreviations to period numbers
    const monthMap: Record<string, number> = {
      'jan': 1, 'feb': 2, 'mar': 3, 'apr': 4,
      'may': 5, 'jun': 6, 'jul': 7, 'aug': 8,
      'sep': 9, 'oct': 10, 'nov': 11, 'dec': 12
    };
    
    // Try to extract month AND year from header (e.g., "nov-25", "jan-26")
    for (const [month, period] of Object.entries(monthMap)) {
      if (header.includes(month)) {
        // Try to extract year from header (e.g., "-25" or "-2025")
        const yearMatch = header.match(/-(\d{2,4})/);
        if (yearMatch) {
          let extractedYear = parseInt(yearMatch[1], 10);
          // Convert 2-digit year to 4-digit (e.g., 25 -> 2025)
          if (extractedYear < 100) {
            extractedYear = 2000 + extractedYear;
          }
          console.log('[PERIOD] Matched month:', month, 'Period:', period, 'Year:', extractedYear);
          return { year: extractedYear, period };
        }
        // No year in header - use selected year
        console.log('[PERIOD] Matched month:', month, 'Period:', period, 'Using selectedYear:', selectedYear);
        return { year: selectedYear, period };
      }
    }
    
    // For Trial Balance or single-column reports, use selected month/year
    if (selectedStatementType === 'Trial Balance' || headers.length <= 3) {
      console.log('[PERIOD] Using default for Trial Balance:', selectedYear, selectedMonth);
      return { year: selectedYear, period: selectedMonth };
    }
    
    // Fallback
    console.log('[PERIOD] Using fallback:', selectedYear, selectedMonth);
    return { year: selectedYear, period: selectedMonth };
  }, [selectedData, selectedMonth, selectedYear, selectedStatementType]);

  // Lookup original account types from normalized type
  const getOriginalAccountTypes = useCallback((normalizedType: string): {
    types?: string[];
    range?: { min: number; max: number };
    exactId?: number;
    namePattern?: string;
  } => {
    if (!accountTypeMappings) return { types: [normalizedType] };
    
    // Search in all categories for the normalized type
    const allMappings = [
      ...accountTypeMappings.revenue,
      ...accountTypeMappings.cogs,
      ...accountTypeMappings.expenses,
      ...accountTypeMappings.otherIncome,
      ...accountTypeMappings.otherExpenses
    ];
    
    const mapping = allMappings.find(m => m.normalizedName === normalizedType);
    
    if (mapping?.acctNamePattern) {
      return { namePattern: mapping.acctNamePattern };
    } else if (mapping?.acctTypeIdRange) {
      return { range: mapping.acctTypeIdRange };
    } else if (mapping?.acctTypeId !== undefined) {
      return { exactId: mapping.acctTypeId };
    } else if (mapping?.originalTypes) {
      return { types: mapping.originalTypes };
    }
    
    return { types: [normalizedType] };
  }, [accountTypeMappings]);

  // Handle cell click for drill-down
  const handleCellClick = useCallback((cellData: {
    acctId?: string;
    acctType?: string;
    description: string;
    value: number;
    columnIndex: number;
  }) => {
    const { year: clickedYear, period: clickedPeriod } = getYearAndPeriodFromColumnIndex(cellData.columnIndex);
    
    // For summary reports with acctType, get original account types or AcctTypeId info
    const result = cellData.acctType 
      ? getOriginalAccountTypes(cellData.acctType)
      : undefined;
    
    console.log('[DRILL-DOWN] Cell clicked:', {
      columnIndex: cellData.columnIndex,
      description: cellData.description,
      calculatedYear: clickedYear,
      calculatedPeriod: clickedPeriod,
      acctId: cellData.acctId,
      normalizedAcctType: cellData.acctType,
      originalAccountTypes: result?.types,
      acctTypeIdRange: result?.range,
      acctTypeIdExact: result?.exactId,
      acctNamePattern: result?.namePattern
    });
    
    setDrillDownData({
      company: selectedCompany,
      year: clickedYear,
      period: clickedPeriod,
      acctId: cellData.acctId,
      acctType: cellData.acctType && !result?.range && !result?.exactId && !result?.namePattern ? cellData.acctType : undefined,
      originalAccountTypes: result?.types,
      acctTypeIdRange: result?.range,
      acctTypeIdExact: result?.exactId,
      acctNamePattern: result?.namePattern,
      description: cellData.description,
      expectedValue: cellData.value
    });
    setDrillDownOpen(true);
  }, [selectedCompany, getYearAndPeriodFromColumnIndex, getOriginalAccountTypes]);

  return (
    <div className={`financial-scale w-full px-2 sm:px-4 lg:px-8 py-2 sm:py-4 space-y-6 ${
          selectedStatementType === 'P&L Detail' || selectedStatementType === 'BS Detail' || selectedStatementType === 'Cost Center' ? 'max-w-5xl mx-auto' : ''
        }`}>
        {/* Database Status */}
        <DatabaseStatus />
        
        {/* Header */}
        <div className="flex flex-wrap items-start gap-2 sm:gap-4 border-b-2 border-[#005596] pb-4 sticky top-0 z-40 bg-white -mx-2 sm:-mx-4 lg:-mx-8 px-2 sm:px-4 lg:px-8 -mt-2 sm:-mt-4 pt-2 sm:pt-4">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl lg:text-3xl leading-tight font-bold text-[#005596]">
              {selectedStatementType === 'TTM P&L' 
                ? 'Income Statement - TTM Detail' 
                : selectedStatementType === 'TTM P&L Summary'
                  ? 'Income Statement - TTM Summary'
                : selectedStatementType === 'BS Summary Styled'
                  ? 'Balance Sheet - TTM Detail'
                : selectedStatementType === 'P&L Detail TTM'
                  ? 'P&L Detail - TTM'
                  : `${selectedCompany} ${getStatementTypeLabel(selectedStatementType)}`}
              {selectedStatementType === 'Budget' ? ` - ${selectedYear}` : ''}
            </h1>
            {(selectedStatementType === 'TTM P&L' || selectedStatementType === 'TTM P&L Summary' || selectedStatementType === 'BS Summary Styled' || selectedStatementType === 'P&L Detail TTM') && (
              <h2 className="text-lg font-normal text-gray-700 mt-1">
                {(() => {
                  const companyNames: Record<string, string> = {
                    'PAS': 'ProActive Solutions USA',
                    'CHA': 'ProChaska',
                    'PCH': 'ProChemicals',
                    'PCS': 'ProCleaning Solutions USA',
                    'CLE': 'ProCleaning Solutions USA',
                    'TRA': 'ProTransport'
                  };
                  const companyName = companyNames[selectedCompany] || selectedCompany;
                  // Only show cost center for P&L reports
                  const costCenterName = (selectedStatementType === 'TTM P&L' || selectedStatementType === 'TTM P&L Summary' || selectedStatementType === 'P&L Detail TTM') && 
                    selectedCostCenter !== 'All' && segmentDescriptions[selectedCostCenter]
                    ? ` - ${segmentDescriptions[selectedCostCenter]}`
                    : '';
                  return `${companyName}${costCenterName}`;
                })()}
              </h2>
            )}
          </div>
          {/* Unified Filter Panel */}
          <div className="@container ml-auto flex-1 min-w-0 flex justify-end">
            <div className="ml-auto flex max-w-full flex-wrap justify-end items-center gap-1 @filters-md:gap-1.5 @filters-lg:gap-2 px-1.5 @filters-md:px-2 py-1 @filters-lg:py-1.5 rounded-lg border-2 border-[#00B259] bg-white shadow-sm">
            {/* Statement Type */}
            <div className="flex items-center gap-0.5 @filters-md:gap-1">
              <label className="hidden @filters-md:inline text-[10px] @filters-md:text-[11px] @filters-lg:text-xs font-medium text-[#005596] whitespace-nowrap">Report</label>
              <Select value={selectedStatementType} onValueChange={setSelectedStatementType}>
                <SelectTrigger className="w-[52px] @filters-md:w-[60px] @filters-lg:w-[70px] h-6 @filters-lg:h-7 border border-gray-300 text-[9px] @filters-md:text-[10px] @filters-lg:text-xs focus:border-[#00B259] [&>span]:text-gray-700">
                  <SelectValue placeholder="Report">
                    {statementTypeOptions.find(opt => opt.value === selectedStatementType)?.code}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className="bg-white">
                  {statementTypeOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.code} - {option.menuLabel}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="h-6 @filters-lg:h-7 w-px bg-gray-300" />
            
            {/* Entity */}
            <div className="flex items-center gap-0.5 @filters-md:gap-1">
              <label className="hidden @filters-md:inline text-[10px] @filters-md:text-[11px] @filters-lg:text-xs font-medium text-[#005596] whitespace-nowrap">Entity</label>
              <Select 
                value={selectedCompany} 
                onValueChange={setSelectedCompany}
                disabled={selectedStatementType === 'Financial Package'}
              >
                <SelectTrigger className="w-[52px] @filters-md:w-[60px] @filters-lg:w-[70px] h-6 @filters-lg:h-7 border border-gray-300 text-[9px] @filters-md:text-[10px] @filters-lg:text-xs focus:border-[#00B259] [&>span]:text-gray-700">
                  <SelectValue placeholder="Entity" />
                </SelectTrigger>
                <SelectContent className="bg-white">
                  {companyOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            {(selectedStatementType === 'TTM P&L' || selectedStatementType === 'TTM P&L Summary') && (
              <>
                <div className="h-6 @filters-lg:h-7 w-px bg-gray-300" />
                <div className="flex items-center gap-0.5 @filters-md:gap-1">
                  <label className="hidden @filters-md:inline text-[10px] @filters-md:text-[11px] @filters-lg:text-xs font-medium text-[#005596] whitespace-nowrap">Cost Ctr</label>
                  <Select value={selectedCostCenter} onValueChange={setSelectedCostCenter}>
                    <SelectTrigger className="w-[50px] @filters-md:w-[58px] @filters-lg:w-[65px] h-6 @filters-lg:h-7 border border-gray-300 text-[9px] @filters-md:text-[10px] @filters-lg:text-xs focus:border-[#00B259] [&>span]:text-gray-700">
                      <SelectValue placeholder="All" />
                    </SelectTrigger>
                    <SelectContent className="bg-white">
                      <SelectItem value="All">All</SelectItem>
                      {availableCostCenters.map((cc) => (
                        <SelectItem key={cc} value={cc}>
                          {segmentDescriptions[cc] ? `${cc} - ${segmentDescriptions[cc]}` : cc}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}
            
            <div className="h-6 @filters-lg:h-7 w-px bg-gray-300" />
            
            {/* Year */}
            <div className="flex items-center gap-0.5 @filters-md:gap-1">
              <label className="hidden @filters-md:inline text-[10px] @filters-md:text-[11px] @filters-lg:text-xs font-medium text-[#005596] whitespace-nowrap">Year</label>
              <Select 
                value={selectedStatementType === 'Budget P&L 2025' ? '2025' : selectedYear?.toString() || ''} 
                onValueChange={(value) => setSelectedYear(parseInt(value))}
                disabled={selectedStatementType === 'Budget P&L 2025'}
              >
                <SelectTrigger className="w-[52px] @filters-md:w-[60px] @filters-lg:w-[70px] h-6 @filters-lg:h-7 border border-gray-300 text-[9px] @filters-md:text-[10px] @filters-lg:text-xs focus:border-[#00B259] [&>span]:text-gray-700">
                  <SelectValue placeholder="Year" />
                </SelectTrigger>
                <SelectContent className="bg-white">
                  {selectedStatementType === 'Budget P&L 2025' ? (
                    <SelectItem value="2025">2025</SelectItem>
                  ) : (
                    availableYears.map((year) => (
                      <SelectItem key={year} value={year.toString()}>
                        {year}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
            
            {selectedStatementType !== 'Budget P&L 2025' && (
              <>
                <div className="h-6 @filters-lg:h-7 w-px bg-gray-300" />
                <div className="flex items-center gap-0.5 @filters-md:gap-1">
                  <label className="hidden @filters-md:inline text-[10px] @filters-md:text-[11px] @filters-lg:text-xs font-medium text-[#005596] whitespace-nowrap">Month</label>
                  <Select value={selectedMonth?.toString() || ''} onValueChange={(value) => setSelectedMonth(parseInt(value))}>
                    <SelectTrigger className="w-[50px] @filters-md:w-[58px] @filters-lg:w-[65px] h-6 @filters-lg:h-7 border border-gray-300 text-[9px] @filters-md:text-[10px] @filters-lg:text-xs focus:border-[#00B259] [&>span]:text-gray-700">
                      <SelectValue placeholder="Month" />
                    </SelectTrigger>
                    <SelectContent className="bg-white">
                      {monthOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value.toString()}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}

            <div className="h-6 @filters-lg:h-7 w-px bg-gray-300" />

            {/* Action buttons */}
            <Button
              variant="ghost"
              onClick={refreshData}
              disabled={isRefreshing || isLoading}
              title="Refresh"
              className="h-6 w-6 @filters-lg:h-7 @filters-lg:w-7 p-0 text-[#00B259] hover:bg-[#00B259]/10"
            >
              <RefreshCw className={`h-3.5 w-3.5 @filters-lg:h-4 @filters-lg:w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            </Button>
            {canExport && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" title="Export" className="h-6 w-6 @filters-lg:h-7 @filters-lg:w-7 p-0 text-[#00B259] hover:bg-[#00B259]/10">
                    <Download className="h-3.5 w-3.5 @filters-lg:h-4 @filters-lg:w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="bg-white">
                  <DropdownMenuItem onClick={handleExportPDF}>
                    <FileText className="mr-2 h-4 w-4" />
                    Print PDF
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={handleExportXLSX}>
                    <FileSpreadsheet className="mr-2 h-4 w-4" />
                    Export XLSX
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            </div>
          </div>
        </div>

        {/* Table Container */}
        <div>
          {selectedStatementType === 'Financial Package' ? (
            <div className="max-w-3xl mx-auto py-8">
              <div className="bg-white rounded-lg shadow-lg p-6 border-l-4 border-[#00B259]">
                <div className="text-center mb-4">
                  <Package className="h-10 w-10 text-[#00B259] mx-auto mb-2" />
                  <h3 className="text-xl font-bold text-[#005596]">Financial Package Generator</h3>
                </div>
                
                {/* Package Selection */}
                {loadingPackages ? (
                  <div className="flex items-center justify-center py-6">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#00B259]"></div>
                    <span className="ml-3 text-gray-500 text-sm">Loading packages...</span>
                  </div>
                ) : availablePackages.length === 0 ? (
                  <div className="text-center py-6 text-gray-500">
                    <FileStack className="h-10 w-10 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">No financial packages configured.</p>
                    <p className="text-xs mt-1">Configure packages in Admin Settings → Financials tab.</p>
                  </div>
                ) : (
                  <>
                    {/* Select All / Deselect All */}
                    <div className="flex gap-2 mb-3 justify-center">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedPackageIds(availablePackages.map(p => p.id))}
                        disabled={selectedPackageIds.length === availablePackages.length}
                        className="text-xs h-7 border-gray-300"
                      >
                        Select All
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedPackageIds([])}
                        disabled={selectedPackageIds.length === 0}
                        className="text-xs h-7 border-gray-300"
                      >
                        Deselect All
                      </Button>
                    </div>

                    {/* Package List */}
                    <ScrollArea className="h-[160px] border border-gray-200 rounded-lg p-2 mb-4">
                      <div className="space-y-1.5">
                        {availablePackages.map(pkg => (
                          <label
                            key={pkg.id}
                            className={`flex items-center gap-2 p-2 border rounded cursor-pointer transition-colors ${
                              selectedPackageIds.includes(pkg.id)
                                ? 'bg-[#00B259]/10 border-[#00B259]'
                                : 'border-gray-200 hover:bg-gray-50'
                            }`}
                          >
                            <Checkbox
                              checked={selectedPackageIds.includes(pkg.id)}
                              onCheckedChange={() => togglePackageSelection(pkg.id)}
                              className="h-4 w-4"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="font-medium text-[#005596] text-sm">{pkg.name}</div>
                              <div className="text-xs text-gray-500">
                                {pkg.entities.join(', ')} · {pkg.report_types.length} reports · {pkg.combine_to_pdf ? 'Combined' : 'Separate'}
                              </div>
                            </div>
                            <div className="text-xs text-gray-400">
                              {pkg.combine_to_pdf ? '1 file' : `${pkg.entities.length * pkg.report_types.length} files`}
                            </div>
                          </label>
                        ))}
                      </div>
                    </ScrollArea>

                    {/* Summary */}
                    <div className="bg-gray-50 rounded-lg p-3 mb-4 text-center">
                      <div className="grid grid-cols-3 gap-3 text-sm">
                        <div>
                          <div className="text-lg font-bold text-[#005596]">{getPackageSummary().packagesCount}</div>
                          <div className="text-xs text-gray-500">Packages</div>
                        </div>
                        <div>
                          <div className="text-lg font-bold text-[#005596]">{getPackageSummary().totalReports}</div>
                          <div className="text-xs text-gray-500">Reports</div>
                        </div>
                        <div>
                          <div className="text-lg font-bold text-[#005596]">{getPackageSummary().totalFiles}</div>
                          <div className="text-xs text-gray-500">PDF Files</div>
                        </div>
                      </div>
                      <p className="text-xs text-[#005596] font-medium mt-2">
                        Period: {monthOptions.find(m => m.value === selectedMonth)?.label} {selectedYear}
                      </p>
                    </div>
                
                    {!isGeneratingPackage && packageLog.length === 0 && (
                      <Button
                        onClick={handleGenerateFinancialPackage}
                        disabled={isLoading || selectedPackageIds.length === 0}
                        className="w-full bg-[#00B259] hover:bg-[#00B259]/90 text-white py-4 text-base"
                      >
                        <Package className="mr-2 h-5 w-5" />
                        Generate Financial Package
                      </Button>
                    )}
                  </>
                )}
                
                {(isGeneratingPackage || packageLog.length > 0) && (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Progress</span>
                        <span className="text-foreground font-medium">
                          {packageProgress.current} / {packageProgress.total} PDFs
                        </span>
                      </div>
                      <Progress value={(packageProgress.current / packageProgress.total) * 100} className="h-3" />
                      {isGeneratingPackage && (
                        <p className="text-sm text-muted-foreground text-center">
                          {packageProgress.status === 'processing' ? 'Generating: ' : 'Completed: '}
                          {packageProgress.fileName}
                        </p>
                      )}
                    </div>
                    
                    <div className="max-h-64 overflow-y-auto border rounded-lg p-4 bg-muted/20">
                      <h4 className="font-medium text-sm mb-2 text-foreground">Generation Log</h4>
                      <div className="space-y-1">
                        {packageLog.map((log, idx) => (
                          <div key={idx} className="flex items-center gap-2 text-xs">
                            {log.status === 'success' && <span className="text-green-600">✓</span>}
                            {log.status === 'error' && <span className="text-destructive">✗</span>}
                            {log.status === 'processing' && <span className="text-primary">⋯</span>}
                            <span className={log.status === 'error' ? 'text-destructive' : 'text-muted-foreground'}>
                              {log.fileName}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                    
                    {!isGeneratingPackage && (
                      <Button
                        onClick={handleGenerateFinancialPackage}
                        variant="outline"
                        className="w-full border-primary text-primary hover:bg-primary hover:text-primary-foreground"
                      >
                        Generate Again
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : selectedStatementType !== 'P&L Summary' && selectedStatementType !== 'P&L Detail' && selectedStatementType !== 'P&L Detail TTM' && selectedStatementType !== 'Cost Center' && selectedStatementType !== 'BS Summary' && selectedStatementType !== 'BS Detail' && selectedStatementType !== 'BS Detail TTM' && selectedStatementType !== 'BS Summary Styled' && selectedStatementType !== 'Trial Balance' && selectedStatementType !== 'Budget' && selectedStatementType !== 'Budget vs Actual' && selectedStatementType !== 'TTM P&L' && selectedStatementType !== 'TTM P&L Summary' ? (
            <div className="text-center py-12">
              <div className="bg-muted/50 rounded-lg p-8">
                <h3 className="text-lg font-semibold text-foreground mb-2">{selectedStatementType}</h3>
                <p className="text-muted-foreground">Coming Soon</p>
                <p className="text-sm text-muted-foreground mt-2">
                  This financial statement type is currently under development.
                </p>
              </div>
            </div>
          ) : isLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#005596]"></div>
              <span className="ml-3 text-muted-foreground">Loading financial data...</span>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-12 space-y-4">
              <div className="text-destructive text-center max-w-2xl">{error}</div>
              <div className="text-sm text-muted-foreground text-center">
                Try refreshing the page or check that the backend API is running
              </div>
              <Button 
                variant="outline" 
                onClick={() => window.location.reload()}
                className="mt-2"
              >
                Refresh Page
              </Button>
            </div>
          ) : selectedData ? (
            <div
              className="@container w-full"
              style={{
                /*
                  Fluid container-query sizing for FinancialTable2.
                  Uses cqw (1% of container width) so cells scale CONTINUOUSLY
                  with the actual available width — which shrinks when the
                  sidebar opens. clamp() guards the min/max so the table
                  never collapses or blows up at extremes.

                  Tune the middle coefficient if overall feel is off:
                    bigger  → raise (e.g. 1.05cqw)
                    smaller → lower (e.g. 0.85cqw)
                */
                ["--cell-fs" as any]: "clamp(9px, 0.95cqw, 14px)",
                ["--cell-px" as any]: "clamp(2px, 0.4cqw, 12px)",
                ["--cell-py" as any]: "clamp(0px, 0.15cqw, 6px)",
              } as React.CSSProperties}
            >
              <div className="
                [&_td]:!text-[length:var(--cell-fs)] [&_th]:!text-[length:var(--cell-fs)]
                [&_td]:!pl-[var(--cell-px)] [&_th]:!pl-[var(--cell-px)]
                [&_td]:!pr-[var(--cell-px)] [&_th]:!pr-[var(--cell-px)]
                [&_td]:!pt-[var(--cell-py)] [&_th]:!pt-[var(--cell-py)]
                [&_td]:!pb-[var(--cell-py)] [&_th]:!pb-[var(--cell-py)]
              ">
                <FinancialTable2 
                  data={selectedData} 
                  reportType={selectedStatementType}
                  onCellClick={handleCellClick}
                />
              </div>
            </div>
          ) : (
            <p className="text-center text-muted-foreground">
              No data available for this selection.
            </p>
          )}
        </div>
        
        <div className="text-xs text-gray-500 mt-6 text-center">
          ------ These unaudited financial statements are intended for management use only ------
        </div>
      
      {/* Drill-down dialog */}
      {drillDownData && (
        <JournalDrillDownDialog
          open={drillDownOpen}
          onOpenChange={setDrillDownOpen}
          company={drillDownData.company}
          year={drillDownData.year}
          period={drillDownData.period}
          acctId={drillDownData.acctId}
          acctType={drillDownData.acctType}
          originalAccountTypes={drillDownData.originalAccountTypes}
          acctTypeIdRange={drillDownData.acctTypeIdRange}
          acctTypeIdExact={drillDownData.acctTypeIdExact}
          acctNamePattern={drillDownData.acctNamePattern}
          cellDescription={drillDownData.description}
          expectedValue={drillDownData.expectedValue}
        />
      )}
    </div>
  );
}