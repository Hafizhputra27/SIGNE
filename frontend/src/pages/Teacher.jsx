import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSessionStore } from '../store/sessionStore';
import StatCard from '../components/StatCard';
import { 
  Mic, Clock, Monitor, Send, Users, History,
  BarChart2, Activity
} from 'lucide-react';

export default function Teacher() {
  const navigate = useNavigate();
  const {
    isActive, subject, duration, latency, accuracy,
    paragraphs, isWsConnected, isLocalCapturing,
    endSession, simulateLiveInput, activeKeywords, connectWebSocket
  } = useSessionStore();

  const [simText, setSimText] = useState('');
  const [waveWidths] = useState([35, 55, 75, 45, 65]);
  const previewContainerRef = useRef(null);

  // Compute session time string from duration
  const sessionTime = (() => {
    const mins = Math.floor(duration / 60).toString().padStart(2, '0');
    const secs = (duration % 60).toString().padStart(2, '0');
    return `${mins}:${secs}`;
  })();

  // Auto-connect WebSocket if session is active but socket is not connected
  useEffect(() => {
    if (isActive && !isWsConnected) {
      connectWebSocket();
    }
  }, [isActive, isWsConnected, connectWebSocket]);

  // Handle fluctuating horizontal audio waveform bars
  const waveWidthsMemo = (() => {
    if (!isActive || !isLocalCapturing) {
      return [5, 5, 5, 5, 5];
    }
    return waveWidths;
  })();

  // Auto-scroll the preview container to keep the blinking cursor visible
  useEffect(() => {
    if (previewContainerRef.current) {
      previewContainerRef.current.scrollTop = previewContainerRef.current.scrollHeight;
    }
  }, [paragraphs]);

  // Handle manual input simulator
  const handleSimulate = (e) => {
    e.preventDefault();
    if (simText.trim()) {
      simulateLiveInput(simText);
      setSimText('');
    }
  };

  const handleOpenStudentView = () => {
    window.open('/student', 'SIGNE_StudentView', 'width=1200,height=800,menubar=no,toolbar=no');
  };

  const handleEndSession = async () => {
    if (window.confirm('Apakah Anda ingin mengakhiri sesi pelajaran ini?')) {
      await endSession();
      navigate('/');
    }
  };

  // Slice paragraphs to only show the last 10 lines/paragraphs for a neat layout
  const recentParagraphs = paragraphs.slice(-10);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 font-sans flex flex-col select-none">
      
      {/* Top navigation bar (blue #1A73E8) */}
      <header className="bg-[#1A73E8] py-4 px-6 flex justify-between items-center shadow-md text-white z-10">
        <div className="flex items-center gap-4">
          <h1 className="text-2xl font-extrabold tracking-widest text-white">
            SIGNE
          </h1>
          <div className="h-5 w-px bg-white/20" />
          <span className="px-3 py-1 bg-white/15 text-white border border-white/20 rounded-full text-xs font-mono font-bold uppercase tracking-wider">
            {subject || 'Biologi'}
          </span>
        </div>
        
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400"></span>
          </span>
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-white/90">Sesi Aktif</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate('/history')}
            className="px-3 py-2 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-xl text-xs font-bold tracking-wider transition-colors flex items-center gap-1.5"
          >
            <History className="w-3.5 h-3.5" /> Riwayat
          </button>
          <button 
            onClick={handleEndSession}
            className="px-4 py-2 bg-white border border-red-500 text-red-500 hover:bg-red-50 font-bold rounded-xl text-xs tracking-wider transition-colors shadow-sm"
          >
            Akhiri Sesi
          </button>
        </div>
      </header>

      {/* Grid Layout (30% Sidebar / 70% Main Content) */}
      <div className="flex-1 flex flex-col lg:flex-row gap-6 p-6">
        
        {/* Left Sidebar (30% width) */}
        <aside className="w-full lg:w-[30%] flex flex-col gap-6">
          
          {/* Session info card */}
          <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm space-y-4">
            <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400 border-b border-slate-100 pb-2 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#1A73E8]" /> Informasi Kelas
            </h3>
            
            <div className="space-y-3">
              <div>
                <label className="text-[10px] font-mono text-slate-400 uppercase">Mata Pelajaran</label>
                <p className="text-base font-bold text-slate-800 mt-0.5 capitalize">{subject || 'Biologi'}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-mono text-slate-400 uppercase">Durasi Sesi</label>
                  <p className="text-2xl font-bold font-mono text-[#1A73E8] mt-0.5">{sessionTime}</p>
                </div>
                <div>
                  <label className="text-[10px] font-mono text-slate-400 uppercase flex items-center gap-1">
                    <Users className="w-3 h-3 text-[#1D9E75]" /> Siswa
                  </label>
                  <p className="text-2xl font-bold font-mono text-[#1D9E75] mt-0.5">5 Siswa</p>
                </div>
              </div>
            </div>
          </div>

          {/* Microphone Status */}
          <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Mic className="w-3.5 h-3.5 text-[#1A73E8]" /> Input Mikrofon
              </h3>
              <span className={`px-2.5 py-0.5 text-[9px] font-mono font-bold rounded-full border ${
                isLocalCapturing 
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-600' 
                  : 'bg-amber-50 border-amber-200 text-amber-600 animate-pulse'
              }`}>
                {isLocalCapturing ? 'TERHUBUNG' : 'SIMULASI'}
              </span>
            </div>

            {/* Audio Waveform Bar (animated fluctuating horizontal progress bars) */}
            <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl space-y-3">
              <div className="space-y-2.5">
                {waveWidthsMemo.map((width, idx) => (
                  <div key={idx} className="h-2 w-full bg-slate-200/50 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-[#1A73E8] to-[#1D9E75] transition-all duration-150 rounded-full"
                      style={{ width: `${width}%` }}
                    />
                  </div>
                ))}
              </div>
              <p className="text-[9px] font-mono text-center text-slate-400 mt-1">
                {isLocalCapturing ? 'Menangkap input audio suara...' : 'Gunakan MIC atau simulator di kanan'}
              </p>
            </div>
          </div>

        </aside>

        {/* Main Content Area (70% width) */}
        <main className="w-full lg:w-[70%] flex flex-col gap-6">
          
          {/* PREVIEW TRANSKRIPSI section */}
          <section className="bg-white border border-slate-100 border-l-4 border-l-[#1A73E8] rounded-2xl p-6 shadow-sm flex flex-col flex-1 min-h-[360px]">
            <h3 className="text-xs font-mono uppercase tracking-wider text-slate-400 mb-3 flex justify-between items-center">
              <span>Preview Transkripsi (10 Baris Terakhir)</span>
              <span className="text-[9px] bg-slate-100 text-slate-500 px-2 py-0.5 rounded uppercase font-bold tracking-wider">
                Log Live
              </span>
            </h3>
            
            {/* Live transcription text with blinking cursor */}
            <div 
              ref={previewContainerRef}
              className="flex-1 overflow-y-auto pr-2 mb-4 border border-slate-100 rounded-xl p-4 bg-slate-50/50 font-sans text-slate-700 text-base leading-relaxed"
            >
              {paragraphs.length === 0 ? (
                <div className="text-slate-400 italic text-center py-24 text-sm">
                  Belum ada suara terdeteksi. Silakan mulai berbicara atau ketik kalimat di bawah untuk mensimulasikan ucapan.
                </div>
              ) : (
                <div className="space-y-3">
                  {recentParagraphs.map((para, i) => (
                    <p 
                      key={i} 
                      className={i === recentParagraphs.length - 1 ? 'font-semibold text-slate-900' : 'text-slate-500'}
                    >
                      {para}
                      {i === recentParagraphs.length - 1 && (
                        <span className="text-[#1A73E8] font-black animate-pulse ml-1">|</span>
                      )}
                    </p>
                  ))}
                </div>
              )}
            </div>

            {/* Simulator Input Form */}
            <form onSubmit={handleSimulate} className="flex gap-3">
              <input
                type="text"
                value={simText}
                onChange={(e) => setSimText(e.target.value)}
                placeholder="Ketik kalimat pelajaran di sini untuk disimulasikan..."
                className="flex-1 px-4 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#1A73E8]/30 focus:border-[#1A73E8] transition-all bg-white"
              />
              <button
                type="submit"
                className="px-5 py-3 bg-[#1A73E8] hover:bg-[#1A73E8]/90 text-white rounded-xl font-bold text-sm transition-all flex items-center gap-1.5 shadow-sm active:scale-[0.98]"
              >
                Kirim <Send className="w-4 h-4" />
              </button>
            </form>
          </section>

          {/* Three stat cards in a row */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StatCard 
              title="Akurasi AI" 
              value={`${accuracy}%`} 
              subtext="Kualitas ucapan terdeteksi"
              icon={BarChart2} 
              colorClass="teal" 
            />
            <StatCard 
              title="Kecepatan Latensi" 
              value={`${latency} ms`} 
              subtext="Waktu proses STT"
              icon={Activity} 
              colorClass="blue" 
            />
            <StatCard 
              title="Kata Isyarat" 
              value={activeKeywords.length} 
              subtext="Kosakata BISINDO aktif"
              icon={Mic} 
              colorClass="purple" 
            />
          </section>

          {/* Button Buka Layar Siswa */}
          <section>
            <button 
              onClick={handleOpenStudentView}
              className="w-full py-4 bg-gradient-to-r from-[#1A73E8] to-[#1D9E75] hover:opacity-95 text-white font-bold rounded-xl flex items-center justify-center gap-2 shadow-md transition-all active:scale-[0.99]"
            >
              <Monitor className="w-5 h-5" /> Buka Layar Proyeksi Siswa (Infocus)
            </button>
          </section>

        </main>

      </div>
    </div>
  );
}
