import React, { useState } from 'react';
import { Testimonial } from '../types';
import { PencilLine, Award, Calendar, Send, Sparkles, MessageSquareQuote, CheckCircle } from 'lucide-react';
import { getSiteText } from '../siteContent';

interface MuralDepoimentosProps {
  testimonials: Testimonial[];
  onSubmitDepoimento: (author: string, tag: string, quote: string) => void | Promise<void>;
  siteTexts?: Record<string, string>;
}

export default function MuralDepoimentos({ testimonials, onSubmitDepoimento, siteTexts = {} }: MuralDepoimentosProps) {
  const [author, setAuthor] = useState('');
  const [tag, setTag] = useState('');
  const [quote, setQuote] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // Focus only on approved testimonials for the general public
  const approvedTestimonials = testimonials.filter((t) => t.status === 'approved');
  const text = (key: string) => getSiteText(siteTexts, key);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!author.trim() || !tag.trim() || !quote.trim()) return;

    setSubmitError('');
    try {
      await onSubmitDepoimento(author, tag, quote);
      setAuthor('');
      setTag('');
      setQuote('');
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 8000);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Não foi possível registrar seu depoimento. Tente novamente.');
    }
  };

  return (
    <div className="space-y-10 border-t border-secondary/15 pt-10 text-left">
      {/* Title */}
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <h4 className="text-[10px] font-mono uppercase tracking-widest text-secondary font-bold">
          {text('mural.badge')}
        </h4>
        <h3 className="font-serif font-bold text-2xl text-primary">
          {text('mural.title')}
        </h3>
        <p className="text-xs text-on-surface-variant leading-relaxed">
          {text('mural.intro')}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Form Column */}
        <section className="lg:col-span-5 bg-surface-container-low p-6 rounded-2xl border border-secondary/15 flex flex-col justify-between">
          <div className="space-y-4">
            <span className="text-primary font-serif font-semibold text-sm flex items-center gap-1.5 uppercase tracking-wide">
              <PencilLine size={16} className="text-secondary" /> {text('mural.form.title')}
            </span>

            {showSuccess ? (
              <div className="p-4 bg-green-50 border border-green-200 rounded-xl space-y-3 animate-fade-in text-justify">
                <div className="flex gap-2 items-center text-green-800 font-semibold text-xs font-mono uppercase">
                  <CheckCircle size={16} /> {text('mural.success.title')}
                </div>
                <p className="text-xs text-green-700 leading-relaxed">
                  {text('mural.success.body')}
                </p>
              </div>
            ) : (
              <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4 text-xs">
                {submitError && <p role="alert" className="rounded-md bg-red-50 p-3 text-red-800">{submitError}</p>}
                {/* Author Name */}
                <div className="space-y-1 text-left">
                  <label className="font-bold text-primary uppercase">{text('mural.field.author')}</label>
                  <input
                    type="text"
                    required
                    placeholder={text('mural.field.author.placeholder')}
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    className="w-full p-2.5 bg-background border border-secondary/25 rounded-md focus:ring-1 focus:ring-secondary focus:outline-none"
                  />
                </div>

                {/* Tag field */}
                <div className="space-y-1 text-left">
                  <label className="font-bold text-primary uppercase">{text('mural.field.relation')}</label>
                  <input
                    type="text"
                    required
                    placeholder={text('mural.field.relation.placeholder')}
                    value={tag}
                    onChange={(e) => setTag(e.target.value)}
                    className="w-full p-2.5 bg-background border border-secondary/25 rounded-md focus:ring-1 focus:ring-secondary focus:outline-none"
                  />
                </div>

                {/* Testimonial Quote */}
                <div className="space-y-1 text-left">
                  <label className="font-bold text-primary uppercase">{text('mural.field.story')}</label>
                  <textarea
                    required
                    rows={4}
                    placeholder={text('mural.field.story.placeholder')}
                    value={quote}
                    onChange={(e) => setQuote(e.target.value)}
                    className="w-full p-2.5 bg-background border border-secondary/25 rounded-md focus:ring-1 focus:ring-secondary focus:outline-none resize-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-[#775a19] text-[#ffdea5] hover:bg-primary hover:text-white font-serif font-bold text-xs rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow animate-duration-300"
                >
                  <Send size={12} /> {text('mural.submit')}
                </button>
              </form>
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-secondary/10 bg-surface-container/30 p-2.5 rounded-lg">
            <p className="text-[10px] text-outline text-center">
              {text('mural.moderation')}
            </p>
          </div>
        </section>

        {/* Mural Showcase Column with certified seals */}
        <section className="lg:col-span-7 flex flex-col space-y-4">
          <div className="grid grid-cols-1 gap-4 max-h-[580px] overflow-y-auto pr-2 custom-scrollbar">
            {approvedTestimonials.map((test) => (
              <div 
                key={test.id} 
                className="bg-surface-container-lowest p-5 sm:p-6 rounded-2xl border border-secondary/15 flex flex-col justify-between gap-4 shadow-sm relative overflow-hidden group hover:border-[#775a19]/45 transition-colors duration-300 min-h-[140px]"
              >
                {/* Vintage Decorative quote marks */}
                <div className="absolute top-4 right-4 text-secondary/15 group-hover:text-[#775a19]/10 transition-colors duration-300">
                  <MessageSquareQuote size={52} strokeWidth={1.5} />
                </div>

                <div className="space-y-2 relative z-10">
                  {/* Certified Authenticity emblem */}
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-[#775a19] uppercase font-bold tracking-widest flex items-center gap-1">
                      <Award size={12} className="stroke-[2.5]" /> Registrado Oficialmente
                    </span>
                    <span className="text-[9px] text-outline font-mono flex items-center gap-1">
                      <Calendar size={10} /> {test.date || 'Recente'}
                    </span>
                  </div>

                  <p className="font-serif italic text-sm text-primary leading-relaxed pr-6 text-justify">
                    &ldquo;{test.quote}&rdquo;
                  </p>
                </div>

                {/* Author signature line - always cleanly anchored at bottom */}
                <div className="flex items-center gap-1.5 pt-3 border-t border-secondary/10 relative z-10">
                  <div className="w-1.5 h-1.5 bg-[#775a19] rounded-full" />
                  <p className="text-xs font-serif font-semibold text-primary">
                    {test.author || 'Colaborador Anônimo'}
                  </p>
                  <span className="text-[10px] font-mono text-outline uppercase tracking-wider">
                    &bull; {test.tag || 'Amigo do IEEP'}
                  </span>
                </div>
              </div>
            ))}

            {approvedTestimonials.length === 0 && (
              <div className="bg-surface-container p-12 rounded-2xl text-center border border-dashed border-secondary/30 text-outline space-y-2">
                <MessageSquareQuote size={32} className="mx-auto opacity-40" />
                <p className="text-xs">{text('mural.empty.title')}</p>
                <p className="text-[10px]">{text('mural.empty.body')}</p>
              </div>
            )}
          </div>
        </section>

      </div>
    </div>
  );
}
