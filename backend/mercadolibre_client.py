import httpx
from typing import Optional, List, Dict, Any
from config import get_settings
import logging
import asyncio

logger = logging.getLogger(__name__)

class MercadoLibreClient:
    def __init__(self):
        self.settings = get_settings()
        self.base_url = self.settings.mercadolibre_base_url
        self.site_id = self.settings.mercadolibre_site_id
        self.timeout = self.settings.request_timeout
        self.token = self.settings.mercadolibre_access_token
    
    async def _make_request(
        self,
        method: str,
        endpoint: str,
        params: Optional[Dict[str, Any]] = None,
        data: Optional[Dict[str, Any]] = None,
        retries: int = 0
    ) -> Dict[str, Any]:
        headers = {
            "Authorization": f"Bearer {self.token}",
            "Content-Type": "application/json"
        }
        
        url = f"{self.base_url}{endpoint}"
        
        try:
            async with httpx.AsyncClient() as client:
                if method.upper() == "GET":
                    response = await client.get(
                        url,
                        headers=headers,
                        params=params,
                        timeout=self.timeout
                    )
                elif method.upper() == "POST":
                    response = await client.post(
                        url,
                        headers=headers,
                        json=data,
                        timeout=self.timeout
                    )
                elif method.upper() == "PUT":
                    response = await client.put(
                        url,
                        headers=headers,
                        json=data,
                        timeout=self.timeout
                    )
                else:
                    raise ValueError(f"Unsupported HTTP method: {method}")
                
                response.raise_for_status()
                return response.json()
        
        except httpx.HTTPStatusError as e:
            if e.response.status_code == 429 and retries < self.settings.max_retries:
                logger.warning(f"Rate limited. Retry attempt {retries + 1}")
                await asyncio.sleep(2 ** retries)
                return await self._make_request(method, endpoint, params, data, retries + 1)
            logger.error(f"HTTP error: {e.response.status_code} - {e.response.text}")
            raise
        except httpx.RequestError as e:
            logger.error(f"Request error: {str(e)}")
            raise
    
    async def get_my_user(self) -> Dict[str, Any]:
        endpoint = "/users/me"
        return await self._make_request("GET", endpoint)
    
    async def get_user_listings(
        self,
        user_id: str,
        offset: int = 0,
        limit: int = 50,
        status: str = "active"
    ) -> Dict[str, Any]:
        endpoint = f"/users/{user_id}/items/search"
        params = {
            "status": status,
            "offset": offset,
            "limit": min(limit, 100)
        }
        return await self._make_request("GET", endpoint, params=params)
    
    async def get_listing_details(self, item_id: str) -> Dict[str, Any]:
        endpoint = f"/items/{item_id}"
        return await self._make_request("GET", endpoint)
    
    async def get_orders(
        self,
        seller_id: str,
        offset: int = 0,
        limit: int = 50
    ) -> Dict[str, Any]:
        try:
            endpoint = f"/orders/search"
            params = {
                "seller": seller_id,
                "offset": offset,
                "limit": limit,
                "sort": "date_desc"
            }
            return await self._make_request("GET", endpoint, params=params)
        except Exception as e:
            logger.warning(f"Could not fetch orders: {str(e)}")
            return {"results": [], "paging": {"total": 0}}
    
    async def get_item_visits(self, item_id: str) -> Dict[str, Any]:
        """Get item visits - returns total visits"""
        try:
            endpoint = f"/items/{item_id}/visits"
            result = await self._make_request("GET", endpoint)
            logger.info(f"Visits for {item_id}: {result.get('total', 0)}")
            return result
        except Exception as e:
            logger.warning(f"Could not fetch visits for {item_id}: {str(e)}")
            return {"total": 0}
    
    async def get_item_visits_by_date(self, item_id: str, date_from: str, date_to: str) -> Dict[str, Any]:
        """Get item visits for a specific date range"""
        try:
            endpoint = f"/items/{item_id}/visits/time_window"
            params = {
                "date_from": date_from,
                "date_to": date_to
            }
            result = await self._make_request("GET", endpoint, params=params)
            return result
        except Exception as e:
            logger.warning(f"Could not fetch date range visits for {item_id}: {str(e)}")
            return {"total": 0, "results": []}
    
    async def get_item_visits_time_window(self, item_id: str, last_days: int = 1) -> Dict[str, Any]:
        """Get item visits for a specific time window using time_window endpoint"""
        try:
            endpoint = f"/items/{item_id}/visits/time_window"
            params = {
                "last": last_days,
                "unit": "day"
            }
            result = await self._make_request("GET", endpoint, params=params)
            return result
        except Exception as e:
            logger.warning(f"Could not fetch time window visits for {item_id}: {str(e)}")
            # Fallback para visitas totais
            return await self.get_item_visits(item_id)
    
    async def search_listings(
        self,
        seller_id: str,
        query: Optional[str] = None,
        offset: int = 0,
        limit: int = 50,
        sort: str = "date_desc"
    ) -> Dict[str, Any]:
        endpoint = f"/sites/{self.site_id}/search"
        params = {
            "offset": offset,
            "limit": min(limit, 50),
            "sort": sort
        }
        
        # Só adicionar seller_id se não estiver vazio
        if seller_id:
            params["seller_id"] = seller_id
        
        if query:
            params["q"] = query
        
        return await self._make_request("GET", endpoint, params=params)
    
    async def get_item_prices(self, item_id: str) -> Dict[str, Any]:
        """Get item prices including promotions from /items/{item_id}/prices endpoint"""
        try:
            endpoint = f"/items/{item_id}/prices"
            return await self._make_request("GET", endpoint)
        except Exception as e:
            logger.warning(f"Could not fetch prices for {item_id}: {str(e)}")
            return {"prices": []}

mercadolibre_client = MercadoLibreClient()