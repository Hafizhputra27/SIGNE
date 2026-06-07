import { create } from 'zustand';

export const useSessionStore = create((set, get) => {
  let ws = null;
  let timerInterval = null;

  return {
    // Session state
    isActive: false,
    activeSessionId: null,
    subject: '',
    duration: 0,
    micConnected: false,
    latency: 0,
    accuracy: 100,
    sessionHistory: [],
    
    // Transcription and Sign translation state
    rawTranscript: '',
    paragraphs: [],
    activeKeywords: [], // [{ word, image_url, timestamp, id }]
    activeKeywordText: '', // string containing space-separated lowercase active keywords
    
    // Connection State
    isWsConnected: false,
    isLocalCapturing: false,
    
    // Actions
    setMicConnected: (connected) => set({ micConnected: connected }),
    
    startSession: async (subject = 'Umum') => {
      try {
        const response = await fetch('http://localhost:8000/api/session/start', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ subject }),
        });
        const data = await response.json();
        
        if (data.session_id) {
          set({
            isActive: true,
            activeSessionId: data.session_id,
            subject: data.subject,
            duration: 0,
            rawTranscript: '',
            paragraphs: [],
            activeKeywords: [],
            activeKeywordText: '',
          });

          // Start duration timer
          if (timerInterval) clearInterval(timerInterval);
          timerInterval = setInterval(() => {
            set((state) => ({ duration: state.duration + 1 }));
          }, 1000);

          // Initialize WebSocket connection
          get().connectWebSocket();
          return true;
        }
      } catch (err) {
        console.error('Failed to start session on backend:', err);
        // Fallback for demo if backend is offline
        const mockSessionId = `mock_sess_${Date.now()}`;
        set({
          isActive: true,
          activeSessionId: mockSessionId,
          subject,
          duration: 0,
          rawTranscript: '',
          paragraphs: [],
          activeKeywords: [],
          activeKeywordText: '',
        });
        if (timerInterval) clearInterval(timerInterval);
        timerInterval = setInterval(() => {
          set((state) => ({ duration: state.duration + 1 }));
        }, 1000);
        return true;
      }
      return false;
    },
    
    endSession: async () => {
      const { activeSessionId, duration, rawTranscript, subject } = get();
      if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
      }
      
      // Close WebSocket
      get().disconnectWebSocket();

      if (rawTranscript.trim()) {
        const sessionSummary = {
          id: activeSessionId || `sess_${Date.now()}`,
          subject,
          duration,
          transcript: rawTranscript,
          timestamp: new Date().toISOString(),
          wordCount: rawTranscript.split(/\s+/).filter(Boolean).length
        };

        // Save to localStorage history
        const savedHistory = JSON.parse(localStorage.getItem('signe_history') || '[]');
        localStorage.setItem('signe_history', JSON.stringify([sessionSummary, ...savedHistory]));
      }

      try {
        if (activeSessionId && !activeSessionId.startsWith('mock_')) {
          await fetch('http://localhost:8000/api/session/end', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ session_id: activeSessionId }),
          });
        }
      } catch (err) {
        console.error('Failed to end session on backend:', err);
      }

      set({
        isActive: false,
        activeSessionId: null,
        isLocalCapturing: false,
      });
    },

    connectWebSocket: () => {
      if (ws) {
        ws.close();
      }

      const socketUrl = 'ws://localhost:8000/ws/stream';
      console.log('Connecting to WebSocket:', socketUrl);
      
      ws = new WebSocket(socketUrl);

      ws.onopen = () => {
        console.log('WebSocket connected');
        set({ isWsConnected: true });
        
        // Request local capture on backend automatically
        try {
          ws.send(JSON.stringify({ command: 'start_local_capture' }));
          set({ isLocalCapturing: true });
        } catch (err) {
          console.error('Failed to send start command on socket open:', err);
        }
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          
          if (data.text) {
            set((state) => {
              const cleanedText = data.text.trim();
              const newRaw = state.rawTranscript 
                ? `${state.rawTranscript} ${cleanedText}` 
                : cleanedText;
              
              // Partition transcripts into paragraphs/blocks of sentences
              let newParagraphs = [...state.paragraphs];
              if (newParagraphs.length === 0 || newParagraphs[newParagraphs.length - 1].length > 150) {
                newParagraphs.push(cleanedText);
              } else {
                newParagraphs[newParagraphs.length - 1] += ` ${cleanedText}`;
              }

              // Process keywords and assign unique IDs for animations
              const incomingKeywords = data.keywords || [];
              const mappedNewKeywords = incomingKeywords.map((kw) => ({
                word: kw.word,
                display_mode: kw.display_mode || 'bisindo',
                image_url: kw.image_url,
                letters: kw.letters,
                image_prefix: kw.image_prefix,
                image_suffix: kw.image_suffix,
                category: kw.category || 'umum',
                id: `${kw.word}_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
                timestamp: Date.now()
              }));

              // Keep a rolling buffer of 6 active keywords for the student grid
              // Newest keywords are placed at the start
              const combinedKeywords = [...mappedNewKeywords, ...state.activeKeywords].slice(0, 6);

              // Set the text of active keywords to match for styling
              const keywordWords = incomingKeywords.map(k => k.word.toLowerCase());

              return {
                rawTranscript: newRaw,
                paragraphs: newParagraphs,
                activeKeywords: combinedKeywords,
                activeKeywordText: keywordWords.join(' '),
                latency: data.latency_ms || 120,
                accuracy: data.accuracy_pct || 98
              };
            });
          } else if (data.status === 'local_capture_started') {
            set({ isLocalCapturing: data.success });
          }
        } catch (err) {
          console.error('Error handling WebSocket message:', err);
        }
      };

      ws.onclose = () => {
        console.log('WebSocket disconnected');
        set({ isWsConnected: false, isLocalCapturing: false });
      };

      ws.onerror = (err) => {
        console.error('WebSocket error:', err);
      };
    },

    disconnectWebSocket: () => {
      if (ws) {
        try {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ command: 'stop_local_capture' }));
          }
        } catch (e) {}
        ws.close();
        ws = null;
      }
      set({ isWsConnected: false, isLocalCapturing: false });
    },

    simulateLiveInput: (text) => {
      const mockBisindo = [
        { word: 'ekosistem', display_mode: 'bisindo', image_url: '/bisindo_images/ekosistem.svg' },
        { word: 'belajar', display_mode: 'bisindo', image_url: '/bisindo_images/belajar.svg' },
        { word: 'hewan', display_mode: 'bisindo', image_url: '/bisindo_images/hewan.svg' },
        { word: 'tumbuhan', display_mode: 'bisindo', image_url: '/bisindo_images/tumbuhan.svg' },
        { word: 'air', display_mode: 'bisindo', image_url: '/bisindo_images/air.svg' },
        { word: 'udara', display_mode: 'bisindo', image_url: '/bisindo_images/udara.svg' },
        { word: 'tanah', display_mode: 'bisindo', image_url: '/bisindo_images/tanah.svg' },
        { word: 'makanan', display_mode: 'bisindo', image_url: '/bisindo_images/makanan.svg' },
        { word: 'energi', display_mode: 'bisindo', image_url: '/bisindo_images/energi.svg' },
        { word: 'listrik', display_mode: 'bisindo', image_url: '/bisindo_images/listrik.svg' },
        { word: 'penjumlahan', display_mode: 'bisindo', image_url: '/bisindo_images/penjumlahan.svg' },
        { word: 'cahaya', display_mode: 'bisindo', image_url: '/bisindo_images/cahaya.svg' },
        { word: 'suhu', display_mode: 'bisindo', image_url: '/bisindo_images/suhu.svg' },
        { word: 'gerak', display_mode: 'bisindo', image_url: '/bisindo_images/gerak.svg' },
        { word: 'gaya', display_mode: 'bisindo', image_url: '/bisindo_images/gaya.svg' },
        { word: 'bilangan', display_mode: 'bisindo', image_url: '/bisindo_images/bilangan.svg' },
        { word: 'pengurangan', display_mode: 'bisindo', image_url: '/bisindo_images/pengurangan.svg' },
        { word: 'perkalian', display_mode: 'bisindo', image_url: '/bisindo_images/perkalian.svg' },
        { word: 'pembagian', display_mode: 'bisindo', image_url: '/bisindo_images/pembagian.svg' },
        { word: 'pecahan', display_mode: 'bisindo', image_url: '/bisindo_images/pecahan.svg' },
        { word: 'makhluk', display_mode: 'bisindo', image_url: '/bisindo_images/makhluk.svg' },
        { word: 'bumi', display_mode: 'bisindo', image_url: '/bisindo_images/bumi.svg' },
        { word: 'matahari', display_mode: 'bisindo', image_url: '/bisindo_images/matahari.svg' }
      ];

      const mockSibi = [
        { word: 'fotosintesis', display_mode: 'sibi', letters: ['F','O','T','O','S','I','N','T','E','S','I','S'], image_prefix: '/sibi_letters/' },
        { word: 'gravitasi', display_mode: 'sibi', letters: ['G','R','A','V','I','T','A','S','I'], image_prefix: '/sibi_letters/' },
        { word: 'orbit', display_mode: 'sibi', letters: ['O','R','B','I','T'], image_prefix: '/sibi_letters/' },
        { word: 'atmosfer', display_mode: 'sibi', letters: ['A','T','M','O','S','F','E','R'], image_prefix: '/sibi_letters/' },
        { word: 'iklim', display_mode: 'sibi', letters: ['I','K','L','I','M'], image_prefix: '/sibi_letters/' },
        { word: 'cuaca', display_mode: 'sibi', letters: ['C','U','A','C','A'], image_prefix: '/sibi_letters/' }
      ];

      const allMocks = [...mockBisindo, ...mockSibi];
      const matched = [];
      const textLower = text.toLowerCase();
      allMocks.forEach(kw => {
        if (textLower.includes(kw.word)) {
          matched.push(kw);
        }
      });

      const latency_ms = Math.floor(Math.random() * 40) + 80;
      const accuracy_pct = 96 + Math.floor(Math.random() * 4);

      set((state) => {
        const cleanedText = text.trim();
        const newRaw = state.rawTranscript ? `${state.rawTranscript} ${cleanedText}` : cleanedText;
        
        let newParagraphs = [...state.paragraphs];
        if (newParagraphs.length === 0 || newParagraphs[newParagraphs.length - 1].length > 150) {
          newParagraphs.push(cleanedText);
        } else {
          newParagraphs[newParagraphs.length - 1] += ` ${cleanedText}`;
        }

        const mappedNewKeywords = matched.map((kw) => ({
          word: kw.word,
          display_mode: kw.display_mode || 'bisindo',
          image_url: kw.image_url,
          letters: kw.letters,
          image_prefix: kw.image_prefix,
          image_suffix: kw.image_suffix,
          category: kw.category || 'umum',
          id: `${kw.word}_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
          timestamp: Date.now()
        }));

        const combinedKeywords = [...mappedNewKeywords, ...state.activeKeywords].slice(0, 6);
        const keywordWords = matched.map(k => k.word.toLowerCase());

        return {
          rawTranscript: newRaw,
          paragraphs: newParagraphs,
          activeKeywords: combinedKeywords,
          activeKeywordText: keywordWords.join(' '),
          latency: latency_ms,
          accuracy: accuracy_pct
        };
      });
    }
  };
});

