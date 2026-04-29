import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from "@/components/ui/table";
import { formatCurrency, formatPercentage } from "@/utils/formatters";

interface IntercompanyBreakdown {
  Company: string;
  CustId: string;
  CustName: string;
  totalRevenue: number;
  totalCost: number;
  totalOrders: number;
  totalTransactions: number;
  grossMargin: number;
  marginPercentage: number;
}

interface IntercompanyReportProps {
  data: IntercompanyBreakdown[];
}

export function IntercompanyReport({ data }: IntercompanyReportProps) {
  if (!data || data.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Intercompany Sales Analysis</CardTitle>
          <CardDescription>No intercompany sales found for this period</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center text-muted-foreground py-8">
            <p>No intercompany transactions to display</p>
            <p className="text-sm mt-2">
              Intercompany sales are identified as:
            </p>
            <ul className="text-sm mt-2 space-y-1">
              <li>• PCH database with Customer ID 'Chas'</li>
              <li>• CHA database with Customer ID 'Chem'</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Calculate totals
  const totals = data.reduce(
    (acc, item) => ({
      totalRevenue: acc.totalRevenue + item.totalRevenue,
      totalCost: acc.totalCost + item.totalCost,
      totalOrders: acc.totalOrders + item.totalOrders,
      totalTransactions: acc.totalTransactions + item.totalTransactions,
      grossMargin: acc.grossMargin + item.grossMargin,
    }),
    {
      totalRevenue: 0,
      totalCost: 0,
      totalOrders: 0,
      totalTransactions: 0,
      grossMargin: 0,
    }
  );

  const overallMarginPercentage = totals.totalRevenue > 0 ? (totals.grossMargin / totals.totalRevenue) * 100 : 0;

  // Group by company
  const byCompany = data.reduce((acc, item) => {
    if (!acc[item.Company]) {
      acc[item.Company] = [];
    }
    acc[item.Company].push(item);
    return acc;
  }, {} as Record<string, IntercompanyBreakdown[]>);

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Intercompany Revenue
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(totals.totalRevenue)}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Intercompany Margin
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatPercentage(overallMarginPercentage)}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total IC Orders
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totals.totalOrders.toLocaleString()}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              IC Transactions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totals.totalTransactions.toLocaleString()}</div>
          </CardContent>
        </Card>
      </div>

      {/* Company Breakdown */}
      <div className="grid gap-6">
        {Object.entries(byCompany).map(([company, items]) => {
          const companyTotals = items.reduce(
            (acc, item) => ({
              revenue: acc.revenue + item.totalRevenue,
              margin: acc.margin + item.grossMargin,
            }),
            { revenue: 0, margin: 0 }
          );

          return (
            <Card key={company}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      {company} Intercompany Sales
                      <Badge variant={company === 'PCH' ? 'default' : 'secondary'}>
                        {company === 'PCH' ? 'Customer: Chas' : 'Customer: Chem'}
                      </Badge>
                    </CardTitle>
                    <CardDescription>
                      Revenue: {formatCurrency(companyTotals.revenue)} | 
                      Margin: {formatCurrency(companyTotals.margin)}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Customer ID</TableHead>
                      <TableHead>Customer Name</TableHead>
                      <TableHead className="text-right">Revenue</TableHead>
                      <TableHead className="text-right">Gross Margin</TableHead>
                      <TableHead className="text-right">Margin %</TableHead>
                      <TableHead className="text-right">Orders</TableHead>
                      <TableHead className="text-right">Transactions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((item, index) => (
                      <TableRow key={`${item.Company}-${item.CustId}-${index}`}>
                        <TableCell className="font-medium">{item.CustId}</TableCell>
                        <TableCell>{item.CustName}</TableCell>
                        <TableCell className="text-right font-medium">
                          {formatCurrency(item.totalRevenue)}
                        </TableCell>
                        <TableCell className="text-right">
                          {formatCurrency(item.grossMargin)}
                        </TableCell>
                        <TableCell className="text-right">
                          <Badge variant="outline">
                            {formatPercentage(item.marginPercentage)}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          {item.totalOrders.toLocaleString()}
                        </TableCell>
                        <TableCell className="text-right">
                          {item.totalTransactions.toLocaleString()}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Overall Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Intercompany Sales Summary</CardTitle>
          <CardDescription>
            Total intercompany transactions across all companies
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Metric</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Average per Company</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell className="font-medium">Revenue</TableCell>
                <TableCell className="text-right font-medium">
                  {formatCurrency(totals.totalRevenue)}
                </TableCell>
                <TableCell className="text-right">
                  {formatCurrency(totals.totalRevenue / Object.keys(byCompany).length)}
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">Gross Margin</TableCell>
                <TableCell className="text-right font-medium">
                  {formatCurrency(totals.grossMargin)}
                </TableCell>
                <TableCell className="text-right">
                  {formatCurrency(totals.grossMargin / Object.keys(byCompany).length)}
                </TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">Margin Percentage</TableCell>
                <TableCell className="text-right">
                  <Badge variant="outline">
                    {formatPercentage(overallMarginPercentage)}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">-</TableCell>
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">Total Orders</TableCell>
                <TableCell className="text-right font-medium">
                  {totals.totalOrders.toLocaleString()}
                </TableCell>
                <TableCell className="text-right">
                  {Math.round(totals.totalOrders / Object.keys(byCompany).length).toLocaleString()}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}