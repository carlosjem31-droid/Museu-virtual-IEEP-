/**
 * Video Utilities for Acervo Digital
 */

export interface EmbedDetails {
  isEmbed: boolean;
  url: string;
  type: 'youtube' | 'vimeo' | 'other';
}

/**
 * Extracts YouTube/Vimeo links to construct secure embedded URLs
 */
export function getEmbedUrl(url: string): EmbedDetails {
  if (!url) return { isEmbed: false, url, type: 'other' };
  
  const cleanUrl = url.trim();

  // YouTube Shorts patterns
  const shortsMatch = cleanUrl.match(/\/shorts\/([a-zA-Z0-9_-]{11})/);
  if (shortsMatch) {
    return {
      isEmbed: true,
      url: `https://www.youtube.com/embed/${shortsMatch[1]}`,
      type: 'youtube'
    };
  }
  
  // YouTube patterns
  const youtubeRegExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const youtubeMatch = cleanUrl.match(youtubeRegExp);
  
  if (youtubeMatch && youtubeMatch[2].length === 11) {
    return {
      isEmbed: true,
      url: `https://www.youtube.com/embed/${youtubeMatch[2]}`,
      type: 'youtube'
    };
  }
  
  // Vimeo patterns
  const vimeoRegExp = /vimeo\.com\/(?:channels\/(?:\w+\/)?|groups\/(?:[^\/]*)\/videos\/|album\/(?:\d+)\/video\/|video\/|)(\d+)(?:$|\/|\?)/;
  const vimeoMatch = cleanUrl.match(vimeoRegExp);
  if (vimeoMatch) {
    return {
      isEmbed: true,
      url: `https://player.vimeo.com/video/${vimeoMatch[1]}`,
      type: 'vimeo'
    };
  }
  
  return { isEmbed: false, url: cleanUrl, type: 'other' };
}

/**
 * Dynamically resolves YouTube high-quality thumbnails for a video URL
 */
export function getYoutubeThumbnail(url: string): string | null {
  if (!url) return null;
  const cleanUrl = url.trim();

  const shortsMatch = cleanUrl.match(/\/shorts\/([a-zA-Z0-9_-]{11})/);
  if (shortsMatch) {
    return `https://img.youtube.com/vi/${shortsMatch[1]}/hqdefault.jpg`;
  }

  const youtubeRegExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const youtubeMatch = cleanUrl.match(youtubeRegExp);
  if (youtubeMatch && youtubeMatch[2].length === 11) {
    return `https://img.youtube.com/vi/${youtubeMatch[2]}/hqdefault.jpg`;
  }
  return null;
}
