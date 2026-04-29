import { getApiUrl } from '@/config/api';

export interface ProductionTonnageData {
  OrderNo: string;
  AssemblyId: string;
  ItemDescr: string;
  ProductLine: string;
  SalesCat: string;
  WorkCenterId: string;
  IndLevel: number;
  TransDate: string;
  GlPeriod: number;
  FiscalYear: number;
  EmployeeId: string;
  Lbs: number;
  Scrap: number;
  QtyProduced: number;
  OhAbs: number;
  LaborAbs: number;
}

export interface TonnageSummary {
  totalLbs: number;
  totalScrap: number;
  ytdLbs: number;
  ytdScrap: number;
  totalOrders: number;
  totalOhAbs: number;
  totalLaborAbs: number;
}

export interface TonnageByGroup {
  name: string;
  lbs: number;
  orders: number;
  percentage?: number;
}

/**
 * Load production tonnage data for a specific period
 */
export async function loadProductionTonnageData(
  year: number,
  month: number,
  company: string
): Promise<ProductionTonnageData[]> {
  const url = getApiUrl(`/api/production/tonnage?year=${year}&month=${month}&company=${company}`);
  const response = await fetch(url);
  
  if (!response.ok) {
    throw new Error(`Failed to fetch production tonnage data: ${response.statusText}`);
  }
  
  const data = await response.json();
  return data;
}

/**
 * Load tonnage data aggregated by product line
 */
export async function loadTonnageByProductLine(
  year: number,
  month: number,
  company: string
): Promise<TonnageByGroup[]> {
  const url = getApiUrl(`/api/production/tonnage-by-product-line?year=${year}&month=${month}&company=${company}`);
  const response = await fetch(url);
  
  if (!response.ok) {
    throw new Error(`Failed to fetch tonnage by product line: ${response.statusText}`);
  }
  
  const data = await response.json();
  return data;
}

/**
 * Load tonnage data aggregated by work center
 */
export async function loadTonnageByWorkCenter(
  year: number,
  month: number,
  company: string
): Promise<TonnageByGroup[]> {
  const url = getApiUrl(`/api/production/tonnage-by-work-center?year=${year}&month=${month}&company=${company}`);
  const response = await fetch(url);
  
  if (!response.ok) {
    throw new Error(`Failed to fetch tonnage by work center: ${response.statusText}`);
  }
  
  const data = await response.json();
  return data;
}

/**
 * Load monthly tonnage trends (TTM)
 */
export async function loadTonnageTrends(
  year: number,
  month: number,
  company: string
): Promise<{ month: string; lbs: number; ohAbs: number; laborAbs: number; scrap: number; orderCount: number }[]> {
  const url = getApiUrl(`/api/production/tonnage-by-period?year=${year}&month=${month}&company=${company}`);
  const response = await fetch(url);
  
  if (!response.ok) {
    throw new Error(`Failed to fetch tonnage trends: ${response.statusText}`);
  }
  
  const data = await response.json();
  return data;
}

/**
 * Load tonnage summary metrics
 */
export async function loadTonnageSummary(
  year: number,
  month: number,
  company: string
): Promise<TonnageSummary> {
  const url = getApiUrl(`/api/production/tonnage-summary?year=${year}&month=${month}&company=${company}`);
  const response = await fetch(url);
  
  if (!response.ok) {
    throw new Error(`Failed to fetch tonnage summary: ${response.statusText}`);
  }
  
  const data = await response.json();
  return data;
}
