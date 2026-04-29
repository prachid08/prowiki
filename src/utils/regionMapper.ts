// US Census Bureau Regional Definitions and Data Aggregation

export interface RegionData {
  region: string;
  sales: number;
  customers: number;
  orders: number;
  lat: number;
  lng: number;
}

export interface CityLocation {
  city: string;
  state: string;
  sales: number;
  customer_id: string;
  order_count?: number;
}

// US Census Bureau Regions
const CENSUS_REGIONS: Record<string, { name: string; states: string[]; lat: number; lng: number }> = {
  northeast: {
    name: "Northeast",
    states: ["CT", "ME", "MA", "NH", "RI", "VT", "NJ", "NY", "PA"],
    lat: 42.5,
    lng: -73.5
  },
  midwest: {
    name: "Midwest",
    states: ["IL", "IN", "MI", "OH", "WI", "IA", "KS", "MN", "MO", "NE", "ND", "SD"],
    lat: 42,
    lng: -89
  },
  south: {
    name: "South",
    states: ["DE", "FL", "GA", "MD", "NC", "SC", "VA", "WV", "AL", "KY", "MS", "TN", "AR", "LA", "OK", "TX", "DC"],
    lat: 33,
    lng: -85
  },
  west: {
    name: "West",
    states: ["AZ", "CO", "ID", "MT", "NV", "NM", "UT", "WY", "AK", "CA", "HI", "OR", "WA"],
    lat: 40,
    lng: -115
  }
};

function getRegionForState(state: string): string | null {
  const stateUpper = state.toUpperCase();
  for (const [regionKey, regionData] of Object.entries(CENSUS_REGIONS)) {
    if (regionData.states.includes(stateUpper)) {
      return regionKey;
    }
  }
  return null;
}

export function aggregateSalesByRegion(cityData: CityLocation[]): RegionData[] {
  const regionMap = new Map<string, {
    sales: number;
    customers: Set<string>;
    orders: number;
  }>();

  // Initialize regions
  Object.keys(CENSUS_REGIONS).forEach(regionKey => {
    regionMap.set(regionKey, {
      sales: 0,
      customers: new Set(),
      orders: 0
    });
  });

  // Aggregate data by region
  cityData.forEach(location => {
    const regionKey = getRegionForState(location.state);
    if (regionKey) {
      const regionData = regionMap.get(regionKey);
      if (regionData) {
        regionData.sales += location.sales || 0;
        regionData.customers.add(location.customer_id);
        regionData.orders += location.order_count || 1;
      }
    }
  });

  // Convert to array format
  return Object.entries(CENSUS_REGIONS).map(([regionKey, regionInfo]) => {
    const data = regionMap.get(regionKey);
    return {
      region: regionInfo.name,
      sales: data?.sales || 0,
      customers: data?.customers.size || 0,
      orders: data?.orders || 0,
      lat: regionInfo.lat,
      lng: regionInfo.lng
    };
  });
}
