# Data Dictionary
Generated: 2026-04-17 14:21:52

## Overview
This data dictionary describes common fields, their meanings, and relationships between tables.

## Common Field Patterns

### Identifier Fields
- Fields ending in `Id` are typically primary or foreign keys
- `InvoiceNo` - Links invoice headers to details
- `CustomerId` - Links to customer master (`tblArCustomer`)
- `ItemId` - Links to item master (`tblInItem`)
- `VendorId` - Links to vendor master (`tblApVendor`)

### Date Fields
- `InvoiceDate` - When the invoice was created
- `DueDate` - When payment is expected
- `ShipDate` - When goods were shipped
- `OrderDate` - When order was placed
- `PostDate` - When transaction was posted to GL

### Amount Fields
- `ExtPrice` - Extended price (quantity * unit price)
- `UnitPrice` - Price per unit
- `Cost` - Cost of goods (for margin calculations)
- `Debit` / `Credit` - GL transaction amounts

### Quantity Fields
- `QtyOrdered` - Original quantity ordered
- `QtyShipped` - Quantity actually shipped
- `QtyInvoiced` - Quantity billed
- `QtyOnHand` - Current inventory quantity

## Table Relationships

### Sales/AR Flow
```
tblSoHeader (Sales Order)
    |-- tblSoDetail (Line Items)
            |-- tblArInvoiceHeader (Invoice)
                    |-- tblArInvoiceDetail (Invoice Lines)
```

### Customer Hierarchy
```
tblArCustomer
    |-- Ship-To addresses (multiple)
    |-- Bill-To address
```

### Inventory/Manufacturing
```
tblInItem (Items)
    |-- tblMpHistoryTimeDtl (Labor)
    |-- tblMpHistoryMatDtl (Materials)
```

## Data Quality Notes

- **NULL values**: Many numeric fields may be NULL; treat as 0 for calculations
- **Intercompany**: Transactions between PAS entities are flagged; often excluded from external reports
- **Historical data**: Data is available from 2020 forward
- **Period alignment**: Fiscal periods align with calendar months (Period 1 = January)
