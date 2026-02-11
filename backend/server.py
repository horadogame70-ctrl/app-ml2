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
from cache import cache, CacheConfig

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

@api_router.get("/cache/stats")
async def get_cache_stats():
    """Retorna estatísticas do cache"""
    return cache.get_stats()

@api_router.post("/cache/clear")
async def clear_cache():
    """Limpa todo o cache"""
    await cache.clear()
    return {"message": "Cache cleared successfully"}

@api_router.post("/cache/clear/{prefix}")
async def clear_cache_prefix(prefix: str):
    """Limpa cache por prefixo"""
    count = await cache.clear_prefix(prefix)
    return {"message": f"Cleared {count} cache entries with prefix '{prefix}'"}

@api_router.get("/user/profile", response_model=UserProfile)
async def get_user_profile():
    try:
        # Tenta obter do cache primeiro
        cache_key = "user_profile"
        cached = await cache.get(cache_key)
        if cached:
            logger.info("User profile from cache")
            return UserProfile(**cached)
        
        logger.info("Fetching authenticated user profile")
        user_data = await mercadolibre_client.get_my_user()
        
        profile = UserProfile(
            id=user_data.get("id"),
            nickname=user_data.get("nickname"),
            first_name=user_data.get("first_name"),
            last_name=user_data.get("last_name"),
            country_id=user_data.get("country_id"),
            email=user_data.get("email"),
            points=user_data.get("points")
        )
        
        # Salva no cache
        await cache.set(cache_key, profile.dict(), CacheConfig.USER_PROFILE)
        
        return profile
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

@api_router.get("/listings/without-promotions")
async def get_listings_without_promotions(
    offset: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100)
):
    try:
        logger.info("Fetching listings without promotions using /prices endpoint")
        user_data = await mercadolibre_client.get_my_user()
        user_id = str(user_data.get("id"))
        
        # Fetch all item IDs first
        all_item_ids = []
        api_offset = 0
        api_limit = 50
        
        while True:
            response = await mercadolibre_client.get_user_listings(
                user_id=user_id,
                offset=api_offset,
                limit=api_limit
            )
            results = response.get("results", [])
            if not results:
                break
            all_item_ids.extend(results)
            api_offset += api_limit
            
            total_available = response.get("paging", {}).get("total", 0)
            if len(results) < api_limit or api_offset >= total_available:
                break
        
        # Fetch details and prices in parallel
        details_tasks = [mercadolibre_client.get_listing_details(item_id) for item_id in all_item_ids]
        prices_tasks = [mercadolibre_client.get_item_prices(item_id) for item_id in all_item_ids]
        
        details_list = await asyncio.gather(*details_tasks, return_exceptions=True)
        prices_list = await asyncio.gather(*prices_tasks, return_exceptions=True)
        
        regular_listings = []
        for details, prices_data in zip(details_list, prices_list):
            if isinstance(details, Exception):
                continue
            
            try:
                price = details.get("price", 0)
                
                # Check for promotions using prices endpoint
                has_promotion = False
                
                if not isinstance(prices_data, Exception):
                    prices = prices_data.get("prices", [])
                    for price_info in prices:
                        if price_info.get("type") == "promotion":
                            promo_price = price_info.get("amount")
                            regular_price = price_info.get("regular_amount")
                            if promo_price and regular_price and regular_price > promo_price:
                                has_promotion = True
                                break
                
                # Fallback check
                if not has_promotion:
                    original_price = details.get("original_price")
                    base_price = details.get("base_price", price)
                    deal_ids = details.get("deal_ids", [])
                    
                    has_promotion = (
                        (original_price and original_price > price) or 
                        (base_price > price and base_price != price) or
                        len(deal_ids) > 0
                    )
                
                if not has_promotion:
                    listing = {
                        "id": details.get("id"),
                        "title": details.get("title"),
                        "price": price,
                        "currency_id": details.get("currency_id"),
                        "available_quantity": details.get("available_quantity", 0),
                        "sold_quantity": details.get("sold_quantity", 0),
                        "thumbnail": details.get("thumbnail"),
                        "permalink": details.get("permalink"),
                        "status": details.get("status", "active"),
                        "date_created": details.get("date_created"),
                        "condition": details.get("condition"),
                        "listing_type_id": details.get("listing_type_id")
                    }
                    regular_listings.append(listing)
            except Exception as e:
                continue
        
        start_idx = offset
        end_idx = min(offset + limit, len(regular_listings))
        paginated = regular_listings[start_idx:end_idx]
        
        return {
            "listings": paginated,
            "total": len(regular_listings),
            "offset": offset,
            "limit": limit
        }
    except Exception as e:
        logger.error(f"Error fetching regular listings: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch regular listings: {str(e)}"
        )

