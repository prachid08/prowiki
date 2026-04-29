interface GLJournalEntry {
  Entity: string;
  AcctId: string;
  AcctName: string;
  Period: number;
  Year: number;
  DebitAmt: number;
  CreditAmt: number;
  Amount: number;
  AcctClass: string;
  AcctType: string;
}

interface ProcessedFinancialData {
  kpis: Array<{
    id: string;
    title: string;
    value: number;
    previousValue: number;
    format: "currency" | "number" | "percentage";
    trend: "up" | "down";
    change: number;
  }>;
  chartData: {
    revenue: Array<{ entity: string; current: number; previous: number }>;
    expenses: Array<{ entity: string; current: number; previous: number }>;
    profitability: Array<{ entity: string; grossMargin: number; netMargin: number }>;
    accountClasses: Array<{ name: string; value: number; color: string }>;
  };
}

export class FinancialDataProcessor {
  private data: GLJournalEntry[];
  
  constructor(glData: GLJournalEntry[]) {
    this.data = glData;
  }

  private getCurrentPeriod(): number {
    const currentDate = new Date();
    return currentDate.getMonth() + 1; // JavaScript months are 0-indexed
  }

  private filterByClassAndPeriod(
    acctClass: string, 
    year: number, 
    period?: number
  ): GLJournalEntry[] {
    return this.data.filter(entry => 
      entry.AcctClass === acctClass && 
      entry.Year === year &&
      (period ? entry.Period === period : true)
    );
  }

  private sumAmountsByEntity(entries: GLJournalEntry[]): Record<string, number> {
    return entries.reduce((acc, entry) => {
      acc[entry.Entity] = (acc[entry.Entity] || 0) + entry.Amount;
      return acc;
    }, {} as Record<string, number>);
  }

  private calculateTotalAmount(entries: GLJournalEntry[]): number {
    return entries.reduce((sum, entry) => sum + entry.Amount, 0);
  }

  private calculateRevenueAmount(entries: GLJournalEntry[]): number {
    // Sales accounts are typically negative in GL, so multiply by -1 to get positive revenue
    return Math.abs(entries.reduce((sum, entry) => sum + entry.Amount, 0));
  }

  private calculateKPIs(): ProcessedFinancialData['kpis'] {
    const currentYear = new Date().getFullYear();
    const previousYear = currentYear - 1;
    const currentPeriod = this.getCurrentPeriod();

    // Revenue KPI
    const currentRevenue = this.calculateTotalAmount(
      this.filterByClassAndPeriod('Sales', currentYear)
    );
    const previousRevenue = this.calculateTotalAmount(
      this.filterByClassAndPeriod('Sales', previousYear)
    );
    const revenueChange = previousRevenue ? ((currentRevenue - previousRevenue) / previousRevenue) * 100 : 0;

    // Expenses KPI
    const currentExpenses = Math.abs(this.calculateTotalAmount(
      this.filterByClassAndPeriod('Expenses', currentYear)
    ));
    const previousExpenses = Math.abs(this.calculateTotalAmount(
      this.filterByClassAndPeriod('Expenses', previousYear)
    ));
    const expenseChange = previousExpenses ? ((currentExpenses - previousExpenses) / previousExpenses) * 100 : 0;

    // Net Income KPI
    const currentNetIncome = currentRevenue - currentExpenses;
    const previousNetIncome = previousRevenue - previousExpenses;
    const netIncomeChange = previousNetIncome ? ((currentNetIncome - previousNetIncome) / Math.abs(previousNetIncome)) * 100 : 0;

    // Gross Margin KPI
    const currentGrossMargin = currentRevenue ? (currentNetIncome / currentRevenue) * 100 : 0;
    const previousGrossMargin = previousRevenue ? (previousNetIncome / previousRevenue) * 100 : 0;
    const marginChange = previousGrossMargin ? currentGrossMargin - previousGrossMargin : 0;

    return [
      {
        id: "revenue",
        title: "Total Revenue",
        value: currentRevenue,
        previousValue: previousRevenue,
        format: "currency",
        trend: revenueChange >= 0 ? "up" : "down",
        change: Math.abs(revenueChange)
      },
      {
        id: "expenses",
        title: "Total Expenses",
        value: currentExpenses,
        previousValue: previousExpenses,
        format: "currency",
        trend: expenseChange <= 0 ? "up" : "down", // Lower expenses is good
        change: Math.abs(expenseChange)
      },
      {
        id: "netIncome",
        title: "Net Income",
        value: currentNetIncome,
        previousValue: previousNetIncome,
        format: "currency",
        trend: netIncomeChange >= 0 ? "up" : "down",
        change: Math.abs(netIncomeChange)
      },
      {
        id: "grossMargin",
        title: "Gross Margin",
        value: currentGrossMargin,
        previousValue: previousGrossMargin,
        format: "percentage",
        trend: marginChange >= 0 ? "up" : "down",
        change: Math.abs(marginChange)
      }
    ];
  }

