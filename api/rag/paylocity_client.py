"""
Paylocity API Client

Handles authentication and data fetching from Paylocity API.
Aggregates data by cost center - no employee-level data is returned.
Supports multiple companies with company-specific Paylocity IDs.
"""

import os
import base64
import time
import requests
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from typing import Dict, List, Optional, Tuple
from dotenv import load_dotenv

# Load .env from the api directory (where this module lives)
env_path = Path(__file__).resolve().parent.parent / '.env'
load_dotenv(dotenv_path=env_path)

# Company-to-Paylocity ID mapping (defaults provided)
PAYLOCITY_COMPANY_MAP = {
    'CLE': os.getenv('PAYLOCITY_COMPANY_CLE', '101858'),
    'PAS': os.getenv('PAYLOCITY_COMPANY_PAS', '101857'),
}


def get_weblink_id():
    """Get Weblink ID - read fresh from environment each time."""
    return os.getenv('PROD_WEBLINK_ID')


def get_weblink_secret():
    """Get Weblink Secret - read fresh from environment each time."""
    return os.getenv('PROD_WEBLINK_SECRET')


def get_company_id():
    """Get legacy company ID - read fresh from environment."""
    return os.getenv('PAYLOCITY_COMPANY_ID')


def get_paylocity_company_id(company: str) -> str:
    """Get Paylocity company ID for a database company code."""
    if company not in PAYLOCITY_COMPANY_MAP:
        raise ValueError(f"Company {company} not configured in Paylocity. Available: {list(PAYLOCITY_COMPANY_MAP.keys())}")
    return PAYLOCITY_COMPANY_MAP[company]


def get_available_paylocity_companies() -> List[str]:
    """Get list of companies available in Paylocity."""
    return list(PAYLOCITY_COMPANY_MAP.keys())

BASE_URL = 'https://api.paylocity.com'
TOKEN_URL = f"{BASE_URL}/IdentityServer/connect/token"

# Category mappings (from original script)
MAP_GROSS = ['HOL', 'REG', 'VAC', 'FLOAT', 'BRVMT', 'OT', 'OVRN', 'GTL1', 'BONUS', 'PTO', 'VACSM']
MAP_ER_TAXES = ['FUTA', 'MED-R', 'MNSUI', 'MNSUR', 'SS-R', 'MNDW', 'MNPFL', 'WISUI', 'IASUI', 'SDADM', 'SDAST', 'SDSUI', 'NYCLA', 'NYSUI']
MAP_BENEFITS = ['ERDEN', 'ERLIF', 'ERLTD', 'ERMED', 'ERVIS', 'GTL1', 'ERSTD']


def determine_category(det: str, code: str) -> str:
    """Determine the category for a pay code."""
    code = code.upper()
    
    if det == 'E':
        if code in MAP_GROSS:
            return "Gross"
        if code in MAP_BENEFITS:
            return "Benefits"
        return "Gross"
    
    if det == 'T':
        if code in MAP_ER_TAXES:
            return "ER Taxes"
        if code.endswith('-R'):
            return "ER Taxes"
        return "Other"
    
    if code in MAP_BENEFITS:
        return "Benefits"
    
    return "Other"


