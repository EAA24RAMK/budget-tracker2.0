from pathlib import Path


def ensure_sqlite_directory(database_url: str) -> None:
    if not database_url.startswith("sqlite:///"):
        return

    raw_path = database_url.removeprefix("sqlite:///")
    if raw_path in {":memory:", ""}:
        return

    db_path = Path(raw_path)
    db_path.parent.mkdir(parents=True, exist_ok=True)
