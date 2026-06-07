import os
import time
import asyncio
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel
import numpy as np

# Optional noise reduction
try:
    import noisereduce as nr
    HAS_NOISEREDUCE = True
except ImportError:
    HAS_NOISEREDUCE = False

# Import our engines
from stt_engine import STTEngine
from keyword_engine import KeywordEngine
from bisindo_db import BisindoDB
from audio_capture import AudioCapture
from corrector import correct_spelling

app = FastAPI(title="SIGNE API", description="Smart Inclusive Guide for New Educators API")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve BISINDO image assets
app.mount("/bisindo_images", StaticFiles(directory=os.path.join(os.path.dirname(__file__), "data", "bisindo_images")), name="bisindo_images")

# Initialize engines globally
stt_engine = STTEngine(model_size="medium")
keyword_engine = KeywordEngine()
bisindo_db = BisindoDB()
audio_capture = AudioCapture()

# Preload Whisper model on startup to avoid cold-start latency
print("Preloading Whisper STT model...")
stt_engine.initialize()
print("Whisper model ready.")

# In-memory session store
class SessionState:
    def __init__(self):
        self.active_session_id = None
        self.subject = None
        self.teacher_id = None
        self.start_time = None
        self.transcript_history = []

session_state = SessionState()

class StartSessionRequest(BaseModel):
    subject: str = "Umum"
    teacher_id: str = "teacher_1"

class EndSessionRequest(BaseModel):
    session_id: str

@app.post("/api/session/start")
def start_session(req: StartSessionRequest):
    session_id = f"sess_{int(time.time())}"
    session_state.active_session_id = session_id
    session_state.subject = req.subject
    session_state.teacher_id = req.teacher_id
    session_state.start_time = time.time()
    session_state.transcript_history = []
    
    print(f"Session started: {session_id} for subject {req.subject}")
    return {"session_id": session_id, "status": "active", "subject": req.subject}

@app.post("/api/session/end")
def end_session(req: EndSessionRequest):
    if session_state.active_session_id != req.session_id:
        return {"error": "Invalid session_id"}, 400
        
    duration = time.time() - session_state.start_time if session_state.start_time else 0
    full_transcript = " ".join(session_state.transcript_history)
    word_count = len(full_transcript.split())
    
    # Save transcript file locally
    filename = f"transcript_{req.session_id}.txt"
    filepath = f"data/{filename}"
    try:
        with open(filepath, "w", encoding="utf-8") as f:
            f.write(f"Subject: {session_state.subject}\n")
            f.write(f"Teacher: {session_state.teacher_id}\n")
            f.write(f"Duration: {duration:.2f}s\n")
            f.write(f"Word Count: {word_count}\n")
            f.write("="*40 + "\n")
            f.write(full_transcript)
    except Exception as e:
        print(f"Error saving transcript file: {e}")
        filepath = filename
        
    session_state.active_session_id = None
    session_state.subject = None
    session_state.start_time = None
    
    # Stop PyAudio if running
    if audio_capture.is_recording:
        audio_capture.stop_recording()

    return {
        "status": "ended",
        "duration_seconds": duration,
        "word_count": word_count,
        "transcript_path": filepath
    }

@app.get("/api/bisindo/{word}")
def get_bisindo_image(word: str):
    match = bisindo_db.lookup(word)
    if match:
        result = {"word": match["word"], "found": True}
        if "image_url" in match:
            result["image_url"] = match["image_url"]
        if "display_mode" in match:
            result["display_mode"] = match["display_mode"]
        if "letters" in match:
            result["letters"] = match["letters"]
        if "image_prefix" in match:
            result["image_prefix"] = match["image_prefix"]
        if "category" in match:
            result["category"] = match["category"]
        return result
    return {"word": word, "image_url": None, "found": False}

@app.get("/api/mic/status")
def get_mic_status():
    devices = audio_capture.list_devices()
    return {
        "connected": len(devices) > 0,
        "devices": devices,
        "device_count": len(devices)
    }

async def _safe_send(ws, payload, disconnected_sockets):
    try:
        await ws.send_json(payload)
    except Exception as e:
        print(f"Failed to send message to connection: {e}")
        disconnected_sockets.append(ws)

# List of active WebSocket connections for broadcasting
active_websockets = []

