const { useRef, useEffect, useState } = React;

const getBaseURL = () => {
  const currentURL = new URL(window.location.href);
  let hostname = currentURL.hostname;
  hostname = hostname.replace('-web', '-moshi-web');
  const wsProtocol = currentURL.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${wsProtocol}//${hostname}/ws`; 
}

// Configuración de los 5 modos creativos
const MODES = {
  story: {
    id: 'story',
    name: '🎭 Story Mixer',
    icon: '🎭',
    description: 'Cuenta una historia y la IA la continúa en voz y texto',
    placeholder: 'Empieza a contar tu historia...',
    color: 'from-purple-500 to-pink-500',
    llmMode: 'story'
  },
  lyrics: {
    id: 'lyrics',
    name: '🎵 Lyric Lab',
    icon: '🎵',
    description: 'Crea letras de canciones con ayuda de la IA',
    placeholder: 'Tema de la canción...',
    color: 'from-blue-500 to-cyan-500',
    llmMode: 'creative'
  },
  debate: {
    id: 'debate',
    name: '🗣️ Debate Arena',
    icon: '🗣️',
    description: 'Practica debates: tú hablas, la IA contra-argumenta en texto',
    placeholder: 'Tu argumento...',
    color: 'from-red-500 to-orange-500',
    llmMode: 'debate'
  },
  language: {
    id: 'language',
    name: '📚 Language Fusion',
    icon: '📚',
    description: 'Practica idiomas: habla y recibe correcciones en texto',
    placeholder: 'Habla en el idioma que estás aprendiendo...',
    color: 'from-green-500 to-emerald-500',
    llmMode: 'language'
  },
  brainstorm: {
    id: 'brainstorm',
    name: '💭 Idea Storm',
    icon: '💭',
    description: 'Brainstorming: menciona un tema y recibe múltiples ideas',
    placeholder: 'Tema para brainstorming...',
    color: 'from-yellow-500 to-amber-500',
    llmMode: 'brainstorm'
  }
};

