import io
import json
import os
import re
import textwrap
from pathlib import Path

import pymupdf
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import Response
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from sqlalchemy.orm import Session

from ..analyzer import analyse, suggest_jobs
from ..database import SAVED_ANALYSES_DIR, get_db
from ..models import Analysis

router = APIRouter(prefix="/api/analysis", tags=["analysis"])


def _safe_slug(filename: str) -> str:
    stem = Path(filename or "resume").stem
    cleaned = re.sub(r"[^a-zA-Z0-9_-]+", "_", stem).strip("_")
    return cleaned[:60] or "resume"


def _build_report_pdf(row: Analysis, result: dict) -> bytes:
    """Render a formatted PDF summary report for an analysis record."""
    suggested_jobs = result.get("suggested_jobs")
    if suggested_jobs is None:
        suggested_jobs = suggest_jobs(result.get("detected_skills", []))

    buf = io.BytesIO()
    pdf = canvas.Canvas(buf, pagesize=A4)
    _, h = A4
    y = h - 48
    headings = {
        "HIRELY - RESUME ANALYSIS",
        "ROLE BENCHMARK JOB DESCRIPTION",
        "DETECTED SKILLS",
        "SUGGESTED ROLES",
        "STRENGTHS",
        "AREAS TO IMPROVE",
        "RECOMMENDATIONS",
    }
    prediction = result.get("role_prediction")
    match_line = (
        f"Job match: {result['job_match_score']}% ({prediction})"
        if result.get("job_match_score") is not None and prediction
        else (
            f"Job match: {result['job_match_score']}%"
            if result.get("job_match_score") is not None
            else "Job match: Not calculated"
        )
    )
    gen_jd_lines = (
        ["", "ROLE BENCHMARK JOB DESCRIPTION", *result["generated_job_description"].splitlines()]
        if result.get("generated_job_description")
        else []
    )
    lines = [
        "HIRELY - RESUME ANALYSIS",
        f"File: {row.filename}",
        f"Candidate: {result.get('candidate_name', 'Not identified')}",
        f"Resume quality: {result['quality_score']}/100",
        match_line,
        *gen_jd_lines,
        "",
        "DETECTED SKILLS",
        ", ".join(result.get("detected_skills", [])) or "None detected",
        "",
        "SUGGESTED ROLES",
        *(
            [
                f"- {j['title']} ({j['match_score']}% - {j['fit_level']}): {j['reason']}"
                for j in suggested_jobs
            ]
            or ["No role matches identified from detected skills."]
        ),
        "",
        "STRENGTHS",
        *["- " + x for x in result.get("strengths", [])],
        "",
        "AREAS TO IMPROVE",
        *["- " + x for x in result.get("improvements", [])],
        "",
        "RECOMMENDATIONS",
        *[
            "- " + x["area"] + ": " + x["recommendation"]
            for x in result.get("suggestions", [])
        ],
        "",
        result.get("disclaimer", ""),
    ]
    for line in lines:
        wrapped = textwrap.wrap(line, width=95) if line else [""]
        is_heading = line in headings
        for part in wrapped:
            if y < 50:
                pdf.showPage()
                y = h - 48
            pdf.setFont("Helvetica-Bold" if is_heading else "Helvetica", 10)
            pdf.drawString(45, y, part.encode("ascii", "replace").decode())
            y -= 16
    pdf.save()
    return buf.getvalue()


def _save_analysis_files(row: Analysis, result: dict) -> dict[str, str]:
    """Persist a human-readable PDF report under backend/saved_analyses/."""
    SAVED_ANALYSES_DIR.mkdir(parents=True, exist_ok=True)
    slug = _safe_slug(row.filename)
    pdf_path = SAVED_ANALYSES_DIR / f"{row.id}_{slug}.pdf"
    pdf_path.write_bytes(_build_report_pdf(row, result))

    return {
        "pdf": f"saved_analyses/{pdf_path.name}",
    }


@router.post("")
async def create_analysis(
    resume: UploadFile = File(...),
    job_description: str = Form(""),
    target_role: str = Form(""),
    industry: str = Form(""),
    responsibilities: str = Form(""),
    db: Session = Depends(get_db),
):
    if not resume.filename or not resume.filename.lower().endswith(".pdf"):
        raise HTTPException(400, "Please upload a PDF resume.")
    limit = int(os.getenv("MAX_UPLOAD_MB", "5")) * 1024 * 1024
    data = await resume.read(limit + 1)
    if len(data) > limit:
        raise HTTPException(413, "PDF exceeds the upload limit.")
    try:
        doc = pymupdf.open(stream=data, filetype="pdf")
        text = "\n".join(p.get_text("text") for p in doc).strip()
        pages = len(doc)
        doc.close()
    except Exception as e:
        raise HTTPException(400, "Could not read this PDF.") from e
    if len(text) < 80:
        raise HTTPException(
            422,
            "Very little selectable text found. This may be a scanned PDF; OCR is not included yet.",
        )
    result = analyse(
        text,
        job_description[:12000],
        target_role[:200],
        industry[:200],
        responsibilities[:2000],
    )
    result["page_count"] = pages
    row = Analysis(
        filename=resume.filename[:255],
        target_role=target_role[:200],
        match_score=result["job_match_score"],
        quality_score=result["quality_score"],
        result_json=json.dumps(result),
    )
    db.add(row)
    db.commit()
    db.refresh(row)

    saved_files = _save_analysis_files(row, result)
    return {
        "id": row.id,
        "filename": row.filename,
        "target_role": row.target_role,
        "created_at": row.created_at.isoformat(),
        "saved_files": saved_files,
        "result": result,
    }


@router.get("/{analysis_id}/report")
def report(analysis_id: int, db: Session = Depends(get_db)):
    row = db.query(Analysis).filter(Analysis.id == analysis_id).first()
    if not row:
        raise HTTPException(404, "Analysis not found")
    result = json.loads(row.result_json)
    pdf_bytes = _build_report_pdf(row, result)
    return Response(
        pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="hirely-report-{row.id}.pdf"'},
    )
