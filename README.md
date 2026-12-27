# ResumeIQ — AI Resume Analyzer

A full-stack resume review application built with React, FastAPI, OpenAI, PyMuPDF, and SQLite.

## Features
- PDF resume upload (text-based PDFs, max 5 MB)
- AI extraction of skills, education, experience, strengths, and improvement areas
- Job-description matching and missing-skill analysis
- Structured AI output, history stored in SQLite, and downloadable PDF report
- Responsive React dashboard

## Requirements
- Python 3.10+
- Node.js 20+
- An OpenAI API key with API billing/usage enabled

## 1. Configure the backend

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

Open `backend/.env` and set `OPENAI_API_KEY` to your secret key. Do not put the key in React, commit it, or share it. The default model is `gpt-4o-mini`; change `OPENAI_MODEL` only to a model available to your API account that supports Structured Outputs.

Start the API from the `backend` directory:

```powershell
uvicorn app.main:app --reload
```

API docs: http://localhost:8000/docs

## 2. Start the frontend

Open a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite (normally http://localhost:5173).

## Linux / macOS activation

Use `source .venv/bin/activate` instead of the PowerShell activation command.

## API endpoints
- `GET /api/health` — health check
- `POST /api/analysis` — multipart PDF + optional `job_description` and `target_role`
- `GET /api/history` — latest 50 analyses
- `GET /api/history/{id}` — saved analysis detail
- `GET /api/analysis/{id}/report` — downloadable PDF report

## Notes and limitations
- Scanned/image-only PDFs are not OCR'd in this starter version; use a text-based PDF.
- The match and keyword scores are heuristic AI-generated indicators, not official ATS scores or hiring probabilities.
- Resume content is sent to the OpenAI API for analysis. Obtain the resume owner's consent before uploading another person's resume, and avoid using sensitive personal data unnecessarily.
- This local demo has no user authentication. Do not expose it publicly or use it to store real users' resumes without adding authentication, authorization, retention controls, rate limits, and secure deployment configuration.
