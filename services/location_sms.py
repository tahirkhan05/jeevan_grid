"""
Sends an SMS location request to the caller.
If they open the link (smartphone), GPS coordinates are captured.
If not, cell tower fallback handles it.
"""

from twilio.rest import Client
from config import settings

def send_location_sms(phone_number: str, case_id: str, base_url: str) -> bool:
    """
    Sends SMS with a location capture link.
    Returns True if sent successfully.
    """
    if not all([settings.twilio_account_sid, settings.twilio_auth_token, settings.twilio_phone_number]):
        print("[LocationSMS] Twilio not configured, skipping SMS")
        return False

    link = f"{base_url}/loc/{case_id}"
    message = (
        f"Jeevan Health: We need your location to send help quickly. "
        f"Please tap this link: {link} "
        f"(If you cannot open it, help is still on the way)"
    )

    try:
        client = Client(settings.twilio_account_sid, settings.twilio_auth_token)
        client.messages.create(
            body=message,
            from_=settings.twilio_phone_number,
            to=phone_number
        )
        print(f"[LocationSMS] Sent to {phone_number}")
        return True
    except Exception as e:
        print(f"[LocationSMS] Failed: {e}")
        return False
