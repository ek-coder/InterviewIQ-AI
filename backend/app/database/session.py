from collections.abc import Generator
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import settings


connect_args = {"check_same_thread": False} if settings.database_url.startswith("sqlite") else {}

engine = create_engine(
    settings.database_url,
    connect_args=connect_args,
    echo=False,
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def _ensure_document_columns() -> None:
    """Safely add Day 2 Document columns if an existing Day 1 SQLite database is present."""
    if not settings.database_url.startswith("sqlite"):
        return

    inspector = inspect(engine)
    if "documents" not in inspector.get_table_names():
        return

    existing_cols = {col["name"] for col in inspector.get_columns("documents")}
    migrations = {
        "stored_filename": "VARCHAR(300) DEFAULT ''",
        "word_count": "INTEGER DEFAULT 0",
        "char_count": "INTEGER DEFAULT 0",
        "extracted_text": "TEXT DEFAULT ''",
        "error_message": "TEXT DEFAULT ''",
    }

    with engine.begin() as conn:
        for col_name, col_def in migrations.items():
            if col_name not in existing_cols:
                conn.execute(text(f"ALTER TABLE documents ADD COLUMN {col_name} {col_def}"))


def init_db() -> None:
    from app.models import models  # noqa: F401

    Base.metadata.create_all(bind=engine)
    _ensure_document_columns()
