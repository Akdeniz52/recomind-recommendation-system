from pydantic import BaseModel
from typing import Optional

class TVRecommendRequest(BaseModel):
    genre: Optional[str] = None
    limit: int = 20

class TVRecommendResponse(BaseModel):
    tmdb_id: int
    title: str
    score: float
#tv models