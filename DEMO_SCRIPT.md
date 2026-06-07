# SIGNE v1.5 — Demo Script & Verification Checklist

## Status Server
- **Backend:** `http://localhost:8000` ✅ Running (Whisper medium model loaded)
- **Frontend:** `http://localhost:5173` ✅ Running

## Quick Verification Commands

### 1. Backend API Tests
```bash
# Test MIC status
curl http://localhost:8000/api/mic/status

# Test BISINDO lookup
curl http://localhost:8000/api/bisindo/ekosistem
curl http://localhost:8000/api/bisindo/hewan
curl http://localhost:8000/api/bisindo/bilangan

# Test SIBI fallback
curl http://localhost:8000/api/bisindo/fotosintesis
curl http://localhost:8000/api/bisindo/gravitasi

# Test corrector
curl -X POST http://localhost:8000/api/session/start -H "Content-Type: application/json" -d '{"subject":"Biologi"}'
```

### 2. Static Assets
```bash
# SIBI photos
curl -I http://localhost:5173/sibi_letters/A.jpg
curl -I http://localhost:5173/sibi_letters/F.jpg

# BISINDO SVGs
curl -I http://localhost:5173/bisindo_images/ekosistem.svg
curl -I http://localhost:5173/bisindo_images/bilangan.svg
```

## Demo Script — "Pengantar Kecerdasan Buatan"

### Setup (Sebelum Demo)
1. Buka 3 tab browser:
   - Tab 1: `http://localhost:5173/` (Onboarding)
   - Tab 2: `http://localhost:5173/teacher` (Panel Guru)
   - Tab 3: `http://localhost:5173/student` (Layar Siswa)

2. Di Tab 1 (Onboarding):
   - Pastikan MIC terdeteksi ✅
   - Klik "Sambungkan ke infocus" ✅
   - Klik **"Mulai Sesi"**

3. Tab otomatis redirect ke `/teacher`

### Demo Flow (5 Menit)

**[0:00] Pembukaan**
Guru: "Halo semua, hari ini kita belajar tentang kecerdasan buatan"
→ Expected: BISINDO card "belajar" muncul (warna umum/abu)

**[0:30] Materi AI**
Guru: "Kecerdasan buatan atau AI adalah cabang ilmu komputer"
→ Expected: 
  - SIBI card: K-E-C-E-R-D-A-S-A-N B-U-A-T-A-N (auto-play)
  - SIBI card: A-I (auto-play)

**[1:00] Machine Learning**
Guru: "Machine learning adalah cara komputer belajar dari data"
→ Expected: SIBI card: D-A-T-A (auto-play)

**[1:30] Neural Network**
Guru: "Neural network atau jaringan saraf meniru otak manusia"
→ Expected: SIBI card: O-T-A-K (auto-play)

**[2:00] Ekosistem Digital**
Guru: "Dalam ekosistem digital, data adalah energi"
→ Expected: 
  - BISINDO card: "ekosistem" (warna hijau 🌿)
  - BISINDO card: "energi" (warna hijau 🌿)

**[2:30] Matematika AI**
Guru: "AI menggunakan bilangan dan pecahan untuk kalkulasi"
→ Expected:
  - BISINDO card: "bilangan" (warna biru 📐)
  - BISINDO card: "pecahan" (warna biru 📐)

**[3:00] Interaksi**
Guru: "Hewan dan tumbuhan dalam ekosistem berinteraksi"
→ Expected:
  - BISINDO card: "hewan" (hijau)
  - BISINDO card: "tumbuhan" (hijau)
  - BISINDO card: "ekosistem" (hijau)

**[3:30] SIBI Fallback**
Guru: "Gravitasi mempengaruhi orbit planet"
→ Expected:
  - SIBI card: G-R-A-V-I-T-A-S-I (auto-play)
  - SIBI card: O-R-B-I-T (auto-play)
  - BISINDO card: "planet" (hijau)

**[4:00] Koreksi**
Guru: "Foto sintesis adalah proses penting" (sengaja typo)
→ Expected: 
  - Corrector aktif → "fotosintesis"
  - SIBI card: F-O-T-O-S-I-N-T-E-S-I-S

**[4:30] Penutup**
Guru: "Terima kasih, sampai jumpa"
→ Expected: Text-only (tidak ada card)

**[5:00] Akhiri Sesi**
- Klik "Akhiri Sesi" di Teacher panel
- Sesi tersimpan di Riwayat

## Fallback Scenario (Kalau Ada Masalah)

| Masalah | Solusi |
|---|---|
| Whisper tidak transkripsi | Cek MIC terdeteksi, gunakan simulator input |
| Kartu tidak muncul | Cek kata ada di dictionary, gunakan mock mode |
| WebSocket disconnect | Auto-reconnect 1s→2s→4s→8s, tunggu saja |
| Gambar SVG tidak load | Refresh halaman, cek network tab |
| Latensi >150ms | Ganti ke model `small`, matikan noise reduction |

## Peran AI dalam SIGNE (Untuk Presentasi Juri)

```
Layer 1: Speech-to-Text (Whisper medium — 769M params)
  → Mengubah suara guru → teks Bahasa Indonesia

Layer 2: Keyword Extraction (TF-IDF + scikit-learn)
  → Menyaring kata tugas, menemukan kata kunci substantif

Layer 3: Fuzzy Matching (RapidFuzz — 85% threshold)
  → Menemukan kecocokan meski ada typo/variasi

Layer 4: Dictionary Corrector (Rule-based AI)
  → Memperbaiki typo umum (foto sintesis → fotosintesis)

Output: BISINDO pose / SIBI finger-spelling / Text-only
```

## Hardware Demo Checklist

- [ ] Laptop dengan RAM 16GB (ini laptop Anda ✅)
- [ ] USB Microphone tersedia (opsional, bisa pakai internal)
- [ ] Koneksi internet (hanya untuk download model pertama kali)
- [ ] Browser Chrome/Firefox/Safari
- [ ] Proyektor/Infocus (opsional, bisa pakai extend display)
- [ ] Battery > 50%

## Catatan Penting

1. **Whisper medium** butuh download ~1.5GB saat pertama kali run
2. **Preload model** sudah diaktifkan — tidak ada delay saat guru bicara
3. **100% offline** setelah model di-download — tidak perlu internet lagi
4. **Noise reduction** aktif — kurangi suara kipas/background
5. **Corrector** aktif — perbaiki typo otomatis