class PaylocityClient:
    """Client for Paylocity API with caching and aggregation."""
    
    def __init__(self, company: str = None):
        """
        Initialize client for a specific company.
        
        Args:
            company: Company code (CLE or PAS). If None, uses legacy COMPANY_ID.
        """
        self.token = None
        self.employee_cache = {}
        self.company = company
        
        # Determine company ID
        legacy_company_id = get_company_id()
        if company:
            self.company_id = get_paylocity_company_id(company)
        elif legacy_company_id:
            self.company_id = legacy_company_id
        else:
            raise ValueError("Either company or PAYLOCITY_COMPANY_ID must be configured")
        
        # Read credentials at instantiation time (lazy loading)
        self.weblink_id = get_weblink_id()
        self.weblink_secret = get_weblink_secret()
        
        # Validate credentials
        if not self.weblink_id or not self.weblink_secret:
            raise ValueError("PROD_WEBLINK_ID and PROD_WEBLINK_SECRET must be configured")
    
    def authenticate(self) -> bool:
        """Authenticate with Paylocity API."""
        print("[PAYLOCITY] Authenticating...")
        
        creds = f"{self.weblink_id}:{self.weblink_secret}"
        encoded = base64.b64encode(creds.encode()).decode()
        
        headers = {
            'Authorization': f'Basic {encoded}',
            'Content-Type': 'application/x-www-form-urlencoded'
        }
        data = {'grant_type': 'client_credentials', 'scope': 'WebLinkAPI'}
        
        try:
            response = requests.post(TOKEN_URL, headers=headers, data=data, timeout=30)
            response.raise_for_status()
            self.token = response.json().get('access_token')
            print("[PAYLOCITY] Authentication successful")
            return True
        except Exception as e:
            print(f"[PAYLOCITY] Authentication failed: {e}")
            return False
    
    def get_headers(self) -> Dict:
        """Get authorization headers, authenticating if needed."""
        if not self.token:
            self.authenticate()
        return {'Authorization': f"Bearer {self.token}", 'Accept': 'application/json'}
    
    def get_all_employees(self) -> List[Dict]:
        """Fetch all employees with pagination."""
        print(f"[PAYLOCITY] Fetching employee list for company {self.company or self.company_id}...")
        
        all_employees = []
        page_number = 0
        page_size = 1000
        status_filter = "A,T,L,R,S,C,D"
        
        while True:
            params = {
                'pagesize': page_size,
                'pagenumber': page_number,
                'statusCode': status_filter,
                'includetotalcount': 'true'
            }
            url = f"{BASE_URL}/api/v2/companies/{self.company_id}/employees"
            
            try:
                res = requests.get(url, headers=self.get_headers(), params=params, timeout=60)
                if res.status_code == 406:
                    print(f"[PAYLOCITY] Error 406: Access Denied for Company {self.company_id}")
                    break
                res.raise_for_status()
                
                batch = res.json()
                if not batch:
                    break
                
                all_employees.extend(batch)
                
                total_str = res.headers.get('X-Pcty-Total-Count')
                if total_str and total_str.isdigit():
                    total_count = int(total_str)
                    if len(all_employees) >= total_count:
                        break
                
                page_number += 1
                
            except Exception as e:
                print(f"[PAYLOCITY] Error fetching employees: {e}")
                break
        
        print(f"[PAYLOCITY] Loaded {len(all_employees)} employees")
        return all_employees
    
    def get_employee_cost_center(self, emp_id: str, target_company_id: str = None) -> str:
        """Get the cost center for an employee."""
        target = target_company_id or self.company_id
        cache_key = f"{target}_{emp_id}"
        
        if cache_key in self.employee_cache:
            return self.employee_cache[cache_key]
        
        url = f"{BASE_URL}/api/v2/companies/{target}/employees/{emp_id}"
        try:
            res = requests.get(url, headers=self.get_headers(), timeout=30)
            res.raise_for_status()
            data = res.json()
            cc = (data.get('costCenter1') or 
                  data.get('departmentPosition', {}).get('costCenter1') or 
                  "000-Default")
            self.employee_cache[cache_key] = cc
            return cc
        except Exception:
            return "000-Default"
    
    def get_check_details(self, emp_id: str, year: str, check_date: str, 
                         target_company_id: str = None) -> Optional[Dict]:
        """Get pay statement details for an employee."""
        target = target_company_id or self.company_id
        # Include pagesize=300 to ensure all pay codes/transactions are returned
        url = f"{BASE_URL}/api/v2/companies/{target}/employees/{emp_id}/paystatement/details/{year}/{check_date}?pagesize=300"
        
        try:
            res = requests.get(url, headers=self.get_headers(), timeout=30)
            if res.status_code == 404:
                return None
            res.raise_for_status()
            return res.json()
        except Exception:
            return None
    
    def get_check_summary(self, emp_id: str, year: str, check_date: str,
                         target_company_id: str = None) -> Optional[Dict]:
        """Get pay statement summary for an employee (contains OT data)."""
        target = target_company_id or self.company_id
        url = f"{BASE_URL}/api/v2/companies/{target}/employees/{emp_id}/paystatement/summary/{year}/{check_date}"
        
        try:
            res = requests.get(url, headers=self.get_headers(), timeout=30)
            if res.status_code == 404:
                return None
            res.raise_for_status()
            return res.json()
        except Exception:
            return None
    
    def sync_payroll_data(self, check_date: str, 
                         progress_callback=None) -> Tuple[List[Dict], List[Dict], Dict]:
        """
        Sync payroll data for a check date.
        
        Returns aggregated data by cost center AND employee-level data for drill-down.
        
        Args:
            check_date: The check date (YYYY-MM-DD)
            progress_callback: Optional callback(processed, found, total)
        
        Returns:
            Tuple of (aggregated_data_list, employee_data_list, stats_dict)
        """
        company_label = self.company or self.company_id
        print(f"[PAYLOCITY] Syncing payroll data for {check_date} (company: {company_label})...")
        
        # Parse year from check_date
        year = check_date.split('-')[0]
        
        # Fetch all employees
        employees = self.get_all_employees()
        if not employees:
            return [], [], {'error': 'No employees found'}
        
        total_employees = len(employees)
        processed_count = 0
        found_count = 0
        
        # Aggregate by cost center
        agg_data = defaultdict(lambda: {
            "gross": 0.0,
            "er_taxes": 0.0,
            "benefits": 0.0,
            "ot_hours": 0.0,
            "ot_dollars": 0.0,
            "regular_hours": 0.0,
            "regular_dollars": 0.0
        })
        
        # Employee-level data for drill-down
        employee_data = []
        
        def fetch_employee_details(emp):
            """Fetch and process details for one employee."""
            nonlocal processed_count, found_count
            
            emp_id = emp.get('employeeId')
            target = emp.get('force_cid', self.company_id)
            
            data = self.get_check_details(emp_id, year, check_date, target)
            time.sleep(0.2)  # Rate limiting
            
            processed_count += 1
            
            if data is None:
                return None
            
            found_count += 1
            
            # Get home cost center
            home_cc = self.get_employee_cost_center(emp_id, target)
            
            # Normalize transactions
            if isinstance(data, list):
                transactions = data
            elif isinstance(data, dict):
                transactions = [data]
            else:
                transactions = []
            
            results = []
            
            # Track totals for this employee BY COST CENTER (for drill-down matching)
            emp_by_cc = defaultdict(lambda: {
                'employee_id': emp_id,
                'gross': 0.0,
                'er_taxes': 0.0,
                'benefits': 0.0,
                'ot_hours': 0.0,
                'ot_dollars': 0.0,
                'regular_hours': 0.0,
                'regular_dollars': 0.0
            })
            
            for item in transactions:
                det = item.get('det')
                code = item.get('detCode') or "?"
                dtype = item.get('detType') or ""
                amt = float(item.get('amount') or 0)
                cc = item.get('costCenter1') or home_cc
                
                if amt == 0:
                    continue
                
                cat = determine_category(det, code)
                is_memo = (item.get('transactionType') == 'M' or dtype == 'Memo')
                
                if is_memo:
                    if cat == "Benefits":
                        pass
                    elif cat == "Gross" and code in MAP_GROSS:
                        pass
                    else:
                        continue
                
                # Only track employer costs (Gross, ER Taxes, Benefits)
                if cat in ["Gross", "ER Taxes", "Benefits"]:
                    results.append({
                        'cost_center': cc,
                        'category': cat,
                        'amount': amt
                    })
                    # Track for employee totals BY TRANSACTION COST CENTER
                    if cat == "Gross":
                        emp_by_cc[cc]['gross'] += amt
                    elif cat == "ER Taxes":
                        emp_by_cc[cc]['er_taxes'] += amt
                    elif cat == "Benefits":
                        emp_by_cc[cc]['benefits'] += amt
            
            # Get OT and Regular hours from pay statement SUMMARY (not details)
            # Note: OT/Regular hours are summary-level, not broken down by transaction CC
            # Assign to home CC since that's the employee's primary assignment
            summary = self.get_check_summary(emp_id, year, check_date, target)
            if summary:
                # Summary may be a list with one item
                source = summary[0] if isinstance(summary, list) and summary else summary
                if isinstance(source, dict):
                    ot_hours = source.get('overtimeHours', 0) or 0
                    ot_dollars = source.get('overtimeDollars', 0) or 0
                    regular_hours = source.get('regularHours', 0) or 0
                    regular_dollars = source.get('regularDollars', 0) or 0
                    
                    if ot_hours > 0 or ot_dollars > 0 or regular_hours > 0 or regular_dollars > 0:
                        results.append({
                            'cost_center': home_cc,
                            'ot_hours': ot_hours,
                            'ot_dollars': ot_dollars,
                            'regular_hours': regular_hours,
                            'regular_dollars': regular_dollars
                        })
                        # Assign hours to home CC in employee tracking
                        emp_by_cc[home_cc]['ot_hours'] = ot_hours
                        emp_by_cc[home_cc]['ot_dollars'] = ot_dollars
                        emp_by_cc[home_cc]['regular_hours'] = regular_hours
                        emp_by_cc[home_cc]['regular_dollars'] = regular_dollars
            
            # Convert emp_by_cc to list of employee records (one per cost center)
            emp_records = []
            for cc, totals in emp_by_cc.items():
                if (totals['gross'] > 0 or totals['er_taxes'] > 0 or 
                    totals['benefits'] > 0 or totals['regular_hours'] > 0):
                    emp_records.append({
                        'employee_id': emp_id,
                        'cost_center': cc,
                        'gross': totals['gross'],
                        'er_taxes': totals['er_taxes'],
                        'benefits': totals['benefits'],
                        'ot_hours': totals['ot_hours'],
                        'ot_dollars': totals['ot_dollars'],
                        'regular_hours': totals['regular_hours'],
                        'regular_dollars': totals['regular_dollars']
                    })
            
            return results, emp_records
        
        # Process employees in parallel
        print(f"[PAYLOCITY] Processing {total_employees} employees...")
        
        with ThreadPoolExecutor(max_workers=10) as executor:
            futures = [executor.submit(fetch_employee_details, emp) for emp in employees]
            
            for future in as_completed(futures):
                result = future.result()
                
                if result:
                    results, emp_records = result
                    
                    # Store employee-level data (now a list of records per cost center)
                    employee_data.extend(emp_records)
                    
                    for item in results:
                        cc = item.get('cost_center', '000-Default')
                        
                        if 'category' in item:
                            cat = item['category']
                            amt = item['amount']
                            
                            if cat == "Gross":
                                agg_data[cc]['gross'] += amt
                            elif cat == "ER Taxes":
                                agg_data[cc]['er_taxes'] += amt
                            elif cat == "Benefits":
                                agg_data[cc]['benefits'] += amt
                        
                        if 'ot_hours' in item:
                            agg_data[cc]['ot_hours'] += item['ot_hours']
                        if 'ot_dollars' in item:
                            agg_data[cc]['ot_dollars'] += item['ot_dollars']
                        if 'regular_hours' in item:
                            agg_data[cc]['regular_hours'] += item['regular_hours']
                        if 'regular_dollars' in item:
                            agg_data[cc]['regular_dollars'] += item['regular_dollars']
                
                # Progress callback
                if progress_callback:
                    progress_callback(processed_count, found_count, total_employees)
        
        print(f"[PAYLOCITY] Processed {processed_count} employees, found {found_count} with pay data")
        
        # Convert to list format
        data_list = [
            {
                'cost_center': cc,
                'gross': totals['gross'],
                'er_taxes': totals['er_taxes'],
                'benefits': totals['benefits'],
                'ot_hours': totals['ot_hours'],
                'ot_dollars': totals['ot_dollars'],
                'regular_hours': totals['regular_hours'],
                'regular_dollars': totals['regular_dollars']
            }
            for cc, totals in agg_data.items()
        ]
        
        stats = {
            'employees_processed': processed_count,
            'employees_with_data': found_count,
            'cost_centers': len(data_list),
            'total_gross': sum(d['gross'] for d in data_list),
            'total_er_taxes': sum(d['er_taxes'] for d in data_list),
            'total_benefits': sum(d['benefits'] for d in data_list)
        }
        
        return data_list, employee_data, stats


def is_configured(company: str = None) -> bool:
    """
    Check if Paylocity credentials are configured.
    
    Args:
        company: Optional company code to check. If None, checks for any valid config.
    """
    weblink_id = get_weblink_id()
    weblink_secret = get_weblink_secret()
    
    if not weblink_id or not weblink_secret:
        return False
    
    if company:
        return company in PAYLOCITY_COMPANY_MAP
    
    # Check for either company-specific config or legacy config
    return bool(PAYLOCITY_COMPANY_MAP) or bool(get_company_id())


def get_client(company: str = None) -> Optional[PaylocityClient]:
    """
    Get a configured Paylocity client.
    
    Args:
        company: Company code (CLE or PAS). If None, uses legacy COMPANY_ID.
    
    Returns:
        PaylocityClient or None if not configured.
    """
    if not is_configured(company):
        return None
    try:
        return PaylocityClient(company=company)
    except ValueError as e:
        print(f"[PAYLOCITY] Failed to create client: {e}")
        return None
