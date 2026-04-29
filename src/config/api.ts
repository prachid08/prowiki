/**
 * API Configuration
 * 
 * This module provides environment-aware API URL configuration.
 * - In development: Uses Vite proxy (empty string routes to /api which proxies to localhost:8000)
 * - In production: Assumes reverse proxy setup where /api routes to backend
 */

/**
 * Base API URL - empty string for both dev and production
 * Relies on Vite dev proxy or production reverse proxy
 */
export const API_BASE_URL = '';

/**
 * Get the full API URL for an endpoint
 * @param endpoint - API endpoint (should start with /api or will be prefixed)
 * @returns Full API URL
 * 
 * @example
 * getApiUrl('/api/financials/health') => '/api/financials/health'
 * getApiUrl('financials/health') => '/api/financials/health'
 */
export const getApiUrl = (endpoint: string): string => {
  // Ensure endpoint starts with /api
  const cleanEndpoint = endpoint.startsWith('/api') 
    ? endpoint 
    : `/api${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
  
  return `${API_BASE_URL}${cleanEndpoint}`;
};

/**
 * Get the health check endpoint URL
 */
export const getHealthCheckUrl = (): string => {
  return getApiUrl('/');
};
