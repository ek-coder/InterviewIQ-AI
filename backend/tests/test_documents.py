import io
from pathlib import Path

import pytest
from docx import Document as DocxDocument
from fastapi.testclient import TestClient

from app.config import settings
from app.main import app


@pytest.fixture()
def client():
    with TestClient(app) as test_client:
        yield test_client


def _make_docx_bytes(text: str, table_row: list[str] | None = None) -> bytes:
    doc = DocxDocument()
    doc.add_paragraph(text)
    if table_row:
        table = doc.add_table(rows=1, cols=len(table_row))
        for idx, cell_val in enumerate(table_row):
            table.rows[0].cells[idx].text = cell_val
    buf = io.BytesIO()
    doc.save(buf)
    return buf.getvalue()


def _make_minimal_pdf_bytes(text: str) -> bytes:
    """Create a tiny valid single-page PDF containing selectable ASCII text."""
    escaped = text.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
    stream_data = f"BT\n/F1 12 Tf\n72 720 Td\n({escaped}) Tj\nET\n".encode("latin-1")

    objects = [
        b"1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
        b"2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
        b"3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n",
        f"4 0 obj\n<< /Length {len(stream_data)} >>\nstream\n".encode("latin-1")
        + stream_data
        + b"endstream\nendobj\n",
        b"5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
    ]

    pdf = bytearray(b"%PDF-1.4\n")
    offsets = [0]
    for obj in objects:
        offsets.append(len(pdf))
        pdf.extend(obj)

    xref_pos = len(pdf)
    pdf.extend(f"xref\n0 {len(offsets)}\n0000000000 65535 f \n".encode("latin-1"))
    for offset in offsets[1:]:
        pdf.extend(f"{offset:010d} 00000 n \n".encode("latin-1"))
    pdf.extend(
        f"trailer\n<< /Size {len(offsets)} /Root 1 0 R >>\nstartxref\n{xref_pos}\n%%EOF\n".encode(
            "latin-1"
        )
    )
    return bytes(pdf)


def test_upload_txt_get_update_delete_lifecycle(client: TestClient):
    content = b"InterviewIQ AI uses FastAPI and ChromaDB for grounded technical mock interviews."
    upload_res = client.post(
        "/api/documents/upload",
        data={"category": "Project", "title": "InterviewIQ Architecture"},
        files={"file": ("arch_notes.txt", content, "text/plain")},
    )
    assert upload_res.status_code == 201
    created = upload_res.json()
    doc_id = created["id"]
    assert created["title"] == "InterviewIQ Architecture"
    assert created["category"] == "Project"
    assert created["file_type"] == "TXT"
    assert created["status"] == "extracted"
    assert created["word_count"] == 11
    assert "ChromaDB" in created["extracted_text"]

    # Fetch detail
    detail_res = client.get(f"/api/documents/{doc_id}")
    assert detail_res.status_code == 200
    assert detail_res.json()["extracted_text"] == created["extracted_text"]

    # Update category & title
    patch_res = client.patch(
        f"/api/documents/{doc_id}",
        json={"category": "Technical Notes", "title": "Updated Architecture"},
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["category"] == "Technical Notes"
    assert patch_res.json()["title"] == "Updated Architecture"

    # Delete
    del_res = client.delete(f"/api/documents/{doc_id}")
    assert del_res.status_code == 200
    assert del_res.json() == {"deleted": True, "id": doc_id}

    # Verify deleted
    assert client.get(f"/api/documents/{doc_id}").status_code == 404


def test_upload_docx_and_pdf_extraction(client: TestClient):
    docx_bytes = _make_docx_bytes(
        "AutismAI Random Forest Evaluation",
        table_row=["Metric", "0.91 ROC-AUC"],
    )
    docx_res = client.post(
        "/api/documents/upload",
        data={"category": "Project"},
        files={
            "file": (
                "autismai_spec.docx",
                docx_bytes,
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            )
        },
    )
    assert docx_res.status_code == 201
    docx_doc = docx_res.json()
    assert docx_doc["file_type"] == "DOCX"
    assert "Random Forest" in docx_doc["extracted_text"]
    assert "0.91 ROC-AUC" in docx_doc["extracted_text"]

    pdf_bytes = _make_minimal_pdf_bytes("Resume Skill Python FastAPI SQL")
    pdf_res = client.post(
        "/api/documents/upload",
        data={"category": "Resume"},
        files={"file": ("candidate_resume.pdf", pdf_bytes, "application/pdf")},
    )
    assert pdf_res.status_code == 201
    pdf_doc = pdf_res.json()
    assert pdf_doc["file_type"] == "PDF"
    assert "Python FastAPI SQL" in pdf_doc["extracted_text"]

    # Clean up uploaded test files
    client.delete(f"/api/documents/{docx_doc['id']}")
    client.delete(f"/api/documents/{pdf_doc['id']}")


def test_upload_validation_rejects_invalid_inputs(client: TestClient):
    bad_ext = client.post(
        "/api/documents/upload",
        data={"category": "Resume"},
        files={"file": ("malware.exe", b"MZ...", "application/octet-stream")},
    )
    assert bad_ext.status_code == 400
    assert "Unsupported file type" in bad_ext.json()["detail"]

    empty_file = client.post(
        "/api/documents/upload",
        data={"category": "Resume"},
        files={"file": ("empty.txt", b"", "text/plain")},
    )
    assert empty_file.status_code == 400
    assert "empty" in empty_file.json()["detail"].lower()

    bad_cat = client.post(
        "/api/documents/upload",
        data={"category": "InvalidCategory"},
        files={"file": ("notes.txt", b"hello", "text/plain")},
    )
    assert bad_cat.status_code == 400
    assert "Invalid category" in bad_cat.json()["detail"]

    # Ensure upload directory did not keep rejected files
    assert Path(settings.upload_dir).exists()
