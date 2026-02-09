"""
Sistema de Cache para MercadoLibre Dashboard
=============================================
Cache em memória com TTL para reduzir chamadas à API
"""

import asyncio
import time
from typing import Any, Optional, Dict, Callable
from functools import wraps
import logging
import hashlib
import json

logger = logging.getLogger(__name__)


class CacheEntry:
    """Entrada de cache com TTL"""
    def __init__(self, value: Any, ttl: int):
        self.value = value
        self.created_at = time.time()
        self.ttl = ttl
    
    def is_expired(self) -> bool:
        return time.time() - self.created_at > self.ttl
    
    def time_remaining(self) -> float:
        remaining = self.ttl - (time.time() - self.created_at)
        return max(0, remaining)


class MemoryCache:
    """
    Cache em memória thread-safe com TTL
    
    Uso:
        cache = MemoryCache()
        
        # Set com TTL de 5 minutos
        cache.set("key", value, ttl=300)
        
        # Get
        value = cache.get("key")
        
        # Decorator para funções async
        @cache.cached(ttl=300, prefix="my_func")
        async def my_function(arg1, arg2):
            ...
    """
    
    def __init__(self, default_ttl: int = 300, max_size: int = 1000):
        self._cache: Dict[str, CacheEntry] = {}
        self._default_ttl = default_ttl
        self._max_size = max_size
        self._lock = asyncio.Lock()
        self._hits = 0
        self._misses = 0
    
    def _generate_key(self, prefix: str, *args, **kwargs) -> str:
        """Gera chave única baseada nos argumentos"""
        key_data = f"{prefix}:{args}:{sorted(kwargs.items())}"
        return hashlib.md5(key_data.encode()).hexdigest()
    
    async def get(self, key: str) -> Optional[Any]:
        """Obtém valor do cache"""
        async with self._lock:
            entry = self._cache.get(key)
            
            if entry is None:
                self._misses += 1
                return None
            
            if entry.is_expired():
                del self._cache[key]
                self._misses += 1
                return None
            
            self._hits += 1
            return entry.value
    
    async def set(self, key: str, value: Any, ttl: Optional[int] = None) -> None:
        """Define valor no cache"""
        async with self._lock:
            # Limpar cache se exceder tamanho máximo
            if len(self._cache) >= self._max_size:
                await self._cleanup()
            
            self._cache[key] = CacheEntry(value, ttl or self._default_ttl)
    
    async def delete(self, key: str) -> bool:
        """Remove item do cache"""
        async with self._lock:
            if key in self._cache:
                del self._cache[key]
                return True
            return False
    
    async def clear(self) -> None:
        """Limpa todo o cache"""
        async with self._lock:
            self._cache.clear()
            logger.info("Cache cleared")
    
    async def clear_prefix(self, prefix: str) -> int:
        """Limpa cache por prefixo"""
        async with self._lock:
            keys_to_delete = [k for k in self._cache.keys() if k.startswith(prefix)]
            for key in keys_to_delete:
                del self._cache[key]
            logger.info(f"Cleared {len(keys_to_delete)} keys with prefix '{prefix}'")
            return len(keys_to_delete)
    
    async def _cleanup(self) -> None:
        """Remove entradas expiradas"""
        expired_keys = [
            key for key, entry in self._cache.items()
            if entry.is_expired()
        ]
        for key in expired_keys:
            del self._cache[key]
        
        # Se ainda estiver cheio, remove os mais antigos
        if len(self._cache) >= self._max_size:
            sorted_entries = sorted(
                self._cache.items(),
                key=lambda x: x[1].created_at
            )
            # Remove 20% dos mais antigos
            to_remove = int(self._max_size * 0.2)
            for key, _ in sorted_entries[:to_remove]:
                del self._cache[key]
    
    def get_stats(self) -> Dict[str, Any]:
        """Retorna estatísticas do cache"""
        total = self._hits + self._misses
        hit_rate = (self._hits / total * 100) if total > 0 else 0
        
        return {
            "size": len(self._cache),
            "max_size": self._max_size,
            "hits": self._hits,
            "misses": self._misses,
            "hit_rate": f"{hit_rate:.1f}%",
            "default_ttl": self._default_ttl
        }
    
    def cached(self, ttl: Optional[int] = None, prefix: str = ""):
        """
        Decorator para cache de funções async
        
        @cache.cached(ttl=300, prefix="my_func")
        async def my_function(arg1, arg2):
            ...
        """
        def decorator(func: Callable):
            @wraps(func)
            async def wrapper(*args, **kwargs):
                # Gera chave única
                cache_key = self._generate_key(
                    prefix or func.__name__,
                    *args[1:] if args and hasattr(args[0], '__class__') else args,  # Skip 'self'
                    **kwargs
                )
                
                # Tenta obter do cache
                cached_value = await self.get(cache_key)
                if cached_value is not None:
                    logger.debug(f"Cache HIT: {prefix or func.__name__}")
                    return cached_value
                
                # Executa função e armazena resultado
                logger.debug(f"Cache MISS: {prefix or func.__name__}")
                result = await func(*args, **kwargs)
                await self.set(cache_key, result, ttl)
                
                return result
            
            # Adiciona método para invalidar cache desta função
            async def invalidate(*args, **kwargs):
                cache_key = self._generate_key(
                    prefix or func.__name__,
                    *args,
                    **kwargs
                )
                return await self.delete(cache_key)
            
            wrapper.invalidate = invalidate
            wrapper.cache_prefix = prefix or func.__name__
            
            return wrapper
        return decorator


