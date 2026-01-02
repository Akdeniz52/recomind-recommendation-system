from fastapi import APIRouter, Depends
from app.models.book_models import (
    BookRecommendRequest,
    BookRecommendResponse
)
from app.recommenders.book_recommender import recommend_books
from app.auth.dependencies import get_current_user_id
from app.database import get_db_cursor

router = APIRouter()

@router.post("/books", response_model=list[BookRecommendResponse])
def recommend_books_api(
    req: BookRecommendRequest,
    user_id: int = Depends(get_current_user_id)
):
    with get_db_cursor() as cur:
        return recommend_books(
            user_id=user_id,
            cur=cur,
            genre=req.genre,
            limit=req.limit
        )
