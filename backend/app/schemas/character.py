from pydantic import BaseModel

class CharacterBase(BaseModel):
    name: str
    profile_json: str

class CharacterCreate(CharacterBase):
    project_id: str

class CharacterUpdate(CharacterBase):
    pass

class CharacterResponse(CharacterBase):
    id: str
    project_id: str

    class Config:
        from_attributes = True
