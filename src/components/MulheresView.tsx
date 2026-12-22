import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { HISTORICAL_WOMEN, HistoricalWoman } from '../data';
import { Award, BookOpen, Calendar, Search, Sparkles, Filter, X, Quote, Heart, ArrowLeft } from 'lucide-react';
import { getSiteText } from '../siteContent';

export default function MulheresView({ women = HISTORICAL_WOMEN, bannerImage, siteTexts = {} }: { women?: HistoricalWoman[]; bannerImage?: string; siteTexts?: Record<string, string> }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedEra, setSelectedEra] = useState<string>('all');
  const [selectedWoman, setSelectedWoman] = useState<HistoricalWoman | null>(null);
  const text = (key: string) => getSiteText(siteTexts, key);

  // Active filter options
  const eras = ['all', ...new Set(women.map((woman) => woman.era).filter(Boolean))];

  // Filter list
  const filteredWomen = women.filter((woman) => {
    const matchesSearch = 
      woman.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      woman.role.toLowerCase().includes(searchTerm.toLowerCase()) ||
      woman.bio.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesEra = selectedEra === 'all' || woman.era.includes(selectedEra) || selectedEra.includes(woman.era);
    
    return matchesSearch && matchesEra;
  });

  return (
    <div className="space-y-12">
      {/* Editorial Header & Project Bio Banner */}
      <section className="bg-surface-container border border-secondary/15 rounded-3xl p-6 sm:p-10 relative overflow-hidden marajoara-bg shadow-sm">
        <div className="absolute top-0 left-0 right-0 h-1.5 border-t-2 border-double border-secondary/35" />
        
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
          {/* Cover Art Image */}
          <div className="lg:col-span-4 flex justify-center shrink-0">
            <div className="relative p-1.5 bg-background border-[6px] border-double border-secondary/30 rounded-full shadow-lg w-64 h-64 sm:w-72 sm:h-72 overflow-hidden flex items-center justify-center">
              {bannerImage && (
                <img 
                  src={bannerImage} 
                  alt="Mulheres Iepeanas Banner" 
                  className="w-full h-full object-cover grayscale-[10%] contrast-105 hover:scale-105 transition-transform duration-500 rounded-full"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent rounded-full" />
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 text-white text-center">
                <span className="text-[9px] uppercase tracking-widest font-mono font-bold bg-[#775a19]/90 px-2.5 py-1 rounded shadow-sm">
                  1871-2026
                </span>
              </div>
            </div>
          </div>

          {/* Narrative introduction */}
          <div className="lg:col-span-8 text-left space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-secondary/10 text-[#775a19] border border-secondary/20 rounded-full text-xs font-bold uppercase tracking-wider font-mono">
              <Award size={14} className="stroke-[2.5]" /> {text('mulheres.badge')}
            </span>
            <h2 className="font-serif font-bold text-3xl sm:text-4xl text-primary tracking-wide leading-tight">
              {text('mulheres.title')}
            </h2>
            <p className="text-on-surface-variant text-sm leading-relaxed text-justify">
              {text('mulheres.intro.1')}
            </p>
            <p className="text-on-surface-variant text-sm leading-relaxed text-justify">
              {text('mulheres.intro.2')}
            </p>
          </div>
        </div>
      </section>

      {/* Main Interactive Gallery Panel */}
      <div className="space-y-8">
        
        {/* Interaction Controls: Search & Filter bar styled beautifully */}
        <div className="flex flex-col md:flex-row gap-4 justify-between items-center bg-surface-container border border-secondary/10 p-5 rounded-2xl shadow-sm">
          {/* Search Input */}
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-outline" size={16} />
            <input 
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={text('mulheres.search')}
              className="w-full bg-background border border-secondary/20 rounded-xl py-2 px-10 text-xs font-serif placeholder:font-serif focus:outline-none focus:ring-1 focus:ring-[#775a19] focus:border-[#775a19]"
            />
            {searchTerm && (
              <button 
                onClick={() => setSearchTerm('')} 
                className="absolute right-3 top-1/2 -translate-y-1/2 text-outline hover:text-primary"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Era Filters */}
          <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto py-1 scrollbar-none no-scrollbar">
            <span className="text-outline text-[11px] font-mono flex items-center gap-1.5 font-semibold shrink-0 uppercase tracking-widest mr-2">
              <Filter size={12} /> {text('mulheres.era.label')}
            </span>
            {eras.map((era) => (
              <button
                key={era}
                onClick={() => setSelectedEra(era)}
                className={`
                  px-3 py-1.5 rounded-lg text-[11px] font-medium font-serif shrink-0 transition-all border cursor-pointer
                  ${selectedEra === era 
                    ? 'bg-secondary-container text-[#775a19] border-secondary' 
                    : 'bg-background hover:bg-secondary/5 text-outline border-secondary/15'
                  }
                `}
              >
                {era === 'all' ? text('mulheres.era.all') : era}
              </button>
            ))}
          </div>
        </div>

        {/* Dynamic Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredWomen.map((woman) => (
            <motion.article 
              key={woman.id}
              layoutId={`card-${woman.id}`}
              onClick={() => setSelectedWoman(woman)}
              className="group bg-surface-container-lowest hover:bg-surface-container-low border border-secondary/15 rounded-2xl overflow-hidden cursor-pointer shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between text-left h-full"
            >
              <div className="p-6 space-y-5">
                
                {/* Simulated Poster Portrait Frame with decorative floral corner styling */}
                <div className="relative mx-auto w-44 h-44 rounded-full overflow-hidden border-[4px] border-double border-secondary/35 group-hover:border-[#775a19]/50 transition-colors p-1.5 bg-background shadow flex items-center justify-center">
                  <div className="w-full h-full rounded-full overflow-hidden relative">
                    {woman.image && (
                      <img 
                        src={woman.image} 
                        alt={woman.name} 
                        className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-500 scale-100 group-hover:scale-105"
                        loading="lazy"
                      />
                    )}
                    <div className="absolute inset-0 bg-secondary-container/10 group-hover:bg-transparent transition-all duration-300" />
                  </div>
                  
                  {/* Small decorative corner florals represented inside absolute ornaments */}
                  <div className="absolute -top-1 -left-1 w-5 h-5 border-t border-l border-secondary opacity-50 group-hover:opacity-100 transition-opacity" />
                  <div className="absolute -bottom-1 -right-1 w-5 h-5 border-b border-r border-secondary opacity-50 group-hover:opacity-100 transition-opacity" />
                </div>

                {/* Typography metadata */}
                <div className="text-center space-y-1.5">
                  <div className="text-[10px] font-mono tracking-widest text-[#775a19]/80 group-hover:text-[#775a19] font-bold uppercase transition-colors">
                    {woman.era}
                  </div>
                  <h3 className="font-serif font-bold text-lg text-primary leading-tight group-hover:text-[#775a19] transition-colors uppercase tracking-wide">
                    {woman.name}
                  </h3>
                  <div className="text-[11px] font-mono font-semibold text-outline tracking-wider">
                    {woman.role}
                  </div>
                </div>

                {/* Short preview snippet with dropcap feeling */}
                <p className="text-on-surface-variant text-xs line-clamp-3 text-justify leading-relaxed border-t border-secondary/5 pt-3">
                  {woman.bio}
                </p>

              </div>

              {/* Action link strip */}
              <div className="bg-surface-container-low px-6 py-3.5 border-t border-secondary/10 flex items-center justify-between text-[11px] font-serif font-semibold text-primary group-hover:text-[#775a19] transition-colors">
                <span className="flex items-center gap-1.5">
                  <BookOpen size={12} className="stroke-[2.5]" /> {text('mulheres.bio.button')}
                </span>
                <span className="font-mono text-outline font-normal group-hover:translate-x-1 transition-transform">&rarr;</span>
              </div>
            </motion.article>
          ))}

          {filteredWomen.length === 0 && (
            <div className="col-span-full py-16 text-center text-outline font-serif">
              {text('mulheres.empty')}
            </div>
          )}
        </div>
      </div>

      {/* Lightbox / Overlay Deep Narrative view */}
      <AnimatePresence>
        {selectedWoman && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 md:p-8">
            {/* Background overlay */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedWoman(null)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            />

            {/* Poster design container */}
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              transition={{ duration: 0.3 }}
              className="bg-[#fcfaf2] text-[#2b2a26] border-[8px] border-[#ede8d5] rounded-2xl shadow-2xl relative w-full max-w-4xl max-h-[90vh] overflow-y-auto z-10 z-50 text-left relative"
            >
              {/* Gold double internal layout line */}
              <div className="absolute inset-2 border-2 border-double border-secondary/35 pointer-events-none rounded" />
              
              {/* Close Button top-right */}
              <button 
                onClick={() => setSelectedWoman(null)}
                className="absolute top-5 right-5 z-50 p-2 text-stone-500 hover:text-stone-950 rounded-full hover:bg-stone-200/50 cursor-pointer border border-stone-200 transition-colors"
                aria-label={text('mulheres.exhibit.close')}
              >
                <X size={18} />
              </button>

              <div className="p-6 sm:p-10 lg:p-12 relative z-20 space-y-8">
                
                {/* Return button for easier navigation on mobile */}
                <button 
                  onClick={() => setSelectedWoman(null)}
                  className="inline-flex items-center gap-1.5 text-[10px] font-mono text-outline hover:text-primary uppercase tracking-wider font-semibold cursor-pointer border-b border-dashed border-outline/30 pb-0.5"
                >
                  <ArrowLeft size={10} /> Voltar ao Acervo Geral
                </button>

                {/* Poster Artwork Header & Frame Layout */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center border-b border-secondary/20 pb-8">
                  
                  {/* Portrait photo frame with detailed vintage flowers layout */}
                  <div className="md:col-span-5 flex justify-center">
                    <div className="relative p-2.5 bg-white border border-stone-300 rounded-[2.5rem] shadow-xl w-60 h-60 flex items-center justify-center">
                      
                      {/* Top circular roses decoration layout */}
                      <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#fcfaf2] px-3 text-stone-400">
                        <Sparkles size={16} className="text-[#a18244]" />
                      </span>
                      
                      <div className="w-full h-full rounded-[2rem] overflow-hidden relative">
                        {selectedWoman.image && (
                          <img 
                            src={selectedWoman.image} 
                            alt={selectedWoman.name} 
                            className="w-full h-full object-cover grayscale contrast-[112%] brightness-[98%]"
                          />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-stone-900/10 to-transparent" />
                      </div>

                      {/* Bottom circular signature outline frame */}
                      <span className="absolute -bottom-3 text-[9px] bg-white border border-stone-300 rounded px-2 text-[#775a19] uppercase tracking-widest font-mono font-bold leading-normal">
                        IEEP MEMÓRIA
                      </span>
                    </div>
                  </div>

                  {/* Curated poster title block */}
                  <div className="md:col-span-7 block space-y-3 pt-4 md:pt-0">
                    <span className="text-[10px] uppercase font-mono tracking-widest text-[#775a19] font-black underline decoration-double underline-offset-4 decoration-[#775a19]/50 block">
                      {selectedWoman.era}
                    </span>
                    <h1 className="font-serif font-black text-2xl sm:text-3xl text-stone-900 tracking-wide uppercase leading-tight">
                      {selectedWoman.name}
                    </h1>
                    <p className="text-stone-500 font-serif text-sm font-semibold tracking-wider">
                      {selectedWoman.role}
                    </p>
                    <p className="text-[11px] font-mono text-stone-400 italic">
                      {selectedWoman.period}
                    </p>
                    
                    {selectedWoman.fact && (
                      <div className="bg-stone-100 border-l-4 border-[#775a19] p-3 rounded-r text-xs mt-3 flex items-start gap-2 text-stone-700">
                        <Award size={14} className="text-[#775a19] shrink-0 mt-0.5" />
                        <span className="font-medium">{selectedWoman.fact}</span>
                      </div>
                    )}
                  </div>

                </div>

                {/* Narrative text with dropcap drop and quotations highlight */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-3 text-stone-800">
                  
                  {/* Detailed Biography Text (Markdown/Block layout) */}
                  <div className="lg:col-span-8 text-sm leading-relaxed space-y-6 text-justify font-serif pr-2">
                    
                    {/* Render paragraphs, first paragraph with DropCap */}
                    {selectedWoman.bio.split('\n\n').map((para, pIdx) => {
                      if (pIdx === 0) {
                        return (
                          <p 
                            key={pIdx} 
                            className="first-letter:text-5xl first-letter:font-serif first-letter:float-left first-letter:mr-3 first-letter:font-extrabold first-letter:text-[#775a19] first-letter:leading-none text-stone-800 font-serif leading-loose"
                          >
                            {para}
                          </p>
                        );
                      }
                      return (
                        <p key={pIdx} className="text-stone-700 font-serif leading-loose">
                          {para}
                        </p>
                      );
                    })}

                  </div>

                  {/* Side banner metadata card */}
                  <div className="lg:col-span-4 space-y-6">
                    <div className="bg-[#ede8d5]/40 border border-secondary/15 rounded-xl p-5 text-left relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-20 h-20 bg-secondary/5 rounded-full -mr-8 -mt-8 pointer-events-none" />
                      
                      <h4 className="text-[10px] font-mono uppercase tracking-widest text-primary font-bold mb-4 flex items-center gap-1.5">
                        <Quote size={12} /> Registro de Memória
                      </h4>
                      
                      <blockquote className="italic font-serif text-xs text-stone-600 border-l border-stone-300 pl-3 leading-relaxed py-1">
                        "O resgate de sua trajetória pelo IEEP representa não apenas tributo, mas combustível para a inspiração das futuras gerações e incentivo incessante ao protagonismo e pedagogia pública de excelência na Amazônia."
                      </blockquote>
                      
                      <div className="pt-5 mt-5 border-t border-stone-200/50 flex flex-col gap-2.5 text-[10px] font-mono text-stone-500">
                        <div>
                          <strong className="text-stone-700 uppercase block tracking-wider mb-0.5">Instituição:</strong>
                          Instituto de Educação do Estado do Pará (IEEP)
                        </div>
                        <div>
                          <strong className="text-stone-700 uppercase block tracking-wider mb-0.5">Preservação:</strong>
                          155 Anos de Histórias Vivas
                        </div>
                        <div>
                          <strong className="text-stone-700 uppercase block tracking-wider mb-0.5">Local do Registro:</strong>
                          Centro Histórico e Memórias, Belém - PA
                        </div>
                      </div>
                    </div>

                    {/* Exquisite footer/seal to fulfill aesthetic focus */}
                    <div className="flex justify-center pt-2">
                      <div className="border border-stone-200 rounded-full px-5 py-2 inline-flex items-center gap-1.5 text-[10px] font-mono text-stone-400">
                        <Heart size={10} className="text-red-500 fill-red-500" /> Preservação de Legado IEEP
                      </div>
                    </div>
                  </div>

                </div>

                {/* Subfooter action strip */}
                <div className="border-t border-secondary/10 pt-6 flex justify-between items-center text-[10px] font-mono text-stone-400">
                  <span>{text('mulheres.exhibit.archive')}</span>
                  <a 
                    href={selectedWoman.image} 
                    target="_blank" 
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-stone-200 hover:bg-stone-300 text-stone-700 rounded text-[10px] font-semibold border border-stone-300 transition-all shadow-sm"
                  >
                    <BookOpen size={10} /> Ver Imagem do Cartaz
                  </a>
                </div>

              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
