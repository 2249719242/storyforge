from sqlalchemy import Column, String, Integer, DateTime, ForeignKey, func, Index
from ..database import Base
from .user import generate_uuid

class Chapter(Base):
    __tablename__ = "chapters"
    id = Column(String, primary_key=True, default=generate_uuid)
    project_id = Column(String, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    volume_idx = Column(Integer, default=1)
    chapter_idx = Column(Integer, nullable=False)
    title = Column(String)
    status = Column(String, default='draft') # draft, published
    content_md = Column(String)
    summary = Column(String)
    word_count = Column(Integer, default=0)
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())

Index('idx_chapters_project', Chapter.project_id, Chapter.volume_idx, Chapter.chapter_idx)

class ChapterEvent(Base):
    __tablename__ = "chapter_events"
    id = Column(String, primary_key=True, default=generate_uuid)
    chapter_id = Column(String, ForeignKey("chapters.id", ondelete="CASCADE"), nullable=False)
    event_type = Column(String)
    content = Column(String)
    metadata_json = Column(String, default='{}')
    created_at = Column(DateTime, default=func.now())
