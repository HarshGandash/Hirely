import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .database import Base,engine
from . import models
from .onet_index import get_onet_stats,search_occupations
from .routes import analysis,history
from .taxonomy import JOB_PROFILES,SKILLS
Base.metadata.create_all(bind=engine)
app=FastAPI(title="Hirely API",version="2.0.0",description="Offline rule-based resume analysis")
origins=[x.strip() for x in os.getenv("FRONTEND_ORIGINS","http://localhost:5173").split(",") if x.strip()]
app.add_middleware(CORSMiddleware,allow_origins=origins,allow_methods=["GET","POST","DELETE","OPTIONS"],allow_headers=["*"])
app.include_router(analysis.router);app.include_router(history.router)
@app.get("/")
def root():return {"name":"Hirely API","status":"online","engine":"offline-rule-based"}
@app.get("/api/health")
def health():return {"status":"ok","engine":"offline-rule-based"}
@app.get("/api/occupations")
def list_occupations(q:str="",limit:int=12):
    safe_limit=max(1,min(limit,30))
    return {"query":q,"items":search_occupations(q,JOB_PROFILES,safe_limit)}
@app.get("/api/occupations/stats")
def occupation_stats():
    stats=get_onet_stats()
    return {"curated_profiles":len(JOB_PROFILES),"global_occupations":stats["occupations"],"searchable_titles":stats["indexed_titles"],"canonical_skills":len(SKILLS)}
