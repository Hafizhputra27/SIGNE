import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSessionStore } from '../store/sessionStore';
import { Mic, Monitor, Play, CheckCircle2, Circle, ArrowRight, Loader2 } from 'lucide-react';

export default function Onboarding() {
  const navigate = useNavigate();
  const { startSession } = useSessionStore();

  const [micDetected, setMicDetected] = useState(false);
  const [step2Done, setStep2Done] = useState(false);
  const [checkingMic, setCheckingMic] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const checkMic = async () => {
      if (cancelled) return;
      setCheckingMic(true);
      try {
        const res = await fetch('http://localhost:8000/api/mic/status');
        if (cancelled) return;
        if (res.ok) {
          const data = await res.json();
          setMicDetected(data.connected && data.device_count > 0);
        } else {
          setMicDetected(false);
        }
      } catch {
        if (!cancelled) setMicDetected(false);
      } finally {
        if (!cancelled) setCheckingMic(false);
      }
    };

    checkMic();
    const interval = setInterval(checkMic, 2000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  const handleStartSession = async () => {
    if (!micDetected || !step2Done) return;
    const success = await startSession(); // defaults to 'Umum'
    if (success) {
      navigate('/teacher');
    }
  };

  const allReady = micDetected && step2Done;

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50/60 via-white to-white flex flex-col items-center px-6 py-12">
      <div className="w-full max-w-[480px] flex flex-col items-center">
        
        {/* Header */}
        <div className="text-center mb-10">
          <h1 className="text-4xl font-bold text-[#1A73E8] tracking-tight mb-3">SIGNE</h1>
          <p className="text-sm text-[#5F5E5A] leading-relaxed max-w-xs mx-auto">
            Sistem penerjemah suara ke BISINDO real-time untuk kelas inklusi
          </p>
        </div>

        {/* Step Cards */}
        <div className="w-full space-y-4 mb-10">
          
          {/* Step 1 */}
          <div className="w-full flex items-center gap-4 rounded-2xl border border-[#E0E0DC] bg-white px-5 py-4 shadow-sm">
            <div className="w-10 h-10 rounded-full bg-[#E8F4FD] text-[#1A73E8] flex items-center justify-center flex-shrink-0">
              <Mic className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-[#1A1A1A]">Hubungkan mikrofon USB</p>
              <p className="text-xs text-[#5F5E5A] mt-0.5">
                {checkingMic ? 'Memeriksa...' : micDetected ? 'Mikrofon terdeteksi' : 'Mikrofon belum terdeteksi'}
              </p>
            </div>
            <div className="flex-shrink-0">
              {checkingMic ? (
                <Loader2 className="w-5 h-5 text-[#1A73E8] animate-spin" />
              ) : micDetected ? (
                <CheckCircle2 className="w-6 h-6 text-[#0F6E56]" />
              ) : (
                <Circle className="w-6 h-6 text-[#E0E0DC]" />
              )}
            </div>
          </div>

          {/* Step 2 */}
          <button 
            onClick={() => setStep2Done(prev => !prev)}
            className="w-full flex items-center gap-4 rounded-2xl border border-[#E0E0DC] bg-white px-5 py-4 shadow-sm text-left transition-all hover:border-[#1A73E8]/30"
          >
            <div className="w-10 h-10 rounded-full bg-[#E8F4FD] text-[#1A73E8] flex items-center justify-center flex-shrink-0">
              <Monitor className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-[#1A1A1A]">Sambungkan ke infocus / proyektor</p>
              <p className="text-xs text-[#5F5E5A] mt-0.5">
                {step2Done ? 'Siap diproyeksikan' : 'Klik untuk konfirmasi'}
              </p>
            </div>
            <div className="flex-shrink-0">
              {step2Done ? (
                <CheckCircle2 className="w-6 h-6 text-[#0F6E56]" />
              ) : (
                <Circle className="w-6 h-6 text-[#E0E0DC]" />
              )}
            </div>
          </button>

          {/* Step 3 */}
          <div className="w-full flex items-center gap-4 rounded-2xl border border-[#E0E0DC] bg-white px-5 py-4 shadow-sm">
            <div className="w-10 h-10 rounded-full bg-[#E8F4FD] text-[#1A73E8] flex items-center justify-center flex-shrink-0">
              <Play className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-[#1A1A1A]">Klik Mulai Sesi</p>
              <p className="text-xs text-[#5F5E5A] mt-0.5">
                {allReady ? 'Semua siap, tekan tombol di bawah' : 'Selesaikan langkah 1 & 2 terlebih dahulu'}
              </p>
            </div>
            <div className="flex-shrink-0">
              <div className={`w-3 h-3 rounded-full ${allReady ? 'bg-[#1A73E8]' : 'bg-[#E0E0DC]'}`} />
            </div>
          </div>

        </div>

        {/* CTA Button */}
        <button
          onClick={handleStartSession}
          disabled={!allReady}
          className="w-full py-4 bg-[#1A73E8] hover:bg-[#1557B0] disabled:bg-[#1A73E8]/40 disabled:cursor-not-allowed text-white rounded-2xl font-bold text-base transition-all flex items-center justify-center gap-2 shadow-md"
        >
          Mulai Sesi <ArrowRight className="w-5 h-5" />
        </button>

        {/* Footer */}
        <p className="mt-8 text-xs text-[#5F5E5A]/70 text-center leading-relaxed">
          Memastikan setiap siswa terhubung melalui bahasa isyarat
        </p>
      </div>
    </div>
  );
}
