from fastapi import APIRouter

from app.api import dashboard, documents, health

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(documents.router)
api_router.include_router(dashboard.router)
