import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock, FileText, Trash2, Download, BookOpen } from 'lucide-react';

function getInitialSessions() {
  try {
    const raw = localStorage.getItem('signe_history');
    if (raw) {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {
    // ignore parse errors
  }
  return [];
}

export default function History() {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState(getInitialSessions);

  const formatDuration = (seconds) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const formatDate = (isoString) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoString;
    }
  };

  const handleDelete = (id) => {
    if (!window.confirm('Hapus sesi ini dari riwayat?')) return;
    const next = sessions.filter((s) => s.id !== id);
    setSessions(next);
    localStorage.setItem('signe_history', JSON.stringify(next));
  };

  const handleDownload = (session) => {
    const blob = new Blob(
      [
        `SIGNE — Riwayat Sesi\n`,
        `========================\n\n`,
        `ID Sesi     : ${session.id}\n`,
        `Mata Pelajaran: ${session.subject || 'Umum'}\n`,
        `Tanggal     : ${formatDate(session.timestamp)}\n`,
        `Durasi      : ${formatDuration(session.duration)}\n`,
        `Jumlah Kata : ${session.wordCount || 0}\n\n`,
        `--- Transkripsi ---\n\n`,
        session.transcript || '',
      ],
      { type: 'text/plain' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `signe-${session.id}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-50/40 via-white to-white text-[#1A1A1A]">
      <div className="max-w-[640px] mx-auto px-6 py-10">
        
        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <button
            onClick={() => navigate('/')}
            className="w-9 h-9 rounded-full border border-[#E0E0DC] bg-white flex items-center justify-center hover:bg-[#F5F5F3] transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-[#5F5E5A]" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-[#1A1A1A]">Riwayat Sesi</h1>
            <p className="text-xs text-[#5F5E5A]">Daftar sesi pembelajaran yang telah tersimpan</p>
          </div>
        </div>

        {/* Session List */}
        {sessions.length === 0 ? (
          <div className="bg-white border border-[#E0E0DC] rounded-2xl p-10 text-center shadow-sm">
            <div className="w-14 h-14 rounded-full bg-[#E8F4FD] text-[#1A73E8] flex items-center justify-center mx-auto mb-4">
              <FileText className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-[#1A1A1A] mb-1">Belum ada riwayat sesi</p>
            <p className="text-xs text-[#5F5E5A] max-w-xs mx-auto leading-relaxed">
              Riwayat transkripsi akan muncul di sini setelah Anda menyelesaikan sesi mengajar.
            </p>
            <button
              onClick={() => navigate('/')}
              className="mt-5 px-5 py-2 bg-[#1A73E8] hover:bg-[#1557B0] text-white rounded-xl text-sm font-semibold transition-colors"
            >
              Kembali ke Beranda
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {sessions.map((session) => (
              <div
                key={session.id}
                className="bg-white border border-[#E0E0DC] rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E8F4FD] text-[#1A73E8] text-[10px] font-bold uppercase tracking-wider">
                        <BookOpen className="w-3 h-3" />
                        {session.subject || 'Umum'}
                      </span>
                    </div>
                    <p className="text-xs text-[#5F5E5A] flex items-center gap-1.5 mb-3">
                      <Calendar className="w-3.5 h-3.5" />
                      {formatDate(session.timestamp)}
                    </p>
                    <div className="flex items-center gap-4 text-xs text-[#5F5E5A]">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {formatDuration(session.duration)}
                      </span>
                      <span className="flex items-center gap-1">
                        <FileText className="w-3.5 h-3.5" />
                        {session.wordCount || 0} kata
                      </span>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      onClick={() => handleDownload(session)}
                      className="w-8 h-8 rounded-lg border border-[#E0E0DC] bg-white flex items-center justify-center hover:bg-[#E8F4FD] hover:border-[#1A73E8]/30 transition-colors"
                      title="Unduh transkripsi"
                    >
                      <Download className="w-4 h-4 text-[#1A73E8]" />
                    </button>
                    <button
                      onClick={() => handleDelete(session.id)}
                      className="w-8 h-8 rounded-lg border border-[#E0E0DC] bg-white flex items-center justify-center hover:bg-[#FCEBEB] hover:border-[#A32D2D]/30 transition-colors"
                      title="Hapus sesi"
                    >
                      <Trash2 className="w-4 h-4 text-[#A32D2D]" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
