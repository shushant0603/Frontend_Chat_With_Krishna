import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ChatContext } from '../context/ChatContext';
import { apiUrl } from '../config/api';

const QUICK_PROMPTS = [
  { icon: '🙏', label: 'आज का श्लोक', prompt: 'आज के जीवन के लिए श्रीमद्भगवद्गीता का एक प्रेरणादायक श्लोक और उसका अर्थ बताइए।' },
  { icon: '🕊️', label: 'मन को शांत कैसे करें?', prompt: 'मन बहुत अशांत और विचलित है, इसे शांत और स्थिर कैसे करूँ?' },
  { icon: '🏹', label: 'कर्तव्य और धर्म', prompt: 'कठिन परिस्थितियों में अपने कर्तव्य और धर्म का सही निर्णय कैसे लें?' },
  { icon: '🧭', label: 'जीवन का मार्ग', prompt: 'जीवन में सही मार्ग और उद्देश्य कैसे पहचानें?' },
];

const CHAT_BOOKMARKS_KEY = 'krishna-chat-bookmarks-v1';

const formatTime = () =>
  new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const ChatPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { messages, setMessages } = useContext(ChatContext);
  const [inputMessage, setInputMessage] = useState(() => location.state?.prefill || '');
  const [isTyping, setIsTyping] = useState(false);

  const [ambientPlaying, setAmbientPlaying] = useState(false);
  const [shlokaMode, setShlokaMode] = useState(true);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState(null);
  const [loadingAudioId, setLoadingAudioId] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  const [isListening, setIsListening] = useState(false);
  const [savedIds, setSavedIds] = useState(() => {
    try {
      const raw = localStorage.getItem(CHAT_BOOKMARKS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const messagesEndRef = useRef(null);
  const ambientRef = useRef(null);
  const ttsAudioRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(CHAT_BOOKMARKS_KEY, JSON.stringify(savedIds));
    } catch {
      // Ignore storage errors in restricted environments.
    }
  }, [savedIds]);

  useEffect(() => () => {
    ambientRef.current?.pause();
    if (ttsAudioRef.current) {
      ttsAudioRef.current.pause();
      URL.revokeObjectURL(ttsAudioRef.current.src);
    }
  }, []);

  useEffect(() => {
    if (messages.length > 0) return undefined;
    setIsTyping(true);

    const timer = setTimeout(() => {
      const now = formatTime();
      setMessages([
        {
          id: 1,
          sender: 'krishna',
          time: now,
          text: 'बोलो पार्थ, मैं तुम्हारे रथ का सारथी हूँ। कहो, तुम्हें कहाँ लेकर चलना है?',
        },
        {
          id: 2,
          sender: 'krishna',
          time: now,
          text: 'जो भी तुम्हारे मन में है, वह कहो। मैं सुनने के लिए तैयार हूँ।',
        },
      ]);
      setIsTyping(false);
    }, 900);

    return () => clearTimeout(timer);
  }, [messages.length, setMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const toggleAmbient = async () => {
    const audio = ambientRef.current;
    if (!audio) return;
    if (ambientPlaying) {
      audio.pause();
      setAmbientPlaying(false);
      return;
    }
    try {
      audio.volume = 0.14;
      await audio.play();
      setAmbientPlaying(true);
    } catch {
      setAmbientPlaying(false);
    }
  };

  const stopTts = () => {
    if (ttsAudioRef.current) {
      ttsAudioRef.current.pause();
      URL.revokeObjectURL(ttsAudioRef.current.src);
      ttsAudioRef.current = null;
    }
    setSpeakingMsgId(null);
  };

  const speak = async (text, msgId = null) => {
    if (!text) return;
    if (msgId && speakingMsgId === msgId) {
      stopTts();
      return;
    }

    stopTts();
    if (msgId) setLoadingAudioId(msgId);
    try {
      const response = await fetch(apiUrl('/tts'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      if (!response.ok) throw new Error('TTS failed');
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      ttsAudioRef.current = audio;

      audio.onended = () => {
        URL.revokeObjectURL(url);
        if (ttsAudioRef.current === audio) ttsAudioRef.current = null;
        setSpeakingMsgId(null);
      };
      audio.onerror = () => {
        URL.revokeObjectURL(url);
        if (ttsAudioRef.current === audio) ttsAudioRef.current = null;
        setSpeakingMsgId(null);
      };

      await audio.play();
      if (msgId) setSpeakingMsgId(msgId);
    } catch (err) {
      console.error(err);
      stopTts();
    } finally {
      setLoadingAudioId(null);
    }
  };

  const submitQuestion = async (rawText) => {
    const trimmed = rawText.trim();
    if (!trimmed || isTyping) return;

    const userMsg = {
      id: Date.now(),
      sender: 'user',
      time: formatTime(),
      text: trimmed,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInputMessage('');
    setShowSavedOnly(false);
    setIsTyping(true);

    const effectiveQuestion = shlokaMode
      ? `${trimmed}\n(कृपया गीता के भाव या उपयुक्त श्लोक-संदर्भ के साथ मार्गदर्शन दें।)`
      : trimmed;

    try {
      const response = await fetch(apiUrl('/chat'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: effectiveQuestion,
          chat_history: nextHistory.map((msg) => ({
            role: msg.sender === 'user' ? 'user' : 'assistant',
            content: msg.text,
          })),
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to fetch response');
      }

      const data = await response.json();
      const botId = Date.now() + 1;
      const botReply = {
        id: botId,
        sender: 'krishna',
        time: formatTime(),
        text: data.answer,
      };

      setMessages((prev) => [...prev, botReply]);
      setIsTyping(false);
      await speak(botReply.text, botId);
    } catch (err) {
      console.error(err);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          sender: 'krishna',
          time: formatTime(),
          text: '⚠️ क्षमा करें पार्थ, इस समय संपर्क नहीं हो पा रहा है। कृपया जाँचें कि backend चालू है।',
        },
      ]);
      setIsTyping(false);
    }
  };

  const sendMessage = (e) => {
    e.preventDefault();
    submitQuestion(inputMessage);
  };

  const toggleSaveMessage = (id) => {
    setSavedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const copyMessage = async (msg) => {
    try {
      await navigator.clipboard?.writeText(msg.text);
      setCopiedId(msg.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard blocked.
    }
  };

  const startVoiceInput = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      window.alert('इस ब्राउज़र में Voice Input उपलब्ध नहीं है।');
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = 'hi-IN';
    recognition.interimResults = false;
    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => setIsListening(false);
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setInputMessage((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    recognition.start();
  };

  const displayedMessages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return messages.filter((msg) => {
      if (showSavedOnly && !savedIds.includes(msg.id)) return false;
      if (q && !msg.text.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [messages, searchQuery, showSavedOnly, savedIds]);

  return (
    <div className="relative flex flex-col h-[100dvh] w-full overflow-hidden bg-gradient-to-b from-[#fbf5e8] via-[#fcf7ed] to-[#f4e5c8] text-[#2d2016] font-poppins">
      <audio ref={ambientRef} src="/audio.mp3" loop preload="none" />

      {/* Top Navigation Bar */}
      <header className="relative z-30 shrink-0 border-b border-[#d9b983]/50 bg-[#fcf7ec]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6">
          {/* Left: Back + Avatar + Title */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#d6b680]/60 bg-[#fffdf7] text-[#6d4923] shadow-sm transition hover:bg-[#f5ead4]"
              aria-label="Back to Home"
              title="Back to Home"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>

            <div className="relative shrink-0">
              <img
                src="/krishna.png"
                alt="Krishna"
                className="h-10 w-10 rounded-full border-2 border-[#d3a762] bg-[#f8e6c2] object-cover shadow-sm"
              />
              <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-[#fcf7ec] bg-emerald-500" />
            </div>

            <div className="min-w-0 leading-tight">
              <h1 className="truncate text-base sm:text-lg font-bold tracking-wide text-[#3d2511]" style={{ fontFamily: 'Georgia, serif' }}>
                KRISHNA
              </h1>
              <p className="truncate text-[11px] sm:text-xs text-[#7c5c3e]">
                सारथी — Your Divine Guide
              </p>
            </div>
          </div>

          {/* Center Pill */}
          <div className="hidden lg:flex items-center rounded-full border border-[#d9b983]/60 bg-[#f9eed8]/85 px-4 py-1.5 text-xs font-medium text-[#684522] shadow-xs">
            श्रीमद्भगवद्गीता संवाद <span className="mx-2 text-[#b88a4c]">|</span> Srimad Bhagavad Gita Dialogue
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleAmbient}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[11px] sm:text-xs font-medium transition ${
                ambientPlaying
                  ? 'border-[#b97728] bg-[#f6e3be] text-[#5e340e]'
                  : 'border-[#d9b983]/60 bg-[#fffdf7] text-[#6d4923] hover:bg-[#f5ead4]'
              }`}
              title="Toggle ambient flute music"
            >
              <span aria-hidden="true">{ambientPlaying ? '🔊' : '🔈'}</span>
              <span className="hidden sm:inline">Ambient Chant</span>
            </button>

            <button
              type="button"
              onClick={() => setShlokaMode((prev) => !prev)}
              className="hidden md:inline-flex items-center gap-2 rounded-full border border-[#d9b983]/60 bg-[#fffdf7] px-3 py-1 text-xs font-medium text-[#6d4923] transition hover:bg-[#f5ead4]"
              title="Include Gita Shloka guidance in answers"
            >
              <span>✨ Shloka Mode</span>
              <span
                className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors ${
                  shlokaMode ? 'bg-[#c97a2b]' : 'bg-[#d7cbb8]'
                }`}
              >
                <span
                  className={`inline-block h-3 w-3 transform rounded-full bg-white shadow transition-transform ${
                    shlokaMode ? 'translate-x-3.5' : 'translate-x-0.5'
                  }`}
                />
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowSearch((prev) => !prev)}
              className={`flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full border transition ${
                showSearch
                  ? 'border-[#c97a2b] bg-[#f6e3be] text-[#5e340e]'
                  : 'border-[#d9b983]/60 bg-[#fffdf7] text-[#6d4923] hover:bg-[#f5ead4]'
              }`}
              aria-label="Search messages"
              title="Search messages"
            >
              🔍
            </button>

            <button
              type="button"
              onClick={() => setShowSavedOnly((prev) => !prev)}
              className={`relative flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full border transition ${
                showSavedOnly
                  ? 'border-[#c97a2b] bg-[#f6e3be] text-[#5e340e]'
                  : 'border-[#d9b983]/60 bg-[#fffdf7] text-[#6d4923] hover:bg-[#f5ead4]'
              }`}
              aria-label="Saved messages"
              title="Saved messages"
            >
              🔖
              {savedIds.length > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#0d3b3e] px-1 text-[9px] font-bold text-white">
                  {savedIds.length}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Inline Message Search */}
        {showSearch && (
          <div className="border-t border-[#d9b983]/40 bg-[#fffdf8] px-4 py-2">
            <div className="mx-auto flex max-w-2xl items-center gap-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="संवाद में खोजें... (Search conversation)"
                className="flex-1 rounded-full border border-[#d9b983]/70 bg-[#fcf7ec] px-3.5 py-1.5 text-xs text-[#2d2016] outline-none focus:border-[#b97728]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-xs font-semibold text-[#8a5a26] hover:underline"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Background Artwork Layer */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <img
          src="/banana.png"
          alt=""
          className="absolute bottom-0 left-0 h-[85%] w-auto max-w-[35vw] object-contain opacity-[0.14]"
        />
        <img
          src="/bananaR.png"
          alt=""
          className="absolute bottom-0 right-0 h-[85%] w-auto max-w-[35vw] object-contain opacity-[0.14]"
        />
        <img
          src="/gita-mandala.jpg"
          alt=""
          className="absolute left-1/2 top-1/2 w-[340px] sm:w-[480px] -translate-x-1/2 -translate-y-1/2 opacity-40 mix-blend-multiply"
          style={{
            WebkitMaskImage: 'radial-gradient(circle, black 45%, transparent 74%)',
            maskImage: 'radial-gradient(circle, black 45%, transparent 74%)',
          }}
        />
        <img
          src="/peapock.png"
          alt=""
          className="absolute bottom-4 left-1/2 h-[54vh] sm:h-[68vh] w-auto -translate-x-1/2 object-contain opacity-90 drop-shadow-sm"
        />
      </div>

      {/* Main Conversation Stream */}
      <main className="relative z-10 flex-1 overflow-y-auto px-3 py-5 sm:px-6 md:px-10">
        <div className="mx-auto flex max-w-6xl flex-col space-y-4 pb-4">
          {displayedMessages.length === 0 ? (
            <div className="mx-auto mt-10 rounded-2xl border border-[#d9b882] bg-[#fdf8ec]/95 px-6 py-4 text-center text-sm text-[#684522] shadow-sm">
              {showSavedOnly ? 'अभी कोई संदेश सहेजा नहीं गया है।' : 'इस खोज से कोई संदेश नहीं मिला।'}
            </div>
          ) : (
            displayedMessages.map((message, index) => {
              const isUser = message.sender === 'user';
              const isSaved = savedIds.includes(message.id);
              const isSpeakingThis = speakingMsgId === message.id;
              const isLoadingAudio = loadingAudioId === message.id;

              return (
                <div
                  key={message.id || index}
                  className={`flex w-full ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {isUser ? (
                    <div className="max-w-[88%] sm:max-w-md rounded-2xl rounded-br-sm border border-[#1d5a5d] bg-[#0d3b3e]/95 px-4 py-3 text-[#f6f1e4] shadow-md backdrop-blur-xs">
                      <p className="mb-1 text-right text-[11px] font-semibold text-[#e5be75]">
                        पार्थ (You)
                      </p>
                      <div className="text-sm leading-relaxed">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.text}</ReactMarkdown>
                      </div>
                      {message.time && (
                        <p className="mt-1.5 text-right text-[10px] text-[#a9c7c6]">
                          {message.time}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="chat-bubble max-w-[90%] sm:max-w-lg rounded-2xl rounded-bl-sm border border-[#d6b37a] bg-[#fdf8ec]/95 px-4 py-3 text-[#2d2016] shadow-md backdrop-blur-xs">
                      <p className="mb-1 text-[11px] font-bold text-[#8b5a25]">
                        Krishna • सारथी
                      </p>
                      <div className="text-sm leading-relaxed space-y-1.5">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.text}</ReactMarkdown>
                      </div>
                      <div className="mt-2.5 flex items-center justify-between gap-3 border-t border-[#e7d4b3]/70 pt-2 text-[11px] text-[#7c5e3f]">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => speak(message.text, message.id)}
                            disabled={isLoadingAudio}
                            className="inline-flex items-center gap-1 font-medium hover:text-[#b45f18] disabled:opacity-60"
                          >
                            <span>{isLoadingAudio ? '⏳' : isSpeakingThis ? '⏹' : '🔊'}</span>
                            <span>{isLoadingAudio ? 'Loading…' : isSpeakingThis ? 'Stop' : 'Play audio'}</span>
                          </button>
                          {message.time && <span className="text-[10px] opacity-80">{message.time}</span>}
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => toggleSaveMessage(message.id)}
                            className={`rounded px-1.5 py-0.5 transition ${isSaved ? 'text-[#b45f18] font-bold' : 'hover:text-[#3d2511]'}`}
                            title={isSaved ? 'Saved' : 'Bookmark reply'}
                          >
                            {isSaved ? '★' : '☆'}
                          </button>
                          <button
                            type="button"
                            onClick={() => copyMessage(message)}
                            className="rounded px-1.5 py-0.5 hover:text-[#3d2511]"
                            title="Copy reply"
                          >
                            {copiedId === message.id ? '✓' : '↗'}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>
      </main>

      {/* Bottom Quick Prompts + Typing Indicator + Input Bar */}
      <footer className="relative z-20 shrink-0 px-3 pb-3 pt-1 sm:px-6 sm:pb-4">
        <div className="mx-auto max-w-4xl space-y-2.5">
          {/* Quick Suggestion Pills */}
          <div className="flex items-center justify-start sm:justify-center gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {QUICK_PROMPTS.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => submitQuestion(item.prompt)}
                disabled={isTyping}
                className="shrink-0 inline-flex items-center gap-1.5 rounded-full border border-[#d6b680]/80 bg-[#fffdf7]/95 px-3.5 py-1.5 text-xs font-medium text-[#4a321b] shadow-sm transition hover:border-[#b97728] hover:bg-[#f7ebd4] disabled:opacity-50"
              >
                <span aria-hidden="true">{item.icon}</span>
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          {/* Typing Indicator */}
          {isTyping && (
            <div className="flex items-center justify-center gap-2 text-xs font-medium text-[#6c4f33]">
              <span className="inline-flex gap-1">
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#b97728]" style={{ animationDelay: '0ms' }} />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#b97728]" style={{ animationDelay: '150ms' }} />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#b97728]" style={{ animationDelay: '300ms' }} />
              </span>
              <span>Krishna is typing... | श्री कृष्ण विचार कर रहे हैं...</span>
            </div>
          )}

          {/* Pill Input Form */}
          <form
            onSubmit={sendMessage}
            className="flex items-center gap-2 rounded-full border border-[#d4b277] bg-[#fffdf8]/95 p-1.5 pl-3 shadow-lg backdrop-blur-md"
          >
            <button
              type="button"
              onClick={startVoiceInput}
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition ${
                isListening ? 'bg-red-100 text-red-600' : 'text-[#7c5c3e] hover:bg-[#f5ead4]'
              }`}
              title="Voice input"
              aria-label="Voice input"
            >
              🎤
            </button>

            <button
              type="button"
              onClick={() => navigate('/gita')}
              className="hidden sm:flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#7c5c3e] transition hover:bg-[#f5ead4]"
              title="Open Bhagavad Gita"
              aria-label="Open Bhagavad Gita"
            >
              📖
            </button>

            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder="Speak your heart... / अपने मन की बात कहें..."
              className="min-w-0 flex-1 bg-transparent px-1 py-2 text-xs sm:text-sm text-[#2d2016] placeholder-[#92775b] outline-none"
            />

            <button
              type="submit"
              disabled={!inputMessage.trim() || isTyping}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#0d3b3e] px-4 sm:px-5 py-2 text-xs sm:text-sm font-semibold text-[#f8e7c2] shadow-sm transition hover:bg-[#134c50] disabled:opacity-45"
            >
              <span>Send</span>
              <span aria-hidden="true">➤</span>
            </button>
          </form>
        </div>
      </footer>
    </div>
  );
};

export default ChatPage;
