# API Endpoints Documentation
Generated: 2026-04-17 14:21:52

## Overview
This document describes the available API endpoints for the Proactive Solutions dashboard.

## Admin Endpoints

### GET `/api/admin/check`
_Check if a user is an admin and return their role._

### GET `/api/admin/list`
_List all admins (global_admin only)._

### POST `/api/admin/add`
_Add a new admin (global_admin only)._

### DELETE `/api/admin/remove`
_Remove an admin (global_admin only)._

## Ar Endpoints

### GET `/api/ar/notes`
_Get all notes for a customer._

### GET `/api/ar/notes/customers`
_Get list of customer IDs that have notes._

### POST `/api/ar/notes`
_Add a note for a customer (AR users and admins only)._

### PUT `/api/ar/notes/{note_id}`
_Update an existing note (AR users and admins only)._

### DELETE `/api/ar/notes/{note_id}`
_Delete a note (AR users and admins only)._

## Ar-Ap Endpoints

### GET `/api/ar-ap/ar-aging`
_Get current AR aging by customer using tblArCust data._

### GET `/api/ar-ap/ar-aging-drilldown`
_Get invoice-level AR aging details for a specific customer._

### GET `/api/ar-ap/ap-aging`
_Get current AP aging by vendor using tblApOpenInvoice data._

### GET `/api/ar-ap/ap-aging-drilldown`
_Get invoice-level AP aging details for a specific vendor._

## Cache Endpoints

### GET `/api/cache/stats`
_Get cache statistics for monitoring performance_

### GET `/api/cache/clear`
_Endpoint to manually clear the backend cache._

### GET `/api/cache/warmup-status`
_Check the status of background cache warming._

### POST `/api/cache/warmup-now`
_Manually trigger cache warmup immediately (for testing/debugging)._

### GET `/api/cache/inspect`
_Endpoint to inspect current cache contents._

## Debug Endpoints

### GET `/api/debug/runtime`
_Returns runtime fingerprint to verify which code version is actually serving._

### GET `/api/debug/connection-test`
_Directly tests the connection to each database and reports what the_

## Financial-Packages Endpoints

### GET `/api/financial-packages`
_Get all financial package configurations._

### GET `/api/financial-packages/options`
_Get available entities and report types for package configuration._

### GET `/api/financial-packages/{package_id}`
_Get a specific financial package configuration._

### POST `/api/financial-packages`
_Create a new financial package configuration (admin only)._

### PUT `/api/financial-packages/{package_id}`
_Update an existing financial package configuration (admin only)._

### DELETE `/api/financial-packages/{package_id}`
_Delete a financial package configuration (admin only)._

## Financials Endpoints

### GET `/api/financials/segments`
_Get segment ID to description mapping from tblGlSegment._

### GET `/api/financials/gl-data`
_Get raw GL journal data with optional filtering._

### GET `/api/financials/statements`
_Get processed financial statements in the same format as the static JSON files._

### GET `/api/financials/statements-aggregated`
_Get aggregated and processed financial statements ready for display._

### GET `/api/financials/available-years`
_Get available years from GL data across all companies._

### GET `/api/financials/balance-sheet`
_Get processed Balance Sheet statements grouped by Account Type._

### GET `/api/financials/trial-balance`
_Get Trial Balance report showing account details with beginning balance,_

### GET `/api/financials/journal-drill-down`
_Get detailed GL journal entries for drill-down functionality in P&L statements._

### GET `/api/financials/financial-package`
_Get comprehensive financial data for all companies (PAS, PCH, CHA, CLE, TRA)_

### GET `/api/financials/health`
_Check the health of the financial data system._

### GET `/api/financials/budget-pl`
_Load and return budget P&L data from separate Excel files for PCH and CHA_

## General Endpoints

### GET `/redoc`

## Inventory Endpoints

### GET `/api/inventory/data`
_Get detailed inventory data with multiple costing methods and DIO (Days Inventory Outstanding)._

### GET `/api/inventory/dio-drilldown`
_Get DIO drill-down data showing the COGS history records by period_

### GET `/api/inventory/expired-lots`
_Get inventory lots that have expired (ExpDate <= today) with remaining quantity._

### GET `/api/inventory/ttm-total`
_Get trailing twelve months total inventory value._

### GET `/api/inventory/ttm-cogs-adj`
_Get trailing twelve months COGS adjustments._

### GET `/api/inventory/ttm-by-type`
_Get trailing twelve months inventory value broken down by GL description (Inventory Type)._

## Kpi Endpoints

