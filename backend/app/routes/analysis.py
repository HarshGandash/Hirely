import json
from fastapi import APIRouter, Depends, File, Form, UploadFile, HTTPException
from fastapi.responses import Response
from sqlalchemy import text
from sqlalchemy.orm import Session
from ..database import get_db
from ..models import Analysis
from ..resume_parser import extract_pdf_text
from ..ai_service import analyze_resume
from ..report_service import create_report

router = APIRouter(prefix="/api/analysis", tags=["analysis"])

@router.post("")
async def create_analysis(
    resume: UploadFile = File(...),
    job_description: str = Form(""),
    target_role: str = Form(""),
    db: Session = Depends(get_db),
):
    text, filename = await extract_pdf_text(resume)
    print("\n========== RESUME EXTRACTION DEBUG ==========")
    print("Filename:", filename)
    print("Extracted text length:", len(text))
    print("Extracted text preview:")
    print(text[:5000])
    print("========== END DEBUG ==========\n")
    try:
        result = analyze_resume(text, job_description[:12000], target_role[:200])
    except Exception as exc:
        message = str(exc)
        if "api_key" in message.lower() or "GEMINI_API_KEY" in message:
            raise HTTPException(status_code=503, detail=message)
        raise HTTPException(status_code=502, detail=f"AI analysis failed: {message[:300]}") from exc
    record = Analysis(filename=filename, target_role=target_role[:200], match_score=result["job_match_score"], result_json=json.dumps(result))
    db.add(record)
    db.commit()
    db.refresh(record)
    return {"id": record.id, "filename": filename, "created_at": record.created_at.isoformat() if record.created_at else None, "result": result}

@router.get("/{analysis_id}/report")
def download_report(analysis_id: int, db: Session = Depends(get_db)):
    record = db.query(Analysis).filter(Analysis.id == analysis_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Analysis not found")
    pdf = create_report(record.filename, json.loads(record.result_json))
    return Response(content=pdf, media_type="application/pdf", headers={"Content-Disposition": f'attachment; filename="resumeiq-report-{record.id}.pdf"'})
