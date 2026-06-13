"""
Jeevan Offline — Terminal CLI
Voice-first self-use health screening.
Run: python cli.py
"""

import asyncio
import sys
import os

# Run from project root
sys.path.insert(0, os.path.join(os.path.dirname(__file__)))

from rich.console import Console
from rich.panel import Panel
from rich.table import Table

console = Console()

DISCLAIMER = (
    "[bold yellow]DISCLAIMER[/bold yellow]: Screening tool only. "
    "Does NOT diagnose or prescribe. Red-flag findings must be evaluated "
    "by a qualified medical professional."
)

INPUT_MODES = {
    "1": "Text (type answers)",
    "2": "Voice (speak answers via microphone)",
}


def print_banner():
    console.print(Panel.fit(
        "[bold green]JEEVAN[/bold green]  Offline Health Screening\n\n"
        + DISCLAIMER,
        border_style="green",
    ))


def select_language() -> str:
    langs = {
        "1": ("hi", "Hindi / हिंदी"),
        "2": ("te", "Telugu / తెలుగు"),
        "3": ("ta", "Tamil / தமிழ்"),
        "4": ("en", "English"),
        "5": ("mr", "Marathi / मराठी"),
        "6": ("bn", "Bengali / বাংলা"),
        "7": ("gu", "Gujarati / ગુજરાતી"),
        "8": ("kn", "Kannada / ಕನ್ನಡ"),
    }
    console.print("\n[bold]Select your language:[/bold]")
    for k, (_, name) in langs.items():
        console.print(f"  {k}. {name}")
    choice = input("Choice [4 = English]: ").strip() or "4"
    code, name = langs.get(choice, ("en", "English"))
    console.print(f"[green]Language: {name}[/green]")
    return code


def collect_patient_info() -> dict:
    console.print("\n[bold cyan]Your Details[/bold cyan]")
    name    = input("  Your name: ").strip() or "Unknown"
    age_str = input("  Your age (years): ").strip()
    age     = int(age_str) if age_str.isdigit() else 0
    gender  = input("  Gender (M/F/Other): ").strip().upper() or "M"
    village = input("  Village/Area: ").strip() or "Unknown"
    phone   = input("  Phone number (optional): ").strip() or None
    return {"name": name, "age": age, "gender": gender,
            "village": village, "phone": phone, "asha_id": None}


def ask_voice_preference() -> bool:
    """Ask if the user wants voice output (Piper TTS)."""
    console.print("\n[bold]Voice output:[/bold]")
    console.print("  1. Yes — speak questions and results aloud (Piper TTS)")
    console.print("  2. No  — text only")
    choice = input("Choice [2]: ").strip() or "2"
    return choice == "1"


def print_result_summary(case, referral_slip: str, speak_output: bool = False):
    level = case.emergency_level.value if hasattr(case.emergency_level, "value") else str(case.emergency_level)
    colour = {"CRITICAL": "red", "HIGH": "yellow", "MODERATE": "blue", "LOW": "green"}.get(level, "white")

    console.print("\n")
    console.print(Panel(
        f"[bold]Level:[/bold] [{colour}]{level}[/{colour}]\n"
        f"[bold]Visit health facility:[/bold] "
        f"{'[red]YES — GO NOW[/red]' if case.referral_needed else '[green]Not urgently needed[/green]'}\n"
        f"[bold]Concerns found:[/bold] {len(case.flags)}",
        title="[bold]Your Screening Result[/bold]",
        border_style=colour,
    ))

    if case.flags:
        console.print("\n[bold]Concerns detected:[/bold]")
        for f in case.flags:
            fd = f if isinstance(f, dict) else f.model_dump()
            icon = "[red]⚠ URGENT[/red]" if fd.get("is_red_flag") else "[yellow]•[/yellow]"
            console.print(f"  {icon} {fd.get('label','')}")

    if case.llm_summary:
        console.print(f"\n[bold]Analysis:[/bold]")
        console.print(f"  {case.llm_summary}")

    if case.first_aid_given:
        console.print("\n[bold]What to do right now:[/bold]")
        for i, step in enumerate(case.first_aid_given, 1):
            console.print(f"  {i}. {step}")

    console.print(f"\n[dim]{DISCLAIMER}[/dim]")

    show = input("\n  Show full screening summary? (y/n) [y]: ").strip().lower()
    if show != "n":
        console.print(referral_slip)

    save = input("  Save to file? (y/n) [y]: ").strip().lower()
    if save != "n":
        filename = f"screening_{case.id[:8]}.txt"
        with open(filename, "w", encoding="utf-8") as fh:
            fh.write(referral_slip)
        console.print(f"[green]Saved → {filename}[/green]")


