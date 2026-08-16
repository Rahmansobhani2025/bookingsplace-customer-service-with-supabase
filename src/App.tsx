import React, { useState, useEffect, useRef } from 'react';
import { ChatMessage } from './types';
import { MarkdownRenderer } from './components/MarkdownRenderer';
import {
  Mic,
  MicOff,
  RotateCcw,
  Sliders,
  Maximize2,
  Minimize2,
  X,
  Send,
  Type,
  MoveHorizontal,
  Sparkles,
  Check,
  Copy,
} from 'lucide-react';

export default function App() {
  const [isOpen, setIsOpen] = useState(false);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);

  // Layout customization state & sliders
  const [panelWidth, setPanelWidth] = useState<number>(640);
  const [fontSize, setFontSize] = useState<number>(16);
  const [showSliders, setShowSliders] = useState<boolean>(false);
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string>(() => {
    try {
      return crypto.randomUUID();
    } catch {
      return `session_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    }
  });

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      role: 'assistant',
      content: 'مرحبًا — أنا سيجنال، مساعد الدعم الخاص بك لمنصة BookingsPlace. كيف يمكنني المساعدة اليوم؟',
      timestamp: 'سيجنال · ٠٩:٤١',
    },
  ]);

  const streamRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);

  // Sync body class 'open'
  useEffect(() => {
    if (isOpen) {
      document.body.classList.add('open');
    } else {
      document.body.classList.remove('open');
    }
  }, [isOpen]);

  const baseTextRef = useRef<string>('');

  // Voice recording handler
  const toggleRecording = async () => {
    setSpeechError(null);

    if (isRecording) {
      try {
        recognitionRef.current?.stop();
      } catch (e) {
        console.error('Stop error:', e);
      }
      setIsRecording(false);

      // Auto-send the transcribed text if stopped
      const textToSend = inputRef.current?.value || inputText;
      if (textToSend.trim()) {
        handleSendMessage(textToSend.trim());
        setInputText('');
      }
      return;
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setSpeechError('التسجيل الصوتي غير مدعوم في متصفحك بشكل مباشر.');
      setTimeout(() => setSpeechError(null), 5000);
      return;
    }

    // Save existing text as base
    baseTextRef.current = inputText;

    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach(track => track.stop());
      }
    } catch (err: any) {
      console.error('Microphone permission denied:', err);
      setIsRecording(false);
      setSpeechError('يرجى السماح بالوصول للميكروفون أو فتح التطبيق في تبويب جديد.');
      setTimeout(() => setSpeechError(null), 6000);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'ar-SA';
      recognition.continuous = true;
      recognition.interimResults = true;

      recognition.onstart = () => {
        setIsRecording(true);
      };

      recognition.onresult = (event: any) => {
        let sessionTranscript = '';
        for (let i = 0; i < event.results.length; i++) {
          sessionTranscript += event.results[i][0].transcript;
        }
        if (sessionTranscript) {
          const prefix = baseTextRef.current.trim();
          const fullText = prefix
            ? `${prefix} ${sessionTranscript.trim()}`
            : sessionTranscript.trim();

          setInputText(fullText);
        }
      };

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error', event.error);
        setIsRecording(false);
        if (event.error === 'not-allowed') {
          setSpeechError('يرجى السماح بالوصول للميكروفون في المتصفح.');
        } else {
          setSpeechError('تعذر التعرف على الصوت، يرجى المحاولة مرة أخرى.');
        }
        setTimeout(() => setSpeechError(null), 5000);
      };

      recognition.onend = () => {
        setIsRecording(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.error('Recognition error:', err);
      setIsRecording(false);
      setSpeechError('حدث خطأ أثناء تشغيل الميكروفون.');
      setTimeout(() => setSpeechError(null), 5000);
    }
  };

  // Animated Orb Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = 44 * dpr;
    canvas.height = 44 * dpr;
    ctx.scale(dpr, dpr);

    let animationFrameId: number;
    let t = 0;

    function drawOrb() {
      if (!ctx) return;
      ctx.clearRect(0, 0, 44, 44);
      const cx = 22, cy = 22;
      const grad = ctx.createLinearGradient(0, 0, 44, 44);
      const hueShift = (Math.sin(t * 0.6) + 1) / 2;
      grad.addColorStop(0, '#2DD4BF');
      grad.addColorStop(0.5 + hueShift * 0.15, '#8B5CF6');
      grad.addColorStop(1, '#FB7185');

      ctx.beginPath();
      const r = 15 + Math.sin(t * 1.4) * 1.6;
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.shadowColor = 'rgba(139,92,246,0.55)';
      ctx.shadowBlur = 10;
      ctx.fill();

      // inner shimmer ring
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.55, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.shadowBlur = 0;
      ctx.fill();

      t += 0.03;
      animationFrameId = requestAnimationFrame(drawOrb);
    }

    drawOrb();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  // Auto scroll stream to bottom
  useEffect(() => {
    if (streamRef.current) {
      streamRef.current.scrollTop = streamRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 200);
    }
  }, [isOpen]);

  // Reset conversation handler
  const handleResetConversation = () => {
    const timeStr = new Date().toLocaleTimeString('ar-SA', {
      hour: '2-digit',
      minute: '2-digit',
    });
    setMessages([
      {
        id: Date.now().toString(),
        role: 'assistant',
        content: 'مرحبًا — أنا سيجنال، مساعد الدعم الخاص بك لمنصة BookingsPlace. كيف يمكنني المساعدة اليوم؟',
        timestamp: `سيجنال · ${timeStr}`,
      },
    ]);
    setInputText('');
    try {
      setSessionId(crypto.randomUUID());
    } catch {
      setSessionId(`session_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`);
    }
  };

  const handleCopyMessage = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSendMessage = async (textToSend?: string) => {
    const query = (textToSend || inputText).trim();
    if (!query || isLoading) return;

    const now = new Date();
    const timeString = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

    const isArabic = /[\u0600-\u06FF]/.test(query);
    const userLanguage = isArabic ? 'ar' : 'en';

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: query,
      timestamp: isArabic ? `أنت · ${timeString}` : `You · ${timeString}`,
    };

    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    if (!textToSend) setInputText('');

    setIsLoading(true);

    try {
      const payloadMessages = newMessages.map(m => ({
        role: m.role === 'assistant' ? 'assistant' : 'user',
        content: m.content,
      }));

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: payloadMessages,
          userLanguage,
          sessionId,
        }),
      });

      const data = await res.json().catch(() => ({}));

      const fallbackText = isArabic 
        ? 'أهلاً بك! يرجى المحاولة مرة أخرى أو اختيار إحدى الخدمات أو المناسبات من الصفحة الرئيسية منصة BookingsPlace.'
        : 'Welcome! Please try again or browse services and occasions from the BookingsPlace homepage.';

      const replyContent = data?.reply || (res.ok ? (isArabic ? 'عذراً، تعذر معالجة الطلب حالياً.' : 'Sorry, could not process request.') : fallbackText);

      const aiMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: replyContent,
        timestamp: isArabic ? `سيجنال · ${timeString}` : `Signal · ${timeString}`,
        page_link: data?.page_link || null,
        video_url: data?.video_url || null,
        problem_solving_info: data?.problem_solving_info || null,
      };

      setMessages(prev => [...prev, aiMsg]);
    } catch (err) {
      console.error('Chat error:', err);
      const errorReply: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: isArabic 
          ? 'أهلاً بك! حدث انقطاع مؤقت في الاتصال. تفضل بزيارة المساعد التفاعلي عبر منصة BookingsPlace (https://bookingsplace.com/).'
          : 'Welcome! A temporary connection issue occurred. Please visit BookingsPlace directly (https://bookingsplace.com/).',
        timestamp: isArabic ? `سيجنال · ${timeString}` : `Signal · ${timeString}`,
      };
      setMessages(prev => [...prev, errorReply]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <>
      {/* Backdrop Demo Page */}
      <div className="demo-page">
        <span className="demo-badge">
          <Sparkles className="w-3.5 h-3.5" />
          واجهة ذكية موسّعة لمساعد سيجنال
        </span>
        <h1>تجربة محادثة نقية، رحبة، وبلا أي فوضى.</h1>
        <p>
          تمت إعادة تصميم واجهة المساعد سيجنال لتوفير مساحة رحبة لقراءة الردود بسهولة تامة، مع شريط إدخال واضح على سطر واحد وأشرطة تمرير تفاعلية (Sliders) لتخصيص عرض النافذة وحجم الخط فورياً.
        </p>
      </div>

      {/* Floating Action Button (FAB) at Bottom-Right */}
      <button
        className={`fab ${isOpen ? 'active' : ''}`}
        id="fab"
        onClick={() => setIsOpen(!isOpen)}
        aria-label={isOpen ? 'إغلاق المحادثة' : 'مساعد سيجنال'}
      >
        <div className="ping-dot" />
        <div className="orb-mini" />
        <span className="fab-label">{isOpen ? 'إغلاق المحادثة' : 'سيجنال — الدعم'}</span>
      </button>

      {/* Floating Widget Panel */}
      <div
        className={`panel ${isOpen ? 'open' : ''} ${isExpanded ? 'expanded' : ''}`}
        id="panel"
        style={
          !isExpanded
            ? ({
                '--panel-width': `${panelWidth}px`,
                '--chat-font-size': `${fontSize}px`,
              } as React.CSSProperties)
            : ({
                '--chat-font-size': `${fontSize}px`,
              } as React.CSSProperties)
        }
      >
        {/* Panel Header */}
        <div className="panel-header">
          <div className="orb-wrap">
            <canvas ref={canvasRef} id="orb" width="88" height="88" />
            <div className="status-dot" />
          </div>
          <div className="header-text">
            <div className="name">
              <span>سيجنال</span>
              <span className="name-badge">BookingsPlace</span>
            </div>
            <div className="sub">المساعد الذكي · متصل الآن</div>
          </div>
          <div className="header-actions">
            {/* Sliders Toggle Button */}
            <button
              className={`header-btn ${showSliders ? 'active' : ''}`}
              onClick={() => setShowSliders(!showSliders)}
              title="تخصيص الحجم والخط"
              aria-label="تخصيص الحجم والخط"
            >
              <Sliders size={14} />
              <span className="hidden sm:inline">أشرطة العرض والخط</span>
            </button>

            {/* Expand / Maximize Button */}
            <button
              className="header-btn header-btn-icon-only"
              onClick={() => setIsExpanded(!isExpanded)}
              title={isExpanded ? 'استعادة الحجم' : 'تكبير النافذة'}
              aria-label={isExpanded ? 'استعادة الحجم' : 'تكبير النافذة'}
            >
              {isExpanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
            </button>

            {/* Reset Button */}
            <button
              className="header-btn header-btn-icon-only"
              id="resetBtn"
              onClick={handleResetConversation}
              title="إعادة بدء المحادثة"
              aria-label="إعادة بدء المحادثة"
            >
              <RotateCcw size={15} />
            </button>

            {/* Close Button */}
            <button
              className="header-btn header-btn-icon-only"
              id="closeBtn"
              onClick={() => setIsOpen(false)}
              title="إغلاق"
              aria-label="إغلاق"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Sliders Customization Toolbar */}
        {showSliders && (
          <div className="sliders-toolbar">
            {/* Font Size Slider */}
            <div className="slider-group">
              <label htmlFor="fontSizeSlider">
                <Type size={14} className="text-[var(--teal)]" />
                <span>حجم الخط:</span>
              </label>
              <div className="slider-input-wrap">
                <input
                  id="fontSizeSlider"
                  type="range"
                  min="13"
                  max="22"
                  step="1"
                  value={fontSize}
                  onChange={e => setFontSize(Number(e.target.value))}
                  className="range-slider"
                />
                <span className="slider-val-badge">{fontSize}px</span>
              </div>
            </div>

            {/* Widget Width Slider */}
            {!isExpanded && (
              <div className="slider-group">
                <label htmlFor="widthSlider">
                  <MoveHorizontal size={14} className="text-[var(--teal)]" />
                  <span>عرض الواجهة:</span>
                </label>
                <div className="slider-input-wrap">
                  <input
                    id="widthSlider"
                    type="range"
                    min="480"
                    max="940"
                    step="20"
                    value={panelWidth}
                    onChange={e => setPanelWidth(Number(e.target.value))}
                    className="range-slider"
                  />
                  <span className="slider-val-badge">{panelWidth}px</span>
                </div>
              </div>
            )}

            {/* Quick Presets */}
            <div className="size-presets">
              <span className="text-[11px] text-[var(--text-lo)] ml-1">قوالب:</span>
              <button
                type="button"
                className={`preset-btn ${panelWidth === 540 && !isExpanded ? 'active' : ''}`}
                onClick={() => {
                  setIsExpanded(false);
                  setPanelWidth(540);
                }}
              >
                مضغوط
              </button>
              <button
                type="button"
                className={`preset-btn ${panelWidth === 680 && !isExpanded ? 'active' : ''}`}
                onClick={() => {
                  setIsExpanded(false);
                  setPanelWidth(680);
                }}
              >
                واسع
              </button>
              <button
                type="button"
                className={`preset-btn ${panelWidth === 880 && !isExpanded ? 'active' : ''}`}
                onClick={() => {
                  setIsExpanded(false);
                  setPanelWidth(880);
                }}
              >
                فائق
              </button>
            </div>
          </div>
        )}

        {/* Message Stream */}
        <div className="stream" id="stream" ref={streamRef}>
          {messages.map((msg, index) => {
            const isAI = msg.role === 'assistant';
            return (
              <React.Fragment key={msg.id}>
                <div className={`msg ${isAI ? 'from-ai' : 'from-user'}`}>
                  <div className="flex items-center justify-between w-full px-1">
                    <span className="timestamp">{msg.timestamp}</span>
                    {isAI && (
                      <button
                        onClick={() => handleCopyMessage(msg.id, msg.content)}
                        className="text-[11px] text-[var(--text-lo)] hover:text-[var(--teal)] flex items-center gap-1 transition-colors"
                        title="نسخ النص"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check size={12} className="text-[var(--teal)]" />
                            <span className="text-[var(--teal)] font-medium">تم النسخ</span>
                          </>
                        ) : (
                          <>
                            <Copy size={12} />
                            <span>نسخ</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                  <div className="bubble">
                    {isAI ? (
                      <MarkdownRenderer content={msg.content} fontSize={fontSize} />
                    ) : (
                      <span className="text-white font-medium" style={{ fontSize: `${fontSize}px` }}>
                        {msg.content}
                      </span>
                    )}
                  </div>
                </div>

                {/* Show Quick Action Chips right after the initial message */}
                {index === 0 && isAI && (
                  <div className="msg from-ai">
                    <div className="quick-actions">
                      <div className="chip" onClick={() => handleSendMessage('اقترح عليّ خدمات وباقات مناسبة')}>
                        <span>✨</span> اقترح عليّ خدمات
                      </div>
                      <div className="chip" onClick={() => handleSendMessage('تتبّع طلب حجز')}>
                        <span>🔍</span> تتبّع طلب حجز
                      </div>
                      <div className="chip" onClick={() => handleSendMessage('البحث عن قاعات وأماكن')}>
                        <span>🏰</span> قاعات وأماكن
                      </div>
                      <div className="chip" onClick={() => handleSendMessage('العروض والخصومات الحالية')}>
                        <span>🏷️</span> العروض والخصومات
                      </div>
                      <div className="chip" onClick={() => handleSendMessage('مشكلة في الحجز أو الدفع')}>
                        <span>💳</span> مساعدة في الحجز والدفع
                      </div>
                    </div>
                  </div>
                )}
              </React.Fragment>
            );
          })}

          {/* Typing Indicator */}
          {isLoading && (
            <div className="msg from-ai" id="typingIndicator">
              <div className="typing">
                <span />
                <span />
                <span />
                <span className="text-xs text-[var(--teal)] font-medium mr-1.5">سيجنال يكتب الآن...</span>
              </div>
            </div>
          )}
        </div>

        {/* Single-Line Composer Dock */}
        <div className="composer">
          {speechError && (
            <div className="text-[12px] text-[var(--rose)] mb-2 px-1 font-medium bg-[rgba(251,113,133,0.1)] p-1.5 rounded-lg border border-[rgba(251,113,133,0.25)]">
              {speechError}
            </div>
          )}
          <div className="composer-field-single">
            {/* Single Line Input */}
            <input
              ref={inputRef}
              type="text"
              id="msgInput"
              className="composer-single-line-input"
              placeholder={
                isRecording
                  ? '🎙️ جاري الاستماع إلى صوتك وتحويله لنص...'
                  : 'اكتب رسالتك هنا على سطر واحد، ثم اضغط إرسال (Enter)...'
              }
              value={inputText}
              onChange={e => setInputText(e.target.value)}
              onKeyDown={handleKeyDown}
            />

            {/* Clear Input Button */}
            {inputText && (
              <button
                type="button"
                className="clear-input-btn"
                onClick={() => {
                  setInputText('');
                  inputRef.current?.focus();
                }}
                title="مسح النص"
              >
                <X size={14} />
              </button>
            )}

            {/* Voice Mic Button */}
            <button
              type="button"
              className={`mic-btn ${isRecording ? 'recording' : ''}`}
              onClick={toggleRecording}
              title={isRecording ? 'إيقاف التسجيل' : 'تسجيل صوتي'}
              aria-label="تسجيل صوتي"
            >
              {isRecording ? <MicOff className="w-4 h-4 text-[var(--rose)]" /> : <Mic className="w-4 h-4" />}
            </button>

            {/* Send Button */}
            <button
              type="button"
              className="send-btn"
              id="sendBtn"
              onClick={() => handleSendMessage()}
              disabled={isLoading || !inputText.trim()}
              style={{ opacity: isLoading || !inputText.trim() ? 0.6 : 1 }}
              aria-label="إرسال"
            >
              <Send className="w-4 h-4 text-white" />
            </button>
          </div>

          <div className="composer-foot">
            <span className="powered">
              بدعم من <b>Signal AI · BookingsPlace</b>
            </span>
            {isRecording ? (
              <span className="text-[11px] text-[var(--rose)] font-semibold animate-pulse flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[var(--rose)] inline-block"></span>
                جاري التسجيل الصوتي...
              </span>
            ) : (
              <span className="text-[11px] text-[var(--text-lo)] hidden sm:inline">
                اضغط <kbd className="bg-[var(--panel-alt)] border border-[var(--panel-line)] px-1 py-0.5 rounded text-[10px]">Enter</kbd> للإرسال السريع
              </span>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
