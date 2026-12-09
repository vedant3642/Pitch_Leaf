import os
import json
import logging
import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("pitchleaf-backend")

app = FastAPI(
    title="PitchLeaf AI Backend",
    description="FastAPI Backend for PitchLeaf supporting Groq, Gemini, and Local Ollama",
    version="2.0.0"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Read environment variables
DEFAULT_PROVIDER = os.getenv("LLM_PROVIDER", "groq").lower()
DEFAULT_GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
DEFAULT_GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
GROQ_MODEL = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.0-flash")
OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434").rstrip("/")
OLLAMA_MODEL = os.getenv("LOCAL_LLM_MODEL", "qwen2.5:7b")


class UserProfile(BaseModel):
    name: str
    status: str
    skills: str
    background: str


class EmailGenerateRequest(BaseModel):
    userProfile: Optional[UserProfile] = None
    recipientEmail: str
    purpose: Optional[str] = None
    tone: str = "professional"
    roleContext: Optional[str] = None
    companyContext: Optional[str] = None
    requirementsContext: Optional[str] = None
    apiProvider: Optional[str] = None  # "groq" | "gemini" | "ollama"
    apiKey: Optional[str] = None       # Optional user-supplied API key


class EmailGenerateResponse(BaseModel):
    subject: str
    body: str


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "default_provider": DEFAULT_PROVIDER,
        "groq_configured": bool(DEFAULT_GROQ_API_KEY),
    }


def parse_llm_json(raw_text: str, role: str, sender_name: str) -> dict:
    """Extract subject & body JSON from LLM response text."""
    text = raw_text.strip()
    if text.startswith("```"):
        lines = text.splitlines()
        if lines[0].startswith("```"):
            lines = lines[1:]
        if lines and lines[-1].strip() == "```":
            lines = lines[:-1]
        text = "\n".join(lines).strip()

    try:
        parsed = json.loads(text)
        if "subject" in parsed and "body" in parsed:
            return {"subject": str(parsed["subject"]), "body": str(parsed["body"])}
    except Exception:
        pass

    # Fallback: split first line as subject if JSON parsing fails
    return {
        "subject": f"Application for {role} — {sender_name}",
        "body": text,
    }


async def call_groq(prompt: str, api_key: str) -> str:
    url = "https://api.groq.com/openai/v1/chat/completions"
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": GROQ_MODEL,
        "messages": [
            {"role": "system", "content": "You are PitchLeaf, an expert outreach email composer. Always respond with valid JSON containing only 'subject' and 'body' keys."},
            {"role": "user", "content": prompt},
        ],
        "temperature": 0.7,
        "response_format": {"type": "json_object"},
    }
    async with httpx.AsyncClient(timeout=30.0) as client:
        res = await client.post(url, headers=headers, json=payload)
        if res.status_code != 200:
            raise HTTPException(status_code=res.status_code, detail=f"Groq API error: {res.text}")
        data = res.json()
        return data["choices"][0]["message"]["content"]


async def call_gemini(prompt: str, api_key: str) -> str:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent?key={api_key}"
    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {
            "temperature": 0.7,
            "responseMimeType": "application/json",
        },
    }
    async with httpx.AsyncClient(timeout=30.0) as client:
        res = await client.post(url, json=payload)
        if res.status_code != 200:
            raise HTTPException(status_code=res.status_code, detail=f"Gemini API error: {res.text}")
        data = res.json()
        return data["candidates"][0]["content"]["parts"][0]["text"]


async def call_ollama(prompt: str) -> str:
    url = f"{OLLAMA_BASE_URL}/api/generate"
    payload = {
        "model": OLLAMA_MODEL,
        "prompt": prompt,
        "stream": False,
        "format": "json",
    }
    async with httpx.AsyncClient(timeout=60.0) as client:
        res = await client.post(url, json=payload)
        if res.status_code != 200:
            raise HTTPException(status_code=res.status_code, detail=f"Ollama error: {res.text}")
        return res.json().get("response", "")


@app.post("/api/generate", response_model=EmailGenerateResponse)
async def generate_email(req: EmailGenerateRequest):
    logger.info(f"Received email generation request for recipient: {req.recipientEmail}")

    sender_name = req.userProfile.name if req.userProfile else "Applicant"
    sender_status = req.userProfile.status if req.userProfile else "Job Seeker"
    sender_skills = req.userProfile.skills if req.userProfile else "Professional skills"
    sender_background = req.userProfile.background if req.userProfile else "Experienced candidate looking for opportunities"

    role = req.roleContext or "Target Role"
    company = req.companyContext or "Target Company"
    requirements = req.requirementsContext or "Standard requirements"
    purpose = req.purpose or "Application and introduction"
    tone = req.tone or "professional"

    prompt = f"""You are PitchLeaf, an expert personal outreach email composer.
Generate a tailored email for a job application or professional networking.

SENDER PROFILE:
Name: {sender_name}
Status/Role: {sender_status}
Skills: {sender_skills}
Background: {sender_background}

TARGET CONTEXT:
Recipient Email: {req.recipientEmail}
Role Title: {role}
Company Name: {company}
Job Requirements: {requirements}
Purpose/Focus: {purpose}
Tone: {tone}

INSTRUCTIONS:
- Write a concise, natural, high-converting email signed with {sender_name}.
- Return ONLY a JSON object with two string keys: "subject" and "body".
"""

    provider = (req.apiProvider or DEFAULT_PROVIDER).lower().strip()
    user_key = (req.apiKey or "").strip()

    try:
        if provider == "gemini":
            key = user_key or DEFAULT_GEMINI_API_KEY
            if not key:
                raise HTTPException(status_code=400, detail="Gemini API key is required.")
            raw = await call_gemini(prompt, key)
        elif provider == "ollama":
            raw = await call_ollama(prompt)
        else:
            key = user_key or DEFAULT_GROQ_API_KEY
            if not key:
                raise HTTPException(status_code=400, detail="Groq API key is required.")
            raw = await call_groq(prompt, key)

        result = parse_llm_json(raw, role, sender_name)
        return EmailGenerateResponse(subject=result["subject"], body=result["body"])
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Generation error ({provider}): {e}")
        raise HTTPException(status_code=500, detail=str(e))
