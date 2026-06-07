import numpy as np
import torch
import os

class STTEngine:
    def __init__(self, model_size="medium"):
        self.model_size = model_size
        self.model = None

    def initialize(self):
        if self.model is not None:
            return
        
        print("Initializing Whisper Model...")
        try:
            from faster_whisper import WhisperModel
        except ImportError:
            print("faster-whisper not installed. Running in mock mode.")
            self.model = "mock"
            return

        # Auto-detect device
        try:
            if torch.cuda.is_available():
                device = "cuda"
                compute_type = "float16"
            else:
                device = "cpu"
                compute_type = "int8"
        except Exception:
            device = "cpu"
            compute_type = "int8"

        print(f"Loading Whisper model '{self.model_size}' on device: {device} ({compute_type})")
        try:
            self.model = WhisperModel(self.model_size, device=device, compute_type=compute_type)
        except Exception as e:
            print(f"Error loading WhisperModel: {e}. Falling back to CPU / int8.")
            try:
                self.model = WhisperModel(self.model_size, device="cpu", compute_type="int8")
            except Exception as e2:
                print(f"Critical error loading WhisperModel: {e2}. Falling back to mock.")
                self.model = "mock"

    def transcribe(self, audio_data: np.ndarray) -> str:
        """
        Transcribe audio numpy array (float32, 16kHz) to text.
        """
        self.initialize()
        
        if self.model == "mock":
            # Simple mock fallback for testing without full installation
            # Returns a placeholder sentence with some keyword dictionary triggers
            import random
            mock_phrases = [
                "Hari ini kita belajar tentang ekosistem lingkungan hidup.",
                "Tumbuhan dan hewan sangat membutuhkan air dan udara bersih.",
                "Energi listrik sangat penting untuk membantu kehidupan kita.",
                "Bilangan pecahan matematika diajarkan pada penjumlahan dan perkalian hari ini."
            ]
            return random.choice(mock_phrases)

        try:
            segments, info = self.model.transcribe(
                audio_data,
                language="id",
                beam_size=3,
                vad_filter=True,
                vad_parameters=dict(min_speech_duration_ms=250)
            )
            text = " ".join([segment.text for segment in segments]).strip()
            return text
        except Exception as e:
            print(f"Transcription error: {e}")
            return ""
