import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..analyzer import suggest_jobs
from ..database import SAVED_ANALYSES_DIR, get_db
from ..models import Analysis

router = APIRouter(prefix="/api/history", tags=["history"])


def _find_saved_files(analysis_id: int) -> dict[str, str] | None:
    if not SAVED_ANALYSES_DIR.exists():
        return None
    pdf_match = next(SAVED_ANALYSES_DIR.glob(f"{analysis_id}_*.pdf"), None)
    if not pdf_match:
        return None
    return {"pdf": f"saved_analyses/{pdf_match.name}"}


@router.get("")
def history(db: Session = Depends(get_db)):
    return [
        {
            "id": x.id,
            "filename": x.filename,
            "target_role": x.target_role,
            "match_score": x.match_score,
            "quality_score": x.quality_score,
            "created_at": x.created_at.isoformat() if x.created_at else None,
        }
        for x in db.query(Analysis).order_by(Analysis.created_at.desc()).limit(100).all()
    ]


@router.get("/{analysis_id}")
def one(analysis_id: int, db: Session = Depends(get_db)):
    x = db.query(Analysis).filter(Analysis.id == analysis_id).first()
    if not x:
        raise HTTPException(404, "Analysis not found")
    result = json.loads(x.result_json)
    if "suggested_jobs" not in result:
        result["suggested_jobs"] = suggest_jobs(result.get("detected_skills", []))
    return {
        "id": x.id,
        "filename": x.filename,
        "target_role": x.target_role,
        "created_at": x.created_at.isoformat() if x.created_at else None,
        "saved_files": _find_saved_files(x.id),
        "result": result,
    }


@router.delete("/{analysis_id}")
def delete(analysis_id: int, db: Session = Depends(get_db)):
    x = db.query(Analysis).filter(Analysis.id == analysis_id).first()
    if not x:
        raise HTTPException(404, "Analysis not found")
    db.delete(x)
    db.commit()
    if SAVED_ANALYSES_DIR.exists():
        for ext in ("json", "pdf"):
            for path in SAVED_ANALYSES_DIR.glob(f"{analysis_id}_*.{ext}"):
                path.unlink(missing_ok=True)
    return {"deleted": True}
