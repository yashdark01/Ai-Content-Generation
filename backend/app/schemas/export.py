from pydantic import BaseModel, Field


class ExportRequest(BaseModel):
    report_id: str = Field(min_length=1)
    format: str = Field(pattern="^(pdf|docx|csv)$")


class ExportResponse(BaseModel):
    job_id: str


class JobStatusResponse(BaseModel):
    status: str
    output_key: str | None = None
    download_url: str | None = None
    error: str | None = None
