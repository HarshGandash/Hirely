import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import Analysis

router = APIRouter(prefix="/api/history", tags=["history"])

@router.get("")
def get_history(db: Session = Depends(get_db)):
    rows = db.query(Analysis).order_by(Analysis.id.desc()).limit(50).all()
    return [{"id":r.id,"filename":r.filename,"target_role":r.target_role,"match_score":r.match_score,"created_at":r.created_at.isoformat() if r.created_at else None} for r in rows]

@router.get("/{analysis_id}")
def get_analysis(analysis_id: int, db: Session = Depends(get_db)):
    row = db.query(Analysis).filter(Analysis.id == analysis_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Analysis not found")
    return {"id":row.id,"filename":row.filename,"target_role":row.target_role,"created_at":row.created_at.isoformat() if row.created_at else None,"result":json.loads(row.result_json)}
