import os
from pathlib import Path
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

BACKEND_DIR = Path(__file__).resolve().parent.parent
SAVED_ANALYSES_DIR = BACKEND_DIR / "saved_analyses"

_resumeiq_db = BACKEND_DIR / "resumeiq.db"
_hirely_db = BACKEND_DIR / "hirely.db"
_default_db_path = _resumeiq_db if _resumeiq_db.exists() else _hirely_db

url = os.getenv("DATABASE_URL", f"sqlite:///{_default_db_path.as_posix()}")
if url.startswith("postgres://"):
    url = url.replace("postgres://", "postgresql+psycopg://", 1)
elif url.startswith("postgresql://") and "+psycopg" not in url:
    url = url.replace("postgresql://", "postgresql+psycopg://", 1)

engine = create_engine(
    url,
    connect_args={"check_same_thread": False} if url.startswith("sqlite") else {},
    pool_pre_ping=True,
)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
