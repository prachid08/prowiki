// Mapbox Geocoding API utility with localStorage caching

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN || "";
const GEOCODE_CACHE_KEY = 'mapbox_geocode_cache';
const CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

interface GeocodeCacheEntry {
  lat: number;
  lng: number;
  city: string;
  state: string;
  timestamp: number;
}

interface GeocodeCache {
  [key: string]: GeocodeCacheEntry;
}

// Load cache from localStorage
function loadCache(): GeocodeCache {
  try {
    const cached = localStorage.getItem(GEOCODE_CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached) as GeocodeCache;
      // Clean up expired entries
      const now = Date.now();
      const cleaned: GeocodeCache = {};
      Object.entries(parsed).forEach(([key, entry]) => {
        if (now - entry.timestamp < CACHE_TTL_MS) {
          cleaned[key] = entry;
        }
      });
      return cleaned;
    }
  } catch (e) {
    console.warn('[Geocoder] Failed to load cache:', e);
  }
  return {};
}

// Save cache to localStorage
function saveCache(cache: GeocodeCache): void {
  try {
    localStorage.setItem(GEOCODE_CACHE_KEY, JSON.stringify(cache));
  } catch (e) {
    console.warn('[Geocoder] Failed to save cache:', e);
  }
}

// Create a cache key from address components
function createCacheKey(city: string, state: string, zipCode?: string): string {
  return `${city.toLowerCase().trim()}-${state.toLowerCase().trim()}-${zipCode || ''}`;
}

// Geocode a single address using Mapbox API
export async function geocodeAddress(
  city: string,
  state: string,
  zipCode?: string
): Promise<{ lat: number; lng: number; city: string; state: string } | null> {
  if (!MAPBOX_TOKEN) {
    console.warn("[Geocoder] VITE_MAPBOX_TOKEN is not set; skipping geocoding");
    return null;
  }

  const cacheKey = createCacheKey(city, state, zipCode);
  const cache = loadCache();
  
  // Check cache first
  if (cache[cacheKey]) {
    return {
      lat: cache[cacheKey].lat,
      lng: cache[cacheKey].lng,
      city: cache[cacheKey].city,
      state: cache[cacheKey].state
    };
  }
  
  // Build search query - prioritize ZIP code if available (most accurate)
  const query = zipCode 
    ? `${zipCode}, USA`
    : `${city}, ${state}, USA`;
  
  try {
    const response = await fetch(
      `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?access_token=${MAPBOX_TOKEN}&country=US&types=postcode,place,locality&limit=1`
    );
    
    if (!response.ok) {
      console.warn(`[Geocoder] API error for "${query}":`, response.status);
      return null;
    }
    
    const data = await response.json();
    
    if (data.features?.length > 0) {
      const [lng, lat] = data.features[0].center;
      const result = { lat, lng, city, state };
      
      // Cache the result
      cache[cacheKey] = { ...result, timestamp: Date.now() };
      saveCache(cache);
      
      return result;
    }
    
    console.warn(`[Geocoder] No results for "${query}"`);
    return null;
  } catch (error) {
    console.error(`[Geocoder] Failed to geocode "${query}":`, error);
    return null;
  }
}

// Batch geocode multiple addresses with rate limiting
export async function batchGeocodeAddresses(
  addresses: Array<{ city: string; state: string; zipCode?: string }>
): Promise<Map<string, { lat: number; lng: number; city: string; state: string }>> {
  const results = new Map<string, { lat: number; lng: number; city: string; state: string }>();
  const cache = loadCache();
  
  // Separate cached vs uncached addresses
  const uncached: Array<{ city: string; state: string; zipCode?: string; key: string }> = [];
  
  addresses.forEach(addr => {
    const key = createCacheKey(addr.city, addr.state, addr.zipCode);
    if (cache[key]) {
      results.set(key, {
        lat: cache[key].lat,
        lng: cache[key].lng,
        city: cache[key].city,
        state: cache[key].state
      });
    } else {
      uncached.push({ ...addr, key });
    }
  });
  
  console.log(`[Geocoder] ${results.size} cached, ${uncached.length} to geocode`);
  
  // Geocode uncached addresses with rate limiting (batch of 10, 100ms delay)
  const BATCH_SIZE = 10;
  const DELAY_MS = 100;
  
  for (let i = 0; i < uncached.length; i += BATCH_SIZE) {
    const batch = uncached.slice(i, i + BATCH_SIZE);
    
    const batchPromises = batch.map(async (addr) => {
      const result = await geocodeAddress(addr.city, addr.state, addr.zipCode);
      if (result) {
        results.set(addr.key, result);
      }
    });
    
    await Promise.all(batchPromises);
    
    // Add delay between batches to avoid rate limiting
    if (i + BATCH_SIZE < uncached.length) {
      await new Promise(resolve => setTimeout(resolve, DELAY_MS));
    }
  }
  
  console.log(`[Geocoder] Total geocoded: ${results.size}/${addresses.length}`);
  return results;
}

// Get cached coordinates without making API calls
export function getCachedCoordinates(
  city: string,
  state: string,
  zipCode?: string
): { lat: number; lng: number; city: string; state: string } | null {
  const cacheKey = createCacheKey(city, state, zipCode);
  const cache = loadCache();
  
  if (cache[cacheKey]) {
    return {
      lat: cache[cacheKey].lat,
      lng: cache[cacheKey].lng,
      city: cache[cacheKey].city,
      state: cache[cacheKey].state
    };
  }
  return null;
}

// Clear specific location from cache (for fixing bad data)
export function clearGeocodeCacheEntry(city: string, state: string, zipCode?: string): void {
  const cacheKey = createCacheKey(city, state, zipCode);
  const cache = loadCache();
  if (cache[cacheKey]) {
    delete cache[cacheKey];
    saveCache(cache);
    console.log(`[Geocoder] Cleared cache entry: ${cacheKey}`);
  }
}

// Clear entire geocode cache
export function clearGeocodeCache(): void {
  localStorage.removeItem(GEOCODE_CACHE_KEY);
  console.log('[Geocoder] Cleared entire geocode cache');
}
