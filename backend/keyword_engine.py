import os
import re
from sklearn.feature_extraction.text import TfidfVectorizer
import numpy as np

class KeywordEngine:
    def __init__(self, stopwords_path=None, corpus_dir=None):
        current_dir = os.path.dirname(os.path.abspath(__file__))
        if stopwords_path is None:
            stopwords_path = os.path.join(current_dir, "data", "stopwords_id.txt")
        if corpus_dir is None:
            corpus_dir = os.path.join(current_dir, "data", "corpus")

        self.stopwords = self.load_stopwords(stopwords_path)
        self.corpus_dir = corpus_dir
        self.corpus = []
        self.vectorizer = None
        self.load_and_train()

    def load_stopwords(self, path):
        stopwords = set()
        try:
            if os.path.exists(path):
                with open(path, 'r', encoding='utf-8') as f:
                    for line in f:
                        word = line.strip().lower()
                        if word:
                            stopwords.add(word)
            else:
                print(f"Warning: Stopwords file not found at {path}")
        except Exception as e:
            print(f"Error loading stopwords: {e}")
        return list(stopwords)

    def load_and_train(self):
        # Let's create default files in corpus_dir if they don't exist
        os.makedirs(self.corpus_dir, exist_ok=True)
        
        default_corpus = {
            "biologi.txt": "ekosistem adalah hubungan timbal balik antara makhluk hidup dengan lingkungannya. Hewan dan tumbuhan berinteraksi memperebutkan makanan dan energi. Air udara tanah suhu cahaya matahari mempengaruhi kehidupan tumbuhan dan hewan di suatu wilayah. Fotosintesis adalah proses penting pada tumbuhan. Gravitasi mempengaruhi bumi matahari bulan bintang planet dan angkasa. Laut sungai gunung hutan lautan samudra pulau benua daratan membentuk permukaan bumi. Iklim cuaca musim hujan angin panas dingin dan atmosfer mempengaruhi kehidupan makhluk hidup.",
            "matematika.txt": "matematika mengajarkan bilangan pecahan penjumlahan pengurangan perkalian pembagian pecahan. Operasi aritmatika pada bilangan bulat positif dan negatif. Garis kurva titik sudut lingkaran segitiga persegi tabung bola kubus balok adalah bentuk geometri. Skala peta kompas arah utara selatan timur barat membantu navigasi.",
            "ipas.txt": "ilmu pengetahuan alam dan sosial atau ipas mempelajari energi listrik gaya gerak suhu udara tanah bumi dan luar angkasa. Orbit planet bumi matahari bulan bintang dan angkasa membentuk tata surya. Ruang waktu gravitasi dan gaya mempengaruhi gerak benda di alam semesta."
        }

        for filename, content in default_corpus.items():
            filepath = os.path.join(self.corpus_dir, filename)
            if not os.path.exists(filepath):
                try:
                    with open(filepath, 'w', encoding='utf-8') as f:
                        f.write(content)
                except Exception as e:
                    print(f"Error writing default corpus {filename}: {e}")

        # Read corpus files
        self.corpus = []
        try:
            for filename in os.listdir(self.corpus_dir):
                if filename.endswith(".txt"):
                    filepath = os.path.join(self.corpus_dir, filename)
                    with open(filepath, 'r', encoding='utf-8') as f:
                        self.corpus.append(f.read())
        except Exception as e:
            print(f"Error reading corpus directory: {e}")

        # Fallback if corpus empty
        if not self.corpus:
            self.corpus = list(default_corpus.values())

        # Fit TfidfVectorizer
        try:
            self.vectorizer = TfidfVectorizer(stop_words=self.stopwords, token_pattern=r'\b[a-zA-Z]{3,}\b')
            self.vectorizer.fit(self.corpus)
        except Exception as e:
            print(f"Error initializing TfidfVectorizer: {e}")
            self.vectorizer = None

    def extract_keywords(self, text: str, top_n: int = 5):
        if not text.strip():
            return []
        
        # Clean text
        text_clean = re.sub(r'[^a-zA-Z\s]', '', text.lower()).strip()
        
        if not self.vectorizer:
            # Fallback simple split and filter
            words = [w for w in text_clean.split() if w not in self.stopwords and len(w) >= 3]
            return list(dict.fromkeys(words))[:top_n]

        try:
            # Transform text
            tfidf_matrix = self.vectorizer.transform([text_clean])
            feature_names = self.vectorizer.get_feature_names_out()
            scores = tfidf_matrix.toarray()[0]
            
            # Sort indices by TF-IDF score descending
            sorted_indices = np.argsort(scores)[::-1]
            
            keywords = []
            for idx in sorted_indices:
                if scores[idx] > 0 and len(keywords) < top_n:
                    keywords.append(feature_names[idx])
            
            # Fallback: if no keywords found with positive TF-IDF score (e.g. out of vocabulary),
            # extract words that are not in stopwords
            if not keywords:
                words = [w for w in text_clean.split() if w not in self.stopwords and len(w) >= 3]
                keywords = list(dict.fromkeys(words))[:top_n]
                
            return keywords
        except Exception as e:
            print(f"Error extracting keywords: {e}")
            words = [w for w in text_clean.split() if w not in self.stopwords and len(w) >= 3]
            return list(dict.fromkeys(words))[:top_n]
