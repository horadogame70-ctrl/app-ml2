from pydantic_settings import BaseSettings
from functools import lru_cache
from typing import Optional

class Settings(BaseSettings):
    mercadolibre_access_token: str
    mercadolibre_site_id: str = "MLB"
    mercadolibre_base_url: str = "https://api.mercadolibre.com"
    mongo_url: str
    db_name: str
    cors_origins: str = "*"
    request_timeout: int = 30
    max_retries: int = 3
    
    class Config:
        env_file = ".env"
        case_sensitive = False

@lru_cache
def get_settings() -> Settings:
    return Settings()