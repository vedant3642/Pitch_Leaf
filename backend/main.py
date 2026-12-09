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
    title="PitchLeaf Local LLM Backend",
    description="FastAPI Backend for PitchLeaf connecting to Local Ollama",
    version="1.0.0"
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
OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434").rstrip("/")
MODEL_NAME = os.getenv("LOCAL_LLM_MODEL", "qwen2.5:7b")

class UserProfile(BaseModel):
    name: str
    status: str
    skills: str
    background: str

class EmailGenerateRequest(BaseModel):
    userProfile: Optional[UserProfile] = None
    recipientEmail: str
    purpose: Optional[str] = None
    tone: str
    roleContext: Optional[str] = None
    companyContext: Optional[str] = None
    requirementsContext: Optional[str] = None

class EmailGenerateResponse(BaseModel):
    subject: str
    body: str

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "ollama_base_url": OLLAMA_BASE_URL,
        "model": MODEL_NAME
    }

async def get_available_models(client: httpx.AsyncClient) -> list:
    try:
        response = await client.get(f"{OLLAMA_BASE_URL}/api/tags")
        if response.status_code == 200:
            data = response.json()
            return [model["name"] for model in data.get("models", [])]
    except Exception as e:
        logger.error(f"Failed to fetch available models: {e}")
    return []

@app.post("/api/generate", response_model=EmailGenerateResponse)
async def generate_email(req: EmailGenerateRequest):
    logger.info(f"Received email generation request for recipient: {req.recipientEmail}")
    
    # 1. Build context properties safely
    sender_name = req.userProfile.name if req.userProfile else "Applicant"
    sender_status = req.userProfile.status if req.userProfile else "Job Seeker"
    sender_skills = req.userProfile.skills if req.userProfile else "Professional skills"
    sender_background = req.userProfile.background if req.userProfile else "Experienced candidate looking for opportunities"
    
    role = req.roleContext or "Target Role"
    company = req.companyContext or "Target Company"
    requirements = req.requirementsContext or "Standard requirements"
    purpose = req.purpose or "Application and introduction"
    tone = req.tone or "professional"
    
    # 2. Formulate the LLM Prompt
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
Email Purpose/Focus: {purpose}
Desired Tone: {tone}

INSTRUCTIONS:
1. Write a compelling, high-converting subject line and a natural, personalized email body.
2. Weave in the sender's actual experience smoothly without sounding robotically generated.
3. Keep the body concise (under 200 words).
4. Do NOT include placeholder tags like [Insert Name] or brackets.

Respond STRICTLY with a valid JSON object in the exact format below, with no markdown or extra text:
{{"subject": "Your subject line here", "body": "Your email body here"}}"""

    # 3. Call Ollama
    url = f"{OLLAMA_BASE_URL}/api/generate"
    payload = {
        "model": MODEL_NAME,
        "prompt": prompt,
        "stream": False,
        "format": "json"
    }
    
    logger.info(f"Calling Ollama endpoint at {url} with model {MODEL_NAME}")
    try:
        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.post(url, json=payload)
            
            # If model is not found, attempt to fall back to an available model
            if response.status_code == 404 or (response.status_code == 400 and "not found" in response.text.lower()):
                logger.warning(f"Model '{MODEL_NAME}' not found in Ollama. Checking available models...")
                models = await get_available_models(client)
                
                if not models:
                    raise HTTPException(
                        status_code=404,
                        detail=f"Model '{MODEL_NAME}' was not found, and no other models are pulled in Ollama. Please run 'ollama pull {MODEL_NAME}'."
                    )
                
                # Try to find a reasonable fallback model (llama3.2, llama3, qwen, deepseek, etc.)
                fallback_model = None
                for m in models:
                    if "vision" not in m.lower() and (m.startswith("llama3.2:3b") or m.startswith("llama3.2") or m.startswith("llama3")):
                        fallback_model = m
                        break
                
                if not fallback_model:
                    # Fallback to any model that isn't a vision-only model or reasoning model if possible
                    for m in models:
                        if "vision" not in m.lower() and "mllama" not in m.lower():
                            fallback_model = m
                            break
                            
                if not fallback_model:
                    fallback_model = models[0]
                
                logger.info(f"Falling back to model: '{fallback_model}'")
                payload["model"] = fallback_model
                response = await client.post(url, json=payload)
            
            if response.status_code != 200:
                logger.error(f"Ollama returned error status: {response.status_code}")
                # Extract detail if present
                error_detail = response.text
                try:
                    error_detail = response.json().get("error", response.text)
                except Exception:
                    pass
                raise HTTPException(
                    status_code=response.status_code if response.status_code in [400, 404, 503] else 500, 
                    detail=f"Ollama service error: {error_detail}"
                )
                
            response_json = response.json()
            raw_response_text = response_json.get("response", "").strip()
            
            # Parse the inner JSON response generated by the model
            try:
                # Strip potential markdown formatting if model outputted them despite format: json
                cleaned_text = raw_response_text
                if cleaned_text.startswith("```json"):
                    cleaned_text = cleaned_text[7:]
                elif cleaned_text.startswith("```"):
                    cleaned_text = cleaned_text[3:]
                if cleaned_text.endswith("```"):
                    cleaned_text = cleaned_text[:-3]
                cleaned_text = cleaned_text.strip()
                
                parsed_res = json.loads(cleaned_text)
                
                subject = parsed_res.get("subject", f"Application for {role}")
                body = parsed_res.get("body")
                
                if not body:
                    raise ValueError("Empty body returned from LLM JSON")
                    
                return EmailGenerateResponse(subject=subject, body=body)
                
            except (json.JSONDecodeError, ValueError) as parse_err:
                logger.warning(f"Failed to parse LLM response as JSON. Raw: {raw_response_text}. Error: {parse_err}")
                # Fallback in case JSON structure parsing fails
                return EmailGenerateResponse(
                    subject=f"Application for {role} - {sender_name}",
                    body=raw_response_text or f"Hi there,\n\nI am reaching out to apply for the {role} position at {company}..."
                )
                
    except httpx.ConnectError as conn_err:
        logger.error(f"Could not connect to Ollama: {conn_err}")
        raise HTTPException(
            status_code=503, 
            detail="Ollama model server is unreachable. Please ensure Ollama is running and download the model."
        )
    except Exception as ex:
        logger.error(f"Unexpected error calling Ollama: {ex}")
        raise HTTPException(status_code=500, detail=str(ex))
