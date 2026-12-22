import React, { useState, useEffect } from 'react';
import { Artifact, SiteImageSettings } from '../types';
import { Search, SlidersHorizontal, BookOpen, Download, Copy, Check, FileText, Calendar, Building2, Tag, BookMarked, Eye, X, Users, Edit, Trash2, Save, Upload, ChevronLeft, ChevronRight, Plus, Trash, Volume2, VolumeX, Film } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { getEmbedUrl, getYoutubeThumbnail } from '../utils';
import { VIDEO_BUCKET, turso } from '../database';
import { uploadImage } from '../storage';
import { getSiteText } from '../siteContent';

interface AcervoViewProps {
  artifacts: Artifact[];
  onAddArtifact?: (artifact: Artifact) => Promise<void>;
  onUpdateArtifact?: (id: string, updatedFields: Partial<Artifact>) => Promise<void>;
  onDeleteArtifact?: (id: string) => Promise<void>;
  siteTexts?: SiteImageSettings;
}

const ARTIFACT_CODE_PREFIXES: Record<Artifact['type'], string> = {
  'Documento': 'DOC',
  'Objeto': 'OBJ',
  'Vídeo': 'VID',
  'Foto': 'FOTO',
  'Foto de Alunos': 'FALU',
  'Mobiliário': 'MOB',
  'Laboratório': 'LAB',
  'Espaço Físico': 'ESP',
  'Formatura': 'FORM'
};

function generateArtifactCode(artifacts: Artifact[], type: Artifact['type']) {
  const prefix = ARTIFACT_CODE_PREFIXES[type];
  const escapedPrefix = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const sequencePattern = new RegExp(`^${escapedPrefix}-(\\d{3,})-IEEP$`, 'i');
  const sequences = artifacts
    .map((artifact) => artifact.code.match(sequencePattern)?.[1])
    .filter((value): value is string => Boolean(value))
    .map((value) => Number(value));
  const nextSequence = sequences.length ? Math.max(...sequences) + 1 : 1;
  return `${prefix}-${String(nextSequence).padStart(3, '0')}-IEEP`;
}

