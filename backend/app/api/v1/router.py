from fastapi import APIRouter
from . import projects, chapters, characters, agent

api_router = APIRouter()
api_router.include_router(projects.router)
api_router.include_router(chapters.router)
api_router.include_router(characters.router)
api_router.include_router(agent.router)
