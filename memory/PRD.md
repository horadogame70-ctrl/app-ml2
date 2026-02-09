# Mercado Libre Brazil Dashboard - PRD

## Original Problem Statement
Build a sophisticated Mercado Libre listings dashboard for the Brazil marketplace with:
- Dark theme, multi-page navigation
- Dashboard overview with key metrics
- All Listings with pagination, search, filter
- Promotions page (showing items with actual price discounts)
- Regular Listings (items without promotions)
- No Sales tab
- Sales Analytics
- Market Analysis for competitor comparison
- Inactive listings count

## Tech Stack
- **Backend**: FastAPI (Python)
- **Frontend**: React.js with Tailwind CSS
- **Database**: None (live API data from Mercado Libre)
- **External API**: Mercado Libre REST API

## What's Been Implemented

### Completed Features (Feb 2026)
1. **Dashboard** - Overview with key metrics:
   - Active Listings count with inactive count subtitle
   - Total Sales
   - Paid Orders Revenue (with Gross Revenue subtitle)
   - Active Promotions count (using /items/{id}/prices endpoint)
   - Business Insights & Recommendations

2. **Promotions Detection** - Using `/items/{id}/prices` API endpoint:
   - Detects actual price discounts (promotion type)
   - Shows original price (strikethrough) and current price
   - Displays percentage discount badges
   - Currently finding 61 items with price promotions

3. **All Listings Page** - Paginated view of all products

4. **Regular Listings Page** - Items without price promotions

5. **Promotions Page** - Items with active price discounts showing:
   - Original price vs Current price
   - Percentage discount
   - Promotion period (start/end dates)

6. **No Sales Page** - Listings with no sales in last 30 days

7. **Sales Analytics Page** - Charts and sales performance data

8. **Market Analysis Page** - Competitor price comparison tool

9. **Settings Page** - Configuration options

### API Endpoints
- `/api/dashboard/summary` - Dashboard metrics
- `/api/promotions/count` - Active promotions count
- `/api/promotions` - Full promotions list with prices
- `/api/listings` - Paginated listings
- `/api/listings/without-promotions` - Regular listings
- `/api/listings/no-sales` - Items without recent sales
- `/api/orders/revenue` - Revenue calculation
- `/api/sales-analytics` - Sales data
- `/api/market-analysis/{item_id}` - Competitor analysis

## Key Technical Details

### Promotion Detection Logic
Uses the `/items/{item_id}/prices` endpoint which returns:
```json
{
  "prices": [
    {
      "type": "promotion",
      "amount": 190.71,
      "regular_amount": 199.00,
      "conditions": {
        "start_time": "2026-02-02T04:00:00Z",
        "end_time": "2026-03-04T04:00:00Z"
      }
    }
  ]
}
```

### Revenue Calculation
- **Paid Orders Revenue**: Sum of `total_amount` from orders with status "paid"
- **Gross Revenue**: Sum of all orders including cancelled

### Listings Count
- Active: 172 listings
- Inactive (paused + closed + inactive): 55 listings
- Total: 227 listings

## Known Limitations
1. API calls can be slow when fetching prices for all 172 items
2. Promotion detection requires individual API calls per item (no batch endpoint)

## Files Structure
```
/app
├── backend/
│   ├── server.py          # FastAPI endpoints
│   ├── mercadolibre_client.py  # ML API client
│   └── .env               # API token
├── frontend/
│   └── src/
│       ├── pages/
│       │   ├── Dashboard.js
│       │   ├── Listings.js
│       │   ├── Promotions.js
│       │   ├── RegularListings.js
│       │   ├── NoSales.js
│       │   ├── SalesAnalytics.js
│       │   └── MarketAnalysis.js
│       └── components/
└── memory/
    └── PRD.md
```

## Backlog / Future Enhancements
1. Add caching for API responses to improve performance
2. Add date range filters for revenue calculation
3. Add export functionality for all pages
4. Add notification system for low stock alerts
5. Add promotion creation/management features
