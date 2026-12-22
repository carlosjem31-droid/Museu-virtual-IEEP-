import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Landmark, ArrowRight, BookOpen, Quote, Shield, Award, Users, FileText, Tv, ExternalLink } from 'lucide-react';
import { CURRENT_DIRECTOR_DEFAULTS, HISTORICAL_DIRECTORS } from '../data';
import { HistoricalDirector, SiteImageSettings } from '../types';
import { getSiteText } from '../siteContent';

interface InicioViewProps {
  onNavigateToAcervo: () => void;
  onNavigateToVisita: () => void;
  directorTitle?: string;
  directorBio?: string;
  directors?: HistoricalDirector[];
  systemImages?: SiteImageSettings;
  siteTexts?: SiteImageSettings;
}

export default function InicioView({ 
  onNavigateToAcervo, 
  onNavigateToVisita,
  directorTitle = CURRENT_DIRECTOR_DEFAULTS.title,
  directorBio = CURRENT_DIRECTOR_DEFAULTS.bio,
  directors = HISTORICAL_DIRECTORS,
  systemImages = {},
  siteTexts = {}
}: InicioViewProps) {
  const [activeSlide, setActiveSlide] = useState(0);
  const text = (key: string) => getSiteText(siteTexts, key);

  const heroSlides = [
    {
      img: systemImages['inicio.slide.1'] || '',
      title: text('inicio.slide.1.title'),
      subtitle: text('inicio.slide.1.subtitle'),
      info: text('inicio.slide.1.info')
    },
    {
      img: systemImages['inicio.slide.2'] || '',
      title: text('inicio.slide.2.title'),
      subtitle: text('inicio.slide.2.subtitle'),
      info: text('inicio.slide.2.info')
    },
    {
      img: systemImages['inicio.slide.3'] || '',
      title: text('inicio.slide.3.title'),
      subtitle: text('inicio.slide.3.subtitle'),
      info: text('inicio.slide.3.info')
    }
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % heroSlides.length);
    }, 12000);
    return () => clearInterval(timer);
  }, [heroSlides.length]);

  return (
    <div className="space-y-12">
      {/* Editorial Title Banner */}
      <header className="text-center max-w-4xl mx-auto space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-secondary/10 border border-secondary/30 rounded-full text-secondary text-xs uppercase font-semibold tracking-wider">
          <Landmark size={14} /> {text('inicio.badge')}
        </div>
        <h1 className="font-serif font-bold text-4xl sm:text-5xl text-primary tracking-tight leading-tight">
          {text('inicio.title')}
        </h1>
        <p className="font-serif italic text-lg text-secondary max-w-2xl mx-auto border-t border-b border-dashed border-secondary/20 py-2">
          {text('inicio.tagline')}
        </p>
        <p className="text-on-surface-variant text-sm max-w-3xl mx-auto leading-relaxed">
          {text('inicio.intro.1')}
        </p>
        <p className="text-on-surface-variant text-sm max-w-3xl mx-auto leading-relaxed mt-4">
          {text('inicio.intro.2')}
        </p>
      </header>

      {/* Immersive Hero Carousel */}
      <section className="relative h-[480px] sm:h-[500px] overflow-hidden rounded-2xl shadow-xl border border-secondary/15 group">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeSlide}
            initial={{ opacity: 0, scale: 1.05 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 1 }}
            className="absolute inset-0 bg-surface-container-high"
          >
            {/* Dark contrast gradient */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent z-10" />
            {heroSlides[activeSlide].img && (
              <img 
                src={heroSlides[activeSlide].img} 
                alt={heroSlides[activeSlide].title} 
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            )}
          </motion.div>
        </AnimatePresence>

        {/* Carousel Content */}
        <div className="absolute bottom-0 left-0 right-0 p-8 sm:p-12 z-20 space-y-3 max-w-2xl text-left">
          <span className="text-secondary-fixed font-mono uppercase tracking-widest text-xs font-semibold block">
            {text('inicio.carousel.badge')}
          </span>
          <h2 className="font-serif font-bold text-3xl sm:text-4xl text-white tracking-tight">
            {heroSlides[activeSlide].title}
          </h2>
          <p className="text-on-primary-fixed text-sm sm:text-base pr-4">
            {heroSlides[activeSlide].subtitle}
          </p>
          <div className="pt-2 flex items-center justify-between text-xs text-white/50 border-t border-white/20">
            <span>{heroSlides[activeSlide].info}</span>
          </div>
        </div>

        {/* Slider Controls */}
        <div className="absolute top-1/2 -translate-y-1/2 right-6 z-30 flex flex-col gap-2">
          {heroSlides.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setActiveSlide(idx)}
              className={`w-3 h-3 rounded-full transition-all duration-300 ${
                activeSlide === idx 
                  ? 'bg-secondary-fixed-dim scale-125 ring-2 ring-secondary' 
                  : 'bg-white/40 hover:bg-white/70'
              }`}
              aria-label={`Ir para slide ${idx + 1}`}
            />
          ))}
        </div>
      </section>

      {/* Grid of Institutional Stats */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
        {[
        { icon: Award, value: text('inicio.stat.1.value'), label: text('inicio.stat.1.label'), detail: text('inicio.stat.1.detail') },
        { icon: Users, value: text('inicio.stat.2.value'), label: text('inicio.stat.2.label'), detail: text('inicio.stat.2.detail') },
        { icon: FileText, value: text('inicio.stat.3.value'), label: text('inicio.stat.3.label'), detail: text('inicio.stat.3.detail') },
        { icon: Shield, value: text('inicio.stat.4.value'), label: text('inicio.stat.4.label'), detail: text('inicio.stat.4.detail') },
        { icon: BookOpen, value: text('inicio.stat.5.value'), label: text('inicio.stat.5.label'), detail: text('inicio.stat.5.detail') }
        ].map((stat, idx) => (
          <div key={idx} className="bg-surface-container-low p-5 rounded-xl border border-secondary/10 flex flex-col items-center text-center group hover:border-secondary/35 transition-all">
            <div className="w-12 h-12 rounded-full bg-secondary/10 flex items-center justify-center text-secondary mb-3 group-hover:scale-110 transition-transform">
              <stat.icon size={22} />
            </div>
            <p className="font-serif font-bold text-2xl text-primary">{stat.value}</p>
            <p className="text-xs font-semibold uppercase text-secondary tracking-wider mt-1">{stat.label}</p>
            <p className="text-[11px] text-outline mt-0.5">{stat.detail}</p>
          </div>
        ))}
      </section>

      {/* Two Columns: Imperial History & Prompt to virtual tour */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-8 items-stretch">
        {/* Imperial Chronicle Column */}
        <div className="md:col-span-7 bg-surface-container-lowest p-8 rounded-2xl border border-secondary/15 flex flex-col justify-between relative overflow-hidden marajoara-bg">
          <div className="space-y-4">
            <h3 className="font-serif font-bold text-2xl text-primary flex items-center gap-2">
              <Landmark size={22} className="text-secondary" /> {text('inicio.history.title')}
            </h3>
            <p className="text-on-surface-variant text-sm leading-relaxed text-justify">
              {text('inicio.history.1')}
            </p>
            <p className="text-on-surface-variant text-sm leading-relaxed text-justify">
              {text('inicio.history.2')}
            </p>
          </div>

          <div className="mt-8 pt-6 border-t border-secondary/20 flex gap-4">
            <button 
              onClick={onNavigateToAcervo}
              className="px-5 py-2.5 bg-primary text-white rounded-lg font-serif text-sm font-medium hover:bg-surface-tint transition-all flex items-center gap-2 cursor-pointer shadow-sm"
            >
              <BookOpen size={16} /> {text('inicio.history.explore')} <ArrowRight size={14} />
            </button>
            <button 
              onClick={onNavigateToVisita}
              className="px-5 py-2.5 bg-transparent border border-secondary text-secondary rounded-lg font-serif text-sm font-medium hover:bg-secondary/10 transition-all flex items-center gap-2 cursor-pointer"
            >
              {text('inicio.history.visit')}
            </button>
          </div>
        </div>

        {/* High-Contrast Highlight Testimonial & Quote Column */}
        <div className="md:col-span-5 bg-surface-container p-8 rounded-2xl border border-secondary/15 flex flex-col justify-between relative">
          <div className="absolute top-4 right-4 text-secondary/15">
            <Quote size={72} className="stroke-[3]" />
          </div>
          
          <div className="space-y-4 relative z-10">
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#775a19] font-bold block">
              {/* Testemunho Imperial */}
            </span>
            <blockquote className="font-serif italic text-lg text-primary leading-snug">

            </blockquote>
            <p className="text-xs font-mono text-secondary uppercase tracking-wider">

            </p>
          </div>

          <div className="mt-8 p-4 bg-surface-container-low rounded-xl border border-secondary/15 space-y-2">
            <h4 className="font-serif font-semibold text-xs text-secondary uppercase tracking-widest flex items-center gap-1.5">
              <Shield size={12} strokeWidth={2.5} /> {text('inicio.monument.title')}
            </h4>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              {text('inicio.monument.body')}
            </p>
          </div>
        </div>
      </section>

      {/* Reportagem Especial: Globoplay 150 Anos */}
      <section className="bg-surface-container-low border border-secondary/10 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col md:flex-row gap-8 items-center text-left">
          {/* Mock Video Thumbnail */}
          <div className="w-full md:w-5/12 shrink-0">
            <a 
              href="https://globoplay.globo.com/v/10079637/"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full relative aspect-video rounded-xl overflow-hidden block border border-secondary/20 group cursor-pointer shadow-md text-left"
            >
              <img 
                src="https://images.unsplash.com/photo-1461360370896-922624d12aa1?w=800" 
                alt="Miniatura Reportagem Especial IEEP" 
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 filter contrast-110 sepia-[20%]"
              />
              <div className="absolute inset-0 bg-black/40 group-hover:bg-black/30 transition-all flex items-center justify-center">
                <div className="w-16 h-16 rounded-full bg-red-600 group-hover:bg-red-700 text-white flex items-center justify-center shadow-lg transition-transform group-hover:scale-110">
                  <Tv size={28} className="animate-pulse" />
                </div>
              </div>
              <span className="absolute top-3 left-3 bg-black/60 text-[9px] text-[#ffdea5] font-mono font-bold tracking-widest uppercase px-2 py-0.5 rounded">
                {text('inicio.report.badge')}
              </span>
              <span className="absolute bottom-3 right-3 bg-red-650 text-[9px] text-white font-mono uppercase font-bold px-2 py-0.5 rounded">
                Globoplay
              </span>
            </a>
          </div>

          {/* Description & Link */}
          <div className="space-y-4">
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-mono tracking-widest text-[#775a19] font-bold block">
                {text('inicio.report.section')}
              </span>
              <h3 className="font-serif font-bold text-2xl text-primary leading-tight">
                {text('inicio.report.title')}
              </h3>
              <p className="text-xs text-secondary font-mono">
                {text('inicio.report.byline')}
              </p>
            </div>

            <p className="text-xs text-on-surface-variant leading-relaxed text-justify">
              {text('inicio.report.body')}
            </p>

            <div className="pt-2">
              <a 
                href="https://globoplay.globo.com/v/10079637/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 bg-[#775a19] hover:bg-primary text-[#ffdea5] hover:text-white rounded-xl text-xs font-semibold font-mono tracking-wider cursor-pointer shadow-md transition-all hover:scale-[1.02] active:scale-95"
              >
                <Tv size={14} /> {text('inicio.report.button')} <ExternalLink size={12} />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Gestão Atual */}
      <section className="bg-gradient-to-br from-amber-50/40 to-surface-container border border-[#775a19]/25 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          {/* Foto e tag do Diretor */}
          <div className="md:col-span-4 flex flex-col items-center text-center">
            <div className="relative w-44 h-44 sm:w-48 sm:h-48 rounded-2xl overflow-hidden border-2 border-[#775a19]/35 shadow-md group">
              {systemImages['diretor.atual.imagem'] && (
                <img 
                  src={systemImages['diretor.atual.imagem']}
                  alt={systemImages['diretor.atual.nome'] || CURRENT_DIRECTOR_DEFAULTS.name}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent pointer-events-none" />
              <span className="absolute bottom-3 left-3 bg-[#775a19] text-[#ffdea5] text-[9px] font-mono font-bold uppercase tracking-widest px-2.5 py-1 rounded">
                {text('inicio.director.badge')}
              </span>
            </div>
            <div className="mt-4">
              <h4 className="font-serif font-bold text-sm text-primary uppercase tracking-wide leading-tight">
                {systemImages['diretor.atual.nome'] || CURRENT_DIRECTOR_DEFAULTS.name}
              </h4>
              <p className="text-[10px] text-[#775a19] font-mono uppercase tracking-wider font-bold mt-1">
                {systemImages['diretor.atual.cargo'] || CURRENT_DIRECTOR_DEFAULTS.role}
              </p>
            </div>
          </div>

          {/* Biografia, Tese e Plano de Gestão */}
          <div className="md:col-span-8 space-y-4">
            <div className="space-y-1 text-left">
              <span className="text-[10px] font-mono uppercase tracking-widest text-secondary font-bold block">
                {text('inicio.director.section')}
              </span>
              <h3 className="font-serif font-bold text-xl sm:text-2xl text-primary">
                {directorTitle}
              </h3>
            </div>
            
            <div className="space-y-3">
              {directorBio.split('\n\n').map((paragraph, index) => (
                <p key={index} className="text-xs text-on-surface-variant leading-relaxed text-justify">
                  {paragraph}
                </p>
              ))}
            </div>

            <div className="bg-surface-container-low border border-secondary/15 p-4 rounded-xl relative">
              <span className="absolute top-2 right-4 text-[#775a19]/10">
                <Quote size={28} className="stroke-[2.5]" />
              </span>
              <p className="font-serif italic text-xs text-primary leading-relaxed text-justify pr-6">
                {text('inicio.director.quote')}
              </p>
            </div>

            {/* Selos de Atuação */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <div className="border border-secondary/15 bg-surface-container-lowest p-2.5 rounded-lg flex items-center gap-2">
                <Award size={16} className="text-[#775a19] shrink-0" />
                <div>
                  <h5 className="text-[9px] font-bold uppercase text-primary font-mono leading-tight">{text('inicio.director.seal.1.title')}</h5>
                  <p className="text-[9px] text-[#775a19] font-medium font-mono">{text('inicio.director.seal.1.detail')}</p>
                </div>
              </div>

              <div className="border border-secondary/15 bg-surface-container-lowest p-2.5 rounded-lg flex items-center gap-2">
                <Shield size={16} className="text-[#775a19] shrink-0" />
                <div>
                  <h5 className="text-[9px] font-bold uppercase text-primary font-mono leading-tight">{text('inicio.director.seal.2.title')}</h5>
                  <p className="text-[9px] text-[#775a19] font-medium font-mono">{text('inicio.director.seal.2.detail')}</p>
                </div>
              </div>

              <div className="border border-secondary/15 bg-surface-container-lowest p-2.5 rounded-lg flex items-center gap-2">
                <Users size={16} className="text-[#775a19] shrink-0" />
                <div>
                  <h5 className="text-[9px] font-bold uppercase text-primary font-mono leading-tight">{text('inicio.director.seal.3.title')}</h5>
                  <p className="text-[9px] text-[#775a19] font-medium font-mono">{text('inicio.director.seal.3.detail')}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Curadoria Auxiliar: Historical Directors Carousel/Grid */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-2 border-b border-secondary/15 pb-4">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-widest text-secondary font-bold">
              {text('inicio.directors.badge')}
            </span>
            <h3 className="font-serif font-bold text-2xl text-primary">
              {text('inicio.directors.title')}
            </h3>
          </div>
          <p className="text-xs text-outline font-mono">
            Mostrando {directors.length} {text(directors.length === 1 ? 'inicio.directors.count.one' : 'inicio.directors.count.many')}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {directors.map((director, idx) => (
            <div 
              key={idx}
              className="bg-surface-container-lowest rounded-xl overflow-hidden border border-secondary/10 flex flex-col h-full group hover:shadow-md transition-all duration-300"
            >
              {/* Photo */}
              <div className="h-44 overflow-hidden relative bg-surface-container-high">
                {director.image && (
                  <img 
                    src={director.image} 
                    alt={director.name} 
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover grayscale group-hover:grayscale-0 group-hover:scale-105 transition-all duration-500"
                  />
                )}
                {(director as any).period && (
                  <div className="absolute top-3 left-3 bg-primary text-secondary-fixed text-[9px] uppercase font-mono tracking-widest px-2.5 py-1 rounded">
                    {(director as any).period}
                  </div>
                )}
              </div>
              {/* Biography Details */}
              <div className="p-4 flex-1 flex flex-col justify-between">
                <div>
                  <h4 className="font-serif font-bold text-sm text-primary uppercase tracking-wide group-hover:text-secondary transition-colors">
                    {director.name}
                  </h4>
                  <p className="text-xs text-on-surface-variant leading-relaxed mt-2 text-justify">
                    {director.bio}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-secondary/10 text-[10px] font-mono text-outline text-right">
                  {text('inicio.directors.archive')}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

    </div>
  );
}
