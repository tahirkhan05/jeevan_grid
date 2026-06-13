"""
Location capture endpoints:
- GET  /loc/{case_id}        → serves the GPS capture HTML page (smartphone)
- POST /loc/{case_id}        → receives GPS coordinates from the page
- POST /loc/{case_id}/tower  → receives cell tower data (future: carrier integration)
"""

from fastapi import APIRouter, Request
from fastapi.responses import HTMLResponse
from database import get_db
from bson import ObjectId
from datetime import datetime

router = APIRouter(prefix="/loc", tags=["location"])

# Lightweight HTML page — works on any basic Android browser
# No frameworks, no dependencies, just native HTML5 Geolocation API
LOCATION_PAGE = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Jeevan Health - Share Location</title>
<style>
  body {{ font-family: sans-serif; text-align: center; padding: 30px; background: #f0faf0; }}
  h2 {{ color: #2e7d32; }}
  p {{ color: #555; font-size: 16px; }}
  .status {{ font-size: 18px; font-weight: bold; margin-top: 20px; }}
  .ok {{ color: #2e7d32; }}
  .err {{ color: #c62828; }}
</style>
</head>
<body>
  <h2>🏥 Jeevan Health</h2>
  <p>Sharing your location so we can send help faster.</p>
  <p class="status" id="status">Getting your location...</p>
  <script>
    var caseId = "{case_id}";
    if (navigator.geolocation) {{
      navigator.geolocation.getCurrentPosition(
        function(pos) {{
          var lat = pos.coords.latitude;
          var lng = pos.coords.longitude;
          var acc = pos.coords.accuracy;
          document.getElementById("status").innerText = "Location found! Sending...";
          fetch("/loc/" + caseId, {{
            method: "POST",
            headers: {{"Content-Type": "application/json"}},
            body: JSON.stringify({{lat: lat, lng: lng, accuracy: acc, source: "gps"}})
          }}).then(function() {{
            document.getElementById("status").className = "status ok";
            document.getElementById("status").innerText = "✓ Location sent. Help is on the way!";
          }}).catch(function() {{
            document.getElementById("status").className = "status err";
            document.getElementById("status").innerText = "Sent. You may close this page.";
          }});
        }},
        function(err) {{
          document.getElementById("status").className = "status err";
          document.getElementById("status").innerText = "Could not get location. Our team will use your village address.";
        }},
        {{enableHighAccuracy: true, timeout: 10000}}
      );
    }} else {{
      document.getElementById("status").innerText = "Location not supported on this device.";
    }}
  </script>
</body>
</html>"""


@router.get("/{case_id}", response_class=HTMLResponse)
async def location_page(case_id: str):
    """Serves the GPS capture page to the caller's smartphone."""
    return HTMLResponse(content=LOCATION_PAGE.format(case_id=case_id))


@router.post("/{case_id}")
async def receive_gps(case_id: str, request: Request):
    """Receives precise GPS coordinates from the browser page."""
    try:
        body = await request.json()
        lat = float(body["lat"])
        lng = float(body["lng"])
        accuracy = float(body.get("accuracy", 0))
        source = body.get("source", "gps")
    except Exception:
        return {"ok": False, "error": "Invalid payload"}

    db = get_db()
    try:
        await db.cases.update_one(
            {"_id": ObjectId(case_id)},
            {"$set": {
                "patient_lat": lat,
                "patient_lng": lng,
                "location_source": source,
                "location_accuracy_meters": accuracy,
                "location_updated_at": datetime.utcnow(),
                "updated_at": datetime.utcnow(),
            }}
        )
        print(f"[Location] GPS update for case {case_id}: {lat}, {lng} (±{accuracy}m)")
    except Exception as e:
        print(f"[Location] DB update error: {e}")
        return {"ok": False}

    return {"ok": True}
