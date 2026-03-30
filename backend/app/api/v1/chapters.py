from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from typing import List

from ...database import get_db
from ...models.chapter import Chapter
from ...schemas.chapter import ChapterCreate, ChapterUpdate, ChapterResponse

router = APIRouter(prefix="/chapters", tags=["chapters"])

@router.get("/project/{project_id}", response_model=List[ChapterResponse])
async def list_chapters(project_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Chapter).where(Chapter.project_id == project_id).order_by(Chapter.volume_idx, Chapter.chapter_idx))
    return result.scalars().all()

@router.post("/", response_model=ChapterResponse)
async def create_chapter(chapter: ChapterCreate, db: AsyncSession = Depends(get_db)):
    db_chapter = Chapter(**chapter.model_dump())
    db.add(db_chapter)
    await db.commit()
    await db.refresh(db_chapter)
    return db_chapter

@router.put("/{chapter_id}", response_model=ChapterResponse)
async def update_chapter(chapter_id: str, chapter_update: ChapterUpdate, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Chapter).where(Chapter.id == chapter_id))
    db_chapter = result.scalar_one_or_none()
    if not db_chapter:
        raise HTTPException(status_code=404, detail="Chapter not found")
    
    update_data = chapter_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_chapter, key, value)
        
    db_chapter.word_count = len(db_chapter.content_md) if db_chapter.content_md else 0
    await db.commit()
    await db.refresh(db_chapter)
    return db_chapter
