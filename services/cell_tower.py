"""
Cell tower location using OpenCelliD (free, no account needed for basic use)
and fallback to village geocode.

Twilio provides network carrier info on inbound calls.
For actual cell tower IDs, you'd need them from the carrier side.
We use the caller's phone number + country to get a rough location
via the OpenCelliD database or Mozilla Location Service (MLS).

For demo: if we have the caller's phone number, we can approximate
their location using the number's registered service area (NPA/NXX for US,
or telecom circle for India).

India telecom circle → approximate coordinates mapping is used as fallback.
"""

import httpx
from config import settings

# India telecom circle codes → approximate center coordinates
# Based on TRAI circle definitions
INDIA_TELECOM_CIRCLES = {
    # Andhra Pradesh / Telangana
    "040": (17.3850, 78.4867),   # Hyderabad
    "0870": (17.9784, 79.5941),  # Warangal
    "0878": (18.4386, 79.1288),  # Karimnagar
    "0866": (16.5062, 80.6480),  # Vijayawada
    "0863": (16.3067, 80.4365),  # Guntur
    # Maharashtra
    "020": (18.5204, 73.8567),   # Pune
    "0712": (21.1458, 79.0882),  # Nagpur
    # Tamil Nadu
    "044": (13.0827, 80.2707),   # Chennai
    "0452": (9.9252, 78.1198),   # Madurai
    # Karnataka
    "080": (12.9716, 77.5946),   # Bangalore
    "0821": (12.2958, 76.6394),  # Mysuru
    # General fallback
    "default": (20.5937, 78.9629),  # India center
}

async def locate_via_cell_tower(
    mcc: str = "404",     # India MCC
    mnc: str = None,
    lac: str = None,
    cell_id: str = None,
) -> tuple[float, float] | None:
    """
    Query OpenCelliD API with cell tower data.
    Returns (lat, lng) or None if lookup fails.
    OpenCelliD free tier: https://opencellid.org (requires free API key)
    """
    opencellid_key = settings.__dict__.get("opencellid_api_key", "")

    if all([opencellid_key, mnc, lac, cell_id]):
        url = "https://opencellid.org/cell/get"
        params = {
            "key": opencellid_key,
            "mcc": mcc,
            "mnc": mnc,
            "lac": lac,
            "cellid": cell_id,
            "format": "json"
        }
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                resp = await client.get(url, params=params)
                data = resp.json()
                if "lat" in data and "lon" in data:
                    print(f"[CellTower] Located via OpenCelliD: {data['lat']}, {data['lon']}")
                    return float(data["lat"]), float(data["lon"])
        except Exception as e:
            print(f"[CellTower] OpenCelliD error: {e}")

    return None


def locate_via_phone_prefix(phone_number: str) -> tuple[float, float]:
    """
    Approximate location from Indian phone number's STD code / area prefix.
    This is a rough fallback — gives the district/city area, not exact location.
    Accuracy: ~10-50km radius.
    """
    # Remove country code
    number = phone_number.replace("+91", "").replace(" ", "").strip()

    # Try matching STD codes (longest match first)
    for length in [4, 3]:
        prefix = number[:length]
        if prefix in INDIA_TELECOM_CIRCLES:
            coords = INDIA_TELECOM_CIRCLES[prefix]
            print(f"[CellTower] Phone prefix {prefix} → {coords}")
            return coords

    return INDIA_TELECOM_CIRCLES["default"]


async def get_best_location(
    phone_number: str,
    mnc: str = None,
    lac: str = None,
    cell_id: str = None,
) -> tuple[float, float, str]:
    """
    Try cell tower lookup first, fall back to phone prefix.
    Returns (lat, lng, method_used)
    """
    # Try precise cell tower lookup
    if mnc and lac and cell_id:
        coords = await locate_via_cell_tower(mnc=mnc, lac=lac, cell_id=cell_id)
        if coords:
            return coords[0], coords[1], "cell_tower"

    # Fall back to phone prefix approximation
    if phone_number:
        lat, lng = locate_via_phone_prefix(phone_number)
        return lat, lng, "phone_prefix"

    return 20.5937, 78.9629, "default"
