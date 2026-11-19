from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """
    Application Settings and Environment Configuration.
    """
    APP_NAME: str = "Sports Retail Analytics API"
    APP_VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    DEBUG: bool = False

    # Filesystem Paths
    PROJECT_ROOT: Path = Path(__file__).resolve().parent.parent.parent.parent
    DATA_RAW_DIR: Path = PROJECT_ROOT / "data" / "raw"
    DATA_DB_DIR: Path = PROJECT_ROOT / "data" / "database"
    EXCEL_FILE_PATH: Path = DATA_RAW_DIR / "Decathlon_Sports_India.xlsx"
    DB_FILE_PATH: Path = DATA_DB_DIR / "sports_retail.db"

    # Database Configuration (SQLite default)
    DATABASE_URL: str = f"sqlite:///{DB_FILE_PATH.as_posix()}"

    model_config = SettingsConfigDict(
        env_file=".env",
        case_sensitive=True,
        extra="ignore",
    )


settings = Settings()
