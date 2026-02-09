from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime

class ListingPrice(BaseModel):
    currency_id: str
    price: float = Field(..., description="Current listing price")
    original_price: Optional[float] = None

class ListingSeller(BaseModel):
    id: int
    nickname: str

class ShippingInfo(BaseModel):
    mode: str
    free_shipping: bool = False

class Picture(BaseModel):
    id: Optional[str] = None
    url: Optional[str] = None
    secure_url: Optional[str] = None

class ProductListing(BaseModel):
    id: str
    title: str
    category_id: str
    price: float
    currency_id: str
    available_quantity: int
    sold_quantity: int
    condition: str
    thumbnail: Optional[str] = None
    pictures: Optional[List[Picture]] = None
    permalink: str
    status: str = Field(default="active", description="Item status")
    listing_type_id: Optional[str] = None
    date_created: Optional[str] = None
    last_updated: Optional[str] = None
    seller_id: Optional[int] = None
    has_promotion: bool = False
    promotion_label: Optional[str] = None

class PromotionData(BaseModel):
    id: str
    name: Optional[str] = None
    type: Optional[str] = None
    discount_rate: Optional[float] = None

class ListingWithPromotion(ProductListing):
    promotions: Optional[List[PromotionData]] = None

class SalesMetrics(BaseModel):
    total_sales: int
    total_revenue: float
    average_price: float
    currency_id: str
    top_selling_items: List[Dict[str, Any]]

class UserProfile(BaseModel):
    id: int
    nickname: str
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    country_id: str
    email: Optional[str] = None
    points: Optional[int] = None