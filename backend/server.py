from fastapi import FastAPI, APIRouter, HTTPException, Query
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from typing import Optional, List
import asyncio

from config import get_settings
from models import ProductListing, UserProfile, SalesMetrics
from mercadolibre_client import mercadolibre_client

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

settings = get_settings()

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI(title="MercadoLibre Brazil Dashboard API")
api_router = APIRouter(prefix="/api")

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@api_router.get("/")
async def root():
    return {"message": "MercadoLibre Dashboard API"}

@api_router.get("/user/profile", response_model=UserProfile)
async def get_user_profile():
    try:
        logger.info("Fetching authenticated user profile")
        user_data = await mercadolibre_client.get_my_user()
        
        return UserProfile(
            id=user_data.get("id"),
            nickname=user_data.get("nickname"),
            first_name=user_data.get("first_name"),
            last_name=user_data.get("last_name"),
            country_id=user_data.get("country_id"),
            email=user_data.get("email"),
            points=user_data.get("points")
        )
    except Exception as e:
        logger.error(f"Error fetching user profile: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch user profile: {str(e)}"
        )

@api_router.get("/listings")
async def get_all_listings(
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    status: str = Query("active"),
    search: Optional[str] = None,
    sort_by: Optional[str] = Query("date_desc")
):
    try:
        logger.info("Fetching user listings")
        user_data = await mercadolibre_client.get_my_user()
        user_id = str(user_data.get("id"))
        
        if search:
            response = await mercadolibre_client.search_listings(
                seller_id=user_id,
                query=search,
                offset=offset,
                limit=limit,
                sort=sort_by
            )
        else:
            response = await mercadolibre_client.get_user_listings(
                user_id=user_id,
                offset=offset,
                limit=limit,
                status=status
            )
        
        results = response.get("results", [])
        
        listings = []
        if isinstance(results[0] if results else None, str):
            tasks = [mercadolibre_client.get_listing_details(item_id) for item_id in results]
            details_list = await asyncio.gather(*tasks, return_exceptions=True)
            
            for details in details_list:
                if isinstance(details, Exception):
                    continue
                
                try:
                    listing = ProductListing(
                        id=details.get("id"),
                        title=details.get("title"),
                        category_id=details.get("category_id"),
                        price=details.get("price"),
                        currency_id=details.get("currency_id"),
                        available_quantity=details.get("available_quantity", 0),
                        sold_quantity=details.get("sold_quantity", 0),
                        condition=details.get("condition"),
                        thumbnail=details.get("thumbnail"),
                        permalink=details.get("permalink"),
                        status=details.get("status", "active"),
                        listing_type_id=details.get("listing_type_id"),
                        date_created=details.get("date_created"),
                        last_updated=details.get("last_updated"),
                        seller_id=user_data.get("id")
                    )
                    listings.append(listing)
                except Exception as e:
                    continue
        else:
            for details in results:
                try:
                    listing = ProductListing(
                        id=details.get("id"),
                        title=details.get("title"),
                        category_id=details.get("category_id"),
                        price=details.get("price"),
                        currency_id=details.get("currency_id"),
                        available_quantity=details.get("available_quantity", 0),
                        sold_quantity=details.get("sold_quantity", 0),
                        condition=details.get("condition"),
                        thumbnail=details.get("thumbnail"),
                        permalink=details.get("permalink"),
                        status=details.get("status", "active"),
                        listing_type_id=details.get("listing_type_id"),
                        date_created=details.get("date_created"),
                        last_updated=details.get("last_updated"),
                        seller_id=user_data.get("id")
                    )
                    listings.append(listing)
                except Exception as e:
                    continue
        
        return {
            "listings": listings,
            "total": response.get("paging", {}).get("total", len(listings)),
            "offset": offset,
            "limit": limit
        }
    except Exception as e:
        logger.error(f"Error fetching listings: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch listings: {str(e)}"
        )

@api_router.get("/listings/no-sales")
async def get_no_sales_listings(
    days: int = Query(30, description="Number of days to check for no sales")
):
    try:
        logger.info(f"Fetching listings with no sales in last {days} days")
        user_data = await mercadolibre_client.get_my_user()
        user_id = str(user_data.get("id"))
        
        response = await mercadolibre_client.get_user_listings(
            user_id=user_id,
            offset=0,
            limit=100
        )
        
        results = response.get("results", [])[:50]
        
        tasks = [mercadolibre_client.get_listing_details(item_id) for item_id in results]
        details_list = await asyncio.gather(*tasks, return_exceptions=True)
        
        no_sales_listings = []
        for details in details_list:
            if isinstance(details, Exception):
                continue
            
            try:
                sold_qty = details.get("sold_quantity", 0)
                
                if sold_qty == 0:
                    listing = {
                        "id": details.get("id"),
                        "title": details.get("title"),
                        "price": details.get("price"),
                        "currency_id": details.get("currency_id"),
                        "available_quantity": details.get("available_quantity", 0),
                        "sold_quantity": sold_qty,
                        "thumbnail": details.get("thumbnail"),
                        "permalink": details.get("permalink"),
                        "status": details.get("status", "active"),
                        "date_created": details.get("date_created"),
                        "condition": details.get("condition"),
                        "listing_type_id": details.get("listing_type_id")
                    }
                    no_sales_listings.append(listing)
            except Exception as e:
                continue
        
        no_sales_listings.sort(key=lambda x: x.get("date_created", ""), reverse=True)
        
        return {
            "listings": no_sales_listings,
            "total": len(no_sales_listings),
            "days_period": days,
            "checked_items": len(results)
        }
    except Exception as e:
        logger.error(f"Error fetching no-sales listings: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch no-sales listings: {str(e)}"
        )

