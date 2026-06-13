import sqlite3
import os
from datetime import datetime

DB_PATH = os.path.join(os.path.dirname(__file__), "data", "health.db")

def get_conn():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    return sqlite3.connect(DB_PATH)

def init_db():
    conn = get_conn()
    c = conn.cursor()

    c.execute("""
        CREATE TABLE IF NOT EXISTS patients (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            age INTEGER,
            sex TEXT,
            weight_kg REAL,
            height_cm REAL,
            village TEXT,
            phone TEXT,
            created_at TEXT DEFAULT (datetime('now'))
        )
    """)

    c.execute("""
        CREATE TABLE IF NOT EXISTS visits (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            patient_id INTEGER,
            module TEXT,
            inputs TEXT,
            result TEXT,
            risk_level TEXT,
            referral INTEGER DEFAULT 0,
            created_at TEXT DEFAULT (datetime('now')),
            synced INTEGER DEFAULT 0,
            lat REAL,
            lon REAL,
            FOREIGN KEY(patient_id) REFERENCES patients(id)
        )
    """)

    c.execute("""
        CREATE TABLE IF NOT EXISTS reminders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            patient_id INTEGER,
            message TEXT,
            due_date TEXT,
            done INTEGER DEFAULT 0,
            FOREIGN KEY(patient_id) REFERENCES patients(id)
        )
    """)

    c.execute("""
        CREATE TABLE IF NOT EXISTS outbreak_log (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            disease TEXT,
            village TEXT,
            lat REAL,
            lon REAL,
            case_count INTEGER DEFAULT 1,
            logged_at TEXT DEFAULT (datetime('now'))
        )
    """)

    conn.commit()
    conn.close()

def register_patient(name, age, sex, weight_kg, height_cm, village, phone):
    conn = get_conn()
    c = conn.cursor()
    c.execute("""
        INSERT INTO patients (name, age, sex, weight_kg, height_cm, village, phone)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    """, (name, age, sex, weight_kg, height_cm, village, phone))
    conn.commit()
    pid = c.lastrowid
    conn.close()
    return pid

def get_patient(pid):
    conn = get_conn()
    c = conn.cursor()
    c.execute("SELECT * FROM patients WHERE id=?", (pid,))
    row = c.fetchone()
    conn.close()
    return row

def search_patients(query):
    conn = get_conn()
    c = conn.cursor()
    c.execute("SELECT id, name, age, sex, village FROM patients WHERE name LIKE ? OR village LIKE ?",
              (f"%{query}%", f"%{query}%"))
    rows = c.fetchall()
    conn.close()
    return rows

def save_visit(patient_id, module, inputs, result, risk_level, referral=0, lat=None, lon=None):
    conn = get_conn()
    c = conn.cursor()
    c.execute("""
        INSERT INTO visits (patient_id, module, inputs, result, risk_level, referral, lat, lon)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    """, (patient_id, module, str(inputs), result, risk_level, int(referral), lat, lon))
    conn.commit()
    conn.close()

def get_patient_history(patient_id, limit=10):
    conn = get_conn()
    c = conn.cursor()
    c.execute("""
        SELECT module, result, risk_level, referral, created_at
        FROM visits WHERE patient_id=? ORDER BY created_at DESC LIMIT ?
    """, (patient_id, limit))
    rows = c.fetchall()
    conn.close()
    return rows

def add_reminder(patient_id, message, due_date):
    conn = get_conn()
    c = conn.cursor()
    c.execute("INSERT INTO reminders (patient_id, message, due_date) VALUES (?, ?, ?)",
              (patient_id, message, due_date))
    conn.commit()
    conn.close()

def get_pending_reminders(patient_id):
    conn = get_conn()
    c = conn.cursor()
    today = datetime.now().strftime("%Y-%m-%d")
    c.execute("""
        SELECT id, message, due_date FROM reminders
        WHERE patient_id=? AND done=0 AND due_date <= ?
        ORDER BY due_date ASC
    """, (patient_id, today))
    rows = c.fetchall()
    conn.close()
    return rows

def mark_reminder_done(reminder_id):
    conn = get_conn()
    c = conn.cursor()
    c.execute("UPDATE reminders SET done=1 WHERE id=?", (reminder_id,))
    conn.commit()
    conn.close()

def log_outbreak(disease, village, lat=None, lon=None):
    conn = get_conn()
    c = conn.cursor()
    # increment if same disease+village within 7 days
    c.execute("""
        SELECT id, case_count FROM outbreak_log
        WHERE disease=? AND village=? AND logged_at >= datetime('now', '-7 days')
    """, (disease, village))
    row = c.fetchone()
    if row:
        c.execute("UPDATE outbreak_log SET case_count=case_count+1 WHERE id=?", (row[0],))
    else:
        c.execute("INSERT INTO outbreak_log (disease, village, lat, lon) VALUES (?, ?, ?, ?)",
                  (disease, village, lat, lon))
    conn.commit()
    conn.close()

def get_outbreak_map():
    conn = get_conn()
    c = conn.cursor()
    c.execute("""
        SELECT disease, village, case_count, lat, lon, logged_at
        FROM outbreak_log ORDER BY case_count DESC
    """)
    rows = c.fetchall()
    conn.close()
    return rows
