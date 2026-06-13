import aiosqlite
import os
from config import settings

_db: aiosqlite.Connection | None = None

async def get_db() -> aiosqlite.Connection:
    global _db
    if _db is None:
        raise RuntimeError("Database not initialized. Call init_db() first.")
    return _db

async def init_db():
    global _db
    os.makedirs(os.path.dirname(settings.sqlite_path), exist_ok=True)
    _db = await aiosqlite.connect(settings.sqlite_path)
    _db.row_factory = aiosqlite.Row
    await _create_tables(_db)
    print(f"[DB] SQLite ready at {settings.sqlite_path}")

async def close_db():
    global _db
    if _db:
        await _db.close()
        _db = None

async def _create_tables(db: aiosqlite.Connection):
    await db.executescript("""
        CREATE TABLE IF NOT EXISTS patients (
            id          TEXT PRIMARY KEY,
            name        TEXT,
            age         INTEGER,
            gender      TEXT,
            village     TEXT,
            asha_id     TEXT,
            phone       TEXT,
            language    TEXT DEFAULT 'hi',
            created_at  TEXT DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS cases (
            id              TEXT PRIMARY KEY,
            patient_id      TEXT NOT NULL,
            module          TEXT NOT NULL,
            status          TEXT DEFAULT 'open',
            emergency_level TEXT DEFAULT 'LOW',
            transcript      TEXT,
            vitals_json     TEXT,
            symptoms_json   TEXT,
            flags_json      TEXT,
            llm_summary     TEXT,
            referral_needed INTEGER DEFAULT 0,
            referral_slip   TEXT,
            first_aid_given TEXT,
            synced          INTEGER DEFAULT 0,
            sync_attempts   INTEGER DEFAULT 0,
            created_at      TEXT DEFAULT (datetime('now')),
            updated_at      TEXT DEFAULT (datetime('now')),
            FOREIGN KEY (patient_id) REFERENCES patients(id)
        );

        CREATE TABLE IF NOT EXISTS heatmap_events (
            id          TEXT PRIMARY KEY,
            case_id     TEXT NOT NULL,
            module      TEXT NOT NULL,
            village     TEXT,
            lat         REAL,
            lng         REAL,
            event_date  TEXT DEFAULT (date('now')),
            synced      INTEGER DEFAULT 0,
            FOREIGN KEY (case_id) REFERENCES cases(id)
        );

        CREATE TABLE IF NOT EXISTS sync_log (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            case_id     TEXT NOT NULL,
            method      TEXT,
            payload     TEXT,
            status      TEXT,
            attempted_at TEXT DEFAULT (datetime('now'))
        );
    """)
    await db.commit()
