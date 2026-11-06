import csv
import io
import os
import shutil
from pathlib import Path, PurePath
from typing import Annotated

import pytesseract
from docx import Document as WordDocument
from fastapi import APIRouter, File, HTTPException, UploadFile, status
from openpyxl import load_workbook
from PIL import Image, UnidentifiedImageError
from pptx import Presentation
from pypdf import PdfReader
from sqlalchemy import LargeBinary, cast, func, select

from app.core.config import settings
from app.core.dependencies import CurrentUser, Database
from app.db.models import Document, DocumentChunk
from app.knowledge.service import add_document, chunk_text, search_documents
from app.schemas import DocumentRead, DocumentSearchInput, DocumentSearchResult

router = APIRouter(prefix="/documents", tags=["knowledge base"])
IMAGE_SUFFIXES = {".png", ".jpg", ".jpeg", ".webp", ".tif", ".tiff", ".bmp"}
ALLOWED_SUFFIXES = {".txt", ".md", ".csv", ".pdf", ".docx", ".xlsx", ".pptx", *IMAGE_SUFFIXES}


def configure_tesseract() -> None:
    """Find a standard Windows Tesseract install even when it is not on PATH."""
    configured_command = pytesseract.pytesseract.tesseract_cmd
    if shutil.which(configured_command):
        return

    candidates = [
        Path(os.environ.get("ProgramFiles", r"C:\Program Files")) / "Tesseract-OCR" / "tesseract.exe",
        Path(os.environ.get("ProgramFiles(x86)", r"C:\Program Files (x86)")) / "Tesseract-OCR" / "tesseract.exe",
        Path(os.environ.get("LOCALAPPDATA", "")) / "Programs" / "Tesseract-OCR" / "tesseract.exe",
    ]
    for candidate in candidates:
        if candidate.is_file():
            pytesseract.pytesseract.tesseract_cmd = str(candidate)
            return


def extract_text(filename: str, raw: bytes) -> str:
    suffix = PurePath(filename).suffix.lower()
    if suffix in {".txt", ".md", ".csv"}:
        text = raw.decode("utf-8-sig")
        if suffix == ".csv":
            text = "\n".join(" | ".join(row) for row in csv.reader(io.StringIO(text)))
        return text
    if suffix == ".pdf":
        return "\n".join(page.extract_text() or "" for page in PdfReader(io.BytesIO(raw)).pages)
    if suffix == ".docx":
        doc = WordDocument(io.BytesIO(raw))
        return "\n".join([p.text for p in doc.paragraphs] + [" | ".join(c.text for c in row.cells) for table in doc.tables for row in table.rows])
    if suffix == ".xlsx":
        workbook = load_workbook(io.BytesIO(raw), read_only=True, data_only=True)
        try:
            return "\n".join(" | ".join(str(value) if value is not None else "" for value in row) for sheet in workbook.worksheets for row in sheet.iter_rows(values_only=True))
        finally:
            workbook.close()
    if suffix == ".pptx":
        presentation = Presentation(io.BytesIO(raw))
        return "\n".join(shape.text for slide in presentation.slides for shape in slide.shapes if getattr(shape, "has_text_frame", False))
    if suffix in IMAGE_SUFFIXES:
        try:
            with Image.open(io.BytesIO(raw)) as image:
                image.verify()
            with Image.open(io.BytesIO(raw)) as image:
                if image.width * image.height > 40_000_000:
                    raise ValueError("Image dimensions exceed the OCR limit")
                configure_tesseract()
                return pytesseract.image_to_string(image, timeout=30).strip()
        except pytesseract.TesseractNotFoundError as exc:
            raise HTTPException(status_code=503, detail="Image OCR is unavailable. Install Tesseract OCR on the API host and restart the API.") from exc
        except pytesseract.TesseractError as exc:
            raise ValueError("Image text extraction failed") from exc
        except UnidentifiedImageError as exc:
            raise ValueError("Invalid image file") from exc
    raise HTTPException(status_code=415, detail="Unsupported file type")


def owned_document(db, user_id: str, document_id: str) -> Document:
    document = db.scalar(select(Document).where(Document.id == document_id, Document.user_id == user_id))
    if document is None:
        raise HTTPException(status_code=404, detail="Document not found")
    return document


@router.get("", response_model=list[DocumentRead])
def list_documents(user: CurrentUser, db: Database) -> list[Document]:
    return list(db.scalars(select(Document).where(Document.user_id == user.id).order_by(Document.created_at.desc())).all())


@router.post("", response_model=DocumentRead, status_code=status.HTTP_201_CREATED)
async def upload_document(user: CurrentUser, db: Database, file: Annotated[UploadFile, File()]) -> Document:
    original_name = (file.filename or "").replace("\\", "/").split("/")[-1].strip()
    suffix = "." + original_name.rsplit(".", 1)[-1].lower() if "." in original_name else ""
    if not original_name or "\x00" in original_name or suffix not in ALLOWED_SUFFIXES:
        raise HTTPException(status_code=415, detail="Supported formats: TXT, Markdown, CSV, PDF, DOCX, XLSX, PPTX, PNG, JPG, WEBP, TIFF, BMP")
    raw = await file.read(settings.max_upload_bytes + 1)
    if len(raw) > settings.max_upload_bytes:
        raise HTTPException(status_code=413, detail=f"File exceeds the {settings.max_upload_bytes}-byte upload limit")
    try:
        content = extract_text(original_name, raw)
    except (UnicodeDecodeError, ValueError, OSError) as exc:
        raise HTTPException(status_code=415, detail="File is invalid, password-protected, or cannot be read") from exc
    if not content.strip():
        raise HTTPException(status_code=422, detail="File is empty")
    if "\x00" in content:
        raise HTTPException(status_code=415, detail="Text files cannot contain NUL characters")
    document_count, stored_bytes = db.execute(
        select(
            func.count(Document.id),
            func.coalesce(func.sum(func.length(cast(Document.content, LargeBinary))), 0),
        ).where(Document.user_id == user.id)
    ).one()
    if document_count >= settings.max_document_count:
        raise HTTPException(status_code=429, detail="Document storage limit reached. Delete an older document first.")
    if stored_bytes + len(raw) > settings.max_document_storage_bytes:
        raise HTTPException(status_code=429, detail="Account document storage limit reached. Delete an older document first.")
    return add_document(db, user.id, original_name[:255], content)


@router.post("/search", response_model=list[DocumentSearchResult])
def search(payload: DocumentSearchInput, user: CurrentUser, db: Database) -> list[dict]:
    return search_documents(db, user.id, payload.query, payload.limit)


@router.post("/{document_id}/reindex", response_model=DocumentRead)
def reindex_document(document_id: str, user: CurrentUser, db: Database) -> Document:
    document = owned_document(db, user.id, document_id)
    db.query(DocumentChunk).filter(DocumentChunk.document_id == document.id).delete(synchronize_session=False)
    for index, content in enumerate(chunk_text(document.content)):
        db.add(DocumentChunk(document_id=document.id, chunk_index=index, content=content))
    db.commit()
    db.refresh(document)
    return document


@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_document(document_id: str, user: CurrentUser, db: Database) -> None:
    db.delete(owned_document(db, user.id, document_id))
    db.commit()

