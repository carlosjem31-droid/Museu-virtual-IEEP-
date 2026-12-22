import { useCallback, useEffect, useRef, useState } from 'react';
import { Session } from '@supabase/supabase-js';
import { Award, ChevronLeft, ChevronRight, ShieldCheck } from 'lucide-react';
import { IMAGE_BUCKET, supabase, VIDEO_BUCKET } from './supabase';
import { CURRENT_DIRECTOR_DEFAULTS, INITIAL_ARTIFACTS, INITIAL_TESTIMONIALS, HISTORICAL_DIRECTORS, HISTORICAL_WOMEN, TIMELINE_MILESTONES, VIRTUAL_ROOMS, HistoricalWoman } from './data';
import { Artifact, HistoricalDirector, ImageStorageBucket, Milestone, ProjectVisibilityItem, SiteImageSettings, Testimonial, UnusedImageFile, UnusedImageStorage, UserAccess, VideoEntry, ViewName, VirtualRoom } from './types';
import Sidebar from './components/Sidebar';
import InicioView from './components/InicioView';
import AcervoView from './components/AcervoView';
import HistoriaView from './components/HistoriaView';
import MulheresView from './components/MulheresView';
import VisitaView from './components/VisitaView';
import ProjetoView from './components/ProjetoView';
import MuralDepoimentos from './components/MuralDepoimentos';
// Chatbot IA desativado temporariamente; manter o componente para reativação futura.
// import ChatbotWidget from './components/ChatbotWidget';
import AdminLogin from './components/AdminLogin';
import PasswordSetupView from './components/PasswordSetupView';
import AdminManager from './components/AdminManager';
import VideosView from './components/VideosView';
import { SITE_TEXT_FIELDS } from './siteContent';
import { getEmbedUrl } from './utils';

type WomanRow = { id: string; nome: string; atuacao: string; periodo: string; biografia: string; imagem: string };
type MilestoneRow = { id: string; ano: string; titulo: string; etiqueta: string; descricao: string; imagem: string; citacao: string; legenda_imagem: string | null; ordem: number };
type RoomRow = { id: string; nome: string; categoria: string; imagem: string; descricao: string; pontos_interativos: VirtualRoom['hotspots']; imagem_historica: string | null; ano_historico: number | null; detalhes_historicos: string | null; prompt_ia: string | null; elementos_historicos: string[] };

const INITIAL_DIRECTOR: HistoricalDirector[] = HISTORICAL_DIRECTORS;
const IMAGE_STORAGE_BUCKETS: ImageStorageBucket[] = [IMAGE_BUCKET, VIDEO_BUCKET];
const IMAGE_FILE_EXTENSION = /\.(avif|bmp|gif|jpe?g|png|svg|webp|tiff?)$/i;

function mapArtifact(row: { id: string; dados: Artifact }): Artifact {
  return { ...row.dados, id: row.id || row.dados.id };
}

function mapWoman(row: WomanRow): HistoricalWoman {
  const era = row.periodo || 'Século XX';
  return { id: row.id, name: row.nome, role: row.atuacao, period: row.periodo, bio: row.biografia, image: row.imagem, era };
}

function mapMilestone(row: MilestoneRow): Milestone {
  return {
    id: row.id, order: row.ordem, year: row.ano, title: row.titulo, tag: row.etiqueta,
    desc: row.descricao, img: row.imagem, quote: row.citacao, imageCaption: row.legenda_imagem || ''
  };
}

function mapRoom(row: RoomRow): VirtualRoom {
  return {
    id: row.id, name: row.nome, category: row.categoria, image: row.imagem,
    description: row.descricao, hotspots: row.pontos_interativos || [],
    historicalImage: row.imagem_historica || undefined, historicalYear: row.ano_historico || undefined,
    historicalDetails: row.detalhes_historicos || undefined, iaPromptUsed: row.prompt_ia || undefined,
    historicalElements: row.elementos_historicos || []
  };
}

