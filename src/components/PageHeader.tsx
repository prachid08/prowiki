import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { RefreshCw, Download, FileText, FileSpreadsheet, Loader2 } from "lucide-react";
import { ReactNode } from "react";

export interface ExportMenuItem {
  label: string;
  icon: ReactNode;
  onClick: () => void;
}

export interface PageHeaderProps {
  // Title & Subtitle
  title: string;
  subtitle?: string;
  
  // Filter visibility flags
  showReportTypeFilter?: boolean;
  showCompanyFilter?: boolean;
  showRepFilter?: boolean;
  showCostCenterFilter?: boolean;
  showYearFilter?: boolean;
  showMonthFilter?: boolean;
  showPeriodFilter?: boolean;
  
  // Report type filter (Financials page)
  selectedReportType?: string;
  onReportTypeChange?: (value: string) => void;
  reportTypeOptions?: { value: string; code: string; menuLabel: string }[];
  
  // Company filter
  selectedCompany?: string;
  onCompanyChange?: (value: string) => void;
  companyOptions?: { value: string; label: string }[];
  companyDisabled?: boolean;
  
  // Rep filter
  selectedRep?: string;
  onRepChange?: (value: string) => void;
  repOptions?: { value: string; label: string }[];
  
  // Cost Center filter
  selectedCostCenter?: string;
  onCostCenterChange?: (value: string) => void;
  costCenterOptions?: { value: string; label: string }[];
  
  // Year filter
  selectedYear?: number;
  onYearChange?: (value: number) => void;
  availableYears?: number[];
  yearDisabled?: boolean;
  
  // Month filter
  selectedMonth?: number;
  onMonthChange?: (value: number) => void;
  monthOptions?: { value: number; label: string }[];
  
  // Period filter (Sales: MTD/QTD/YTD/Monthly)
  selectedPeriod?: string;
  onPeriodChange?: (value: string) => void;
  periodOptions?: { value: string; label: string }[];
  
  // Action buttons
  onRefresh?: () => void;
  isRefreshing?: boolean;
  onExport?: () => void;
  exportLoading?: boolean;
  exportMenuItems?: ExportMenuItem[];
  
  // Additional custom actions
  additionalActions?: ReactNode;

  // Sticky behavior - pins header to top of scrollable parent
  sticky?: boolean;
}

