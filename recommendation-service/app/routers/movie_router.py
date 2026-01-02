from fastapi import APIRouter, Depends
from app.models.movie_models import (
    MovieRecommendRequest,
    MovieRecommendResponse
)
from app.recommenders.movie_recommender import recommend_movies_api
from app.auth.dependencies import get_current_user_id
from app.database import get_db_cursor

router = APIRouter()

@router.post(
    "/movies",
    response_model=list[MovieRecommendResponse]
)
def recommend_movies(
    req: MovieRecommendRequest,
    user_id: int = Depends(get_current_user_id)
):
    with get_db_cursor() as cur:
        return recommend_movies_api(
            user_id=user_id,
            cur=cur,
            selected_genre=req.genre,
            limit=req.limit
        )
