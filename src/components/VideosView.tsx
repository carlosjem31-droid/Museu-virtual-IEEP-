import { Film } from 'lucide-react';
import { SiteImageSettings, VideoEntry } from '../types';
import { getSiteText } from '../siteContent';
import { getEmbedUrl } from '../utils';

interface VideosViewProps {
  videos: VideoEntry[];
  getVideoUrl: (path: string) => string;
  canManage?: boolean;
  onDelete?: (video: VideoEntry) => Promise<void>;
  siteTexts?: SiteImageSettings;
}

export default function VideosView({ videos, getVideoUrl, canManage = false, onDelete, siteTexts = {} }: VideosViewProps) {
  return (
    <section className="space-y-6">
      <header className="border-b border-secondary/15 pb-5 text-left">
        <h1 className="font-serif text-3xl font-bold text-primary">{getSiteText(siteTexts, 'videos.title')}</h1>
        <p className="mt-2 text-sm text-on-surface-variant">{getSiteText(siteTexts, 'videos.description')}</p>
      </header>
      {videos.length === 0 ? (
        <div className="rounded-2xl border border-secondary/15 bg-surface-container-low p-10 text-center text-sm text-on-surface-variant">
          <Film className="mx-auto mb-3 text-secondary" />
          {getSiteText(siteTexts, 'videos.empty')}
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {videos.map((video) => (
            <article key={video.id} className="overflow-hidden rounded-2xl border border-secondary/15 bg-surface-container-low">
              {(() => {
                const videoUrl = getVideoUrl(video.storage_path);
                const embed = getEmbedUrl(videoUrl);
                return embed.isEmbed ? (
                  <iframe
                    className="aspect-video w-full bg-black"
                    src={embed.url}
                    title={video.title}
                    loading="lazy"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                  />
                ) : (
                  <video controls preload="none" className="aspect-video w-full bg-black" src={videoUrl} />
                );
              })()}
              <div className="flex items-start justify-between gap-4 p-5 text-left">
                <div>
                  <h2 className="font-serif text-lg font-bold text-primary">{video.title}</h2>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-on-surface-variant">{video.description}</p>
                </div>
                {canManage && onDelete && (
                  <button type="button" onClick={() => void onDelete(video)} className="shrink-0 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50">
                    Excluir
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
