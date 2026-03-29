"""Render report JSON/text to pdf, docx, csv (Python MVP)."""

import csv
import io
import json
from typing import Any


def render_export(fmt: str, payload: dict[str, Any]) -> bytes:
    text = payload.get("body") or payload.get("text") or json.dumps(payload, indent=2)
    title = payload.get("title") or "Report"

    if fmt == "pdf":
        return _pdf_bytes(title, text)
    if fmt == "docx":
        return _docx_bytes(title, text)
    if fmt == "csv":
        return _csv_bytes(payload)
    raise ValueError(f"Unknown format: {fmt}")


def _pdf_bytes(title: str, text: str) -> bytes:
    from reportlab.lib.pagesizes import letter
    from reportlab.pdfgen import canvas

    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=letter)
    width, height = letter
    y = height - 72
    c.setFont("Helvetica-Bold", 14)
    c.drawString(72, y, title[:120])
    y -= 24
    c.setFont("Helvetica", 11)
    for line in text.split("\n"):
        for chunk in _wrap_line(line, 90):
            if y < 72:
                c.showPage()
                y = height - 72
                c.setFont("Helvetica", 11)
            c.drawString(72, y, chunk)
            y -= 14
    c.save()
    return buf.getvalue()


def _wrap_line(line: str, max_len: int) -> list[str]:
    if len(line) <= max_len:
        return [line]
    return [line[i : i + max_len] for i in range(0, len(line), max_len)]


def _docx_bytes(title: str, text: str) -> bytes:
    import docx

    d = docx.Document()
    d.add_heading(title, 0)
    for para in text.split("\n"):
        d.add_paragraph(para)
    buf = io.BytesIO()
    d.save(buf)
    return buf.getvalue()


def _csv_bytes(payload: dict[str, Any]) -> bytes:
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["field", "value"])
    for k, v in payload.items():
        w.writerow([k, v])
    return buf.getvalue().encode("utf-8")
