"""
Backend API tests for MercadoLibre Brazil Dashboard
Tests promotions detection, revenue calculation, and dashboard summary
"""
import pytest
import requests
import os

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestDashboardSummary:
    """Dashboard summary endpoint tests"""
    
    def test_dashboard_summary_returns_200(self):
        """Test dashboard summary endpoint returns 200"""
        response = requests.get(f"{BASE_URL}/api/dashboard/summary")
        assert response.status_code == 200
        print(f"Dashboard summary: {response.status_code}")
        
    def test_dashboard_summary_has_required_fields(self):
        """Test dashboard summary has all required fields"""
        response = requests.get(f"{BASE_URL}/api/dashboard/summary")
        data = response.json()
        
        assert "total_listings" in data
        assert "total_sales" in data
        assert "active_promotions" in data
        assert "currency_id" in data
        
        print(f"Total listings: {data['total_listings']}")
        print(f"Total sales: {data['total_sales']}")
        print(f"Active promotions: {data['active_promotions']}")
        
    def test_dashboard_promotions_count(self):
        """Test that promotions count is 62 (bulk discounts + premium listings)"""
        response = requests.get(f"{BASE_URL}/api/dashboard/summary")
        data = response.json()
        
        # Should be around 62 promotions
        assert data['active_promotions'] >= 60, f"Expected ~62 promotions, got {data['active_promotions']}"
        print(f"Active promotions count: {data['active_promotions']}")


class TestPromotionsAPI:
    """Promotions endpoint tests"""
    
    def test_promotions_returns_200(self):
        """Test promotions endpoint returns 200"""
        response = requests.get(f"{BASE_URL}/api/promotions")
        assert response.status_code == 200
        
    def test_promotions_count_is_62(self):
        """Test that promotions count is approximately 62"""
        response = requests.get(f"{BASE_URL}/api/promotions")
        data = response.json()
        
        assert "total" in data
        assert "promotions" in data
        assert data['total'] >= 60, f"Expected ~62 promotions, got {data['total']}"
        print(f"Total promotions: {data['total']}")
        
    def test_promotions_have_bulk_discount_type(self):
        """Test that promotions include Bulk Discount type items"""
        response = requests.get(f"{BASE_URL}/api/promotions")
        data = response.json()
        
        promotion_types = [p.get('promotion_type') for p in data['promotions']]
        bulk_discount_count = promotion_types.count('Bulk Discount')
        
        assert bulk_discount_count > 0, "No Bulk Discount promotions found"
        print(f"Bulk Discount promotions: {bulk_discount_count}")
        
    def test_specific_item_in_promotions(self):
        """Test that MLB4172357541 appears in promotions with Bulk Discount label"""
        response = requests.get(f"{BASE_URL}/api/promotions")
        data = response.json()
        
        # Find the specific item
        item_found = None
        for promo in data['promotions']:
            if promo.get('id') == 'MLB4172357541':
                item_found = promo
                break
                
        assert item_found is not None, "MLB4172357541 not found in promotions"
        assert item_found.get('promotion_type') == 'Bulk Discount', f"Expected 'Bulk Discount', got {item_found.get('promotion_type')}"
        assert item_found.get('promotion_label') == 'Bulk Discount', f"Expected label 'Bulk Discount', got {item_found.get('promotion_label')}"
        print(f"Found MLB4172357541 with type: {item_found.get('promotion_type')}")
        
    def test_promotions_have_premium_listings(self):
        """Test that promotions include Premium Listing + Free Shipping type items"""
        response = requests.get(f"{BASE_URL}/api/promotions")
        data = response.json()
        
        promotion_types = [p.get('promotion_type') for p in data['promotions']]
        premium_count = promotion_types.count('Premium Listing + Free Shipping')
        
        assert premium_count > 0, "No Premium Listing + Free Shipping promotions found"
        print(f"Premium Listing promotions: {premium_count}")