@api_router.get("/listings/no-sales")
async def get_no_sales_listings(
    days: int = Query(30, description="Number of days to check for no sales")
):
    try:
        from datetime import datetime, timedelta, timezone
        
        logger.info(f"Fetching listings with no sales in last {days} days")
        user_data = await mercadolibre_client.get_my_user()
        user_id = str(user_data.get("id"))
        
        # Calcular data limite
        cutoff_date = (datetime.now(timezone.utc) - timedelta(days=days)).strftime("%Y-%m-%d")
        
        # Buscar todos os anúncios
        all_item_ids = []
        offset = 0
        limit = 50
        
        while True:
            response = await mercadolibre_client.get_user_listings(
                user_id=user_id,
                offset=offset,
                limit=limit
            )
            results = response.get("results", [])
            if not results:
                break
            all_item_ids.extend(results)
            offset += limit
            total_available = response.get("paging", {}).get("total", 0)
            if len(results) < limit or offset >= total_available:
                break
        
        # Buscar pedidos recentes para identificar itens com vendas
        items_with_recent_sales = set()
        orders_offset = 0
        
        while orders_offset < 1000:
            orders_response = await mercadolibre_client.get_orders(
                seller_id=user_id,
                offset=orders_offset,
                limit=50
            )
            orders = orders_response.get("results", [])
            if not orders:
                break
            
            for order in orders:
                order_date = order.get("date_created", "")[:10]
                if order_date >= cutoff_date and order.get("status") in ["paid", "approved", "delivered"]:
                    for item in order.get("order_items", []):
                        item_id = item.get("item", {}).get("id")
                        if item_id:
                            items_with_recent_sales.add(item_id)
            
            orders_offset += 50
            if len(orders) < 50:
                break
        
        # Buscar detalhes dos itens sem vendas recentes
        items_to_check = [item_id for item_id in all_item_ids if item_id not in items_with_recent_sales]
        
        tasks = [mercadolibre_client.get_listing_details(item_id) for item_id in items_to_check]
        details_list = await asyncio.gather(*tasks, return_exceptions=True)
        
        no_sales_listings = []
        for details in details_list:
            if isinstance(details, Exception):
                continue
            
            try:
                listing = {
                    "id": details.get("id"),
                    "title": details.get("title"),
                    "price": details.get("price"),
                    "currency_id": details.get("currency_id"),
                    "available_quantity": details.get("available_quantity", 0),
                    "sold_quantity": details.get("sold_quantity", 0),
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
            "checked_items": len(all_item_ids),
            "items_with_sales": len(items_with_recent_sales)
        }
    except Exception as e:
        logger.error(f"Error fetching no-sales listings: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch no-sales listings: {str(e)}"
        )

