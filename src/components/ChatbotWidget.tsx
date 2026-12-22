import React, { useState, useRef, useEffect } from 'react';
import { 
  MessageSquare, 
  Send, 
  X, 
  Volume2, 
  VolumeX, 
  HelpCircle, 
  RotateCcw, 
  Sparkles, 
  Bot, 
  User, 
  ChevronDown, 
  Compass, 
  BookOpen, 
  History, 
  CheckCircle 
} from 'lucide-react';

interface ChatMessage {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  time: string;
}

const CHIP_SUGGESTIONS = [
  { text: 'Como foi a Fundação em 1871?', icon: BookOpen },
  { text: 'A Sede e sua Arquitetura Neoclássica', icon: Compass },
  { text: 'Mostre as relíquias do Acervo', icon: Sparkles },
  { text: 'Quem foram os Diretores Antigos?', icon: History },
  { text: 'Como posso fazer o Tour Virtual 3D?', icon: Compass },
  { text: 'Quero registrar meu Depoimento', icon: CheckCircle },
];

export default function ChatbotWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [hasNewMessage, setHasNewMessage] = useState(false);
  const [currentlySpeakingId, setCurrentlySpeakingId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Initialize with greeting
  useEffect(() => {
    const greeting: ChatMessage = {
      id: 'greet-1',
      sender: 'bot',
      text: 'Olá! Seja bem-vindo ao Museu Digital do Instituto de Educação do Estado do Pará. Estou aqui para ajudar você a explorar os 155 anos de história do IEEP.',
      time: getCurrentTime(),
    };
    setMessages([greeting]);
  }, []);

  // Autofocus scrolling to newest content
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading, isOpen]);

  // Flash badge notification if closed and user gets a response
  useEffect(() => {
    if (!isOpen && messages.length > 1) {
      setHasNewMessage(true);
    }
  }, [messages, isOpen]);

  const getCurrentTime = () => {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  };

  const speakText = (text: string, messageId: string) => {
    if (!('speechSynthesis' in window)) {
      console.warn('Speech synthesis is not supported on this browser.');
      return;
    }

    // Toggle speech if same message is already talking
    if (currentlySpeakingId === messageId) {
      window.speechSynthesis.cancel();
      setCurrentlySpeakingId(null);
      return;
    }

    window.speechSynthesis.cancel(); // Stop anything else speaking

    // Remove markdown symbols and code blocks for a clean pronunciation
    const clearedText = text
      .replace(/[*#`•\-]/g, ' ')
      .replace(/IEEP/gi, 'I E E P')
      .trim();

    const utterance = new SpeechSynthesisUtterance(clearedText);
    utterance.lang = 'pt-BR';

    // Prioritize high-quality communicative Brazilian Portuguese voices (Google, Microsoft, Apple, etc.)
    const voices = window.speechSynthesis.getVoices();
    
    // Find all voices that are Portuguese
    const ptVoices = voices.filter(v => v.lang.toLowerCase().startsWith('pt'));
    
    // Within Portuguese voices, find Brazilian ones
    const ptBrVoices = ptVoices.filter(v => 
      v.lang.toLowerCase().includes('br') || 
      v.lang.toLowerCase().replace('_', '-').includes('pt-br')
    );

    const preferredBrVoice = ptBrVoices.find(v => v.name.toLowerCase().includes('google') && v.name.toLowerCase().includes('brasil')) ||
                             ptBrVoices.find(v => v.name.toLowerCase().includes('natural')) ||
                             ptBrVoices.find(v => v.name.toLowerCase().includes('google')) ||
                             ptBrVoices.find(v => v.name.toLowerCase().includes('maria')) ||
                             ptBrVoices.find(v => v.name.toLowerCase().includes('luciana')) ||
                             ptBrVoices.find(v => v.name.toLowerCase().includes('felipe')) ||
                             ptBrVoices.find(v => v.name.toLowerCase().includes('daniel')) ||
                             ptBrVoices.find(v => v.name.toLowerCase().includes('joana')) ||
                             ptBrVoices.find(v => v.name.toLowerCase().includes('portuguese')) ||
                             ptBrVoices[0] || 
                             ptVoices.find(v => v.lang.toLowerCase().startsWith('pt-pt')) ||
                             ptVoices[0]; // ONLY fallback if verified to start with 'pt'

    // Only force custom voice if it matches Portuguese language family, otherwise let browser auto-resolve based on .lang = 'pt-BR'
    if (preferredBrVoice && preferredBrVoice.lang.toLowerCase().startsWith('pt')) {
      utterance.voice = preferredBrVoice;
    }

    utterance.rate = 1.05; // Slightly faster for natural communication rhythm
    utterance.pitch = 1.0;

    utterance.onend = () => {
      setCurrentlySpeakingId(null);
    };

    utterance.onerror = () => {
      setCurrentlySpeakingId(null);
    };

    setCurrentlySpeakingId(messageId);
    window.speechSynthesis.speak(utterance);
  };

  const handleSendMessage = async (text: string) => {
    if (!text.trim() || isLoading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text,
      time: getCurrentTime(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');
    setIsLoading(true);

    try {
      // Map state conversation log to clean simplified sequence for Express controller
      const apiHistory = messages.map((m) => ({
        sender: m.sender,
        text: m.text,
      }));

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: text,
          history: apiHistory,
        }),
      });

      if (!res.ok) {
        throw new Error('Falha na resposta do servidor.');
      }

      const data = await res.json();
      const botText = data.text || 'Peço desculpas, não consegui obter minhas lembranças sobre isso.';

      const botMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        text: botText,
        time: getCurrentTime(),
      };

      setMessages((prev) => [...prev, botMsg]);

      // Speak automatically if master voice mode is active (unmuted)
      if (!isMuted) {
        speakText(botText, botMsg.id);
      }
    } catch (err) {
      console.error(err);
      const errorMsg: ChatMessage = {
        id: `err-${Date.now()}`,
        sender: 'bot',
        text: 'Ah, sinto muito. Tive uma breve interferência ao consultar meus registros históricos. Por favor, tente me perguntar novamente!',
        time: getCurrentTime(),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetChat = () => {
    window.speechSynthesis.cancel();
    setCurrentlySpeakingId(null);
    const greeting: ChatMessage = {
      id: `bot-reset-${Date.now()}`,
      sender: 'bot',
      text: 'Olá de novo! Memórias limpas e prontas. Pergunte-me qualquer detalhe sobre os 155 anos do IEEP!',
      time: getCurrentTime(),
    };
    setMessages([greeting]);
  };

  const handleOpenToggle = () => {
    if (isOpen) {
      window.speechSynthesis.cancel();
      setCurrentlySpeakingId(null);
    }
    setIsOpen(!isOpen);
    setHasNewMessage(false);
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 font-sans flex flex-col items-end">
      
      {/* Floating Main Button */}
      {!isOpen && (
        <button
          id="btn-chatbot-float"
          onClick={handleOpenToggle}
          className="relative bg-[#001430] hover:bg-[#775a19] text-white p-4 rounded-full shadow-2xl transition-all duration-300 transform hover:scale-105 active:scale-95 flex items-center justify-center border-2 border-[#ffdea5] group"
          title="Falar com Aurora do Conhecimento"
        >
          {hasNewMessage && (
            <span className="absolute -top-1 -right-1 flex h-4.5 w-4.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-4.5 w-4.5 bg-amber-500 border border-white text-[8px] font-bold text-[#001430] items-center justify-center">1</span>
            </span>
          )}
          <Bot className="transition-transform group-hover:rotate-12" size={26} />
          
          {/* Label Tooltip shown on hover desktop */}
          <span className="absolute right-16 bg-[#001430] text-[#ffdea5] text-xs font-serif tracking-wider py-1.5 px-3 rounded-lg opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-300 shadow-md border border-[#775a19]/40 whitespace-nowrap hidden sm:inline">
            Falar com a Aurora ✦
          </span>
        </button>
      )}

      {/* Embedded Chat Box Container */}
      {isOpen && (
        <div 
          id="chatbot-window"
          className="w-[92vw] sm:w-[440px] h-[550px] sm:h-[600px] bg-background border-2 border-[#775a19] rounded-2xl shadow-2xl flex flex-col overflow-hidden transition-all duration-300 transform scale-100 hover:shadow-[#775a19]/10"
        >
          
          {/* Header */}
          <header className="bg-[#001430] text-white p-4 flex items-center justify-between border-b border-[#775a19]/50">
            <div className="flex items-center gap-3">
              <div className="bg-[#775a19]/40 w-10 h-10 rounded-full border border-[#ffdea5] flex items-center justify-center relative">
                <Bot size={20} className="text-[#ffdea5] animate-pulse-slow" />
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 rounded-full border border-[#001430]"></span>
              </div>
              <div className="text-left">
                <h3 className="font-serif font-bold text-sm tracking-wide text-[#ffdea5] flex items-center gap-1.5">
                  Aurora do Conhecimento
                  <Sparkles size={12} className="text-[#ffdea5]" />
                </h3>
                <span className="text-[10px] font-mono text-[#ffdea5]/75 uppercase tracking-widest block">
                  Guardiã da Memória IEEP ✦ 155 Anos
                </span>
              </div>
            </div>
            
            {/* Header utilities */}
            <div className="flex items-center gap-2">
              <button 
                onClick={handleResetChat}
                className="text-[#ffdea5]/80 hover:text-white p-1 rounded transition-colors"
                title="Limpar Conversa"
              >
                <RotateCcw size={16} />
              </button>
              <button 
                onClick={() => setIsMuted(!isMuted)}
                className={`p-1 rounded transition-colors ${!isMuted ? 'text-amber-400 font-bold' : 'text-[#ffdea5]/80 hover:text-white'}`}
                title={isMuted ? 'Ativar Voz Automática (Em voz)' : 'Desativar Voz'}
              >
                {!isMuted ? <Volume2 size={16} /> : <VolumeX size={16} />}
              </button>
              <button 
                onClick={handleOpenToggle}
                className="text-[#ffdea5]/80 hover:text-white p-1 rounded transition-colors ml-1"
                title="Fechar Guia"
              >
                <X size={20} />
              </button>
            </div>
          </header>

          {/* Messages list with custom elegant styling */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar bg-slate-50/50 marajoara-bg">
            <div className="bg-amber-50/70 border border-amber-500/20 text-on-surface-variant rounded-xl p-3 text-[11px] leading-relaxed flex items-start gap-2 text-left shadow-sm">
              <HelpCircle size={16} className="text-[#775a19] shrink-0 mt-0.5" />
              <div>
                <strong>Guia do Visitante:</strong> Você pode perguntar sobre a 
                fundação do IEEP em 1871, o nosso Prédio inaugurado em 1900, relíquias do acervo, antigos diretores, ou como realizar o tour na aba <strong>Visita Virtual</strong>.
              </div>
            </div>

            {/* Render history */}
            {messages.map((msg) => {
              const isBot = msg.sender === 'bot';
              return (
                <div 
                  key={msg.id} 
                  className={`flex gap-2.5 max-w-[85%] ${isBot ? 'mr-auto text-left' : 'ml-auto flex-row-reverse text-right'}`}
                >
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 border text-xs shadow-sm ${
                    isBot ? 'bg-[#775a19]/10 text-[#775a19] border-[#775a19]/20' : 'bg-[#001430] text-white border-[#001430]/30'
                  }`}>
                    {isBot ? <Bot size={14} /> : <User size={14} />}
                  </div>

                  <div className="space-y-1">
                    <div className={`rounded-2xl p-3 text-xs leading-relaxed shadow-sm block break-words whitespace-pre-line ${
                      isBot 
                        ? 'bg-white text-on-surface border border-secondary/15 rounded-tl-none font-sans' 
                        : 'bg-[#001430] text-white rounded-tr-none'
                    }`}>
                      {msg.text}
                      
                      {/* Bot Voice Speaker Action */}
                      {isBot && (
                        <div className="flex justify-end pt-2 border-t border-secondary/10 mt-2">
                          <button
                            onClick={() => speakText(msg.text, msg.id)}
                            className={`flex items-center gap-1.5 px-2 py-0.5 rounded text-[9px] font-mono tracking-wider transition-all border ${
                              currentlySpeakingId === msg.id
                                ? 'bg-[#775a19] text-white border-[#775a19] animate-pulse'
                                : 'bg-secondary/5 text-[#775a19] border-secondary/10 hover:bg-secondary/10'
                            }`}
                          >
                            <Volume2 size={11} />
                            {currentlySpeakingId === msg.id ? 'FALANDO...' : 'OUVIR'}
                          </button>
                        </div>
                      )}
                    </div>
                    <span className="text-[9px] font-mono text-outline block px-1">
                      {msg.time}
                    </span>
                  </div>
                </div>
              );
            })}

            {/* Simulated typing loading dots */}
            {isLoading && (
              <div className="flex gap-2.5 max-w-[85%] mr-auto text-left">
                <div className="w-8 h-8 rounded-full bg-[#775a19]/10 text-[#775a19] border border-[#775a19]/20 flex items-center justify-center">
                  <Bot size={14} />
                </div>
                <div className="bg-white border border-secondary/15 rounded-2xl rounded-tl-none p-3 shadow-md flex items-center gap-1.5 h-10 w-20">
                  <span className="w-2 h-2 bg-secondary rounded-full animate-bounce delay-100"></span>
                  <span className="w-2 h-2 bg-secondary rounded-full animate-bounce delay-200"></span>
                  <span className="w-2 h-2 bg-secondary rounded-full animate-bounce delay-300"></span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick interactive search chips */}
          <div className="p-3 bg-white border-t border-secondary/10 space-y-1 text-left shrink-0">
            <span className="text-[10px] font-serif uppercase tracking-wider text-[#775a19] font-bold block px-1">
              Dúvidas frequentes:
            </span>
            <div className="flex gap-2 overflow-x-auto pb-1.5 pt-1 scrollbar-thin custom-scrollbar snap-x">
              {CHIP_SUGGESTIONS.map((chip) => {
                const Icon = chip.icon;
                return (
                  <button
                    key={chip.text}
                    onClick={() => handleSendMessage(chip.text)}
                    disabled={isLoading}
                    className="shrink-0 bg-secondary/5 hover:bg-secondary/10 active:bg-[#775a19]/10 text-[#775a19] border border-[#775a19]/15 rounded-full px-3 py-1 text-[10px] flex items-center gap-1.5 transition-all text-left cursor-pointer snap-start disabled:opacity-50"
                  >
                    <Icon size={11} />
                    <span>{chip.text}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Footer User Input Area */}
          <form 
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage(inputValue);
            }}
            className="p-3 bg-surface-container border-t border-secondary/15 flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Pergunte aos 155 anos de memória..."
              disabled={isLoading}
              className="flex-1 bg-white border border-secondary/20 rounded-full px-4 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-[#775a19] focus:border-[#775a19] text-on-surface disabled:opacity-70"
            />
            <button
              type="submit"
              disabled={!inputValue.trim() || isLoading}
              className="bg-[#001430] hover:bg-[#775a19] text-white p-2.5 rounded-full transition-all flex items-center justify-center shadow-md disabled:bg-slate-300 disabled:opacity-40 select-none cursor-pointer text-xs"
              title="Enviar pergunta"
            >
              <Send size={14} className="transform rotate-0" />
            </button>
          </form>

        </div>
      )}

    </div>
  );
}
