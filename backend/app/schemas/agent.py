from pydantic import BaseModel
from typing import Dict, Any, Optional

class AgentGenerateRequest(BaseModel):
    project_id: str
    chapter_id: str
    chapter_goal: str
    options: Optional[Dict[str, Any]] = None
    # options 支持字段:
    #   plan_provider: str   — 规划节点使用的 provider
    #   write_provider: str  — 写作节点使用的 provider
    #   review_provider: str — 审稿节点使用的 provider
    #   skip_review: bool    — 跳过审稿节点 (默认 False)

class AgentRewriteRequest(BaseModel):
    project_id: str
    chapter_id: str
    target_text: str
    instruction: str

class AgentConsistencyCheckRequest(BaseModel):
    project_id: str
    chapter_id: str
    content: str

class GenerateOutlineRequest(BaseModel):
    project_id: str
    provider: Optional[str] = None
    title: str
    description: str
    options: Optional[Dict[str, Any]] = None

class GenerateVolumeOutlineRequest(BaseModel):
    project_id: str
    provider: Optional[str] = None
    volume_title: str
    global_outline: str
    options: Optional[Dict[str, Any]] = None

class GenerateCharacterRequest(BaseModel):
    project_id: str
    provider: Optional[str] = None
    character_name: str
    background_info: str
    options: Optional[Dict[str, Any]] = None
