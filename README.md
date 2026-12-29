# Hirely — Offline Resume Intelligence

No Gemini or paid AI API. React/Vite frontend + FastAPI backend with PDF text extraction, deterministic skill detection, rule-based quality checks and weighted skill matching.

## Local setup
Backend (Python 3.10+):
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
Frontend (Node 18+), in another terminal:
```powershell
cd frontend
npm install
npm run dev
```
Open http://localhost:5173.

## Deployment
Deploy `backend/` separately to Render. Build: `pip install -r requirements.txt`; start: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`. Set `FRONTEND_ORIGINS` to your Vercel URL and `DATABASE_URL` to managed PostgreSQL.
Deploy `frontend/` to Vercel with root `frontend`, build `npm run build`, output `dist`, environment `VITE_API_URL=https://YOUR-BACKEND`.
SQLite is for local use; PostgreSQL is recommended for production.

Scoring is heuristic, not an official ATS score or hiring prediction. Scanned PDFs need OCR and are currently rejected with a clear error.
