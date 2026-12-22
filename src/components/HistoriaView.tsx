import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { TIMELINE_MILESTONES, TIMELINE_PRESENTATION_DEFAULTS } from '../data';
import { Milestone, SiteImageSettings } from '../types';
import { Calendar, ChevronRight, ChevronLeft, MapPin, Quote, Sparkles, BookOpen } from 'lucide-react';
import { getSiteText } from '../siteContent';

export default function HistoriaView({ milestones = TIMELINE_MILESTONES, systemImages = {}, siteTexts = {} }: { milestones?: Milestone[]; systemImages?: SiteImageSettings; siteTexts?: SiteImageSettings }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const timelineScrollerRef = useRef<HTMLDivElement>(null);
  const timelineItemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const activeMilestone = milestones[activeIdx];
  const activeMilestoneImage = activeMilestone.img || systemImages[`historia.${activeMilestone.year}`] || '';
  const timelineTitle = systemImages['historia.titulo'] || TIMELINE_PRESENTATION_DEFAULTS.title;
  const timelineSubtitle = systemImages['historia.subtitulo'] || TIMELINE_PRESENTATION_DEFAULTS.subtitle;
  const text = (key: string) => getSiteText(siteTexts, key);

  useEffect(() => {
    const scroller = timelineScrollerRef.current;
    const selectedItem = timelineItemRefs.current[activeIdx];
    if (!scroller || !selectedItem) return;

    const scrollerBounds = scroller.getBoundingClientRect();
    const itemBounds = selectedItem.getBoundingClientRect();
    const itemCenter = scroller.scrollLeft + itemBounds.left - scrollerBounds.left + itemBounds.width / 2;
    const targetLeft = itemCenter - scroller.clientWidth / 2;
    const maxScrollLeft = scroller.scrollWidth - scroller.clientWidth;

    scroller.scrollTo({
      left: Math.max(0, Math.min(targetLeft, maxScrollLeft)),
      behavior: 'smooth'
    });
  }, [activeIdx]);

  const handleNext = () => {
    setActiveIdx((prev) => (prev + 1) % milestones.length);
  };

  const handlePrev = () => {
    setActiveIdx((prev) => (prev - 1 + milestones.length) % milestones.length);
  };

  return (
    <div className="space-y-10">
      {/* Editorial Title Banner */}
      <div className="border-b border-secondary/15 pb-6 text-left">
        <h2 className="font-serif font-bold text-3xl text-primary">
          {timelineTitle}
        </h2>
        <p className="text-on-surface-variant text-sm mt-2 max-w-3xl leading-relaxed">
          {timelineSubtitle}
        </p>
      </div>

      {/* Interactive Horizontal Timeline Indicator Track */}
      <section className="bg-surface-container border border-secondary/15 rounded-2xl p-6 md:p-8 mt-4 relative overflow-hidden marajoara-bg">
        {/* Dynamic decorative borders */}
        <div className="absolute top-0 left-0 right-0 h-1 border-t border-dashed border-secondary/25" />
        
        {/* Scrollable Track Wrapper on Mobile */}
        <div ref={timelineScrollerRef} className="overflow-x-auto pb-12 pt-2 custom-scrollbar">
          <div
            className="relative flex items-center justify-between mt-4 pl-4 pr-12"
            style={{ minWidth: `${Math.max(1100, milestones.length * 110 + 32)}px` }}
          >
            <div className="absolute left-4 right-4 h-1 bg-secondary/15 rounded z-0" />
            <div 
              className="absolute left-4 h-1 bg-[#775a19] rounded z-0 transition-all duration-500" 
              style={{ width: `${(activeIdx / Math.max(1, milestones.length - 1)) * 95}%` }}
            />

            {/* Dots representing Milestones */}
            {milestones.map((stone, idx) => {
              const isActive = activeIdx === idx;
              return (
                <button
                  key={stone.year + '-' + idx}
                  ref={(element) => { timelineItemRefs.current[idx] = element; }}
                  onClick={() => setActiveIdx(idx)}
                  className="relative z-10 flex flex-col items-center group focus:outline-none cursor-pointer shrink-0"
                >
                  {/* Year tag above */}
                  <span className={`text-[11px] font-mono font-bold tracking-wider mb-2 transition-colors ${
                    isActive ? 'text-primary' : 'text-outline hover:text-primary'
                  }`}>
                    {stone.year}
                  </span>

                  {/* Bulbs indicator */}
                  <div className={`
                    w-6 h-6 rounded-full flex items-center justify-center border-2 transition-all duration-300
                    ${isActive 
                      ? 'bg-[#775a19] border-secondary scale-125 shadow-md shadow-secondary/50' 
                      : 'bg-white border-secondary/35 group-hover:border-secondary'
                    }
                  `}>
                    {isActive && <div className="w-2 h-2 bg-[#ffdea5] rounded-full" />}
                  </div>

                  {/* Subtitle brief */}
                  <span className={`absolute -bottom-10 text-[9.5px] uppercase tracking-wider font-semibold font-mono text-center hidden md:block w-[95px] max-w-[95px] transition-colors leading-tight whitespace-normal break-words ${
                    isActive ? 'text-[#775a19] font-bold' : 'text-outline group-hover:text-primary'
                  }`}>
                    {stone.title}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="h-2" />

        {/* Navigation Step buttons */}
        <div className="flex justify-between items-center px-4 mt-2">
          <button
            onClick={handlePrev}
            className="p-1.5 rounded-full border border-secondary/25 text-primary hover:bg-secondary/10 hover:text-secondary opacity-80 hover:opacity-100 transition-all cursor-pointer"
            aria-label={text('historia.previous')}
          >
            <ChevronLeft size={18} />
          </button>
          <span className="text-[11px] font-mono text-outline uppercase tracking-widest">
            Marco {activeIdx + 1} de {milestones.length}
          </span>
          <button
            onClick={handleNext}
            className="p-1.5 rounded-full border border-secondary/25 text-primary hover:bg-secondary/10 hover:text-secondary opacity-80 hover:opacity-100 transition-all cursor-pointer"
            aria-label={text('historia.next')}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </section>

      {/* Hero Presentation of selected milestone */}
      <AnimatePresence mode="wait">
        <motion.section 
          key={activeIdx}
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -15 }}
          transition={{ duration: 0.4 }}
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch pt-2"
        >
          {/* Images panel */}
          <div className="lg:col-span-5 bg-surface-container-high rounded-2xl overflow-hidden border border-secondary/20 relative shadow-lg h-72 lg:h-auto min-h-[300px]">
            {activeMilestoneImage && (
              <img 
                src={activeMilestoneImage} 
                alt={activeMilestone.title} 
                className="w-full h-full object-cover grayscale contrast-110 opacity-90 absolute inset-0"
              />
            )}
            {/* Elegant corner vignette gradients */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent z-10" />
            <div className="absolute top-4 left-4 z-20 bg-primary text-[#ffdea5] font-mono text-xs font-semibold tracking-wider px-3.5 py-1.5 rounded shadow">
              {activeMilestone.year}
            </div>
            
            {/* Corner badge to fulfill: "possível adicionar links diretos para as imagens do HTML" */}
            <div className="absolute bottom-4 right-4 z-20">
              {activeMilestoneImage && (
                <a 
                  href={activeMilestoneImage} 
                  target="_blank" 
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-background/80 hover:bg-background text-primary rounded text-[11px] font-semibold border border-secondary transition-all backdrop-blur-sm shadow"
                >
                  <BookOpen size={12} /> {text('historia.image.button')}
                </a>
              )}
            </div>
            {activeMilestone.imageCaption && (
              <p className="absolute bottom-14 left-4 right-4 z-20 whitespace-pre-line rounded bg-black/65 px-3 py-2 text-xs leading-relaxed text-white">
                {activeMilestone.imageCaption}
              </p>
            )}
          </div>

          {/* Deep narrative panel */}
          <div className="lg:col-span-7 bg-surface-container-lowest p-8 sm:p-10 rounded-2xl border border-secondary/15 flex flex-col justify-between space-y-6 text-left">
            <div className="space-y-4">
              {activeMilestone.tag && (
                <span className="px-3 py-1 bg-secondary/10 text-secondary border border-secondary/20 rounded-full text-[10px] font-bold uppercase tracking-wider inline-block">
                  {activeMilestone.tag}
                </span>
              )}
              <h3 className="font-serif font-bold text-3xl text-primary tracking-wide">
                {activeMilestone.title}
              </h3>
              <p className="text-on-surface-variant text-sm leading-relaxed text-justify">
                {activeMilestone.desc}
              </p>
            </div>

            {/* Quote of the current milestone */}
            {activeMilestone.quote && (
              <div className="border-l-4 border-[#775a19] pl-4 italic text-sm text-secondary bg-surface-container p-4 rounded-r-xl relative overflow-hidden">
                <span className="absolute right-3 bottom-0 text-secondary/5">
                  <Quote size={48} className="stroke-[3]" />
                </span>
                <p className="relative z-10 leading-relaxed">
                  {activeMilestone.quote}
                </p>
              </div>
            )}

            <div className="pt-4 border-t border-secondary/15 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="flex items-center gap-1.5 text-xs text-outline font-mono">
                <MapPin size={14} className="text-secondary" />
                <span>{text('historia.location')}</span>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handlePrev}
                  className="px-4 py-2 bg-transparent hover:bg-surface-container border border-secondary/25 text-primary text-xs rounded transition-all cursor-pointer"
                >
                  {text('historia.previous')}
                </button>
                <button
                  onClick={handleNext}
                  className="px-4 py-2 bg-[#775a19] text-[#ffdea5] hover:bg-primary hover:text-white text-xs rounded transition-all flex items-center gap-1 font-semibold shadow-sm cursor-pointer"
                >
                  {text('historia.next')} <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </motion.section>
      </AnimatePresence>
    </div>
  );
}