  private calculateChartData(): ProcessedFinancialData['chartData'] {
    const currentYear = new Date().getFullYear();
    const previousYear = currentYear - 1;
    const entities = [...new Set(this.data.map(entry => entry.Entity))];
    
    // Revenue by Entity - June YTD
    const revenueByEntity = entities.map(entity => {
      const currentSalesEntries = this.data.filter(entry => 
        entry.Entity === entity && 
        entry.AcctClass === 'Sales' && 
        entry.AcctType?.trim() === 'Sales Third Party' &&
        entry.Year === currentYear &&
        entry.Period <= 6  // June YTD (periods 1-6)
      );
      const previousSalesEntries = this.data.filter(entry => 
        entry.Entity === entity && 
        entry.AcctClass === 'Sales' && 
        entry.AcctType?.trim() === 'Sales Third Party' &&
        entry.Year === previousYear &&
        entry.Period <= 6  // June YTD (periods 1-6)
      );

      // Use calculateRevenueAmount to convert negative sales to positive revenue
      const currentRevenue = this.calculateRevenueAmount(currentSalesEntries);
      const previousRevenue = this.calculateRevenueAmount(previousSalesEntries);

      // Debug logging
      console.log(`Entity: ${entity}, Current (${currentYear}): ${currentRevenue}, Previous (${previousYear}): ${previousRevenue}`);
      console.log(`Current entries count:`, currentSalesEntries.length, `Previous entries count:`, previousSalesEntries.length);
      
      return {
        entity,
        current: currentRevenue,
        previous: previousRevenue
      };
    });

    // Expenses by Entity
    const expensesByEntity = entities.map(entity => {
      const currentExpenses = Math.abs(this.calculateTotalAmount(
        this.data.filter(entry => 
          entry.Entity === entity && 
          entry.AcctClass === 'Expenses' && 
          entry.Year === currentYear
        )
      ));
      const previousExpenses = Math.abs(this.calculateTotalAmount(
        this.data.filter(entry => 
          entry.Entity === entity && 
          entry.AcctClass === 'Expenses' && 
          entry.Year === previousYear
        )
      ));
      
      return {
        entity,
        current: currentExpenses,
        previous: previousExpenses
      };
    });

    // Profitability by Entity
    const profitabilityByEntity = entities.map(entity => {
      const revenue = revenueByEntity.find(r => r.entity === entity)?.current || 0;
      const expenses = expensesByEntity.find(e => e.entity === entity)?.current || 0;
      const grossMargin = revenue ? ((revenue - expenses) / revenue) * 100 : 0;
      const netMargin = revenue ? ((revenue - expenses) / revenue) * 100 : 0;
      
      return {
        entity,
        grossMargin,
        netMargin
      };
    });

    // Account Classes breakdown
    const accountClasses = [...new Set(this.data.map(entry => entry.AcctClass))];
    const colors = [
      "hsl(142, 76%, 36%)", // Revenue - Green
      "hsl(0, 84%, 60%)",   // Expenses - Red
      "hsl(210, 95%, 35%)", // Assets - Blue
      "hsl(43, 96%, 56%)",  // Liabilities - Yellow
      "hsl(271, 91%, 65%)", // Equity - Purple
    ];

    const accountClassesData = accountClasses.map((acctClass, index) => {
      const total = Math.abs(this.calculateTotalAmount(
        this.data.filter(entry => 
          entry.AcctClass === acctClass && 
          entry.Year === currentYear
        )
      ));
      
      return {
        name: acctClass,
        value: total,
        color: colors[index % colors.length]
      };
    }).filter(item => item.value > 0);

    return {
      revenue: revenueByEntity,
      expenses: expensesByEntity,
      profitability: profitabilityByEntity,
      accountClasses: accountClassesData
    };
  }

  public processData(): ProcessedFinancialData {
    return {
      kpis: this.calculateKPIs(),
      chartData: this.calculateChartData()
    };
  }
}

export function loadFinancialData(glData: GLJournalEntry[]): ProcessedFinancialData {
  const processor = new FinancialDataProcessor(glData);
  return processor.processData();
}