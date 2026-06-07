import { useState, useEffect, useRef } from 'react';

export default function BISINDOGrid({ activeKeywords, theme = 'dark' }) {
  // Pad to 6 slots
  const slots = [...activeKeywords];
  while (slots.length < 6) {
    slots.push(null);
  }

  const bgGrid = theme === 'dark' ? 'bg-brand-dark/40' : 'bg-gray-100/50';

  return (
    <div className={`grid grid-cols-2 md:grid-cols-3 gap-5 p-2 rounded-2xl ${bgGrid}`}>
      {slots.map((item, idx) => {
        if (!item) {
          return (
            <div
              key={`empty-${idx}`}
              className={`rounded-xl border border-dashed flex flex-col items-center justify-center transition-all duration-300 h-full min-h-[260px] ${
                theme === 'dark'
                  ? 'border-gray-700/30 bg-gray-900/20 text-gray-500/30'
                  : 'border-gray-200/40 bg-white/20 text-gray-400/30'
              }`}
            >
              <div className="w-10 h-10 border-2 border-current rounded-full flex items-center justify-center border-dashed opacity-40">
                <span className="text-lg font-mono">{idx + 1}</span>
              </div>
              <span className="text-xs font-mono mt-3 uppercase tracking-wider opacity-40">Slot Kosong</span>
            </div>
          );
        }

        const isMostRecent = idx === 0;
        const mode = item.display_mode || 'bisindo';

        // Mode: BISINDO word-level (single image)
        if (mode === 'bisindo') {
          const catColor = item.category === 'matematika' ? 'border-brand-blue bg-blue-50 ring-blue-200/40' : item.category === 'umum' ? 'border-brand-gray bg-gray-50 ring-gray-200/40' : 'border-brand-teal bg-teal-50 ring-teal-200/40';
          const badgeColor = item.category === 'matematika' ? 'bg-brand-blue text-white' : item.category === 'umum' ? 'bg-brand-gray text-white' : 'bg-brand-teal text-white';
          return (
            <div
              key={item.id}
              className={`rounded-xl border p-4 flex flex-col items-center justify-between transition-all duration-300 animate-fade-in h-full min-h-[260px] ${
                isMostRecent
                  ? `${catColor} ring-4 scale-[1.02] shadow-md`
                  : theme === 'dark'
                    ? 'border-gray-700 bg-gray-900 text-white hover:border-gray-600'
                    : 'border-gray-200 bg-white text-gray-900 hover:shadow-sm'
              }`}
            >
              <div className="w-full flex justify-between items-center">
                <span className={`text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full ${
                  isMostRecent ? badgeColor : 'bg-gray-100 text-gray-500'
                }`}>
                  {isMostRecent ? 'Terbaru' : `Isyarat ${idx + 1}`}
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 bg-emerald-50 text-emerald-700 rounded-full border border-emerald-100">BISINDO</span>
              </div>

              <div className="w-24 h-24 my-2 flex items-center justify-center rounded-lg overflow-hidden p-1 relative bg-gray-50">
                <img
                  src={item.image_url}
                  alt={`BISINDO ${item.word}`}
                  onError={(e) => { 
                    e.target.style.display = 'none'; 
                    e.target.nextElementSibling.style.display = 'flex';
                  }}
                  className="absolute inset-0 w-full h-full object-contain p-1"
                />
                <div className="hidden absolute inset-0 w-full h-full items-center justify-center">
                  <span className="text-3xl font-bold text-gray-300">{item.word[0].toUpperCase()}</span>
                </div>
              </div>

              <div className="text-center w-full">
                <p className={`text-lg font-bold capitalize truncate tracking-wide ${isMostRecent ? 'text-gray-900' : ''}`}>
                  {item.word}
                </p>
                <p className="text-[9px] font-mono opacity-55 uppercase tracking-wider">{item.category || 'umum'}</p>
              </div>
            </div>
          );
        }

        // Mode: SIBI finger-spelling (sequence of letters)
        if (mode === 'sibi') {
          return (
            <SibiCard
              key={item.id}
              item={item}
              idx={idx}
              isMostRecent={isMostRecent}
              theme={theme}
            />
          );
        }

        return null;
      })}
    </div>
  );
}