const App = () => {
  // Mic Input
  const [recorder, setRecorder] = useState(null);
  const [amplitude, setAmplitude] = useState(0);

  // Audio playback
  const [audioContext] = useState(() => new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 48000 }));
  const sourceNodeRef = useRef(null);
  const scheduledEndTimeRef = useRef(0);
  const decoderRef = useRef(null);

  // WebSocket
  const socketRef = useRef(null);

  // UI State
  const [warmupComplete, setWarmupComplete] = useState(false);
  const [currentMode, setCurrentMode] = useState(MODES.story);
  const [messages, setMessages] = useState([]);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [userInput, setUserInput] = useState('');

  // LocalStorage para guardar conversaciones
  useEffect(() => {
    const saved = localStorage.getItem(`creativoice_${currentMode.id}`);
    if (saved) {
      setMessages(JSON.parse(saved));
    } else {
      setMessages([]);
    }
  }, [currentMode]);

  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem(`creativoice_${currentMode.id}`, JSON.stringify(messages));
    }
  }, [messages, currentMode]);

  // Mic Input: start the Opus recorder
  const startRecording = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

    const recorder = new Recorder({
      encoderPath: "https://cdn.jsdelivr.net/npm/opus-recorder@latest/dist/encoderWorker.min.js",
      streamPages: true,
      encoderApplication: 2049,
      encoderFrameSize: 80,
      encoderSampleRate: 24000,
      maxFramesPerPage: 1,
      numberOfChannels: 1,
    });

    recorder.ondataavailable = async (arrayBuffer) => {
      if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
        await socketRef.current.send(arrayBuffer);
      }
    };

    recorder.start().then(() => {
      console.log("Recording started");
      setRecorder(recorder);
    });

    // Amplitude analyzer
    const analyzerContext = new (window.AudioContext || window.webkitAudioContext)();
    const analyzer = analyzerContext.createAnalyser();
    analyzer.fftSize = 256;
    const sourceNode = analyzerContext.createMediaStreamSource(stream);
    sourceNode.connect(analyzer);

    const processAudio = () => {
      const dataArray = new Uint8Array(analyzer.frequencyBinCount);
      analyzer.getByteFrequencyData(dataArray);
      const average = dataArray.reduce((sum, value) => sum + value, 0) / dataArray.length;
      setAmplitude(average);
      requestAnimationFrame(processAudio);
    };
    processAudio();
  };

  // Audio Playback: Prep decoder
  useEffect(() => {
    const initializeDecoder = async () => {
      const decoder = new window["ogg-opus-decoder"].OggOpusDecoder();
      await decoder.ready;
      decoderRef.current = decoder;
      console.log("Ogg Opus decoder initialized");
    };
  
    initializeDecoder();
  
    return () => {
      if (decoderRef.current) {
        decoderRef.current.free();
      }
    };
  }, []);

  // Audio Playback: schedule PCM audio chunks
  const scheduleAudioPlayback = (newAudioData) => {
    const sampleRate = audioContext.sampleRate;
    const numberOfChannels = 1;
    const nowTime = audioContext.currentTime;
  
    const newBuffer = audioContext.createBuffer(numberOfChannels, newAudioData.length, sampleRate);
    newBuffer.copyToChannel(newAudioData, 0);
    const sourceNode = audioContext.createBufferSource();
    sourceNode.buffer = newBuffer;
    sourceNode.connect(audioContext.destination);
  
    const startTime = Math.max(scheduledEndTimeRef.current, nowTime);
    sourceNode.start(startTime);
    scheduledEndTimeRef.current = startTime + newBuffer.duration;
  
    if (sourceNodeRef.current && sourceNodeRef.current.buffer) {
      const currentEndTime = sourceNodeRef.current.startTime + sourceNodeRef.current.buffer.duration;
      if (currentEndTime <= nowTime) {
        sourceNodeRef.current.disconnect();
      }
    }
    sourceNodeRef.current = sourceNode;
  };

  // Función para enviar solicitud al LLM
  const requestLLM = async (prompt, mode) => {
    if (!socketRef.current || socketRef.current.readyState !== WebSocket.OPEN) {
      console.error("WebSocket not open");
      return;
    }

    // Format: tag (1 byte) + mode_length (1 byte) + mode + prompt
    const modeBytes = new TextEncoder().encode(mode);
    const promptBytes = new TextEncoder().encode(prompt);
    const message = new Uint8Array(2 + modeBytes.length + promptBytes.length);
    
    message[0] = 3; // Tag 3 = LLM request
    message[1] = modeBytes.length;
    message.set(modeBytes, 2);
    message.set(promptBytes, 2 + modeBytes.length);
    
    await socketRef.current.send(message.buffer);
  };

  // WebSocket: open connection
  useEffect(() => {
    const endpoint = getBaseURL();
    console.log("Connecting to", endpoint);
    const socket = new WebSocket(endpoint);
    socketRef.current = socket;

    socket.onopen = () => {
      console.log("WebSocket connection opened");
      startRecording();
      setWarmupComplete(true);
    };

    socket.onmessage = async (event) => {
      const arrayBuffer = await event.data.arrayBuffer();
      const view = new Uint8Array(arrayBuffer);
      const tag = view[0];
      const payload = arrayBuffer.slice(1);
      
      if (tag === 1) {
        // Audio from Moshi
        const { channelData, samplesDecoded } = await decoderRef.current.decode(new Uint8Array(payload));
        if (samplesDecoded > 0) {
          scheduleAudioPlayback(channelData[0]);
        }
      }
      else if (tag === 2) {
        // Text from Moshi (voice transcription)
        const decoder = new TextDecoder();
        const text = decoder.decode(payload);
        setVoiceTranscript(prev => {
          const updated = prev + text;
          if (updated.endsWith('.') || updated.endsWith('!') || updated.endsWith('?')) {
            setMessages(prevMsgs => [...prevMsgs, { type: 'voice-ai', content: updated, timestamp: Date.now() }]);
            return '';
          }
          return updated;
        });
      }
      else if (tag === 4) {
        // Text from LLM
        const decoder = new TextDecoder();
        const text = decoder.decode(payload);
        setMessages(prevMsgs => [...prevMsgs, { type: 'llm', content: text, timestamp: Date.now() }]);
      }
    };

    socket.onclose = () => {
      console.log("WebSocket connection closed");
    };

    return () => {
      socket.close();
    };
  }, []);

  // Handle text input submission
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!userInput.trim()) return;
    
    setMessages(prev => [...prev, { type: 'user', content: userInput, timestamp: Date.now() }]);
    requestLLM(userInput, currentMode.llmMode);
    setUserInput('');
  };

  const clearHistory = () => {
    setMessages([]);
    localStorage.removeItem(`creativoice_${currentMode.id}`);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 text-white">
      {/* Header */}
      <header className="border-b border-gray-700 bg-gray-800/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
            CreatiVoice 🎨
          </h1>
          <p className="text-gray-400 text-sm mt-1">Asistente Creativo Multimodal: Voz + Texto</p>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6">
        {/* Mode Selector */}
        <div className="mb-6">
          <h2 className="text-lg font-semibold mb-3">Selecciona un modo:</h2>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            {Object.values(MODES).map(mode => (
              <button
                key={mode.id}
                onClick={() => setCurrentMode(mode)}
                className={`p-4 rounded-lg transition-all transform hover:scale-105 ${
                  currentMode.id === mode.id 
                    ? `bg-gradient-to-r ${mode.color} shadow-lg` 
                    : 'bg-gray-800 hover:bg-gray-700'
                }`}
              >
                <div className="text-3xl mb-2">{mode.icon}</div>
                <div className="text-sm font-semibold">{mode.name}</div>
              </button>
            ))}
          </div>
          <div className={`mt-4 p-4 rounded-lg bg-gradient-to-r ${currentMode.color} bg-opacity-10 border border-gray-700`}>
            <p className="text-sm">{currentMode.description}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Messages Panel */}
          <div className="lg:col-span-2">
            <div className="bg-gray-800 rounded-lg shadow-xl">
              <div className="p-4 border-b border-gray-700 flex justify-between items-center">
                <h3 className="font-semibold">Conversación</h3>
                <button
                  onClick={clearHistory}
                  className="text-sm text-gray-400 hover:text-white transition"
                >
                  🗑️ Limpiar
                </button>
              </div>
              <div className="p-4 h-96 overflow-y-auto space-y-3">
                {!warmupComplete ? (
                  <div className="flex items-center justify-center h-full">
                    <p className="text-gray-400 animate-pulse">Cargando modelos...</p>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex items-center justify-center h-full">
                    <p className="text-gray-400">Comienza a hablar o escribe algo...</p>
                  </div>
                ) : (
                  messages.map((msg, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-lg ${
                        msg.type === 'user' 
                          ? 'bg-blue-600 ml-12' 
                          : msg.type === 'voice-ai'
                          ? 'bg-purple-600 mr-12'
                          : 'bg-green-600 mr-12'
                      }`}
                    >
                      <div className="text-xs opacity-75 mb-1">
                        {msg.type === 'user' ? '👤 Tú' : msg.type === 'voice-ai' ? '🎤 IA (Voz)' : '📝 IA (Texto)'}
                      </div>
                      <div className="text-sm">{msg.content}</div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Input Form */}
            <form onSubmit={handleSubmit} className="mt-4">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={userInput}
                  onChange={(e) => setUserInput(e.target.value)}
                  placeholder={currentMode.placeholder}
                  className="flex-1 px-4 py-3 bg-gray-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
                <button
                  type="submit"
                  className={`px-6 py-3 bg-gradient-to-r ${currentMode.color} rounded-lg font-semibold hover:opacity-90 transition`}
                >
                  Enviar
                </button>
              </div>
            </form>
          </div>

          {/* Voice Control Panel */}
          <div className="lg:col-span-1">
            <div className="bg-gray-800 rounded-lg shadow-xl p-6">
              <h3 className="font-semibold mb-4">Control de Voz</h3>
              <AudioControl recorder={recorder} amplitude={amplitude} />
              
              <div className="mt-6 p-4 bg-gray-700 rounded-lg">
                <h4 className="text-sm font-semibold mb-2">Cómo usar:</h4>
                <ol className="text-xs space-y-2 text-gray-300">
                  <li>1️⃣ Selecciona un modo creativo</li>
                  <li>2️⃣ Habla por el micrófono (Moshi responde con voz)</li>
                  <li>3️⃣ Escribe para obtener respuestas del LLM (texto)</li>
                  <li>4️⃣ Combina voz y texto para crear contenido único</li>
                </ol>
              </div>

              <div className="mt-4 p-3 bg-gray-700/50 rounded-lg text-xs">
                <div className="font-semibold mb-1">Leyenda de colores:</div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-blue-600 rounded"></div>
                    <span>Tu mensaje (texto)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-purple-600 rounded"></div>
                    <span>IA responde (voz)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-green-600 rounded"></div>
                    <span>IA responde (texto LLM)</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-12 py-6 border-t border-gray-700 text-center">
        <p className="text-sm text-gray-400">
          Creado con <span className="text-red-500">♥</span> usando{' '}
          <a href="https://github.com/kyutai-labs/moshi" className="text-purple-400 hover:underline" target="_blank" rel="noopener noreferrer">Moshi</a>
          {' '}+{' '}
          <a href="https://modal.com" className="text-purple-400 hover:underline" target="_blank" rel="noopener noreferrer">Modal</a>
        </p>
      </footer>
    </div>
  );
}

const AudioControl = ({ recorder, amplitude }) => {
  const [muted, setMuted] = useState(true);

  const toggleMute = () => {
    if (!recorder) return;
    setMuted(!muted);
    recorder.setRecordingGain(muted ? 1 : 0);
  };

  useEffect(() => {
    if (recorder) {
      setMuted(false);
      recorder.setRecordingGain(1);
    }
  }, [recorder]);

  const amplitudePercent = amplitude / 255;
  const maxAmplitude = 0.3;
  const minDiameter = 40;
  const maxDiameter = 120;
  
  var diameter = minDiameter + (maxDiameter - minDiameter) * (amplitudePercent / maxAmplitude);
  if (muted) {
    diameter = 30;
  }

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-32 h-32 flex items-center justify-center">
        <div
          className={`rounded-full transition-all duration-100 ease-out cursor-pointer ${
            muted ? 'bg-gray-500 hover:bg-red-400' : 'bg-red-500 hover:bg-red-400 animate-pulse'
          }`}
          onClick={toggleMute}
          style={{
            width: `${diameter}px`,
            height: `${diameter}px`,
          }}
        />
      </div>
      <div className="mt-2 text-sm">
        {muted ? '🔇 Clic para activar micrófono' : '🎤 Micrófono activo'}
      </div>
    </div>
  );
};

const container = document.getElementById("react");
ReactDOM.createRoot(container).render(<App />);