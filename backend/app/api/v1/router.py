from fastapi import APIRouter
from backend.app.api.v1.health import router as health_router
from backend.app.api.v1.data_status import router as data_status_router
from backend.app.api.v1.analytics.overview import router as overview_router
from backend.app.api.v1.analytics.sales import router as sales_router
from backend.app.api.v1.analytics.customers import router as customers_router
from backend.app.api.v1.analytics.inventory import router as inventory_router
from backend.app.api.v1.analytics.shipping import router as shipping_router
from backend.app.api.v1.analytics.returns import router as returns_router
from backend.app.api.v1.demand import router as demand_router
from backend.app.api.v1.inventory_risk import router as inventory_risk_router
from backend.app.api.v1.ml_demand import router as ml_demand_router
from backend.app.api.v1.intelligence import router as intelligence_router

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

# Demand & SCM Engine endpoints (Phase 3C.2)
api_router.include_router(demand_router)
api_router.include_router(inventory_risk_router)
api_router.include_router(ml_demand_router)

# Unified Prediction & Intelligence Service Layer (Phase 3D)
api_router.include_router(intelligence_router)