@api_router.get("/market-analysis/{item_id}")
async def get_market_analysis(item_id: str):
    """Análise detalhada de performance do anúncio"""
    try:
        # Normalizar o item_id (aceitar com ou sem MLB)
        clean_item_id = item_id.strip().upper()
        if not clean_item_id.startswith("MLB"):
            clean_item_id = f"MLB{clean_item_id}"
        
        logger.info(f"Analyzing listing performance for {clean_item_id}")
        
        # Buscar detalhes completos do item
        item_details = await mercadolibre_client.get_listing_details(clean_item_id)
        
        if not item_details or "error" in item_details:
            raise HTTPException(status_code=404, detail=f"Item {clean_item_id} not found")
        
        # Tentar buscar visitas do item (pode falhar com 403)
        total_visits = 0
        visits_available = False
        try:
            visits_data = await mercadolibre_client.get_item_visits(clean_item_id)
            if visits_data and "total" in visits_data and visits_data.get("total", 0) > 0:
                total_visits = visits_data.get("total", 0)
                visits_available = True
        except Exception as e:
            logger.warning(f"Visits API not available for {clean_item_id}: {str(e)}")
        
        # Buscar preços e promoções
        prices_data = await mercadolibre_client.get_item_prices(clean_item_id)
        
        # Buscar descrição do item
        description = ""
        try:
            desc_response = await mercadolibre_client._make_request("GET", f"/items/{clean_item_id}/description")
            description = desc_response.get("plain_text", "")[:500] if desc_response else ""
        except:
            pass
        
        # Buscar categoria para informações adicionais
        category_info = {}
        try:
            category_id = item_details.get("category_id")
            if category_id:
                cat_response = await mercadolibre_client._make_request("GET", f"/categories/{category_id}")
                category_info = {
                    "id": category_id,
                    "name": cat_response.get("name", ""),
                    "path": " > ".join([p.get("name", "") for p in cat_response.get("path_from_root", [])])
                }
        except:
            pass
        
        # Calcular métricas de performance
        price = item_details.get("price", 0)
        sold_quantity = item_details.get("sold_quantity", 0)
        available_quantity = item_details.get("available_quantity", 0)
        
        # Taxa de conversão do anúncio
        conversion_rate = (sold_quantity / total_visits * 100) if total_visits > 0 else 0
        
        # Receita total estimada
        total_revenue = price * sold_quantity
        
        # Status da promoção
        has_promotion = False
        promo_price = None
        original_price = item_details.get("original_price")
        discount_percentage = 0
        
        if prices_data and prices_data.get("prices"):
            for price_info in prices_data.get("prices", []):
                if price_info.get("type") == "promotion":
                    promo_price = price_info.get("amount")
                    regular_price = price_info.get("regular_amount")
                    if promo_price and regular_price and regular_price > promo_price:
                        has_promotion = True
                        discount_percentage = ((regular_price - promo_price) / regular_price) * 100
                    break
        
        if not has_promotion and original_price and original_price > price:
            has_promotion = True
            discount_percentage = ((original_price - price) / original_price) * 100
        
        # Atributos do anúncio
        attributes = []
        for attr in item_details.get("attributes", [])[:15]:
            if attr.get("value_name"):
                attributes.append({
                    "name": attr.get("name", ""),
                    "value": attr.get("value_name", "")
                })
        
        # Fotos
        pictures = []
        for pic in item_details.get("pictures", [])[:10]:
            pictures.append({
                "url": pic.get("secure_url") or pic.get("url"),
                "size": pic.get("size", "")
            })
        
        # Tipo de listagem e exposição
        listing_type = item_details.get("listing_type_id", "")
        listing_type_info = {
            "gold_special": {"name": "Premium (Clássico)", "exposure": "Máxima"},
            "gold_pro": {"name": "Premium", "exposure": "Alta"},
            "gold": {"name": "Ouro", "exposure": "Média-Alta"},
            "silver": {"name": "Prata", "exposure": "Média"},
            "bronze": {"name": "Bronze", "exposure": "Baixa"},
            "free": {"name": "Grátis", "exposure": "Mínima"}
        }
        
        listing_info = listing_type_info.get(listing_type, {"name": listing_type, "exposure": "Desconhecida"})
        
        # Métodos de envio
        shipping_info = item_details.get("shipping", {})
        free_shipping = shipping_info.get("free_shipping", False)
        shipping_mode = shipping_info.get("mode", "")
        
        # Gerar recomendações
        recommendations = []
        
        if total_visits < 100:
            recommendations.append({
                "type": "warning",
                "title": "Poucas Visitas",
                "message": "Seu anúncio tem poucas visitas. Considere melhorar o título ou adicionar promoção."
            })
        
        if conversion_rate < 1 and total_visits > 50:
            recommendations.append({
                "type": "warning",
                "title": "Taxa de Conversão Baixa",
                "message": f"Apenas {conversion_rate:.2f}% das visitas resultam em vendas. Revise fotos, descrição e preço."
            })
        
        if len(pictures) < 3:
            recommendations.append({
                "type": "info",
                "title": "Adicione Mais Fotos",
                "message": "Anúncios com mais fotos tendem a converter melhor. Adicione pelo menos 5 fotos."
            })
        
        if not free_shipping:
            recommendations.append({
                "type": "info",
                "title": "Frete Grátis",
                "message": "Considere oferecer frete grátis para aumentar a conversão."
            })
        
        if not has_promotion:
            recommendations.append({
                "type": "info",
                "title": "Sem Promoção Ativa",
                "message": "Adicionar uma promoção pode aumentar a visibilidade e vendas."
            })
        
        if listing_type in ["bronze", "free", "silver"]:
            recommendations.append({
                "type": "warning",
                "title": "Tipo de Anúncio",
                "message": f"Seu anúncio é {listing_info['name']}. Considere upgrade para maior exposição."
            })
        
        if available_quantity <= 3 and available_quantity > 0:
            recommendations.append({
                "type": "warning",
                "title": "Estoque Baixo",
                "message": f"Apenas {available_quantity} unidades disponíveis. Reponha o estoque."
            })
        
        if sold_quantity > 20 and conversion_rate > 2:
            recommendations.append({
                "type": "success",
                "title": "Boa Performance!",
                "message": "Este anúncio está performando bem. Continue assim!"
            })
        
        return {
            "item": {
                "id": clean_item_id,
                "title": item_details.get("title"),
                "price": price,
                "original_price": original_price,
                "currency_id": item_details.get("currency_id"),
                "condition": item_details.get("condition"),
                "status": item_details.get("status"),
                "thumbnail": item_details.get("thumbnail"),
                "permalink": item_details.get("permalink"),
                "date_created": item_details.get("date_created"),
                "last_updated": item_details.get("last_updated")
            },
            "performance": {
                "total_visits": total_visits,
                "visits_available": visits_available,
                "sold_quantity": sold_quantity,
                "available_quantity": available_quantity,
                "conversion_rate": round(conversion_rate, 2),
                "total_revenue": total_revenue
            },
            "promotion": {
                "has_promotion": has_promotion,
                "discount_percentage": round(discount_percentage, 1),
                "promo_price": promo_price,
                "original_price": original_price
            },
            "listing_details": {
                "type": listing_type,
                "type_name": listing_info["name"],
                "exposure": listing_info["exposure"],
                "free_shipping": free_shipping,
                "shipping_mode": shipping_mode,
                "pictures_count": len(pictures),
                "has_description": len(description) > 0
            },
            "category": category_info,
            "attributes": attributes,
            "pictures": pictures,
            "description_preview": description[:200] + "..." if len(description) > 200 else description,
            "recommendations": recommendations
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error analyzing listing: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to analyze listing: {str(e)}"
        )

