from sqlalchemy import Column, String, Integer, Float, DateTime, ForeignKey, func
from ..database import Base
from .user import generate_uuid

class AgentRun(Base):
    __tablename__ = "agent_runs"
    id = Column(String, primary_key=True, default=generate_uuid)
    project_id = Column(String, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    chapter_id = Column(String, ForeignKey("chapters.id", ondelete="SET NULL"), nullable=True)
    run_type = Column(String, nullable=False) 
    status = Column(String, default='pending')
    input_json = Column(String)
    output_json = Column(String)
    error_msg = Column(String)
    tokens_used = Column(Integer, default=0)
    cost_usd = Column(Float, default=0.0)
    started_at = Column(DateTime)
    ended_at = Column(DateTime)
    created_at = Column(DateTime, default=func.now())

class AgentStep(Base):
    __tablename__ = "agent_steps"
    id = Column(String, primary_key=True, default=generate_uuid)
    run_id = Column(String, ForeignKey("agent_runs.id", ondelete="CASCADE"), nullable=False)
    step_order = Column(Integer, nullable=False)
    node_name = Column(String)
    input_json = Column(String)
    output_json = Column(String)
    tokens_used = Column(Integer, default=0)
    duration_ms = Column(Integer)
    created_at = Column(DateTime, default=func.now())

class Evaluation(Base):
    __tablename__ = "evaluations"
    id = Column(String, primary_key=True, default=generate_uuid)
    run_id = Column(String, ForeignKey("agent_runs.id", ondelete="CASCADE"), nullable=False)
    eval_type = Column(String)
    score = Column(Float)
    details_json = Column(String)
    created_at = Column(DateTime, default=func.now())