### GET `/api/kpi/dso-data`
_Calculate Days Sales Outstanding (DSO)._

### GET `/api/kpi/dso-trend`
_Calculate Days Sales Outstanding (DSO) for trailing 12 months._

### GET `/api/kpi/ar-trend`
_Calculate AR trend for the last 12 months ending in the specified month_

### GET `/api/kpi/ap-trend`
_Calculate AP trend for the last 12 months ending in the specified month_

### GET `/api/kpi/dio-data`
_Calculate Days Inventory Outstanding (DIO)._

### GET `/api/kpi/dio-trend`
_Calculate Days Inventory Outstanding (DIO) for trailing 12 months._

### GET `/api/kpi/inventory-trend`
_Calculate Inventory trend for the last 12 months ending in the specified month_

### GET `/api/kpi/gross-margin-trend`
_Calculate Gross Margin % trend for the last 12 months ending in the specified month_

### GET `/api/kpi/operating-leverage-trend`
_Calculate Operating Leverage (DOL) trend for the last 12 months ending in the specified month_

### GET `/api/kpi/dpo-data`
_Calculate Days Payable Outstanding (DPO)._

### GET `/api/kpi/dpo-trend`
_Calculate Days Payable Outstanding (DPO) for trailing 12 months._

### GET `/api/kpi/wc-sales-data`
_Calculate Working Capital to Sales Ratio._

### GET `/api/kpi/wc-sales-trend`
_Calculate Working Capital to Sales Ratio for trailing 12 months._

### GET `/api/kpi/working-capital-trend`
_Calculate Working Capital dollar amounts for trailing 12 months._

### GET `/api/kpi/quick-ratio`
_Calculate Quick Ratio by entity for a single month._

### GET `/api/kpi/quick-ratio-trend`
_Calculate Quick Ratio for trailing 12 months._

### GET `/api/kpi/roe`
_Calculate Return on Equity (ROE) for a specific period._

### GET `/api/kpi/roe-trend`
_Calculate ROE trend for trailing 12 months._

### GET `/api/kpi/dashboard`
_Aggregated KPI dashboard endpoint - returns all KPI data in a single request._

## Labor Endpoints

### GET `/api/labor/config-status`
_Check if Paylocity API is configured._

### GET `/api/labor/available-periods`
_Get list of year/months that have data._

### GET `/api/labor/check-dates`
_Get list of available cached check dates (legacy)._

### GET `/api/labor/check-dates-in-range`
_Get list of check dates within a period range._

### GET `/api/labor/summary`
_Get aggregated labor summary for a company and period (MTD/QTD/YTD)._

### GET `/api/labor/by-cost-center`
_Get labor data broken down by cost center for a company and period._

### GET `/api/labor/cost-centers`
_Get list of cost centers for a company and year._

### GET `/api/labor/companies`
_Get list of companies available in Paylocity._

### GET `/api/labor/available-periods`
_Get list of year/months that have data for a company._

### GET `/api/labor/by-employee`
_Get employee-level labor data for drill-down by cost center._

### GET `/api/labor/sync-history`
_Get recent sync history log._

### POST `/api/labor/sync`
_Sync payroll data from Paylocity for a specific company and check date._

## Log-Login Endpoints

### POST `/api/log-login`
_Log a successful user login or session resumption._

## Log-Page-Visit Endpoints

### POST `/api/log-page-visit`
_Log a user page visit._

## Login-Audit Endpoints

### GET `/api/login-audit`
_Get login audit history._

### GET `/api/login-audit/test`
_Test endpoint to verify login audit is working._

### GET `/api/login-audit/health`
_Health check for login audit database._

## Page-Visits Endpoints

### GET `/api/page-visits`
_Get page visit history with summary._

## Production Endpoints

### GET `/api/production/tonnage`
_Get detailed production tonnage data for a given period._

### GET `/api/production/tonnage-by-product-line`
_Get tonnage aggregated by product line._

### GET `/api/production/tonnage-by-work-center`
_Get tonnage aggregated by work center._

### GET `/api/production/tonnage-by-period`
_Get trailing twelve months tonnage trends._

### GET `/api/production/tonnage-summary`
_Get summary metrics for tonnage._

## Rag Endpoints

### POST `/api/rag/reset-index`
_Delete ChromaDB collection and metadata, forcing a fresh re-index._

### POST `/api/rag/chat`
_Chat with documents using RAG._

### POST `/api/rag/index`
_Index documents from file share._

### GET `/api/rag/index-stream`
_Stream indexing progress in real-time using Server-Sent Events._

