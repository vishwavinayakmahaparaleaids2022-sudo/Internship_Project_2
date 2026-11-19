from pydantic import BaseModel, Field


class DatabaseStatus(BaseModel):
    connected: bool = Field(..., description="Whether database connection is alive")
    type: str = Field(..., description="Underlying database engine (e.g. SQLite)")
    file_path: str = Field(..., description="Database file path")


class HealthResponse(BaseModel):
    status: str = Field(..., json_schema_extra={"example": "healthy"})
    app: str = Field(..., json_schema_extra={"example": "Sports Retail Analytics API"})
    version: str = Field(..., json_schema_extra={"example": "1.0.0"})
    database: DatabaseStatus
