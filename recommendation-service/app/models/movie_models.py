from pydantic import BaseModel
from typing import Optional

class MovieRecommendRequest(BaseModel):
    genre: Optional[str] = None
    limit: int = 30

class MovieRecommendResponse(BaseModel):
    tmdb_id: int
    title: str
    score: float
#movie models