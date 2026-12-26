import uuid
from pathlib import Path
from typing import List

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.config import settings
from app.database.session import get_db
from app.models.models import Document
from app.schemas.dashboard import (
    DeleteDocumentResponse,
    DocumentDetailItem,
    DocumentItem,
    DocumentUpdateRequest,
)
from app.services.rag.extractor import (
    ALLOWED_CATEGORIES,
    DocumentValidationError,
    compute_text_metrics,
    extract_text_from_bytes,
    sanitize_filename,
    validate_upload,
)

router = APIRouter(prefix="/documents", tags=["Documents"])


@router.post("/upload", response_model=DocumentDetailItem, status_code=status.HTTP_201_CREATED)
async def upload_document(
    file: UploadFile = File(...),
    category: str = Form("Technical Notes"),
    title: str | None = Form(default=None),
    db: Session = Depends(get_db),
) -> DocumentDetailItem:
    raw_filename = file.filename or "uploaded_document"
    safe_name = sanitize_filename(raw_filename)
    content = await file.read()
    size_bytes = len(content)

    try:
        ext, file_type_label = validate_upload(
            filename=raw_filename,
            category=category,
            size_bytes=size_bytes,
            max_size_mb=settings.max_upload_size_mb,
        )
    except DocumentValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    settings.ensure_directories()
    stored_name = f"{uuid.uuid4().hex}_{safe_name}"
    dest_path = Path(settings.upload_dir).resolve() / stored_name
    dest_path.write_bytes(content)

    extracted_text, doc_status, error_message = extract_text_from_bytes(content, ext)
    word_count, char_count, chunk_count = compute_text_metrics(extracted_text)

    clean_title = (title or "").strip() or Path(raw_filename).stem.replace("_", " ").replace("-", " ").strip()
    if not clean_title:
        clean_title = safe_name

    doc = Document(
        title=clean_title[:200],
        filename=safe_name[:255],
        stored_filename=stored_name,
        category=category,
        file_type=file_type_label,
        file_size_bytes=size_bytes,
        status=doc_status,
        chunk_count=chunk_count,
        word_count=word_count,
        char_count=char_count,
        extracted_text=extracted_text,
        error_message=error_message,
        is_demo=False,
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)
    return DocumentDetailItem.model_validate(doc)


@router.get("", response_model=List[DocumentItem])
def list_documents(
    category: str | None = Query(default=None),
    search: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> List[DocumentItem]:
    query = db.query(Document)
    if category and category != "All":
        query = query.filter(Document.category == category)
    if search and search.strip():
        pattern = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Document.title.ilike(pattern),
                Document.filename.ilike(pattern),
                Document.category.ilike(pattern),
            )
        )
    docs = query.order_by(Document.created_at.desc(), Document.id.desc()).all()
    return [DocumentItem.model_validate(d) for d in docs]


@router.get("/{document_id}", response_model=DocumentDetailItem)
def get_document(document_id: int, db: Session = Depends(get_db)) -> DocumentDetailItem:
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")
    return DocumentDetailItem.model_validate(doc)


@router.patch("/{document_id}", response_model=DocumentDetailItem)
def update_document(
    document_id: int,
    payload: DocumentUpdateRequest,
    db: Session = Depends(get_db),
) -> DocumentDetailItem:
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")

    if payload.title is not None:
        cleaned = payload.title.strip()
        if not cleaned:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Title cannot be empty")
        doc.title = cleaned[:200]

    if payload.category is not None:
        if payload.category not in ALLOWED_CATEGORIES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid category '{payload.category}'",
            )
        doc.category = payload.category

    db.commit()
    db.refresh(doc)
    return DocumentDetailItem.model_validate(doc)


@router.delete("/{document_id}", response_model=DeleteDocumentResponse)
def delete_document(document_id: int, db: Session = Depends(get_db)) -> DeleteDocumentResponse:
    doc = db.query(Document).filter(Document.id == document_id).first()
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")

    if doc.stored_filename:
        upload_root = Path(settings.upload_dir).resolve()
        candidate = (upload_root / doc.stored_filename).resolve()
        if candidate.parent == upload_root and candidate.exists():
            candidate.unlink()

    db.delete(doc)
    db.commit()
    return DeleteDocumentResponse(deleted=True, id=document_id)
