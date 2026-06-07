import { useEffect, useRef } from 'react';
import { useSessionStore } from '../store/sessionStore';
import BISINDOGrid from '../components/BISINDOGrid';

export default function Student() {
  const { subject, paragraphs, activeKeywords } = useSessionStore();
  const subtitleContainerRef = useRef(null);

  // Sync state from Teacher tab via BroadcastChannel (same-device multi-window)
  useEffect(() => {
    const channel = new BroadcastChannel('signe_session_channel');
    // Request initial state from Teacher tab on mount
    channel.postMessage({ type: 'REQUEST_SYNC' });

    return () => {
      channel.close();
    };
  }, []);

  // Auto-scroll subtitle area to the latest text with smooth animation
  useEffect(() => {
    if (subtitleContainerRef.current) {
      subtitleContainerRef.current.scrollTo({
        top: subtitleContainerRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
  }, [paragraphs]);

  // Highlight the latest keyword in the subtitle display
  const latestKeywordWord = activeKeywords[0]?.word;

  const highlightLatestKeyword = (text, latestKeyword) => {
    if (!latestKeyword) return text;
    
    const cleanKeyword = latestKeyword.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!cleanKeyword) return text;

    // Split text by whitespace to preserve spacing and punctuation
    const words = text.split(/(\s+)/);
    
    return words.map((part, index) => {
      if (part.trim() === '') return part;
      
      const cleanWord = part.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (cleanWord === cleanKeyword) {
        return (
          <span
            key={index}
            className="inline-block px-3 py-0.5 rounded-full bg-[#1D9E75] text-white font-bold transition-all duration-300 scale-105 shadow-md mx-1 animate-pulse-glow"
          >
            {part}
          </span>
        );
      }
      return part;
    });
  };

  return (
    <div className="h-screen w-screen bg-[#111111] text-white flex flex-col p-8 overflow-hidden font-sans select-none">
      <style>{`
        @keyframes fadeInQuick {
          from {
            opacity: 0;
            transform: scale(0.96) translateY(8px);
          }
          to {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }
        .animate-fade-in-quick {
          animation: fadeInQuick 200ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        
        @keyframes pulseGlow {
          0%, 100% {
            box-shadow: 0 0 0 0px rgba(29, 158, 117, 0.4);
          }
          50% {
            box-shadow: 0 0 0 6px rgba(29, 158, 117, 0);
          }
        }
        .animate-pulse-glow {
          animation: pulseGlow 2s infinite;
        }

        /* Hide scrollbar for a clean screen projection */
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;  /* IE and Edge */
          scrollbar-width: none;  /* Firefox */
        }
      `}</style>

      {/* Top bar (approx 8% height) */}
      <header className="h-[8%] flex justify-between items-center border-b border-zinc-800 pb-3">
        <div className="flex items-center gap-3">
          <h2 className="text-2xl font-extrabold text-white tracking-widest">
            SIGNE
          </h2>
          <div className="h-4 w-px bg-zinc-800" />
          <span className="text-xs font-mono text-zinc-400 uppercase tracking-widest">
            Layar Proyeksi Siswa
          </span>
        </div>
        <div className="flex items-center gap-6">
          <div className="text-right">
            <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest">Mata Pelajaran</span>
            <p className="text-sm font-bold text-white capitalize">{subject || 'Biologi'}</p>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 bg-[#1D9E75]/10 border border-[#1D9E75]/30 rounded-full text-[#1D9E75] text-xs font-mono font-bold tracking-wider">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#1D9E75] opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#1D9E75]"></span>
            </span>
            LIVE
          </div>
        </div>
      </header>

      {/* Main layout container (remaining 92% height) split into 55% and 45% */}
      <main className="h-[92%] flex flex-col pt-6 gap-6">
        
        {/* Main subtitle area (top 55% of main, ~50.6% of screen) */}
        <section className="h-[52%] flex flex-col justify-between">
          <div className="flex-1 flex flex-col min-h-0">
            <span className="text-xs font-mono text-zinc-400 uppercase tracking-widest mb-3 block">
              TRANSKRIPSI LANGSUNG
            </span>
            <div 
              ref={subtitleContainerRef}
              className="flex-1 overflow-y-auto pr-2 no-scrollbar flex flex-col justify-end pb-2"
            >
              <div className="space-y-4">
                {paragraphs.length === 0 ? (
                  <div className="text-zinc-500 italic text-2xl font-medium text-left py-12">
                    Menunggu penjelasan dari guru...
                  </div>
                ) : (
                  paragraphs.map((para, idx) => (
                    <p 
                      key={idx} 
                      className={`text-[32px] font-bold leading-normal transition-all duration-300 ${
                        idx === paragraphs.length - 1 
                          ? 'text-white font-bold opacity-100 scale-100' 
                          : 'text-zinc-400 font-medium opacity-60'
                      }`}
                    >
                      {highlightLatestKeyword(para, latestKeywordWord)}
                    </p>
                  ))
                )}
              </div>
            </div>
          </div>
        </section>

        {/* BISINDO section (bottom 45% of main, ~41.4% of screen) */}
        <section className="h-[48%] flex flex-col border-t border-zinc-800 pt-5 min-h-0">
          <span className="text-xs font-mono text-zinc-400 uppercase tracking-widest mb-4 block">
            ISYARAT BISINDO — KATA KUNCI
          </span>
          
          <div className="flex-1 min-h-0 overflow-y-auto pb-2">
            <BISINDOGrid activeKeywords={activeKeywords} theme="dark" />
          </div>
        </section>

      </main>
    </div>
  );
}
