# Jeevan Grid - Setup Guide

## What You Need Before Starting

### 1. Twilio (for inbound phone calls)
- Go to https://www.twilio.com/try-twilio and create a free trial account
- You get ~$15 credit, enough for weeks of testing
- After signup, go to Console > Phone Numbers > Buy a Number
- Search for an Indian number (+91) or use a US number for testing
- Note down:
  - Account SID (from Console Dashboard)
  - Auth Token (from Console Dashboard)
  - Your Twilio Phone Number

### 2. ElevenLabs (handled by your teammate)
- They need to create a Conversational AI agent at https://elevenlabs.io
- Agent should use model: `eleven_turbo_v2_5` (supports Hindi, Tamil, Telugu, etc.)
- Enable "Language Detection" in agent settings
- After agent is created, note down:
  - API Key (from Profile > API Keys)
  - Agent ID (from the agent settings page)
- Webhook URL to give them: `https://your-domain/webhook/elevenlabs`

### 3. MongoDB Atlas (free tier)
- Go to https://cloud.mongodb.com and sign up
- Create a free M0 cluster (512MB, enough for this project)
- Under Database Access: create a user with read/write permissions
- Under Network Access: add `0.0.0.0/0` (allow all IPs, fine for dev)
- Click Connect > Connect your application > copy the connection string
- It looks like: `mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/jeevan`

### 4. Google Maps API
- Go to https://console.cloud.google.com
- Enable these two APIs on your project:
  - Distance Matrix API
  - Geocoding API
- Go to Credentials > Create API Key
- Note down the API key

### 5. ngrok (to expose your local server for webhooks during dev)
- Download from https://ngrok.com/download (free tier)
- Run: `ngrok http 8000`
- You get a public URL like `https://abc123.ngrok.io`
- Use this as your base URL for Twilio and ElevenLabs webhooks

---

## Twilio + ElevenLabs Wiring (for your teammate)

When a call comes in to your Twilio number, Twilio hits a webhook on your server.
Your server then connects the call audio stream to ElevenLabs Conversational AI.

The flow:
```
Caller dials Twilio number
  → Twilio sends HTTP POST to: https://your-ngrok-url/webhook/twilio/inbound
  → Your server responds with TwiML to start a Media Stream
  → Audio streams bidirectionally to ElevenLabs agent
  → ElevenLabs agent converses, collects patient data
  → At end of call, ElevenLabs posts transcript + data to: https://your-ngrok-url/webhook/elevenlabs/call-end
  → Your backend triggers 4 parallel agents (A/B/C/D)
```

Twilio webhook settings (set in Twilio Console > Phone Numbers > your number):
- Voice webhook URL: `https://your-ngrok-url/webhook/twilio/inbound`
- Method: HTTP POST

---

## Environment Variables

Create a `.env` file in the project root:

```env
MONGODB_URI=mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/jeevan
GOOGLE_MAPS_API_KEY=your_google_maps_key
ELEVENLABS_API_KEY=your_elevenlabs_key
ELEVENLABS_AGENT_ID=your_agent_id
TWILIO_ACCOUNT_SID=your_twilio_sid
TWILIO_AUTH_TOKEN=your_twilio_auth_token
TWILIO_PHONE_NUMBER=+1xxxxxxxxxx
```

---

## Running the Project

```bash
# 1. Create virtual environment
python -m venv venv

# Windows
venv\Scripts\activate

# 2. Install dependencies
pip install -r requirements.txt

# 3. Seed the database with mock data
python seed/seed_data.py

# 4. Start the server
uvicorn main:app --reload --port 8000

# 5. In a separate terminal, start ngrok
ngrok http 8000
```

---

## API Endpoints (for your teammate / frontend later)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/webhook/twilio/inbound` | Twilio calls this when someone dials in |
| POST | `/webhook/elevenlabs/call-end` | ElevenLabs posts transcript after call |
| GET | `/cases` | List all healthcare cases |
| GET | `/cases/{case_id}` | Get single case with agent results |
| GET | `/hospitals/nearby?lat=&lng=&radius=` | Find nearby hospitals |
| GET | `/ambulances/available` | List available ambulances |
| WS | `/ws/dashboard` | WebSocket for live ops dashboard |

---

## ABDM Sandbox (optional, do later)
- Register at https://sandbox.abdm.gov.in/
- Use your college/project email
- Approval takes 1-2 days
- Gives access to Health Facility Registry (real hospital data across India)
- Worth doing for the final demo

---

## Architecture Summary

```
Caller (village, no internet)
    |
    | PSTN call
    v
Twilio Phone Number
    |
    | Audio stream (WebSocket)
    v
ElevenLabs Conversational AI Agent
  - Auto language detection (Hindi/Telugu/Tamil/Kannada/Marathi/Bengali/English)
  - Collects: name, age, gender, village, symptoms, existing conditions
    |
    | Transcript + extracted data (webhook POST)
    v
FastAPI Backend (main.py)
    |
    |-- saves case to MongoDB
    |
    |-- spawns 4 agents in PARALLEL (asyncio)
         |
         |-- Agent A: Case Understanding (symptom extraction, emergency classification)
         |-- Agent B: Hospital Discovery (Google Maps + mock HFR data)
         |-- Agent C: Medicine Intelligence (Jan Aushadhi mock data)
         |-- Agent D: Ambulance Coordination (mock fleet data)
         |
         v
    Results saved to MongoDB case document
    Live update pushed via WebSocket to dashboard
```