@api_router.get("/listings/{item_id}")
async def get_listing_detail(item_id: str):
    try:
        logger.info(f"Fetching details for listing {item_id}")
        details = await mercadolibre_client.get_listing_details(item_id)
        visits = await mercadolibre_client.get_item_visits(item_id)
        
        return {
            "listing": details,
            "visits": visits.get("total", 0)
        }
    except Exception as e:
        logger.error(f"Error fetching listing details: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch listing details: {str(e)}"
        )

@api_router.get("/promotions")
async def get_promotions():
    try:
        logger.info("Fetching listings with promotions")
        user_data = await mercadolibre_client.get_my_user()
        user_id = str(user_data.get("id"))
        
        response = await mercadolibre_client.get_user_listings(
            user_id=user_id,
            offset=0,
            limit=30
        )
        
        results = response.get("results", [])[:20]
        promotions = []
        
        tasks = [mercadolibre_client.get_listing_details(item_id) for item_id in results]
        details_list = await asyncio.gather(*tasks, return_exceptions=True)
        
        for details in details_list:
            if isinstance(details, Exception):
                continue
            
            try:
                deal_ids = details.get("deal_ids", [])
                if deal_ids and len(deal_ids) > 0:
                    promotion_listing = {
                        "id": details.get("id"),
                        "title": details.get("title"),
                        "price": details.get("price"),
                        "original_price": details.get("original_price"),
                        "currency_id": details.get("currency_id"),
                        "sold_quantity": details.get("sold_quantity", 0),
                        "available_quantity": details.get("available_quantity", 0),
                        "thumbnail": details.get("thumbnail"),
                        "permalink": details.get("permalink"),
                        "has_promotion": True,
                        "promotion_label": "Active Promotion",
                        "deal_ids": deal_ids
                    }
                    promotions.append(promotion_listing)
            except Exception as e:
                continue
        
        return {
            "promotions": promotions,
            "total": len(promotions)
        }
    except Exception as e:
        logger.error(f"Error fetching promotions: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch promotions: {str(e)}"
        )

@api_router.get("/sales")
async def get_sales_metrics():
    try:
        logger.info("Calculating sales metrics")
        user_data = await mercadolibre_client.get_my_user()
        user_id = str(user_data.get("id"))
        
        response = await mercadolibre_client.get_user_listings(
            user_id=user_id,
            offset=0,
            limit=30
        )
        
        results = response.get("results", [])[:20]
        
        total_sales = 0
        total_revenue = 0.0
        currency_id = "BRL"
        items_data = []
        
        tasks = [mercadolibre_client.get_listing_details(item_id) for item_id in results]
        details_list = await asyncio.gather(*tasks, return_exceptions=True)
        
        for details in details_list:
            if isinstance(details, Exception):
                continue
            
            try:
                sold_qty = details.get("sold_quantity", 0)
                price = details.get("price", 0)
                
                total_sales += sold_qty
                total_revenue += sold_qty * price
                currency_id = details.get("currency_id", "BRL")
                
                if sold_qty > 0:
                    items_data.append({
                        "id": details.get("id"),
                        "title": details.get("title"),
                        "sold_quantity": sold_qty,
                        "price": price,
                        "revenue": sold_qty * price,
                        "thumbnail": details.get("thumbnail")
                    })
            except Exception as e:
                continue
        
        items_data.sort(key=lambda x: x["sold_quantity"], reverse=True)
        top_selling = items_data[:10]
        
        avg_price = total_revenue / total_sales if total_sales > 0 else 0
        
        return {
            "total_sales": total_sales,
            "total_revenue": total_revenue,
            "average_price": avg_price,
            "currency_id": currency_id,
            "top_selling_items": top_selling,
            "total_items": len(results)
        }
    except Exception as e:
        logger.error(f"Error calculating sales metrics: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to calculate sales metrics: {str(e)}"
        )

@api_router.get("/dashboard/summary")
async def get_dashboard_summary():
    try:
        logger.info("Fetching dashboard summary")
        user_data = await mercadolibre_client.get_my_user()
        user_id = str(user_data.get("id"))
        
        response = await mercadolibre_client.get_user_listings(
            user_id=user_id,
            offset=0,
            limit=30
        )
        
        results = response.get("results", [])[:20]
        total_listings = response.get("paging", {}).get("total", len(results))
        
        total_sales = 0
        total_revenue = 0.0
        active_promotions = 0
        currency_id = "BRL"
        
        tasks = [mercadolibre_client.get_listing_details(item_id) for item_id in results]
        details_list = await asyncio.gather(*tasks, return_exceptions=True)
        
        for details in details_list:
            if isinstance(details, Exception):
                continue
            
            try:
                sold_qty = details.get("sold_quantity", 0)
                price = details.get("price", 0)
                
                total_sales += sold_qty
                total_revenue += sold_qty * price
                currency_id = details.get("currency_id", "BRL")
                
                if details.get("deal_ids"):
                    active_promotions += 1
            except Exception as e:
                continue
        
        return {
            "total_listings": total_listings,
            "total_sales": total_sales,
            "total_revenue": total_revenue,
            "active_promotions": active_promotions,
            "currency_id": currency_id
        }
    except Exception as e:
        logger.error(f"Error fetching dashboard summary: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch dashboard summary: {str(e)}"
        )

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()