function SibiCard({ item, idx, isMostRecent, theme }) {
  const letters = item.letters || [];
  const prefix = item.image_prefix || '/sibi_letters/';
  const suffix = item.image_suffix || '.jpg';
  const [activeIndex, setActiveIndex] = useState(0);
  const isPlayingRef = useRef(true);
  const indexRef = useRef(0);

  // Auto-play sequence: cycle through letters every 0.8s when card is most recent
  useEffect(() => {
    if (!isMostRecent || letters.length <= 1) return;
    isPlayingRef.current = true;
    const interval = setInterval(() => {
      if (!isPlayingRef.current) return;
      indexRef.current = (indexRef.current + 1) % letters.length;
      setActiveIndex(indexRef.current);
    }, 800);
    return () => clearInterval(interval);
  }, [isMostRecent, letters.length]);

  return (
    <div
      className={`rounded-xl border p-3 flex flex-col items-center justify-between transition-all duration-300 animate-fade-in h-full min-h-[260px] ${
        isMostRecent
          ? 'border-brand-blue bg-blue-50 ring-4 ring-blue-200/40 scale-[1.02] shadow-md'
          : theme === 'dark'
            ? 'border-brand-border-dark bg-brand-dark-card text-brand-text-dark'
            : 'border-brand-border/60 bg-white text-brand-text'
      }`}
    >
      <div className="w-full flex justify-between items-center">
        <span className={`text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full ${
          isMostRecent ? 'bg-brand-blue text-white' : 'bg-brand-gray-light text-brand-text-muted'
        }`}>
          {isMostRecent ? 'Terbaru' : `Isyarat ${idx + 1}`}
        </span>
        <span className="text-[10px] font-mono px-1.5 py-0.5 bg-blue-50 text-blue-700 rounded-full border border-blue-100">SIBI</span>
      </div>

      {/* Word label */}
      <p className={`text-base font-bold capitalize truncate tracking-wide text-center w-full ${isMostRecent ? 'text-brand-blue' : ''}`}>
        {item.word}
      </p>

      {/* Active letter image (large) */}
      <div className="w-20 h-20 flex items-center justify-center rounded-lg bg-gray-50 border border-gray-100 overflow-hidden relative">
        <img
          src={`${prefix}${letterToFilename(letters[activeIndex] || 'A', suffix)}`}
          alt={`SIBI huruf ${letters[activeIndex]}`}
          className="w-full h-full object-contain p-0.5 absolute inset-0"
          onError={(e) => { 
            e.target.style.display = 'none'; 
            e.target.nextElementSibling.style.display = 'flex';
          }}
        />
        <div className="hidden absolute inset-0 w-full h-full items-center justify-center">
          <span className="text-2xl font-bold text-gray-300">{letters[activeIndex]}</span>
        </div>
      </div>

      {/* Letter grid (clickable, horizontal scroll) */}
      <div className="flex overflow-x-auto justify-start gap-1.5 w-full px-1 pb-1 scrollbar-hide">
        {letters.map((letter, i) => (
          <button
            key={i}
            onClick={() => {
              setActiveIndex(i);
              indexRef.current = i;
              isPlayingRef.current = false;
            }}
            className={`w-8 h-8 rounded-md flex-shrink-0 flex items-center justify-center text-[10px] font-bold transition-all ${
              i === activeIndex
                ? 'bg-brand-blue text-white shadow-sm scale-110'
                : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
            }`}
          >
            {letter}
          </button>
        ))}
      </div>
    </div>
  );
}

function letterToFilename(letter, suffix = ".jpg") {
  return `${letter}${suffix}`;
}
