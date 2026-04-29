// US ZIP Code coordinate dataset with npm package fallback for complete coverage
import zipcodes from 'zipcodes';

export interface ZipCodeCoordinate {
  zip: string;
  lat: number;
  lng: number;
  city?: string;
  state?: string;
}

// Priority ZIP codes (salespeople locations) - checked first before npm package
export const usZipCodes: ZipCodeCoordinate[] = [
  // Salespeople Locations
  { zip: "49004", lat: 42.2654, lng: -85.5872, city: "Kalamazoo", state: "MI" },
  { zip: "54703", lat: 44.8242, lng: -91.4985, city: "Eau Claire", state: "WI" },
  { zip: "30067", lat: 33.9526, lng: -84.5499, city: "Marietta", state: "GA" },
  { zip: "54106", lat: 44.4778, lng: -88.4515, city: "Black Creek", state: "WI" },
  { zip: "56560", lat: 46.8739, lng: -96.7678, city: "Moorhead", state: "MN" },
  { zip: "54113", lat: 44.2658, lng: -88.3151, city: "Combined Locks", state: "WI" },
  { zip: "57022", lat: 43.8261, lng: -96.7061, city: "Dell Rapids", state: "SD" },
  { zip: "53916", lat: 43.4578, lng: -88.8373, city: "Beaver Dam", state: "WI" },
  { zip: "53533", lat: 42.9603, lng: -90.1301, city: "Dodgeville", state: "WI" },
  { zip: "13044", lat: 43.2509, lng: -76.0005, city: "Constantia", state: "NY" },
  { zip: "53566", lat: 42.6011, lng: -89.6385, city: "Monroe", state: "WI" },
  { zip: "54111", lat: 44.8094, lng: -88.4515, city: "Cecil", state: "WI" },
  { zip: "54180", lat: 44.3283, lng: -88.1765, city: "Wrightstown", state: "WI" },
];

// Create lookup map from inline priority data
const zipCodeMap = new Map<string, ZipCodeCoordinate>();
usZipCodes.forEach(zip => zipCodeMap.set(zip.zip, zip));

/**
 * Find coordinates for a ZIP code
 * Checks inline priority data first, then falls back to npm package for complete US coverage
 */
export function findZipCodeCoordinates(zipCode: string): { lat: number; lng: number } | null {
  const cleanZip = zipCode?.toString().replace(/[\s-]/g, '').substring(0, 5);
  if (!cleanZip || cleanZip.length !== 5) return null;
  
  // Check inline priority data first (fastest)
  const inlineData = zipCodeMap.get(cleanZip);
  if (inlineData) {
    return { lat: inlineData.lat, lng: inlineData.lng };
  }
  
  // Fall back to npm package (complete US coverage - 40,000+ ZIP codes)
  const packageData = zipcodes.lookup(cleanZip);
  if (packageData) {
    return { lat: packageData.latitude, lng: packageData.longitude };
  }
  
  return null;
}

/**
 * Get full ZIP code information including city and state
 * Checks inline priority data first, then falls back to npm package
 */
export function getZipCodeInfo(zipCode: string): ZipCodeCoordinate | null {
  const cleanZip = zipCode?.toString().replace(/[\s-]/g, '').substring(0, 5);
  if (!cleanZip || cleanZip.length !== 5) return null;
  
  // Check inline priority data first
  const inlineData = zipCodeMap.get(cleanZip);
  if (inlineData) {
    return inlineData;
  }
  
  // Fall back to npm package
  const packageData = zipcodes.lookup(cleanZip);
  if (packageData) {
    return {
      zip: packageData.zip,
      lat: packageData.latitude,
      lng: packageData.longitude,
      city: packageData.city,
      state: packageData.state
    };
  }
  
  return null;
}
