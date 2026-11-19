from fastapi import APIRouter
from backend.app.api.v1.health import router as health_router
from backend.app.api.v1.data_status import router as data_status_router
from backend.app.api.v1.analytics.overview import router as overview_router
from backend.app.api.v1.analytics.sales import router as sales_router
from backend.app.api.v1.analytics.customers import router as customers_router
from backend.app.api.v1.analytics.inventory import router as inventory_router
from backend.app.api.v1.analytics.shipping import router as shipping_router
from backend.app.api.v1.analytics.returns import router as returns_router

api_router = APIRouter()

# Core system endpoints
api_router.include_router(health_router)
api_router.include_router(data_status_router)

# Analytics engine endpoints
api_router.include_router(overview_router)
api_router.include_router(sales_router)
api_router.include_router(customers_router)
api_router.include_router(inventory_router)
api_router.include_router(shipping_router)
api_router.include_router(returns_router)
