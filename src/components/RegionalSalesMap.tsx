import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import Map, { Source, Layer, Popup, NavigationControl, Marker } from 'react-map-gl';
import type { MapRef, ViewStateChangeEvent } from 'react-map-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import Supercluster from 'supercluster';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { formatCurrency } from '@/utils/formatters';
import { findCityCoordinates } from '@/data/usCities';
import { getZipCodeInfo } from '@/data/usZipCodes';
import { exportMapLocationsToCSV, exportAllTargetsToCSV } from '@/utils/exportUtils';
import { batchGeocodeAddresses, getCachedCoordinates } from '@/utils/mapboxGeocoder';
import { MapPin, Download, Loader2, Target, Users } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { TargetLocation } from '@/utils/targetDataProcessor';
import type { SalespersonLocation } from '@/utils/salespersonDataProcessor';

// Type for target GeoJSON point
interface TargetPointProperties {
  cluster: false;
  targetId: string;
  name: string;
  city: string;
  state: string;
  zip: string;
}

type TargetPoint = GeoJSON.Feature<GeoJSON.Point, TargetPointProperties>;
type ClusterProperties = { cluster: true; cluster_id: number; point_count: number; point_count_abbreviated: string };
type TargetClusterOrPoint = GeoJSON.Feature<GeoJSON.Point, ClusterProperties | TargetPointProperties>;
// Location data from the API
interface LocationData {
  CustId: string;
  ShipToName: string;
  ShipToCity: string;
  State: string;
  ShipToPostalCode: string;
  Sales: number;
  Entity: string;
  Orders: number;
}

interface RegionalSalesMapProps {
  cityData: LocationData[];
  targetData?: TargetLocation[];
  salespeopleData?: SalespersonLocation[];
  selectedRep?: string;
  loading: boolean;
  filters?: {
    entity?: string;
    year?: number;
    period?: number;
    periodType?: string;
  };
}

interface SalespersonMarkerData {
  repId: string;
  lat: number;
  lng: number;
  name: string;
  city: string;
  state: string;
  zip: string;
}

interface RegionData {
  region: string;
  sales: number;
  customers: number;
  orders: number;
}

interface CustomerDetail {
  custId: string;
  name: string;
  sales: number;
  entity: string;
  postalCode: string;
}

interface CityMarkerData {
  lat: number;
  lng: number;
  city: string;
  state: string;
  sales: number;
  customers: number;
  orders: number;
  customerDetails: CustomerDetail[];
}

interface TargetMarkerData {
  lat: number;
  lng: number;
  city: string;
  state: string;
  count: number;
  targets: Array<{ name: string; zip: string }>;
}

// Mapbox configuration
const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN || "";
const MAP_STYLE = "mapbox://styles/mapbox/light-v11";

// US States GeoJSON URL
const US_STATES_URL = "https://raw.githubusercontent.com/PublicaMundi/MappingAPI/master/data/geojson/us-states.json";

// State to region mapping
const STATE_TO_REGION: Record<string, string> = {
  // Northeast
  CT: 'Northeast', ME: 'Northeast', MA: 'Northeast', NH: 'Northeast', 
  RI: 'Northeast', VT: 'Northeast', NJ: 'Northeast', NY: 'Northeast', PA: 'Northeast',
  // Midwest
  IL: 'Midwest', IN: 'Midwest', MI: 'Midwest', OH: 'Midwest', WI: 'Midwest',
  IA: 'Midwest', KS: 'Midwest', MN: 'Midwest', MO: 'Midwest', NE: 'Midwest', 
  ND: 'Midwest', SD: 'Midwest',
  // South
  DE: 'South', FL: 'South', GA: 'South', MD: 'South', NC: 'South', SC: 'South',
  VA: 'South', WV: 'South', AL: 'South', KY: 'South', MS: 'South', TN: 'South',
  AR: 'South', LA: 'South', OK: 'South', TX: 'South', DC: 'South',
  // West
  AZ: 'West', CO: 'West', ID: 'West', MT: 'West', NV: 'West', NM: 'West',
  UT: 'West', WY: 'West', AK: 'West', CA: 'West', HI: 'West', OR: 'West', WA: 'West'
};

// State name to abbreviation mapping
const STATE_NAME_TO_ABBR: Record<string, string> = {
  'Alabama': 'AL', 'Alaska': 'AK', 'Arizona': 'AZ', 'Arkansas': 'AR', 'California': 'CA',
  'Colorado': 'CO', 'Connecticut': 'CT', 'Delaware': 'DE', 'Florida': 'FL', 'Georgia': 'GA',
  'Hawaii': 'HI', 'Idaho': 'ID', 'Illinois': 'IL', 'Indiana': 'IN', 'Iowa': 'IA',
  'Kansas': 'KS', 'Kentucky': 'KY', 'Louisiana': 'LA', 'Maine': 'ME', 'Maryland': 'MD',
  'Massachusetts': 'MA', 'Michigan': 'MI', 'Minnesota': 'MN', 'Mississippi': 'MS', 'Missouri': 'MO',
  'Montana': 'MT', 'Nebraska': 'NE', 'Nevada': 'NV', 'New Hampshire': 'NH', 'New Jersey': 'NJ',
  'New Mexico': 'NM', 'New York': 'NY', 'North Carolina': 'NC', 'North Dakota': 'ND', 'Ohio': 'OH',
  'Oklahoma': 'OK', 'Oregon': 'OR', 'Pennsylvania': 'PA', 'Rhode Island': 'RI', 'South Carolina': 'SC',
  'South Dakota': 'SD', 'Tennessee': 'TN', 'Texas': 'TX', 'Utah': 'UT', 'Vermont': 'VT',
  'Virginia': 'VA', 'Washington': 'WA', 'West Virginia': 'WV', 'Wisconsin': 'WI', 'Wyoming': 'WY',
  'District of Columbia': 'DC'
};

