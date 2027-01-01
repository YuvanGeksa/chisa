import os
import io
import hmac
import numpy as np
import soundfile as sf
from fastapi import FastAPI, Header, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from voxcpm import VoxCPM

MODEL_ID = os.getenv("VOXCPM_MODEL_ID", "openbmb/VoxCPM2")
SECRET = os.environ["VOXCPM_INTERNAL_SECRET"]

app = FastAPI(title="Chisa VoxCPM 2 Voice Service")
model = None

class SpeechRequest(BaseModel):
    text: str = Field(min_length=1, max_length=1800)
    voice_prompt: str = Field(
        default=(
            "A mature adult female voice with a naturally low-mid pitch, "
            "warm rich chest resonance, subtle husky texture, elegant and "
            "graceful delivery. Calm, nurturing, affectionate, reassuring "
            "and emotionally intelligent. Gentle, expressive natural "
            "intonation, realistic pauses and soft emotional warmth. "
            "Avoid childish, high-pitched or robotic delivery."
        ),
        max_length=1200,
    )

@app.on_event("startup")
def load_model():
    global model
    model = VoxCPM.from_pretrained(MODEL_ID, load_denoiser=False)

@app.get("/health")
def health():
    return {"status": "ok", "model_loaded": model is not None, "model": MODEL_ID}

@app.post("/v1/speech")
def speech(
    req: SpeechRequest,
    x_internal_secret: str = Header(default="")
):
    if not hmac.compare_digest(x_internal_secret, SECRET):
        raise HTTPException(status_code=401, detail="Unauthorized")
    if model is None:
        raise HTTPException(status_code=503, detail="Model is not loaded")

    # Voice Design: description in parentheses before the spoken text.
    wav = model.generate(
        text=f"({req.voice_prompt}){req.text}",
        cfg_value=2.0,
        inference_timesteps=10,
    )
    audio = np.asarray(wav, dtype=np.float32)
    buffer = io.BytesIO()
    sf.write(buffer, audio, model.tts_model.sample_rate, format="WAV")
    buffer.seek(0)
    return StreamingResponse(buffer, media_type="audio/wav")
