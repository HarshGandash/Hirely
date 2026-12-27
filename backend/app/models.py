from sqlalchemy import Column, Integer, String, DateTime, Text, func
from .database import Base

class Analysis(Base):
    __tablename__ = "analyses"
    id = Column(Integer, primary_key=True, index=True)
    filename = Column(String(255), nullable=False)
    target_role = Column(String(255), default="")
    match_score = Column(Integer, default=0)
    result_json = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
