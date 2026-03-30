from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class ChapterBase(BaseModel):
    title: Optional[str] = None
    volume_idx: int = 1
    chapter_idx: int
    content_md: Optional[str] = None
    summary: Optional[str] = None

class ChapterCreate(ChapterBase):
    project_id: str

class ChapterUpdate(BaseModel):
    title: Optional[str] = None
    content_md: Optional[str] = None
    summary: Optional[str] = None

class ChapterResponse(ChapterBase):
    id: str
    project_id: str
    status: str
    word_count: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
