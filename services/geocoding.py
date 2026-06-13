import httpx
from config import settings

# Known village → coordinates fallback map for common rural areas
# Used when Google Maps geocoding fails or API key is not set
VILLAGE_FALLBACK = {
    "warangal": (17.9784, 79.5941),
    "nizamabad": (18.6726, 78.0941),
    "karimnagar": (18.4386, 79.1288),
    "khammam": (17.2473, 80.1514),
    "nalgonda": (17.0575, 79.2671),
    "mahbubnagar": (16.7356, 77.9855),
    "adilabad": (19.6641, 78.5320),
    "medak": (18.0449, 78.2625),
    "default": (17.3850, 78.4867),  # Hyderabad as fallback
}

async def geocode_village(village_name: str) -> tuple[float, float]:
    """Convert a village name to lat/lng coordinates."""
    if not settings.google_maps_api_key or not village_name:
        name = village_name.lower().strip() if village_name else ""
        return VILLAGE_FALLBACK.get(name, VILLAGE_FALLBACK["default"])

    query = f"{village_name}, India"
    url = "https://maps.googleapis.com/maps/api/geocode/json"
    params = {"address": query, "key": settings.google_maps_api_key}

    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            response = await client.get(url, params=params)
            data = response.json()
            if data["status"] == "OK":
                loc = data["results"][0]["geometry"]["location"]
                return loc["lat"], loc["lng"]
    except Exception as e:
        print(f"Geocoding error: {e}")

    name = village_name.lower().strip()
    return VILLAGE_FALLBACK.get(name, VILLAGE_FALLBACK["default"])


async def get_distance_and_time(origin: tuple, destination: tuple) -> tuple[float, int]:
    """Returns (distance_km, travel_time_minutes) between two lat/lng points."""
    if not settings.google_maps_api_key:
        # Haversine approximation as fallback
        import math
        lat1, lng1 = origin
        lat2, lng2 = destination
        R = 6371
        dlat = math.radians(lat2 - lat1)
        dlng = math.radians(lng2 - lng1)
        a = math.sin(dlat/2)**2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlng/2)**2
        dist = R * 2 * math.asin(math.sqrt(a))
        return round(dist, 1), int(dist * 3)  # rough: 20km/h rural speed

    url = "https://maps.googleapis.com/maps/api/distancematrix/json"
    params = {
        "origins": f"{origin[0]},{origin[1]}",
        "destinations": f"{destination[0]},{destination[1]}",
        "key": settings.google_maps_api_key,
        "mode": "driving"
    }

    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            response = await client.get(url, params=params)
            data = response.json()
            element = data["rows"][0]["elements"][0]
            if element["status"] == "OK":
                dist_km = element["distance"]["value"] / 1000
                time_min = element["duration"]["value"] // 60
                return round(dist_km, 1), time_min
    except Exception as e:
        print(f"Distance Matrix error: {e}")

    import math
    lat1, lng1 = origin
    lat2, lng2 = destination
    R = 6371
    dlat = math.radians(lat2 - lat1)
    dlng = math.radians(lng2 - lng1)
    a = math.sin(dlat/2)**2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlng/2)**2
    dist = R * 2 * math.asin(math.sqrt(a))
    return round(dist, 1), int(dist * 3)
