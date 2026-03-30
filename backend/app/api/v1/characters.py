from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from typing import List

from ...database import get_db
from ...models.character import Character
from ...schemas.character import CharacterCreate, CharacterUpdate, CharacterResponse

router = APIRouter(prefix="/characters", tags=["characters"])

@router.get("/project/{project_id}", response_model=List[CharacterResponse])
async def list_characters(project_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Character).where(Character.project_id == project_id))
    return result.scalars().all()

@router.post("/", response_model=CharacterResponse)
async def create_character(character: CharacterCreate, db: AsyncSession = Depends(get_db)):
    db_char = Character(**character.model_dump())
    db.add(db_char)
    await db.commit()
    await db.refresh(db_char)
    return db_char

@router.put("/{character_id}", response_model=CharacterResponse)
async def update_character(character_id: str, char_update: CharacterUpdate, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Character).where(Character.id == character_id))
    db_char = result.scalar_one_or_none()
    if not db_char:
        raise HTTPException(status_code=404, detail="Character not found")
    
    db_char.name = char_update.name
    db_char.profile_json = char_update.profile_json
    await db.commit()
    await db.refresh(db_char)
    return db_char

@router.delete("/{character_id}")
async def delete_character(character_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Character).where(Character.id == character_id))
    db_char = result.scalar_one_or_none()
    if not db_char:
        raise HTTPException(status_code=404, detail="Character not found")
    await db.delete(db_char)
    await db.commit()
    return {"status": "deleted"}
