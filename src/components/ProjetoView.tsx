import React from 'react';
import { GraduationCap, Clock, UserCheck, Users, Sparkles, BookOpen, ExternalLink, Instagram, Play, CalendarDays } from 'lucide-react';
import { ProjectVisibilityItem, SiteImageSettings } from '../types';
import { getSiteText } from '../siteContent';

function getYouTubeEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    let videoId = '';
    if (parsed.hostname.includes('youtu.be')) videoId = parsed.pathname.slice(1);
    if (parsed.hostname.includes('youtube.com')) videoId = parsed.searchParams.get('v') || parsed.pathname.match(/\/(?:embed|shorts)\/([^/?]+)/)?.[1] || '';
    return videoId ? `https://www.youtube.com/embed/${videoId}` : null;
  } catch {
    return null;
  }
}

function getVimeoEmbedUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    if (!parsed.hostname.includes('vimeo.com')) return null;
    const videoId = parsed.pathname.match(/(?:^|\/)(\d+)/)?.[1];
    return videoId ? `https://player.vimeo.com/video/${videoId}` : null;
  } catch {
    return null;
  }
}

export default function ProjetoView({
  systemImages = {},
  visibilityItems = [],
  siteTexts = {}
}: {
  systemImages?: SiteImageSettings;
  visibilityItems?: ProjectVisibilityItem[];
  siteTexts?: SiteImageSettings;
}) {
  const text = (key: string) => getSiteText(siteTexts, key);
  const participatingStudents = text('projeto.students.list').split(/\r?\n/).map((name) => name.trim()).filter(Boolean);

  return (
    <div className="space-y-10 text-left animate-fade-in">
      {/* Editorial Header */}
      <header className="text-center space-y-4 border-b border-secondary/15 pb-8">
        <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#775a19] font-bold block">
          {text('projeto.badge')}
        </span>
        <h1 className="font-serif font-bold text-3xl sm:text-4xl text-primary tracking-tight">
          {text('projeto.title')}
        </h1>
        <p className="font-serif italic text-base sm:text-lg text-on-surface-variant max-w-2xl mx-auto">
          {text('projeto.subtitle')}
        </p>
      </header>

      {/* Team Photograph */}
      <section className="bg-surface-container-low border border-secondary/15 rounded-2xl overflow-hidden shadow-sm">
        <div className="bg-surface-container">
          {systemImages['projeto.equipe'] && (
            <img
              src={systemImages['projeto.equipe']}
              alt={text('projeto.team.alt')}
              className="w-full h-auto max-h-[540px] object-cover object-center block"
            />
          )}
        </div>
        <div className="px-6 py-4 border-t border-secondary/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-on-surface-variant">
          <span className="font-serif italic">
            {text('projeto.team.caption')}
          </span>
          <span className="text-[10px] font-mono uppercase tracking-widest text-[#775a19] font-semibold shrink-0">
            {text('projeto.team.location')}
          </span>
        </div>
      </section>

      {/* Institutional Details Grid */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-surface-container-low border border-secondary/15 rounded-2xl p-5 space-y-2">
          <div className="flex items-center gap-2 text-[#775a19]">
            <GraduationCap size={18} />
            <span className="text-[10px] font-mono uppercase tracking-widest font-bold">
              {text('projeto.course.label')}
            </span>
          </div>
          <p className="font-serif font-semibold text-base text-primary leading-snug">
            {text('projeto.course.name')}
          </p>
          <p className="text-xs text-on-surface-variant">{text('projeto.course.school')}</p>
        </div>

        <div className="bg-surface-container-low border border-secondary/15 rounded-2xl p-5 space-y-2">
          <div className="flex items-center gap-2 text-[#775a19]">
            <Clock size={18} />
            <span className="text-[10px] font-mono uppercase tracking-widest font-bold">
              {text('projeto.shift.label')}
            </span>
          </div>
          <p className="font-serif font-semibold text-base text-primary leading-snug">
            {text('projeto.shift.name')}
          </p>
          <p className="text-xs text-on-surface-variant">{text('projeto.shift.school')}</p>
        </div>

        <div className="bg-surface-container-low border border-secondary/15 rounded-2xl p-5 space-y-2">
          <div className="flex items-center gap-2 text-[#775a19]">
            <UserCheck size={18} />
            <span className="text-[10px] font-mono uppercase tracking-widest font-bold">
              {text('projeto.teacher.label')}
            </span>
          </div>
          <p className="font-serif font-semibold text-base text-primary leading-snug">
            {text('projeto.teacher.name')}
          </p>
          <p className="text-xs text-on-surface-variant">{text('projeto.teacher.role')}</p>
        </div>
      </section>

      {/* About & Students Two-Column Layout */}
      <section className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* About the Project */}
        <div className="lg:col-span-2 bg-surface-container border border-secondary/15 rounded-2xl p-6 sm:p-7 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-[#775a19]">
              <BookOpen size={18} />
              <span className="text-[10px] font-mono uppercase tracking-widest font-bold">
                {text('projeto.about.label')}
              </span>
            </div>
            <h2 className="font-serif font-bold text-2xl text-primary leading-snug">
              {text('projeto.about.title')}
            </h2>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              {text('projeto.about.body')}
            </p>
          </div>

          <div className="pt-4 border-t border-secondary/15 flex items-center gap-2 text-[11px] font-mono text-[#775a19]">
            <Sparkles size={14} className="shrink-0" />
            <span>{text('projeto.about.footer')}</span>
          </div>
        </div>

        {/* Participating Students */}
        <div className="lg:col-span-3 bg-surface-container-low border border-secondary/15 rounded-2xl p-6 sm:p-7 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-secondary/10 pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-[#775a19]">
                <Users size={18} />
                <span className="text-[10px] font-mono uppercase tracking-widest font-bold">
                  {text('projeto.students.label')}
                </span>
              </div>
              <h2 className="font-serif font-bold text-2xl text-primary">
                {text('projeto.students.title')}
              </h2>
            </div>
            <span className="text-[10px] font-mono uppercase tracking-widest text-outline">
              {participatingStudents.length} {text(participatingStudents.length === 1 ? 'projeto.students.count.one' : 'projeto.students.count.many')}
            </span>
          </div>

          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {participatingStudents.map((student, index) => (
              <li
                key={student}
                className="flex items-center gap-3 px-4 py-3 bg-surface-container border border-secondary/10 rounded-xl"
              >
                <span className="w-7 h-7 rounded-full bg-primary text-[#ffdea5] font-mono text-[11px] font-bold flex items-center justify-center shrink-0">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="font-serif font-medium text-sm text-primary">
                  {student}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>
      {visibilityItems.length > 0 && (
        <section className="space-y-6" aria-labelledby="visibilidade-projeto-titulo">
          <header className="border-b border-secondary/15 pb-5 text-left">
            <span className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#775a19] font-bold">
              {text('projeto.visibility.badge')}
            </span>
            <h2 id="visibilidade-projeto-titulo" className="mt-2 font-serif text-3xl font-bold text-primary">
              {text('projeto.visibility.title')}
            </h2>
            <p className="mt-2 text-sm text-on-surface-variant">
              {text('projeto.visibility.description')}
            </p>
          </header>

          <div className="grid gap-6 md:grid-cols-2">
            {visibilityItems.map((item) => {
              const youtubeUrl = item.url ? getYouTubeEmbedUrl(item.url) : null;
              const vimeoUrl = item.url ? getVimeoEmbedUrl(item.url) : null;
              const directVideo = item.mediaType === 'video' && item.url && !youtubeUrl && !vimeoUrl
                ? item.url
                : '';
              const eventDate = item.eventDate
                ? new Date(`${item.eventDate}T12:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })
                : '';

              return (
                <article key={item.id} className="overflow-hidden rounded-2xl border border-secondary/15 bg-surface-container-low shadow-sm text-left">
                  {youtubeUrl ? (
                    <iframe
                      title={item.title}
                      src={youtubeUrl}
                      className="aspect-video w-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : vimeoUrl ? (
                    <iframe
                      title={item.title}
                      src={vimeoUrl}
                      className="aspect-video w-full border-0"
                      allow="autoplay; fullscreen; picture-in-picture"
                      allowFullScreen
                    />
                  ) : directVideo ? (
                    <video controls preload="none" src={directVideo} className="aspect-video w-full bg-black" />
                  ) : item.imageUrl ? (
                    <a href={item.url || undefined} target={item.url ? '_blank' : undefined} rel="noreferrer" className="block overflow-hidden">
                      <img src={item.imageUrl} alt={item.title} loading="lazy" decoding="async" className="aspect-[16/10] w-full object-cover transition duration-300 hover:scale-[1.02]" />
                    </a>
                  ) : (
                    <div className="flex aspect-[16/10] items-center justify-center bg-gradient-to-br from-secondary/15 to-primary/15">
                      {item.mediaType === 'instagram' ? <Instagram size={42} className="text-[#775a19]" /> : item.mediaType === 'video' ? <Play size={42} className="text-[#775a19]" /> : <ExternalLink size={42} className="text-[#775a19]" />}
                    </div>
                  )}

                  <div className="space-y-3 p-5">
                    {eventDate && (
                      <div className="flex items-center gap-2 text-[10px] font-mono font-bold uppercase tracking-widest text-[#775a19]">
                        <CalendarDays size={14} />
                        {eventDate}
                      </div>
                    )}
                    <h3 className="font-serif text-xl font-bold text-primary">{item.title}</h3>
                    {item.caption && <p className="whitespace-pre-wrap text-sm leading-relaxed text-on-surface-variant">{item.caption}</p>}
                    {item.url && (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 rounded-lg border border-secondary/30 px-4 py-2 text-xs font-bold text-primary transition hover:bg-surface-container"
                      >
                        {item.mediaType === 'instagram' && <Instagram size={15} />}
                        {text(item.mediaType === 'video' ? 'projeto.visibility.watch' : 'projeto.visibility.open')}
                        <ExternalLink size={14} />
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
