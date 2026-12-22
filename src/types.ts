export type ViewName = 'inicio' | 'acervo' | 'historia' | 'mulheres' | 'videos' | 'visita' | 'projeto' | 'painel';

export type AdminTab = 'dashboard' | 'acervo-manager' | 'depoimentos' | 'usuarios' | 'configuracoes';

export interface UserAccess {
  id: string;
  name: string;
  email: string;
  role: 'Curador-Chefe' | 'Assistente de Acervo' | 'Moderador de Vozes' | 'Leitor Convidado';
  permissions: string[];
  status: 'Ativo' | 'Suspenso';
  lastAccess: string;
}

export interface Artifact {
  id: string;
  code: string;
  title: string;
  type: 'Documento' | 'Objeto' | 'Vídeo' | 'Foto' | 'Foto de Alunos' | 'Mobiliário' | 'Laboratório' | 'Espaço Físico' | 'Formatura';
  typeLabel: string;
  year: number;
  decade: string; // "1860-1900" | "1910-1950" | "1960-1990" | "2000-Hoje"
  category: 'fotos' | 'videos' | 'documentos';
  themes: string[]; // e.g. ["Arquitetura", "Professores"]
  image: string;
  images?: string[];
  description: string;
  status: 'Digitalizado' | 'Em Restauro' | 'Publicado' | 'Pendente';
  registrationDate: string;
  students?: string; // Alunos envolvidos ou vinculados ao artefato
}

export interface Testimonial {
  id: string;
  author: string;
  tag: string; // e.g. "Turma de 1974" or "Ex-professora"
  quote: string;
  status: 'pending' | 'approved' | 'rejected';
  date: string;
  createdAt?: string;
}

export interface Milestone {
  id?: string;
  order?: number;
  year: string;
  title: string;
  tag: string;
  desc: string;
  img: string;
  quote: string;
  imageCaption?: string;
}

export interface VirtualRoom {
  id: string;
  name: string;
  category: string;
  image: string;
  description: string;
  hotspots: { top: string; left: string; name: string; yaw?: number; pitch?: number }[];
  historicalImage?: string;
  historicalYear?: number;
  historicalDetails?: string;
  iaPromptUsed?: string;
  historicalElements?: string[];
}

export interface HistoricalDirector {
  id?: string;
  name: string;
  period?: string;
  bio: string;
  image: string;
}

export interface VideoEntry {
  id: string;
  title: string;
  description: string;
  storage_path: string;
  created_at: string;
}

export interface ProjectVisibilityItem {
  id: string;
  title: string;
  caption: string;
  mediaType: 'foto' | 'video' | 'link' | 'instagram' | 'outra-rede';
  url: string;
  imageUrl: string;
  eventDate: string;
  order: number;
  active: boolean;
}

export interface SiteImageSettings {
  [key: string]: string;
}

export type ImageStorageBucket = 'ieep-imagens' | 'ieep-videos';
export type UnusedImageStorage = ImageStorageBucket | 'cloudflare-r2';

export interface UnusedImageFile {
  bucket: UnusedImageStorage;
  path: string;
  publicUrl: string;
  size: number;
  createdAt: string | null;
}