@api_router.get("/insights/dashboard")
async def get_dashboard_insights():
    try:
        # Cache para insights
        cache_key = "dashboard_insights"
        cached = await cache.get(cache_key)
        if cached:
            logger.info("Dashboard insights from cache")
            return cached
        
        logger.info("Generating dashboard insights")
        user_data = await mercadolibre_client.get_my_user()
        user_id = str(user_data.get("id"))
        
        response = await mercadolibre_client.get_user_listings(
            user_id=user_id,
            offset=0,
            limit=50
        )
        
        results = response.get("results", [])[:30]
        
        tasks = [mercadolibre_client.get_listing_details(item_id) for item_id in results]
        details_list = await asyncio.gather(*tasks, return_exceptions=True)
        
        total_value = 0
        low_stock_items = []
        high_price_items = []
        no_sales_items = []
        best_performers = []
        
        for details in details_list:
            if isinstance(details, Exception):
                continue
            
            try:
                price = details.get("price", 0)
                available = details.get("available_quantity", 0)
                sold = details.get("sold_quantity", 0)
                
                total_value += price * available
                
                if available <= 5 and available > 0:
                    low_stock_items.append({
                        "id": details.get("id"),
                        "title": details.get("title"),
                        "available": available
                    })
                
                if price > 200:
                    high_price_items.append({
                        "id": details.get("id"),
                        "title": details.get("title"),
                        "price": price
                    })
                
                if sold == 0:
                    no_sales_items.append({
                        "id": details.get("id"),
                        "title": details.get("title")
                    })
                
                if sold > 20:
                    best_performers.append({
                        "id": details.get("id"),
                        "title": details.get("title"),
                        "sold": sold
                    })
            except Exception as e:
                continue
        
        insights = []
        
        if len(low_stock_items) > 0:
            insights.append({
                "type": "warning",
                "title": "Alerta de Estoque Baixo",
                "message": f"{len(low_stock_items)} produtos com estoque baixo (≤5 unidades)",
                "action": "Reponha o estoque para evitar perder vendas",
                "priority": "high"
            })
        
        if len(no_sales_items) > 5:
            insights.append({
                "type": "info",
                "title": "Produtos Precisam de Atenção",
                "message": f"{len(no_sales_items)} produtos sem vendas",
                "action": "Revise preços, fotos ou adicione promoções",
                "priority": "medium"
            })
        
        if len(best_performers) > 0:
            insights.append({
                "type": "success",
                "title": "Produtos Campeões",
                "message": f"{len(best_performers)} produtos com 20+ vendas",
                "action": "Considere aumentar o estoque dos mais vendidos",
                "priority": "low"
            })
        
        insights.append({
            "type": "info",
            "title": "Valor do Inventário",
            "message": f"Valor total em estoque: R$ {total_value:,.2f}".replace(",", "X").replace(".", ",").replace("X", "."),
            "action": "Otimize produtos com baixa rotatividade",
            "priority": "medium"
        })
        
        result = {
            "insights": insights,
            "stats": {
                "low_stock_count": len(low_stock_items),
                "no_sales_count": len(no_sales_items),
                "best_performers_count": len(best_performers),
                "total_inventory_value": total_value
            }
        }
        
        # Cache por 10 minutos para insights
        await cache.set(cache_key, result, 600)
        
        return result
    except Exception as e:
        logger.error(f"Error generating insights: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to generate insights: {str(e)}"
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
        # Tenta obter do cache primeiro
        cache_key = "promotions_list"
        cached = await cache.get(cache_key)
        if cached:
            logger.info("Promotions list from cache")
            return cached
        
        logger.info("Fetching listings with promotions using /prices endpoint")
        user_data = await mercadolibre_client.get_my_user()
        user_id = str(user_data.get("id"))
        
        # Fetch all item IDs
        all_item_ids = []
        offset = 0
        limit = 50
        
        while True:
            response = await mercadolibre_client.get_user_listings(
                user_id=user_id,
                offset=offset,
                limit=limit
            )
            results = response.get("results", [])
            if not results:
                break
            all_item_ids.extend(results)
            offset += limit
            total_available = response.get("paging", {}).get("total", 0)
            if len(results) < limit or offset >= total_available:
                break
        
        promotions = []
        
        # Fetch details and prices in parallel with individual caching
        async def get_item_with_prices(item_id):
            # Cache individual de cada item
            item_cache_key = f"item_prices_{item_id}"
            cached_item = await cache.get(item_cache_key)
            if cached_item:
                return cached_item
            
            details = await mercadolibre_client.get_listing_details(item_id)
            prices_data = await mercadolibre_client.get_item_prices(item_id)
            
            result = {"details": details, "prices": prices_data}
            await cache.set(item_cache_key, result, CacheConfig.ITEM_PRICES)
            return result
        
        tasks = [get_item_with_prices(item_id) for item_id in all_item_ids]
        results = await asyncio.gather(*tasks, return_exceptions=True)
        
        for result in results:
            if isinstance(result, Exception):
                continue
            
            details = result.get("details", {})
            prices_data = result.get("prices", {})
            
            if isinstance(details, Exception):
                continue
            
            try:
                item_id = details.get("id")
                
                # Check prices endpoint for promotions
                has_promotion = False
                promo_price = None
                regular_price = None
                discount_percentage = 0
                promo_start = None
                promo_end = None
                
                if not isinstance(prices_data, Exception):
                    prices = prices_data.get("prices", [])
                    for price_info in prices:
                        if price_info.get("type") == "promotion":
                            promo_price = price_info.get("amount")
                            regular_price = price_info.get("regular_amount")
                            promo_start = price_info.get("conditions", {}).get("start_time")
                            promo_end = price_info.get("conditions", {}).get("end_time")
                            if promo_price and regular_price and regular_price > promo_price:
                                has_promotion = True
                                discount_percentage = ((regular_price - promo_price) / regular_price) * 100
                            break
                
                # Fallback: check original_price from item details
                if not has_promotion:
                    price = details.get("price", 0)
                    original_price = details.get("original_price")
                    base_price = details.get("base_price", price)
                    deal_ids = details.get("deal_ids", [])
                    
                    if original_price and original_price > price:
                        has_promotion = True
                        promo_price = price
                        regular_price = original_price
                        discount_percentage = ((original_price - price) / original_price) * 100
                    elif base_price > price and base_price != price:
                        has_promotion = True
                        promo_price = price
                        regular_price = base_price
                        discount_percentage = ((base_price - price) / base_price) * 100
                    elif len(deal_ids) > 0:
                        has_promotion = True
                        promo_price = price
                        regular_price = price
                        discount_percentage = 0
                
                if has_promotion:
                    promotion_listing = {
                        "id": item_id,
                        "title": details.get("title"),
                        "price": promo_price,
                        "original_price": regular_price,
                        "currency_id": details.get("currency_id"),
                        "sold_quantity": details.get("sold_quantity", 0),
                        "available_quantity": details.get("available_quantity", 0),
                        "thumbnail": details.get("thumbnail"),
                        "permalink": details.get("permalink"),
                        "has_promotion": True,
                        "discount_percentage": round(discount_percentage, 1),
                        "promotion_label": f"{round(discount_percentage)}% OFF" if discount_percentage > 0 else "Deal",
                        "promo_start": promo_start,
                        "promo_end": promo_end
                    }
                    promotions.append(promotion_listing)
            except Exception as e:
                logger.warning(f"Error processing item: {str(e)}")
                continue
        
        logger.info(f"Found {len(promotions)} listings with promotions")
        
        result = {
            "promotions": promotions,
            "total": len(promotions)
        }
        
        # Salva no cache
        await cache.set(cache_key, result, CacheConfig.PROMOTIONS)
        
        return result
    except Exception as e:
        logger.error(f"Error fetching promotions: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch promotions: {str(e)}"
        )

@api_router.get("/sales")
async def get_sales_metrics(
    date_from: Optional[str] = Query(None, description="Start date (YYYY-MM-DD)"),
    date_to: Optional[str] = Query(None, description="End date (YYYY-MM-DD)")
):
    try:
        from datetime import datetime, timedelta
        
        # Criar cache key baseado nos filtros
        cache_key = f"sales_metrics_{date_from}_{date_to}"
        cached = await cache.get(cache_key)
        if cached:
            logger.info("Sales metrics from cache")
            return cached
        
        logger.info(f"Calculating sales metrics from {date_from} to {date_to}")
        user_data = await mercadolibre_client.get_my_user()
        user_id = str(user_data.get("id"))
        
        # Buscar pedidos para métricas reais
        all_orders = []
        offset = 0
        limit = 50
        
        while offset < 2000:
            orders_response = await mercadolibre_client.get_orders(
                seller_id=user_id,
                offset=offset,
                limit=limit
            )
            orders = orders_response.get("results", [])
            if not orders:
                break
            all_orders.extend(orders)
            offset += limit
            
            total_available = orders_response.get("paging", {}).get("total", 0)
            if len(orders) < limit or offset >= total_available:
                break
        
        # Filtrar por data
        filtered_orders = []
        for order in all_orders:
            if order.get("status") not in ["paid", "approved", "delivered"]:
                continue
            
            order_date = order.get("date_created", "")[:10]  # YYYY-MM-DD
            
            if date_from and order_date < date_from:
                continue
            if date_to and order_date > date_to:
                continue
            
            filtered_orders.append(order)
        
        # Calcular métricas
        total_sales = 0
        total_revenue = 0.0
        currency_id = "BRL"
        items_sold = {}
        daily_sales = {}
        
        for order in filtered_orders:
            order_date = order.get("date_created", "")[:10]
            order_total = order.get("total_amount", 0) or 0
            
            total_revenue += order_total
            currency_id = order.get("currency_id", "BRL")
            
            # Contar vendas diárias
            if order_date not in daily_sales:
                daily_sales[order_date] = {"count": 0, "revenue": 0}
            daily_sales[order_date]["count"] += 1
            daily_sales[order_date]["revenue"] += order_total
            
            # Contar itens vendidos
            for item in order.get("order_items", []):
                item_id = item.get("item", {}).get("id")
                qty = item.get("quantity", 1)
                title = item.get("item", {}).get("title", "")
                unit_price = item.get("unit_price", 0)
                
                total_sales += qty
                
                if item_id not in items_sold:
                    items_sold[item_id] = {
                        "id": item_id,
                        "title": title,
                        "sold_quantity": 0,
                        "revenue": 0,
                        "price": unit_price
                    }
                items_sold[item_id]["sold_quantity"] += qty
                items_sold[item_id]["revenue"] += qty * unit_price
        
        # Top selling items
        top_selling = sorted(items_sold.values(), key=lambda x: x["sold_quantity"], reverse=True)[:10]
        
        # Dados diários para gráfico
        daily_data = [
            {"date": date, "sales": data["count"], "revenue": data["revenue"]}
            for date, data in sorted(daily_sales.items())
        ]
        
        avg_price = total_revenue / total_sales if total_sales > 0 else 0
        
        result = {
            "total_sales": total_sales,
            "total_revenue": total_revenue,
            "total_orders": len(filtered_orders),
            "average_price": avg_price,
            "currency_id": currency_id,
            "top_selling_items": top_selling,
            "daily_data": daily_data[-30:],
            "total_items": len(items_sold),
            "date_from": date_from,
            "date_to": date_to
        }
        
        # Salva no cache
        await cache.set(cache_key, result, CacheConfig.SALES_ANALYTICS)
        
        return result
    except Exception as e:
        logger.error(f"Error calculating sales metrics: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to calculate sales metrics: {str(e)}"
        )

@api_router.get("/daily-analytics")
async def get_daily_analytics():
    """Retorna análises do dia atual - dados em tempo real sem cache"""
    try:
        from datetime import datetime, timezone
        
        today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
        
        logger.info(f"Fetching daily analytics for {today} (no cache)")
        user_data = await mercadolibre_client.get_my_user()
        user_id = str(user_data.get("id"))
        
        # Buscar pedidos recentes (últimos 3 dias para garantir pegar pedidos de hoje)
        all_orders = []
        offset = 0
        limit = 50
        
        while offset < 500:
            orders_response = await mercadolibre_client.get_orders(
                seller_id=user_id,
                offset=offset,
                limit=limit
            )
            orders = orders_response.get("results", [])
            if not orders:
                break
            all_orders.extend(orders)
            offset += limit
            
            if len(orders) < limit:
                break
        
        # Filtrar pedidos de hoje
        today_orders = []
        today_revenue = 0.0
        today_sales = 0
        currency_id = "BRL"
        hourly_sales = {}
        products_sold_today = {}
        
        for order in all_orders:
            order_date = order.get("date_created", "")[:10]
            
            if order_date != today:
                continue
            
            if order.get("status") not in ["paid", "approved", "delivered"]:
                continue
            
            today_orders.append(order)
            order_total = order.get("total_amount", 0) or 0
            today_revenue += order_total
            currency_id = order.get("currency_id", "BRL")
            
            # Hora do pedido (converter para horário local BR)
            order_datetime = order.get("date_created", "")
            # Extrair hora UTC e ajustar para BRT (-3)
            if len(order_datetime) >= 13:
                utc_hour = int(order_datetime[11:13])
                br_hour = (utc_hour - 3) % 24  # Ajuste para BRT
                hour_str = f"{br_hour:02d}"
            else:
                hour_str = "00"
            
            if hour_str not in hourly_sales:
                hourly_sales[hour_str] = {"orders": 0, "revenue": 0, "sales": 0}
            hourly_sales[hour_str]["orders"] += 1
            hourly_sales[hour_str]["revenue"] += order_total
            
            # Produtos vendidos
            for item in order.get("order_items", []):
                item_id = item.get("item", {}).get("id")
                qty = item.get("quantity", 1)
                title = item.get("item", {}).get("title", "")
                unit_price = item.get("unit_price", 0)
                
                today_sales += qty
                hourly_sales[hour_str]["sales"] += qty
                
                if item_id not in products_sold_today:
                    products_sold_today[item_id] = {
                        "id": item_id,
                        "title": title,
                        "quantity": 0,
                        "revenue": 0,
                        "price": unit_price
                    }
                products_sold_today[item_id]["quantity"] += qty
                products_sold_today[item_id]["revenue"] += qty * unit_price
        
        # Gerar dados horários completos (todas as horas do dia até agora)
        from datetime import datetime as dt
        current_hour = dt.now().hour  # Hora atual local do servidor
        
        hourly_data = []
        for h in range(24):
            hour_str = f"{h:02d}"
            hour_data = hourly_sales.get(hour_str, {"orders": 0, "revenue": 0, "sales": 0})
            
            hourly_data.append({
                "hour": f"{hour_str}:00",
                "orders": hour_data["orders"],
                "sales": hour_data.get("sales", hour_data["orders"]),
                "revenue": hour_data["revenue"]
            })
        
        # Top produtos do dia
        top_products = sorted(
            products_sold_today.values(),
            key=lambda x: x["quantity"],
            reverse=True
        )[:5]
        
        avg_order_value = today_revenue / len(today_orders) if today_orders else 0
        
        # Buscar total de anúncios ativos
        listings_response = await mercadolibre_client.get_user_listings(user_id=user_id, offset=0, limit=1)
        total_listings = listings_response.get("paging", {}).get("total", 0)
        
        result = {
            "date": today,
            "total_orders": len(today_orders),
            "total_sales": today_sales,
            "total_revenue": today_revenue,
            "average_order_value": avg_order_value,
            "currency_id": currency_id,
            "hourly_data": hourly_data,
            "top_products": top_products,
            "unique_products_sold": len(products_sold_today),
            "total_listings": total_listings,
            "data_source": "real_time"
        }
        
        return result
    except Exception as e:
        logger.error(f"Error fetching daily analytics: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch daily analytics: {str(e)}"
        )
                        total_visits += r.get("total", 0)
                else:
                    total_visits += visits_data.get("total", 0)
        
        # Filtrar pedidos de hoje
        today_orders = []
        today_revenue = 0.0
        today_sales = 0
        currency_id = "BRL"
        hourly_sales = {}
        products_sold_today = {}
        
        for order in all_orders:
            order_date = order.get("date_created", "")[:10]
            
            if order_date != today:
                continue
            
            if order.get("status") not in ["paid", "approved", "delivered"]:
                continue
            
            today_orders.append(order)
            order_total = order.get("total_amount", 0) or 0
            today_revenue += order_total
            currency_id = order.get("currency_id", "BRL")
            
            # Hora do pedido
            order_hour = order.get("date_created", "")[11:13]
            if order_hour not in hourly_sales:
                hourly_sales[order_hour] = {"orders": 0, "revenue": 0, "sales": 0}
            hourly_sales[order_hour]["orders"] += 1
            hourly_sales[order_hour]["revenue"] += order_total
            
            # Produtos vendidos
            for item in order.get("order_items", []):
                item_id = item.get("item", {}).get("id")
                qty = item.get("quantity", 1)
                title = item.get("item", {}).get("title", "")
                unit_price = item.get("unit_price", 0)
                
                today_sales += qty
                hourly_sales[order_hour]["sales"] += qty
                
                if item_id not in products_sold_today:
                    products_sold_today[item_id] = {
                        "id": item_id,
                        "title": title,
                        "quantity": 0,
                        "revenue": 0,
                        "price": unit_price
                    }
                products_sold_today[item_id]["quantity"] += qty
                products_sold_today[item_id]["revenue"] += qty * unit_price
        
        # Gerar dados horários completos (todas as horas do dia)
        current_hour = datetime.now(timezone.utc).hour
        hourly_data = []
        
        # Estimar visitas por hora (distribuição proporcional)
        visits_per_hour = total_visits / (current_hour + 1) if current_hour > 0 else total_visits
        
        for h in range(24):
            hour_str = f"{h:02d}"
            hour_data = hourly_sales.get(hour_str, {"orders": 0, "revenue": 0, "sales": 0})
            
            # Estimar visitas por hora (se temos dados até essa hora)
            estimated_visits = int(visits_per_hour) if h <= current_hour else 0
            
            hourly_data.append({
                "hour": f"{hour_str}:00",
                "orders": hour_data["orders"],
                "sales": hour_data.get("sales", hour_data["orders"]),
                "revenue": hour_data["revenue"],
                "visits": estimated_visits
            })
        
        # Top produtos do dia
        top_products = sorted(
            products_sold_today.values(),
            key=lambda x: x["quantity"],
            reverse=True
        )[:5]
        
        avg_order_value = today_revenue / len(today_orders) if today_orders else 0
        conversion_rate = (len(today_orders) / total_visits * 100) if total_visits > 0 else 0
        
        result = {
            "date": today,
            "total_orders": len(today_orders),
            "total_sales": today_sales,
            "total_revenue": today_revenue,
            "average_order_value": avg_order_value,
            "currency_id": currency_id,
            "hourly_data": hourly_data,
            "top_products": top_products,
            "total_visits": total_visits,
            "conversion_rate": round(conversion_rate, 2),
            "unique_products_sold": len(products_sold_today),
            "total_listings": len(all_item_ids)
        }
        
        # Cache curto para dados do dia (3 minutos)
        await cache.set(cache_key, result, 180)
        
        return result
    except Exception as e:
        logger.error(f"Error fetching daily analytics: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch daily analytics: {str(e)}"
        )

@api_router.get("/orders/revenue")
async def get_orders_revenue():
    try:
        # Tenta obter do cache primeiro
        cache_key = "orders_revenue"
        cached = await cache.get(cache_key)
        if cached:
            logger.info("Orders revenue from cache")
            return cached
        
        logger.info("Fetching orders for revenue calculation")
        user_data = await mercadolibre_client.get_my_user()
        user_id = str(user_data.get("id"))
        
        all_orders = []
        offset = 0
        limit = 50
        
        while offset < 3000:
            orders_response = await mercadolibre_client.get_orders(
                seller_id=user_id,
                offset=offset,
                limit=limit
            )
            orders = orders_response.get("results", [])
            if not orders:
                break
            all_orders.extend(orders)
            offset += limit
            
            total_available = orders_response.get("paging", {}).get("total", 0)
            if len(orders) < limit or offset >= total_available:
                break
        
        total_revenue = 0.0
        gross_revenue = 0.0
        total_orders = len(all_orders)
        paid_orders = 0
        cancelled_orders = 0
        currency_id = "BRL"
        
        for order in all_orders:
            try:
                status = order.get("status", "")
                order_total = order.get("total_amount", 0) or 0
                currency_id = order.get("currency_id", "BRL")
                gross_revenue += order_total
                
                if status in ["paid", "approved", "delivered"]:
                    total_revenue += order_total
                    paid_orders += 1
                elif status == "cancelled":
                    cancelled_orders += 1
            except Exception as e:
                continue
        
        logger.info(f"Calculated revenue from {paid_orders} paid orders (of {total_orders} total): {total_revenue}")
        
        result = {
            "total_orders": total_orders,
            "paid_orders": paid_orders,
            "cancelled_orders": cancelled_orders,
            "total_revenue": total_revenue,
            "gross_revenue": gross_revenue,
            "currency_id": currency_id,
            "orders_checked": len(all_orders)
        }
        
        # Salva no cache
        await cache.set(cache_key, result, CacheConfig.ORDERS_REVENUE)
        
        return result
    except Exception as e:
        logger.error(f"Error fetching orders revenue: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch orders revenue: {str(e)}"
        )

@api_router.get("/dashboard/summary")
async def get_dashboard_summary():
    try:
        # Tenta obter do cache primeiro
        cache_key = "dashboard_summary"
        cached = await cache.get(cache_key)
        if cached:
            logger.info("Dashboard summary from cache")
            return cached
        
        logger.info("Fetching dashboard summary - fast version")
        user_data = await mercadolibre_client.get_my_user()
        user_id = str(user_data.get("id"))
        
        # Fetch active listings count
        active_response = await mercadolibre_client.get_user_listings(
            user_id=user_id,
            offset=0,
            limit=1,
            status="active"
        )
        active_count = active_response.get("paging", {}).get("total", 0)
        
        # Fetch inactive listings count
        inactive_response = await mercadolibre_client.get_user_listings(
            user_id=user_id,
            offset=0,
            limit=1,
            status="inactive"
        )
        inactive_count = inactive_response.get("paging", {}).get("total", 0)
        
        # Fetch paused listings count
        paused_response = await mercadolibre_client.get_user_listings(
            user_id=user_id,
            offset=0,
            limit=1,
            status="paused"
        )
        paused_count = paused_response.get("paging", {}).get("total", 0)
        
        # Fetch closed listings count
        closed_response = await mercadolibre_client.get_user_listings(
            user_id=user_id,
            offset=0,
            limit=1,
            status="closed"
        )
        closed_count = closed_response.get("paging", {}).get("total", 0)
        
        total_inactive = inactive_count + paused_count + closed_count
        total_all_listings = active_count + total_inactive
        
        # Buscar vendas totais dos pedidos (mais preciso)
        total_sales = 0
        total_revenue = 0.0
        currency_id = "BRL"
        
        # Buscar pedidos para contar vendas reais
        orders_offset = 0
        while orders_offset < 2000:
            orders_response = await mercadolibre_client.get_orders(
                seller_id=user_id,
                offset=orders_offset,
                limit=50
            )
            orders = orders_response.get("results", [])
            if not orders:
                break
            
            for order in orders:
                if order.get("status") in ["paid", "approved", "delivered"]:
                    total_revenue += order.get("total_amount", 0) or 0
                    currency_id = order.get("currency_id", "BRL")
                    
                    # Contar itens vendidos
                    for item in order.get("order_items", []):
                        total_sales += item.get("quantity", 1)
            
            orders_offset += 50
            total_available = orders_response.get("paging", {}).get("total", 0)
            if len(orders) < 50 or orders_offset >= total_available:
                break
        
        # Note: Promotions count will be fetched from /api/promotions/count endpoint
        logger.info(f"Summary: {active_count} active, {total_inactive} inactive, {total_sales} sales")
        
        result = {
            "total_listings": active_count,
            "total_inactive": total_inactive,
            "total_all_listings": total_all_listings,
            "total_sales": total_sales,
            "total_revenue": total_revenue,
            "active_promotions": 0,  # Will be fetched separately
            "currency_id": currency_id
        }
        
        # Salva no cache
        await cache.set(cache_key, result, CacheConfig.DASHBOARD_SUMMARY)
        
        return result
    except Exception as e:
        logger.error(f"Error fetching dashboard summary: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch dashboard summary: {str(e)}"
        )

@api_router.get("/promotions/count")
async def get_promotions_count():
    """Lightweight endpoint to get promotions count using /prices endpoint"""
    try:
        # Tenta obter do cache primeiro
        cache_key = "promotions_count"
        cached = await cache.get(cache_key)
        if cached:
            logger.info("Promotions count from cache")
            return cached
        
        logger.info("Fetching promotions count")
        user_data = await mercadolibre_client.get_my_user()
        user_id = str(user_data.get("id"))
        
        # Get all active item IDs
        all_item_ids = []
        offset = 0
        limit = 50
        
        while True:
            response = await mercadolibre_client.get_user_listings(
                user_id=user_id,
                offset=offset,
                limit=limit
            )
            results = response.get("results", [])
            if not results:
                break
            all_item_ids.extend(results)
            offset += limit
            total_available = response.get("paging", {}).get("total", 0)
            if len(results) < limit or offset >= total_available:
                break
        
        # Tenta usar preços já em cache
        async def get_cached_prices(item_id):
            item_cache_key = f"item_prices_{item_id}"
            cached_item = await cache.get(item_cache_key)
            if cached_item:
                return cached_item.get("prices", {})
            
            prices_data = await mercadolibre_client.get_item_prices(item_id)
            # Salva no cache para uso futuro
            await cache.set(item_cache_key, {"details": {}, "prices": prices_data}, CacheConfig.ITEM_PRICES)
            return prices_data
        
        prices_tasks = [get_cached_prices(item_id) for item_id in all_item_ids]
        prices_list = await asyncio.gather(*prices_tasks, return_exceptions=True)
        
        promotion_count = 0
        for prices_data in prices_list:
            if isinstance(prices_data, Exception):
                continue
            try:
                prices = prices_data.get("prices", [])
                for price_info in prices:
                    if price_info.get("type") == "promotion":
                        promo_price = price_info.get("amount")
                        regular_price = price_info.get("regular_amount")
                        if promo_price and regular_price and regular_price > promo_price:
                            promotion_count += 1
                            break
            except:
                continue
        
        result = {"count": promotion_count}
        
        # Salva no cache
        await cache.set(cache_key, result, CacheConfig.PROMOTIONS_COUNT)
        
        return result
    except Exception as e:
        logger.error(f"Error fetching promotions count: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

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