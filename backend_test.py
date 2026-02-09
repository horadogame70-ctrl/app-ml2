import requests
import sys
from datetime import datetime
import time

class MercadoLibreDashboardTester:
    def __init__(self):
        self.base_url = "https://mercado-analytics-1.preview.emergentagent.com/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []

    def run_test(self, name, method, endpoint, expected_status, data=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=30)

            print(f"   Status Code: {response.status_code}")
            success = response.status_code == expected_status
            
            if success:
                self.tests_passed += 1
                print(f"✅ PASSED - {name}")
                try:
                    response_data = response.json()
                    # Print some key info from response
                    if 'total_listings' in response_data:
                        print(f"   Total Listings: {response_data['total_listings']}")
                    if 'total_sales' in response_data:
                        print(f"   Total Sales: {response_data['total_sales']}")
                    if 'nickname' in response_data:
                        print(f"   User: {response_data['nickname']}")
                    if 'listings' in response_data:
                        print(f"   Listings returned: {len(response_data['listings'])}")
                    if 'promotions' in response_data:
                        print(f"   Promotions returned: {len(response_data['promotions'])}")
                except:
                    pass
                return True, response.json() if response.text else {}
            else:
                print(f"❌ FAILED - {name}")
                print(f"   Expected {expected_status}, got {response.status_code}")
                print(f"   Response: {response.text[:200]}...")
                self.failed_tests.append({
                    'name': name,
                    'expected': expected_status,
                    'actual': response.status_code,
                    'response': response.text[:200]
                })
                return False, {}

        except requests.exceptions.Timeout:
            print(f"❌ FAILED - {name} - Timeout after 30 seconds")
            self.failed_tests.append({
                'name': name,
                'error': 'Timeout',
                'details': 'Request timed out after 30 seconds'
            })
            return False, {}
        except Exception as e:
            print(f"❌ FAILED - {name} - Error: {str(e)}")
            self.failed_tests.append({
                'name': name,
                'error': str(e),
                'details': 'Exception during request'
            })
            return False, {}

    def test_root_endpoint(self):
        """Test API root endpoint"""
        return self.run_test("API Root", "GET", "", 200)

    def test_user_profile(self):
        """Test user profile endpoint"""
        return self.run_test("User Profile", "GET", "user/profile", 200)

    def test_dashboard_summary(self):
        """Test dashboard summary endpoint"""
        return self.run_test("Dashboard Summary", "GET", "dashboard/summary", 200)

    def test_listings(self):
        """Test listings endpoint with different parameters"""
        print("\n--- Testing Listings Endpoints ---")
        
        # Test basic listings
        success1, _ = self.run_test("All Listings", "GET", "listings", 200)
        
        # Test with limit
        success2, _ = self.run_test("Listings with Limit", "GET", "listings?limit=10", 200)
        
        # Test with offset
        success3, _ = self.run_test("Listings with Offset", "GET", "listings?offset=10&limit=10", 200)
        
        # Test with status filter
        success4, _ = self.run_test("Active Listings", "GET", "listings?status=active", 200)
        
        return all([success1, success2, success3, success4])

    def test_promotions(self):
        """Test promotions endpoint"""
        return self.run_test("Promotions", "GET", "promotions", 200)

    def test_sales_metrics(self):
        """Test sales metrics endpoint"""
        return self.run_test("Sales Metrics", "GET", "sales", 200)

def main():
    """Run all backend tests"""
    print("🚀 Starting MercadoLibre Dashboard Backend API Tests")
    print("=" * 60)
    
    tester = MercadoLibreDashboardTester()
    
    # Run all tests
    tests_to_run = [
        ("API Root", tester.test_root_endpoint),
        ("User Profile", tester.test_user_profile), 
        ("Dashboard Summary", tester.test_dashboard_summary),
        ("Listings Endpoints", tester.test_listings),
        ("Promotions", tester.test_promotions),
        ("Sales Metrics", tester.test_sales_metrics)
    ]
    
    for test_name, test_func in tests_to_run:
        print(f"\n{'='*20} {test_name} {'='*20}")
        try:
            test_func()
        except Exception as e:
            print(f"❌ Test suite {test_name} failed with exception: {str(e)}")
            tester.failed_tests.append({
                'name': test_name,
                'error': str(e),
                'details': 'Test suite exception'
            })
    
    # Print final results
    print(f"\n{'='*60}")
    print(f"📊 FINAL TEST RESULTS")
    print(f"{'='*60}")
    print(f"Tests Run: {tester.tests_run}")
    print(f"Tests Passed: {tester.tests_passed}")
    print(f"Tests Failed: {tester.tests_run - tester.tests_passed}")
    print(f"Success Rate: {(tester.tests_passed/tester.tests_run*100):.1f}%" if tester.tests_run > 0 else "No tests run")
    
    if tester.failed_tests:
        print(f"\n❌ FAILED TESTS:")
        for failure in tester.failed_tests:
            print(f"   - {failure['name']}: {failure.get('error', 'Status code mismatch')}")
    
    return 0 if tester.tests_passed == tester.tests_run else 1

if __name__ == "__main__":
    sys.exit(main())