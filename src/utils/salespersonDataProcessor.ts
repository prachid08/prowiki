export interface SalespersonLocation {
  repId: string;
  name: string;
  city: string;
  state: string;
  zip: string;
}

export async function loadSalespeople(): Promise<SalespersonLocation[]> {
  try {
    const response = await fetch('/data/Salespeople.csv');
    const text = await response.text();
    
    // Parse CSV (skip header row)
    const lines = text.trim().split('\n').slice(1);
    
    const salespeople: SalespersonLocation[] = [];
    
    for (const line of lines) {
      if (!line.trim()) continue;
      
      // New format: Rep1Id,"Name, Full",City,State,Zip
      const match = line.match(/^(\d+),"([^"]+)",([^,]+),([^,]+),(\d+)/);
      if (match) {
        salespeople.push({
          repId: match[1].trim(),
          name: match[2].trim(),
          city: match[3].trim(),
          state: match[4].trim(),
          zip: match[5].padStart(5, '0')
        });
      } else {
        // Handle non-quoted names: Rep1Id,Name,City,State,Zip
        const parts = line.split(',');
        if (parts.length >= 5) {
          salespeople.push({
            repId: parts[0].trim(),
            name: parts[1].trim(),
            city: parts[2].trim(),
            state: parts[3].trim(),
            zip: parts[4].trim().padStart(5, '0')
          });
        }
      }
    }
    
    console.log(`[SALESPEOPLE] Loaded ${salespeople.length} salespeople records`);
    return salespeople;
  } catch (error) {
    console.error('[SALESPEOPLE] Failed to load salespeople:', error);
    return [];
  }
}
