"""
Dictionary Corrector for SIGNE STT output.
Fixes common transcription errors and typos for Indonesian academic terms.
"""

# Common STT errors for academic vocabulary
# Format: typo/variation -> correct word
CORRECTIONS = {
    # Biology
    "foto sintesis": "fotosintesis",
    "foto sintetis": "fotosintesis",
    "eco sistem": "ekosistem",
    "eko sistem": "ekosistem",
    "mata hari": "matahari",
    "makhluk hidup": "makhluk",
    "ruang angkasa": "angkasa",
    "iklim cuaca": "iklim",
    "tumbu han": "tumbuhan",
    "tumbu an": "tumbuhan",
    "he wan": "hewan",
    "energi listrik": "listrik",
    "cahaya matahari": "cahaya",
    "panas dingin": "panas",
    "bumi planet": "bumi",
    "lautan samudra": "laut",
    
    # Mathematics
    "bilangan pecahan": "pecahan",
    "pen jumlahan": "penjumlahan",
    "peng urangan": "pengurangan",
    "per kalian": "perkalian",
    "pem ba gian": "pembagian",
    "segi tiga": "segitiga",
    "lingka ran": "lingkaran",
    "per se gi": "persegi",
    "ku bus": "kubus",
    "ba lok": "balok",
    "ta bung": "tabung",
    "garis lurus": "garis",
    "titik sudut": "titik",
    
    # General / Umum
    "pelajaran hari": "belajar",
    "belajar hari": "belajar",
    "pengantar kecerdasan buatan": "kecerdasan buatan",
    "kecerdasan buatan ai": "kecerdasan buatan",
    "artificial intelligence": "kecerdasan buatan",
    "ai kecerdasan": "kecerdasan buatan",
    "machine learning": "pembelajaran mesin",
    "deep learning": "pembelajaran mendalam",
    "neural network": "jaringan saraf",
    "data set": "dataset",
    "training model": "pelatihan model",
    "model ai": "model",
    "algoritma machine": "algoritma",
    
    # IPAS / Geography
    "arah mata angin": "arah",
    "utara selatan": "utara",
    "timur barat": "timur",
    "kompas arah": "kompas",
    "skala peta": "skala",
    "peta kompas": "peta",
    
    # Physics / Energy
    "gaya gravitasi": "gravitasi",
    "gravitasi bumi": "gravitasi",
    "orbit planet": "orbit",
    "atmosfer bumi": "atmosfer",
    "udara atmosfer": "atmosfer",
    "gerak gaya": "gerak",
    "listrik energi": "energi",
    
    # Common split words
    "penjelasan tentang": "tentang",
    "contoh dari": "contoh",
    "definisi dari": "definisi",
    "arti dari": "arti",
    "maksud dari": "maksud",
}

# Build ordered correction list (longer phrases first to avoid partial matches)
_CORRECTION_ITEMS = sorted(CORRECTIONS.items(), key=lambda x: len(x[0]), reverse=True)


def correct_spelling(text: str) -> str:
    """
    Apply dictionary-based corrections to STT output.
    Fixes common typos, split words, and academic terminology errors.
    """
    if not text or not isinstance(text, str):
        return text
    
    text_lower = text.lower()
    
    for wrong, right in _CORRECTION_ITEMS:
        if wrong in text_lower:
            # Replace preserving original case pattern where possible
            text = text.replace(wrong, right)
            text_lower = text.lower()
    
    return text
