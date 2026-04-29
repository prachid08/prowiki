# Database Schema Documentation
Generated: 2026-04-17 14:20:52

## Overview
This document describes the database schema for the Proactive Solutions ERP system.
The system consists of four databases: PCH, CHA, CLE, and TRA.

## PCH Database

### tblApCheckPosPay

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| BankID | nvarchar(10) | NO |  |
| CheckNumber | nvarchar(10) | NO |  |
| AccountNumber | nvarchar(255) | YES |  |
| ActionType | tinyint(3) | NO |  |
| TransactionType | tinyint(3) | NO |  |
| CheckAmount | decimal(28,10) | NO |  |
| CheckDate | datetime | YES |  |
| PayeeName | nvarchar(30) | YES |  |
| PayeeAddress1 | nvarchar(30) | YES |  |
| PayeeAddress2 | nvarchar(60) | YES |  |
| PayeeCity | nvarchar(30) | YES |  |
| PayeeRegion | nvarchar(10) | YES |  |
| PayeePostalCode | nvarchar(10) | YES |  |
| BatchID | nvarchar(6) | YES |  |
| PostRun | nvarchar(14) | YES |  |
| TransmitDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApDistCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| DistCode | nvarchar(6) | NO |  |
| Desc | nvarchar(25) | YES |  |
| PayablesGLAcct | nvarchar(255) | YES |  |
| SalesTaxGLAcct | nvarchar(255) | YES |  |
| FreightGLAcct | nvarchar(255) | YES |  |
| MiscGLAcct | nvarchar(255) | YES |  |
| AccrualGLAcct | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| DepositGLAcct | nvarchar(255) | YES |  |

### tblApDivCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| DivisionID | nvarchar(6) | NO |  |
| Desc | nvarchar(25) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApHistAlloc

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| InvoiceNum | nvarchar(15) | NO |  |
| EntryNum | int(10) | NO |  |
| Counter | int(10) | NO |  |
| TransAllocId | nvarchar(10) | NO |  |
| AcctId | nvarchar(255) | YES |  |
| Amount | decimal(28,10) | YES |  |
| AmountFgn | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApHistDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransID | nvarchar(8) | NO |  |
| InvoiceNum | nvarchar(15) | NO |  |
| EntryNum | int(10) | NO |  |
| LineSeq | int(10) | YES |  |
| PartId | nvarchar(24) | YES |  |
| PartType | tinyint(3) | YES |  |
| WhseId | nvarchar(10) | YES |  |
| Desc | nvarchar(255) | YES |  |
| Qty | decimal(28,10) | YES |  |
| QtyBase | decimal(28,10) | YES |  |
| Units | nvarchar(5) | YES |  |
| UnitsBase | nvarchar(5) | YES |  |
| UnitCost | decimal(28,10) | YES |  |
| UnitCostFgn | decimal(28,10) | YES |  |
| ExtCost | decimal(28,10) | YES |  |
| ExtCostFgn | decimal(28,10) | YES |  |
| GLDesc | nvarchar(30) | YES |  |
| AddnlDesc | nvarchar(-1) | YES |  |
| HistSeqNum | int(10) | YES |  |
| TaxClass | tinyint(3) | YES |  |
| BinNum | nvarchar(10) | YES |  |
| ConversionFactor | decimal(28,10) | YES |  |
| LottedYN | bit | YES |  |
| InItemYN | bit | YES |  |
| GLAcct | nvarchar(255) | YES |  |
| GLAcctWIP | nvarchar(255) | YES |  |
| GLAcctSales | nvarchar(255) | YES |  |
| TransHistId | nvarchar(10) | YES |  |
| CustomerID | nvarchar(10) | YES |  |
| JobId | nvarchar(10) | YES |  |
| ProjName | nvarchar(30) | YES |  |
| PhaseId | nvarchar(10) | YES |  |
| PhaseName | nvarchar(30) | YES |  |
| TaskId | nvarchar(10) | YES |  |
| TaskName | nvarchar(30) | YES |  |
| UnitInc | decimal(28,10) | YES |  |
| ExtInc | decimal(28,10) | YES |  |
| ProjItemYn | bit | YES |  |
| CostType | nvarchar(6) | YES |  |
| CF | xml(-1) | YES |  |
| VendorPartNumber | nvarchar(255) | YES |  |
| ExtLocAID | nvarchar(10) | YES |  |
| ExtLocBID | nvarchar(10) | YES |  |
| QtySeqNum_Ext | int(10) | YES |  |
| QtyStatus | int(10) | YES |  |
| QuantityID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblApHistHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| InvoiceNum | nvarchar(15) | NO |  |
| BatchId | nvarchar(6) | YES |  |
| WhseId | nvarchar(10) | YES |  |
| VendorId | nvarchar(10) | YES | Vendor identifier (FK to vendor table) |
| InvoiceDate | datetime | YES | Date invoice was created |
| TransType | smallint(5) | YES |  |
| PONum | nvarchar(25) | YES |  |
| DistCode | nvarchar(6) | YES |  |
| TermsCode | nvarchar(6) | YES |  |
| DueDate1 | datetime | YES |  |
| DueDate2 | datetime | YES |  |
| DueDate3 | datetime | YES |  |
| PmtAmt1 | decimal(28,10) | YES |  |
| PmtAmt2 | decimal(28,10) | YES |  |
| PmtAmt3 | decimal(28,10) | YES |  |
| Subtotal | decimal(28,10) | YES |  |
| SalesTax | decimal(28,10) | YES |  |
| Freight | decimal(28,10) | YES |  |
| Misc | decimal(28,10) | YES |  |
| CashDisc | decimal(28,10) | YES |  |
| PrepaidAmt | decimal(28,10) | YES |  |
| CurrencyId | nvarchar(6) | YES |  |
| ExchRate | decimal(28,10) | YES |  |
| PmtCurrencyId | nvarchar(6) | YES |  |
| PmtExchRate | decimal(28,10) | NO |  |
| PmtAmt1Fgn | decimal(28,10) | YES |  |
| PmtAmt2Fgn | decimal(28,10) | YES |  |
| PmtAmt3Fgn | decimal(28,10) | YES |  |
| SubtotalFgn | decimal(28,10) | YES |  |
| SalesTaxFgn | decimal(28,10) | YES |  |
| FreightFgn | decimal(28,10) | YES |  |
| MiscFgn | decimal(28,10) | YES |  |
| CashDiscFgn | decimal(28,10) | YES |  |
| PrepaidAmtFgn | decimal(28,10) | YES |  |
| CheckNum | nvarchar(50) | YES |  |
| CheckDate | datetime | YES |  |
| PostDate | datetime | YES |  |
| GLPeriod | smallint(5) | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| Ten99InvoiceYN | bit | YES |  |
| Status | tinyint(3) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| TaxGrpID | nvarchar(10) | YES |  |
| TaxableYn | bit | YES |  |
| Taxable | decimal(28,10) | YES |  |
| NonTaxable | decimal(28,10) | YES |  |
| TaxableFgn | decimal(28,10) | YES |  |
| NonTaxableFgn | decimal(28,10) | YES |  |
| TaxClassFreight | tinyint(3) | YES |  |
| TaxClassMisc | tinyint(3) | YES |  |
| TaxLocID1 | nvarchar(10) | YES |  |
| TaxAmt1 | decimal(28,10) | YES |  |
| TaxAmt1Fgn | decimal(28,10) | YES |  |
| TaxLocID2 | nvarchar(10) | YES |  |
| TaxAmt2 | decimal(28,10) | YES |  |
| TaxAmt2Fgn | decimal(28,10) | YES |  |
| TaxLocID3 | nvarchar(10) | YES |  |
| TaxAmt3 | decimal(28,10) | YES |  |
| TaxAmt3Fgn | decimal(28,10) | YES |  |
| TaxLocID4 | nvarchar(10) | YES |  |
| TaxAmt4 | decimal(28,10) | YES |  |
| TaxAmt4Fgn | decimal(28,10) | YES |  |
| TaxLocID5 | nvarchar(10) | YES |  |
| TaxAmt5 | decimal(28,10) | YES |  |
| TaxAmt5Fgn | decimal(28,10) | YES |  |
| TaxAdjClass | tinyint(3) | YES |  |
| TaxAdjLocID | nvarchar(10) | YES |  |
| TaxAdjAmt | decimal(28,10) | YES |  |
| TaxAdjAmtFgn | decimal(28,10) | YES |  |
| Source | tinyint(3) | YES |  |
| SumHistPeriod | smallint(5) | YES |  |
| GLAcctAP | nvarchar(255) | YES |  |
| GLAcctFreight | nvarchar(255) | YES |  |
| GLAcctTaxAdj | nvarchar(255) | YES |  |
| GLAcctMisc | nvarchar(255) | YES |  |
| BankID | nvarchar(10) | YES |  |
| ChkGlPeriod | smallint(5) | YES |  |
| ChkFiscalYear | smallint(5) | YES |  |
| DiscDueDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| UID | bigint(19) | NO |  |
| TaxGrpID2 | nvarchar(10) | YES |  |

### tblApHistInvoiceTax

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| InvcNum | nvarchar(15) | NO |  |
| TaxLocID | nvarchar(10) | NO |  |
| TaxClass | tinyint(3) | NO |  |
| ExpAcct | nvarchar(255) | NO |  |
| TaxAmt | decimal(28,10) | YES |  |
| Refundable | decimal(28,10) | YES |  |
| Taxable | decimal(28,10) | YES |  |
| NonTaxable | decimal(28,10) | YES |  |
| RefundAcct | nvarchar(255) | YES |  |
| TaxAmtFgn | decimal(28,10) | YES |  |
| TaxableFgn | decimal(28,10) | YES |  |
| NonTaxableFgn | decimal(28,10) | YES |  |
| RefundableFgn | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| TaxGroupType | tinyint(3) | NO |  |
| LiabilityAccount | nvarchar(255) | YES |  |

### tblApHistLot

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| InvoiceNum | nvarchar(15) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | nvarchar(15) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtyFilled | decimal(28,10) | YES |  |
| QtyBkord | decimal(28,10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ExtLocAID | nvarchar(10) | YES |  |
| ExtLocBID | nvarchar(10) | YES |  |
| QtySeqNum_Ext | int(10) | YES |  |
| QtyStatus | int(10) | YES |  |
| QuantityID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblApHistRecur

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| RecurID | nvarchar(10) | NO |  |
| CopyDate | datetime | NO |  |
| BillDate | datetime | YES |  |
| Amount | decimal(28,10) | YES |  |
| AmountFgn | decimal(28,10) | YES |  |
| PostRun | nvarchar(14) | YES |  |
| TransID | nvarchar(8) | NO |  |
| Source | tinyint(3) | NO |  |
| UserID | nvarchar(20) | NO |  |
| CF | xml(-1) | YES |  |

### tblApHistSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| InvoiceNum | nvarchar(15) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | nvarchar(15) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| ExtLocAID | nvarchar(10) | YES |  |
| ExtLocBID | nvarchar(10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| PriceUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| PriceUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| QtyStatus | int(10) | YES |  |
| HistorySerID | bigint(19) | YES |  |

### tblApOpenInvoice

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| VendorID | nvarchar(10) | NO |  |
| InvoiceNum | nvarchar(15) | NO |  |
| Status | tinyint(3) | YES |  |
| Ten99InvoiceYN | bit | YES |  |
| DistCode | nvarchar(6) | YES |  |
| InvoiceDate | datetime | YES | Date invoice was created |
| DiscDueDate | datetime | YES |  |
| NetDueDate | datetime | YES |  |
| GrossAmtDue | decimal(28,10) | YES |  |
| BaseGrossAmtDue | decimal(28,10) | YES |  |
| DiscAmt | decimal(28,10) | YES |  |
| GrossAmtDueFgn | decimal(28,10) | YES |  |
| DiscAmtFgn | decimal(28,10) | YES |  |
| CheckNum | nvarchar(10) | YES |  |
| CheckDate | datetime | YES |  |
| CurrencyId | nvarchar(6) | NO |  |
| ExchRate | decimal(28,10) | YES |  |
| GlPeriod | smallint(5) | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| CheckPeriod | smallint(5) | YES |  |
| CheckYear | smallint(5) | YES |  |
| TermsCode | nvarchar(6) | YES |  |
| VoidCreatedDate | datetime | YES |  |
| BankID | nvarchar(10) | YES |  |
| PmtCurrencyId | nvarchar(6) | YES |  |
| PmtExchRate | decimal(28,10) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| PostRun | nvarchar(14) | YES |  |
| TransId | nvarchar(255) | YES |  |
| GLAcctAP | nvarchar(255) | NO |  |
| APGrossAmtDue | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| GroupID | int(10) | YES |  |

### tblApPayment

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | int(10) | NO |  |
| ControlID | int(10) | NO |  |
| PmtType | tinyint(3) | NO |  |
| PaymentNum | nvarchar(10) | YES |  |
| PaymentDate | datetime | NO |  |
| FiscalPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| DeliveryType | tinyint(3) | NO |  |
| BankAcctNum | nvarchar(255) | YES |  |
| RoutingCode | nvarchar(9) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| BankAccountType | tinyint(3) | NO |  |

### tblApPaymentControl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | int(10) | NO |  |
| BatchID | nvarchar(6) | NO |  |
| Filter | nvarchar(-1) | YES |  |
| DisplayFilter | nvarchar(-1) | YES |  |
| InvoicesDue | datetime | NO |  |
| DiscountsDue | datetime | NO |  |
| PaymentDate | datetime | NO |  |
| FiscalPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| BankID | nvarchar(10) | NO |  |
| CurrencyID | nvarchar(6) | NO |  |
| GLCashAcct | nvarchar(255) | NO |  |
| GLDiscAcct | nvarchar(255) | NO |  |
| TransmitDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ACHBatch | int(10) | YES |  |

### tblApPaymentDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | int(10) | NO |  |
| PaymentID | int(10) | NO |  |
| InvoiceCounter | int(10) | NO |  |
| ControlID | int(10) | NO |  |
| GrossAmtDue | decimal(28,10) | NO |  |
| GrossAmtDueBase | decimal(28,10) | NO |  |
| DiscLost | decimal(28,10) | NO |  |
| DiscLostBase | decimal(28,10) | NO |  |
| DiscTaken | decimal(28,10) | NO |  |
| DiscTakenBase | decimal(28,10) | NO |  |
| PaymentAmt | decimal(28,10) | NO |  |
| PaymentAmtBase | decimal(28,10) | NO |  |
| GLAcctGainLoss | nvarchar(255) | YES |  |
| GLGainLossAmt | decimal(28,10) | NO |  |
| GLGainLossAmtBase | decimal(28,10) | NO |  |
| DropFlagYN | bit | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| AdjAmt | decimal(28,10) | NO |  |
| AdjAmtFgn | decimal(28,10) | NO |  |

### tblApPaymentDetailTax

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| PaymentID | int(10) | NO |  |
| PaymentDetailID | int(10) | NO |  |
| TaxLocID | nvarchar(10) | NO |  |
| TaxClass | tinyint(3) | NO |  |
| Level | tinyint(3) | NO |  |
| TaxAmt | decimal(28,10) | NO |  |
| TaxAmtFgn | decimal(28,10) | NO |  |
| Taxable | decimal(28,10) | NO |  |
| TaxableFgn | decimal(28,10) | NO |  |
| NonTaxable | decimal(28,10) | NO |  |
| NonTaxableFgn | decimal(28,10) | NO |  |
| Refundable | decimal(28,10) | NO |  |
| RefundableFgn | decimal(28,10) | NO |  |
| LiabilityAcct | nvarchar(255) | YES |  |
| ExpenseAcct | nvarchar(255) | YES |  |
| RefundAcct | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApPaymentHistDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| HeaderID | bigint(19) | NO |  |
| InvoiceCounter | int(10) | NO |  |
| InvoiceDate | datetime | NO | Date invoice was created |
| InvoiceNum | nvarchar(15) | NO |  |
| DistCode | nvarchar(6) | NO |  |
| TermsCode | nvarchar(6) | NO |  |
| CurrencyID | nvarchar(6) | NO |  |
| NetDueDate | datetime | NO |  |
| DiscDueDate | datetime | YES |  |
| GrossAmtDue | decimal(28,10) | NO |  |
| GrossAmtDueBase | decimal(28,10) | NO |  |
| DiscLost | decimal(28,10) | NO |  |
| DiscLostBase | decimal(28,10) | NO |  |
| DiscTaken | decimal(28,10) | NO |  |
| DiscTakenBase | decimal(28,10) | NO |  |
| PaymentAmt | decimal(28,10) | NO |  |
| PaymentAmtBase | decimal(28,10) | NO |  |
| GLAcctAP | nvarchar(255) | NO |  |
| GLPayableAmt | decimal(28,10) | NO |  |
| GLPayableAmtBase | decimal(28,10) | NO |  |
| GLDiscAmt | decimal(28,10) | NO |  |
| GLDiscAmtBase | decimal(28,10) | NO |  |
| GLAcctGainLoss | nvarchar(255) | YES |  |
| GLGainLossAmt | decimal(28,10) | NO |  |
| GLGainLossAmtBase | decimal(28,10) | NO |  |
| Ten99InvoiceYN | bit | NO |  |
| BaseGrossAmtDue | decimal(28,10) | NO |  |
| APGrossAmtDue | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| AdjAmt | decimal(28,10) | NO |  |
| AdjAmtFgn | decimal(28,10) | NO |  |

### tblApPaymentHistDetailTax

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| HeaderID | int(10) | NO |  |
| DetailID | int(10) | NO |  |
| TaxLocID | nvarchar(10) | NO |  |
| TaxClass | tinyint(3) | NO |  |
| Level | tinyint(3) | NO |  |
| TaxAmt | decimal(28,10) | NO |  |
| TaxAmtFgn | decimal(28,10) | NO |  |
| Taxable | decimal(28,10) | NO |  |
| TaxableFgn | decimal(28,10) | NO |  |
| NonTaxable | decimal(28,10) | NO |  |
| NonTaxableFgn | decimal(28,10) | NO |  |
| Refundable | decimal(28,10) | NO |  |
| RefundableFgn | decimal(28,10) | NO |  |
| LiabilityAcct | nvarchar(255) | YES |  |
| ExpenseAcct | nvarchar(255) | YES |  |
| RefundAcct | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApPaymentHistDetailTen99

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| Ten99Amt | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |

### tblApPaymentHistHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| PostRun | nvarchar(14) | NO |  |
| PaymentID | int(10) | NO |  |
| BatchId | nvarchar(6) | NO |  |
| VendorID | nvarchar(10) | NO |  |
| PmtType | tinyint(3) | NO |  |
| PaymentDate | datetime | NO |  |
| PaymentRun | datetime | NO |  |
| PaymentNum | nvarchar(10) | YES |  |
| PaymentAmt | decimal(28,10) | NO |  |
| PaymentAmtBase | decimal(28,10) | NO |  |
| CurrencyID | nvarchar(6) | NO |  |
| BankId | nvarchar(10) | NO |  |
| BankAcctNum | nvarchar(255) | YES |  |
| RoutingCode | nvarchar(9) | YES |  |
| FiscalPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| PayToName | nvarchar(30) | YES |  |
| PayToAttn | nvarchar(30) | YES |  |
| PayToAddr1 | nvarchar(30) | YES |  |
| PayToAddr2 | nvarchar(60) | YES |  |
| PayToCity | nvarchar(30) | YES |  |
| PayToRegion | nvarchar(10) | YES |  |
| PayToCountry | nvarchar(6) | YES |  |
| PayToPostalCode | nvarchar(10) | YES |  |
| DeliveryType | tinyint(3) | YES |  |
| GLCashAcct | nvarchar(255) | NO |  |
| GLDiscAcct | nvarchar(255) | NO |  |
| VoidDate | datetime | YES |  |
| VoidFiscalPeriod | smallint(5) | YES |  |
| VoidFiscalYear | smallint(5) | YES |  |
| CF | xml(-1) | YES |  |
| BankAccountType | tinyint(3) | NO |  |
| VoidPostRun | nvarchar(14) | YES |  |

### tblApPriorityCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PriorityCode | nvarchar(1) | NO |  |
| Desc | nvarchar(25) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApRecurDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| RecurID | nvarchar(10) | NO |  |
| EntryNum | int(10) | NO |  |
| LineSeq | int(10) | YES |  |
| PartId | nvarchar(24) | YES |  |
| PartType | tinyint(3) | YES |  |
| Desc | nvarchar(255) | YES |  |
| LocId | nvarchar(10) | YES |  |
| JobId | nvarchar(10) | YES |  |
| PhaseId | nvarchar(10) | YES |  |
| CostType | nvarchar(6) | YES |  |
| GLAcct | nvarchar(255) | YES |  |
| Qty | decimal(28,10) | YES |  |
| QtyBase | decimal(28,10) | YES |  |
| Units | nvarchar(5) | YES |  |
| UnitsBase | nvarchar(5) | YES |  |
| UnitCost | decimal(28,10) | YES |  |
| ExtCost | decimal(28,10) | YES |  |
| GLDesc | nvarchar(30) | YES |  |
| AddnlDesc | nvarchar(-1) | YES |  |
| TaxClass | tinyint(3) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApRecurHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| RecurID | nvarchar(10) | NO |  |
| RecurType | tinyint(3) | NO |  |
| VendorID | nvarchar(10) | NO |  |
| InvoiceNum | nvarchar(15) | YES |  |
| PONum | nvarchar(25) | YES |  |
| DistCode | nvarchar(6) | YES |  |
| TermsCode | nvarchar(6) | YES |  |
| Subtotal | decimal(28,10) | YES |  |
| SalesTax | decimal(28,10) | YES |  |
| Freight | decimal(28,10) | YES |  |
| Misc | decimal(28,10) | YES |  |
| CurrencyId | nvarchar(6) | NO |  |
| RunCode | nvarchar(6) | NO |  |
| Ten99InvoiceYN | bit | YES |  |
| StartingDate | datetime | YES |  |
| EndingDate | datetime | YES |  |
| StartingBal | decimal(28,10) | YES |  |
| RemainingBal | decimal(28,10) | YES |  |
| NumOfPmt | smallint(5) | YES |  |
| RemainingPmt | smallint(5) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| TaxGrpID | nvarchar(10) | YES |  |
| TaxClassFreight | tinyint(3) | YES |  |
| TaxClassMisc | tinyint(3) | YES |  |
| TaxAmtAdj | decimal(28,10) | NO |  |
| TaxLocAdj | nvarchar(10) | YES |  |
| TaxClassAdj | tinyint(3) | NO |  |
| TaxableYn | bit | YES |  |
| BillType | tinyint(3) | NO |  |
| BillInterval | int(10) | YES |  |
| NextBillDate | datetime | YES |  |
| LastBillDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| TaxGrpID2 | nvarchar(10) | YES |  |

### tblApTen99Audit

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| RecNo | smallint(5) | NO |  |
| RecType | nvarchar(1) | YES |  |
| RecPosition | smallint(5) | NO |  |
| RecLength | smallint(5) | YES |  |
| RecTitle | nvarchar(50) | YES |  |
| RecValue | nvarchar(1000) | YES |  |
| PayToName | nvarchar(30) | YES |  |

### tblApTen99Edit

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| VendorID | nvarchar(10) | NO |  |
| AcctNo | nvarchar(10) | YES |  |
| Name | nvarchar(30) | YES |  |
| Addr1 | nvarchar(30) | YES |  |
| Addr2 | nvarchar(60) | YES |  |
| City | nvarchar(30) | YES |  |
| Region | nvarchar(10) | YES |  |
| PostalCode | nvarchar(10) | YES |  |
| Ten99FormCode | nvarchar(1) | YES |  |
| Ten99RecipientID | nvarchar(255) | YES |  |
| Ten99FieldIndicator | nvarchar(1) | YES |  |
| Ten99ForeignAddrYN | bit | YES |  |
| SecondTINNotYN | bit | YES |  |
| Amount | decimal(28,10) | YES |  |
| NameControl | nvarchar(4) | YES |  |
| PayToName | nvarchar(30) | YES |  |
| FATCAFilingYN | bit | YES |  |

### tblApTen99FieldIndic

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| IndicatorId | nvarchar(1) | NO |  |
| Desc | nvarchar(30) | YES |  |
| Limit | decimal(28,10) | YES |  |
| ts | timestamp | YES |  |
| CF | xml(-1) | YES |  |

### tblApTen99FormCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| FormCode | nvarchar(1) | NO |  |
| Desc | nvarchar(15) | YES |  |
| ts | timestamp | YES |  |

### tblApTen99MMHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| NumRecordsInput | int(10) | YES |  |
| NumRecordsOutput | int(10) | YES |  |
| OutputFile | nvarchar(255) | YES |  |
| PaymentYear | smallint(5) | YES |  |
| PriorYear | bit | NO |  |
| TinFed | nvarchar(15) | YES |  |
| RunType | smallint(5) | YES |  |
| RAC | nvarchar(2) | YES |  |
| FgnCorpYN | bit | NO |  |
| TMName | nvarchar(40) | YES |  |
| TMAddr1 | nvarchar(40) | YES |  |
| TMAddr2 | nvarchar(40) | YES |  |
| TMCity | nvarchar(30) | YES |  |
| TMRegion | nvarchar(2) | YES |  |
| TMPostalCode | nvarchar(9) | YES |  |
| TMPhone | nvarchar(15) | YES |  |
| TMExt | nvarchar(5) | YES |  |
| ControlCode | nvarchar(5) | YES |  |
| NameControl | nvarchar(4) | YES |  |
| TAName | nvarchar(40) | YES |  |
| TAAddr1 | nvarchar(40) | YES |  |
| TAAddr2 | nvarchar(40) | YES |  |
| TACity | nvarchar(30) | YES |  |
| TARegion | nvarchar(2) | YES |  |
| TAPostalCode | nvarchar(9) | YES |  |
| TAPhone | nvarchar(15) | YES |  |
| TAExt | nvarchar(5) | YES |  |
| TName | nvarchar(40) | YES |  |
| CName | nvarchar(40) | YES |  |
| CAddr1 | nvarchar(40) | YES |  |
| CAddr2 | nvarchar(40) | YES |  |
| CCity | nvarchar(30) | YES |  |
| CRegion | nvarchar(2) | YES |  |
| CTIN | nvarchar(15) | YES |  |
| CPostalCode | nvarchar(9) | YES |  |
| CControlCode | nvarchar(5) | YES |  |
| ContactName | nvarchar(40) | YES |  |
| ContactPhone | nvarchar(15) | YES |  |
| ContactExt | nvarchar(5) | YES |  |
| ContactEmail | nvarchar(255) | YES |  |
| VIndicator | nchar(1) | NO |  |
| VName | nvarchar(40) | YES |  |
| VAddress | nvarchar(40) | YES |  |
| VCity | nvarchar(30) | YES |  |
| VState | nvarchar(2) | YES |  |
| VPostalCode | nvarchar(9) | YES |  |
| VContactName | nvarchar(40) | YES |  |
| VContactPhone | nvarchar(15) | YES |  |
| VContactEmail | nvarchar(255) | YES |  |
| VContactExt | nvarchar(5) | YES |  |
| VFgnCorpYN | bit | NO |  |
| PayerFgnCorpYN | bit | NO |  |
| FATCAFilingYn | bit | NO |  |
| ts | timestamp | YES |  |

### tblApTermsCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TermsCode | nvarchar(6) | NO |  |
| Desc | nvarchar(15) | YES |  |
| DiscPct | decimal(28,10) | YES |  |
| DiscDayOfMonth | bit | YES |  |
| DiscDays | smallint(5) | YES |  |
| DiscMinDays | smallint(5) | YES |  |
| NetDueDays | smallint(5) | YES |  |
| NetDueDayOfMonth | bit | YES |  |
| NetDueMinDays | smallint(5) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApTransAlloc

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| TransAllocId | nvarchar(10) | NO |  |
| Segments | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApTransAllocDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| Counter | int(10) | NO |  |
| AcctId | nvarchar(255) | YES |  |
| Amount | decimal(28,10) | YES |  |
| AmountFgn | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApTransDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransID | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| LineSeq | int(10) | YES |  |
| PartId | nvarchar(24) | YES |  |
| PartType | tinyint(3) | YES |  |
| WhseId | nvarchar(10) | YES |  |
| Desc | nvarchar(255) | YES |  |
| CostType | nvarchar(6) | YES |  |
| GLAcct | nvarchar(255) | YES |  |
| Qty | decimal(28,10) | YES |  |
| QtyBase | decimal(28,10) | YES |  |
| Units | nvarchar(5) | YES |  |
| UnitsBase | nvarchar(5) | YES |  |
| UnitCost | decimal(28,10) | YES |  |
| UnitCostFgn | decimal(28,10) | YES |  |
| ExtCost | decimal(28,10) | YES |  |
| ExtCostFgn | decimal(28,10) | YES |  |
| GLDesc | nvarchar(30) | YES |  |
| AddnlDesc | nvarchar(-1) | YES |  |
| HistSeqNum | int(10) | YES |  |
| TaxClass | tinyint(3) | YES |  |
| BinNum | nvarchar(10) | YES |  |
| ConversionFactor | decimal(28,10) | YES |  |
| LottedYN | bit | YES |  |
| InItemYN | bit | YES |  |
| GLAcctSales | nvarchar(255) | YES |  |
| TransHistId | nvarchar(10) | YES |  |
| ExtInc | decimal(28,10) | YES |  |
| GLAcctWIP | nvarchar(255) | YES |  |
| CustomerID | nvarchar(10) | YES |  |
| JobId | nvarchar(10) | YES |  |
| ProjName | nvarchar(30) | YES |  |
| PhaseId | nvarchar(10) | YES |  |
| PhaseName | nvarchar(30) | YES |  |
| TaskId | nvarchar(10) | YES |  |
| TaskName | nvarchar(30) | YES |  |
| UnitInc | decimal(28,10) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| VendorPartNumber | nvarchar(255) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| QtySeqNum_Ext | int(10) | YES |  |
| QtyStatus | int(10) | YES |  |
| QuantityID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblApTransHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| BatchId | nvarchar(6) | NO |  |
| WhseId | nvarchar(10) | YES |  |
| VendorId | nvarchar(10) | YES | Vendor identifier (FK to vendor table) |
| InvoiceNum | nvarchar(15) | YES |  |
| InvoiceDate | datetime | YES | Date invoice was created |
| TransType | smallint(5) | YES |  |
| PONum | nvarchar(25) | YES |  |
| DistCode | nvarchar(6) | NO |  |
| TermsCode | nvarchar(6) | NO |  |
| DueDate1 | datetime | YES |  |
| DueDate2 | datetime | YES |  |
| DueDate3 | datetime | YES |  |
| PmtAmt1 | decimal(28,10) | YES |  |
| PmtAmt2 | decimal(28,10) | YES |  |
| PmtAmt3 | decimal(28,10) | YES |  |
| Subtotal | decimal(28,10) | YES |  |
| SalesTax | decimal(28,10) | YES |  |
| Freight | decimal(28,10) | YES |  |
| Misc | decimal(28,10) | YES |  |
| CashDisc | decimal(28,10) | YES |  |
| PrepaidAmt | decimal(28,10) | YES |  |
| CurrencyId | nvarchar(6) | NO |  |
| ExchRate | decimal(28,10) | YES |  |
| PmtCurrencyId | nvarchar(6) | YES |  |
| PmtExchRate | decimal(28,10) | NO |  |
| PmtAmt1Fgn | decimal(28,10) | YES |  |
| PmtAmt2Fgn | decimal(28,10) | YES |  |
| PmtAmt3Fgn | decimal(28,10) | YES |  |
| SubtotalFgn | decimal(28,10) | YES |  |
| SalesTaxFgn | decimal(28,10) | YES |  |
| FreightFgn | decimal(28,10) | YES |  |
| MiscFgn | decimal(28,10) | YES |  |
| CashDiscFgn | decimal(28,10) | YES |  |
| PrepaidAmtFgn | decimal(28,10) | YES |  |
| CheckNum | nvarchar(10) | YES |  |
| CheckDate | datetime | YES |  |
| PostDate | datetime | YES |  |
| GLPeriod | smallint(5) | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| Ten99InvoiceYN | bit | YES |  |
| Status | tinyint(3) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| TaxGrpID | nvarchar(10) | NO |  |
| TaxableYn | bit | YES |  |
| Taxable | decimal(28,10) | YES |  |
| NonTaxable | decimal(28,10) | YES |  |
| TaxableFgn | decimal(28,10) | YES |  |
| NonTaxableFgn | decimal(28,10) | YES |  |
| TaxClassFreight | tinyint(3) | YES |  |
| TaxClassMisc | tinyint(3) | YES |  |
| TaxLocID1 | nvarchar(10) | YES |  |
| TaxAmt1 | decimal(28,10) | YES |  |
| TaxAmt1Fgn | decimal(28,10) | YES |  |
| TaxLocID2 | nvarchar(10) | YES |  |
| TaxAmt2 | decimal(28,10) | YES |  |
| TaxAmt2Fgn | decimal(28,10) | YES |  |
| TaxLocID3 | nvarchar(10) | YES |  |
| TaxAmt3 | decimal(28,10) | YES |  |
| TaxAmt3Fgn | decimal(28,10) | YES |  |
| TaxLocID4 | nvarchar(10) | YES |  |
| TaxAmt4 | decimal(28,10) | YES |  |
| TaxAmt4Fgn | decimal(28,10) | YES |  |
| TaxLocID5 | nvarchar(10) | YES |  |
| TaxAmt5 | decimal(28,10) | YES |  |
| TaxAmt5Fgn | decimal(28,10) | YES |  |
| TaxAdjClass | tinyint(3) | YES |  |
| TaxAdjLocID | nvarchar(10) | YES |  |
| TaxAdjAmt | decimal(28,10) | YES |  |
| TaxAdjAmtFgn | decimal(28,10) | YES |  |
| BankID | nvarchar(10) | YES |  |
| ChkGlPeriod | smallint(5) | YES |  |
| ChkFiscalYear | smallint(5) | YES |  |
| DiscDueDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| UID | bigint(19) | NO |  |
| TaxGrpID2 | nvarchar(10) | YES |  |

### tblApTransInvoiceTax

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| TaxLocID | nvarchar(10) | NO |  |
| TaxClass | tinyint(3) | NO |  |
| Level | tinyint(3) | NO |  |
| ExpAcct | nvarchar(255) | NO |  |
| TaxAmt | decimal(28,10) | YES |  |
| Refundable | decimal(28,10) | YES |  |
| Taxable | decimal(28,10) | YES |  |
| NonTaxable | decimal(28,10) | YES |  |
| RefundAcct | nvarchar(255) | YES |  |
| InvcNum | nvarchar(15) | YES |  |
| TaxAmtFgn | decimal(28,10) | YES |  |
| TaxableFgn | decimal(28,10) | YES |  |
| NonTaxableFgn | decimal(28,10) | YES |  |
| RefundableFgn | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| TaxGroupType | tinyint(3) | NO |  |
| LiabilityAccount | nvarchar(255) | YES |  |

### tblApTransLot

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtyFilled | decimal(28,10) | YES |  |
| QtyBkord | decimal(28,10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| QtySeqNum_Ext | int(10) | YES |  |
| QtyStatus | int(10) | YES |  |
| QuantityID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblApTransPc

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| Type | tinyint(3) | NO |  |
| ProjectDetailId | int(10) | NO |  |
| ActivityId | int(10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApTransSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| PriceUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| PriceUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CostUnitACV | decimal(28,10) | NO |  |
| QtyStatus | int(10) | YES |  |
| HistorySerID | bigint(19) | YES |  |

### tblApVendor
_Accounts Payable vendor master_

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| VendorID | nvarchar(10) | NO |  |
| Name | nvarchar(30) | YES |  |
| Contact | nvarchar(30) | YES |  |
| Addr1 | nvarchar(30) | YES |  |
| Addr2 | nvarchar(60) | YES |  |
| City | nvarchar(30) | YES |  |
| Region | nvarchar(10) | YES |  |
| Country | nvarchar(6) | NO |  |
| PostalCode | nvarchar(10) | YES |  |
| IntlPrefix | nvarchar(6) | YES |  |
| Phone | nvarchar(15) | YES |  |
| FAX | nvarchar(15) | YES |  |
| OurAcctNum | nvarchar(25) | YES |  |
| PayToName | nvarchar(30) | YES |  |
| PayToAttention | nvarchar(30) | YES |  |
| PayToAddr1 | nvarchar(30) | YES |  |
| PayToAddr2 | nvarchar(60) | YES |  |
| PayToCity | nvarchar(30) | YES |  |
| PayToRegion | nvarchar(10) | YES |  |
| PayToCountry | nvarchar(6) | YES |  |
| PayToPostalCode | nvarchar(10) | YES |  |
| PayToIntlPrefix | nvarchar(6) | YES |  |
| PayToPhone | nvarchar(15) | YES |  |
| Ten99FormCode | nvarchar(1) | NO |  |
| Ten99RecipientID | nvarchar(255) | YES |  |
| Ten99FieldIndicator | nvarchar(1) | YES |  |
| Ten99ForeignAddrYN | bit | YES |  |
| SecondTINNotYN | bit | YES |  |
| GLAcct | nvarchar(255) | YES |  |
| PriorityCode | nvarchar(1) | YES |  |
| VendorHoldYN | bit | YES |  |
| TempYN | bit | YES |  |
| VendorClass | nvarchar(6) | YES |  |
| TermsCode | nvarchar(6) | NO |  |
| DivisionCode | nvarchar(6) | YES |  |
| DistCode | nvarchar(6) | NO |  |
| TaxableYN | bit | YES |  |
| Memo | nvarchar(-1) | YES |  |
| CurrencyId | nvarchar(6) | NO |  |
| TaxGrpID | nvarchar(10) | NO |  |
| Email | nvarchar(255) | YES |  |
| Internet | nvarchar(255) | YES |  |
| LastPurchDate | datetime | YES |  |
| LastPurchNum | nvarchar(15) | YES |  |
| LastPmtDate | datetime | YES |  |
| LastCheckNum | nvarchar(10) | YES |  |
| LastPurchAmt | decimal(28,10) | NO |  |
| LastPmtAmt | decimal(28,10) | NO |  |
| GrossDue | decimal(28,10) | NO |  |
| Prepaid | decimal(28,10) | NO |  |
| DfltTransAllocId | nvarchar(10) | YES |  |
| Status | tinyint(3) | NO |  |
| DeliveryType | tinyint(3) | YES |  |
| BankAcctNum | nvarchar(255) | YES |  |
| MaskValue | nvarchar(4) | YES |  |
| RoutingCode | nvarchar(9) | YES |  |
| DefaultPayBankId | nvarchar(10) | YES |  |
| ChkOpt | tinyint(3) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| BankAccountType | tinyint(3) | NO |  |
| TaxPayerType1 | bigint(19) | YES |  |
| TaxPayerType2 | bigint(19) | YES |  |
| TaxID1 | nvarchar(255) | YES |  |
| TaxID2 | nvarchar(255) | YES |  |
| TaxGrpID2 | nvarchar(10) | YES |  |

### tblApVendorClass

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ClassID | nvarchar(6) | NO |  |
| Desc | nvarchar(25) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArCashRcptDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| RcptDetailID | int(10) | NO |  |
| RcptHeaderID | int(10) | NO |  |
| InvcNum | nvarchar(15) | NO |  |
| InvcType | smallint(5) | NO |  |
| OrgInvoiceID | int(10) | YES |  |
| DistCode | nvarchar(6) | YES |  |
| PmtAmt | decimal(28,10) | YES |  |
| Difference | decimal(28,10) | YES |  |
| PmtAmtFgn | decimal(28,10) | YES |  |
| DifferenceFgn | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| AdjAmt | decimal(28,10) | NO |  |
| AdjAmtFgn | decimal(28,10) | NO |  |

### tblArCashRcptDetailTax

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| RcptHeaderID | int(10) | NO |  |
| RcptDetailID | int(10) | NO |  |
| TaxLocID | nvarchar(10) | NO |  |
| TaxClass | tinyint(3) | NO |  |
| Level | tinyint(3) | NO |  |
| TaxAmt | decimal(28,10) | NO |  |
| TaxAmtFgn | decimal(28,10) | NO |  |
| Taxable | decimal(28,10) | NO |  |
| TaxableFgn | decimal(28,10) | NO |  |
| NonTaxable | decimal(28,10) | NO |  |
| NonTaxableFgn | decimal(28,10) | NO |  |
| LiabilityAcct | nvarchar(255) | YES |  |
| ExpenseAcct | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArCashRcptHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| RcptHeaderID | int(10) | NO |  |
| DepositID | nvarchar(6) | YES |  |
| BankID | nvarchar(10) | YES |  |
| PmtDate | datetime | YES |  |
| PmtAmt | decimal(28,10) | YES |  |
| AgingPd | smallint(5) | YES |  |
| CheckNum | nvarchar(10) | YES |  |
| CustId | nvarchar(10) | YES |  |
| GLAcct | nvarchar(255) | YES |  |
| GLPeriod | smallint(5) | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| PmtMethodId | nvarchar(10) | YES |  |
| CcHolder | nvarchar(30) | YES |  |
| CcNum | nvarchar(255) | YES |  |
| CcExpire | datetime | YES |  |
| CcAuth | nvarchar(255) | YES |  |
| Note | nvarchar(25) | YES |  |
| CurrencyID | nvarchar(6) | NO |  |
| ExchRate | decimal(28,10) | YES |  |
| InvcTransID | nvarchar(8) | YES |  |
| InvcAppID | nvarchar(10) | YES |  |
| SumHistPeriod | smallint(5) | YES |  |
| CcSecCode | nvarchar(6) | YES |  |
| BankName | nvarchar(30) | YES |  |
| BankRoutingCode | nvarchar(9) | YES |  |
| BankAcctNum | nvarchar(255) | YES |  |
| SourceId | uniqueidentifier | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| OrderState | tinyint(3) | NO |  |
| ExtPmtActivityID | bigint(19) | YES |  |

### tblArCommInvc

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| SalesRepID | nvarchar(3) | YES |  |
| CustId | nvarchar(10) | YES |  |
| InvcNum | nvarchar(15) | YES |  |
| InvcDate | datetime | YES |  |
| PctInvc | decimal(28,10) | YES |  |
| AmtLines | decimal(28,10) | YES |  |
| AmtTax | decimal(28,10) | YES |  |
| AmtFreight | decimal(28,10) | YES |  |
| AmtMisc | decimal(28,10) | YES |  |
| AmtPmt | decimal(28,10) | YES |  |
| AmtCogs | decimal(28,10) | YES |  |
| AmtAdjust | decimal(28,10) | YES |  |
| AmtPrepared | decimal(28,10) | YES |  |
| CommPaid | decimal(28,10) | YES |  |
| CompletedDate | datetime | YES |  |
| HoldYn | bit | YES |  |
| CommRateDtl | decimal(28,10) | YES |  |
| PctOfDtl | tinyint(3) | YES |  |
| BasedOnDtl | tinyint(3) | YES |  |
| PayLines | bit | YES |  |
| PayTax | bit | YES |  |
| PayFreight | bit | YES |  |
| PayMisc | bit | YES |  |
| AmtInvc | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArCust

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| CustId | nvarchar(10) | NO |  |
| CustName | nvarchar(30) | YES |  |
| Contact | nvarchar(25) | YES |  |
| Addr1 | nvarchar(50) | YES |  |
| Addr2 | nvarchar(60) | YES |  |
| City | nvarchar(30) | YES |  |
| Region | nvarchar(10) | YES |  |
| Country | nvarchar(6) | YES |  |
| PostalCode | nvarchar(10) | YES |  |
| ShipZone | nvarchar(2) | YES |  |
| IntlPrefix | nvarchar(6) | YES |  |
| Phone | nvarchar(15) | YES |  |
| Fax | nvarchar(15) | YES |  |
| Attn | nvarchar(30) | YES |  |
| ClassId | nvarchar(6) | YES |  |
| SalesRepId1 | nvarchar(3) | YES |  |
| SalesRepId2 | nvarchar(3) | YES |  |
| Rep1PctInvc | decimal(28,10) | YES |  |
| Rep2PctInvc | decimal(28,10) | YES |  |
| TermsCode | nvarchar(6) | NO |  |
| PmtMethod | nvarchar(10) | NO |  |
| GroupCode | nvarchar(1) | YES |  |
| StmtInvcCode | tinyint(3) | YES |  |
| AcctType | tinyint(3) | YES |  |
| PriceCode | nvarchar(10) | YES |  |
| DistCode | nvarchar(6) | NO |  |
| CalcFinch | bit | YES |  |
| CreditLimit | decimal(28,10) | YES |  |
| CreditHold | bit | YES |  |
| PartialShip | bit | YES |  |
| AutoCreditHold | bit | YES |  |
| TaxLocId | nvarchar(10) | NO |  |
| Taxable | bit | YES |  |
| TaxExemptId | nvarchar(20) | YES |  |
| CurrencyId | nvarchar(6) | NO |  |
| TerrId | nvarchar(10) | YES |  |
| CcCompYn | bit | YES |  |
| CustLevel | nvarchar(10) | YES |  |
| Email | nvarchar(255) | YES |  |
| Internet | nvarchar(255) | YES |  |
| NewFinch | decimal(28,10) | NO |  |
| UnpaidFinch | decimal(28,10) | NO |  |
| CurAmtDue | decimal(28,10) | NO |  |
| CurAmtDueFgn | decimal(28,10) | NO |  |
| BalAge1 | decimal(28,10) | NO |  |
| BalAge2 | decimal(28,10) | NO |  |
| BalAge3 | decimal(28,10) | NO |  |
| BalAge4 | decimal(28,10) | NO |  |
| UnapplCredit | decimal(28,10) | NO |  |
| FirstSaleDate | datetime | YES |  |
| LastSaleDate | datetime | YES |  |
| LastSaleAmt | decimal(28,10) | NO |  |
| LastSaleInvc | nvarchar(15) | YES |  |
| LastPayDate | datetime | YES |  |
| LastPayAmt | decimal(28,10) | NO |  |
| LastPayCheckNum | nvarchar(10) | YES |  |
| HighBal | decimal(28,10) | NO |  |
| CreditStatus | nvarchar(12) | YES |  |
| WebDisplInQtyYn | bit | NO |  |
| Phone1 | nvarchar(15) | YES |  |
| Phone2 | nvarchar(15) | YES |  |
| AllowCharge | bit | NO |  |
| Status | tinyint(3) | NO |  |
| BillToId | nvarchar(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| PONumberRequiredYn | bit | NO |  |
| TaxCertExpDate | datetime | YES |  |
| TaxPayerType1 | bigint(19) | YES |  |
| TaxPayerType2 | bigint(19) | YES |  |
| TaxID1 | nvarchar(255) | YES |  |
| TaxID2 | nvarchar(255) | YES |  |
| TaxGrpId2 | nvarchar(10) | YES |  |
| DUNSNumber | nvarchar(9) | YES |  |
| ShiptoId | nvarchar(10) | YES |  |
| TSCustomerEntityCode | nvarchar(25) | YES |  |
| ValidAddress | bit | NO |  |

### tblArCustClass

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ClassId | nvarchar(6) | NO |  |
| Desc | nvarchar(25) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArCustClassShelfLife

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| CustId | nvarchar(10) | NO |  |
| ClassCode | nvarchar(6) | NO |  |
| NumberOfDays | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArCustCofA

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| CustId | nvarchar(10) | NO |  |
| PrintTestDateYN | bit | NO |  |
| PrintTestPersonYN | bit | NO |  |
| PrintTargetYN | bit | NO |  |
| PrintRangeYN | bit | NO |  |
| PrintResultYN | bit | NO |  |
| PrintResultNoteYN | bit | NO |  |
| PrintExpDateYN | bit | NO |  |
| PrintCustPONumYN | bit | NO |  |
| PrintSONumYN | bit | NO |  |
| PrintShipQtyYN | bit | NO |  |
| PrintSampleIDNumYN | bit | NO |  |
| RequiredCofA | bit | NO |  |
| CofAForm | nvarchar(255) | YES |  |
| Logo | image(2147483647) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArCustItemCodeShelfLife

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| CustId | nvarchar(10) | NO |  |
| ItemCode | nvarchar(2) | NO |  |
| NumberOfDays | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArCustPmtMethod

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| CustId | nvarchar(10) | NO |  |
| PmtMethod | nvarchar(10) | NO |  |
| Descr | nvarchar(30) | YES |  |
| CcNum | nvarchar(255) | YES |  |
| CcName | nvarchar(30) | YES |  |
| CcExpire | datetime | YES |  |
| BankName | nvarchar(30) | YES |  |
| BankRoutingCode | nvarchar(9) | YES |  |
| BankAcctNum | nvarchar(255) | YES |  |
| MaskValue | nvarchar(4) | YES |  |
| CF | xml(-1) | YES |  |

### tblArCustRegistration

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| CustId | nvarchar(10) | NO |  |
| ShipToId | nvarchar(10) | YES |  |
| RegistrationCode | nvarchar(10) | NO |  |
| RegionCode | nvarchar(10) | NO |  |
| RegistrationNum | nvarchar(255) | YES |  |
| StartDate | datetime | YES |  |
| EndDate | datetime | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArCustShelfLife

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| CustId | nvarchar(10) | NO |  |
| ProductLine | nvarchar(12) | NO |  |
| NumberOfDays | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArDistCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| DistCode | nvarchar(6) | NO |  |
| Desc | nvarchar(25) | YES |  |
| GLAcctReceivables | nvarchar(255) | YES |  |
| GLAcctSalesTax | nvarchar(255) | YES |  |
| GLAcctFreight | nvarchar(255) | YES |  |
| GLAcctMisc | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| GLAcctDepositReceivables | nvarchar(255) | YES |  |
| GLAcctDepositReceivablesContra | nvarchar(255) | YES |  |

### tblArFormMsg

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| MsgId | nvarchar(10) | NO |  |
| Desc | nvarchar(50) | YES |  |
| ts | timestamp | YES |  |

### tblArHistAddress

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| CustId | nvarchar(10) | NO |  |
| Name | nvarchar(30) | YES |  |
| Contact | nvarchar(25) | YES |  |
| Attn | nvarchar(30) | YES |  |
| Address1 | nvarchar(50) | YES |  |
| Address2 | nvarchar(60) | YES |  |
| City | nvarchar(30) | YES |  |
| Region | nvarchar(10) | YES |  |
| Country | nvarchar(6) | YES |  |
| PostalCode | nvarchar(10) | YES |  |
| Phone | nvarchar(15) | YES |  |
| Fax | nvarchar(15) | YES |  |
| Email | nvarchar(255) | YES |  |
| Internet | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |

### tblArHistDeposit

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| CustId | nvarchar(10) | NO |  |
| InvcNum | nvarchar(15) | NO |  |
| CredMemNum | nvarchar(15) | YES |  |
| Amount | decimal(28,10) | NO |  |
| TermsCode | nvarchar(6) | YES |  |
| DistCode | nvarchar(6) | NO |  |
| FiscalPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| CurrencyId | nvarchar(6) | NO |  |
| Description | nvarchar(255) | NO | Item or line description |
| ExchRate | decimal(28,10) | NO |  |
| RecType | tinyint(3) | NO |  |
| Note | nvarchar(-1) | YES |  |
| GLAcctReceivablesDeposit | nvarchar(255) | NO |  |
| GLAcctReceivablesDepositContra | nvarchar(255) | NO |  |
| PostDate | datetime | NO |  |
| TransDate | datetime | NO |  |
| Source | tinyint(3) | NO |  |
| SourceId | nvarchar(255) | YES |  |
| ProjectName | nvarchar(10) | YES |  |
| ProjectDescription | nvarchar(30) | YES |  |
| PhaseId | nvarchar(10) | YES |  |
| PhaseDescription | nvarchar(30) | YES |  |
| TaskId | nvarchar(10) | YES |  |
| TaskDescription | nvarchar(30) | YES |  |
| PrintOption | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |

### tblArHistDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransID | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| ItemJob | tinyint(3) | YES |  |
| WhseId | nvarchar(10) | YES |  |
| PartId | nvarchar(24) | YES |  |
| JobId | nvarchar(10) | YES |  |
| PhaseId | nvarchar(10) | YES |  |
| JobCompleteYN | bit | YES |  |
| PartType | tinyint(3) | YES |  |
| Desc | nvarchar(255) | YES |  |
| AddnlDesc | nvarchar(-1) | YES |  |
| CatId | nvarchar(2) | YES |  |
| TaxClass | tinyint(3) | NO |  |
| AcctCode | nvarchar(6) | YES |  |
| GLAcctSales | nvarchar(255) | YES |  |
| GLAcctCOGS | nvarchar(255) | YES |  |
| GLAcctInv | nvarchar(255) | YES |  |
| QtyOrdSell | decimal(28,10) | YES |  |
| UnitsSell | nvarchar(5) | YES |  |
| UnitsBase | nvarchar(5) | YES |  |
| QtyShipSell | decimal(28,10) | YES |  |
| QtyShipBase | decimal(28,10) | YES |  |
| QtyBackordSell | decimal(28,10) | YES |  |
| PriceID | nvarchar(10) | YES |  |
| UnitPriceSell | decimal(28,10) | YES |  |
| UnitPriceSellFgn | decimal(28,10) | YES |  |
| UnitCostSell | decimal(28,10) | YES |  |
| UnitCostSellFgn | decimal(28,10) | YES |  |
| PriceExt | decimal(28,10) | YES |  |
| PriceExtFgn | decimal(28,10) | YES |  |
| CostExtFgn | decimal(28,10) | YES |  |
| CostExt | decimal(28,10) | YES |  |
| PromoID | nvarchar(10) | YES |  |
| ActShipDate | datetime | YES |  |
| EffectiveRate | decimal(28,10) | YES |  |
| OrigOrderQty | decimal(28,10) | YES |  |
| BinNum | nvarchar(10) | YES |  |
| ConversionFactor | decimal(28,10) | YES |  |
| LottedYN | bit | YES |  |
| InItemYN | bit | YES |  |
| HistSeqNum | int(10) | YES |  |
| ExtCost | decimal(28,10) | YES |  |
| ExtFinalInc | decimal(28,10) | YES |  |
| ExtOrigInc | decimal(28,10) | YES |  |
| TransHistId | nvarchar(10) | YES |  |
| TaskId | nvarchar(10) | YES |  |
| PhaseName | nvarchar(30) | YES |  |
| ProjName | nvarchar(30) | YES |  |
| ExtFinalIncFgn | decimal(28,10) | YES |  |
| TaskName | nvarchar(30) | YES |  |
| Kit | bit | YES |  |
| ReqShipDate | datetime | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep1Pct | decimal(28,10) | YES |  |
| Rep1CommRate | decimal(28,10) | YES |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep2Pct | decimal(28,10) | YES |  |
| Rep2CommRate | decimal(28,10) | YES |  |
| UnitCommBasis | decimal(28,10) | YES |  |
| UnitCommBasisFgn | decimal(28,10) | YES |  |
| PriceAdjType | tinyint(3) | YES |  |
| PriceAdjPct | decimal(28,10) | YES |  |
| PriceAdjAmt | decimal(28,10) | YES |  |
| PriceAdjAmtFgn | decimal(28,10) | YES |  |
| UnitPriceSellBasis | decimal(28,10) | YES |  |
| UnitPriceSellBasisFgn | decimal(28,10) | YES |  |
| BlanketDtlRef | int(10) | YES |  |
| ZeroPrint | bit | YES |  |
| LineSeq | int(10) | YES |  |
| BOLNum | nvarchar(17) | YES |  |
| GrpId | int(10) | YES |  |
| KitQty | decimal(28,10) | YES |  |
| OriCompQty | decimal(28,10) | YES |  |
| TotQtyOrdSell | decimal(28,10) | YES |  |
| TotQtyShipSell | decimal(28,10) | YES |  |
| Status | tinyint(3) | YES |  |
| ResCode | nvarchar(10) | YES |  |
| DropShipYn | bit | NO |  |
| ActivityType | tinyint(3) | YES |  |
| CF | xml(-1) | YES |  |
| CustomerPartNumber | nvarchar(255) | YES |  |
| ExtLocAID | nvarchar(10) | YES |  |
| ExtLocBID | nvarchar(10) | YES |  |
| QtySeqNum_Ext | int(10) | YES |  |
| QtyStatus | int(10) | YES |  |
| QuantityID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblArHistDetailAdj

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| IdAdj | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| PostRun | nvarchar(14) | NO |  |
| AdjDescription | nvarchar(35) | YES |  |
| AdjType | tinyint(3) | NO |  |
| AmountType | tinyint(3) | YES |  |
| AdjPercent | decimal(28,10) | YES |  |
| AdjAmount | decimal(28,10) | YES |  |
| AdjAmountFgn | decimal(28,10) | YES |  |
| GLAccount | nvarchar(255) | YES |  |
| PrintYN | bit | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArHistFinch

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| CustID | nvarchar(10) | NO |  |
| FinchDate | datetime | YES |  |
| FinchAmt | decimal(28,10) | YES |  |
| GLPeriod | smallint(5) | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| SumHistPeriod | smallint(5) | YES |  |
| CurrencyID | nvarchar(6) | YES |  |
| FinchAmtFgn | decimal(28,10) | YES |  |
| ExchRate | decimal(28,10) | YES |  |
| GLAcctFinch | nvarchar(255) | YES |  |
| GLAcctReceivables | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |

### tblArHistHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| TransType | smallint(5) | YES |  |
| VoidYn | bit | NO |  |
| BatchId | nvarchar(6) | YES |  |
| CustId | nvarchar(10) | YES |  |
| ShipToID | nvarchar(10) | YES |  |
| ShipToName | nvarchar(30) | YES |  |
| ShipToAddr1 | nvarchar(50) | YES |  |
| ShipToAddr2 | nvarchar(60) | YES |  |
| ShipToCity | nvarchar(30) | YES | Shipping destination city |
| ShipToRegion | nvarchar(10) | YES |  |
| ShipToCountry | nvarchar(6) | YES |  |
| ShipToPostalCode | nvarchar(10) | YES |  |
| ShipToPhone | nvarchar(24) | YES |  |
| ShipVia | nvarchar(50) | YES |  |
| TermsCode | nvarchar(6) | YES |  |
| TaxableYN | bit | YES |  |
| InvcNum | nvarchar(15) | YES |  |
| CredMemNum | nvarchar(15) | YES |  |
| PackNum | nvarchar(15) | YES |  |
| WhseId | nvarchar(10) | YES |  |
| OrderDate | datetime | YES | Date order was placed |
| ShipNum | nvarchar(30) | YES |  |
| ShipDate | datetime | YES | Date order was shipped |
| InvcDate | datetime | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep1Pct | decimal(28,10) | YES |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep2Pct | decimal(28,10) | YES |  |
| TaxOnFreight | bit | YES |  |
| TaxClassFreight | tinyint(3) | YES |  |
| TaxClassMisc | tinyint(3) | YES |  |
| PostDate | datetime | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| GLPeriod | smallint(5) | YES |  |
| TaxGrpID | nvarchar(10) | YES |  |
| TaxSubtotal | decimal(28,10) | YES |  |
| NonTaxSubtotal | decimal(28,10) | YES |  |
| SalesTax | decimal(28,10) | YES |  |
| Freight | decimal(28,10) | YES |  |
| Misc | decimal(28,10) | YES |  |
| TotCost | decimal(28,10) | YES |  |
| TotPmtAmt | decimal(28,10) | YES |  |
| TaxSubtotalFgn | decimal(28,10) | YES |  |
| NonTaxSubtotalFgn | decimal(28,10) | YES |  |
| SalesTaxFgn | decimal(28,10) | YES |  |
| FreightFgn | decimal(28,10) | YES |  |
| MiscFgn | decimal(28,10) | YES |  |
| TotCostFgn | decimal(28,10) | YES |  |
| TotPmtAmtFgn | decimal(28,10) | YES |  |
| PrintStatus | tinyint(3) | YES |  |
| CustPONum | nvarchar(25) | YES |  |
| DistCode | nvarchar(6) | YES |  |
| CurrencyID | nvarchar(6) | YES |  |
| ExchRate | decimal(28,10) | YES |  |
| CalcGainLoss | decimal(28,10) | YES |  |
| TotPmtGainLoss | decimal(28,10) | YES |  |
| DiscDueDate | datetime | YES |  |
| NetDueDate | datetime | YES |  |
| DiscAmt | decimal(28,10) | YES |  |
| DiscAmtFgn | decimal(28,10) | YES |  |
| SumHistPeriod | smallint(5) | YES |  |
| TaxAmtAdj | decimal(28,10) | YES |  |
| TaxAmtAdjFgn | decimal(28,10) | YES |  |
| TaxAdj | tinyint(3) | YES |  |
| TaxLocAdj | nvarchar(10) | YES |  |
| TaxClassAdj | tinyint(3) | YES |  |
| CustLevel | nvarchar(10) | YES |  |
| PODate | datetime | YES |  |
| ReqShipDate | datetime | YES |  |
| PickNum | nvarchar(15) | YES |  |
| Source | tinyint(3) | YES |  |
| SourceInfo | nvarchar(15) | YES |  |
| BillingPeriodFrom | datetime | YES |  |
| PMTransType | nvarchar(4) | YES |  |
| ProjItem | nvarchar(4) | YES |  |
| BillingPeriodThru | datetime | YES |  |
| BillingFormat | smallint(5) | YES |  |
| Rep1CommRate | decimal(28,10) | YES |  |
| Rep2CommRate | decimal(28,10) | YES |  |
| SoldToId | nvarchar(10) | YES |  |
| BlanketRef | int(10) | YES |  |
| SourceId | uniqueidentifier | NO |  |
| Notes | nvarchar(-1) | YES |  |
| ReturnDirectToStockYn | bit | NO |  |
| GLAcctReceivables | nvarchar(255) | YES |  |
| GLAcctSalesTax | nvarchar(255) | YES |  |
| GLAcctFreight | nvarchar(255) | YES |  |
| GLAcctMisc | nvarchar(255) | YES |  |
| GlAcctGainLoss | nvarchar(255) | YES |  |
| PrintOption | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ShipToAttn | nvarchar(30) | YES |  |
| ShipMethod | nvarchar(6) | YES |  |
| HistID | bigint(19) | NO |  |
| TaxGrpID2 | nvarchar(10) | YES |  |
| FreightTermID | bigint(19) | YES |  |
| FreightTerm | nvarchar(255) | YES |  |
| FreightAccountNumber | nvarchar(255) | YES |  |
| DeliverySurcharge | bit | NO |  |
| ResidentialYN | bit | NO |  |
| GlobalLocationNumber | nvarchar(13) | YES |  |
| TotalCharges | decimal(28,10) | NO |  |
| ActualWeight | decimal(28,10) | NO |  |
| ShipToFax | nvarchar(15) | YES |  |
| ShipToEmail | nvarchar(255) | YES |  |
| NumberOfPackage | int(10) | YES |  |
| ReqDeliveryDate | datetime | YES |  |
| LongitudeCoordinates | decimal(28,10) | YES |  |
| LatitudeCoordinates | decimal(28,10) | YES |  |
| ValidAddress | bit | NO |  |
| GeneralDelivery | bit | NO |  |
| Hold | bit | NO |  |
| TSCommit | bit | NO |  |

### tblArHistLot

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtyFilled | decimal(28,10) | YES |  |
| QtyBkord | decimal(28,10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ExtLocAID | nvarchar(10) | YES |  |
| ExtLocBID | nvarchar(10) | YES |  |
| QtySeqNum_Ext | int(10) | YES |  |
| QtyStatus | int(10) | YES |  |
| QuantityID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblArHistPmt

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| PostRun | nvarchar(14) | YES |  |
| CustId | nvarchar(10) | YES |  |
| TransId | nvarchar(8) | YES |  |
| VoidYn | bit | NO |  |
| InvcNum | nvarchar(15) | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep2Id | nvarchar(3) | YES |  |
| CheckNum | nvarchar(10) | YES |  |
| CcNum | nvarchar(255) | YES |  |
| CcHolder | nvarchar(30) | YES |  |
| BankID | nvarchar(10) | YES |  |
| DepNum | nvarchar(25) | YES |  |
| DistCode | nvarchar(6) | YES |  |
| PmtMethodId | nvarchar(10) | YES |  |
| CcAuth | nvarchar(255) | YES |  |
| GLRecvAcct | nvarchar(255) | YES |  |
| PmtDate | datetime | YES |  |
| DiffDisc | decimal(28,10) | YES |  |
| DiffDiscFgn | decimal(28,10) | YES |  |
| PmtAmt | decimal(28,10) | YES |  |
| PmtAmtFgn | decimal(28,10) | YES |  |
| PmtType | tinyint(3) | YES |  |
| GLPeriod | smallint(5) | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| CurrencyId | nvarchar(6) | YES |  |
| ExchRate | decimal(28,10) | YES |  |
| CalcGainLoss | decimal(28,10) | YES |  |
| SumHistPeriod | smallint(5) | YES |  |
| BankName | nvarchar(30) | YES |  |
| BankRoutingCode | nvarchar(9) | YES |  |
| BankAcctNum | nvarchar(255) | YES |  |
| RecType | tinyint(3) | NO |  |
| CcExpire | datetime | YES |  |
| Note | nvarchar(25) | YES |  |
| GlAcctGainLoss | nvarchar(255) | YES |  |
| GlAcctDebit | nvarchar(255) | YES |  |
| PostDate | datetime | YES |  |
| SourceId | uniqueidentifier | NO |  |
| CF | xml(-1) | YES |  |
| AdjAmt | decimal(28,10) | NO |  |
| AdjAmtFgn | decimal(28,10) | NO |  |

### tblArHistRecur

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| Source | tinyint(3) | NO |  |
| RecurId | nvarchar(8) | NO |  |
| CopyDate | datetime | NO |  |
| BillDate | datetime | YES |  |
| Amount | decimal(28,10) | NO |  |
| PostRun | nvarchar(14) | YES |  |
| TransId | nvarchar(8) | NO |  |
| UserId | nvarchar(20) | NO |  |
| CF | xml(-1) | YES |  |

### tblArHistSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| ExtLocAID | nvarchar(10) | YES |  |
| ExtLocBID | nvarchar(10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| PriceUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| PriceUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| HistorySerID | bigint(19) | YES |  |

### tblArHistShipDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ShipEntryNum | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| PostRun | nvarchar(14) | NO |  |
| EntryNum | int(10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArHistShipHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ShipEntryNum | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| PostRun | nvarchar(14) | NO |  |
| ShipNum | nvarchar(30) | YES |  |
| ShipDate | datetime | YES | Date order was shipped |
| UID | nvarchar(20) | YES |  |
| Source | tinyint(3) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArHistTax

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| TaxLocID | nvarchar(10) | NO |  |
| TaxClass | tinyint(3) | NO |  |
| Level | tinyint(3) | YES |  |
| TaxAmt | decimal(28,10) | YES |  |
| TaxAmtFgn | decimal(28,10) | YES |  |
| Taxable | decimal(28,10) | YES |  |
| TaxableFgn | decimal(28,10) | YES |  |
| NonTaxable | decimal(28,10) | YES |  |
| NonTaxableFgn | decimal(28,10) | YES |  |
| LiabilityAcct | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| TaxGroupType | tinyint(3) | NO |  |
| ExpenseAccount | nvarchar(255) | YES |  |

### tblArOpenInvoice

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| CustId | nvarchar(10) | YES |  |
| InvcNum | nvarchar(15) | YES |  |
| CredMemNum | nvarchar(15) | YES |  |
| RecType | smallint(5) | YES |  |
| Status | tinyint(3) | YES |  |
| DistCode | nvarchar(6) | YES |  |
| TermsCode | nvarchar(6) | YES |  |
| TransDate | datetime | YES |  |
| DiscDueDate | datetime | YES |  |
| NetDueDate | datetime | YES |  |
| Amt | decimal(28,10) | YES |  |
| AmtFgn | decimal(28,10) | YES |  |
| DiscAmt | decimal(28,10) | YES |  |
| DiscAmtFgn | decimal(28,10) | YES |  |
| PmtMethodId | nvarchar(10) | YES |  |
| CheckNum | nvarchar(10) | YES |  |
| JobId | nvarchar(10) | YES |  |
| CurrencyId | nvarchar(6) | YES |  |
| ExchRate | decimal(28,10) | YES |  |
| GlPeriod | smallint(5) | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| PhaseId | nvarchar(10) | YES |  |
| ProjId | nvarchar(10) | YES |  |
| PostRun | nvarchar(14) | YES |  |
| TransId | nvarchar(8) | YES |  |
| GainLossStatus | smallint(5) | YES |  |
| CustPONum | nvarchar(25) | YES |  |
| SourceApp | tinyint(3) | YES |  |
| AgingPeriod | tinyint(3) | NO |  |
| InvoiceID | int(10) | YES |  |
| AppliedAmount | decimal(28,10) | NO |  |
| AppliedDiscount | decimal(28,10) | NO |  |
| GainLossAmount | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArPaymentACH

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| BankID | nvarchar(10) | YES |  |
| TransmitDate | datetime | YES |  |
| CustID | nvarchar(10) | YES |  |
| CustomerName | nvarchar(30) | YES |  |
| CustomerBankName | nvarchar(30) | YES |  |
| CustomerRoutingCode | nvarchar(9) | YES |  |
| CustomerAccountNumber | nvarchar(255) | YES |  |
| CustomerAcctType | tinyint(3) | NO |  |
| PaymentAmount | decimal(28,10) | NO |  |
| PaymentDate | datetime | YES |  |
| PostRun | nvarchar(14) | YES |  |
| TransID | nvarchar(8) | YES |  |
| TransactionType | tinyint(3) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArPmtMethod

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PmtMethodID | nvarchar(10) | NO |  |
| Desc | nvarchar(30) | YES |  |
| PmtType | smallint(5) | YES |  |
| GLAcctDebit | nvarchar(255) | YES |  |
| BankId | nvarchar(10) | YES |  |
| CustId | nvarchar(10) | YES |  |
| OpenDrawer | bit | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CurrencyID | nvarchar(6) | YES |  |
| Status | tinyint(3) | NO |  |
| MobileEnabled | bit | NO |  |
| MobileDescription | nvarchar(255) | YES |  |
| MobileImage | varbinary(-1) | YES |  |

### tblArRecurDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| RecurId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| LineSeq | int(10) | YES |  |
| LocId | nvarchar(10) | YES |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| Descr | nvarchar(255) | YES |  |
| CatId | nvarchar(2) | YES |  |
| TaxClass | tinyint(3) | NO |  |
| PriceId | nvarchar(10) | YES |  |
| PromoId | nvarchar(10) | YES |  |
| AcctCode | nvarchar(2) | YES |  |
| GLAcctSales | nvarchar(255) | YES |  |
| GLAcctCOGS | nvarchar(255) | YES |  |
| GLAcctInv | nvarchar(255) | YES |  |
| Quantity | decimal(28,10) | NO |  |
| Units | nvarchar(5) | YES |  |
| UnitPrice | decimal(28,10) | NO | Price per unit |
| UnitCost | decimal(28,10) | NO |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep1Pct | decimal(28,10) | NO |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep2Pct | decimal(28,10) | NO |  |
| UnitCommBasis | decimal(28,10) | YES |  |
| AddnlDescr | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CustomerPartNumber | nvarchar(255) | YES |  |

### tblArRecurHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| RecurId | nvarchar(8) | NO |  |
| RunCode | nvarchar(6) | NO |  |
| RecurType | tinyint(3) | NO |  |
| StartingDate | datetime | YES |  |
| EndingDate | datetime | YES |  |
| LocId | nvarchar(10) | YES |  |
| CurrencyId | nvarchar(6) | YES |  |
| CustId | nvarchar(10) | NO |  |
| SoldToId | nvarchar(10) | YES |  |
| CustLevel | nvarchar(10) | YES |  |
| ShipToId | nvarchar(10) | YES |  |
| ShipToName | nvarchar(30) | YES |  |
| ShipToAddr1 | nvarchar(30) | YES |  |
| ShipToAddr2 | nvarchar(60) | YES |  |
| ShipToCity | nvarchar(30) | YES | Shipping destination city |
| ShipToRegion | nvarchar(10) | YES |  |
| ShipToCountry | nvarchar(6) | YES |  |
| ShipToPostalCode | nvarchar(10) | YES |  |
| ShipNum | nvarchar(30) | YES |  |
| ShipVia | nvarchar(50) | YES |  |
| TermsCode | nvarchar(6) | NO |  |
| DistCode | nvarchar(6) | NO |  |
| TaxableYN | bit | NO |  |
| PoDate | datetime | YES |  |
| CustPoNum | nvarchar(25) | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep1Pct | decimal(28,10) | NO |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep2Pct | decimal(28,10) | NO |  |
| TaxClassFreight | tinyint(3) | NO |  |
| TaxGrpId | nvarchar(10) | NO |  |
| TaxClassMisc | tinyint(3) | NO |  |
| Freight | decimal(28,10) | NO |  |
| Misc | decimal(28,10) | NO |  |
| TaxAmtAdj | decimal(28,10) | NO |  |
| TaxAdj | tinyint(3) | NO |  |
| TaxLocAdj | nvarchar(10) | YES |  |
| TaxClassAdj | tinyint(3) | NO |  |
| BillType | tinyint(3) | NO |  |
| BillInterval | int(10) | NO |  |
| NextBillDate | datetime | YES |  |
| LastBillDate | datetime | YES |  |
| PmtMethodId | nvarchar(10) | YES |  |
| CCNum | nvarchar(255) | YES |  |
| CCHolder | nvarchar(30) | YES |  |
| CCExpire | datetime | YES |  |
| CCAuth | nvarchar(255) | YES |  |
| BankName | nvarchar(30) | YES |  |
| BankAcctNum | nvarchar(255) | YES |  |
| BankRoutingCode | nvarchar(9) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ShipToAttn | nvarchar(30) | YES |  |
| ShipMethod | nvarchar(6) | YES |  |
| ExtPmtActivityID | bigint(19) | YES |  |
| TaxGrpID2 | nvarchar(10) | YES |  |
| FreightTermID | bigint(19) | YES |  |
| FreightAccountNumber | nvarchar(255) | YES |  |
| DeliverySurcharge | bit | NO |  |
| ResidentialYN | bit | NO |  |
| GlobalLocationNumber | nvarchar(13) | YES |  |

### tblArRoute

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Route | nvarchar(16) | NO |  |
| Description | nvarchar(60) | YES | Item or line description |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArSalesAcct

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| AcctCode | nvarchar(2) | NO |  |
| Desc | nvarchar(35) | YES |  |
| GlAcctSales | nvarchar(255) | YES |  |
| GlAcctCOGS | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArSalesRep

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SalesRepID | nvarchar(3) | NO |  |
| Name | nvarchar(30) | YES |  |
| Addr1 | nvarchar(30) | YES |  |
| Addr2 | nvarchar(60) | YES |  |
| City | nvarchar(30) | YES |  |
| Region | nvarchar(10) | YES |  |
| Country | nvarchar(6) | YES |  |
| PostalCode | nvarchar(10) | YES |  |
| IntlPrefix | nvarchar(6) | YES |  |
| Phone | nvarchar(15) | YES |  |
| Fax | nvarchar(15) | YES |  |
| EmplId | nvarchar(11) | YES |  |
| RunCode | nvarchar(10) | YES |  |
| CommRate | decimal(28,10) | YES |  |
| PctOf | tinyint(3) | YES |  |
| BasedOn | tinyint(3) | YES |  |
| PayOnLineItems | bit | YES |  |
| PayOnSalesTax | bit | YES |  |
| PayOnFreight | bit | YES |  |
| PayOnMisc | bit | YES |  |
| PTDSales | decimal(28,10) | YES |  |
| YTDSales | decimal(28,10) | YES |  |
| LastSalesDate | datetime | YES |  |
| Email | nvarchar(255) | YES |  |
| Internet | nvarchar(255) | YES |  |
| PayVia | tinyint(3) | NO |  |
| EarnCode | nvarchar(3) | YES |  |
| VendorId | nvarchar(10) | YES | Vendor identifier (FK to vendor table) |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArSalesRepComm

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| SalesRepID | nvarchar(3) | NO |  |
| CommType | tinyint(3) | NO |  |
| RefID | nvarchar(24) | YES |  |
| CommRate | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArSalesRepSec

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| SalesRepID | nvarchar(3) | NO |  |
| SecSalesRepID | nvarchar(3) | NO |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArShipMethod

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ShipMethodID | nvarchar(6) | NO |  |
| Desc | nvarchar(50) | YES |  |
| OnlineTrackYn | bit | NO |  |
| InternetPath | nvarchar(255) | YES |  |
| HoldingCharacters | nvarchar(10) | YES |  |
| Additional1 | nvarchar(50) | YES |  |
| Additional2 | nvarchar(50) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ShipperID | bigint(19) | YES |  |
| MaxContainerValue | decimal(28,10) | YES |  |
| MaxContainerWeight | decimal(28,10) | YES |  |
| MaxShipValue | decimal(28,10) | YES |  |
| MaxShipWeight | decimal(28,10) | YES |  |
| ServiceCode | nvarchar(10) | YES |  |
| EDISCAC | nvarchar(4) | YES |  |
| Routed | tinyint(3) | YES |  |

### tblArShipTo

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| CustId | nvarchar(10) | NO |  |
| ShiptoId | nvarchar(10) | NO |  |
| ShiptoName | nvarchar(30) | YES |  |
| Addr1 | nvarchar(50) | YES |  |
| Addr2 | nvarchar(60) | YES |  |
| City | nvarchar(30) | YES |  |
| Region | nvarchar(10) | YES |  |
| Country | nvarchar(6) | YES |  |
| PostalCode | nvarchar(10) | YES |  |
| IntlPrefix | nvarchar(6) | YES |  |
| Phone | nvarchar(15) | YES |  |
| Fax | nvarchar(15) | YES |  |
| Attn | nvarchar(30) | YES |  |
| ShipVia | nvarchar(50) | YES |  |
| TaxLocID | nvarchar(10) | YES |  |
| TerrId | nvarchar(10) | YES |  |
| DistCode | nvarchar(6) | YES |  |
| Email | nvarchar(255) | YES |  |
| Internet | nvarchar(255) | YES |  |
| AddressType | tinyint(3) | YES |  |
| Phone1 | nvarchar(15) | YES |  |
| Phone2 | nvarchar(15) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep1PctInvc | decimal(28,10) | NO |  |
| Rep2PctInvc | decimal(28,10) | NO |  |
| ShipMethod | nvarchar(6) | YES |  |
| TaxGrpId2 | nvarchar(10) | YES |  |
| FreightTermID | bigint(19) | YES |  |
| FreightAccountNumber | nvarchar(255) | YES |  |
| DeliverySurcharge | bit | NO |  |
| ResidentialYN | bit | NO |  |
| GlobalLocationNumber | nvarchar(13) | YES |  |
| EDIShipToCode | nvarchar(50) | YES |  |
| EDIDfltLocId | nvarchar(10) | YES |  |
| EDIShipLeadDays | int(10) | YES |  |
| LongitudeCoordinates | decimal(28,10) | YES |  |
| LatitudeCoordinates | decimal(28,10) | YES |  |
| ValidAddress | bit | NO |  |

### tblArTermsCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TermsCode | nvarchar(6) | NO |  |
| Desc | nvarchar(15) | YES |  |
| DiscPct | decimal(28,10) | YES |  |
| DiscDayOfMonth | bit | YES |  |
| DiscDays | smallint(5) | YES |  |
| DiscMinDays | smallint(5) | YES |  |
| NetDueDays | smallint(5) | YES |  |
| NetDueDayOfMonth | bit | YES |  |
| NetDueMinDays | smallint(5) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArTransCat

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SalesCatId | nvarchar(3) | NO |  |
| ItemCatId | nvarchar(3) | NO |  |
| Desc | nvarchar(35) | YES |  |
| GlAcctSales | nvarchar(255) | NO |  |
| GlAcctCOGS | nvarchar(255) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArTransDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransID | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| ItemJob | tinyint(3) | YES |  |
| WhseId | nvarchar(10) | YES |  |
| PartId | nvarchar(24) | YES |  |
| JobId | nvarchar(10) | YES |  |
| PhaseId | nvarchar(10) | YES |  |
| JobCompleteYN | bit | YES |  |
| Desc | nvarchar(255) | YES |  |
| LottedYn | bit | YES |  |
| PartType | tinyint(3) | YES |  |
| AddnlDesc | nvarchar(-1) | YES |  |
| CatId | nvarchar(2) | YES |  |
| TaxClass | tinyint(3) | YES |  |
| AcctCode | nvarchar(2) | YES |  |
| GLAcctSales | nvarchar(255) | YES |  |
| GLAcctCOGS | nvarchar(255) | YES |  |
| GLAcctInv | nvarchar(255) | YES |  |
| QtyOrdSell | decimal(28,10) | YES |  |
| UnitsSell | nvarchar(5) | YES |  |
| UnitsBase | nvarchar(5) | YES |  |
| QtyShipBase | decimal(28,10) | YES |  |
| QtyShipSell | decimal(28,10) | YES |  |
| QtyBackordSell | decimal(28,10) | YES |  |
| PriceCode | nvarchar(10) | YES |  |
| UnitPriceSell | decimal(28,10) | YES |  |
| UnitCostSell | decimal(28,10) | YES |  |
| UnitPriceSellFgn | decimal(28,10) | YES |  |
| UnitCostSellFgn | decimal(28,10) | YES |  |
| PriceExt | decimal(28,10) | YES |  |
| PriceExtFgn | decimal(28,10) | YES |  |
| CostExtFgn | decimal(28,10) | YES |  |
| CostExt | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| ExtCost | decimal(28,10) | YES |  |
| ExtFinalInc | decimal(28,10) | YES |  |
| ExtOrigInc | decimal(28,10) | YES |  |
| TransHistId | nvarchar(10) | YES |  |
| TaskId | nvarchar(10) | YES |  |
| PhaseName | nvarchar(30) | YES |  |
| ProjName | nvarchar(30) | YES |  |
| ExtFinalIncFgn | decimal(28,10) | YES |  |
| TaskName | nvarchar(30) | YES |  |
| QtySeqNum | int(10) | YES |  |
| ReqShipDate | datetime | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep1Pct | decimal(28,10) | YES |  |
| Rep1CommRate | decimal(28,10) | YES |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep2Pct | decimal(28,10) | YES |  |
| Rep2CommRate | decimal(28,10) | YES |  |
| UnitCommBasis | decimal(28,10) | YES |  |
| UnitCommBasisFgn | decimal(28,10) | YES |  |
| PriceAdjType | tinyint(3) | YES |  |
| PriceAdjPct | decimal(28,10) | YES |  |
| PriceAdjAmt | decimal(28,10) | YES |  |
| PriceAdjAmtFgn | decimal(28,10) | YES |  |
| UnitPriceSellBasis | decimal(28,10) | YES |  |
| UnitPriceSellBasisFgn | decimal(28,10) | YES |  |
| ZeroPrint | bit | YES |  |
| LineSeq | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CustomerPartNumber | nvarchar(255) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| QtySeqNum_Ext | int(10) | YES |  |
| QtyStatus | int(10) | YES |  |
| QuantityID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblArTransHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| TransType | smallint(5) | YES |  |
| VoidYn | bit | NO |  |
| BatchId | nvarchar(6) | NO |  |
| CustId | nvarchar(10) | NO |  |
| ShipToID | nvarchar(10) | YES |  |
| ShipToName | nvarchar(30) | YES |  |
| ShipToAddr1 | nvarchar(50) | YES |  |
| ShipToAddr2 | nvarchar(60) | YES |  |
| ShipToCity | nvarchar(30) | YES | Shipping destination city |
| ShipToRegion | nvarchar(10) | YES |  |
| ShipToCountry | nvarchar(6) | YES |  |
| ShipToPostalCode | nvarchar(10) | YES |  |
| ShipVia | nvarchar(50) | YES |  |
| TermsCode | nvarchar(6) | NO |  |
| TaxableYN | bit | YES |  |
| InvcNum | nvarchar(15) | YES |  |
| OrgInvcNum | nvarchar(15) | YES |  |
| OrgInvoiceID | int(10) | YES |  |
| WhseId | nvarchar(10) | YES |  |
| OrderDate | datetime | YES | Date order was placed |
| ShipNum | nvarchar(30) | YES |  |
| ShipDate | datetime | YES | Date order was shipped |
| InvcDate | datetime | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep1Pct | decimal(28,10) | YES |  |
| Rep1CommRate | decimal(28,10) | YES |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep2Pct | decimal(28,10) | YES |  |
| Rep2CommRate | decimal(28,10) | YES |  |
| TaxOnFreight | bit | YES |  |
| TaxClassFreight | tinyint(3) | YES |  |
| TaxClassMisc | tinyint(3) | YES |  |
| PostDate | datetime | YES |  |
| GLPeriod | smallint(5) | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| TaxGrpID | nvarchar(10) | NO |  |
| TaxSubtotal | decimal(28,10) | YES |  |
| NonTaxSubtotal | decimal(28,10) | YES |  |
| SalesTax | decimal(28,10) | YES |  |
| Freight | decimal(28,10) | YES |  |
| Misc | decimal(28,10) | YES |  |
| TotCost | decimal(28,10) | YES |  |
| TaxSubtotalFgn | decimal(28,10) | YES |  |
| NonTaxSubtotalFgn | decimal(28,10) | YES |  |
| SalesTaxFgn | decimal(28,10) | YES |  |
| FreightFgn | decimal(28,10) | YES |  |
| MiscFgn | decimal(28,10) | YES |  |
| TotCostFgn | decimal(28,10) | YES |  |
| PrintStatus | tinyint(3) | YES |  |
| CustPONum | nvarchar(25) | YES |  |
| DistCode | nvarchar(6) | NO |  |
| CurrencyID | nvarchar(6) | NO |  |
| ExchRate | decimal(28,10) | YES |  |
| DiscDueDate | datetime | YES |  |
| NetDueDate | datetime | YES |  |
| DiscAmt | decimal(28,10) | YES |  |
| DiscAmtFgn | decimal(28,10) | YES |  |
| TaxAmtAdj | decimal(28,10) | YES |  |
| TaxAmtAdjFgn | decimal(28,10) | YES |  |
| TaxAdj | tinyint(3) | YES |  |
| TaxLocAdj | nvarchar(10) | YES |  |
| TaxClassAdj | tinyint(3) | YES |  |
| SourceId | uniqueidentifier | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ShipToAttn | nvarchar(30) | YES |  |
| ShipMethod | nvarchar(6) | YES |  |
| TaxGrpID2 | nvarchar(10) | YES |  |
| LongitudeCoordinates | decimal(28,10) | YES |  |
| LatitudeCoordinates | decimal(28,10) | YES |  |
| ValidAddress | bit | NO |  |
| GeneralDelivery | bit | NO |  |
| Hold | bit | NO |  |

### tblArTransLot

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtyFilled | decimal(28,10) | YES |  |
| QtyBkord | decimal(28,10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| QtySeqNum_Ext | int(10) | YES |  |
| QtyStatus | int(10) | YES |  |
| QuantityID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblArTransPmt

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PmtNum | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| DepositId | nvarchar(6) | NO |  |
| LinkId | int(10) | NO |  |
| PmtMethodId | nvarchar(10) | NO |  |
| PmtDate | datetime | YES |  |
| PmtAmt | decimal(28,10) | YES |  |
| PmtAmtFgn | decimal(28,10) | YES |  |
| CurrencyId | nvarchar(6) | NO |  |
| ExchRate | decimal(28,10) | YES |  |
| CalcGainLoss | decimal(28,10) | YES |  |
| GlAcctGainLoss | nvarchar(255) | YES |  |
| GlAcctReceivables | nvarchar(255) | YES |  |
| GlPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| CheckNum | nvarchar(10) | YES |  |
| CcNum | nvarchar(255) | YES |  |
| CcHolder | nvarchar(30) | YES |  |
| CcExpire | datetime | YES |  |
| CcAuth | nvarchar(255) | YES |  |
| CcSecCode | nvarchar(6) | YES |  |
| BankName | nvarchar(30) | YES |  |
| BankRoutingCode | nvarchar(9) | YES |  |
| BankAcctNum | nvarchar(255) | YES |  |
| Note | nvarchar(25) | YES |  |
| PostedYn | bit | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ExtPmtActivityID | bigint(19) | YES |  |

### tblArTransSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| PriceUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| PriceUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CostUnitACV | decimal(28,10) | NO |  |
| HistorySerID | bigint(19) | YES |  |

### tblArTransTax

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| TaxLocID | nvarchar(10) | NO |  |
| TaxClass | tinyint(3) | NO |  |
| Level | tinyint(3) | YES |  |
| TaxAmt | decimal(28,10) | YES |  |
| TaxAmtFgn | decimal(28,10) | YES |  |
| Taxable | decimal(28,10) | YES |  |
| TaxableFgn | decimal(28,10) | YES |  |
| NonTaxable | decimal(28,10) | YES |  |
| NonTaxableFgn | decimal(28,10) | YES |  |
| LiabilityAcct | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| TaxGroupType | tinyint(3) | NO |  |
| ExpenseAccount | nvarchar(255) | YES |  |

### tblGlAcctClass

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| AcctClassId | smallint(5) | NO |  |
| Desc | nvarchar(30) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAcctDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| AcctId | nvarchar(255) | NO |  |
| Year | smallint(5) | NO |  |
| Period | smallint(5) | NO | Fiscal period (month 1-12) |
| Actual | decimal(28,3) | NO |  |
| ActualBase | decimal(28,3) | NO |  |
| Budget | decimal(28,3) | NO |  |
| Forecast | decimal(28,3) | NO |  |
| Balance | decimal(28,3) | NO | Account balance |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAcctDtlBudFrcst

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| BFAcctDtlRef | int(10) | NO |  |
| AcctID | nvarchar(255) | NO |  |
| BFRef | int(10) | NO |  |
| GlPeriod | smallint(5) | NO |  |
| GlYear | smallint(5) | NO |  |
| Amount | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAcctHdr

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| AcctId | nvarchar(255) | NO |  |
| Desc | nvarchar(30) | YES |  |
| AcctTypeId | smallint(5) | YES |  |
| BalType | smallint(5) | YES |  |
| ClearToAcct | nvarchar(255) | YES |  |
| ClearToStep | tinyint(3) | YES |  |
| ConsolToAcct | nvarchar(255) | YES |  |
| ConsolToStep | tinyint(3) | YES |  |
| Status | tinyint(3) | NO |  |
| CurrencyID | nvarchar(6) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAcctMask

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| CompId | nvarchar(3) | NO |  |
| CurYear | smallint(5) | YES |  |
| MaskFormat | nvarchar(512) | YES |  |
| MaskInput | nvarchar(512) | YES |  |
| NumSegs | tinyint(3) | YES |  |
| FillChar | nvarchar(1) | YES |  |
| Case | nvarchar(1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAcctMaskSegment

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Number | int(10) | NO |  |
| Mask | nvarchar(12) | YES |  |
| Length | tinyint(3) | NO |  |
| Description | nvarchar(20) | YES | Item or line description |
| Abbreviation | nvarchar(4) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAcctType

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| AcctTypeId | smallint(5) | NO |  |
| Desc | nvarchar(30) | YES |  |
| AcctClassId | smallint(5) | NO |  |
| AcctCode | smallint(5) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocCompDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SegType | nvarchar(2) | NO |  |
| SegId | nvarchar(255) | NO |  |
| ToCompId | nchar(3) | NO |  |
| AcctIdCredit | nvarchar(255) | NO |  |
| AcctIdDebit | nvarchar(255) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocCompHdr

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| SegType | nvarchar(2) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| AcctId | nvarchar(255) | NO |  |
| AllocToAcctId | nvarchar(255) | NO |  |
| AllocPct | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocHdr

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| AcctId | nvarchar(255) | NO |  |
| Desc | nvarchar(30) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocPdCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| Description | nvarchar(255) | NO | Item or line description |
| Status | tinyint(3) | NO |  |
| EffectiveDate | datetime | YES |  |
| ExpirationDate | datetime | YES |  |
| SourceType | tinyint(3) | NO |  |
| DistType | tinyint(3) | NO |  |
| RecipientType | tinyint(3) | NO |  |
| AllocBasis | tinyint(3) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocPdCodeDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| AllocCodeID | bigint(19) | NO |  |
| DetailType | tinyint(3) | NO |  |
| Sequence | bigint(19) | NO |  |
| AccountID | nvarchar(255) | NO |  |
| AltAccountID | nvarchar(255) | YES |  |
| AllocType | tinyint(3) | YES |  |
| AllocAmount | decimal(28,10) | YES |  |
| AllocLimit | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocPdCodeSegment

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| AllocCodeID | bigint(19) | NO |  |
| DetailType | tinyint(3) | NO |  |
| Sequence | bigint(19) | NO |  |
| SegmentID | nvarchar(12) | NO |  |
| AltSegmentID | nvarchar(12) | YES |  |
| AllocType | tinyint(3) | YES |  |
| AllocAmount | decimal(28,10) | YES |  |
| AllocLimit | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocPdGroup

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| Description | nvarchar(255) | NO | Item or line description |
| Status | tinyint(3) | NO |  |
| EffectiveDate | datetime | YES |  |
| ExpirationDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocPdGroupCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| AllocGroupID | bigint(19) | NO |  |
| AllocCodeID | bigint(19) | NO |  |
| Sequence | bigint(19) | NO |  |
| UsageType | tinyint(3) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocTransDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransAllocId | nvarchar(10) | NO |  |
| Counter | int(10) | NO |  |
| Segments | nvarchar(255) | YES |  |
| AllocPct | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocTransHdr

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransAllocId | nvarchar(10) | NO |  |
| Desc | nvarchar(30) | YES |  |
| ExpDate | datetime | YES |  |
| SegmentFlags | nvarchar(255) | NO |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |

### tblGlGainLoss

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | int(10) | NO |  |
| EntryDate | datetime | YES |  |
| TransDate | datetime | YES |  |
| PostRun | nvarchar(14) | YES |  |
| AcctIDOffset | nvarchar(255) | NO |  |
| AcctIDGainLoss | nvarchar(255) | NO |  |
| AmountOffset | decimal(28,3) | YES |  |
| AmountGainLoss | decimal(28,3) | YES |  |
| AmountBase | decimal(28,3) | YES |  |
| FiscalPeriod | smallint(5) | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| FunctionID | nvarchar(10) | YES |  |
| SourceCode | nvarchar(2) | YES |  |
| LinkPostRun | nvarchar(14) | YES |  |
| LinkID | nvarchar(15) | YES |  |
| LinkIDSub | nvarchar(15) | YES |  |
| LinkIDSubLine | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlJrnl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| EntryNum | int(10) | NO |  |
| CompId | nvarchar(3) | YES |  |
| EntryDate | datetime | YES |  |
| TransDate | datetime | YES |  |
| PostedYn | smallint(5) | YES |  |
| Desc | nvarchar(512) | YES |  |
| SourceCode | nvarchar(2) | YES |  |
| Reference | nvarchar(15) | YES |  |
| AcctId | nvarchar(255) | NO |  |
| DebitAmt | decimal(28,3) | YES |  |
| CreditAmt | decimal(28,3) | YES |  |
| Period | smallint(5) | YES | Fiscal period (month 1-12) |
| Year | smallint(5) | YES |  |
| AllocateYn | bit | YES |  |
| ChkRecon | bit | YES |  |
| CashFlow | bit | YES |  |
| LinkID | nvarchar(255) | YES |  |
| LinkIDSub | nvarchar(15) | YES |  |
| LinkIDSubLine | int(10) | YES |  |
| PostRun | nvarchar(14) | YES |  |
| ExchRate | decimal(28,18) | YES |  |
| CurrencyID | nvarchar(6) | YES |  |
| DebitAmtFgn | decimal(28,3) | NO |  |
| CreditAmtFgn | decimal(28,3) | NO |  |
| URG | bit | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlJrnlHist

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| EntryNum | int(10) | YES |  |
| CompId | nvarchar(3) | YES |  |
| EntryDate | datetime | YES |  |
| TransDate | datetime | YES |  |
| PostedYn | smallint(5) | YES |  |
| Desc | nvarchar(512) | YES |  |
| SourceCode | nvarchar(2) | YES |  |
| Reference | nvarchar(15) | YES |  |
| AcctId | nvarchar(255) | YES |  |
| DebitAmt | decimal(28,3) | YES |  |
| CreditAmt | decimal(28,3) | YES |  |
| Period | smallint(5) | YES | Fiscal period (month 1-12) |
| Year | smallint(5) | YES |  |
| AllocateYn | bit | YES |  |
| ChkRecon | bit | YES |  |
| CashFlow | bit | YES |  |
| LinkID | nvarchar(255) | YES |  |
| LinkIDSub | nvarchar(15) | YES |  |
| LinkIDSubLine | int(10) | YES |  |
| PostRun | nvarchar(14) | YES |  |
| ExchRate | decimal(28,18) | YES |  |
| CurrencyID | nvarchar(6) | YES |  |
| DebitAmtFgn | decimal(28,3) | NO |  |
| CreditAmtFgn | decimal(28,3) | NO |  |
| URG | bit | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlRecurDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| GroupId | nvarchar(10) | NO |  |
| LineNum | real(24) | NO |  |
| AcctNum | nvarchar(255) | NO |  |
| Desc | nvarchar(30) | YES |  |
| DebitAmt | decimal(28,3) | YES |  |
| CreditAmt | decimal(28,3) | YES |  |
| Alloc | bit | YES |  |
| SourceCode | nvarchar(2) | YES |  |
| Reference | nvarchar(15) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlRecurHdr

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| GroupId | nvarchar(10) | NO |  |
| Desc | nvarchar(25) | YES |  |
| Template | bit | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlSegment

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Number | int(10) | NO |  |
| Id | nvarchar(12) | NO |  |
| Description | nvarchar(25) | YES | Item or line description |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlTrans

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | uniqueidentifier | NO |  |
| EntryDate | datetime | NO |  |
| TransDate | datetime | NO |  |
| Descr | nvarchar(30) | YES |  |
| SourceCode | nvarchar(2) | YES |  |
| Reference | nvarchar(15) | YES |  |
| AcctId | nvarchar(255) | YES |  |
| CurrencyId | nvarchar(6) | NO |  |
| ExchRate | decimal(28,18) | NO |  |
| DebitAmountFgn | decimal(28,3) | NO |  |
| CreditAmountFgn | decimal(28,3) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| FiscalPeriod | smallint(5) | NO |  |
| AllocateYn | bit | NO |  |
| ChkRecon | bit | NO |  |
| CashFlow | bit | NO |  |
| UserId | nvarchar(20) | NO |  |
| AllocParentId | uniqueidentifier | YES |  |
| LineSequence | int(10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| BatchId | nvarchar(6) | NO |  |

### tblInABCClass

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ABCClassCode | nvarchar(10) | NO |  |
| Description | nvarchar(255) | YES | Item or line description |
| SeqNum | int(10) | NO |  |
| QtyPct | decimal(28,10) | NO |  |
| CountPerYear | int(10) | NO |  |
| ResetYn | bit | NO |  |
| AlwaysCountYn | bit | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInABCClassSettings

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| ABCClassCode | nvarchar(10) | NO |  |
| ABCType | tinyint(3) | NO |  |
| RefID | nvarchar(255) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInAllergen

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Allergen | nvarchar(20) | NO |  |
| AllergenGroup | nvarchar(20) | YES |  |
| Description | nvarchar(35) | YES | Item or line description |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInAttribute

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Attribute | nvarchar(40) | NO |  |
| Description | nvarchar(60) | YES | Item or line description |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInBOLContainer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Type | nvarchar(10) | NO |  |
| Descr | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInBuyerPlanner

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| BuyerPlannerID | nvarchar(10) | NO |  |
| Description | nvarchar(255) | YES | Item or line description |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInChemical

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Chemical | nvarchar(40) | NO |  |
| Description | nvarchar(255) | YES | Item or line description |
| CasNo | nvarchar(20) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInClassCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ClassCode | nvarchar(6) | NO |  |
| Description | nvarchar(60) | YES | Item or line description |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInClassQuotePrice

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ClassCode | nvarchar(6) | NO |  |
| PriceLevel | int(10) | NO |  |
| PricePercentage | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInCOGSAdjustment

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| FunctionID | uniqueidentifier | NO |  |
| TransKey | nvarchar(255) | NO |  |
| GroupKey | nvarchar(255) | NO |  |
| AdjustAmount | decimal(28,10) | NO |  |
| AdjustAmountACV | decimal(28,10) | NO |  |
| TransDate | datetime | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| FiscalPeriod | smallint(5) | NO |  |
| TransID | nvarchar(255) | NO |  |
| SourceID | nvarchar(10) | YES |  |
| AppID | nvarchar(10) | NO |  |
| IsTransDeleted | bit | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInGLAcct

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| GLAcctCode | nvarchar(2) | NO |  |
| Descr | nvarchar(35) | YES |  |
| GLAcctSales | nvarchar(255) | YES |  |
| GLAcctCogs | nvarchar(255) | YES |  |
| GLAcctInv | nvarchar(255) | YES |  |
| GLAcctWip | nvarchar(255) | YES |  |
| GLAcctInvAdj | nvarchar(255) | YES |  |
| GLAcctCogsAdj | nvarchar(255) | YES |  |
| GLAcctPurchPriceVar | nvarchar(255) | YES |  |
| GLAcctStandCostVar | nvarchar(255) | YES |  |
| GLAcctPhyCountAdj | nvarchar(255) | YES |  |
| GLAcctXferCost | nvarchar(255) | YES |  |
| GLAcctInTransit | nvarchar(255) | YES |  |
| GLAcctAccrual | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInHazMat

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| HMRef | int(10) | NO |  |
| HMCode | nvarchar(6) | NO |  |
| Descr | nvarchar(300) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInHistDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| HistSeqNum | int(10) | NO |  |
| HistSeqNum_Rcpt | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| ItemType | tinyint(3) | YES |  |
| LottedYN | bit | YES |  |
| TransType | tinyint(3) | YES |  |
| SumYear | smallint(5) | YES |  |
| SumPeriod | smallint(5) | YES |  |
| GLPeriod | smallint(5) | YES |  |
| AppId | nvarchar(10) | NO |  |
| BatchId | nvarchar(6) | YES |  |
| TransId | nvarchar(255) | YES |  |
| RefId | nvarchar(15) | YES |  |
| SrceID | nvarchar(10) | YES |  |
| EntryDate | datetime | YES |  |
| TransDate | datetime | YES |  |
| Uom | nvarchar(5) | YES |  |
| UomBase | nvarchar(5) | YES |  |
| ConvFactor | decimal(28,10) | NO |  |
| Qty | decimal(28,10) | NO |  |
| CostExt | decimal(28,10) | NO |  |
| CostStd | decimal(28,10) | NO |  |
| PriceExt | decimal(28,10) | NO |  |
| CostUnit | decimal(28,10) | NO |  |
| PriceUnit | decimal(28,10) | NO |  |
| Source | tinyint(3) | NO |  |
| Qty_Invc | decimal(28,10) | NO |  |
| CostExt_Invc | decimal(28,10) | NO |  |
| DropShipYn | bit | NO |  |
| LotNum | nvarchar(16) | YES |  |
| CF | xml(-1) | YES |  |
| CostExtACV | decimal(28,10) | NO |  |
| CostUnitACV | decimal(28,10) | NO |  |
| DeleteDate | datetime | YES |  |
| EnteredBy | nvarchar(20) | YES |  |
| PostRun | nvarchar(14) | YES |  |
| PreAvgCost | decimal(28,10) | YES |  |
| PreAvgCostACV | decimal(28,10) | YES |  |
| PreQtyOnHand | decimal(28,10) | YES |  |
| Status | tinyint(3) | NO |  |
| ID | bigint(19) | NO |  |

### tblInHistQcStatus

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| Lotnum | nvarchar(16) | YES |  |
| Sernum | nvarchar(35) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocAID | nvarchar(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| ExtLocBID | nvarchar(10) | YES |  |
| ReferenceId | nvarchar(15) | YES |  |
| EntryDate | datetime | NO |  |
| Qty | decimal(28,10) | NO |  |
| ReasonCode | nvarchar(15) | NO |  |
| StatusFrom | smallint(5) | YES |  |
| StatusTo | smallint(5) | YES |  |
| UID | nvarchar(20) | NO |  |
| HostId | nvarchar(20) | NO |  |
| CF | xml(-1) | YES |  |

### tblInHistSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| HistSeqNum | int(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| SumYear | smallint(5) | YES |  |
| SumPeriod | smallint(5) | YES |  |
| GLPeriod | smallint(5) | YES |  |
| InvcNum | nvarchar(15) | YES |  |
| DateOrder | datetime | YES |  |
| DateInvc | datetime | YES |  |
| DateRcpt | datetime | YES |  |
| DateShip | datetime | YES |  |
| CostUnit | decimal(28,10) | NO |  |
| PriceUnit | decimal(28,10) | NO |  |
| Cmnt | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| CostUnitACV | decimal(28,10) | NO |  |
| ID | bigint(19) | NO |  |

### tblInItem
_Inventory item master with product details and costs_

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| Descr | nvarchar(35) | YES |  |
| SuperId | nvarchar(24) | YES |  |
| ItemType | tinyint(3) | YES |  |
| ItemStatus | tinyint(3) | YES |  |
| ProductLine | nvarchar(12) | YES |  |
| SalesCat | nvarchar(2) | YES |  |
| PriceId | nvarchar(10) | YES |  |
| TaxClass | tinyint(3) | YES |  |
| UomBase | nvarchar(5) | YES |  |
| UomDflt | nvarchar(5) | YES |  |
| LottedYN | bit | YES |  |
| AutoReorderYN | bit | YES |  |
| KittedYN | smallint(5) | YES |  |
| ResaleYN | bit | YES |  |
| PictId | nvarchar(10) | YES |  |
| UsrFld1 | nvarchar(12) | YES |  |
| UsrFld2 | nvarchar(12) | YES |  |
| UsrFld3 | nvarchar(12) | YES |  |
| UsrFld4 | nvarchar(12) | YES |  |
| HMRef | int(10) | YES |  |
| CostMethodOverride | tinyint(3) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CommodityCode | nvarchar(25) | YES |  |

### tblInItemAddlDescr

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| AddlDescr | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemAlias

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| AliasID | nvarchar(24) | NO |  |
| AliasType | tinyint(3) | NO |  |
| RefID | nvarchar(20) | NO |  |
| ItemID | nvarchar(24) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemAllergen

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| Allergen | nvarchar(20) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemAlt

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| AltItemId | nvarchar(24) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| DateStart | datetime | YES |  |
| DateEnd | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemAttribute

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| Attribute | nvarchar(40) | NO |  |
| AttributePct | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemBulkPackage

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| ItemBulkPackageId | nvarchar(24) | NO |  |
| Units | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemChemical

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| Chemical | nvarchar(40) | NO |  |
| ChemicalPct | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemCode | nvarchar(2) | NO |  |
| Description | nvarchar(60) | YES | Item or line description |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemCodeQuotePrice

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemCode | nvarchar(2) | NO |  |
| PriceLevel | int(10) | NO |  |
| PricePercentage | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemCustDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | bigint(19) | NO |  |
| ItemCustId | bigint(19) | NO |  |
| Uom | nvarchar(5) | NO |  |
| MinOrderQty | decimal(28,10) | NO |  |
| OrderIncrement | decimal(28,10) | NO |  |
| StartDate | datetime | YES |  |
| EndDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemCustHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | bigint(19) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| CustId | nvarchar(10) | NO |  |
| Status | tinyint(3) | NO |  |
| LeadTime | decimal(28,10) | NO |  |
| DefaultUom | nvarchar(5) | NO |  |
| PartNumber | nvarchar(255) | YES |  |
| Description | nvarchar(35) | YES | Item or line description |
| Notes | nvarchar(-1) | YES |  |
| PackageType | nvarchar(15) | YES |  |
| DoNotUpdateYN | bit | YES |  |
| SDSDocLink | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemLabel

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| LabelType | tinyint(3) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| Uom | nvarchar(5) | YES |  |
| LabelId | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemLoc

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| GLAcctCode | nvarchar(2) | YES |  |
| ItemLocStatus | tinyint(3) | YES |  |
| CostStd | decimal(28,10) | YES |  |
| CostAvg | decimal(28,10) | YES |  |
| CostBase | decimal(28,10) | YES |  |
| CostLast | decimal(28,10) | YES |  |
| CostLandedLast | decimal(28,10) | YES |  |
| CarrCostPct | decimal(28,10) | YES |  |
| OrderCostAmt | decimal(28,10) | YES |  |
| QtySafetyStock | decimal(28,10) | YES |  |
| QtyOrderPoint | decimal(28,10) | YES |  |
| QtyOnHandMax | decimal(28,10) | YES |  |
| QtyOrderMin | decimal(28,10) | YES |  |
| Eoq | decimal(28,10) | YES |  |
| EoqType | tinyint(3) | YES |  |
| ForecastId | nvarchar(10) | YES |  |
| SafetyStockType | tinyint(3) | YES |  |
| OrderPointType | tinyint(3) | YES |  |
| DateLastSale | datetime | YES |  |
| DateLastPurch | datetime | YES |  |
| DateLastSaleRet | datetime | YES |  |
| DateLastPurchRet | datetime | YES |  |
| DateLastXfer | datetime | YES |  |
| DateLastAdj | datetime | YES |  |
| DateLastBuild | datetime | YES |  |
| DateLastMatReq | datetime | YES |  |
| DfltLeadTime | decimal(28,10) | YES |  |
| DfltBinNum | nvarchar(10) | YES |  |
| DfltVendId | nvarchar(10) | YES |  |
| DfltPriceId | nvarchar(10) | YES |  |
| PriceAdjType | tinyint(3) | YES |  |
| PriceAdjBase | tinyint(3) | YES |  |
| PriceAdjAmt | decimal(28,10) | YES |  |
| OrderQtyUom | nvarchar(5) | NO |  |
| ABCClass | nvarchar(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CurrencyIDACV | nvarchar(6) | YES |  |
| CostStdACV | decimal(28,10) | NO |  |
| CostAvgACV | decimal(28,10) | NO |  |
| CostBaseACV | decimal(28,10) | NO |  |
| CostLastACV | decimal(28,10) | NO |  |
| CostLandedLastACV | decimal(28,10) | NO |  |
| PrepLeadTime | decimal(28,10) | NO |  |
| ProcurMethod | tinyint(3) | NO |  |
| BuyerPlanner | nvarchar(10) | YES |  |

### tblInItemLocABCCalc

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| UomDflt | nvarchar(5) | YES |  |
| QtyOnHand | decimal(28,10) | YES |  |
| OriginalABCClass | nvarchar(10) | YES |  |
| ABCClass | nvarchar(10) | YES |  |
| TotalOnHandValue | decimal(28,10) | YES |  |
| UsageQty | decimal(28,10) | YES |  |
| MoveQty | decimal(28,10) | YES |  |
| TotalQty | decimal(28,10) | YES |  |
| TotalValue | decimal(28,10) | YES |  |
| TotalValuePct | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemLocBin

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| BinNum | nvarchar(10) | NO |  |
| LastCountBatchId | nvarchar(6) | YES |  |
| LastCountQty | decimal(28,10) | YES |  |
| LastCountUom | nvarchar(5) | YES |  |
| LastCountDate | datetime | YES |  |
| LastCountTagNum | nvarchar(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemLocLot

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| LotNum | nvarchar(16) | NO |  |
| LotStatus | tinyint(3) | YES |  |
| InitialDate | datetime | YES |  |
| ExpDate | datetime | YES |  |
| VendID | nvarchar(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemLocRT

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| RTItemId | int(10) | NO |  |
| RTItemName | nvarchar(255) | YES |  |
| QtyType | nvarchar(255) | YES |  |
| RTUnit | nvarchar(255) | YES |  |
| StrainId | int(10) | YES |  |
| StrainName | nvarchar(255) | YES |  |
| CategoryName | nvarchar(255) | YES |  |
| CategoryType | nvarchar(255) | YES |  |
| CbdPercent | decimal(28,10) | YES |  |
| CbdContent | decimal(28,10) | YES |  |
| ThcPercent | decimal(28,10) | YES |  |
| ThcContent | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemLocUomPrice

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| Uom | nvarchar(5) | NO |  |
| BrkId | nvarchar(10) | YES |  |
| PriceAvg | decimal(28,10) | YES |  |
| PriceMin | decimal(28,10) | YES |  |
| PriceList | decimal(28,10) | YES |  |
| PriceBase | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CurrencyID | nvarchar(6) | NO |  |

### tblInItemLocVend

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| VendId | nvarchar(10) | NO |  |
| VendName | nvarchar(30) | YES |  |
| VendItemId | nvarchar(24) | YES |  |
| LastPOUnitCost | decimal(28,10) | NO |  |
| LastPODate | datetime | YES |  |
| LastPOQty | decimal(28,10) | NO |  |
| LastPOConvFactor | decimal(28,10) | NO |  |
| LastPOOrderNum | nvarchar(25) | YES |  |
| LastPOUom | nvarchar(5) | YES |  |
| LeadTime | decimal(28,10) | NO |  |
| BrkId | nvarchar(10) | YES |  |
| CurrencyID | nvarchar(6) | YES |  |
| ExchRate | decimal(28,10) | NO |  |
| LandedCostID | nvarchar(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemLot

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LotNum | nvarchar(16) | NO |  |
| QcComplete | bit | YES |  |
| RetestDate | datetime | YES |  |
| MFGDate | datetime | YES |  |
| VendorLotNum | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemLotPhysProperty

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LotNum | nvarchar(16) | NO |  |
| PropertyNumber | int(10) | NO |  |
| PropertyValue | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemPhysProperty

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| PropertyNumber | int(10) | NO |  |
| PropertyValue | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemPict

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PictId | nvarchar(10) | NO |  |
| PictType | tinyint(3) | NO |  |
| PictItem | varbinary(-1) | YES |  |
| ImageURL | nvarchar(255) | YES |  |
| Descr | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| SerNum | nvarchar(35) | NO |  |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| SerNumStatus | tinyint(3) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| PriceUnit | decimal(28,10) | YES |  |
| InitialDate | datetime | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| Source | tinyint(3) | NO |  |
| CostSell | decimal(28,10) | NO |  |
| CostAdjPosted | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CostUnitACV | decimal(28,10) | NO |  |
| CostSellACV | decimal(28,10) | NO |  |
| CostAdjPostedACV | decimal(28,10) | NO |  |
| Status | smallint(5) | YES |  |

### tblInItemUom

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| Uom | nvarchar(5) | NO |  |
| ConvFactor | decimal(28,10) | YES |  |
| PenaltyType | tinyint(3) | YES |  |
| PenaltyAmt | decimal(28,10) | YES |  |
| UPCcode | nvarchar(24) | YES |  |
| MinSaleQty | decimal(28,10) | YES |  |
| Weight | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemUomDflt

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| DfltType | smallint(5) | NO |  |
| Uom | nvarchar(5) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInLoc

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| LocId | nvarchar(10) | NO |  |
| Descr | nvarchar(35) | YES |  |
| Addr1 | nvarchar(30) | YES |  |
| Addr2 | nvarchar(60) | YES |  |
| City | nvarchar(30) | YES |  |
| Region | nvarchar(10) | YES |  |
| PostalCode | nvarchar(10) | YES |  |
| Country | nvarchar(6) | NO |  |
| Contact | nvarchar(25) | YES |  |
| zzIntlPreFix | nvarchar(6) | YES |  |
| Phone | nvarchar(15) | YES |  |
| Fax | nvarchar(15) | YES |  |
| CarrCostPct | decimal(28,10) | YES |  |
| OrderCostAmt | decimal(28,10) | YES |  |
| Email | nvarchar(255) | YES |  |
| Internet | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ValidAddress | bit | NO |  |

### tblInMatReqDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| LineNum | smallint(5) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| Descr | nvarchar(255) | YES |  |
| UomBase | nvarchar(5) | YES |  |
| UomSelling | nvarchar(5) | YES |  |
| ConvFactor | decimal(28,10) | YES |  |
| ItemType | tinyint(3) | YES |  |
| GLAcctNum | nvarchar(255) | YES |  |
| GLDescr | nvarchar(30) | YES |  |
| QtyReqstd | decimal(28,10) | YES |  |
| QtyFilled | decimal(28,10) | YES |  |
| QtyBkord | decimal(28,10) | YES |  |
| CostUnitStd | decimal(28,10) | YES |  |
| JOJobId | nvarchar(10) | YES |  |
| JOPhaseId | nvarchar(10) | YES |  |
| JOCostCode | nvarchar(3) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Status | nvarchar(15) | YES |  |
| CustId | nvarchar(10) | YES |  |
| ProjId | nvarchar(10) | YES |  |
| PhaseId | nvarchar(10) | YES |  |
| ProjName | nvarchar(30) | YES |  |
| PhaseName | nvarchar(30) | YES |  |
| TaskName | nvarchar(30) | YES |  |
| TaskId | nvarchar(10) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| LineSeq | int(10) | YES |  |
| ts | timestamp | YES |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblInMatReqHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| ReqType | smallint(5) | YES |  |
| ReqNum | nvarchar(10) | YES |  |
| DatePlaced | datetime | YES |  |
| DateShipped | datetime | YES |  |
| DateNeeded | datetime | YES |  |
| SumYear | smallint(5) | YES |  |
| SumPeriod | smallint(5) | YES |  |
| GLPeriod | smallint(5) | YES |  |
| LocID | nvarchar(10) | YES |  |
| ShipToId | nvarchar(10) | YES |  |
| ShipVia | nvarchar(50) | YES |  |
| ReqstdBy | nvarchar(25) | YES |  |
| ReqTotal | decimal(28,10) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInMatReqLot

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| LineNum | smallint(5) | NO |  |
| SeqNum | int(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtyFilled | decimal(28,10) | YES |  |
| QtyBkord | decimal(28,10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblInMatReqSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| LineNum | smallint(5) | NO |  |
| SeqNum | int(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CostUnitACV | decimal(28,10) | NO |  |
| HistorySerID | bigint(19) | YES |  |

### tblInMotherPlantRT

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| HistSeqNum | bigint(19) | NO |  |
| MotherPlantID | nvarchar(35) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInPhysCount

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| BatchId | nvarchar(6) | YES |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| BinNum | nvarchar(10) | YES |  |
| ExtLocBId | nvarchar(10) | YES |  |
| DfltBinNum | nvarchar(10) | YES |  |
| ProductLine | nvarchar(12) | YES |  |
| UsrFld1 | nvarchar(12) | YES |  |
| UsrFld2 | nvarchar(12) | YES |  |
| QtyFrozen | decimal(28,10) | YES |  |
| QtyCounted | decimal(28,10) | YES |  |
| CountedUom | nvarchar(5) | YES |  |
| CountedUomConvFactor | decimal(28,10) | YES |  |
| TagNum | int(10) | YES |  |
| VerifyYn | bit | YES |  |
| CostFrozen | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| TotalQtyFrozen | decimal(28,10) | NO |  |
| TotalQtyCounted | decimal(28,10) | NO |  |

### tblInPhysCountBatch

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| BatchId | nvarchar(6) | NO |  |
| Descr | nvarchar(35) | YES |  |
| LocIdFrom | nvarchar(10) | YES |  |
| LocIdThru | nvarchar(10) | YES |  |
| BinNumFrom | nvarchar(10) | YES |  |
| BinNumThru | nvarchar(10) | YES |  |
| ItemIdFrom | nvarchar(24) | YES |  |
| ItemIdThru | nvarchar(24) | YES |  |
| ProductLineFrom | nvarchar(12) | YES |  |
| ProductLineThru | nvarchar(12) | YES |  |
| UsrFld1From | nvarchar(12) | YES |  |
| UsrFld1Thru | nvarchar(12) | YES |  |
| UsrFld2From | nvarchar(12) | YES |  |
| UsrFld2Thru | nvarchar(12) | YES |  |
| UseTagNumbersYN | bit | YES |  |
| ZeroQtyTagsYN | bit | YES |  |
| DisplayFrozenQtyYN | bit | YES |  |
| DfltCountedQtyYN | bit | YES |  |
| EnterExceptionOnlyYN | bit | YES |  |
| EnteredCountYN | bit | YES |  |
| PrintVarReportYN | bit | YES |  |
| PrintWorksheetYN | bit | YES |  |
| PrintTagsYN | bit | YES |  |
| FreezeDateTime | datetime | YES |  |
| CountDate | datetime | YES |  |
| SumYear | smallint(5) | YES |  |
| SumPeriod | smallint(5) | YES |  |
| GLPeriod | smallint(5) | YES |  |
| LockedYn | int(10) | YES |  |
| zzEndingSequenceNumber | decimal(28,10) | YES |  |
| PreparedYn | bit | NO |  |
| RptUom | tinyint(3) | YES |  |
| ABCClassFrom | nvarchar(10) | YES |  |
| ABCClassThru | nvarchar(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInPhysCountDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| DtlSeqNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| SerNum | nvarchar(35) | YES |  |
| ExtLocAId | nvarchar(10) | YES |  |
| ExtLocBId | nvarchar(10) | YES |  |
| QtyFrozen | decimal(28,10) | YES |  |
| QtyCounted | decimal(28,10) | YES |  |
| CountedUom | nvarchar(5) | NO |  |
| CostFrozen | decimal(28,10) | YES |  |
| TagNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QtyStatus | smallint(5) | YES |  |

### tblInPhysProperty

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PropertyNumber | int(10) | NO |  |
| PropertyDescription | nvarchar(255) | NO |  |
| GroupId | nvarchar(25) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInPhysPropertyGroup

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| GroupId | nvarchar(25) | NO |  |
| SeqNum | int(10) | NO |  |
| Description | nvarchar(255) | YES | Item or line description |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInPriceBreakHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PriceBrkId | nvarchar(10) | NO |  |
| Description | nvarchar(35) | YES | Item or line description |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInPriceBreaks

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| BrkId | nvarchar(10) | YES |  |
| BrkQty | decimal(28,10) | YES |  |
| BrkAdj | decimal(28,10) | YES |  |
| BrkAdjType | tinyint(3) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInProductLine

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ProductLine | nvarchar(12) | NO |  |
| Descr | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInQty

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| ItemId | nchar(24) | NO | Product/item identifier |
| LocId | nchar(10) | NO |  |
| LotNum | nchar(16) | YES |  |
| TransType | tinyint(3) | NO |  |
| Qty | decimal(28,10) | NO |  |
| LinkID | nchar(2) | NO |  |
| LinkIDSub | nchar(8) | NO |  |
| LinkIDSubLine | nchar(8) | YES |  |
| ID | bigint(19) | NO |  |

### tblInQty_Ext

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ExtSeqNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nchar(24) | NO | Product/item identifier |
| LocId | nchar(10) | NO |  |
| LotNum | nchar(16) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| TransType | tinyint(3) | NO |  |
| Qty | decimal(28,10) | NO |  |
| ID | bigint(19) | NO |  |

### tblInQtyBreak

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| BreakType | tinyint(3) | NO |  |
| Name | nvarchar(30) | NO |  |
| Description | nvarchar(255) | YES | Item or line description |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInQtyBreakDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| QtyBreakID | bigint(19) | NO |  |
| BreakQty | decimal(28,10) | NO |  |
| AdjustType | tinyint(3) | NO |  |
| AdjustAmount | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInQtyOnHand

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| EntryDate | datetime | NO |  |
| EntryID | int(10) | NO |  |
| ItemId | nchar(24) | NO | Product/item identifier |
| LocId | nchar(10) | NO |  |
| LotNum | nchar(16) | YES |  |
| Source | tinyint(3) | NO |  |
| Qty | decimal(28,10) | NO |  |
| Cost | decimal(28,10) | NO | Cost of goods sold for this line |
| InvoicedQty | decimal(28,10) | NO |  |
| RcptLink | int(10) | YES |  |
| RemoveQty | decimal(28,10) | NO |  |
| LinkID | nchar(8) | NO |  |
| LinkIDSub | nchar(8) | NO |  |
| LinkIDSubLine | int(10) | YES |  |
| PostedYn | bit | NO |  |
| DeletedYn | bit | NO |  |
| CostACV | decimal(28,10) | NO |  |
| ID | bigint(19) | NO |  |

### tblInQtyOnHand_Ext

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ExtSeqNum | int(10) | NO |  |
| ItemId | nchar(24) | NO | Product/item identifier |
| LocId | nchar(10) | NO |  |
| LotNum | nchar(16) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| Qty | decimal(28,10) | NO |  |
| Status | smallint(5) | YES |  |
| ID | bigint(19) | NO |  |

### tblInQtyOnHand_Ext_Temp

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| ExtSeqNum | int(10) | NO |  |
| ItemId | nchar(24) | NO | Product/item identifier |
| LocId | nchar(10) | NO |  |
| LotNum | nchar(16) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| Qty | decimal(28,10) | NO |  |
| Status | smallint(5) | YES |  |

### tblInQtyOnHand_Offset

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| GrpID | int(10) | YES |  |
| EntryDate | datetime | NO |  |
| Source | tinyint(3) | NO |  |
| Qty | decimal(28,10) | NO |  |
| Cost | decimal(28,10) | NO | Cost of goods sold for this line |
| OnHandLink | int(10) | NO |  |
| LinkID | nchar(8) | NO |  |
| LinkIDSub | nchar(8) | NO |  |
| LinkIDSubLine | int(10) | YES |  |
| CostActual | decimal(28,10) | NO |  |
| CostAdj | decimal(28,10) | NO |  |
| CostAdjPosted | decimal(28,10) | NO |  |
| PostedYn | bit | NO |  |
| DeletedYn | bit | NO |  |
| CostACV | decimal(28,10) | NO |  |
| CostAdjPostedACV | decimal(28,10) | NO |  |
| ID | bigint(19) | NO |  |
| ItemID | nvarchar(24) | YES |  |
| LocID | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |

### tblInQtyOnHand_Offset_Temp

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| SeqNum | int(10) | NO |  |
| GrpID | int(10) | YES |  |
| EntryDate | datetime | NO |  |
| Source | tinyint(3) | NO |  |
| Qty | decimal(28,10) | NO |  |
| Cost | decimal(28,10) | NO | Cost of goods sold for this line |
| OnHandLink | int(10) | NO |  |
| LinkID | nchar(8) | NO |  |
| LinkIDSub | nchar(8) | NO |  |
| LinkIDSubLine | int(10) | YES |  |
| CostActual | decimal(28,10) | NO |  |
| CostAdj | decimal(28,10) | NO |  |
| CostAdjPosted | decimal(28,10) | NO |  |
| PostedYn | bit | NO |  |
| DeletedYn | bit | NO |  |
| CostACV | decimal(28,10) | NO |  |
| CostAdjPostedACV | decimal(28,10) | NO |  |

### tblInQtyOnHand_Temp

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| SeqNum | int(10) | NO |  |
| EntryDate | datetime | NO |  |
| EntryID | int(10) | NO |  |
| ItemId | nchar(24) | NO | Product/item identifier |
| LocId | nchar(10) | NO |  |
| LotNum | nchar(16) | YES |  |
| Source | tinyint(3) | NO |  |
| Qty | decimal(28,10) | NO |  |
| Cost | decimal(28,10) | NO | Cost of goods sold for this line |
| InvoicedQty | decimal(28,10) | NO |  |
| RcptLink | int(10) | YES |  |
| RemoveQty | decimal(28,10) | NO |  |
| LinkID | nchar(8) | NO |  |
| LinkIDSub | nchar(8) | NO |  |
| LinkIDSubLine | int(10) | YES |  |
| PostedYn | bit | NO |  |
| DeletedYn | bit | NO |  |
| CostACV | decimal(28,10) | NO |  |

### tblInQuotePrice

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ProductLine | nvarchar(12) | NO |  |
| PriceLevel | int(10) | NO |  |
| PricePercentage | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInReasonCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ReasonCode | nvarchar(15) | NO |  |
| Descr | nvarchar(60) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInRegGroupDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | int(10) | NO |  |
| CodeId | nvarchar(10) | NO |  |
| RegionCode | nvarchar(10) | NO |  |
| RegionDescr | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInRegGroupHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| CodeId | nvarchar(10) | NO |  |
| Descr | nvarchar(35) | YES |  |
| Status | tinyint(3) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInSalesCat

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SalesCat | nchar(2) | NO |  |
| Descr | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInShipTo

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ShipToId | nvarchar(10) | NO |  |
| ShipToName | nvarchar(30) | YES |  |
| ShipToAddr1 | nvarchar(30) | YES |  |
| ShipToAddr2 | nvarchar(60) | YES |  |
| Email | nvarchar(255) | YES |  |
| Internet | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInStandardCostAdjust

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| UnitCost | decimal(28,10) | NO |  |
| EntryDate | datetime | NO |  |
| TransDate | datetime | NO |  |
| GLAccount | nvarchar(255) | YES |  |
| FiscalPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInTrans

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| TransType | tinyint(3) | YES |  |
| BatchId | nvarchar(6) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| TransDate | datetime | YES |  |
| Qty | decimal(28,10) | YES |  |
| Uom | nvarchar(5) | YES |  |
| ConvFactor | decimal(28,10) | YES |  |
| CustLevelId | nvarchar(10) | YES |  |
| PriceId | nvarchar(10) | YES |  |
| SumYear | smallint(5) | YES |  |
| SumPeriod | smallint(5) | YES |  |
| GLPeriod | smallint(5) | YES |  |
| PriceUnit | decimal(28,10) | YES |  |
| CostUnitTrans | decimal(28,10) | YES |  |
| CostUnitStd | decimal(28,10) | YES |  |
| CostUnitXfer | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| GLAcctOffset | nvarchar(255) | YES |  |
| PromoId | nvarchar(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblInTransLot

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtyFilled | decimal(28,10) | YES |  |
| QtyBkord | decimal(28,10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblInTransSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| PriceUnit | decimal(28,10) | YES |  |
| PriceUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CostUnitACV | decimal(28,10) | NO |  |
| HistorySerID | bigint(19) | YES |  |

### tblInUom

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | int(10) | NO |  |
| Uom | nvarchar(5) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInVendorItem

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| ItemID | nvarchar(24) | NO |  |
| VendorID | nvarchar(10) | NO |  |
| Status | tinyint(3) | NO |  |
| DefaultQtyStatus | smallint(5) | YES |  |
| PartNumber | nvarchar(255) | YES |  |
| LeadTime | decimal(28,10) | NO |  |
| Discount | decimal(28,10) | NO |  |
| Rating | nvarchar(255) | YES |  |
| ReviewDate | datetime | YES |  |
| DefaultUom | nvarchar(5) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInVendorItemUomCost

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| VendorItemID | bigint(19) | NO |  |
| Uom | nvarchar(5) | NO |  |
| MinOrderQty | decimal(28,10) | NO |  |
| OrderIncrement | decimal(28,10) | NO |  |
| BaseCost | decimal(28,10) | NO |  |
| CostBreakStartDate | datetime | YES |  |
| CostBreakEndDate | datetime | YES |  |
| CostBreakID | bigint(19) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInXferLot

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| HistSeqNumTo | int(10) | YES |  |
| TransId | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNumFrom | nvarchar(16) | YES |  |
| LotNumTo | nvarchar(16) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtyFilled | decimal(28,10) | YES |  |
| QtyBkord | decimal(28,10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostXfer | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNumFrom | int(10) | YES |  |
| QtySeqNumTo | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QuantityIDFrom | bigint(19) | YES |  |
| HistoryIDFrom | bigint(19) | YES |  |
| QuantityIDTo | bigint(19) | YES |  |
| HistoryIDTo | bigint(19) | YES |  |

### tblInXfers

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| BatchId | nvarchar(6) | NO |  |
| ItemIdFrom | nvarchar(24) | YES |  |
| ItemIdTo | nvarchar(24) | YES |  |
| LocIdFrom | nvarchar(10) | YES |  |
| LocIdTo | nvarchar(10) | YES |  |
| XferDate | datetime | YES |  |
| SumYear | smallint(5) | YES |  |
| SumPeriod | smallint(5) | YES |  |
| GLPeriod | smallint(5) | YES |  |
| Qty | decimal(28,10) | YES |  |
| HistSeqNumFrom | int(10) | YES |  |
| HistSeqNumTo | int(10) | YES |  |
| Uom | nvarchar(5) | YES |  |
| ConvFactor | decimal(28,10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostUnitXfer | decimal(28,10) | YES |  |
| GLAcctCodeFrom | nvarchar(2) | YES |  |
| GLAcctCodeTo | nvarchar(2) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| zzCostUnitStd | decimal(28,10) | YES |  |
| BaseQtyBefore | decimal(28,10) | YES |  |
| BaseQtyAfter | decimal(28,10) | YES |  |
| QtySeqNumFrom | int(10) | YES |  |
| QtySeqNumTo | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QuantityIDFrom | bigint(19) | YES |  |
| HistoryIDFrom | bigint(19) | YES |  |
| QuantityIDTo | bigint(19) | YES |  |
| HistoryIDTo | bigint(19) | YES |  |

### tblInXferSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| HistSeqNumTo | int(10) | YES |  |
| TransId | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNumFrom | nvarchar(16) | YES |  |
| LotNumTo | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| ExtLocAFrom | int(10) | YES |  |
| ExtLocBFrom | int(10) | YES |  |
| ExtLocATo | int(10) | YES |  |
| ExtLocBTo | int(10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostXfer | decimal(28,10) | YES |  |
| PriceUnit | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNumFrom | int(10) | YES |  |
| QtySeqNumTo | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CostUnitACV | decimal(28,10) | NO |  |
| HistorySerIDFrom | bigint(19) | YES |  |
| HistorySerIDTo | bigint(19) | YES |  |

### tblMpGLTrans

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| EntryNum | int(10) | NO |  |
| EntryDate | datetime | YES |  |
| TransDate | datetime | NO |  |
| OrderNo | nvarchar(8) | NO |  |
| ReleaseNo | int(10) | NO |  |
| ReqId | int(10) | NO |  |
| SeqNo | int(10) | NO |  |
| TransId | int(10) | NO |  |
| Source | nvarchar(2) | NO |  |
| GLAccountDebit | nvarchar(255) | YES |  |
| GLAccountCredit | nvarchar(255) | YES |  |
| Amount | decimal(28,10) | NO |  |
| PostedYN | bit | NO |  |
| GlPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpHistoryMatlDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | int(10) | NO |  |
| SeqNo | int(10) | NO |  |
| TransDate | datetime | YES |  |
| ComponentId | nvarchar(24) | YES |  |
| LocId | nvarchar(10) | YES |  |
| Qty | decimal(28,10) | NO |  |
| UOM | nvarchar(5) | YES |  |
| UOMBase | nvarchar(5) | YES |  |
| ConvFactor | decimal(28,10) | NO |  |
| ActualScrap | decimal(28,10) | NO |  |
| UnitCost | decimal(28,10) | NO |  |
| VarianceCode | nvarchar(10) | YES |  |
| AssembledYn | int(10) | NO |  |
| SubAssemblyTranType | smallint(5) | NO |  |
| GlPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| HistSeqNum | int(10) | NO |  |
| QtySeqNum | int(10) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblMpHistoryMatlDtlExt

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | int(10) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| ExtLocAID | nvarchar(10) | YES |  |
| ExtLocBID | nvarchar(10) | YES |  |
| QtyFilled | decimal(28,10) | NO |  |
| CostUnit | decimal(28,10) | NO |  |
| CostUnitFgn | decimal(28,10) | NO |  |
| HistSeqNum | int(10) | YES |  |
| HistSeqNumExt | int(10) | YES |  |
| QtySeqNum | int(10) | YES |  |
| QtySeqNumExt | int(10) | YES |  |
| Cmnt | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QtyStatus | smallint(5) | YES |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |

### tblMpHistoryMatlSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | int(10) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | NO |  |
| ExtLocAID | nvarchar(10) | YES |  |
| ExtLocBID | nvarchar(10) | YES |  |
| CostUnit | decimal(28,10) | NO |  |
| CostUnitFgn | decimal(28,10) | NO |  |
| PriceUnit | decimal(28,10) | NO |  |
| PriceUnitFgn | decimal(28,10) | NO |  |
| HistSeqNum | int(10) | NO |  |
| Cmnt | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QtyStatus | smallint(5) | YES |  |
| HistorySerID | bigint(19) | YES |  |

### tblMpHistoryMatlSum

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | int(10) | NO |  |
| ComponentId | nvarchar(24) | YES |  |
| LocId | nvarchar(10) | YES |  |
| ComponentType | tinyint(3) | NO |  |
| LeadTime | int(10) | NO |  |
| RequiredDate | datetime | YES |  |
| EstQtyRequired | decimal(28,10) | NO |  |
| EstScrap | decimal(28,10) | NO |  |
| UOM | nvarchar(5) | YES |  |
| UOMBase | nvarchar(5) | YES |  |
| ConvFactor | decimal(28,10) | NO |  |
| CostGroupId | nvarchar(6) | YES |  |
| UnitCost | decimal(28,10) | NO |  |
| Status | tinyint(3) | NO |  |
| QtySeqNum | int(10) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QuantityID | bigint(19) | YES |  |

### tblMpHistoryOrderReleases

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| ReleaseId | int(10) | NO |  |
| OrderNo | nvarchar(8) | NO |  |
| ReleaseNo | int(10) | NO |  |
| AssemblyId | nvarchar(24) | NO |  |
| RevisionNo | nvarchar(3) | NO |  |
| LocId | nvarchar(10) | NO |  |
| Planner | nvarchar(20) | YES |  |
| Routing | tinyint(3) | NO |  |
| Status | tinyint(3) | NO |  |
| EstStartDate | datetime | YES |  |
| EstCompletionDate | datetime | YES |  |
| CustId | nvarchar(10) | YES |  |
| SalesOrder | nvarchar(8) | YES |  |
| PurchaseOrder | nvarchar(25) | YES |  |
| Priority | int(10) | NO |  |
| UOM | nvarchar(5) | NO |  |
| Qty | decimal(28,10) | NO |  |
| OrderSource | int(10) | NO |  |
| OrderCode | nvarchar(256) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpHistoryRequirements

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | int(10) | NO |  |
| ReleaseId | int(10) | NO |  |
| ReqId | int(10) | NO |  |
| ParentId | int(10) | YES |  |
| IndLevel | int(10) | NO |  |
| Step | int(10) | YES |  |
| Description | nvarchar(255) | YES | Item or line description |
| Type | tinyint(3) | NO |  |
| BLT | int(10) | NO |  |
| QTY | decimal(28,10) | NO |  |
| ReqSeq | int(10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| EstProcessTime | bigint(19) | NO |  |
| EstStartDate | datetime | YES |  |
| EstCompletionDate | datetime | YES |  |

### tblMpHistorySubContractDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | int(10) | NO |  |
| SeqNo | int(10) | NO |  |
| TransDate | datetime | YES |  |
| QtySent | decimal(28,10) | NO |  |
| QtyReceived | decimal(28,10) | NO |  |
| QtyScrapped | decimal(28,10) | NO |  |
| UnitCost | decimal(28,10) | NO |  |
| VendorId | nvarchar(10) | YES | Vendor identifier (FK to vendor table) |
| VendorDocNo | nvarchar(30) | YES |  |
| VarianceCode | nvarchar(10) | YES |  |
| GlPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpHistorySubContractSum

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | int(10) | NO |  |
| Description | nvarchar(255) | YES | Item or line description |
| LeadTime | int(10) | NO |  |
| RequiredDate | datetime | YES |  |
| OperationId | nvarchar(10) | YES |  |
| EstQtyRequired | decimal(28,10) | NO |  |
| EstPerPieceCost | decimal(28,10) | NO |  |
| CostGroupId | nvarchar(6) | YES |  |
| DefaultVendorId | nvarchar(10) | YES |  |
| Status | tinyint(3) | NO |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpHistoryTimeDtl
_Manufacturing production time/labor details_

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | int(10) | NO |  |
| SeqNo | int(10) | NO |  |
| TransDate | datetime | YES |  |
| MachineSetup | decimal(28,10) | NO |  |
| MachineSetupIn | smallint(5) | NO |  |
| MachineRun | decimal(28,10) | NO |  |
| MachineRunIn | smallint(5) | NO |  |
| LaborSetup | decimal(28,10) | NO |  |
| LaborSetupIn | smallint(5) | NO |  |
| Labor | decimal(28,10) | NO |  |
| LaborIn | smallint(5) | NO |  |
| EmployeeId | nvarchar(11) | YES |  |
| EmployeePayRate | decimal(28,10) | NO |  |
| QtyProduced | decimal(28,10) | NO |  |
| QtyScrapped | decimal(28,10) | NO |  |
| VarianceCode | nvarchar(10) | YES |  |
| BeginTime | datetime | YES |  |
| EndTime | datetime | YES |  |
| Hours | int(10) | YES |  |
| Mins | int(10) | YES |  |
| PostedPayrollYn | bit | NO |  |
| GlPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpHistoryTimeSum

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | int(10) | NO |  |
| LeadTime | int(10) | NO |  |
| RequiredDate | datetime | YES |  |
| ScheduleId | nvarchar(10) | YES |  |
| OperationId | nvarchar(10) | YES |  |
| OperSupervisor | nvarchar(20) | YES |  |
| WorkCenterId | nvarchar(10) | YES |  |
| LaborSetupTypeId | nvarchar(10) | YES |  |
| LaborTypeId | nvarchar(10) | YES |  |
| LaborSetupEst | int(10) | NO |  |
| LaborEst | int(10) | NO |  |
| MachineGroupId | nvarchar(10) | YES |  |
| LaborPctOvhd | decimal(28,10) | NO |  |
| FlatAmtOvhd | decimal(28,10) | NO |  |
| PerPieceOvhd | decimal(28,10) | NO |  |
| MachPctOvhd | decimal(28,10) | NO |  |
| HourlyCostFactorMach | decimal(28,10) | NO |  |
| PerPieceCostLbr | decimal(28,10) | NO |  |
| HourlyRateLbr | decimal(28,10) | NO |  |
| MachineSetupEst | int(10) | NO |  |
| MachineRunEst | int(10) | NO |  |
| QtyProducedEst | decimal(28,10) | NO |  |
| QtyScrappedEst | decimal(28,10) | NO |  |
| QueueTimeEst | int(10) | NO |  |
| WaitTimeEst | int(10) | NO |  |
| MoveTimeEst | int(10) | NO |  |
| OverlapYn | bit | NO |  |
| WorkCenterCostGroupId | nvarchar(6) | YES |  |
| MachineCostGroupId | nvarchar(6) | YES |  |
| LaborCostGroupId | nvarchar(6) | YES |  |
| LaborSetupCostGroupId | nvarchar(6) | YES |  |
| Status | tinyint(3) | NO |  |
| WSeqNo | int(10) | NO |  |
| MSeqNo | int(10) | NO |  |
| LSeqNo | int(10) | NO |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| HourlyRateLbrSetup | decimal(28,10) | NO |  |
| OperatorCount | tinyint(3) | NO |  |

### tblMpMatlDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| SeqNo | int(10) | NO |  |
| TransDate | datetime | YES |  |
| ComponentId | nvarchar(24) | YES |  |
| LocId | nvarchar(10) | YES |  |
| Qty | decimal(28,10) | NO |  |
| UOM | nvarchar(5) | YES |  |
| ActualScrap | decimal(28,10) | NO |  |
| UnitCost | decimal(28,10) | NO |  |
| VarianceCode | nvarchar(10) | YES |  |
| AssembledYn | int(10) | NO |  |
| SubAssemblyTranType | smallint(5) | NO |  |
| GlPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| HistSeqNum | int(10) | NO |  |
| QtySeqNum | int(10) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| PostedYn | bit | NO |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblMpMatlDtlBatch

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNo | int(10) | NO |  |
| PlantId | nvarchar(35) | NO |  |
| Weight | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpMatlDtlExt

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| QtyFilled | decimal(28,10) | NO |  |
| CostUnit | decimal(28,10) | NO |  |
| HistSeqNum | int(10) | YES |  |
| HistSeqNumExt | int(10) | YES |  |
| QtySeqNum | int(10) | YES |  |
| QtySeqNumExt | int(10) | YES |  |
| Cmnt | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QtyStatus | smallint(5) | YES |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |

### tblMpMatlDtlExtWaste

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| Type | text(2147483647) | NO |  |
| QtyFilled | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Completed | bit | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpMatlSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | NO |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| CostUnit | decimal(28,10) | NO |  |
| CostUnitFgn | decimal(28,10) | NO |  |
| CostUnitACV | decimal(28,10) | NO |  |
| PriceUnit | decimal(28,10) | NO |  |
| PriceUnitFgn | decimal(28,10) | NO |  |
| HistSeqNum | int(10) | NO |  |
| Cmnt | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QtyStatus | smallint(5) | YES |  |
| HistorySerID | bigint(19) | YES |  |

### tblMpMatlSum

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| ComponentId | nvarchar(24) | YES |  |
| LocId | nvarchar(10) | YES |  |
| ComponentType | tinyint(3) | NO |  |
| LeadTime | int(10) | NO |  |
| RequiredDate | datetime | YES |  |
| EstQtyRequired | decimal(28,10) | NO |  |
| EstScrap | decimal(28,10) | NO |  |
| UOM | nvarchar(5) | YES |  |
| CostGroupId | nvarchar(6) | YES |  |
| UnitCost | decimal(28,10) | NO |  |
| Status | tinyint(3) | NO |  |
| QtySeqNum | int(10) | YES |  |
| LinkSeqNum | int(10) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QuantityID | bigint(19) | YES |  |

### tblMpMatlSumExt

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| QtyRequired | decimal(28,10) | NO |  |
| QtyFilled | decimal(28,10) | NO |  |
| QtySeqNumExt | int(10) | YES |  |
| Cmnt | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QuantityExtID | bigint(19) | YES |  |

### tblMpMatlWaste

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| WasteType | int(10) | NO |  |
| Source | nvarchar(250) | NO |  |
| LocId | nvarchar(10) | YES |  |
| TransDate | datetime | YES |  |
| QtyFilled | decimal(28,10) | YES |  |
| UOM | nvarchar(5) | YES |  |
| HistSeqNum | bigint(19) | YES |  |
| TransId | int(10) | YES |  |
| EntryNum | int(10) | YES |  |
| ComponentId | nvarchar(24) | YES |  |
| WasteMethod | nvarchar(250) | YES |  |
| WasteReason | nvarchar(250) | YES |  |
| MaterialMixed | nvarchar(255) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CompleteYN | bit | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpOrder

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| OrderNo | nvarchar(8) | NO |  |
| AssemblyId | nvarchar(24) | NO |  |
| RevisionNo | nvarchar(3) | NO |  |
| LocId | nvarchar(10) | NO |  |
| Planner | nvarchar(20) | YES |  |
| GLAcctWIP | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpOrderReleases

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| OrderNo | nvarchar(8) | NO |  |
| ReleaseNo | int(10) | NO |  |
| Routing | tinyint(3) | NO |  |
| Status | tinyint(3) | NO |  |
| EstStartDate | datetime | YES |  |
| EstCompletionDate | datetime | YES |  |
| CustId | nvarchar(10) | YES |  |
| SalesOrder | nvarchar(8) | YES |  |
| PurchaseOrder | nvarchar(25) | YES |  |
| Priority | int(10) | NO |  |
| UOM | nvarchar(5) | NO |  |
| Qty | decimal(28,10) | NO |  |
| OrderSource | int(10) | NO |  |
| OrderCode | nvarchar(256) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpReleaseCropDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | int(10) | NO |  |
| ReleaseCropId | int(10) | NO |  |
| Description | nvarchar(255) | NO | Item or line description |
| OperationId | nvarchar(10) | NO |  |
| NumberOfDays | int(10) | NO |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpReleaseCropHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ReleaseId | int(10) | NO |  |
| AssemblyId | nvarchar(24) | NO |  |
| RevisionNo | nvarchar(3) | NO |  |
| ParentItemId | nvarchar(24) | YES |  |
| CloneComponent | nvarchar(24) | YES |  |
| ReqStartDate | datetime | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpRequirements

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| ReleaseId | int(10) | NO |  |
| ReqId | int(10) | NO |  |
| ParentId | int(10) | YES |  |
| IndLevel | int(10) | NO |  |
| Step | int(10) | YES |  |
| Description | nvarchar(255) | YES | Item or line description |
| Type | tinyint(3) | NO |  |
| BLT | int(10) | NO |  |
| QTY | decimal(28,10) | NO |  |
| ReqSeq | int(10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| EstProcessTime | bigint(19) | NO |  |
| EstStartDate | datetime | YES |  |
| EstCompletionDate | datetime | YES |  |

### tblMpSubContractDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| SeqNo | int(10) | NO |  |
| TransDate | datetime | YES |  |
| QtySent | decimal(28,10) | NO |  |
| QtyReceived | decimal(28,10) | NO |  |
| QtyScrapped | decimal(28,10) | NO |  |
| UnitCost | decimal(28,10) | NO |  |
| VendorId | nvarchar(10) | YES | Vendor identifier (FK to vendor table) |
| VendorDocNo | nvarchar(30) | YES |  |
| VarianceCode | nvarchar(10) | YES |  |
| GlPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| PostedYn | bit | NO |  |

### tblMpSubContractSum

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| Description | nvarchar(255) | YES | Item or line description |
| LeadTime | int(10) | NO |  |
| RequiredDate | datetime | YES |  |
| OperationId | nvarchar(10) | YES |  |
| EstQtyRequired | decimal(28,10) | NO |  |
| EstPerPieceCost | decimal(28,10) | NO |  |
| CostGroupId | nvarchar(6) | YES |  |
| DefaultVendorId | nvarchar(10) | YES |  |
| Status | tinyint(3) | NO |  |
| Notes | nvarchar(-1) | YES |  |
| LinkSeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpTimeDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| SeqNo | int(10) | NO |  |
| TransDate | datetime | YES |  |
| MachineSetup | decimal(28,10) | NO |  |
| MachineSetupIn | smallint(5) | NO |  |
| MachineRun | decimal(28,10) | NO |  |
| MachineRunIn | smallint(5) | NO |  |
| LaborSetup | decimal(28,10) | NO |  |
| LaborSetupIn | smallint(5) | NO |  |
| Labor | decimal(28,10) | NO |  |
| LaborIn | smallint(5) | NO |  |
| EmployeeId | nvarchar(11) | YES |  |
| EmployeePayRate | decimal(28,10) | NO |  |
| QtyProduced | decimal(28,10) | NO |  |
| QtyScrapped | decimal(28,10) | NO |  |
| VarianceCode | nvarchar(10) | YES |  |
| BeginTime | datetime | YES |  |
| EndTime | datetime | YES |  |
| Hours | int(10) | YES |  |
| Mins | int(10) | YES |  |
| PostedPayrollYn | bit | NO |  |
| GlPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| PostedYn | bit | NO |  |

### tblMpTimeSum

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| LeadTime | int(10) | NO |  |
| RequiredDate | datetime | YES |  |
| ScheduleId | nvarchar(10) | YES |  |
| OperationId | nvarchar(10) | YES |  |
| OperSupervisor | nvarchar(20) | YES |  |
| WorkCenterId | nvarchar(10) | YES |  |
| LaborSetupTypeId | nvarchar(10) | YES |  |
| LaborTypeId | nvarchar(10) | YES |  |
| LaborSetupEst | int(10) | NO |  |
| LaborEst | int(10) | NO |  |
| MachineGroupId | nvarchar(10) | YES |  |
| LaborPctOvhd | decimal(28,10) | NO |  |
| FlatAmtOvhd | decimal(28,10) | NO |  |
| PerPieceOvhd | decimal(28,10) | NO |  |
| MachPctOvhd | decimal(28,10) | NO |  |
| HourlyCostFactorMach | decimal(28,10) | NO |  |
| PerPieceCostLbr | decimal(28,10) | NO |  |
| HourlyRateLbr | decimal(28,10) | NO |  |
| MachineSetupEst | int(10) | NO |  |
| MachineRunEst | int(10) | NO |  |
| QtyProducedEst | decimal(28,10) | NO |  |
| QtyScrappedEst | decimal(28,10) | NO |  |
| QueueTimeEst | int(10) | NO |  |
| WaitTimeEst | int(10) | NO |  |
| MoveTimeEst | int(10) | NO |  |
| OverlapYn | bit | NO |  |
| WorkCenterCostGroupId | nvarchar(6) | YES |  |
| MachineCostGroupId | nvarchar(6) | YES |  |
| LaborCostGroupId | nvarchar(6) | YES |  |
| LaborSetupCostGroupId | nvarchar(6) | YES |  |
| Status | tinyint(3) | NO |  |
| WSeqNo | int(10) | NO |  |
| MSeqNo | int(10) | NO |  |
| LSeqNo | int(10) | NO |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| HourlyRateLbrSetup | decimal(28,10) | NO |  |
| OperatorCount | tinyint(3) | NO |  |

### tblMpVarianceCodes

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| VarianceCode | nvarchar(10) | NO |  |
| Descr | nvarchar(255) | YES |  |
| ActiveYN | bit | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoCustLevel

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| CustLevel | nvarchar(10) | NO |  |
| Descr | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoHistDetailDSD

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| Uom | nvarchar(5) | YES |  |
| Status | tinyint(3) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtyShip | decimal(28,10) | YES |  |
| QtyPick | decimal(28,10) | YES |  |
| UnitPriceSell | decimal(28,10) | YES |  |
| UnitPriceSellFgn | decimal(28,10) | YES |  |
| TaxAmt | decimal(28,10) | YES |  |
| TaxAmtFgn | decimal(28,10) | YES |  |
| PackageType | nvarchar(15) | YES |  |
| QtySeqNum | int(10) | YES |  |
| DSDId | bigint(19) | YES |  |
| PickNotes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoHistDetailExtDSD

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtyShip | decimal(28,10) | YES |  |
| QtyAdj | decimal(28,10) | YES |  |
| SOTransId | nvarchar(8) | YES |  |
| Customer | nvarchar(255) | YES |  |
| Addr1 | nvarchar(30) | YES |  |
| Addr2 | nvarchar(30) | YES |  |
| City | nvarchar(30) | YES |  |
| Region | nvarchar(10) | YES |  |
| PostalCode | nvarchar(10) | YES |  |
| Country | nvarchar(6) | YES |  |
| LineType | smallint(5) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoHistDetailShipping

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| QtyShipped | decimal(28,10) | NO | Quantity shipped in units |
| PackageType | nvarchar(255) | YES |  |
| ShipMethod | nvarchar(6) | YES |  |
| TrackingNumber | nvarchar(255) | YES |  |
| VoidIndicator | bit | YES |  |
| EntryDate | datetime | NO |  |
| ShipDate | datetime | YES | Date order was shipped |
| NumberOfPackages | int(10) | YES |  |
| ActualWeight | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoHistHeaderDSD

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| RouteId | nvarchar(16) | YES |  |
| EstShipDate | datetime | YES |  |
| ActShipDate | datetime | YES |  |
| TransDate | datetime | YES |  |
| BatchIdTransIn | nvarchar(6) | YES |  |
| TruckId | nvarchar(35) | YES |  |
| DSDTransNo | nvarchar(16) | YES |  |
| DSDRouteId | nvarchar(16) | YES |  |
| DSDTruckId | nvarchar(35) | YES |  |
| UID | nvarchar(20) | YES |  |
| PostDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoHistOrderLinkDSD

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| SOTransID | nvarchar(8) | NO |  |
| SOEntryNum | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| QtyOrder | decimal(28,10) | YES |  |
| SoldToId | nvarchar(10) | YES |  |
| ReqShipDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoHistReturnedItem

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| PostRun | nvarchar(14) | NO |  |
| PostDate | datetime | YES |  |
| GlPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| Status | tinyint(3) | NO |  |
| ResCode | nvarchar(10) | YES |  |
| ResCodeDescr | nvarchar(35) | YES |  |
| RMANumber | nvarchar(15) | YES |  |
| CustId | nvarchar(10) | YES |  |
| TransId | nvarchar(8) | YES |  |
| EntryNum | int(10) | YES |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| ItemDescr | nvarchar(35) | YES |  |
| LocId | nvarchar(10) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocAId | nvarchar(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| ExtLocBId | nvarchar(10) | YES |  |
| EntryDate | datetime | YES |  |
| TransDate | datetime | YES |  |
| Units | nvarchar(5) | YES |  |
| QtyReturn | decimal(28,10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| UnitCost | decimal(28,10) | NO |  |
| CostExt | decimal(28,10) | NO |  |
| UnitPrice | decimal(28,10) | NO | Price per unit |
| PriceExt | decimal(28,10) | NO |  |
| GLAcctCOGS | nvarchar(255) | YES |  |
| GLAcctInv | nvarchar(255) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ReturnID | int(10) | NO |  |
| QtyStatus | smallint(5) | YES |  |

### tblSoItemLocPrice

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| CustLevel | nvarchar(10) | NO |  |
| Descr | nvarchar(35) | YES |  |
| PriceAdjBase | tinyint(3) | YES |  |
| PriceAdjType | tinyint(3) | YES |  |
| PriceAdjAmt | decimal(28,10) | YES |  |
| PriceAdjPromoYn | bit | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ID | bigint(19) | NO |  |

### tblSoItemLocPriceDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| HeaderID | bigint(19) | NO |  |
| Uom | nvarchar(5) | NO |  |
| BrkId | nvarchar(10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoPendingOrder

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| CustId | nvarchar(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| Description | nvarchar(255) | YES | Item or line description |
| LocId | nvarchar(10) | YES |  |
| Quantity | decimal(28,10) | NO |  |
| Uom | nvarchar(5) | YES |  |
| UnitPrice | decimal(28,10) | NO | Price per unit |
| AddnlDescr | nvarchar(-1) | YES |  |
| UserName | nvarchar(25) | NO |  |
| EntryDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoPriceContractCustomer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| HeaderId | bigint(19) | NO |  |
| CustId | nvarchar(10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoPriceContractDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | bigint(19) | NO |  |
| HeaderId | bigint(19) | NO |  |
| BreakAmount | decimal(28,10) | NO |  |
| BreakUOM | nvarchar(5) | YES |  |
| AdjustmentBase | tinyint(3) | NO |  |
| AdjustmentType | tinyint(3) | NO |  |
| AdjustmentAmount | decimal(28,10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoPriceContractHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | bigint(19) | NO |  |
| ContractPriceId | nvarchar(10) | NO |  |
| Description | nvarchar(35) | YES | Item or line description |
| PriceBreakType | smallint(5) | NO |  |
| StartDate | datetime | YES |  |
| EndDate | datetime | YES |  |
| CustomerFilter | nvarchar(-1) | YES |  |
| ItemFilter | nvarchar(-1) | YES |  |
| PerItemPricingYN | bit | YES |  |
| CustomerFilterSql | nvarchar(-1) | YES |  |
| ItemFilterSql | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoPriceContractItem

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| HeaderId | bigint(19) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoPricePromo

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PromoId | nvarchar(10) | NO |  |
| Descr | nvarchar(35) | YES |  |
| PriceIdFrom | nvarchar(10) | YES |  |
| PriceIdThru | nvarchar(10) | YES |  |
| CustLevelFrom | nvarchar(10) | YES |  |
| CustLevelThru | nvarchar(10) | YES |  |
| ProductLineFrom | nvarchar(12) | YES |  |
| ProductLineThru | nvarchar(12) | YES |  |
| ItemIdFrom | nvarchar(24) | YES |  |
| ItemIdThru | nvarchar(24) | YES |  |
| UomFrom | nvarchar(5) | YES |  |
| UomThru | nvarchar(5) | YES |  |
| LocIdFrom | nvarchar(10) | YES |  |
| LocIdThru | nvarchar(10) | YES |  |
| UsrFld1From | nvarchar(12) | YES |  |
| UsrFld1Thru | nvarchar(12) | YES |  |
| UsrFld2From | nvarchar(12) | YES |  |
| UsrFld2Thru | nvarchar(12) | YES |  |
| PriceAdjBase | tinyint(3) | NO |  |
| PriceAdjType | tinyint(3) | NO |  |
| PriceAdjAmt | decimal(28,10) | YES |  |
| DateStart | datetime | YES |  |
| DateEnd | datetime | YES |  |
| WebOnlyYn | bit | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoPriceStructDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PriceId | nvarchar(10) | NO |  |
| CustLevel | nvarchar(10) | NO |  |
| Descr | nvarchar(35) | YES |  |
| PriceAdjBase | tinyint(3) | YES |  |
| PriceAdjType | tinyint(3) | YES |  |
| PriceAdjAmt | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoPriceStructHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PriceId | nvarchar(10) | NO |  |
| Descr | nvarchar(35) | YES |  |
| DfltAdjBase | tinyint(3) | YES |  |
| DfltAdjType | tinyint(3) | YES |  |
| DfltAdjAmt | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoPromoItem

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PromoID | nvarchar(10) | NO |  |
| Description | nvarchar(35) | YES | Item or line description |
| StartDate | datetime | YES |  |
| EndDate | datetime | YES |  |
| SoldItemId | nvarchar(24) | NO |  |
| SoldQty | decimal(28,10) | YES |  |
| SoldUOM | nvarchar(5) | NO |  |
| PromoItemId | nvarchar(24) | NO |  |
| PromoQty | decimal(28,10) | YES |  |
| PromoUOM | nvarchar(5) | NO |  |
| GLAccount | nvarchar(255) | NO |  |
| CustomerFilter | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoReasonCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ResCode | nvarchar(10) | NO |  |
| Descr | nvarchar(35) | YES |  |
| ActiveYN | bit | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoRebateDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| RebateID | nvarchar(10) | NO |  |
| RebateQuantity | decimal(28,10) | NO |  |
| RebateUOM | nvarchar(5) | YES |  |
| BaseAmount | smallint(5) | NO |  |
| AmountType | smallint(5) | NO |  |
| RebateAmount | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoRebateHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| RebateID | nvarchar(10) | NO |  |
| Description | nvarchar(35) | NO | Item or line description |
| RebateType | smallint(5) | NO |  |
| StartDate | datetime | YES |  |
| EndDate | datetime | YES |  |
| CustomerFilter | nvarchar(-1) | YES |  |
| ItemFilter | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoRebateTrans

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| RebateID | nvarchar(10) | NO |  |
| InvcDate | datetime | NO |  |
| TransId | nvarchar(8) | NO |  |
| CustId | nvarchar(10) | NO |  |
| ShipToId | nvarchar(10) | YES |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| Quantity | decimal(28,10) | NO |  |
| RebateAmount | decimal(28,10) | NO |  |
| ExpDate | datetime | YES |  |
| Status | tinyint(3) | YES |  |
| PaymentNum | nvarchar(8) | YES |  |
| RebateAmtFgn | decimal(28,10) | YES |  |
| CurrencyID | nvarchar(6) | YES |  |
| ExchRate | decimal(28,10) | YES |  |

### tblSoReturnedItem

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| Status | tinyint(3) | YES |  |
| ResCode | nvarchar(10) | YES |  |
| RMANumber | nvarchar(15) | YES |  |
| CustID | nvarchar(10) | YES |  |
| TransId | nvarchar(8) | YES |  |
| EntryNum | int(10) | YES |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocAID | nvarchar(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| ExtLocBID | nvarchar(10) | YES |  |
| EntryDate | datetime | YES |  |
| TransDate | datetime | YES |  |
| Units | nvarchar(5) | YES |  |
| QtyReturn | decimal(28,10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| UnitCost | decimal(28,10) | YES |  |
| CostExt | decimal(28,10) | YES |  |
| UnitPrice | decimal(28,10) | YES | Price per unit |
| PriceExt | decimal(28,10) | YES |  |
| QtySeqNum | int(10) | NO |  |
| QtySeqNumExt | int(10) | NO |  |
| HistSeqNum | int(10) | NO |  |
| HistSeqNumSer | int(10) | NO |  |
| GLAcctCOGS | nvarchar(255) | YES |  |
| GLAcctInv | nvarchar(255) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QtyStatus | smallint(5) | YES |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |
| HistorySerID | bigint(19) | YES |  |

### tblSoSaleBlanket

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| BlanketRef | int(10) | NO |  |
| BatchId | nvarchar(6) | NO |  |
| BlanketId | nvarchar(8) | NO |  |
| BlanketType | smallint(5) | NO |  |
| BlanketStatus | smallint(5) | NO |  |
| ExpireDate | datetime | YES |  |
| CloseDate | datetime | YES |  |
| ContractDate | datetime | YES |  |
| ContractAmount | decimal(28,10) | NO |  |
| Freight | decimal(28,10) | NO |  |
| Misc | decimal(28,10) | NO |  |
| Subtotal | decimal(28,10) | NO |  |
| LocId | nvarchar(10) | YES |  |
| SoldToId | nvarchar(10) | YES |  |
| CustId | nvarchar(10) | YES |  |
| CurrencyId | nvarchar(6) | YES |  |
| CustLevel | nvarchar(10) | YES |  |
| TermsCode | nvarchar(6) | YES |  |
| DistCode | nvarchar(6) | YES |  |
| TaxableYN | bit | NO |  |
| TaxOnFreight | bit | NO |  |
| TaxClassFreight | tinyint(3) | NO |  |
| TaxClassMisc | tinyint(3) | NO |  |
| TaxGrpId | nvarchar(10) | YES |  |
| PODate | datetime | YES |  |
| CustPONum | nvarchar(25) | YES |  |
| ShipToId | nvarchar(10) | YES |  |
| ShipToName | nvarchar(30) | YES |  |
| ShipToAddr1 | nvarchar(30) | YES |  |
| ShipToAddr2 | nvarchar(60) | YES |  |
| ShipToCity | nvarchar(30) | YES | Shipping destination city |
| ShipToRegion | nvarchar(10) | YES |  |
| ShipToCountry | nvarchar(6) | YES |  |
| ShipToPostalCode | nvarchar(10) | YES |  |
| ShipToPhone | nvarchar(24) | YES |  |
| ShipVia | nvarchar(50) | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep1Pct | decimal(28,10) | NO |  |
| Rep1CommRate | decimal(28,10) | NO |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep2Pct | decimal(28,10) | NO |  |
| Rep2CommRate | decimal(28,10) | NO |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ShipToAttn | nvarchar(30) | YES |  |
| ShipMethod | nvarchar(6) | YES |  |
| TaxGrpID2 | nvarchar(10) | YES |  |
| FreightTermID | bigint(19) | YES |  |
| FreightAccountNumber | nvarchar(255) | YES |  |
| DeliverySurcharge | bit | NO |  |
| ResidentialYN | bit | NO |  |
| GlobalLocationNumber | nvarchar(13) | YES |  |

### tblSoSaleBlanketActivity

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| BlanketRef | int(10) | NO |  |
| BlanketDtlRef | int(10) | YES |  |
| EntryDate | datetime | NO |  |
| TransDate | datetime | NO |  |
| PostRun | nvarchar(14) | YES |  |
| TransId | nvarchar(8) | NO |  |
| TransType | smallint(5) | NO |  |
| RecType | smallint(5) | NO |  |
| Qty | decimal(28,10) | NO |  |
| PriceExt | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoSaleBlanketDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| BlanketRef | int(10) | NO |  |
| BlanketDtlRef | int(10) | NO |  |
| LineSeq | int(10) | NO |  |
| LocId | nvarchar(10) | YES |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| Descr | nvarchar(255) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| AddnlDescr | nvarchar(-1) | YES |  |
| CatId | nvarchar(2) | YES |  |
| TaxClass | tinyint(3) | NO |  |
| AcctCode | nvarchar(2) | YES |  |
| GLAcctSales | nvarchar(255) | YES |  |
| GLAcctCOGS | nvarchar(255) | YES |  |
| GLAcctInv | nvarchar(255) | YES |  |
| PriceId | nvarchar(10) | YES |  |
| PromoId | nvarchar(10) | YES |  |
| QtyOrdered | decimal(28,10) | NO | Quantity ordered by customer |
| QtyReleased | decimal(28,10) | NO |  |
| Units | nvarchar(5) | YES |  |
| UnitPrice | decimal(28,10) | NO | Price per unit |
| PriceExt | decimal(28,10) | NO |  |
| UnitCost | decimal(28,10) | NO |  |
| CostExt | decimal(28,10) | NO |  |
| GrpId | int(10) | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep1Pct | decimal(28,10) | YES |  |
| Rep1CommRate | decimal(28,10) | YES |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep2Pct | decimal(28,10) | YES |  |
| Rep2CommRate | decimal(28,10) | YES |  |
| UnitCommBasis | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CustomerPartNumber | nvarchar(255) | YES |  |

### tblSoSaleBlanketDetailSch

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| BlanketDtlRef | int(10) | NO |  |
| BlanketDtlSchRef | int(10) | NO |  |
| ReleaseDate | datetime | YES |  |
| QtyOrdered | decimal(28,10) | NO | Quantity ordered by customer |
| Status | tinyint(3) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoTransAdjustmentDSD

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| LoadId | nvarchar(8) | NO |  |
| Source | nvarchar(30) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| ItemIdEdit | nvarchar(24) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| LotNumEdit | nvarchar(16) | YES |  |
| LocId | nvarchar(10) | YES |  |
| SOTransID | nvarchar(8) | YES |  |
| SOEntryNum | int(10) | YES |  |
| TruckId | nvarchar(35) | YES |  |
| QtyShip | decimal(28,10) | YES |  |
| QtyShipEdit | decimal(28,10) | YES |  |
| Uom | nvarchar(5) | YES |  |
| UomEdit | nvarchar(5) | YES |  |
| Issue | nvarchar(-1) | YES |  |
| Status | smallint(5) | YES |  |
| Customer | nvarchar(255) | YES |  |
| CustomerEdit | nvarchar(10) | YES |  |
| Address | nvarchar(30) | YES |  |
| AddressEdit | nvarchar(30) | YES |  |
| City | nvarchar(30) | YES |  |
| CityEdit | nvarchar(30) | YES |  |
| Region | nvarchar(10) | YES |  |
| RegionEdit | nvarchar(10) | YES |  |
| PostalCode | nvarchar(10) | YES |  |
| PostalCodeEdit | nvarchar(10) | YES |  |
| ProviderTransId | nvarchar(255) | YES |  |
| ProviderOrderNum | nvarchar(255) | YES |  |
| Country | nvarchar(6) | YES |  |
| CountryEdit | nvarchar(6) | YES |  |
| Address2 | nvarchar(60) | YES |  |
| Address2Edit | nvarchar(60) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoTransDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransID | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| ItemJob | tinyint(3) | YES |  |
| LocId | nvarchar(10) | YES |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| JobId | nvarchar(10) | YES |  |
| PhaseId | nvarchar(10) | YES |  |
| JobCompleteYN | bit | YES |  |
| ItemType | tinyint(3) | YES |  |
| Descr | nvarchar(255) | YES |  |
| AddnlDescr | nvarchar(-1) | YES |  |
| CatId | nvarchar(2) | YES |  |
| TaxClass | tinyint(3) | NO |  |
| AcctCode | nvarchar(2) | YES |  |
| GLAcctSales | nvarchar(255) | YES |  |
| GLAcctCOGS | nvarchar(255) | YES |  |
| GLAcctInv | nvarchar(255) | YES |  |
| QtyOrdSell | decimal(28,10) | YES |  |
| UnitsSell | nvarchar(5) | YES |  |
| UnitsBase | nvarchar(5) | YES |  |
| QtyShipSell | decimal(28,10) | YES |  |
| QtyShipBase | decimal(28,10) | YES |  |
| QtyBackordSell | decimal(28,10) | YES |  |
| PriceID | nvarchar(10) | YES |  |
| UnitPriceSell | decimal(28,10) | YES |  |
| UnitPriceSellFgn | decimal(28,10) | YES |  |
| UnitCostSell | decimal(28,10) | YES |  |
| UnitCostSellFgn | decimal(28,10) | YES |  |
| PriceExt | decimal(28,10) | YES |  |
| PriceExtFgn | decimal(28,10) | YES |  |
| CostExtFgn | decimal(28,10) | YES |  |
| CostExt | decimal(28,10) | YES |  |
| PromoID | nvarchar(10) | YES |  |
| ReqShipDate | datetime | YES |  |
| ActShipDate | datetime | YES |  |
| EffectiveRate | decimal(28,10) | YES |  |
| OrigOrderQty | decimal(28,10) | YES |  |
| BinNum | nvarchar(10) | YES |  |
| ConversionFactor | decimal(28,10) | YES |  |
| LottedYN | bit | YES |  |
| InItemYN | bit | YES |  |
| HistSeqNum | int(10) | YES |  |
| GrpId | int(10) | YES |  |
| Kit | bit | YES |  |
| KitQty | decimal(28,10) | YES |  |
| KitQtyBackOrdered | decimal(28,10) | YES |  |
| OriCompQty | decimal(28,10) | YES |  |
| QtySeqNum_Cmtd | int(10) | YES |  |
| QtySeqNum | int(10) | YES |  |
| LineSeq | int(10) | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep1Pct | decimal(28,10) | YES |  |
| Rep1CommRate | decimal(28,10) | YES |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep2Pct | decimal(28,10) | YES |  |
| Rep2CommRate | decimal(28,10) | YES |  |
| UnitCommBasis | decimal(28,10) | YES |  |
| UnitCommBasisFgn | decimal(28,10) | YES |  |
| PriceAdjType | tinyint(3) | YES |  |
| PriceAdjPct | decimal(28,10) | YES |  |
| PriceAdjAmt | decimal(28,10) | YES |  |
| PriceAdjAmtFgn | decimal(28,10) | YES |  |
| Status | tinyint(3) | YES |  |
| TotQtyOrdSell | decimal(28,10) | YES |  |
| TotQtyShipSell | decimal(28,10) | YES |  |
| ResCode | nvarchar(10) | YES |  |
| UnitPriceSellBasis | decimal(28,10) | YES |  |
| UnitPriceSellBasisFgn | decimal(28,10) | YES |  |
| BlanketDtlRef | int(10) | YES |  |
| BOLNum | nvarchar(17) | YES |  |
| LinkSeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| TotCostShipSell | decimal(28,10) | NO |  |
| CustomerPartNumber | nvarchar(255) | YES |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |
| QuantityCmtdID | bigint(19) | YES |  |

### tblSoTransDetailAdj

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| AdjDescription | nvarchar(35) | YES |  |
| AdjType | tinyint(3) | NO |  |
| AmountType | tinyint(3) | YES |  |
| AdjPercent | decimal(28,10) | YES |  |
| AdjAmount | decimal(28,10) | YES |  |
| AdjAmountFgn | decimal(28,10) | YES |  |
| GLAccount | nvarchar(255) | YES |  |
| PrintYN | bit | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoTransDetailDSD

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| Uom | nvarchar(5) | YES |  |
| Status | tinyint(3) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtyShip | decimal(28,10) | YES |  |
| QtyPick | decimal(28,10) | YES |  |
| UnitPriceSell | decimal(28,10) | YES |  |
| UnitPriceSellFgn | decimal(28,10) | YES |  |
| TaxAmt | decimal(28,10) | YES |  |
| TaxAmtFgn | decimal(28,10) | YES |  |
| PackageType | nvarchar(15) | YES |  |
| QtySeqNum | int(10) | YES |  |
| DSDId | bigint(19) | YES |  |
| PickNotes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoTransDetailExt

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| QtyOrder | decimal(28,10) | NO |  |
| QtyFilled | decimal(28,10) | NO |  |
| CostUnit | decimal(28,10) | NO |  |
| CostUnitFgn | decimal(28,10) | NO |  |
| HistSeqNum | int(10) | YES |  |
| QtySeqNum_Cmtd | int(10) | YES |  |
| QtySeqNum | int(10) | YES |  |
| QtySeqNum_Ext | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QtyStatus | smallint(5) | YES |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |
| QuantityCmtdID | bigint(19) | YES |  |

### tblSoTransDetailShipping

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| ExtSeqNum | int(10) | YES |  |
| SerSeqNum | int(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| QtyShipped | decimal(28,10) | NO | Quantity shipped in units |
| PackageType | nvarchar(255) | YES |  |
| ShipMethod | nvarchar(6) | YES |  |
| TrackingNumber | nvarchar(255) | YES |  |
| VoidIndicator | bit | YES |  |
| EntryDate | datetime | NO |  |
| ShipDate | datetime | YES | Date order was shipped |
| NumberOfPackages | int(10) | YES |  |
| ActualWeight | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoTransEstPickQtyDSD

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| TransDate | datetime | YES |  |
| LotNum | nvarchar(16) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtySeqNumExt | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoTransHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| TransType | smallint(5) | YES |  |
| VoidYn | bit | NO |  |
| Layaway | bit | YES |  |
| BatchId | nvarchar(6) | NO |  |
| LocId | nvarchar(10) | YES |  |
| SoldToId | nvarchar(10) | YES |  |
| CustId | nvarchar(10) | YES |  |
| CustLevel | nvarchar(10) | YES |  |
| ShipToID | nvarchar(10) | YES |  |
| ShipToName | nvarchar(30) | YES |  |
| ShipToAddr1 | nvarchar(50) | YES |  |
| ShipToAddr2 | nvarchar(60) | YES |  |
| ShipToCity | nvarchar(30) | YES | Shipping destination city |
| ShipToRegion | nvarchar(10) | YES |  |
| ShipToCountry | nvarchar(6) | YES |  |
| ShipToPostalCode | nvarchar(10) | YES |  |
| ShipToPhone | nvarchar(24) | YES |  |
| ShipVia | nvarchar(50) | YES |  |
| TermsCode | nvarchar(6) | YES |  |
| DistCode | nvarchar(6) | YES |  |
| InvcNum | nvarchar(15) | YES |  |
| OrgInvcNum | nvarchar(15) | YES |  |
| OrgInvoiceID | int(10) | YES |  |
| InvcDate | datetime | YES |  |
| TransDate | datetime | YES |  |
| PODate | datetime | YES |  |
| CustPONum | nvarchar(25) | YES |  |
| ShipNum | nvarchar(30) | YES |  |
| ReqShipDate | datetime | YES |  |
| ActShipDate | datetime | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep1Pct | decimal(28,10) | YES |  |
| Rep1CommRate | decimal(28,10) | YES |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep2Pct | decimal(28,10) | YES |  |
| Rep2CommRate | decimal(28,10) | YES |  |
| TaxableYN | bit | YES |  |
| TaxOnFreight | bit | YES |  |
| TaxClassFreight | tinyint(3) | YES |  |
| TaxClassMisc | tinyint(3) | YES |  |
| TaxGrpID | nvarchar(10) | YES |  |
| TaxableSales | decimal(28,10) | YES |  |
| NonTaxableSales | decimal(28,10) | YES |  |
| SalesTax | decimal(28,10) | YES |  |
| Freight | decimal(28,10) | YES |  |
| Misc | decimal(28,10) | YES |  |
| TotCost | decimal(28,10) | YES |  |
| CurrencyID | nvarchar(6) | YES |  |
| ExchRate | decimal(28,10) | YES |  |
| PickNum | nvarchar(15) | YES |  |
| PrintAcknowStatus | tinyint(3) | NO |  |
| PrintPackStatus | tinyint(3) | NO |  |
| PackNum | nvarchar(15) | YES |  |
| PostDate | datetime | YES |  |
| GLPeriod | smallint(5) | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| PrintInvcStatus | tinyint(3) | YES |  |
| PrintPickStatus | tinyint(3) | YES |  |
| NetDueDate | datetime | YES |  |
| DiscDueDate | datetime | YES |  |
| DiscAmt | decimal(28,10) | YES |  |
| DiscAmtFgn | decimal(28,10) | NO |  |
| TaxAmtAdj | decimal(28,10) | YES |  |
| TaxAdj | tinyint(3) | YES |  |
| TaxLocAdj | nvarchar(10) | YES |  |
| TaxClassAdj | tinyint(3) | YES |  |
| TaxableSalesFgn | decimal(28,10) | YES |  |
| NonTaxableSalesFgn | decimal(28,10) | YES |  |
| SalesTaxFgn | decimal(28,10) | YES |  |
| FreightFgn | decimal(28,10) | YES |  |
| MiscFgn | decimal(28,10) | YES |  |
| TotCostFgn | decimal(28,10) | YES |  |
| TaxAmtAdjFgn | decimal(28,10) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| BlanketRef | int(10) | YES |  |
| SourceId | uniqueidentifier | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ShipToAttn | nvarchar(30) | YES |  |
| ShipMethod | nvarchar(6) | YES |  |
| OrderState | tinyint(3) | NO |  |
| TaxGrpID2 | nvarchar(10) | YES |  |
| FreightTermID | bigint(19) | YES |  |
| FreightAccountNumber | nvarchar(255) | YES |  |
| DeliverySurcharge | bit | NO |  |
| ResidentialYN | bit | NO |  |
| GlobalLocationNumber | nvarchar(13) | YES |  |
| TotalCharges | decimal(28,10) | NO |  |
| ActualWeight | decimal(28,10) | NO |  |
| ShipToFax | nvarchar(15) | YES |  |
| ShipToEmail | nvarchar(255) | YES |  |
| NumberOfPackage | int(10) | YES |  |
| ReqDeliveryDate | datetime | YES |  |
| GeneralDelivery | bit | NO |  |
| Hold | bit | NO |  |
| LatitudeCoordinates | decimal(28,10) | YES |  |
| LongitudeCoordinates | decimal(28,10) | YES |  |
| ValidAddress | bit | NO |  |

### tblSoTransHeaderDSD

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| RouteId | nvarchar(16) | YES |  |
| EstShipDate | datetime | YES |  |
| ActShipDate | datetime | YES |  |
| TransDate | datetime | YES |  |
| BatchIdTransIn | nvarchar(6) | YES |  |
| TruckId | nvarchar(35) | YES |  |
| DSDTransNo | nvarchar(16) | YES |  |
| DSDRouteId | nvarchar(16) | YES |  |
| DSDTruckId | nvarchar(35) | YES |  |
| UID | nvarchar(20) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoTransOrderLinkDSD

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SOTransID | nvarchar(8) | NO |  |
| SOEntryNum | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| QtyOrder | decimal(28,10) | YES |  |
| SoldToId | nvarchar(10) | YES |  |
| ReqShipDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoTransPmt

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PmtNum | int(10) | NO |  |
| PmtDate | datetime | YES |  |
| TransId | nvarchar(8) | NO |  |
| DepositId | nvarchar(6) | NO |  |
| LinkId | int(10) | NO |  |
| PmtMethodId | nvarchar(10) | NO |  |
| CcNum | nvarchar(255) | YES |  |
| CcHolder | nvarchar(30) | YES |  |
| CcExpire | datetime | YES |  |
| CcAuth | nvarchar(255) | YES |  |
| CheckNum | nvarchar(10) | YES |  |
| Note | nvarchar(25) | YES |  |
| PmtAmt | decimal(28,10) | YES |  |
| PmtAmtFgn | decimal(28,10) | YES |  |
| CurrencyId | nvarchar(6) | NO |  |
| ExchRate | decimal(28,10) | YES |  |
| CalcGainLoss | decimal(28,10) | YES |  |
| PostedYn | bit | YES |  |
| CcSecCode | nvarchar(6) | YES |  |
| BankName | nvarchar(30) | YES |  |
| BankRoutingCode | nvarchar(9) | YES |  |
| BankAcctNum | nvarchar(255) | YES |  |
| GlPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| GlAcctReceivables | nvarchar(255) | YES |  |
| GlAcctGainLoss | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ExtPmtActivityID | bigint(19) | YES |  |

### tblSoTransSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | NO |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| CostUnit | decimal(28,10) | NO |  |
| CostUnitFgn | decimal(28,10) | NO |  |
| CostUnitACV | decimal(28,10) | NO |  |
| PriceUnit | decimal(28,10) | NO |  |
| PriceUnitFgn | decimal(28,10) | NO |  |
| HistSeqNum | int(10) | NO |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNum | int(10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QtyStatus | smallint(5) | YES |  |
| HistorySerID | bigint(19) | YES |  |

### tblSoTransShipDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ShipID | bigint(19) | NO |  |
| EntryNum | int(10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoTransShipHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ShipID | bigint(19) | NO |  |
| ShipEntryNum | int(10) | NO |  |
| ShipNum | nvarchar(30) | YES |  |
| ShipDate | datetime | YES | Date order was shipped |
| TransId | nvarchar(8) | NO |  |
| UID | nvarchar(20) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoTransShipQtyDSD

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| ShipDate | datetime | YES | Date order was shipped |
| LotNum | nvarchar(16) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| QtyShip | decimal(28,10) | YES |  |
| CustId | nvarchar(10) | YES |  |
| Source | tinyint(3) | YES |  |
| TruckId | nvarchar(35) | YES |  |
| RouteId | nvarchar(16) | YES |  |
| ProviderTransId | nvarchar(255) | YES |  |
| ProviderOrderNum | nvarchar(255) | YES |  |
| Uom | nvarchar(5) | YES |  |
| ContactId | nvarchar(255) | YES |  |
| Address | nvarchar(30) | YES |  |
| City | nvarchar(30) | YES |  |
| Region | nvarchar(10) | YES |  |
| PostalCode | nvarchar(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| Address2 | nvarchar(60) | YES |  |
| Country | nvarchar(6) | YES |  |

### tblSoTransTax

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| TaxLocID | nvarchar(10) | NO |  |
| TaxClass | tinyint(3) | NO |  |
| Level | tinyint(3) | YES |  |
| TaxAmt | decimal(28,10) | YES |  |
| TaxAmtFgn | decimal(28,10) | YES |  |
| Taxable | decimal(28,10) | YES |  |
| TaxableFgn | decimal(28,10) | YES |  |
| NonTaxable | decimal(28,10) | YES |  |
| NonTaxableFgn | decimal(28,10) | YES |  |
| LiabilityAcct | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| TaxGroupType | tinyint(3) | NO |  |
| ExpenseAccount | nvarchar(255) | YES |  |

## CHA Database

### tblApCheckPosPay

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| BankID | nvarchar(10) | NO |  |
| CheckNumber | nvarchar(10) | NO |  |
| AccountNumber | nvarchar(255) | YES |  |
| ActionType | tinyint(3) | NO |  |
| TransactionType | tinyint(3) | NO |  |
| CheckAmount | decimal(28,10) | NO |  |
| CheckDate | datetime | YES |  |
| PayeeName | nvarchar(30) | YES |  |
| PayeeAddress1 | nvarchar(30) | YES |  |
| PayeeAddress2 | nvarchar(60) | YES |  |
| PayeeCity | nvarchar(30) | YES |  |
| PayeeRegion | nvarchar(10) | YES |  |
| PayeePostalCode | nvarchar(10) | YES |  |
| BatchID | nvarchar(6) | YES |  |
| PostRun | nvarchar(14) | YES |  |
| TransmitDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApDistCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| DistCode | nvarchar(6) | NO |  |
| Desc | nvarchar(25) | YES |  |
| PayablesGLAcct | nvarchar(255) | YES |  |
| SalesTaxGLAcct | nvarchar(255) | YES |  |
| FreightGLAcct | nvarchar(255) | YES |  |
| MiscGLAcct | nvarchar(255) | YES |  |
| AccrualGLAcct | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| DepositGLAcct | nvarchar(255) | YES |  |

### tblApDivCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| DivisionID | nvarchar(6) | NO |  |
| Desc | nvarchar(25) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApHistAlloc

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| InvoiceNum | nvarchar(15) | NO |  |
| EntryNum | int(10) | NO |  |
| Counter | int(10) | NO |  |
| TransAllocId | nvarchar(10) | NO |  |
| AcctId | nvarchar(255) | YES |  |
| Amount | decimal(28,10) | YES |  |
| AmountFgn | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApHistDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransID | nvarchar(8) | NO |  |
| InvoiceNum | nvarchar(15) | NO |  |
| EntryNum | int(10) | NO |  |
| LineSeq | int(10) | YES |  |
| PartId | nvarchar(24) | YES |  |
| PartType | tinyint(3) | YES |  |
| WhseId | nvarchar(10) | YES |  |
| Desc | nvarchar(255) | YES |  |
| Qty | decimal(28,10) | YES |  |
| QtyBase | decimal(28,10) | YES |  |
| Units | nvarchar(5) | YES |  |
| UnitsBase | nvarchar(5) | YES |  |
| UnitCost | decimal(28,10) | YES |  |
| UnitCostFgn | decimal(28,10) | YES |  |
| ExtCost | decimal(28,10) | YES |  |
| ExtCostFgn | decimal(28,10) | YES |  |
| GLDesc | nvarchar(30) | YES |  |
| AddnlDesc | nvarchar(-1) | YES |  |
| HistSeqNum | int(10) | YES |  |
| TaxClass | tinyint(3) | YES |  |
| BinNum | nvarchar(10) | YES |  |
| ConversionFactor | decimal(28,10) | YES |  |
| LottedYN | bit | YES |  |
| InItemYN | bit | YES |  |
| GLAcct | nvarchar(255) | YES |  |
| GLAcctWIP | nvarchar(255) | YES |  |
| GLAcctSales | nvarchar(255) | YES |  |
| TransHistId | nvarchar(10) | YES |  |
| CustomerID | nvarchar(10) | YES |  |
| JobId | nvarchar(10) | YES |  |
| ProjName | nvarchar(30) | YES |  |
| PhaseId | nvarchar(10) | YES |  |
| PhaseName | nvarchar(30) | YES |  |
| TaskId | nvarchar(10) | YES |  |
| TaskName | nvarchar(30) | YES |  |
| UnitInc | decimal(28,10) | YES |  |
| ExtInc | decimal(28,10) | YES |  |
| ProjItemYn | bit | YES |  |
| CostType | nvarchar(6) | YES |  |
| CF | xml(-1) | YES |  |
| VendorPartNumber | nvarchar(255) | YES |  |
| ExtLocAID | nvarchar(10) | YES |  |
| ExtLocBID | nvarchar(10) | YES |  |
| QtySeqNum_Ext | int(10) | YES |  |
| QtyStatus | int(10) | YES |  |
| QuantityID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblApHistHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| InvoiceNum | nvarchar(15) | NO |  |
| BatchId | nvarchar(6) | YES |  |
| WhseId | nvarchar(10) | YES |  |
| VendorId | nvarchar(10) | YES | Vendor identifier (FK to vendor table) |
| InvoiceDate | datetime | YES | Date invoice was created |
| TransType | smallint(5) | YES |  |
| PONum | nvarchar(25) | YES |  |
| DistCode | nvarchar(6) | YES |  |
| TermsCode | nvarchar(6) | YES |  |
| DueDate1 | datetime | YES |  |
| DueDate2 | datetime | YES |  |
| DueDate3 | datetime | YES |  |
| PmtAmt1 | decimal(28,10) | YES |  |
| PmtAmt2 | decimal(28,10) | YES |  |
| PmtAmt3 | decimal(28,10) | YES |  |
| Subtotal | decimal(28,10) | YES |  |
| SalesTax | decimal(28,10) | YES |  |
| Freight | decimal(28,10) | YES |  |
| Misc | decimal(28,10) | YES |  |
| CashDisc | decimal(28,10) | YES |  |
| PrepaidAmt | decimal(28,10) | YES |  |
| CurrencyId | nvarchar(6) | YES |  |
| ExchRate | decimal(28,10) | YES |  |
| PmtCurrencyId | nvarchar(6) | YES |  |
| PmtExchRate | decimal(28,10) | NO |  |
| PmtAmt1Fgn | decimal(28,10) | YES |  |
| PmtAmt2Fgn | decimal(28,10) | YES |  |
| PmtAmt3Fgn | decimal(28,10) | YES |  |
| SubtotalFgn | decimal(28,10) | YES |  |
| SalesTaxFgn | decimal(28,10) | YES |  |
| FreightFgn | decimal(28,10) | YES |  |
| MiscFgn | decimal(28,10) | YES |  |
| CashDiscFgn | decimal(28,10) | YES |  |
| PrepaidAmtFgn | decimal(28,10) | YES |  |
| CheckNum | nvarchar(50) | YES |  |
| CheckDate | datetime | YES |  |
| PostDate | datetime | YES |  |
| GLPeriod | smallint(5) | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| Ten99InvoiceYN | bit | YES |  |
| Status | tinyint(3) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| TaxGrpID | nvarchar(10) | YES |  |
| TaxableYn | bit | YES |  |
| Taxable | decimal(28,10) | YES |  |
| NonTaxable | decimal(28,10) | YES |  |
| TaxableFgn | decimal(28,10) | YES |  |
| NonTaxableFgn | decimal(28,10) | YES |  |
| TaxClassFreight | tinyint(3) | YES |  |
| TaxClassMisc | tinyint(3) | YES |  |
| TaxLocID1 | nvarchar(10) | YES |  |
| TaxAmt1 | decimal(28,10) | YES |  |
| TaxAmt1Fgn | decimal(28,10) | YES |  |
| TaxLocID2 | nvarchar(10) | YES |  |
| TaxAmt2 | decimal(28,10) | YES |  |
| TaxAmt2Fgn | decimal(28,10) | YES |  |
| TaxLocID3 | nvarchar(10) | YES |  |
| TaxAmt3 | decimal(28,10) | YES |  |
| TaxAmt3Fgn | decimal(28,10) | YES |  |
| TaxLocID4 | nvarchar(10) | YES |  |
| TaxAmt4 | decimal(28,10) | YES |  |
| TaxAmt4Fgn | decimal(28,10) | YES |  |
| TaxLocID5 | nvarchar(10) | YES |  |
| TaxAmt5 | decimal(28,10) | YES |  |
| TaxAmt5Fgn | decimal(28,10) | YES |  |
| TaxAdjClass | tinyint(3) | YES |  |
| TaxAdjLocID | nvarchar(10) | YES |  |
| TaxAdjAmt | decimal(28,10) | YES |  |
| TaxAdjAmtFgn | decimal(28,10) | YES |  |
| Source | tinyint(3) | YES |  |
| SumHistPeriod | smallint(5) | YES |  |
| GLAcctAP | nvarchar(255) | YES |  |
| GLAcctFreight | nvarchar(255) | YES |  |
| GLAcctTaxAdj | nvarchar(255) | YES |  |
| GLAcctMisc | nvarchar(255) | YES |  |
| BankID | nvarchar(10) | YES |  |
| ChkGlPeriod | smallint(5) | YES |  |
| ChkFiscalYear | smallint(5) | YES |  |
| DiscDueDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| UID | bigint(19) | NO |  |
| TaxGrpID2 | nvarchar(10) | YES |  |

### tblApHistInvoiceTax

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| InvcNum | nvarchar(15) | NO |  |
| TaxLocID | nvarchar(10) | NO |  |
| TaxClass | tinyint(3) | NO |  |
| ExpAcct | nvarchar(255) | NO |  |
| TaxAmt | decimal(28,10) | YES |  |
| Refundable | decimal(28,10) | YES |  |
| Taxable | decimal(28,10) | YES |  |
| NonTaxable | decimal(28,10) | YES |  |
| RefundAcct | nvarchar(255) | YES |  |
| TaxAmtFgn | decimal(28,10) | YES |  |
| TaxableFgn | decimal(28,10) | YES |  |
| NonTaxableFgn | decimal(28,10) | YES |  |
| RefundableFgn | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| TaxGroupType | tinyint(3) | NO |  |
| LiabilityAccount | nvarchar(255) | YES |  |

### tblApHistLot

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| InvoiceNum | nvarchar(15) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | nvarchar(15) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtyFilled | decimal(28,10) | YES |  |
| QtyBkord | decimal(28,10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ExtLocAID | nvarchar(10) | YES |  |
| ExtLocBID | nvarchar(10) | YES |  |
| QtySeqNum_Ext | int(10) | YES |  |
| QtyStatus | int(10) | YES |  |
| QuantityID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblApHistRecur

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| RecurID | nvarchar(10) | NO |  |
| CopyDate | datetime | NO |  |
| BillDate | datetime | YES |  |
| Amount | decimal(28,10) | YES |  |
| AmountFgn | decimal(28,10) | YES |  |
| PostRun | nvarchar(14) | YES |  |
| TransID | nvarchar(8) | NO |  |
| Source | tinyint(3) | NO |  |
| UserID | nvarchar(20) | NO |  |
| CF | xml(-1) | YES |  |

### tblApHistSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| InvoiceNum | nvarchar(15) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | nvarchar(15) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| ExtLocAID | nvarchar(10) | YES |  |
| ExtLocBID | nvarchar(10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| PriceUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| PriceUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| QtyStatus | int(10) | YES |  |
| HistorySerID | bigint(19) | YES |  |

### tblApOpenInvoice

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| VendorID | nvarchar(10) | NO |  |
| InvoiceNum | nvarchar(15) | NO |  |
| Status | tinyint(3) | YES |  |
| Ten99InvoiceYN | bit | YES |  |
| DistCode | nvarchar(6) | YES |  |
| InvoiceDate | datetime | YES | Date invoice was created |
| DiscDueDate | datetime | YES |  |
| NetDueDate | datetime | YES |  |
| GrossAmtDue | decimal(28,10) | YES |  |
| BaseGrossAmtDue | decimal(28,10) | YES |  |
| DiscAmt | decimal(28,10) | YES |  |
| GrossAmtDueFgn | decimal(28,10) | YES |  |
| DiscAmtFgn | decimal(28,10) | YES |  |
| CheckNum | nvarchar(10) | YES |  |
| CheckDate | datetime | YES |  |
| CurrencyId | nvarchar(6) | NO |  |
| ExchRate | decimal(28,10) | YES |  |
| GlPeriod | smallint(5) | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| CheckPeriod | smallint(5) | YES |  |
| CheckYear | smallint(5) | YES |  |
| TermsCode | nvarchar(6) | YES |  |
| VoidCreatedDate | datetime | YES |  |
| BankID | nvarchar(10) | YES |  |
| PmtCurrencyId | nvarchar(6) | YES |  |
| PmtExchRate | decimal(28,10) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| PostRun | nvarchar(14) | YES |  |
| TransId | nvarchar(255) | YES |  |
| GLAcctAP | nvarchar(255) | NO |  |
| APGrossAmtDue | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| GroupID | int(10) | YES |  |

### tblApPayment

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | int(10) | NO |  |
| ControlID | int(10) | NO |  |
| PmtType | tinyint(3) | NO |  |
| PaymentNum | nvarchar(10) | YES |  |
| PaymentDate | datetime | NO |  |
| FiscalPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| DeliveryType | tinyint(3) | NO |  |
| BankAcctNum | nvarchar(255) | YES |  |
| RoutingCode | nvarchar(9) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| BankAccountType | tinyint(3) | NO |  |

### tblApPaymentControl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | int(10) | NO |  |
| BatchID | nvarchar(6) | NO |  |
| Filter | nvarchar(-1) | YES |  |
| DisplayFilter | nvarchar(-1) | YES |  |
| InvoicesDue | datetime | NO |  |
| DiscountsDue | datetime | NO |  |
| PaymentDate | datetime | NO |  |
| FiscalPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| BankID | nvarchar(10) | NO |  |
| CurrencyID | nvarchar(6) | NO |  |
| GLCashAcct | nvarchar(255) | NO |  |
| GLDiscAcct | nvarchar(255) | NO |  |
| TransmitDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ACHBatch | int(10) | YES |  |

### tblApPaymentDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | int(10) | NO |  |
| PaymentID | int(10) | NO |  |
| InvoiceCounter | int(10) | NO |  |
| ControlID | int(10) | NO |  |
| GrossAmtDue | decimal(28,10) | NO |  |
| GrossAmtDueBase | decimal(28,10) | NO |  |
| DiscLost | decimal(28,10) | NO |  |
| DiscLostBase | decimal(28,10) | NO |  |
| DiscTaken | decimal(28,10) | NO |  |
| DiscTakenBase | decimal(28,10) | NO |  |
| PaymentAmt | decimal(28,10) | NO |  |
| PaymentAmtBase | decimal(28,10) | NO |  |
| GLAcctGainLoss | nvarchar(255) | YES |  |
| GLGainLossAmt | decimal(28,10) | NO |  |
| GLGainLossAmtBase | decimal(28,10) | NO |  |
| DropFlagYN | bit | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| AdjAmt | decimal(28,10) | NO |  |
| AdjAmtFgn | decimal(28,10) | NO |  |

### tblApPaymentDetailTax

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| PaymentID | int(10) | NO |  |
| PaymentDetailID | int(10) | NO |  |
| TaxLocID | nvarchar(10) | NO |  |
| TaxClass | tinyint(3) | NO |  |
| Level | tinyint(3) | NO |  |
| TaxAmt | decimal(28,10) | NO |  |
| TaxAmtFgn | decimal(28,10) | NO |  |
| Taxable | decimal(28,10) | NO |  |
| TaxableFgn | decimal(28,10) | NO |  |
| NonTaxable | decimal(28,10) | NO |  |
| NonTaxableFgn | decimal(28,10) | NO |  |
| Refundable | decimal(28,10) | NO |  |
| RefundableFgn | decimal(28,10) | NO |  |
| LiabilityAcct | nvarchar(255) | YES |  |
| ExpenseAcct | nvarchar(255) | YES |  |
| RefundAcct | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApPaymentHistDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| HeaderID | bigint(19) | NO |  |
| InvoiceCounter | int(10) | NO |  |
| InvoiceDate | datetime | NO | Date invoice was created |
| InvoiceNum | nvarchar(15) | NO |  |
| DistCode | nvarchar(6) | NO |  |
| TermsCode | nvarchar(6) | NO |  |
| CurrencyID | nvarchar(6) | NO |  |
| NetDueDate | datetime | NO |  |
| DiscDueDate | datetime | YES |  |
| GrossAmtDue | decimal(28,10) | NO |  |
| GrossAmtDueBase | decimal(28,10) | NO |  |
| DiscLost | decimal(28,10) | NO |  |
| DiscLostBase | decimal(28,10) | NO |  |
| DiscTaken | decimal(28,10) | NO |  |
| DiscTakenBase | decimal(28,10) | NO |  |
| PaymentAmt | decimal(28,10) | NO |  |
| PaymentAmtBase | decimal(28,10) | NO |  |
| GLAcctAP | nvarchar(255) | NO |  |
| GLPayableAmt | decimal(28,10) | NO |  |
| GLPayableAmtBase | decimal(28,10) | NO |  |
| GLDiscAmt | decimal(28,10) | NO |  |
| GLDiscAmtBase | decimal(28,10) | NO |  |
| GLAcctGainLoss | nvarchar(255) | YES |  |
| GLGainLossAmt | decimal(28,10) | NO |  |
| GLGainLossAmtBase | decimal(28,10) | NO |  |
| Ten99InvoiceYN | bit | NO |  |
| BaseGrossAmtDue | decimal(28,10) | NO |  |
| APGrossAmtDue | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| AdjAmt | decimal(28,10) | NO |  |
| AdjAmtFgn | decimal(28,10) | NO |  |

### tblApPaymentHistDetailTax

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| HeaderID | int(10) | NO |  |
| DetailID | int(10) | NO |  |
| TaxLocID | nvarchar(10) | NO |  |
| TaxClass | tinyint(3) | NO |  |
| Level | tinyint(3) | NO |  |
| TaxAmt | decimal(28,10) | NO |  |
| TaxAmtFgn | decimal(28,10) | NO |  |
| Taxable | decimal(28,10) | NO |  |
| TaxableFgn | decimal(28,10) | NO |  |
| NonTaxable | decimal(28,10) | NO |  |
| NonTaxableFgn | decimal(28,10) | NO |  |
| Refundable | decimal(28,10) | NO |  |
| RefundableFgn | decimal(28,10) | NO |  |
| LiabilityAcct | nvarchar(255) | YES |  |
| ExpenseAcct | nvarchar(255) | YES |  |
| RefundAcct | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApPaymentHistDetailTen99

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| Ten99Amt | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |

### tblApPaymentHistHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| PostRun | nvarchar(14) | NO |  |
| PaymentID | int(10) | NO |  |
| BatchId | nvarchar(6) | NO |  |
| VendorID | nvarchar(10) | NO |  |
| PmtType | tinyint(3) | NO |  |
| PaymentDate | datetime | NO |  |
| PaymentRun | datetime | NO |  |
| PaymentNum | nvarchar(10) | YES |  |
| PaymentAmt | decimal(28,10) | NO |  |
| PaymentAmtBase | decimal(28,10) | NO |  |
| CurrencyID | nvarchar(6) | NO |  |
| BankId | nvarchar(10) | NO |  |
| BankAcctNum | nvarchar(255) | YES |  |
| RoutingCode | nvarchar(9) | YES |  |
| FiscalPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| PayToName | nvarchar(30) | YES |  |
| PayToAttn | nvarchar(30) | YES |  |
| PayToAddr1 | nvarchar(30) | YES |  |
| PayToAddr2 | nvarchar(60) | YES |  |
| PayToCity | nvarchar(30) | YES |  |
| PayToRegion | nvarchar(10) | YES |  |
| PayToCountry | nvarchar(6) | YES |  |
| PayToPostalCode | nvarchar(10) | YES |  |
| DeliveryType | tinyint(3) | YES |  |
| GLCashAcct | nvarchar(255) | NO |  |
| GLDiscAcct | nvarchar(255) | NO |  |
| VoidDate | datetime | YES |  |
| VoidFiscalPeriod | smallint(5) | YES |  |
| VoidFiscalYear | smallint(5) | YES |  |
| CF | xml(-1) | YES |  |
| BankAccountType | tinyint(3) | NO |  |
| VoidPostRun | nvarchar(14) | YES |  |

### tblApPriorityCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PriorityCode | nvarchar(1) | NO |  |
| Desc | nvarchar(25) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApRecurDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| RecurID | nvarchar(10) | NO |  |
| EntryNum | int(10) | NO |  |
| LineSeq | int(10) | YES |  |
| PartId | nvarchar(24) | YES |  |
| PartType | tinyint(3) | YES |  |
| Desc | nvarchar(255) | YES |  |
| LocId | nvarchar(10) | YES |  |
| JobId | nvarchar(10) | YES |  |
| PhaseId | nvarchar(10) | YES |  |
| CostType | nvarchar(6) | YES |  |
| GLAcct | nvarchar(255) | YES |  |
| Qty | decimal(28,10) | YES |  |
| QtyBase | decimal(28,10) | YES |  |
| Units | nvarchar(5) | YES |  |
| UnitsBase | nvarchar(5) | YES |  |
| UnitCost | decimal(28,10) | YES |  |
| ExtCost | decimal(28,10) | YES |  |
| GLDesc | nvarchar(30) | YES |  |
| AddnlDesc | nvarchar(-1) | YES |  |
| TaxClass | tinyint(3) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApRecurHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| RecurID | nvarchar(10) | NO |  |
| RecurType | tinyint(3) | NO |  |
| VendorID | nvarchar(10) | NO |  |
| InvoiceNum | nvarchar(15) | YES |  |
| PONum | nvarchar(25) | YES |  |
| DistCode | nvarchar(6) | YES |  |
| TermsCode | nvarchar(6) | YES |  |
| Subtotal | decimal(28,10) | YES |  |
| SalesTax | decimal(28,10) | YES |  |
| Freight | decimal(28,10) | YES |  |
| Misc | decimal(28,10) | YES |  |
| CurrencyId | nvarchar(6) | NO |  |
| RunCode | nvarchar(6) | NO |  |
| Ten99InvoiceYN | bit | YES |  |
| StartingDate | datetime | YES |  |
| EndingDate | datetime | YES |  |
| StartingBal | decimal(28,10) | YES |  |
| RemainingBal | decimal(28,10) | YES |  |
| NumOfPmt | smallint(5) | YES |  |
| RemainingPmt | smallint(5) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| TaxGrpID | nvarchar(10) | YES |  |
| TaxClassFreight | tinyint(3) | YES |  |
| TaxClassMisc | tinyint(3) | YES |  |
| TaxAmtAdj | decimal(28,10) | NO |  |
| TaxLocAdj | nvarchar(10) | YES |  |
| TaxClassAdj | tinyint(3) | NO |  |
| TaxableYn | bit | YES |  |
| BillType | tinyint(3) | NO |  |
| BillInterval | int(10) | YES |  |
| NextBillDate | datetime | YES |  |
| LastBillDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| TaxGrpID2 | nvarchar(10) | YES |  |

### tblApTen99Audit

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| RecNo | smallint(5) | NO |  |
| RecType | nvarchar(1) | YES |  |
| RecPosition | smallint(5) | NO |  |
| RecLength | smallint(5) | YES |  |
| RecTitle | nvarchar(50) | YES |  |
| RecValue | nvarchar(1000) | YES |  |
| PayToName | nvarchar(30) | YES |  |

### tblApTen99Edit

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| VendorID | nvarchar(10) | NO |  |
| AcctNo | nvarchar(10) | YES |  |
| Name | nvarchar(30) | YES |  |
| Addr1 | nvarchar(30) | YES |  |
| Addr2 | nvarchar(60) | YES |  |
| City | nvarchar(30) | YES |  |
| Region | nvarchar(10) | YES |  |
| PostalCode | nvarchar(10) | YES |  |
| Ten99FormCode | nvarchar(1) | YES |  |
| Ten99RecipientID | nvarchar(255) | YES |  |
| Ten99FieldIndicator | nvarchar(1) | YES |  |
| Ten99ForeignAddrYN | bit | YES |  |
| SecondTINNotYN | bit | YES |  |
| Amount | decimal(28,10) | YES |  |
| NameControl | nvarchar(4) | YES |  |
| PayToName | nvarchar(30) | YES |  |
| FATCAFilingYN | bit | YES |  |

### tblApTen99FieldIndic

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| IndicatorId | nvarchar(1) | NO |  |
| Desc | nvarchar(30) | YES |  |
| Limit | decimal(28,10) | YES |  |
| ts | timestamp | YES |  |
| CF | xml(-1) | YES |  |

### tblApTen99FormCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| FormCode | nvarchar(1) | NO |  |
| Desc | nvarchar(15) | YES |  |
| ts | timestamp | YES |  |

### tblApTen99MMHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| NumRecordsInput | int(10) | YES |  |
| NumRecordsOutput | int(10) | YES |  |
| OutputFile | nvarchar(255) | YES |  |
| PaymentYear | smallint(5) | YES |  |
| PriorYear | bit | NO |  |
| TinFed | nvarchar(15) | YES |  |
| RunType | smallint(5) | YES |  |
| RAC | nvarchar(2) | YES |  |
| FgnCorpYN | bit | NO |  |
| TMName | nvarchar(40) | YES |  |
| TMAddr1 | nvarchar(40) | YES |  |
| TMAddr2 | nvarchar(40) | YES |  |
| TMCity | nvarchar(30) | YES |  |
| TMRegion | nvarchar(2) | YES |  |
| TMPostalCode | nvarchar(9) | YES |  |
| TMPhone | nvarchar(15) | YES |  |
| TMExt | nvarchar(5) | YES |  |
| ControlCode | nvarchar(5) | YES |  |
| NameControl | nvarchar(4) | YES |  |
| TAName | nvarchar(40) | YES |  |
| TAAddr1 | nvarchar(40) | YES |  |
| TAAddr2 | nvarchar(40) | YES |  |
| TACity | nvarchar(30) | YES |  |
| TARegion | nvarchar(2) | YES |  |
| TAPostalCode | nvarchar(9) | YES |  |
| TAPhone | nvarchar(15) | YES |  |
| TAExt | nvarchar(5) | YES |  |
| TName | nvarchar(40) | YES |  |
| CName | nvarchar(40) | YES |  |
| CAddr1 | nvarchar(40) | YES |  |
| CAddr2 | nvarchar(40) | YES |  |
| CCity | nvarchar(30) | YES |  |
| CRegion | nvarchar(2) | YES |  |
| CTIN | nvarchar(15) | YES |  |
| CPostalCode | nvarchar(9) | YES |  |
| CControlCode | nvarchar(5) | YES |  |
| ContactName | nvarchar(40) | YES |  |
| ContactPhone | nvarchar(15) | YES |  |
| ContactExt | nvarchar(5) | YES |  |
| ContactEmail | nvarchar(255) | YES |  |
| VIndicator | nchar(1) | NO |  |
| VName | nvarchar(40) | YES |  |
| VAddress | nvarchar(40) | YES |  |
| VCity | nvarchar(30) | YES |  |
| VState | nvarchar(2) | YES |  |
| VPostalCode | nvarchar(9) | YES |  |
| VContactName | nvarchar(40) | YES |  |
| VContactPhone | nvarchar(15) | YES |  |
| VContactEmail | nvarchar(255) | YES |  |
| VContactExt | nvarchar(5) | YES |  |
| VFgnCorpYN | bit | NO |  |
| PayerFgnCorpYN | bit | NO |  |
| FATCAFilingYn | bit | NO |  |
| ts | timestamp | YES |  |

### tblApTermsCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TermsCode | nvarchar(6) | NO |  |
| Desc | nvarchar(15) | YES |  |
| DiscPct | decimal(28,10) | YES |  |
| DiscDayOfMonth | bit | YES |  |
| DiscDays | smallint(5) | YES |  |
| DiscMinDays | smallint(5) | YES |  |
| NetDueDays | smallint(5) | YES |  |
| NetDueDayOfMonth | bit | YES |  |
| NetDueMinDays | smallint(5) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApTransAlloc

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| TransAllocId | nvarchar(10) | NO |  |
| Segments | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApTransAllocDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| Counter | int(10) | NO |  |
| AcctId | nvarchar(255) | YES |  |
| Amount | decimal(28,10) | YES |  |
| AmountFgn | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApTransDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransID | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| LineSeq | int(10) | YES |  |
| PartId | nvarchar(24) | YES |  |
| PartType | tinyint(3) | YES |  |
| WhseId | nvarchar(10) | YES |  |
| Desc | nvarchar(255) | YES |  |
| CostType | nvarchar(6) | YES |  |
| GLAcct | nvarchar(255) | YES |  |
| Qty | decimal(28,10) | YES |  |
| QtyBase | decimal(28,10) | YES |  |
| Units | nvarchar(5) | YES |  |
| UnitsBase | nvarchar(5) | YES |  |
| UnitCost | decimal(28,10) | YES |  |
| UnitCostFgn | decimal(28,10) | YES |  |
| ExtCost | decimal(28,10) | YES |  |
| ExtCostFgn | decimal(28,10) | YES |  |
| GLDesc | nvarchar(30) | YES |  |
| AddnlDesc | nvarchar(-1) | YES |  |
| HistSeqNum | int(10) | YES |  |
| TaxClass | tinyint(3) | YES |  |
| BinNum | nvarchar(10) | YES |  |
| ConversionFactor | decimal(28,10) | YES |  |
| LottedYN | bit | YES |  |
| InItemYN | bit | YES |  |
| GLAcctSales | nvarchar(255) | YES |  |
| TransHistId | nvarchar(10) | YES |  |
| ExtInc | decimal(28,10) | YES |  |
| GLAcctWIP | nvarchar(255) | YES |  |
| CustomerID | nvarchar(10) | YES |  |
| JobId | nvarchar(10) | YES |  |
| ProjName | nvarchar(30) | YES |  |
| PhaseId | nvarchar(10) | YES |  |
| PhaseName | nvarchar(30) | YES |  |
| TaskId | nvarchar(10) | YES |  |
| TaskName | nvarchar(30) | YES |  |
| UnitInc | decimal(28,10) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| VendorPartNumber | nvarchar(255) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| QtySeqNum_Ext | int(10) | YES |  |
| QtyStatus | int(10) | YES |  |
| QuantityID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblApTransHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| BatchId | nvarchar(6) | NO |  |
| WhseId | nvarchar(10) | YES |  |
| VendorId | nvarchar(10) | YES | Vendor identifier (FK to vendor table) |
| InvoiceNum | nvarchar(15) | YES |  |
| InvoiceDate | datetime | YES | Date invoice was created |
| TransType | smallint(5) | YES |  |
| PONum | nvarchar(25) | YES |  |
| DistCode | nvarchar(6) | NO |  |
| TermsCode | nvarchar(6) | NO |  |
| DueDate1 | datetime | YES |  |
| DueDate2 | datetime | YES |  |
| DueDate3 | datetime | YES |  |
| PmtAmt1 | decimal(28,10) | YES |  |
| PmtAmt2 | decimal(28,10) | YES |  |
| PmtAmt3 | decimal(28,10) | YES |  |
| Subtotal | decimal(28,10) | YES |  |
| SalesTax | decimal(28,10) | YES |  |
| Freight | decimal(28,10) | YES |  |
| Misc | decimal(28,10) | YES |  |
| CashDisc | decimal(28,10) | YES |  |
| PrepaidAmt | decimal(28,10) | YES |  |
| CurrencyId | nvarchar(6) | NO |  |
| ExchRate | decimal(28,10) | YES |  |
| PmtCurrencyId | nvarchar(6) | YES |  |
| PmtExchRate | decimal(28,10) | NO |  |
| PmtAmt1Fgn | decimal(28,10) | YES |  |
| PmtAmt2Fgn | decimal(28,10) | YES |  |
| PmtAmt3Fgn | decimal(28,10) | YES |  |
| SubtotalFgn | decimal(28,10) | YES |  |
| SalesTaxFgn | decimal(28,10) | YES |  |
| FreightFgn | decimal(28,10) | YES |  |
| MiscFgn | decimal(28,10) | YES |  |
| CashDiscFgn | decimal(28,10) | YES |  |
| PrepaidAmtFgn | decimal(28,10) | YES |  |
| CheckNum | nvarchar(10) | YES |  |
| CheckDate | datetime | YES |  |
| PostDate | datetime | YES |  |
| GLPeriod | smallint(5) | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| Ten99InvoiceYN | bit | YES |  |
| Status | tinyint(3) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| TaxGrpID | nvarchar(10) | NO |  |
| TaxableYn | bit | YES |  |
| Taxable | decimal(28,10) | YES |  |
| NonTaxable | decimal(28,10) | YES |  |
| TaxableFgn | decimal(28,10) | YES |  |
| NonTaxableFgn | decimal(28,10) | YES |  |
| TaxClassFreight | tinyint(3) | YES |  |
| TaxClassMisc | tinyint(3) | YES |  |
| TaxLocID1 | nvarchar(10) | YES |  |
| TaxAmt1 | decimal(28,10) | YES |  |
| TaxAmt1Fgn | decimal(28,10) | YES |  |
| TaxLocID2 | nvarchar(10) | YES |  |
| TaxAmt2 | decimal(28,10) | YES |  |
| TaxAmt2Fgn | decimal(28,10) | YES |  |
| TaxLocID3 | nvarchar(10) | YES |  |
| TaxAmt3 | decimal(28,10) | YES |  |
| TaxAmt3Fgn | decimal(28,10) | YES |  |
| TaxLocID4 | nvarchar(10) | YES |  |
| TaxAmt4 | decimal(28,10) | YES |  |
| TaxAmt4Fgn | decimal(28,10) | YES |  |
| TaxLocID5 | nvarchar(10) | YES |  |
| TaxAmt5 | decimal(28,10) | YES |  |
| TaxAmt5Fgn | decimal(28,10) | YES |  |
| TaxAdjClass | tinyint(3) | YES |  |
| TaxAdjLocID | nvarchar(10) | YES |  |
| TaxAdjAmt | decimal(28,10) | YES |  |
| TaxAdjAmtFgn | decimal(28,10) | YES |  |
| BankID | nvarchar(10) | YES |  |
| ChkGlPeriod | smallint(5) | YES |  |
| ChkFiscalYear | smallint(5) | YES |  |
| DiscDueDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| UID | bigint(19) | NO |  |
| TaxGrpID2 | nvarchar(10) | YES |  |

### tblApTransInvoiceTax

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| TaxLocID | nvarchar(10) | NO |  |
| TaxClass | tinyint(3) | NO |  |
| Level | tinyint(3) | NO |  |
| ExpAcct | nvarchar(255) | NO |  |
| TaxAmt | decimal(28,10) | YES |  |
| Refundable | decimal(28,10) | YES |  |
| Taxable | decimal(28,10) | YES |  |
| NonTaxable | decimal(28,10) | YES |  |
| RefundAcct | nvarchar(255) | YES |  |
| InvcNum | nvarchar(15) | YES |  |
| TaxAmtFgn | decimal(28,10) | YES |  |
| TaxableFgn | decimal(28,10) | YES |  |
| NonTaxableFgn | decimal(28,10) | YES |  |
| RefundableFgn | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| TaxGroupType | tinyint(3) | NO |  |
| LiabilityAccount | nvarchar(255) | YES |  |

### tblApTransLot

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtyFilled | decimal(28,10) | YES |  |
| QtyBkord | decimal(28,10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| QtySeqNum_Ext | int(10) | YES |  |
| QtyStatus | int(10) | YES |  |
| QuantityID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblApTransPc

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| Type | tinyint(3) | NO |  |
| ProjectDetailId | int(10) | NO |  |
| ActivityId | int(10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApTransSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| PriceUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| PriceUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CostUnitACV | decimal(28,10) | NO |  |
| QtyStatus | int(10) | YES |  |
| HistorySerID | bigint(19) | YES |  |

### tblApVendor
_Accounts Payable vendor master_

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| VendorID | nvarchar(10) | NO |  |
| Name | nvarchar(30) | YES |  |
| Contact | nvarchar(30) | YES |  |
| Addr1 | nvarchar(30) | YES |  |
| Addr2 | nvarchar(60) | YES |  |
| City | nvarchar(30) | YES |  |
| Region | nvarchar(10) | YES |  |
| Country | nvarchar(6) | NO |  |
| PostalCode | nvarchar(10) | YES |  |
| IntlPrefix | nvarchar(6) | YES |  |
| Phone | nvarchar(15) | YES |  |
| FAX | nvarchar(15) | YES |  |
| OurAcctNum | nvarchar(25) | YES |  |
| PayToName | nvarchar(30) | YES |  |
| PayToAttention | nvarchar(30) | YES |  |
| PayToAddr1 | nvarchar(30) | YES |  |
| PayToAddr2 | nvarchar(60) | YES |  |
| PayToCity | nvarchar(30) | YES |  |
| PayToRegion | nvarchar(10) | YES |  |
| PayToCountry | nvarchar(6) | YES |  |
| PayToPostalCode | nvarchar(10) | YES |  |
| PayToIntlPrefix | nvarchar(6) | YES |  |
| PayToPhone | nvarchar(15) | YES |  |
| Ten99FormCode | nvarchar(1) | NO |  |
| Ten99RecipientID | nvarchar(255) | YES |  |
| Ten99FieldIndicator | nvarchar(1) | YES |  |
| Ten99ForeignAddrYN | bit | YES |  |
| SecondTINNotYN | bit | YES |  |
| GLAcct | nvarchar(255) | YES |  |
| PriorityCode | nvarchar(1) | YES |  |
| VendorHoldYN | bit | YES |  |
| TempYN | bit | YES |  |
| VendorClass | nvarchar(6) | YES |  |
| TermsCode | nvarchar(6) | NO |  |
| DivisionCode | nvarchar(6) | YES |  |
| DistCode | nvarchar(6) | NO |  |
| TaxableYN | bit | YES |  |
| Memo | nvarchar(-1) | YES |  |
| CurrencyId | nvarchar(6) | NO |  |
| TaxGrpID | nvarchar(10) | NO |  |
| Email | nvarchar(255) | YES |  |
| Internet | nvarchar(255) | YES |  |
| LastPurchDate | datetime | YES |  |
| LastPurchNum | nvarchar(15) | YES |  |
| LastPmtDate | datetime | YES |  |
| LastCheckNum | nvarchar(10) | YES |  |
| LastPurchAmt | decimal(28,10) | NO |  |
| LastPmtAmt | decimal(28,10) | NO |  |
| GrossDue | decimal(28,10) | NO |  |
| Prepaid | decimal(28,10) | NO |  |
| DfltTransAllocId | nvarchar(10) | YES |  |
| Status | tinyint(3) | NO |  |
| DeliveryType | tinyint(3) | YES |  |
| BankAcctNum | nvarchar(255) | YES |  |
| MaskValue | nvarchar(4) | YES |  |
| RoutingCode | nvarchar(9) | YES |  |
| DefaultPayBankId | nvarchar(10) | YES |  |
| ChkOpt | tinyint(3) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| BankAccountType | tinyint(3) | NO |  |
| TaxPayerType1 | bigint(19) | YES |  |
| TaxPayerType2 | bigint(19) | YES |  |
| TaxID1 | nvarchar(255) | YES |  |
| TaxID2 | nvarchar(255) | YES |  |
| TaxGrpID2 | nvarchar(10) | YES |  |

### tblApVendorClass

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ClassID | nvarchar(6) | NO |  |
| Desc | nvarchar(25) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArCashRcptDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| RcptDetailID | int(10) | NO |  |
| RcptHeaderID | int(10) | NO |  |
| InvcNum | nvarchar(15) | NO |  |
| InvcType | smallint(5) | NO |  |
| OrgInvoiceID | int(10) | YES |  |
| DistCode | nvarchar(6) | YES |  |
| PmtAmt | decimal(28,10) | YES |  |
| Difference | decimal(28,10) | YES |  |
| PmtAmtFgn | decimal(28,10) | YES |  |
| DifferenceFgn | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| AdjAmt | decimal(28,10) | NO |  |
| AdjAmtFgn | decimal(28,10) | NO |  |

### tblArCashRcptDetailTax

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| RcptHeaderID | int(10) | NO |  |
| RcptDetailID | int(10) | NO |  |
| TaxLocID | nvarchar(10) | NO |  |
| TaxClass | tinyint(3) | NO |  |
| Level | tinyint(3) | NO |  |
| TaxAmt | decimal(28,10) | NO |  |
| TaxAmtFgn | decimal(28,10) | NO |  |
| Taxable | decimal(28,10) | NO |  |
| TaxableFgn | decimal(28,10) | NO |  |
| NonTaxable | decimal(28,10) | NO |  |
| NonTaxableFgn | decimal(28,10) | NO |  |
| LiabilityAcct | nvarchar(255) | YES |  |
| ExpenseAcct | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArCashRcptHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| RcptHeaderID | int(10) | NO |  |
| DepositID | nvarchar(6) | YES |  |
| BankID | nvarchar(10) | YES |  |
| PmtDate | datetime | YES |  |
| PmtAmt | decimal(28,10) | YES |  |
| AgingPd | smallint(5) | YES |  |
| CheckNum | nvarchar(10) | YES |  |
| CustId | nvarchar(10) | YES |  |
| GLAcct | nvarchar(255) | YES |  |
| GLPeriod | smallint(5) | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| PmtMethodId | nvarchar(10) | YES |  |
| CcHolder | nvarchar(30) | YES |  |
| CcNum | nvarchar(255) | YES |  |
| CcExpire | datetime | YES |  |
| CcAuth | nvarchar(255) | YES |  |
| Note | nvarchar(25) | YES |  |
| CurrencyID | nvarchar(6) | NO |  |
| ExchRate | decimal(28,10) | YES |  |
| InvcTransID | nvarchar(8) | YES |  |
| InvcAppID | nvarchar(10) | YES |  |
| SumHistPeriod | smallint(5) | YES |  |
| CcSecCode | nvarchar(6) | YES |  |
| BankName | nvarchar(30) | YES |  |
| BankRoutingCode | nvarchar(9) | YES |  |
| BankAcctNum | nvarchar(255) | YES |  |
| SourceId | uniqueidentifier | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| OrderState | tinyint(3) | NO |  |
| ExtPmtActivityID | bigint(19) | YES |  |

### tblArCommInvc

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| SalesRepID | nvarchar(3) | YES |  |
| CustId | nvarchar(10) | YES |  |
| InvcNum | nvarchar(15) | YES |  |
| InvcDate | datetime | YES |  |
| PctInvc | decimal(28,10) | YES |  |
| AmtLines | decimal(28,10) | YES |  |
| AmtTax | decimal(28,10) | YES |  |
| AmtFreight | decimal(28,10) | YES |  |
| AmtMisc | decimal(28,10) | YES |  |
| AmtPmt | decimal(28,10) | YES |  |
| AmtCogs | decimal(28,10) | YES |  |
| AmtAdjust | decimal(28,10) | YES |  |
| AmtPrepared | decimal(28,10) | YES |  |
| CommPaid | decimal(28,10) | YES |  |
| CompletedDate | datetime | YES |  |
| HoldYn | bit | YES |  |
| CommRateDtl | decimal(28,10) | YES |  |
| PctOfDtl | tinyint(3) | YES |  |
| BasedOnDtl | tinyint(3) | YES |  |
| PayLines | bit | YES |  |
| PayTax | bit | YES |  |
| PayFreight | bit | YES |  |
| PayMisc | bit | YES |  |
| AmtInvc | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArCust

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| CustId | nvarchar(10) | NO |  |
| CustName | nvarchar(30) | YES |  |
| Contact | nvarchar(25) | YES |  |
| Addr1 | nvarchar(50) | YES |  |
| Addr2 | nvarchar(60) | YES |  |
| City | nvarchar(30) | YES |  |
| Region | nvarchar(10) | YES |  |
| Country | nvarchar(6) | YES |  |
| PostalCode | nvarchar(10) | YES |  |
| ShipZone | nvarchar(2) | YES |  |
| IntlPrefix | nvarchar(6) | YES |  |
| Phone | nvarchar(15) | YES |  |
| Fax | nvarchar(15) | YES |  |
| Attn | nvarchar(30) | YES |  |
| ClassId | nvarchar(6) | YES |  |
| SalesRepId1 | nvarchar(3) | YES |  |
| SalesRepId2 | nvarchar(3) | YES |  |
| Rep1PctInvc | decimal(28,10) | YES |  |
| Rep2PctInvc | decimal(28,10) | YES |  |
| TermsCode | nvarchar(6) | NO |  |
| PmtMethod | nvarchar(10) | NO |  |
| GroupCode | nvarchar(1) | YES |  |
| StmtInvcCode | tinyint(3) | YES |  |
| AcctType | tinyint(3) | YES |  |
| PriceCode | nvarchar(10) | YES |  |
| DistCode | nvarchar(6) | NO |  |
| CalcFinch | bit | YES |  |
| CreditLimit | decimal(28,10) | YES |  |
| CreditHold | bit | YES |  |
| PartialShip | bit | YES |  |
| AutoCreditHold | bit | YES |  |
| TaxLocId | nvarchar(10) | NO |  |
| Taxable | bit | YES |  |
| TaxExemptId | nvarchar(20) | YES |  |
| CurrencyId | nvarchar(6) | NO |  |
| TerrId | nvarchar(10) | YES |  |
| CcCompYn | bit | YES |  |
| CustLevel | nvarchar(10) | YES |  |
| Email | nvarchar(255) | YES |  |
| Internet | nvarchar(255) | YES |  |
| NewFinch | decimal(28,10) | NO |  |
| UnpaidFinch | decimal(28,10) | NO |  |
| CurAmtDue | decimal(28,10) | NO |  |
| CurAmtDueFgn | decimal(28,10) | NO |  |
| BalAge1 | decimal(28,10) | NO |  |
| BalAge2 | decimal(28,10) | NO |  |
| BalAge3 | decimal(28,10) | NO |  |
| BalAge4 | decimal(28,10) | NO |  |
| UnapplCredit | decimal(28,10) | NO |  |
| FirstSaleDate | datetime | YES |  |
| LastSaleDate | datetime | YES |  |
| LastSaleAmt | decimal(28,10) | NO |  |
| LastSaleInvc | nvarchar(15) | YES |  |
| LastPayDate | datetime | YES |  |
| LastPayAmt | decimal(28,10) | NO |  |
| LastPayCheckNum | nvarchar(10) | YES |  |
| HighBal | decimal(28,10) | NO |  |
| CreditStatus | nvarchar(12) | YES |  |
| WebDisplInQtyYn | bit | NO |  |
| Phone1 | nvarchar(15) | YES |  |
| Phone2 | nvarchar(15) | YES |  |
| AllowCharge | bit | NO |  |
| Status | tinyint(3) | NO |  |
| BillToId | nvarchar(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| PONumberRequiredYn | bit | NO |  |
| TaxCertExpDate | datetime | YES |  |
| TaxPayerType1 | bigint(19) | YES |  |
| TaxPayerType2 | bigint(19) | YES |  |
| TaxID1 | nvarchar(255) | YES |  |
| TaxID2 | nvarchar(255) | YES |  |
| TaxGrpId2 | nvarchar(10) | YES |  |
| DUNSNumber | nvarchar(9) | YES |  |
| ShiptoId | nvarchar(10) | YES |  |
| TSCustomerEntityCode | nvarchar(25) | YES |  |
| ValidAddress | bit | NO |  |

### tblArCustClass

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ClassId | nvarchar(6) | NO |  |
| Desc | nvarchar(25) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArCustClassShelfLife

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| CustId | nvarchar(10) | NO |  |
| ClassCode | nvarchar(6) | NO |  |
| NumberOfDays | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArCustCofA

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| CustId | nvarchar(10) | NO |  |
| PrintTestDateYN | bit | NO |  |
| PrintTestPersonYN | bit | NO |  |
| PrintTargetYN | bit | NO |  |
| PrintRangeYN | bit | NO |  |
| PrintResultYN | bit | NO |  |
| PrintResultNoteYN | bit | NO |  |
| PrintExpDateYN | bit | NO |  |
| PrintCustPONumYN | bit | NO |  |
| PrintSONumYN | bit | NO |  |
| PrintShipQtyYN | bit | NO |  |
| PrintSampleIDNumYN | bit | NO |  |
| RequiredCofA | bit | NO |  |
| CofAForm | nvarchar(255) | YES |  |
| Logo | image(2147483647) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArCustItemCodeShelfLife

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| CustId | nvarchar(10) | NO |  |
| ItemCode | nvarchar(2) | NO |  |
| NumberOfDays | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArCustPmtMethod

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| CustId | nvarchar(10) | NO |  |
| PmtMethod | nvarchar(10) | NO |  |
| Descr | nvarchar(30) | YES |  |
| CcNum | nvarchar(255) | YES |  |
| CcName | nvarchar(30) | YES |  |
| CcExpire | datetime | YES |  |
| BankName | nvarchar(30) | YES |  |
| BankRoutingCode | nvarchar(9) | YES |  |
| BankAcctNum | nvarchar(255) | YES |  |
| MaskValue | nvarchar(4) | YES |  |
| CF | xml(-1) | YES |  |

### tblArCustRegistration

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| CustId | nvarchar(10) | NO |  |
| ShipToId | nvarchar(10) | YES |  |
| RegistrationCode | nvarchar(10) | NO |  |
| RegionCode | nvarchar(10) | NO |  |
| RegistrationNum | nvarchar(255) | YES |  |
| StartDate | datetime | YES |  |
| EndDate | datetime | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArCustShelfLife

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| CustId | nvarchar(10) | NO |  |
| ProductLine | nvarchar(12) | NO |  |
| NumberOfDays | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArDistCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| DistCode | nvarchar(6) | NO |  |
| Desc | nvarchar(25) | YES |  |
| GLAcctReceivables | nvarchar(255) | YES |  |
| GLAcctSalesTax | nvarchar(255) | YES |  |
| GLAcctFreight | nvarchar(255) | YES |  |
| GLAcctMisc | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| GLAcctDepositReceivables | nvarchar(255) | YES |  |
| GLAcctDepositReceivablesContra | nvarchar(255) | YES |  |

### tblArFormMsg

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| MsgId | nvarchar(10) | NO |  |
| Desc | nvarchar(50) | YES |  |
| ts | timestamp | YES |  |

### tblArHistAddress

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| CustId | nvarchar(10) | NO |  |
| Name | nvarchar(30) | YES |  |
| Contact | nvarchar(25) | YES |  |
| Attn | nvarchar(30) | YES |  |
| Address1 | nvarchar(50) | YES |  |
| Address2 | nvarchar(60) | YES |  |
| City | nvarchar(30) | YES |  |
| Region | nvarchar(10) | YES |  |
| Country | nvarchar(6) | YES |  |
| PostalCode | nvarchar(10) | YES |  |
| Phone | nvarchar(15) | YES |  |
| Fax | nvarchar(15) | YES |  |
| Email | nvarchar(255) | YES |  |
| Internet | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |

### tblArHistDeposit

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| CustId | nvarchar(10) | NO |  |
| InvcNum | nvarchar(15) | NO |  |
| CredMemNum | nvarchar(15) | YES |  |
| Amount | decimal(28,10) | NO |  |
| TermsCode | nvarchar(6) | YES |  |
| DistCode | nvarchar(6) | NO |  |
| FiscalPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| CurrencyId | nvarchar(6) | NO |  |
| Description | nvarchar(255) | NO | Item or line description |
| ExchRate | decimal(28,10) | NO |  |
| RecType | tinyint(3) | NO |  |
| Note | nvarchar(-1) | YES |  |
| GLAcctReceivablesDeposit | nvarchar(255) | NO |  |
| GLAcctReceivablesDepositContra | nvarchar(255) | NO |  |
| PostDate | datetime | NO |  |
| TransDate | datetime | NO |  |
| Source | tinyint(3) | NO |  |
| SourceId | nvarchar(255) | YES |  |
| ProjectName | nvarchar(10) | YES |  |
| ProjectDescription | nvarchar(30) | YES |  |
| PhaseId | nvarchar(10) | YES |  |
| PhaseDescription | nvarchar(30) | YES |  |
| TaskId | nvarchar(10) | YES |  |
| TaskDescription | nvarchar(30) | YES |  |
| PrintOption | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |

### tblArHistDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransID | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| ItemJob | tinyint(3) | YES |  |
| WhseId | nvarchar(10) | YES |  |
| PartId | nvarchar(24) | YES |  |
| JobId | nvarchar(10) | YES |  |
| PhaseId | nvarchar(10) | YES |  |
| JobCompleteYN | bit | YES |  |
| PartType | tinyint(3) | YES |  |
| Desc | nvarchar(255) | YES |  |
| AddnlDesc | nvarchar(-1) | YES |  |
| CatId | nvarchar(2) | YES |  |
| TaxClass | tinyint(3) | NO |  |
| AcctCode | nvarchar(6) | YES |  |
| GLAcctSales | nvarchar(255) | YES |  |
| GLAcctCOGS | nvarchar(255) | YES |  |
| GLAcctInv | nvarchar(255) | YES |  |
| QtyOrdSell | decimal(28,10) | YES |  |
| UnitsSell | nvarchar(5) | YES |  |
| UnitsBase | nvarchar(5) | YES |  |
| QtyShipSell | decimal(28,10) | YES |  |
| QtyShipBase | decimal(28,10) | YES |  |
| QtyBackordSell | decimal(28,10) | YES |  |
| PriceID | nvarchar(10) | YES |  |
| UnitPriceSell | decimal(28,10) | YES |  |
| UnitPriceSellFgn | decimal(28,10) | YES |  |
| UnitCostSell | decimal(28,10) | YES |  |
| UnitCostSellFgn | decimal(28,10) | YES |  |
| PriceExt | decimal(28,10) | YES |  |
| PriceExtFgn | decimal(28,10) | YES |  |
| CostExtFgn | decimal(28,10) | YES |  |
| CostExt | decimal(28,10) | YES |  |
| PromoID | nvarchar(10) | YES |  |
| ActShipDate | datetime | YES |  |
| EffectiveRate | decimal(28,10) | YES |  |
| OrigOrderQty | decimal(28,10) | YES |  |
| BinNum | nvarchar(10) | YES |  |
| ConversionFactor | decimal(28,10) | YES |  |
| LottedYN | bit | YES |  |
| InItemYN | bit | YES |  |
| HistSeqNum | int(10) | YES |  |
| ExtCost | decimal(28,10) | YES |  |
| ExtFinalInc | decimal(28,10) | YES |  |
| ExtOrigInc | decimal(28,10) | YES |  |
| TransHistId | nvarchar(10) | YES |  |
| TaskId | nvarchar(10) | YES |  |
| PhaseName | nvarchar(30) | YES |  |
| ProjName | nvarchar(30) | YES |  |
| ExtFinalIncFgn | decimal(28,10) | YES |  |
| TaskName | nvarchar(30) | YES |  |
| Kit | bit | YES |  |
| ReqShipDate | datetime | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep1Pct | decimal(28,10) | YES |  |
| Rep1CommRate | decimal(28,10) | YES |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep2Pct | decimal(28,10) | YES |  |
| Rep2CommRate | decimal(28,10) | YES |  |
| UnitCommBasis | decimal(28,10) | YES |  |
| UnitCommBasisFgn | decimal(28,10) | YES |  |
| PriceAdjType | tinyint(3) | YES |  |
| PriceAdjPct | decimal(28,10) | YES |  |
| PriceAdjAmt | decimal(28,10) | YES |  |
| PriceAdjAmtFgn | decimal(28,10) | YES |  |
| UnitPriceSellBasis | decimal(28,10) | YES |  |
| UnitPriceSellBasisFgn | decimal(28,10) | YES |  |
| BlanketDtlRef | int(10) | YES |  |
| ZeroPrint | bit | YES |  |
| LineSeq | int(10) | YES |  |
| BOLNum | nvarchar(17) | YES |  |
| GrpId | int(10) | YES |  |
| KitQty | decimal(28,10) | YES |  |
| OriCompQty | decimal(28,10) | YES |  |
| TotQtyOrdSell | decimal(28,10) | YES |  |
| TotQtyShipSell | decimal(28,10) | YES |  |
| Status | tinyint(3) | YES |  |
| ResCode | nvarchar(10) | YES |  |
| DropShipYn | bit | NO |  |
| ActivityType | tinyint(3) | YES |  |
| CF | xml(-1) | YES |  |
| CustomerPartNumber | nvarchar(255) | YES |  |
| ExtLocAID | nvarchar(10) | YES |  |
| ExtLocBID | nvarchar(10) | YES |  |
| QtySeqNum_Ext | int(10) | YES |  |
| QtyStatus | int(10) | YES |  |
| QuantityID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblArHistDetailAdj

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| IdAdj | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| PostRun | nvarchar(14) | NO |  |
| AdjDescription | nvarchar(35) | YES |  |
| AdjType | tinyint(3) | NO |  |
| AmountType | tinyint(3) | YES |  |
| AdjPercent | decimal(28,10) | YES |  |
| AdjAmount | decimal(28,10) | YES |  |
| AdjAmountFgn | decimal(28,10) | YES |  |
| GLAccount | nvarchar(255) | YES |  |
| PrintYN | bit | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArHistFinch

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| CustID | nvarchar(10) | NO |  |
| FinchDate | datetime | YES |  |
| FinchAmt | decimal(28,10) | YES |  |
| GLPeriod | smallint(5) | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| SumHistPeriod | smallint(5) | YES |  |
| CurrencyID | nvarchar(6) | YES |  |
| FinchAmtFgn | decimal(28,10) | YES |  |
| ExchRate | decimal(28,10) | YES |  |
| GLAcctFinch | nvarchar(255) | YES |  |
| GLAcctReceivables | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |

### tblArHistHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| TransType | smallint(5) | YES |  |
| VoidYn | bit | NO |  |
| BatchId | nvarchar(6) | YES |  |
| CustId | nvarchar(10) | YES |  |
| ShipToID | nvarchar(10) | YES |  |
| ShipToName | nvarchar(30) | YES |  |
| ShipToAddr1 | nvarchar(50) | YES |  |
| ShipToAddr2 | nvarchar(60) | YES |  |
| ShipToCity | nvarchar(30) | YES | Shipping destination city |
| ShipToRegion | nvarchar(10) | YES |  |
| ShipToCountry | nvarchar(6) | YES |  |
| ShipToPostalCode | nvarchar(10) | YES |  |
| ShipToPhone | nvarchar(24) | YES |  |
| ShipVia | nvarchar(50) | YES |  |
| TermsCode | nvarchar(6) | YES |  |
| TaxableYN | bit | YES |  |
| InvcNum | nvarchar(15) | YES |  |
| CredMemNum | nvarchar(15) | YES |  |
| PackNum | nvarchar(15) | YES |  |
| WhseId | nvarchar(10) | YES |  |
| OrderDate | datetime | YES | Date order was placed |
| ShipNum | nvarchar(30) | YES |  |
| ShipDate | datetime | YES | Date order was shipped |
| InvcDate | datetime | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep1Pct | decimal(28,10) | YES |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep2Pct | decimal(28,10) | YES |  |
| TaxOnFreight | bit | YES |  |
| TaxClassFreight | tinyint(3) | YES |  |
| TaxClassMisc | tinyint(3) | YES |  |
| PostDate | datetime | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| GLPeriod | smallint(5) | YES |  |
| TaxGrpID | nvarchar(10) | YES |  |
| TaxSubtotal | decimal(28,10) | YES |  |
| NonTaxSubtotal | decimal(28,10) | YES |  |
| SalesTax | decimal(28,10) | YES |  |
| Freight | decimal(28,10) | YES |  |
| Misc | decimal(28,10) | YES |  |
| TotCost | decimal(28,10) | YES |  |
| TotPmtAmt | decimal(28,10) | YES |  |
| TaxSubtotalFgn | decimal(28,10) | YES |  |
| NonTaxSubtotalFgn | decimal(28,10) | YES |  |
| SalesTaxFgn | decimal(28,10) | YES |  |
| FreightFgn | decimal(28,10) | YES |  |
| MiscFgn | decimal(28,10) | YES |  |
| TotCostFgn | decimal(28,10) | YES |  |
| TotPmtAmtFgn | decimal(28,10) | YES |  |
| PrintStatus | tinyint(3) | YES |  |
| CustPONum | nvarchar(25) | YES |  |
| DistCode | nvarchar(6) | YES |  |
| CurrencyID | nvarchar(6) | YES |  |
| ExchRate | decimal(28,10) | YES |  |
| CalcGainLoss | decimal(28,10) | YES |  |
| TotPmtGainLoss | decimal(28,10) | YES |  |
| DiscDueDate | datetime | YES |  |
| NetDueDate | datetime | YES |  |
| DiscAmt | decimal(28,10) | YES |  |
| DiscAmtFgn | decimal(28,10) | YES |  |
| SumHistPeriod | smallint(5) | YES |  |
| TaxAmtAdj | decimal(28,10) | YES |  |
| TaxAmtAdjFgn | decimal(28,10) | YES |  |
| TaxAdj | tinyint(3) | YES |  |
| TaxLocAdj | nvarchar(10) | YES |  |
| TaxClassAdj | tinyint(3) | YES |  |
| CustLevel | nvarchar(10) | YES |  |
| PODate | datetime | YES |  |
| ReqShipDate | datetime | YES |  |
| PickNum | nvarchar(15) | YES |  |
| Source | tinyint(3) | YES |  |
| SourceInfo | nvarchar(15) | YES |  |
| BillingPeriodFrom | datetime | YES |  |
| PMTransType | nvarchar(4) | YES |  |
| ProjItem | nvarchar(4) | YES |  |
| BillingPeriodThru | datetime | YES |  |
| BillingFormat | smallint(5) | YES |  |
| Rep1CommRate | decimal(28,10) | YES |  |
| Rep2CommRate | decimal(28,10) | YES |  |
| SoldToId | nvarchar(10) | YES |  |
| BlanketRef | int(10) | YES |  |
| SourceId | uniqueidentifier | NO |  |
| Notes | nvarchar(-1) | YES |  |
| ReturnDirectToStockYn | bit | NO |  |
| GLAcctReceivables | nvarchar(255) | YES |  |
| GLAcctSalesTax | nvarchar(255) | YES |  |
| GLAcctFreight | nvarchar(255) | YES |  |
| GLAcctMisc | nvarchar(255) | YES |  |
| GlAcctGainLoss | nvarchar(255) | YES |  |
| PrintOption | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ShipToAttn | nvarchar(30) | YES |  |
| ShipMethod | nvarchar(6) | YES |  |
| HistID | bigint(19) | NO |  |
| TaxGrpID2 | nvarchar(10) | YES |  |
| FreightTermID | bigint(19) | YES |  |
| FreightTerm | nvarchar(255) | YES |  |
| FreightAccountNumber | nvarchar(255) | YES |  |
| DeliverySurcharge | bit | NO |  |
| ResidentialYN | bit | NO |  |
| GlobalLocationNumber | nvarchar(13) | YES |  |
| TotalCharges | decimal(28,10) | NO |  |
| ActualWeight | decimal(28,10) | NO |  |
| ShipToFax | nvarchar(15) | YES |  |
| ShipToEmail | nvarchar(255) | YES |  |
| NumberOfPackage | int(10) | YES |  |
| ReqDeliveryDate | datetime | YES |  |
| LongitudeCoordinates | decimal(28,10) | YES |  |
| LatitudeCoordinates | decimal(28,10) | YES |  |
| ValidAddress | bit | NO |  |
| GeneralDelivery | bit | NO |  |
| Hold | bit | NO |  |
| TSCommit | bit | NO |  |

### tblArHistLot

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtyFilled | decimal(28,10) | YES |  |
| QtyBkord | decimal(28,10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ExtLocAID | nvarchar(10) | YES |  |
| ExtLocBID | nvarchar(10) | YES |  |
| QtySeqNum_Ext | int(10) | YES |  |
| QtyStatus | int(10) | YES |  |
| QuantityID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblArHistPmt

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| PostRun | nvarchar(14) | YES |  |
| CustId | nvarchar(10) | YES |  |
| TransId | nvarchar(8) | YES |  |
| VoidYn | bit | NO |  |
| InvcNum | nvarchar(15) | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep2Id | nvarchar(3) | YES |  |
| CheckNum | nvarchar(10) | YES |  |
| CcNum | nvarchar(255) | YES |  |
| CcHolder | nvarchar(30) | YES |  |
| BankID | nvarchar(10) | YES |  |
| DepNum | nvarchar(25) | YES |  |
| DistCode | nvarchar(6) | YES |  |
| PmtMethodId | nvarchar(10) | YES |  |
| CcAuth | nvarchar(255) | YES |  |
| GLRecvAcct | nvarchar(255) | YES |  |
| PmtDate | datetime | YES |  |
| DiffDisc | decimal(28,10) | YES |  |
| DiffDiscFgn | decimal(28,10) | YES |  |
| PmtAmt | decimal(28,10) | YES |  |
| PmtAmtFgn | decimal(28,10) | YES |  |
| PmtType | tinyint(3) | YES |  |
| GLPeriod | smallint(5) | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| CurrencyId | nvarchar(6) | YES |  |
| ExchRate | decimal(28,10) | YES |  |
| CalcGainLoss | decimal(28,10) | YES |  |
| SumHistPeriod | smallint(5) | YES |  |
| BankName | nvarchar(30) | YES |  |
| BankRoutingCode | nvarchar(9) | YES |  |
| BankAcctNum | nvarchar(255) | YES |  |
| RecType | tinyint(3) | NO |  |
| CcExpire | datetime | YES |  |
| Note | nvarchar(25) | YES |  |
| GlAcctGainLoss | nvarchar(255) | YES |  |
| GlAcctDebit | nvarchar(255) | YES |  |
| PostDate | datetime | YES |  |
| SourceId | uniqueidentifier | NO |  |
| CF | xml(-1) | YES |  |
| AdjAmt | decimal(28,10) | NO |  |
| AdjAmtFgn | decimal(28,10) | NO |  |

### tblArHistRecur

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| Source | tinyint(3) | NO |  |
| RecurId | nvarchar(8) | NO |  |
| CopyDate | datetime | NO |  |
| BillDate | datetime | YES |  |
| Amount | decimal(28,10) | NO |  |
| PostRun | nvarchar(14) | YES |  |
| TransId | nvarchar(8) | NO |  |
| UserId | nvarchar(20) | NO |  |
| CF | xml(-1) | YES |  |

### tblArHistSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| ExtLocAID | nvarchar(10) | YES |  |
| ExtLocBID | nvarchar(10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| PriceUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| PriceUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| HistorySerID | bigint(19) | YES |  |

### tblArHistShipDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ShipEntryNum | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| PostRun | nvarchar(14) | NO |  |
| EntryNum | int(10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArHistShipHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ShipEntryNum | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| PostRun | nvarchar(14) | NO |  |
| ShipNum | nvarchar(30) | YES |  |
| ShipDate | datetime | YES | Date order was shipped |
| UID | nvarchar(20) | YES |  |
| Source | tinyint(3) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArHistTax

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| TaxLocID | nvarchar(10) | NO |  |
| TaxClass | tinyint(3) | NO |  |
| Level | tinyint(3) | YES |  |
| TaxAmt | decimal(28,10) | YES |  |
| TaxAmtFgn | decimal(28,10) | YES |  |
| Taxable | decimal(28,10) | YES |  |
| TaxableFgn | decimal(28,10) | YES |  |
| NonTaxable | decimal(28,10) | YES |  |
| NonTaxableFgn | decimal(28,10) | YES |  |
| LiabilityAcct | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| TaxGroupType | tinyint(3) | NO |  |
| ExpenseAccount | nvarchar(255) | YES |  |

### tblArOpenInvoice

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| CustId | nvarchar(10) | YES |  |
| InvcNum | nvarchar(15) | YES |  |
| CredMemNum | nvarchar(15) | YES |  |
| RecType | smallint(5) | YES |  |
| Status | tinyint(3) | YES |  |
| DistCode | nvarchar(6) | YES |  |
| TermsCode | nvarchar(6) | YES |  |
| TransDate | datetime | YES |  |
| DiscDueDate | datetime | YES |  |
| NetDueDate | datetime | YES |  |
| Amt | decimal(28,10) | YES |  |
| AmtFgn | decimal(28,10) | YES |  |
| DiscAmt | decimal(28,10) | YES |  |
| DiscAmtFgn | decimal(28,10) | YES |  |
| PmtMethodId | nvarchar(10) | YES |  |
| CheckNum | nvarchar(10) | YES |  |
| JobId | nvarchar(10) | YES |  |
| CurrencyId | nvarchar(6) | YES |  |
| ExchRate | decimal(28,10) | YES |  |
| GlPeriod | smallint(5) | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| PhaseId | nvarchar(10) | YES |  |
| ProjId | nvarchar(10) | YES |  |
| PostRun | nvarchar(14) | YES |  |
| TransId | nvarchar(8) | YES |  |
| GainLossStatus | smallint(5) | YES |  |
| CustPONum | nvarchar(25) | YES |  |
| SourceApp | tinyint(3) | YES |  |
| AgingPeriod | tinyint(3) | NO |  |
| InvoiceID | int(10) | YES |  |
| AppliedAmount | decimal(28,10) | NO |  |
| AppliedDiscount | decimal(28,10) | NO |  |
| GainLossAmount | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArPaymentACH

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| BankID | nvarchar(10) | YES |  |
| TransmitDate | datetime | YES |  |
| CustID | nvarchar(10) | YES |  |
| CustomerName | nvarchar(30) | YES |  |
| CustomerBankName | nvarchar(30) | YES |  |
| CustomerRoutingCode | nvarchar(9) | YES |  |
| CustomerAccountNumber | nvarchar(255) | YES |  |
| CustomerAcctType | tinyint(3) | NO |  |
| PaymentAmount | decimal(28,10) | NO |  |
| PaymentDate | datetime | YES |  |
| PostRun | nvarchar(14) | YES |  |
| TransID | nvarchar(8) | YES |  |
| TransactionType | tinyint(3) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArPmtMethod

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PmtMethodID | nvarchar(10) | NO |  |
| Desc | nvarchar(30) | YES |  |
| PmtType | smallint(5) | YES |  |
| GLAcctDebit | nvarchar(255) | YES |  |
| BankId | nvarchar(10) | YES |  |
| CustId | nvarchar(10) | YES |  |
| OpenDrawer | bit | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CurrencyID | nvarchar(6) | YES |  |
| Status | tinyint(3) | NO |  |
| MobileEnabled | bit | NO |  |
| MobileDescription | nvarchar(255) | YES |  |
| MobileImage | varbinary(-1) | YES |  |

### tblArRecurDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| RecurId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| LineSeq | int(10) | YES |  |
| LocId | nvarchar(10) | YES |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| Descr | nvarchar(255) | YES |  |
| CatId | nvarchar(2) | YES |  |
| TaxClass | tinyint(3) | NO |  |
| PriceId | nvarchar(10) | YES |  |
| PromoId | nvarchar(10) | YES |  |
| AcctCode | nvarchar(2) | YES |  |
| GLAcctSales | nvarchar(255) | YES |  |
| GLAcctCOGS | nvarchar(255) | YES |  |
| GLAcctInv | nvarchar(255) | YES |  |
| Quantity | decimal(28,10) | NO |  |
| Units | nvarchar(5) | YES |  |
| UnitPrice | decimal(28,10) | NO | Price per unit |
| UnitCost | decimal(28,10) | NO |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep1Pct | decimal(28,10) | NO |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep2Pct | decimal(28,10) | NO |  |
| UnitCommBasis | decimal(28,10) | YES |  |
| AddnlDescr | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CustomerPartNumber | nvarchar(255) | YES |  |

### tblArRecurHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| RecurId | nvarchar(8) | NO |  |
| RunCode | nvarchar(6) | NO |  |
| RecurType | tinyint(3) | NO |  |
| StartingDate | datetime | YES |  |
| EndingDate | datetime | YES |  |
| LocId | nvarchar(10) | YES |  |
| CurrencyId | nvarchar(6) | YES |  |
| CustId | nvarchar(10) | NO |  |
| SoldToId | nvarchar(10) | YES |  |
| CustLevel | nvarchar(10) | YES |  |
| ShipToId | nvarchar(10) | YES |  |
| ShipToName | nvarchar(30) | YES |  |
| ShipToAddr1 | nvarchar(30) | YES |  |
| ShipToAddr2 | nvarchar(60) | YES |  |
| ShipToCity | nvarchar(30) | YES | Shipping destination city |
| ShipToRegion | nvarchar(10) | YES |  |
| ShipToCountry | nvarchar(6) | YES |  |
| ShipToPostalCode | nvarchar(10) | YES |  |
| ShipNum | nvarchar(30) | YES |  |
| ShipVia | nvarchar(50) | YES |  |
| TermsCode | nvarchar(6) | NO |  |
| DistCode | nvarchar(6) | NO |  |
| TaxableYN | bit | NO |  |
| PoDate | datetime | YES |  |
| CustPoNum | nvarchar(25) | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep1Pct | decimal(28,10) | NO |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep2Pct | decimal(28,10) | NO |  |
| TaxClassFreight | tinyint(3) | NO |  |
| TaxGrpId | nvarchar(10) | NO |  |
| TaxClassMisc | tinyint(3) | NO |  |
| Freight | decimal(28,10) | NO |  |
| Misc | decimal(28,10) | NO |  |
| TaxAmtAdj | decimal(28,10) | NO |  |
| TaxAdj | tinyint(3) | NO |  |
| TaxLocAdj | nvarchar(10) | YES |  |
| TaxClassAdj | tinyint(3) | NO |  |
| BillType | tinyint(3) | NO |  |
| BillInterval | int(10) | NO |  |
| NextBillDate | datetime | YES |  |
| LastBillDate | datetime | YES |  |
| PmtMethodId | nvarchar(10) | YES |  |
| CCNum | nvarchar(255) | YES |  |
| CCHolder | nvarchar(30) | YES |  |
| CCExpire | datetime | YES |  |
| CCAuth | nvarchar(255) | YES |  |
| BankName | nvarchar(30) | YES |  |
| BankAcctNum | nvarchar(255) | YES |  |
| BankRoutingCode | nvarchar(9) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ShipToAttn | nvarchar(30) | YES |  |
| ShipMethod | nvarchar(6) | YES |  |
| ExtPmtActivityID | bigint(19) | YES |  |
| TaxGrpID2 | nvarchar(10) | YES |  |
| FreightTermID | bigint(19) | YES |  |
| FreightAccountNumber | nvarchar(255) | YES |  |
| DeliverySurcharge | bit | NO |  |
| ResidentialYN | bit | NO |  |
| GlobalLocationNumber | nvarchar(13) | YES |  |

### tblArRoute

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Route | nvarchar(16) | NO |  |
| Description | nvarchar(60) | YES | Item or line description |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArSalesAcct

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| AcctCode | nvarchar(2) | NO |  |
| Desc | nvarchar(35) | YES |  |
| GlAcctSales | nvarchar(255) | YES |  |
| GlAcctCOGS | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArSalesRep

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SalesRepID | nvarchar(3) | NO |  |
| Name | nvarchar(30) | YES |  |
| Addr1 | nvarchar(30) | YES |  |
| Addr2 | nvarchar(60) | YES |  |
| City | nvarchar(30) | YES |  |
| Region | nvarchar(10) | YES |  |
| Country | nvarchar(6) | YES |  |
| PostalCode | nvarchar(10) | YES |  |
| IntlPrefix | nvarchar(6) | YES |  |
| Phone | nvarchar(15) | YES |  |
| Fax | nvarchar(15) | YES |  |
| EmplId | nvarchar(11) | YES |  |
| RunCode | nvarchar(10) | YES |  |
| CommRate | decimal(28,10) | YES |  |
| PctOf | tinyint(3) | YES |  |
| BasedOn | tinyint(3) | YES |  |
| PayOnLineItems | bit | YES |  |
| PayOnSalesTax | bit | YES |  |
| PayOnFreight | bit | YES |  |
| PayOnMisc | bit | YES |  |
| PTDSales | decimal(28,10) | YES |  |
| YTDSales | decimal(28,10) | YES |  |
| LastSalesDate | datetime | YES |  |
| Email | nvarchar(255) | YES |  |
| Internet | nvarchar(255) | YES |  |
| PayVia | tinyint(3) | NO |  |
| EarnCode | nvarchar(3) | YES |  |
| VendorId | nvarchar(10) | YES | Vendor identifier (FK to vendor table) |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArSalesRepComm

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| SalesRepID | nvarchar(3) | NO |  |
| CommType | tinyint(3) | NO |  |
| RefID | nvarchar(24) | YES |  |
| CommRate | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArSalesRepSec

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| SalesRepID | nvarchar(3) | NO |  |
| SecSalesRepID | nvarchar(3) | NO |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArShipMethod

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ShipMethodID | nvarchar(6) | NO |  |
| Desc | nvarchar(50) | YES |  |
| OnlineTrackYn | bit | NO |  |
| InternetPath | nvarchar(255) | YES |  |
| HoldingCharacters | nvarchar(10) | YES |  |
| Additional1 | nvarchar(50) | YES |  |
| Additional2 | nvarchar(50) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ShipperID | bigint(19) | YES |  |
| MaxContainerValue | decimal(28,10) | YES |  |
| MaxContainerWeight | decimal(28,10) | YES |  |
| MaxShipValue | decimal(28,10) | YES |  |
| MaxShipWeight | decimal(28,10) | YES |  |
| ServiceCode | nvarchar(10) | YES |  |
| EDISCAC | nvarchar(4) | YES |  |
| Routed | tinyint(3) | YES |  |

### tblArShipTo

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| CustId | nvarchar(10) | NO |  |
| ShiptoId | nvarchar(10) | NO |  |
| ShiptoName | nvarchar(30) | YES |  |
| Addr1 | nvarchar(50) | YES |  |
| Addr2 | nvarchar(60) | YES |  |
| City | nvarchar(30) | YES |  |
| Region | nvarchar(10) | YES |  |
| Country | nvarchar(6) | YES |  |
| PostalCode | nvarchar(10) | YES |  |
| IntlPrefix | nvarchar(6) | YES |  |
| Phone | nvarchar(15) | YES |  |
| Fax | nvarchar(15) | YES |  |
| Attn | nvarchar(30) | YES |  |
| ShipVia | nvarchar(50) | YES |  |
| TaxLocID | nvarchar(10) | YES |  |
| TerrId | nvarchar(10) | YES |  |
| DistCode | nvarchar(6) | YES |  |
| Email | nvarchar(255) | YES |  |
| Internet | nvarchar(255) | YES |  |
| AddressType | tinyint(3) | YES |  |
| Phone1 | nvarchar(15) | YES |  |
| Phone2 | nvarchar(15) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep1PctInvc | decimal(28,10) | NO |  |
| Rep2PctInvc | decimal(28,10) | NO |  |
| ShipMethod | nvarchar(6) | YES |  |
| TaxGrpId2 | nvarchar(10) | YES |  |
| FreightTermID | bigint(19) | YES |  |
| FreightAccountNumber | nvarchar(255) | YES |  |
| DeliverySurcharge | bit | NO |  |
| ResidentialYN | bit | NO |  |
| GlobalLocationNumber | nvarchar(13) | YES |  |
| EDIShipToCode | nvarchar(50) | YES |  |
| EDIDfltLocId | nvarchar(10) | YES |  |
| EDIShipLeadDays | int(10) | YES |  |
| LongitudeCoordinates | decimal(28,10) | YES |  |
| LatitudeCoordinates | decimal(28,10) | YES |  |
| ValidAddress | bit | NO |  |

### tblArTermsCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TermsCode | nvarchar(6) | NO |  |
| Desc | nvarchar(15) | YES |  |
| DiscPct | decimal(28,10) | YES |  |
| DiscDayOfMonth | bit | YES |  |
| DiscDays | smallint(5) | YES |  |
| DiscMinDays | smallint(5) | YES |  |
| NetDueDays | smallint(5) | YES |  |
| NetDueDayOfMonth | bit | YES |  |
| NetDueMinDays | smallint(5) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArTransCat

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SalesCatId | nvarchar(3) | NO |  |
| ItemCatId | nvarchar(3) | NO |  |
| Desc | nvarchar(35) | YES |  |
| GlAcctSales | nvarchar(255) | NO |  |
| GlAcctCOGS | nvarchar(255) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArTransDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransID | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| ItemJob | tinyint(3) | YES |  |
| WhseId | nvarchar(10) | YES |  |
| PartId | nvarchar(24) | YES |  |
| JobId | nvarchar(10) | YES |  |
| PhaseId | nvarchar(10) | YES |  |
| JobCompleteYN | bit | YES |  |
| Desc | nvarchar(255) | YES |  |
| LottedYn | bit | YES |  |
| PartType | tinyint(3) | YES |  |
| AddnlDesc | nvarchar(-1) | YES |  |
| CatId | nvarchar(2) | YES |  |
| TaxClass | tinyint(3) | YES |  |
| AcctCode | nvarchar(2) | YES |  |
| GLAcctSales | nvarchar(255) | YES |  |
| GLAcctCOGS | nvarchar(255) | YES |  |
| GLAcctInv | nvarchar(255) | YES |  |
| QtyOrdSell | decimal(28,10) | YES |  |
| UnitsSell | nvarchar(5) | YES |  |
| UnitsBase | nvarchar(5) | YES |  |
| QtyShipBase | decimal(28,10) | YES |  |
| QtyShipSell | decimal(28,10) | YES |  |
| QtyBackordSell | decimal(28,10) | YES |  |
| PriceCode | nvarchar(10) | YES |  |
| UnitPriceSell | decimal(28,10) | YES |  |
| UnitCostSell | decimal(28,10) | YES |  |
| UnitPriceSellFgn | decimal(28,10) | YES |  |
| UnitCostSellFgn | decimal(28,10) | YES |  |
| PriceExt | decimal(28,10) | YES |  |
| PriceExtFgn | decimal(28,10) | YES |  |
| CostExtFgn | decimal(28,10) | YES |  |
| CostExt | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| ExtCost | decimal(28,10) | YES |  |
| ExtFinalInc | decimal(28,10) | YES |  |
| ExtOrigInc | decimal(28,10) | YES |  |
| TransHistId | nvarchar(10) | YES |  |
| TaskId | nvarchar(10) | YES |  |
| PhaseName | nvarchar(30) | YES |  |
| ProjName | nvarchar(30) | YES |  |
| ExtFinalIncFgn | decimal(28,10) | YES |  |
| TaskName | nvarchar(30) | YES |  |
| QtySeqNum | int(10) | YES |  |
| ReqShipDate | datetime | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep1Pct | decimal(28,10) | YES |  |
| Rep1CommRate | decimal(28,10) | YES |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep2Pct | decimal(28,10) | YES |  |
| Rep2CommRate | decimal(28,10) | YES |  |
| UnitCommBasis | decimal(28,10) | YES |  |
| UnitCommBasisFgn | decimal(28,10) | YES |  |
| PriceAdjType | tinyint(3) | YES |  |
| PriceAdjPct | decimal(28,10) | YES |  |
| PriceAdjAmt | decimal(28,10) | YES |  |
| PriceAdjAmtFgn | decimal(28,10) | YES |  |
| UnitPriceSellBasis | decimal(28,10) | YES |  |
| UnitPriceSellBasisFgn | decimal(28,10) | YES |  |
| ZeroPrint | bit | YES |  |
| LineSeq | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CustomerPartNumber | nvarchar(255) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| QtySeqNum_Ext | int(10) | YES |  |
| QtyStatus | int(10) | YES |  |
| QuantityID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblArTransHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| TransType | smallint(5) | YES |  |
| VoidYn | bit | NO |  |
| BatchId | nvarchar(6) | NO |  |
| CustId | nvarchar(10) | NO |  |
| ShipToID | nvarchar(10) | YES |  |
| ShipToName | nvarchar(30) | YES |  |
| ShipToAddr1 | nvarchar(50) | YES |  |
| ShipToAddr2 | nvarchar(60) | YES |  |
| ShipToCity | nvarchar(30) | YES | Shipping destination city |
| ShipToRegion | nvarchar(10) | YES |  |
| ShipToCountry | nvarchar(6) | YES |  |
| ShipToPostalCode | nvarchar(10) | YES |  |
| ShipVia | nvarchar(50) | YES |  |
| TermsCode | nvarchar(6) | NO |  |
| TaxableYN | bit | YES |  |
| InvcNum | nvarchar(15) | YES |  |
| OrgInvcNum | nvarchar(15) | YES |  |
| OrgInvoiceID | int(10) | YES |  |
| WhseId | nvarchar(10) | YES |  |
| OrderDate | datetime | YES | Date order was placed |
| ShipNum | nvarchar(30) | YES |  |
| ShipDate | datetime | YES | Date order was shipped |
| InvcDate | datetime | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep1Pct | decimal(28,10) | YES |  |
| Rep1CommRate | decimal(28,10) | YES |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep2Pct | decimal(28,10) | YES |  |
| Rep2CommRate | decimal(28,10) | YES |  |
| TaxOnFreight | bit | YES |  |
| TaxClassFreight | tinyint(3) | YES |  |
| TaxClassMisc | tinyint(3) | YES |  |
| PostDate | datetime | YES |  |
| GLPeriod | smallint(5) | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| TaxGrpID | nvarchar(10) | NO |  |
| TaxSubtotal | decimal(28,10) | YES |  |
| NonTaxSubtotal | decimal(28,10) | YES |  |
| SalesTax | decimal(28,10) | YES |  |
| Freight | decimal(28,10) | YES |  |
| Misc | decimal(28,10) | YES |  |
| TotCost | decimal(28,10) | YES |  |
| TaxSubtotalFgn | decimal(28,10) | YES |  |
| NonTaxSubtotalFgn | decimal(28,10) | YES |  |
| SalesTaxFgn | decimal(28,10) | YES |  |
| FreightFgn | decimal(28,10) | YES |  |
| MiscFgn | decimal(28,10) | YES |  |
| TotCostFgn | decimal(28,10) | YES |  |
| PrintStatus | tinyint(3) | YES |  |
| CustPONum | nvarchar(25) | YES |  |
| DistCode | nvarchar(6) | NO |  |
| CurrencyID | nvarchar(6) | NO |  |
| ExchRate | decimal(28,10) | YES |  |
| DiscDueDate | datetime | YES |  |
| NetDueDate | datetime | YES |  |
| DiscAmt | decimal(28,10) | YES |  |
| DiscAmtFgn | decimal(28,10) | YES |  |
| TaxAmtAdj | decimal(28,10) | YES |  |
| TaxAmtAdjFgn | decimal(28,10) | YES |  |
| TaxAdj | tinyint(3) | YES |  |
| TaxLocAdj | nvarchar(10) | YES |  |
| TaxClassAdj | tinyint(3) | YES |  |
| SourceId | uniqueidentifier | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ShipToAttn | nvarchar(30) | YES |  |
| ShipMethod | nvarchar(6) | YES |  |
| TaxGrpID2 | nvarchar(10) | YES |  |
| LongitudeCoordinates | decimal(28,10) | YES |  |
| LatitudeCoordinates | decimal(28,10) | YES |  |
| ValidAddress | bit | NO |  |
| GeneralDelivery | bit | NO |  |
| Hold | bit | NO |  |

### tblArTransLot

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtyFilled | decimal(28,10) | YES |  |
| QtyBkord | decimal(28,10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| QtySeqNum_Ext | int(10) | YES |  |
| QtyStatus | int(10) | YES |  |
| QuantityID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblArTransPmt

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PmtNum | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| DepositId | nvarchar(6) | NO |  |
| LinkId | int(10) | NO |  |
| PmtMethodId | nvarchar(10) | NO |  |
| PmtDate | datetime | YES |  |
| PmtAmt | decimal(28,10) | YES |  |
| PmtAmtFgn | decimal(28,10) | YES |  |
| CurrencyId | nvarchar(6) | NO |  |
| ExchRate | decimal(28,10) | YES |  |
| CalcGainLoss | decimal(28,10) | YES |  |
| GlAcctGainLoss | nvarchar(255) | YES |  |
| GlAcctReceivables | nvarchar(255) | YES |  |
| GlPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| CheckNum | nvarchar(10) | YES |  |
| CcNum | nvarchar(255) | YES |  |
| CcHolder | nvarchar(30) | YES |  |
| CcExpire | datetime | YES |  |
| CcAuth | nvarchar(255) | YES |  |
| CcSecCode | nvarchar(6) | YES |  |
| BankName | nvarchar(30) | YES |  |
| BankRoutingCode | nvarchar(9) | YES |  |
| BankAcctNum | nvarchar(255) | YES |  |
| Note | nvarchar(25) | YES |  |
| PostedYn | bit | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ExtPmtActivityID | bigint(19) | YES |  |

### tblArTransSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| PriceUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| PriceUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CostUnitACV | decimal(28,10) | NO |  |
| HistorySerID | bigint(19) | YES |  |

### tblArTransTax

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| TaxLocID | nvarchar(10) | NO |  |
| TaxClass | tinyint(3) | NO |  |
| Level | tinyint(3) | YES |  |
| TaxAmt | decimal(28,10) | YES |  |
| TaxAmtFgn | decimal(28,10) | YES |  |
| Taxable | decimal(28,10) | YES |  |
| TaxableFgn | decimal(28,10) | YES |  |
| NonTaxable | decimal(28,10) | YES |  |
| NonTaxableFgn | decimal(28,10) | YES |  |
| LiabilityAcct | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| TaxGroupType | tinyint(3) | NO |  |
| ExpenseAccount | nvarchar(255) | YES |  |

### tblGlAcctClass

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| AcctClassId | smallint(5) | NO |  |
| Desc | nvarchar(30) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAcctDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| AcctId | nvarchar(255) | NO |  |
| Year | smallint(5) | NO |  |
| Period | smallint(5) | NO | Fiscal period (month 1-12) |
| Actual | decimal(28,3) | NO |  |
| ActualBase | decimal(28,3) | NO |  |
| Budget | decimal(28,3) | NO |  |
| Forecast | decimal(28,3) | NO |  |
| Balance | decimal(28,3) | NO | Account balance |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAcctDtlBudFrcst

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| BFAcctDtlRef | int(10) | NO |  |
| AcctID | nvarchar(255) | NO |  |
| BFRef | int(10) | NO |  |
| GlPeriod | smallint(5) | NO |  |
| GlYear | smallint(5) | NO |  |
| Amount | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAcctHdr

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| AcctId | nvarchar(255) | NO |  |
| Desc | nvarchar(30) | YES |  |
| AcctTypeId | smallint(5) | YES |  |
| BalType | smallint(5) | YES |  |
| ClearToAcct | nvarchar(255) | YES |  |
| ClearToStep | tinyint(3) | YES |  |
| ConsolToAcct | nvarchar(255) | YES |  |
| ConsolToStep | tinyint(3) | YES |  |
| Status | tinyint(3) | NO |  |
| CurrencyID | nvarchar(6) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAcctMask

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| CompId | nvarchar(3) | NO |  |
| CurYear | smallint(5) | YES |  |
| MaskFormat | nvarchar(512) | YES |  |
| MaskInput | nvarchar(512) | YES |  |
| NumSegs | tinyint(3) | YES |  |
| FillChar | nvarchar(1) | YES |  |
| Case | nvarchar(1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAcctMaskSegment

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Number | int(10) | NO |  |
| Mask | nvarchar(12) | YES |  |
| Length | tinyint(3) | NO |  |
| Description | nvarchar(20) | YES | Item or line description |
| Abbreviation | nvarchar(4) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAcctType

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| AcctTypeId | smallint(5) | NO |  |
| Desc | nvarchar(30) | YES |  |
| AcctClassId | smallint(5) | NO |  |
| AcctCode | smallint(5) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocCompDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SegType | nvarchar(2) | NO |  |
| SegId | nvarchar(255) | NO |  |
| ToCompId | nchar(3) | NO |  |
| AcctIdCredit | nvarchar(255) | NO |  |
| AcctIdDebit | nvarchar(255) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocCompHdr

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| SegType | nvarchar(2) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| AcctId | nvarchar(255) | NO |  |
| AllocToAcctId | nvarchar(255) | NO |  |
| AllocPct | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocHdr

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| AcctId | nvarchar(255) | NO |  |
| Desc | nvarchar(30) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocPdCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| Description | nvarchar(255) | NO | Item or line description |
| Status | tinyint(3) | NO |  |
| EffectiveDate | datetime | YES |  |
| ExpirationDate | datetime | YES |  |
| SourceType | tinyint(3) | NO |  |
| DistType | tinyint(3) | NO |  |
| RecipientType | tinyint(3) | NO |  |
| AllocBasis | tinyint(3) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocPdCodeDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| AllocCodeID | bigint(19) | NO |  |
| DetailType | tinyint(3) | NO |  |
| Sequence | bigint(19) | NO |  |
| AccountID | nvarchar(255) | NO |  |
| AltAccountID | nvarchar(255) | YES |  |
| AllocType | tinyint(3) | YES |  |
| AllocAmount | decimal(28,10) | YES |  |
| AllocLimit | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocPdCodeSegment

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| AllocCodeID | bigint(19) | NO |  |
| DetailType | tinyint(3) | NO |  |
| Sequence | bigint(19) | NO |  |
| SegmentID | nvarchar(12) | NO |  |
| AltSegmentID | nvarchar(12) | YES |  |
| AllocType | tinyint(3) | YES |  |
| AllocAmount | decimal(28,10) | YES |  |
| AllocLimit | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocPdGroup

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| Description | nvarchar(255) | NO | Item or line description |
| Status | tinyint(3) | NO |  |
| EffectiveDate | datetime | YES |  |
| ExpirationDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocPdGroupCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| AllocGroupID | bigint(19) | NO |  |
| AllocCodeID | bigint(19) | NO |  |
| Sequence | bigint(19) | NO |  |
| UsageType | tinyint(3) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocTransDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransAllocId | nvarchar(10) | NO |  |
| Counter | int(10) | NO |  |
| Segments | nvarchar(255) | YES |  |
| AllocPct | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocTransHdr

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransAllocId | nvarchar(10) | NO |  |
| Desc | nvarchar(30) | YES |  |
| ExpDate | datetime | YES |  |
| SegmentFlags | nvarchar(255) | NO |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |

### tblGlGainLoss

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | int(10) | NO |  |
| EntryDate | datetime | YES |  |
| TransDate | datetime | YES |  |
| PostRun | nvarchar(14) | YES |  |
| AcctIDOffset | nvarchar(255) | NO |  |
| AcctIDGainLoss | nvarchar(255) | NO |  |
| AmountOffset | decimal(28,3) | YES |  |
| AmountGainLoss | decimal(28,3) | YES |  |
| AmountBase | decimal(28,3) | YES |  |
| FiscalPeriod | smallint(5) | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| FunctionID | nvarchar(10) | YES |  |
| SourceCode | nvarchar(2) | YES |  |
| LinkPostRun | nvarchar(14) | YES |  |
| LinkID | nvarchar(15) | YES |  |
| LinkIDSub | nvarchar(15) | YES |  |
| LinkIDSubLine | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlJrnl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| EntryNum | int(10) | NO |  |
| CompId | nvarchar(3) | YES |  |
| EntryDate | datetime | YES |  |
| TransDate | datetime | YES |  |
| PostedYn | smallint(5) | YES |  |
| Desc | nvarchar(512) | YES |  |
| SourceCode | nvarchar(2) | YES |  |
| Reference | nvarchar(15) | YES |  |
| AcctId | nvarchar(255) | NO |  |
| DebitAmt | decimal(28,3) | YES |  |
| CreditAmt | decimal(28,3) | YES |  |
| Period | smallint(5) | YES | Fiscal period (month 1-12) |
| Year | smallint(5) | YES |  |
| AllocateYn | bit | YES |  |
| ChkRecon | bit | YES |  |
| CashFlow | bit | YES |  |
| LinkID | nvarchar(255) | YES |  |
| LinkIDSub | nvarchar(15) | YES |  |
| LinkIDSubLine | int(10) | YES |  |
| PostRun | nvarchar(14) | YES |  |
| ExchRate | decimal(28,18) | YES |  |
| CurrencyID | nvarchar(6) | YES |  |
| DebitAmtFgn | decimal(28,3) | NO |  |
| CreditAmtFgn | decimal(28,3) | NO |  |
| URG | bit | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlJrnlHist

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| EntryNum | int(10) | YES |  |
| CompId | nvarchar(3) | YES |  |
| EntryDate | datetime | YES |  |
| TransDate | datetime | YES |  |
| PostedYn | smallint(5) | YES |  |
| Desc | nvarchar(512) | YES |  |
| SourceCode | nvarchar(2) | YES |  |
| Reference | nvarchar(15) | YES |  |
| AcctId | nvarchar(255) | YES |  |
| DebitAmt | decimal(28,3) | YES |  |
| CreditAmt | decimal(28,3) | YES |  |
| Period | smallint(5) | YES | Fiscal period (month 1-12) |
| Year | smallint(5) | YES |  |
| AllocateYn | bit | YES |  |
| ChkRecon | bit | YES |  |
| CashFlow | bit | YES |  |
| LinkID | nvarchar(255) | YES |  |
| LinkIDSub | nvarchar(15) | YES |  |
| LinkIDSubLine | int(10) | YES |  |
| PostRun | nvarchar(14) | YES |  |
| ExchRate | decimal(28,18) | YES |  |
| CurrencyID | nvarchar(6) | YES |  |
| DebitAmtFgn | decimal(28,3) | NO |  |
| CreditAmtFgn | decimal(28,3) | NO |  |
| URG | bit | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlRecurDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| GroupId | nvarchar(10) | NO |  |
| LineNum | real(24) | NO |  |
| AcctNum | nvarchar(255) | NO |  |
| Desc | nvarchar(30) | YES |  |
| DebitAmt | decimal(28,3) | YES |  |
| CreditAmt | decimal(28,3) | YES |  |
| Alloc | bit | YES |  |
| SourceCode | nvarchar(2) | YES |  |
| Reference | nvarchar(15) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlRecurHdr

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| GroupId | nvarchar(10) | NO |  |
| Desc | nvarchar(25) | YES |  |
| Template | bit | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlSegment

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Number | int(10) | NO |  |
| Id | nvarchar(12) | NO |  |
| Description | nvarchar(25) | YES | Item or line description |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlTrans

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | uniqueidentifier | NO |  |
| EntryDate | datetime | NO |  |
| TransDate | datetime | NO |  |
| Descr | nvarchar(30) | YES |  |
| SourceCode | nvarchar(2) | YES |  |
| Reference | nvarchar(15) | YES |  |
| AcctId | nvarchar(255) | YES |  |
| CurrencyId | nvarchar(6) | NO |  |
| ExchRate | decimal(28,18) | NO |  |
| DebitAmountFgn | decimal(28,3) | NO |  |
| CreditAmountFgn | decimal(28,3) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| FiscalPeriod | smallint(5) | NO |  |
| AllocateYn | bit | NO |  |
| ChkRecon | bit | NO |  |
| CashFlow | bit | NO |  |
| UserId | nvarchar(20) | NO |  |
| AllocParentId | uniqueidentifier | YES |  |
| LineSequence | int(10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| BatchId | nvarchar(6) | NO |  |

### tblInABCClass

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ABCClassCode | nvarchar(10) | NO |  |
| Description | nvarchar(255) | YES | Item or line description |
| SeqNum | int(10) | NO |  |
| QtyPct | decimal(28,10) | NO |  |
| CountPerYear | int(10) | NO |  |
| ResetYn | bit | NO |  |
| AlwaysCountYn | bit | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInABCClassSettings

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| ABCClassCode | nvarchar(10) | NO |  |
| ABCType | tinyint(3) | NO |  |
| RefID | nvarchar(255) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInAllergen

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Allergen | nvarchar(20) | NO |  |
| AllergenGroup | nvarchar(20) | YES |  |
| Description | nvarchar(35) | YES | Item or line description |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInAttribute

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Attribute | nvarchar(40) | NO |  |
| Description | nvarchar(60) | YES | Item or line description |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInBOLContainer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Type | nvarchar(10) | NO |  |
| Descr | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInBuyerPlanner

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| BuyerPlannerID | nvarchar(10) | NO |  |
| Description | nvarchar(255) | YES | Item or line description |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInChemical

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Chemical | nvarchar(40) | NO |  |
| Description | nvarchar(255) | YES | Item or line description |
| CasNo | nvarchar(20) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInClassCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ClassCode | nvarchar(6) | NO |  |
| Description | nvarchar(60) | YES | Item or line description |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInClassQuotePrice

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ClassCode | nvarchar(6) | NO |  |
| PriceLevel | int(10) | NO |  |
| PricePercentage | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInCOGSAdjustment

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| FunctionID | uniqueidentifier | NO |  |
| TransKey | nvarchar(255) | NO |  |
| GroupKey | nvarchar(255) | NO |  |
| AdjustAmount | decimal(28,10) | NO |  |
| AdjustAmountACV | decimal(28,10) | NO |  |
| TransDate | datetime | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| FiscalPeriod | smallint(5) | NO |  |
| TransID | nvarchar(255) | NO |  |
| SourceID | nvarchar(10) | YES |  |
| AppID | nvarchar(10) | NO |  |
| IsTransDeleted | bit | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInGLAcct

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| GLAcctCode | nvarchar(2) | NO |  |
| Descr | nvarchar(35) | YES |  |
| GLAcctSales | nvarchar(255) | YES |  |
| GLAcctCogs | nvarchar(255) | YES |  |
| GLAcctInv | nvarchar(255) | YES |  |
| GLAcctWip | nvarchar(255) | YES |  |
| GLAcctInvAdj | nvarchar(255) | YES |  |
| GLAcctCogsAdj | nvarchar(255) | YES |  |
| GLAcctPurchPriceVar | nvarchar(255) | YES |  |
| GLAcctStandCostVar | nvarchar(255) | YES |  |
| GLAcctPhyCountAdj | nvarchar(255) | YES |  |
| GLAcctXferCost | nvarchar(255) | YES |  |
| GLAcctInTransit | nvarchar(255) | YES |  |
| GLAcctAccrual | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInHazMat

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| HMRef | int(10) | NO |  |
| HMCode | nvarchar(6) | NO |  |
| Descr | nvarchar(300) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInHistDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| HistSeqNum | int(10) | NO |  |
| HistSeqNum_Rcpt | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| ItemType | tinyint(3) | YES |  |
| LottedYN | bit | YES |  |
| TransType | tinyint(3) | YES |  |
| SumYear | smallint(5) | YES |  |
| SumPeriod | smallint(5) | YES |  |
| GLPeriod | smallint(5) | YES |  |
| AppId | nvarchar(10) | NO |  |
| BatchId | nvarchar(6) | YES |  |
| TransId | nvarchar(255) | YES |  |
| RefId | nvarchar(15) | YES |  |
| SrceID | nvarchar(10) | YES |  |
| EntryDate | datetime | YES |  |
| TransDate | datetime | YES |  |
| Uom | nvarchar(5) | YES |  |
| UomBase | nvarchar(5) | YES |  |
| ConvFactor | decimal(28,10) | NO |  |
| Qty | decimal(28,10) | NO |  |
| CostExt | decimal(28,10) | NO |  |
| CostStd | decimal(28,10) | NO |  |
| PriceExt | decimal(28,10) | NO |  |
| CostUnit | decimal(28,10) | NO |  |
| PriceUnit | decimal(28,10) | NO |  |
| Source | tinyint(3) | NO |  |
| Qty_Invc | decimal(28,10) | NO |  |
| CostExt_Invc | decimal(28,10) | NO |  |
| DropShipYn | bit | NO |  |
| LotNum | nvarchar(16) | YES |  |
| CF | xml(-1) | YES |  |
| CostExtACV | decimal(28,10) | NO |  |
| CostUnitACV | decimal(28,10) | NO |  |
| DeleteDate | datetime | YES |  |
| EnteredBy | nvarchar(20) | YES |  |
| PostRun | nvarchar(14) | YES |  |
| PreAvgCost | decimal(28,10) | YES |  |
| PreAvgCostACV | decimal(28,10) | YES |  |
| PreQtyOnHand | decimal(28,10) | YES |  |
| Status | tinyint(3) | NO |  |
| ID | bigint(19) | NO |  |

### tblInHistQcStatus

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| Lotnum | nvarchar(16) | YES |  |
| Sernum | nvarchar(35) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocAID | nvarchar(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| ExtLocBID | nvarchar(10) | YES |  |
| ReferenceId | nvarchar(15) | YES |  |
| EntryDate | datetime | NO |  |
| Qty | decimal(28,10) | NO |  |
| ReasonCode | nvarchar(15) | NO |  |
| StatusFrom | smallint(5) | YES |  |
| StatusTo | smallint(5) | YES |  |
| UID | nvarchar(20) | NO |  |
| HostId | nvarchar(20) | NO |  |
| CF | xml(-1) | YES |  |

### tblInHistSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| HistSeqNum | int(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| SumYear | smallint(5) | YES |  |
| SumPeriod | smallint(5) | YES |  |
| GLPeriod | smallint(5) | YES |  |
| InvcNum | nvarchar(15) | YES |  |
| DateOrder | datetime | YES |  |
| DateInvc | datetime | YES |  |
| DateRcpt | datetime | YES |  |
| DateShip | datetime | YES |  |
| CostUnit | decimal(28,10) | NO |  |
| PriceUnit | decimal(28,10) | NO |  |
| Cmnt | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| CostUnitACV | decimal(28,10) | NO |  |
| ID | bigint(19) | NO |  |

### tblInItem
_Inventory item master with product details and costs_

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| Descr | nvarchar(35) | YES |  |
| SuperId | nvarchar(24) | YES |  |
| ItemType | tinyint(3) | YES |  |
| ItemStatus | tinyint(3) | YES |  |
| ProductLine | nvarchar(12) | YES |  |
| SalesCat | nvarchar(2) | YES |  |
| PriceId | nvarchar(10) | YES |  |
| TaxClass | tinyint(3) | YES |  |
| UomBase | nvarchar(5) | YES |  |
| UomDflt | nvarchar(5) | YES |  |
| LottedYN | bit | YES |  |
| AutoReorderYN | bit | YES |  |
| KittedYN | smallint(5) | YES |  |
| ResaleYN | bit | YES |  |
| PictId | nvarchar(10) | YES |  |
| UsrFld1 | nvarchar(12) | YES |  |
| UsrFld2 | nvarchar(12) | YES |  |
| UsrFld3 | nvarchar(12) | YES |  |
| UsrFld4 | nvarchar(12) | YES |  |
| HMRef | int(10) | YES |  |
| CostMethodOverride | tinyint(3) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CommodityCode | nvarchar(25) | YES |  |

### tblInItemAddlDescr

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| AddlDescr | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemAlias

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| AliasID | nvarchar(24) | NO |  |
| AliasType | tinyint(3) | NO |  |
| RefID | nvarchar(20) | NO |  |
| ItemID | nvarchar(24) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemAllergen

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| Allergen | nvarchar(20) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemAlt

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| AltItemId | nvarchar(24) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| DateStart | datetime | YES |  |
| DateEnd | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemAttribute

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| Attribute | nvarchar(40) | NO |  |
| AttributePct | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemBulkPackage

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| ItemBulkPackageId | nvarchar(24) | NO |  |
| Units | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemChemical

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| Chemical | nvarchar(40) | NO |  |
| ChemicalPct | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemCode | nvarchar(2) | NO |  |
| Description | nvarchar(60) | YES | Item or line description |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemCodeQuotePrice

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemCode | nvarchar(2) | NO |  |
| PriceLevel | int(10) | NO |  |
| PricePercentage | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemCustDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | bigint(19) | NO |  |
| ItemCustId | bigint(19) | NO |  |
| Uom | nvarchar(5) | NO |  |
| MinOrderQty | decimal(28,10) | NO |  |
| OrderIncrement | decimal(28,10) | NO |  |
| StartDate | datetime | YES |  |
| EndDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemCustHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | bigint(19) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| CustId | nvarchar(10) | NO |  |
| Status | tinyint(3) | NO |  |
| LeadTime | decimal(28,10) | NO |  |
| DefaultUom | nvarchar(5) | NO |  |
| PartNumber | nvarchar(255) | YES |  |
| Description | nvarchar(35) | YES | Item or line description |
| Notes | nvarchar(-1) | YES |  |
| PackageType | nvarchar(15) | YES |  |
| DoNotUpdateYN | bit | YES |  |
| SDSDocLink | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemLabel

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| LabelType | tinyint(3) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| Uom | nvarchar(5) | YES |  |
| LabelId | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemLoc

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| GLAcctCode | nvarchar(2) | YES |  |
| ItemLocStatus | tinyint(3) | YES |  |
| CostStd | decimal(28,10) | YES |  |
| CostAvg | decimal(28,10) | YES |  |
| CostBase | decimal(28,10) | YES |  |
| CostLast | decimal(28,10) | YES |  |
| CostLandedLast | decimal(28,10) | YES |  |
| CarrCostPct | decimal(28,10) | YES |  |
| OrderCostAmt | decimal(28,10) | YES |  |
| QtySafetyStock | decimal(28,10) | YES |  |
| QtyOrderPoint | decimal(28,10) | YES |  |
| QtyOnHandMax | decimal(28,10) | YES |  |
| QtyOrderMin | decimal(28,10) | YES |  |
| Eoq | decimal(28,10) | YES |  |
| EoqType | tinyint(3) | YES |  |
| ForecastId | nvarchar(10) | YES |  |
| SafetyStockType | tinyint(3) | YES |  |
| OrderPointType | tinyint(3) | YES |  |
| DateLastSale | datetime | YES |  |
| DateLastPurch | datetime | YES |  |
| DateLastSaleRet | datetime | YES |  |
| DateLastPurchRet | datetime | YES |  |
| DateLastXfer | datetime | YES |  |
| DateLastAdj | datetime | YES |  |
| DateLastBuild | datetime | YES |  |
| DateLastMatReq | datetime | YES |  |
| DfltLeadTime | decimal(28,10) | YES |  |
| DfltBinNum | nvarchar(10) | YES |  |
| DfltVendId | nvarchar(10) | YES |  |
| DfltPriceId | nvarchar(10) | YES |  |
| PriceAdjType | tinyint(3) | YES |  |
| PriceAdjBase | tinyint(3) | YES |  |
| PriceAdjAmt | decimal(28,10) | YES |  |
| OrderQtyUom | nvarchar(5) | NO |  |
| ABCClass | nvarchar(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CurrencyIDACV | nvarchar(6) | YES |  |
| CostStdACV | decimal(28,10) | NO |  |
| CostAvgACV | decimal(28,10) | NO |  |
| CostBaseACV | decimal(28,10) | NO |  |
| CostLastACV | decimal(28,10) | NO |  |
| CostLandedLastACV | decimal(28,10) | NO |  |
| PrepLeadTime | decimal(28,10) | NO |  |
| ProcurMethod | tinyint(3) | NO |  |
| BuyerPlanner | nvarchar(10) | YES |  |

### tblInItemLocABCCalc

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| UomDflt | nvarchar(5) | YES |  |
| QtyOnHand | decimal(28,10) | YES |  |
| OriginalABCClass | nvarchar(10) | YES |  |
| ABCClass | nvarchar(10) | YES |  |
| TotalOnHandValue | decimal(28,10) | YES |  |
| UsageQty | decimal(28,10) | YES |  |
| MoveQty | decimal(28,10) | YES |  |
| TotalQty | decimal(28,10) | YES |  |
| TotalValue | decimal(28,10) | YES |  |
| TotalValuePct | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemLocBin

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| BinNum | nvarchar(10) | NO |  |
| LastCountBatchId | nvarchar(6) | YES |  |
| LastCountQty | decimal(28,10) | YES |  |
| LastCountUom | nvarchar(5) | YES |  |
| LastCountDate | datetime | YES |  |
| LastCountTagNum | nvarchar(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemLocLot

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| LotNum | nvarchar(16) | NO |  |
| LotStatus | tinyint(3) | YES |  |
| InitialDate | datetime | YES |  |
| ExpDate | datetime | YES |  |
| VendID | nvarchar(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemLocRT

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| RTItemId | int(10) | NO |  |
| RTItemName | nvarchar(255) | YES |  |
| QtyType | nvarchar(255) | YES |  |
| RTUnit | nvarchar(255) | YES |  |
| StrainId | int(10) | YES |  |
| StrainName | nvarchar(255) | YES |  |
| CategoryName | nvarchar(255) | YES |  |
| CategoryType | nvarchar(255) | YES |  |
| CbdPercent | decimal(28,10) | YES |  |
| CbdContent | decimal(28,10) | YES |  |
| ThcPercent | decimal(28,10) | YES |  |
| ThcContent | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemLocUomPrice

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| Uom | nvarchar(5) | NO |  |
| BrkId | nvarchar(10) | YES |  |
| PriceAvg | decimal(28,10) | YES |  |
| PriceMin | decimal(28,10) | YES |  |
| PriceList | decimal(28,10) | YES |  |
| PriceBase | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CurrencyID | nvarchar(6) | NO |  |

### tblInItemLocVend

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| VendId | nvarchar(10) | NO |  |
| VendName | nvarchar(30) | YES |  |
| VendItemId | nvarchar(24) | YES |  |
| LastPOUnitCost | decimal(28,10) | NO |  |
| LastPODate | datetime | YES |  |
| LastPOQty | decimal(28,10) | NO |  |
| LastPOConvFactor | decimal(28,10) | NO |  |
| LastPOOrderNum | nvarchar(25) | YES |  |
| LastPOUom | nvarchar(5) | YES |  |
| LeadTime | decimal(28,10) | NO |  |
| BrkId | nvarchar(10) | YES |  |
| CurrencyID | nvarchar(6) | YES |  |
| ExchRate | decimal(28,10) | NO |  |
| LandedCostID | nvarchar(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemLot

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LotNum | nvarchar(16) | NO |  |
| QcComplete | bit | YES |  |
| RetestDate | datetime | YES |  |
| MFGDate | datetime | YES |  |
| VendorLotNum | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemLotPhysProperty

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LotNum | nvarchar(16) | NO |  |
| PropertyNumber | int(10) | NO |  |
| PropertyValue | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemPhysProperty

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| PropertyNumber | int(10) | NO |  |
| PropertyValue | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemPict

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PictId | nvarchar(10) | NO |  |
| PictType | tinyint(3) | NO |  |
| PictItem | varbinary(-1) | YES |  |
| ImageURL | nvarchar(255) | YES |  |
| Descr | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| SerNum | nvarchar(35) | NO |  |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| SerNumStatus | tinyint(3) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| PriceUnit | decimal(28,10) | YES |  |
| InitialDate | datetime | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| Source | tinyint(3) | NO |  |
| CostSell | decimal(28,10) | NO |  |
| CostAdjPosted | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CostUnitACV | decimal(28,10) | NO |  |
| CostSellACV | decimal(28,10) | NO |  |
| CostAdjPostedACV | decimal(28,10) | NO |  |
| Status | smallint(5) | YES |  |

### tblInItemUom

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| Uom | nvarchar(5) | NO |  |
| ConvFactor | decimal(28,10) | YES |  |
| PenaltyType | tinyint(3) | YES |  |
| PenaltyAmt | decimal(28,10) | YES |  |
| UPCcode | nvarchar(24) | YES |  |
| MinSaleQty | decimal(28,10) | YES |  |
| Weight | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemUomDflt

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| DfltType | smallint(5) | NO |  |
| Uom | nvarchar(5) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInLoc

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| LocId | nvarchar(10) | NO |  |
| Descr | nvarchar(35) | YES |  |
| Addr1 | nvarchar(30) | YES |  |
| Addr2 | nvarchar(60) | YES |  |
| City | nvarchar(30) | YES |  |
| Region | nvarchar(10) | YES |  |
| PostalCode | nvarchar(10) | YES |  |
| Country | nvarchar(6) | NO |  |
| Contact | nvarchar(25) | YES |  |
| zzIntlPreFix | nvarchar(6) | YES |  |
| Phone | nvarchar(15) | YES |  |
| Fax | nvarchar(15) | YES |  |
| CarrCostPct | decimal(28,10) | YES |  |
| OrderCostAmt | decimal(28,10) | YES |  |
| Email | nvarchar(255) | YES |  |
| Internet | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ValidAddress | bit | NO |  |

### tblInMatReqDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| LineNum | smallint(5) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| Descr | nvarchar(255) | YES |  |
| UomBase | nvarchar(5) | YES |  |
| UomSelling | nvarchar(5) | YES |  |
| ConvFactor | decimal(28,10) | YES |  |
| ItemType | tinyint(3) | YES |  |
| GLAcctNum | nvarchar(255) | YES |  |
| GLDescr | nvarchar(30) | YES |  |
| QtyReqstd | decimal(28,10) | YES |  |
| QtyFilled | decimal(28,10) | YES |  |
| QtyBkord | decimal(28,10) | YES |  |
| CostUnitStd | decimal(28,10) | YES |  |
| JOJobId | nvarchar(10) | YES |  |
| JOPhaseId | nvarchar(10) | YES |  |
| JOCostCode | nvarchar(3) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Status | nvarchar(15) | YES |  |
| CustId | nvarchar(10) | YES |  |
| ProjId | nvarchar(10) | YES |  |
| PhaseId | nvarchar(10) | YES |  |
| ProjName | nvarchar(30) | YES |  |
| PhaseName | nvarchar(30) | YES |  |
| TaskName | nvarchar(30) | YES |  |
| TaskId | nvarchar(10) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| LineSeq | int(10) | YES |  |
| ts | timestamp | YES |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblInMatReqHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| ReqType | smallint(5) | YES |  |
| ReqNum | nvarchar(10) | YES |  |
| DatePlaced | datetime | YES |  |
| DateShipped | datetime | YES |  |
| DateNeeded | datetime | YES |  |
| SumYear | smallint(5) | YES |  |
| SumPeriod | smallint(5) | YES |  |
| GLPeriod | smallint(5) | YES |  |
| LocID | nvarchar(10) | YES |  |
| ShipToId | nvarchar(10) | YES |  |
| ShipVia | nvarchar(50) | YES |  |
| ReqstdBy | nvarchar(25) | YES |  |
| ReqTotal | decimal(28,10) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInMatReqLot

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| LineNum | smallint(5) | NO |  |
| SeqNum | int(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtyFilled | decimal(28,10) | YES |  |
| QtyBkord | decimal(28,10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblInMatReqSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| LineNum | smallint(5) | NO |  |
| SeqNum | int(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CostUnitACV | decimal(28,10) | NO |  |
| HistorySerID | bigint(19) | YES |  |

### tblInMotherPlantRT

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| HistSeqNum | bigint(19) | NO |  |
| MotherPlantID | nvarchar(35) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInPhysCount

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| BatchId | nvarchar(6) | YES |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| BinNum | nvarchar(10) | YES |  |
| ExtLocBId | nvarchar(10) | YES |  |
| DfltBinNum | nvarchar(10) | YES |  |
| ProductLine | nvarchar(12) | YES |  |
| UsrFld1 | nvarchar(12) | YES |  |
| UsrFld2 | nvarchar(12) | YES |  |
| QtyFrozen | decimal(28,10) | YES |  |
| QtyCounted | decimal(28,10) | YES |  |
| CountedUom | nvarchar(5) | YES |  |
| CountedUomConvFactor | decimal(28,10) | YES |  |
| TagNum | int(10) | YES |  |
| VerifyYn | bit | YES |  |
| CostFrozen | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| TotalQtyFrozen | decimal(28,10) | NO |  |
| TotalQtyCounted | decimal(28,10) | NO |  |

### tblInPhysCountBatch

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| BatchId | nvarchar(6) | NO |  |
| Descr | nvarchar(35) | YES |  |
| LocIdFrom | nvarchar(10) | YES |  |
| LocIdThru | nvarchar(10) | YES |  |
| BinNumFrom | nvarchar(10) | YES |  |
| BinNumThru | nvarchar(10) | YES |  |
| ItemIdFrom | nvarchar(24) | YES |  |
| ItemIdThru | nvarchar(24) | YES |  |
| ProductLineFrom | nvarchar(12) | YES |  |
| ProductLineThru | nvarchar(12) | YES |  |
| UsrFld1From | nvarchar(12) | YES |  |
| UsrFld1Thru | nvarchar(12) | YES |  |
| UsrFld2From | nvarchar(12) | YES |  |
| UsrFld2Thru | nvarchar(12) | YES |  |
| UseTagNumbersYN | bit | YES |  |
| ZeroQtyTagsYN | bit | YES |  |
| DisplayFrozenQtyYN | bit | YES |  |
| DfltCountedQtyYN | bit | YES |  |
| EnterExceptionOnlyYN | bit | YES |  |
| EnteredCountYN | bit | YES |  |
| PrintVarReportYN | bit | YES |  |
| PrintWorksheetYN | bit | YES |  |
| PrintTagsYN | bit | YES |  |
| FreezeDateTime | datetime | YES |  |
| CountDate | datetime | YES |  |
| SumYear | smallint(5) | YES |  |
| SumPeriod | smallint(5) | YES |  |
| GLPeriod | smallint(5) | YES |  |
| LockedYn | int(10) | YES |  |
| zzEndingSequenceNumber | decimal(28,10) | YES |  |
| PreparedYn | bit | NO |  |
| RptUom | tinyint(3) | YES |  |
| ABCClassFrom | nvarchar(10) | YES |  |
| ABCClassThru | nvarchar(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInPhysCountDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| DtlSeqNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| SerNum | nvarchar(35) | YES |  |
| ExtLocAId | nvarchar(10) | YES |  |
| ExtLocBId | nvarchar(10) | YES |  |
| QtyFrozen | decimal(28,10) | YES |  |
| QtyCounted | decimal(28,10) | YES |  |
| CountedUom | nvarchar(5) | NO |  |
| CostFrozen | decimal(28,10) | YES |  |
| TagNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QtyStatus | smallint(5) | YES |  |

### tblInPhysProperty

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PropertyNumber | int(10) | NO |  |
| PropertyDescription | nvarchar(255) | NO |  |
| GroupId | nvarchar(25) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInPhysPropertyGroup

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| GroupId | nvarchar(25) | NO |  |
| SeqNum | int(10) | NO |  |
| Description | nvarchar(255) | YES | Item or line description |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInPriceBreakHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PriceBrkId | nvarchar(10) | NO |  |
| Description | nvarchar(35) | YES | Item or line description |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInPriceBreaks

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| BrkId | nvarchar(10) | YES |  |
| BrkQty | decimal(28,10) | YES |  |
| BrkAdj | decimal(28,10) | YES |  |
| BrkAdjType | tinyint(3) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInProductLine

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ProductLine | nvarchar(12) | NO |  |
| Descr | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInQty

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| ItemId | nchar(24) | NO | Product/item identifier |
| LocId | nchar(10) | NO |  |
| LotNum | nchar(16) | YES |  |
| TransType | tinyint(3) | NO |  |
| Qty | decimal(28,10) | NO |  |
| LinkID | nchar(2) | NO |  |
| LinkIDSub | nchar(8) | NO |  |
| LinkIDSubLine | nchar(8) | YES |  |
| ID | bigint(19) | NO |  |

### tblInQty_Ext

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ExtSeqNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nchar(24) | NO | Product/item identifier |
| LocId | nchar(10) | NO |  |
| LotNum | nchar(16) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| TransType | tinyint(3) | NO |  |
| Qty | decimal(28,10) | NO |  |
| ID | bigint(19) | NO |  |

### tblInQtyBreak

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| BreakType | tinyint(3) | NO |  |
| Name | nvarchar(30) | NO |  |
| Description | nvarchar(255) | YES | Item or line description |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInQtyBreakDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| QtyBreakID | bigint(19) | NO |  |
| BreakQty | decimal(28,10) | NO |  |
| AdjustType | tinyint(3) | NO |  |
| AdjustAmount | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInQtyOnHand

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| EntryDate | datetime | NO |  |
| EntryID | int(10) | NO |  |
| ItemId | nchar(24) | NO | Product/item identifier |
| LocId | nchar(10) | NO |  |
| LotNum | nchar(16) | YES |  |
| Source | tinyint(3) | NO |  |
| Qty | decimal(28,10) | NO |  |
| Cost | decimal(28,10) | NO | Cost of goods sold for this line |
| InvoicedQty | decimal(28,10) | NO |  |
| RcptLink | int(10) | YES |  |
| RemoveQty | decimal(28,10) | NO |  |
| LinkID | nchar(8) | NO |  |
| LinkIDSub | nchar(8) | NO |  |
| LinkIDSubLine | int(10) | YES |  |
| PostedYn | bit | NO |  |
| DeletedYn | bit | NO |  |
| CostACV | decimal(28,10) | NO |  |
| ID | bigint(19) | NO |  |

### tblInQtyOnHand_Ext

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ExtSeqNum | int(10) | NO |  |
| ItemId | nchar(24) | NO | Product/item identifier |
| LocId | nchar(10) | NO |  |
| LotNum | nchar(16) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| Qty | decimal(28,10) | NO |  |
| Status | smallint(5) | YES |  |
| ID | bigint(19) | NO |  |

### tblInQtyOnHand_Ext_Temp

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| ExtSeqNum | int(10) | NO |  |
| ItemId | nchar(24) | NO | Product/item identifier |
| LocId | nchar(10) | NO |  |
| LotNum | nchar(16) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| Qty | decimal(28,10) | NO |  |
| Status | smallint(5) | YES |  |

### tblInQtyOnHand_Offset

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| GrpID | int(10) | YES |  |
| EntryDate | datetime | NO |  |
| Source | tinyint(3) | NO |  |
| Qty | decimal(28,10) | NO |  |
| Cost | decimal(28,10) | NO | Cost of goods sold for this line |
| OnHandLink | int(10) | NO |  |
| LinkID | nchar(8) | NO |  |
| LinkIDSub | nchar(8) | NO |  |
| LinkIDSubLine | int(10) | YES |  |
| CostActual | decimal(28,10) | NO |  |
| CostAdj | decimal(28,10) | NO |  |
| CostAdjPosted | decimal(28,10) | NO |  |
| PostedYn | bit | NO |  |
| DeletedYn | bit | NO |  |
| CostACV | decimal(28,10) | NO |  |
| CostAdjPostedACV | decimal(28,10) | NO |  |
| ID | bigint(19) | NO |  |
| ItemID | nvarchar(24) | YES |  |
| LocID | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |

### tblInQtyOnHand_Offset_Temp

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| SeqNum | int(10) | NO |  |
| GrpID | int(10) | YES |  |
| EntryDate | datetime | NO |  |
| Source | tinyint(3) | NO |  |
| Qty | decimal(28,10) | NO |  |
| Cost | decimal(28,10) | NO | Cost of goods sold for this line |
| OnHandLink | int(10) | NO |  |
| LinkID | nchar(8) | NO |  |
| LinkIDSub | nchar(8) | NO |  |
| LinkIDSubLine | int(10) | YES |  |
| CostActual | decimal(28,10) | NO |  |
| CostAdj | decimal(28,10) | NO |  |
| CostAdjPosted | decimal(28,10) | NO |  |
| PostedYn | bit | NO |  |
| DeletedYn | bit | NO |  |
| CostACV | decimal(28,10) | NO |  |
| CostAdjPostedACV | decimal(28,10) | NO |  |

### tblInQtyOnHand_Temp

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| SeqNum | int(10) | NO |  |
| EntryDate | datetime | NO |  |
| EntryID | int(10) | NO |  |
| ItemId | nchar(24) | NO | Product/item identifier |
| LocId | nchar(10) | NO |  |
| LotNum | nchar(16) | YES |  |
| Source | tinyint(3) | NO |  |
| Qty | decimal(28,10) | NO |  |
| Cost | decimal(28,10) | NO | Cost of goods sold for this line |
| InvoicedQty | decimal(28,10) | NO |  |
| RcptLink | int(10) | YES |  |
| RemoveQty | decimal(28,10) | NO |  |
| LinkID | nchar(8) | NO |  |
| LinkIDSub | nchar(8) | NO |  |
| LinkIDSubLine | int(10) | YES |  |
| PostedYn | bit | NO |  |
| DeletedYn | bit | NO |  |
| CostACV | decimal(28,10) | NO |  |

### tblInQuotePrice

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ProductLine | nvarchar(12) | NO |  |
| PriceLevel | int(10) | NO |  |
| PricePercentage | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInReasonCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ReasonCode | nvarchar(15) | NO |  |
| Descr | nvarchar(60) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInRegGroupDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | int(10) | NO |  |
| CodeId | nvarchar(10) | NO |  |
| RegionCode | nvarchar(10) | NO |  |
| RegionDescr | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInRegGroupHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| CodeId | nvarchar(10) | NO |  |
| Descr | nvarchar(35) | YES |  |
| Status | tinyint(3) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInSalesCat

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SalesCat | nchar(2) | NO |  |
| Descr | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInShipTo

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ShipToId | nvarchar(10) | NO |  |
| ShipToName | nvarchar(30) | YES |  |
| ShipToAddr1 | nvarchar(30) | YES |  |
| ShipToAddr2 | nvarchar(60) | YES |  |
| Email | nvarchar(255) | YES |  |
| Internet | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInStandardCostAdjust

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| UnitCost | decimal(28,10) | NO |  |
| EntryDate | datetime | NO |  |
| TransDate | datetime | NO |  |
| GLAccount | nvarchar(255) | YES |  |
| FiscalPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInTrans

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| TransType | tinyint(3) | YES |  |
| BatchId | nvarchar(6) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| TransDate | datetime | YES |  |
| Qty | decimal(28,10) | YES |  |
| Uom | nvarchar(5) | YES |  |
| ConvFactor | decimal(28,10) | YES |  |
| CustLevelId | nvarchar(10) | YES |  |
| PriceId | nvarchar(10) | YES |  |
| SumYear | smallint(5) | YES |  |
| SumPeriod | smallint(5) | YES |  |
| GLPeriod | smallint(5) | YES |  |
| PriceUnit | decimal(28,10) | YES |  |
| CostUnitTrans | decimal(28,10) | YES |  |
| CostUnitStd | decimal(28,10) | YES |  |
| CostUnitXfer | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| GLAcctOffset | nvarchar(255) | YES |  |
| PromoId | nvarchar(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblInTransLot

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtyFilled | decimal(28,10) | YES |  |
| QtyBkord | decimal(28,10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblInTransSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| PriceUnit | decimal(28,10) | YES |  |
| PriceUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CostUnitACV | decimal(28,10) | NO |  |
| HistorySerID | bigint(19) | YES |  |

### tblInUom

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | int(10) | NO |  |
| Uom | nvarchar(5) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInVendorItem

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| ItemID | nvarchar(24) | NO |  |
| VendorID | nvarchar(10) | NO |  |
| Status | tinyint(3) | NO |  |
| DefaultQtyStatus | smallint(5) | YES |  |
| PartNumber | nvarchar(255) | YES |  |
| LeadTime | decimal(28,10) | NO |  |
| Discount | decimal(28,10) | NO |  |
| Rating | nvarchar(255) | YES |  |
| ReviewDate | datetime | YES |  |
| DefaultUom | nvarchar(5) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInVendorItemUomCost

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| VendorItemID | bigint(19) | NO |  |
| Uom | nvarchar(5) | NO |  |
| MinOrderQty | decimal(28,10) | NO |  |
| OrderIncrement | decimal(28,10) | NO |  |
| BaseCost | decimal(28,10) | NO |  |
| CostBreakStartDate | datetime | YES |  |
| CostBreakEndDate | datetime | YES |  |
| CostBreakID | bigint(19) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInXferLot

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| HistSeqNumTo | int(10) | YES |  |
| TransId | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNumFrom | nvarchar(16) | YES |  |
| LotNumTo | nvarchar(16) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtyFilled | decimal(28,10) | YES |  |
| QtyBkord | decimal(28,10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostXfer | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNumFrom | int(10) | YES |  |
| QtySeqNumTo | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QuantityIDFrom | bigint(19) | YES |  |
| HistoryIDFrom | bigint(19) | YES |  |
| QuantityIDTo | bigint(19) | YES |  |
| HistoryIDTo | bigint(19) | YES |  |

### tblInXfers

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| BatchId | nvarchar(6) | NO |  |
| ItemIdFrom | nvarchar(24) | YES |  |
| ItemIdTo | nvarchar(24) | YES |  |
| LocIdFrom | nvarchar(10) | YES |  |
| LocIdTo | nvarchar(10) | YES |  |
| XferDate | datetime | YES |  |
| SumYear | smallint(5) | YES |  |
| SumPeriod | smallint(5) | YES |  |
| GLPeriod | smallint(5) | YES |  |
| Qty | decimal(28,10) | YES |  |
| HistSeqNumFrom | int(10) | YES |  |
| HistSeqNumTo | int(10) | YES |  |
| Uom | nvarchar(5) | YES |  |
| ConvFactor | decimal(28,10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostUnitXfer | decimal(28,10) | YES |  |
| GLAcctCodeFrom | nvarchar(2) | YES |  |
| GLAcctCodeTo | nvarchar(2) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| zzCostUnitStd | decimal(28,10) | YES |  |
| BaseQtyBefore | decimal(28,10) | YES |  |
| BaseQtyAfter | decimal(28,10) | YES |  |
| QtySeqNumFrom | int(10) | YES |  |
| QtySeqNumTo | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QuantityIDFrom | bigint(19) | YES |  |
| HistoryIDFrom | bigint(19) | YES |  |
| QuantityIDTo | bigint(19) | YES |  |
| HistoryIDTo | bigint(19) | YES |  |

### tblInXferSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| HistSeqNumTo | int(10) | YES |  |
| TransId | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNumFrom | nvarchar(16) | YES |  |
| LotNumTo | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| ExtLocAFrom | int(10) | YES |  |
| ExtLocBFrom | int(10) | YES |  |
| ExtLocATo | int(10) | YES |  |
| ExtLocBTo | int(10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostXfer | decimal(28,10) | YES |  |
| PriceUnit | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNumFrom | int(10) | YES |  |
| QtySeqNumTo | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CostUnitACV | decimal(28,10) | NO |  |
| HistorySerIDFrom | bigint(19) | YES |  |
| HistorySerIDTo | bigint(19) | YES |  |

### tblMpGLTrans

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| EntryNum | int(10) | NO |  |
| EntryDate | datetime | YES |  |
| TransDate | datetime | NO |  |
| OrderNo | nvarchar(8) | NO |  |
| ReleaseNo | int(10) | NO |  |
| ReqId | int(10) | NO |  |
| SeqNo | int(10) | NO |  |
| TransId | int(10) | NO |  |
| Source | nvarchar(2) | NO |  |
| GLAccountDebit | nvarchar(255) | YES |  |
| GLAccountCredit | nvarchar(255) | YES |  |
| Amount | decimal(28,10) | NO |  |
| PostedYN | bit | NO |  |
| GlPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpHistoryMatlDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | int(10) | NO |  |
| SeqNo | int(10) | NO |  |
| TransDate | datetime | YES |  |
| ComponentId | nvarchar(24) | YES |  |
| LocId | nvarchar(10) | YES |  |
| Qty | decimal(28,10) | NO |  |
| UOM | nvarchar(5) | YES |  |
| UOMBase | nvarchar(5) | YES |  |
| ConvFactor | decimal(28,10) | NO |  |
| ActualScrap | decimal(28,10) | NO |  |
| UnitCost | decimal(28,10) | NO |  |
| VarianceCode | nvarchar(10) | YES |  |
| AssembledYn | int(10) | NO |  |
| SubAssemblyTranType | smallint(5) | NO |  |
| GlPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| HistSeqNum | int(10) | NO |  |
| QtySeqNum | int(10) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblMpHistoryMatlDtlExt

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | int(10) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| ExtLocAID | nvarchar(10) | YES |  |
| ExtLocBID | nvarchar(10) | YES |  |
| QtyFilled | decimal(28,10) | NO |  |
| CostUnit | decimal(28,10) | NO |  |
| CostUnitFgn | decimal(28,10) | NO |  |
| HistSeqNum | int(10) | YES |  |
| HistSeqNumExt | int(10) | YES |  |
| QtySeqNum | int(10) | YES |  |
| QtySeqNumExt | int(10) | YES |  |
| Cmnt | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QtyStatus | smallint(5) | YES |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |

### tblMpHistoryMatlSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | int(10) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | NO |  |
| ExtLocAID | nvarchar(10) | YES |  |
| ExtLocBID | nvarchar(10) | YES |  |
| CostUnit | decimal(28,10) | NO |  |
| CostUnitFgn | decimal(28,10) | NO |  |
| PriceUnit | decimal(28,10) | NO |  |
| PriceUnitFgn | decimal(28,10) | NO |  |
| HistSeqNum | int(10) | NO |  |
| Cmnt | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QtyStatus | smallint(5) | YES |  |
| HistorySerID | bigint(19) | YES |  |

### tblMpHistoryMatlSum

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | int(10) | NO |  |
| ComponentId | nvarchar(24) | YES |  |
| LocId | nvarchar(10) | YES |  |
| ComponentType | tinyint(3) | NO |  |
| LeadTime | int(10) | NO |  |
| RequiredDate | datetime | YES |  |
| EstQtyRequired | decimal(28,10) | NO |  |
| EstScrap | decimal(28,10) | NO |  |
| UOM | nvarchar(5) | YES |  |
| UOMBase | nvarchar(5) | YES |  |
| ConvFactor | decimal(28,10) | NO |  |
| CostGroupId | nvarchar(6) | YES |  |
| UnitCost | decimal(28,10) | NO |  |
| Status | tinyint(3) | NO |  |
| QtySeqNum | int(10) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QuantityID | bigint(19) | YES |  |

### tblMpHistoryOrderReleases

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| ReleaseId | int(10) | NO |  |
| OrderNo | nvarchar(8) | NO |  |
| ReleaseNo | int(10) | NO |  |
| AssemblyId | nvarchar(24) | NO |  |
| RevisionNo | nvarchar(3) | NO |  |
| LocId | nvarchar(10) | NO |  |
| Planner | nvarchar(20) | YES |  |
| Routing | tinyint(3) | NO |  |
| Status | tinyint(3) | NO |  |
| EstStartDate | datetime | YES |  |
| EstCompletionDate | datetime | YES |  |
| CustId | nvarchar(10) | YES |  |
| SalesOrder | nvarchar(8) | YES |  |
| PurchaseOrder | nvarchar(25) | YES |  |
| Priority | int(10) | NO |  |
| UOM | nvarchar(5) | NO |  |
| Qty | decimal(28,10) | NO |  |
| OrderSource | int(10) | NO |  |
| OrderCode | nvarchar(256) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpHistoryRequirements

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | int(10) | NO |  |
| ReleaseId | int(10) | NO |  |
| ReqId | int(10) | NO |  |
| ParentId | int(10) | YES |  |
| IndLevel | int(10) | NO |  |
| Step | int(10) | YES |  |
| Description | nvarchar(255) | YES | Item or line description |
| Type | tinyint(3) | NO |  |
| BLT | int(10) | NO |  |
| QTY | decimal(28,10) | NO |  |
| ReqSeq | int(10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| EstProcessTime | bigint(19) | NO |  |
| EstStartDate | datetime | YES |  |
| EstCompletionDate | datetime | YES |  |

### tblMpHistorySubContractDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | int(10) | NO |  |
| SeqNo | int(10) | NO |  |
| TransDate | datetime | YES |  |
| QtySent | decimal(28,10) | NO |  |
| QtyReceived | decimal(28,10) | NO |  |
| QtyScrapped | decimal(28,10) | NO |  |
| UnitCost | decimal(28,10) | NO |  |
| VendorId | nvarchar(10) | YES | Vendor identifier (FK to vendor table) |
| VendorDocNo | nvarchar(30) | YES |  |
| VarianceCode | nvarchar(10) | YES |  |
| GlPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpHistorySubContractSum

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | int(10) | NO |  |
| Description | nvarchar(255) | YES | Item or line description |
| LeadTime | int(10) | NO |  |
| RequiredDate | datetime | YES |  |
| OperationId | nvarchar(10) | YES |  |
| EstQtyRequired | decimal(28,10) | NO |  |
| EstPerPieceCost | decimal(28,10) | NO |  |
| CostGroupId | nvarchar(6) | YES |  |
| DefaultVendorId | nvarchar(10) | YES |  |
| Status | tinyint(3) | NO |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpHistoryTimeDtl
_Manufacturing production time/labor details_

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | int(10) | NO |  |
| SeqNo | int(10) | NO |  |
| TransDate | datetime | YES |  |
| MachineSetup | decimal(28,10) | NO |  |
| MachineSetupIn | smallint(5) | NO |  |
| MachineRun | decimal(28,10) | NO |  |
| MachineRunIn | smallint(5) | NO |  |
| LaborSetup | decimal(28,10) | NO |  |
| LaborSetupIn | smallint(5) | NO |  |
| Labor | decimal(28,10) | NO |  |
| LaborIn | smallint(5) | NO |  |
| EmployeeId | nvarchar(11) | YES |  |
| EmployeePayRate | decimal(28,10) | NO |  |
| QtyProduced | decimal(28,10) | NO |  |
| QtyScrapped | decimal(28,10) | NO |  |
| VarianceCode | nvarchar(10) | YES |  |
| BeginTime | datetime | YES |  |
| EndTime | datetime | YES |  |
| Hours | int(10) | YES |  |
| Mins | int(10) | YES |  |
| PostedPayrollYn | bit | NO |  |
| GlPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpHistoryTimeSum

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | int(10) | NO |  |
| LeadTime | int(10) | NO |  |
| RequiredDate | datetime | YES |  |
| ScheduleId | nvarchar(10) | YES |  |
| OperationId | nvarchar(10) | YES |  |
| OperSupervisor | nvarchar(20) | YES |  |
| WorkCenterId | nvarchar(10) | YES |  |
| LaborSetupTypeId | nvarchar(10) | YES |  |
| LaborTypeId | nvarchar(10) | YES |  |
| LaborSetupEst | int(10) | NO |  |
| LaborEst | int(10) | NO |  |
| MachineGroupId | nvarchar(10) | YES |  |
| LaborPctOvhd | decimal(28,10) | NO |  |
| FlatAmtOvhd | decimal(28,10) | NO |  |
| PerPieceOvhd | decimal(28,10) | NO |  |
| MachPctOvhd | decimal(28,10) | NO |  |
| HourlyCostFactorMach | decimal(28,10) | NO |  |
| PerPieceCostLbr | decimal(28,10) | NO |  |
| HourlyRateLbr | decimal(28,10) | NO |  |
| MachineSetupEst | int(10) | NO |  |
| MachineRunEst | int(10) | NO |  |
| QtyProducedEst | decimal(28,10) | NO |  |
| QtyScrappedEst | decimal(28,10) | NO |  |
| QueueTimeEst | int(10) | NO |  |
| WaitTimeEst | int(10) | NO |  |
| MoveTimeEst | int(10) | NO |  |
| OverlapYn | bit | NO |  |
| WorkCenterCostGroupId | nvarchar(6) | YES |  |
| MachineCostGroupId | nvarchar(6) | YES |  |
| LaborCostGroupId | nvarchar(6) | YES |  |
| LaborSetupCostGroupId | nvarchar(6) | YES |  |
| Status | tinyint(3) | NO |  |
| WSeqNo | int(10) | NO |  |
| MSeqNo | int(10) | NO |  |
| LSeqNo | int(10) | NO |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| HourlyRateLbrSetup | decimal(28,10) | NO |  |
| OperatorCount | tinyint(3) | NO |  |

### tblMpMatlDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| SeqNo | int(10) | NO |  |
| TransDate | datetime | YES |  |
| ComponentId | nvarchar(24) | YES |  |
| LocId | nvarchar(10) | YES |  |
| Qty | decimal(28,10) | NO |  |
| UOM | nvarchar(5) | YES |  |
| ActualScrap | decimal(28,10) | NO |  |
| UnitCost | decimal(28,10) | NO |  |
| VarianceCode | nvarchar(10) | YES |  |
| AssembledYn | int(10) | NO |  |
| SubAssemblyTranType | smallint(5) | NO |  |
| GlPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| HistSeqNum | int(10) | NO |  |
| QtySeqNum | int(10) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| PostedYn | bit | NO |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblMpMatlDtlBatch

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNo | int(10) | NO |  |
| PlantId | nvarchar(35) | NO |  |
| Weight | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpMatlDtlExt

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| QtyFilled | decimal(28,10) | NO |  |
| CostUnit | decimal(28,10) | NO |  |
| HistSeqNum | int(10) | YES |  |
| HistSeqNumExt | int(10) | YES |  |
| QtySeqNum | int(10) | YES |  |
| QtySeqNumExt | int(10) | YES |  |
| Cmnt | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QtyStatus | smallint(5) | YES |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |

### tblMpMatlDtlExtWaste

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| Type | text(2147483647) | NO |  |
| QtyFilled | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Completed | bit | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpMatlSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | NO |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| CostUnit | decimal(28,10) | NO |  |
| CostUnitFgn | decimal(28,10) | NO |  |
| CostUnitACV | decimal(28,10) | NO |  |
| PriceUnit | decimal(28,10) | NO |  |
| PriceUnitFgn | decimal(28,10) | NO |  |
| HistSeqNum | int(10) | NO |  |
| Cmnt | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QtyStatus | smallint(5) | YES |  |
| HistorySerID | bigint(19) | YES |  |

### tblMpMatlSum

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| ComponentId | nvarchar(24) | YES |  |
| LocId | nvarchar(10) | YES |  |
| ComponentType | tinyint(3) | NO |  |
| LeadTime | int(10) | NO |  |
| RequiredDate | datetime | YES |  |
| EstQtyRequired | decimal(28,10) | NO |  |
| EstScrap | decimal(28,10) | NO |  |
| UOM | nvarchar(5) | YES |  |
| CostGroupId | nvarchar(6) | YES |  |
| UnitCost | decimal(28,10) | NO |  |
| Status | tinyint(3) | NO |  |
| QtySeqNum | int(10) | YES |  |
| LinkSeqNum | int(10) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QuantityID | bigint(19) | YES |  |

### tblMpMatlSumExt

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| QtyRequired | decimal(28,10) | NO |  |
| QtyFilled | decimal(28,10) | NO |  |
| QtySeqNumExt | int(10) | YES |  |
| Cmnt | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QuantityExtID | bigint(19) | YES |  |

### tblMpMatlWaste

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| WasteType | int(10) | NO |  |
| Source | nvarchar(250) | NO |  |
| LocId | nvarchar(10) | YES |  |
| TransDate | datetime | YES |  |
| QtyFilled | decimal(28,10) | YES |  |
| UOM | nvarchar(5) | YES |  |
| HistSeqNum | bigint(19) | YES |  |
| TransId | int(10) | YES |  |
| EntryNum | int(10) | YES |  |
| ComponentId | nvarchar(24) | YES |  |
| WasteMethod | nvarchar(250) | YES |  |
| WasteReason | nvarchar(250) | YES |  |
| MaterialMixed | nvarchar(255) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CompleteYN | bit | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpOrder

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| OrderNo | nvarchar(8) | NO |  |
| AssemblyId | nvarchar(24) | NO |  |
| RevisionNo | nvarchar(3) | NO |  |
| LocId | nvarchar(10) | NO |  |
| Planner | nvarchar(20) | YES |  |
| GLAcctWIP | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpOrderReleases

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| OrderNo | nvarchar(8) | NO |  |
| ReleaseNo | int(10) | NO |  |
| Routing | tinyint(3) | NO |  |
| Status | tinyint(3) | NO |  |
| EstStartDate | datetime | YES |  |
| EstCompletionDate | datetime | YES |  |
| CustId | nvarchar(10) | YES |  |
| SalesOrder | nvarchar(8) | YES |  |
| PurchaseOrder | nvarchar(25) | YES |  |
| Priority | int(10) | NO |  |
| UOM | nvarchar(5) | NO |  |
| Qty | decimal(28,10) | NO |  |
| OrderSource | int(10) | NO |  |
| OrderCode | nvarchar(256) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpReleaseCropDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | int(10) | NO |  |
| ReleaseCropId | int(10) | NO |  |
| Description | nvarchar(255) | NO | Item or line description |
| OperationId | nvarchar(10) | NO |  |
| NumberOfDays | int(10) | NO |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpReleaseCropHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ReleaseId | int(10) | NO |  |
| AssemblyId | nvarchar(24) | NO |  |
| RevisionNo | nvarchar(3) | NO |  |
| ParentItemId | nvarchar(24) | YES |  |
| CloneComponent | nvarchar(24) | YES |  |
| ReqStartDate | datetime | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpRequirements

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| ReleaseId | int(10) | NO |  |
| ReqId | int(10) | NO |  |
| ParentId | int(10) | YES |  |
| IndLevel | int(10) | NO |  |
| Step | int(10) | YES |  |
| Description | nvarchar(255) | YES | Item or line description |
| Type | tinyint(3) | NO |  |
| BLT | int(10) | NO |  |
| QTY | decimal(28,10) | NO |  |
| ReqSeq | int(10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| EstProcessTime | bigint(19) | NO |  |
| EstStartDate | datetime | YES |  |
| EstCompletionDate | datetime | YES |  |

### tblMpSubContractDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| SeqNo | int(10) | NO |  |
| TransDate | datetime | YES |  |
| QtySent | decimal(28,10) | NO |  |
| QtyReceived | decimal(28,10) | NO |  |
| QtyScrapped | decimal(28,10) | NO |  |
| UnitCost | decimal(28,10) | NO |  |
| VendorId | nvarchar(10) | YES | Vendor identifier (FK to vendor table) |
| VendorDocNo | nvarchar(30) | YES |  |
| VarianceCode | nvarchar(10) | YES |  |
| GlPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| PostedYn | bit | NO |  |

### tblMpSubContractSum

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| Description | nvarchar(255) | YES | Item or line description |
| LeadTime | int(10) | NO |  |
| RequiredDate | datetime | YES |  |
| OperationId | nvarchar(10) | YES |  |
| EstQtyRequired | decimal(28,10) | NO |  |
| EstPerPieceCost | decimal(28,10) | NO |  |
| CostGroupId | nvarchar(6) | YES |  |
| DefaultVendorId | nvarchar(10) | YES |  |
| Status | tinyint(3) | NO |  |
| Notes | nvarchar(-1) | YES |  |
| LinkSeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpTimeDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| SeqNo | int(10) | NO |  |
| TransDate | datetime | YES |  |
| MachineSetup | decimal(28,10) | NO |  |
| MachineSetupIn | smallint(5) | NO |  |
| MachineRun | decimal(28,10) | NO |  |
| MachineRunIn | smallint(5) | NO |  |
| LaborSetup | decimal(28,10) | NO |  |
| LaborSetupIn | smallint(5) | NO |  |
| Labor | decimal(28,10) | NO |  |
| LaborIn | smallint(5) | NO |  |
| EmployeeId | nvarchar(11) | YES |  |
| EmployeePayRate | decimal(28,10) | NO |  |
| QtyProduced | decimal(28,10) | NO |  |
| QtyScrapped | decimal(28,10) | NO |  |
| VarianceCode | nvarchar(10) | YES |  |
| BeginTime | datetime | YES |  |
| EndTime | datetime | YES |  |
| Hours | int(10) | YES |  |
| Mins | int(10) | YES |  |
| PostedPayrollYn | bit | NO |  |
| GlPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| PostedYn | bit | NO |  |

### tblMpTimeSum

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| LeadTime | int(10) | NO |  |
| RequiredDate | datetime | YES |  |
| ScheduleId | nvarchar(10) | YES |  |
| OperationId | nvarchar(10) | YES |  |
| OperSupervisor | nvarchar(20) | YES |  |
| WorkCenterId | nvarchar(10) | YES |  |
| LaborSetupTypeId | nvarchar(10) | YES |  |
| LaborTypeId | nvarchar(10) | YES |  |
| LaborSetupEst | int(10) | NO |  |
| LaborEst | int(10) | NO |  |
| MachineGroupId | nvarchar(10) | YES |  |
| LaborPctOvhd | decimal(28,10) | NO |  |
| FlatAmtOvhd | decimal(28,10) | NO |  |
| PerPieceOvhd | decimal(28,10) | NO |  |
| MachPctOvhd | decimal(28,10) | NO |  |
| HourlyCostFactorMach | decimal(28,10) | NO |  |
| PerPieceCostLbr | decimal(28,10) | NO |  |
| HourlyRateLbr | decimal(28,10) | NO |  |
| MachineSetupEst | int(10) | NO |  |
| MachineRunEst | int(10) | NO |  |
| QtyProducedEst | decimal(28,10) | NO |  |
| QtyScrappedEst | decimal(28,10) | NO |  |
| QueueTimeEst | int(10) | NO |  |
| WaitTimeEst | int(10) | NO |  |
| MoveTimeEst | int(10) | NO |  |
| OverlapYn | bit | NO |  |
| WorkCenterCostGroupId | nvarchar(6) | YES |  |
| MachineCostGroupId | nvarchar(6) | YES |  |
| LaborCostGroupId | nvarchar(6) | YES |  |
| LaborSetupCostGroupId | nvarchar(6) | YES |  |
| Status | tinyint(3) | NO |  |
| WSeqNo | int(10) | NO |  |
| MSeqNo | int(10) | NO |  |
| LSeqNo | int(10) | NO |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| HourlyRateLbrSetup | decimal(28,10) | NO |  |
| OperatorCount | tinyint(3) | NO |  |

### tblMpVarianceCodes

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| VarianceCode | nvarchar(10) | NO |  |
| Descr | nvarchar(255) | YES |  |
| ActiveYN | bit | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoCustLevel

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| CustLevel | nvarchar(10) | NO |  |
| Descr | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoHistDetailDSD

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| Uom | nvarchar(5) | YES |  |
| Status | tinyint(3) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtyShip | decimal(28,10) | YES |  |
| QtyPick | decimal(28,10) | YES |  |
| UnitPriceSell | decimal(28,10) | YES |  |
| UnitPriceSellFgn | decimal(28,10) | YES |  |
| TaxAmt | decimal(28,10) | YES |  |
| TaxAmtFgn | decimal(28,10) | YES |  |
| PackageType | nvarchar(15) | YES |  |
| QtySeqNum | int(10) | YES |  |
| DSDId | bigint(19) | YES |  |
| PickNotes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoHistDetailExtDSD

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtyShip | decimal(28,10) | YES |  |
| QtyAdj | decimal(28,10) | YES |  |
| SOTransId | nvarchar(8) | YES |  |
| Customer | nvarchar(255) | YES |  |
| Addr1 | nvarchar(30) | YES |  |
| Addr2 | nvarchar(30) | YES |  |
| City | nvarchar(30) | YES |  |
| Region | nvarchar(10) | YES |  |
| PostalCode | nvarchar(10) | YES |  |
| Country | nvarchar(6) | YES |  |
| LineType | smallint(5) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoHistDetailShipping

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| QtyShipped | decimal(28,10) | NO | Quantity shipped in units |
| PackageType | nvarchar(255) | YES |  |
| ShipMethod | nvarchar(6) | YES |  |
| TrackingNumber | nvarchar(255) | YES |  |
| VoidIndicator | bit | YES |  |
| EntryDate | datetime | NO |  |
| ShipDate | datetime | YES | Date order was shipped |
| NumberOfPackages | int(10) | YES |  |
| ActualWeight | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoHistHeaderDSD

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| RouteId | nvarchar(16) | YES |  |
| EstShipDate | datetime | YES |  |
| ActShipDate | datetime | YES |  |
| TransDate | datetime | YES |  |
| BatchIdTransIn | nvarchar(6) | YES |  |
| TruckId | nvarchar(35) | YES |  |
| DSDTransNo | nvarchar(16) | YES |  |
| DSDRouteId | nvarchar(16) | YES |  |
| DSDTruckId | nvarchar(35) | YES |  |
| UID | nvarchar(20) | YES |  |
| PostDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoHistOrderLinkDSD

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| SOTransID | nvarchar(8) | NO |  |
| SOEntryNum | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| QtyOrder | decimal(28,10) | YES |  |
| SoldToId | nvarchar(10) | YES |  |
| ReqShipDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoHistReturnedItem

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| PostRun | nvarchar(14) | NO |  |
| PostDate | datetime | YES |  |
| GlPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| Status | tinyint(3) | NO |  |
| ResCode | nvarchar(10) | YES |  |
| ResCodeDescr | nvarchar(35) | YES |  |
| RMANumber | nvarchar(15) | YES |  |
| CustId | nvarchar(10) | YES |  |
| TransId | nvarchar(8) | YES |  |
| EntryNum | int(10) | YES |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| ItemDescr | nvarchar(35) | YES |  |
| LocId | nvarchar(10) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocAId | nvarchar(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| ExtLocBId | nvarchar(10) | YES |  |
| EntryDate | datetime | YES |  |
| TransDate | datetime | YES |  |
| Units | nvarchar(5) | YES |  |
| QtyReturn | decimal(28,10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| UnitCost | decimal(28,10) | NO |  |
| CostExt | decimal(28,10) | NO |  |
| UnitPrice | decimal(28,10) | NO | Price per unit |
| PriceExt | decimal(28,10) | NO |  |
| GLAcctCOGS | nvarchar(255) | YES |  |
| GLAcctInv | nvarchar(255) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ReturnID | int(10) | NO |  |
| QtyStatus | smallint(5) | YES |  |

### tblSoItemLocPrice

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| CustLevel | nvarchar(10) | NO |  |
| Descr | nvarchar(35) | YES |  |
| PriceAdjBase | tinyint(3) | YES |  |
| PriceAdjType | tinyint(3) | YES |  |
| PriceAdjAmt | decimal(28,10) | YES |  |
| PriceAdjPromoYn | bit | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ID | bigint(19) | NO |  |

### tblSoItemLocPriceDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| HeaderID | bigint(19) | NO |  |
| Uom | nvarchar(5) | NO |  |
| BrkId | nvarchar(10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoPendingOrder

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| CustId | nvarchar(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| Description | nvarchar(255) | YES | Item or line description |
| LocId | nvarchar(10) | YES |  |
| Quantity | decimal(28,10) | NO |  |
| Uom | nvarchar(5) | YES |  |
| UnitPrice | decimal(28,10) | NO | Price per unit |
| AddnlDescr | nvarchar(-1) | YES |  |
| UserName | nvarchar(25) | NO |  |
| EntryDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoPriceContractCustomer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| HeaderId | bigint(19) | NO |  |
| CustId | nvarchar(10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoPriceContractDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | bigint(19) | NO |  |
| HeaderId | bigint(19) | NO |  |
| BreakAmount | decimal(28,10) | NO |  |
| BreakUOM | nvarchar(5) | YES |  |
| AdjustmentBase | tinyint(3) | NO |  |
| AdjustmentType | tinyint(3) | NO |  |
| AdjustmentAmount | decimal(28,10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoPriceContractHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | bigint(19) | NO |  |
| ContractPriceId | nvarchar(10) | NO |  |
| Description | nvarchar(35) | YES | Item or line description |
| PriceBreakType | smallint(5) | NO |  |
| StartDate | datetime | YES |  |
| EndDate | datetime | YES |  |
| CustomerFilter | nvarchar(-1) | YES |  |
| ItemFilter | nvarchar(-1) | YES |  |
| PerItemPricingYN | bit | YES |  |
| CustomerFilterSql | nvarchar(-1) | YES |  |
| ItemFilterSql | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoPriceContractItem

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| HeaderId | bigint(19) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoPricePromo

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PromoId | nvarchar(10) | NO |  |
| Descr | nvarchar(35) | YES |  |
| PriceIdFrom | nvarchar(10) | YES |  |
| PriceIdThru | nvarchar(10) | YES |  |
| CustLevelFrom | nvarchar(10) | YES |  |
| CustLevelThru | nvarchar(10) | YES |  |
| ProductLineFrom | nvarchar(12) | YES |  |
| ProductLineThru | nvarchar(12) | YES |  |
| ItemIdFrom | nvarchar(24) | YES |  |
| ItemIdThru | nvarchar(24) | YES |  |
| UomFrom | nvarchar(5) | YES |  |
| UomThru | nvarchar(5) | YES |  |
| LocIdFrom | nvarchar(10) | YES |  |
| LocIdThru | nvarchar(10) | YES |  |
| UsrFld1From | nvarchar(12) | YES |  |
| UsrFld1Thru | nvarchar(12) | YES |  |
| UsrFld2From | nvarchar(12) | YES |  |
| UsrFld2Thru | nvarchar(12) | YES |  |
| PriceAdjBase | tinyint(3) | NO |  |
| PriceAdjType | tinyint(3) | NO |  |
| PriceAdjAmt | decimal(28,10) | YES |  |
| DateStart | datetime | YES |  |
| DateEnd | datetime | YES |  |
| WebOnlyYn | bit | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoPriceStructDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PriceId | nvarchar(10) | NO |  |
| CustLevel | nvarchar(10) | NO |  |
| Descr | nvarchar(35) | YES |  |
| PriceAdjBase | tinyint(3) | YES |  |
| PriceAdjType | tinyint(3) | YES |  |
| PriceAdjAmt | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoPriceStructHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PriceId | nvarchar(10) | NO |  |
| Descr | nvarchar(35) | YES |  |
| DfltAdjBase | tinyint(3) | YES |  |
| DfltAdjType | tinyint(3) | YES |  |
| DfltAdjAmt | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoPromoItem

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PromoID | nvarchar(10) | NO |  |
| Description | nvarchar(35) | YES | Item or line description |
| StartDate | datetime | YES |  |
| EndDate | datetime | YES |  |
| SoldItemId | nvarchar(24) | NO |  |
| SoldQty | decimal(28,10) | YES |  |
| SoldUOM | nvarchar(5) | NO |  |
| PromoItemId | nvarchar(24) | NO |  |
| PromoQty | decimal(28,10) | YES |  |
| PromoUOM | nvarchar(5) | NO |  |
| GLAccount | nvarchar(255) | NO |  |
| CustomerFilter | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoReasonCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ResCode | nvarchar(10) | NO |  |
| Descr | nvarchar(35) | YES |  |
| ActiveYN | bit | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoRebateDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| RebateID | nvarchar(10) | NO |  |
| RebateQuantity | decimal(28,10) | NO |  |
| RebateUOM | nvarchar(5) | YES |  |
| BaseAmount | smallint(5) | NO |  |
| AmountType | smallint(5) | NO |  |
| RebateAmount | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoRebateHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| RebateID | nvarchar(10) | NO |  |
| Description | nvarchar(35) | NO | Item or line description |
| RebateType | smallint(5) | NO |  |
| StartDate | datetime | YES |  |
| EndDate | datetime | YES |  |
| CustomerFilter | nvarchar(-1) | YES |  |
| ItemFilter | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoRebateTrans

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| RebateID | nvarchar(10) | NO |  |
| InvcDate | datetime | NO |  |
| TransId | nvarchar(8) | NO |  |
| CustId | nvarchar(10) | NO |  |
| ShipToId | nvarchar(10) | YES |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| Quantity | decimal(28,10) | NO |  |
| RebateAmount | decimal(28,10) | NO |  |
| ExpDate | datetime | YES |  |
| Status | tinyint(3) | YES |  |
| PaymentNum | nvarchar(8) | YES |  |
| RebateAmtFgn | decimal(28,10) | YES |  |
| CurrencyID | nvarchar(6) | YES |  |
| ExchRate | decimal(28,10) | YES |  |

### tblSoReturnedItem

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| Status | tinyint(3) | YES |  |
| ResCode | nvarchar(10) | YES |  |
| RMANumber | nvarchar(15) | YES |  |
| CustID | nvarchar(10) | YES |  |
| TransId | nvarchar(8) | YES |  |
| EntryNum | int(10) | YES |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocAID | nvarchar(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| ExtLocBID | nvarchar(10) | YES |  |
| EntryDate | datetime | YES |  |
| TransDate | datetime | YES |  |
| Units | nvarchar(5) | YES |  |
| QtyReturn | decimal(28,10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| UnitCost | decimal(28,10) | YES |  |
| CostExt | decimal(28,10) | YES |  |
| UnitPrice | decimal(28,10) | YES | Price per unit |
| PriceExt | decimal(28,10) | YES |  |
| QtySeqNum | int(10) | NO |  |
| QtySeqNumExt | int(10) | NO |  |
| HistSeqNum | int(10) | NO |  |
| HistSeqNumSer | int(10) | NO |  |
| GLAcctCOGS | nvarchar(255) | YES |  |
| GLAcctInv | nvarchar(255) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QtyStatus | smallint(5) | YES |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |
| HistorySerID | bigint(19) | YES |  |

### tblSoSaleBlanket

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| BlanketRef | int(10) | NO |  |
| BatchId | nvarchar(6) | NO |  |
| BlanketId | nvarchar(8) | NO |  |
| BlanketType | smallint(5) | NO |  |
| BlanketStatus | smallint(5) | NO |  |
| ExpireDate | datetime | YES |  |
| CloseDate | datetime | YES |  |
| ContractDate | datetime | YES |  |
| ContractAmount | decimal(28,10) | NO |  |
| Freight | decimal(28,10) | NO |  |
| Misc | decimal(28,10) | NO |  |
| Subtotal | decimal(28,10) | NO |  |
| LocId | nvarchar(10) | YES |  |
| SoldToId | nvarchar(10) | YES |  |
| CustId | nvarchar(10) | YES |  |
| CurrencyId | nvarchar(6) | YES |  |
| CustLevel | nvarchar(10) | YES |  |
| TermsCode | nvarchar(6) | YES |  |
| DistCode | nvarchar(6) | YES |  |
| TaxableYN | bit | NO |  |
| TaxOnFreight | bit | NO |  |
| TaxClassFreight | tinyint(3) | NO |  |
| TaxClassMisc | tinyint(3) | NO |  |
| TaxGrpId | nvarchar(10) | YES |  |
| PODate | datetime | YES |  |
| CustPONum | nvarchar(25) | YES |  |
| ShipToId | nvarchar(10) | YES |  |
| ShipToName | nvarchar(30) | YES |  |
| ShipToAddr1 | nvarchar(30) | YES |  |
| ShipToAddr2 | nvarchar(60) | YES |  |
| ShipToCity | nvarchar(30) | YES | Shipping destination city |
| ShipToRegion | nvarchar(10) | YES |  |
| ShipToCountry | nvarchar(6) | YES |  |
| ShipToPostalCode | nvarchar(10) | YES |  |
| ShipToPhone | nvarchar(24) | YES |  |
| ShipVia | nvarchar(50) | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep1Pct | decimal(28,10) | NO |  |
| Rep1CommRate | decimal(28,10) | NO |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep2Pct | decimal(28,10) | NO |  |
| Rep2CommRate | decimal(28,10) | NO |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ShipToAttn | nvarchar(30) | YES |  |
| ShipMethod | nvarchar(6) | YES |  |
| TaxGrpID2 | nvarchar(10) | YES |  |
| FreightTermID | bigint(19) | YES |  |
| FreightAccountNumber | nvarchar(255) | YES |  |
| DeliverySurcharge | bit | NO |  |
| ResidentialYN | bit | NO |  |
| GlobalLocationNumber | nvarchar(13) | YES |  |

### tblSoSaleBlanketActivity

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| BlanketRef | int(10) | NO |  |
| BlanketDtlRef | int(10) | YES |  |
| EntryDate | datetime | NO |  |
| TransDate | datetime | NO |  |
| PostRun | nvarchar(14) | YES |  |
| TransId | nvarchar(8) | NO |  |
| TransType | smallint(5) | NO |  |
| RecType | smallint(5) | NO |  |
| Qty | decimal(28,10) | NO |  |
| PriceExt | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoSaleBlanketDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| BlanketRef | int(10) | NO |  |
| BlanketDtlRef | int(10) | NO |  |
| LineSeq | int(10) | NO |  |
| LocId | nvarchar(10) | YES |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| Descr | nvarchar(255) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| AddnlDescr | nvarchar(-1) | YES |  |
| CatId | nvarchar(2) | YES |  |
| TaxClass | tinyint(3) | NO |  |
| AcctCode | nvarchar(2) | YES |  |
| GLAcctSales | nvarchar(255) | YES |  |
| GLAcctCOGS | nvarchar(255) | YES |  |
| GLAcctInv | nvarchar(255) | YES |  |
| PriceId | nvarchar(10) | YES |  |
| PromoId | nvarchar(10) | YES |  |
| QtyOrdered | decimal(28,10) | NO | Quantity ordered by customer |
| QtyReleased | decimal(28,10) | NO |  |
| Units | nvarchar(5) | YES |  |
| UnitPrice | decimal(28,10) | NO | Price per unit |
| PriceExt | decimal(28,10) | NO |  |
| UnitCost | decimal(28,10) | NO |  |
| CostExt | decimal(28,10) | NO |  |
| GrpId | int(10) | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep1Pct | decimal(28,10) | YES |  |
| Rep1CommRate | decimal(28,10) | YES |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep2Pct | decimal(28,10) | YES |  |
| Rep2CommRate | decimal(28,10) | YES |  |
| UnitCommBasis | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CustomerPartNumber | nvarchar(255) | YES |  |

### tblSoSaleBlanketDetailSch

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| BlanketDtlRef | int(10) | NO |  |
| BlanketDtlSchRef | int(10) | NO |  |
| ReleaseDate | datetime | YES |  |
| QtyOrdered | decimal(28,10) | NO | Quantity ordered by customer |
| Status | tinyint(3) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoTransAdjustmentDSD

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| LoadId | nvarchar(8) | NO |  |
| Source | nvarchar(30) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| ItemIdEdit | nvarchar(24) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| LotNumEdit | nvarchar(16) | YES |  |
| LocId | nvarchar(10) | YES |  |
| SOTransID | nvarchar(8) | YES |  |
| SOEntryNum | int(10) | YES |  |
| TruckId | nvarchar(35) | YES |  |
| QtyShip | decimal(28,10) | YES |  |
| QtyShipEdit | decimal(28,10) | YES |  |
| Uom | nvarchar(5) | YES |  |
| UomEdit | nvarchar(5) | YES |  |
| Issue | nvarchar(-1) | YES |  |
| Status | smallint(5) | YES |  |
| Customer | nvarchar(255) | YES |  |
| CustomerEdit | nvarchar(10) | YES |  |
| Address | nvarchar(30) | YES |  |
| AddressEdit | nvarchar(30) | YES |  |
| City | nvarchar(30) | YES |  |
| CityEdit | nvarchar(30) | YES |  |
| Region | nvarchar(10) | YES |  |
| RegionEdit | nvarchar(10) | YES |  |
| PostalCode | nvarchar(10) | YES |  |
| PostalCodeEdit | nvarchar(10) | YES |  |
| ProviderTransId | nvarchar(255) | YES |  |
| ProviderOrderNum | nvarchar(255) | YES |  |
| Country | nvarchar(6) | YES |  |
| CountryEdit | nvarchar(6) | YES |  |
| Address2 | nvarchar(60) | YES |  |
| Address2Edit | nvarchar(60) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoTransDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransID | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| ItemJob | tinyint(3) | YES |  |
| LocId | nvarchar(10) | YES |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| JobId | nvarchar(10) | YES |  |
| PhaseId | nvarchar(10) | YES |  |
| JobCompleteYN | bit | YES |  |
| ItemType | tinyint(3) | YES |  |
| Descr | nvarchar(255) | YES |  |
| AddnlDescr | nvarchar(-1) | YES |  |
| CatId | nvarchar(2) | YES |  |
| TaxClass | tinyint(3) | NO |  |
| AcctCode | nvarchar(2) | YES |  |
| GLAcctSales | nvarchar(255) | YES |  |
| GLAcctCOGS | nvarchar(255) | YES |  |
| GLAcctInv | nvarchar(255) | YES |  |
| QtyOrdSell | decimal(28,10) | YES |  |
| UnitsSell | nvarchar(5) | YES |  |
| UnitsBase | nvarchar(5) | YES |  |
| QtyShipSell | decimal(28,10) | YES |  |
| QtyShipBase | decimal(28,10) | YES |  |
| QtyBackordSell | decimal(28,10) | YES |  |
| PriceID | nvarchar(10) | YES |  |
| UnitPriceSell | decimal(28,10) | YES |  |
| UnitPriceSellFgn | decimal(28,10) | YES |  |
| UnitCostSell | decimal(28,10) | YES |  |
| UnitCostSellFgn | decimal(28,10) | YES |  |
| PriceExt | decimal(28,10) | YES |  |
| PriceExtFgn | decimal(28,10) | YES |  |
| CostExtFgn | decimal(28,10) | YES |  |
| CostExt | decimal(28,10) | YES |  |
| PromoID | nvarchar(10) | YES |  |
| ReqShipDate | datetime | YES |  |
| ActShipDate | datetime | YES |  |
| EffectiveRate | decimal(28,10) | YES |  |
| OrigOrderQty | decimal(28,10) | YES |  |
| BinNum | nvarchar(10) | YES |  |
| ConversionFactor | decimal(28,10) | YES |  |
| LottedYN | bit | YES |  |
| InItemYN | bit | YES |  |
| HistSeqNum | int(10) | YES |  |
| GrpId | int(10) | YES |  |
| Kit | bit | YES |  |
| KitQty | decimal(28,10) | YES |  |
| KitQtyBackOrdered | decimal(28,10) | YES |  |
| OriCompQty | decimal(28,10) | YES |  |
| QtySeqNum_Cmtd | int(10) | YES |  |
| QtySeqNum | int(10) | YES |  |
| LineSeq | int(10) | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep1Pct | decimal(28,10) | YES |  |
| Rep1CommRate | decimal(28,10) | YES |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep2Pct | decimal(28,10) | YES |  |
| Rep2CommRate | decimal(28,10) | YES |  |
| UnitCommBasis | decimal(28,10) | YES |  |
| UnitCommBasisFgn | decimal(28,10) | YES |  |
| PriceAdjType | tinyint(3) | YES |  |
| PriceAdjPct | decimal(28,10) | YES |  |
| PriceAdjAmt | decimal(28,10) | YES |  |
| PriceAdjAmtFgn | decimal(28,10) | YES |  |
| Status | tinyint(3) | YES |  |
| TotQtyOrdSell | decimal(28,10) | YES |  |
| TotQtyShipSell | decimal(28,10) | YES |  |
| ResCode | nvarchar(10) | YES |  |
| UnitPriceSellBasis | decimal(28,10) | YES |  |
| UnitPriceSellBasisFgn | decimal(28,10) | YES |  |
| BlanketDtlRef | int(10) | YES |  |
| BOLNum | nvarchar(17) | YES |  |
| LinkSeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| TotCostShipSell | decimal(28,10) | NO |  |
| CustomerPartNumber | nvarchar(255) | YES |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |
| QuantityCmtdID | bigint(19) | YES |  |

### tblSoTransDetailAdj

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| AdjDescription | nvarchar(35) | YES |  |
| AdjType | tinyint(3) | NO |  |
| AmountType | tinyint(3) | YES |  |
| AdjPercent | decimal(28,10) | YES |  |
| AdjAmount | decimal(28,10) | YES |  |
| AdjAmountFgn | decimal(28,10) | YES |  |
| GLAccount | nvarchar(255) | YES |  |
| PrintYN | bit | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoTransDetailDSD

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| Uom | nvarchar(5) | YES |  |
| Status | tinyint(3) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtyShip | decimal(28,10) | YES |  |
| QtyPick | decimal(28,10) | YES |  |
| UnitPriceSell | decimal(28,10) | YES |  |
| UnitPriceSellFgn | decimal(28,10) | YES |  |
| TaxAmt | decimal(28,10) | YES |  |
| TaxAmtFgn | decimal(28,10) | YES |  |
| PackageType | nvarchar(15) | YES |  |
| QtySeqNum | int(10) | YES |  |
| DSDId | bigint(19) | YES |  |
| PickNotes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoTransDetailExt

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| QtyOrder | decimal(28,10) | NO |  |
| QtyFilled | decimal(28,10) | NO |  |
| CostUnit | decimal(28,10) | NO |  |
| CostUnitFgn | decimal(28,10) | NO |  |
| HistSeqNum | int(10) | YES |  |
| QtySeqNum_Cmtd | int(10) | YES |  |
| QtySeqNum | int(10) | YES |  |
| QtySeqNum_Ext | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QtyStatus | smallint(5) | YES |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |
| QuantityCmtdID | bigint(19) | YES |  |

### tblSoTransDetailShipping

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| ExtSeqNum | int(10) | YES |  |
| SerSeqNum | int(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| QtyShipped | decimal(28,10) | NO | Quantity shipped in units |
| PackageType | nvarchar(255) | YES |  |
| ShipMethod | nvarchar(6) | YES |  |
| TrackingNumber | nvarchar(255) | YES |  |
| VoidIndicator | bit | YES |  |
| EntryDate | datetime | NO |  |
| ShipDate | datetime | YES | Date order was shipped |
| NumberOfPackages | int(10) | YES |  |
| ActualWeight | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoTransEstPickQtyDSD

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| TransDate | datetime | YES |  |
| LotNum | nvarchar(16) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtySeqNumExt | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoTransHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| TransType | smallint(5) | YES |  |
| VoidYn | bit | NO |  |
| Layaway | bit | YES |  |
| BatchId | nvarchar(6) | NO |  |
| LocId | nvarchar(10) | YES |  |
| SoldToId | nvarchar(10) | YES |  |
| CustId | nvarchar(10) | YES |  |
| CustLevel | nvarchar(10) | YES |  |
| ShipToID | nvarchar(10) | YES |  |
| ShipToName | nvarchar(30) | YES |  |
| ShipToAddr1 | nvarchar(50) | YES |  |
| ShipToAddr2 | nvarchar(60) | YES |  |
| ShipToCity | nvarchar(30) | YES | Shipping destination city |
| ShipToRegion | nvarchar(10) | YES |  |
| ShipToCountry | nvarchar(6) | YES |  |
| ShipToPostalCode | nvarchar(10) | YES |  |
| ShipToPhone | nvarchar(24) | YES |  |
| ShipVia | nvarchar(50) | YES |  |
| TermsCode | nvarchar(6) | YES |  |
| DistCode | nvarchar(6) | YES |  |
| InvcNum | nvarchar(15) | YES |  |
| OrgInvcNum | nvarchar(15) | YES |  |
| OrgInvoiceID | int(10) | YES |  |
| InvcDate | datetime | YES |  |
| TransDate | datetime | YES |  |
| PODate | datetime | YES |  |
| CustPONum | nvarchar(25) | YES |  |
| ShipNum | nvarchar(30) | YES |  |
| ReqShipDate | datetime | YES |  |
| ActShipDate | datetime | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep1Pct | decimal(28,10) | YES |  |
| Rep1CommRate | decimal(28,10) | YES |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep2Pct | decimal(28,10) | YES |  |
| Rep2CommRate | decimal(28,10) | YES |  |
| TaxableYN | bit | YES |  |
| TaxOnFreight | bit | YES |  |
| TaxClassFreight | tinyint(3) | YES |  |
| TaxClassMisc | tinyint(3) | YES |  |
| TaxGrpID | nvarchar(10) | YES |  |
| TaxableSales | decimal(28,10) | YES |  |
| NonTaxableSales | decimal(28,10) | YES |  |
| SalesTax | decimal(28,10) | YES |  |
| Freight | decimal(28,10) | YES |  |
| Misc | decimal(28,10) | YES |  |
| TotCost | decimal(28,10) | YES |  |
| CurrencyID | nvarchar(6) | YES |  |
| ExchRate | decimal(28,10) | YES |  |
| PickNum | nvarchar(15) | YES |  |
| PrintAcknowStatus | tinyint(3) | NO |  |
| PrintPackStatus | tinyint(3) | NO |  |
| PackNum | nvarchar(15) | YES |  |
| PostDate | datetime | YES |  |
| GLPeriod | smallint(5) | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| PrintInvcStatus | tinyint(3) | YES |  |
| PrintPickStatus | tinyint(3) | YES |  |
| NetDueDate | datetime | YES |  |
| DiscDueDate | datetime | YES |  |
| DiscAmt | decimal(28,10) | YES |  |
| DiscAmtFgn | decimal(28,10) | NO |  |
| TaxAmtAdj | decimal(28,10) | YES |  |
| TaxAdj | tinyint(3) | YES |  |
| TaxLocAdj | nvarchar(10) | YES |  |
| TaxClassAdj | tinyint(3) | YES |  |
| TaxableSalesFgn | decimal(28,10) | YES |  |
| NonTaxableSalesFgn | decimal(28,10) | YES |  |
| SalesTaxFgn | decimal(28,10) | YES |  |
| FreightFgn | decimal(28,10) | YES |  |
| MiscFgn | decimal(28,10) | YES |  |
| TotCostFgn | decimal(28,10) | YES |  |
| TaxAmtAdjFgn | decimal(28,10) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| BlanketRef | int(10) | YES |  |
| SourceId | uniqueidentifier | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ShipToAttn | nvarchar(30) | YES |  |
| ShipMethod | nvarchar(6) | YES |  |
| OrderState | tinyint(3) | NO |  |
| TaxGrpID2 | nvarchar(10) | YES |  |
| FreightTermID | bigint(19) | YES |  |
| FreightAccountNumber | nvarchar(255) | YES |  |
| DeliverySurcharge | bit | NO |  |
| ResidentialYN | bit | NO |  |
| GlobalLocationNumber | nvarchar(13) | YES |  |
| TotalCharges | decimal(28,10) | NO |  |
| ActualWeight | decimal(28,10) | NO |  |
| ShipToFax | nvarchar(15) | YES |  |
| ShipToEmail | nvarchar(255) | YES |  |
| NumberOfPackage | int(10) | YES |  |
| ReqDeliveryDate | datetime | YES |  |
| GeneralDelivery | bit | NO |  |
| Hold | bit | NO |  |
| LatitudeCoordinates | decimal(28,10) | YES |  |
| LongitudeCoordinates | decimal(28,10) | YES |  |
| ValidAddress | bit | NO |  |

### tblSoTransHeaderDSD

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| RouteId | nvarchar(16) | YES |  |
| EstShipDate | datetime | YES |  |
| ActShipDate | datetime | YES |  |
| TransDate | datetime | YES |  |
| BatchIdTransIn | nvarchar(6) | YES |  |
| TruckId | nvarchar(35) | YES |  |
| DSDTransNo | nvarchar(16) | YES |  |
| DSDRouteId | nvarchar(16) | YES |  |
| DSDTruckId | nvarchar(35) | YES |  |
| UID | nvarchar(20) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoTransOrderLinkDSD

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SOTransID | nvarchar(8) | NO |  |
| SOEntryNum | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| QtyOrder | decimal(28,10) | YES |  |
| SoldToId | nvarchar(10) | YES |  |
| ReqShipDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoTransPmt

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PmtNum | int(10) | NO |  |
| PmtDate | datetime | YES |  |
| TransId | nvarchar(8) | NO |  |
| DepositId | nvarchar(6) | NO |  |
| LinkId | int(10) | NO |  |
| PmtMethodId | nvarchar(10) | NO |  |
| CcNum | nvarchar(255) | YES |  |
| CcHolder | nvarchar(30) | YES |  |
| CcExpire | datetime | YES |  |
| CcAuth | nvarchar(255) | YES |  |
| CheckNum | nvarchar(10) | YES |  |
| Note | nvarchar(25) | YES |  |
| PmtAmt | decimal(28,10) | YES |  |
| PmtAmtFgn | decimal(28,10) | YES |  |
| CurrencyId | nvarchar(6) | NO |  |
| ExchRate | decimal(28,10) | YES |  |
| CalcGainLoss | decimal(28,10) | YES |  |
| PostedYn | bit | YES |  |
| CcSecCode | nvarchar(6) | YES |  |
| BankName | nvarchar(30) | YES |  |
| BankRoutingCode | nvarchar(9) | YES |  |
| BankAcctNum | nvarchar(255) | YES |  |
| GlPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| GlAcctReceivables | nvarchar(255) | YES |  |
| GlAcctGainLoss | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ExtPmtActivityID | bigint(19) | YES |  |

### tblSoTransSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | NO |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| CostUnit | decimal(28,10) | NO |  |
| CostUnitFgn | decimal(28,10) | NO |  |
| CostUnitACV | decimal(28,10) | NO |  |
| PriceUnit | decimal(28,10) | NO |  |
| PriceUnitFgn | decimal(28,10) | NO |  |
| HistSeqNum | int(10) | NO |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNum | int(10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QtyStatus | smallint(5) | YES |  |
| HistorySerID | bigint(19) | YES |  |

### tblSoTransShipDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ShipID | bigint(19) | NO |  |
| EntryNum | int(10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoTransShipHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ShipID | bigint(19) | NO |  |
| ShipEntryNum | int(10) | NO |  |
| ShipNum | nvarchar(30) | YES |  |
| ShipDate | datetime | YES | Date order was shipped |
| TransId | nvarchar(8) | NO |  |
| UID | nvarchar(20) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoTransShipQtyDSD

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| ShipDate | datetime | YES | Date order was shipped |
| LotNum | nvarchar(16) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| QtyShip | decimal(28,10) | YES |  |
| CustId | nvarchar(10) | YES |  |
| Source | tinyint(3) | YES |  |
| TruckId | nvarchar(35) | YES |  |
| RouteId | nvarchar(16) | YES |  |
| ProviderTransId | nvarchar(255) | YES |  |
| ProviderOrderNum | nvarchar(255) | YES |  |
| Uom | nvarchar(5) | YES |  |
| ContactId | nvarchar(255) | YES |  |
| Address | nvarchar(30) | YES |  |
| City | nvarchar(30) | YES |  |
| Region | nvarchar(10) | YES |  |
| PostalCode | nvarchar(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| Address2 | nvarchar(60) | YES |  |
| Country | nvarchar(6) | YES |  |

### tblSoTransTax

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| TaxLocID | nvarchar(10) | NO |  |
| TaxClass | tinyint(3) | NO |  |
| Level | tinyint(3) | YES |  |
| TaxAmt | decimal(28,10) | YES |  |
| TaxAmtFgn | decimal(28,10) | YES |  |
| Taxable | decimal(28,10) | YES |  |
| TaxableFgn | decimal(28,10) | YES |  |
| NonTaxable | decimal(28,10) | YES |  |
| NonTaxableFgn | decimal(28,10) | YES |  |
| LiabilityAcct | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| TaxGroupType | tinyint(3) | NO |  |
| ExpenseAccount | nvarchar(255) | YES |  |

## CLE Database

### tblApCheckPosPay

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| BankID | nvarchar(10) | NO |  |
| CheckNumber | nvarchar(10) | NO |  |
| AccountNumber | nvarchar(255) | YES |  |
| ActionType | tinyint(3) | NO |  |
| TransactionType | tinyint(3) | NO |  |
| CheckAmount | decimal(28,10) | NO |  |
| CheckDate | datetime | YES |  |
| PayeeName | nvarchar(30) | YES |  |
| PayeeAddress1 | nvarchar(30) | YES |  |
| PayeeAddress2 | nvarchar(60) | YES |  |
| PayeeCity | nvarchar(30) | YES |  |
| PayeeRegion | nvarchar(10) | YES |  |
| PayeePostalCode | nvarchar(10) | YES |  |
| BatchID | nvarchar(6) | YES |  |
| PostRun | nvarchar(14) | YES |  |
| TransmitDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApDistCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| DistCode | nvarchar(6) | NO |  |
| Desc | nvarchar(25) | YES |  |
| PayablesGLAcct | nvarchar(255) | YES |  |
| SalesTaxGLAcct | nvarchar(255) | YES |  |
| FreightGLAcct | nvarchar(255) | YES |  |
| MiscGLAcct | nvarchar(255) | YES |  |
| AccrualGLAcct | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| DepositGLAcct | nvarchar(255) | YES |  |

### tblApDivCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| DivisionID | nvarchar(6) | NO |  |
| Desc | nvarchar(25) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApHistAlloc

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| InvoiceNum | nvarchar(15) | NO |  |
| EntryNum | int(10) | NO |  |
| Counter | int(10) | NO |  |
| TransAllocId | nvarchar(10) | NO |  |
| AcctId | nvarchar(255) | YES |  |
| Amount | decimal(28,10) | YES |  |
| AmountFgn | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApHistDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransID | nvarchar(8) | NO |  |
| InvoiceNum | nvarchar(15) | NO |  |
| EntryNum | int(10) | NO |  |
| LineSeq | int(10) | YES |  |
| PartId | nvarchar(24) | YES |  |
| PartType | tinyint(3) | YES |  |
| WhseId | nvarchar(10) | YES |  |
| Desc | nvarchar(255) | YES |  |
| Qty | decimal(28,10) | YES |  |
| QtyBase | decimal(28,10) | YES |  |
| Units | nvarchar(5) | YES |  |
| UnitsBase | nvarchar(5) | YES |  |
| UnitCost | decimal(28,10) | YES |  |
| UnitCostFgn | decimal(28,10) | YES |  |
| ExtCost | decimal(28,10) | YES |  |
| ExtCostFgn | decimal(28,10) | YES |  |
| GLDesc | nvarchar(30) | YES |  |
| AddnlDesc | nvarchar(-1) | YES |  |
| HistSeqNum | int(10) | YES |  |
| TaxClass | tinyint(3) | YES |  |
| BinNum | nvarchar(10) | YES |  |
| ConversionFactor | decimal(28,10) | YES |  |
| LottedYN | bit | YES |  |
| InItemYN | bit | YES |  |
| GLAcct | nvarchar(255) | YES |  |
| GLAcctWIP | nvarchar(255) | YES |  |
| GLAcctSales | nvarchar(255) | YES |  |
| TransHistId | nvarchar(10) | YES |  |
| CustomerID | nvarchar(10) | YES |  |
| JobId | nvarchar(10) | YES |  |
| ProjName | nvarchar(30) | YES |  |
| PhaseId | nvarchar(10) | YES |  |
| PhaseName | nvarchar(30) | YES |  |
| TaskId | nvarchar(10) | YES |  |
| TaskName | nvarchar(30) | YES |  |
| UnitInc | decimal(28,10) | YES |  |
| ExtInc | decimal(28,10) | YES |  |
| ProjItemYn | bit | YES |  |
| CostType | nvarchar(6) | YES |  |
| CF | xml(-1) | YES |  |
| VendorPartNumber | nvarchar(255) | YES |  |
| ExtLocAID | nvarchar(10) | YES |  |
| ExtLocBID | nvarchar(10) | YES |  |
| QtySeqNum_Ext | int(10) | YES |  |
| QtyStatus | int(10) | YES |  |
| QuantityID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblApHistHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| InvoiceNum | nvarchar(15) | NO |  |
| BatchId | nvarchar(6) | YES |  |
| WhseId | nvarchar(10) | YES |  |
| VendorId | nvarchar(10) | YES | Vendor identifier (FK to vendor table) |
| InvoiceDate | datetime | YES | Date invoice was created |
| TransType | smallint(5) | YES |  |
| PONum | nvarchar(25) | YES |  |
| DistCode | nvarchar(6) | YES |  |
| TermsCode | nvarchar(6) | YES |  |
| DueDate1 | datetime | YES |  |
| DueDate2 | datetime | YES |  |
| DueDate3 | datetime | YES |  |
| PmtAmt1 | decimal(28,10) | YES |  |
| PmtAmt2 | decimal(28,10) | YES |  |
| PmtAmt3 | decimal(28,10) | YES |  |
| Subtotal | decimal(28,10) | YES |  |
| SalesTax | decimal(28,10) | YES |  |
| Freight | decimal(28,10) | YES |  |
| Misc | decimal(28,10) | YES |  |
| CashDisc | decimal(28,10) | YES |  |
| PrepaidAmt | decimal(28,10) | YES |  |
| CurrencyId | nvarchar(6) | YES |  |
| ExchRate | decimal(28,10) | YES |  |
| PmtCurrencyId | nvarchar(6) | YES |  |
| PmtExchRate | decimal(28,10) | NO |  |
| PmtAmt1Fgn | decimal(28,10) | YES |  |
| PmtAmt2Fgn | decimal(28,10) | YES |  |
| PmtAmt3Fgn | decimal(28,10) | YES |  |
| SubtotalFgn | decimal(28,10) | YES |  |
| SalesTaxFgn | decimal(28,10) | YES |  |
| FreightFgn | decimal(28,10) | YES |  |
| MiscFgn | decimal(28,10) | YES |  |
| CashDiscFgn | decimal(28,10) | YES |  |
| PrepaidAmtFgn | decimal(28,10) | YES |  |
| CheckNum | nvarchar(50) | YES |  |
| CheckDate | datetime | YES |  |
| PostDate | datetime | YES |  |
| GLPeriod | smallint(5) | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| Ten99InvoiceYN | bit | YES |  |
| Status | tinyint(3) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| TaxGrpID | nvarchar(10) | YES |  |
| TaxableYn | bit | YES |  |
| Taxable | decimal(28,10) | YES |  |
| NonTaxable | decimal(28,10) | YES |  |
| TaxableFgn | decimal(28,10) | YES |  |
| NonTaxableFgn | decimal(28,10) | YES |  |
| TaxClassFreight | tinyint(3) | YES |  |
| TaxClassMisc | tinyint(3) | YES |  |
| TaxLocID1 | nvarchar(10) | YES |  |
| TaxAmt1 | decimal(28,10) | YES |  |
| TaxAmt1Fgn | decimal(28,10) | YES |  |
| TaxLocID2 | nvarchar(10) | YES |  |
| TaxAmt2 | decimal(28,10) | YES |  |
| TaxAmt2Fgn | decimal(28,10) | YES |  |
| TaxLocID3 | nvarchar(10) | YES |  |
| TaxAmt3 | decimal(28,10) | YES |  |
| TaxAmt3Fgn | decimal(28,10) | YES |  |
| TaxLocID4 | nvarchar(10) | YES |  |
| TaxAmt4 | decimal(28,10) | YES |  |
| TaxAmt4Fgn | decimal(28,10) | YES |  |
| TaxLocID5 | nvarchar(10) | YES |  |
| TaxAmt5 | decimal(28,10) | YES |  |
| TaxAmt5Fgn | decimal(28,10) | YES |  |
| TaxAdjClass | tinyint(3) | YES |  |
| TaxAdjLocID | nvarchar(10) | YES |  |
| TaxAdjAmt | decimal(28,10) | YES |  |
| TaxAdjAmtFgn | decimal(28,10) | YES |  |
| Source | tinyint(3) | YES |  |
| SumHistPeriod | smallint(5) | YES |  |
| GLAcctAP | nvarchar(255) | YES |  |
| GLAcctFreight | nvarchar(255) | YES |  |
| GLAcctTaxAdj | nvarchar(255) | YES |  |
| GLAcctMisc | nvarchar(255) | YES |  |
| BankID | nvarchar(10) | YES |  |
| ChkGlPeriod | smallint(5) | YES |  |
| ChkFiscalYear | smallint(5) | YES |  |
| DiscDueDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| UID | bigint(19) | NO |  |
| TaxGrpID2 | nvarchar(10) | YES |  |

### tblApHistInvoiceTax

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| InvcNum | nvarchar(15) | NO |  |
| TaxLocID | nvarchar(10) | NO |  |
| TaxClass | tinyint(3) | NO |  |
| ExpAcct | nvarchar(255) | NO |  |
| TaxAmt | decimal(28,10) | YES |  |
| Refundable | decimal(28,10) | YES |  |
| Taxable | decimal(28,10) | YES |  |
| NonTaxable | decimal(28,10) | YES |  |
| RefundAcct | nvarchar(255) | YES |  |
| TaxAmtFgn | decimal(28,10) | YES |  |
| TaxableFgn | decimal(28,10) | YES |  |
| NonTaxableFgn | decimal(28,10) | YES |  |
| RefundableFgn | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| TaxGroupType | tinyint(3) | NO |  |
| LiabilityAccount | nvarchar(255) | YES |  |

### tblApHistLot

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| InvoiceNum | nvarchar(15) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | nvarchar(15) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtyFilled | decimal(28,10) | YES |  |
| QtyBkord | decimal(28,10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ExtLocAID | nvarchar(10) | YES |  |
| ExtLocBID | nvarchar(10) | YES |  |
| QtySeqNum_Ext | int(10) | YES |  |
| QtyStatus | int(10) | YES |  |
| QuantityID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblApHistRecur

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| RecurID | nvarchar(10) | NO |  |
| CopyDate | datetime | NO |  |
| BillDate | datetime | YES |  |
| Amount | decimal(28,10) | YES |  |
| AmountFgn | decimal(28,10) | YES |  |
| PostRun | nvarchar(14) | YES |  |
| TransID | nvarchar(8) | NO |  |
| Source | tinyint(3) | NO |  |
| UserID | nvarchar(20) | NO |  |
| CF | xml(-1) | YES |  |

### tblApHistSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| InvoiceNum | nvarchar(15) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | nvarchar(15) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| ExtLocAID | nvarchar(10) | YES |  |
| ExtLocBID | nvarchar(10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| PriceUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| PriceUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| QtyStatus | int(10) | YES |  |
| HistorySerID | bigint(19) | YES |  |

### tblApOpenInvoice

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| VendorID | nvarchar(10) | NO |  |
| InvoiceNum | nvarchar(15) | NO |  |
| Status | tinyint(3) | YES |  |
| Ten99InvoiceYN | bit | YES |  |
| DistCode | nvarchar(6) | YES |  |
| InvoiceDate | datetime | YES | Date invoice was created |
| DiscDueDate | datetime | YES |  |
| NetDueDate | datetime | YES |  |
| GrossAmtDue | decimal(28,10) | YES |  |
| BaseGrossAmtDue | decimal(28,10) | YES |  |
| DiscAmt | decimal(28,10) | YES |  |
| GrossAmtDueFgn | decimal(28,10) | YES |  |
| DiscAmtFgn | decimal(28,10) | YES |  |
| CheckNum | nvarchar(10) | YES |  |
| CheckDate | datetime | YES |  |
| CurrencyId | nvarchar(6) | NO |  |
| ExchRate | decimal(28,10) | YES |  |
| GlPeriod | smallint(5) | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| CheckPeriod | smallint(5) | YES |  |
| CheckYear | smallint(5) | YES |  |
| TermsCode | nvarchar(6) | YES |  |
| VoidCreatedDate | datetime | YES |  |
| BankID | nvarchar(10) | YES |  |
| PmtCurrencyId | nvarchar(6) | YES |  |
| PmtExchRate | decimal(28,10) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| PostRun | nvarchar(14) | YES |  |
| TransId | nvarchar(255) | YES |  |
| GLAcctAP | nvarchar(255) | NO |  |
| APGrossAmtDue | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| GroupID | int(10) | YES |  |

### tblApPayment

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | int(10) | NO |  |
| ControlID | int(10) | NO |  |
| PmtType | tinyint(3) | NO |  |
| PaymentNum | nvarchar(10) | YES |  |
| PaymentDate | datetime | NO |  |
| FiscalPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| DeliveryType | tinyint(3) | NO |  |
| BankAcctNum | nvarchar(255) | YES |  |
| RoutingCode | nvarchar(9) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| BankAccountType | tinyint(3) | NO |  |

### tblApPaymentControl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | int(10) | NO |  |
| BatchID | nvarchar(6) | NO |  |
| Filter | nvarchar(-1) | YES |  |
| DisplayFilter | nvarchar(-1) | YES |  |
| InvoicesDue | datetime | NO |  |
| DiscountsDue | datetime | NO |  |
| PaymentDate | datetime | NO |  |
| FiscalPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| BankID | nvarchar(10) | NO |  |
| CurrencyID | nvarchar(6) | NO |  |
| GLCashAcct | nvarchar(255) | NO |  |
| GLDiscAcct | nvarchar(255) | NO |  |
| TransmitDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ACHBatch | int(10) | YES |  |

### tblApPaymentDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | int(10) | NO |  |
| PaymentID | int(10) | NO |  |
| InvoiceCounter | int(10) | NO |  |
| ControlID | int(10) | NO |  |
| GrossAmtDue | decimal(28,10) | NO |  |
| GrossAmtDueBase | decimal(28,10) | NO |  |
| DiscLost | decimal(28,10) | NO |  |
| DiscLostBase | decimal(28,10) | NO |  |
| DiscTaken | decimal(28,10) | NO |  |
| DiscTakenBase | decimal(28,10) | NO |  |
| PaymentAmt | decimal(28,10) | NO |  |
| PaymentAmtBase | decimal(28,10) | NO |  |
| GLAcctGainLoss | nvarchar(255) | YES |  |
| GLGainLossAmt | decimal(28,10) | NO |  |
| GLGainLossAmtBase | decimal(28,10) | NO |  |
| DropFlagYN | bit | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| AdjAmt | decimal(28,10) | NO |  |
| AdjAmtFgn | decimal(28,10) | NO |  |

### tblApPaymentDetailTax

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| PaymentID | int(10) | NO |  |
| PaymentDetailID | int(10) | NO |  |
| TaxLocID | nvarchar(10) | NO |  |
| TaxClass | tinyint(3) | NO |  |
| Level | tinyint(3) | NO |  |
| TaxAmt | decimal(28,10) | NO |  |
| TaxAmtFgn | decimal(28,10) | NO |  |
| Taxable | decimal(28,10) | NO |  |
| TaxableFgn | decimal(28,10) | NO |  |
| NonTaxable | decimal(28,10) | NO |  |
| NonTaxableFgn | decimal(28,10) | NO |  |
| Refundable | decimal(28,10) | NO |  |
| RefundableFgn | decimal(28,10) | NO |  |
| LiabilityAcct | nvarchar(255) | YES |  |
| ExpenseAcct | nvarchar(255) | YES |  |
| RefundAcct | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApPaymentHistDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| HeaderID | bigint(19) | NO |  |
| InvoiceCounter | int(10) | NO |  |
| InvoiceDate | datetime | NO | Date invoice was created |
| InvoiceNum | nvarchar(15) | NO |  |
| DistCode | nvarchar(6) | NO |  |
| TermsCode | nvarchar(6) | NO |  |
| CurrencyID | nvarchar(6) | NO |  |
| NetDueDate | datetime | NO |  |
| DiscDueDate | datetime | YES |  |
| GrossAmtDue | decimal(28,10) | NO |  |
| GrossAmtDueBase | decimal(28,10) | NO |  |
| DiscLost | decimal(28,10) | NO |  |
| DiscLostBase | decimal(28,10) | NO |  |
| DiscTaken | decimal(28,10) | NO |  |
| DiscTakenBase | decimal(28,10) | NO |  |
| PaymentAmt | decimal(28,10) | NO |  |
| PaymentAmtBase | decimal(28,10) | NO |  |
| GLAcctAP | nvarchar(255) | NO |  |
| GLPayableAmt | decimal(28,10) | NO |  |
| GLPayableAmtBase | decimal(28,10) | NO |  |
| GLDiscAmt | decimal(28,10) | NO |  |
| GLDiscAmtBase | decimal(28,10) | NO |  |
| GLAcctGainLoss | nvarchar(255) | YES |  |
| GLGainLossAmt | decimal(28,10) | NO |  |
| GLGainLossAmtBase | decimal(28,10) | NO |  |
| Ten99InvoiceYN | bit | NO |  |
| BaseGrossAmtDue | decimal(28,10) | NO |  |
| APGrossAmtDue | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| AdjAmt | decimal(28,10) | NO |  |
| AdjAmtFgn | decimal(28,10) | NO |  |

### tblApPaymentHistDetailTax

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| HeaderID | int(10) | NO |  |
| DetailID | int(10) | NO |  |
| TaxLocID | nvarchar(10) | NO |  |
| TaxClass | tinyint(3) | NO |  |
| Level | tinyint(3) | NO |  |
| TaxAmt | decimal(28,10) | NO |  |
| TaxAmtFgn | decimal(28,10) | NO |  |
| Taxable | decimal(28,10) | NO |  |
| TaxableFgn | decimal(28,10) | NO |  |
| NonTaxable | decimal(28,10) | NO |  |
| NonTaxableFgn | decimal(28,10) | NO |  |
| Refundable | decimal(28,10) | NO |  |
| RefundableFgn | decimal(28,10) | NO |  |
| LiabilityAcct | nvarchar(255) | YES |  |
| ExpenseAcct | nvarchar(255) | YES |  |
| RefundAcct | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApPaymentHistDetailTen99

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| Ten99Amt | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |

### tblApPaymentHistHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| PostRun | nvarchar(14) | NO |  |
| PaymentID | int(10) | NO |  |
| BatchId | nvarchar(6) | NO |  |
| VendorID | nvarchar(10) | NO |  |
| PmtType | tinyint(3) | NO |  |
| PaymentDate | datetime | NO |  |
| PaymentRun | datetime | NO |  |
| PaymentNum | nvarchar(10) | YES |  |
| PaymentAmt | decimal(28,10) | NO |  |
| PaymentAmtBase | decimal(28,10) | NO |  |
| CurrencyID | nvarchar(6) | NO |  |
| BankId | nvarchar(10) | NO |  |
| BankAcctNum | nvarchar(255) | YES |  |
| RoutingCode | nvarchar(9) | YES |  |
| FiscalPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| PayToName | nvarchar(30) | YES |  |
| PayToAttn | nvarchar(30) | YES |  |
| PayToAddr1 | nvarchar(30) | YES |  |
| PayToAddr2 | nvarchar(60) | YES |  |
| PayToCity | nvarchar(30) | YES |  |
| PayToRegion | nvarchar(10) | YES |  |
| PayToCountry | nvarchar(6) | YES |  |
| PayToPostalCode | nvarchar(10) | YES |  |
| DeliveryType | tinyint(3) | YES |  |
| GLCashAcct | nvarchar(255) | NO |  |
| GLDiscAcct | nvarchar(255) | NO |  |
| VoidDate | datetime | YES |  |
| VoidFiscalPeriod | smallint(5) | YES |  |
| VoidFiscalYear | smallint(5) | YES |  |
| CF | xml(-1) | YES |  |
| BankAccountType | tinyint(3) | NO |  |
| VoidPostRun | nvarchar(14) | YES |  |

### tblApPriorityCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PriorityCode | nvarchar(1) | NO |  |
| Desc | nvarchar(25) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApRecurDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| RecurID | nvarchar(10) | NO |  |
| EntryNum | int(10) | NO |  |
| LineSeq | int(10) | YES |  |
| PartId | nvarchar(24) | YES |  |
| PartType | tinyint(3) | YES |  |
| Desc | nvarchar(255) | YES |  |
| LocId | nvarchar(10) | YES |  |
| JobId | nvarchar(10) | YES |  |
| PhaseId | nvarchar(10) | YES |  |
| CostType | nvarchar(6) | YES |  |
| GLAcct | nvarchar(255) | YES |  |
| Qty | decimal(28,10) | YES |  |
| QtyBase | decimal(28,10) | YES |  |
| Units | nvarchar(5) | YES |  |
| UnitsBase | nvarchar(5) | YES |  |
| UnitCost | decimal(28,10) | YES |  |
| ExtCost | decimal(28,10) | YES |  |
| GLDesc | nvarchar(30) | YES |  |
| AddnlDesc | nvarchar(-1) | YES |  |
| TaxClass | tinyint(3) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApRecurHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| RecurID | nvarchar(10) | NO |  |
| RecurType | tinyint(3) | NO |  |
| VendorID | nvarchar(10) | NO |  |
| InvoiceNum | nvarchar(15) | YES |  |
| PONum | nvarchar(25) | YES |  |
| DistCode | nvarchar(6) | YES |  |
| TermsCode | nvarchar(6) | YES |  |
| Subtotal | decimal(28,10) | YES |  |
| SalesTax | decimal(28,10) | YES |  |
| Freight | decimal(28,10) | YES |  |
| Misc | decimal(28,10) | YES |  |
| CurrencyId | nvarchar(6) | NO |  |
| RunCode | nvarchar(6) | NO |  |
| Ten99InvoiceYN | bit | YES |  |
| StartingDate | datetime | YES |  |
| EndingDate | datetime | YES |  |
| StartingBal | decimal(28,10) | YES |  |
| RemainingBal | decimal(28,10) | YES |  |
| NumOfPmt | smallint(5) | YES |  |
| RemainingPmt | smallint(5) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| TaxGrpID | nvarchar(10) | YES |  |
| TaxClassFreight | tinyint(3) | YES |  |
| TaxClassMisc | tinyint(3) | YES |  |
| TaxAmtAdj | decimal(28,10) | NO |  |
| TaxLocAdj | nvarchar(10) | YES |  |
| TaxClassAdj | tinyint(3) | NO |  |
| TaxableYn | bit | YES |  |
| BillType | tinyint(3) | NO |  |
| BillInterval | int(10) | YES |  |
| NextBillDate | datetime | YES |  |
| LastBillDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| TaxGrpID2 | nvarchar(10) | YES |  |

### tblApTen99Audit

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| RecNo | smallint(5) | NO |  |
| RecType | nvarchar(1) | YES |  |
| RecPosition | smallint(5) | NO |  |
| RecLength | smallint(5) | YES |  |
| RecTitle | nvarchar(50) | YES |  |
| RecValue | nvarchar(1000) | YES |  |
| PayToName | nvarchar(30) | YES |  |

### tblApTen99Edit

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| VendorID | nvarchar(10) | NO |  |
| AcctNo | nvarchar(10) | YES |  |
| Name | nvarchar(30) | YES |  |
| Addr1 | nvarchar(30) | YES |  |
| Addr2 | nvarchar(60) | YES |  |
| City | nvarchar(30) | YES |  |
| Region | nvarchar(10) | YES |  |
| PostalCode | nvarchar(10) | YES |  |
| Ten99FormCode | nvarchar(1) | YES |  |
| Ten99RecipientID | nvarchar(255) | YES |  |
| Ten99FieldIndicator | nvarchar(1) | YES |  |
| Ten99ForeignAddrYN | bit | YES |  |
| SecondTINNotYN | bit | YES |  |
| Amount | decimal(28,10) | YES |  |
| NameControl | nvarchar(4) | YES |  |
| PayToName | nvarchar(30) | YES |  |
| FATCAFilingYN | bit | YES |  |

### tblApTen99FieldIndic

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| IndicatorId | nvarchar(1) | NO |  |
| Desc | nvarchar(30) | YES |  |
| Limit | decimal(28,10) | YES |  |
| ts | timestamp | YES |  |
| CF | xml(-1) | YES |  |

### tblApTen99FormCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| FormCode | nvarchar(1) | NO |  |
| Desc | nvarchar(15) | YES |  |
| ts | timestamp | YES |  |

### tblApTen99MMHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| NumRecordsInput | int(10) | YES |  |
| NumRecordsOutput | int(10) | YES |  |
| OutputFile | nvarchar(255) | YES |  |
| PaymentYear | smallint(5) | YES |  |
| PriorYear | bit | NO |  |
| TinFed | nvarchar(15) | YES |  |
| RunType | smallint(5) | YES |  |
| RAC | nvarchar(2) | YES |  |
| FgnCorpYN | bit | NO |  |
| TMName | nvarchar(40) | YES |  |
| TMAddr1 | nvarchar(40) | YES |  |
| TMAddr2 | nvarchar(40) | YES |  |
| TMCity | nvarchar(30) | YES |  |
| TMRegion | nvarchar(2) | YES |  |
| TMPostalCode | nvarchar(9) | YES |  |
| TMPhone | nvarchar(15) | YES |  |
| TMExt | nvarchar(5) | YES |  |
| ControlCode | nvarchar(5) | YES |  |
| NameControl | nvarchar(4) | YES |  |
| TAName | nvarchar(40) | YES |  |
| TAAddr1 | nvarchar(40) | YES |  |
| TAAddr2 | nvarchar(40) | YES |  |
| TACity | nvarchar(30) | YES |  |
| TARegion | nvarchar(2) | YES |  |
| TAPostalCode | nvarchar(9) | YES |  |
| TAPhone | nvarchar(15) | YES |  |
| TAExt | nvarchar(5) | YES |  |
| TName | nvarchar(40) | YES |  |
| CName | nvarchar(40) | YES |  |
| CAddr1 | nvarchar(40) | YES |  |
| CAddr2 | nvarchar(40) | YES |  |
| CCity | nvarchar(30) | YES |  |
| CRegion | nvarchar(2) | YES |  |
| CTIN | nvarchar(15) | YES |  |
| CPostalCode | nvarchar(9) | YES |  |
| CControlCode | nvarchar(5) | YES |  |
| ContactName | nvarchar(40) | YES |  |
| ContactPhone | nvarchar(15) | YES |  |
| ContactExt | nvarchar(5) | YES |  |
| ContactEmail | nvarchar(255) | YES |  |
| VIndicator | nchar(1) | NO |  |
| VName | nvarchar(40) | YES |  |
| VAddress | nvarchar(40) | YES |  |
| VCity | nvarchar(30) | YES |  |
| VState | nvarchar(2) | YES |  |
| VPostalCode | nvarchar(9) | YES |  |
| VContactName | nvarchar(40) | YES |  |
| VContactPhone | nvarchar(15) | YES |  |
| VContactEmail | nvarchar(255) | YES |  |
| VContactExt | nvarchar(5) | YES |  |
| VFgnCorpYN | bit | NO |  |
| PayerFgnCorpYN | bit | NO |  |
| FATCAFilingYn | bit | NO |  |
| ts | timestamp | YES |  |

### tblApTermsCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TermsCode | nvarchar(6) | NO |  |
| Desc | nvarchar(15) | YES |  |
| DiscPct | decimal(28,10) | YES |  |
| DiscDayOfMonth | bit | YES |  |
| DiscDays | smallint(5) | YES |  |
| DiscMinDays | smallint(5) | YES |  |
| NetDueDays | smallint(5) | YES |  |
| NetDueDayOfMonth | bit | YES |  |
| NetDueMinDays | smallint(5) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApTransAlloc

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| TransAllocId | nvarchar(10) | NO |  |
| Segments | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApTransAllocDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| Counter | int(10) | NO |  |
| AcctId | nvarchar(255) | YES |  |
| Amount | decimal(28,10) | YES |  |
| AmountFgn | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApTransDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransID | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| LineSeq | int(10) | YES |  |
| PartId | nvarchar(24) | YES |  |
| PartType | tinyint(3) | YES |  |
| WhseId | nvarchar(10) | YES |  |
| Desc | nvarchar(255) | YES |  |
| CostType | nvarchar(6) | YES |  |
| GLAcct | nvarchar(255) | YES |  |
| Qty | decimal(28,10) | YES |  |
| QtyBase | decimal(28,10) | YES |  |
| Units | nvarchar(5) | YES |  |
| UnitsBase | nvarchar(5) | YES |  |
| UnitCost | decimal(28,10) | YES |  |
| UnitCostFgn | decimal(28,10) | YES |  |
| ExtCost | decimal(28,10) | YES |  |
| ExtCostFgn | decimal(28,10) | YES |  |
| GLDesc | nvarchar(30) | YES |  |
| AddnlDesc | nvarchar(-1) | YES |  |
| HistSeqNum | int(10) | YES |  |
| TaxClass | tinyint(3) | YES |  |
| BinNum | nvarchar(10) | YES |  |
| ConversionFactor | decimal(28,10) | YES |  |
| LottedYN | bit | YES |  |
| InItemYN | bit | YES |  |
| GLAcctSales | nvarchar(255) | YES |  |
| TransHistId | nvarchar(10) | YES |  |
| ExtInc | decimal(28,10) | YES |  |
| GLAcctWIP | nvarchar(255) | YES |  |
| CustomerID | nvarchar(10) | YES |  |
| JobId | nvarchar(10) | YES |  |
| ProjName | nvarchar(30) | YES |  |
| PhaseId | nvarchar(10) | YES |  |
| PhaseName | nvarchar(30) | YES |  |
| TaskId | nvarchar(10) | YES |  |
| TaskName | nvarchar(30) | YES |  |
| UnitInc | decimal(28,10) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| VendorPartNumber | nvarchar(255) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| QtySeqNum_Ext | int(10) | YES |  |
| QtyStatus | int(10) | YES |  |
| QuantityID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblApTransHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| BatchId | nvarchar(6) | NO |  |
| WhseId | nvarchar(10) | YES |  |
| VendorId | nvarchar(10) | YES | Vendor identifier (FK to vendor table) |
| InvoiceNum | nvarchar(15) | YES |  |
| InvoiceDate | datetime | YES | Date invoice was created |
| TransType | smallint(5) | YES |  |
| PONum | nvarchar(25) | YES |  |
| DistCode | nvarchar(6) | NO |  |
| TermsCode | nvarchar(6) | NO |  |
| DueDate1 | datetime | YES |  |
| DueDate2 | datetime | YES |  |
| DueDate3 | datetime | YES |  |
| PmtAmt1 | decimal(28,10) | YES |  |
| PmtAmt2 | decimal(28,10) | YES |  |
| PmtAmt3 | decimal(28,10) | YES |  |
| Subtotal | decimal(28,10) | YES |  |
| SalesTax | decimal(28,10) | YES |  |
| Freight | decimal(28,10) | YES |  |
| Misc | decimal(28,10) | YES |  |
| CashDisc | decimal(28,10) | YES |  |
| PrepaidAmt | decimal(28,10) | YES |  |
| CurrencyId | nvarchar(6) | NO |  |
| ExchRate | decimal(28,10) | YES |  |
| PmtCurrencyId | nvarchar(6) | YES |  |
| PmtExchRate | decimal(28,10) | NO |  |
| PmtAmt1Fgn | decimal(28,10) | YES |  |
| PmtAmt2Fgn | decimal(28,10) | YES |  |
| PmtAmt3Fgn | decimal(28,10) | YES |  |
| SubtotalFgn | decimal(28,10) | YES |  |
| SalesTaxFgn | decimal(28,10) | YES |  |
| FreightFgn | decimal(28,10) | YES |  |
| MiscFgn | decimal(28,10) | YES |  |
| CashDiscFgn | decimal(28,10) | YES |  |
| PrepaidAmtFgn | decimal(28,10) | YES |  |
| CheckNum | nvarchar(10) | YES |  |
| CheckDate | datetime | YES |  |
| PostDate | datetime | YES |  |
| GLPeriod | smallint(5) | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| Ten99InvoiceYN | bit | YES |  |
| Status | tinyint(3) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| TaxGrpID | nvarchar(10) | NO |  |
| TaxableYn | bit | YES |  |
| Taxable | decimal(28,10) | YES |  |
| NonTaxable | decimal(28,10) | YES |  |
| TaxableFgn | decimal(28,10) | YES |  |
| NonTaxableFgn | decimal(28,10) | YES |  |
| TaxClassFreight | tinyint(3) | YES |  |
| TaxClassMisc | tinyint(3) | YES |  |
| TaxLocID1 | nvarchar(10) | YES |  |
| TaxAmt1 | decimal(28,10) | YES |  |
| TaxAmt1Fgn | decimal(28,10) | YES |  |
| TaxLocID2 | nvarchar(10) | YES |  |
| TaxAmt2 | decimal(28,10) | YES |  |
| TaxAmt2Fgn | decimal(28,10) | YES |  |
| TaxLocID3 | nvarchar(10) | YES |  |
| TaxAmt3 | decimal(28,10) | YES |  |
| TaxAmt3Fgn | decimal(28,10) | YES |  |
| TaxLocID4 | nvarchar(10) | YES |  |
| TaxAmt4 | decimal(28,10) | YES |  |
| TaxAmt4Fgn | decimal(28,10) | YES |  |
| TaxLocID5 | nvarchar(10) | YES |  |
| TaxAmt5 | decimal(28,10) | YES |  |
| TaxAmt5Fgn | decimal(28,10) | YES |  |
| TaxAdjClass | tinyint(3) | YES |  |
| TaxAdjLocID | nvarchar(10) | YES |  |
| TaxAdjAmt | decimal(28,10) | YES |  |
| TaxAdjAmtFgn | decimal(28,10) | YES |  |
| BankID | nvarchar(10) | YES |  |
| ChkGlPeriod | smallint(5) | YES |  |
| ChkFiscalYear | smallint(5) | YES |  |
| DiscDueDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| UID | bigint(19) | NO |  |
| TaxGrpID2 | nvarchar(10) | YES |  |

### tblApTransInvoiceTax

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| TaxLocID | nvarchar(10) | NO |  |
| TaxClass | tinyint(3) | NO |  |
| Level | tinyint(3) | NO |  |
| ExpAcct | nvarchar(255) | NO |  |
| TaxAmt | decimal(28,10) | YES |  |
| Refundable | decimal(28,10) | YES |  |
| Taxable | decimal(28,10) | YES |  |
| NonTaxable | decimal(28,10) | YES |  |
| RefundAcct | nvarchar(255) | YES |  |
| InvcNum | nvarchar(15) | YES |  |
| TaxAmtFgn | decimal(28,10) | YES |  |
| TaxableFgn | decimal(28,10) | YES |  |
| NonTaxableFgn | decimal(28,10) | YES |  |
| RefundableFgn | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| TaxGroupType | tinyint(3) | NO |  |
| LiabilityAccount | nvarchar(255) | YES |  |

### tblApTransLot

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtyFilled | decimal(28,10) | YES |  |
| QtyBkord | decimal(28,10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| QtySeqNum_Ext | int(10) | YES |  |
| QtyStatus | int(10) | YES |  |
| QuantityID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblApTransPc

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| Type | tinyint(3) | NO |  |
| ProjectDetailId | int(10) | NO |  |
| ActivityId | int(10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApTransSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| PriceUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| PriceUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CostUnitACV | decimal(28,10) | NO |  |
| QtyStatus | int(10) | YES |  |
| HistorySerID | bigint(19) | YES |  |

### tblApVendor
_Accounts Payable vendor master_

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| VendorID | nvarchar(10) | NO |  |
| Name | nvarchar(30) | YES |  |
| Contact | nvarchar(30) | YES |  |
| Addr1 | nvarchar(30) | YES |  |
| Addr2 | nvarchar(60) | YES |  |
| City | nvarchar(30) | YES |  |
| Region | nvarchar(10) | YES |  |
| Country | nvarchar(6) | NO |  |
| PostalCode | nvarchar(10) | YES |  |
| IntlPrefix | nvarchar(6) | YES |  |
| Phone | nvarchar(15) | YES |  |
| FAX | nvarchar(15) | YES |  |
| OurAcctNum | nvarchar(25) | YES |  |
| PayToName | nvarchar(30) | YES |  |
| PayToAttention | nvarchar(30) | YES |  |
| PayToAddr1 | nvarchar(30) | YES |  |
| PayToAddr2 | nvarchar(60) | YES |  |
| PayToCity | nvarchar(30) | YES |  |
| PayToRegion | nvarchar(10) | YES |  |
| PayToCountry | nvarchar(6) | YES |  |
| PayToPostalCode | nvarchar(10) | YES |  |
| PayToIntlPrefix | nvarchar(6) | YES |  |
| PayToPhone | nvarchar(15) | YES |  |
| Ten99FormCode | nvarchar(1) | NO |  |
| Ten99RecipientID | nvarchar(255) | YES |  |
| Ten99FieldIndicator | nvarchar(1) | YES |  |
| Ten99ForeignAddrYN | bit | YES |  |
| SecondTINNotYN | bit | YES |  |
| GLAcct | nvarchar(255) | YES |  |
| PriorityCode | nvarchar(1) | YES |  |
| VendorHoldYN | bit | YES |  |
| TempYN | bit | YES |  |
| VendorClass | nvarchar(6) | YES |  |
| TermsCode | nvarchar(6) | NO |  |
| DivisionCode | nvarchar(6) | YES |  |
| DistCode | nvarchar(6) | NO |  |
| TaxableYN | bit | YES |  |
| Memo | nvarchar(-1) | YES |  |
| CurrencyId | nvarchar(6) | NO |  |
| TaxGrpID | nvarchar(10) | NO |  |
| Email | nvarchar(255) | YES |  |
| Internet | nvarchar(255) | YES |  |
| LastPurchDate | datetime | YES |  |
| LastPurchNum | nvarchar(15) | YES |  |
| LastPmtDate | datetime | YES |  |
| LastCheckNum | nvarchar(10) | YES |  |
| LastPurchAmt | decimal(28,10) | NO |  |
| LastPmtAmt | decimal(28,10) | NO |  |
| GrossDue | decimal(28,10) | NO |  |
| Prepaid | decimal(28,10) | NO |  |
| DfltTransAllocId | nvarchar(10) | YES |  |
| Status | tinyint(3) | NO |  |
| DeliveryType | tinyint(3) | YES |  |
| BankAcctNum | nvarchar(255) | YES |  |
| MaskValue | nvarchar(4) | YES |  |
| RoutingCode | nvarchar(9) | YES |  |
| DefaultPayBankId | nvarchar(10) | YES |  |
| ChkOpt | tinyint(3) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| BankAccountType | tinyint(3) | NO |  |
| TaxPayerType1 | bigint(19) | YES |  |
| TaxPayerType2 | bigint(19) | YES |  |
| TaxID1 | nvarchar(255) | YES |  |
| TaxID2 | nvarchar(255) | YES |  |
| TaxGrpID2 | nvarchar(10) | YES |  |

### tblApVendorClass

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ClassID | nvarchar(6) | NO |  |
| Desc | nvarchar(25) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArCashRcptDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| RcptDetailID | int(10) | NO |  |
| RcptHeaderID | int(10) | NO |  |
| InvcNum | nvarchar(15) | NO |  |
| InvcType | smallint(5) | NO |  |
| OrgInvoiceID | int(10) | YES |  |
| DistCode | nvarchar(6) | YES |  |
| PmtAmt | decimal(28,10) | YES |  |
| Difference | decimal(28,10) | YES |  |
| PmtAmtFgn | decimal(28,10) | YES |  |
| DifferenceFgn | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| AdjAmt | decimal(28,10) | NO |  |
| AdjAmtFgn | decimal(28,10) | NO |  |

### tblArCashRcptDetailTax

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| RcptHeaderID | int(10) | NO |  |
| RcptDetailID | int(10) | NO |  |
| TaxLocID | nvarchar(10) | NO |  |
| TaxClass | tinyint(3) | NO |  |
| Level | tinyint(3) | NO |  |
| TaxAmt | decimal(28,10) | NO |  |
| TaxAmtFgn | decimal(28,10) | NO |  |
| Taxable | decimal(28,10) | NO |  |
| TaxableFgn | decimal(28,10) | NO |  |
| NonTaxable | decimal(28,10) | NO |  |
| NonTaxableFgn | decimal(28,10) | NO |  |
| LiabilityAcct | nvarchar(255) | YES |  |
| ExpenseAcct | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArCashRcptHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| RcptHeaderID | int(10) | NO |  |
| DepositID | nvarchar(6) | YES |  |
| BankID | nvarchar(10) | YES |  |
| PmtDate | datetime | YES |  |
| PmtAmt | decimal(28,10) | YES |  |
| AgingPd | smallint(5) | YES |  |
| CheckNum | nvarchar(10) | YES |  |
| CustId | nvarchar(10) | YES |  |
| GLAcct | nvarchar(255) | YES |  |
| GLPeriod | smallint(5) | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| PmtMethodId | nvarchar(10) | YES |  |
| CcHolder | nvarchar(30) | YES |  |
| CcNum | nvarchar(255) | YES |  |
| CcExpire | datetime | YES |  |
| CcAuth | nvarchar(255) | YES |  |
| Note | nvarchar(25) | YES |  |
| CurrencyID | nvarchar(6) | NO |  |
| ExchRate | decimal(28,10) | YES |  |
| InvcTransID | nvarchar(8) | YES |  |
| InvcAppID | nvarchar(10) | YES |  |
| SumHistPeriod | smallint(5) | YES |  |
| CcSecCode | nvarchar(6) | YES |  |
| BankName | nvarchar(30) | YES |  |
| BankRoutingCode | nvarchar(9) | YES |  |
| BankAcctNum | nvarchar(255) | YES |  |
| SourceId | uniqueidentifier | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| OrderState | tinyint(3) | NO |  |
| ExtPmtActivityID | bigint(19) | YES |  |

### tblArCommInvc

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| SalesRepID | nvarchar(3) | YES |  |
| CustId | nvarchar(10) | YES |  |
| InvcNum | nvarchar(15) | YES |  |
| InvcDate | datetime | YES |  |
| PctInvc | decimal(28,10) | YES |  |
| AmtLines | decimal(28,10) | YES |  |
| AmtTax | decimal(28,10) | YES |  |
| AmtFreight | decimal(28,10) | YES |  |
| AmtMisc | decimal(28,10) | YES |  |
| AmtPmt | decimal(28,10) | YES |  |
| AmtCogs | decimal(28,10) | YES |  |
| AmtAdjust | decimal(28,10) | YES |  |
| AmtPrepared | decimal(28,10) | YES |  |
| CommPaid | decimal(28,10) | YES |  |
| CompletedDate | datetime | YES |  |
| HoldYn | bit | YES |  |
| CommRateDtl | decimal(28,10) | YES |  |
| PctOfDtl | tinyint(3) | YES |  |
| BasedOnDtl | tinyint(3) | YES |  |
| PayLines | bit | YES |  |
| PayTax | bit | YES |  |
| PayFreight | bit | YES |  |
| PayMisc | bit | YES |  |
| AmtInvc | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArCust

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| CustId | nvarchar(10) | NO |  |
| CustName | nvarchar(30) | YES |  |
| Contact | nvarchar(25) | YES |  |
| Addr1 | nvarchar(50) | YES |  |
| Addr2 | nvarchar(60) | YES |  |
| City | nvarchar(30) | YES |  |
| Region | nvarchar(10) | YES |  |
| Country | nvarchar(6) | YES |  |
| PostalCode | nvarchar(10) | YES |  |
| ShipZone | nvarchar(2) | YES |  |
| IntlPrefix | nvarchar(6) | YES |  |
| Phone | nvarchar(15) | YES |  |
| Fax | nvarchar(15) | YES |  |
| Attn | nvarchar(30) | YES |  |
| ClassId | nvarchar(6) | YES |  |
| SalesRepId1 | nvarchar(3) | YES |  |
| SalesRepId2 | nvarchar(3) | YES |  |
| Rep1PctInvc | decimal(28,10) | YES |  |
| Rep2PctInvc | decimal(28,10) | YES |  |
| TermsCode | nvarchar(6) | NO |  |
| PmtMethod | nvarchar(10) | NO |  |
| GroupCode | nvarchar(1) | YES |  |
| StmtInvcCode | tinyint(3) | YES |  |
| AcctType | tinyint(3) | YES |  |
| PriceCode | nvarchar(10) | YES |  |
| DistCode | nvarchar(6) | NO |  |
| CalcFinch | bit | YES |  |
| CreditLimit | decimal(28,10) | YES |  |
| CreditHold | bit | YES |  |
| PartialShip | bit | YES |  |
| AutoCreditHold | bit | YES |  |
| TaxLocId | nvarchar(10) | NO |  |
| Taxable | bit | YES |  |
| TaxExemptId | nvarchar(20) | YES |  |
| CurrencyId | nvarchar(6) | NO |  |
| TerrId | nvarchar(10) | YES |  |
| CcCompYn | bit | YES |  |
| CustLevel | nvarchar(10) | YES |  |
| Email | nvarchar(255) | YES |  |
| Internet | nvarchar(255) | YES |  |
| NewFinch | decimal(28,10) | NO |  |
| UnpaidFinch | decimal(28,10) | NO |  |
| CurAmtDue | decimal(28,10) | NO |  |
| CurAmtDueFgn | decimal(28,10) | NO |  |
| BalAge1 | decimal(28,10) | NO |  |
| BalAge2 | decimal(28,10) | NO |  |
| BalAge3 | decimal(28,10) | NO |  |
| BalAge4 | decimal(28,10) | NO |  |
| UnapplCredit | decimal(28,10) | NO |  |
| FirstSaleDate | datetime | YES |  |
| LastSaleDate | datetime | YES |  |
| LastSaleAmt | decimal(28,10) | NO |  |
| LastSaleInvc | nvarchar(15) | YES |  |
| LastPayDate | datetime | YES |  |
| LastPayAmt | decimal(28,10) | NO |  |
| LastPayCheckNum | nvarchar(10) | YES |  |
| HighBal | decimal(28,10) | NO |  |
| CreditStatus | nvarchar(12) | YES |  |
| WebDisplInQtyYn | bit | NO |  |
| Phone1 | nvarchar(15) | YES |  |
| Phone2 | nvarchar(15) | YES |  |
| AllowCharge | bit | NO |  |
| Status | tinyint(3) | NO |  |
| BillToId | nvarchar(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| PONumberRequiredYn | bit | NO |  |
| TaxCertExpDate | datetime | YES |  |
| TaxPayerType1 | bigint(19) | YES |  |
| TaxPayerType2 | bigint(19) | YES |  |
| TaxID1 | nvarchar(255) | YES |  |
| TaxID2 | nvarchar(255) | YES |  |
| TaxGrpId2 | nvarchar(10) | YES |  |
| DUNSNumber | nvarchar(9) | YES |  |
| ShiptoId | nvarchar(10) | YES |  |
| TSCustomerEntityCode | nvarchar(25) | YES |  |
| ValidAddress | bit | NO |  |

### tblArCustClass

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ClassId | nvarchar(6) | NO |  |
| Desc | nvarchar(25) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArCustClassShelfLife

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| CustId | nvarchar(10) | NO |  |
| ClassCode | nvarchar(6) | NO |  |
| NumberOfDays | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArCustCofA

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| CustId | nvarchar(10) | NO |  |
| PrintTestDateYN | bit | NO |  |
| PrintTestPersonYN | bit | NO |  |
| PrintTargetYN | bit | NO |  |
| PrintRangeYN | bit | NO |  |
| PrintResultYN | bit | NO |  |
| PrintResultNoteYN | bit | NO |  |
| PrintExpDateYN | bit | NO |  |
| PrintCustPONumYN | bit | NO |  |
| PrintSONumYN | bit | NO |  |
| PrintShipQtyYN | bit | NO |  |
| PrintSampleIDNumYN | bit | NO |  |
| RequiredCofA | bit | NO |  |
| CofAForm | nvarchar(255) | YES |  |
| Logo | image(2147483647) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArCustItemCodeShelfLife

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| CustId | nvarchar(10) | NO |  |
| ItemCode | nvarchar(2) | NO |  |
| NumberOfDays | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArCustPmtMethod

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| CustId | nvarchar(10) | NO |  |
| PmtMethod | nvarchar(10) | NO |  |
| Descr | nvarchar(30) | YES |  |
| CcNum | nvarchar(255) | YES |  |
| CcName | nvarchar(30) | YES |  |
| CcExpire | datetime | YES |  |
| BankName | nvarchar(30) | YES |  |
| BankRoutingCode | nvarchar(9) | YES |  |
| BankAcctNum | nvarchar(255) | YES |  |
| MaskValue | nvarchar(4) | YES |  |
| CF | xml(-1) | YES |  |

### tblArCustRegistration

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| CustId | nvarchar(10) | NO |  |
| ShipToId | nvarchar(10) | YES |  |
| RegistrationCode | nvarchar(10) | NO |  |
| RegionCode | nvarchar(10) | NO |  |
| RegistrationNum | nvarchar(255) | YES |  |
| StartDate | datetime | YES |  |
| EndDate | datetime | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArCustShelfLife

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| CustId | nvarchar(10) | NO |  |
| ProductLine | nvarchar(12) | NO |  |
| NumberOfDays | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArDistCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| DistCode | nvarchar(6) | NO |  |
| Desc | nvarchar(25) | YES |  |
| GLAcctReceivables | nvarchar(255) | YES |  |
| GLAcctSalesTax | nvarchar(255) | YES |  |
| GLAcctFreight | nvarchar(255) | YES |  |
| GLAcctMisc | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| GLAcctDepositReceivables | nvarchar(255) | YES |  |
| GLAcctDepositReceivablesContra | nvarchar(255) | YES |  |

### tblArFormMsg

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| MsgId | nvarchar(10) | NO |  |
| Desc | nvarchar(50) | YES |  |
| ts | timestamp | YES |  |

### tblArHistAddress

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| CustId | nvarchar(10) | NO |  |
| Name | nvarchar(30) | YES |  |
| Contact | nvarchar(25) | YES |  |
| Attn | nvarchar(30) | YES |  |
| Address1 | nvarchar(50) | YES |  |
| Address2 | nvarchar(60) | YES |  |
| City | nvarchar(30) | YES |  |
| Region | nvarchar(10) | YES |  |
| Country | nvarchar(6) | YES |  |
| PostalCode | nvarchar(10) | YES |  |
| Phone | nvarchar(15) | YES |  |
| Fax | nvarchar(15) | YES |  |
| Email | nvarchar(255) | YES |  |
| Internet | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |

### tblArHistDeposit

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| CustId | nvarchar(10) | NO |  |
| InvcNum | nvarchar(15) | NO |  |
| CredMemNum | nvarchar(15) | YES |  |
| Amount | decimal(28,10) | NO |  |
| TermsCode | nvarchar(6) | YES |  |
| DistCode | nvarchar(6) | NO |  |
| FiscalPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| CurrencyId | nvarchar(6) | NO |  |
| Description | nvarchar(255) | NO | Item or line description |
| ExchRate | decimal(28,10) | NO |  |
| RecType | tinyint(3) | NO |  |
| Note | nvarchar(-1) | YES |  |
| GLAcctReceivablesDeposit | nvarchar(255) | NO |  |
| GLAcctReceivablesDepositContra | nvarchar(255) | NO |  |
| PostDate | datetime | NO |  |
| TransDate | datetime | NO |  |
| Source | tinyint(3) | NO |  |
| SourceId | nvarchar(255) | YES |  |
| ProjectName | nvarchar(10) | YES |  |
| ProjectDescription | nvarchar(30) | YES |  |
| PhaseId | nvarchar(10) | YES |  |
| PhaseDescription | nvarchar(30) | YES |  |
| TaskId | nvarchar(10) | YES |  |
| TaskDescription | nvarchar(30) | YES |  |
| PrintOption | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |

### tblArHistDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransID | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| ItemJob | tinyint(3) | YES |  |
| WhseId | nvarchar(10) | YES |  |
| PartId | nvarchar(24) | YES |  |
| JobId | nvarchar(10) | YES |  |
| PhaseId | nvarchar(10) | YES |  |
| JobCompleteYN | bit | YES |  |
| PartType | tinyint(3) | YES |  |
| Desc | nvarchar(255) | YES |  |
| AddnlDesc | nvarchar(-1) | YES |  |
| CatId | nvarchar(2) | YES |  |
| TaxClass | tinyint(3) | NO |  |
| AcctCode | nvarchar(6) | YES |  |
| GLAcctSales | nvarchar(255) | YES |  |
| GLAcctCOGS | nvarchar(255) | YES |  |
| GLAcctInv | nvarchar(255) | YES |  |
| QtyOrdSell | decimal(28,10) | YES |  |
| UnitsSell | nvarchar(5) | YES |  |
| UnitsBase | nvarchar(5) | YES |  |
| QtyShipSell | decimal(28,10) | YES |  |
| QtyShipBase | decimal(28,10) | YES |  |
| QtyBackordSell | decimal(28,10) | YES |  |
| PriceID | nvarchar(10) | YES |  |
| UnitPriceSell | decimal(28,10) | YES |  |
| UnitPriceSellFgn | decimal(28,10) | YES |  |
| UnitCostSell | decimal(28,10) | YES |  |
| UnitCostSellFgn | decimal(28,10) | YES |  |
| PriceExt | decimal(28,10) | YES |  |
| PriceExtFgn | decimal(28,10) | YES |  |
| CostExtFgn | decimal(28,10) | YES |  |
| CostExt | decimal(28,10) | YES |  |
| PromoID | nvarchar(10) | YES |  |
| ActShipDate | datetime | YES |  |
| EffectiveRate | decimal(28,10) | YES |  |
| OrigOrderQty | decimal(28,10) | YES |  |
| BinNum | nvarchar(10) | YES |  |
| ConversionFactor | decimal(28,10) | YES |  |
| LottedYN | bit | YES |  |
| InItemYN | bit | YES |  |
| HistSeqNum | int(10) | YES |  |
| ExtCost | decimal(28,10) | YES |  |
| ExtFinalInc | decimal(28,10) | YES |  |
| ExtOrigInc | decimal(28,10) | YES |  |
| TransHistId | nvarchar(10) | YES |  |
| TaskId | nvarchar(10) | YES |  |
| PhaseName | nvarchar(30) | YES |  |
| ProjName | nvarchar(30) | YES |  |
| ExtFinalIncFgn | decimal(28,10) | YES |  |
| TaskName | nvarchar(30) | YES |  |
| Kit | bit | YES |  |
| ReqShipDate | datetime | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep1Pct | decimal(28,10) | YES |  |
| Rep1CommRate | decimal(28,10) | YES |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep2Pct | decimal(28,10) | YES |  |
| Rep2CommRate | decimal(28,10) | YES |  |
| UnitCommBasis | decimal(28,10) | YES |  |
| UnitCommBasisFgn | decimal(28,10) | YES |  |
| PriceAdjType | tinyint(3) | YES |  |
| PriceAdjPct | decimal(28,10) | YES |  |
| PriceAdjAmt | decimal(28,10) | YES |  |
| PriceAdjAmtFgn | decimal(28,10) | YES |  |
| UnitPriceSellBasis | decimal(28,10) | YES |  |
| UnitPriceSellBasisFgn | decimal(28,10) | YES |  |
| BlanketDtlRef | int(10) | YES |  |
| ZeroPrint | bit | YES |  |
| LineSeq | int(10) | YES |  |
| BOLNum | nvarchar(17) | YES |  |
| GrpId | int(10) | YES |  |
| KitQty | decimal(28,10) | YES |  |
| OriCompQty | decimal(28,10) | YES |  |
| TotQtyOrdSell | decimal(28,10) | YES |  |
| TotQtyShipSell | decimal(28,10) | YES |  |
| Status | tinyint(3) | YES |  |
| ResCode | nvarchar(10) | YES |  |
| DropShipYn | bit | NO |  |
| ActivityType | tinyint(3) | YES |  |
| CF | xml(-1) | YES |  |
| CustomerPartNumber | nvarchar(255) | YES |  |
| ExtLocAID | nvarchar(10) | YES |  |
| ExtLocBID | nvarchar(10) | YES |  |
| QtySeqNum_Ext | int(10) | YES |  |
| QtyStatus | int(10) | YES |  |
| QuantityID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblArHistDetailAdj

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| IdAdj | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| PostRun | nvarchar(14) | NO |  |
| AdjDescription | nvarchar(35) | YES |  |
| AdjType | tinyint(3) | NO |  |
| AmountType | tinyint(3) | YES |  |
| AdjPercent | decimal(28,10) | YES |  |
| AdjAmount | decimal(28,10) | YES |  |
| AdjAmountFgn | decimal(28,10) | YES |  |
| GLAccount | nvarchar(255) | YES |  |
| PrintYN | bit | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArHistFinch

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| CustID | nvarchar(10) | NO |  |
| FinchDate | datetime | YES |  |
| FinchAmt | decimal(28,10) | YES |  |
| GLPeriod | smallint(5) | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| SumHistPeriod | smallint(5) | YES |  |
| CurrencyID | nvarchar(6) | YES |  |
| FinchAmtFgn | decimal(28,10) | YES |  |
| ExchRate | decimal(28,10) | YES |  |
| GLAcctFinch | nvarchar(255) | YES |  |
| GLAcctReceivables | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |

### tblArHistHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| TransType | smallint(5) | YES |  |
| VoidYn | bit | NO |  |
| BatchId | nvarchar(6) | YES |  |
| CustId | nvarchar(10) | YES |  |
| ShipToID | nvarchar(10) | YES |  |
| ShipToName | nvarchar(30) | YES |  |
| ShipToAddr1 | nvarchar(50) | YES |  |
| ShipToAddr2 | nvarchar(60) | YES |  |
| ShipToCity | nvarchar(30) | YES | Shipping destination city |
| ShipToRegion | nvarchar(10) | YES |  |
| ShipToCountry | nvarchar(6) | YES |  |
| ShipToPostalCode | nvarchar(10) | YES |  |
| ShipToPhone | nvarchar(24) | YES |  |
| ShipVia | nvarchar(50) | YES |  |
| TermsCode | nvarchar(6) | YES |  |
| TaxableYN | bit | YES |  |
| InvcNum | nvarchar(15) | YES |  |
| CredMemNum | nvarchar(15) | YES |  |
| PackNum | nvarchar(15) | YES |  |
| WhseId | nvarchar(10) | YES |  |
| OrderDate | datetime | YES | Date order was placed |
| ShipNum | nvarchar(30) | YES |  |
| ShipDate | datetime | YES | Date order was shipped |
| InvcDate | datetime | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep1Pct | decimal(28,10) | YES |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep2Pct | decimal(28,10) | YES |  |
| TaxOnFreight | bit | YES |  |
| TaxClassFreight | tinyint(3) | YES |  |
| TaxClassMisc | tinyint(3) | YES |  |
| PostDate | datetime | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| GLPeriod | smallint(5) | YES |  |
| TaxGrpID | nvarchar(10) | YES |  |
| TaxSubtotal | decimal(28,10) | YES |  |
| NonTaxSubtotal | decimal(28,10) | YES |  |
| SalesTax | decimal(28,10) | YES |  |
| Freight | decimal(28,10) | YES |  |
| Misc | decimal(28,10) | YES |  |
| TotCost | decimal(28,10) | YES |  |
| TotPmtAmt | decimal(28,10) | YES |  |
| TaxSubtotalFgn | decimal(28,10) | YES |  |
| NonTaxSubtotalFgn | decimal(28,10) | YES |  |
| SalesTaxFgn | decimal(28,10) | YES |  |
| FreightFgn | decimal(28,10) | YES |  |
| MiscFgn | decimal(28,10) | YES |  |
| TotCostFgn | decimal(28,10) | YES |  |
| TotPmtAmtFgn | decimal(28,10) | YES |  |
| PrintStatus | tinyint(3) | YES |  |
| CustPONum | nvarchar(25) | YES |  |
| DistCode | nvarchar(6) | YES |  |
| CurrencyID | nvarchar(6) | YES |  |
| ExchRate | decimal(28,10) | YES |  |
| CalcGainLoss | decimal(28,10) | YES |  |
| TotPmtGainLoss | decimal(28,10) | YES |  |
| DiscDueDate | datetime | YES |  |
| NetDueDate | datetime | YES |  |
| DiscAmt | decimal(28,10) | YES |  |
| DiscAmtFgn | decimal(28,10) | YES |  |
| SumHistPeriod | smallint(5) | YES |  |
| TaxAmtAdj | decimal(28,10) | YES |  |
| TaxAmtAdjFgn | decimal(28,10) | YES |  |
| TaxAdj | tinyint(3) | YES |  |
| TaxLocAdj | nvarchar(10) | YES |  |
| TaxClassAdj | tinyint(3) | YES |  |
| CustLevel | nvarchar(10) | YES |  |
| PODate | datetime | YES |  |
| ReqShipDate | datetime | YES |  |
| PickNum | nvarchar(15) | YES |  |
| Source | tinyint(3) | YES |  |
| SourceInfo | nvarchar(15) | YES |  |
| BillingPeriodFrom | datetime | YES |  |
| PMTransType | nvarchar(4) | YES |  |
| ProjItem | nvarchar(4) | YES |  |
| BillingPeriodThru | datetime | YES |  |
| BillingFormat | smallint(5) | YES |  |
| Rep1CommRate | decimal(28,10) | YES |  |
| Rep2CommRate | decimal(28,10) | YES |  |
| SoldToId | nvarchar(10) | YES |  |
| BlanketRef | int(10) | YES |  |
| SourceId | uniqueidentifier | NO |  |
| Notes | nvarchar(-1) | YES |  |
| ReturnDirectToStockYn | bit | NO |  |
| GLAcctReceivables | nvarchar(255) | YES |  |
| GLAcctSalesTax | nvarchar(255) | YES |  |
| GLAcctFreight | nvarchar(255) | YES |  |
| GLAcctMisc | nvarchar(255) | YES |  |
| GlAcctGainLoss | nvarchar(255) | YES |  |
| PrintOption | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ShipToAttn | nvarchar(30) | YES |  |
| ShipMethod | nvarchar(6) | YES |  |
| HistID | bigint(19) | NO |  |
| TaxGrpID2 | nvarchar(10) | YES |  |
| FreightTermID | bigint(19) | YES |  |
| FreightTerm | nvarchar(255) | YES |  |
| FreightAccountNumber | nvarchar(255) | YES |  |
| DeliverySurcharge | bit | NO |  |
| ResidentialYN | bit | NO |  |
| GlobalLocationNumber | nvarchar(13) | YES |  |
| TotalCharges | decimal(28,10) | NO |  |
| ActualWeight | decimal(28,10) | NO |  |
| ShipToFax | nvarchar(15) | YES |  |
| ShipToEmail | nvarchar(255) | YES |  |
| NumberOfPackage | int(10) | YES |  |
| ReqDeliveryDate | datetime | YES |  |
| LongitudeCoordinates | decimal(28,10) | YES |  |
| LatitudeCoordinates | decimal(28,10) | YES |  |
| ValidAddress | bit | NO |  |
| GeneralDelivery | bit | NO |  |
| Hold | bit | NO |  |
| TSCommit | bit | NO |  |

### tblArHistLot

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtyFilled | decimal(28,10) | YES |  |
| QtyBkord | decimal(28,10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ExtLocAID | nvarchar(10) | YES |  |
| ExtLocBID | nvarchar(10) | YES |  |
| QtySeqNum_Ext | int(10) | YES |  |
| QtyStatus | int(10) | YES |  |
| QuantityID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblArHistPmt

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| PostRun | nvarchar(14) | YES |  |
| CustId | nvarchar(10) | YES |  |
| TransId | nvarchar(8) | YES |  |
| VoidYn | bit | NO |  |
| InvcNum | nvarchar(15) | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep2Id | nvarchar(3) | YES |  |
| CheckNum | nvarchar(10) | YES |  |
| CcNum | nvarchar(255) | YES |  |
| CcHolder | nvarchar(30) | YES |  |
| BankID | nvarchar(10) | YES |  |
| DepNum | nvarchar(25) | YES |  |
| DistCode | nvarchar(6) | YES |  |
| PmtMethodId | nvarchar(10) | YES |  |
| CcAuth | nvarchar(255) | YES |  |
| GLRecvAcct | nvarchar(255) | YES |  |
| PmtDate | datetime | YES |  |
| DiffDisc | decimal(28,10) | YES |  |
| DiffDiscFgn | decimal(28,10) | YES |  |
| PmtAmt | decimal(28,10) | YES |  |
| PmtAmtFgn | decimal(28,10) | YES |  |
| PmtType | tinyint(3) | YES |  |
| GLPeriod | smallint(5) | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| CurrencyId | nvarchar(6) | YES |  |
| ExchRate | decimal(28,10) | YES |  |
| CalcGainLoss | decimal(28,10) | YES |  |
| SumHistPeriod | smallint(5) | YES |  |
| BankName | nvarchar(30) | YES |  |
| BankRoutingCode | nvarchar(9) | YES |  |
| BankAcctNum | nvarchar(255) | YES |  |
| RecType | tinyint(3) | NO |  |
| CcExpire | datetime | YES |  |
| Note | nvarchar(25) | YES |  |
| GlAcctGainLoss | nvarchar(255) | YES |  |
| GlAcctDebit | nvarchar(255) | YES |  |
| PostDate | datetime | YES |  |
| SourceId | uniqueidentifier | NO |  |
| CF | xml(-1) | YES |  |
| AdjAmt | decimal(28,10) | NO |  |
| AdjAmtFgn | decimal(28,10) | NO |  |

### tblArHistRecur

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| Source | tinyint(3) | NO |  |
| RecurId | nvarchar(8) | NO |  |
| CopyDate | datetime | NO |  |
| BillDate | datetime | YES |  |
| Amount | decimal(28,10) | NO |  |
| PostRun | nvarchar(14) | YES |  |
| TransId | nvarchar(8) | NO |  |
| UserId | nvarchar(20) | NO |  |
| CF | xml(-1) | YES |  |

### tblArHistSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| ExtLocAID | nvarchar(10) | YES |  |
| ExtLocBID | nvarchar(10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| PriceUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| PriceUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| HistorySerID | bigint(19) | YES |  |

### tblArHistShipDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ShipEntryNum | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| PostRun | nvarchar(14) | NO |  |
| EntryNum | int(10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArHistShipHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ShipEntryNum | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| PostRun | nvarchar(14) | NO |  |
| ShipNum | nvarchar(30) | YES |  |
| ShipDate | datetime | YES | Date order was shipped |
| UID | nvarchar(20) | YES |  |
| Source | tinyint(3) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArHistTax

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| TaxLocID | nvarchar(10) | NO |  |
| TaxClass | tinyint(3) | NO |  |
| Level | tinyint(3) | YES |  |
| TaxAmt | decimal(28,10) | YES |  |
| TaxAmtFgn | decimal(28,10) | YES |  |
| Taxable | decimal(28,10) | YES |  |
| TaxableFgn | decimal(28,10) | YES |  |
| NonTaxable | decimal(28,10) | YES |  |
| NonTaxableFgn | decimal(28,10) | YES |  |
| LiabilityAcct | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| TaxGroupType | tinyint(3) | NO |  |
| ExpenseAccount | nvarchar(255) | YES |  |

### tblArOpenInvoice

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| CustId | nvarchar(10) | YES |  |
| InvcNum | nvarchar(15) | YES |  |
| CredMemNum | nvarchar(15) | YES |  |
| RecType | smallint(5) | YES |  |
| Status | tinyint(3) | YES |  |
| DistCode | nvarchar(6) | YES |  |
| TermsCode | nvarchar(6) | YES |  |
| TransDate | datetime | YES |  |
| DiscDueDate | datetime | YES |  |
| NetDueDate | datetime | YES |  |
| Amt | decimal(28,10) | YES |  |
| AmtFgn | decimal(28,10) | YES |  |
| DiscAmt | decimal(28,10) | YES |  |
| DiscAmtFgn | decimal(28,10) | YES |  |
| PmtMethodId | nvarchar(10) | YES |  |
| CheckNum | nvarchar(10) | YES |  |
| JobId | nvarchar(10) | YES |  |
| CurrencyId | nvarchar(6) | YES |  |
| ExchRate | decimal(28,10) | YES |  |
| GlPeriod | smallint(5) | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| PhaseId | nvarchar(10) | YES |  |
| ProjId | nvarchar(10) | YES |  |
| PostRun | nvarchar(14) | YES |  |
| TransId | nvarchar(8) | YES |  |
| GainLossStatus | smallint(5) | YES |  |
| CustPONum | nvarchar(25) | YES |  |
| SourceApp | tinyint(3) | YES |  |
| AgingPeriod | tinyint(3) | NO |  |
| InvoiceID | int(10) | YES |  |
| AppliedAmount | decimal(28,10) | NO |  |
| AppliedDiscount | decimal(28,10) | NO |  |
| GainLossAmount | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArPaymentACH

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| BankID | nvarchar(10) | YES |  |
| TransmitDate | datetime | YES |  |
| CustID | nvarchar(10) | YES |  |
| CustomerName | nvarchar(30) | YES |  |
| CustomerBankName | nvarchar(30) | YES |  |
| CustomerRoutingCode | nvarchar(9) | YES |  |
| CustomerAccountNumber | nvarchar(255) | YES |  |
| CustomerAcctType | tinyint(3) | NO |  |
| PaymentAmount | decimal(28,10) | NO |  |
| PaymentDate | datetime | YES |  |
| PostRun | nvarchar(14) | YES |  |
| TransID | nvarchar(8) | YES |  |
| TransactionType | tinyint(3) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArPmtMethod

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PmtMethodID | nvarchar(10) | NO |  |
| Desc | nvarchar(30) | YES |  |
| PmtType | smallint(5) | YES |  |
| GLAcctDebit | nvarchar(255) | YES |  |
| BankId | nvarchar(10) | YES |  |
| CustId | nvarchar(10) | YES |  |
| OpenDrawer | bit | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CurrencyID | nvarchar(6) | YES |  |
| Status | tinyint(3) | NO |  |
| MobileEnabled | bit | NO |  |
| MobileDescription | nvarchar(255) | YES |  |
| MobileImage | varbinary(-1) | YES |  |

### tblArRecurDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| RecurId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| LineSeq | int(10) | YES |  |
| LocId | nvarchar(10) | YES |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| Descr | nvarchar(255) | YES |  |
| CatId | nvarchar(2) | YES |  |
| TaxClass | tinyint(3) | NO |  |
| PriceId | nvarchar(10) | YES |  |
| PromoId | nvarchar(10) | YES |  |
| AcctCode | nvarchar(2) | YES |  |
| GLAcctSales | nvarchar(255) | YES |  |
| GLAcctCOGS | nvarchar(255) | YES |  |
| GLAcctInv | nvarchar(255) | YES |  |
| Quantity | decimal(28,10) | NO |  |
| Units | nvarchar(5) | YES |  |
| UnitPrice | decimal(28,10) | NO | Price per unit |
| UnitCost | decimal(28,10) | NO |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep1Pct | decimal(28,10) | NO |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep2Pct | decimal(28,10) | NO |  |
| UnitCommBasis | decimal(28,10) | YES |  |
| AddnlDescr | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CustomerPartNumber | nvarchar(255) | YES |  |

### tblArRecurHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| RecurId | nvarchar(8) | NO |  |
| RunCode | nvarchar(6) | NO |  |
| RecurType | tinyint(3) | NO |  |
| StartingDate | datetime | YES |  |
| EndingDate | datetime | YES |  |
| LocId | nvarchar(10) | YES |  |
| CurrencyId | nvarchar(6) | YES |  |
| CustId | nvarchar(10) | NO |  |
| SoldToId | nvarchar(10) | YES |  |
| CustLevel | nvarchar(10) | YES |  |
| ShipToId | nvarchar(10) | YES |  |
| ShipToName | nvarchar(30) | YES |  |
| ShipToAddr1 | nvarchar(30) | YES |  |
| ShipToAddr2 | nvarchar(60) | YES |  |
| ShipToCity | nvarchar(30) | YES | Shipping destination city |
| ShipToRegion | nvarchar(10) | YES |  |
| ShipToCountry | nvarchar(6) | YES |  |
| ShipToPostalCode | nvarchar(10) | YES |  |
| ShipNum | nvarchar(30) | YES |  |
| ShipVia | nvarchar(50) | YES |  |
| TermsCode | nvarchar(6) | NO |  |
| DistCode | nvarchar(6) | NO |  |
| TaxableYN | bit | NO |  |
| PoDate | datetime | YES |  |
| CustPoNum | nvarchar(25) | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep1Pct | decimal(28,10) | NO |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep2Pct | decimal(28,10) | NO |  |
| TaxClassFreight | tinyint(3) | NO |  |
| TaxGrpId | nvarchar(10) | NO |  |
| TaxClassMisc | tinyint(3) | NO |  |
| Freight | decimal(28,10) | NO |  |
| Misc | decimal(28,10) | NO |  |
| TaxAmtAdj | decimal(28,10) | NO |  |
| TaxAdj | tinyint(3) | NO |  |
| TaxLocAdj | nvarchar(10) | YES |  |
| TaxClassAdj | tinyint(3) | NO |  |
| BillType | tinyint(3) | NO |  |
| BillInterval | int(10) | NO |  |
| NextBillDate | datetime | YES |  |
| LastBillDate | datetime | YES |  |
| PmtMethodId | nvarchar(10) | YES |  |
| CCNum | nvarchar(255) | YES |  |
| CCHolder | nvarchar(30) | YES |  |
| CCExpire | datetime | YES |  |
| CCAuth | nvarchar(255) | YES |  |
| BankName | nvarchar(30) | YES |  |
| BankAcctNum | nvarchar(255) | YES |  |
| BankRoutingCode | nvarchar(9) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ShipToAttn | nvarchar(30) | YES |  |
| ShipMethod | nvarchar(6) | YES |  |
| ExtPmtActivityID | bigint(19) | YES |  |
| TaxGrpID2 | nvarchar(10) | YES |  |
| FreightTermID | bigint(19) | YES |  |
| FreightAccountNumber | nvarchar(255) | YES |  |
| DeliverySurcharge | bit | NO |  |
| ResidentialYN | bit | NO |  |
| GlobalLocationNumber | nvarchar(13) | YES |  |

### tblArRoute

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Route | nvarchar(16) | NO |  |
| Description | nvarchar(60) | YES | Item or line description |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArSalesAcct

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| AcctCode | nvarchar(2) | NO |  |
| Desc | nvarchar(35) | YES |  |
| GlAcctSales | nvarchar(255) | YES |  |
| GlAcctCOGS | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArSalesRep

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SalesRepID | nvarchar(3) | NO |  |
| Name | nvarchar(30) | YES |  |
| Addr1 | nvarchar(30) | YES |  |
| Addr2 | nvarchar(60) | YES |  |
| City | nvarchar(30) | YES |  |
| Region | nvarchar(10) | YES |  |
| Country | nvarchar(6) | YES |  |
| PostalCode | nvarchar(10) | YES |  |
| IntlPrefix | nvarchar(6) | YES |  |
| Phone | nvarchar(15) | YES |  |
| Fax | nvarchar(15) | YES |  |
| EmplId | nvarchar(11) | YES |  |
| RunCode | nvarchar(10) | YES |  |
| CommRate | decimal(28,10) | YES |  |
| PctOf | tinyint(3) | YES |  |
| BasedOn | tinyint(3) | YES |  |
| PayOnLineItems | bit | YES |  |
| PayOnSalesTax | bit | YES |  |
| PayOnFreight | bit | YES |  |
| PayOnMisc | bit | YES |  |
| PTDSales | decimal(28,10) | YES |  |
| YTDSales | decimal(28,10) | YES |  |
| LastSalesDate | datetime | YES |  |
| Email | nvarchar(255) | YES |  |
| Internet | nvarchar(255) | YES |  |
| PayVia | tinyint(3) | NO |  |
| EarnCode | nvarchar(3) | YES |  |
| VendorId | nvarchar(10) | YES | Vendor identifier (FK to vendor table) |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArSalesRepComm

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| SalesRepID | nvarchar(3) | NO |  |
| CommType | tinyint(3) | NO |  |
| RefID | nvarchar(24) | YES |  |
| CommRate | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArSalesRepSec

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| SalesRepID | nvarchar(3) | NO |  |
| SecSalesRepID | nvarchar(3) | NO |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArShipMethod

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ShipMethodID | nvarchar(6) | NO |  |
| Desc | nvarchar(50) | YES |  |
| OnlineTrackYn | bit | NO |  |
| InternetPath | nvarchar(255) | YES |  |
| HoldingCharacters | nvarchar(10) | YES |  |
| Additional1 | nvarchar(50) | YES |  |
| Additional2 | nvarchar(50) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ShipperID | bigint(19) | YES |  |
| MaxContainerValue | decimal(28,10) | YES |  |
| MaxContainerWeight | decimal(28,10) | YES |  |
| MaxShipValue | decimal(28,10) | YES |  |
| MaxShipWeight | decimal(28,10) | YES |  |
| ServiceCode | nvarchar(10) | YES |  |
| EDISCAC | nvarchar(4) | YES |  |
| Routed | tinyint(3) | YES |  |

### tblArShipTo

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| CustId | nvarchar(10) | NO |  |
| ShiptoId | nvarchar(10) | NO |  |
| ShiptoName | nvarchar(30) | YES |  |
| Addr1 | nvarchar(50) | YES |  |
| Addr2 | nvarchar(60) | YES |  |
| City | nvarchar(30) | YES |  |
| Region | nvarchar(10) | YES |  |
| Country | nvarchar(6) | YES |  |
| PostalCode | nvarchar(10) | YES |  |
| IntlPrefix | nvarchar(6) | YES |  |
| Phone | nvarchar(15) | YES |  |
| Fax | nvarchar(15) | YES |  |
| Attn | nvarchar(30) | YES |  |
| ShipVia | nvarchar(50) | YES |  |
| TaxLocID | nvarchar(10) | YES |  |
| TerrId | nvarchar(10) | YES |  |
| DistCode | nvarchar(6) | YES |  |
| Email | nvarchar(255) | YES |  |
| Internet | nvarchar(255) | YES |  |
| AddressType | tinyint(3) | YES |  |
| Phone1 | nvarchar(15) | YES |  |
| Phone2 | nvarchar(15) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep1PctInvc | decimal(28,10) | NO |  |
| Rep2PctInvc | decimal(28,10) | NO |  |
| ShipMethod | nvarchar(6) | YES |  |
| TaxGrpId2 | nvarchar(10) | YES |  |
| FreightTermID | bigint(19) | YES |  |
| FreightAccountNumber | nvarchar(255) | YES |  |
| DeliverySurcharge | bit | NO |  |
| ResidentialYN | bit | NO |  |
| GlobalLocationNumber | nvarchar(13) | YES |  |
| EDIShipToCode | nvarchar(50) | YES |  |
| EDIDfltLocId | nvarchar(10) | YES |  |
| EDIShipLeadDays | int(10) | YES |  |
| LongitudeCoordinates | decimal(28,10) | YES |  |
| LatitudeCoordinates | decimal(28,10) | YES |  |
| ValidAddress | bit | NO |  |

### tblArTermsCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TermsCode | nvarchar(6) | NO |  |
| Desc | nvarchar(15) | YES |  |
| DiscPct | decimal(28,10) | YES |  |
| DiscDayOfMonth | bit | YES |  |
| DiscDays | smallint(5) | YES |  |
| DiscMinDays | smallint(5) | YES |  |
| NetDueDays | smallint(5) | YES |  |
| NetDueDayOfMonth | bit | YES |  |
| NetDueMinDays | smallint(5) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArTransCat

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SalesCatId | nvarchar(3) | NO |  |
| ItemCatId | nvarchar(3) | NO |  |
| Desc | nvarchar(35) | YES |  |
| GlAcctSales | nvarchar(255) | NO |  |
| GlAcctCOGS | nvarchar(255) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArTransDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransID | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| ItemJob | tinyint(3) | YES |  |
| WhseId | nvarchar(10) | YES |  |
| PartId | nvarchar(24) | YES |  |
| JobId | nvarchar(10) | YES |  |
| PhaseId | nvarchar(10) | YES |  |
| JobCompleteYN | bit | YES |  |
| Desc | nvarchar(255) | YES |  |
| LottedYn | bit | YES |  |
| PartType | tinyint(3) | YES |  |
| AddnlDesc | nvarchar(-1) | YES |  |
| CatId | nvarchar(2) | YES |  |
| TaxClass | tinyint(3) | YES |  |
| AcctCode | nvarchar(2) | YES |  |
| GLAcctSales | nvarchar(255) | YES |  |
| GLAcctCOGS | nvarchar(255) | YES |  |
| GLAcctInv | nvarchar(255) | YES |  |
| QtyOrdSell | decimal(28,10) | YES |  |
| UnitsSell | nvarchar(5) | YES |  |
| UnitsBase | nvarchar(5) | YES |  |
| QtyShipBase | decimal(28,10) | YES |  |
| QtyShipSell | decimal(28,10) | YES |  |
| QtyBackordSell | decimal(28,10) | YES |  |
| PriceCode | nvarchar(10) | YES |  |
| UnitPriceSell | decimal(28,10) | YES |  |
| UnitCostSell | decimal(28,10) | YES |  |
| UnitPriceSellFgn | decimal(28,10) | YES |  |
| UnitCostSellFgn | decimal(28,10) | YES |  |
| PriceExt | decimal(28,10) | YES |  |
| PriceExtFgn | decimal(28,10) | YES |  |
| CostExtFgn | decimal(28,10) | YES |  |
| CostExt | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| ExtCost | decimal(28,10) | YES |  |
| ExtFinalInc | decimal(28,10) | YES |  |
| ExtOrigInc | decimal(28,10) | YES |  |
| TransHistId | nvarchar(10) | YES |  |
| TaskId | nvarchar(10) | YES |  |
| PhaseName | nvarchar(30) | YES |  |
| ProjName | nvarchar(30) | YES |  |
| ExtFinalIncFgn | decimal(28,10) | YES |  |
| TaskName | nvarchar(30) | YES |  |
| QtySeqNum | int(10) | YES |  |
| ReqShipDate | datetime | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep1Pct | decimal(28,10) | YES |  |
| Rep1CommRate | decimal(28,10) | YES |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep2Pct | decimal(28,10) | YES |  |
| Rep2CommRate | decimal(28,10) | YES |  |
| UnitCommBasis | decimal(28,10) | YES |  |
| UnitCommBasisFgn | decimal(28,10) | YES |  |
| PriceAdjType | tinyint(3) | YES |  |
| PriceAdjPct | decimal(28,10) | YES |  |
| PriceAdjAmt | decimal(28,10) | YES |  |
| PriceAdjAmtFgn | decimal(28,10) | YES |  |
| UnitPriceSellBasis | decimal(28,10) | YES |  |
| UnitPriceSellBasisFgn | decimal(28,10) | YES |  |
| ZeroPrint | bit | YES |  |
| LineSeq | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CustomerPartNumber | nvarchar(255) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| QtySeqNum_Ext | int(10) | YES |  |
| QtyStatus | int(10) | YES |  |
| QuantityID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblArTransHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| TransType | smallint(5) | YES |  |
| VoidYn | bit | NO |  |
| BatchId | nvarchar(6) | NO |  |
| CustId | nvarchar(10) | NO |  |
| ShipToID | nvarchar(10) | YES |  |
| ShipToName | nvarchar(30) | YES |  |
| ShipToAddr1 | nvarchar(50) | YES |  |
| ShipToAddr2 | nvarchar(60) | YES |  |
| ShipToCity | nvarchar(30) | YES | Shipping destination city |
| ShipToRegion | nvarchar(10) | YES |  |
| ShipToCountry | nvarchar(6) | YES |  |
| ShipToPostalCode | nvarchar(10) | YES |  |
| ShipVia | nvarchar(50) | YES |  |
| TermsCode | nvarchar(6) | NO |  |
| TaxableYN | bit | YES |  |
| InvcNum | nvarchar(15) | YES |  |
| OrgInvcNum | nvarchar(15) | YES |  |
| OrgInvoiceID | int(10) | YES |  |
| WhseId | nvarchar(10) | YES |  |
| OrderDate | datetime | YES | Date order was placed |
| ShipNum | nvarchar(30) | YES |  |
| ShipDate | datetime | YES | Date order was shipped |
| InvcDate | datetime | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep1Pct | decimal(28,10) | YES |  |
| Rep1CommRate | decimal(28,10) | YES |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep2Pct | decimal(28,10) | YES |  |
| Rep2CommRate | decimal(28,10) | YES |  |
| TaxOnFreight | bit | YES |  |
| TaxClassFreight | tinyint(3) | YES |  |
| TaxClassMisc | tinyint(3) | YES |  |
| PostDate | datetime | YES |  |
| GLPeriod | smallint(5) | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| TaxGrpID | nvarchar(10) | NO |  |
| TaxSubtotal | decimal(28,10) | YES |  |
| NonTaxSubtotal | decimal(28,10) | YES |  |
| SalesTax | decimal(28,10) | YES |  |
| Freight | decimal(28,10) | YES |  |
| Misc | decimal(28,10) | YES |  |
| TotCost | decimal(28,10) | YES |  |
| TaxSubtotalFgn | decimal(28,10) | YES |  |
| NonTaxSubtotalFgn | decimal(28,10) | YES |  |
| SalesTaxFgn | decimal(28,10) | YES |  |
| FreightFgn | decimal(28,10) | YES |  |
| MiscFgn | decimal(28,10) | YES |  |
| TotCostFgn | decimal(28,10) | YES |  |
| PrintStatus | tinyint(3) | YES |  |
| CustPONum | nvarchar(25) | YES |  |
| DistCode | nvarchar(6) | NO |  |
| CurrencyID | nvarchar(6) | NO |  |
| ExchRate | decimal(28,10) | YES |  |
| DiscDueDate | datetime | YES |  |
| NetDueDate | datetime | YES |  |
| DiscAmt | decimal(28,10) | YES |  |
| DiscAmtFgn | decimal(28,10) | YES |  |
| TaxAmtAdj | decimal(28,10) | YES |  |
| TaxAmtAdjFgn | decimal(28,10) | YES |  |
| TaxAdj | tinyint(3) | YES |  |
| TaxLocAdj | nvarchar(10) | YES |  |
| TaxClassAdj | tinyint(3) | YES |  |
| SourceId | uniqueidentifier | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ShipToAttn | nvarchar(30) | YES |  |
| ShipMethod | nvarchar(6) | YES |  |
| TaxGrpID2 | nvarchar(10) | YES |  |
| LongitudeCoordinates | decimal(28,10) | YES |  |
| LatitudeCoordinates | decimal(28,10) | YES |  |
| ValidAddress | bit | NO |  |
| GeneralDelivery | bit | NO |  |
| Hold | bit | NO |  |

### tblArTransLot

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtyFilled | decimal(28,10) | YES |  |
| QtyBkord | decimal(28,10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| QtySeqNum_Ext | int(10) | YES |  |
| QtyStatus | int(10) | YES |  |
| QuantityID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblArTransPmt

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PmtNum | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| DepositId | nvarchar(6) | NO |  |
| LinkId | int(10) | NO |  |
| PmtMethodId | nvarchar(10) | NO |  |
| PmtDate | datetime | YES |  |
| PmtAmt | decimal(28,10) | YES |  |
| PmtAmtFgn | decimal(28,10) | YES |  |
| CurrencyId | nvarchar(6) | NO |  |
| ExchRate | decimal(28,10) | YES |  |
| CalcGainLoss | decimal(28,10) | YES |  |
| GlAcctGainLoss | nvarchar(255) | YES |  |
| GlAcctReceivables | nvarchar(255) | YES |  |
| GlPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| CheckNum | nvarchar(10) | YES |  |
| CcNum | nvarchar(255) | YES |  |
| CcHolder | nvarchar(30) | YES |  |
| CcExpire | datetime | YES |  |
| CcAuth | nvarchar(255) | YES |  |
| CcSecCode | nvarchar(6) | YES |  |
| BankName | nvarchar(30) | YES |  |
| BankRoutingCode | nvarchar(9) | YES |  |
| BankAcctNum | nvarchar(255) | YES |  |
| Note | nvarchar(25) | YES |  |
| PostedYn | bit | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ExtPmtActivityID | bigint(19) | YES |  |

### tblArTransSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| PriceUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| PriceUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CostUnitACV | decimal(28,10) | NO |  |
| HistorySerID | bigint(19) | YES |  |

### tblArTransTax

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| TaxLocID | nvarchar(10) | NO |  |
| TaxClass | tinyint(3) | NO |  |
| Level | tinyint(3) | YES |  |
| TaxAmt | decimal(28,10) | YES |  |
| TaxAmtFgn | decimal(28,10) | YES |  |
| Taxable | decimal(28,10) | YES |  |
| TaxableFgn | decimal(28,10) | YES |  |
| NonTaxable | decimal(28,10) | YES |  |
| NonTaxableFgn | decimal(28,10) | YES |  |
| LiabilityAcct | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| TaxGroupType | tinyint(3) | NO |  |
| ExpenseAccount | nvarchar(255) | YES |  |

### tblGlAcctClass

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| AcctClassId | smallint(5) | NO |  |
| Desc | nvarchar(30) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAcctDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| AcctId | nvarchar(255) | NO |  |
| Year | smallint(5) | NO |  |
| Period | smallint(5) | NO | Fiscal period (month 1-12) |
| Actual | decimal(28,3) | NO |  |
| ActualBase | decimal(28,3) | NO |  |
| Budget | decimal(28,3) | NO |  |
| Forecast | decimal(28,3) | NO |  |
| Balance | decimal(28,3) | NO | Account balance |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAcctDtlBudFrcst

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| BFAcctDtlRef | int(10) | NO |  |
| AcctID | nvarchar(255) | NO |  |
| BFRef | int(10) | NO |  |
| GlPeriod | smallint(5) | NO |  |
| GlYear | smallint(5) | NO |  |
| Amount | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAcctHdr

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| AcctId | nvarchar(255) | NO |  |
| Desc | nvarchar(30) | YES |  |
| AcctTypeId | smallint(5) | YES |  |
| BalType | smallint(5) | YES |  |
| ClearToAcct | nvarchar(255) | YES |  |
| ClearToStep | tinyint(3) | YES |  |
| ConsolToAcct | nvarchar(255) | YES |  |
| ConsolToStep | tinyint(3) | YES |  |
| Status | tinyint(3) | NO |  |
| CurrencyID | nvarchar(6) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAcctMask

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| CompId | nvarchar(3) | NO |  |
| CurYear | smallint(5) | YES |  |
| MaskFormat | nvarchar(512) | YES |  |
| MaskInput | nvarchar(512) | YES |  |
| NumSegs | tinyint(3) | YES |  |
| FillChar | nvarchar(1) | YES |  |
| Case | nvarchar(1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAcctMaskSegment

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Number | int(10) | NO |  |
| Mask | nvarchar(12) | YES |  |
| Length | tinyint(3) | NO |  |
| Description | nvarchar(20) | YES | Item or line description |
| Abbreviation | nvarchar(4) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAcctType

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| AcctTypeId | smallint(5) | NO |  |
| Desc | nvarchar(30) | YES |  |
| AcctClassId | smallint(5) | NO |  |
| AcctCode | smallint(5) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocCompDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SegType | nvarchar(2) | NO |  |
| SegId | nvarchar(255) | NO |  |
| ToCompId | nchar(3) | NO |  |
| AcctIdCredit | nvarchar(255) | NO |  |
| AcctIdDebit | nvarchar(255) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocCompHdr

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| SegType | nvarchar(2) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| AcctId | nvarchar(255) | NO |  |
| AllocToAcctId | nvarchar(255) | NO |  |
| AllocPct | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocHdr

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| AcctId | nvarchar(255) | NO |  |
| Desc | nvarchar(30) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocPdCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| Description | nvarchar(255) | NO | Item or line description |
| Status | tinyint(3) | NO |  |
| EffectiveDate | datetime | YES |  |
| ExpirationDate | datetime | YES |  |
| SourceType | tinyint(3) | NO |  |
| DistType | tinyint(3) | NO |  |
| RecipientType | tinyint(3) | NO |  |
| AllocBasis | tinyint(3) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocPdCodeDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| AllocCodeID | bigint(19) | NO |  |
| DetailType | tinyint(3) | NO |  |
| Sequence | bigint(19) | NO |  |
| AccountID | nvarchar(255) | NO |  |
| AltAccountID | nvarchar(255) | YES |  |
| AllocType | tinyint(3) | YES |  |
| AllocAmount | decimal(28,10) | YES |  |
| AllocLimit | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocPdCodeSegment

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| AllocCodeID | bigint(19) | NO |  |
| DetailType | tinyint(3) | NO |  |
| Sequence | bigint(19) | NO |  |
| SegmentID | nvarchar(12) | NO |  |
| AltSegmentID | nvarchar(12) | YES |  |
| AllocType | tinyint(3) | YES |  |
| AllocAmount | decimal(28,10) | YES |  |
| AllocLimit | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocPdGroup

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| Description | nvarchar(255) | NO | Item or line description |
| Status | tinyint(3) | NO |  |
| EffectiveDate | datetime | YES |  |
| ExpirationDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocPdGroupCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| AllocGroupID | bigint(19) | NO |  |
| AllocCodeID | bigint(19) | NO |  |
| Sequence | bigint(19) | NO |  |
| UsageType | tinyint(3) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocTransDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransAllocId | nvarchar(10) | NO |  |
| Counter | int(10) | NO |  |
| Segments | nvarchar(255) | YES |  |
| AllocPct | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocTransHdr

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransAllocId | nvarchar(10) | NO |  |
| Desc | nvarchar(30) | YES |  |
| ExpDate | datetime | YES |  |
| SegmentFlags | nvarchar(255) | NO |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |

### tblGlGainLoss

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | int(10) | NO |  |
| EntryDate | datetime | YES |  |
| TransDate | datetime | YES |  |
| PostRun | nvarchar(14) | YES |  |
| AcctIDOffset | nvarchar(255) | NO |  |
| AcctIDGainLoss | nvarchar(255) | NO |  |
| AmountOffset | decimal(28,3) | YES |  |
| AmountGainLoss | decimal(28,3) | YES |  |
| AmountBase | decimal(28,3) | YES |  |
| FiscalPeriod | smallint(5) | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| FunctionID | nvarchar(10) | YES |  |
| SourceCode | nvarchar(2) | YES |  |
| LinkPostRun | nvarchar(14) | YES |  |
| LinkID | nvarchar(15) | YES |  |
| LinkIDSub | nvarchar(15) | YES |  |
| LinkIDSubLine | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlJrnl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| EntryNum | int(10) | NO |  |
| CompId | nvarchar(3) | YES |  |
| EntryDate | datetime | YES |  |
| TransDate | datetime | YES |  |
| PostedYn | smallint(5) | YES |  |
| Desc | nvarchar(512) | YES |  |
| SourceCode | nvarchar(2) | YES |  |
| Reference | nvarchar(15) | YES |  |
| AcctId | nvarchar(255) | NO |  |
| DebitAmt | decimal(28,3) | YES |  |
| CreditAmt | decimal(28,3) | YES |  |
| Period | smallint(5) | YES | Fiscal period (month 1-12) |
| Year | smallint(5) | YES |  |
| AllocateYn | bit | YES |  |
| ChkRecon | bit | YES |  |
| CashFlow | bit | YES |  |
| LinkID | nvarchar(255) | YES |  |
| LinkIDSub | nvarchar(15) | YES |  |
| LinkIDSubLine | int(10) | YES |  |
| PostRun | nvarchar(14) | YES |  |
| ExchRate | decimal(28,18) | YES |  |
| CurrencyID | nvarchar(6) | YES |  |
| DebitAmtFgn | decimal(28,3) | NO |  |
| CreditAmtFgn | decimal(28,3) | NO |  |
| URG | bit | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlJrnlHist

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| EntryNum | int(10) | YES |  |
| CompId | nvarchar(3) | YES |  |
| EntryDate | datetime | YES |  |
| TransDate | datetime | YES |  |
| PostedYn | smallint(5) | YES |  |
| Desc | nvarchar(512) | YES |  |
| SourceCode | nvarchar(2) | YES |  |
| Reference | nvarchar(15) | YES |  |
| AcctId | nvarchar(255) | YES |  |
| DebitAmt | decimal(28,3) | YES |  |
| CreditAmt | decimal(28,3) | YES |  |
| Period | smallint(5) | YES | Fiscal period (month 1-12) |
| Year | smallint(5) | YES |  |
| AllocateYn | bit | YES |  |
| ChkRecon | bit | YES |  |
| CashFlow | bit | YES |  |
| LinkID | nvarchar(255) | YES |  |
| LinkIDSub | nvarchar(15) | YES |  |
| LinkIDSubLine | int(10) | YES |  |
| PostRun | nvarchar(14) | YES |  |
| ExchRate | decimal(28,18) | YES |  |
| CurrencyID | nvarchar(6) | YES |  |
| DebitAmtFgn | decimal(28,3) | NO |  |
| CreditAmtFgn | decimal(28,3) | NO |  |
| URG | bit | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlRecurDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| GroupId | nvarchar(10) | NO |  |
| LineNum | real(24) | NO |  |
| AcctNum | nvarchar(255) | NO |  |
| Desc | nvarchar(30) | YES |  |
| DebitAmt | decimal(28,3) | YES |  |
| CreditAmt | decimal(28,3) | YES |  |
| Alloc | bit | YES |  |
| SourceCode | nvarchar(2) | YES |  |
| Reference | nvarchar(15) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlRecurHdr

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| GroupId | nvarchar(10) | NO |  |
| Desc | nvarchar(25) | YES |  |
| Template | bit | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlSegment

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Number | int(10) | NO |  |
| Id | nvarchar(12) | NO |  |
| Description | nvarchar(25) | YES | Item or line description |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlTrans

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | uniqueidentifier | NO |  |
| EntryDate | datetime | NO |  |
| TransDate | datetime | NO |  |
| Descr | nvarchar(30) | YES |  |
| SourceCode | nvarchar(2) | YES |  |
| Reference | nvarchar(15) | YES |  |
| AcctId | nvarchar(255) | YES |  |
| CurrencyId | nvarchar(6) | NO |  |
| ExchRate | decimal(28,18) | NO |  |
| DebitAmountFgn | decimal(28,3) | NO |  |
| CreditAmountFgn | decimal(28,3) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| FiscalPeriod | smallint(5) | NO |  |
| AllocateYn | bit | NO |  |
| ChkRecon | bit | NO |  |
| CashFlow | bit | NO |  |
| UserId | nvarchar(20) | NO |  |
| AllocParentId | uniqueidentifier | YES |  |
| LineSequence | int(10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| BatchId | nvarchar(6) | NO |  |

### tblInABCClass

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ABCClassCode | nvarchar(10) | NO |  |
| Description | nvarchar(255) | YES | Item or line description |
| SeqNum | int(10) | NO |  |
| QtyPct | decimal(28,10) | NO |  |
| CountPerYear | int(10) | NO |  |
| ResetYn | bit | NO |  |
| AlwaysCountYn | bit | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInABCClassSettings

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| ABCClassCode | nvarchar(10) | NO |  |
| ABCType | tinyint(3) | NO |  |
| RefID | nvarchar(255) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInAllergen

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Allergen | nvarchar(20) | NO |  |
| AllergenGroup | nvarchar(20) | YES |  |
| Description | nvarchar(35) | YES | Item or line description |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInAttribute

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Attribute | nvarchar(40) | NO |  |
| Description | nvarchar(60) | YES | Item or line description |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInBOLContainer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Type | nvarchar(10) | NO |  |
| Descr | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInBuyerPlanner

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| BuyerPlannerID | nvarchar(10) | NO |  |
| Description | nvarchar(255) | YES | Item or line description |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInChemical

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Chemical | nvarchar(40) | NO |  |
| Description | nvarchar(255) | YES | Item or line description |
| CasNo | nvarchar(20) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInClassCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ClassCode | nvarchar(6) | NO |  |
| Description | nvarchar(60) | YES | Item or line description |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInClassQuotePrice

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ClassCode | nvarchar(6) | NO |  |
| PriceLevel | int(10) | NO |  |
| PricePercentage | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInCOGSAdjustment

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| FunctionID | uniqueidentifier | NO |  |
| TransKey | nvarchar(255) | NO |  |
| GroupKey | nvarchar(255) | NO |  |
| AdjustAmount | decimal(28,10) | NO |  |
| AdjustAmountACV | decimal(28,10) | NO |  |
| TransDate | datetime | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| FiscalPeriod | smallint(5) | NO |  |
| TransID | nvarchar(255) | NO |  |
| SourceID | nvarchar(10) | YES |  |
| AppID | nvarchar(10) | NO |  |
| IsTransDeleted | bit | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInGLAcct

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| GLAcctCode | nvarchar(2) | NO |  |
| Descr | nvarchar(35) | YES |  |
| GLAcctSales | nvarchar(255) | YES |  |
| GLAcctCogs | nvarchar(255) | YES |  |
| GLAcctInv | nvarchar(255) | YES |  |
| GLAcctWip | nvarchar(255) | YES |  |
| GLAcctInvAdj | nvarchar(255) | YES |  |
| GLAcctCogsAdj | nvarchar(255) | YES |  |
| GLAcctPurchPriceVar | nvarchar(255) | YES |  |
| GLAcctStandCostVar | nvarchar(255) | YES |  |
| GLAcctPhyCountAdj | nvarchar(255) | YES |  |
| GLAcctXferCost | nvarchar(255) | YES |  |
| GLAcctInTransit | nvarchar(255) | YES |  |
| GLAcctAccrual | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInHazMat

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| HMRef | int(10) | NO |  |
| HMCode | nvarchar(6) | NO |  |
| Descr | nvarchar(300) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInHistDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| HistSeqNum | int(10) | NO |  |
| HistSeqNum_Rcpt | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| ItemType | tinyint(3) | YES |  |
| LottedYN | bit | YES |  |
| TransType | tinyint(3) | YES |  |
| SumYear | smallint(5) | YES |  |
| SumPeriod | smallint(5) | YES |  |
| GLPeriod | smallint(5) | YES |  |
| AppId | nvarchar(10) | NO |  |
| BatchId | nvarchar(6) | YES |  |
| TransId | nvarchar(255) | YES |  |
| RefId | nvarchar(15) | YES |  |
| SrceID | nvarchar(10) | YES |  |
| EntryDate | datetime | YES |  |
| TransDate | datetime | YES |  |
| Uom | nvarchar(5) | YES |  |
| UomBase | nvarchar(5) | YES |  |
| ConvFactor | decimal(28,10) | NO |  |
| Qty | decimal(28,10) | NO |  |
| CostExt | decimal(28,10) | NO |  |
| CostStd | decimal(28,10) | NO |  |
| PriceExt | decimal(28,10) | NO |  |
| CostUnit | decimal(28,10) | NO |  |
| PriceUnit | decimal(28,10) | NO |  |
| Source | tinyint(3) | NO |  |
| Qty_Invc | decimal(28,10) | NO |  |
| CostExt_Invc | decimal(28,10) | NO |  |
| DropShipYn | bit | NO |  |
| LotNum | nvarchar(16) | YES |  |
| CF | xml(-1) | YES |  |
| CostExtACV | decimal(28,10) | NO |  |
| CostUnitACV | decimal(28,10) | NO |  |
| DeleteDate | datetime | YES |  |
| EnteredBy | nvarchar(20) | YES |  |
| PostRun | nvarchar(14) | YES |  |
| PreAvgCost | decimal(28,10) | YES |  |
| PreAvgCostACV | decimal(28,10) | YES |  |
| PreQtyOnHand | decimal(28,10) | YES |  |
| Status | tinyint(3) | NO |  |
| ID | bigint(19) | NO |  |

### tblInHistQcStatus

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| Lotnum | nvarchar(16) | YES |  |
| Sernum | nvarchar(35) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocAID | nvarchar(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| ExtLocBID | nvarchar(10) | YES |  |
| ReferenceId | nvarchar(15) | YES |  |
| EntryDate | datetime | NO |  |
| Qty | decimal(28,10) | NO |  |
| ReasonCode | nvarchar(15) | NO |  |
| StatusFrom | smallint(5) | YES |  |
| StatusTo | smallint(5) | YES |  |
| UID | nvarchar(20) | NO |  |
| HostId | nvarchar(20) | NO |  |
| CF | xml(-1) | YES |  |

### tblInHistSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| HistSeqNum | int(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| SumYear | smallint(5) | YES |  |
| SumPeriod | smallint(5) | YES |  |
| GLPeriod | smallint(5) | YES |  |
| InvcNum | nvarchar(15) | YES |  |
| DateOrder | datetime | YES |  |
| DateInvc | datetime | YES |  |
| DateRcpt | datetime | YES |  |
| DateShip | datetime | YES |  |
| CostUnit | decimal(28,10) | NO |  |
| PriceUnit | decimal(28,10) | NO |  |
| Cmnt | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| CostUnitACV | decimal(28,10) | NO |  |
| ID | bigint(19) | NO |  |

### tblInItem
_Inventory item master with product details and costs_

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| Descr | nvarchar(35) | YES |  |
| SuperId | nvarchar(24) | YES |  |
| ItemType | tinyint(3) | YES |  |
| ItemStatus | tinyint(3) | YES |  |
| ProductLine | nvarchar(12) | YES |  |
| SalesCat | nvarchar(2) | YES |  |
| PriceId | nvarchar(10) | YES |  |
| TaxClass | tinyint(3) | YES |  |
| UomBase | nvarchar(5) | YES |  |
| UomDflt | nvarchar(5) | YES |  |
| LottedYN | bit | YES |  |
| AutoReorderYN | bit | YES |  |
| KittedYN | smallint(5) | YES |  |
| ResaleYN | bit | YES |  |
| PictId | nvarchar(10) | YES |  |
| UsrFld1 | nvarchar(12) | YES |  |
| UsrFld2 | nvarchar(12) | YES |  |
| UsrFld3 | nvarchar(12) | YES |  |
| UsrFld4 | nvarchar(12) | YES |  |
| HMRef | int(10) | YES |  |
| CostMethodOverride | tinyint(3) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CommodityCode | nvarchar(25) | YES |  |

### tblInItemAddlDescr

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| AddlDescr | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemAlias

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| AliasID | nvarchar(24) | NO |  |
| AliasType | tinyint(3) | NO |  |
| RefID | nvarchar(20) | NO |  |
| ItemID | nvarchar(24) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemAllergen

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| Allergen | nvarchar(20) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemAlt

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| AltItemId | nvarchar(24) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| DateStart | datetime | YES |  |
| DateEnd | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemAttribute

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| Attribute | nvarchar(40) | NO |  |
| AttributePct | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemBulkPackage

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| ItemBulkPackageId | nvarchar(24) | NO |  |
| Units | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemChemical

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| Chemical | nvarchar(40) | NO |  |
| ChemicalPct | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemCode | nvarchar(2) | NO |  |
| Description | nvarchar(60) | YES | Item or line description |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemCodeQuotePrice

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemCode | nvarchar(2) | NO |  |
| PriceLevel | int(10) | NO |  |
| PricePercentage | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemCustDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | bigint(19) | NO |  |
| ItemCustId | bigint(19) | NO |  |
| Uom | nvarchar(5) | NO |  |
| MinOrderQty | decimal(28,10) | NO |  |
| OrderIncrement | decimal(28,10) | NO |  |
| StartDate | datetime | YES |  |
| EndDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemCustHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | bigint(19) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| CustId | nvarchar(10) | NO |  |
| Status | tinyint(3) | NO |  |
| LeadTime | decimal(28,10) | NO |  |
| DefaultUom | nvarchar(5) | NO |  |
| PartNumber | nvarchar(255) | YES |  |
| Description | nvarchar(35) | YES | Item or line description |
| Notes | nvarchar(-1) | YES |  |
| PackageType | nvarchar(15) | YES |  |
| DoNotUpdateYN | bit | YES |  |
| SDSDocLink | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemLabel

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| LabelType | tinyint(3) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| Uom | nvarchar(5) | YES |  |
| LabelId | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemLoc

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| GLAcctCode | nvarchar(2) | YES |  |
| ItemLocStatus | tinyint(3) | YES |  |
| CostStd | decimal(28,10) | YES |  |
| CostAvg | decimal(28,10) | YES |  |
| CostBase | decimal(28,10) | YES |  |
| CostLast | decimal(28,10) | YES |  |
| CostLandedLast | decimal(28,10) | YES |  |
| CarrCostPct | decimal(28,10) | YES |  |
| OrderCostAmt | decimal(28,10) | YES |  |
| QtySafetyStock | decimal(28,10) | YES |  |
| QtyOrderPoint | decimal(28,10) | YES |  |
| QtyOnHandMax | decimal(28,10) | YES |  |
| QtyOrderMin | decimal(28,10) | YES |  |
| Eoq | decimal(28,10) | YES |  |
| EoqType | tinyint(3) | YES |  |
| ForecastId | nvarchar(10) | YES |  |
| SafetyStockType | tinyint(3) | YES |  |
| OrderPointType | tinyint(3) | YES |  |
| DateLastSale | datetime | YES |  |
| DateLastPurch | datetime | YES |  |
| DateLastSaleRet | datetime | YES |  |
| DateLastPurchRet | datetime | YES |  |
| DateLastXfer | datetime | YES |  |
| DateLastAdj | datetime | YES |  |
| DateLastBuild | datetime | YES |  |
| DateLastMatReq | datetime | YES |  |
| DfltLeadTime | decimal(28,10) | YES |  |
| DfltBinNum | nvarchar(10) | YES |  |
| DfltVendId | nvarchar(10) | YES |  |
| DfltPriceId | nvarchar(10) | YES |  |
| PriceAdjType | tinyint(3) | YES |  |
| PriceAdjBase | tinyint(3) | YES |  |
| PriceAdjAmt | decimal(28,10) | YES |  |
| OrderQtyUom | nvarchar(5) | NO |  |
| ABCClass | nvarchar(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CurrencyIDACV | nvarchar(6) | YES |  |
| CostStdACV | decimal(28,10) | NO |  |
| CostAvgACV | decimal(28,10) | NO |  |
| CostBaseACV | decimal(28,10) | NO |  |
| CostLastACV | decimal(28,10) | NO |  |
| CostLandedLastACV | decimal(28,10) | NO |  |
| PrepLeadTime | decimal(28,10) | NO |  |
| ProcurMethod | tinyint(3) | NO |  |
| BuyerPlanner | nvarchar(10) | YES |  |

### tblInItemLocABCCalc

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| UomDflt | nvarchar(5) | YES |  |
| QtyOnHand | decimal(28,10) | YES |  |
| OriginalABCClass | nvarchar(10) | YES |  |
| ABCClass | nvarchar(10) | YES |  |
| TotalOnHandValue | decimal(28,10) | YES |  |
| UsageQty | decimal(28,10) | YES |  |
| MoveQty | decimal(28,10) | YES |  |
| TotalQty | decimal(28,10) | YES |  |
| TotalValue | decimal(28,10) | YES |  |
| TotalValuePct | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemLocBin

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| BinNum | nvarchar(10) | NO |  |
| LastCountBatchId | nvarchar(6) | YES |  |
| LastCountQty | decimal(28,10) | YES |  |
| LastCountUom | nvarchar(5) | YES |  |
| LastCountDate | datetime | YES |  |
| LastCountTagNum | nvarchar(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemLocLot

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| LotNum | nvarchar(16) | NO |  |
| LotStatus | tinyint(3) | YES |  |
| InitialDate | datetime | YES |  |
| ExpDate | datetime | YES |  |
| VendID | nvarchar(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemLocRT

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| RTItemId | int(10) | NO |  |
| RTItemName | nvarchar(255) | YES |  |
| QtyType | nvarchar(255) | YES |  |
| RTUnit | nvarchar(255) | YES |  |
| StrainId | int(10) | YES |  |
| StrainName | nvarchar(255) | YES |  |
| CategoryName | nvarchar(255) | YES |  |
| CategoryType | nvarchar(255) | YES |  |
| CbdPercent | decimal(28,10) | YES |  |
| CbdContent | decimal(28,10) | YES |  |
| ThcPercent | decimal(28,10) | YES |  |
| ThcContent | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemLocUomPrice

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| Uom | nvarchar(5) | NO |  |
| BrkId | nvarchar(10) | YES |  |
| PriceAvg | decimal(28,10) | YES |  |
| PriceMin | decimal(28,10) | YES |  |
| PriceList | decimal(28,10) | YES |  |
| PriceBase | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CurrencyID | nvarchar(6) | NO |  |

### tblInItemLocVend

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| VendId | nvarchar(10) | NO |  |
| VendName | nvarchar(30) | YES |  |
| VendItemId | nvarchar(24) | YES |  |
| LastPOUnitCost | decimal(28,10) | NO |  |
| LastPODate | datetime | YES |  |
| LastPOQty | decimal(28,10) | NO |  |
| LastPOConvFactor | decimal(28,10) | NO |  |
| LastPOOrderNum | nvarchar(25) | YES |  |
| LastPOUom | nvarchar(5) | YES |  |
| LeadTime | decimal(28,10) | NO |  |
| BrkId | nvarchar(10) | YES |  |
| CurrencyID | nvarchar(6) | YES |  |
| ExchRate | decimal(28,10) | NO |  |
| LandedCostID | nvarchar(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemLot

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LotNum | nvarchar(16) | NO |  |
| QcComplete | bit | YES |  |
| RetestDate | datetime | YES |  |
| MFGDate | datetime | YES |  |
| VendorLotNum | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemLotPhysProperty

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LotNum | nvarchar(16) | NO |  |
| PropertyNumber | int(10) | NO |  |
| PropertyValue | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemPhysProperty

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| PropertyNumber | int(10) | NO |  |
| PropertyValue | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemPict

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PictId | nvarchar(10) | NO |  |
| PictType | tinyint(3) | NO |  |
| PictItem | varbinary(-1) | YES |  |
| ImageURL | nvarchar(255) | YES |  |
| Descr | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| SerNum | nvarchar(35) | NO |  |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| SerNumStatus | tinyint(3) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| PriceUnit | decimal(28,10) | YES |  |
| InitialDate | datetime | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| Source | tinyint(3) | NO |  |
| CostSell | decimal(28,10) | NO |  |
| CostAdjPosted | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CostUnitACV | decimal(28,10) | NO |  |
| CostSellACV | decimal(28,10) | NO |  |
| CostAdjPostedACV | decimal(28,10) | NO |  |
| Status | smallint(5) | YES |  |

### tblInItemUom

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| Uom | nvarchar(5) | NO |  |
| ConvFactor | decimal(28,10) | YES |  |
| PenaltyType | tinyint(3) | YES |  |
| PenaltyAmt | decimal(28,10) | YES |  |
| UPCcode | nvarchar(24) | YES |  |
| MinSaleQty | decimal(28,10) | YES |  |
| Weight | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemUomDflt

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| DfltType | smallint(5) | NO |  |
| Uom | nvarchar(5) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInLoc

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| LocId | nvarchar(10) | NO |  |
| Descr | nvarchar(35) | YES |  |
| Addr1 | nvarchar(30) | YES |  |
| Addr2 | nvarchar(60) | YES |  |
| City | nvarchar(30) | YES |  |
| Region | nvarchar(10) | YES |  |
| PostalCode | nvarchar(10) | YES |  |
| Country | nvarchar(6) | NO |  |
| Contact | nvarchar(25) | YES |  |
| zzIntlPreFix | nvarchar(6) | YES |  |
| Phone | nvarchar(15) | YES |  |
| Fax | nvarchar(15) | YES |  |
| CarrCostPct | decimal(28,10) | YES |  |
| OrderCostAmt | decimal(28,10) | YES |  |
| Email | nvarchar(255) | YES |  |
| Internet | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ValidAddress | bit | NO |  |

### tblInMatReqDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| LineNum | smallint(5) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| Descr | nvarchar(255) | YES |  |
| UomBase | nvarchar(5) | YES |  |
| UomSelling | nvarchar(5) | YES |  |
| ConvFactor | decimal(28,10) | YES |  |
| ItemType | tinyint(3) | YES |  |
| GLAcctNum | nvarchar(255) | YES |  |
| GLDescr | nvarchar(30) | YES |  |
| QtyReqstd | decimal(28,10) | YES |  |
| QtyFilled | decimal(28,10) | YES |  |
| QtyBkord | decimal(28,10) | YES |  |
| CostUnitStd | decimal(28,10) | YES |  |
| JOJobId | nvarchar(10) | YES |  |
| JOPhaseId | nvarchar(10) | YES |  |
| JOCostCode | nvarchar(3) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Status | nvarchar(15) | YES |  |
| CustId | nvarchar(10) | YES |  |
| ProjId | nvarchar(10) | YES |  |
| PhaseId | nvarchar(10) | YES |  |
| ProjName | nvarchar(30) | YES |  |
| PhaseName | nvarchar(30) | YES |  |
| TaskName | nvarchar(30) | YES |  |
| TaskId | nvarchar(10) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| LineSeq | int(10) | YES |  |
| ts | timestamp | YES |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblInMatReqHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| ReqType | smallint(5) | YES |  |
| ReqNum | nvarchar(10) | YES |  |
| DatePlaced | datetime | YES |  |
| DateShipped | datetime | YES |  |
| DateNeeded | datetime | YES |  |
| SumYear | smallint(5) | YES |  |
| SumPeriod | smallint(5) | YES |  |
| GLPeriod | smallint(5) | YES |  |
| LocID | nvarchar(10) | YES |  |
| ShipToId | nvarchar(10) | YES |  |
| ShipVia | nvarchar(50) | YES |  |
| ReqstdBy | nvarchar(25) | YES |  |
| ReqTotal | decimal(28,10) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInMatReqLot

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| LineNum | smallint(5) | NO |  |
| SeqNum | int(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtyFilled | decimal(28,10) | YES |  |
| QtyBkord | decimal(28,10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblInMatReqSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| LineNum | smallint(5) | NO |  |
| SeqNum | int(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CostUnitACV | decimal(28,10) | NO |  |
| HistorySerID | bigint(19) | YES |  |

### tblInMotherPlantRT

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| HistSeqNum | bigint(19) | NO |  |
| MotherPlantID | nvarchar(35) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInPhysCount

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| BatchId | nvarchar(6) | YES |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| BinNum | nvarchar(10) | YES |  |
| ExtLocBId | nvarchar(10) | YES |  |
| DfltBinNum | nvarchar(10) | YES |  |
| ProductLine | nvarchar(12) | YES |  |
| UsrFld1 | nvarchar(12) | YES |  |
| UsrFld2 | nvarchar(12) | YES |  |
| QtyFrozen | decimal(28,10) | YES |  |
| QtyCounted | decimal(28,10) | YES |  |
| CountedUom | nvarchar(5) | YES |  |
| CountedUomConvFactor | decimal(28,10) | YES |  |
| TagNum | int(10) | YES |  |
| VerifyYn | bit | YES |  |
| CostFrozen | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| TotalQtyFrozen | decimal(28,10) | NO |  |
| TotalQtyCounted | decimal(28,10) | NO |  |

### tblInPhysCountBatch

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| BatchId | nvarchar(6) | NO |  |
| Descr | nvarchar(35) | YES |  |
| LocIdFrom | nvarchar(10) | YES |  |
| LocIdThru | nvarchar(10) | YES |  |
| BinNumFrom | nvarchar(10) | YES |  |
| BinNumThru | nvarchar(10) | YES |  |
| ItemIdFrom | nvarchar(24) | YES |  |
| ItemIdThru | nvarchar(24) | YES |  |
| ProductLineFrom | nvarchar(12) | YES |  |
| ProductLineThru | nvarchar(12) | YES |  |
| UsrFld1From | nvarchar(12) | YES |  |
| UsrFld1Thru | nvarchar(12) | YES |  |
| UsrFld2From | nvarchar(12) | YES |  |
| UsrFld2Thru | nvarchar(12) | YES |  |
| UseTagNumbersYN | bit | YES |  |
| ZeroQtyTagsYN | bit | YES |  |
| DisplayFrozenQtyYN | bit | YES |  |
| DfltCountedQtyYN | bit | YES |  |
| EnterExceptionOnlyYN | bit | YES |  |
| EnteredCountYN | bit | YES |  |
| PrintVarReportYN | bit | YES |  |
| PrintWorksheetYN | bit | YES |  |
| PrintTagsYN | bit | YES |  |
| FreezeDateTime | datetime | YES |  |
| CountDate | datetime | YES |  |
| SumYear | smallint(5) | YES |  |
| SumPeriod | smallint(5) | YES |  |
| GLPeriod | smallint(5) | YES |  |
| LockedYn | int(10) | YES |  |
| zzEndingSequenceNumber | decimal(28,10) | YES |  |
| PreparedYn | bit | NO |  |
| RptUom | tinyint(3) | YES |  |
| ABCClassFrom | nvarchar(10) | YES |  |
| ABCClassThru | nvarchar(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInPhysCountDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| DtlSeqNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| SerNum | nvarchar(35) | YES |  |
| ExtLocAId | nvarchar(10) | YES |  |
| ExtLocBId | nvarchar(10) | YES |  |
| QtyFrozen | decimal(28,10) | YES |  |
| QtyCounted | decimal(28,10) | YES |  |
| CountedUom | nvarchar(5) | NO |  |
| CostFrozen | decimal(28,10) | YES |  |
| TagNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QtyStatus | smallint(5) | YES |  |

### tblInPhysProperty

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PropertyNumber | int(10) | NO |  |
| PropertyDescription | nvarchar(255) | NO |  |
| GroupId | nvarchar(25) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInPhysPropertyGroup

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| GroupId | nvarchar(25) | NO |  |
| SeqNum | int(10) | NO |  |
| Description | nvarchar(255) | YES | Item or line description |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInPriceBreakHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PriceBrkId | nvarchar(10) | NO |  |
| Description | nvarchar(35) | YES | Item or line description |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInPriceBreaks

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| BrkId | nvarchar(10) | YES |  |
| BrkQty | decimal(28,10) | YES |  |
| BrkAdj | decimal(28,10) | YES |  |
| BrkAdjType | tinyint(3) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInProductLine

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ProductLine | nvarchar(12) | NO |  |
| Descr | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInQty

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| ItemId | nchar(24) | NO | Product/item identifier |
| LocId | nchar(10) | NO |  |
| LotNum | nchar(16) | YES |  |
| TransType | tinyint(3) | NO |  |
| Qty | decimal(28,10) | NO |  |
| LinkID | nchar(2) | NO |  |
| LinkIDSub | nchar(8) | NO |  |
| LinkIDSubLine | nchar(8) | YES |  |
| ID | bigint(19) | NO |  |

### tblInQty_Ext

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ExtSeqNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nchar(24) | NO | Product/item identifier |
| LocId | nchar(10) | NO |  |
| LotNum | nchar(16) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| TransType | tinyint(3) | NO |  |
| Qty | decimal(28,10) | NO |  |
| ID | bigint(19) | NO |  |

### tblInQtyBreak

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| BreakType | tinyint(3) | NO |  |
| Name | nvarchar(30) | NO |  |
| Description | nvarchar(255) | YES | Item or line description |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInQtyBreakDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| QtyBreakID | bigint(19) | NO |  |
| BreakQty | decimal(28,10) | NO |  |
| AdjustType | tinyint(3) | NO |  |
| AdjustAmount | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInQtyOnHand

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| EntryDate | datetime | NO |  |
| EntryID | int(10) | NO |  |
| ItemId | nchar(24) | NO | Product/item identifier |
| LocId | nchar(10) | NO |  |
| LotNum | nchar(16) | YES |  |
| Source | tinyint(3) | NO |  |
| Qty | decimal(28,10) | NO |  |
| Cost | decimal(28,10) | NO | Cost of goods sold for this line |
| InvoicedQty | decimal(28,10) | NO |  |
| RcptLink | int(10) | YES |  |
| RemoveQty | decimal(28,10) | NO |  |
| LinkID | nchar(8) | NO |  |
| LinkIDSub | nchar(8) | NO |  |
| LinkIDSubLine | int(10) | YES |  |
| PostedYn | bit | NO |  |
| DeletedYn | bit | NO |  |
| CostACV | decimal(28,10) | NO |  |
| ID | bigint(19) | NO |  |

### tblInQtyOnHand_Ext

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ExtSeqNum | int(10) | NO |  |
| ItemId | nchar(24) | NO | Product/item identifier |
| LocId | nchar(10) | NO |  |
| LotNum | nchar(16) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| Qty | decimal(28,10) | NO |  |
| Status | smallint(5) | YES |  |
| ID | bigint(19) | NO |  |

### tblInQtyOnHand_Ext_Temp

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| ExtSeqNum | int(10) | NO |  |
| ItemId | nchar(24) | NO | Product/item identifier |
| LocId | nchar(10) | NO |  |
| LotNum | nchar(16) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| Qty | decimal(28,10) | NO |  |
| Status | smallint(5) | YES |  |

### tblInQtyOnHand_Offset

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| GrpID | int(10) | YES |  |
| EntryDate | datetime | NO |  |
| Source | tinyint(3) | NO |  |
| Qty | decimal(28,10) | NO |  |
| Cost | decimal(28,10) | NO | Cost of goods sold for this line |
| OnHandLink | int(10) | NO |  |
| LinkID | nchar(8) | NO |  |
| LinkIDSub | nchar(8) | NO |  |
| LinkIDSubLine | int(10) | YES |  |
| CostActual | decimal(28,10) | NO |  |
| CostAdj | decimal(28,10) | NO |  |
| CostAdjPosted | decimal(28,10) | NO |  |
| PostedYn | bit | NO |  |
| DeletedYn | bit | NO |  |
| CostACV | decimal(28,10) | NO |  |
| CostAdjPostedACV | decimal(28,10) | NO |  |
| ID | bigint(19) | NO |  |
| ItemID | nvarchar(24) | YES |  |
| LocID | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |

### tblInQtyOnHand_Offset_Temp

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| SeqNum | int(10) | NO |  |
| GrpID | int(10) | YES |  |
| EntryDate | datetime | NO |  |
| Source | tinyint(3) | NO |  |
| Qty | decimal(28,10) | NO |  |
| Cost | decimal(28,10) | NO | Cost of goods sold for this line |
| OnHandLink | int(10) | NO |  |
| LinkID | nchar(8) | NO |  |
| LinkIDSub | nchar(8) | NO |  |
| LinkIDSubLine | int(10) | YES |  |
| CostActual | decimal(28,10) | NO |  |
| CostAdj | decimal(28,10) | NO |  |
| CostAdjPosted | decimal(28,10) | NO |  |
| PostedYn | bit | NO |  |
| DeletedYn | bit | NO |  |
| CostACV | decimal(28,10) | NO |  |
| CostAdjPostedACV | decimal(28,10) | NO |  |

### tblInQtyOnHand_Temp

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| SeqNum | int(10) | NO |  |
| EntryDate | datetime | NO |  |
| EntryID | int(10) | NO |  |
| ItemId | nchar(24) | NO | Product/item identifier |
| LocId | nchar(10) | NO |  |
| LotNum | nchar(16) | YES |  |
| Source | tinyint(3) | NO |  |
| Qty | decimal(28,10) | NO |  |
| Cost | decimal(28,10) | NO | Cost of goods sold for this line |
| InvoicedQty | decimal(28,10) | NO |  |
| RcptLink | int(10) | YES |  |
| RemoveQty | decimal(28,10) | NO |  |
| LinkID | nchar(8) | NO |  |
| LinkIDSub | nchar(8) | NO |  |
| LinkIDSubLine | int(10) | YES |  |
| PostedYn | bit | NO |  |
| DeletedYn | bit | NO |  |
| CostACV | decimal(28,10) | NO |  |

### tblInQuotePrice

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ProductLine | nvarchar(12) | NO |  |
| PriceLevel | int(10) | NO |  |
| PricePercentage | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInReasonCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ReasonCode | nvarchar(15) | NO |  |
| Descr | nvarchar(60) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInRegGroupDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | int(10) | NO |  |
| CodeId | nvarchar(10) | NO |  |
| RegionCode | nvarchar(10) | NO |  |
| RegionDescr | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInRegGroupHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| CodeId | nvarchar(10) | NO |  |
| Descr | nvarchar(35) | YES |  |
| Status | tinyint(3) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInSalesCat

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SalesCat | nchar(2) | NO |  |
| Descr | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInShipTo

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ShipToId | nvarchar(10) | NO |  |
| ShipToName | nvarchar(30) | YES |  |
| ShipToAddr1 | nvarchar(30) | YES |  |
| ShipToAddr2 | nvarchar(60) | YES |  |
| Email | nvarchar(255) | YES |  |
| Internet | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInStandardCostAdjust

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| UnitCost | decimal(28,10) | NO |  |
| EntryDate | datetime | NO |  |
| TransDate | datetime | NO |  |
| GLAccount | nvarchar(255) | YES |  |
| FiscalPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInTrans

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| TransType | tinyint(3) | YES |  |
| BatchId | nvarchar(6) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| TransDate | datetime | YES |  |
| Qty | decimal(28,10) | YES |  |
| Uom | nvarchar(5) | YES |  |
| ConvFactor | decimal(28,10) | YES |  |
| CustLevelId | nvarchar(10) | YES |  |
| PriceId | nvarchar(10) | YES |  |
| SumYear | smallint(5) | YES |  |
| SumPeriod | smallint(5) | YES |  |
| GLPeriod | smallint(5) | YES |  |
| PriceUnit | decimal(28,10) | YES |  |
| CostUnitTrans | decimal(28,10) | YES |  |
| CostUnitStd | decimal(28,10) | YES |  |
| CostUnitXfer | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| GLAcctOffset | nvarchar(255) | YES |  |
| PromoId | nvarchar(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblInTransLot

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtyFilled | decimal(28,10) | YES |  |
| QtyBkord | decimal(28,10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblInTransSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| PriceUnit | decimal(28,10) | YES |  |
| PriceUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CostUnitACV | decimal(28,10) | NO |  |
| HistorySerID | bigint(19) | YES |  |

### tblInUom

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | int(10) | NO |  |
| Uom | nvarchar(5) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInVendorItem

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| ItemID | nvarchar(24) | NO |  |
| VendorID | nvarchar(10) | NO |  |
| Status | tinyint(3) | NO |  |
| DefaultQtyStatus | smallint(5) | YES |  |
| PartNumber | nvarchar(255) | YES |  |
| LeadTime | decimal(28,10) | NO |  |
| Discount | decimal(28,10) | NO |  |
| Rating | nvarchar(255) | YES |  |
| ReviewDate | datetime | YES |  |
| DefaultUom | nvarchar(5) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInVendorItemUomCost

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| VendorItemID | bigint(19) | NO |  |
| Uom | nvarchar(5) | NO |  |
| MinOrderQty | decimal(28,10) | NO |  |
| OrderIncrement | decimal(28,10) | NO |  |
| BaseCost | decimal(28,10) | NO |  |
| CostBreakStartDate | datetime | YES |  |
| CostBreakEndDate | datetime | YES |  |
| CostBreakID | bigint(19) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInXferLot

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| HistSeqNumTo | int(10) | YES |  |
| TransId | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNumFrom | nvarchar(16) | YES |  |
| LotNumTo | nvarchar(16) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtyFilled | decimal(28,10) | YES |  |
| QtyBkord | decimal(28,10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostXfer | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNumFrom | int(10) | YES |  |
| QtySeqNumTo | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QuantityIDFrom | bigint(19) | YES |  |
| HistoryIDFrom | bigint(19) | YES |  |
| QuantityIDTo | bigint(19) | YES |  |
| HistoryIDTo | bigint(19) | YES |  |

### tblInXfers

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| BatchId | nvarchar(6) | NO |  |
| ItemIdFrom | nvarchar(24) | YES |  |
| ItemIdTo | nvarchar(24) | YES |  |
| LocIdFrom | nvarchar(10) | YES |  |
| LocIdTo | nvarchar(10) | YES |  |
| XferDate | datetime | YES |  |
| SumYear | smallint(5) | YES |  |
| SumPeriod | smallint(5) | YES |  |
| GLPeriod | smallint(5) | YES |  |
| Qty | decimal(28,10) | YES |  |
| HistSeqNumFrom | int(10) | YES |  |
| HistSeqNumTo | int(10) | YES |  |
| Uom | nvarchar(5) | YES |  |
| ConvFactor | decimal(28,10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostUnitXfer | decimal(28,10) | YES |  |
| GLAcctCodeFrom | nvarchar(2) | YES |  |
| GLAcctCodeTo | nvarchar(2) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| zzCostUnitStd | decimal(28,10) | YES |  |
| BaseQtyBefore | decimal(28,10) | YES |  |
| BaseQtyAfter | decimal(28,10) | YES |  |
| QtySeqNumFrom | int(10) | YES |  |
| QtySeqNumTo | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QuantityIDFrom | bigint(19) | YES |  |
| HistoryIDFrom | bigint(19) | YES |  |
| QuantityIDTo | bigint(19) | YES |  |
| HistoryIDTo | bigint(19) | YES |  |

### tblInXferSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| HistSeqNumTo | int(10) | YES |  |
| TransId | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNumFrom | nvarchar(16) | YES |  |
| LotNumTo | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| ExtLocAFrom | int(10) | YES |  |
| ExtLocBFrom | int(10) | YES |  |
| ExtLocATo | int(10) | YES |  |
| ExtLocBTo | int(10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostXfer | decimal(28,10) | YES |  |
| PriceUnit | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNumFrom | int(10) | YES |  |
| QtySeqNumTo | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CostUnitACV | decimal(28,10) | NO |  |
| HistorySerIDFrom | bigint(19) | YES |  |
| HistorySerIDTo | bigint(19) | YES |  |

### tblMpGLTrans

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| EntryNum | int(10) | NO |  |
| EntryDate | datetime | YES |  |
| TransDate | datetime | NO |  |
| OrderNo | nvarchar(8) | NO |  |
| ReleaseNo | int(10) | NO |  |
| ReqId | int(10) | NO |  |
| SeqNo | int(10) | NO |  |
| TransId | int(10) | NO |  |
| Source | nvarchar(2) | NO |  |
| GLAccountDebit | nvarchar(255) | YES |  |
| GLAccountCredit | nvarchar(255) | YES |  |
| Amount | decimal(28,10) | NO |  |
| PostedYN | bit | NO |  |
| GlPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpHistoryMatlDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | int(10) | NO |  |
| SeqNo | int(10) | NO |  |
| TransDate | datetime | YES |  |
| ComponentId | nvarchar(24) | YES |  |
| LocId | nvarchar(10) | YES |  |
| Qty | decimal(28,10) | NO |  |
| UOM | nvarchar(5) | YES |  |
| UOMBase | nvarchar(5) | YES |  |
| ConvFactor | decimal(28,10) | NO |  |
| ActualScrap | decimal(28,10) | NO |  |
| UnitCost | decimal(28,10) | NO |  |
| VarianceCode | nvarchar(10) | YES |  |
| AssembledYn | int(10) | NO |  |
| SubAssemblyTranType | smallint(5) | NO |  |
| GlPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| HistSeqNum | int(10) | NO |  |
| QtySeqNum | int(10) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblMpHistoryMatlDtlExt

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | int(10) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| ExtLocAID | nvarchar(10) | YES |  |
| ExtLocBID | nvarchar(10) | YES |  |
| QtyFilled | decimal(28,10) | NO |  |
| CostUnit | decimal(28,10) | NO |  |
| CostUnitFgn | decimal(28,10) | NO |  |
| HistSeqNum | int(10) | YES |  |
| HistSeqNumExt | int(10) | YES |  |
| QtySeqNum | int(10) | YES |  |
| QtySeqNumExt | int(10) | YES |  |
| Cmnt | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QtyStatus | smallint(5) | YES |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |

### tblMpHistoryMatlSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | int(10) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | NO |  |
| ExtLocAID | nvarchar(10) | YES |  |
| ExtLocBID | nvarchar(10) | YES |  |
| CostUnit | decimal(28,10) | NO |  |
| CostUnitFgn | decimal(28,10) | NO |  |
| PriceUnit | decimal(28,10) | NO |  |
| PriceUnitFgn | decimal(28,10) | NO |  |
| HistSeqNum | int(10) | NO |  |
| Cmnt | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QtyStatus | smallint(5) | YES |  |
| HistorySerID | bigint(19) | YES |  |

### tblMpHistoryMatlSum

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | int(10) | NO |  |
| ComponentId | nvarchar(24) | YES |  |
| LocId | nvarchar(10) | YES |  |
| ComponentType | tinyint(3) | NO |  |
| LeadTime | int(10) | NO |  |
| RequiredDate | datetime | YES |  |
| EstQtyRequired | decimal(28,10) | NO |  |
| EstScrap | decimal(28,10) | NO |  |
| UOM | nvarchar(5) | YES |  |
| UOMBase | nvarchar(5) | YES |  |
| ConvFactor | decimal(28,10) | NO |  |
| CostGroupId | nvarchar(6) | YES |  |
| UnitCost | decimal(28,10) | NO |  |
| Status | tinyint(3) | NO |  |
| QtySeqNum | int(10) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QuantityID | bigint(19) | YES |  |

### tblMpHistoryOrderReleases

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| ReleaseId | int(10) | NO |  |
| OrderNo | nvarchar(8) | NO |  |
| ReleaseNo | int(10) | NO |  |
| AssemblyId | nvarchar(24) | NO |  |
| RevisionNo | nvarchar(3) | NO |  |
| LocId | nvarchar(10) | NO |  |
| Planner | nvarchar(20) | YES |  |
| Routing | tinyint(3) | NO |  |
| Status | tinyint(3) | NO |  |
| EstStartDate | datetime | YES |  |
| EstCompletionDate | datetime | YES |  |
| CustId | nvarchar(10) | YES |  |
| SalesOrder | nvarchar(8) | YES |  |
| PurchaseOrder | nvarchar(25) | YES |  |
| Priority | int(10) | NO |  |
| UOM | nvarchar(5) | NO |  |
| Qty | decimal(28,10) | NO |  |
| OrderSource | int(10) | NO |  |
| OrderCode | nvarchar(256) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpHistoryRequirements

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | int(10) | NO |  |
| ReleaseId | int(10) | NO |  |
| ReqId | int(10) | NO |  |
| ParentId | int(10) | YES |  |
| IndLevel | int(10) | NO |  |
| Step | int(10) | YES |  |
| Description | nvarchar(255) | YES | Item or line description |
| Type | tinyint(3) | NO |  |
| BLT | int(10) | NO |  |
| QTY | decimal(28,10) | NO |  |
| ReqSeq | int(10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| EstProcessTime | bigint(19) | NO |  |
| EstStartDate | datetime | YES |  |
| EstCompletionDate | datetime | YES |  |

### tblMpHistorySubContractDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | int(10) | NO |  |
| SeqNo | int(10) | NO |  |
| TransDate | datetime | YES |  |
| QtySent | decimal(28,10) | NO |  |
| QtyReceived | decimal(28,10) | NO |  |
| QtyScrapped | decimal(28,10) | NO |  |
| UnitCost | decimal(28,10) | NO |  |
| VendorId | nvarchar(10) | YES | Vendor identifier (FK to vendor table) |
| VendorDocNo | nvarchar(30) | YES |  |
| VarianceCode | nvarchar(10) | YES |  |
| GlPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpHistorySubContractSum

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | int(10) | NO |  |
| Description | nvarchar(255) | YES | Item or line description |
| LeadTime | int(10) | NO |  |
| RequiredDate | datetime | YES |  |
| OperationId | nvarchar(10) | YES |  |
| EstQtyRequired | decimal(28,10) | NO |  |
| EstPerPieceCost | decimal(28,10) | NO |  |
| CostGroupId | nvarchar(6) | YES |  |
| DefaultVendorId | nvarchar(10) | YES |  |
| Status | tinyint(3) | NO |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpHistoryTimeDtl
_Manufacturing production time/labor details_

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | int(10) | NO |  |
| SeqNo | int(10) | NO |  |
| TransDate | datetime | YES |  |
| MachineSetup | decimal(28,10) | NO |  |
| MachineSetupIn | smallint(5) | NO |  |
| MachineRun | decimal(28,10) | NO |  |
| MachineRunIn | smallint(5) | NO |  |
| LaborSetup | decimal(28,10) | NO |  |
| LaborSetupIn | smallint(5) | NO |  |
| Labor | decimal(28,10) | NO |  |
| LaborIn | smallint(5) | NO |  |
| EmployeeId | nvarchar(11) | YES |  |
| EmployeePayRate | decimal(28,10) | NO |  |
| QtyProduced | decimal(28,10) | NO |  |
| QtyScrapped | decimal(28,10) | NO |  |
| VarianceCode | nvarchar(10) | YES |  |
| BeginTime | datetime | YES |  |
| EndTime | datetime | YES |  |
| Hours | int(10) | YES |  |
| Mins | int(10) | YES |  |
| PostedPayrollYn | bit | NO |  |
| GlPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpHistoryTimeSum

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | int(10) | NO |  |
| LeadTime | int(10) | NO |  |
| RequiredDate | datetime | YES |  |
| ScheduleId | nvarchar(10) | YES |  |
| OperationId | nvarchar(10) | YES |  |
| OperSupervisor | nvarchar(20) | YES |  |
| WorkCenterId | nvarchar(10) | YES |  |
| LaborSetupTypeId | nvarchar(10) | YES |  |
| LaborTypeId | nvarchar(10) | YES |  |
| LaborSetupEst | int(10) | NO |  |
| LaborEst | int(10) | NO |  |
| MachineGroupId | nvarchar(10) | YES |  |
| LaborPctOvhd | decimal(28,10) | NO |  |
| FlatAmtOvhd | decimal(28,10) | NO |  |
| PerPieceOvhd | decimal(28,10) | NO |  |
| MachPctOvhd | decimal(28,10) | NO |  |
| HourlyCostFactorMach | decimal(28,10) | NO |  |
| PerPieceCostLbr | decimal(28,10) | NO |  |
| HourlyRateLbr | decimal(28,10) | NO |  |
| MachineSetupEst | int(10) | NO |  |
| MachineRunEst | int(10) | NO |  |
| QtyProducedEst | decimal(28,10) | NO |  |
| QtyScrappedEst | decimal(28,10) | NO |  |
| QueueTimeEst | int(10) | NO |  |
| WaitTimeEst | int(10) | NO |  |
| MoveTimeEst | int(10) | NO |  |
| OverlapYn | bit | NO |  |
| WorkCenterCostGroupId | nvarchar(6) | YES |  |
| MachineCostGroupId | nvarchar(6) | YES |  |
| LaborCostGroupId | nvarchar(6) | YES |  |
| LaborSetupCostGroupId | nvarchar(6) | YES |  |
| Status | tinyint(3) | NO |  |
| WSeqNo | int(10) | NO |  |
| MSeqNo | int(10) | NO |  |
| LSeqNo | int(10) | NO |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| HourlyRateLbrSetup | decimal(28,10) | NO |  |
| OperatorCount | tinyint(3) | NO |  |

### tblMpMatlDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| SeqNo | int(10) | NO |  |
| TransDate | datetime | YES |  |
| ComponentId | nvarchar(24) | YES |  |
| LocId | nvarchar(10) | YES |  |
| Qty | decimal(28,10) | NO |  |
| UOM | nvarchar(5) | YES |  |
| ActualScrap | decimal(28,10) | NO |  |
| UnitCost | decimal(28,10) | NO |  |
| VarianceCode | nvarchar(10) | YES |  |
| AssembledYn | int(10) | NO |  |
| SubAssemblyTranType | smallint(5) | NO |  |
| GlPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| HistSeqNum | int(10) | NO |  |
| QtySeqNum | int(10) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| PostedYn | bit | NO |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblMpMatlDtlBatch

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNo | int(10) | NO |  |
| PlantId | nvarchar(35) | NO |  |
| Weight | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpMatlDtlExt

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| QtyFilled | decimal(28,10) | NO |  |
| CostUnit | decimal(28,10) | NO |  |
| HistSeqNum | int(10) | YES |  |
| HistSeqNumExt | int(10) | YES |  |
| QtySeqNum | int(10) | YES |  |
| QtySeqNumExt | int(10) | YES |  |
| Cmnt | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QtyStatus | smallint(5) | YES |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |

### tblMpMatlDtlExtWaste

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| Type | text(2147483647) | NO |  |
| QtyFilled | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Completed | bit | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpMatlSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | NO |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| CostUnit | decimal(28,10) | NO |  |
| CostUnitFgn | decimal(28,10) | NO |  |
| CostUnitACV | decimal(28,10) | NO |  |
| PriceUnit | decimal(28,10) | NO |  |
| PriceUnitFgn | decimal(28,10) | NO |  |
| HistSeqNum | int(10) | NO |  |
| Cmnt | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QtyStatus | smallint(5) | YES |  |
| HistorySerID | bigint(19) | YES |  |

### tblMpMatlSum

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| ComponentId | nvarchar(24) | YES |  |
| LocId | nvarchar(10) | YES |  |
| ComponentType | tinyint(3) | NO |  |
| LeadTime | int(10) | NO |  |
| RequiredDate | datetime | YES |  |
| EstQtyRequired | decimal(28,10) | NO |  |
| EstScrap | decimal(28,10) | NO |  |
| UOM | nvarchar(5) | YES |  |
| CostGroupId | nvarchar(6) | YES |  |
| UnitCost | decimal(28,10) | NO |  |
| Status | tinyint(3) | NO |  |
| QtySeqNum | int(10) | YES |  |
| LinkSeqNum | int(10) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QuantityID | bigint(19) | YES |  |

### tblMpMatlSumExt

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| QtyRequired | decimal(28,10) | NO |  |
| QtyFilled | decimal(28,10) | NO |  |
| QtySeqNumExt | int(10) | YES |  |
| Cmnt | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QuantityExtID | bigint(19) | YES |  |

### tblMpMatlWaste

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| WasteType | int(10) | NO |  |
| Source | nvarchar(250) | NO |  |
| LocId | nvarchar(10) | YES |  |
| TransDate | datetime | YES |  |
| QtyFilled | decimal(28,10) | YES |  |
| UOM | nvarchar(5) | YES |  |
| HistSeqNum | bigint(19) | YES |  |
| TransId | int(10) | YES |  |
| EntryNum | int(10) | YES |  |
| ComponentId | nvarchar(24) | YES |  |
| WasteMethod | nvarchar(250) | YES |  |
| WasteReason | nvarchar(250) | YES |  |
| MaterialMixed | nvarchar(255) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CompleteYN | bit | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpOrder

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| OrderNo | nvarchar(8) | NO |  |
| AssemblyId | nvarchar(24) | NO |  |
| RevisionNo | nvarchar(3) | NO |  |
| LocId | nvarchar(10) | NO |  |
| Planner | nvarchar(20) | YES |  |
| GLAcctWIP | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpOrderReleases

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| OrderNo | nvarchar(8) | NO |  |
| ReleaseNo | int(10) | NO |  |
| Routing | tinyint(3) | NO |  |
| Status | tinyint(3) | NO |  |
| EstStartDate | datetime | YES |  |
| EstCompletionDate | datetime | YES |  |
| CustId | nvarchar(10) | YES |  |
| SalesOrder | nvarchar(8) | YES |  |
| PurchaseOrder | nvarchar(25) | YES |  |
| Priority | int(10) | NO |  |
| UOM | nvarchar(5) | NO |  |
| Qty | decimal(28,10) | NO |  |
| OrderSource | int(10) | NO |  |
| OrderCode | nvarchar(256) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpReleaseCropDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | int(10) | NO |  |
| ReleaseCropId | int(10) | NO |  |
| Description | nvarchar(255) | NO | Item or line description |
| OperationId | nvarchar(10) | NO |  |
| NumberOfDays | int(10) | NO |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpReleaseCropHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ReleaseId | int(10) | NO |  |
| AssemblyId | nvarchar(24) | NO |  |
| RevisionNo | nvarchar(3) | NO |  |
| ParentItemId | nvarchar(24) | YES |  |
| CloneComponent | nvarchar(24) | YES |  |
| ReqStartDate | datetime | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpRequirements

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| ReleaseId | int(10) | NO |  |
| ReqId | int(10) | NO |  |
| ParentId | int(10) | YES |  |
| IndLevel | int(10) | NO |  |
| Step | int(10) | YES |  |
| Description | nvarchar(255) | YES | Item or line description |
| Type | tinyint(3) | NO |  |
| BLT | int(10) | NO |  |
| QTY | decimal(28,10) | NO |  |
| ReqSeq | int(10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| EstProcessTime | bigint(19) | NO |  |
| EstStartDate | datetime | YES |  |
| EstCompletionDate | datetime | YES |  |

### tblMpSubContractDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| SeqNo | int(10) | NO |  |
| TransDate | datetime | YES |  |
| QtySent | decimal(28,10) | NO |  |
| QtyReceived | decimal(28,10) | NO |  |
| QtyScrapped | decimal(28,10) | NO |  |
| UnitCost | decimal(28,10) | NO |  |
| VendorId | nvarchar(10) | YES | Vendor identifier (FK to vendor table) |
| VendorDocNo | nvarchar(30) | YES |  |
| VarianceCode | nvarchar(10) | YES |  |
| GlPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| PostedYn | bit | NO |  |

### tblMpSubContractSum

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| Description | nvarchar(255) | YES | Item or line description |
| LeadTime | int(10) | NO |  |
| RequiredDate | datetime | YES |  |
| OperationId | nvarchar(10) | YES |  |
| EstQtyRequired | decimal(28,10) | NO |  |
| EstPerPieceCost | decimal(28,10) | NO |  |
| CostGroupId | nvarchar(6) | YES |  |
| DefaultVendorId | nvarchar(10) | YES |  |
| Status | tinyint(3) | NO |  |
| Notes | nvarchar(-1) | YES |  |
| LinkSeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpTimeDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| SeqNo | int(10) | NO |  |
| TransDate | datetime | YES |  |
| MachineSetup | decimal(28,10) | NO |  |
| MachineSetupIn | smallint(5) | NO |  |
| MachineRun | decimal(28,10) | NO |  |
| MachineRunIn | smallint(5) | NO |  |
| LaborSetup | decimal(28,10) | NO |  |
| LaborSetupIn | smallint(5) | NO |  |
| Labor | decimal(28,10) | NO |  |
| LaborIn | smallint(5) | NO |  |
| EmployeeId | nvarchar(11) | YES |  |
| EmployeePayRate | decimal(28,10) | NO |  |
| QtyProduced | decimal(28,10) | NO |  |
| QtyScrapped | decimal(28,10) | NO |  |
| VarianceCode | nvarchar(10) | YES |  |
| BeginTime | datetime | YES |  |
| EndTime | datetime | YES |  |
| Hours | int(10) | YES |  |
| Mins | int(10) | YES |  |
| PostedPayrollYn | bit | NO |  |
| GlPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| PostedYn | bit | NO |  |

### tblMpTimeSum

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| LeadTime | int(10) | NO |  |
| RequiredDate | datetime | YES |  |
| ScheduleId | nvarchar(10) | YES |  |
| OperationId | nvarchar(10) | YES |  |
| OperSupervisor | nvarchar(20) | YES |  |
| WorkCenterId | nvarchar(10) | YES |  |
| LaborSetupTypeId | nvarchar(10) | YES |  |
| LaborTypeId | nvarchar(10) | YES |  |
| LaborSetupEst | int(10) | NO |  |
| LaborEst | int(10) | NO |  |
| MachineGroupId | nvarchar(10) | YES |  |
| LaborPctOvhd | decimal(28,10) | NO |  |
| FlatAmtOvhd | decimal(28,10) | NO |  |
| PerPieceOvhd | decimal(28,10) | NO |  |
| MachPctOvhd | decimal(28,10) | NO |  |
| HourlyCostFactorMach | decimal(28,10) | NO |  |
| PerPieceCostLbr | decimal(28,10) | NO |  |
| HourlyRateLbr | decimal(28,10) | NO |  |
| MachineSetupEst | int(10) | NO |  |
| MachineRunEst | int(10) | NO |  |
| QtyProducedEst | decimal(28,10) | NO |  |
| QtyScrappedEst | decimal(28,10) | NO |  |
| QueueTimeEst | int(10) | NO |  |
| WaitTimeEst | int(10) | NO |  |
| MoveTimeEst | int(10) | NO |  |
| OverlapYn | bit | NO |  |
| WorkCenterCostGroupId | nvarchar(6) | YES |  |
| MachineCostGroupId | nvarchar(6) | YES |  |
| LaborCostGroupId | nvarchar(6) | YES |  |
| LaborSetupCostGroupId | nvarchar(6) | YES |  |
| Status | tinyint(3) | NO |  |
| WSeqNo | int(10) | NO |  |
| MSeqNo | int(10) | NO |  |
| LSeqNo | int(10) | NO |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| HourlyRateLbrSetup | decimal(28,10) | NO |  |
| OperatorCount | tinyint(3) | NO |  |

### tblMpVarianceCodes

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| VarianceCode | nvarchar(10) | NO |  |
| Descr | nvarchar(255) | YES |  |
| ActiveYN | bit | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoCustLevel

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| CustLevel | nvarchar(10) | NO |  |
| Descr | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoHistDetailDSD

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| Uom | nvarchar(5) | YES |  |
| Status | tinyint(3) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtyShip | decimal(28,10) | YES |  |
| QtyPick | decimal(28,10) | YES |  |
| UnitPriceSell | decimal(28,10) | YES |  |
| UnitPriceSellFgn | decimal(28,10) | YES |  |
| TaxAmt | decimal(28,10) | YES |  |
| TaxAmtFgn | decimal(28,10) | YES |  |
| PackageType | nvarchar(15) | YES |  |
| QtySeqNum | int(10) | YES |  |
| DSDId | bigint(19) | YES |  |
| PickNotes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoHistDetailExtDSD

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtyShip | decimal(28,10) | YES |  |
| QtyAdj | decimal(28,10) | YES |  |
| SOTransId | nvarchar(8) | YES |  |
| Customer | nvarchar(255) | YES |  |
| Addr1 | nvarchar(30) | YES |  |
| Addr2 | nvarchar(30) | YES |  |
| City | nvarchar(30) | YES |  |
| Region | nvarchar(10) | YES |  |
| PostalCode | nvarchar(10) | YES |  |
| Country | nvarchar(6) | YES |  |
| LineType | smallint(5) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoHistDetailShipping

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| QtyShipped | decimal(28,10) | NO | Quantity shipped in units |
| PackageType | nvarchar(255) | YES |  |
| ShipMethod | nvarchar(6) | YES |  |
| TrackingNumber | nvarchar(255) | YES |  |
| VoidIndicator | bit | YES |  |
| EntryDate | datetime | NO |  |
| ShipDate | datetime | YES | Date order was shipped |
| NumberOfPackages | int(10) | YES |  |
| ActualWeight | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoHistHeaderDSD

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| RouteId | nvarchar(16) | YES |  |
| EstShipDate | datetime | YES |  |
| ActShipDate | datetime | YES |  |
| TransDate | datetime | YES |  |
| BatchIdTransIn | nvarchar(6) | YES |  |
| TruckId | nvarchar(35) | YES |  |
| DSDTransNo | nvarchar(16) | YES |  |
| DSDRouteId | nvarchar(16) | YES |  |
| DSDTruckId | nvarchar(35) | YES |  |
| UID | nvarchar(20) | YES |  |
| PostDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoHistOrderLinkDSD

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| SOTransID | nvarchar(8) | NO |  |
| SOEntryNum | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| QtyOrder | decimal(28,10) | YES |  |
| SoldToId | nvarchar(10) | YES |  |
| ReqShipDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoHistReturnedItem

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| PostRun | nvarchar(14) | NO |  |
| PostDate | datetime | YES |  |
| GlPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| Status | tinyint(3) | NO |  |
| ResCode | nvarchar(10) | YES |  |
| ResCodeDescr | nvarchar(35) | YES |  |
| RMANumber | nvarchar(15) | YES |  |
| CustId | nvarchar(10) | YES |  |
| TransId | nvarchar(8) | YES |  |
| EntryNum | int(10) | YES |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| ItemDescr | nvarchar(35) | YES |  |
| LocId | nvarchar(10) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocAId | nvarchar(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| ExtLocBId | nvarchar(10) | YES |  |
| EntryDate | datetime | YES |  |
| TransDate | datetime | YES |  |
| Units | nvarchar(5) | YES |  |
| QtyReturn | decimal(28,10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| UnitCost | decimal(28,10) | NO |  |
| CostExt | decimal(28,10) | NO |  |
| UnitPrice | decimal(28,10) | NO | Price per unit |
| PriceExt | decimal(28,10) | NO |  |
| GLAcctCOGS | nvarchar(255) | YES |  |
| GLAcctInv | nvarchar(255) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ReturnID | int(10) | NO |  |
| QtyStatus | smallint(5) | YES |  |

### tblSoItemLocPrice

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| CustLevel | nvarchar(10) | NO |  |
| Descr | nvarchar(35) | YES |  |
| PriceAdjBase | tinyint(3) | YES |  |
| PriceAdjType | tinyint(3) | YES |  |
| PriceAdjAmt | decimal(28,10) | YES |  |
| PriceAdjPromoYn | bit | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ID | bigint(19) | NO |  |

### tblSoItemLocPriceDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| HeaderID | bigint(19) | NO |  |
| Uom | nvarchar(5) | NO |  |
| BrkId | nvarchar(10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoPendingOrder

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| CustId | nvarchar(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| Description | nvarchar(255) | YES | Item or line description |
| LocId | nvarchar(10) | YES |  |
| Quantity | decimal(28,10) | NO |  |
| Uom | nvarchar(5) | YES |  |
| UnitPrice | decimal(28,10) | NO | Price per unit |
| AddnlDescr | nvarchar(-1) | YES |  |
| UserName | nvarchar(25) | NO |  |
| EntryDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoPriceContractCustomer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| HeaderId | bigint(19) | NO |  |
| CustId | nvarchar(10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoPriceContractDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | bigint(19) | NO |  |
| HeaderId | bigint(19) | NO |  |
| BreakAmount | decimal(28,10) | NO |  |
| BreakUOM | nvarchar(5) | YES |  |
| AdjustmentBase | tinyint(3) | NO |  |
| AdjustmentType | tinyint(3) | NO |  |
| AdjustmentAmount | decimal(28,10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoPriceContractHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | bigint(19) | NO |  |
| ContractPriceId | nvarchar(10) | NO |  |
| Description | nvarchar(35) | YES | Item or line description |
| PriceBreakType | smallint(5) | NO |  |
| StartDate | datetime | YES |  |
| EndDate | datetime | YES |  |
| CustomerFilter | nvarchar(-1) | YES |  |
| ItemFilter | nvarchar(-1) | YES |  |
| PerItemPricingYN | bit | YES |  |
| CustomerFilterSql | nvarchar(-1) | YES |  |
| ItemFilterSql | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoPriceContractItem

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| HeaderId | bigint(19) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoPricePromo

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PromoId | nvarchar(10) | NO |  |
| Descr | nvarchar(35) | YES |  |
| PriceIdFrom | nvarchar(10) | YES |  |
| PriceIdThru | nvarchar(10) | YES |  |
| CustLevelFrom | nvarchar(10) | YES |  |
| CustLevelThru | nvarchar(10) | YES |  |
| ProductLineFrom | nvarchar(12) | YES |  |
| ProductLineThru | nvarchar(12) | YES |  |
| ItemIdFrom | nvarchar(24) | YES |  |
| ItemIdThru | nvarchar(24) | YES |  |
| UomFrom | nvarchar(5) | YES |  |
| UomThru | nvarchar(5) | YES |  |
| LocIdFrom | nvarchar(10) | YES |  |
| LocIdThru | nvarchar(10) | YES |  |
| UsrFld1From | nvarchar(12) | YES |  |
| UsrFld1Thru | nvarchar(12) | YES |  |
| UsrFld2From | nvarchar(12) | YES |  |
| UsrFld2Thru | nvarchar(12) | YES |  |
| PriceAdjBase | tinyint(3) | NO |  |
| PriceAdjType | tinyint(3) | NO |  |
| PriceAdjAmt | decimal(28,10) | YES |  |
| DateStart | datetime | YES |  |
| DateEnd | datetime | YES |  |
| WebOnlyYn | bit | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoPriceStructDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PriceId | nvarchar(10) | NO |  |
| CustLevel | nvarchar(10) | NO |  |
| Descr | nvarchar(35) | YES |  |
| PriceAdjBase | tinyint(3) | YES |  |
| PriceAdjType | tinyint(3) | YES |  |
| PriceAdjAmt | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoPriceStructHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PriceId | nvarchar(10) | NO |  |
| Descr | nvarchar(35) | YES |  |
| DfltAdjBase | tinyint(3) | YES |  |
| DfltAdjType | tinyint(3) | YES |  |
| DfltAdjAmt | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoPromoItem

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PromoID | nvarchar(10) | NO |  |
| Description | nvarchar(35) | YES | Item or line description |
| StartDate | datetime | YES |  |
| EndDate | datetime | YES |  |
| SoldItemId | nvarchar(24) | NO |  |
| SoldQty | decimal(28,10) | YES |  |
| SoldUOM | nvarchar(5) | NO |  |
| PromoItemId | nvarchar(24) | NO |  |
| PromoQty | decimal(28,10) | YES |  |
| PromoUOM | nvarchar(5) | NO |  |
| GLAccount | nvarchar(255) | NO |  |
| CustomerFilter | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoReasonCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ResCode | nvarchar(10) | NO |  |
| Descr | nvarchar(35) | YES |  |
| ActiveYN | bit | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoRebateDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| RebateID | nvarchar(10) | NO |  |
| RebateQuantity | decimal(28,10) | NO |  |
| RebateUOM | nvarchar(5) | YES |  |
| BaseAmount | smallint(5) | NO |  |
| AmountType | smallint(5) | NO |  |
| RebateAmount | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoRebateHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| RebateID | nvarchar(10) | NO |  |
| Description | nvarchar(35) | NO | Item or line description |
| RebateType | smallint(5) | NO |  |
| StartDate | datetime | YES |  |
| EndDate | datetime | YES |  |
| CustomerFilter | nvarchar(-1) | YES |  |
| ItemFilter | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoRebateTrans

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| RebateID | nvarchar(10) | NO |  |
| InvcDate | datetime | NO |  |
| TransId | nvarchar(8) | NO |  |
| CustId | nvarchar(10) | NO |  |
| ShipToId | nvarchar(10) | YES |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| Quantity | decimal(28,10) | NO |  |
| RebateAmount | decimal(28,10) | NO |  |
| ExpDate | datetime | YES |  |
| Status | tinyint(3) | YES |  |
| PaymentNum | nvarchar(8) | YES |  |
| RebateAmtFgn | decimal(28,10) | YES |  |
| CurrencyID | nvarchar(6) | YES |  |
| ExchRate | decimal(28,10) | YES |  |

### tblSoReturnedItem

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| Status | tinyint(3) | YES |  |
| ResCode | nvarchar(10) | YES |  |
| RMANumber | nvarchar(15) | YES |  |
| CustID | nvarchar(10) | YES |  |
| TransId | nvarchar(8) | YES |  |
| EntryNum | int(10) | YES |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocAID | nvarchar(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| ExtLocBID | nvarchar(10) | YES |  |
| EntryDate | datetime | YES |  |
| TransDate | datetime | YES |  |
| Units | nvarchar(5) | YES |  |
| QtyReturn | decimal(28,10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| UnitCost | decimal(28,10) | YES |  |
| CostExt | decimal(28,10) | YES |  |
| UnitPrice | decimal(28,10) | YES | Price per unit |
| PriceExt | decimal(28,10) | YES |  |
| QtySeqNum | int(10) | NO |  |
| QtySeqNumExt | int(10) | NO |  |
| HistSeqNum | int(10) | NO |  |
| HistSeqNumSer | int(10) | NO |  |
| GLAcctCOGS | nvarchar(255) | YES |  |
| GLAcctInv | nvarchar(255) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QtyStatus | smallint(5) | YES |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |
| HistorySerID | bigint(19) | YES |  |

### tblSoSaleBlanket

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| BlanketRef | int(10) | NO |  |
| BatchId | nvarchar(6) | NO |  |
| BlanketId | nvarchar(8) | NO |  |
| BlanketType | smallint(5) | NO |  |
| BlanketStatus | smallint(5) | NO |  |
| ExpireDate | datetime | YES |  |
| CloseDate | datetime | YES |  |
| ContractDate | datetime | YES |  |
| ContractAmount | decimal(28,10) | NO |  |
| Freight | decimal(28,10) | NO |  |
| Misc | decimal(28,10) | NO |  |
| Subtotal | decimal(28,10) | NO |  |
| LocId | nvarchar(10) | YES |  |
| SoldToId | nvarchar(10) | YES |  |
| CustId | nvarchar(10) | YES |  |
| CurrencyId | nvarchar(6) | YES |  |
| CustLevel | nvarchar(10) | YES |  |
| TermsCode | nvarchar(6) | YES |  |
| DistCode | nvarchar(6) | YES |  |
| TaxableYN | bit | NO |  |
| TaxOnFreight | bit | NO |  |
| TaxClassFreight | tinyint(3) | NO |  |
| TaxClassMisc | tinyint(3) | NO |  |
| TaxGrpId | nvarchar(10) | YES |  |
| PODate | datetime | YES |  |
| CustPONum | nvarchar(25) | YES |  |
| ShipToId | nvarchar(10) | YES |  |
| ShipToName | nvarchar(30) | YES |  |
| ShipToAddr1 | nvarchar(30) | YES |  |
| ShipToAddr2 | nvarchar(60) | YES |  |
| ShipToCity | nvarchar(30) | YES | Shipping destination city |
| ShipToRegion | nvarchar(10) | YES |  |
| ShipToCountry | nvarchar(6) | YES |  |
| ShipToPostalCode | nvarchar(10) | YES |  |
| ShipToPhone | nvarchar(24) | YES |  |
| ShipVia | nvarchar(50) | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep1Pct | decimal(28,10) | NO |  |
| Rep1CommRate | decimal(28,10) | NO |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep2Pct | decimal(28,10) | NO |  |
| Rep2CommRate | decimal(28,10) | NO |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ShipToAttn | nvarchar(30) | YES |  |
| ShipMethod | nvarchar(6) | YES |  |
| TaxGrpID2 | nvarchar(10) | YES |  |
| FreightTermID | bigint(19) | YES |  |
| FreightAccountNumber | nvarchar(255) | YES |  |
| DeliverySurcharge | bit | NO |  |
| ResidentialYN | bit | NO |  |
| GlobalLocationNumber | nvarchar(13) | YES |  |

### tblSoSaleBlanketActivity

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| BlanketRef | int(10) | NO |  |
| BlanketDtlRef | int(10) | YES |  |
| EntryDate | datetime | NO |  |
| TransDate | datetime | NO |  |
| PostRun | nvarchar(14) | YES |  |
| TransId | nvarchar(8) | NO |  |
| TransType | smallint(5) | NO |  |
| RecType | smallint(5) | NO |  |
| Qty | decimal(28,10) | NO |  |
| PriceExt | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoSaleBlanketDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| BlanketRef | int(10) | NO |  |
| BlanketDtlRef | int(10) | NO |  |
| LineSeq | int(10) | NO |  |
| LocId | nvarchar(10) | YES |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| Descr | nvarchar(255) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| AddnlDescr | nvarchar(-1) | YES |  |
| CatId | nvarchar(2) | YES |  |
| TaxClass | tinyint(3) | NO |  |
| AcctCode | nvarchar(2) | YES |  |
| GLAcctSales | nvarchar(255) | YES |  |
| GLAcctCOGS | nvarchar(255) | YES |  |
| GLAcctInv | nvarchar(255) | YES |  |
| PriceId | nvarchar(10) | YES |  |
| PromoId | nvarchar(10) | YES |  |
| QtyOrdered | decimal(28,10) | NO | Quantity ordered by customer |
| QtyReleased | decimal(28,10) | NO |  |
| Units | nvarchar(5) | YES |  |
| UnitPrice | decimal(28,10) | NO | Price per unit |
| PriceExt | decimal(28,10) | NO |  |
| UnitCost | decimal(28,10) | NO |  |
| CostExt | decimal(28,10) | NO |  |
| GrpId | int(10) | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep1Pct | decimal(28,10) | YES |  |
| Rep1CommRate | decimal(28,10) | YES |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep2Pct | decimal(28,10) | YES |  |
| Rep2CommRate | decimal(28,10) | YES |  |
| UnitCommBasis | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CustomerPartNumber | nvarchar(255) | YES |  |

### tblSoSaleBlanketDetailSch

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| BlanketDtlRef | int(10) | NO |  |
| BlanketDtlSchRef | int(10) | NO |  |
| ReleaseDate | datetime | YES |  |
| QtyOrdered | decimal(28,10) | NO | Quantity ordered by customer |
| Status | tinyint(3) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoTransAdjustmentDSD

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| LoadId | nvarchar(8) | NO |  |
| Source | nvarchar(30) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| ItemIdEdit | nvarchar(24) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| LotNumEdit | nvarchar(16) | YES |  |
| LocId | nvarchar(10) | YES |  |
| SOTransID | nvarchar(8) | YES |  |
| SOEntryNum | int(10) | YES |  |
| TruckId | nvarchar(35) | YES |  |
| QtyShip | decimal(28,10) | YES |  |
| QtyShipEdit | decimal(28,10) | YES |  |
| Uom | nvarchar(5) | YES |  |
| UomEdit | nvarchar(5) | YES |  |
| Issue | nvarchar(-1) | YES |  |
| Status | smallint(5) | YES |  |
| Customer | nvarchar(255) | YES |  |
| CustomerEdit | nvarchar(10) | YES |  |
| Address | nvarchar(30) | YES |  |
| AddressEdit | nvarchar(30) | YES |  |
| City | nvarchar(30) | YES |  |
| CityEdit | nvarchar(30) | YES |  |
| Region | nvarchar(10) | YES |  |
| RegionEdit | nvarchar(10) | YES |  |
| PostalCode | nvarchar(10) | YES |  |
| PostalCodeEdit | nvarchar(10) | YES |  |
| ProviderTransId | nvarchar(255) | YES |  |
| ProviderOrderNum | nvarchar(255) | YES |  |
| Country | nvarchar(6) | YES |  |
| CountryEdit | nvarchar(6) | YES |  |
| Address2 | nvarchar(60) | YES |  |
| Address2Edit | nvarchar(60) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoTransDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransID | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| ItemJob | tinyint(3) | YES |  |
| LocId | nvarchar(10) | YES |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| JobId | nvarchar(10) | YES |  |
| PhaseId | nvarchar(10) | YES |  |
| JobCompleteYN | bit | YES |  |
| ItemType | tinyint(3) | YES |  |
| Descr | nvarchar(255) | YES |  |
| AddnlDescr | nvarchar(-1) | YES |  |
| CatId | nvarchar(2) | YES |  |
| TaxClass | tinyint(3) | NO |  |
| AcctCode | nvarchar(2) | YES |  |
| GLAcctSales | nvarchar(255) | YES |  |
| GLAcctCOGS | nvarchar(255) | YES |  |
| GLAcctInv | nvarchar(255) | YES |  |
| QtyOrdSell | decimal(28,10) | YES |  |
| UnitsSell | nvarchar(5) | YES |  |
| UnitsBase | nvarchar(5) | YES |  |
| QtyShipSell | decimal(28,10) | YES |  |
| QtyShipBase | decimal(28,10) | YES |  |
| QtyBackordSell | decimal(28,10) | YES |  |
| PriceID | nvarchar(10) | YES |  |
| UnitPriceSell | decimal(28,10) | YES |  |
| UnitPriceSellFgn | decimal(28,10) | YES |  |
| UnitCostSell | decimal(28,10) | YES |  |
| UnitCostSellFgn | decimal(28,10) | YES |  |
| PriceExt | decimal(28,10) | YES |  |
| PriceExtFgn | decimal(28,10) | YES |  |
| CostExtFgn | decimal(28,10) | YES |  |
| CostExt | decimal(28,10) | YES |  |
| PromoID | nvarchar(10) | YES |  |
| ReqShipDate | datetime | YES |  |
| ActShipDate | datetime | YES |  |
| EffectiveRate | decimal(28,10) | YES |  |
| OrigOrderQty | decimal(28,10) | YES |  |
| BinNum | nvarchar(10) | YES |  |
| ConversionFactor | decimal(28,10) | YES |  |
| LottedYN | bit | YES |  |
| InItemYN | bit | YES |  |
| HistSeqNum | int(10) | YES |  |
| GrpId | int(10) | YES |  |
| Kit | bit | YES |  |
| KitQty | decimal(28,10) | YES |  |
| KitQtyBackOrdered | decimal(28,10) | YES |  |
| OriCompQty | decimal(28,10) | YES |  |
| QtySeqNum_Cmtd | int(10) | YES |  |
| QtySeqNum | int(10) | YES |  |
| LineSeq | int(10) | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep1Pct | decimal(28,10) | YES |  |
| Rep1CommRate | decimal(28,10) | YES |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep2Pct | decimal(28,10) | YES |  |
| Rep2CommRate | decimal(28,10) | YES |  |
| UnitCommBasis | decimal(28,10) | YES |  |
| UnitCommBasisFgn | decimal(28,10) | YES |  |
| PriceAdjType | tinyint(3) | YES |  |
| PriceAdjPct | decimal(28,10) | YES |  |
| PriceAdjAmt | decimal(28,10) | YES |  |
| PriceAdjAmtFgn | decimal(28,10) | YES |  |
| Status | tinyint(3) | YES |  |
| TotQtyOrdSell | decimal(28,10) | YES |  |
| TotQtyShipSell | decimal(28,10) | YES |  |
| ResCode | nvarchar(10) | YES |  |
| UnitPriceSellBasis | decimal(28,10) | YES |  |
| UnitPriceSellBasisFgn | decimal(28,10) | YES |  |
| BlanketDtlRef | int(10) | YES |  |
| BOLNum | nvarchar(17) | YES |  |
| LinkSeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| TotCostShipSell | decimal(28,10) | NO |  |
| CustomerPartNumber | nvarchar(255) | YES |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |
| QuantityCmtdID | bigint(19) | YES |  |

### tblSoTransDetailAdj

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| AdjDescription | nvarchar(35) | YES |  |
| AdjType | tinyint(3) | NO |  |
| AmountType | tinyint(3) | YES |  |
| AdjPercent | decimal(28,10) | YES |  |
| AdjAmount | decimal(28,10) | YES |  |
| AdjAmountFgn | decimal(28,10) | YES |  |
| GLAccount | nvarchar(255) | YES |  |
| PrintYN | bit | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoTransDetailDSD

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| Uom | nvarchar(5) | YES |  |
| Status | tinyint(3) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtyShip | decimal(28,10) | YES |  |
| QtyPick | decimal(28,10) | YES |  |
| UnitPriceSell | decimal(28,10) | YES |  |
| UnitPriceSellFgn | decimal(28,10) | YES |  |
| TaxAmt | decimal(28,10) | YES |  |
| TaxAmtFgn | decimal(28,10) | YES |  |
| PackageType | nvarchar(15) | YES |  |
| QtySeqNum | int(10) | YES |  |
| DSDId | bigint(19) | YES |  |
| PickNotes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoTransDetailExt

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| QtyOrder | decimal(28,10) | NO |  |
| QtyFilled | decimal(28,10) | NO |  |
| CostUnit | decimal(28,10) | NO |  |
| CostUnitFgn | decimal(28,10) | NO |  |
| HistSeqNum | int(10) | YES |  |
| QtySeqNum_Cmtd | int(10) | YES |  |
| QtySeqNum | int(10) | YES |  |
| QtySeqNum_Ext | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QtyStatus | smallint(5) | YES |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |
| QuantityCmtdID | bigint(19) | YES |  |

### tblSoTransDetailShipping

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| ExtSeqNum | int(10) | YES |  |
| SerSeqNum | int(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| QtyShipped | decimal(28,10) | NO | Quantity shipped in units |
| PackageType | nvarchar(255) | YES |  |
| ShipMethod | nvarchar(6) | YES |  |
| TrackingNumber | nvarchar(255) | YES |  |
| VoidIndicator | bit | YES |  |
| EntryDate | datetime | NO |  |
| ShipDate | datetime | YES | Date order was shipped |
| NumberOfPackages | int(10) | YES |  |
| ActualWeight | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoTransEstPickQtyDSD

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| TransDate | datetime | YES |  |
| LotNum | nvarchar(16) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtySeqNumExt | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoTransHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| TransType | smallint(5) | YES |  |
| VoidYn | bit | NO |  |
| Layaway | bit | YES |  |
| BatchId | nvarchar(6) | NO |  |
| LocId | nvarchar(10) | YES |  |
| SoldToId | nvarchar(10) | YES |  |
| CustId | nvarchar(10) | YES |  |
| CustLevel | nvarchar(10) | YES |  |
| ShipToID | nvarchar(10) | YES |  |
| ShipToName | nvarchar(30) | YES |  |
| ShipToAddr1 | nvarchar(50) | YES |  |
| ShipToAddr2 | nvarchar(60) | YES |  |
| ShipToCity | nvarchar(30) | YES | Shipping destination city |
| ShipToRegion | nvarchar(10) | YES |  |
| ShipToCountry | nvarchar(6) | YES |  |
| ShipToPostalCode | nvarchar(10) | YES |  |
| ShipToPhone | nvarchar(24) | YES |  |
| ShipVia | nvarchar(50) | YES |  |
| TermsCode | nvarchar(6) | YES |  |
| DistCode | nvarchar(6) | YES |  |
| InvcNum | nvarchar(15) | YES |  |
| OrgInvcNum | nvarchar(15) | YES |  |
| OrgInvoiceID | int(10) | YES |  |
| InvcDate | datetime | YES |  |
| TransDate | datetime | YES |  |
| PODate | datetime | YES |  |
| CustPONum | nvarchar(25) | YES |  |
| ShipNum | nvarchar(30) | YES |  |
| ReqShipDate | datetime | YES |  |
| ActShipDate | datetime | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep1Pct | decimal(28,10) | YES |  |
| Rep1CommRate | decimal(28,10) | YES |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep2Pct | decimal(28,10) | YES |  |
| Rep2CommRate | decimal(28,10) | YES |  |
| TaxableYN | bit | YES |  |
| TaxOnFreight | bit | YES |  |
| TaxClassFreight | tinyint(3) | YES |  |
| TaxClassMisc | tinyint(3) | YES |  |
| TaxGrpID | nvarchar(10) | YES |  |
| TaxableSales | decimal(28,10) | YES |  |
| NonTaxableSales | decimal(28,10) | YES |  |
| SalesTax | decimal(28,10) | YES |  |
| Freight | decimal(28,10) | YES |  |
| Misc | decimal(28,10) | YES |  |
| TotCost | decimal(28,10) | YES |  |
| CurrencyID | nvarchar(6) | YES |  |
| ExchRate | decimal(28,10) | YES |  |
| PickNum | nvarchar(15) | YES |  |
| PrintAcknowStatus | tinyint(3) | NO |  |
| PrintPackStatus | tinyint(3) | NO |  |
| PackNum | nvarchar(15) | YES |  |
| PostDate | datetime | YES |  |
| GLPeriod | smallint(5) | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| PrintInvcStatus | tinyint(3) | YES |  |
| PrintPickStatus | tinyint(3) | YES |  |
| NetDueDate | datetime | YES |  |
| DiscDueDate | datetime | YES |  |
| DiscAmt | decimal(28,10) | YES |  |
| DiscAmtFgn | decimal(28,10) | NO |  |
| TaxAmtAdj | decimal(28,10) | YES |  |
| TaxAdj | tinyint(3) | YES |  |
| TaxLocAdj | nvarchar(10) | YES |  |
| TaxClassAdj | tinyint(3) | YES |  |
| TaxableSalesFgn | decimal(28,10) | YES |  |
| NonTaxableSalesFgn | decimal(28,10) | YES |  |
| SalesTaxFgn | decimal(28,10) | YES |  |
| FreightFgn | decimal(28,10) | YES |  |
| MiscFgn | decimal(28,10) | YES |  |
| TotCostFgn | decimal(28,10) | YES |  |
| TaxAmtAdjFgn | decimal(28,10) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| BlanketRef | int(10) | YES |  |
| SourceId | uniqueidentifier | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ShipToAttn | nvarchar(30) | YES |  |
| ShipMethod | nvarchar(6) | YES |  |
| OrderState | tinyint(3) | NO |  |
| TaxGrpID2 | nvarchar(10) | YES |  |
| FreightTermID | bigint(19) | YES |  |
| FreightAccountNumber | nvarchar(255) | YES |  |
| DeliverySurcharge | bit | NO |  |
| ResidentialYN | bit | NO |  |
| GlobalLocationNumber | nvarchar(13) | YES |  |
| TotalCharges | decimal(28,10) | NO |  |
| ActualWeight | decimal(28,10) | NO |  |
| ShipToFax | nvarchar(15) | YES |  |
| ShipToEmail | nvarchar(255) | YES |  |
| NumberOfPackage | int(10) | YES |  |
| ReqDeliveryDate | datetime | YES |  |
| GeneralDelivery | bit | NO |  |
| Hold | bit | NO |  |
| LatitudeCoordinates | decimal(28,10) | YES |  |
| LongitudeCoordinates | decimal(28,10) | YES |  |
| ValidAddress | bit | NO |  |

### tblSoTransHeaderDSD

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| RouteId | nvarchar(16) | YES |  |
| EstShipDate | datetime | YES |  |
| ActShipDate | datetime | YES |  |
| TransDate | datetime | YES |  |
| BatchIdTransIn | nvarchar(6) | YES |  |
| TruckId | nvarchar(35) | YES |  |
| DSDTransNo | nvarchar(16) | YES |  |
| DSDRouteId | nvarchar(16) | YES |  |
| DSDTruckId | nvarchar(35) | YES |  |
| UID | nvarchar(20) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoTransOrderLinkDSD

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SOTransID | nvarchar(8) | NO |  |
| SOEntryNum | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| QtyOrder | decimal(28,10) | YES |  |
| SoldToId | nvarchar(10) | YES |  |
| ReqShipDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoTransPmt

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PmtNum | int(10) | NO |  |
| PmtDate | datetime | YES |  |
| TransId | nvarchar(8) | NO |  |
| DepositId | nvarchar(6) | NO |  |
| LinkId | int(10) | NO |  |
| PmtMethodId | nvarchar(10) | NO |  |
| CcNum | nvarchar(255) | YES |  |
| CcHolder | nvarchar(30) | YES |  |
| CcExpire | datetime | YES |  |
| CcAuth | nvarchar(255) | YES |  |
| CheckNum | nvarchar(10) | YES |  |
| Note | nvarchar(25) | YES |  |
| PmtAmt | decimal(28,10) | YES |  |
| PmtAmtFgn | decimal(28,10) | YES |  |
| CurrencyId | nvarchar(6) | NO |  |
| ExchRate | decimal(28,10) | YES |  |
| CalcGainLoss | decimal(28,10) | YES |  |
| PostedYn | bit | YES |  |
| CcSecCode | nvarchar(6) | YES |  |
| BankName | nvarchar(30) | YES |  |
| BankRoutingCode | nvarchar(9) | YES |  |
| BankAcctNum | nvarchar(255) | YES |  |
| GlPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| GlAcctReceivables | nvarchar(255) | YES |  |
| GlAcctGainLoss | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ExtPmtActivityID | bigint(19) | YES |  |

### tblSoTransSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | NO |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| CostUnit | decimal(28,10) | NO |  |
| CostUnitFgn | decimal(28,10) | NO |  |
| CostUnitACV | decimal(28,10) | NO |  |
| PriceUnit | decimal(28,10) | NO |  |
| PriceUnitFgn | decimal(28,10) | NO |  |
| HistSeqNum | int(10) | NO |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNum | int(10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QtyStatus | smallint(5) | YES |  |
| HistorySerID | bigint(19) | YES |  |

### tblSoTransShipDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ShipID | bigint(19) | NO |  |
| EntryNum | int(10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoTransShipHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ShipID | bigint(19) | NO |  |
| ShipEntryNum | int(10) | NO |  |
| ShipNum | nvarchar(30) | YES |  |
| ShipDate | datetime | YES | Date order was shipped |
| TransId | nvarchar(8) | NO |  |
| UID | nvarchar(20) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoTransShipQtyDSD

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| ShipDate | datetime | YES | Date order was shipped |
| LotNum | nvarchar(16) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| QtyShip | decimal(28,10) | YES |  |
| CustId | nvarchar(10) | YES |  |
| Source | tinyint(3) | YES |  |
| TruckId | nvarchar(35) | YES |  |
| RouteId | nvarchar(16) | YES |  |
| ProviderTransId | nvarchar(255) | YES |  |
| ProviderOrderNum | nvarchar(255) | YES |  |
| Uom | nvarchar(5) | YES |  |
| ContactId | nvarchar(255) | YES |  |
| Address | nvarchar(30) | YES |  |
| City | nvarchar(30) | YES |  |
| Region | nvarchar(10) | YES |  |
| PostalCode | nvarchar(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| Address2 | nvarchar(60) | YES |  |
| Country | nvarchar(6) | YES |  |

### tblSoTransTax

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| TaxLocID | nvarchar(10) | NO |  |
| TaxClass | tinyint(3) | NO |  |
| Level | tinyint(3) | YES |  |
| TaxAmt | decimal(28,10) | YES |  |
| TaxAmtFgn | decimal(28,10) | YES |  |
| Taxable | decimal(28,10) | YES |  |
| TaxableFgn | decimal(28,10) | YES |  |
| NonTaxable | decimal(28,10) | YES |  |
| NonTaxableFgn | decimal(28,10) | YES |  |
| LiabilityAcct | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| TaxGroupType | tinyint(3) | NO |  |
| ExpenseAccount | nvarchar(255) | YES |  |

## TRA Database

### tblApCheckPosPay

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| BankID | nvarchar(10) | NO |  |
| CheckNumber | nvarchar(10) | NO |  |
| AccountNumber | nvarchar(255) | YES |  |
| ActionType | tinyint(3) | NO |  |
| TransactionType | tinyint(3) | NO |  |
| CheckAmount | decimal(28,10) | NO |  |
| CheckDate | datetime | YES |  |
| PayeeName | nvarchar(30) | YES |  |
| PayeeAddress1 | nvarchar(30) | YES |  |
| PayeeAddress2 | nvarchar(60) | YES |  |
| PayeeCity | nvarchar(30) | YES |  |
| PayeeRegion | nvarchar(10) | YES |  |
| PayeePostalCode | nvarchar(10) | YES |  |
| BatchID | nvarchar(6) | YES |  |
| PostRun | nvarchar(14) | YES |  |
| TransmitDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApDistCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| DistCode | nvarchar(6) | NO |  |
| Desc | nvarchar(25) | YES |  |
| PayablesGLAcct | nvarchar(255) | YES |  |
| SalesTaxGLAcct | nvarchar(255) | YES |  |
| FreightGLAcct | nvarchar(255) | YES |  |
| MiscGLAcct | nvarchar(255) | YES |  |
| AccrualGLAcct | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| DepositGLAcct | nvarchar(255) | YES |  |

### tblApDivCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| DivisionID | nvarchar(6) | NO |  |
| Desc | nvarchar(25) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApHistAlloc

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| InvoiceNum | nvarchar(15) | NO |  |
| EntryNum | int(10) | NO |  |
| Counter | int(10) | NO |  |
| TransAllocId | nvarchar(10) | NO |  |
| AcctId | nvarchar(255) | YES |  |
| Amount | decimal(28,10) | YES |  |
| AmountFgn | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApHistDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransID | nvarchar(8) | NO |  |
| InvoiceNum | nvarchar(15) | NO |  |
| EntryNum | int(10) | NO |  |
| LineSeq | int(10) | YES |  |
| PartId | nvarchar(24) | YES |  |
| PartType | tinyint(3) | YES |  |
| WhseId | nvarchar(10) | YES |  |
| Desc | nvarchar(255) | YES |  |
| Qty | decimal(28,10) | YES |  |
| QtyBase | decimal(28,10) | YES |  |
| Units | nvarchar(5) | YES |  |
| UnitsBase | nvarchar(5) | YES |  |
| UnitCost | decimal(28,10) | YES |  |
| UnitCostFgn | decimal(28,10) | YES |  |
| ExtCost | decimal(28,10) | YES |  |
| ExtCostFgn | decimal(28,10) | YES |  |
| GLDesc | nvarchar(30) | YES |  |
| AddnlDesc | nvarchar(-1) | YES |  |
| HistSeqNum | int(10) | YES |  |
| TaxClass | tinyint(3) | YES |  |
| BinNum | nvarchar(10) | YES |  |
| ConversionFactor | decimal(28,10) | YES |  |
| LottedYN | bit | YES |  |
| InItemYN | bit | YES |  |
| GLAcct | nvarchar(255) | YES |  |
| GLAcctWIP | nvarchar(255) | YES |  |
| GLAcctSales | nvarchar(255) | YES |  |
| TransHistId | nvarchar(10) | YES |  |
| CustomerID | nvarchar(10) | YES |  |
| JobId | nvarchar(10) | YES |  |
| ProjName | nvarchar(30) | YES |  |
| PhaseId | nvarchar(10) | YES |  |
| PhaseName | nvarchar(30) | YES |  |
| TaskId | nvarchar(10) | YES |  |
| TaskName | nvarchar(30) | YES |  |
| UnitInc | decimal(28,10) | YES |  |
| ExtInc | decimal(28,10) | YES |  |
| ProjItemYn | bit | YES |  |
| CostType | nvarchar(6) | YES |  |
| CF | xml(-1) | YES |  |
| VendorPartNumber | nvarchar(255) | YES |  |
| ExtLocAID | nvarchar(10) | YES |  |
| ExtLocBID | nvarchar(10) | YES |  |
| QtySeqNum_Ext | int(10) | YES |  |
| QtyStatus | int(10) | YES |  |
| QuantityID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblApHistHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| InvoiceNum | nvarchar(15) | NO |  |
| BatchId | nvarchar(6) | YES |  |
| WhseId | nvarchar(10) | YES |  |
| VendorId | nvarchar(10) | YES | Vendor identifier (FK to vendor table) |
| InvoiceDate | datetime | YES | Date invoice was created |
| TransType | smallint(5) | YES |  |
| PONum | nvarchar(25) | YES |  |
| DistCode | nvarchar(6) | YES |  |
| TermsCode | nvarchar(6) | YES |  |
| DueDate1 | datetime | YES |  |
| DueDate2 | datetime | YES |  |
| DueDate3 | datetime | YES |  |
| PmtAmt1 | decimal(28,10) | YES |  |
| PmtAmt2 | decimal(28,10) | YES |  |
| PmtAmt3 | decimal(28,10) | YES |  |
| Subtotal | decimal(28,10) | YES |  |
| SalesTax | decimal(28,10) | YES |  |
| Freight | decimal(28,10) | YES |  |
| Misc | decimal(28,10) | YES |  |
| CashDisc | decimal(28,10) | YES |  |
| PrepaidAmt | decimal(28,10) | YES |  |
| CurrencyId | nvarchar(6) | YES |  |
| ExchRate | decimal(28,10) | YES |  |
| PmtCurrencyId | nvarchar(6) | YES |  |
| PmtExchRate | decimal(28,10) | NO |  |
| PmtAmt1Fgn | decimal(28,10) | YES |  |
| PmtAmt2Fgn | decimal(28,10) | YES |  |
| PmtAmt3Fgn | decimal(28,10) | YES |  |
| SubtotalFgn | decimal(28,10) | YES |  |
| SalesTaxFgn | decimal(28,10) | YES |  |
| FreightFgn | decimal(28,10) | YES |  |
| MiscFgn | decimal(28,10) | YES |  |
| CashDiscFgn | decimal(28,10) | YES |  |
| PrepaidAmtFgn | decimal(28,10) | YES |  |
| CheckNum | nvarchar(50) | YES |  |
| CheckDate | datetime | YES |  |
| PostDate | datetime | YES |  |
| GLPeriod | smallint(5) | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| Ten99InvoiceYN | bit | YES |  |
| Status | tinyint(3) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| TaxGrpID | nvarchar(10) | YES |  |
| TaxableYn | bit | YES |  |
| Taxable | decimal(28,10) | YES |  |
| NonTaxable | decimal(28,10) | YES |  |
| TaxableFgn | decimal(28,10) | YES |  |
| NonTaxableFgn | decimal(28,10) | YES |  |
| TaxClassFreight | tinyint(3) | YES |  |
| TaxClassMisc | tinyint(3) | YES |  |
| TaxLocID1 | nvarchar(10) | YES |  |
| TaxAmt1 | decimal(28,10) | YES |  |
| TaxAmt1Fgn | decimal(28,10) | YES |  |
| TaxLocID2 | nvarchar(10) | YES |  |
| TaxAmt2 | decimal(28,10) | YES |  |
| TaxAmt2Fgn | decimal(28,10) | YES |  |
| TaxLocID3 | nvarchar(10) | YES |  |
| TaxAmt3 | decimal(28,10) | YES |  |
| TaxAmt3Fgn | decimal(28,10) | YES |  |
| TaxLocID4 | nvarchar(10) | YES |  |
| TaxAmt4 | decimal(28,10) | YES |  |
| TaxAmt4Fgn | decimal(28,10) | YES |  |
| TaxLocID5 | nvarchar(10) | YES |  |
| TaxAmt5 | decimal(28,10) | YES |  |
| TaxAmt5Fgn | decimal(28,10) | YES |  |
| TaxAdjClass | tinyint(3) | YES |  |
| TaxAdjLocID | nvarchar(10) | YES |  |
| TaxAdjAmt | decimal(28,10) | YES |  |
| TaxAdjAmtFgn | decimal(28,10) | YES |  |
| Source | tinyint(3) | YES |  |
| SumHistPeriod | smallint(5) | YES |  |
| GLAcctAP | nvarchar(255) | YES |  |
| GLAcctFreight | nvarchar(255) | YES |  |
| GLAcctTaxAdj | nvarchar(255) | YES |  |
| GLAcctMisc | nvarchar(255) | YES |  |
| BankID | nvarchar(10) | YES |  |
| ChkGlPeriod | smallint(5) | YES |  |
| ChkFiscalYear | smallint(5) | YES |  |
| DiscDueDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| UID | bigint(19) | NO |  |
| TaxGrpID2 | nvarchar(10) | YES |  |

### tblApHistInvoiceTax

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| InvcNum | nvarchar(15) | NO |  |
| TaxLocID | nvarchar(10) | NO |  |
| TaxClass | tinyint(3) | NO |  |
| ExpAcct | nvarchar(255) | NO |  |
| TaxAmt | decimal(28,10) | YES |  |
| Refundable | decimal(28,10) | YES |  |
| Taxable | decimal(28,10) | YES |  |
| NonTaxable | decimal(28,10) | YES |  |
| RefundAcct | nvarchar(255) | YES |  |
| TaxAmtFgn | decimal(28,10) | YES |  |
| TaxableFgn | decimal(28,10) | YES |  |
| NonTaxableFgn | decimal(28,10) | YES |  |
| RefundableFgn | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| TaxGroupType | tinyint(3) | NO |  |
| LiabilityAccount | nvarchar(255) | YES |  |

### tblApHistLot

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| InvoiceNum | nvarchar(15) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | nvarchar(15) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtyFilled | decimal(28,10) | YES |  |
| QtyBkord | decimal(28,10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ExtLocAID | nvarchar(10) | YES |  |
| ExtLocBID | nvarchar(10) | YES |  |
| QtySeqNum_Ext | int(10) | YES |  |
| QtyStatus | int(10) | YES |  |
| QuantityID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblApHistRecur

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| RecurID | nvarchar(10) | NO |  |
| CopyDate | datetime | NO |  |
| BillDate | datetime | YES |  |
| Amount | decimal(28,10) | YES |  |
| AmountFgn | decimal(28,10) | YES |  |
| PostRun | nvarchar(14) | YES |  |
| TransID | nvarchar(8) | NO |  |
| Source | tinyint(3) | NO |  |
| UserID | nvarchar(20) | NO |  |
| CF | xml(-1) | YES |  |

### tblApHistSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| InvoiceNum | nvarchar(15) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | nvarchar(15) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| ExtLocAID | nvarchar(10) | YES |  |
| ExtLocBID | nvarchar(10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| PriceUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| PriceUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| QtyStatus | int(10) | YES |  |
| HistorySerID | bigint(19) | YES |  |

### tblApOpenInvoice

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| VendorID | nvarchar(10) | NO |  |
| InvoiceNum | nvarchar(15) | NO |  |
| Status | tinyint(3) | YES |  |
| Ten99InvoiceYN | bit | YES |  |
| DistCode | nvarchar(6) | YES |  |
| InvoiceDate | datetime | YES | Date invoice was created |
| DiscDueDate | datetime | YES |  |
| NetDueDate | datetime | YES |  |
| GrossAmtDue | decimal(28,10) | YES |  |
| BaseGrossAmtDue | decimal(28,10) | YES |  |
| DiscAmt | decimal(28,10) | YES |  |
| GrossAmtDueFgn | decimal(28,10) | YES |  |
| DiscAmtFgn | decimal(28,10) | YES |  |
| CheckNum | nvarchar(10) | YES |  |
| CheckDate | datetime | YES |  |
| CurrencyId | nvarchar(6) | NO |  |
| ExchRate | decimal(28,10) | YES |  |
| GlPeriod | smallint(5) | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| CheckPeriod | smallint(5) | YES |  |
| CheckYear | smallint(5) | YES |  |
| TermsCode | nvarchar(6) | YES |  |
| VoidCreatedDate | datetime | YES |  |
| BankID | nvarchar(10) | YES |  |
| PmtCurrencyId | nvarchar(6) | YES |  |
| PmtExchRate | decimal(28,10) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| PostRun | nvarchar(14) | YES |  |
| TransId | nvarchar(255) | YES |  |
| GLAcctAP | nvarchar(255) | NO |  |
| APGrossAmtDue | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| GroupID | int(10) | YES |  |

### tblApPayment

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | int(10) | NO |  |
| ControlID | int(10) | NO |  |
| PmtType | tinyint(3) | NO |  |
| PaymentNum | nvarchar(10) | YES |  |
| PaymentDate | datetime | NO |  |
| FiscalPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| DeliveryType | tinyint(3) | NO |  |
| BankAcctNum | nvarchar(255) | YES |  |
| RoutingCode | nvarchar(9) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| BankAccountType | tinyint(3) | NO |  |

### tblApPaymentControl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | int(10) | NO |  |
| BatchID | nvarchar(6) | NO |  |
| Filter | nvarchar(-1) | YES |  |
| DisplayFilter | nvarchar(-1) | YES |  |
| InvoicesDue | datetime | NO |  |
| DiscountsDue | datetime | NO |  |
| PaymentDate | datetime | NO |  |
| FiscalPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| BankID | nvarchar(10) | NO |  |
| CurrencyID | nvarchar(6) | NO |  |
| GLCashAcct | nvarchar(255) | NO |  |
| GLDiscAcct | nvarchar(255) | NO |  |
| TransmitDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ACHBatch | int(10) | YES |  |

### tblApPaymentDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | int(10) | NO |  |
| PaymentID | int(10) | NO |  |
| InvoiceCounter | int(10) | NO |  |
| ControlID | int(10) | NO |  |
| GrossAmtDue | decimal(28,10) | NO |  |
| GrossAmtDueBase | decimal(28,10) | NO |  |
| DiscLost | decimal(28,10) | NO |  |
| DiscLostBase | decimal(28,10) | NO |  |
| DiscTaken | decimal(28,10) | NO |  |
| DiscTakenBase | decimal(28,10) | NO |  |
| PaymentAmt | decimal(28,10) | NO |  |
| PaymentAmtBase | decimal(28,10) | NO |  |
| GLAcctGainLoss | nvarchar(255) | YES |  |
| GLGainLossAmt | decimal(28,10) | NO |  |
| GLGainLossAmtBase | decimal(28,10) | NO |  |
| DropFlagYN | bit | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| AdjAmt | decimal(28,10) | NO |  |
| AdjAmtFgn | decimal(28,10) | NO |  |

### tblApPaymentDetailTax

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| PaymentID | int(10) | NO |  |
| PaymentDetailID | int(10) | NO |  |
| TaxLocID | nvarchar(10) | NO |  |
| TaxClass | tinyint(3) | NO |  |
| Level | tinyint(3) | NO |  |
| TaxAmt | decimal(28,10) | NO |  |
| TaxAmtFgn | decimal(28,10) | NO |  |
| Taxable | decimal(28,10) | NO |  |
| TaxableFgn | decimal(28,10) | NO |  |
| NonTaxable | decimal(28,10) | NO |  |
| NonTaxableFgn | decimal(28,10) | NO |  |
| Refundable | decimal(28,10) | NO |  |
| RefundableFgn | decimal(28,10) | NO |  |
| LiabilityAcct | nvarchar(255) | YES |  |
| ExpenseAcct | nvarchar(255) | YES |  |
| RefundAcct | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApPaymentHistDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| HeaderID | bigint(19) | NO |  |
| InvoiceCounter | int(10) | NO |  |
| InvoiceDate | datetime | NO | Date invoice was created |
| InvoiceNum | nvarchar(15) | NO |  |
| DistCode | nvarchar(6) | NO |  |
| TermsCode | nvarchar(6) | NO |  |
| CurrencyID | nvarchar(6) | NO |  |
| NetDueDate | datetime | NO |  |
| DiscDueDate | datetime | YES |  |
| GrossAmtDue | decimal(28,10) | NO |  |
| GrossAmtDueBase | decimal(28,10) | NO |  |
| DiscLost | decimal(28,10) | NO |  |
| DiscLostBase | decimal(28,10) | NO |  |
| DiscTaken | decimal(28,10) | NO |  |
| DiscTakenBase | decimal(28,10) | NO |  |
| PaymentAmt | decimal(28,10) | NO |  |
| PaymentAmtBase | decimal(28,10) | NO |  |
| GLAcctAP | nvarchar(255) | NO |  |
| GLPayableAmt | decimal(28,10) | NO |  |
| GLPayableAmtBase | decimal(28,10) | NO |  |
| GLDiscAmt | decimal(28,10) | NO |  |
| GLDiscAmtBase | decimal(28,10) | NO |  |
| GLAcctGainLoss | nvarchar(255) | YES |  |
| GLGainLossAmt | decimal(28,10) | NO |  |
| GLGainLossAmtBase | decimal(28,10) | NO |  |
| Ten99InvoiceYN | bit | NO |  |
| BaseGrossAmtDue | decimal(28,10) | NO |  |
| APGrossAmtDue | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| AdjAmt | decimal(28,10) | NO |  |
| AdjAmtFgn | decimal(28,10) | NO |  |

### tblApPaymentHistDetailTax

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| HeaderID | int(10) | NO |  |
| DetailID | int(10) | NO |  |
| TaxLocID | nvarchar(10) | NO |  |
| TaxClass | tinyint(3) | NO |  |
| Level | tinyint(3) | NO |  |
| TaxAmt | decimal(28,10) | NO |  |
| TaxAmtFgn | decimal(28,10) | NO |  |
| Taxable | decimal(28,10) | NO |  |
| TaxableFgn | decimal(28,10) | NO |  |
| NonTaxable | decimal(28,10) | NO |  |
| NonTaxableFgn | decimal(28,10) | NO |  |
| Refundable | decimal(28,10) | NO |  |
| RefundableFgn | decimal(28,10) | NO |  |
| LiabilityAcct | nvarchar(255) | YES |  |
| ExpenseAcct | nvarchar(255) | YES |  |
| RefundAcct | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApPaymentHistDetailTen99

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| Ten99Amt | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |

### tblApPaymentHistHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| PostRun | nvarchar(14) | NO |  |
| PaymentID | int(10) | NO |  |
| BatchId | nvarchar(6) | NO |  |
| VendorID | nvarchar(10) | NO |  |
| PmtType | tinyint(3) | NO |  |
| PaymentDate | datetime | NO |  |
| PaymentRun | datetime | NO |  |
| PaymentNum | nvarchar(10) | YES |  |
| PaymentAmt | decimal(28,10) | NO |  |
| PaymentAmtBase | decimal(28,10) | NO |  |
| CurrencyID | nvarchar(6) | NO |  |
| BankId | nvarchar(10) | NO |  |
| BankAcctNum | nvarchar(255) | YES |  |
| RoutingCode | nvarchar(9) | YES |  |
| FiscalPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| PayToName | nvarchar(30) | YES |  |
| PayToAttn | nvarchar(30) | YES |  |
| PayToAddr1 | nvarchar(30) | YES |  |
| PayToAddr2 | nvarchar(60) | YES |  |
| PayToCity | nvarchar(30) | YES |  |
| PayToRegion | nvarchar(10) | YES |  |
| PayToCountry | nvarchar(6) | YES |  |
| PayToPostalCode | nvarchar(10) | YES |  |
| DeliveryType | tinyint(3) | YES |  |
| GLCashAcct | nvarchar(255) | NO |  |
| GLDiscAcct | nvarchar(255) | NO |  |
| VoidDate | datetime | YES |  |
| VoidFiscalPeriod | smallint(5) | YES |  |
| VoidFiscalYear | smallint(5) | YES |  |
| CF | xml(-1) | YES |  |
| BankAccountType | tinyint(3) | NO |  |
| VoidPostRun | nvarchar(14) | YES |  |

### tblApPriorityCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PriorityCode | nvarchar(1) | NO |  |
| Desc | nvarchar(25) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApRecurDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| RecurID | nvarchar(10) | NO |  |
| EntryNum | int(10) | NO |  |
| LineSeq | int(10) | YES |  |
| PartId | nvarchar(24) | YES |  |
| PartType | tinyint(3) | YES |  |
| Desc | nvarchar(255) | YES |  |
| LocId | nvarchar(10) | YES |  |
| JobId | nvarchar(10) | YES |  |
| PhaseId | nvarchar(10) | YES |  |
| CostType | nvarchar(6) | YES |  |
| GLAcct | nvarchar(255) | YES |  |
| Qty | decimal(28,10) | YES |  |
| QtyBase | decimal(28,10) | YES |  |
| Units | nvarchar(5) | YES |  |
| UnitsBase | nvarchar(5) | YES |  |
| UnitCost | decimal(28,10) | YES |  |
| ExtCost | decimal(28,10) | YES |  |
| GLDesc | nvarchar(30) | YES |  |
| AddnlDesc | nvarchar(-1) | YES |  |
| TaxClass | tinyint(3) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApRecurHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| RecurID | nvarchar(10) | NO |  |
| RecurType | tinyint(3) | NO |  |
| VendorID | nvarchar(10) | NO |  |
| InvoiceNum | nvarchar(15) | YES |  |
| PONum | nvarchar(25) | YES |  |
| DistCode | nvarchar(6) | YES |  |
| TermsCode | nvarchar(6) | YES |  |
| Subtotal | decimal(28,10) | YES |  |
| SalesTax | decimal(28,10) | YES |  |
| Freight | decimal(28,10) | YES |  |
| Misc | decimal(28,10) | YES |  |
| CurrencyId | nvarchar(6) | NO |  |
| RunCode | nvarchar(6) | NO |  |
| Ten99InvoiceYN | bit | YES |  |
| StartingDate | datetime | YES |  |
| EndingDate | datetime | YES |  |
| StartingBal | decimal(28,10) | YES |  |
| RemainingBal | decimal(28,10) | YES |  |
| NumOfPmt | smallint(5) | YES |  |
| RemainingPmt | smallint(5) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| TaxGrpID | nvarchar(10) | YES |  |
| TaxClassFreight | tinyint(3) | YES |  |
| TaxClassMisc | tinyint(3) | YES |  |
| TaxAmtAdj | decimal(28,10) | NO |  |
| TaxLocAdj | nvarchar(10) | YES |  |
| TaxClassAdj | tinyint(3) | NO |  |
| TaxableYn | bit | YES |  |
| BillType | tinyint(3) | NO |  |
| BillInterval | int(10) | YES |  |
| NextBillDate | datetime | YES |  |
| LastBillDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| TaxGrpID2 | nvarchar(10) | YES |  |

### tblApTen99Audit

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| RecNo | smallint(5) | NO |  |
| RecType | nvarchar(1) | YES |  |
| RecPosition | smallint(5) | NO |  |
| RecLength | smallint(5) | YES |  |
| RecTitle | nvarchar(50) | YES |  |
| RecValue | nvarchar(1000) | YES |  |
| PayToName | nvarchar(30) | YES |  |

### tblApTen99Edit

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| VendorID | nvarchar(10) | NO |  |
| AcctNo | nvarchar(10) | YES |  |
| Name | nvarchar(30) | YES |  |
| Addr1 | nvarchar(30) | YES |  |
| Addr2 | nvarchar(60) | YES |  |
| City | nvarchar(30) | YES |  |
| Region | nvarchar(10) | YES |  |
| PostalCode | nvarchar(10) | YES |  |
| Ten99FormCode | nvarchar(1) | YES |  |
| Ten99RecipientID | nvarchar(255) | YES |  |
| Ten99FieldIndicator | nvarchar(1) | YES |  |
| Ten99ForeignAddrYN | bit | YES |  |
| SecondTINNotYN | bit | YES |  |
| Amount | decimal(28,10) | YES |  |
| NameControl | nvarchar(4) | YES |  |
| PayToName | nvarchar(30) | YES |  |
| FATCAFilingYN | bit | YES |  |

### tblApTen99FieldIndic

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| IndicatorId | nvarchar(1) | NO |  |
| Desc | nvarchar(30) | YES |  |
| Limit | decimal(28,10) | YES |  |
| ts | timestamp | YES |  |
| CF | xml(-1) | YES |  |

### tblApTen99FormCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| FormCode | nvarchar(1) | NO |  |
| Desc | nvarchar(15) | YES |  |
| ts | timestamp | YES |  |

### tblApTen99MMHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| NumRecordsInput | int(10) | YES |  |
| NumRecordsOutput | int(10) | YES |  |
| OutputFile | nvarchar(255) | YES |  |
| PaymentYear | smallint(5) | YES |  |
| PriorYear | bit | NO |  |
| TinFed | nvarchar(15) | YES |  |
| RunType | smallint(5) | YES |  |
| RAC | nvarchar(2) | YES |  |
| FgnCorpYN | bit | NO |  |
| TMName | nvarchar(40) | YES |  |
| TMAddr1 | nvarchar(40) | YES |  |
| TMAddr2 | nvarchar(40) | YES |  |
| TMCity | nvarchar(30) | YES |  |
| TMRegion | nvarchar(2) | YES |  |
| TMPostalCode | nvarchar(9) | YES |  |
| TMPhone | nvarchar(15) | YES |  |
| TMExt | nvarchar(5) | YES |  |
| ControlCode | nvarchar(5) | YES |  |
| NameControl | nvarchar(4) | YES |  |
| TAName | nvarchar(40) | YES |  |
| TAAddr1 | nvarchar(40) | YES |  |
| TAAddr2 | nvarchar(40) | YES |  |
| TACity | nvarchar(30) | YES |  |
| TARegion | nvarchar(2) | YES |  |
| TAPostalCode | nvarchar(9) | YES |  |
| TAPhone | nvarchar(15) | YES |  |
| TAExt | nvarchar(5) | YES |  |
| TName | nvarchar(40) | YES |  |
| CName | nvarchar(40) | YES |  |
| CAddr1 | nvarchar(40) | YES |  |
| CAddr2 | nvarchar(40) | YES |  |
| CCity | nvarchar(30) | YES |  |
| CRegion | nvarchar(2) | YES |  |
| CTIN | nvarchar(15) | YES |  |
| CPostalCode | nvarchar(9) | YES |  |
| CControlCode | nvarchar(5) | YES |  |
| ContactName | nvarchar(40) | YES |  |
| ContactPhone | nvarchar(15) | YES |  |
| ContactExt | nvarchar(5) | YES |  |
| ContactEmail | nvarchar(255) | YES |  |
| VIndicator | nchar(1) | NO |  |
| VName | nvarchar(40) | YES |  |
| VAddress | nvarchar(40) | YES |  |
| VCity | nvarchar(30) | YES |  |
| VState | nvarchar(2) | YES |  |
| VPostalCode | nvarchar(9) | YES |  |
| VContactName | nvarchar(40) | YES |  |
| VContactPhone | nvarchar(15) | YES |  |
| VContactEmail | nvarchar(255) | YES |  |
| VContactExt | nvarchar(5) | YES |  |
| VFgnCorpYN | bit | NO |  |
| PayerFgnCorpYN | bit | NO |  |
| FATCAFilingYn | bit | NO |  |
| ts | timestamp | YES |  |

### tblApTermsCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TermsCode | nvarchar(6) | NO |  |
| Desc | nvarchar(15) | YES |  |
| DiscPct | decimal(28,10) | YES |  |
| DiscDayOfMonth | bit | YES |  |
| DiscDays | smallint(5) | YES |  |
| DiscMinDays | smallint(5) | YES |  |
| NetDueDays | smallint(5) | YES |  |
| NetDueDayOfMonth | bit | YES |  |
| NetDueMinDays | smallint(5) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApTransAlloc

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| TransAllocId | nvarchar(10) | NO |  |
| Segments | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApTransAllocDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| Counter | int(10) | NO |  |
| AcctId | nvarchar(255) | YES |  |
| Amount | decimal(28,10) | YES |  |
| AmountFgn | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApTransDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransID | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| LineSeq | int(10) | YES |  |
| PartId | nvarchar(24) | YES |  |
| PartType | tinyint(3) | YES |  |
| WhseId | nvarchar(10) | YES |  |
| Desc | nvarchar(255) | YES |  |
| CostType | nvarchar(6) | YES |  |
| GLAcct | nvarchar(255) | YES |  |
| Qty | decimal(28,10) | YES |  |
| QtyBase | decimal(28,10) | YES |  |
| Units | nvarchar(5) | YES |  |
| UnitsBase | nvarchar(5) | YES |  |
| UnitCost | decimal(28,10) | YES |  |
| UnitCostFgn | decimal(28,10) | YES |  |
| ExtCost | decimal(28,10) | YES |  |
| ExtCostFgn | decimal(28,10) | YES |  |
| GLDesc | nvarchar(30) | YES |  |
| AddnlDesc | nvarchar(-1) | YES |  |
| HistSeqNum | int(10) | YES |  |
| TaxClass | tinyint(3) | YES |  |
| BinNum | nvarchar(10) | YES |  |
| ConversionFactor | decimal(28,10) | YES |  |
| LottedYN | bit | YES |  |
| InItemYN | bit | YES |  |
| GLAcctSales | nvarchar(255) | YES |  |
| TransHistId | nvarchar(10) | YES |  |
| ExtInc | decimal(28,10) | YES |  |
| GLAcctWIP | nvarchar(255) | YES |  |
| CustomerID | nvarchar(10) | YES |  |
| JobId | nvarchar(10) | YES |  |
| ProjName | nvarchar(30) | YES |  |
| PhaseId | nvarchar(10) | YES |  |
| PhaseName | nvarchar(30) | YES |  |
| TaskId | nvarchar(10) | YES |  |
| TaskName | nvarchar(30) | YES |  |
| UnitInc | decimal(28,10) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| VendorPartNumber | nvarchar(255) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| QtySeqNum_Ext | int(10) | YES |  |
| QtyStatus | int(10) | YES |  |
| QuantityID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblApTransHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| BatchId | nvarchar(6) | NO |  |
| WhseId | nvarchar(10) | YES |  |
| VendorId | nvarchar(10) | YES | Vendor identifier (FK to vendor table) |
| InvoiceNum | nvarchar(15) | YES |  |
| InvoiceDate | datetime | YES | Date invoice was created |
| TransType | smallint(5) | YES |  |
| PONum | nvarchar(25) | YES |  |
| DistCode | nvarchar(6) | NO |  |
| TermsCode | nvarchar(6) | NO |  |
| DueDate1 | datetime | YES |  |
| DueDate2 | datetime | YES |  |
| DueDate3 | datetime | YES |  |
| PmtAmt1 | decimal(28,10) | YES |  |
| PmtAmt2 | decimal(28,10) | YES |  |
| PmtAmt3 | decimal(28,10) | YES |  |
| Subtotal | decimal(28,10) | YES |  |
| SalesTax | decimal(28,10) | YES |  |
| Freight | decimal(28,10) | YES |  |
| Misc | decimal(28,10) | YES |  |
| CashDisc | decimal(28,10) | YES |  |
| PrepaidAmt | decimal(28,10) | YES |  |
| CurrencyId | nvarchar(6) | NO |  |
| ExchRate | decimal(28,10) | YES |  |
| PmtCurrencyId | nvarchar(6) | YES |  |
| PmtExchRate | decimal(28,10) | NO |  |
| PmtAmt1Fgn | decimal(28,10) | YES |  |
| PmtAmt2Fgn | decimal(28,10) | YES |  |
| PmtAmt3Fgn | decimal(28,10) | YES |  |
| SubtotalFgn | decimal(28,10) | YES |  |
| SalesTaxFgn | decimal(28,10) | YES |  |
| FreightFgn | decimal(28,10) | YES |  |
| MiscFgn | decimal(28,10) | YES |  |
| CashDiscFgn | decimal(28,10) | YES |  |
| PrepaidAmtFgn | decimal(28,10) | YES |  |
| CheckNum | nvarchar(10) | YES |  |
| CheckDate | datetime | YES |  |
| PostDate | datetime | YES |  |
| GLPeriod | smallint(5) | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| Ten99InvoiceYN | bit | YES |  |
| Status | tinyint(3) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| TaxGrpID | nvarchar(10) | NO |  |
| TaxableYn | bit | YES |  |
| Taxable | decimal(28,10) | YES |  |
| NonTaxable | decimal(28,10) | YES |  |
| TaxableFgn | decimal(28,10) | YES |  |
| NonTaxableFgn | decimal(28,10) | YES |  |
| TaxClassFreight | tinyint(3) | YES |  |
| TaxClassMisc | tinyint(3) | YES |  |
| TaxLocID1 | nvarchar(10) | YES |  |
| TaxAmt1 | decimal(28,10) | YES |  |
| TaxAmt1Fgn | decimal(28,10) | YES |  |
| TaxLocID2 | nvarchar(10) | YES |  |
| TaxAmt2 | decimal(28,10) | YES |  |
| TaxAmt2Fgn | decimal(28,10) | YES |  |
| TaxLocID3 | nvarchar(10) | YES |  |
| TaxAmt3 | decimal(28,10) | YES |  |
| TaxAmt3Fgn | decimal(28,10) | YES |  |
| TaxLocID4 | nvarchar(10) | YES |  |
| TaxAmt4 | decimal(28,10) | YES |  |
| TaxAmt4Fgn | decimal(28,10) | YES |  |
| TaxLocID5 | nvarchar(10) | YES |  |
| TaxAmt5 | decimal(28,10) | YES |  |
| TaxAmt5Fgn | decimal(28,10) | YES |  |
| TaxAdjClass | tinyint(3) | YES |  |
| TaxAdjLocID | nvarchar(10) | YES |  |
| TaxAdjAmt | decimal(28,10) | YES |  |
| TaxAdjAmtFgn | decimal(28,10) | YES |  |
| BankID | nvarchar(10) | YES |  |
| ChkGlPeriod | smallint(5) | YES |  |
| ChkFiscalYear | smallint(5) | YES |  |
| DiscDueDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| UID | bigint(19) | NO |  |
| TaxGrpID2 | nvarchar(10) | YES |  |

### tblApTransInvoiceTax

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| TaxLocID | nvarchar(10) | NO |  |
| TaxClass | tinyint(3) | NO |  |
| Level | tinyint(3) | NO |  |
| ExpAcct | nvarchar(255) | NO |  |
| TaxAmt | decimal(28,10) | YES |  |
| Refundable | decimal(28,10) | YES |  |
| Taxable | decimal(28,10) | YES |  |
| NonTaxable | decimal(28,10) | YES |  |
| RefundAcct | nvarchar(255) | YES |  |
| InvcNum | nvarchar(15) | YES |  |
| TaxAmtFgn | decimal(28,10) | YES |  |
| TaxableFgn | decimal(28,10) | YES |  |
| NonTaxableFgn | decimal(28,10) | YES |  |
| RefundableFgn | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| TaxGroupType | tinyint(3) | NO |  |
| LiabilityAccount | nvarchar(255) | YES |  |

### tblApTransLot

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtyFilled | decimal(28,10) | YES |  |
| QtyBkord | decimal(28,10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| QtySeqNum_Ext | int(10) | YES |  |
| QtyStatus | int(10) | YES |  |
| QuantityID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblApTransPc

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| Type | tinyint(3) | NO |  |
| ProjectDetailId | int(10) | NO |  |
| ActivityId | int(10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblApTransSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| PriceUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| PriceUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CostUnitACV | decimal(28,10) | NO |  |
| QtyStatus | int(10) | YES |  |
| HistorySerID | bigint(19) | YES |  |

### tblApVendor
_Accounts Payable vendor master_

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| VendorID | nvarchar(10) | NO |  |
| Name | nvarchar(30) | YES |  |
| Contact | nvarchar(30) | YES |  |
| Addr1 | nvarchar(30) | YES |  |
| Addr2 | nvarchar(60) | YES |  |
| City | nvarchar(30) | YES |  |
| Region | nvarchar(10) | YES |  |
| Country | nvarchar(6) | NO |  |
| PostalCode | nvarchar(10) | YES |  |
| IntlPrefix | nvarchar(6) | YES |  |
| Phone | nvarchar(15) | YES |  |
| FAX | nvarchar(15) | YES |  |
| OurAcctNum | nvarchar(25) | YES |  |
| PayToName | nvarchar(30) | YES |  |
| PayToAttention | nvarchar(30) | YES |  |
| PayToAddr1 | nvarchar(30) | YES |  |
| PayToAddr2 | nvarchar(60) | YES |  |
| PayToCity | nvarchar(30) | YES |  |
| PayToRegion | nvarchar(10) | YES |  |
| PayToCountry | nvarchar(6) | YES |  |
| PayToPostalCode | nvarchar(10) | YES |  |
| PayToIntlPrefix | nvarchar(6) | YES |  |
| PayToPhone | nvarchar(15) | YES |  |
| Ten99FormCode | nvarchar(1) | NO |  |
| Ten99RecipientID | nvarchar(255) | YES |  |
| Ten99FieldIndicator | nvarchar(1) | YES |  |
| Ten99ForeignAddrYN | bit | YES |  |
| SecondTINNotYN | bit | YES |  |
| GLAcct | nvarchar(255) | YES |  |
| PriorityCode | nvarchar(1) | YES |  |
| VendorHoldYN | bit | YES |  |
| TempYN | bit | YES |  |
| VendorClass | nvarchar(6) | YES |  |
| TermsCode | nvarchar(6) | NO |  |
| DivisionCode | nvarchar(6) | YES |  |
| DistCode | nvarchar(6) | NO |  |
| TaxableYN | bit | YES |  |
| Memo | nvarchar(-1) | YES |  |
| CurrencyId | nvarchar(6) | NO |  |
| TaxGrpID | nvarchar(10) | NO |  |
| Email | nvarchar(255) | YES |  |
| Internet | nvarchar(255) | YES |  |
| LastPurchDate | datetime | YES |  |
| LastPurchNum | nvarchar(15) | YES |  |
| LastPmtDate | datetime | YES |  |
| LastCheckNum | nvarchar(10) | YES |  |
| LastPurchAmt | decimal(28,10) | NO |  |
| LastPmtAmt | decimal(28,10) | NO |  |
| GrossDue | decimal(28,10) | NO |  |
| Prepaid | decimal(28,10) | NO |  |
| DfltTransAllocId | nvarchar(10) | YES |  |
| Status | tinyint(3) | NO |  |
| DeliveryType | tinyint(3) | YES |  |
| BankAcctNum | nvarchar(255) | YES |  |
| MaskValue | nvarchar(4) | YES |  |
| RoutingCode | nvarchar(9) | YES |  |
| DefaultPayBankId | nvarchar(10) | YES |  |
| ChkOpt | tinyint(3) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| BankAccountType | tinyint(3) | NO |  |
| TaxPayerType1 | bigint(19) | YES |  |
| TaxPayerType2 | bigint(19) | YES |  |
| TaxID1 | nvarchar(255) | YES |  |
| TaxID2 | nvarchar(255) | YES |  |
| TaxGrpID2 | nvarchar(10) | YES |  |

### tblApVendorClass

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ClassID | nvarchar(6) | NO |  |
| Desc | nvarchar(25) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArCashRcptDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| RcptDetailID | int(10) | NO |  |
| RcptHeaderID | int(10) | NO |  |
| InvcNum | nvarchar(15) | NO |  |
| InvcType | smallint(5) | NO |  |
| OrgInvoiceID | int(10) | YES |  |
| DistCode | nvarchar(6) | YES |  |
| PmtAmt | decimal(28,10) | YES |  |
| Difference | decimal(28,10) | YES |  |
| PmtAmtFgn | decimal(28,10) | YES |  |
| DifferenceFgn | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| AdjAmt | decimal(28,10) | NO |  |
| AdjAmtFgn | decimal(28,10) | NO |  |

### tblArCashRcptDetailTax

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| RcptHeaderID | int(10) | NO |  |
| RcptDetailID | int(10) | NO |  |
| TaxLocID | nvarchar(10) | NO |  |
| TaxClass | tinyint(3) | NO |  |
| Level | tinyint(3) | NO |  |
| TaxAmt | decimal(28,10) | NO |  |
| TaxAmtFgn | decimal(28,10) | NO |  |
| Taxable | decimal(28,10) | NO |  |
| TaxableFgn | decimal(28,10) | NO |  |
| NonTaxable | decimal(28,10) | NO |  |
| NonTaxableFgn | decimal(28,10) | NO |  |
| LiabilityAcct | nvarchar(255) | YES |  |
| ExpenseAcct | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArCashRcptHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| RcptHeaderID | int(10) | NO |  |
| DepositID | nvarchar(6) | YES |  |
| BankID | nvarchar(10) | YES |  |
| PmtDate | datetime | YES |  |
| PmtAmt | decimal(28,10) | YES |  |
| AgingPd | smallint(5) | YES |  |
| CheckNum | nvarchar(10) | YES |  |
| CustId | nvarchar(10) | YES |  |
| GLAcct | nvarchar(255) | YES |  |
| GLPeriod | smallint(5) | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| PmtMethodId | nvarchar(10) | YES |  |
| CcHolder | nvarchar(30) | YES |  |
| CcNum | nvarchar(255) | YES |  |
| CcExpire | datetime | YES |  |
| CcAuth | nvarchar(255) | YES |  |
| Note | nvarchar(25) | YES |  |
| CurrencyID | nvarchar(6) | NO |  |
| ExchRate | decimal(28,10) | YES |  |
| InvcTransID | nvarchar(8) | YES |  |
| InvcAppID | nvarchar(10) | YES |  |
| SumHistPeriod | smallint(5) | YES |  |
| CcSecCode | nvarchar(6) | YES |  |
| BankName | nvarchar(30) | YES |  |
| BankRoutingCode | nvarchar(9) | YES |  |
| BankAcctNum | nvarchar(255) | YES |  |
| SourceId | uniqueidentifier | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| OrderState | tinyint(3) | NO |  |
| ExtPmtActivityID | bigint(19) | YES |  |

### tblArCommInvc

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| SalesRepID | nvarchar(3) | YES |  |
| CustId | nvarchar(10) | YES |  |
| InvcNum | nvarchar(15) | YES |  |
| InvcDate | datetime | YES |  |
| PctInvc | decimal(28,10) | YES |  |
| AmtLines | decimal(28,10) | YES |  |
| AmtTax | decimal(28,10) | YES |  |
| AmtFreight | decimal(28,10) | YES |  |
| AmtMisc | decimal(28,10) | YES |  |
| AmtPmt | decimal(28,10) | YES |  |
| AmtCogs | decimal(28,10) | YES |  |
| AmtAdjust | decimal(28,10) | YES |  |
| AmtPrepared | decimal(28,10) | YES |  |
| CommPaid | decimal(28,10) | YES |  |
| CompletedDate | datetime | YES |  |
| HoldYn | bit | YES |  |
| CommRateDtl | decimal(28,10) | YES |  |
| PctOfDtl | tinyint(3) | YES |  |
| BasedOnDtl | tinyint(3) | YES |  |
| PayLines | bit | YES |  |
| PayTax | bit | YES |  |
| PayFreight | bit | YES |  |
| PayMisc | bit | YES |  |
| AmtInvc | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArCust

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| CustId | nvarchar(10) | NO |  |
| CustName | nvarchar(30) | YES |  |
| Contact | nvarchar(25) | YES |  |
| Addr1 | nvarchar(50) | YES |  |
| Addr2 | nvarchar(60) | YES |  |
| City | nvarchar(30) | YES |  |
| Region | nvarchar(10) | YES |  |
| Country | nvarchar(6) | YES |  |
| PostalCode | nvarchar(10) | YES |  |
| ShipZone | nvarchar(2) | YES |  |
| IntlPrefix | nvarchar(6) | YES |  |
| Phone | nvarchar(15) | YES |  |
| Fax | nvarchar(15) | YES |  |
| Attn | nvarchar(30) | YES |  |
| ClassId | nvarchar(6) | YES |  |
| SalesRepId1 | nvarchar(3) | YES |  |
| SalesRepId2 | nvarchar(3) | YES |  |
| Rep1PctInvc | decimal(28,10) | YES |  |
| Rep2PctInvc | decimal(28,10) | YES |  |
| TermsCode | nvarchar(6) | NO |  |
| PmtMethod | nvarchar(10) | NO |  |
| GroupCode | nvarchar(1) | YES |  |
| StmtInvcCode | tinyint(3) | YES |  |
| AcctType | tinyint(3) | YES |  |
| PriceCode | nvarchar(10) | YES |  |
| DistCode | nvarchar(6) | NO |  |
| CalcFinch | bit | YES |  |
| CreditLimit | decimal(28,10) | YES |  |
| CreditHold | bit | YES |  |
| PartialShip | bit | YES |  |
| AutoCreditHold | bit | YES |  |
| TaxLocId | nvarchar(10) | NO |  |
| Taxable | bit | YES |  |
| TaxExemptId | nvarchar(20) | YES |  |
| CurrencyId | nvarchar(6) | NO |  |
| TerrId | nvarchar(10) | YES |  |
| CcCompYn | bit | YES |  |
| CustLevel | nvarchar(10) | YES |  |
| Email | nvarchar(255) | YES |  |
| Internet | nvarchar(255) | YES |  |
| NewFinch | decimal(28,10) | NO |  |
| UnpaidFinch | decimal(28,10) | NO |  |
| CurAmtDue | decimal(28,10) | NO |  |
| CurAmtDueFgn | decimal(28,10) | NO |  |
| BalAge1 | decimal(28,10) | NO |  |
| BalAge2 | decimal(28,10) | NO |  |
| BalAge3 | decimal(28,10) | NO |  |
| BalAge4 | decimal(28,10) | NO |  |
| UnapplCredit | decimal(28,10) | NO |  |
| FirstSaleDate | datetime | YES |  |
| LastSaleDate | datetime | YES |  |
| LastSaleAmt | decimal(28,10) | NO |  |
| LastSaleInvc | nvarchar(15) | YES |  |
| LastPayDate | datetime | YES |  |
| LastPayAmt | decimal(28,10) | NO |  |
| LastPayCheckNum | nvarchar(10) | YES |  |
| HighBal | decimal(28,10) | NO |  |
| CreditStatus | nvarchar(12) | YES |  |
| WebDisplInQtyYn | bit | NO |  |
| Phone1 | nvarchar(15) | YES |  |
| Phone2 | nvarchar(15) | YES |  |
| AllowCharge | bit | NO |  |
| Status | tinyint(3) | NO |  |
| BillToId | nvarchar(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| PONumberRequiredYn | bit | NO |  |
| TaxCertExpDate | datetime | YES |  |
| TaxPayerType1 | bigint(19) | YES |  |
| TaxPayerType2 | bigint(19) | YES |  |
| TaxID1 | nvarchar(255) | YES |  |
| TaxID2 | nvarchar(255) | YES |  |
| TaxGrpId2 | nvarchar(10) | YES |  |
| DUNSNumber | nvarchar(9) | YES |  |
| ShiptoId | nvarchar(10) | YES |  |
| TSCustomerEntityCode | nvarchar(25) | YES |  |
| ValidAddress | bit | NO |  |

### tblArCustClass

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ClassId | nvarchar(6) | NO |  |
| Desc | nvarchar(25) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArCustClassShelfLife

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| CustId | nvarchar(10) | NO |  |
| ClassCode | nvarchar(6) | NO |  |
| NumberOfDays | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArCustCofA

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| CustId | nvarchar(10) | NO |  |
| PrintTestDateYN | bit | NO |  |
| PrintTestPersonYN | bit | NO |  |
| PrintTargetYN | bit | NO |  |
| PrintRangeYN | bit | NO |  |
| PrintResultYN | bit | NO |  |
| PrintResultNoteYN | bit | NO |  |
| PrintExpDateYN | bit | NO |  |
| PrintCustPONumYN | bit | NO |  |
| PrintSONumYN | bit | NO |  |
| PrintShipQtyYN | bit | NO |  |
| PrintSampleIDNumYN | bit | NO |  |
| RequiredCofA | bit | NO |  |
| CofAForm | nvarchar(255) | YES |  |
| Logo | image(2147483647) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArCustItemCodeShelfLife

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| CustId | nvarchar(10) | NO |  |
| ItemCode | nvarchar(2) | NO |  |
| NumberOfDays | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArCustPmtMethod

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| CustId | nvarchar(10) | NO |  |
| PmtMethod | nvarchar(10) | NO |  |
| Descr | nvarchar(30) | YES |  |
| CcNum | nvarchar(255) | YES |  |
| CcName | nvarchar(30) | YES |  |
| CcExpire | datetime | YES |  |
| BankName | nvarchar(30) | YES |  |
| BankRoutingCode | nvarchar(9) | YES |  |
| BankAcctNum | nvarchar(255) | YES |  |
| MaskValue | nvarchar(4) | YES |  |
| CF | xml(-1) | YES |  |

### tblArCustRegistration

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| CustId | nvarchar(10) | NO |  |
| ShipToId | nvarchar(10) | YES |  |
| RegistrationCode | nvarchar(10) | NO |  |
| RegionCode | nvarchar(10) | NO |  |
| RegistrationNum | nvarchar(255) | YES |  |
| StartDate | datetime | YES |  |
| EndDate | datetime | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArCustShelfLife

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| CustId | nvarchar(10) | NO |  |
| ProductLine | nvarchar(12) | NO |  |
| NumberOfDays | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArDistCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| DistCode | nvarchar(6) | NO |  |
| Desc | nvarchar(25) | YES |  |
| GLAcctReceivables | nvarchar(255) | YES |  |
| GLAcctSalesTax | nvarchar(255) | YES |  |
| GLAcctFreight | nvarchar(255) | YES |  |
| GLAcctMisc | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| GLAcctDepositReceivables | nvarchar(255) | YES |  |
| GLAcctDepositReceivablesContra | nvarchar(255) | YES |  |

### tblArFormMsg

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| MsgId | nvarchar(10) | NO |  |
| Desc | nvarchar(50) | YES |  |
| ts | timestamp | YES |  |

### tblArHistAddress

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| CustId | nvarchar(10) | NO |  |
| Name | nvarchar(30) | YES |  |
| Contact | nvarchar(25) | YES |  |
| Attn | nvarchar(30) | YES |  |
| Address1 | nvarchar(50) | YES |  |
| Address2 | nvarchar(60) | YES |  |
| City | nvarchar(30) | YES |  |
| Region | nvarchar(10) | YES |  |
| Country | nvarchar(6) | YES |  |
| PostalCode | nvarchar(10) | YES |  |
| Phone | nvarchar(15) | YES |  |
| Fax | nvarchar(15) | YES |  |
| Email | nvarchar(255) | YES |  |
| Internet | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |

### tblArHistDeposit

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| CustId | nvarchar(10) | NO |  |
| InvcNum | nvarchar(15) | NO |  |
| CredMemNum | nvarchar(15) | YES |  |
| Amount | decimal(28,10) | NO |  |
| TermsCode | nvarchar(6) | YES |  |
| DistCode | nvarchar(6) | NO |  |
| FiscalPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| CurrencyId | nvarchar(6) | NO |  |
| Description | nvarchar(255) | NO | Item or line description |
| ExchRate | decimal(28,10) | NO |  |
| RecType | tinyint(3) | NO |  |
| Note | nvarchar(-1) | YES |  |
| GLAcctReceivablesDeposit | nvarchar(255) | NO |  |
| GLAcctReceivablesDepositContra | nvarchar(255) | NO |  |
| PostDate | datetime | NO |  |
| TransDate | datetime | NO |  |
| Source | tinyint(3) | NO |  |
| SourceId | nvarchar(255) | YES |  |
| ProjectName | nvarchar(10) | YES |  |
| ProjectDescription | nvarchar(30) | YES |  |
| PhaseId | nvarchar(10) | YES |  |
| PhaseDescription | nvarchar(30) | YES |  |
| TaskId | nvarchar(10) | YES |  |
| TaskDescription | nvarchar(30) | YES |  |
| PrintOption | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |

### tblArHistDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransID | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| ItemJob | tinyint(3) | YES |  |
| WhseId | nvarchar(10) | YES |  |
| PartId | nvarchar(24) | YES |  |
| JobId | nvarchar(10) | YES |  |
| PhaseId | nvarchar(10) | YES |  |
| JobCompleteYN | bit | YES |  |
| PartType | tinyint(3) | YES |  |
| Desc | nvarchar(255) | YES |  |
| AddnlDesc | nvarchar(-1) | YES |  |
| CatId | nvarchar(2) | YES |  |
| TaxClass | tinyint(3) | NO |  |
| AcctCode | nvarchar(6) | YES |  |
| GLAcctSales | nvarchar(255) | YES |  |
| GLAcctCOGS | nvarchar(255) | YES |  |
| GLAcctInv | nvarchar(255) | YES |  |
| QtyOrdSell | decimal(28,10) | YES |  |
| UnitsSell | nvarchar(5) | YES |  |
| UnitsBase | nvarchar(5) | YES |  |
| QtyShipSell | decimal(28,10) | YES |  |
| QtyShipBase | decimal(28,10) | YES |  |
| QtyBackordSell | decimal(28,10) | YES |  |
| PriceID | nvarchar(10) | YES |  |
| UnitPriceSell | decimal(28,10) | YES |  |
| UnitPriceSellFgn | decimal(28,10) | YES |  |
| UnitCostSell | decimal(28,10) | YES |  |
| UnitCostSellFgn | decimal(28,10) | YES |  |
| PriceExt | decimal(28,10) | YES |  |
| PriceExtFgn | decimal(28,10) | YES |  |
| CostExtFgn | decimal(28,10) | YES |  |
| CostExt | decimal(28,10) | YES |  |
| PromoID | nvarchar(10) | YES |  |
| ActShipDate | datetime | YES |  |
| EffectiveRate | decimal(28,10) | YES |  |
| OrigOrderQty | decimal(28,10) | YES |  |
| BinNum | nvarchar(10) | YES |  |
| ConversionFactor | decimal(28,10) | YES |  |
| LottedYN | bit | YES |  |
| InItemYN | bit | YES |  |
| HistSeqNum | int(10) | YES |  |
| ExtCost | decimal(28,10) | YES |  |
| ExtFinalInc | decimal(28,10) | YES |  |
| ExtOrigInc | decimal(28,10) | YES |  |
| TransHistId | nvarchar(10) | YES |  |
| TaskId | nvarchar(10) | YES |  |
| PhaseName | nvarchar(30) | YES |  |
| ProjName | nvarchar(30) | YES |  |
| ExtFinalIncFgn | decimal(28,10) | YES |  |
| TaskName | nvarchar(30) | YES |  |
| Kit | bit | YES |  |
| ReqShipDate | datetime | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep1Pct | decimal(28,10) | YES |  |
| Rep1CommRate | decimal(28,10) | YES |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep2Pct | decimal(28,10) | YES |  |
| Rep2CommRate | decimal(28,10) | YES |  |
| UnitCommBasis | decimal(28,10) | YES |  |
| UnitCommBasisFgn | decimal(28,10) | YES |  |
| PriceAdjType | tinyint(3) | YES |  |
| PriceAdjPct | decimal(28,10) | YES |  |
| PriceAdjAmt | decimal(28,10) | YES |  |
| PriceAdjAmtFgn | decimal(28,10) | YES |  |
| UnitPriceSellBasis | decimal(28,10) | YES |  |
| UnitPriceSellBasisFgn | decimal(28,10) | YES |  |
| BlanketDtlRef | int(10) | YES |  |
| ZeroPrint | bit | YES |  |
| LineSeq | int(10) | YES |  |
| BOLNum | nvarchar(17) | YES |  |
| GrpId | int(10) | YES |  |
| KitQty | decimal(28,10) | YES |  |
| OriCompQty | decimal(28,10) | YES |  |
| TotQtyOrdSell | decimal(28,10) | YES |  |
| TotQtyShipSell | decimal(28,10) | YES |  |
| Status | tinyint(3) | YES |  |
| ResCode | nvarchar(10) | YES |  |
| DropShipYn | bit | NO |  |
| ActivityType | tinyint(3) | YES |  |
| CF | xml(-1) | YES |  |
| CustomerPartNumber | nvarchar(255) | YES |  |
| ExtLocAID | nvarchar(10) | YES |  |
| ExtLocBID | nvarchar(10) | YES |  |
| QtySeqNum_Ext | int(10) | YES |  |
| QtyStatus | int(10) | YES |  |
| QuantityID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblArHistDetailAdj

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| IdAdj | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| PostRun | nvarchar(14) | NO |  |
| AdjDescription | nvarchar(35) | YES |  |
| AdjType | tinyint(3) | NO |  |
| AmountType | tinyint(3) | YES |  |
| AdjPercent | decimal(28,10) | YES |  |
| AdjAmount | decimal(28,10) | YES |  |
| AdjAmountFgn | decimal(28,10) | YES |  |
| GLAccount | nvarchar(255) | YES |  |
| PrintYN | bit | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArHistFinch

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| CustID | nvarchar(10) | NO |  |
| FinchDate | datetime | YES |  |
| FinchAmt | decimal(28,10) | YES |  |
| GLPeriod | smallint(5) | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| SumHistPeriod | smallint(5) | YES |  |
| CurrencyID | nvarchar(6) | YES |  |
| FinchAmtFgn | decimal(28,10) | YES |  |
| ExchRate | decimal(28,10) | YES |  |
| GLAcctFinch | nvarchar(255) | YES |  |
| GLAcctReceivables | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |

### tblArHistHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| TransType | smallint(5) | YES |  |
| VoidYn | bit | NO |  |
| BatchId | nvarchar(6) | YES |  |
| CustId | nvarchar(10) | YES |  |
| ShipToID | nvarchar(10) | YES |  |
| ShipToName | nvarchar(30) | YES |  |
| ShipToAddr1 | nvarchar(50) | YES |  |
| ShipToAddr2 | nvarchar(60) | YES |  |
| ShipToCity | nvarchar(30) | YES | Shipping destination city |
| ShipToRegion | nvarchar(10) | YES |  |
| ShipToCountry | nvarchar(6) | YES |  |
| ShipToPostalCode | nvarchar(10) | YES |  |
| ShipToPhone | nvarchar(24) | YES |  |
| ShipVia | nvarchar(50) | YES |  |
| TermsCode | nvarchar(6) | YES |  |
| TaxableYN | bit | YES |  |
| InvcNum | nvarchar(15) | YES |  |
| CredMemNum | nvarchar(15) | YES |  |
| PackNum | nvarchar(15) | YES |  |
| WhseId | nvarchar(10) | YES |  |
| OrderDate | datetime | YES | Date order was placed |
| ShipNum | nvarchar(30) | YES |  |
| ShipDate | datetime | YES | Date order was shipped |
| InvcDate | datetime | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep1Pct | decimal(28,10) | YES |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep2Pct | decimal(28,10) | YES |  |
| TaxOnFreight | bit | YES |  |
| TaxClassFreight | tinyint(3) | YES |  |
| TaxClassMisc | tinyint(3) | YES |  |
| PostDate | datetime | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| GLPeriod | smallint(5) | YES |  |
| TaxGrpID | nvarchar(10) | YES |  |
| TaxSubtotal | decimal(28,10) | YES |  |
| NonTaxSubtotal | decimal(28,10) | YES |  |
| SalesTax | decimal(28,10) | YES |  |
| Freight | decimal(28,10) | YES |  |
| Misc | decimal(28,10) | YES |  |
| TotCost | decimal(28,10) | YES |  |
| TotPmtAmt | decimal(28,10) | YES |  |
| TaxSubtotalFgn | decimal(28,10) | YES |  |
| NonTaxSubtotalFgn | decimal(28,10) | YES |  |
| SalesTaxFgn | decimal(28,10) | YES |  |
| FreightFgn | decimal(28,10) | YES |  |
| MiscFgn | decimal(28,10) | YES |  |
| TotCostFgn | decimal(28,10) | YES |  |
| TotPmtAmtFgn | decimal(28,10) | YES |  |
| PrintStatus | tinyint(3) | YES |  |
| CustPONum | nvarchar(25) | YES |  |
| DistCode | nvarchar(6) | YES |  |
| CurrencyID | nvarchar(6) | YES |  |
| ExchRate | decimal(28,10) | YES |  |
| CalcGainLoss | decimal(28,10) | YES |  |
| TotPmtGainLoss | decimal(28,10) | YES |  |
| DiscDueDate | datetime | YES |  |
| NetDueDate | datetime | YES |  |
| DiscAmt | decimal(28,10) | YES |  |
| DiscAmtFgn | decimal(28,10) | YES |  |
| SumHistPeriod | smallint(5) | YES |  |
| TaxAmtAdj | decimal(28,10) | YES |  |
| TaxAmtAdjFgn | decimal(28,10) | YES |  |
| TaxAdj | tinyint(3) | YES |  |
| TaxLocAdj | nvarchar(10) | YES |  |
| TaxClassAdj | tinyint(3) | YES |  |
| CustLevel | nvarchar(10) | YES |  |
| PODate | datetime | YES |  |
| ReqShipDate | datetime | YES |  |
| PickNum | nvarchar(15) | YES |  |
| Source | tinyint(3) | YES |  |
| SourceInfo | nvarchar(15) | YES |  |
| BillingPeriodFrom | datetime | YES |  |
| PMTransType | nvarchar(4) | YES |  |
| ProjItem | nvarchar(4) | YES |  |
| BillingPeriodThru | datetime | YES |  |
| BillingFormat | smallint(5) | YES |  |
| Rep1CommRate | decimal(28,10) | YES |  |
| Rep2CommRate | decimal(28,10) | YES |  |
| SoldToId | nvarchar(10) | YES |  |
| BlanketRef | int(10) | YES |  |
| SourceId | uniqueidentifier | NO |  |
| Notes | nvarchar(-1) | YES |  |
| ReturnDirectToStockYn | bit | NO |  |
| GLAcctReceivables | nvarchar(255) | YES |  |
| GLAcctSalesTax | nvarchar(255) | YES |  |
| GLAcctFreight | nvarchar(255) | YES |  |
| GLAcctMisc | nvarchar(255) | YES |  |
| GlAcctGainLoss | nvarchar(255) | YES |  |
| PrintOption | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ShipToAttn | nvarchar(30) | YES |  |
| ShipMethod | nvarchar(6) | YES |  |
| HistID | bigint(19) | NO |  |
| TaxGrpID2 | nvarchar(10) | YES |  |
| FreightTermID | bigint(19) | YES |  |
| FreightTerm | nvarchar(255) | YES |  |
| FreightAccountNumber | nvarchar(255) | YES |  |
| DeliverySurcharge | bit | NO |  |
| ResidentialYN | bit | NO |  |
| GlobalLocationNumber | nvarchar(13) | YES |  |
| TotalCharges | decimal(28,10) | NO |  |
| ActualWeight | decimal(28,10) | NO |  |
| ShipToFax | nvarchar(15) | YES |  |
| ShipToEmail | nvarchar(255) | YES |  |
| NumberOfPackage | int(10) | YES |  |
| ReqDeliveryDate | datetime | YES |  |
| LongitudeCoordinates | decimal(28,10) | YES |  |
| LatitudeCoordinates | decimal(28,10) | YES |  |
| ValidAddress | bit | NO |  |
| GeneralDelivery | bit | NO |  |
| Hold | bit | NO |  |
| TSCommit | bit | NO |  |

### tblArHistLot

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtyFilled | decimal(28,10) | YES |  |
| QtyBkord | decimal(28,10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ExtLocAID | nvarchar(10) | YES |  |
| ExtLocBID | nvarchar(10) | YES |  |
| QtySeqNum_Ext | int(10) | YES |  |
| QtyStatus | int(10) | YES |  |
| QuantityID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblArHistPmt

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| PostRun | nvarchar(14) | YES |  |
| CustId | nvarchar(10) | YES |  |
| TransId | nvarchar(8) | YES |  |
| VoidYn | bit | NO |  |
| InvcNum | nvarchar(15) | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep2Id | nvarchar(3) | YES |  |
| CheckNum | nvarchar(10) | YES |  |
| CcNum | nvarchar(255) | YES |  |
| CcHolder | nvarchar(30) | YES |  |
| BankID | nvarchar(10) | YES |  |
| DepNum | nvarchar(25) | YES |  |
| DistCode | nvarchar(6) | YES |  |
| PmtMethodId | nvarchar(10) | YES |  |
| CcAuth | nvarchar(255) | YES |  |
| GLRecvAcct | nvarchar(255) | YES |  |
| PmtDate | datetime | YES |  |
| DiffDisc | decimal(28,10) | YES |  |
| DiffDiscFgn | decimal(28,10) | YES |  |
| PmtAmt | decimal(28,10) | YES |  |
| PmtAmtFgn | decimal(28,10) | YES |  |
| PmtType | tinyint(3) | YES |  |
| GLPeriod | smallint(5) | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| CurrencyId | nvarchar(6) | YES |  |
| ExchRate | decimal(28,10) | YES |  |
| CalcGainLoss | decimal(28,10) | YES |  |
| SumHistPeriod | smallint(5) | YES |  |
| BankName | nvarchar(30) | YES |  |
| BankRoutingCode | nvarchar(9) | YES |  |
| BankAcctNum | nvarchar(255) | YES |  |
| RecType | tinyint(3) | NO |  |
| CcExpire | datetime | YES |  |
| Note | nvarchar(25) | YES |  |
| GlAcctGainLoss | nvarchar(255) | YES |  |
| GlAcctDebit | nvarchar(255) | YES |  |
| PostDate | datetime | YES |  |
| SourceId | uniqueidentifier | NO |  |
| CF | xml(-1) | YES |  |
| AdjAmt | decimal(28,10) | NO |  |
| AdjAmtFgn | decimal(28,10) | NO |  |

### tblArHistRecur

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| Source | tinyint(3) | NO |  |
| RecurId | nvarchar(8) | NO |  |
| CopyDate | datetime | NO |  |
| BillDate | datetime | YES |  |
| Amount | decimal(28,10) | NO |  |
| PostRun | nvarchar(14) | YES |  |
| TransId | nvarchar(8) | NO |  |
| UserId | nvarchar(20) | NO |  |
| CF | xml(-1) | YES |  |

### tblArHistSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| ExtLocAID | nvarchar(10) | YES |  |
| ExtLocBID | nvarchar(10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| PriceUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| PriceUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| HistorySerID | bigint(19) | YES |  |

### tblArHistShipDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ShipEntryNum | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| PostRun | nvarchar(14) | NO |  |
| EntryNum | int(10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArHistShipHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ShipEntryNum | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| PostRun | nvarchar(14) | NO |  |
| ShipNum | nvarchar(30) | YES |  |
| ShipDate | datetime | YES | Date order was shipped |
| UID | nvarchar(20) | YES |  |
| Source | tinyint(3) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArHistTax

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| TaxLocID | nvarchar(10) | NO |  |
| TaxClass | tinyint(3) | NO |  |
| Level | tinyint(3) | YES |  |
| TaxAmt | decimal(28,10) | YES |  |
| TaxAmtFgn | decimal(28,10) | YES |  |
| Taxable | decimal(28,10) | YES |  |
| TaxableFgn | decimal(28,10) | YES |  |
| NonTaxable | decimal(28,10) | YES |  |
| NonTaxableFgn | decimal(28,10) | YES |  |
| LiabilityAcct | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| TaxGroupType | tinyint(3) | NO |  |
| ExpenseAccount | nvarchar(255) | YES |  |

### tblArOpenInvoice

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| CustId | nvarchar(10) | YES |  |
| InvcNum | nvarchar(15) | YES |  |
| CredMemNum | nvarchar(15) | YES |  |
| RecType | smallint(5) | YES |  |
| Status | tinyint(3) | YES |  |
| DistCode | nvarchar(6) | YES |  |
| TermsCode | nvarchar(6) | YES |  |
| TransDate | datetime | YES |  |
| DiscDueDate | datetime | YES |  |
| NetDueDate | datetime | YES |  |
| Amt | decimal(28,10) | YES |  |
| AmtFgn | decimal(28,10) | YES |  |
| DiscAmt | decimal(28,10) | YES |  |
| DiscAmtFgn | decimal(28,10) | YES |  |
| PmtMethodId | nvarchar(10) | YES |  |
| CheckNum | nvarchar(10) | YES |  |
| JobId | nvarchar(10) | YES |  |
| CurrencyId | nvarchar(6) | YES |  |
| ExchRate | decimal(28,10) | YES |  |
| GlPeriod | smallint(5) | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| PhaseId | nvarchar(10) | YES |  |
| ProjId | nvarchar(10) | YES |  |
| PostRun | nvarchar(14) | YES |  |
| TransId | nvarchar(8) | YES |  |
| GainLossStatus | smallint(5) | YES |  |
| CustPONum | nvarchar(25) | YES |  |
| SourceApp | tinyint(3) | YES |  |
| AgingPeriod | tinyint(3) | NO |  |
| InvoiceID | int(10) | YES |  |
| AppliedAmount | decimal(28,10) | NO |  |
| AppliedDiscount | decimal(28,10) | NO |  |
| GainLossAmount | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArPaymentACH

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| BankID | nvarchar(10) | YES |  |
| TransmitDate | datetime | YES |  |
| CustID | nvarchar(10) | YES |  |
| CustomerName | nvarchar(30) | YES |  |
| CustomerBankName | nvarchar(30) | YES |  |
| CustomerRoutingCode | nvarchar(9) | YES |  |
| CustomerAccountNumber | nvarchar(255) | YES |  |
| CustomerAcctType | tinyint(3) | NO |  |
| PaymentAmount | decimal(28,10) | NO |  |
| PaymentDate | datetime | YES |  |
| PostRun | nvarchar(14) | YES |  |
| TransID | nvarchar(8) | YES |  |
| TransactionType | tinyint(3) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArPmtMethod

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PmtMethodID | nvarchar(10) | NO |  |
| Desc | nvarchar(30) | YES |  |
| PmtType | smallint(5) | YES |  |
| GLAcctDebit | nvarchar(255) | YES |  |
| BankId | nvarchar(10) | YES |  |
| CustId | nvarchar(10) | YES |  |
| OpenDrawer | bit | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CurrencyID | nvarchar(6) | YES |  |
| Status | tinyint(3) | NO |  |
| MobileEnabled | bit | NO |  |
| MobileDescription | nvarchar(255) | YES |  |
| MobileImage | varbinary(-1) | YES |  |

### tblArRecurDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| RecurId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| LineSeq | int(10) | YES |  |
| LocId | nvarchar(10) | YES |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| Descr | nvarchar(255) | YES |  |
| CatId | nvarchar(2) | YES |  |
| TaxClass | tinyint(3) | NO |  |
| PriceId | nvarchar(10) | YES |  |
| PromoId | nvarchar(10) | YES |  |
| AcctCode | nvarchar(2) | YES |  |
| GLAcctSales | nvarchar(255) | YES |  |
| GLAcctCOGS | nvarchar(255) | YES |  |
| GLAcctInv | nvarchar(255) | YES |  |
| Quantity | decimal(28,10) | NO |  |
| Units | nvarchar(5) | YES |  |
| UnitPrice | decimal(28,10) | NO | Price per unit |
| UnitCost | decimal(28,10) | NO |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep1Pct | decimal(28,10) | NO |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep2Pct | decimal(28,10) | NO |  |
| UnitCommBasis | decimal(28,10) | YES |  |
| AddnlDescr | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CustomerPartNumber | nvarchar(255) | YES |  |

### tblArRecurHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| RecurId | nvarchar(8) | NO |  |
| RunCode | nvarchar(6) | NO |  |
| RecurType | tinyint(3) | NO |  |
| StartingDate | datetime | YES |  |
| EndingDate | datetime | YES |  |
| LocId | nvarchar(10) | YES |  |
| CurrencyId | nvarchar(6) | YES |  |
| CustId | nvarchar(10) | NO |  |
| SoldToId | nvarchar(10) | YES |  |
| CustLevel | nvarchar(10) | YES |  |
| ShipToId | nvarchar(10) | YES |  |
| ShipToName | nvarchar(30) | YES |  |
| ShipToAddr1 | nvarchar(30) | YES |  |
| ShipToAddr2 | nvarchar(60) | YES |  |
| ShipToCity | nvarchar(30) | YES | Shipping destination city |
| ShipToRegion | nvarchar(10) | YES |  |
| ShipToCountry | nvarchar(6) | YES |  |
| ShipToPostalCode | nvarchar(10) | YES |  |
| ShipNum | nvarchar(30) | YES |  |
| ShipVia | nvarchar(50) | YES |  |
| TermsCode | nvarchar(6) | NO |  |
| DistCode | nvarchar(6) | NO |  |
| TaxableYN | bit | NO |  |
| PoDate | datetime | YES |  |
| CustPoNum | nvarchar(25) | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep1Pct | decimal(28,10) | NO |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep2Pct | decimal(28,10) | NO |  |
| TaxClassFreight | tinyint(3) | NO |  |
| TaxGrpId | nvarchar(10) | NO |  |
| TaxClassMisc | tinyint(3) | NO |  |
| Freight | decimal(28,10) | NO |  |
| Misc | decimal(28,10) | NO |  |
| TaxAmtAdj | decimal(28,10) | NO |  |
| TaxAdj | tinyint(3) | NO |  |
| TaxLocAdj | nvarchar(10) | YES |  |
| TaxClassAdj | tinyint(3) | NO |  |
| BillType | tinyint(3) | NO |  |
| BillInterval | int(10) | NO |  |
| NextBillDate | datetime | YES |  |
| LastBillDate | datetime | YES |  |
| PmtMethodId | nvarchar(10) | YES |  |
| CCNum | nvarchar(255) | YES |  |
| CCHolder | nvarchar(30) | YES |  |
| CCExpire | datetime | YES |  |
| CCAuth | nvarchar(255) | YES |  |
| BankName | nvarchar(30) | YES |  |
| BankAcctNum | nvarchar(255) | YES |  |
| BankRoutingCode | nvarchar(9) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ShipToAttn | nvarchar(30) | YES |  |
| ShipMethod | nvarchar(6) | YES |  |
| ExtPmtActivityID | bigint(19) | YES |  |
| TaxGrpID2 | nvarchar(10) | YES |  |
| FreightTermID | bigint(19) | YES |  |
| FreightAccountNumber | nvarchar(255) | YES |  |
| DeliverySurcharge | bit | NO |  |
| ResidentialYN | bit | NO |  |
| GlobalLocationNumber | nvarchar(13) | YES |  |

### tblArRoute

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Route | nvarchar(16) | NO |  |
| Description | nvarchar(60) | YES | Item or line description |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArSalesAcct

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| AcctCode | nvarchar(2) | NO |  |
| Desc | nvarchar(35) | YES |  |
| GlAcctSales | nvarchar(255) | YES |  |
| GlAcctCOGS | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArSalesRep

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SalesRepID | nvarchar(3) | NO |  |
| Name | nvarchar(30) | YES |  |
| Addr1 | nvarchar(30) | YES |  |
| Addr2 | nvarchar(60) | YES |  |
| City | nvarchar(30) | YES |  |
| Region | nvarchar(10) | YES |  |
| Country | nvarchar(6) | YES |  |
| PostalCode | nvarchar(10) | YES |  |
| IntlPrefix | nvarchar(6) | YES |  |
| Phone | nvarchar(15) | YES |  |
| Fax | nvarchar(15) | YES |  |
| EmplId | nvarchar(11) | YES |  |
| RunCode | nvarchar(10) | YES |  |
| CommRate | decimal(28,10) | YES |  |
| PctOf | tinyint(3) | YES |  |
| BasedOn | tinyint(3) | YES |  |
| PayOnLineItems | bit | YES |  |
| PayOnSalesTax | bit | YES |  |
| PayOnFreight | bit | YES |  |
| PayOnMisc | bit | YES |  |
| PTDSales | decimal(28,10) | YES |  |
| YTDSales | decimal(28,10) | YES |  |
| LastSalesDate | datetime | YES |  |
| Email | nvarchar(255) | YES |  |
| Internet | nvarchar(255) | YES |  |
| PayVia | tinyint(3) | NO |  |
| EarnCode | nvarchar(3) | YES |  |
| VendorId | nvarchar(10) | YES | Vendor identifier (FK to vendor table) |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArSalesRepComm

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| SalesRepID | nvarchar(3) | NO |  |
| CommType | tinyint(3) | NO |  |
| RefID | nvarchar(24) | YES |  |
| CommRate | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArSalesRepSec

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| SalesRepID | nvarchar(3) | NO |  |
| SecSalesRepID | nvarchar(3) | NO |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArShipMethod

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ShipMethodID | nvarchar(6) | NO |  |
| Desc | nvarchar(50) | YES |  |
| OnlineTrackYn | bit | NO |  |
| InternetPath | nvarchar(255) | YES |  |
| HoldingCharacters | nvarchar(10) | YES |  |
| Additional1 | nvarchar(50) | YES |  |
| Additional2 | nvarchar(50) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ShipperID | bigint(19) | YES |  |
| MaxContainerValue | decimal(28,10) | YES |  |
| MaxContainerWeight | decimal(28,10) | YES |  |
| MaxShipValue | decimal(28,10) | YES |  |
| MaxShipWeight | decimal(28,10) | YES |  |
| ServiceCode | nvarchar(10) | YES |  |
| EDISCAC | nvarchar(4) | YES |  |
| Routed | tinyint(3) | YES |  |

### tblArShipTo

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| CustId | nvarchar(10) | NO |  |
| ShiptoId | nvarchar(10) | NO |  |
| ShiptoName | nvarchar(30) | YES |  |
| Addr1 | nvarchar(50) | YES |  |
| Addr2 | nvarchar(60) | YES |  |
| City | nvarchar(30) | YES |  |
| Region | nvarchar(10) | YES |  |
| Country | nvarchar(6) | YES |  |
| PostalCode | nvarchar(10) | YES |  |
| IntlPrefix | nvarchar(6) | YES |  |
| Phone | nvarchar(15) | YES |  |
| Fax | nvarchar(15) | YES |  |
| Attn | nvarchar(30) | YES |  |
| ShipVia | nvarchar(50) | YES |  |
| TaxLocID | nvarchar(10) | YES |  |
| TerrId | nvarchar(10) | YES |  |
| DistCode | nvarchar(6) | YES |  |
| Email | nvarchar(255) | YES |  |
| Internet | nvarchar(255) | YES |  |
| AddressType | tinyint(3) | YES |  |
| Phone1 | nvarchar(15) | YES |  |
| Phone2 | nvarchar(15) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep1PctInvc | decimal(28,10) | NO |  |
| Rep2PctInvc | decimal(28,10) | NO |  |
| ShipMethod | nvarchar(6) | YES |  |
| TaxGrpId2 | nvarchar(10) | YES |  |
| FreightTermID | bigint(19) | YES |  |
| FreightAccountNumber | nvarchar(255) | YES |  |
| DeliverySurcharge | bit | NO |  |
| ResidentialYN | bit | NO |  |
| GlobalLocationNumber | nvarchar(13) | YES |  |
| EDIShipToCode | nvarchar(50) | YES |  |
| EDIDfltLocId | nvarchar(10) | YES |  |
| EDIShipLeadDays | int(10) | YES |  |
| LongitudeCoordinates | decimal(28,10) | YES |  |
| LatitudeCoordinates | decimal(28,10) | YES |  |
| ValidAddress | bit | NO |  |

### tblArTermsCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TermsCode | nvarchar(6) | NO |  |
| Desc | nvarchar(15) | YES |  |
| DiscPct | decimal(28,10) | YES |  |
| DiscDayOfMonth | bit | YES |  |
| DiscDays | smallint(5) | YES |  |
| DiscMinDays | smallint(5) | YES |  |
| NetDueDays | smallint(5) | YES |  |
| NetDueDayOfMonth | bit | YES |  |
| NetDueMinDays | smallint(5) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArTransCat

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SalesCatId | nvarchar(3) | NO |  |
| ItemCatId | nvarchar(3) | NO |  |
| Desc | nvarchar(35) | YES |  |
| GlAcctSales | nvarchar(255) | NO |  |
| GlAcctCOGS | nvarchar(255) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblArTransDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransID | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| ItemJob | tinyint(3) | YES |  |
| WhseId | nvarchar(10) | YES |  |
| PartId | nvarchar(24) | YES |  |
| JobId | nvarchar(10) | YES |  |
| PhaseId | nvarchar(10) | YES |  |
| JobCompleteYN | bit | YES |  |
| Desc | nvarchar(255) | YES |  |
| LottedYn | bit | YES |  |
| PartType | tinyint(3) | YES |  |
| AddnlDesc | nvarchar(-1) | YES |  |
| CatId | nvarchar(2) | YES |  |
| TaxClass | tinyint(3) | YES |  |
| AcctCode | nvarchar(2) | YES |  |
| GLAcctSales | nvarchar(255) | YES |  |
| GLAcctCOGS | nvarchar(255) | YES |  |
| GLAcctInv | nvarchar(255) | YES |  |
| QtyOrdSell | decimal(28,10) | YES |  |
| UnitsSell | nvarchar(5) | YES |  |
| UnitsBase | nvarchar(5) | YES |  |
| QtyShipBase | decimal(28,10) | YES |  |
| QtyShipSell | decimal(28,10) | YES |  |
| QtyBackordSell | decimal(28,10) | YES |  |
| PriceCode | nvarchar(10) | YES |  |
| UnitPriceSell | decimal(28,10) | YES |  |
| UnitCostSell | decimal(28,10) | YES |  |
| UnitPriceSellFgn | decimal(28,10) | YES |  |
| UnitCostSellFgn | decimal(28,10) | YES |  |
| PriceExt | decimal(28,10) | YES |  |
| PriceExtFgn | decimal(28,10) | YES |  |
| CostExtFgn | decimal(28,10) | YES |  |
| CostExt | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| ExtCost | decimal(28,10) | YES |  |
| ExtFinalInc | decimal(28,10) | YES |  |
| ExtOrigInc | decimal(28,10) | YES |  |
| TransHistId | nvarchar(10) | YES |  |
| TaskId | nvarchar(10) | YES |  |
| PhaseName | nvarchar(30) | YES |  |
| ProjName | nvarchar(30) | YES |  |
| ExtFinalIncFgn | decimal(28,10) | YES |  |
| TaskName | nvarchar(30) | YES |  |
| QtySeqNum | int(10) | YES |  |
| ReqShipDate | datetime | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep1Pct | decimal(28,10) | YES |  |
| Rep1CommRate | decimal(28,10) | YES |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep2Pct | decimal(28,10) | YES |  |
| Rep2CommRate | decimal(28,10) | YES |  |
| UnitCommBasis | decimal(28,10) | YES |  |
| UnitCommBasisFgn | decimal(28,10) | YES |  |
| PriceAdjType | tinyint(3) | YES |  |
| PriceAdjPct | decimal(28,10) | YES |  |
| PriceAdjAmt | decimal(28,10) | YES |  |
| PriceAdjAmtFgn | decimal(28,10) | YES |  |
| UnitPriceSellBasis | decimal(28,10) | YES |  |
| UnitPriceSellBasisFgn | decimal(28,10) | YES |  |
| ZeroPrint | bit | YES |  |
| LineSeq | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CustomerPartNumber | nvarchar(255) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| QtySeqNum_Ext | int(10) | YES |  |
| QtyStatus | int(10) | YES |  |
| QuantityID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblArTransHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| TransType | smallint(5) | YES |  |
| VoidYn | bit | NO |  |
| BatchId | nvarchar(6) | NO |  |
| CustId | nvarchar(10) | NO |  |
| ShipToID | nvarchar(10) | YES |  |
| ShipToName | nvarchar(30) | YES |  |
| ShipToAddr1 | nvarchar(50) | YES |  |
| ShipToAddr2 | nvarchar(60) | YES |  |
| ShipToCity | nvarchar(30) | YES | Shipping destination city |
| ShipToRegion | nvarchar(10) | YES |  |
| ShipToCountry | nvarchar(6) | YES |  |
| ShipToPostalCode | nvarchar(10) | YES |  |
| ShipVia | nvarchar(50) | YES |  |
| TermsCode | nvarchar(6) | NO |  |
| TaxableYN | bit | YES |  |
| InvcNum | nvarchar(15) | YES |  |
| OrgInvcNum | nvarchar(15) | YES |  |
| OrgInvoiceID | int(10) | YES |  |
| WhseId | nvarchar(10) | YES |  |
| OrderDate | datetime | YES | Date order was placed |
| ShipNum | nvarchar(30) | YES |  |
| ShipDate | datetime | YES | Date order was shipped |
| InvcDate | datetime | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep1Pct | decimal(28,10) | YES |  |
| Rep1CommRate | decimal(28,10) | YES |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep2Pct | decimal(28,10) | YES |  |
| Rep2CommRate | decimal(28,10) | YES |  |
| TaxOnFreight | bit | YES |  |
| TaxClassFreight | tinyint(3) | YES |  |
| TaxClassMisc | tinyint(3) | YES |  |
| PostDate | datetime | YES |  |
| GLPeriod | smallint(5) | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| TaxGrpID | nvarchar(10) | NO |  |
| TaxSubtotal | decimal(28,10) | YES |  |
| NonTaxSubtotal | decimal(28,10) | YES |  |
| SalesTax | decimal(28,10) | YES |  |
| Freight | decimal(28,10) | YES |  |
| Misc | decimal(28,10) | YES |  |
| TotCost | decimal(28,10) | YES |  |
| TaxSubtotalFgn | decimal(28,10) | YES |  |
| NonTaxSubtotalFgn | decimal(28,10) | YES |  |
| SalesTaxFgn | decimal(28,10) | YES |  |
| FreightFgn | decimal(28,10) | YES |  |
| MiscFgn | decimal(28,10) | YES |  |
| TotCostFgn | decimal(28,10) | YES |  |
| PrintStatus | tinyint(3) | YES |  |
| CustPONum | nvarchar(25) | YES |  |
| DistCode | nvarchar(6) | NO |  |
| CurrencyID | nvarchar(6) | NO |  |
| ExchRate | decimal(28,10) | YES |  |
| DiscDueDate | datetime | YES |  |
| NetDueDate | datetime | YES |  |
| DiscAmt | decimal(28,10) | YES |  |
| DiscAmtFgn | decimal(28,10) | YES |  |
| TaxAmtAdj | decimal(28,10) | YES |  |
| TaxAmtAdjFgn | decimal(28,10) | YES |  |
| TaxAdj | tinyint(3) | YES |  |
| TaxLocAdj | nvarchar(10) | YES |  |
| TaxClassAdj | tinyint(3) | YES |  |
| SourceId | uniqueidentifier | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ShipToAttn | nvarchar(30) | YES |  |
| ShipMethod | nvarchar(6) | YES |  |
| TaxGrpID2 | nvarchar(10) | YES |  |
| LongitudeCoordinates | decimal(28,10) | YES |  |
| LatitudeCoordinates | decimal(28,10) | YES |  |
| ValidAddress | bit | NO |  |
| GeneralDelivery | bit | NO |  |
| Hold | bit | NO |  |

### tblArTransLot

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtyFilled | decimal(28,10) | YES |  |
| QtyBkord | decimal(28,10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| QtySeqNum_Ext | int(10) | YES |  |
| QtyStatus | int(10) | YES |  |
| QuantityID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblArTransPmt

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PmtNum | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| DepositId | nvarchar(6) | NO |  |
| LinkId | int(10) | NO |  |
| PmtMethodId | nvarchar(10) | NO |  |
| PmtDate | datetime | YES |  |
| PmtAmt | decimal(28,10) | YES |  |
| PmtAmtFgn | decimal(28,10) | YES |  |
| CurrencyId | nvarchar(6) | NO |  |
| ExchRate | decimal(28,10) | YES |  |
| CalcGainLoss | decimal(28,10) | YES |  |
| GlAcctGainLoss | nvarchar(255) | YES |  |
| GlAcctReceivables | nvarchar(255) | YES |  |
| GlPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| CheckNum | nvarchar(10) | YES |  |
| CcNum | nvarchar(255) | YES |  |
| CcHolder | nvarchar(30) | YES |  |
| CcExpire | datetime | YES |  |
| CcAuth | nvarchar(255) | YES |  |
| CcSecCode | nvarchar(6) | YES |  |
| BankName | nvarchar(30) | YES |  |
| BankRoutingCode | nvarchar(9) | YES |  |
| BankAcctNum | nvarchar(255) | YES |  |
| Note | nvarchar(25) | YES |  |
| PostedYn | bit | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ExtPmtActivityID | bigint(19) | YES |  |

### tblArTransSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| PriceUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| PriceUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CostUnitACV | decimal(28,10) | NO |  |
| HistorySerID | bigint(19) | YES |  |

### tblArTransTax

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| TaxLocID | nvarchar(10) | NO |  |
| TaxClass | tinyint(3) | NO |  |
| Level | tinyint(3) | YES |  |
| TaxAmt | decimal(28,10) | YES |  |
| TaxAmtFgn | decimal(28,10) | YES |  |
| Taxable | decimal(28,10) | YES |  |
| TaxableFgn | decimal(28,10) | YES |  |
| NonTaxable | decimal(28,10) | YES |  |
| NonTaxableFgn | decimal(28,10) | YES |  |
| LiabilityAcct | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| TaxGroupType | tinyint(3) | NO |  |
| ExpenseAccount | nvarchar(255) | YES |  |

### tblGlAcctClass

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| AcctClassId | smallint(5) | NO |  |
| Desc | nvarchar(30) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAcctDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| AcctId | nvarchar(255) | NO |  |
| Year | smallint(5) | NO |  |
| Period | smallint(5) | NO | Fiscal period (month 1-12) |
| Actual | decimal(28,3) | NO |  |
| ActualBase | decimal(28,3) | NO |  |
| Budget | decimal(28,3) | NO |  |
| Forecast | decimal(28,3) | NO |  |
| Balance | decimal(28,3) | NO | Account balance |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAcctDtlBudFrcst

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| BFAcctDtlRef | int(10) | NO |  |
| AcctID | nvarchar(255) | NO |  |
| BFRef | int(10) | NO |  |
| GlPeriod | smallint(5) | NO |  |
| GlYear | smallint(5) | NO |  |
| Amount | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAcctHdr

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| AcctId | nvarchar(255) | NO |  |
| Desc | nvarchar(30) | YES |  |
| AcctTypeId | smallint(5) | YES |  |
| BalType | smallint(5) | YES |  |
| ClearToAcct | nvarchar(255) | YES |  |
| ClearToStep | tinyint(3) | YES |  |
| ConsolToAcct | nvarchar(255) | YES |  |
| ConsolToStep | tinyint(3) | YES |  |
| Status | tinyint(3) | NO |  |
| CurrencyID | nvarchar(6) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAcctMask

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| CompId | nvarchar(3) | NO |  |
| CurYear | smallint(5) | YES |  |
| MaskFormat | nvarchar(512) | YES |  |
| MaskInput | nvarchar(512) | YES |  |
| NumSegs | tinyint(3) | YES |  |
| FillChar | nvarchar(1) | YES |  |
| Case | nvarchar(1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAcctMaskSegment

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Number | int(10) | NO |  |
| Mask | nvarchar(12) | YES |  |
| Length | tinyint(3) | NO |  |
| Description | nvarchar(20) | YES | Item or line description |
| Abbreviation | nvarchar(4) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAcctType

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| AcctTypeId | smallint(5) | NO |  |
| Desc | nvarchar(30) | YES |  |
| AcctClassId | smallint(5) | NO |  |
| AcctCode | smallint(5) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocCompDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SegType | nvarchar(2) | NO |  |
| SegId | nvarchar(255) | NO |  |
| ToCompId | nchar(3) | NO |  |
| AcctIdCredit | nvarchar(255) | NO |  |
| AcctIdDebit | nvarchar(255) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocCompHdr

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| SegType | nvarchar(2) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| AcctId | nvarchar(255) | NO |  |
| AllocToAcctId | nvarchar(255) | NO |  |
| AllocPct | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocHdr

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| AcctId | nvarchar(255) | NO |  |
| Desc | nvarchar(30) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocPdCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| Description | nvarchar(255) | NO | Item or line description |
| Status | tinyint(3) | NO |  |
| EffectiveDate | datetime | YES |  |
| ExpirationDate | datetime | YES |  |
| SourceType | tinyint(3) | NO |  |
| DistType | tinyint(3) | NO |  |
| RecipientType | tinyint(3) | NO |  |
| AllocBasis | tinyint(3) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocPdCodeDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| AllocCodeID | bigint(19) | NO |  |
| DetailType | tinyint(3) | NO |  |
| Sequence | bigint(19) | NO |  |
| AccountID | nvarchar(255) | NO |  |
| AltAccountID | nvarchar(255) | YES |  |
| AllocType | tinyint(3) | YES |  |
| AllocAmount | decimal(28,10) | YES |  |
| AllocLimit | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocPdCodeSegment

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| AllocCodeID | bigint(19) | NO |  |
| DetailType | tinyint(3) | NO |  |
| Sequence | bigint(19) | NO |  |
| SegmentID | nvarchar(12) | NO |  |
| AltSegmentID | nvarchar(12) | YES |  |
| AllocType | tinyint(3) | YES |  |
| AllocAmount | decimal(28,10) | YES |  |
| AllocLimit | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocPdGroup

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| Description | nvarchar(255) | NO | Item or line description |
| Status | tinyint(3) | NO |  |
| EffectiveDate | datetime | YES |  |
| ExpirationDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocPdGroupCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| AllocGroupID | bigint(19) | NO |  |
| AllocCodeID | bigint(19) | NO |  |
| Sequence | bigint(19) | NO |  |
| UsageType | tinyint(3) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocTransDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransAllocId | nvarchar(10) | NO |  |
| Counter | int(10) | NO |  |
| Segments | nvarchar(255) | YES |  |
| AllocPct | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlAllocTransHdr

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransAllocId | nvarchar(10) | NO |  |
| Desc | nvarchar(30) | YES |  |
| ExpDate | datetime | YES |  |
| SegmentFlags | nvarchar(255) | NO |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |

### tblGlGainLoss

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | int(10) | NO |  |
| EntryDate | datetime | YES |  |
| TransDate | datetime | YES |  |
| PostRun | nvarchar(14) | YES |  |
| AcctIDOffset | nvarchar(255) | NO |  |
| AcctIDGainLoss | nvarchar(255) | NO |  |
| AmountOffset | decimal(28,3) | YES |  |
| AmountGainLoss | decimal(28,3) | YES |  |
| AmountBase | decimal(28,3) | YES |  |
| FiscalPeriod | smallint(5) | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| FunctionID | nvarchar(10) | YES |  |
| SourceCode | nvarchar(2) | YES |  |
| LinkPostRun | nvarchar(14) | YES |  |
| LinkID | nvarchar(15) | YES |  |
| LinkIDSub | nvarchar(15) | YES |  |
| LinkIDSubLine | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlJrnl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| EntryNum | int(10) | NO |  |
| CompId | nvarchar(3) | YES |  |
| EntryDate | datetime | YES |  |
| TransDate | datetime | YES |  |
| PostedYn | smallint(5) | YES |  |
| Desc | nvarchar(512) | YES |  |
| SourceCode | nvarchar(2) | YES |  |
| Reference | nvarchar(15) | YES |  |
| AcctId | nvarchar(255) | NO |  |
| DebitAmt | decimal(28,3) | YES |  |
| CreditAmt | decimal(28,3) | YES |  |
| Period | smallint(5) | YES | Fiscal period (month 1-12) |
| Year | smallint(5) | YES |  |
| AllocateYn | bit | YES |  |
| ChkRecon | bit | YES |  |
| CashFlow | bit | YES |  |
| LinkID | nvarchar(255) | YES |  |
| LinkIDSub | nvarchar(15) | YES |  |
| LinkIDSubLine | int(10) | YES |  |
| PostRun | nvarchar(14) | YES |  |
| ExchRate | decimal(28,18) | YES |  |
| CurrencyID | nvarchar(6) | YES |  |
| DebitAmtFgn | decimal(28,3) | NO |  |
| CreditAmtFgn | decimal(28,3) | NO |  |
| URG | bit | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlJrnlHist

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| EntryNum | int(10) | YES |  |
| CompId | nvarchar(3) | YES |  |
| EntryDate | datetime | YES |  |
| TransDate | datetime | YES |  |
| PostedYn | smallint(5) | YES |  |
| Desc | nvarchar(512) | YES |  |
| SourceCode | nvarchar(2) | YES |  |
| Reference | nvarchar(15) | YES |  |
| AcctId | nvarchar(255) | YES |  |
| DebitAmt | decimal(28,3) | YES |  |
| CreditAmt | decimal(28,3) | YES |  |
| Period | smallint(5) | YES | Fiscal period (month 1-12) |
| Year | smallint(5) | YES |  |
| AllocateYn | bit | YES |  |
| ChkRecon | bit | YES |  |
| CashFlow | bit | YES |  |
| LinkID | nvarchar(255) | YES |  |
| LinkIDSub | nvarchar(15) | YES |  |
| LinkIDSubLine | int(10) | YES |  |
| PostRun | nvarchar(14) | YES |  |
| ExchRate | decimal(28,18) | YES |  |
| CurrencyID | nvarchar(6) | YES |  |
| DebitAmtFgn | decimal(28,3) | NO |  |
| CreditAmtFgn | decimal(28,3) | NO |  |
| URG | bit | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlRecurDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| GroupId | nvarchar(10) | NO |  |
| LineNum | real(24) | NO |  |
| AcctNum | nvarchar(255) | NO |  |
| Desc | nvarchar(30) | YES |  |
| DebitAmt | decimal(28,3) | YES |  |
| CreditAmt | decimal(28,3) | YES |  |
| Alloc | bit | YES |  |
| SourceCode | nvarchar(2) | YES |  |
| Reference | nvarchar(15) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlRecurHdr

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| GroupId | nvarchar(10) | NO |  |
| Desc | nvarchar(25) | YES |  |
| Template | bit | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlSegment

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Number | int(10) | NO |  |
| Id | nvarchar(12) | NO |  |
| Description | nvarchar(25) | YES | Item or line description |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblGlTrans

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | uniqueidentifier | NO |  |
| EntryDate | datetime | NO |  |
| TransDate | datetime | NO |  |
| Descr | nvarchar(30) | YES |  |
| SourceCode | nvarchar(2) | YES |  |
| Reference | nvarchar(15) | YES |  |
| AcctId | nvarchar(255) | YES |  |
| CurrencyId | nvarchar(6) | NO |  |
| ExchRate | decimal(28,18) | NO |  |
| DebitAmountFgn | decimal(28,3) | NO |  |
| CreditAmountFgn | decimal(28,3) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| FiscalPeriod | smallint(5) | NO |  |
| AllocateYn | bit | NO |  |
| ChkRecon | bit | NO |  |
| CashFlow | bit | NO |  |
| UserId | nvarchar(20) | NO |  |
| AllocParentId | uniqueidentifier | YES |  |
| LineSequence | int(10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| BatchId | nvarchar(6) | NO |  |

### tblInABCClass

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ABCClassCode | nvarchar(10) | NO |  |
| Description | nvarchar(255) | YES | Item or line description |
| SeqNum | int(10) | NO |  |
| QtyPct | decimal(28,10) | NO |  |
| CountPerYear | int(10) | NO |  |
| ResetYn | bit | NO |  |
| AlwaysCountYn | bit | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInABCClassSettings

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| ABCClassCode | nvarchar(10) | NO |  |
| ABCType | tinyint(3) | NO |  |
| RefID | nvarchar(255) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInAllergen

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Allergen | nvarchar(20) | NO |  |
| AllergenGroup | nvarchar(20) | YES |  |
| Description | nvarchar(35) | YES | Item or line description |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInAttribute

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Attribute | nvarchar(40) | NO |  |
| Description | nvarchar(60) | YES | Item or line description |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInBOLContainer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Type | nvarchar(10) | NO |  |
| Descr | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInBuyerPlanner

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| BuyerPlannerID | nvarchar(10) | NO |  |
| Description | nvarchar(255) | YES | Item or line description |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInChemical

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Chemical | nvarchar(40) | NO |  |
| Description | nvarchar(255) | YES | Item or line description |
| CasNo | nvarchar(20) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInClassCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ClassCode | nvarchar(6) | NO |  |
| Description | nvarchar(60) | YES | Item or line description |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInClassQuotePrice

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ClassCode | nvarchar(6) | NO |  |
| PriceLevel | int(10) | NO |  |
| PricePercentage | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInCOGSAdjustment

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| FunctionID | uniqueidentifier | NO |  |
| TransKey | nvarchar(255) | NO |  |
| GroupKey | nvarchar(255) | NO |  |
| AdjustAmount | decimal(28,10) | NO |  |
| AdjustAmountACV | decimal(28,10) | NO |  |
| TransDate | datetime | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| FiscalPeriod | smallint(5) | NO |  |
| TransID | nvarchar(255) | NO |  |
| SourceID | nvarchar(10) | YES |  |
| AppID | nvarchar(10) | NO |  |
| IsTransDeleted | bit | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInGLAcct

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| GLAcctCode | nvarchar(2) | NO |  |
| Descr | nvarchar(35) | YES |  |
| GLAcctSales | nvarchar(255) | YES |  |
| GLAcctCogs | nvarchar(255) | YES |  |
| GLAcctInv | nvarchar(255) | YES |  |
| GLAcctWip | nvarchar(255) | YES |  |
| GLAcctInvAdj | nvarchar(255) | YES |  |
| GLAcctCogsAdj | nvarchar(255) | YES |  |
| GLAcctPurchPriceVar | nvarchar(255) | YES |  |
| GLAcctStandCostVar | nvarchar(255) | YES |  |
| GLAcctPhyCountAdj | nvarchar(255) | YES |  |
| GLAcctXferCost | nvarchar(255) | YES |  |
| GLAcctInTransit | nvarchar(255) | YES |  |
| GLAcctAccrual | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInHazMat

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| HMRef | int(10) | NO |  |
| HMCode | nvarchar(6) | NO |  |
| Descr | nvarchar(300) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInHistDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| HistSeqNum | int(10) | NO |  |
| HistSeqNum_Rcpt | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| ItemType | tinyint(3) | YES |  |
| LottedYN | bit | YES |  |
| TransType | tinyint(3) | YES |  |
| SumYear | smallint(5) | YES |  |
| SumPeriod | smallint(5) | YES |  |
| GLPeriod | smallint(5) | YES |  |
| AppId | nvarchar(10) | NO |  |
| BatchId | nvarchar(6) | YES |  |
| TransId | nvarchar(255) | YES |  |
| RefId | nvarchar(15) | YES |  |
| SrceID | nvarchar(10) | YES |  |
| EntryDate | datetime | YES |  |
| TransDate | datetime | YES |  |
| Uom | nvarchar(5) | YES |  |
| UomBase | nvarchar(5) | YES |  |
| ConvFactor | decimal(28,10) | NO |  |
| Qty | decimal(28,10) | NO |  |
| CostExt | decimal(28,10) | NO |  |
| CostStd | decimal(28,10) | NO |  |
| PriceExt | decimal(28,10) | NO |  |
| CostUnit | decimal(28,10) | NO |  |
| PriceUnit | decimal(28,10) | NO |  |
| Source | tinyint(3) | NO |  |
| Qty_Invc | decimal(28,10) | NO |  |
| CostExt_Invc | decimal(28,10) | NO |  |
| DropShipYn | bit | NO |  |
| LotNum | nvarchar(16) | YES |  |
| CF | xml(-1) | YES |  |
| CostExtACV | decimal(28,10) | NO |  |
| CostUnitACV | decimal(28,10) | NO |  |
| DeleteDate | datetime | YES |  |
| EnteredBy | nvarchar(20) | YES |  |
| PostRun | nvarchar(14) | YES |  |
| PreAvgCost | decimal(28,10) | YES |  |
| PreAvgCostACV | decimal(28,10) | YES |  |
| PreQtyOnHand | decimal(28,10) | YES |  |
| Status | tinyint(3) | NO |  |
| ID | bigint(19) | NO |  |

### tblInHistQcStatus

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| Lotnum | nvarchar(16) | YES |  |
| Sernum | nvarchar(35) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocAID | nvarchar(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| ExtLocBID | nvarchar(10) | YES |  |
| ReferenceId | nvarchar(15) | YES |  |
| EntryDate | datetime | NO |  |
| Qty | decimal(28,10) | NO |  |
| ReasonCode | nvarchar(15) | NO |  |
| StatusFrom | smallint(5) | YES |  |
| StatusTo | smallint(5) | YES |  |
| UID | nvarchar(20) | NO |  |
| HostId | nvarchar(20) | NO |  |
| CF | xml(-1) | YES |  |

### tblInHistSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| HistSeqNum | int(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| SumYear | smallint(5) | YES |  |
| SumPeriod | smallint(5) | YES |  |
| GLPeriod | smallint(5) | YES |  |
| InvcNum | nvarchar(15) | YES |  |
| DateOrder | datetime | YES |  |
| DateInvc | datetime | YES |  |
| DateRcpt | datetime | YES |  |
| DateShip | datetime | YES |  |
| CostUnit | decimal(28,10) | NO |  |
| PriceUnit | decimal(28,10) | NO |  |
| Cmnt | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| CostUnitACV | decimal(28,10) | NO |  |
| ID | bigint(19) | NO |  |

### tblInItem
_Inventory item master with product details and costs_

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| Descr | nvarchar(35) | YES |  |
| SuperId | nvarchar(24) | YES |  |
| ItemType | tinyint(3) | YES |  |
| ItemStatus | tinyint(3) | YES |  |
| ProductLine | nvarchar(12) | YES |  |
| SalesCat | nvarchar(2) | YES |  |
| PriceId | nvarchar(10) | YES |  |
| TaxClass | tinyint(3) | YES |  |
| UomBase | nvarchar(5) | YES |  |
| UomDflt | nvarchar(5) | YES |  |
| LottedYN | bit | YES |  |
| AutoReorderYN | bit | YES |  |
| KittedYN | smallint(5) | YES |  |
| ResaleYN | bit | YES |  |
| PictId | nvarchar(10) | YES |  |
| UsrFld1 | nvarchar(12) | YES |  |
| UsrFld2 | nvarchar(12) | YES |  |
| UsrFld3 | nvarchar(12) | YES |  |
| UsrFld4 | nvarchar(12) | YES |  |
| HMRef | int(10) | YES |  |
| CostMethodOverride | tinyint(3) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CommodityCode | nvarchar(25) | YES |  |

### tblInItemAddlDescr

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| AddlDescr | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemAlias

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| AliasID | nvarchar(24) | NO |  |
| AliasType | tinyint(3) | NO |  |
| RefID | nvarchar(20) | NO |  |
| ItemID | nvarchar(24) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemAllergen

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| Allergen | nvarchar(20) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemAlt

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| AltItemId | nvarchar(24) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| DateStart | datetime | YES |  |
| DateEnd | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemAttribute

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| Attribute | nvarchar(40) | NO |  |
| AttributePct | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemBulkPackage

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| ItemBulkPackageId | nvarchar(24) | NO |  |
| Units | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemChemical

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| Chemical | nvarchar(40) | NO |  |
| ChemicalPct | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemCode | nvarchar(2) | NO |  |
| Description | nvarchar(60) | YES | Item or line description |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemCodeQuotePrice

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemCode | nvarchar(2) | NO |  |
| PriceLevel | int(10) | NO |  |
| PricePercentage | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemCustDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | bigint(19) | NO |  |
| ItemCustId | bigint(19) | NO |  |
| Uom | nvarchar(5) | NO |  |
| MinOrderQty | decimal(28,10) | NO |  |
| OrderIncrement | decimal(28,10) | NO |  |
| StartDate | datetime | YES |  |
| EndDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemCustHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | bigint(19) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| CustId | nvarchar(10) | NO |  |
| Status | tinyint(3) | NO |  |
| LeadTime | decimal(28,10) | NO |  |
| DefaultUom | nvarchar(5) | NO |  |
| PartNumber | nvarchar(255) | YES |  |
| Description | nvarchar(35) | YES | Item or line description |
| Notes | nvarchar(-1) | YES |  |
| PackageType | nvarchar(15) | YES |  |
| DoNotUpdateYN | bit | YES |  |
| SDSDocLink | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemLabel

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| LabelType | tinyint(3) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| Uom | nvarchar(5) | YES |  |
| LabelId | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemLoc

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| GLAcctCode | nvarchar(2) | YES |  |
| ItemLocStatus | tinyint(3) | YES |  |
| CostStd | decimal(28,10) | YES |  |
| CostAvg | decimal(28,10) | YES |  |
| CostBase | decimal(28,10) | YES |  |
| CostLast | decimal(28,10) | YES |  |
| CostLandedLast | decimal(28,10) | YES |  |
| CarrCostPct | decimal(28,10) | YES |  |
| OrderCostAmt | decimal(28,10) | YES |  |
| QtySafetyStock | decimal(28,10) | YES |  |
| QtyOrderPoint | decimal(28,10) | YES |  |
| QtyOnHandMax | decimal(28,10) | YES |  |
| QtyOrderMin | decimal(28,10) | YES |  |
| Eoq | decimal(28,10) | YES |  |
| EoqType | tinyint(3) | YES |  |
| ForecastId | nvarchar(10) | YES |  |
| SafetyStockType | tinyint(3) | YES |  |
| OrderPointType | tinyint(3) | YES |  |
| DateLastSale | datetime | YES |  |
| DateLastPurch | datetime | YES |  |
| DateLastSaleRet | datetime | YES |  |
| DateLastPurchRet | datetime | YES |  |
| DateLastXfer | datetime | YES |  |
| DateLastAdj | datetime | YES |  |
| DateLastBuild | datetime | YES |  |
| DateLastMatReq | datetime | YES |  |
| DfltLeadTime | decimal(28,10) | YES |  |
| DfltBinNum | nvarchar(10) | YES |  |
| DfltVendId | nvarchar(10) | YES |  |
| DfltPriceId | nvarchar(10) | YES |  |
| PriceAdjType | tinyint(3) | YES |  |
| PriceAdjBase | tinyint(3) | YES |  |
| PriceAdjAmt | decimal(28,10) | YES |  |
| OrderQtyUom | nvarchar(5) | NO |  |
| ABCClass | nvarchar(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CurrencyIDACV | nvarchar(6) | YES |  |
| CostStdACV | decimal(28,10) | NO |  |
| CostAvgACV | decimal(28,10) | NO |  |
| CostBaseACV | decimal(28,10) | NO |  |
| CostLastACV | decimal(28,10) | NO |  |
| CostLandedLastACV | decimal(28,10) | NO |  |
| PrepLeadTime | decimal(28,10) | NO |  |
| ProcurMethod | tinyint(3) | NO |  |
| BuyerPlanner | nvarchar(10) | YES |  |

### tblInItemLocABCCalc

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| UomDflt | nvarchar(5) | YES |  |
| QtyOnHand | decimal(28,10) | YES |  |
| OriginalABCClass | nvarchar(10) | YES |  |
| ABCClass | nvarchar(10) | YES |  |
| TotalOnHandValue | decimal(28,10) | YES |  |
| UsageQty | decimal(28,10) | YES |  |
| MoveQty | decimal(28,10) | YES |  |
| TotalQty | decimal(28,10) | YES |  |
| TotalValue | decimal(28,10) | YES |  |
| TotalValuePct | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemLocBin

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| BinNum | nvarchar(10) | NO |  |
| LastCountBatchId | nvarchar(6) | YES |  |
| LastCountQty | decimal(28,10) | YES |  |
| LastCountUom | nvarchar(5) | YES |  |
| LastCountDate | datetime | YES |  |
| LastCountTagNum | nvarchar(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemLocLot

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| LotNum | nvarchar(16) | NO |  |
| LotStatus | tinyint(3) | YES |  |
| InitialDate | datetime | YES |  |
| ExpDate | datetime | YES |  |
| VendID | nvarchar(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemLocRT

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| RTItemId | int(10) | NO |  |
| RTItemName | nvarchar(255) | YES |  |
| QtyType | nvarchar(255) | YES |  |
| RTUnit | nvarchar(255) | YES |  |
| StrainId | int(10) | YES |  |
| StrainName | nvarchar(255) | YES |  |
| CategoryName | nvarchar(255) | YES |  |
| CategoryType | nvarchar(255) | YES |  |
| CbdPercent | decimal(28,10) | YES |  |
| CbdContent | decimal(28,10) | YES |  |
| ThcPercent | decimal(28,10) | YES |  |
| ThcContent | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemLocUomPrice

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| Uom | nvarchar(5) | NO |  |
| BrkId | nvarchar(10) | YES |  |
| PriceAvg | decimal(28,10) | YES |  |
| PriceMin | decimal(28,10) | YES |  |
| PriceList | decimal(28,10) | YES |  |
| PriceBase | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CurrencyID | nvarchar(6) | NO |  |

### tblInItemLocVend

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| VendId | nvarchar(10) | NO |  |
| VendName | nvarchar(30) | YES |  |
| VendItemId | nvarchar(24) | YES |  |
| LastPOUnitCost | decimal(28,10) | NO |  |
| LastPODate | datetime | YES |  |
| LastPOQty | decimal(28,10) | NO |  |
| LastPOConvFactor | decimal(28,10) | NO |  |
| LastPOOrderNum | nvarchar(25) | YES |  |
| LastPOUom | nvarchar(5) | YES |  |
| LeadTime | decimal(28,10) | NO |  |
| BrkId | nvarchar(10) | YES |  |
| CurrencyID | nvarchar(6) | YES |  |
| ExchRate | decimal(28,10) | NO |  |
| LandedCostID | nvarchar(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemLot

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LotNum | nvarchar(16) | NO |  |
| QcComplete | bit | YES |  |
| RetestDate | datetime | YES |  |
| MFGDate | datetime | YES |  |
| VendorLotNum | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemLotPhysProperty

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LotNum | nvarchar(16) | NO |  |
| PropertyNumber | int(10) | NO |  |
| PropertyValue | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemPhysProperty

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| PropertyNumber | int(10) | NO |  |
| PropertyValue | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemPict

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PictId | nvarchar(10) | NO |  |
| PictType | tinyint(3) | NO |  |
| PictItem | varbinary(-1) | YES |  |
| ImageURL | nvarchar(255) | YES |  |
| Descr | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| SerNum | nvarchar(35) | NO |  |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| SerNumStatus | tinyint(3) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| PriceUnit | decimal(28,10) | YES |  |
| InitialDate | datetime | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| Source | tinyint(3) | NO |  |
| CostSell | decimal(28,10) | NO |  |
| CostAdjPosted | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CostUnitACV | decimal(28,10) | NO |  |
| CostSellACV | decimal(28,10) | NO |  |
| CostAdjPostedACV | decimal(28,10) | NO |  |
| Status | smallint(5) | YES |  |

### tblInItemUom

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| Uom | nvarchar(5) | NO |  |
| ConvFactor | decimal(28,10) | YES |  |
| PenaltyType | tinyint(3) | YES |  |
| PenaltyAmt | decimal(28,10) | YES |  |
| UPCcode | nvarchar(24) | YES |  |
| MinSaleQty | decimal(28,10) | YES |  |
| Weight | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInItemUomDflt

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| DfltType | smallint(5) | NO |  |
| Uom | nvarchar(5) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInLoc

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| LocId | nvarchar(10) | NO |  |
| Descr | nvarchar(35) | YES |  |
| Addr1 | nvarchar(30) | YES |  |
| Addr2 | nvarchar(60) | YES |  |
| City | nvarchar(30) | YES |  |
| Region | nvarchar(10) | YES |  |
| PostalCode | nvarchar(10) | YES |  |
| Country | nvarchar(6) | NO |  |
| Contact | nvarchar(25) | YES |  |
| zzIntlPreFix | nvarchar(6) | YES |  |
| Phone | nvarchar(15) | YES |  |
| Fax | nvarchar(15) | YES |  |
| CarrCostPct | decimal(28,10) | YES |  |
| OrderCostAmt | decimal(28,10) | YES |  |
| Email | nvarchar(255) | YES |  |
| Internet | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ValidAddress | bit | NO |  |

### tblInMatReqDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| LineNum | smallint(5) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| Descr | nvarchar(255) | YES |  |
| UomBase | nvarchar(5) | YES |  |
| UomSelling | nvarchar(5) | YES |  |
| ConvFactor | decimal(28,10) | YES |  |
| ItemType | tinyint(3) | YES |  |
| GLAcctNum | nvarchar(255) | YES |  |
| GLDescr | nvarchar(30) | YES |  |
| QtyReqstd | decimal(28,10) | YES |  |
| QtyFilled | decimal(28,10) | YES |  |
| QtyBkord | decimal(28,10) | YES |  |
| CostUnitStd | decimal(28,10) | YES |  |
| JOJobId | nvarchar(10) | YES |  |
| JOPhaseId | nvarchar(10) | YES |  |
| JOCostCode | nvarchar(3) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Status | nvarchar(15) | YES |  |
| CustId | nvarchar(10) | YES |  |
| ProjId | nvarchar(10) | YES |  |
| PhaseId | nvarchar(10) | YES |  |
| ProjName | nvarchar(30) | YES |  |
| PhaseName | nvarchar(30) | YES |  |
| TaskName | nvarchar(30) | YES |  |
| TaskId | nvarchar(10) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| LineSeq | int(10) | YES |  |
| ts | timestamp | YES |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblInMatReqHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| ReqType | smallint(5) | YES |  |
| ReqNum | nvarchar(10) | YES |  |
| DatePlaced | datetime | YES |  |
| DateShipped | datetime | YES |  |
| DateNeeded | datetime | YES |  |
| SumYear | smallint(5) | YES |  |
| SumPeriod | smallint(5) | YES |  |
| GLPeriod | smallint(5) | YES |  |
| LocID | nvarchar(10) | YES |  |
| ShipToId | nvarchar(10) | YES |  |
| ShipVia | nvarchar(50) | YES |  |
| ReqstdBy | nvarchar(25) | YES |  |
| ReqTotal | decimal(28,10) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInMatReqLot

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| LineNum | smallint(5) | NO |  |
| SeqNum | int(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtyFilled | decimal(28,10) | YES |  |
| QtyBkord | decimal(28,10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblInMatReqSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| LineNum | smallint(5) | NO |  |
| SeqNum | int(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CostUnitACV | decimal(28,10) | NO |  |
| HistorySerID | bigint(19) | YES |  |

### tblInMotherPlantRT

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| HistSeqNum | bigint(19) | NO |  |
| MotherPlantID | nvarchar(35) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInPhysCount

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| BatchId | nvarchar(6) | YES |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| BinNum | nvarchar(10) | YES |  |
| ExtLocBId | nvarchar(10) | YES |  |
| DfltBinNum | nvarchar(10) | YES |  |
| ProductLine | nvarchar(12) | YES |  |
| UsrFld1 | nvarchar(12) | YES |  |
| UsrFld2 | nvarchar(12) | YES |  |
| QtyFrozen | decimal(28,10) | YES |  |
| QtyCounted | decimal(28,10) | YES |  |
| CountedUom | nvarchar(5) | YES |  |
| CountedUomConvFactor | decimal(28,10) | YES |  |
| TagNum | int(10) | YES |  |
| VerifyYn | bit | YES |  |
| CostFrozen | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| TotalQtyFrozen | decimal(28,10) | NO |  |
| TotalQtyCounted | decimal(28,10) | NO |  |

### tblInPhysCountBatch

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| BatchId | nvarchar(6) | NO |  |
| Descr | nvarchar(35) | YES |  |
| LocIdFrom | nvarchar(10) | YES |  |
| LocIdThru | nvarchar(10) | YES |  |
| BinNumFrom | nvarchar(10) | YES |  |
| BinNumThru | nvarchar(10) | YES |  |
| ItemIdFrom | nvarchar(24) | YES |  |
| ItemIdThru | nvarchar(24) | YES |  |
| ProductLineFrom | nvarchar(12) | YES |  |
| ProductLineThru | nvarchar(12) | YES |  |
| UsrFld1From | nvarchar(12) | YES |  |
| UsrFld1Thru | nvarchar(12) | YES |  |
| UsrFld2From | nvarchar(12) | YES |  |
| UsrFld2Thru | nvarchar(12) | YES |  |
| UseTagNumbersYN | bit | YES |  |
| ZeroQtyTagsYN | bit | YES |  |
| DisplayFrozenQtyYN | bit | YES |  |
| DfltCountedQtyYN | bit | YES |  |
| EnterExceptionOnlyYN | bit | YES |  |
| EnteredCountYN | bit | YES |  |
| PrintVarReportYN | bit | YES |  |
| PrintWorksheetYN | bit | YES |  |
| PrintTagsYN | bit | YES |  |
| FreezeDateTime | datetime | YES |  |
| CountDate | datetime | YES |  |
| SumYear | smallint(5) | YES |  |
| SumPeriod | smallint(5) | YES |  |
| GLPeriod | smallint(5) | YES |  |
| LockedYn | int(10) | YES |  |
| zzEndingSequenceNumber | decimal(28,10) | YES |  |
| PreparedYn | bit | NO |  |
| RptUom | tinyint(3) | YES |  |
| ABCClassFrom | nvarchar(10) | YES |  |
| ABCClassThru | nvarchar(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInPhysCountDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| DtlSeqNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| SerNum | nvarchar(35) | YES |  |
| ExtLocAId | nvarchar(10) | YES |  |
| ExtLocBId | nvarchar(10) | YES |  |
| QtyFrozen | decimal(28,10) | YES |  |
| QtyCounted | decimal(28,10) | YES |  |
| CountedUom | nvarchar(5) | NO |  |
| CostFrozen | decimal(28,10) | YES |  |
| TagNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QtyStatus | smallint(5) | YES |  |

### tblInPhysProperty

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PropertyNumber | int(10) | NO |  |
| PropertyDescription | nvarchar(255) | NO |  |
| GroupId | nvarchar(25) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInPhysPropertyGroup

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| GroupId | nvarchar(25) | NO |  |
| SeqNum | int(10) | NO |  |
| Description | nvarchar(255) | YES | Item or line description |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInPriceBreakHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PriceBrkId | nvarchar(10) | NO |  |
| Description | nvarchar(35) | YES | Item or line description |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInPriceBreaks

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| BrkId | nvarchar(10) | YES |  |
| BrkQty | decimal(28,10) | YES |  |
| BrkAdj | decimal(28,10) | YES |  |
| BrkAdjType | tinyint(3) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInProductLine

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ProductLine | nvarchar(12) | NO |  |
| Descr | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInQty

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| ItemId | nchar(24) | NO | Product/item identifier |
| LocId | nchar(10) | NO |  |
| LotNum | nchar(16) | YES |  |
| TransType | tinyint(3) | NO |  |
| Qty | decimal(28,10) | NO |  |
| LinkID | nchar(2) | NO |  |
| LinkIDSub | nchar(8) | NO |  |
| LinkIDSubLine | nchar(8) | YES |  |
| ID | bigint(19) | NO |  |

### tblInQty_Ext

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ExtSeqNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nchar(24) | NO | Product/item identifier |
| LocId | nchar(10) | NO |  |
| LotNum | nchar(16) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| TransType | tinyint(3) | NO |  |
| Qty | decimal(28,10) | NO |  |
| ID | bigint(19) | NO |  |

### tblInQtyBreak

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| BreakType | tinyint(3) | NO |  |
| Name | nvarchar(30) | NO |  |
| Description | nvarchar(255) | YES | Item or line description |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInQtyBreakDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| QtyBreakID | bigint(19) | NO |  |
| BreakQty | decimal(28,10) | NO |  |
| AdjustType | tinyint(3) | NO |  |
| AdjustAmount | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInQtyOnHand

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| EntryDate | datetime | NO |  |
| EntryID | int(10) | NO |  |
| ItemId | nchar(24) | NO | Product/item identifier |
| LocId | nchar(10) | NO |  |
| LotNum | nchar(16) | YES |  |
| Source | tinyint(3) | NO |  |
| Qty | decimal(28,10) | NO |  |
| Cost | decimal(28,10) | NO | Cost of goods sold for this line |
| InvoicedQty | decimal(28,10) | NO |  |
| RcptLink | int(10) | YES |  |
| RemoveQty | decimal(28,10) | NO |  |
| LinkID | nchar(8) | NO |  |
| LinkIDSub | nchar(8) | NO |  |
| LinkIDSubLine | int(10) | YES |  |
| PostedYn | bit | NO |  |
| DeletedYn | bit | NO |  |
| CostACV | decimal(28,10) | NO |  |
| ID | bigint(19) | NO |  |

### tblInQtyOnHand_Ext

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ExtSeqNum | int(10) | NO |  |
| ItemId | nchar(24) | NO | Product/item identifier |
| LocId | nchar(10) | NO |  |
| LotNum | nchar(16) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| Qty | decimal(28,10) | NO |  |
| Status | smallint(5) | YES |  |
| ID | bigint(19) | NO |  |

### tblInQtyOnHand_Ext_Temp

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| ExtSeqNum | int(10) | NO |  |
| ItemId | nchar(24) | NO | Product/item identifier |
| LocId | nchar(10) | NO |  |
| LotNum | nchar(16) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| Qty | decimal(28,10) | NO |  |
| Status | smallint(5) | YES |  |

### tblInQtyOnHand_Offset

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| GrpID | int(10) | YES |  |
| EntryDate | datetime | NO |  |
| Source | tinyint(3) | NO |  |
| Qty | decimal(28,10) | NO |  |
| Cost | decimal(28,10) | NO | Cost of goods sold for this line |
| OnHandLink | int(10) | NO |  |
| LinkID | nchar(8) | NO |  |
| LinkIDSub | nchar(8) | NO |  |
| LinkIDSubLine | int(10) | YES |  |
| CostActual | decimal(28,10) | NO |  |
| CostAdj | decimal(28,10) | NO |  |
| CostAdjPosted | decimal(28,10) | NO |  |
| PostedYn | bit | NO |  |
| DeletedYn | bit | NO |  |
| CostACV | decimal(28,10) | NO |  |
| CostAdjPostedACV | decimal(28,10) | NO |  |
| ID | bigint(19) | NO |  |
| ItemID | nvarchar(24) | YES |  |
| LocID | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |

### tblInQtyOnHand_Offset_Temp

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| SeqNum | int(10) | NO |  |
| GrpID | int(10) | YES |  |
| EntryDate | datetime | NO |  |
| Source | tinyint(3) | NO |  |
| Qty | decimal(28,10) | NO |  |
| Cost | decimal(28,10) | NO | Cost of goods sold for this line |
| OnHandLink | int(10) | NO |  |
| LinkID | nchar(8) | NO |  |
| LinkIDSub | nchar(8) | NO |  |
| LinkIDSubLine | int(10) | YES |  |
| CostActual | decimal(28,10) | NO |  |
| CostAdj | decimal(28,10) | NO |  |
| CostAdjPosted | decimal(28,10) | NO |  |
| PostedYn | bit | NO |  |
| DeletedYn | bit | NO |  |
| CostACV | decimal(28,10) | NO |  |
| CostAdjPostedACV | decimal(28,10) | NO |  |

### tblInQtyOnHand_Temp

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| SeqNum | int(10) | NO |  |
| EntryDate | datetime | NO |  |
| EntryID | int(10) | NO |  |
| ItemId | nchar(24) | NO | Product/item identifier |
| LocId | nchar(10) | NO |  |
| LotNum | nchar(16) | YES |  |
| Source | tinyint(3) | NO |  |
| Qty | decimal(28,10) | NO |  |
| Cost | decimal(28,10) | NO | Cost of goods sold for this line |
| InvoicedQty | decimal(28,10) | NO |  |
| RcptLink | int(10) | YES |  |
| RemoveQty | decimal(28,10) | NO |  |
| LinkID | nchar(8) | NO |  |
| LinkIDSub | nchar(8) | NO |  |
| LinkIDSubLine | int(10) | YES |  |
| PostedYn | bit | NO |  |
| DeletedYn | bit | NO |  |
| CostACV | decimal(28,10) | NO |  |

### tblInQuotePrice

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ProductLine | nvarchar(12) | NO |  |
| PriceLevel | int(10) | NO |  |
| PricePercentage | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInReasonCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ReasonCode | nvarchar(15) | NO |  |
| Descr | nvarchar(60) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInRegGroupDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | int(10) | NO |  |
| CodeId | nvarchar(10) | NO |  |
| RegionCode | nvarchar(10) | NO |  |
| RegionDescr | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInRegGroupHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| CodeId | nvarchar(10) | NO |  |
| Descr | nvarchar(35) | YES |  |
| Status | tinyint(3) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInSalesCat

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SalesCat | nchar(2) | NO |  |
| Descr | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInShipTo

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ShipToId | nvarchar(10) | NO |  |
| ShipToName | nvarchar(30) | YES |  |
| ShipToAddr1 | nvarchar(30) | YES |  |
| ShipToAddr2 | nvarchar(60) | YES |  |
| Email | nvarchar(255) | YES |  |
| Internet | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInStandardCostAdjust

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| UnitCost | decimal(28,10) | NO |  |
| EntryDate | datetime | NO |  |
| TransDate | datetime | NO |  |
| GLAccount | nvarchar(255) | YES |  |
| FiscalPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInTrans

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| TransType | tinyint(3) | YES |  |
| BatchId | nvarchar(6) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| TransDate | datetime | YES |  |
| Qty | decimal(28,10) | YES |  |
| Uom | nvarchar(5) | YES |  |
| ConvFactor | decimal(28,10) | YES |  |
| CustLevelId | nvarchar(10) | YES |  |
| PriceId | nvarchar(10) | YES |  |
| SumYear | smallint(5) | YES |  |
| SumPeriod | smallint(5) | YES |  |
| GLPeriod | smallint(5) | YES |  |
| PriceUnit | decimal(28,10) | YES |  |
| CostUnitTrans | decimal(28,10) | YES |  |
| CostUnitStd | decimal(28,10) | YES |  |
| CostUnitXfer | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| GLAcctOffset | nvarchar(255) | YES |  |
| PromoId | nvarchar(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblInTransLot

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtyFilled | decimal(28,10) | YES |  |
| QtyBkord | decimal(28,10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblInTransSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostUnitFgn | decimal(28,10) | YES |  |
| PriceUnit | decimal(28,10) | YES |  |
| PriceUnitFgn | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CostUnitACV | decimal(28,10) | NO |  |
| HistorySerID | bigint(19) | YES |  |

### tblInUom

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | int(10) | NO |  |
| Uom | nvarchar(5) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInVendorItem

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| ItemID | nvarchar(24) | NO |  |
| VendorID | nvarchar(10) | NO |  |
| Status | tinyint(3) | NO |  |
| DefaultQtyStatus | smallint(5) | YES |  |
| PartNumber | nvarchar(255) | YES |  |
| LeadTime | decimal(28,10) | NO |  |
| Discount | decimal(28,10) | NO |  |
| Rating | nvarchar(255) | YES |  |
| ReviewDate | datetime | YES |  |
| DefaultUom | nvarchar(5) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInVendorItemUomCost

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| VendorItemID | bigint(19) | NO |  |
| Uom | nvarchar(5) | NO |  |
| MinOrderQty | decimal(28,10) | NO |  |
| OrderIncrement | decimal(28,10) | NO |  |
| BaseCost | decimal(28,10) | NO |  |
| CostBreakStartDate | datetime | YES |  |
| CostBreakEndDate | datetime | YES |  |
| CostBreakID | bigint(19) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblInXferLot

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| HistSeqNumTo | int(10) | YES |  |
| TransId | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNumFrom | nvarchar(16) | YES |  |
| LotNumTo | nvarchar(16) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtyFilled | decimal(28,10) | YES |  |
| QtyBkord | decimal(28,10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostXfer | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNumFrom | int(10) | YES |  |
| QtySeqNumTo | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QuantityIDFrom | bigint(19) | YES |  |
| HistoryIDFrom | bigint(19) | YES |  |
| QuantityIDTo | bigint(19) | YES |  |
| HistoryIDTo | bigint(19) | YES |  |

### tblInXfers

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| BatchId | nvarchar(6) | NO |  |
| ItemIdFrom | nvarchar(24) | YES |  |
| ItemIdTo | nvarchar(24) | YES |  |
| LocIdFrom | nvarchar(10) | YES |  |
| LocIdTo | nvarchar(10) | YES |  |
| XferDate | datetime | YES |  |
| SumYear | smallint(5) | YES |  |
| SumPeriod | smallint(5) | YES |  |
| GLPeriod | smallint(5) | YES |  |
| Qty | decimal(28,10) | YES |  |
| HistSeqNumFrom | int(10) | YES |  |
| HistSeqNumTo | int(10) | YES |  |
| Uom | nvarchar(5) | YES |  |
| ConvFactor | decimal(28,10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostUnitXfer | decimal(28,10) | YES |  |
| GLAcctCodeFrom | nvarchar(2) | YES |  |
| GLAcctCodeTo | nvarchar(2) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| zzCostUnitStd | decimal(28,10) | YES |  |
| BaseQtyBefore | decimal(28,10) | YES |  |
| BaseQtyAfter | decimal(28,10) | YES |  |
| QtySeqNumFrom | int(10) | YES |  |
| QtySeqNumTo | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QuantityIDFrom | bigint(19) | YES |  |
| HistoryIDFrom | bigint(19) | YES |  |
| QuantityIDTo | bigint(19) | YES |  |
| HistoryIDTo | bigint(19) | YES |  |

### tblInXferSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| HistSeqNumTo | int(10) | YES |  |
| TransId | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| LotNumFrom | nvarchar(16) | YES |  |
| LotNumTo | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| ExtLocAFrom | int(10) | YES |  |
| ExtLocBFrom | int(10) | YES |  |
| ExtLocATo | int(10) | YES |  |
| ExtLocBTo | int(10) | YES |  |
| CostUnit | decimal(28,10) | YES |  |
| CostXfer | decimal(28,10) | YES |  |
| PriceUnit | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNumFrom | int(10) | YES |  |
| QtySeqNumTo | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CostUnitACV | decimal(28,10) | NO |  |
| HistorySerIDFrom | bigint(19) | YES |  |
| HistorySerIDTo | bigint(19) | YES |  |

### tblMpGLTrans

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| EntryNum | int(10) | NO |  |
| EntryDate | datetime | YES |  |
| TransDate | datetime | NO |  |
| OrderNo | nvarchar(8) | NO |  |
| ReleaseNo | int(10) | NO |  |
| ReqId | int(10) | NO |  |
| SeqNo | int(10) | NO |  |
| TransId | int(10) | NO |  |
| Source | nvarchar(2) | NO |  |
| GLAccountDebit | nvarchar(255) | YES |  |
| GLAccountCredit | nvarchar(255) | YES |  |
| Amount | decimal(28,10) | NO |  |
| PostedYN | bit | NO |  |
| GlPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpHistoryMatlDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | int(10) | NO |  |
| SeqNo | int(10) | NO |  |
| TransDate | datetime | YES |  |
| ComponentId | nvarchar(24) | YES |  |
| LocId | nvarchar(10) | YES |  |
| Qty | decimal(28,10) | NO |  |
| UOM | nvarchar(5) | YES |  |
| UOMBase | nvarchar(5) | YES |  |
| ConvFactor | decimal(28,10) | NO |  |
| ActualScrap | decimal(28,10) | NO |  |
| UnitCost | decimal(28,10) | NO |  |
| VarianceCode | nvarchar(10) | YES |  |
| AssembledYn | int(10) | NO |  |
| SubAssemblyTranType | smallint(5) | NO |  |
| GlPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| HistSeqNum | int(10) | NO |  |
| QtySeqNum | int(10) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblMpHistoryMatlDtlExt

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | int(10) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| ExtLocAID | nvarchar(10) | YES |  |
| ExtLocBID | nvarchar(10) | YES |  |
| QtyFilled | decimal(28,10) | NO |  |
| CostUnit | decimal(28,10) | NO |  |
| CostUnitFgn | decimal(28,10) | NO |  |
| HistSeqNum | int(10) | YES |  |
| HistSeqNumExt | int(10) | YES |  |
| QtySeqNum | int(10) | YES |  |
| QtySeqNumExt | int(10) | YES |  |
| Cmnt | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QtyStatus | smallint(5) | YES |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |

### tblMpHistoryMatlSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | int(10) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | NO |  |
| ExtLocAID | nvarchar(10) | YES |  |
| ExtLocBID | nvarchar(10) | YES |  |
| CostUnit | decimal(28,10) | NO |  |
| CostUnitFgn | decimal(28,10) | NO |  |
| PriceUnit | decimal(28,10) | NO |  |
| PriceUnitFgn | decimal(28,10) | NO |  |
| HistSeqNum | int(10) | NO |  |
| Cmnt | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QtyStatus | smallint(5) | YES |  |
| HistorySerID | bigint(19) | YES |  |

### tblMpHistoryMatlSum

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | int(10) | NO |  |
| ComponentId | nvarchar(24) | YES |  |
| LocId | nvarchar(10) | YES |  |
| ComponentType | tinyint(3) | NO |  |
| LeadTime | int(10) | NO |  |
| RequiredDate | datetime | YES |  |
| EstQtyRequired | decimal(28,10) | NO |  |
| EstScrap | decimal(28,10) | NO |  |
| UOM | nvarchar(5) | YES |  |
| UOMBase | nvarchar(5) | YES |  |
| ConvFactor | decimal(28,10) | NO |  |
| CostGroupId | nvarchar(6) | YES |  |
| UnitCost | decimal(28,10) | NO |  |
| Status | tinyint(3) | NO |  |
| QtySeqNum | int(10) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QuantityID | bigint(19) | YES |  |

### tblMpHistoryOrderReleases

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| ReleaseId | int(10) | NO |  |
| OrderNo | nvarchar(8) | NO |  |
| ReleaseNo | int(10) | NO |  |
| AssemblyId | nvarchar(24) | NO |  |
| RevisionNo | nvarchar(3) | NO |  |
| LocId | nvarchar(10) | NO |  |
| Planner | nvarchar(20) | YES |  |
| Routing | tinyint(3) | NO |  |
| Status | tinyint(3) | NO |  |
| EstStartDate | datetime | YES |  |
| EstCompletionDate | datetime | YES |  |
| CustId | nvarchar(10) | YES |  |
| SalesOrder | nvarchar(8) | YES |  |
| PurchaseOrder | nvarchar(25) | YES |  |
| Priority | int(10) | NO |  |
| UOM | nvarchar(5) | NO |  |
| Qty | decimal(28,10) | NO |  |
| OrderSource | int(10) | NO |  |
| OrderCode | nvarchar(256) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpHistoryRequirements

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | int(10) | NO |  |
| ReleaseId | int(10) | NO |  |
| ReqId | int(10) | NO |  |
| ParentId | int(10) | YES |  |
| IndLevel | int(10) | NO |  |
| Step | int(10) | YES |  |
| Description | nvarchar(255) | YES | Item or line description |
| Type | tinyint(3) | NO |  |
| BLT | int(10) | NO |  |
| QTY | decimal(28,10) | NO |  |
| ReqSeq | int(10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| EstProcessTime | bigint(19) | NO |  |
| EstStartDate | datetime | YES |  |
| EstCompletionDate | datetime | YES |  |

### tblMpHistorySubContractDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | int(10) | NO |  |
| SeqNo | int(10) | NO |  |
| TransDate | datetime | YES |  |
| QtySent | decimal(28,10) | NO |  |
| QtyReceived | decimal(28,10) | NO |  |
| QtyScrapped | decimal(28,10) | NO |  |
| UnitCost | decimal(28,10) | NO |  |
| VendorId | nvarchar(10) | YES | Vendor identifier (FK to vendor table) |
| VendorDocNo | nvarchar(30) | YES |  |
| VarianceCode | nvarchar(10) | YES |  |
| GlPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpHistorySubContractSum

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | int(10) | NO |  |
| Description | nvarchar(255) | YES | Item or line description |
| LeadTime | int(10) | NO |  |
| RequiredDate | datetime | YES |  |
| OperationId | nvarchar(10) | YES |  |
| EstQtyRequired | decimal(28,10) | NO |  |
| EstPerPieceCost | decimal(28,10) | NO |  |
| CostGroupId | nvarchar(6) | YES |  |
| DefaultVendorId | nvarchar(10) | YES |  |
| Status | tinyint(3) | NO |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpHistoryTimeDtl
_Manufacturing production time/labor details_

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | int(10) | NO |  |
| SeqNo | int(10) | NO |  |
| TransDate | datetime | YES |  |
| MachineSetup | decimal(28,10) | NO |  |
| MachineSetupIn | smallint(5) | NO |  |
| MachineRun | decimal(28,10) | NO |  |
| MachineRunIn | smallint(5) | NO |  |
| LaborSetup | decimal(28,10) | NO |  |
| LaborSetupIn | smallint(5) | NO |  |
| Labor | decimal(28,10) | NO |  |
| LaborIn | smallint(5) | NO |  |
| EmployeeId | nvarchar(11) | YES |  |
| EmployeePayRate | decimal(28,10) | NO |  |
| QtyProduced | decimal(28,10) | NO |  |
| QtyScrapped | decimal(28,10) | NO |  |
| VarianceCode | nvarchar(10) | YES |  |
| BeginTime | datetime | YES |  |
| EndTime | datetime | YES |  |
| Hours | int(10) | YES |  |
| Mins | int(10) | YES |  |
| PostedPayrollYn | bit | NO |  |
| GlPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpHistoryTimeSum

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | int(10) | NO |  |
| LeadTime | int(10) | NO |  |
| RequiredDate | datetime | YES |  |
| ScheduleId | nvarchar(10) | YES |  |
| OperationId | nvarchar(10) | YES |  |
| OperSupervisor | nvarchar(20) | YES |  |
| WorkCenterId | nvarchar(10) | YES |  |
| LaborSetupTypeId | nvarchar(10) | YES |  |
| LaborTypeId | nvarchar(10) | YES |  |
| LaborSetupEst | int(10) | NO |  |
| LaborEst | int(10) | NO |  |
| MachineGroupId | nvarchar(10) | YES |  |
| LaborPctOvhd | decimal(28,10) | NO |  |
| FlatAmtOvhd | decimal(28,10) | NO |  |
| PerPieceOvhd | decimal(28,10) | NO |  |
| MachPctOvhd | decimal(28,10) | NO |  |
| HourlyCostFactorMach | decimal(28,10) | NO |  |
| PerPieceCostLbr | decimal(28,10) | NO |  |
| HourlyRateLbr | decimal(28,10) | NO |  |
| MachineSetupEst | int(10) | NO |  |
| MachineRunEst | int(10) | NO |  |
| QtyProducedEst | decimal(28,10) | NO |  |
| QtyScrappedEst | decimal(28,10) | NO |  |
| QueueTimeEst | int(10) | NO |  |
| WaitTimeEst | int(10) | NO |  |
| MoveTimeEst | int(10) | NO |  |
| OverlapYn | bit | NO |  |
| WorkCenterCostGroupId | nvarchar(6) | YES |  |
| MachineCostGroupId | nvarchar(6) | YES |  |
| LaborCostGroupId | nvarchar(6) | YES |  |
| LaborSetupCostGroupId | nvarchar(6) | YES |  |
| Status | tinyint(3) | NO |  |
| WSeqNo | int(10) | NO |  |
| MSeqNo | int(10) | NO |  |
| LSeqNo | int(10) | NO |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| HourlyRateLbrSetup | decimal(28,10) | NO |  |
| OperatorCount | tinyint(3) | NO |  |

### tblMpMatlDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| SeqNo | int(10) | NO |  |
| TransDate | datetime | YES |  |
| ComponentId | nvarchar(24) | YES |  |
| LocId | nvarchar(10) | YES |  |
| Qty | decimal(28,10) | NO |  |
| UOM | nvarchar(5) | YES |  |
| ActualScrap | decimal(28,10) | NO |  |
| UnitCost | decimal(28,10) | NO |  |
| VarianceCode | nvarchar(10) | YES |  |
| AssembledYn | int(10) | NO |  |
| SubAssemblyTranType | smallint(5) | NO |  |
| GlPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| HistSeqNum | int(10) | NO |  |
| QtySeqNum | int(10) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| PostedYn | bit | NO |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |

### tblMpMatlDtlBatch

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNo | int(10) | NO |  |
| PlantId | nvarchar(35) | NO |  |
| Weight | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpMatlDtlExt

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| QtyFilled | decimal(28,10) | NO |  |
| CostUnit | decimal(28,10) | NO |  |
| HistSeqNum | int(10) | YES |  |
| HistSeqNumExt | int(10) | YES |  |
| QtySeqNum | int(10) | YES |  |
| QtySeqNumExt | int(10) | YES |  |
| Cmnt | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QtyStatus | smallint(5) | YES |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |

### tblMpMatlDtlExtWaste

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| Type | text(2147483647) | NO |  |
| QtyFilled | decimal(28,10) | YES |  |
| HistSeqNum | int(10) | YES |  |
| Completed | bit | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpMatlSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | NO |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| CostUnit | decimal(28,10) | NO |  |
| CostUnitFgn | decimal(28,10) | NO |  |
| CostUnitACV | decimal(28,10) | NO |  |
| PriceUnit | decimal(28,10) | NO |  |
| PriceUnitFgn | decimal(28,10) | NO |  |
| HistSeqNum | int(10) | NO |  |
| Cmnt | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QtyStatus | smallint(5) | YES |  |
| HistorySerID | bigint(19) | YES |  |

### tblMpMatlSum

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| ComponentId | nvarchar(24) | YES |  |
| LocId | nvarchar(10) | YES |  |
| ComponentType | tinyint(3) | NO |  |
| LeadTime | int(10) | NO |  |
| RequiredDate | datetime | YES |  |
| EstQtyRequired | decimal(28,10) | NO |  |
| EstScrap | decimal(28,10) | NO |  |
| UOM | nvarchar(5) | YES |  |
| CostGroupId | nvarchar(6) | YES |  |
| UnitCost | decimal(28,10) | NO |  |
| Status | tinyint(3) | NO |  |
| QtySeqNum | int(10) | YES |  |
| LinkSeqNum | int(10) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QuantityID | bigint(19) | YES |  |

### tblMpMatlSumExt

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| QtyRequired | decimal(28,10) | NO |  |
| QtyFilled | decimal(28,10) | NO |  |
| QtySeqNumExt | int(10) | YES |  |
| Cmnt | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QuantityExtID | bigint(19) | YES |  |

### tblMpMatlWaste

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| WasteType | int(10) | NO |  |
| Source | nvarchar(250) | NO |  |
| LocId | nvarchar(10) | YES |  |
| TransDate | datetime | YES |  |
| QtyFilled | decimal(28,10) | YES |  |
| UOM | nvarchar(5) | YES |  |
| HistSeqNum | bigint(19) | YES |  |
| TransId | int(10) | YES |  |
| EntryNum | int(10) | YES |  |
| ComponentId | nvarchar(24) | YES |  |
| WasteMethod | nvarchar(250) | YES |  |
| WasteReason | nvarchar(250) | YES |  |
| MaterialMixed | nvarchar(255) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CompleteYN | bit | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpOrder

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| OrderNo | nvarchar(8) | NO |  |
| AssemblyId | nvarchar(24) | NO |  |
| RevisionNo | nvarchar(3) | NO |  |
| LocId | nvarchar(10) | NO |  |
| Planner | nvarchar(20) | YES |  |
| GLAcctWIP | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpOrderReleases

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| OrderNo | nvarchar(8) | NO |  |
| ReleaseNo | int(10) | NO |  |
| Routing | tinyint(3) | NO |  |
| Status | tinyint(3) | NO |  |
| EstStartDate | datetime | YES |  |
| EstCompletionDate | datetime | YES |  |
| CustId | nvarchar(10) | YES |  |
| SalesOrder | nvarchar(8) | YES |  |
| PurchaseOrder | nvarchar(25) | YES |  |
| Priority | int(10) | NO |  |
| UOM | nvarchar(5) | NO |  |
| Qty | decimal(28,10) | NO |  |
| OrderSource | int(10) | NO |  |
| OrderCode | nvarchar(256) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpReleaseCropDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | int(10) | NO |  |
| ReleaseCropId | int(10) | NO |  |
| Description | nvarchar(255) | NO | Item or line description |
| OperationId | nvarchar(10) | NO |  |
| NumberOfDays | int(10) | NO |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpReleaseCropHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ReleaseId | int(10) | NO |  |
| AssemblyId | nvarchar(24) | NO |  |
| RevisionNo | nvarchar(3) | NO |  |
| ParentItemId | nvarchar(24) | YES |  |
| CloneComponent | nvarchar(24) | YES |  |
| ReqStartDate | datetime | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpRequirements

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| ReleaseId | int(10) | NO |  |
| ReqId | int(10) | NO |  |
| ParentId | int(10) | YES |  |
| IndLevel | int(10) | NO |  |
| Step | int(10) | YES |  |
| Description | nvarchar(255) | YES | Item or line description |
| Type | tinyint(3) | NO |  |
| BLT | int(10) | NO |  |
| QTY | decimal(28,10) | NO |  |
| ReqSeq | int(10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| EstProcessTime | bigint(19) | NO |  |
| EstStartDate | datetime | YES |  |
| EstCompletionDate | datetime | YES |  |

### tblMpSubContractDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| SeqNo | int(10) | NO |  |
| TransDate | datetime | YES |  |
| QtySent | decimal(28,10) | NO |  |
| QtyReceived | decimal(28,10) | NO |  |
| QtyScrapped | decimal(28,10) | NO |  |
| UnitCost | decimal(28,10) | NO |  |
| VendorId | nvarchar(10) | YES | Vendor identifier (FK to vendor table) |
| VendorDocNo | nvarchar(30) | YES |  |
| VarianceCode | nvarchar(10) | YES |  |
| GlPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| PostedYn | bit | NO |  |

### tblMpSubContractSum

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| Description | nvarchar(255) | YES | Item or line description |
| LeadTime | int(10) | NO |  |
| RequiredDate | datetime | YES |  |
| OperationId | nvarchar(10) | YES |  |
| EstQtyRequired | decimal(28,10) | NO |  |
| EstPerPieceCost | decimal(28,10) | NO |  |
| CostGroupId | nvarchar(6) | YES |  |
| DefaultVendorId | nvarchar(10) | YES |  |
| Status | tinyint(3) | NO |  |
| Notes | nvarchar(-1) | YES |  |
| LinkSeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblMpTimeDtl

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| SeqNo | int(10) | NO |  |
| TransDate | datetime | YES |  |
| MachineSetup | decimal(28,10) | NO |  |
| MachineSetupIn | smallint(5) | NO |  |
| MachineRun | decimal(28,10) | NO |  |
| MachineRunIn | smallint(5) | NO |  |
| LaborSetup | decimal(28,10) | NO |  |
| LaborSetupIn | smallint(5) | NO |  |
| Labor | decimal(28,10) | NO |  |
| LaborIn | smallint(5) | NO |  |
| EmployeeId | nvarchar(11) | YES |  |
| EmployeePayRate | decimal(28,10) | NO |  |
| QtyProduced | decimal(28,10) | NO |  |
| QtyScrapped | decimal(28,10) | NO |  |
| VarianceCode | nvarchar(10) | YES |  |
| BeginTime | datetime | YES |  |
| EndTime | datetime | YES |  |
| Hours | int(10) | YES |  |
| Mins | int(10) | YES |  |
| PostedPayrollYn | bit | NO |  |
| GlPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| PostedYn | bit | NO |  |

### tblMpTimeSum

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | int(10) | NO |  |
| LeadTime | int(10) | NO |  |
| RequiredDate | datetime | YES |  |
| ScheduleId | nvarchar(10) | YES |  |
| OperationId | nvarchar(10) | YES |  |
| OperSupervisor | nvarchar(20) | YES |  |
| WorkCenterId | nvarchar(10) | YES |  |
| LaborSetupTypeId | nvarchar(10) | YES |  |
| LaborTypeId | nvarchar(10) | YES |  |
| LaborSetupEst | int(10) | NO |  |
| LaborEst | int(10) | NO |  |
| MachineGroupId | nvarchar(10) | YES |  |
| LaborPctOvhd | decimal(28,10) | NO |  |
| FlatAmtOvhd | decimal(28,10) | NO |  |
| PerPieceOvhd | decimal(28,10) | NO |  |
| MachPctOvhd | decimal(28,10) | NO |  |
| HourlyCostFactorMach | decimal(28,10) | NO |  |
| PerPieceCostLbr | decimal(28,10) | NO |  |
| HourlyRateLbr | decimal(28,10) | NO |  |
| MachineSetupEst | int(10) | NO |  |
| MachineRunEst | int(10) | NO |  |
| QtyProducedEst | decimal(28,10) | NO |  |
| QtyScrappedEst | decimal(28,10) | NO |  |
| QueueTimeEst | int(10) | NO |  |
| WaitTimeEst | int(10) | NO |  |
| MoveTimeEst | int(10) | NO |  |
| OverlapYn | bit | NO |  |
| WorkCenterCostGroupId | nvarchar(6) | YES |  |
| MachineCostGroupId | nvarchar(6) | YES |  |
| LaborCostGroupId | nvarchar(6) | YES |  |
| LaborSetupCostGroupId | nvarchar(6) | YES |  |
| Status | tinyint(3) | NO |  |
| WSeqNo | int(10) | NO |  |
| MSeqNo | int(10) | NO |  |
| LSeqNo | int(10) | NO |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| HourlyRateLbrSetup | decimal(28,10) | NO |  |
| OperatorCount | tinyint(3) | NO |  |

### tblMpVarianceCodes

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| VarianceCode | nvarchar(10) | NO |  |
| Descr | nvarchar(255) | YES |  |
| ActiveYN | bit | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoCustLevel

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| CustLevel | nvarchar(10) | NO |  |
| Descr | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoHistDetailDSD

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| Uom | nvarchar(5) | YES |  |
| Status | tinyint(3) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtyShip | decimal(28,10) | YES |  |
| QtyPick | decimal(28,10) | YES |  |
| UnitPriceSell | decimal(28,10) | YES |  |
| UnitPriceSellFgn | decimal(28,10) | YES |  |
| TaxAmt | decimal(28,10) | YES |  |
| TaxAmtFgn | decimal(28,10) | YES |  |
| PackageType | nvarchar(15) | YES |  |
| QtySeqNum | int(10) | YES |  |
| DSDId | bigint(19) | YES |  |
| PickNotes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoHistDetailExtDSD

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtyShip | decimal(28,10) | YES |  |
| QtyAdj | decimal(28,10) | YES |  |
| SOTransId | nvarchar(8) | YES |  |
| Customer | nvarchar(255) | YES |  |
| Addr1 | nvarchar(30) | YES |  |
| Addr2 | nvarchar(30) | YES |  |
| City | nvarchar(30) | YES |  |
| Region | nvarchar(10) | YES |  |
| PostalCode | nvarchar(10) | YES |  |
| Country | nvarchar(6) | YES |  |
| LineType | smallint(5) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoHistDetailShipping

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| QtyShipped | decimal(28,10) | NO | Quantity shipped in units |
| PackageType | nvarchar(255) | YES |  |
| ShipMethod | nvarchar(6) | YES |  |
| TrackingNumber | nvarchar(255) | YES |  |
| VoidIndicator | bit | YES |  |
| EntryDate | datetime | NO |  |
| ShipDate | datetime | YES | Date order was shipped |
| NumberOfPackages | int(10) | YES |  |
| ActualWeight | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoHistHeaderDSD

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| TransId | nvarchar(8) | NO |  |
| RouteId | nvarchar(16) | YES |  |
| EstShipDate | datetime | YES |  |
| ActShipDate | datetime | YES |  |
| TransDate | datetime | YES |  |
| BatchIdTransIn | nvarchar(6) | YES |  |
| TruckId | nvarchar(35) | YES |  |
| DSDTransNo | nvarchar(16) | YES |  |
| DSDRouteId | nvarchar(16) | YES |  |
| DSDTruckId | nvarchar(35) | YES |  |
| UID | nvarchar(20) | YES |  |
| PostDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoHistOrderLinkDSD

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PostRun | nvarchar(14) | NO |  |
| SOTransID | nvarchar(8) | NO |  |
| SOEntryNum | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| QtyOrder | decimal(28,10) | YES |  |
| SoldToId | nvarchar(10) | YES |  |
| ReqShipDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoHistReturnedItem

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| PostRun | nvarchar(14) | NO |  |
| PostDate | datetime | YES |  |
| GlPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| Status | tinyint(3) | NO |  |
| ResCode | nvarchar(10) | YES |  |
| ResCodeDescr | nvarchar(35) | YES |  |
| RMANumber | nvarchar(15) | YES |  |
| CustId | nvarchar(10) | YES |  |
| TransId | nvarchar(8) | YES |  |
| EntryNum | int(10) | YES |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| ItemDescr | nvarchar(35) | YES |  |
| LocId | nvarchar(10) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocAId | nvarchar(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| ExtLocBId | nvarchar(10) | YES |  |
| EntryDate | datetime | YES |  |
| TransDate | datetime | YES |  |
| Units | nvarchar(5) | YES |  |
| QtyReturn | decimal(28,10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| UnitCost | decimal(28,10) | NO |  |
| CostExt | decimal(28,10) | NO |  |
| UnitPrice | decimal(28,10) | NO | Price per unit |
| PriceExt | decimal(28,10) | NO |  |
| GLAcctCOGS | nvarchar(255) | YES |  |
| GLAcctInv | nvarchar(255) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ReturnID | int(10) | NO |  |
| QtyStatus | smallint(5) | YES |  |

### tblSoItemLocPrice

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| CustLevel | nvarchar(10) | NO |  |
| Descr | nvarchar(35) | YES |  |
| PriceAdjBase | tinyint(3) | YES |  |
| PriceAdjType | tinyint(3) | YES |  |
| PriceAdjAmt | decimal(28,10) | YES |  |
| PriceAdjPromoYn | bit | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ID | bigint(19) | NO |  |

### tblSoItemLocPriceDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| HeaderID | bigint(19) | NO |  |
| Uom | nvarchar(5) | NO |  |
| BrkId | nvarchar(10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoPendingOrder

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| CustId | nvarchar(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| Description | nvarchar(255) | YES | Item or line description |
| LocId | nvarchar(10) | YES |  |
| Quantity | decimal(28,10) | NO |  |
| Uom | nvarchar(5) | YES |  |
| UnitPrice | decimal(28,10) | NO | Price per unit |
| AddnlDescr | nvarchar(-1) | YES |  |
| UserName | nvarchar(25) | NO |  |
| EntryDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoPriceContractCustomer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| HeaderId | bigint(19) | NO |  |
| CustId | nvarchar(10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoPriceContractDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | bigint(19) | NO |  |
| HeaderId | bigint(19) | NO |  |
| BreakAmount | decimal(28,10) | NO |  |
| BreakUOM | nvarchar(5) | YES |  |
| AdjustmentBase | tinyint(3) | NO |  |
| AdjustmentType | tinyint(3) | NO |  |
| AdjustmentAmount | decimal(28,10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoPriceContractHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | bigint(19) | NO |  |
| ContractPriceId | nvarchar(10) | NO |  |
| Description | nvarchar(35) | YES | Item or line description |
| PriceBreakType | smallint(5) | NO |  |
| StartDate | datetime | YES |  |
| EndDate | datetime | YES |  |
| CustomerFilter | nvarchar(-1) | YES |  |
| ItemFilter | nvarchar(-1) | YES |  |
| PerItemPricingYN | bit | YES |  |
| CustomerFilterSql | nvarchar(-1) | YES |  |
| ItemFilterSql | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoPriceContractItem

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| HeaderId | bigint(19) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoPricePromo

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PromoId | nvarchar(10) | NO |  |
| Descr | nvarchar(35) | YES |  |
| PriceIdFrom | nvarchar(10) | YES |  |
| PriceIdThru | nvarchar(10) | YES |  |
| CustLevelFrom | nvarchar(10) | YES |  |
| CustLevelThru | nvarchar(10) | YES |  |
| ProductLineFrom | nvarchar(12) | YES |  |
| ProductLineThru | nvarchar(12) | YES |  |
| ItemIdFrom | nvarchar(24) | YES |  |
| ItemIdThru | nvarchar(24) | YES |  |
| UomFrom | nvarchar(5) | YES |  |
| UomThru | nvarchar(5) | YES |  |
| LocIdFrom | nvarchar(10) | YES |  |
| LocIdThru | nvarchar(10) | YES |  |
| UsrFld1From | nvarchar(12) | YES |  |
| UsrFld1Thru | nvarchar(12) | YES |  |
| UsrFld2From | nvarchar(12) | YES |  |
| UsrFld2Thru | nvarchar(12) | YES |  |
| PriceAdjBase | tinyint(3) | NO |  |
| PriceAdjType | tinyint(3) | NO |  |
| PriceAdjAmt | decimal(28,10) | YES |  |
| DateStart | datetime | YES |  |
| DateEnd | datetime | YES |  |
| WebOnlyYn | bit | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoPriceStructDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PriceId | nvarchar(10) | NO |  |
| CustLevel | nvarchar(10) | NO |  |
| Descr | nvarchar(35) | YES |  |
| PriceAdjBase | tinyint(3) | YES |  |
| PriceAdjType | tinyint(3) | YES |  |
| PriceAdjAmt | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoPriceStructHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PriceId | nvarchar(10) | NO |  |
| Descr | nvarchar(35) | YES |  |
| DfltAdjBase | tinyint(3) | YES |  |
| DfltAdjType | tinyint(3) | YES |  |
| DfltAdjAmt | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoPromoItem

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PromoID | nvarchar(10) | NO |  |
| Description | nvarchar(35) | YES | Item or line description |
| StartDate | datetime | YES |  |
| EndDate | datetime | YES |  |
| SoldItemId | nvarchar(24) | NO |  |
| SoldQty | decimal(28,10) | YES |  |
| SoldUOM | nvarchar(5) | NO |  |
| PromoItemId | nvarchar(24) | NO |  |
| PromoQty | decimal(28,10) | YES |  |
| PromoUOM | nvarchar(5) | NO |  |
| GLAccount | nvarchar(255) | NO |  |
| CustomerFilter | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoReasonCode

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ResCode | nvarchar(10) | NO |  |
| Descr | nvarchar(35) | YES |  |
| ActiveYN | bit | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoRebateDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| RebateID | nvarchar(10) | NO |  |
| RebateQuantity | decimal(28,10) | NO |  |
| RebateUOM | nvarchar(5) | YES |  |
| BaseAmount | smallint(5) | NO |  |
| AmountType | smallint(5) | NO |  |
| RebateAmount | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoRebateHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| RebateID | nvarchar(10) | NO |  |
| Description | nvarchar(35) | NO | Item or line description |
| RebateType | smallint(5) | NO |  |
| StartDate | datetime | YES |  |
| EndDate | datetime | YES |  |
| CustomerFilter | nvarchar(-1) | YES |  |
| ItemFilter | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoRebateTrans

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| RebateID | nvarchar(10) | NO |  |
| InvcDate | datetime | NO |  |
| TransId | nvarchar(8) | NO |  |
| CustId | nvarchar(10) | NO |  |
| ShipToId | nvarchar(10) | YES |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| Quantity | decimal(28,10) | NO |  |
| RebateAmount | decimal(28,10) | NO |  |
| ExpDate | datetime | YES |  |
| Status | tinyint(3) | YES |  |
| PaymentNum | nvarchar(8) | YES |  |
| RebateAmtFgn | decimal(28,10) | YES |  |
| CurrencyID | nvarchar(6) | YES |  |
| ExchRate | decimal(28,10) | YES |  |

### tblSoReturnedItem

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Counter | int(10) | NO |  |
| Status | tinyint(3) | YES |  |
| ResCode | nvarchar(10) | YES |  |
| RMANumber | nvarchar(15) | YES |  |
| CustID | nvarchar(10) | YES |  |
| TransId | nvarchar(8) | YES |  |
| EntryNum | int(10) | YES |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| LocId | nvarchar(10) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocAID | nvarchar(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| ExtLocBID | nvarchar(10) | YES |  |
| EntryDate | datetime | YES |  |
| TransDate | datetime | YES |  |
| Units | nvarchar(5) | YES |  |
| QtyReturn | decimal(28,10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| UnitCost | decimal(28,10) | YES |  |
| CostExt | decimal(28,10) | YES |  |
| UnitPrice | decimal(28,10) | YES | Price per unit |
| PriceExt | decimal(28,10) | YES |  |
| QtySeqNum | int(10) | NO |  |
| QtySeqNumExt | int(10) | NO |  |
| HistSeqNum | int(10) | NO |  |
| HistSeqNumSer | int(10) | NO |  |
| GLAcctCOGS | nvarchar(255) | YES |  |
| GLAcctInv | nvarchar(255) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QtyStatus | smallint(5) | YES |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |
| HistorySerID | bigint(19) | YES |  |

### tblSoSaleBlanket

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| BlanketRef | int(10) | NO |  |
| BatchId | nvarchar(6) | NO |  |
| BlanketId | nvarchar(8) | NO |  |
| BlanketType | smallint(5) | NO |  |
| BlanketStatus | smallint(5) | NO |  |
| ExpireDate | datetime | YES |  |
| CloseDate | datetime | YES |  |
| ContractDate | datetime | YES |  |
| ContractAmount | decimal(28,10) | NO |  |
| Freight | decimal(28,10) | NO |  |
| Misc | decimal(28,10) | NO |  |
| Subtotal | decimal(28,10) | NO |  |
| LocId | nvarchar(10) | YES |  |
| SoldToId | nvarchar(10) | YES |  |
| CustId | nvarchar(10) | YES |  |
| CurrencyId | nvarchar(6) | YES |  |
| CustLevel | nvarchar(10) | YES |  |
| TermsCode | nvarchar(6) | YES |  |
| DistCode | nvarchar(6) | YES |  |
| TaxableYN | bit | NO |  |
| TaxOnFreight | bit | NO |  |
| TaxClassFreight | tinyint(3) | NO |  |
| TaxClassMisc | tinyint(3) | NO |  |
| TaxGrpId | nvarchar(10) | YES |  |
| PODate | datetime | YES |  |
| CustPONum | nvarchar(25) | YES |  |
| ShipToId | nvarchar(10) | YES |  |
| ShipToName | nvarchar(30) | YES |  |
| ShipToAddr1 | nvarchar(30) | YES |  |
| ShipToAddr2 | nvarchar(60) | YES |  |
| ShipToCity | nvarchar(30) | YES | Shipping destination city |
| ShipToRegion | nvarchar(10) | YES |  |
| ShipToCountry | nvarchar(6) | YES |  |
| ShipToPostalCode | nvarchar(10) | YES |  |
| ShipToPhone | nvarchar(24) | YES |  |
| ShipVia | nvarchar(50) | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep1Pct | decimal(28,10) | NO |  |
| Rep1CommRate | decimal(28,10) | NO |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep2Pct | decimal(28,10) | NO |  |
| Rep2CommRate | decimal(28,10) | NO |  |
| Notes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ShipToAttn | nvarchar(30) | YES |  |
| ShipMethod | nvarchar(6) | YES |  |
| TaxGrpID2 | nvarchar(10) | YES |  |
| FreightTermID | bigint(19) | YES |  |
| FreightAccountNumber | nvarchar(255) | YES |  |
| DeliverySurcharge | bit | NO |  |
| ResidentialYN | bit | NO |  |
| GlobalLocationNumber | nvarchar(13) | YES |  |

### tblSoSaleBlanketActivity

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| BlanketRef | int(10) | NO |  |
| BlanketDtlRef | int(10) | YES |  |
| EntryDate | datetime | NO |  |
| TransDate | datetime | NO |  |
| PostRun | nvarchar(14) | YES |  |
| TransId | nvarchar(8) | NO |  |
| TransType | smallint(5) | NO |  |
| RecType | smallint(5) | NO |  |
| Qty | decimal(28,10) | NO |  |
| PriceExt | decimal(28,10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoSaleBlanketDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| BlanketRef | int(10) | NO |  |
| BlanketDtlRef | int(10) | NO |  |
| LineSeq | int(10) | NO |  |
| LocId | nvarchar(10) | YES |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| Descr | nvarchar(255) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| AddnlDescr | nvarchar(-1) | YES |  |
| CatId | nvarchar(2) | YES |  |
| TaxClass | tinyint(3) | NO |  |
| AcctCode | nvarchar(2) | YES |  |
| GLAcctSales | nvarchar(255) | YES |  |
| GLAcctCOGS | nvarchar(255) | YES |  |
| GLAcctInv | nvarchar(255) | YES |  |
| PriceId | nvarchar(10) | YES |  |
| PromoId | nvarchar(10) | YES |  |
| QtyOrdered | decimal(28,10) | NO | Quantity ordered by customer |
| QtyReleased | decimal(28,10) | NO |  |
| Units | nvarchar(5) | YES |  |
| UnitPrice | decimal(28,10) | NO | Price per unit |
| PriceExt | decimal(28,10) | NO |  |
| UnitCost | decimal(28,10) | NO |  |
| CostExt | decimal(28,10) | NO |  |
| GrpId | int(10) | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep1Pct | decimal(28,10) | YES |  |
| Rep1CommRate | decimal(28,10) | YES |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep2Pct | decimal(28,10) | YES |  |
| Rep2CommRate | decimal(28,10) | YES |  |
| UnitCommBasis | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| CustomerPartNumber | nvarchar(255) | YES |  |

### tblSoSaleBlanketDetailSch

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| BlanketDtlRef | int(10) | NO |  |
| BlanketDtlSchRef | int(10) | NO |  |
| ReleaseDate | datetime | YES |  |
| QtyOrdered | decimal(28,10) | NO | Quantity ordered by customer |
| Status | tinyint(3) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoTransAdjustmentDSD

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| LoadId | nvarchar(8) | NO |  |
| Source | nvarchar(30) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| ItemIdEdit | nvarchar(24) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| LotNumEdit | nvarchar(16) | YES |  |
| LocId | nvarchar(10) | YES |  |
| SOTransID | nvarchar(8) | YES |  |
| SOEntryNum | int(10) | YES |  |
| TruckId | nvarchar(35) | YES |  |
| QtyShip | decimal(28,10) | YES |  |
| QtyShipEdit | decimal(28,10) | YES |  |
| Uom | nvarchar(5) | YES |  |
| UomEdit | nvarchar(5) | YES |  |
| Issue | nvarchar(-1) | YES |  |
| Status | smallint(5) | YES |  |
| Customer | nvarchar(255) | YES |  |
| CustomerEdit | nvarchar(10) | YES |  |
| Address | nvarchar(30) | YES |  |
| AddressEdit | nvarchar(30) | YES |  |
| City | nvarchar(30) | YES |  |
| CityEdit | nvarchar(30) | YES |  |
| Region | nvarchar(10) | YES |  |
| RegionEdit | nvarchar(10) | YES |  |
| PostalCode | nvarchar(10) | YES |  |
| PostalCodeEdit | nvarchar(10) | YES |  |
| ProviderTransId | nvarchar(255) | YES |  |
| ProviderOrderNum | nvarchar(255) | YES |  |
| Country | nvarchar(6) | YES |  |
| CountryEdit | nvarchar(6) | YES |  |
| Address2 | nvarchar(60) | YES |  |
| Address2Edit | nvarchar(60) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoTransDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransID | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| ItemJob | tinyint(3) | YES |  |
| LocId | nvarchar(10) | YES |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| JobId | nvarchar(10) | YES |  |
| PhaseId | nvarchar(10) | YES |  |
| JobCompleteYN | bit | YES |  |
| ItemType | tinyint(3) | YES |  |
| Descr | nvarchar(255) | YES |  |
| AddnlDescr | nvarchar(-1) | YES |  |
| CatId | nvarchar(2) | YES |  |
| TaxClass | tinyint(3) | NO |  |
| AcctCode | nvarchar(2) | YES |  |
| GLAcctSales | nvarchar(255) | YES |  |
| GLAcctCOGS | nvarchar(255) | YES |  |
| GLAcctInv | nvarchar(255) | YES |  |
| QtyOrdSell | decimal(28,10) | YES |  |
| UnitsSell | nvarchar(5) | YES |  |
| UnitsBase | nvarchar(5) | YES |  |
| QtyShipSell | decimal(28,10) | YES |  |
| QtyShipBase | decimal(28,10) | YES |  |
| QtyBackordSell | decimal(28,10) | YES |  |
| PriceID | nvarchar(10) | YES |  |
| UnitPriceSell | decimal(28,10) | YES |  |
| UnitPriceSellFgn | decimal(28,10) | YES |  |
| UnitCostSell | decimal(28,10) | YES |  |
| UnitCostSellFgn | decimal(28,10) | YES |  |
| PriceExt | decimal(28,10) | YES |  |
| PriceExtFgn | decimal(28,10) | YES |  |
| CostExtFgn | decimal(28,10) | YES |  |
| CostExt | decimal(28,10) | YES |  |
| PromoID | nvarchar(10) | YES |  |
| ReqShipDate | datetime | YES |  |
| ActShipDate | datetime | YES |  |
| EffectiveRate | decimal(28,10) | YES |  |
| OrigOrderQty | decimal(28,10) | YES |  |
| BinNum | nvarchar(10) | YES |  |
| ConversionFactor | decimal(28,10) | YES |  |
| LottedYN | bit | YES |  |
| InItemYN | bit | YES |  |
| HistSeqNum | int(10) | YES |  |
| GrpId | int(10) | YES |  |
| Kit | bit | YES |  |
| KitQty | decimal(28,10) | YES |  |
| KitQtyBackOrdered | decimal(28,10) | YES |  |
| OriCompQty | decimal(28,10) | YES |  |
| QtySeqNum_Cmtd | int(10) | YES |  |
| QtySeqNum | int(10) | YES |  |
| LineSeq | int(10) | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep1Pct | decimal(28,10) | YES |  |
| Rep1CommRate | decimal(28,10) | YES |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep2Pct | decimal(28,10) | YES |  |
| Rep2CommRate | decimal(28,10) | YES |  |
| UnitCommBasis | decimal(28,10) | YES |  |
| UnitCommBasisFgn | decimal(28,10) | YES |  |
| PriceAdjType | tinyint(3) | YES |  |
| PriceAdjPct | decimal(28,10) | YES |  |
| PriceAdjAmt | decimal(28,10) | YES |  |
| PriceAdjAmtFgn | decimal(28,10) | YES |  |
| Status | tinyint(3) | YES |  |
| TotQtyOrdSell | decimal(28,10) | YES |  |
| TotQtyShipSell | decimal(28,10) | YES |  |
| ResCode | nvarchar(10) | YES |  |
| UnitPriceSellBasis | decimal(28,10) | YES |  |
| UnitPriceSellBasisFgn | decimal(28,10) | YES |  |
| BlanketDtlRef | int(10) | YES |  |
| BOLNum | nvarchar(17) | YES |  |
| LinkSeqNum | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| TotCostShipSell | decimal(28,10) | NO |  |
| CustomerPartNumber | nvarchar(255) | YES |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |
| QuantityCmtdID | bigint(19) | YES |  |

### tblSoTransDetailAdj

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| AdjDescription | nvarchar(35) | YES |  |
| AdjType | tinyint(3) | NO |  |
| AmountType | tinyint(3) | YES |  |
| AdjPercent | decimal(28,10) | YES |  |
| AdjAmount | decimal(28,10) | YES |  |
| AdjAmountFgn | decimal(28,10) | YES |  |
| GLAccount | nvarchar(255) | YES |  |
| PrintYN | bit | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoTransDetailDSD

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SeqNum | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| Uom | nvarchar(5) | YES |  |
| Status | tinyint(3) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtyShip | decimal(28,10) | YES |  |
| QtyPick | decimal(28,10) | YES |  |
| UnitPriceSell | decimal(28,10) | YES |  |
| UnitPriceSellFgn | decimal(28,10) | YES |  |
| TaxAmt | decimal(28,10) | YES |  |
| TaxAmtFgn | decimal(28,10) | YES |  |
| PackageType | nvarchar(15) | YES |  |
| QtySeqNum | int(10) | YES |  |
| DSDId | bigint(19) | YES |  |
| PickNotes | nvarchar(-1) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoTransDetailExt

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| QtyOrder | decimal(28,10) | NO |  |
| QtyFilled | decimal(28,10) | NO |  |
| CostUnit | decimal(28,10) | NO |  |
| CostUnitFgn | decimal(28,10) | NO |  |
| HistSeqNum | int(10) | YES |  |
| QtySeqNum_Cmtd | int(10) | YES |  |
| QtySeqNum | int(10) | YES |  |
| QtySeqNum_Ext | int(10) | YES |  |
| Cmnt | nvarchar(35) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QtyStatus | smallint(5) | YES |  |
| QuantityID | bigint(19) | YES |  |
| HistoryID | bigint(19) | YES |  |
| QuantityExtID | bigint(19) | YES |  |
| QuantityCmtdID | bigint(19) | YES |  |

### tblSoTransDetailShipping

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ID | bigint(19) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| ExtSeqNum | int(10) | YES |  |
| SerSeqNum | int(10) | YES |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | YES |  |
| QtyShipped | decimal(28,10) | NO | Quantity shipped in units |
| PackageType | nvarchar(255) | YES |  |
| ShipMethod | nvarchar(6) | YES |  |
| TrackingNumber | nvarchar(255) | YES |  |
| VoidIndicator | bit | YES |  |
| EntryDate | datetime | NO |  |
| ShipDate | datetime | YES | Date order was shipped |
| NumberOfPackages | int(10) | YES |  |
| ActualWeight | decimal(28,10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoTransEstPickQtyDSD

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| TransDate | datetime | YES |  |
| LotNum | nvarchar(16) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| QtyOrder | decimal(28,10) | YES |  |
| QtySeqNumExt | int(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoTransHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| TransType | smallint(5) | YES |  |
| VoidYn | bit | NO |  |
| Layaway | bit | YES |  |
| BatchId | nvarchar(6) | NO |  |
| LocId | nvarchar(10) | YES |  |
| SoldToId | nvarchar(10) | YES |  |
| CustId | nvarchar(10) | YES |  |
| CustLevel | nvarchar(10) | YES |  |
| ShipToID | nvarchar(10) | YES |  |
| ShipToName | nvarchar(30) | YES |  |
| ShipToAddr1 | nvarchar(50) | YES |  |
| ShipToAddr2 | nvarchar(60) | YES |  |
| ShipToCity | nvarchar(30) | YES | Shipping destination city |
| ShipToRegion | nvarchar(10) | YES |  |
| ShipToCountry | nvarchar(6) | YES |  |
| ShipToPostalCode | nvarchar(10) | YES |  |
| ShipToPhone | nvarchar(24) | YES |  |
| ShipVia | nvarchar(50) | YES |  |
| TermsCode | nvarchar(6) | YES |  |
| DistCode | nvarchar(6) | YES |  |
| InvcNum | nvarchar(15) | YES |  |
| OrgInvcNum | nvarchar(15) | YES |  |
| OrgInvoiceID | int(10) | YES |  |
| InvcDate | datetime | YES |  |
| TransDate | datetime | YES |  |
| PODate | datetime | YES |  |
| CustPONum | nvarchar(25) | YES |  |
| ShipNum | nvarchar(30) | YES |  |
| ReqShipDate | datetime | YES |  |
| ActShipDate | datetime | YES |  |
| Rep1Id | nvarchar(3) | YES |  |
| Rep1Pct | decimal(28,10) | YES |  |
| Rep1CommRate | decimal(28,10) | YES |  |
| Rep2Id | nvarchar(3) | YES |  |
| Rep2Pct | decimal(28,10) | YES |  |
| Rep2CommRate | decimal(28,10) | YES |  |
| TaxableYN | bit | YES |  |
| TaxOnFreight | bit | YES |  |
| TaxClassFreight | tinyint(3) | YES |  |
| TaxClassMisc | tinyint(3) | YES |  |
| TaxGrpID | nvarchar(10) | YES |  |
| TaxableSales | decimal(28,10) | YES |  |
| NonTaxableSales | decimal(28,10) | YES |  |
| SalesTax | decimal(28,10) | YES |  |
| Freight | decimal(28,10) | YES |  |
| Misc | decimal(28,10) | YES |  |
| TotCost | decimal(28,10) | YES |  |
| CurrencyID | nvarchar(6) | YES |  |
| ExchRate | decimal(28,10) | YES |  |
| PickNum | nvarchar(15) | YES |  |
| PrintAcknowStatus | tinyint(3) | NO |  |
| PrintPackStatus | tinyint(3) | NO |  |
| PackNum | nvarchar(15) | YES |  |
| PostDate | datetime | YES |  |
| GLPeriod | smallint(5) | YES |  |
| FiscalYear | smallint(5) | YES | Fiscal year |
| PrintInvcStatus | tinyint(3) | YES |  |
| PrintPickStatus | tinyint(3) | YES |  |
| NetDueDate | datetime | YES |  |
| DiscDueDate | datetime | YES |  |
| DiscAmt | decimal(28,10) | YES |  |
| DiscAmtFgn | decimal(28,10) | NO |  |
| TaxAmtAdj | decimal(28,10) | YES |  |
| TaxAdj | tinyint(3) | YES |  |
| TaxLocAdj | nvarchar(10) | YES |  |
| TaxClassAdj | tinyint(3) | YES |  |
| TaxableSalesFgn | decimal(28,10) | YES |  |
| NonTaxableSalesFgn | decimal(28,10) | YES |  |
| SalesTaxFgn | decimal(28,10) | YES |  |
| FreightFgn | decimal(28,10) | YES |  |
| MiscFgn | decimal(28,10) | YES |  |
| TotCostFgn | decimal(28,10) | YES |  |
| TaxAmtAdjFgn | decimal(28,10) | YES |  |
| Notes | nvarchar(-1) | YES |  |
| BlanketRef | int(10) | YES |  |
| SourceId | uniqueidentifier | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ShipToAttn | nvarchar(30) | YES |  |
| ShipMethod | nvarchar(6) | YES |  |
| OrderState | tinyint(3) | NO |  |
| TaxGrpID2 | nvarchar(10) | YES |  |
| FreightTermID | bigint(19) | YES |  |
| FreightAccountNumber | nvarchar(255) | YES |  |
| DeliverySurcharge | bit | NO |  |
| ResidentialYN | bit | NO |  |
| GlobalLocationNumber | nvarchar(13) | YES |  |
| TotalCharges | decimal(28,10) | NO |  |
| ActualWeight | decimal(28,10) | NO |  |
| ShipToFax | nvarchar(15) | YES |  |
| ShipToEmail | nvarchar(255) | YES |  |
| NumberOfPackage | int(10) | YES |  |
| ReqDeliveryDate | datetime | YES |  |
| GeneralDelivery | bit | NO |  |
| Hold | bit | NO |  |
| LatitudeCoordinates | decimal(28,10) | YES |  |
| LongitudeCoordinates | decimal(28,10) | YES |  |
| ValidAddress | bit | NO |  |

### tblSoTransHeaderDSD

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| RouteId | nvarchar(16) | YES |  |
| EstShipDate | datetime | YES |  |
| ActShipDate | datetime | YES |  |
| TransDate | datetime | YES |  |
| BatchIdTransIn | nvarchar(6) | YES |  |
| TruckId | nvarchar(35) | YES |  |
| DSDTransNo | nvarchar(16) | YES |  |
| DSDRouteId | nvarchar(16) | YES |  |
| DSDTruckId | nvarchar(35) | YES |  |
| UID | nvarchar(20) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoTransOrderLinkDSD

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| SOTransID | nvarchar(8) | NO |  |
| SOEntryNum | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| ItemId | nvarchar(24) | YES | Product/item identifier |
| QtyOrder | decimal(28,10) | YES |  |
| SoldToId | nvarchar(10) | YES |  |
| ReqShipDate | datetime | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoTransPmt

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| PmtNum | int(10) | NO |  |
| PmtDate | datetime | YES |  |
| TransId | nvarchar(8) | NO |  |
| DepositId | nvarchar(6) | NO |  |
| LinkId | int(10) | NO |  |
| PmtMethodId | nvarchar(10) | NO |  |
| CcNum | nvarchar(255) | YES |  |
| CcHolder | nvarchar(30) | YES |  |
| CcExpire | datetime | YES |  |
| CcAuth | nvarchar(255) | YES |  |
| CheckNum | nvarchar(10) | YES |  |
| Note | nvarchar(25) | YES |  |
| PmtAmt | decimal(28,10) | YES |  |
| PmtAmtFgn | decimal(28,10) | YES |  |
| CurrencyId | nvarchar(6) | NO |  |
| ExchRate | decimal(28,10) | YES |  |
| CalcGainLoss | decimal(28,10) | YES |  |
| PostedYn | bit | YES |  |
| CcSecCode | nvarchar(6) | YES |  |
| BankName | nvarchar(30) | YES |  |
| BankRoutingCode | nvarchar(9) | YES |  |
| BankAcctNum | nvarchar(255) | YES |  |
| GlPeriod | smallint(5) | NO |  |
| FiscalYear | smallint(5) | NO | Fiscal year |
| GlAcctReceivables | nvarchar(255) | YES |  |
| GlAcctGainLoss | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| ExtPmtActivityID | bigint(19) | YES |  |

### tblSoTransSer

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| SeqNum | int(10) | NO |  |
| ItemId | nvarchar(24) | NO | Product/item identifier |
| LocId | nvarchar(10) | NO |  |
| LotNum | nvarchar(16) | YES |  |
| SerNum | nvarchar(35) | NO |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| CostUnit | decimal(28,10) | NO |  |
| CostUnitFgn | decimal(28,10) | NO |  |
| CostUnitACV | decimal(28,10) | NO |  |
| PriceUnit | decimal(28,10) | NO |  |
| PriceUnitFgn | decimal(28,10) | NO |  |
| HistSeqNum | int(10) | NO |  |
| Cmnt | nvarchar(35) | YES |  |
| QtySeqNum | int(10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| QtyStatus | smallint(5) | YES |  |
| HistorySerID | bigint(19) | YES |  |

### tblSoTransShipDetail

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ShipID | bigint(19) | NO |  |
| EntryNum | int(10) | NO |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoTransShipHeader

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| ShipID | bigint(19) | NO |  |
| ShipEntryNum | int(10) | NO |  |
| ShipNum | nvarchar(30) | YES |  |
| ShipDate | datetime | YES | Date order was shipped |
| TransId | nvarchar(8) | NO |  |
| UID | nvarchar(20) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |

### tblSoTransShipQtyDSD

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| Id | int(10) | NO |  |
| TransId | nvarchar(8) | NO |  |
| EntryNum | int(10) | NO |  |
| ShipDate | datetime | YES | Date order was shipped |
| LotNum | nvarchar(16) | YES |  |
| ExtLocA | int(10) | YES |  |
| ExtLocB | int(10) | YES |  |
| QtyShip | decimal(28,10) | YES |  |
| CustId | nvarchar(10) | YES |  |
| Source | tinyint(3) | YES |  |
| TruckId | nvarchar(35) | YES |  |
| RouteId | nvarchar(16) | YES |  |
| ProviderTransId | nvarchar(255) | YES |  |
| ProviderOrderNum | nvarchar(255) | YES |  |
| Uom | nvarchar(5) | YES |  |
| ContactId | nvarchar(255) | YES |  |
| Address | nvarchar(30) | YES |  |
| City | nvarchar(30) | YES |  |
| Region | nvarchar(10) | YES |  |
| PostalCode | nvarchar(10) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| Address2 | nvarchar(60) | YES |  |
| Country | nvarchar(6) | YES |  |

### tblSoTransTax

| Column | Type | Nullable | Description |
|--------|------|----------|-------------|
| TransId | nvarchar(8) | NO |  |
| TaxLocID | nvarchar(10) | NO |  |
| TaxClass | tinyint(3) | NO |  |
| Level | tinyint(3) | YES |  |
| TaxAmt | decimal(28,10) | YES |  |
| TaxAmtFgn | decimal(28,10) | YES |  |
| Taxable | decimal(28,10) | YES |  |
| TaxableFgn | decimal(28,10) | YES |  |
| NonTaxable | decimal(28,10) | YES |  |
| NonTaxableFgn | decimal(28,10) | YES |  |
| LiabilityAcct | nvarchar(255) | YES |  |
| CF | xml(-1) | YES |  |
| ts | timestamp | YES |  |
| TaxGroupType | tinyint(3) | NO |  |
| ExpenseAccount | nvarchar(255) | YES |  |