### POST `/api/rag/index-background`
_Trigger document indexing as a background task._

### POST `/api/rag/index-cancel`
_Cancel the current background indexing operation._

### GET `/api/rag/index-status`
_Get current background indexing status._

### GET `/api/rag/build-info`
_Get runtime fingerprint to verify correct code is running._

### GET `/api/rag/status`
_Get RAG index status._

### GET `/api/rag/ollama-status`
_Check Ollama status._

### GET `/api/rag/models`
_Get list of available Ollama models and current configuration._

### POST `/api/rag/models/current`
_Set the model to use for RAG queries._

### POST `/api/rag/models/benchmark`
_Run benchmark comparison on specified models._

### GET `/api/rag/models/benchmark/questions`
_Get the list of benchmark questions used for testing._

### GET `/api/rag/documents`
_Get list of indexed documents._

### DELETE `/api/rag/index`
_Clear and rebuild index._

### GET `/api/rag/schedule`
_Get scheduled indexing status and configuration._

### POST `/api/rag/schedule/trigger`
_Manually trigger the scheduled indexing job immediately._

### POST `/api/rag/schedule/toggle`
_Enable or disable scheduled indexing._

### GET `/api/rag/document`
_Serve a document file from the indexed location._

### POST `/api/rag/test-paths`
_Test all configured paths and return an array of results._

### POST `/api/rag/test-path`
_Test if a path is accessible and summarize its contents._

### POST `/api/rag/config`
_Save UNC credentials for network share access._

### GET `/api/rag/config`
_Get UNC configuration status (does not return password)._

### GET `/api/rag/config/debug`
_Debug endpoint to check credential file path and permissions._

### GET `/api/rag/test-pdf-extraction`
_Test PDF extraction on a single file without indexing._

### POST `/api/rag/generate-db-docs`
_Generate database documentation files for RAG indexing._

### POST `/api/rag/sql-query`
_Execute a natural language query against the database._

### POST `/api/rag/agent`
_Process a query using the Agent Orchestrator._

### GET `/api/rag/conversations`
_Get list of recent conversations._

### POST `/api/rag/conversations`
_Create a new conversation._

### GET `/api/rag/conversations/{conversation_id}`
_Get a conversation with all its messages._

### POST `/api/rag/conversations/{conversation_id}/messages`
_Add a message to a conversation._

### PUT `/api/rag/conversations/{conversation_id}/title`
_Update a conversation's title._

### DELETE `/api/rag/conversations/{conversation_id}`
_Delete a conversation and all its messages._

## Reps Endpoints

### GET `/api/reps/list`
_Return lightweight list of all reps (ID + Name only) for dropdown filters._

## Sales Endpoints

### GET `/api/sales/prime-cache`
_Prime the cache by loading base data. Call this endpoint first to warm the cache_

### GET `/api/sales/unified-dataset`
_Load all sales data needed for reports in one optimized call._

### GET `/api/sales/metrics`
_Calculate sales metrics from database query._

### GET `/api/sales/reps`
_Calculate rep performance from database query._

### GET `/api/sales/customers`
_Calculate customer analysis from database query._

### GET `/api/sales/products`
_Calculate product performance from database query._

### GET `/api/sales/combined-reps-territory`
_Unified endpoint that loads data once and returns both reps and territory aggregations._

### GET `/api/sales/territory-report`
_Calculate territory report from database query._

### GET `/api/sales/reps/customer-details`
_DEPRECATED: Use /api/sales/territory-report instead. Kept for backward compatibility._

### GET `/api/sales/states`

### GET `/api/sales/customer-locations`
_Get customer shipping locations with city/state/postal code for heat map_

### GET `/api/sales/data`

### GET `/api/sales/intercompany/metrics`
_Get metrics for intercompany sales only._

### GET `/api/sales/intercompany/breakdown`
_Get detailed breakdown of intercompany sales by company._

### GET `/api/sales/external/metrics`
_Get metrics for external (non-intercompany) sales only._

### GET `/api/sales/backorders`
_Get outstanding back orders from AR History Detail._

## Settings Endpoints

### GET `/api/settings/session-timeout`
_Get session timeout settings (public endpoint - needed for session timeout to work)._

### POST `/api/settings/session-timeout`
_Update session timeout settings (admin only)._

## User Endpoints

### GET `/api/user/roles`
_Get all roles for a user._

### POST `/api/user/roles`
_Add a role to a user (admin only)._

### DELETE `/api/user/roles`
_Remove a role from a user (admin only)._
