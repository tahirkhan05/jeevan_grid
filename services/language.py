# Language detection based on script/keywords in transcript
# ElevenLabs handles real-time language switching; this is used
# for tagging the case record and area-based defaults.

LANGUAGE_PATTERNS = {
    "te": ["నమస్కారం", "ఆరోగ్యం", "జ్వరం", "నొప్పి", "వేదన"],   # Telugu
    "hi": ["नमस्ते", "बुखार", "दर्द", "बीमार", "स्वास्थ्य"],     # Hindi
    "ta": ["வணக்கம்", "காய்ச்சல்", "வலி", "உடல்நலம்"],           # Tamil
    "kn": ["ನಮಸ್ಕಾರ", "ಜ್ವರ", "ನೋವು", "ಆರೋಗ್ಯ"],                # Kannada
    "mr": ["नमस्कार", "ताप", "दुखणे", "आरोग्य"],                  # Marathi
    "bn": ["নমস্কার", "জ্বর", "ব্যথা", "স্বাস্থ্য"],              # Bengali
}

# Area/state to default language mapping for rural callers
AREA_LANGUAGE_MAP = {
    # Andhra Pradesh / Telangana
    "warangal": "te", "karimnagar": "te", "khammam": "te",
    "nizamabad": "te", "nalgonda": "te", "adilabad": "te",
    "vijayawada": "te", "guntur": "te", "tirupati": "te",
    # Maharashtra
    "nashik": "mr", "pune": "mr", "aurangabad": "mr", "nagpur": "mr",
    # Tamil Nadu
    "madurai": "ta", "coimbatore": "ta", "salem": "ta", "trichy": "ta",
    # Karnataka
    "mysuru": "kn", "hubli": "kn", "belgaum": "kn", "mangalore": "kn",
    # Uttar Pradesh / Bihar / MP
    "lucknow": "hi", "kanpur": "hi", "varanasi": "hi", "patna": "hi",
    # West Bengal
    "kolkata": "bn", "howrah": "bn", "durgapur": "bn",
}

def detect_language_from_transcript(transcript: str) -> str:
    """Detect language by scanning for script-specific keywords."""
    if not transcript:
        return "en"
    for lang_code, keywords in LANGUAGE_PATTERNS.items():
        for kw in keywords:
            if kw in transcript:
                return lang_code
    return "en"

def get_language_from_area(village: str) -> str:
    """Return likely language based on village/district name."""
    if not village:
        return "en"
    return AREA_LANGUAGE_MAP.get(village.lower().strip(), "en")

def resolve_language(transcript: str, village: str) -> str:
    """Transcript-based detection first, area fallback second."""
    lang = detect_language_from_transcript(transcript)
    if lang == "en" and village:
        lang = get_language_from_area(village)
    return lang

LANGUAGE_NAMES = {
    "te": "Telugu", "hi": "Hindi", "ta": "Tamil",
    "kn": "Kannada", "mr": "Marathi", "bn": "Bengali", "en": "English"
}
