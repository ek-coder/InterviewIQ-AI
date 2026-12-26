import io
import math
import re
from pathlib import Path
from typing import Tuple

from docx import Document as DocxDocument
from pypdf import PdfReader

ALLOWED_EXTENSIONS = {".pdf", ".docx", ".txt", ".md"}
ALLOWED_CATEGORIES = {
    "Resume",
    "Job Description",
    "Project",
    "Company",
    "Technical Notes",
}


class DocumentValidationError(ValueError):
    """Raised when an uploaded document fails validation."""


def sanitize_filename(filename: str) -> str:
    base = Path(filename or "document").name
    cleaned = re.sub(r"[^A-Za-z0-9._-]+", "_", base).strip("._")
    return cleaned or "document"


def validate_upload(filename: str, category: str, size_bytes: int, max_size_mb: int) -> Tuple[str, str]:
    if category not in ALLOWED_CATEGORIES:
        allowed = ", ".join(sorted(ALLOWED_CATEGORIES))
        raise DocumentValidationError(f"Invalid category '{category}'. Allowed: {allowed}.")

    ext = Path(filename or "").suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise DocumentValidationError(
            f"Unsupported file type '{ext or 'unknown'}'. Allowed formats: PDF, DOCX, TXT, MD."
        )

    if size_bytes <= 0:
        raise DocumentValidationError("Uploaded file is empty (0 bytes).")

    max_bytes = max_size_mb * 1024 * 1024
    if size_bytes > max_bytes:
        raise DocumentValidationError(
            f"File exceeds the {max_size_mb} MB limit ({size_bytes / (1024 * 1024):.1f} MB uploaded)."
        )

    file_type_label = "TXT" if ext in {".txt", ".md"} else ext.lstrip(".").upper()
    return ext, file_type_label


def _normalize_text(text: str) -> str:
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    text = re.sub(r"\n{3,}", "\n\n", text)
    lines = [line.rstrip() for line in text.split("\n")]
    return "\n".join(lines).strip()


def extract_text_from_bytes(content: bytes, ext: str) -> Tuple[str, str, str]:
    """
    Extract plain text from PDF, DOCX, or TXT/MD bytes.
    Returns (extracted_text, status, error_message).
    """
    try:
        if ext == ".pdf":
            reader = PdfReader(io.BytesIO(content))
            pages = []
            for idx, page in enumerate(reader.pages, start=1):
                page_text = (page.extract_text() or "").strip()
                if page_text:
                    pages.append(f"[Page {idx}]\n{page_text}")
            cleaned = _normalize_text("\n\n".join(pages))
            if not cleaned:
                return (
                    "",
                    "failed",
                    "No selectable text could be extracted from this PDF (it may be scanned or image-based).",
                )
            return cleaned, "extracted", ""

        if ext == ".docx":
            doc = DocxDocument(io.BytesIO(content))
            parts = [p.text.strip() for p in doc.paragraphs if p.text and p.text.strip()]
            for table in doc.tables:
                for row in table.rows:
                    cells = [cell.text.strip() for cell in row.cells if cell.text and cell.text.strip()]
                    if cells:
                        parts.append(" | ".join(cells))
            cleaned = _normalize_text("\n\n".join(parts))
            if not cleaned:
                return "", "failed", "The DOCX document contained no readable text."
            return cleaned, "extracted", ""

        # .txt or .md
        try:
            decoded = content.decode("utf-8")
        except UnicodeDecodeError:
            decoded = content.decode("latin-1", errors="replace")
        cleaned = _normalize_text(decoded)
        if not cleaned:
            return "", "failed", "The text document contained only whitespace."
        return cleaned, "extracted", ""

    except Exception as exc:
        return "", "failed", f"Text extraction error: {exc}"


def compute_text_metrics(text: str) -> Tuple[int, int, int]:
    """Return (word_count, char_count, estimated_chunk_count)."""
    if not text:
        return 0, 0, 0
    words = len(text.split())
    chars = len(text)
    estimated_chunks = max(1, math.ceil(chars / 800))
    return words, chars, estimated_chunks