export function PageHeader({
  title,
  subtitle,
  
  showReportTypeFilter = false,
  showCompanyFilter = false,
  showRepFilter = false,
  showCostCenterFilter = false,
  showYearFilter = false,
  showMonthFilter = false,
  showPeriodFilter = false,
  
  selectedReportType,
  onReportTypeChange,
  reportTypeOptions = [],
  
  selectedCompany,
  onCompanyChange,
  companyOptions = [],
  companyDisabled = false,
  
  selectedRep,
  onRepChange,
  repOptions = [],
  
  selectedCostCenter,
  onCostCenterChange,
  costCenterOptions = [],
  
  selectedYear,
  onYearChange,
  availableYears = [],
  yearDisabled = false,
  
  selectedMonth,
  onMonthChange,
  monthOptions = [],
  
  selectedPeriod,
  onPeriodChange,
  periodOptions = [],
  
  onRefresh,
  isRefreshing = false,
  onExport,
  exportLoading = false,
  exportMenuItems,
  
  additionalActions,
  sticky = false,
}: PageHeaderProps) {
  // Track which filters are actually visible to manage dividers
  const hasAnyFilter = showReportTypeFilter || showCompanyFilter || showRepFilter || showCostCenterFilter || 
                       showYearFilter || showMonthFilter || showPeriodFilter;
  
  // Explicit visibility checks for divider logic
  const hasReportType = showReportTypeFilter && reportTypeOptions.length > 0;
  const hasCompany = showCompanyFilter && companyOptions.length > 0;
  const hasRep = showRepFilter && repOptions.length > 0;
  const hasCostCenter = showCostCenterFilter && costCenterOptions.length > 0;
  const hasYear = showYearFilter && availableYears.length > 0;
  const hasMonth = showMonthFilter && monthOptions.length > 0;
  const hasPeriod = showPeriodFilter && periodOptions.length > 0;

  return (
    <div className={`flex flex-col space-y-4 sm:flex-row sm:items-center sm:justify-between sm:space-y-0 border-b-2 border-[#005596] pb-4 ${sticky ? 'sticky top-0 z-40 bg-white -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 -mt-4 sm:-mt-6 lg:-mt-8 pt-4 sm:pt-6 lg:pt-8' : ''}`}>
      {/* Title & Subtitle */}
      <div>
        <h1 className="text-3xl font-bold text-[#005596]">{title}</h1>
        {subtitle && (
          <h2 className="text-lg font-normal text-gray-700 mt-1">{subtitle}</h2>
        )}
      </div>

      {/* Unified Filter Panel */}
      {hasAnyFilter && (
        <div className="@container flex-1 min-w-0 sm:ml-auto"><div className="inline-flex flex-nowrap items-center gap-1 @filters-md:gap-1.5 @filters-lg:gap-2 px-1.5 @filters-md:px-2 py-1 @filters-lg:py-1.5 rounded-lg border-2 border-[#00B259] bg-white shadow-sm ml-auto">
          {/* Report Type Filter */}
          {hasReportType && (
            <div className="flex items-center gap-0.5 @filters-md:gap-1 @filters-lg:gap-2">
              <label className="hidden @filters-md:inline text-[10px] @filters-md:text-[11px] @filters-lg:text-xs font-medium text-[#005596] whitespace-nowrap">Report</label>
              <Select value={selectedReportType} onValueChange={onReportTypeChange}>
                <SelectTrigger title="Report" className="w-[70px] @filters-md:w-[75px] @filters-lg:w-[80px] h-6 @filters-lg:h-7 border border-gray-300 text-[10px] @filters-md:text-[11px] @filters-lg:text-xs focus:border-[#00B259] [&>span]:text-gray-700">
                  <SelectValue placeholder="Report">
                    {reportTypeOptions.find(opt => opt.value === selectedReportType)?.code}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className="bg-white">
                  {reportTypeOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.code} - {option.menuLabel}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Company/Entity Filter */}
          {hasCompany && (
            <>
              {hasReportType && <div className="h-6 @filters-lg:h-7 w-px bg-gray-300" />}
              <div className="flex items-center gap-0.5 @filters-md:gap-1 @filters-lg:gap-2">
                <label className="hidden @filters-md:inline text-[10px] @filters-md:text-[11px] @filters-lg:text-xs font-medium text-[#005596] whitespace-nowrap">Entity</label>
                <Select 
                  value={selectedCompany} 
                  onValueChange={onCompanyChange}
                  disabled={companyDisabled}
                >
                  <SelectTrigger title="Entity" className="w-[72px] @filters-md:w-[78px] @filters-lg:w-[85px] h-6 @filters-lg:h-7 border border-gray-300 text-[10px] @filters-md:text-[11px] @filters-lg:text-xs focus:border-[#00B259] [&>span]:text-gray-700">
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
            </>
          )}

          {/* Rep Filter */}
          {hasRep && (
            <>
              {(hasReportType || hasCompany) && <div className="h-6 @filters-lg:h-7 w-px bg-gray-300" />}
              <div className="flex items-center gap-0.5 @filters-md:gap-1 @filters-lg:gap-2">
                <label className="hidden @filters-md:inline text-[10px] @filters-md:text-[11px] @filters-lg:text-xs font-medium text-[#005596] whitespace-nowrap">Rep</label>
                <Select value={selectedRep} onValueChange={onRepChange}>
                  <SelectTrigger title="Rep" className="w-[65px] @filters-md:w-[70px] @filters-lg:w-[75px] h-6 @filters-lg:h-7 border border-gray-300 text-[10px] @filters-md:text-[11px] @filters-lg:text-xs focus:border-[#00B259] [&>span]:text-gray-700">
                    <SelectValue placeholder="All">{selectedRep}</SelectValue>
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="All">All</SelectItem>
                    {repOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </>
          )}

          {/* Cost Center Filter */}
          {hasCostCenter && (
            <>
              {(hasReportType || hasCompany || hasRep) && <div className="h-6 @filters-lg:h-7 w-px bg-gray-300" />}
              <div className="flex items-center gap-0.5 @filters-md:gap-1 @filters-lg:gap-2">
                <label className="hidden @filters-md:inline text-[10px] @filters-md:text-[11px] @filters-lg:text-xs font-medium text-[#005596] whitespace-nowrap">Cost Ctr</label>
                <Select value={selectedCostCenter} onValueChange={onCostCenterChange}>
                  <SelectTrigger title="Cost Center" className="w-[65px] @filters-md:w-[70px] @filters-lg:w-[75px] h-6 @filters-lg:h-7 border border-gray-300 text-[10px] @filters-md:text-[11px] @filters-lg:text-xs focus:border-[#00B259] [&>span]:text-gray-700">
                    <SelectValue placeholder="All" />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    {costCenterOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </>
          )}

          {/* Year Filter */}
          {hasYear && (
            <>
              {(hasReportType || hasCompany || hasRep || hasCostCenter) && <div className="h-6 @filters-lg:h-7 w-px bg-gray-300" />}
              <div className="flex items-center gap-0.5 @filters-md:gap-1 @filters-lg:gap-2">
                <label className="hidden @filters-md:inline text-[10px] @filters-md:text-[11px] @filters-lg:text-xs font-medium text-[#005596] whitespace-nowrap">Year</label>
                <Select 
                  value={selectedYear?.toString() || ''} 
                  onValueChange={(value) => onYearChange?.(parseInt(value))}
                  disabled={yearDisabled}
                >
                  <SelectTrigger title="Year" className="w-[68px] @filters-md:w-[74px] @filters-lg:w-[80px] h-6 @filters-lg:h-7 border border-gray-300 text-[10px] @filters-md:text-[11px] @filters-lg:text-xs focus:border-[#00B259] [&>span]:text-gray-700">
                    <SelectValue placeholder="Year" />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    {availableYears.map((year) => (
                      <SelectItem key={year} value={year.toString()}>
                        {year}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </>
          )}

          {/* Month Filter */}
          {hasMonth && (
            <>
              {hasYear && <div className="h-6 @filters-lg:h-7 w-px bg-gray-300" />}
              <div className="flex items-center gap-0.5 @filters-md:gap-1 @filters-lg:gap-2">
                <label className="hidden @filters-md:inline text-[10px] @filters-md:text-[11px] @filters-lg:text-xs font-medium text-[#005596] whitespace-nowrap">Month</label>
                <Select 
                  value={selectedMonth?.toString() || ''} 
                  onValueChange={(value) => onMonthChange?.(parseInt(value))}
                >
                  <SelectTrigger title="Month" className="w-[65px] @filters-md:w-[70px] @filters-lg:w-[75px] h-6 @filters-lg:h-7 border border-gray-300 text-[10px] @filters-md:text-[11px] @filters-lg:text-xs focus:border-[#00B259] [&>span]:text-gray-700">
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

          {/* Period Filter (Sales: MTD/QTD/YTD) */}
          {hasPeriod && (
            <>
              {hasMonth && <div className="h-6 @filters-lg:h-7 w-px bg-gray-300" />}
              <div className="flex items-center gap-0.5 @filters-md:gap-1 @filters-lg:gap-2">
                <label className="hidden @filters-md:inline text-[10px] @filters-md:text-[11px] @filters-lg:text-xs font-medium text-[#005596] whitespace-nowrap">View</label>
                <Select value={selectedPeriod} onValueChange={onPeriodChange}>
                  <SelectTrigger title="View" className="w-[80px] @filters-md:w-[88px] @filters-lg:w-[95px] h-6 @filters-lg:h-7 border border-gray-300 text-[10px] @filters-md:text-[11px] @filters-lg:text-xs focus:border-[#00B259] [&>span]:text-gray-700">
                    <SelectValue placeholder="Period" />
                  </SelectTrigger>
                  <SelectContent className="bg-white">
                    {periodOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </>
          )}

          {/* Action buttons */}
          <div className="ml-auto flex items-center gap-0.5 flex-shrink-0">
            {additionalActions}
            
            {onRefresh && (
              <Button
                variant="ghost"
                onClick={onRefresh}
                disabled={isRefreshing}
                title="Refresh"
                className="h-6 w-6 @filters-lg:h-7 @filters-lg:w-7 p-0 text-[#00B259] hover:bg-[#00B259]/10"
              >
                {isRefreshing ? (
                  <Loader2 className="h-3.5 w-3.5 @filters-lg:h-4 @filters-lg:w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5 @filters-lg:h-4 @filters-lg:w-4" />
                )}
              </Button>
            )}
            
            {/* Export with menu items */}
            {exportMenuItems && exportMenuItems.length > 0 && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button 
                    variant="ghost" 
                    title="Export"
                    className="h-6 w-6 @filters-lg:h-7 @filters-lg:w-7 p-0 text-[#00B259] hover:bg-[#00B259]/10"
                    disabled={exportLoading}
                  >
                    {exportLoading ? (
                      <Loader2 className="h-3.5 w-3.5 @filters-lg:h-4 @filters-lg:w-4 animate-spin" />
                    ) : (
                      <Download className="h-3.5 w-3.5 @filters-lg:h-4 @filters-lg:w-4" />
                    )}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="bg-white">
                  {exportMenuItems.map((item, idx) => (
                    <DropdownMenuItem key={idx} onClick={item.onClick}>
                      {item.icon}
                      <span className="ml-2">{item.label}</span>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            
            {/* Simple export button (no menu) */}
            {onExport && !exportMenuItems && (
              <Button
                variant="ghost"
                onClick={onExport}
                disabled={exportLoading}
                title="Export"
                className="h-6 w-6 @filters-lg:h-7 @filters-lg:w-7 p-0 text-[#00B259] hover:bg-[#00B259]/10"
              >
                {exportLoading ? (
                  <Loader2 className="h-3.5 w-3.5 @filters-lg:h-4 @filters-lg:w-4 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5 @filters-lg:h-4 @filters-lg:w-4" />
                )}
              </Button>
            )}
          </div>
        </div>
        </div>
      )}
    </div>
  );
}
