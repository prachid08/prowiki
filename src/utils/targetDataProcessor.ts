import * as XLSX from 'xlsx-js-style';

export interface TargetLocation {
  legalName: string;
  city: string;
  state: string;
  zip: string;
}

export async function loadTargets(): Promise<TargetLocation[]> {
  try {
    const response = await fetch('/data/Targets.xlsx');
    const arrayBuffer = await response.arrayBuffer();
    const workbook = XLSX.read(arrayBuffer, { type: 'array' });
    
    // Parse first sheet
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(sheet);
    
    console.log(`[TARGETS] Loaded ${data.length} target records`);
    
    return data.map((row: any) => ({
      legalName: row['Legal Name'] || '',
      city: row['City'] || '',
      state: row['State'] || '',
      zip: String(row['Zip'] || '').padStart(5, '0')
    })).filter(t => t.city && t.state); // Filter out empty rows
  } catch (error) {
    console.error('[TARGETS] Failed to load targets:', error);
    return [];
  }
}
