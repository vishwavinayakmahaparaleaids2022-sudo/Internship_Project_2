import sys
from pathlib import Path
from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

_ROOT = Path(__file__).resolve().parent.parent.parent.parent
if str(_ROOT) not in sys.path:
    sys.path.insert(0, str(_ROOT))


class Settings(BaseSettings):
    """
    Application Settings and Environment Configuration.
    """
    APP_NAME: str = "Sports Retail Analytics API"
    APP_VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    DEBUG: bool = False

    # Filesystem Paths
    PROJECT_ROOT: Path = _ROOT
    DATA_RAW_DIR: Path = _ROOT / "data" / "raw"
    DATA_DB_DIR: Path = _ROOT / "data" / "database"
    EXCEL_FILE_PATH: Path = DATA_RAW_DIR / "Decathlon_Sports_India.xlsx"
    DB_FILE_PATH: Path = DATA_DB_DIR / "sports_retail.db"

    # Database Configuration (SQLite default)
    DATABASE_URL: str = f"sqlite:///{DB_FILE_PATH.resolve().as_posix()}"

    @model_validator(mode="after")
    def resolve_sqlite_path(self) -> "Settings":
        if self.DATABASE_URL.startswith("sqlite:///") and not self.DATABASE_URL.startswith("sqlite:///:memory:"):
            db_subpath = self.DATABASE_URL.replace("sqlite:///", "")
            path_obj = Path(db_subpath)
            is_win_abs = len(db_subpath) > 1 and db_subpath[1] == ":"
            if not path_obj.is_absolute() and not is_win_abs:
                resolved = (self.PROJECT_ROOT / path_obj).resolve()
                self.DATABASE_URL = f"sqlite:///{resolved.as_posix()}"
        return self

    model_config = SettingsConfigDict(
        env_file=(str(_ROOT / ".env"), ".env"),
        case_sensitive=True,
        extra="ignore",
    )


settings = Settings()
