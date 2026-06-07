import json
import os
from rapidfuzz import fuzz, process

# Letters available in our SIBI dataset (J and Z are missing)
AVAILABLE_SIBI_LETTERS = set("ABCDEFGHIKLMNOPQRSTUVWXY")

class BisindoDB:
    def __init__(self, dict_path=None):
        if dict_path is None:
            current_dir = os.path.dirname(os.path.abspath(__file__))
            dict_path = os.path.join(current_dir, "data", "bisindo_dict.json")
        self.dict_path = dict_path
        self.dictionary = []
        self.word_map = {}
        self.load_dict()

    def load_dict(self):
        try:
            if os.path.exists(self.dict_path):
                with open(self.dict_path, 'r', encoding='utf-8') as f:
                    self.dictionary = json.load(f)
            else:
                print(f"Warning: Dictionary file not found at {self.dict_path}")
                self.dictionary = []
        except Exception as e:
            print(f"Error loading dictionary: {e}")
            self.dictionary = []
        
        # Build word -> entry map for fast exact lookup
        self.word_map = {}
        for item in self.dictionary:
            if "word" in item:
                self.word_map[item["word"].lower()] = item

    def lookup(self, word: str, threshold: float = 75.0):
        """
        Looks up a word. Returns BISINDO entry, SIBI fallback, or None.
        """
        if not self.dictionary:
            return self._fallback_sibi(word)
        
        word_clean = word.strip().lower()
        if not word_clean:
            return None

        # 1. Exact match
        if word_clean in self.word_map:
            return self.word_map[word_clean]

        # 2. Fuzzy match against all dictionary words
        words = [item['word'] for item in self.dictionary]
        result = process.extractOne(word_clean, words, scorer=fuzz.WRatio)
        if result:
            match, score, idx = result
            if score >= threshold:
                return self.dictionary[idx]
        
        # 3. Fallback to SIBI finger-spelling
        return self._fallback_sibi(word_clean)

    def _fallback_sibi(self, word: str):
        """
        Convert word to SIBI finger-spelling if all letters are available.
        Skip J and Z (not in dataset).
        """
        letters = list(word.upper())
        # Check if all letters are available in SIBI dataset
        filtered = [l for l in letters if l.isalpha()]
        
        # If any letter is J or Z, skip SIBI fallback (text-only)
        unavailable = set(filtered) - AVAILABLE_SIBI_LETTERS
        if unavailable:
            return {
                "word": word,
                "display_mode": "text_only",
                "reason": f"Letters not available: {', '.join(sorted(unavailable))}",
                "found": False
            }
        
        return {
            "word": word,
            "display_mode": "sibi",
            "letters": filtered,
            "image_prefix": "/sibi_letters/",
            "image_suffix": ".jpg",
            "found": True
        }
