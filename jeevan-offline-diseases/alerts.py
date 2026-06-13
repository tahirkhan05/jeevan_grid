"""
Danger alert renderer — prints color-coded alerts to terminal.
Works without any external library (pure ANSI codes).
"""

ANSI = {
    "RED":    "\033[91m",
    "YELLOW": "\033[93m",
    "GREEN":  "\033[92m",
    "CYAN":   "\033[96m",
    "BOLD":   "\033[1m",
    "RESET":  "\033[0m",
}

RISK_COLOR = {
    "DANGER":   ANSI["RED"] + ANSI["BOLD"],
    "HIGH":     ANSI["RED"],
    "MODERATE": ANSI["YELLOW"],
    "LOW":      ANSI["GREEN"],
}

RISK_ICON = {
    "DANGER":   "🚨 DANGER",
    "HIGH":     "⚠️  HIGH RISK",
    "MODERATE": "⚡ MODERATE",
    "LOW":      "✅ LOW RISK",
}

def print_result(result: dict, patient_name: str = "", module: str = ""):
    risk = result.get("risk", "LOW")
    flags = result.get("flags", [])
    advice = result.get("advice", [])
    referral = result.get("referral", False)

    color = RISK_COLOR.get(risk, "")
    reset = ANSI["RESET"]
    sep = "─" * 50

    print(f"\n{color}{sep}{reset}")
    if patient_name:
        print(f"{ANSI['BOLD']}Patient: {patient_name}{reset}  |  {ANSI['CYAN']}{module}{reset}")
    print(f"{color}{RISK_ICON[risk]}{reset}")
    print(sep)

    if flags:
        print(f"\n{ANSI['BOLD']}Findings:{reset}")
        for f in flags:
            bullet_color = RISK_COLOR.get(risk, "")
            print(f"  {bullet_color}• {f}{reset}")

    if advice:
        print(f"\n{ANSI['BOLD']}Recommendations:{reset}")
        for a in advice:
            print(f"  → {a}")

    if referral:
        print(f"\n{RISK_COLOR['DANGER']}  *** REFER TO HEALTH FACILITY ***{reset}")

    print(f"{color}{sep}{reset}\n")


def danger_banner(message: str):
    """Full-screen style danger alert."""
    print(f"\n{RISK_COLOR['DANGER']}")
    print("=" * 55)
    print(f"  🚨  {message}")
    print("=" * 55)
    print(f"{ANSI['RESET']}\n")


def reminder_banner(reminders: list):
    if not reminders:
        return
    print(f"\n{ANSI['CYAN']}{ANSI['BOLD']}📅  PENDING REMINDERS{ANSI['RESET']}")
    for rid, msg, due in reminders:
        print(f"  [{rid}] {due} — {msg}")
    print()
