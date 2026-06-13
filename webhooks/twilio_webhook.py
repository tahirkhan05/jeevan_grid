"""
Twilio webhook: handles inbound call → connects audio to ElevenLabs agent.
"""

from fastapi import APIRouter, Request, Response
from config import settings

router = APIRouter(prefix="/webhook/twilio", tags=["twilio"])

ELEVENLABS_AGENT_WS = "wss://api.elevenlabs.io/v1/convai/call?agent_id={agent_id}"

@router.post("/inbound")
async def inbound_call(request: Request):
    """
    Twilio calls this endpoint when someone dials the Jeevan Grid number.
    We respond with TwiML that opens a Media Stream to ElevenLabs.
    """
    agent_id = settings.elevenlabs_agent_id
    ws_url = ELEVENLABS_AGENT_WS.format(agent_id=agent_id)

    twiml = f"""<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Connect>
    <Stream url="{ws_url}">
      <Parameter name="xi-api-key" value="{settings.elevenlabs_api_key}"/>
    </Stream>
  </Connect>
</Response>"""

    return Response(content=twiml, media_type="application/xml")


@router.post("/status")
async def call_status(request: Request):
    """Twilio status callback — logs call completion."""
    form = await request.form()
    call_sid = form.get("CallSid")
    status = form.get("CallStatus")
    print(f"[Twilio] Call {call_sid} status: {status}")
    return {"ok": True}