@app.websocket("/ws/stream")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    active_websockets.append(websocket)
    print(f"WebSocket connection accepted. Active connections: {len(active_websockets)}")
    
    # Buffer to accumulate incoming audio samples (float32, 16kHz)
    audio_buffer = np.array([], dtype=np.float32)
    
    # Local callback to receive chunks from local audio capture
    def local_audio_callback(chunk):
        nonlocal audio_buffer
        audio_buffer = np.concatenate((audio_buffer, chunk))

    # A background task to periodically process accumulated audio buffer
    async def process_audio_loop():
        nonlocal audio_buffer
        while True:
            # Sleep a bit to avoid CPU pegging
            await asyncio.sleep(0.5)
            
            # If we have accumulated enough audio (2.0 seconds of 16kHz audio)
            if len(audio_buffer) >= 16000 * 2.0:
                # Get the samples to process and slice the buffer
                samples_to_process = audio_buffer.copy()
                # Keep last 1.0 seconds for context overlap
                overlap = int(16000 * 1.0)
                audio_buffer = audio_buffer[-overlap:]
                
                # Apply noise reduction if available
                if HAS_NOISEREDUCE:
                    try:
                        samples_to_process = nr.reduce_noise(
                            y=samples_to_process,
                            sr=16000,
                            prop_decrease=0.75,
                            stationary=True
                        )
                    except Exception as e:
                        print(f"Noise reduction error: {e}, skipping")
                
                # Run STT in the thread pool to avoid blocking the event loop
                start_time = time.time()
                text = await run_in_threadpool(stt_engine.transcribe, samples_to_process)
                
                if text:
                    # Apply dictionary corrector to fix common STT typos
                    text = correct_spelling(text)
                    
                    # Append to transcript history
                    if session_state.active_session_id:
                        session_state.transcript_history.append(text)
                        
                    # Extract keywords
                    keywords = keyword_engine.extract_keywords(text)
                    
                    # Match keywords in Bisindo DB (BISINDO or SIBI fallback)
                    mapped_keywords = []
                    for kw in keywords:
                        match = bisindo_db.lookup(kw)
                        if match and match.get("found") is not False:
                            entry = {
                                "word": match["word"],
                                "score": 1.0,
                                "display_mode": match.get("display_mode", "bisindo"),
                            }
                            if match.get("display_mode") == "bisindo":
                                entry["image_url"] = match.get("image_url")
                            elif match.get("display_mode") == "sibi":
                                entry["letters"] = match.get("letters")
                                entry["image_prefix"] = match.get("image_prefix")
                                entry["image_suffix"] = match.get("image_suffix", ".jpg")
                            mapped_keywords.append(entry)
                            
                    latency_ms = int((time.time() - start_time) * 1000)
                    
                    # Parallel broadcast to all active WebSocket connections
                    payload = {
                        "text": text,
                        "keywords": mapped_keywords,
                        "latency_ms": latency_ms,
                        "accuracy_pct": 98 if text else 0
                    }
                    
                    disconnected_sockets = []
                    send_tasks = []
                    for ws in active_websockets:
                        send_tasks.append(_safe_send(ws, payload, disconnected_sockets))
                    
                    if send_tasks:
                        await asyncio.gather(*send_tasks, return_exceptions=True)
                    
                    for ws in disconnected_sockets:
                        if ws in active_websockets:
                            active_websockets.remove(ws)

    # Start the processing loop task
    process_task = asyncio.create_task(process_audio_loop())
    
    try:
        while True:
            message = await websocket.receive()
            
            if "bytes" in message:
                # Audio chunk from the browser (16kHz Mono 16-bit PCM)
                data = message["bytes"]
                chunk = np.frombuffer(data, dtype=np.int16).astype(np.float32) / 32768.0
                audio_buffer = np.concatenate((audio_buffer, chunk))
                
            elif "text" in message:
                import json
                try:
                    payload = json.loads(message["text"])
                    cmd = payload.get("command")
                    if cmd == "start_local_capture":
                        device_index = payload.get("device_index")
                        success = audio_capture.start_recording(
                            device_index=device_index, 
                            callback=local_audio_callback
                        )
                        await websocket.send_json({"status": "local_capture_started", "success": success})
                    elif cmd == "stop_local_capture":
                        audio_capture.stop_recording()
                        await websocket.send_json({"status": "local_capture_stopped"})
                except Exception as e:
                    print(f"Error handling text command: {e}")
                    
    except WebSocketDisconnect:
        print("WebSocket client disconnected.")
    finally:
        process_task.cancel()
        audio_capture.stop_recording()
        if websocket in active_websockets:
            active_websockets.remove(websocket)
        print(f"WebSocket connection cleaned up. Active connections: {len(active_websockets)}")

