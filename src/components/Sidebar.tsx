import { useEffect, useState } from 'react';
import { SiteImageSettings, ViewName } from '../types';
import { BookOpen, Map, Landmark, Clock, Heart, Menu, X, Award, Users, Film, LockKeyhole } from 'lucide-react';
import { getSiteText } from '../siteContent';

interface SidebarProps {
  currentView: ViewName;
  onViewChange: (view: ViewName) => void;
  isSidebarOpen: boolean;
  setIsSidebarOpen: (open: boolean) => void;
  logoImage?: string;
  siteTexts?: SiteImageSettings;
}

export default function Sidebar({ currentView, onViewChange, isSidebarOpen, setIsSidebarOpen, logoImage, siteTexts = {} }: SidebarProps) {
  const [fontScale, setFontScale] = useState(() => {
    const savedScale = window.localStorage.getItem('museum-font-scale');
    return savedScale === '0' || savedScale === '2' ? Number(savedScale) : 1;
  });

  useEffect(() => {
    document.documentElement.dataset.fontScale = String(fontScale);
    window.localStorage.setItem('museum-font-scale', String(fontScale));
  }, [fontScale]);

  const navItems = [
    { id: 'inicio', key: 'inicio', label: 'Início Editorial', icon: Landmark, description: 'Boas-vindas & Acervo Virtual' },
    { id: 'acervo', key: 'acervo', label: 'Acervo Digital', icon: BookOpen, description: 'Catálogo de Fotos e Documentos' },
    { id: 'videos', key: 'videos', label: 'Vídeos', icon: Film, description: 'Memória em movimento' },
    { id: 'historia', key: 'historia', label: 'Linha do Tempo', icon: Clock, description: '155 Anos de Histórias Vivas' },
    { id: 'mulheres', key: 'mulheres', label: 'Mulheres Iepeanas', icon: Heart, description: 'O Protagonismo na História' },
    { id: 'visita', key: 'visita', label: 'Visita Virtual', icon: Map, description: 'Explorar Prédio e Hotspots' },
    { id: 'projeto', key: 'projeto', label: 'Sobre o Projeto', icon: Users, description: 'Equipe & Desenvolvimento' }
  ] as const;

  return (
    <>
      {/* Mobile Toggle Button */}
      <button 
        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
        className="fixed top-4 right-4 z-50 p-2 bg-on-secondary shadow-md text-secondary rounded-md md:hidden flex items-center justify-center border border-secondary"
        aria-label="Abrir menu"
      >
        {isSidebarOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Sidebar background overlay for mobile */}
      {isSidebarOpen && (
        <div 
          onClick={() => setIsSidebarOpen(false)}
          className="fixed inset-0 bg-black/40 z-40 md:hidden"
        />
      )}

      {/* Sidebar Layout */}
      <aside className={`
        fixed inset-y-0 left-0 z-40 w-72 flex flex-col bg-surface-container border-r border-secondary/20 transition-transform duration-300 ease-in-out
        md:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        {/* Decorative Top Archway */}
        <div className="p-6 pb-2 relative overflow-hidden flex flex-col items-center border-b border-secondary/15 marajoara-bg">
          <div className="absolute top-2 w-36 h-1 border-t-2 border-double border-secondary/35"></div>
          
          {logoImage ? (
            <img 
              src={logoImage} 
              alt="Brasão IEEP" 
              className="w-16 h-16 object-cover rounded-full border border-secondary/35 shadow-sm mb-3 grayscale contrast-125"
            />
          ) : (
            <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full border border-secondary/35 bg-background text-primary shadow-sm">
              <Landmark size={28} aria-hidden="true" />
            </div>
          )}

          <h2 className="font-serif font-semibold text-lg text-primary tracking-wide text-center uppercase">
            {getSiteText(siteTexts, 'sidebar.brand')}
          </h2>
          <span className="text-[10px] uppercase tracking-widest text-[#775a19] font-semibold mt-1 flex items-center gap-1">
            <Award size={10} className="stroke-[2.5]" /> {getSiteText(siteTexts, 'sidebar.tagline')}
          </span>
          <div className="absolute bottom-0 w-36 h-1 border-b border-dashed border-secondary/20"></div>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
          {navItems.map((item) => {
            const IconComponent = item.icon;
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onViewChange(item.id);
                  setIsSidebarOpen(false);
                }}
                className={`
                  w-full relative flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-all duration-200 group
                  ${isActive 
                    ? 'bg-secondary-container text-on-secondary-container shadow-sm border-l-4 border-secondary' 
                    : 'text-on-surface-variant hover:bg-surface-container-high hover:text-primary'
                  }
                `}
              >
                {isActive && <div className="active-tab-indicator" />}
                <IconComponent 
                  size={20} 
                  className={`shrink-0 ${isActive ? 'text-secondary font-bold' : 'text-outline'}`} 
                />
                <div className="overflow-hidden">
                  <p className="font-serif font-medium text-sm text-on-surface group-hover:text-primary">
                    {getSiteText(siteTexts, `sidebar.nav.${item.key}.label`)}
                  </p>
                  <p className="text-[11px] text-outline truncate block">
                    {getSiteText(siteTexts, `sidebar.nav.${item.key}.description`)}
                  </p>
                </div>
              </button>
            );
          })}
        </nav>

        {/* Accessibility controls and vintage footer */}
        <div className="p-4 bg-surface-container-low border-t border-secondary/10 flex flex-col items-center">
          <div className="mb-4 flex w-full flex-col items-center gap-2">
            <span className="text-xs font-semibold text-on-surface-variant">Tamanho do texto</span>
            <div className="flex items-center gap-2" role="group" aria-label="Controles de tamanho do texto">
              <button
                type="button"
                onClick={() => setFontScale((current) => Math.max(0, current - 1))}
                disabled={fontScale === 0}
                aria-label="Diminuir tamanho do texto"
                title="Diminuir tamanho do texto"
                className="min-h-11 min-w-11 rounded-lg border border-secondary/30 bg-background px-3 text-base font-bold text-primary transition-colors hover:bg-secondary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
              >
                A−
              </button>
              <button
                type="button"
                onClick={() => setFontScale(1)}
                aria-label="Restaurar tamanho padrão do texto"
                title="Restaurar tamanho padrão do texto"
                className="min-h-11 min-w-11 rounded-lg border border-secondary/30 bg-background px-3 text-sm font-bold text-primary transition-colors hover:bg-secondary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                A
              </button>
              <button
                type="button"
                onClick={() => setFontScale((current) => Math.min(2, current + 1))}
                disabled={fontScale === 2}
                aria-label="Aumentar tamanho do texto"
                title="Aumentar tamanho do texto"
                className="min-h-11 min-w-11 rounded-lg border border-secondary/30 bg-background px-3 text-lg font-bold text-primary transition-colors hover:bg-secondary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50"
              >
                A+
              </button>
            </div>
            <span className="sr-only" aria-live="polite">
              {fontScale === 0 ? 'Texto no tamanho menor' : fontScale === 1 ? 'Texto no tamanho padrão ampliado' : 'Texto no tamanho maior'}
            </span>
          </div>
          <p className="text-[10px] font-mono uppercase tracking-widest text-[#775a19] text-center font-bold">
            {getSiteText(siteTexts, 'sidebar.footer.institution')}
          </p>
          <p className="text-[9px] font-mono text-on-surface-variant text-center mt-1">
            {getSiteText(siteTexts, 'sidebar.footer.foundation')}
          </p>
          <button
            type="button"
            title="Acesso administrativo"
            aria-label="Acesso administrativo"
            onClick={() => {
              onViewChange('painel');
              setIsSidebarOpen(false);
            }}
            className="mt-2 rounded p-1 text-outline/50 transition-colors hover:text-primary"
          >
            <LockKeyhole size={13} aria-hidden="true" />
          </button>
        </div>
      </aside>
    </>
  );
}
