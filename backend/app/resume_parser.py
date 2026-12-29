import fitz
from fastapi import HTTPException, UploadFile

MAX_FILE_SIZE = 5 * 1024 * 1024

async def extract_pdf_text(file: UploadFile) -> tuple[str, str]:
    filename = file.filename or "resume.pdf"
    if not filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Please upload a PDF file.")
    content = await file.read()
    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(status_code=413, detail="File is too large. Maximum size is 5 MB.")
    if not content:
        raise HTTPException(status_code=400, detail="The uploaded file is empty.")
    try:
        doc = fitz.open(stream=content, filetype="pdf")
        text = "\n".join(page.get_text("text") for page in doc).strip()
        doc.close()
    except Exception as exc:
        raise HTTPException(status_code=400, detail="Could not read this PDF. Try exporting it again.") from exc
    if len(text) < 80:
        raise HTTPException(status_code=400, detail="Very little text was found. Scanned/image-only PDFs are not supported yet; use a text-based PDF.")
    return text[:30000], filename