// Region colors
const REGION_COLORS: Record<string, string> = {
  Northeast: '#3B82F6', // Blue
  Midwest: '#10B981',   // Green
  South: '#F59E0B',     // Orange
  West: '#8B5CF6'       // Purple
};

interface HoverInfo {
  longitude: number;
  latitude: number;
  cityName: string;
  cityState: string;
  citySales: number;
  cityCustomers: number;
  cityOrders: number;
}

// Aggregate sales data by region
function aggregateSalesByRegionFromLocations(locationData: LocationData[]): Record<string, RegionData> {
  const regionMap: Record<string, { sales: number; customers: Set<string>; orders: number }> = {
    Northeast: { sales: 0, customers: new Set<string>(), orders: 0 },
    Midwest: { sales: 0, customers: new Set<string>(), orders: 0 },
    South: { sales: 0, customers: new Set<string>(), orders: 0 },
    West: { sales: 0, customers: new Set<string>(), orders: 0 }
  };

  // Aggregate data by region
  locationData.forEach(location => {
    const stateAbbr = location.State?.toUpperCase();
    const region = STATE_TO_REGION[stateAbbr];
    if (region && regionMap[region]) {
      regionMap[region].sales += location.Sales || 0;
      regionMap[region].customers.add(location.CustId);
      regionMap[region].orders += location.Orders || 0;
    }
  });

  // Convert to final format
  const result: Record<string, RegionData> = {};
  Object.entries(regionMap).forEach(([region, data]) => {
    result[region] = {
      region,
      sales: data.sales,
      customers: data.customers.size,
      orders: data.orders
    };
  });

  return result;
}

