from fastapi import FastAPI
## Import routers
from app.routers.book_router import router as book_router
from app.routers.tv_router import router as tv_router
from app.routers.movie_router import router as movie_router

app = FastAPI(title="Recommendation API")

app.include_router(book_router, prefix="/recommend", tags=["Books"])
app.include_router(tv_router, prefix="/recommend", tags=["TV"])
app.include_router(movie_router, prefix="/recommend", tags=["Movies"])
