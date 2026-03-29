from pydantic import BaseModel, Field

from app.db.models import Report


class ReportResponse(BaseModel):
    id: str
    title: str
    updated_at: str


def report_to_response(r: Report) -> ReportResponse:
    return ReportResponse(
        id=str(r.id),
        title=r.title,
        updated_at=r.updated_at.isoformat(),
    )


class ReportCreate(BaseModel):
    title: str | None = Field(default="Untitled report", max_length=512)
    body: str = ""
