from pydantic import BaseModel, Field


class GenerateBody(BaseModel):
    prompt: str = Field(min_length=1)
    model: str = Field(min_length=1)
    thread_id: str = Field(min_length=1)
