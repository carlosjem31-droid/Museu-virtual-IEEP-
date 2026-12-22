import React, { useState, useEffect, useRef } from 'react';
import { VIRTUAL_ROOMS } from '../data';
import { SiteImageSettings, VirtualRoom } from '../types';
import { MapPin, Info, ArrowRight, Play, Square, Eye, Sparkles, Volume2, VolumeX, Landmark, Youtube, ExternalLink, Compass, HelpCircle, Send, MessageSquare, Bot, Trash2 } from 'lucide-react';
import { getSiteText } from '../siteContent';

// Ative novamente quando o chat IA estiver disponível para os visitantes.
const AI_CHAT_ENABLED = false;

export default function VisitaView({ rooms = VIRTUAL_ROOMS, systemImages = {}, siteTexts = {} }: { rooms?: VirtualRoom[]; systemImages?: SiteImageSettings; siteTexts?: SiteImageSettings }) {
  const [activeRoomId, setActiveRoomId] = useState('vr-1');
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [narrationProgress, setNarrationProgress] = useState('');
  const [visibleTrivia, setVisibleTrivia] = useState<string | null>(null);
  const [modalRoom, setModalRoom] = useState<any | null>(null);
  const [sliderPosition, setSliderPosition] = useState<number>(50);
  const [activeMode, setActiveMode] = useState<'interactive' | 'video'>('interactive');
  
  const [subViewMode, setSubViewMode] = useState<'360' | 'flat'>('360');
  const [isPannellumLoaded, setIsPannellumLoaded] = useState(false);
  const [pannellumError, setPannellumError] = useState<string | null>(null);
  const viewerInstanceRef = useRef<any>(null);

  // Curadora Virtual states
  const [curatorMessages, setCuratorMessages] = useState<Array<{ id: string; sender: 'user' | 'assistant'; text: string }>>([]);
  const [customQuestion, setCustomQuestion] = useState('');
  const [isCuratorThinking, setIsCuratorThinking] = useState(false);
  const [currentlySpeakingId, setCurrentlySpeakingId] = useState<string | null>(null);

  const activeRoom = rooms.find((r) => r.id === activeRoomId) || rooms[0];
  const activeRoomImage = systemImages[`visita.${activeRoom.id}`] || activeRoom.image || '';
  const text = (key: string) => getSiteText(siteTexts, key);
  const textLines = (key: string) => text(key).split(/\r?\n/).map((line) => line.trim()).filter(Boolean);

  const ambientFunFacts: Record<string, string[]> = {
    'vr-1': textLines('visita.room.1.facts'),
    'vr-2': textLines('visita.room.2.facts'),
    'vr-3': textLines('visita.room.3.facts'),
    'vr-4': textLines('visita.room.4.facts')
  };

  useEffect(() => {
    const interval = setInterval(() => {
      if ((window as any).pannellum) {
        setIsPannellumLoaded(true);
        clearInterval(interval);
      }
    }, 500);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    // Reset trivia, stop speech synthesis and set curator initial greeting when room changes
    setVisibleTrivia(null);
    setCurrentlySpeakingId(null);
    setIsPlayingAudio(false);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    
    const greetingText = `Seja bem-vindo ao(à) ${activeRoom.name}. Como curadora escolar deste museu, posso falar tudo sobre sua história acadêmica, a arquitetura de época e curiosidades singulares de Belém. O que você gostaria de saber hoje?`;
    setNarrationProgress(greetingText);
    
    setCuratorMessages([
      {
        id: `init-${activeRoomId}-${Date.now()}`,
        sender: 'assistant',
        text: greetingText
      }
    ]);
  }, [activeRoomId]);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const speakText = (text: string, messageId: string) => {
    if (!('speechSynthesis' in window)) {
      console.warn('Speech synthesis is not supported on this browser.');
      return;
    }

    if (currentlySpeakingId === messageId) {
      window.speechSynthesis.cancel();
      setCurrentlySpeakingId(null);
      setIsPlayingAudio(false);
      return;
    }

    window.speechSynthesis.cancel();

    const clearedText = text
      .replace(/[*#`•\-]/g, ' ')
      .replace(/IEEP/gi, 'I E E P')
      .trim();

    const utterance = new SpeechSynthesisUtterance(clearedText);
    utterance.lang = 'pt-BR';

    const voices = window.speechSynthesis.getVoices();
    const ptVoices = voices.filter(v => v.lang.toLowerCase().startsWith('pt'));
    const ptBrVoices = ptVoices.filter(v => 
      v.lang.toLowerCase().includes('br') || 
      v.lang.toLowerCase().replace('_', '-').includes('pt-br')
    );

    const preferredVoice = ptBrVoices.find(v => v.name.toLowerCase().includes('google') && v.name.toLowerCase().includes('brasil')) ||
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
                           ptVoices[0];

    if (preferredVoice && preferredVoice.lang.toLowerCase().startsWith('pt')) {
      utterance.voice = preferredVoice;
    }

    utterance.rate = 1.05;
    utterance.pitch = 1.08; // Slightly high female tutor pitch

    utterance.onend = () => {
      setCurrentlySpeakingId(null);
      setIsPlayingAudio(false);
    };

    utterance.onerror = () => {
      setCurrentlySpeakingId(null);
      setIsPlayingAudio(false);
    };

    setCurrentlySpeakingId(messageId);
    setIsPlayingAudio(true);
    window.speechSynthesis.speak(utterance);
  };

  useEffect(() => {
    if (activeMode === 'interactive' && subViewMode === '360') {
      const panWindow = window as any;
      if (panWindow.pannellum) {
        if (viewerInstanceRef.current) {
          try {
            viewerInstanceRef.current.destroy();
          } catch (e) {
            console.warn("Error destroying previous viewer:", e);
          }
          viewerInstanceRef.current = null;
        }

        const containerId = 'panorama-container-element';
        const timer = setTimeout(() => {
          const containerElem = document.getElementById(containerId);
          if (containerElem) {
            if (!activeRoomImage) {
              setPannellumError(text('visita.panorama.error'));
              return;
            }
            setPannellumError(null);
            try {
              const pannellumHotspots = activeRoom.hotspots.map((spot) => ({
                pitch: spot.pitch ?? 0,
                yaw: spot.yaw ?? 0,
                type: 'info',
                text: `Mover para: ${spot.name}`,
                clickHandlerFunc: () => {
                  const targetRoom = rooms.find((r) => r.name === spot.name);
                  if (targetRoom) {
                    setActiveRoomId(targetRoom.id);
                  }
                }
              }));

              viewerInstanceRef.current = panWindow.pannellum.viewer(containerId, {
                type: 'equirectangular',
                panorama: activeRoomImage,
                autoLoad: true,
                autoRotate: -0.8,
                compass: true,
                northOffset: 0,
                showZoomCtrl: true,
                showFullscreenCtrl: false,
                mouseZoom: true,
                doubleClickZoom: true,
                hotSpots: pannellumHotspots
              });
            } catch (err: any) {
              console.error("Pannellum instantiation failed:", err);
              setPannellumError(text('visita.webgl.error'));
            }
          }
        }, 100);

        return () => {
          clearTimeout(timer);
          if (viewerInstanceRef.current) {
            try {
              viewerInstanceRef.current.destroy();
            } catch (e) {
              console.warn("Cleanup error:", e);
            }
            viewerInstanceRef.current = null;
          }
        };
      } else {
        setPannellumError(text('visita.loading'));
      }
    }
  }, [activeRoomId, activeMode, subViewMode, isPannellumLoaded, activeRoomImage]);

  const handleNarraSessao = () => {
    const textToSpeak = `Seja bem-vindo ao(à) ${activeRoom.name}. ${activeRoom.description} ${
      ambientFunFacts[activeRoom.id] ? ambientFunFacts[activeRoom.id][0] : ''
    }`;
    setNarrationProgress(textToSpeak);
    speakText(textToSpeak, `narra-${activeRoomId}`);
  };

  const handleHotspotClick = (targetRoomName: string) => {
    const targetRoom = rooms.find((r) => r.name === targetRoomName);
    if (targetRoom) {
      setModalRoom(targetRoom);
      setSliderPosition(50);
    } else {
      setVisibleTrivia(`Gabinete selecionado: "${targetRoomName}". Dados históricos em restauração virtual.`);
    }
  };

  const getPresetQuestions = () => {
    switch (activeRoomId) {
      case 'vr-1':
        return textLines('visita.room.1.questions');
      case 'vr-2':
        return textLines('visita.room.2.questions');
      case 'vr-3':
        return textLines('visita.room.3.questions');
      case 'vr-4':
        return textLines('visita.room.4.questions');
      default:
        return [
          "Dra. Heloísa, fale sobre a história por trás deste espaço.",
          "Quais são as curiosidades que definem este ambiente do IEEP?",
          "Qual o papel das tecnologias digitais para reconstruir esta sala?"
        ];
    }
  };

  const handleAskCurator = async (questionText: string) => {
    if (!questionText.trim() || isCuratorThinking) return;
    
    const userMsgId = `user-${Date.now()}`;
    const newMsgList = [
      ...curatorMessages,
      { id: userMsgId, sender: 'user' as const, text: questionText }
    ];
    setCuratorMessages(newMsgList);
    setCustomQuestion('');
    setIsCuratorThinking(true);

    try {
      const historyPayload = newMsgList.map((m) => ({
        sender: m.sender === 'user' ? ('user' as const) : ('bot' as const),
        text: m.text
      }));

      // Instruct Gemini to speak in character as Dra. Heloísa Silva (female, formal, erudite, highly supportive of IEEP)
      const systemInstructionOverride = `Diga que você é a Dra. Heloísa Silva, ilustre historiadora, curadora e arquivista do Instituto Estadual de Educação do Pará (IEEP) que está neste espaço. Você está dialogando com o visitante na exposição virtual, especificamente explicando o cômodo "${activeRoom.name}".
Responda à pergunta de forma muito cordial, culta, acadêmica, com entusiasmo, focando na história de 155 anos do IEEP de forma apaixonada e educada.
Mantenha a resposta condensada e fácil de digerir de forma ágil, com no máximo dois parágrafos claros. Nunca use linguagens de código de computação.`;

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message: `${systemInstructionOverride}\n\nPergunta do visitante do museu: ${questionText}`,
          history: historyPayload.slice(-4)
        })
      });

      if (!response.ok) {
        throw new Error('Sem resposta do servidor');
      }

      const data = await response.json();
      const replyText = data.text || "Peço perdão, tive uma pequena oscilação nos registros históricos da curadoria. Poderia refazer a sua pergunta?";

      const botMsgId = `curator-${Date.now()}`;
      setCuratorMessages(prev => [
        ...prev,
        { id: botMsgId, sender: 'assistant' as const, text: replyText }
      ]);
      setNarrationProgress(replyText);
      speakText(replyText, botMsgId);

    } catch (err) {
      console.error("Erro ao dialogar com a curadora:", err);
      // Highly-detailed local academic fallback
      let fallbackAnswer = `Uma estimável pergunta acadêmica sobre o(a) ${activeRoom.name}! Como curadora deste grandioso palácio de educação de 1900, as marcas históricas desse ambiente nos remetem à Belle Époque amazônica. `;
      
      const qLower = questionText.toLowerCase();
      if (qLower.includes('século') || qLower.includes('ano') || qLower.includes('história') || qLower.includes('historia') || qLower.includes('passado') || qLower.includes('tempo')) {
        fallbackAnswer += `Este prédio central neoclássico testemunhou marcos decisivos para a emancipação da mulher e a fundação das primeiras escolas normais da Região Norte. Há mais de um século, esse espaço fervilhava com ideias pedagógicas de vanguarda que elevaram o status educacional do Grão-Pará!`;
      } else if (qLower.includes('detalhe') || qLower.includes('arquitetura') || qLower.includes('móvel') || qLower.includes('madeira') || qLower.includes('lustre') || qLower.includes('piso') || qLower.includes('teto')) {
        fallbackAnswer += `Note os ricos entalhes e acabamentos. Usamos as melhores madeiras nativas como jacarandá, cedro-do-amazonas e acapu, harmonizadas com mármores europeus encomendados diretamente da França durante o ciclo da borracha, demonstrando o luxo e a dignidade concedidos às instalações do IEEP.`;
      } else if (qLower.includes('cop30') || qLower.includes('futuro') || qLower.includes('preservação') || qLower.includes('sustentável') || qLower.includes('verde')) {
        fallbackAnswer += `Com a proximidade da COP30 em Belém, interagir com esta visita virtual reforça como a preservação do nosso patrimônio histórico material e natural está umbilicalmente ligada ao desenvolvimento sustentável e ao orgulho amazônico.`;
      } else {
        fallbackAnswer += `${activeRoom.description} Nossos registros centenários, juntamente com o acervo ao lado, fornecem ricas pistas das rotinas intelectuais que moldaram o Magistério paraense. Sinta-se à vontade para explorar os spots do mapa e nos fazer outras perguntas.`;
      }

      const botMsgId = `curator-fallback-${Date.now()}`;
      setCuratorMessages(prev => [
        ...prev,
        { id: botMsgId, sender: 'assistant' as const, text: fallbackAnswer }
      ]);
      setNarrationProgress(fallbackAnswer);
      speakText(fallbackAnswer, botMsgId);
    } finally {
      setIsCuratorThinking(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Editorial Title Header */}
      <div className="border-b border-secondary/15 pb-5 text-left">
        <h2 className="font-serif font-bold text-3xl text-primary">
          {text('visita.title')}
        </h2>
        <p className="text-on-surface-variant text-sm mt-2 max-w-3xl leading-relaxed">
          {text('visita.intro')}
        </p>
      </div>

      {/* Mode Switcher */}
      <div className="flex border-b border-secondary/10 pb-1 gap-6 text-left">
        <button
          onClick={() => setActiveMode('interactive')}
          className={`pb-3 text-sm font-serif font-bold transition-all border-b-2 cursor-pointer ${
            activeMode === 'interactive'
              ? 'border-secondary text-primary'
              : 'border-transparent text-on-surface-variant hover:text-primary'
          }`}
        >
          {text('visita.mode.interactive')}
        </button>
        <button
          onClick={() => setActiveMode('video')}
          className={`pb-3 text-sm font-serif font-bold transition-all border-b-2 cursor-pointer flex items-center gap-1.5 ${
            activeMode === 'video'
              ? 'border-secondary text-primary'
              : 'border-transparent text-on-surface-variant hover:text-primary'
          }`}
        >
          <Youtube size={16} className="text-red-500 animate-pulse" />
          {text('visita.mode.video')}
        </button>
      </div>

      {activeMode === 'interactive' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        
        {/* Left Side: Virtual Room Canvas Image with hotspots overlay */}
        <div className="lg:col-span-8 flex flex-col space-y-4 text-left">
          {/* Header Bar with Sub-View control */}
          <div className="bg-[#001430] py-2.5 px-3 rounded-t-xl border border-secondary/15 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div className="flex items-center gap-2 text-white">
              <span className="font-serif font-bold text-xs text-[#ffdea5] uppercase tracking-wider flex items-center gap-1.5">
                <Landmark size={14} /> {activeRoom.name}
              </span>
              <span className="text-[9px] bg-white/10 px-2 py-0.5 rounded font-mono uppercase text-slate-300">
                {activeRoom.category}
              </span>
            </div>

            {/* View selectors */}
            <div className="bg-black/40 border border-white/15 p-1 rounded-lg flex items-center gap-1 w-full sm:w-auto shrink-0 self-stretch sm:self-auto justify-between sm:justify-start">
              <button
                onClick={() => setSubViewMode('360')}
                className={`flex-1 sm:flex-initial px-3 py-1 text-[10px] font-mono uppercase tracking-wider rounded-md cursor-pointer transition-all ${
                  subViewMode === '360'
                    ? 'bg-secondary text-primary font-bold shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                {text('visita.view.360')}
              </button>
              <button
                onClick={() => setSubViewMode('flat')}
                className={`flex-1 sm:flex-initial px-3 py-1 text-[10px] font-mono uppercase tracking-wider rounded-md cursor-pointer transition-all ${
                  subViewMode === 'flat'
                    ? 'bg-secondary text-primary font-bold shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                {text('visita.view.map')}
              </button>
            </div>
          </div>

          {subViewMode === '360' ? (
            /* Interactive 360° Sphere Viewer Frame */
            <div className="relative bg-black rounded-b-xl overflow-hidden shadow-2xl border-x border-b border-secondary/20 h-[360px] sm:h-[450px]">
              <div 
                id="panorama-container-element" 
                className="w-full h-full"
              />

              {/* Dynamic Error Status Banner */}
              {pannellumError && (
                <div className="absolute inset-x-4 top-4 bg-black/90 p-4 rounded-xl border border-[#775a19]/40 text-center font-mono z-30 flex flex-col items-center justify-center space-y-2 text-white">
                  <p className="text-secondary font-bold text-xs flex items-center gap-1.5 uppercase tracking-wide">
                    {text('visita.error.title')}
                  </p>
                  <p className="text-[11px] text-slate-300 max-w-md leading-relaxed">
                    {pannellumError}
                  </p>
                  <button
                    onClick={() => setSubViewMode('flat')}
                    className="px-3.5 py-1.5 bg-[#775a19] text-[#ffdea5] hover:bg-[#8e6b1d] rounded text-[10px] font-mono uppercase tracking-wider font-bold transition-all cursor-pointer border border-[#ffdea5]/20"
                  >
                    {text('visita.error.switch')}
                  </button>
                </div>
              )}

              {/* In-canvas info box */}
              <div className="absolute bottom-4 left-4 right-4 z-20 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pointer-events-none">
                <span className="text-white text-xs font-serif italic max-w-sm line-clamp-1 pr-2 bg-black/55 px-2.5 py-1.5 rounded-lg backdrop-blur-sm shadow border border-white/10">
                  {text('visita.drag')}
                </span>
                <div className="flex items-center gap-2 pointer-events-auto shrink-0">
                  <button
                    onClick={() => {
                      setSubViewMode('flat');
                      setModalRoom(activeRoom);
                      setSliderPosition(50);
                    }}
                    className="text-[10px] uppercase font-mono tracking-widest text-[#ffdea5] bg-[#775a19]/90 border border-[#ffdea5]/45 px-3 py-1.5 rounded inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#775a19] transition-all shadow-md active:scale-95 animate-pulse"
                  >
                    <Sparkles size={11} /> {text('visita.recreate.1')}
                  </button>
                </div>
              </div>

              {/* Helpful HUD controller tips */}
              <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-md border border-white/10 text-white p-2.5 rounded-lg text-[9px] font-mono z-10 pointer-events-none max-w-[190px] hidden sm:block">
                <p className="text-secondary font-bold uppercase tracking-wide mb-1 flex items-center gap-1">
                  <Compass size={11} className="animate-spin" style={{ animationDuration: '6s' }} /> {text('visita.orientation.title')}
                </p>
                <span className="text-slate-300 block">{text('visita.orientation.body')}</span>
              </div>
            </div>
          ) : (
            /* Classic Interactive Flat Image Frame */
            <div className="relative bg-black rounded-b-xl overflow-hidden shadow-2xl border-x border-b border-secondary/20 h-[360px] sm:h-[450px]">
              {activeRoomImage && (
                <img 
                  src={activeRoomImage} 
                  alt={activeRoom.name} 
                  className="w-full h-full object-cover opacity-85 transition-transform duration-500"
                />
              )}
              
              {/* Ambient Darkened vignette overlay */}
              <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/80 to-transparent z-10" />

              {/* Hotspot overlay absolute dots */}
              {activeRoom.hotspots.map((spot, idx) => (
                <button
                  key={idx}
                  onClick={() => handleHotspotClick(spot.name)}
                  style={{ top: spot.top, left: spot.left }}
                  className="absolute z-20 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center p-1 cursor-pointer focus:outline-none group animate-fade-in"
                >
                  {/* Visual ripple effect of the hotspot */}
                  <span className="absolute inline-flex h-7 w-7 rounded-full bg-[#ffdea5] opacity-75 animate-ping" />
                  <span className="relative inline-flex rounded-full h-5.5 w-5.5 bg-primary/95 border-2 border-[#ffdea5] shadow-lg flex items-center justify-center text-[10px] text-white">
                    <Eye size={10} className="text-[#ffdea5]" />
                  </span>

                  {/* Hotspot label tooltip */}
                  <span className="absolute left-7 bg-primary text-white border border-[#ffdea5] text-[10px] rounded px-2.5 py-1 font-mono uppercase tracking-wide whitespace-nowrap shadow-md opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-50">
                    {text('visita.hotspot')} {spot.name}
                  </span>
                </button>
              ))}

              {/* In-canvas info box */}
              <div className="absolute bottom-4 left-4 right-4 z-20 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                <span className="text-white text-xs font-serif italic max-w-sm line-clamp-1 pr-2 shadow-sm">
                  &ldquo;{activeRoom.description}&rdquo;
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => {
                      setModalRoom(activeRoom);
                      setSliderPosition(50);
                    }}
                    className="text-[10px] uppercase font-mono tracking-widest text-[#ffdea5] bg-[#775a19]/90 border border-[#ffdea5]/45 px-3 py-1.5 rounded inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#775a19] transition-all shadow-md active:scale-95"
                  >
                    <Sparkles size={11} className="animate-pulse" /> {text('visita.recreate.2')}
                  </button>
                  {activeRoomImage && (
                    <a 
                      href={activeRoomImage} 
                      target="_blank" 
                      rel="noreferrer"
                      className="text-[10px] uppercase font-mono tracking-widest text-secondary-fixed bg-black/60 border border-secondary/40 px-3 py-1.5 rounded inline-flex items-center gap-1 cursor-pointer hover:bg-black transition-all"
                    >
                      Imagem Original
                    </a>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Upgrade to Interactive Virtual Curator (Dra. Heloísa Silva) Panel */}
          <div className="bg-surface-container-low p-5 rounded-2xl border border-secondary/15 space-y-4">
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between border-b border-secondary/10 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full overflow-hidden border border-secondary/35 shrink-0 bg-surface-container-high relative">
                  {/* Curadora avatar */}
                  <img 
                    src="https://lh3.googleusercontent.com/aida-public/AB6AXuC9Sz7L2KgoU4PrqYnQFuxGNV6GrVnzPlkGFtnnnLEGZb9CJMzIcfhbGWfN8ZhSwgjQOwgnR4j6EmAQQ0J8ToixqKdXMZ99GxXgUZ-igA5Xni-1DbcCX-K2ldkn-T3JpwxR8hoYKxumM_z5Pv12ixZtYlf3sgVnIFiRstN5tUsVWgpa9vNdDnUfGlO0RWcAk8t-d_StnJ-YWFc7UvXPZNhcs85Bt6iA-UOTFhwaXFVI_PY8-Tb9tBueYLCsVsba_nndGdMGg3T1kMk" 
                    alt="Dra. Heloísa" 
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover grayscale contrast-125"
                  />
                  {(isPlayingAudio || isCuratorThinking) && (
                    <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                      <Volume2 size={16} className="text-secondary animate-bounce" />
                    </div>
                  )}
                </div>
                <div>
                  <h4 id="virtual-curator-header" className="font-serif font-bold text-sm text-primary uppercase tracking-wide">
                    Audioguia Histórico do IEEP
                  </h4>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-secondary uppercase tracking-wider flex items-center gap-1">
                      <MessageSquare size={10} /> Narração do salão
                    </span>
                    <span className="inline-flex items-center justify-center px-1.5 py-0.5 rounded-full text-[8px] font-mono font-bold uppercase bg-green-100 text-green-800 border border-green-200">
                      ● Disponível
                    </span>
                  </div>
                </div>
              </div>

              {/* Direct room narrative speaking readouts */}
              <button
                onClick={handleNarraSessao}
                className={`w-full sm:w-auto px-4 py-2 font-serif text-xs rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-all ${
                  isPlayingAudio && currentlySpeakingId === `narra-${activeRoomId}`
                    ? 'bg-red-100 border border-red-300 text-red-800' 
                    : 'bg-[#503b0c] text-[#ffdea5] hover:bg-[#684c0f] border border-[#ffdea5]/35 shadow-sm'
                }`}
              >
                {isPlayingAudio && currentlySpeakingId === `narra-${activeRoomId}` ? (
                  <>
                    <VolumeX size={14} /> Parar Áudio-Guia
                  </>
                ) : (
                  <>
                    <Volume2 size={14} /> Narrar Salão Ativo
                  </>
                )}
              </button>
            </div>

            {/* Chat IA preservado para reativação futura; desabilitado por AI_CHAT_ENABLED. */}
            {AI_CHAT_ENABLED && (
            <div className="space-y-3">
              <p className="text-[10px] font-mono leading-none text-slate-500 uppercase tracking-widest block text-left">
                Diálogo com a Curadora Histórica:
              </p>

              <div className="max-h-[220px] overflow-y-auto pr-1 space-y-2.5 flex flex-col pt-1 border border-secondary/10 rounded-xl p-3 bg-surface-container-lowest h-[220px]">
                {curatorMessages.map((msg) => {
                  const isUser = msg.sender === 'user';
                  const isSpeaking = currentlySpeakingId === msg.id;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col max-w-[85%] ${
                        isUser ? 'self-end bg-[#001c40] text-blue-100 rounded-2xl rounded-tr-none px-3 py-2 text-right' : 'self-start bg-amber-500/5 text-primary border border-[#775a19]/15 rounded-2xl rounded-tl-none px-3 py-2 text-left'
                      }`}
                    >
                      <span className="text-[8px] font-mono text-secondary uppercase tracking-widest mb-1 block">
                        {isUser ? 'Você' : 'Dra. Heloísa'}
                      </span>
                      <p className="text-xs leading-relaxed text-justify whitespace-pre-line">
                        {msg.text}
                      </p>
                      {!isUser && (
                        <button
                          onClick={() => speakText(msg.text, msg.id)}
                          className={`mt-2 self-start inline-flex items-center gap-1 px-2.5 py-1 text-[9px] font-mono uppercase tracking-wider rounded-md border transition-all cursor-pointer ${
                            isSpeaking
                              ? 'bg-red-100 border-red-300 text-red-800 font-bold'
                              : 'bg-[#775a19]/10 text-primary border-[#ffdea5]/40 hover:bg-[#775a19]/25'
                          }`}
                        >
                          {isSpeaking ? (
                            <>
                              <VolumeX size={10} /> Escutar silêncio
                            </>
                          ) : (
                            <>
                              <Volume2 size={10} /> Escutar Curadora
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  );
                })}
                {isCuratorThinking && (
                  <div className="self-start max-w-[85%] bg-[#775a19]/5 border border-dashed border-[#ffdea5]/30 rounded-2xl rounded-tl-none px-3.5 py-2.5 text-left flex items-center gap-2">
                    <div className="flex space-x-1">
                      <div className="w-1.5 h-1.5 bg-[#775a19] rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <div className="w-1.5 h-1.5 bg-[#775a19] rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <div className="w-1.5 h-1.5 bg-[#775a19] rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                    <span className="text-[10px] font-mono text-[#775a19] italic font-semibold">
                      Dra. Heloísa está investigando o acervo...
                    </span>
                  </div>
                )}
              </div>

              {/* Suggestions Pills heading */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest flex items-center gap-1 text-left">
                  <Bot size={11} className="text-secondary" /> Selecione uma dúvida frequente na sala:
                </span>
                <div className="flex flex-wrap gap-2 pt-1 text-left">
                  {getPresetQuestions().map((preset, idx) => (
                    <button
                      key={idx}
                      disabled={isCuratorThinking}
                      onClick={() => handleAskCurator(preset)}
                      className="text-[10px] text-[#775a19] bg-[#ffdea5]/15 border border-[#775a19]/25 px-2.5 py-1.5 rounded-lg font-serif italic text-left hover:bg-[#ffdea5]/35 hover:border-[#775a19] transition-all cursor-pointer disabled:opacity-50"
                    >
                      &ldquo;{preset}&rdquo;
                    </button>
                  ))}
                </div>
              </div>

              {/* Live Input typing field */}
              <div className="pt-2">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleAskCurator(customQuestion);
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={customQuestion}
                    onChange={(e) => setCustomQuestion(e.target.value)}
                    placeholder={`Pergunte algo à Dra. Heloísa sobre o(a) ${activeRoom.name}...`}
                    disabled={isCuratorThinking}
                    className="flex-1 px-3 py-2 text-xs bg-surface-container-lowest border border-secondary/25 rounded-xl focus:outline-none focus:border-secondary text-primary disabled:opacity-50 focus:ring-1 focus:ring-secondary/40"
                  />
                  <button
                    type="submit"
                    disabled={isCuratorThinking || !customQuestion.trim()}
                    className="px-3 bg-primary text-secondary-fixed hover:bg-surface-tint rounded-xl flex items-center justify-center cursor-pointer transition-all disabled:opacity-40"
                  >
                    <Send size={14} />
                  </button>
                  {curatorMessages.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                          window.speechSynthesis.cancel();
                        }
                        setCurrentlySpeakingId(null);
                        setIsPlayingAudio(false);
                        setCuratorMessages([
                          {
                            id: `init-${activeRoomId}-${Date.now()}`,
                            sender: 'assistant',
                            text: `Olá novamente! O que mais gostaria de saber a respeito do(a) ${activeRoom.name}? Estou de prontidão.`
                          }
                        ]);
                      }}
                      title="Reiniciar conversa"
                      className="px-2.5 border border-secondary/15 hover:border-red-300 hover:text-red-600 rounded-xl flex items-center justify-center transition-all cursor-pointer"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </form>
              </div>
            </div>
            )}
          </div>
        </div>

        {/* Right Side: Navigation selectors & Curiosidades list */}
        <div className="lg:col-span-4 flex flex-col space-y-6 text-left">
          {/* Quick Select Hallway */}
          <div className="bg-surface-container-low border border-secondary/15 rounded-2xl p-5 space-y-4">
            <h3 className="font-serif font-bold text-sm text-primary uppercase tracking-wider flex items-center gap-1.5">
              <MapPin size={16} className="text-secondary" /> Salões Disponíveis
            </h3>
            
            <div className="space-y-2.5">
              {rooms.map((room) => {
                const isActive = activeRoomId === room.id;
                return (
                  <button
                    key={room.id}
                    onClick={() => setActiveRoomId(room.id)}
                    className={`w-full p-3 rounded-xl border flex items-center gap-3 transition-all cursor-pointer text-left ${
                      isActive 
                        ? 'bg-secondary-container border-secondary text-primary' 
                        : 'bg-surface-container-lowest border-secondary/10 text-on-surface-variant hover:border-secondary/25'
                    }`}
                  >
                    <div className="w-12 h-10 rounded overflow-hidden shrink-0 bg-surface-container-high">
                      {room.image && (
                        <img 
                          src={room.image} 
                          alt={room.name} 
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover grayscale"
                        />
                      )}
                    </div>
                    <div className="truncate flex-1">
                      <p className="font-serif font-semibold text-xs text-primary truncate">
                        {room.name}
                      </p>
                      <p className="text-[10px] text-outline uppercase font-mono truncate">
                        {room.category}
                      </p>
                    </div>
                    {isActive && <div className="w-1.5 h-1.5 bg-[#775a19] rounded-full shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Room Trivia fun facts card */}
          <div className="bg-surface-container-lowest border border-secondary/15 rounded-2xl p-5 space-y-4 text-justify">
            <h3 className="font-serif font-bold text-sm text-primary uppercase tracking-wider flex items-center gap-1.5 border-b border-secondary/10 pb-2">
              <Info size={16} className="text-secondary" /> Curiosidades Históricas
            </h3>

            <div className="space-y-4">
              {(ambientFunFacts[activeRoomId] || []).map((fact, index) => (
                <div key={index} className="flex gap-2.5 items-start">
                  <div className="w-5 h-5 rounded-full bg-secondary/10 text-secondary flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                    {index + 1}
                  </div>
                  <p className="text-xs text-on-surface-variant leading-relaxed">
                    {fact}
                  </p>
                </div>
              ))}
            </div>

            {/* Notification alert log box */}
            {visibleTrivia && (
              <div className="p-3 bg-secondary/5 border border-secondary/15 rounded-xl text-[11px] text-secondary font-mono leading-relaxed mt-2 animate-fade-in relative">
                <button
                  onClick={() => setVisibleTrivia(null)}
                  className="absolute top-1 right-2 hover:text-black font-semibold text-xs cursor-pointer"
                >
                  &times;
                </button>
                <span className="font-serif font-semibold block uppercase tracking-wider text-[10px] mb-0.5 text-primary">{text('visita.error.title')}</span>
                {visibleTrivia}
              </div>
            )}
          </div>
        </div>

      </div>
      ) : (
        <div className="bg-surface-container border border-secondary/15 rounded-2xl p-6 sm:p-8 space-y-6 text-left animate-fade-in">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8 space-y-4">
              {/* Interactive 360 video guidance banner */}
              <div className="bg-[#001430] border border-secondary/25 p-4 rounded-xl flex items-start gap-3 shadow-md">
                <Compass className="text-secondary shrink-0 mt-0.5 animate-spin" style={{ animationDuration: '8s' }} size={18} />
                <div className="text-xs text-slate-300 leading-relaxed font-mono">
                  <strong className="text-secondary uppercase tracking-wider block mb-0.5">{text('visita.video.guide.title')}</strong>
                  {text('visita.video.guide.body')}
                </div>
              </div>

              {/* Polished Visual Thumbnail Box with YouTube Play trigger */}
              <a
                href="https://youtu.be/R8K9jObYinM?si=ODCqKQ2bOJYQxbi3"
                target="_blank"
                rel="noreferrer"
                className="group relative block aspect-video rounded-2xl overflow-hidden shadow-2xl border border-secondary/25 bg-black cursor-pointer transition-all hover:scale-[1.01]"
              >
                {/* Background image representing the tour */}
                {systemImages['visita.apresentacao'] && (
                  <img
                    src={systemImages['visita.apresentacao']}
                    alt={text('visita.video.preview.alt')}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover opacity-60 transition-transform duration-500 group-hover:scale-105"
                  />
                )}
                
                {/* Visual dark overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-black/10" />

                {/* Simulated playback controls / decorative HUD */}
                <div className="absolute inset-0 flex flex-col items-center justify-center space-y-4">
                  {/* Glowing custom play circle */}
                  <div className="w-18 h-18 rounded-full bg-red-600 group-hover:bg-red-500 text-white flex items-center justify-center shadow-lg transition-all transform group-hover:scale-110 active:scale-95 duration-300">
                    <Play size={28} className="fill-current ml-1" />
                  </div>
                  <div className="text-center px-4">
                    <p className="text-white text-base font-serif font-bold tracking-wide drop-shadow-md">
                      {text('visita.video.start')}
                    </p>
                    <p className="text-[11px] text-slate-300 font-mono tracking-wider uppercase mt-1">
                      {text('visita.video.external')}
                    </p>
                  </div>
                </div>

                {/* Tech Badge */}
                <div className="absolute top-4 left-4 bg-red-600/90 text-white font-mono text-[9px] uppercase tracking-widest px-2.5 py-1 rounded-md border border-red-400">
                  {text('visita.video.active')}
                </div>
              </a>
            </div>
            <div className="lg:col-span-4 space-y-5">
              <span className="text-[10px] bg-red-100 text-red-800 font-mono font-bold uppercase tracking-widest px-3 py-1 rounded inline-flex items-center gap-1.5 border border-red-200">
                <Youtube size={12} className="text-red-600 animate-pulse" /> {text('visita.video.badge')}
              </span>
              <h3 className="font-serif font-bold text-2xl text-primary leading-tight">
                {text('visita.video.title')}
              </h3>
              <p className="text-sm text-on-surface-variant leading-relaxed">
                {text('visita.video.description')}
              </p>
              <div className="space-y-3 pt-2">
                <div className="flex gap-2.5 items-start text-xs text-on-surface-variant">
                  <div className="w-1.5 h-1.5 rounded-full bg-secondary shrink-0 mt-1.5" />
                  <span>{text('visita.video.bullet.1')}</span>
                </div>
                <div className="flex gap-2.5 items-start text-xs text-on-surface-variant">
                  <div className="w-1.5 h-1.5 rounded-full bg-secondary shrink-0 mt-1.5" />
                  <span>{text('visita.video.bullet.2')}</span>
                </div>
              </div>
              <div className="pt-4 flex flex-col sm:flex-row gap-3">
                <a
                  href="https://youtu.be/R8K9jObYinM?si=ODCqKQ2bOJYQxbi3"
                  target="_blank"
                  rel="noreferrer"
                  className="px-5 py-2.5 text-xs font-serif text-secondary-fixed bg-primary hover:bg-surface-tint rounded-lg flex items-center justify-center gap-1.5 cursor-pointer shadow-md w-full sm:w-auto"
                >
                  {text('visita.video.open')} <ExternalLink size={14} />
                </a>
                <button
                  onClick={() => setActiveMode('interactive')}
                  className="px-5 py-2.5 text-xs font-serif text-primary border border-secondary/25 hover:bg-secondary/5 rounded-lg cursor-pointer w-full sm:w-auto transition-colors"
                >
                  {text('visita.video.return')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 100-Year IA Reconstruction Modal overlay */}
      {modalRoom && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in text-left">
          <div className="bg-background border-2 border-[#775a19] rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl flex flex-col animate-scale-up">
            
            {/* Header */}
            <div className="bg-[#001430] text-white p-4 flex items-center justify-between border-b border-[#775a19]/50">
              <div className="flex items-center gap-2.5 text-left">
                <Sparkles className="text-[#ffdea5]" size={18} />
                <div>
                  <h3 className="font-serif font-bold text-sm text-[#ffdea5]">
                    Reconstrução Histórica por IA &bull; {modalRoom.name}
                  </h3>
                  <span className="text-[9px] font-mono uppercase tracking-widest text-slate-300 block">
                    Tecnologia Imagen de Restauração Virtual
                  </span>
                </div>
              </div>
              <button
                onClick={() => setModalRoom(null)}
                className="text-slate-200 hover:text-white hover:bg-white/10 p-1.5 rounded-lg font-bold text-lg cursor-pointer transition-colors"
              >
                &times;
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-5">
              
              {/* Interactive Comparison Slider */}
              <div className="space-y-1">
                <p className="text-[10px] font-mono text-outline uppercase tracking-wider text-center">
                  Arraste horizontalmente para comparar o <strong>Estado Atual (Hoje)</strong> com a <strong>Reconstrução de 1926</strong>
                </p>
                
                <div className="relative w-full h-[260px] sm:h-[320px] bg-slate-900 rounded-xl overflow-hidden shadow-lg select-none border border-[#775a19]/25">
                  {/* Reconstructed Background Image (1926) */}
                  {(systemImages[`visita.${modalRoom.id}.historica`] || modalRoom.historicalImage) && (
                    <img
                      src={systemImages[`visita.${modalRoom.id}.historica`] || modalRoom.historicalImage}
                      alt="Reconstrução Há 100 Anos"
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                  )}

                  {/* Modern Foreground Image (Hoje) clipped by sliderPosition */}
                  <div 
                    className="absolute inset-0" 
                    style={{ clipPath: `polygon(0 0, ${sliderPosition}% 0, ${sliderPosition}% 100%, 0 100%)` }}
                  >
                    {(systemImages[`visita.${modalRoom.id}`] || modalRoom.image) && (
                      <img
                        src={systemImages[`visita.${modalRoom.id}`] || modalRoom.image}
                        alt="Estado Hoje"
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                    )}
                  </div>

                  {/* Labels */}
                  <div className="absolute top-3 left-3 bg-primary text-secondary-fixed text-[9px] font-mono font-bold uppercase tracking-widest px-2.5 py-1 rounded shadow-md z-30 pointer-events-none">
                    Hoje (Atual)
                  </div>
                  <div className="absolute top-3 right-3 bg-[#775a19] text-[#ffdea5] text-[9px] font-mono font-bold uppercase tracking-widest px-2.5 py-1 rounded shadow-md border border-[#ffdea5]/50 z-30 pointer-events-none">
                    Anos 1920 (reconstruído)
                  </div>

                  {/* Sliding Divider line and handle */}
                  <div 
                    className="absolute inset-y-0 w-0.5 bg-white shadow-2xl z-20 pointer-events-none"
                    style={{ left: `${sliderPosition}%` }}
                  >
                    <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-white text-primary border border-secondary shadow-lg flex items-center justify-center font-bold text-sm pointer-events-none">
                      ↔
                    </div>
                  </div>

                  {/* Range overlay inputs */}
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={sliderPosition}
                    onChange={(e) => setSliderPosition(Number(e.target.value))}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize z-40"
                  />
                </div>
              </div>

              {/* Historical details description */}
              <div className="space-y-2 text-justify">
                <span className="text-[10px] font-mono uppercase text-[#775a19] font-bold tracking-widest block">
                  Crônica da Memória - Circa {modalRoom.historicalYear || 1926}
                </span>
                <p className="text-xs text-on-surface-variant leading-relaxed">
                  {modalRoom.historicalDetails}
                </p>
              </div>

              {/* Elements Checklist & Prompt */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                
                {/* Historical elements details */}
                <div className="bg-surface-container-lowest border border-secondary/10 p-3.5 rounded-xl space-y-1.5 text-left">
                  <span className="text-[9px] font-mono uppercase text-primary font-bold tracking-wider block">
                    Elementos Restaurados por IA:
                  </span>
                  <ul className="space-y-1">
                    {(modalRoom.historicalElements || []).map((element: string, idx: number) => (
                      <li key={idx} className="text-[10px] text-on-surface-variant flex items-center gap-1.5">
                        <span className="text-secondary font-bold font-mono">•</span>
                        <span>{element}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* AI Prompt metadata info */}
                <div className="bg-amber-50/50 border border-[#775a19]/10 p-3.5 rounded-xl space-y-1.5 text-left font-sans">
                  <span className="text-[9px] font-mono uppercase text-[#775a19] font-bold tracking-wider block">
                    Parâmetros de Geração (Imagen Prompt):
                  </span>
                  <p className="text-[9px] font-mono text-[#775a19] italic leading-relaxed">
                    &ldquo;{modalRoom.iaPromptUsed}&rdquo;
                  </p>
                </div>

              </div>

            </div>

            {/* Footer triggers */}
            <div className="bg-surface-container border-t border-secondary/15 p-4 flex flex-col sm:flex-row justify-between items-center gap-3">
              <span className="text-[10px] font-mono text-outline text-center sm:text-left">
                Museu Digital IEEP &bull; Preservação Integrada
              </span>
              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <button
                  onClick={() => setModalRoom(null)}
                  className="w-full sm:w-auto px-4 py-2 text-xs font-serif text-primary border border-secondary/25 hover:bg-secondary/5 rounded-lg transition-colors cursor-pointer"
                >
                  Fechar Painel
                </button>
                <button
                  onClick={() => {
                    setActiveRoomId(modalRoom.id);
                    setModalRoom(null);
                    setVisibleTrivia(`Você se deslocou até a sala: ${modalRoom.name}. Explore os hotspots locais!`);
                  }}
                  className="w-full sm:w-auto px-4 py-2 text-xs font-serif text-secondary-fixed bg-primary hover:bg-surface-tint rounded-lg flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
                >
                  <ArrowRight size={14} /> Viajar ao Salão Ativo
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
