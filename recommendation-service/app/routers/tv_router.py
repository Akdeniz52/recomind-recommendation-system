from fastapi import APIRouter, Depends
from app.models.tv_models import (
    TVRecommendRequest,
    TVRecommendResponse
)
from app.recommenders.tv_recommender import recommend_tv_api
from app.auth.dependencies import get_current_user_id
from app.database import get_db_cursor

router = APIRouter()

@router.post("/tv", response_model=list[TVRecommendResponse])
def recommend_tv(
    req: TVRecommendRequest,
    user_id: int = Depends(get_current_user_id)
):
    with get_db_cursor() as cur:
        return recommend_tv_api(
            user_id=user_id,
            cur=cur,
            selected_genre=req.genre,
            limit=req.limit
        )