export default function AcervoView({ artifacts, onAddArtifact, onUpdateArtifact, onDeleteArtifact, siteTexts = {} }: AcervoViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'fotos' | 'videos' | 'documentos'>('all');
  const [selectedDecade, setSelectedDecade] = useState<string>('all');
  const [selectedTheme, setSelectedTheme] = useState<string>('all');
  const [selectedArtifact, setSelectedArtifact] = useState<Artifact | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  // Carousel slider state for viewing multiple images
  const [currentImgIndex, setCurrentImgIndex] = useState(0);

  // Administrative curator direct editing states
  const [adminMode, setAdminMode] = useState(false);
  const [editingArtifact, setEditingArtifact] = useState<Artifact | null>(null);
  const [isCreatingArtifact, setIsCreatingArtifact] = useState(false);

  // Audio narration state
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [audioPaused, setAudioPaused] = useState(false);

  const handlePlayAudio = (id: string, text: string) => {
    if (playingId === id) {
      if (audioPaused) {
        window.speechSynthesis.resume();
        setAudioPaused(false);
      } else {
        window.speechSynthesis.pause();
        setAudioPaused(true);
      }
    } else {
      window.speechSynthesis.cancel();
      
      const cleanText = text
        .replace(/[*#`_\-]/g, '')
        .replace(/IEEP/gi, 'I E E P')
        .replace(/\s+/g, ' ')
        .trim();

      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = 'pt-BR';
      
      const voices = window.speechSynthesis.getVoices();
      
      // Find all voices that are Portuguese
      const ptVoices = voices.filter(v => v.lang.toLowerCase().startsWith('pt'));
      
      // Within Portuguese voices, find Brazilian ones
      const ptBrVoices = ptVoices.filter(v => 
        v.lang.toLowerCase().includes('br') || 
        v.lang.toLowerCase().replace('_', '-').includes('pt-br')
      );
      
      // Prioritize high-quality communicative Brazilian Portuguese voices (Google, Microsoft, Apple, etc.)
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
        setPlayingId(null);
        setAudioPaused(false);
      };

      utterance.onerror = () => {
        setPlayingId(null);
        setAudioPaused(false);
      };

      setPlayingId(id);
      setAudioPaused(false);
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleStopAudio = () => {
    window.speechSynthesis.cancel();
    setPlayingId(null);
    setAudioPaused(false);
  };

  useEffect(() => {
    return () => {
      window.speechSynthesis.cancel();
    };
  }, []);

  // Edit form states
  const [editTitle, setEditTitle] = useState('');
  const [editCode, setEditCode] = useState('');
  const [editYear, setEditYear] = useState(1920);
  const [editDecade, setEditDecade] = useState('1910 - 1950');
  const [editType, setEditType] = useState<Artifact['type']>('Foto');
  const [editThemes, setEditThemes] = useState('');
  const [editStudents, setEditStudents] = useState('');
  const [editImage, setEditImage] = useState('');
  const [editImagesList, setEditImagesList] = useState<string[]>([]);
  const [editNewImageInput, setEditNewImageInput] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editStatus, setEditStatus] = useState<Artifact['status']>('Digitalizado');
  const [editSuccessMsg, setEditSuccessMsg] = useState('');
  const [editErrorMsg, setEditErrorMsg] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const text = (key: string) => getSiteText(siteTexts, key);

  // Reset slider index ONLY when the selected artifact ID changes (so edits don't force-reset visual index to 0)
  useEffect(() => {
    setCurrentImgIndex(0);
    handleStopAudio();
  }, [selectedArtifact?.id]);

  const artifactImages = selectedArtifact
    ? (selectedArtifact.images && selectedArtifact.images.length > 0
      ? selectedArtifact.images
      : [selectedArtifact.image].filter(Boolean))
    : [];
  
  // Safe bounded carousel index to prevent out-of-limits exceptions during dynamic editing
  const carouselMaxIndex = Math.max(0, artifactImages.length - 1);
  const carouselIndex = currentImgIndex > carouselMaxIndex ? carouselMaxIndex : currentImgIndex;
  
  const currentActiveImage = selectedArtifact
    ? (artifactImages[carouselIndex] || selectedArtifact.image)
    : '';

  // Extracted lists
  const decades = ['all', '1860 - 1900', '1910 - 1950', '1960 - 1990', '2000 - Hoje'];
  
  // Collect all unique themes
  const availableThemes = ['all', ...Array.from(new Set(artifacts.flatMap(a => a.themes || [])))];

  // Filtering Logic
  const filteredArtifacts = artifacts.filter((artifact) => {
    const matchesSearch = 
      (artifact.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (artifact.description || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (artifact.code || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (artifact.students && String(artifact.students).toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesCategory = 
      selectedCategory === 'all' || 
      artifact.category === selectedCategory;

    const matchesDecade = 
      selectedDecade === 'all' || 
      artifact.decade === selectedDecade;

    const matchesTheme = 
      selectedTheme === 'all' || 
      (artifact.themes && artifact.themes.includes(selectedTheme));

    return matchesSearch && matchesCategory && matchesDecade && matchesTheme;
  });

  const handleCopyLink = (url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  // Helper utility to convert normal asset/hosted URLs to Base64 safely so they can be embedded in print PDFs
  const urlToBase64 = (url: string): Promise<string | null> => {
    return new Promise((resolve) => {
      if (!url) {
        resolve(null);
        return;
      }
      if (url.startsWith('data:')) {
        resolve(url);
        return;
      }
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0);
            const dataUrl = canvas.toDataURL('image/jpeg');
            resolve(dataUrl);
          } else {
            resolve(null);
          }
        } catch (err) {
          console.error('Canvas conversion error during PDF generation:', err);
          resolve(null);
        }
      };
      img.onerror = () => {
        resolve(null);
      };
      img.src = url;
    });
  };

  const handleDownloadPdf = async (art: Artifact) => {
    setDownloadingPdf(true);
    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      // Style settings: cream archival style background
      doc.setFillColor(255, 254, 251);
      doc.rect(0, 0, 210, 297, 'F');
      
      // Frame borders
      doc.setDrawColor(119, 90, 25); // golden-brown
      doc.setLineWidth(0.4);
      doc.rect(6, 6, 198, 285, 'S');

      // Title & Header section
      doc.setFont('times', 'bold');
      doc.setFontSize(22);
      doc.setTextColor(27, 28, 25);
      doc.text('MUSEU DIGITAL IEEP', 105, 18, { align: 'center' });

      doc.setFont('times', 'italic');
      doc.setFontSize(10);
      doc.setTextColor(119, 90, 25);
      doc.text('Preservação do Patrimônio Escolar do Instituto de Educação do Estado do Pará (155 Anos)', 105, 23, { align: 'center' });

      doc.setDrawColor(119, 90, 25);
      doc.setLineWidth(0.3);
      doc.line(15, 26, 195, 26);

      doc.setFont('times', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(27, 28, 25);
      doc.text('FICHA TÉCNICA DE CATALOGAÇÃO E CONSERVAÇÃO DIGITAL', 105, 33, { align: 'center' });

      // Image loader & insert
      let textStartY = 42;
      let hasInsertedImage = false;

      if (art.image) {
        try {
          const imgBase64 = await urlToBase64(art.image);
          if (imgBase64) {
            let format = 'JPEG';
            if (imgBase64.includes('image/png')) format = 'PNG';
            else if (imgBase64.includes('image/webp')) format = 'WEBP';
            
            doc.addImage(imgBase64, format, 15, 42, 60, 45);
            hasInsertedImage = true;
          }
        } catch (e) {
          console.error('Could not render image onto exportable PDF, continuing with text-only:', e);
        }
      }

      const startX = hasInsertedImage ? 82 : 15;
      
      const metadata = [
        { label: 'Código do Acervo:', value: art.code },
        { label: 'Denominação:', value: art.title },
        { label: 'Ano de Produção:', value: String(art.year) },
        { label: 'Época Correspondente:', value: art.decade },
        { label: 'Tipologia Física:', value: art.type },
        { label: 'Data de Registro:', value: art.registrationDate },
      ];

      if (art.students) {
        metadata.push({ label: 'Sujeitos / Turmas:', value: art.students });
      }

      let currentY = 42;
      metadata.forEach((item) => {
        doc.setFont('times', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(40, 40, 40);
        doc.text(item.label, startX, currentY);
        
        doc.setFont('times', 'normal');
        doc.setFontSize(9.5);
        doc.setTextColor(27, 28, 25);
        
        const labelWidth = 38;
        const valueX = startX + labelWidth;
        const valueWidth = 195 - valueX;
        
        const splitValue = doc.splitTextToSize(item.value, valueWidth);
        doc.text(splitValue, valueX, currentY);
        currentY += (splitValue.length * 4.5) + 1.5;
      });

      let descStartY = Math.max(94, currentY + 4);

      // Section label
      doc.setFont('times', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(119, 90, 25);
      doc.text('DOCUMENTAÇÃO E DISCURSO HISTÓRICO-CIENTÍFICO', 15, descStartY);
      
      doc.setDrawColor(220, 210, 190);
      doc.line(15, descStartY + 2, 195, descStartY + 2);

      // Paragraph wrapping for description
      doc.setFont('times', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(27, 28, 25);
      
      const splitDesc = doc.splitTextToSize(art.description, 180);
      doc.text(splitDesc, 15, descStartY + 8);

      const splitLines = splitDesc.length;
      let finalY = descStartY + 8 + (splitLines * 4.5) + 6;

      // Themes
      if (art.themes && art.themes.length > 0) {
        doc.setFont('times', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(119, 90, 25);
        doc.text('MARCADORES E PALAVRAS-CHAVE:', 15, finalY);
        
        doc.setFont('times', 'normal');
        doc.setTextColor(60, 60, 60);
        const themesStr = art.themes.join(' • ');
        const splitThemes = doc.splitTextToSize(themesStr, 113); // 195 - 82 column width
        doc.text(splitThemes, 82, finalY);
        finalY += (splitThemes.length * 4.5) + 4.0;
      }

      // Add actual preservation status
      doc.setFont('times', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(119, 90, 25);
      doc.text('ESTADO DE CONSERVAÇÃO:', 15, finalY);
      doc.setFont('times', 'italic');
      doc.setTextColor(27, 28, 25);
      doc.text(art.status || 'Digitalizado', 68, finalY);

      // Signature/Validation area styling
      doc.setDrawColor(119, 90, 25);
      doc.line(15, 275, 195, 275);

      doc.setFont('times', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(110, 110, 110);
      doc.text('Curadoria Eletrônica Coletiva - Museu Escolar do Instituto de Educação do Estado do Pará', 105, 280, { align: 'center' });
      doc.text(`Arquivo gerado em: ${new Date().toLocaleDateString('pt-BR')} às ${new Date().toLocaleTimeString('pt-BR')} | Chave de Segurança: SHA-IEEP-${art.id.toUpperCase()}`, 105, 284, { align: 'center' });

      doc.save(`Ficha_Tecnica_IEEP_${art.code.replace(/[-\s]/g, '_')}.pdf`);
    } catch (err) {
      console.error('Error generating PDF with jsPDF:', err);
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Editorial Header */}
      <div className="border-b border-secondary/15 pb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="font-serif font-bold text-3xl text-primary">
            {text('acervo.title')}
          </h2>
          <p className="text-on-surface-variant text-sm mt-2 max-w-3xl leading-relaxed">
            {text('acervo.intro')}
          </p>
        </div>
        
        {(onAddArtifact || onUpdateArtifact) && (
          <div className="flex flex-wrap items-center gap-3 bg-surface-container border border-secondary/15 p-2 rounded-xl text-xs font-sans self-start sm:self-auto shrink-0 shadow-xs">
            {onAddArtifact && (
              <button
                type="button"
                onClick={() => {
                  const year = new Date().getFullYear();
                  const type: Artifact['type'] = 'Foto';
                  setIsCreatingArtifact(true);
                  setEditingArtifact({
                    id: `art-${crypto.randomUUID()}`,
                    code: generateArtifactCode(artifacts, type),
                    title: '',
                    type,
                    typeLabel: type,
                    year,
                    decade: '2000 - Hoje',
                    category: 'fotos',
                    themes: [],
                    image: '',
                    images: [],
                    description: '',
                    status: 'Digitalizado',
                    registrationDate: new Date().toLocaleDateString('pt-BR')
                  });
                  setEditTitle('');
                  setEditCode(generateArtifactCode(artifacts, type));
                  setEditYear(year);
                  setEditDecade('2000 - Hoje');
                  setEditType(type);
                  setEditThemes('');
                  setEditStudents('');
                  setEditImage('');
                  setEditImagesList([]);
                  setEditNewImageInput('');
                  setEditDescription('');
                  setEditStatus('Digitalizado');
                  setEditSuccessMsg('');
                  setEditErrorMsg('');
                  setShowDeleteConfirm(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-[#ffdea5] transition-colors hover:bg-surface-tint"
              >
                <Plus size={13} /> {text('acervo.add')}
              </button>
            )}
            {onUpdateArtifact && (
            <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-primary font-serif font-bold uppercase pl-1">
              <Tag size={13} className="text-[#775a19]" />
              <span>{text('acervo.admin.mode')}</span>
            </div>
            <button
              type="button"
              onClick={() => setAdminMode(!adminMode)}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-mono tracking-wider font-bold transition-all uppercase cursor-pointer ${
                adminMode 
                  ? 'bg-[#775a19] text-[#ffdea5] shadow-xs' 
                  : 'bg-surface-container-high text-outline hover:text-primary border border-secondary/10'
              }`}
            >
              {adminMode ? 'Ativo 🔓' : 'Inativo 🔒'}
            </button>
            </div>
            )}
          </div>
        )}
      </div>

      {/* Filter Toolkit Segment */}
      <section className="bg-surface-container-low border border-secondary/15 p-6 rounded-2xl space-y-6">
        <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center">
          {/* Search bar */}
          <div className="relative flex-1">
            <span className="absolute inset-y-0 left-3 flex items-center text-outline pointer-events-none">
              <Search size={18} />
            </span>
            <input
              type="text"
              placeholder={text('acervo.search')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-surface-container-lowest text-on-surface text-sm rounded-lg border border-secondary/20 focus:outline-none focus:ring-1 focus:ring-secondary focus:border-secondary"
            />
          </div>

          {/* Quick Categories trigger */}
          <div className="flex flex-wrap gap-2 bg-surface-container-high p-1 rounded-lg self-start md:self-auto shrink-0">
            {[
              { id: 'all', label: text('acervo.category.all') },
              { id: 'fotos', label: text('acervo.category.photos') },
              { id: 'videos', label: text('acervo.category.videos') },
              { id: 'documentos', label: text('acervo.category.documents') }
            ].map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id as any)}
                className={`px-4 py-1.5 text-xs font-medium rounded-md transition-all ${
                  selectedCategory === cat.id 
                    ? 'bg-primary text-secondary-fixed font-semibold' 
                    : 'text-on-surface-variant hover:text-primary'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Detailed Dropdown Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-secondary/10 pt-5">
          {/* Era selecting */}
          <div className="space-y-2 text-left">
            <label className="text-xs font-semibold uppercase tracking-wider text-secondary flex items-center gap-1.5">
              <SlidersHorizontal size={12} /> {text('acervo.filter.era')}
            </label>
            <div className="flex flex-wrap gap-1.5">
              {decades.map((d) => (
                <button
                  key={d}
                  onClick={() => setSelectedDecade(d)}
                  className={`px-3 py-1 text-xs rounded transition-all border ${
                    selectedDecade === d
                      ? 'bg-secondary-container text-on-secondary-container border-secondary font-medium'
                      : 'bg-surface-container-lowest text-on-surface-variant border-secondary/10 hover:border-secondary/30'
                  }`}
                >
                  {d === 'all' ? text('acervo.filter.era.all') : d}
                </button>
              ))}
            </div>
          </div>

          {/* Theme tag selecting */}
          <div className="space-y-2 text-left">
            <label className="text-xs font-semibold uppercase tracking-wider text-secondary flex items-center gap-1.5">
              <Tag size={12} /> {text('acervo.filter.theme')}
            </label>
            <div className="flex flex-wrap gap-1.5">
              {availableThemes.map((t) => (
                <button
                  key={t}
                  onClick={() => setSelectedTheme(t)}
                  className={`px-3 py-1 text-xs rounded transition-all border capitalize ${
                    selectedTheme === t
                      ? 'bg-[#775a19] text-white border-transparent font-medium'
                      : 'bg-surface-container-lowest text-on-surface-variant border-secondary/10 hover:border-secondary/30'
                  }`}
                >
                  {t === 'all' ? text('acervo.filter.theme.all') : t}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Search results notice */}
      <div className="flex justify-between items-center text-xs text-outline font-mono">
        <span>{text('acervo.results.prefix')} {filteredArtifacts.length} {text('acervo.results.suffix')}</span>
        {(searchTerm || selectedCategory !== 'all' || selectedDecade !== 'all' || selectedTheme !== 'all') && (
          <button
            onClick={() => {
              setSearchTerm('');
              setSelectedCategory('all');
              setSelectedDecade('all');
              setSelectedTheme('all');
            }}
            className="text-secondary hover:underline cursor-pointer"
          >
            {text('acervo.filters.clear')}
          </button>
        )}
      </div>

      {/* Artifacts Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredArtifacts.map((item) => (
          <div 
            key={item.id}
            className="bg-surface-container-lowest rounded-2xl overflow-hidden border border-secondary/15 flex flex-col h-full hover:shadow-md transition-all group"
          >
            {/* Visual Header */}
            <div className="h-48 bg-surface-container-high relative overflow-hidden flex items-center justify-center">
              {item.category === 'videos' || item.type === 'Vídeo' ? (
                <div className="w-full h-full relative">
                  {(() => {
                    const embed = getEmbedUrl(item.image || '');
                    const ytThumb = getYoutubeThumbnail(item.image || '');
                    const isDirectVideo = item.image && (item.image.startsWith('data:video/') || item.image.endsWith('.mp4') || item.image.endsWith('.webm') || item.image.endsWith('.ogg'));
                    
                    if (isDirectVideo) {
                      return <video src={item.image} className="w-full h-full object-cover" muted playsInline preload="none" />;
                    } else if (ytThumb) {
                      return (
                        <img 
                          src={ytThumb} 
                          alt={item.title} 
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      );
                    } else if (embed.isEmbed) {
                      return (
                        <div className="w-full h-full bg-slate-950 flex items-center justify-center">
                          <Film size={44} className="text-[#ffdea5] opacity-40 animate-pulse" />
                        </div>
                      );
                    } else if (!item.image) {
                      return (
                        <div className="w-full h-full bg-gradient-to-br from-[#fcfbf9] to-[#ebdcb9] flex flex-col items-center justify-center p-4 text-[#775a19] border-b border-secondary/10">
                          <FileText size={44} className="stroke-[1.5] mb-2" />
                          <span className="text-[9px] uppercase tracking-widest font-mono font-bold text-[#775a19]/80">{text('acervo.card.no-image')}</span>
                        </div>
                      );
                    } else {
                      return (
                        <img 
                          src={item.image} 
                          alt={item.title} 
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      );
                    }
                  })()}
                  <div className="absolute inset-0 bg-black/35 flex items-center justify-center group-hover:bg-black/50 transition-colors z-10">
                    <span className="w-11 h-11 rounded-full bg-secondary text-primary font-bold flex items-center justify-center shadow-lg transition-transform group-hover:scale-110 active:scale-95">
                      ▶
                    </span>
                  </div>
                </div>
              ) : item.category === 'documentos' && (!item.image || item.image.startsWith('data:application/') || item.image.startsWith('data:text/')) ? (
                <div className="w-full h-full bg-gradient-to-br from-[#fcfbf9] to-[#ebdcb9] flex flex-col items-center justify-center p-4 text-[#775a19] border-b border-secondary/10">
                  <FileText size={44} className="stroke-[1.5] mb-2 animate-pulse" />
                  <span className="text-[9px] uppercase tracking-widest font-mono font-bold text-[#775a19]/80">{text('acervo.card.rare-document')}</span>
                </div>
              ) : (
                <img 
                  src={item.image} 
                  alt={item.title} 
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              )}
              <span className="absolute top-3 left-3 bg-primary/95 text-secondary-fixed text-[10px] font-mono uppercase tracking-widest px-2.5 py-1 rounded shadow-sm z-20">
                {item.typeLabel}
              </span>
              <span className={`absolute top-3 right-3 text-[9px] font-mono uppercase tracking-widest px-2 py-0.5 rounded shadow-sm flex items-center z-20 ${
                item.status === 'Digitalizado' ? 'bg-green-100 text-green-800' :
                item.status === 'Publicado' ? 'bg-primary-fixed text-on-primary-fixed-variant' :
                'bg-orange-100 text-orange-800'
              }`}>
                {item.status}
              </span>
            </div>

            {/* Content info */}
            <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] text-outline font-medium">
                  <span>{item.code}</span>
                  <span className="font-serif italic">{item.year}</span>
                </div>
                <h3 className="font-serif font-bold text-lg text-primary tracking-wide leading-snug group-hover:text-secondary transition-colors line-clamp-1">
                  {item.title}
                </h3>
                <p className="text-xs text-on-surface-variant leading-relaxed line-clamp-3 text-justify">
                  {item.description}
                </p>
              </div>

              {/* Bottom tag descriptors */}
              <div className="space-y-3 pt-3 border-t border-secondary/10">
                <div className="flex flex-wrap gap-1">
                  {item.themes.map((theme) => (
                    <span 
                      key={theme} 
                      className="text-[9px] font-semibold tracking-wider font-mono uppercase bg-surface-container text-[#775a19] px-2 py-0.5 rounded"
                    >
                      {theme}
                    </span>
                  ))}
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => setSelectedArtifact(item)}
                    className="flex-1 py-1.5 bg-surface-container hover:bg-[#ffdea5]/50 hover:text-[#775a19] text-primary rounded-lg text-xs font-serif font-medium tracking-wide flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Eye size={12} /> {text('acervo.card.details')}
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePlayAudio(item.id, `${item.title}. ${item.description}`)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-sans font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-xs shrink-0 ${
                      playingId === item.id 
                        ? 'bg-[#775a19] text-[#ffdea5] animate-pulse font-bold' 
                        : 'bg-surface-container text-primary hover:bg-[#ebdcb9]/40 hover:text-[#775a19]'
                    }`}
                    title={playingId === item.id ? (audioPaused ? "Retomar áudio" : "Pausar áudio") : "ouvir descrição"}
                  >
                    {playingId === item.id ? (
                      audioPaused ? (
                        <span className="flex items-center gap-1"><VolumeX size={13} /> {text('acervo.card.audio.resume')}</span>
                      ) : (
                        <span className="flex items-center gap-1">
                          <span className="flex items-end gap-0.5 h-3">
                            <span className="w-0.5 bg-[#ffdea5] animate-bounce" style={{ height: '100%', animationDuration: '0.6s' }}></span>
                            <span className="w-0.5 bg-[#ffdea5] animate-bounce" style={{ height: '60%', animationDuration: '0.4s' }}></span>
                            <span className="w-0.5 bg-[#ffdea5] animate-bounce" style={{ height: '80%', animationDuration: '0.8s' }}></span>
                          </span>
                          <span>{text('acervo.card.audio.playing')}</span>
                        </span>
                      )
                    ) : (
                      <span className="flex items-center gap-1"><Volume2 size={13} /> {text('acervo.card.audio')}</span>
                    )}
                  </button>
                  {adminMode && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsCreatingArtifact(false);
                        setEditingArtifact(item);
                        setEditTitle(item.title);
                        setEditCode(item.code);
                        setEditYear(item.year);
                        setEditDecade(item.decade);
                        setEditType(item.type);
                        setEditThemes(item.themes.join(', '));
                        setEditStudents(item.students || '');
                        setEditImage(item.image);
                        setEditImagesList(item.images && item.images.length > 0 ? item.images : (item.image ? [item.image] : []));
                        setEditNewImageInput('');
                        setEditDescription(item.description);
                        setEditStatus(item.status);
                      }}
                      className="px-3 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg text-xs font-serif font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                      title="Editar registro histórico"
                    >
                      <Edit size={12} /> {text('acervo.card.edit')}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </section>

      {/* Empty States */}
      {filteredArtifacts.length === 0 && (
        <div className="text-center py-16 bg-surface-container-low rounded-2xl border border-secondary/15 space-y-3">
          <BookMarked size={48} className="mx-auto text-outline/50 stroke-[1.5]" />
          <h3 className="font-serif font-bold text-lg text-primary">{text('acervo.empty.title')}</h3>
          <p className="text-xs text-on-surface-variant max-w-sm mx-auto">
            {text('acervo.empty.body')}
          </p>
        </div>
      )}

      {/* Full Digital Preservatory Archiving Modal (Ficha Técnica) */}
      {selectedArtifact && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div 
            className="bg-background max-w-4xl w-full rounded-2xl shadow-2xl overflow-hidden border border-secondary/20 flex flex-col md:flex-row relative animate-fade-in custom-scrollbar scale-100 max-h-[90vh] overflow-y-auto md:overflow-y-visible"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Direct Close Button */}
            <button
              onClick={() => setSelectedArtifact(null)}
              className="absolute top-4 right-4 z-50 p-2 text-white bg-black/50 hover:bg-black/80 rounded-full transition-all cursor-pointer"
              aria-label="Fecar modal"
            >
              <X size={18} />
            </button>

            {/* Left side Image visualizer with direct link options and carousel controls */}
            <div className="md:w-1/2 bg-slate-950 flex flex-col justify-between relative h-80 md:h-auto min-h-[360px] overflow-hidden">
              {selectedArtifact.category === 'videos' || selectedArtifact.type === 'Vídeo' ? (
                <div className="absolute inset-0 z-0 bg-black flex items-center justify-center w-full h-full">
                  {(() => {
                    const embed = getEmbedUrl(currentActiveImage || selectedArtifact.image || '');
                    if (embed.isEmbed) {
                      return (
                        <iframe
                          src={embed.url}
                          className="w-full h-full aspect-video"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                          title={selectedArtifact.title}
                          style={{ border: 0 }}
                        />
                      );
                    }
                    return (
                      <video 
                        src={currentActiveImage || selectedArtifact.image} 
                        controls 
                        autoPlay
                        playsInline
                        className="w-full h-full object-contain"
                      />
                    );
                  })()}
                </div>
              ) : selectedArtifact.category === 'documentos' && (!currentActiveImage || currentActiveImage.startsWith('data:application/') || currentActiveImage.startsWith('data:text/')) ? (
                <div className="absolute inset-0 bg-gradient-to-br from-[#fcfbf9] to-[#ebdcb9] flex flex-col justify-center items-center p-6 text-justify select-none border-r border-[#775a19]/15">
                  <div className="border border-dashed border-[#775a19]/40 rounded-xl p-5 w-full h-full flex flex-col justify-between text-center bg-white/40 backdrop-blur-sm shadow-inner">
                    <div className="space-y-4 my-auto">
                      <FileText size={48} className="text-[#775a19] mx-auto animate-pulse" />
                      <div className="space-y-1.5">
                        <h4 className="font-serif font-bold text-sm text-primary uppercase leading-tight">
                          {selectedArtifact.title}
                        </h4>
                        <span className="text-[9px] font-mono uppercase bg-[#775a19]/10 text-[#775a19] px-2 py-0.5 rounded inline-block font-bold">
                          Digitalização Oficial IEEP
                        </span>
                      </div>
                    </div>
                    
                    <div className="text-[10px] text-outline italic mt-2">
                       Este manuscrito raro foi digitalizado e submetido para preservação. Integridade sob ID: <strong className="font-mono">{selectedArtifact.code}</strong>.
                    </div>
                  </div>
                </div>
              ) : (
                <div className="absolute inset-0 flex items-center justify-center bg-slate-950">
                  <img 
                    src={currentActiveImage} 
                    alt={`${selectedArtifact.title} - Imagem ${carouselIndex + 1}`} 
                    className="w-full h-full object-contain opacity-95 transition-all duration-300"
                  />
                </div>
              )}
              
              {/* Image Navigation Controls */}
              {artifactImages && artifactImages.length > 1 && (
                <>
                  {/* Left arrow button */}
                  <button
                    type="button"
                    onClick={() => setCurrentImgIndex((prev) => (prev > 0 ? prev - 1 : artifactImages.length - 1))}
                    className="absolute left-3 top-1/2 -translate-y-1/2 z-30 p-2 rounded-full bg-black/55 hover:bg-black/85 text-[#ffdea5] hover:text-white transition-all cursor-pointer backdrop-blur-sm border border-white/10 shadow-lg"
                    title="Imagem Anterior"
                  >
                    <ChevronLeft size={18} strokeWidth={2.5} />
                  </button>

                  {/* Right arrow button */}
                  <button
                    type="button"
                    onClick={() => setCurrentImgIndex((prev) => (prev < artifactImages.length - 1 ? prev + 1 : 0))}
                    className="absolute right-3 top-1/2 -translate-y-1/2 z-30 p-2 rounded-full bg-black/55 hover:bg-black/85 text-[#ffdea5] hover:text-white transition-all cursor-pointer backdrop-blur-sm border border-white/10 shadow-lg"
                    title="Próxima Imagem"
                  >
                    <ChevronRight size={18} strokeWidth={2.5} />
                  </button>

                  {/* Page indicator pill (e.g., Foto 2 de 3) */}
                  <div className="absolute top-4 left-4 z-30 px-2.5 py-1 rounded-md bg-black/60 border border-white/10 text-[9px] text-[#ffdea5] font-mono tracking-widest uppercase font-bold backdrop-blur-sm">
                    Foto: {carouselIndex + 1} de {artifactImages.length}
                  </div>

                  {/* Visual dots indicators at bottom of slider */}
                  <div className="absolute bottom-18 left-0 right-0 z-30 flex justify-center gap-1.5">
                    {artifactImages.map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setCurrentImgIndex(idx)}
                        className={`w-2 h-2 rounded-full transition-all duration-200 cursor-pointer ${
                          idx === carouselIndex ? 'bg-[#ffdea5] scale-125' : 'bg-white/40 hover:bg-white/70'
                        }`}
                        title={`Visualizar foto ${idx + 1}`}
                      />
                    ))}
                  </div>
                </>
              )}

              {/* Cover Gradient overlay for text information on photos */}
              {selectedArtifact.category !== 'videos' && selectedArtifact.type !== 'Vídeo' && (
                <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/85 via-black/40 to-transparent z-10 pointer-events-none" />
              )}
              
              {/* Direct image locator button absolute to fulfill: "possível adicionar links diretos para as imagens do HTML" */}
              <div className="absolute bottom-4 left-4 right-4 z-25 flex flex-col gap-1.5">
                <span className="text-[9px] bg-[#775a19] text-[#ffdea5] border border-[#ffdea5]/30 font-mono px-2 py-0.5 rounded self-start uppercase tracking-wider font-bold shadow">
                  Mídia Ativa {artifactImages.length > 1 ? `(${carouselIndex + 1}/${artifactImages.length})` : ''}
                </span>
                
                {/* User rule alignment: button copying real absolute URL */}
                <div className="flex gap-2">
                  <button
                    onClick={() => handleCopyLink(currentActiveImage)}
                    className="flex-1 py-1.5 bg-black/60 hover:bg-black/90 text-white rounded text-[11px] flex items-center justify-center gap-1.5 transition-all border border-white/10 cursor-pointer backdrop-blur-sm font-semibold hover:border-white/30"
                  >
                    {copiedLink ? <Check size={11} className="text-green-400 font-bold" /> : <Copy size={11} />}
                    {copiedLink ? 'Copiado!' : 'Copiar URL desta Mídia'}
                  </button>
                  {currentActiveImage && !currentActiveImage.startsWith('data:') && (
                    <a
                      href={currentActiveImage}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 bg-primary/95 hover:bg-primary text-[#ffdea5] rounded text-[11px] flex items-center justify-center transition-all border border-secondary/25 cursor-pointer font-serif"
                    >
                      Abrir Guia
                    </a>
                  )}
                </div>
              </div>
            </div>

            {/* Right side Museum Database Form registry */}
            <div className="md:w-1/2 p-6 md:p-8 flex flex-col justify-between gap-6 overflow-y-auto max-h-[60vh] md:max-h-[90vh]">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs uppercase tracking-widest text-[#775a19] font-bold">
                    Registro de Preservação IEEP
                  </span>
                  <span className="text-[10px] px-2 py-0.5 bg-secondary-container text-on-secondary-container rounded font-mono">
                    {selectedArtifact.decade}
                  </span>
                </div>

                <div className="border-b border-secondary/15 pb-2">
                  <h3 className="font-serif font-bold text-2xl text-primary leading-tight">
                    {selectedArtifact.title}
                  </h3>
                </div>

                {/* Grid metadata */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-surface-container p-2.5 rounded border border-secondary/10 flex items-center gap-2">
                    <FileText size={14} className="text-secondary" />
                    <div>
                      <p className="text-[9px] uppercase text-outline font-semibold">{text('acervo.modal.code')}</p>
                      <p className="font-mono font-medium text-primary">{selectedArtifact.code}</p>
                    </div>
                  </div>

                  <div className="bg-surface-container p-2.5 rounded border border-secondary/10 flex items-center gap-2">
                    <Calendar size={14} className="text-secondary" />
                    <div>
                      <p className="text-[9px] uppercase text-outline font-semibold">{text('acervo.modal.year')}</p>
                      <p className="font-serif font-medium text-primary">{selectedArtifact.year}</p>
                    </div>
                  </div>

                  <div className="bg-surface-container p-2.5 rounded border border-secondary/10 flex items-center gap-2">
                    <Building2 size={14} className="text-secondary" />
                    <div>
                      <p className="text-[9px] uppercase text-outline font-semibold">{text('acervo.modal.category')}</p>
                      <p className="font-serif font-medium text-primary">{selectedArtifact.type}</p>
                    </div>
                  </div>

                  <div className="bg-surface-container p-2.5 rounded border border-secondary/10 flex items-center gap-2">
                    <Check size={14} className="text-secondary" />
                    <div>
                      <p className="text-[9px] uppercase text-outline font-semibold">{text('acervo.modal.registration')}</p>
                      <p className="font-mono font-medium text-primary">{selectedArtifact.registrationDate}</p>
                    </div>
                  </div>
                </div>

                {/* Associated Students / Pupils banner */}
                {selectedArtifact.students && (
                  <div className="bg-[#ebdcb9]/20 border border-[#775a19]/15 p-3 rounded-xl flex items-start gap-2.5">
                    <Users size={16} className="text-[#775a19] mt-0.5 shrink-0" />
                    <div>
                      <h5 className="text-[10px] font-bold uppercase tracking-wider text-[#775a19] font-mono">
                        Alunas(os) ou Turma Relacionada
                      </h5>
                      <p className="text-xs text-primary font-serif font-medium mt-0.5">
                        {selectedArtifact.students}
                      </p>
                    </div>
                  </div>
                )}

                {/* Description of the registry */}
                <div className="space-y-2.5 text-justify bg-surface-container-low p-4 rounded-xl border border-secondary/10 relative">
                  <div className="flex items-center justify-between gap-2 border-b border-secondary/10 pb-2">
                    <h4 className="text-xs font-semibold text-primary uppercase tracking-wide flex items-center gap-1.5">
                      <BookOpen size={13} className="text-[#775a19]" /> Descrição Científica & Histórica
                    </h4>
                    
                    {/* Beautiful Audio Player Controller */}
                    <button
                      type="button"
                      onClick={() => handlePlayAudio(selectedArtifact.id, `${selectedArtifact.title}. ${selectedArtifact.description}`)}
                      className={`px-3 py-1 rounded-full text-[11px] font-sans font-semibold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs ${
                        playingId === selectedArtifact.id
                          ? 'bg-[#775a19] text-[#ffdea5] ring-2 ring-[#775a19]/20 font-bold'
                          : 'bg-[#ebdcb9]/40 hover:bg-[#775a19] hover:text-white text-[#775a19] border border-[#775a19]/20'
                      }`}
                      title={playingId === selectedArtifact.id ? (audioPaused ? "Retomar áudio" : "Pausar áudio") : "Narração de áudio por voz virtual"}
                    >
                      {playingId === selectedArtifact.id ? (
                        audioPaused ? (
                          <>
                            <Volume2 size={11} className="stroke-[2.5]" />
                            <span>Retomar Áudio</span>
                          </>
                        ) : (
                          <>
                            <span className="flex items-end gap-0.5 h-2.5">
                              <span className="w-0.5 bg-[#ffdea5] animate-bounce" style={{ height: '100%', animationDuration: '0.6s' }}></span>
                              <span className="w-0.5 bg-[#ffdea5] animate-bounce" style={{ height: '60%', animationDuration: '0.4s' }}></span>
                              <span className="w-0.5 bg-[#ffdea5] animate-bounce" style={{ height: '80%', animationDuration: '0.8s' }}></span>
                            </span>
                            <span>Pausar</span>
                          </>
                        )
                      ) : (
                        <>
                          <Volume2 size={11} className="stroke-[2.5]" />
                          <span>{text('acervo.audio.button')}</span>
                        </>
                      )}
                    </button>
                  </div>
                  
                  <p className="text-xs text-on-surface-variant leading-relaxed">
                    {selectedArtifact.description}
                  </p>

                  {playingId === selectedArtifact.id && (
                    <div className="flex items-center justify-between gap-2 mt-2 pt-2 border-t border-dashed border-secondary/10 text-[10px] text-[#775a19] font-mono animate-fade-in">
                      <span className="flex items-center gap-1.5">
                        <span className="flex h-2 w-2 relative">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                        </span>
                        {audioPaused ? 'Audiodescrição pausada' : 'Reproduzindo audiodescrição em pt-BR'}
                      </span>
                      <button 
                        onClick={handleStopAudio}
                        className="text-[10px] underline hover:text-[#775a19]/75 uppercase tracking-wider font-bold cursor-pointer"
                      >
                        Parar
                      </button>
                    </div>
                  )}
                </div>

                {/* Keyword items tags */}
                <div className="flex flex-wrap gap-1 pt-2">
                  {selectedArtifact.themes.map((theme) => (
                    <span 
                      key={theme} 
                      className="text-[9px] font-mono uppercase tracking-wider bg-[#ffdea5]/40 border border-[#775a19]/15 text-[#775a19] px-2.5 py-0.5 rounded"
                    >
                      #{theme}
                    </span>
                  ))}
                </div>
              </div>

              {/* Bottom Actions of the modal */}
              <div className="border-t border-secondary/15 pt-4 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => handleDownloadPdf(selectedArtifact)}
                  disabled={downloadingPdf}
                  className="flex-1 min-w-[200px] py-2.5 bg-primary hover:bg-surface-tint text-[#ffdea5] rounded-lg text-xs font-serif font-bold tracking-wide flex items-center justify-center gap-1.5 transition-all shadow cursor-pointer disabled:opacity-50"
                >
                  <Download size={14} /> 
                  {downloadingPdf ? 'Processando PDF...' : 'Exportar Ficha Oficial (PDF)'}
                </button>
                {adminMode && (
                  <button
                    type="button"
                    onClick={() => {
                      const art = selectedArtifact;
                      setSelectedArtifact(null); // Close details modal
                      setIsCreatingArtifact(false);
                      setEditingArtifact(art);
                      setEditTitle(art.title);
                      setEditCode(art.code);
                      setEditYear(art.year);
                      setEditDecade(art.decade);
                      setEditType(art.type);
                      setEditThemes(art.themes.join(', '));
                      setEditStudents(art.students || '');
                      setEditImage(art.image);
                      setEditImagesList(art?.images && art?.images.length > 0 ? art.images : (art?.image ? [art.image] : []));
                      setEditNewImageInput('');
                      setEditDescription(art.description);
                      setEditStatus(art.status);
                    }}
                    className="px-4 py-2.5 bg-blue-50 text-blue-800 hover:bg-blue-100 border border-blue-200 rounded-lg text-xs font-serif font-bold tracking-wide flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Edit size={14} /> Editar
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedArtifact(null)}
                  className="px-4 py-2.5 bg-transparent border border-secondary/35 text-primary hover:bg-surface-container rounded-lg text-xs font-semibold cursor-pointer ml-auto"
                >
                  Voltar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Admin Action: Direct Edit Overlay Modal */}
      {editingArtifact && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-background max-w-2xl w-full rounded-2xl shadow-2xl p-6 border border-secondary/25 relative animate-fade-in text-left max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setEditingArtifact(null)}
              className="absolute top-4 right-4 p-1.5 hover:bg-surface-container rounded-full text-outline transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
            
            <div className="border-b border-secondary/15 pb-4 mb-4">
              <h3 className="font-serif font-bold text-xl text-primary">
                {isCreatingArtifact ? 'Adicionar Registro ao Acervo' : 'Modificar Registro do Acervo (Modo Administrador)'}
              </h3>
              <p className="text-[11px] text-outline mt-1 font-mono">
                Item ID: {editingArtifact.id} | Código: {editingArtifact.code}
              </p>
            </div>

            {editSuccessMsg && (
              <div className="p-3 bg-green-50 text-green-800 border border-green-200 text-xs rounded-xl mb-4 font-bold font-serif flex items-center gap-2">
                <Check size={16} />
                {editSuccessMsg}
              </div>
            )}

            {editErrorMsg && (
              <div className="p-3 bg-red-50 text-red-850 border border-red-200 text-xs rounded-xl mb-4 font-bold font-serif flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-red-650 rounded-full shrink-0" />
                {editErrorMsg}
              </div>
            )}

            <form onSubmit={async (e) => {
              e.preventDefault();
              if (isCreatingArtifact ? !onAddArtifact : !onUpdateArtifact) return;
              setEditErrorMsg('');

              // Automatic fallbacks for unattached media input URLs
              let finalImages = [...editImagesList];
              if (editNewImageInput.trim() && !finalImages.includes(editNewImageInput.trim())) {
                finalImages.push(editNewImageInput.trim());
              }
              if (finalImages.length === 0 && editImage) {
                finalImages = [editImage];
              }

              if (finalImages.length === 0) {
                setEditErrorMsg('Favor fornecer ao menos uma imagem ou mídia para o artefato!');
                return;
              }

              const finalThemes = editThemes.split(',').map(s => s.trim()).filter(Boolean);
              const updatedCategory = editType === 'Foto' || editType === 'Foto de Alunos' ? 'fotos' : editType === 'Vídeo' ? 'videos' : 'documentos';
              
              const updatedArtifact: Artifact = {
                ...editingArtifact,
                title: editTitle,
                code: editCode,
                year: Number(editYear),
                decade: editDecade,
                type: editType,
                themes: finalThemes,
                students: editStudents,
                image: finalImages[0] || editImage,
                images: finalImages,
                description: editDescription,
                status: editStatus,
                typeLabel: editType,
                category: updatedCategory
              };

              try {
                if (isCreatingArtifact && onAddArtifact) {
                  await onAddArtifact(updatedArtifact);
                } else if (!isCreatingArtifact && onUpdateArtifact) {
                  await onUpdateArtifact(editingArtifact.id, updatedArtifact);
                } else {
                  return;
                }

                // Update selectedArtifact state so the details page updates immediately
                setSelectedArtifact(updatedArtifact);

                setEditNewImageInput('');
                setEditSuccessMsg(isCreatingArtifact ? 'Novo item cadastrado com sucesso no acervo!' : 'Alterações salvas com sucesso no acervo!');
                
                setTimeout(() => {
                  setEditSuccessMsg('');
                  setEditingArtifact(null);
                }, 1500);
              } catch (err: any) {
                setEditErrorMsg('Falha ao salvar no Turso: ' + (err.message || String(err)));
              }
            }} className="space-y-4 text-xs font-sans">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1 text-left">
                  <label className="font-bold text-primary block uppercase">Código de Catalogação</label>
                  <input
                    type="text"
                    required
                    value={editCode}
                    readOnly
                    className="w-full p-2.5 bg-surface-container border border-secondary/20 rounded-md text-xs font-mono text-on-surface-variant"
                  />
                  <p className="text-[10px] text-on-surface-variant">Gerado automaticamente pela tipologia do registro.</p>
                </div>
                
                <div className="space-y-1 text-left">
                  <label className="font-bold text-primary block uppercase">Título do Registro</label>
                  <input
                    type="text"
                    required
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full p-2.5 bg-background border border-secondary/20 rounded-md focus:outline-none focus:ring-1 focus:ring-secondary text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1 text-left">
                  <label className="font-bold text-primary block uppercase">Ano exato</label>
                  <input
                    type="number"
                    required
                    value={editYear}
                    onChange={(e) => setEditYear(Number(e.target.value))}
                    className="w-full p-2.5 bg-background border border-secondary/20 rounded-md focus:outline-none focus:ring-1 focus:ring-secondary text-xs"
                  />
                </div>

                <div className="space-y-1 text-left">
                  <label className="font-bold text-primary block uppercase">Década Relacionada</label>
                  <select
                    value={editDecade}
                    onChange={(e) => setEditDecade(e.target.value)}
                    className="w-full p-2.5 bg-background border border-secondary/20 rounded-md text-xs focus:outline-none focus:ring-1 focus:ring-secondary"
                  >
                    <option value="1860 - 1900">1860 - 1900 (Império)</option>
                    <option value="1910 - 1950">1910 - 1950 (República e Era de Ouro)</option>
                    <option value="1960 - 1990">1960 - 1990 (Modernização)</option>
                    <option value="2000 - Hoje">2000 - Hoje (Preservação Ativa)</option>
                  </select>
                </div>

                <div className="space-y-1 text-left">
                  <label className="font-bold text-primary block uppercase">Status do Registro</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as any)}
                    className="w-full p-2.5 bg-background border border-secondary/20 rounded-md text-xs focus:outline-none focus:ring-1 focus:ring-secondary"
                  >
                    <option value="Digitalizado">Digitalizado</option>
                    <option value="Em Restauro">Em Restauro</option>
                    <option value="Publicado">Publicado</option>
                    <option value="Pendente">Pendente</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1 text-left">
                  <label className="font-bold text-primary block uppercase">Tipo Físico</label>
                  <select
                    value={editType}
                    onChange={(e) => {
                      const nextType = e.target.value as Artifact['type'];
                      setEditType(nextType);
                      if (isCreatingArtifact) {
                        setEditCode(generateArtifactCode(artifacts, nextType));
                      } else {
                        const currentPrefix = /^([A-Z]+)-\d+-IEEP$/i.exec(editCode)?.[1]?.toUpperCase();
                        if (!currentPrefix || currentPrefix !== ARTIFACT_CODE_PREFIXES[nextType]) {
                          setEditCode(generateArtifactCode(
                            artifacts.filter((artifact) => artifact.id !== editingArtifact?.id),
                            nextType
                          ));
                        }
                      }
                    }}
                    className="w-full p-2.5 bg-background border border-secondary/20 rounded-md text-xs"
                  >
                    <option value="Foto">Foto</option>
                    <option value="Foto de Alunos">Foto de Alunos</option>
                    <option value="Objeto">Objeto</option>
                    <option value="Vídeo">Vídeo</option>
                    <option value="Documento">Documento</option>
                    <option value="Mobiliário">Mobiliário</option>
                    <option value="Laboratório">Laboratório</option>
                    <option value="Espaço Físico">Espaço Físico</option>
                    <option value="Formatura">Formatura</option>
                  </select>
                </div>

                <div className="space-y-1 text-left">
                  <label className="font-bold text-primary block uppercase">Marcadores / Temas (Vírgula)</label>
                  <input
                    type="text"
                    value={editThemes}
                    onChange={(e) => setEditThemes(e.target.value)}
                    placeholder="e.g. Arquitetura, Ensino, Livros"
                    className="w-full p-2.5 bg-background border border-secondary/20 rounded-md focus:outline-none text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1 text-left">
                <label className="font-bold text-primary block uppercase">Alunos ou Turma de Origem (Opcional)</label>
                <input
                  type="text"
                  value={editStudents}
                  onChange={(e) => setEditStudents(e.target.value)}
                  placeholder="e.g. Turma diplomada de 1926"
                  className="w-full p-2.5 bg-background border border-secondary/20 rounded-md text-xs"
                />
              </div>

              <div className="space-y-3 text-left">
                <label className="font-bold text-primary block uppercase">Mídias e Coleção de Fotos do Artefato</label>
                
                {/* Visual grid list of registered images */}
                {editImagesList.length > 0 ? (
                  <div className="space-y-2">
                    <p className="text-[10px] text-[#775a19]/80 italic font-serif">
                      Você possui {editImagesList.length} mídia(s) cadastrada(s) para este artefato. A primeira foto será usada como capa oficial.
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-surface-container-low p-3 rounded-lg border border-secondary/15">
                      {editImagesList.map((img, index) => {
                        const isVideoFile = img.startsWith('data:video/') || img.endsWith('.mp4') || img.endsWith('.webm') || img.endsWith('.ogg');
                        const embedDetails = getEmbedUrl(img);
                        const ytThumb = getYoutubeThumbnail(img);
                        return (
                          <div key={index} className="relative group bg-background border border-secondary/20 rounded-lg overflow-hidden h-24 flex flex-col justify-between shadow-xs">
                            {isVideoFile || embedDetails.isEmbed ? (
                              <div className="w-full h-16 bg-black flex items-center justify-center text-white text-[9px] overflow-hidden select-none">
                                {ytThumb ? (
                                  <img src={ytThumb} alt="YT Th" loading="lazy" decoding="async" className="w-full h-full object-cover" />
                                ) : (
                                  <span>VÍDEO</span>
                                )}
                              </div>
                            ) : (
                              <img 
                                src={img} 
                                alt={`Previa ${index}`} 
                                loading="lazy"
                                decoding="async"
                                className="w-full h-16 object-cover"
                              />
                            )}
                          <div className="flex items-center justify-between p-1 bg-surface-container text-[9px] font-mono">
                            <span className="truncate w-16">
                              {index === 0 ? <strong className="text-[#a47a24]">★ Capa</strong> : `#${index + 1}`}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setEditImagesList(prev => prev.filter((_, i) => i !== index));
                              }}
                              className="text-red-600 hover:text-red-900 font-mono hover:bg-red-50 p-0.5 rounded transition-colors cursor-pointer"
                              title="Remover foto"
                            >
                              <Trash size={11} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                    </div>
                  </div>
                ) : (
                  <div className="p-4 rounded-lg bg-amber-50 text-amber-900 border border-amber-200 text-center text-xs">
                     Nenhuma foto associada a este artefato. Cadastre ao menos uma abaixo!
                  </div>
                )}

                {/* Insertion Controls */}
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    placeholder="Cole a URL da foto (ex: https://...) e clique em anexar"
                    value={editNewImageInput}
                    onChange={(e) => setEditNewImageInput(e.target.value)}
                    className="flex-1 p-2.5 bg-background border border-secondary/20 rounded-md text-xs font-mono focus:outline-none focus:ring-1 focus:ring-secondary"
                  />
                  <div className="flex gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        if (editNewImageInput.trim()) {
                          setEditImagesList(prev => [...prev, editNewImageInput.trim()]);
                          setEditNewImageInput('');
                        }
                      }}
                      className="px-3 bg-secondary hover:bg-surface-tint text-primary hover:text-white rounded-md font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Plus size={13} /> Anexar URL
                    </button>
                    
                    <div className="relative">
                      <input
                        type="file"
                        id="edit-artifact-image-upload"
                        accept="image/*,video/*,.pdf,.doc,.docx,.txt"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            setEditErrorMsg('');
                            const MAX_SIZE = 30 * 1024 * 1024; // 30 MB
                            if (file.size > MAX_SIZE) {
                              setEditErrorMsg(`O arquivo "${file.name}" excede o tamanho limite de 30 MB.`);
                              return;
                            }
                            
                            const isVidExt = file.name.toLowerCase().endsWith('.mp4') || 
                                             file.name.toLowerCase().endsWith('.mov') || 
                                             file.name.toLowerCase().endsWith('.webm') || 
                                             file.name.toLowerCase().endsWith('.mkv') || 
                                             file.name.toLowerCase().endsWith('.avi') ||
                                             file.name.toLowerCase().endsWith('.3gp') ||
                                             file.name.toLowerCase().endsWith('.ogv');
                            const isVid = file.type.startsWith('video/') || isVidExt;

                            try {
                              if (isVid) {
                                if (!turso) throw new Error('A conexão com o Turso não está configurada.');
                                if (file.size > 50 * 1024 * 1024) throw new Error('O vídeo ultrapassa o limite de 50 MB.');
                                if (!file.type.startsWith('video/')) throw new Error('Formato de vídeo não suportado.');
                                const extension = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'mp4';
                                const path = `acervo/${crypto.randomUUID()}.${extension}`;
                                const { data: uploaded, error } = await turso.storage.from(VIDEO_BUCKET).upload(path, file, {
                                  cacheControl: '3600', contentType: file.type, upsert: false
                                });
                                if (error) throw error;
                                if (!uploaded?.path) throw new Error('O armazenamento não retornou o endereço do vídeo.');
                                setEditImagesList((prev) => [...prev, uploaded.path]);
                              } else if (file.type.startsWith('image/')) {
                                const publicUrl = await uploadImage(file, 'acervo');
                                setEditImagesList((prev) => [...prev, publicUrl]);
                              } else {
                                throw new Error('O envio de arquivos é suportado apenas para imagens e vídeos. Para documentos, informe uma URL.');
                              }
                              setEditErrorMsg('');
                            } catch (uploadError) {
                              setEditErrorMsg(uploadError instanceof Error ? uploadError.message : 'Não foi possível enviar o arquivo.');
                            }
                          }
                        }}
                      />
                      <label
                        htmlFor="edit-artifact-image-upload"
                        className="px-3 py-2.5 bg-[#775a19]/10 text-[#775a19] hover:bg-[#775a19]/25 rounded-md text-xs font-serif font-bold tracking-wider uppercase border border-[#775a19]/30 cursor-pointer flex items-center justify-center gap-1.5 transition-colors h-full"
                      >
                        <Upload size={13} /> Upload Mídia
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-1 text-left">
                <label className="font-bold text-primary block uppercase">Descrição Histórica Contextual</label>
                <textarea
                  required
                  rows={4}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full p-2.5 bg-background border border-secondary/20 rounded-md text-xs resize-none"
                />
              </div>

              <div className="pt-3 border-t border-secondary/15 flex justify-between items-center">
                {!isCreatingArtifact && onDeleteArtifact && (
                  <div className="flex gap-2 items-center">
                    {!showDeleteConfirm ? (
                      <button
                        type="button"
                        onClick={() => setShowDeleteConfirm(true)}
                        className="px-3.5 py-2 bg-red-50 text-red-650 hover:bg-red-100 rounded-md font-bold text-[10px] uppercase font-mono tracking-wider cursor-pointer border border-red-200 whitespace-nowrap"
                      >
                        Excluir Registro
                      </button>
                    ) : (
                      <div className="flex gap-1.5 items-center bg-red-50 border border-red-200 rounded-lg p-1 animate-fade-in">
                        <span className="text-[9px] text-red-850 font-mono font-bold uppercase px-1.5 py-0.5">Tem certeza?</span>
                        <button
                          type="button"
                          onClick={async () => {
                            await onDeleteArtifact(editingArtifact.id);
                            setEditingArtifact(null);
                            setShowDeleteConfirm(false);
                          }}
                          className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white font-bold text-[9px] rounded uppercase cursor-pointer font-mono"
                        >
                          Sim
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowDeleteConfirm(false);
                          }}
                          className="px-2.5 py-1 bg-gray-200 hover:bg-gray-300 text-gray-700 font-bold text-[9px] rounded uppercase cursor-pointer font-mono"
                        >
                          Não
                        </button>
                      </div>
                    )}
                  </div>
                )}
                <div className="flex gap-2 ml-auto">
                  <button
                    type="button"
                    onClick={() => setEditingArtifact(null)}
                    className="px-3.5 py-2 bg-transparent text-outline hover:bg-surface-container rounded-md font-semibold text-[10px] cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#775a19] text-[#ffdea5] hover:bg-[#5f4713] font-bold rounded-md font-mono text-[10px] uppercase tracking-widest cursor-pointer shadow-sm transition-colors"
                  >
                    {isCreatingArtifact ? 'Cadastrar Item' : 'Confirmar Alterações'}
                  </button>
                </div>
              </div>

            </form>
          </div>
        </div>
      )}
    </div>
  );
}
