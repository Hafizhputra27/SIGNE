import React, { useEffect, useRef } from 'react';

export default function SubtitleDisplay({ paragraphs, activeKeywords, theme = 'dark' }) {
  const containerRef = useRef(null);

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [paragraphs]);

  // Extract active word strings
  const keywordSet = new Set(activeKeywords.map((kw) => kw.word.toLowerCase()));

  const renderWord = (word, index) => {
    const cleaned = word.toLowerCase().replace(/[^a-z0-9]/g, '');
    const isKeyword = keywordSet.has(cleaned);
    
    if (isKeyword) {
      return (
        <span 
          key={index} 
          className="mx-1 px-3 py-0.5 rounded-full bg-brand-teal text-white font-semibold shadow-sm border border-brand-teal-light/20 transition-all duration-300 animate-pulse-glow"
        >
          {word}
        </span>
      );
    }
    return <span key={index} className="mx-1">{word}</span>;
  };

  const renderParagraph = (para, pIdx) => {
    // Split keeping spaces
    const words = para.split(/(\s+)/);
    return (
      <div 
        key={pIdx} 
        className={`mb-6 leading-relaxed tracking-wide transition-opacity duration-500 animate-fade-in ${
          pIdx === paragraphs.length - 1 
            ? 'opacity-100 font-medium' 
            : 'opacity-40 font-normal'
        }`}
        style={{ fontSize: '1.8rem', lineHeight: '2.8rem' }}
      >
        {words.map((word, wIdx) => {
          if (word.trim() === '') return word;
          return renderWord(word, wIdx);
        })}
      </div>
    );
  };

  const bgClass = theme === 'dark' ? 'bg-brand-dark text-brand-text-dark' : 'bg-white text-brand-text';
  const borderClass = theme === 'dark' ? 'border-brand-border-dark' : 'border-brand-border';

  return (
    <div 
      className={`flex-1 overflow-y-auto p-8 rounded-2xl border ${bgClass} ${borderClass} shadow-inner min-h-[250px] flex flex-col justify-end`}
      ref={containerRef}
    >
      <div className="max-h-full overflow-y-auto pr-2">
        {paragraphs.length === 0 ? (
          <div className="text-center py-16 text-brand-text-muted-dark animate-pulse font-sans text-xl">
            Mulai mengajar. Transkripsi suara Anda akan tampil di sini secara real-time...
          </div>
        ) : (
          paragraphs.map((para, idx) => renderParagraph(para, idx))
        )}
      </div>
    </div>
  );
}
