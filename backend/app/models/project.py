from sqlalchemy import Column, String, DateTime, ForeignKey, func
from ..database import Base
from .user import generate_uuid

class Project(Base):
    __tablename__ = "projects"
    id = Column(String, primary_key=True, default=generate_uuid)
    user_id = Column(String, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    title = Column(String, nullable=False)
    genre = Column(String)
    description = Column(String)
    outline = Column(String, default="")
    config_json = Column(String, default='{}')
    status = Column(String, default='active')
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())

class WorldRule(Base):
    __tablename__ = "world_rules"
    id = Column(String, primary_key=True, default=generate_uuid)
    project_id = Column(String, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    category = Column(String)
    rule_text = Column(String, nullable=False)
    created_at = Column(DateTime, default=func.now())
