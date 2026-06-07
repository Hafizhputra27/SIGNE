import queue
import threading
import numpy as np

class AudioCapture:
    def __init__(self, rate=16000, chunk_size=1024):
        self.rate = rate
        self.chunk_size = chunk_size
        self.p = None
        self.stream = None
        self.audio_queue = queue.Queue()
        self.is_recording = False
        self.thread = None
        self.initialize_pyaudio()

    def initialize_pyaudio(self):
        try:
            import pyaudio
            self.p = pyaudio.PyAudio()
        except ImportError:
            print("PyAudio is not installed. Microphone capture will be unavailable locally.")
            self.p = None

    def list_devices(self):
        if not self.p:
            return []
        
        devices = []
        try:
            info = self.p.get_host_api_info_by_index(0)
            numdevices = info.get('deviceCount', 0)
            for i in range(0, numdevices):
                device_info = self.p.get_device_info_by_host_api_device_index(0, i)
                if device_info.get('maxInputChannels') > 0:
                    devices.append({
                        "index": i,
                        "name": device_info.get('name'),
                        "rate": int(device_info.get('defaultSampleRate'))
                    })
        except Exception as e:
            print(f"Error listing audio devices: {e}")
        return devices

    def start_recording(self, device_index=None, callback=None):
        if not self.p:
            print("Cannot record: PyAudio is not initialized.")
            return False
        
        if self.is_recording:
            return True
        
        self.is_recording = True
        self.audio_queue = queue.Queue()
        
        import pyaudio

        def record_thread():
            try:
                # If device_index is provided, try to open with that device index.
                # If it fails, open default.
                self.stream = self.p.open(
                    format=pyaudio.paInt16,
                    channels=1,
                    rate=self.rate,
                    input=True,
                    input_device_index=device_index,
                    frames_per_buffer=self.chunk_size
                )
            except Exception as e:
                print(f"Error opening audio stream (device {device_index}): {e}. Trying default device.")
                try:
                    self.stream = self.p.open(
                        format=pyaudio.paInt16,
                        channels=1,
                        rate=self.rate,
                        input=True,
                        frames_per_buffer=self.chunk_size
                    )
                except Exception as e2:
                    print(f"Failed to open default audio stream: {e2}")
                    self.is_recording = False
                    return

            while self.is_recording:
                try:
                    data = self.stream.read(self.chunk_size, exception_on_overflow=False)
                    # Convert bytes to numpy float32 normalized
                    audio_chunk = np.frombuffer(data, dtype=np.int16).astype(np.float32) / 32768.0
                    if callback:
                        callback(audio_chunk)
                    else:
                        self.audio_queue.put(audio_chunk)
                except Exception as e:
                    print(f"Error reading audio: {e}")
                    break
            
            if self.stream:
                try:
                    self.stream.stop_stream()
                    self.stream.close()
                except Exception:
                    pass
            self.stream = None
            self.is_recording = False

        self.thread = threading.Thread(target=record_thread, daemon=True)
        self.thread.start()
        return True

    def stop_recording(self):
        self.is_recording = False
        if self.thread:
            self.thread.join(timeout=1.0)
            self.thread = None
        return True

    def get_audio_chunk(self):
        try:
            return self.audio_queue.get_nowait()
        except queue.Empty:
            return None
