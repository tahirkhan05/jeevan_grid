"""
Reminder helpers — generate standard care reminders from clinical context.
"""

from datetime import datetime, timedelta
from db import add_reminder

def anc_reminders(patient_id: int, weeks_gestation: int):
    """Standard ANC visit schedule reminders."""
    today = datetime.today()
    schedule = []

    if weeks_gestation < 16:
        schedule = [16, 24, 32, 36]
    elif weeks_gestation < 24:
        schedule = [24, 32, 36]
    elif weeks_gestation < 32:
        schedule = [32, 36]
    elif weeks_gestation < 36:
        schedule = [36]

    for target_week in schedule:
        weeks_away = target_week - weeks_gestation
        due = today + timedelta(weeks=weeks_away)
        msg = f"ANC visit due — {target_week} weeks gestation"
        add_reminder(patient_id, msg, due.strftime("%Y-%m-%d"))

    print(f"  ✓ ANC reminders set for weeks: {schedule}")


def postnatal_reminders(patient_id: int, delivery_date: str):
    """WHO postnatal visit schedule: 3d, 7d, 42d."""
    base = datetime.strptime(delivery_date, "%Y-%m-%d")
    schedule = [
        (3,  "Postnatal visit — Day 3 (baby + mother check)"),
        (7,  "Postnatal visit — Day 7"),
        (42, "6-week postnatal check (family planning, immunization review)"),
    ]
    for days, msg in schedule:
        due = base + timedelta(days=days)
        add_reminder(patient_id, msg, due.strftime("%Y-%m-%d"))
    print("  ✓ Postnatal reminders set: day 3, 7, 42")


def medication_reminder(patient_id: int, drug: str, days: int, start_date: str = None):
    base = datetime.strptime(start_date, "%Y-%m-%d") if start_date else datetime.today()
    end = base + timedelta(days=days)
    msg = f"Complete {drug} course by {end.strftime('%Y-%m-%d')}"
    add_reminder(patient_id, msg, end.strftime("%Y-%m-%d"))
    print(f"  ✓ Reminder set: {msg}")


def followup_reminder(patient_id: int, reason: str, days: int):
    due = (datetime.today() + timedelta(days=days)).strftime("%Y-%m-%d")
    add_reminder(patient_id, f"Follow-up: {reason}", due)
    print(f"  ✓ Follow-up reminder set in {days} days: {reason}")