function collectImageReferences(value: unknown, references: Set<string>) {
  if (typeof value === 'string') {
    const normalized = value.trim().split(/[?#]/, 1)[0];
    if (!normalized) return;
    references.add(normalized);

    for (const bucket of IMAGE_STORAGE_BUCKETS) {
      if (normalized.startsWith(`${bucket}/`)) references.add(normalized);
      for (const access of ['public', 'sign', 'authenticated']) {
        const marker = `/storage/v1/object/${access}/${bucket}/`;
        const markerIndex = normalized.indexOf(marker);
        if (markerIndex >= 0) {
          const path = normalized.slice(markerIndex + marker.length);
          if (path) references.add(`${bucket}/${path}`);
        }
      }
    }
    return;
  }

  if (Array.isArray(value)) {
    value.forEach((item) => collectImageReferences(item, references));
  } else if (value && typeof value === 'object') {
    Object.values(value as Record<string, unknown>).forEach((item) => collectImageReferences(item, references));
  }
}

async function listImageFiles(client: NonNullable<typeof supabase>, bucket: ImageStorageBucket): Promise<UnusedImageFile[]> {
  const files: UnusedImageFile[] = [];
  const folders = [''];

  while (folders.length > 0) {
    const folder = folders.pop();
    if (folder === undefined) continue;
    let offset = 0;

    while (true) {
      const { data, error } = await client.storage.from(bucket).list(folder, {
        limit: 100,
        offset,
        sortBy: { column: 'name', order: 'asc' }
      });
      if (error) throw error;

      for (const entry of data || []) {
        const path = folder ? `${folder}/${entry.name}` : entry.name;
        if (entry.id === null) {
          folders.push(path);
          continue;
        }

        const mimeType = entry.metadata?.mimetype || '';
        if (!mimeType.startsWith('image/') && !IMAGE_FILE_EXTENSION.test(entry.name)) continue;

        files.push({
          bucket,
          path,
          publicUrl: client.storage.from(bucket).getPublicUrl(path).data.publicUrl,
          size: Number(entry.metadata?.size || 0),
          createdAt: entry.created_at
        });
      }

      if (!data || data.length < 100) break;
      offset += data.length;
    }
  }

  return files;
}

async function readAllRows<T>(
  loadPage: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>
): Promise<T[]> {
  const rows: T[] = [];
  const pageSize = 1000;

  for (let from = 0; ; from += pageSize) {
    const { data, error } = await loadPage(from, from + pageSize - 1);
    if (error) throw error;
    const page = data || [];
    rows.push(...page);
    if (page.length < pageSize) return rows;
  }
}

export default function AppSupabase() {
  const [view, setView] = useState<ViewName>('inicio');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [accessLoading, setAccessLoading] = useState(false);
  const [currentPermissions, setCurrentPermissions] = useState<string[]>([]);
  const [curatorAuthorized, setCuratorAuthorized] = useState(false);
  const [artifacts, setArtifacts] = useState<Artifact[]>(INITIAL_ARTIFACTS);
  const [testimonials, setTestimonials] = useState<Testimonial[]>(INITIAL_TESTIMONIALS.filter((item) => item.status === 'approved'));
  const [testimonialsLoaded, setTestimonialsLoaded] = useState(false);
  const [women, setWomen] = useState<HistoricalWoman[]>(HISTORICAL_WOMEN);
  const [milestones, setMilestones] = useState<Milestone[]>(TIMELINE_MILESTONES);
  const [rooms, setRooms] = useState<VirtualRoom[]>(VIRTUAL_ROOMS);
  const [directors, setDirectors] = useState<HistoricalDirector[]>(INITIAL_DIRECTOR);
  const [videos, setVideos] = useState<VideoEntry[]>([]);
  const [projectVisibilityItems, setProjectVisibilityItems] = useState<ProjectVisibilityItem[]>([]);
  const [userAccessList, setUserAccessList] = useState<UserAccess[]>([]);
  const [systemImages, setSystemImages] = useState<SiteImageSettings>({});
  const [siteTexts, setSiteTexts] = useState<SiteImageSettings>({});
  const [dataError, setDataError] = useState('');
  const [realtimeError, setRealtimeError] = useState('');
  const [busy, setBusy] = useState(false);
  const realtimeRefreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dataLoadInFlight = useRef(false);
  const dataReloadRequested = useRef(false);

  const userRole = String(session?.user.app_metadata?.role || '');
  const isSuperAdmin = userRole === 'super_admin';
  const isAdmin = isSuperAdmin || (userRole === 'curator' && curatorAuthorized);
  const canEditCollection = isSuperAdmin || currentPermissions.includes('Editar Acervo');
  const canAddArtifacts = isSuperAdmin || currentPermissions.includes('Adicionar Artefatos');
  const isPasswordSetupPage = window.location.pathname === '/definir-senha';

  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      setDataError('Supabase não está configurado. Verifique as variáveis públicas no .env.local do projeto final.');
      return;
    }
    let active = true;
    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) setDataError(error.message);
      setSession(data.session);
      setAuthLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAuthLoading(false);
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (isSuperAdmin) {
      setCuratorAuthorized(true);
      setCurrentPermissions([]);
      setAccessLoading(false);
      return;
    }
    if (!supabase || userRole !== 'curator' || !session?.user.email) {
      setCuratorAuthorized(false);
      setCurrentPermissions([]);
      setAccessLoading(false);
      return;
    }
    let active = true;
    const curatorEmail = session.user.email.toLowerCase();
    setAccessLoading(true);
    const loadCuratorAccess = () => {
      void supabase.from('acessos_administrativos')
        .select('permissoes')
        .ilike('email', curatorEmail)
        .eq('situacao', 'Ativo')
        .maybeSingle()
        .then(({ data, error }) => {
          if (!active) return;
          if (error) setDataError(`Falha ao verificar as permissões da conta: ${error.message}`);
          const permissions = Array.isArray(data?.permissoes) ? data.permissoes : [];
          setCurrentPermissions(permissions);
          setCuratorAuthorized(!error && Boolean(data));
          setAccessLoading(false);
        });
    };
    loadCuratorAccess();
    const channel = supabase.channel('museu-digital-curator-access-refresh')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'site_content_revision' }, loadCuratorAccess)
      .subscribe();
    const reloadWhenVisible = () => {
      if (document.visibilityState === 'visible') loadCuratorAccess();
    };
    window.addEventListener('focus', reloadWhenVisible);
    document.addEventListener('visibilitychange', reloadWhenVisible);
    return () => {
      active = false;
      window.removeEventListener('focus', reloadWhenVisible);
      document.removeEventListener('visibilitychange', reloadWhenVisible);
      void supabase.removeChannel(channel);
    };
  }, [isSuperAdmin, userRole, session?.user.email]);

  const loadData = useCallback(async () => {
    if (!supabase) return;
    if (dataLoadInFlight.current) {
      dataReloadRequested.current = true;
      return;
    }
    dataLoadInFlight.current = true;
    dataReloadRequested.current = false;
    try {
    const results = await Promise.all([
      supabase.from('artefatos_acervo').select('id,dados'),
      supabase.from('depoimentos').select('id,autor,vinculo_com_ieep,relato,situacao,data_registro,criado_em'),
      supabase.from('mulheres_ieepeanas').select('*'),
      supabase.from('marcos_historicos').select('*').order('ordem'),
      supabase.from('salas_virtuais').select('*'),
      supabase.from('diretores_historicos').select('*'),
      supabase.from('videos_acervo').select('id,titulo,descricao,caminho_arquivo,criado_em').order('criado_em', { ascending: false }),
      supabase.from('projeto_visibilidade').select('id,titulo,legenda,tipo_midia,url,imagem_url,data_acontecimento,ordem,ativo').order('ordem').order('data_acontecimento', { ascending: false }),
      supabase.from('configuracoes_site').select('chave,valor').eq('publico', true),
      supabase.from('conteudos_textuais_site').select('chave,valor')
    ]);
    const errors = results.flatMap((result) => result.error ? [result.error.message] : []);
    if (errors.length) setDataError(`Falha ao carregar dados do Supabase: ${errors.join(' | ')}`);
    else setDataError('');
    const [artifactResult, testimonialResult, womanResult, milestoneResult, roomResult, directorResult, videoResult, visibilityResult, imageResult, textResult] = results;
    if (!artifactResult.error) setArtifacts((artifactResult.data || []).map((row) => mapArtifact(row as { id: string; dados: Artifact })));
    if (!testimonialResult.error) {
      setTestimonials((testimonialResult.data || []).map((row) => ({
        id: row.id, author: row.autor, tag: row.vinculo_com_ieep, quote: row.relato,
        status: row.situacao, date: row.data_registro, createdAt: row.criado_em
      } as Testimonial)));
      setTestimonialsLoaded(true);
    }
    if (!womanResult.error) setWomen((womanResult.data || []).map((row) => mapWoman(row as WomanRow)));
    if (!milestoneResult.error) setMilestones((milestoneResult.data || []).map((row) => mapMilestone(row as MilestoneRow)));
    if (!roomResult.error) setRooms((roomResult.data || []).map((row) => mapRoom(row as RoomRow)));
    if (!directorResult.error) setDirectors((directorResult.data || []).map((row) => ({
      id: row.id, name: row.nome, period: row.periodo, bio: row.biografia, image: row.imagem
    })));
    if (!videoResult.error) setVideos((videoResult.data || []).map((row) => ({
      id: String(row.id), title: row.titulo, description: row.descricao,
      storage_path: row.caminho_arquivo, created_at: row.criado_em
    })));
    if (!visibilityResult.error) setProjectVisibilityItems((visibilityResult.data || []).map((row) => ({
      id: String(row.id),
      title: row.titulo,
      caption: row.legenda || '',
      mediaType: row.tipo_midia,
      url: row.url || '',
      imageUrl: row.imagem_url || '',
      eventDate: row.data_acontecimento || '',
      order: row.ordem || 0,
      active: Boolean(row.ativo)
    })));
    if (!imageResult.error) setSystemImages(Object.fromEntries((imageResult.data || []).map((row) => [row.chave, String(row.valor)])));
    if (!textResult.error) setSiteTexts(Object.fromEntries((textResult.data || []).map((row) => [row.chave, String(row.valor)])));
    } finally {
      dataLoadInFlight.current = false;
      if (dataReloadRequested.current) {
        dataReloadRequested.current = false;
        window.setTimeout(() => { void loadData(); }, 300);
      }
    }
  }, []);

  useEffect(() => { void loadData(); }, [loadData]);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event !== 'TOKEN_REFRESHED' && event !== 'SIGNED_IN') return;
      window.setTimeout(() => {
        if (active) void loadData();
      }, 0);
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [loadData]);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    const scheduleReload = () => {
      if (realtimeRefreshTimer.current) clearTimeout(realtimeRefreshTimer.current);
      realtimeRefreshTimer.current = setTimeout(() => {
        realtimeRefreshTimer.current = null;
        if (active) void loadData();
      }, 1500);
    };
    const tables = [
      'artefatos_acervo',
      'depoimentos',
      'mulheres_ieepeanas',
      'marcos_historicos',
      'salas_virtuais',
      'diretores_historicos',
      'videos_acervo',
      'projeto_visibilidade',
      'configuracoes_site',
      'conteudos_textuais_site',
      'site_content_revision'
    ];
    const channel = supabase.channel('museu-digital-public-data');
    for (const table of tables) {
      channel.on('postgres_changes', { event: '*', schema: 'public', table }, scheduleReload);
    }
    channel.subscribe((status, error) => {
      if (!active) return;
      if (status === 'SUBSCRIBED') {
        setRealtimeError('');
      }
      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        setRealtimeError(error?.message || 'A conexão em tempo real falhou. Confira se as tabelas estão na publicação supabase_realtime.');
      }
    });
    const reloadWhenAvailable = () => {
      if (document.visibilityState === 'visible') scheduleReload();
    };
    window.addEventListener('online', reloadWhenAvailable);
    window.addEventListener('focus', reloadWhenAvailable);
    document.addEventListener('visibilitychange', reloadWhenAvailable);
    return () => {
      active = false;
      window.removeEventListener('online', reloadWhenAvailable);
      window.removeEventListener('focus', reloadWhenAvailable);
      document.removeEventListener('visibilitychange', reloadWhenAvailable);
      if (realtimeRefreshTimer.current) {
        clearTimeout(realtimeRefreshTimer.current);
        realtimeRefreshTimer.current = null;
      }
      void supabase.removeChannel(channel);
    };
  }, [loadData]);

  useEffect(() => {
    if (!supabase || !isSuperAdmin) {
      setUserAccessList([]);
      return;
    }
    let active = true;
    const loadUserAccess = () => supabase.from('acessos_administrativos').select('id,nome,email,funcao,permissoes,situacao,ultimo_acesso')
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setDataError(`Falha ao carregar os acessos administrativos: ${error.message}`);
          return;
        }
        setUserAccessList((data || []).map((row) => ({
          id: row.id,
          name: row.nome,
          email: row.email,
          role: row.funcao,
          permissions: Array.isArray(row.permissoes) ? row.permissoes : [],
          status: row.situacao,
          lastAccess: row.ultimo_acesso || ''
        } as UserAccess)));
      });
    void loadUserAccess();
    const channel = supabase.channel('museu-digital-admin-access')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'acessos_administrativos' }, () => { void loadUserAccess(); })
      .subscribe((status, error) => {
        if (!active) return;
        if (status === 'SUBSCRIBED') void loadUserAccess();
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          setRealtimeError(error?.message || 'A conexão em tempo real dos acessos administrativos falhou.');
        }
      });
    const reloadWhenVisible = () => {
      if (document.visibilityState === 'visible') void loadUserAccess();
    };
    window.addEventListener('focus', reloadWhenVisible);
    document.addEventListener('visibilitychange', reloadWhenVisible);
    return () => {
      active = false;
      window.removeEventListener('focus', reloadWhenVisible);
      document.removeEventListener('visibilitychange', reloadWhenVisible);
      void supabase.removeChannel(channel);
    };
  }, [isSuperAdmin]);

  const saveArtifact = async (id: string, value: Artifact) => {
    if (!supabase) throw new Error('Supabase não está configurado.');
    const { error } = await supabase.from('artefatos_acervo').upsert({ id, dados: value });
    if (error) throw error;
    setArtifacts((current) => [value, ...current.filter((item) => item.id !== id)]);
  };
  const addArtifact = async (value: Artifact) => {
    if (!canAddArtifacts) throw new Error('Sua conta não possui permissão para adicionar itens ao acervo.');
    if (!supabase) throw new Error('Supabase não está configurado.');
    const { error } = await supabase.from('artefatos_acervo').insert({ id: value.id, dados: value });
    if (error) throw error;
    setArtifacts((current) => [value, ...current]);
  };
  const updateArtifact = async (id: string, fields: Partial<Artifact>) => {
    const current = artifacts.find((item) => item.id === id);
    if (!current) throw new Error('O item do acervo não foi encontrado.');
    await saveArtifact(id, { ...current, ...fields });
  };
  const deleteArtifact = async (id: string) => {
    if (!supabase) throw new Error('Supabase não está configurado.');
    const { error } = await supabase.from('artefatos_acervo').delete().eq('id', id);
    if (error) throw error;
    setArtifacts((current) => current.filter((item) => item.id !== id));
  };
  const submitTestimonial = async (author: string, tag: string, quote: string) => {
    if (!supabase) throw new Error('Supabase não está configurado.');
    const id = `depoimento-${crypto.randomUUID()}`;
    const date = new Date().toLocaleDateString('pt-BR');
    const { error } = await supabase.from('depoimentos').insert({
      id, autor: author.trim(), vinculo_com_ieep: tag.trim(), relato: quote.trim(), situacao: 'pending', data_registro: date
    });
    if (error) {
      setDataError(`Não foi possível enviar o depoimento: ${error.message}`);
      throw error;
    }
  };
  const updateTestimonialStatus = async (id: string, status: 'approved' | 'rejected') => {
    if (!supabase) throw new Error('Supabase não está configurado.');
    if (!isSuperAdmin) throw new Error('Somente a superadmin pode moderar depoimentos.');
    const { data, error } = await supabase
      .from('depoimentos')
      .update({ situacao: status })
      .eq('id', id)
      .select('id')
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new Error('O depoimento não foi encontrado ou não pode ser alterado.');
    setTestimonials((current) => current.map((item) => item.id === id ? { ...item, status } : item));
  };
  const deleteTestimonial = async (id: string) => {
    if (!supabase) throw new Error('Supabase não está configurado.');
    if (!isSuperAdmin) throw new Error('Somente a superadmin pode apagar depoimentos.');
    const { data, error } = await supabase
      .from('depoimentos')
      .delete()
      .eq('id', id)
      .select('id')
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new Error('O depoimento não foi encontrado ou não pode ser apagado.');
    setTestimonials((current) => current.filter((item) => item.id !== id));
  };
  const saveWoman = async (woman: HistoricalWoman) => {
    if (!supabase) throw new Error('Supabase não está configurado.');
    const { error } = await supabase.from('mulheres_ieepeanas').upsert({
      id: woman.id, nome: woman.name, atuacao: woman.role, periodo: woman.period,
      biografia: woman.bio, imagem: woman.image
    });
    if (error) throw error;
    setWomen((current) => [woman, ...current.filter((item) => item.id !== woman.id)]);
  };
  const deleteWoman = async (id: string) => {
    if (!supabase) throw new Error('Supabase não está configurado.');
    const { error } = await supabase.from('mulheres_ieepeanas').delete().eq('id', id);
    if (error) throw error;
    setWomen((current) => current.filter((woman) => woman.id !== id));
  };
  const saveImage = async (key: string, url: string) => {
    if (!supabase) throw new Error('Supabase não está configurado.');
    const { error } = await supabase.from('configuracoes_site').upsert({ chave: key, valor: url, publico: true });
    if (error) throw error;
    setSystemImages((current) => ({ ...current, [key]: url }));
  };
  const saveTimelinePresentation = async (title: string, subtitle: string) => {
    if (!supabase) throw new Error('Supabase não está configurado.');
    if (!isSuperAdmin) throw new Error('Somente a superadmin pode editar a apresentação da linha do tempo.');
    const values = {
      'historia.titulo': title,
      'historia.subtitulo': subtitle
    };
    const { error } = await supabase.from('configuracoes_site').upsert(
      Object.entries(values).map(([chave, valor]) => ({ chave, valor, publico: true })),
      { onConflict: 'chave' }
    );
    if (error) throw error;
    setSystemImages((current) => ({ ...current, ...values }));
  };
  const saveSiteTexts = async (values: SiteImageSettings) => {
    if (!supabase) throw new Error('Supabase não está configurado.');
    if (!isSuperAdmin) throw new Error('Somente a superadmin pode editar os textos institucionais.');
    const rows = SITE_TEXT_FIELDS.map(({ key }) => ({ chave: key, valor: values[key] ?? '' }));
    const { error } = await supabase.from('conteudos_textuais_site').upsert(rows, { onConflict: 'chave' });
    if (error) throw error;
    setSiteTexts(Object.fromEntries(rows.map(({ chave, valor }) => [chave, valor])));
  };
  const saveDirectorProfile = async (profile: { name: string; role: string; title: string; bio: string; image: string }) => {
    if (!supabase) throw new Error('Supabase não está configurado.');
    const values: SiteImageSettings = {
      'diretor.atual.nome': profile.name,
      'diretor.atual.cargo': profile.role,
      'diretor.atual.titulo': profile.title,
      'diretor.atual.biografia': profile.bio,
      'diretor.atual.imagem': profile.image
    };
    const { error } = await supabase.from('configuracoes_site').upsert(
      Object.entries(values).map(([chave, valor]) => ({ chave, valor, publico: true })),
      { onConflict: 'chave' }
    );
    if (error) throw error;
    setSystemImages((current) => ({ ...current, ...values }));
  };
  const saveHistoricalDirector = async (director: HistoricalDirector) => {
    if (!supabase) throw new Error('Supabase não está configurado.');
    const id = director.id || `diretor-${crypto.randomUUID()}`;
    const savedDirector = { ...director, id };
    const { error } = await supabase.from('diretores_historicos').upsert({
      id,
      nome: director.name,
      periodo: director.period || '',
      biografia: director.bio,
      imagem: director.image
    });
    if (error) throw error;
    setDirectors((current) => [savedDirector, ...current.filter((item) => item.id !== id)]);
  };
  const deleteHistoricalDirector = async (id: string) => {
    if (!supabase) throw new Error('Supabase não está configurado.');
    if (!isSuperAdmin) throw new Error('Somente a superadmin pode excluir diretores históricos.');
    if (!id) throw new Error('Este diretor ainda não possui um registro salvo para excluir.');
    const { error } = await supabase.from('diretores_historicos').delete().eq('id', id);
    if (error) throw error;
    setDirectors((current) => current.filter((director) => director.id !== id));
  };
  const saveMilestone = async (milestone: Milestone) => {
    if (!supabase) throw new Error('Supabase não está configurado.');
    if (!isSuperAdmin) throw new Error('Somente a superadmin pode editar a linha do tempo.');
    const id = milestone.id || `marco-${crypto.randomUUID()}`;
    const order = milestone.order ?? milestones.length;
    const { error } = await supabase.from('marcos_historicos').upsert({
      id,
      ano: milestone.year,
      titulo: milestone.title,
      etiqueta: milestone.tag,
      descricao: milestone.desc,
      imagem: milestone.img,
      citacao: milestone.quote,
      legenda_imagem: milestone.imageCaption || '',
      ordem: order
    });
    if (error) throw error;
    setMilestones((current) => {
      const updated = [...current.filter((item) => item.id !== id), { ...milestone, id, order }];
      return updated.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    });
  };
  const deleteMilestone = async (id: string) => {
    if (!supabase) throw new Error('Supabase não está configurado.');
    if (!isSuperAdmin) throw new Error('Somente a superadmin pode excluir marcos históricos.');
    if (!id) throw new Error('Este marco ainda não possui um registro salvo para excluir.');
    const { error } = await supabase.from('marcos_historicos').delete().eq('id', id);
    if (error) throw error;
    setMilestones((current) => current.filter((milestone) => milestone.id !== id));
  };
  const findUnusedImages = async (): Promise<UnusedImageFile[]> => {
    if (!supabase) throw new Error('Supabase não está configurado.');
    if (!isSuperAdmin) throw new Error('Somente a superadmin pode acessar a biblioteca de imagens.');

    const [
      artifactRows,
      womanRows,
      milestoneRows,
      roomRows,
      directorRows,
      visibilityRows,
      settingsRows,
      videoRows
    ] = await Promise.all([
      readAllRows((from, to) => supabase.from('artefatos_acervo').select('id,dados').order('id').range(from, to)),
      readAllRows((from, to) => supabase.from('mulheres_ieepeanas').select('id,imagem').order('id').range(from, to)),
      readAllRows((from, to) => supabase.from('marcos_historicos').select('id,imagem').order('id').range(from, to)),
      readAllRows((from, to) => supabase.from('salas_virtuais').select('id,imagem,imagem_historica,pontos_interativos,elementos_historicos').order('id').range(from, to)),
      readAllRows((from, to) => supabase.from('diretores_historicos').select('id,imagem').order('id').range(from, to)),
      readAllRows((from, to) => supabase.from('projeto_visibilidade').select('id,url,imagem_url').order('id').range(from, to)),
      readAllRows((from, to) => supabase.from('configuracoes_site').select('chave,valor').eq('publico', true).order('chave').range(from, to)),
      readAllRows((from, to) => supabase.from('videos_acervo').select('id,caminho_arquivo').order('id').range(from, to))
    ]);
    const references = new Set<string>();
    const referenceValues: unknown[] = [
      ...artifactRows.map((row) => row.dados),
      ...womanRows.map((row) => row.imagem),
      ...milestoneRows.map((row) => row.imagem),
      ...roomRows,
      ...directorRows.map((row) => row.imagem),
      ...visibilityRows,
      ...settingsRows.map((row) => row.valor),
      ...videoRows.map((row) => row.caminho_arquivo),
      INITIAL_ARTIFACTS,
      HISTORICAL_DIRECTORS,
      HISTORICAL_WOMEN,
      TIMELINE_MILESTONES,
      VIRTUAL_ROOMS,
      CURRENT_DIRECTOR_DEFAULTS
    ];
    referenceValues.forEach((value) => collectImageReferences(value, references));

    const supabaseImageFiles = (await Promise.all(
      IMAGE_STORAGE_BUCKETS.map((bucket) => listImageFiles(supabase, bucket))
    )).flat();
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) throw sessionError;
    if (!session?.access_token) throw new Error('Entre como superadmin para verificar as imagens do Cloudflare R2.');
    const r2Response = await fetch('/api/media/images', {
      headers: { Authorization: `Bearer ${session.access_token}` }
    });
    const r2Result = await r2Response.json() as { images?: UnusedImageFile[]; error?: string };
    if (!r2Response.ok) throw new Error(r2Result.error || 'Não foi possível listar as imagens do Cloudflare R2.');
    if (!Array.isArray(r2Result.images)) throw new Error('O serviço do Cloudflare R2 retornou uma lista inválida.');
    const imageFiles = [...supabaseImageFiles, ...r2Result.images];
    return imageFiles
      .filter((file) => !references.has(`${file.bucket}/${file.path}`) && !references.has(file.path) && !references.has(file.publicUrl))
      .sort((a, b) => a.bucket.localeCompare(b.bucket) || a.path.localeCompare(b.path));
  };
  const deleteUnusedImage = async (bucket: UnusedImageStorage, path: string) => {
    if (!supabase) throw new Error('Supabase não está configurado.');
    if (!isSuperAdmin) throw new Error('Somente a superadmin pode excluir imagens.');

    const currentUnusedImages = await findUnusedImages();
    if (!currentUnusedImages.some((image) => image.bucket === bucket && image.path === path)) {
      throw new Error('A imagem não está mais sem uso ou não foi encontrada. Atualize a biblioteca antes de excluir.');
    }

    if (bucket === 'cloudflare-r2') {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (!session?.access_token) throw new Error('Entre novamente como superadmin para excluir imagens.');
      const response = await fetch('/api/media/images', {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ path })
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || 'Não foi possível excluir a imagem do Cloudflare R2.');
      return;
    }

    if (!IMAGE_STORAGE_BUCKETS.includes(bucket)) throw new Error('Bucket de imagens não permitido.');
    const { error } = await supabase.storage.from(bucket).remove([path]);
    if (error) throw error;
  };
  const saveVideo = async (video: Omit<VideoEntry, 'id' | 'created_at'>) => {
    if (!supabase) throw new Error('Supabase não está configurado.');
    const { error } = await supabase.from('videos_acervo').insert({
      titulo: video.title, descricao: video.description, caminho_arquivo: video.storage_path
    });
    if (error) throw error;
    await loadData();
  };
  const updateVideo = async (video: VideoEntry, fields: { title: string; description: string; replacement?: File; externalUrl?: string }) => {
    if (!supabase) throw new Error('Supabase não está configurado.');
    let nextPath = video.storage_path;

    if (fields.externalUrl) {
      if (!getEmbedUrl(fields.externalUrl).isEmbed) throw new Error('Informe um link válido do YouTube ou Vimeo.');
      nextPath = fields.externalUrl.trim();
    }

    if (fields.replacement) {
      if (!fields.replacement.type.startsWith('video/')) throw new Error('Selecione um arquivo de vídeo válido.');
      if (fields.replacement.size > 50 * 1024 * 1024) throw new Error('O vídeo ultrapassa o limite de 50 MB.');
      const extension = fields.replacement.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'mp4';
      nextPath = `videos/${crypto.randomUUID()}.${extension}`;
      const { error: uploadError } = await supabase.storage.from(VIDEO_BUCKET).upload(nextPath, fields.replacement, {
        cacheControl: '3600',
        contentType: fields.replacement.type,
        upsert: false
      });
      if (uploadError) throw uploadError;
    }

    const { error } = await supabase.from('videos_acervo').update({
      titulo: fields.title,
      descricao: fields.description,
      caminho_arquivo: nextPath
    }).eq('id', video.id);

    if (error) {
      if (fields.replacement) {
        const { error: cleanupError } = await supabase.storage.from(VIDEO_BUCKET).remove([nextPath]);
        if (cleanupError) console.error('Não foi possível remover o novo arquivo após falha ao atualizar o vídeo.', cleanupError);
      }
      throw error;
    }

    setVideos((current) => current.map((item) => item.id === video.id
      ? { ...item, title: fields.title, description: fields.description, storage_path: nextPath }
      : item));

    if (fields.replacement) {
      const storageMarker = `/storage/v1/object/public/${VIDEO_BUCKET}/`;
      let oldStoragePath: string | null = null;
      if (getEmbedUrl(video.storage_path).isEmbed) {
        oldStoragePath = null;
      } else if (video.storage_path.startsWith('http')) {
        const parsedUrl = new URL(video.storage_path);
        const markerIndex = parsedUrl.pathname.indexOf(storageMarker);
        if (markerIndex >= 0) oldStoragePath = decodeURIComponent(parsedUrl.pathname.slice(markerIndex + storageMarker.length));
      } else {
        oldStoragePath = video.storage_path;
      }
      if (oldStoragePath && oldStoragePath !== nextPath) {
        const { error: cleanupError } = await supabase.storage.from(VIDEO_BUCKET).remove([oldStoragePath]);
        if (cleanupError) throw new Error(`O vídeo foi atualizado, mas o arquivo antigo não pôde ser removido: ${cleanupError.message}`);
      }
    }
  };
  const deleteVideo = async (video: VideoEntry) => {
    if (!supabase) throw new Error('Supabase não está configurado.');
    const { error } = await supabase.from('videos_acervo').delete().eq('id', video.id);
    if (error) throw error;
    setVideos((current) => current.filter((item) => item.id !== video.id));
    if (!getEmbedUrl(video.storage_path).isEmbed) {
      const storagePath = video.storage_path.startsWith('http')
        ? decodeURIComponent(new URL(video.storage_path).pathname.split(`/storage/v1/object/public/${VIDEO_BUCKET}/`)[1] || '')
        : video.storage_path;
      if (storagePath) {
        const { error: storageError } = await supabase.storage.from(VIDEO_BUCKET).remove([storagePath]);
        if (storageError) throw new Error(`O registro foi removido, mas o arquivo não pôde ser excluído: ${storageError.message}`);
      }
    }
  };
  const saveUserAccess = async (user: UserAccess) => {
    if (!supabase) throw new Error('Supabase não está configurado.');
    const { error } = await supabase.from('acessos_administrativos').upsert({
      id: user.id, nome: user.name, email: user.email, funcao: user.role,
      permissoes: user.permissions, situacao: user.status, ultimo_acesso: user.lastAccess
    });
    if (error) throw error;
    setUserAccessList((current) => [user, ...current.filter((item) => item.id !== user.id)]);
  };
  const saveProjectVisibilityItem = async (item: ProjectVisibilityItem) => {
    if (!isSuperAdmin) throw new Error('Somente a superadmin pode publicar nesta seção.');
    if (!supabase) throw new Error('Supabase não está configurado.');
    const { error } = await supabase.from('projeto_visibilidade').upsert({
      id: item.id,
      titulo: item.title,
      legenda: item.caption,
      tipo_midia: item.mediaType,
      url: item.url,
      imagem_url: item.imageUrl,
      data_acontecimento: item.eventDate || null,
      ordem: item.order,
      ativo: item.active
    });
    if (error) throw error;
    setProjectVisibilityItems((current) => [item, ...current.filter((entry) => entry.id !== item.id)]);
  };
  const deleteProjectVisibilityItem = async (id: string) => {
    if (!isSuperAdmin) throw new Error('Somente a superadmin pode excluir esta publicação.');
    if (!supabase) throw new Error('Supabase não está configurado.');
    const { error } = await supabase.from('projeto_visibilidade').delete().eq('id', id);
    if (error) throw error;
    setProjectVisibilityItems((current) => current.filter((item) => item.id !== id));
  };
  const deleteUserAccess = async (id: string) => {
    if (!supabase) throw new Error('Supabase não está configurado.');
    const { error } = await supabase.from('acessos_administrativos').delete().eq('id', id);
    if (error) throw error;
    setUserAccessList((current) => current.filter((item) => item.id !== id));
  };
  const seedInitialContent = async () => {
    if (!supabase) throw new Error('Supabase não está configurado.');
    const { data: existingMilestones, error: existingMilestonesError } = await supabase
      .from('marcos_historicos')
      .select('ano,titulo');
    if (existingMilestonesError) throw existingMilestonesError;
    const { data: existingDirectors, error: existingDirectorsError } = await supabase
      .from('diretores_historicos')
      .select('imagem');
    if (existingDirectorsError) throw existingDirectorsError;
    const normalizeMilestoneKey = (value: string) => value.trim().toLocaleLowerCase('pt-BR');
    const existingMilestoneKeys = new Set((existingMilestones || []).map((item) =>
      `${normalizeMilestoneKey(item.ano)}::${normalizeMilestoneKey(item.titulo)}`
    ));
    const existingDirectorKeys = new Set((existingDirectors || []).map((item) =>
      (item.imagem || '').trim()
    ));
    const seedArtifacts = INITIAL_ARTIFACTS;
    const seedWomen = HISTORICAL_WOMEN.filter((item) => item.image);
    const seedMilestones = TIMELINE_MILESTONES
      .map((item, index) => ({ ...item, order: index }))
      .filter((item) => item.img);
    const seedRooms = VIRTUAL_ROOMS.filter((item) => item.image);
    const seedDirectors = HISTORICAL_DIRECTORS.filter((item) => item.image);
    const directorSeedRows = seedDirectors
      .map((item, index) => ({
        id: `diretor-inicial-${index + 1}`,
        nome: item.name,
        periodo: '',
        biografia: item.bio,
        imagem: item.image
      }))
      .filter((item) => {
        const key = item.imagem.trim();
        if (existingDirectorKeys.has(key)) return false;
        existingDirectorKeys.add(key);
        return true;
      });
    const milestoneSeedRows = seedMilestones
      .map((item, index) => ({
        id: `marco-${item.year}-${index}`,
        ano: item.year,
        titulo: item.title,
        etiqueta: item.tag,
        descricao: item.desc,
        imagem: item.img,
        citacao: item.quote,
        ordem: item.order ?? index
      }))
      .filter((item) => {
        const key = `${normalizeMilestoneKey(item.ano)}::${normalizeMilestoneKey(item.titulo)}`;
        if (existingMilestoneKeys.has(key)) return false;
        existingMilestoneKeys.add(key);
        return true;
      });
    const outputs = await Promise.all([
      supabase.from('artefatos_acervo').upsert(seedArtifacts.map((item) => ({ id: item.id, dados: item })), { onConflict: 'id', ignoreDuplicates: true }),
      supabase.from('mulheres_ieepeanas').upsert(seedWomen.map((item) => ({
        id: item.id, nome: item.name, atuacao: item.role, periodo: item.period,
        biografia: item.fact ? `${item.bio}\n\nDestaque: ${item.fact}` : item.bio,
        imagem: item.image
      })), { onConflict: 'id', ignoreDuplicates: true }),
      supabase.from('marcos_historicos').upsert(milestoneSeedRows, { onConflict: 'id', ignoreDuplicates: true }),
      supabase.from('salas_virtuais').upsert(seedRooms.map((item) => ({
        id: item.id, nome: item.name, categoria: item.category, imagem: item.image,
        descricao: item.description, pontos_interativos: item.hotspots,
        imagem_historica: item.historicalImage || null, ano_historico: item.historicalYear || null,
        detalhes_historicos: item.historicalDetails || null, prompt_ia: item.iaPromptUsed || null,
        elementos_historicos: item.historicalElements || []
      })), { onConflict: 'id', ignoreDuplicates: true }),
      supabase.from('diretores_historicos').upsert(directorSeedRows, { onConflict: 'id', ignoreDuplicates: true }),
      supabase.from('configuracoes_site').upsert([
        { chave: 'diretor.atual.nome', valor: CURRENT_DIRECTOR_DEFAULTS.name, publico: true },
        { chave: 'diretor.atual.cargo', valor: CURRENT_DIRECTOR_DEFAULTS.role, publico: true },
        { chave: 'diretor.atual.titulo', valor: CURRENT_DIRECTOR_DEFAULTS.title, publico: true },
        { chave: 'diretor.atual.biografia', valor: CURRENT_DIRECTOR_DEFAULTS.bio, publico: true }
      ], { onConflict: 'chave', ignoreDuplicates: true })
    ]);
    const errors = outputs.flatMap((result) => result.error ? [result.error.message] : []);
    if (errors.length) throw new Error(errors.join(' | '));
    await loadData();
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) setDataError(`Não foi possível encerrar a sessão: ${error.message}`);
  };

  const publicSections: Array<{ view: ViewName; label: string }> = [
    { view: 'inicio', label: 'Início Editorial' },
    { view: 'acervo', label: 'Acervo Digital' },
    { view: 'videos', label: 'Vídeos' },
    { view: 'historia', label: 'Linha do Tempo' },
    { view: 'mulheres', label: 'Mulheres Iepeanas' },
    { view: 'visita', label: 'Visita Virtual' },
    { view: 'projeto', label: 'Sobre o Projeto' }
  ];
  const currentSectionIndex = publicSections.findIndex((section) => section.view === view);
  const previousSection = currentSectionIndex > 0 ? publicSections[currentSectionIndex - 1] : null;
  const nextSection = currentSectionIndex >= 0 && currentSectionIndex < publicSections.length - 1
    ? publicSections[currentSectionIndex + 1]
    : null;

  const navigateToSection = (target: ViewName) => {
    setView(target);
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  };

  const mobileSectionNavigation = (
    <nav
      aria-label="Navegação entre seções do museu"
      className="md:hidden grid grid-cols-[1fr_1fr] gap-3 rounded-xl border border-secondary/15 bg-surface-container-low p-3"
    >
      {previousSection ? (
        <button
          type="button"
          onClick={() => navigateToSection(previousSection.view)}
          className="flex min-h-14 items-center justify-start gap-2 rounded-lg border border-secondary/25 bg-background px-3 text-left text-sm font-semibold text-primary"
        >
          <ChevronLeft size={18} className="shrink-0" />
          <span>
            <span className="block text-[10px] uppercase tracking-wider text-on-surface-variant">Voltar</span>
            {previousSection.label}
          </span>
        </button>
      ) : <span />}
      {nextSection ? (
        <button
          type="button"
          onClick={() => navigateToSection(nextSection.view)}
          className="flex min-h-14 items-center justify-end gap-2 rounded-lg bg-primary px-3 text-right text-sm font-semibold text-white"
        >
          <span>
            <span className="block text-[10px] uppercase tracking-wider text-white/70">Próxima seção</span>
            {nextSection.label}
          </span>
          <ChevronRight size={18} className="shrink-0" />
        </button>
      ) : <span />}
    </nav>
  );

  if (isPasswordSetupPage) {
    return <PasswordSetupView onComplete={() => {
      window.history.replaceState(null, '', '/');
      setView('painel');
    }} />;
  }

  return (
    <div className="min-h-screen bg-background text-[#1b1c19] flex font-sans leading-normal overflow-x-hidden">
      <Sidebar currentView={view} onViewChange={setView} isSidebarOpen={sidebarOpen} setIsSidebarOpen={setSidebarOpen} logoImage={systemImages['sidebar.logo']} siteTexts={siteTexts} />
      <div className="min-w-0 flex-1 md:pl-72">
        <main className="mx-auto w-full max-w-7xl flex-1 space-y-12 p-4 sm:p-8 lg:p-12">
          {view !== 'painel' && mobileSectionNavigation}
          {dataError && <p role="alert" className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">{dataError}</p>}
          {realtimeError && <p role="status" className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">As alterações salvas podem demorar para aparecer neste navegador. {realtimeError} Execute o script `supabase/realtime.sql` no Supabase.</p>}
          {view === 'inicio' && <div className="space-y-12"><InicioView onNavigateToAcervo={() => setView('acervo')} onNavigateToVisita={() => setView('visita')} directors={directors} systemImages={systemImages} siteTexts={siteTexts} directorTitle={systemImages['diretor.atual.titulo'] || CURRENT_DIRECTOR_DEFAULTS.title} directorBio={systemImages['diretor.atual.biografia'] || CURRENT_DIRECTOR_DEFAULTS.bio} /><MuralDepoimentos testimonials={testimonials} onSubmitDepoimento={submitTestimonial} siteTexts={siteTexts} /></div>}
          {view === 'acervo' && <AcervoView artifacts={artifacts} siteTexts={siteTexts} onAddArtifact={canAddArtifacts ? addArtifact : undefined} onUpdateArtifact={canEditCollection ? updateArtifact : undefined} onDeleteArtifact={canEditCollection ? deleteArtifact : undefined} />}
          {view === 'historia' && <HistoriaView milestones={milestones} systemImages={systemImages} siteTexts={siteTexts} />}
          {view === 'mulheres' && <MulheresView women={women} bannerImage={systemImages['mulheres.banner']} siteTexts={siteTexts} />}
          {view === 'videos' && <VideosView videos={videos} getVideoUrl={(path) => getEmbedUrl(path).isEmbed ? path : supabase?.storage.from(VIDEO_BUCKET).getPublicUrl(path).data.publicUrl || path} canManage={canEditCollection} onDelete={canEditCollection ? deleteVideo : undefined} siteTexts={siteTexts} />}
          {view === 'visita' && <VisitaView rooms={rooms} systemImages={systemImages} siteTexts={siteTexts} />}
          {view === 'projeto' && (
            <ProjetoView
              systemImages={systemImages}
              siteTexts={siteTexts}
              visibilityItems={projectVisibilityItems.filter((item) => item.active)}
            />
          )}
          {view === 'painel' && (
            <section className="space-y-5">
              {authLoading || accessLoading ? <p className="text-sm text-on-surface-variant">Verificando sessão…</p> : !isAdmin && session ? <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">Esta conta não possui acesso administrativo ativo. Solicite à superadmin que confira seu papel e permissões.</p> : !isAdmin ? <AdminLogin /> : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-secondary/15 bg-surface-container-low p-4 text-left">
                    <div className="flex items-center gap-2 text-sm text-primary"><ShieldCheck size={18} />Sessão administrativa · {session?.user.email}{isSuperAdmin && <span className="rounded-full bg-secondary/15 px-2 py-1 text-[10px] font-bold">SUPERADMIN</span>}</div>
                    <button type="button" onClick={() => void handleSignOut()} className="rounded-lg border border-secondary/25 px-3 py-2 text-xs font-semibold">Sair</button>
                  </div>
                  <AdminManager women={women} images={systemImages} videos={videos} rooms={rooms} directors={directors} milestones={milestones} testimonials={testimonials} testimonialsLoaded={testimonialsLoaded} projectVisibilityItems={projectVisibilityItems} userAccessList={userAccessList} siteTexts={siteTexts} isSuperAdmin={isSuperAdmin} canEditContent={canEditCollection} canAddArtifacts={canAddArtifacts} onSaveWoman={saveWoman} onDeleteWoman={deleteWoman} onSaveImage={saveImage} onSaveDirectorProfile={saveDirectorProfile} onSaveHistoricalDirector={saveHistoricalDirector} onDeleteHistoricalDirector={deleteHistoricalDirector} onSaveMilestone={saveMilestone} onDeleteMilestone={deleteMilestone} onUpdateTestimonialStatus={updateTestimonialStatus} onDeleteTestimonial={deleteTestimonial} onFindUnusedImages={findUnusedImages} onDeleteUnusedImage={deleteUnusedImage} onSaveTimelinePresentation={saveTimelinePresentation} onSaveSiteTexts={saveSiteTexts} onReload={loadData} onSaveVideo={saveVideo} onUpdateVideo={updateVideo} onDeleteVideo={deleteVideo} onSaveProjectVisibilityItem={saveProjectVisibilityItem} onDeleteProjectVisibilityItem={deleteProjectVisibilityItem} onSaveUser={saveUserAccess} onDeleteUser={deleteUserAccess} onSeedInitialContent={seedInitialContent} />
                </>
              )}
            </section>
          )}
          {view !== 'painel' && mobileSectionNavigation}
        </main>
        <footer className="mt-12 border-t border-secondary/15 bg-surface-container py-8">
          <div className="mx-auto grid max-w-7xl gap-6 px-6 text-xs text-on-surface-variant md:grid-cols-3">
            <div><b className="mb-2 flex items-center gap-2 uppercase tracking-widest text-[#775a19]"><ShieldCheck size={14} /> {siteTexts['footer.monument.title'] ?? 'Patrimônio tombado'}</b><p>{siteTexts['footer.monument.body'] ?? 'O prédio central do Instituto de Educação do Estado do Pará preserva a história da educação no estado.'}</p></div>
            <div><b className="mb-2 block uppercase tracking-widest text-[#775a19]">{siteTexts['footer.education.title'] ?? 'Compromisso pedagógico'}</b><p>{siteTexts['footer.education.body'] ?? 'Tradição, memória e inovação na formação de gerações de educadores.'}</p></div>
            <div><b className="mb-2 flex items-center gap-2 uppercase tracking-widest text-[#775a19]"><Award size={14} /> {siteTexts['footer.preservation.title'] ?? 'Preservação digital'}</b><p>{siteTexts['footer.preservation.body'] ?? 'Um museu virtual dedicado ao patrimônio do IEEP.'}</p></div>
          </div>
          <p className="mt-6 border-t border-secondary/10 pt-5 text-center text-[10px] text-outline">© {new Date().getFullYear()} {siteTexts['footer.copyright'] ?? 'Instituto de Educação do Estado do Pará — IEEP'}</p>
        </footer>
        {/* ChatbotWidget desativado temporariamente. */}
      </div>
    </div>
  );
}