export function RegionalSalesMap({ cityData, targetData = [], salespeopleData = [], selectedRep, loading, filters }: RegionalSalesMapProps) {
  const mapRef = useRef<MapRef>(null);
  const [statesGeoJSON, setStatesGeoJSON] = useState<GeoJSON.FeatureCollection | null>(null);
  const [hoverInfo, setHoverInfo] = useState<HoverInfo | null>(null);
  const [mapError, setMapError] = useState<string | null>(null);
  const [selectedCity, setSelectedCity] = useState<CityMarkerData | null>(null);
  const [geocodedLocations, setGeocodedLocations] = useState<globalThis.Map<string, { lat: number; lng: number; city: string; state: string }>>(new globalThis.Map());
  const [geocodingInProgress, setGeocodingInProgress] = useState(false);
  
  // Layer visibility toggles
  const [showCustomers, setShowCustomers] = useState(true);
  const [showTargets, setShowTargets] = useState(false);
  const [showSalespeople, setShowSalespeople] = useState(true);
  const [hoveredTarget, setHoveredTarget] = useState<TargetMarkerData | null>(null);
  const [selectedTarget, setSelectedTarget] = useState<TargetMarkerData | null>(null);
  const [hoveredSalesperson, setHoveredSalesperson] = useState<SalespersonMarkerData | null>(null);
  
  // Clustering state
  const [mapZoom, setMapZoom] = useState(3.5);
  const [mapBounds, setMapBounds] = useState<[number, number, number, number]>([-130, 24, -65, 50]);

  // Handle export sales data to CSV
  const handleExport = useCallback(() => {
    const exportData = cityData.map(loc => ({
      city: loc.ShipToCity,
      state: loc.State,
      custId: loc.CustId,
      customerName: loc.ShipToName,
      entity: loc.Entity,
      postalCode: loc.ShipToPostalCode,
      sales: loc.Sales
    }));
    exportMapLocationsToCSV(exportData, filters || {});
  }, [cityData, filters]);

  // Load US states GeoJSON
  useEffect(() => {
    fetch(US_STATES_URL)
      .then(res => res.json())
      .then(data => {
        setStatesGeoJSON(data);
      })
      .catch(err => {
        console.error('Failed to load US states GeoJSON:', err);
        setMapError('Failed to load map data');
      });
  }, []);

  // Geocode missing locations using Mapbox API
  useEffect(() => {
    const geocodeMissingLocations = async () => {
      const missingLocations: Array<{ city: string; state: string; zipCode?: string }> = [];
      
      cityData.forEach(location => {
        // Try static lookups first
        let found = false;
        
        if (location.ShipToPostalCode) {
          const zipInfo = getZipCodeInfo(location.ShipToPostalCode);
          if (zipInfo) found = true;
        }
        
        if (!found) {
          const cityCoords = findCityCoordinates(location.ShipToCity, location.State);
          if (cityCoords) found = true;
        }
        
        // Check if already geocoded
        if (!found) {
          const key = `${location.ShipToCity.toLowerCase().trim()}-${location.State.toLowerCase().trim()}-${location.ShipToPostalCode || ''}`;
          if (geocodedLocations.has(key)) found = true;
        }
        
        if (!found && location.ShipToCity && location.State) {
          missingLocations.push({
            city: location.ShipToCity,
            state: location.State,
            zipCode: location.ShipToPostalCode
          });
        }
      });
      
      // Deduplicate missing locations
      const uniqueLocations = Array.from(
        new globalThis.Map(
          missingLocations.map(loc => [
            `${loc.city.toLowerCase()}-${loc.state.toLowerCase()}-${loc.zipCode || ''}`,
            loc
          ])
        ).values()
      );
      
      if (uniqueLocations.length > 0) {
        console.log(`[Map] Geocoding ${uniqueLocations.length} missing locations...`);
        setGeocodingInProgress(true);
        
        try {
          const results = await batchGeocodeAddresses(uniqueLocations);
          setGeocodedLocations(results);
        } catch (error) {
          console.error('[Map] Geocoding failed:', error);
        } finally {
          setGeocodingInProgress(false);
        }
      }
    };
    
    if (cityData.length > 0) {
      geocodeMissingLocations();
    }
  }, [cityData]);

  // Aggregate sales by region
  const regionDataMap = useMemo((): Record<string, RegionData> => {
    return aggregateSalesByRegionFromLocations(cityData);
  }, [cityData]);

  // Create city markers data with customer details
  const cityMarkers = useMemo((): CityMarkerData[] => {
    const cityAggregation: Record<string, {
      lat: number;
      lng: number;
      city: string;
      state: string;
      sales: number;
      customers: Set<string>;
      orders: number;
      customerDetails: Record<string, CustomerDetail>;
    }> = {};

    cityData.forEach(location => {
      // Try zip code first (most accurate)
      let coords: { lat: number; lng: number; city: string; state: string } | null = null;
      
      if (location.ShipToPostalCode) {
        const zipInfo = getZipCodeInfo(location.ShipToPostalCode);
        if (zipInfo) {
          coords = {
            lat: zipInfo.lat,
            lng: zipInfo.lng,
            city: zipInfo.city || location.ShipToCity,
            state: zipInfo.state || location.State
          };
        }
      }
      
      // Fall back to city+state lookup only if zip not found
      if (!coords) {
        const cityCoords = findCityCoordinates(location.ShipToCity, location.State);
        if (cityCoords) {
          coords = {
            lat: cityCoords.lat,
            lng: cityCoords.lng,
            city: cityCoords.city,
            state: cityCoords.state
          };
        }
      }
      
      // Fall back to geocoded results from Mapbox API
      if (!coords) {
        const key = `${location.ShipToCity.toLowerCase().trim()}-${location.State.toLowerCase().trim()}-${location.ShipToPostalCode || ''}`;
        const geocoded = geocodedLocations.get(key);
        if (geocoded) {
          coords = {
            lat: geocoded.lat,
            lng: geocoded.lng,
            city: location.ShipToCity,
            state: location.State
          };
        }
      }
      
      if (!coords) {
        // Only log if not currently geocoding (will be resolved later)
        if (!geocodingInProgress) {
          console.warn(`[MAP] No coordinates found for: ${location.ShipToCity}, ${location.State}, Zip: ${location.ShipToPostalCode}`);
        }
        return;
      }
      
      // Use original location.State for grouping to ensure accurate state grouping
      const key = `${coords.city}-${location.State}`;
      if (!cityAggregation[key]) {
        cityAggregation[key] = {
          lat: coords.lat,
          lng: coords.lng,
          city: coords.city,
          state: location.State,
          sales: 0,
          customers: new Set(),
          orders: 0,
          customerDetails: {}
        };
      }
      cityAggregation[key].sales += location.Sales || 0;
      cityAggregation[key].customers.add(location.CustId);
      cityAggregation[key].orders += location.Orders || 0;
      
      // Aggregate customer details (combine multiple orders from same customer)
      const custKey = location.CustId;
      if (!cityAggregation[key].customerDetails[custKey]) {
        cityAggregation[key].customerDetails[custKey] = {
          custId: location.CustId,
          name: location.ShipToName,
          sales: 0,
          entity: location.Entity,
          postalCode: location.ShipToPostalCode
        };
      }
      cityAggregation[key].customerDetails[custKey].sales += location.Sales || 0;
    });

    return Object.values(cityAggregation).map(city => ({
      lat: city.lat,
      lng: city.lng,
      city: city.city,
      state: city.state,
      sales: city.sales,
      customers: city.customers.size,
      orders: city.orders,
      customerDetails: Object.values(city.customerDetails).sort((a, b) => b.sales - a.sales)
    }));
  }, [cityData, geocodedLocations, geocodingInProgress]);

  // Convert target data to GeoJSON points for clustering
  const targetGeoJSONPoints = useMemo((): TargetPoint[] => {
    if (!targetData || targetData.length === 0) return [];
    
    const points: TargetPoint[] = [];
    
    targetData.forEach((target, index) => {
      let coords: { lat: number; lng: number } | null = null;
      
      // Try zip code first (most accurate)
      if (target.zip) {
        const zipInfo = getZipCodeInfo(target.zip);
        if (zipInfo) {
          coords = { lat: zipInfo.lat, lng: zipInfo.lng };
        }
      }
      
      // Fall back to city+state lookup
      if (!coords) {
        const cityCoords = findCityCoordinates(target.city, target.state);
        if (cityCoords) {
          coords = { lat: cityCoords.lat, lng: cityCoords.lng };
        }
      }
      
      // Fall back to geocoded results
      if (!coords) {
        const key = `${target.city.toLowerCase().trim()}-${target.state.toLowerCase().trim()}-${target.zip || ''}`;
        const geocoded = geocodedLocations.get(key);
        if (geocoded) {
          coords = { lat: geocoded.lat, lng: geocoded.lng };
        }
      }
      
      if (!coords) return;
      
      points.push({
        type: 'Feature',
        properties: {
          cluster: false,
          targetId: `${target.legalName}-${index}`,
          name: target.legalName,
          city: target.city,
          state: target.state,
          zip: target.zip
        },
        geometry: {
          type: 'Point',
          coordinates: [coords.lng, coords.lat]
        }
      });
    });
    
    console.log(`[TARGETS] Created ${points.length} GeoJSON points from ${targetData.length} targets`);
    return points;
  }, [targetData, geocodedLocations]);

  // Create supercluster instance
  const superclusterInstance = useMemo(() => {
    if (targetGeoJSONPoints.length === 0) return null;
    
    const cluster = new Supercluster({
      radius: 20,
      maxZoom: 16,
      minZoom: 0,
    });
    
    cluster.load(targetGeoJSONPoints);
    return cluster;
  }, [targetGeoJSONPoints]);

  // Helper function to expand clusters larger than maxSize
  const expandLargeClusters = useCallback((
    clusters: TargetClusterOrPoint[],
    supercluster: Supercluster,
    maxSize: number
  ): TargetClusterOrPoint[] => {
    const result: TargetClusterOrPoint[] = [];
    
    for (const cluster of clusters) {
      const props = cluster.properties;
      
      // If it's an individual point or cluster size <= maxSize, keep it
      if (!('cluster' in props && props.cluster) || props.point_count <= maxSize) {
        result.push(cluster);
        continue;
      }
      
      // Cluster is too large - expand it to children
      try {
        const children = supercluster.getChildren(props.cluster_id);
        // Recursively process children in case they're also too large
        const expandedChildren = expandLargeClusters(
          children as TargetClusterOrPoint[],
          supercluster,
          maxSize
        );
        result.push(...expandedChildren);
      } catch (e) {
        // If expansion fails, keep the original cluster
        result.push(cluster);
      }
    }
    
    return result;
  }, []);

  // Get clusters for current viewport (max 25 per cluster)
  const targetClusters = useMemo((): TargetClusterOrPoint[] => {
    if (!superclusterInstance) return [];
    
    try {
      const rawClusters = superclusterInstance.getClusters(mapBounds, Math.floor(mapZoom)) as TargetClusterOrPoint[];
      // Expand any clusters with more than 175 targets
      return expandLargeClusters(rawClusters, superclusterInstance, 175);
    } catch (e) {
      console.error('[TARGETS] Error getting clusters:', e);
      return [];
    }
  }, [superclusterInstance, mapBounds, mapZoom, expandLargeClusters]);

  // Keep targetMarkers for export functionality (aggregated view)
  const targetMarkers = useMemo((): TargetMarkerData[] => {
    if (!targetData || targetData.length === 0) return [];
    
    const targetAggregation: Record<string, {
      lat: number;
      lng: number;
      city: string;
      state: string;
      count: number;
      targets: Array<{ name: string; zip: string }>;
    }> = {};

    targetData.forEach(target => {
      let coords: { lat: number; lng: number } | null = null;
      
      if (target.zip) {
        const zipInfo = getZipCodeInfo(target.zip);
        if (zipInfo) {
          coords = { lat: zipInfo.lat, lng: zipInfo.lng };
        }
      }
      
      if (!coords) {
        const cityCoords = findCityCoordinates(target.city, target.state);
        if (cityCoords) {
          coords = { lat: cityCoords.lat, lng: cityCoords.lng };
        }
      }
      
      if (!coords) return;
      
      const aggregationKey = `${target.city.toLowerCase().trim()}-${target.state.toLowerCase().trim()}`;
      if (!targetAggregation[aggregationKey]) {
        targetAggregation[aggregationKey] = {
          lat: coords.lat,
          lng: coords.lng,
          city: target.city,
          state: target.state,
          count: 0,
          targets: []
        };
      }
      targetAggregation[aggregationKey].count += 1;
      targetAggregation[aggregationKey].targets.push({ name: target.legalName, zip: target.zip });
    });

    return Object.values(targetAggregation).map(marker => ({
      ...marker,
      targets: marker.targets.sort((a, b) => a.name.localeCompare(b.name))
    }));
  }, [targetData]);

  // Handle export targets to CSV
  const handleExportTargets = useCallback(() => {
    if (targetMarkers.length === 0) return;
    exportAllTargetsToCSV(targetMarkers);
  }, [targetMarkers]);

  // Create salespeople markers data (filtered by selected rep)
  const salespeopleMarkers = useMemo((): SalespersonMarkerData[] => {
    console.log('[MAP DEBUG] ===== SALESPEOPLE FILTERING =====');
    console.log('[MAP DEBUG] salespeopleData count:', salespeopleData?.length || 0);
    console.log('[MAP DEBUG] salespeopleData repIds:', salespeopleData?.map(p => `"${p.repId}"`).join(', '));
    console.log('[MAP DEBUG] selectedRep value:', `"${selectedRep}"`, 'type:', typeof selectedRep);
    
    if (!salespeopleData || salespeopleData.length === 0) {
      console.log('[MAP DEBUG] No salespeople data available');
      return [];
    }
    
    // Filter by selected rep if not "All"
    const filteredData = selectedRep && selectedRep !== 'All'
      ? salespeopleData.filter(person => {
          const personId = String(person.repId).trim();
          const selectedId = String(selectedRep).trim();
          
          // Try exact match first
          if (personId === selectedId) {
            console.log(`[MAP DEBUG] Exact match: "${personId}"`);
            return true;
          }
          
          // Try numeric comparison (in case of leading zeros or different formats)
          const personIdNum = parseInt(personId, 10);
          const selectedIdNum = parseInt(selectedId, 10);
          if (!isNaN(personIdNum) && !isNaN(selectedIdNum) && personIdNum === selectedIdNum) {
            console.log(`[MAP DEBUG] Numeric match: ${personIdNum}`);
            return true;
          }
          
          console.log(`[MAP DEBUG] No match: personId="${personId}" vs selectedId="${selectedId}"`);
          return false;
        })
      : salespeopleData;
    
    console.log('[MAP DEBUG] filteredData count:', filteredData.length);
    
    return filteredData.map(person => {
      let coords: { lat: number; lng: number } | null = null;
      
      // Try zip code first
      if (person.zip) {
        const zipInfo = getZipCodeInfo(person.zip);
        if (zipInfo) {
          coords = { lat: zipInfo.lat, lng: zipInfo.lng };
        }
      }
      
      // Fall back to city+state
      if (!coords) {
        const cityCoords = findCityCoordinates(person.city, person.state);
        if (cityCoords) {
          coords = { lat: cityCoords.lat, lng: cityCoords.lng };
        }
      }
      
      if (!coords) return null;
      
      return {
        repId: person.repId,
        lat: coords.lat,
        lng: coords.lng,
        name: person.name,
        city: person.city,
        state: person.state,
        zip: person.zip
      };
    }).filter((m): m is SalespersonMarkerData => m !== null);
  }, [salespeopleData, selectedRep]);

  // Enrich GeoJSON with region data
  const enrichedGeoJSON = useMemo(() => {
    if (!statesGeoJSON) return null;

    return {
      ...statesGeoJSON,
      features: statesGeoJSON.features.map(feature => {
        const stateName = feature.properties?.name;
        const stateAbbr = STATE_NAME_TO_ABBR[stateName] || '';
        const region = STATE_TO_REGION[stateAbbr] || 'Unknown';
        const regionInfo = regionDataMap[region];

        return {
          ...feature,
          properties: {
            ...feature.properties,
            stateAbbr,
            region,
            regionSales: regionInfo?.sales || 0,
            regionCustomers: regionInfo?.customers || 0,
            regionOrders: regionInfo?.orders || 0
          }
        };
      })
    };
  }, [statesGeoJSON, regionDataMap]);

  // Calculate max sales for opacity scaling
  const maxRegionSales = useMemo(() => {
    let max = 0;
    Object.values(regionDataMap).forEach(r => {
      if (r.sales > max) max = r.sales;
    });
    return Math.max(max, 1);
  }, [regionDataMap]);

  const handleMarkerClick = useCallback((marker: CityMarkerData) => {
    setSelectedCity(marker);
    mapRef.current?.flyTo({
      center: [marker.lng, marker.lat],
      zoom: 10,
      duration: 1500
    });
  }, []);

  // Handle target pin click - show full list
  const handleTargetClick = useCallback((marker: TargetMarkerData) => {
    setSelectedTarget(marker);
    setHoveredTarget(null);
    mapRef.current?.flyTo({
      center: [marker.lng, marker.lat],
      zoom: 10,
      duration: 1500
    });
  }, []);

  if (loading) {
    return (
      <Card className="border-l-4 border-[#00B259] shadow-lg">
        <CardHeader>
          <CardTitle className="text-[#005596]">Regional Sales Map</CardTitle>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-[500px] w-full rounded-lg" />
        </CardContent>
      </Card>
    );
  }

  if (mapError) {
    return (
      <Card className="border-l-4 border-[#00B259] shadow-lg">
        <CardHeader>
          <CardTitle className="text-[#005596]">Regional Sales Map</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[500px] flex items-center justify-center text-muted-foreground">
            {mapError}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-l-4 border-[#00B259] shadow-lg">
      <CardHeader className="border-b bg-gray-50">
        <div className="flex items-center justify-between">
          <CardTitle className="text-[#005596]">Regional Sales Map</CardTitle>
          <div className="flex items-center gap-4">
            {/* Layer Toggles */}
            <div className="flex items-center gap-3 mr-4">
              <div className="flex items-center gap-1.5">
                <Switch 
                  id="customers" 
                  checked={showCustomers} 
                  onCheckedChange={setShowCustomers}
                  className="scale-75 data-[state=checked]:bg-[#005596]"
                />
                <Label htmlFor="customers" className="text-xs flex items-center gap-1 cursor-pointer">
                  <MapPin className="h-3 w-3 text-[#005596]" fill="#005596" /> Customers
                </Label>
              </div>
              
              <div className="flex items-center gap-1.5">
                <Switch 
                  id="targets" 
                  checked={showTargets} 
                  onCheckedChange={setShowTargets}
                  className="scale-75 data-[state=checked]:bg-red-500"
                />
                <Label htmlFor="targets" className="text-xs flex items-center gap-1 cursor-pointer">
                  <MapPin className="h-3 w-3 text-red-500" fill="#EF4444" /> Targets
                </Label>
              </div>
              
              <div className="flex items-center gap-1.5">
                <Switch 
                  id="salespeople" 
                  checked={showSalespeople}
                  onCheckedChange={setShowSalespeople}
                  className="scale-75 data-[state=checked]:bg-yellow-400"
                />
                <Label htmlFor="salespeople" className="text-xs flex items-center gap-1 cursor-pointer">
                  <MapPin className="h-3 w-3 text-yellow-400" fill="#FACC15" /> Salespeople
                </Label>
              </div>
            </div>
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 hover:bg-[#005596]/10"
                  title="Download data"
                >
                  <Download className="h-4 w-4 text-[#005596]" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem 
                  onClick={handleExport}
                  disabled={cityData.length === 0}
                  className="flex items-center gap-2 cursor-pointer"
                >
                  <Users className="h-4 w-4 text-[#005596]" />
                  <span>Sales Data ({cityData.length})</span>
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={handleExportTargets}
                  disabled={targetMarkers.length === 0}
                  className="flex items-center gap-2 cursor-pointer"
                >
                  <Target className="h-4 w-4 text-red-500" />
                  <span>Target Data ({targetMarkers.reduce((sum, m) => sum + m.count, 0)})</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="h-[500px] relative">
          {geocodingInProgress && (
            <div className="absolute top-4 left-4 z-10 bg-white/95 px-3 py-2 rounded-lg shadow-md flex items-center gap-2 text-sm">
              <Loader2 className="h-4 w-4 animate-spin text-[#005596]" />
              <span className="text-muted-foreground">Locating additional customers...</span>
            </div>
          )}
          {enrichedGeoJSON ? (
            <Map
              ref={mapRef}
              mapLib={import('mapbox-gl') as any}
              mapboxAccessToken={MAPBOX_TOKEN}
              initialViewState={{
                longitude: -98,
                latitude: 39,
                zoom: 3.5
              }}
              style={{ width: '100%', height: '100%' }}
              mapStyle={MAP_STYLE}
              onMove={(evt: ViewStateChangeEvent) => {
                setMapZoom(evt.viewState.zoom);
                const map = mapRef.current?.getMap();
                if (map) {
                  const bounds = map.getBounds();
                  if (bounds) {
                    setMapBounds([
                      bounds.getWest(),
                      bounds.getSouth(),
                      bounds.getEast(),
                      bounds.getNorth()
                    ]);
                  }
                }
              }}
              onLoad={() => {
                const map = mapRef.current?.getMap();
                if (map) {
                  const bounds = map.getBounds();
                  if (bounds) {
                    setMapBounds([
                      bounds.getWest(),
                      bounds.getSouth(),
                      bounds.getEast(),
                      bounds.getNorth()
                    ]);
                  }
                }
              }}
            >
              <NavigationControl position="top-right" />
              
              <Source id="states" type="geojson" data={enrichedGeoJSON}>
                <Layer
                  id="state-fills"
                  type="fill"
                  paint={{
                    'fill-color': [
                      'match',
                      ['get', 'region'],
                      'Northeast', REGION_COLORS.Northeast,
                      'Midwest', REGION_COLORS.Midwest,
                      'South', REGION_COLORS.South,
                      'West', REGION_COLORS.West,
                      '#CCCCCC'
                    ],
                    'fill-opacity': [
                      'interpolate',
                      ['linear'],
                      ['get', 'regionSales'],
                      0, 0.3,
                      maxRegionSales, 0.8
                    ]
                  }}
                />
                <Layer
                  id="state-borders"
                  type="line"
                  paint={{
                    'line-color': '#ffffff',
                    'line-width': 1.5
                  }}
                />
              </Source>

              {/* County boundaries - visible when zoomed in */}
              <Source 
                id="counties" 
                type="geojson" 
                data="https://raw.githubusercontent.com/plotly/datasets/master/geojson-counties-fips.json"
              >
                <Layer
                  id="county-borders"
                  type="line"
                  paint={{
                    'line-color': '#ffffff',
                    'line-width': 0.3,
                    'line-opacity': [
                      'interpolate',
                      ['linear'],
                      ['zoom'],
                      5, 0,
                      6, 0.3,
                      8, 0.5
                    ]
                  }}
                />
              </Source>

              {/* City Pin Markers (Blue - Customers) */}
              {showCustomers && cityMarkers.map((marker, index) => (
                <Marker
                  key={`customer-${marker.city}-${marker.state}-${index}`}
                  longitude={marker.lng}
                  latitude={marker.lat}
                  anchor="bottom"
                  onClick={(e) => {
                    e.originalEvent.stopPropagation();
                    handleMarkerClick(marker);
                  }}
                >
                  <div 
                    className="cursor-pointer transform hover:scale-110 transition-transform"
                    onMouseEnter={() => setHoverInfo({
                      longitude: marker.lng,
                      latitude: marker.lat,
                      cityName: marker.city,
                      cityState: marker.state,
                      citySales: marker.sales,
                      cityCustomers: marker.customers,
                      cityOrders: marker.orders
                    })}
                    onMouseLeave={() => setHoverInfo(null)}
                  >
                    <MapPin 
                      className="w-6 h-6 text-[#005596] drop-shadow-md" 
                      fill="#005596"
                      strokeWidth={1.5}
                      stroke="#ffffff"
                    />
                  </div>
                </Marker>
              ))}

              {/* Target Clusters and Pins (Red) - Using Supercluster */}
              {showTargets && targetClusters.map((cluster) => {
                const [lng, lat] = cluster.geometry.coordinates;
                const props = cluster.properties;
                
                // Cluster marker
                if ('cluster' in props && props.cluster) {
                  const clusterId = props.cluster_id;
                  const pointCount = props.point_count;
                  
                  return (
                    <Marker
                      key={`cluster-${clusterId}`}
                      longitude={lng}
                      latitude={lat}
                      anchor="bottom"
                    >
                      <div 
                        className="cursor-pointer transform hover:scale-110 transition-transform"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (superclusterInstance) {
                            // Get all individual targets in this cluster
                            const leaves = superclusterInstance.getLeaves(clusterId, Infinity);
                            
                            // Build target list from cluster leaves
                            const clusterTargets = leaves.map((leaf: any) => ({
                              name: leaf.properties.name,
                              zip: leaf.properties.zip
                            }));
                            
                            // Get city/state from first target
                            const firstLeaf = leaves[0]?.properties;
                            
                            const clusterMarkerData: TargetMarkerData = {
                              lat,
                              lng,
                              city: firstLeaf?.city || 'Multiple Cities',
                              state: firstLeaf?.state || '',
                              count: pointCount,
                              targets: clusterTargets
                            };
                            
                            // Show the target details popup
                            handleTargetClick(clusterMarkerData);
                          }
                        }}
                      >
                        <MapPin 
                          className="w-5 h-5 text-red-500 drop-shadow-md" 
                          fill="#EF4444"
                          strokeWidth={1.5}
                          stroke="#ffffff"
                        />
                      </div>
                    </Marker>
                  );
                }
                
                // Individual target marker
                const targetProps = props as TargetPointProperties;
                const targetMarkerData: TargetMarkerData = {
                  lat,
                  lng,
                  city: targetProps.city,
                  state: targetProps.state,
                  count: 1,
                  targets: [{ name: targetProps.name, zip: targetProps.zip }]
                };
                
                return (
                  <Marker
                    key={`target-${targetProps.targetId}`}
                    longitude={lng}
                    latitude={lat}
                    anchor="bottom"
                  >
                    <div 
                      className="cursor-pointer transform hover:scale-110 transition-transform relative"
                      onMouseEnter={() => setHoveredTarget(targetMarkerData)}
                      onMouseLeave={() => setHoveredTarget(null)}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleTargetClick(targetMarkerData);
                      }}
                    >
                      <MapPin 
                        className="w-5 h-5 text-red-500 drop-shadow-md" 
                        fill="#EF4444"
                        strokeWidth={1.5}
                        stroke="#ffffff"
                      />
                    </div>
                  </Marker>
                );
              })}

              {/* Salespeople Pin Markers (Yellow) */}
              {showSalespeople && salespeopleMarkers.map((marker, index) => (
                <Marker
                  key={`salesperson-${marker.name}-${index}`}
                  longitude={marker.lng}
                  latitude={marker.lat}
                  anchor="bottom"
                >
                  <div 
                    className="cursor-pointer transform hover:scale-110 transition-transform"
                    onMouseEnter={() => setHoveredSalesperson(marker)}
                    onMouseLeave={() => setHoveredSalesperson(null)}
                  >
                    <MapPin 
                      className="w-6 h-6 text-yellow-400 drop-shadow-md" 
                      fill="#FACC15"
                      strokeWidth={1.5}
                      stroke="#ffffff"
                    />
                  </div>
                </Marker>
              ))}

              {/* Hover popup for customer city pins */}
              {hoverInfo && !selectedCity && !hoveredTarget && (
                <Popup
                  longitude={hoverInfo.longitude}
                  latitude={hoverInfo.latitude}
                  closeButton={false}
                  closeOnClick={false}
                  anchor="bottom"
                  offset={25}
                  className="z-50"
                >
                  <div className="p-2 min-w-[180px]">
                    <div className="font-semibold text-sm border-b pb-1 mb-2">
                      {hoverInfo.cityName}, {hoverInfo.cityState}
                    </div>
                    <div className="space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Sales:</span>
                        <span className="font-medium">{formatCurrency(hoverInfo.citySales)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Customers:</span>
                        <span className="font-medium">{hoverInfo.cityCustomers.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Orders:</span>
                        <span className="font-medium">{hoverInfo.cityOrders.toLocaleString()}</span>
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground mt-2 italic">Click for customer details</p>
                  </div>
                </Popup>
              )}

              {/* Hover popup for target pins */}
              {hoveredTarget && !selectedTarget && (
                <Popup
                  longitude={hoveredTarget.lng}
                  latitude={hoveredTarget.lat}
                  closeButton={false}
                  closeOnClick={false}
                  anchor="bottom"
                  offset={20}
                  className="z-50"
                >
                  <div className="p-2 min-w-[180px] max-w-[250px]">
                    <div className="font-semibold text-sm text-red-600 border-b pb-1 mb-2 flex items-center gap-1">
                      <Target className="h-3 w-3" /> 
                      {hoveredTarget.count} Target{hoveredTarget.count > 1 ? 's' : ''}
                    </div>
                    <div className="text-xs text-gray-500 mb-2">
                      {hoveredTarget.city}, {hoveredTarget.state}
                    </div>
                    <div className="space-y-1">
                      {hoveredTarget.targets.slice(0, 5).map((t, idx) => (
                        <div key={idx} className="text-xs text-gray-700 truncate" title={t.name}>
                          • {t.name}
                        </div>
                      ))}
                      {hoveredTarget.count > 5 && (
                        <div className="text-xs text-gray-400 italic">
                          ...and {hoveredTarget.count - 5} more
                        </div>
                      )}
                    </div>
                    <p className="text-xs text-red-400 mt-2 italic">Click for full list</p>
                  </div>
                </Popup>
              )}

              {/* Selected target popup with FULL alphabetical target list */}
              {selectedTarget && (
                <Popup
                  longitude={selectedTarget.lng}
                  latitude={selectedTarget.lat}
                  closeButton={true}
                  onClose={() => setSelectedTarget(null)}
                  anchor="bottom"
                  offset={20}
                  maxWidth="350px"
                  className="z-50"
                >
                  <div className="p-3 min-w-[280px] max-w-[350px]">
                    <div className="font-bold text-base border-b pb-2 mb-3 text-red-600 flex items-center gap-2">
                      <Target className="h-4 w-4" />
                      {selectedTarget.count} Target{selectedTarget.count > 1 ? 's' : ''} - {selectedTarget.city}, {selectedTarget.state}
                    </div>
                    <div className="max-h-[300px] overflow-y-auto space-y-2">
                      {selectedTarget.targets.map((target, idx) => (
                        <div 
                          key={idx}
                          className="bg-red-50 rounded p-2 text-sm border border-red-100"
                        >
                          <div className="font-medium text-gray-900">{target.name}</div>
                          <div className="text-xs text-gray-500">ZIP: {target.zip}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </Popup>
              )}

              {/* Hover popup for salespeople pins */}
              {hoveredSalesperson && (
                <Popup
                  longitude={hoveredSalesperson.lng}
                  latitude={hoveredSalesperson.lat}
                  closeButton={false}
                  closeOnClick={false}
                  anchor="bottom"
                  offset={25}
                  className="z-50"
                >
                  <div className="p-2 min-w-[160px]">
                    <div className="font-semibold text-sm text-yellow-500 border-b pb-1 mb-2">
                      👤 Sales Representative
                    </div>
                    <div className="font-medium text-gray-900">{hoveredSalesperson.name}</div>
                    <div className="text-xs text-gray-500 mt-1">
                      {hoveredSalesperson.city}, {hoveredSalesperson.state} {hoveredSalesperson.zip}
                    </div>
                  </div>
                </Popup>
              )}

              {/* Selected city popup with customer details */}
              {selectedCity && (
                <Popup
                  longitude={selectedCity.lng}
                  latitude={selectedCity.lat}
                  closeButton={true}
                  onClose={() => setSelectedCity(null)}
                  anchor="bottom"
                  offset={25}
                  maxWidth="350px"
                  className="z-50"
                >
                  <div className="p-3 min-w-[300px] max-w-[350px]">
                    {/* Header */}
                    <div className="font-bold text-base border-b pb-2 mb-3 text-[#005596]">
                      {selectedCity.city}, {selectedCity.state}
                    </div>
                    
                    {/* Summary Stats */}
                    <div className="grid grid-cols-3 gap-2 text-center mb-3 pb-3 border-b">
                      <div>
                        <div className="text-xs text-gray-500">Total Sales</div>
                        <div className="font-semibold text-sm">{formatCurrency(selectedCity.sales)}</div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-500">Customers</div>
                        <div className="font-semibold text-sm">{selectedCity.customers}</div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-500">Orders</div>
                        <div className="font-semibold text-sm">{selectedCity.orders}</div>
                      </div>
                    </div>
                    
                    {/* Customer List Header */}
                    <div className="text-xs font-semibold text-gray-600 mb-2">
                      Customers ({selectedCity.customerDetails.length})
                    </div>
                    
                    {/* Scrollable Customer List */}
                    <div className="max-h-[200px] overflow-y-auto space-y-2">
                      {selectedCity.customerDetails.map((customer, idx) => (
                        <div 
                          key={`${customer.custId}-${idx}`}
                          className="bg-gray-50 rounded p-2 text-xs border"
                        >
                          <div className="font-medium text-gray-900 truncate" title={customer.name}>
                            {customer.name}
                          </div>
                          <div className="flex justify-between items-center mt-1">
                            <span className="text-gray-500">{customer.entity}</span>
                            <span className="font-semibold text-[#005596]">
                              {formatCurrency(customer.sales)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </Popup>
              )}
            </Map>
          ) : (
            <div className="h-full flex items-center justify-center">
              <Skeleton className="h-full w-full" />
            </div>
          )}
        </div>

        {/* Legend */}
        <div className="p-4 border-t bg-gray-50">
          <div className="flex flex-wrap items-center gap-4 justify-center">
          {Object.entries(REGION_COLORS).map(([region, color]) => {
              const data = regionDataMap[region];
              return (
                <div key={region} className="flex items-center gap-2">
                  <div 
                    className="w-4 h-4 rounded"
                    style={{ backgroundColor: color }}
                  />
                  <span className="text-sm font-medium">{region}</span>
                  <span className="text-xs text-muted-foreground">
                    ({formatCurrency(data?.sales || 0)})
                  </span>
                </div>
              );
            })}
            <div className="flex items-center gap-2 ml-4 pl-4 border-l">
              {showCustomers && (
                <>
                  <MapPin className="w-4 h-4 text-[#005596]" fill="#005596" stroke="#ffffff" strokeWidth={1.5} />
                  <span className="text-sm font-medium">Customer ({cityMarkers.length})</span>
                </>
              )}
              {showTargets && (
                <div className="flex items-center gap-2 ml-2">
                  <MapPin className="w-4 h-4 text-red-500" fill="#EF4444" stroke="#ffffff" strokeWidth={1.5} />
                  <span className="text-sm font-medium">Target ({targetMarkers.length})</span>
                </div>
              )}
              {showSalespeople && (
                <div className="flex items-center gap-2 ml-2">
                  <MapPin className="w-4 h-4 text-yellow-400" fill="#FACC15" stroke="#ffffff" strokeWidth={1.5} />
                  <span className="text-sm font-medium">Salespeople ({salespeopleMarkers.length})</span>
                </div>
              )}
            </div>
          </div>
          <p className="text-xs text-center text-muted-foreground mt-2">
            Drag to pan • Scroll to zoom • Hover pin for preview • Click pin for details
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
