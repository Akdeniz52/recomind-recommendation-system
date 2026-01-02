from pydantic import BaseModel
from typing import Optional

class BookRecommendRequest(BaseModel):
    genre: Optional[str] = None
    limit: int = 30

class BookRecommendResponse(BaseModel):
    book_id: str
    title: str
    authors: str
    score: float
#book models