# Instância global do cache
cache = MemoryCache(default_ttl=300, max_size=2000)


# Cache específicos com diferentes TTLs
class CacheConfig:
    """Configurações de TTL para diferentes tipos de dados"""
    
    # Dados que mudam raramente (5 minutos)
    USER_PROFILE = 300
    
    # Dados de listagens (3 minutos)
    LISTINGS = 180
    ITEM_DETAILS = 180
    
    # Preços e promoções (2 minutos - podem mudar mais frequentemente)
    ITEM_PRICES = 120
    PROMOTIONS = 120
    PROMOTIONS_COUNT = 120
    
    # Dashboard e analytics (2 minutos)
    DASHBOARD_SUMMARY = 120
    SALES_ANALYTICS = 120
    INSIGHTS = 120
    
    # Pedidos (5 minutos - dados históricos)
    ORDERS = 300
    ORDERS_REVENUE = 300
    
    # Market analysis (3 minutos)
    MARKET_ANALYSIS = 180


# Funções auxiliares para cache
async def get_cached_or_fetch(
    cache_key: str,
    fetch_func: Callable,
    ttl: int = 300,
    *args,
    **kwargs
) -> Any:
    """
    Obtém do cache ou busca e armazena
    
    Uso:
        data = await get_cached_or_fetch(
            "my_key",
            my_async_function,
            ttl=300,
            arg1="value1"
        )
    """
    cached = await cache.get(cache_key)
    if cached is not None:
        return cached
    
    result = await fetch_func(*args, **kwargs)
    await cache.set(cache_key, result, ttl)
    return result


async def invalidate_user_cache(user_id: str) -> None:
    """Invalida todo cache relacionado a um usuário"""
    await cache.clear_prefix(f"user_{user_id}")
    await cache.clear_prefix("listings")
    await cache.clear_prefix("promotions")
    await cache.clear_prefix("dashboard")
    logger.info(f"Invalidated cache for user {user_id}")


async def warm_up_cache(mercadolibre_client, user_id: str) -> None:
    """
    Pré-carrega dados no cache em background
    Útil para melhorar performance inicial
    """
    logger.info("Starting cache warm-up...")
    
    try:
        # Busca dados básicos
        from server import (
            get_dashboard_summary,
            get_promotions_count,
            get_orders_revenue
        )
        
        # Executa em paralelo
        await asyncio.gather(
            get_dashboard_summary(),
            get_promotions_count(),
            get_orders_revenue(),
            return_exceptions=True
        )
        
        logger.info("Cache warm-up completed")
    except Exception as e:
        logger.error(f"Cache warm-up failed: {e}")