// Cross-tab state synchronization via BroadcastChannel for dual-screen setup
let isSyncing = false;
const channel = typeof window !== 'undefined' ? new BroadcastChannel('signe_session_channel') : null;

if (channel) {
  channel.onmessage = (event) => {
    const { type, state } = event.data;
    if (type === 'STATE_UPDATE') {
      isSyncing = true;
      useSessionStore.setState(state);
      isSyncing = false;
    } else if (type === 'REQUEST_SYNC') {
      const currentState = useSessionStore.getState();
      // Send current state back to the requesting tab
      channel.postMessage({
        type: 'STATE_UPDATE',
        state: {
          isActive: currentState.isActive,
          activeSessionId: currentState.activeSessionId,
          subject: currentState.subject,
          duration: currentState.duration,
          micConnected: currentState.micConnected,
          latency: currentState.latency,
          accuracy: currentState.accuracy,
          rawTranscript: currentState.rawTranscript,
          paragraphs: currentState.paragraphs,
          activeKeywords: currentState.activeKeywords,
          activeKeywordText: currentState.activeKeywordText,
          isWsConnected: currentState.isWsConnected,
          isLocalCapturing: currentState.isLocalCapturing,
        }
      });
    }
  };

  // Subscribe to changes in the store to broadcast them to other tabs
  useSessionStore.subscribe((state) => {
    if (isSyncing) return;
    channel.postMessage({
      type: 'STATE_UPDATE',
      state: {
        isActive: state.isActive,
        activeSessionId: state.activeSessionId,
        subject: state.subject,
        duration: state.duration,
        micConnected: state.micConnected,
        latency: state.latency,
        accuracy: state.accuracy,
        rawTranscript: state.rawTranscript,
        paragraphs: state.paragraphs,
        activeKeywords: state.activeKeywords,
        activeKeywordText: state.activeKeywordText,
        isWsConnected: state.isWsConnected,
        isLocalCapturing: state.isLocalCapturing,
      }
    });
  });
}

