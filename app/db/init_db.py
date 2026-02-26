from app.core.config import get_settings
from app.db.utils import ensure_sqlite_directory


def init_db() -> None:
    settings = get_settings()
    ensure_sqlite_directory(settings.database_url)
