from datetime import datetime,timezone
from sqlalchemy import Column,Integer,String,Text,DateTime
from .database import Base
class Analysis(Base):
    __tablename__="analyses"
    id=Column(Integer,primary_key=True,index=True)
    filename=Column(String(255),nullable=False)
    target_role=Column(String(200),default="")
    match_score=Column(Integer,nullable=True)
    quality_score=Column(Integer,default=0)
    result_json=Column(Text,nullable=False)
    created_at=Column(DateTime(timezone=True),default=lambda:datetime.now(timezone.utc))