async def new_session():
    from models.patient import Patient
    from database import get_db
    from services.session import run_screening_session
    from datetime import datetime
    import uuid

    language     = select_language()
    patient_data = collect_patient_info()
    patient_data["language"] = language
    speak_output = ask_voice_preference()

    patient = Patient(**patient_data, id=str(uuid.uuid4()))

    db = await get_db()
    await db.execute(
        "INSERT INTO patients "
        "(id, name, age, gender, village, asha_id, phone, language, created_at) "
        "VALUES (?,?,?,?,?,?,?,?,?)",
        (patient.id, patient.name, patient.age, patient.gender,
         patient.village, patient.asha_id, patient.phone, patient.language,
         datetime.utcnow().isoformat()),
    )
    await db.commit()

    case, referral_slip = await run_screening_session(
        patient=patient,
        speak_output=speak_output,
    )
    print_result_summary(case, referral_slip, speak_output)


async def view_cases():
    from database import get_db
    db = await get_db()
    async with db.execute(
        "SELECT id, module, emergency_level, referral_needed, synced, created_at "
        "FROM cases ORDER BY created_at DESC LIMIT 20"
    ) as cur:
        rows = await cur.fetchall()

    if not rows:
        console.print("[yellow]No past screenings.[/yellow]")
        return

    t = Table(show_header=True, header_style="bold cyan")
    t.add_column("ID", width=10)
    t.add_column("Module")
    t.add_column("Level")
    t.add_column("Refer?")
    t.add_column("Synced")
    t.add_column("Date")

    for r in rows:
        lv  = r["emergency_level"]
        col = {"CRITICAL":"red","HIGH":"yellow","MODERATE":"blue","LOW":"green"}.get(lv,"white")
        t.add_row(
            r["id"][:8], r["module"],
            f"[{col}]{lv}[/{col}]",
            "YES" if r["referral_needed"] else "No",
            "✓" if r["synced"] else "✗",
            r["created_at"][:10],
        )
    console.print(t)


async def sync_cases():
    from routers.sync import push_unsynced_cases
    sms = input("  SMS fallback number (+91XXXXXXXXXX, Enter to skip): ").strip() or None
    result = await push_unsynced_cases(sms_receiver=sms)
    console.print(f"[green]Synced: {result['synced']}[/green]")
    for r in result.get("results", []):
        console.print(f"  {r['case_id'][:8]} → {r['sync_method']}")


async def main():
    from database import init_db
    await init_db()
    print_banner()

    while True:
        console.print("\n[bold]MENU[/bold]")
        console.print("  1. Start screening")
        console.print("  2. View past screenings")
        console.print("  3. Sync records")
        console.print("  4. Exit")

        choice = input("\n  → ").strip()
        if choice == "1":
            await new_session()
        elif choice == "2":
            await view_cases()
        elif choice == "3":
            await sync_cases()
        elif choice == "4":
            console.print("[green]Goodbye.[/green]")
            break
        else:
            console.print("[red]Invalid choice.[/red]")


if __name__ == "__main__":
    asyncio.run(main())