class TestOrdersRevenueAPI:
    """Orders revenue endpoint tests"""
    
    def test_orders_revenue_returns_200(self):
        """Test orders revenue endpoint returns 200"""
        response = requests.get(f"{BASE_URL}/api/orders/revenue")
        assert response.status_code == 200
        
    def test_orders_revenue_has_required_fields(self):
        """Test orders revenue has all required fields"""
        response = requests.get(f"{BASE_URL}/api/orders/revenue")
        data = response.json()
        
        assert "total_orders" in data
        assert "paid_orders" in data
        assert "total_revenue" in data
        assert "gross_revenue" in data
        assert "currency_id" in data
        
        print(f"Total orders: {data['total_orders']}")
        print(f"Paid orders: {data['paid_orders']}")
        print(f"Paid revenue: {data['total_revenue']}")
        print(f"Gross revenue: {data['gross_revenue']}")
        
    def test_gross_revenue_approximately_88936(self):
        """Test that gross revenue is approximately R$ 88,936"""
        response = requests.get(f"{BASE_URL}/api/orders/revenue")
        data = response.json()
        
        gross_revenue = data['gross_revenue']
        # Should be approximately 88,936 (accepting 85,000 - 92,000 range)
        assert 85000 <= gross_revenue <= 92000, f"Expected gross revenue ~88,936, got {gross_revenue}"
        print(f"Gross revenue: R$ {gross_revenue:,.2f}")
        
    def test_paid_revenue_less_than_gross(self):
        """Test that paid revenue is less than gross revenue (due to cancelled orders)"""
        response = requests.get(f"{BASE_URL}/api/orders/revenue")
        data = response.json()
        
        assert data['total_revenue'] < data['gross_revenue'], "Paid revenue should be less than gross revenue"
        print(f"Paid: R$ {data['total_revenue']:,.2f}, Gross: R$ {data['gross_revenue']:,.2f}")


class TestRegularListingsAPI:
    """Regular listings (without promotions) endpoint tests"""
    
    def test_regular_listings_returns_200(self):
        """Test regular listings endpoint returns 200"""
        response = requests.get(f"{BASE_URL}/api/listings/without-promotions")
        assert response.status_code == 200
        
    def test_regular_listings_excludes_promotions(self):
        """Test that regular listings excludes items with promotions"""
        response = requests.get(f"{BASE_URL}/api/listings/without-promotions")
        data = response.json()
        
        assert "total" in data
        assert "listings" in data
        
        # Regular listings should be less than total listings
        dashboard_response = requests.get(f"{BASE_URL}/api/dashboard/summary")
        total_listings = dashboard_response.json()['total_listings']
        
        # Regular listings should be total - promotions
        assert data['total'] < total_listings, "Regular listings should be less than total"
        print(f"Regular listings: {data['total']}, Total: {total_listings}")


class TestOtherAPIs:
    """Other API endpoint tests"""
    
    def test_user_profile_returns_200(self):
        """Test user profile endpoint returns 200"""
        response = requests.get(f"{BASE_URL}/api/user/profile")
        assert response.status_code == 200
        data = response.json()
        assert "nickname" in data
        print(f"User: {data['nickname']}")
        
    def test_listings_returns_200(self):
        """Test listings endpoint returns 200"""
        response = requests.get(f"{BASE_URL}/api/listings")
        assert response.status_code == 200
        
    def test_no_sales_listings_returns_200(self):
        """Test no sales listings endpoint returns 200"""
        response = requests.get(f"{BASE_URL}/api/listings/no-sales")
        assert response.status_code == 200
        
    def test_sales_returns_200(self):
        """Test sales endpoint returns 200"""
        response = requests.get(f"{BASE_URL}/api/sales")
        assert response.status_code == 200
        
    def test_insights_dashboard_returns_200(self):
        """Test insights dashboard endpoint returns 200"""
        response = requests.get(f"{BASE_URL}/api/insights/dashboard")
        assert response.status_code == 200


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
