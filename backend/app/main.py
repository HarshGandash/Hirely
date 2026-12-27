from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .database import Base, engine
from . import models
from .routes import analysis, history
Base.metadata.create_all(bind=engine)
app = FastAPI(title="ResumeIQ API", version="1.0.0", description="AI-powered resume analysis and job matching")
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5173"], allow_credentials=True, allow_methods=["GET","POST"], allow_headers=["*"])
app.include_router(analysis.router)
app.include_router(history.router)

@app.get("/")
def root():
    return {"message":"ResumeIQ API is running", "docs":"/docs"}

@app.get("/api/health")
def health():
    return {"status":"ok"}
