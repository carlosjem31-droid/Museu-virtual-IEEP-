import { useEffect, useState, type FormEvent } from 'react';
import { CURRENT_DIRECTOR_DEFAULTS, HistoricalWoman, TIMELINE_PRESENTATION_DEFAULTS } from '../data';
import { HistoricalDirector, Milestone, ProjectVisibilityItem, SiteImageSettings, Testimonial, UnusedImageFile, UnusedImageStorage, UserAccess, VideoEntry, VirtualRoom } from '../types';
import { VIDEO_BUCKET, turso } from '../database';
import { uploadImage } from '../storage';
import { Pencil, Trash2, X } from 'lucide-react';
import { SITE_TEXT_DEFAULTS, SITE_TEXT_FIELDS } from '../siteContent';
import { getEmbedUrl } from '../utils';

const IMAGE_SLOTS = [
  ['inicio.slide.1', 'Início — imagem 1'],
  ['inicio.slide.2', 'Início — imagem 2'],
  ['inicio.slide.3', 'Início — imagem 3'],
  ['mulheres.banner', 'Mulheres Iepeanas — banner'],
  ['projeto.equipe', 'Projeto — foto da equipe'],
  ['visita.apresentacao', 'Visita — capa'],
  ['sidebar.logo', 'Menu — brasão/logo']
] as const;

type AdminSection = 'menu' | 'diretor-atual' | 'diretores' | 'linha-do-tempo' | 'mulheres' | 'imagens' | 'videos' | 'visibilidade-projeto' | 'biblioteca-imagens' | 'depoimentos' | 'acessos' | 'textos-site' | 'importar';

interface AdminManagerProps {
  women: HistoricalWoman[];
  images: SiteImageSettings;
  videos: VideoEntry[];
  rooms: VirtualRoom[];
  directors: HistoricalDirector[];
  milestones: Milestone[];
  testimonials: Testimonial[];
  testimonialsLoaded: boolean;
  projectVisibilityItems: ProjectVisibilityItem[];
  userAccessList: UserAccess[];
  siteTexts: SiteImageSettings;
  isSuperAdmin: boolean;
  canEditContent: boolean;
  canAddArtifacts: boolean;
  onSaveWoman: (woman: HistoricalWoman) => Promise<void>;
  onDeleteWoman: (id: string) => Promise<void>;
  onSaveImage: (key: string, url: string) => Promise<void>;
  onSaveDirectorProfile: (profile: { name: string; role: string; title: string; bio: string; image: string }) => Promise<void>;
  onSaveHistoricalDirector: (director: HistoricalDirector) => Promise<void>;
  onDeleteHistoricalDirector: (id: string) => Promise<void>;
  onSaveMilestone: (milestone: Milestone) => Promise<void>;
  onDeleteMilestone: (id: string) => Promise<void>;
  onUpdateTestimonialStatus: (id: string, status: 'approved' | 'rejected') => Promise<void>;
  onDeleteTestimonial: (id: string) => Promise<void>;
  onFindUnusedImages: () => Promise<UnusedImageFile[]>;
  onDeleteUnusedImage: (bucket: UnusedImageStorage, path: string) => Promise<void>;
  onSaveTimelinePresentation: (title: string, subtitle: string) => Promise<void>;
  onSaveSiteTexts: (values: SiteImageSettings) => Promise<void>;
  onReload: () => Promise<void>;
  onSaveVideo: (video: Omit<VideoEntry, 'id' | 'created_at'>) => Promise<void>;
  onUpdateVideo: (video: VideoEntry, fields: { title: string; description: string; replacement?: File; externalUrl?: string }) => Promise<void>;
  onDeleteVideo: (video: VideoEntry) => Promise<void>;
  onSaveProjectVisibilityItem: (item: ProjectVisibilityItem) => Promise<void>;
  onDeleteProjectVisibilityItem: (id: string) => Promise<void>;
  onSaveUser: (user: UserAccess) => Promise<void>;
  onDeleteUser: (id: string) => Promise<void>;
  onSeedInitialContent: () => Promise<void>;
}

function formatCreatedAt(value?: string) {
  if (!value) return 'Não informado';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString('pt-BR');
}

export default function AdminManager(props: AdminManagerProps) {
  const [activeSection, setActiveSection] = useState<AdminSection>('menu');
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [period, setPeriod] = useState('');
  const [bio, setBio] = useState('');
  const [portrait, setPortrait] = useState('');
  const [editingWomanId, setEditingWomanId] = useState<string | null>(null);
  const [videoTitle, setVideoTitle] = useState('');
  const [videoDescription, setVideoDescription] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [editingVideo, setEditingVideo] = useState<VideoEntry | null>(null);
  const [replacementVideo, setReplacementVideo] = useState<File | null>(null);
  const [directorProfile, setDirectorProfile] = useState({
    name: CURRENT_DIRECTOR_DEFAULTS.name,
    role: CURRENT_DIRECTOR_DEFAULTS.role,
    title: CURRENT_DIRECTOR_DEFAULTS.title,
    bio: CURRENT_DIRECTOR_DEFAULTS.bio,
    image: CURRENT_DIRECTOR_DEFAULTS.image
  });
  const [historicalDirectorDraft, setHistoricalDirectorDraft] = useState<HistoricalDirector | null>(null);
  const [milestoneDraft, setMilestoneDraft] = useState<Milestone | null>(null);
  const [unusedImages, setUnusedImages] = useState<UnusedImageFile[] | null>(null);
  const [timelineTitle, setTimelineTitle] = useState(TIMELINE_PRESENTATION_DEFAULTS.title);
  const [timelineSubtitle, setTimelineSubtitle] = useState(TIMELINE_PRESENTATION_DEFAULTS.subtitle);
  const [siteTextDraft, setSiteTextDraft] = useState<SiteImageSettings>(() => Object.fromEntries(
    SITE_TEXT_FIELDS.map(({ key, defaultValue }) => [key, props.siteTexts[key] ?? defaultValue])
  ));
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userRole, setUserRole] = useState<UserAccess['role']>('Assistente de Acervo');
  const [userPermissions, setUserPermissions] = useState<string[]>(['Adicionar Artefatos']);
  const [imageKey, setImageKey] = useState<string>(IMAGE_SLOTS[0][0]);
  const [visibilityDraft, setVisibilityDraft] = useState<ProjectVisibilityItem>({
    id: '',
    title: '',
    caption: '',
    mediaType: 'foto',
    url: '',
    imageUrl: '',
    eventDate: '',
    order: props.projectVisibilityItems.length,
    active: true
  });
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setDirectorProfile({
      name: props.images['diretor.atual.nome'] || CURRENT_DIRECTOR_DEFAULTS.name,
      role: props.images['diretor.atual.cargo'] || CURRENT_DIRECTOR_DEFAULTS.role,
      title: props.images['diretor.atual.titulo'] || CURRENT_DIRECTOR_DEFAULTS.title,
      bio: props.images['diretor.atual.biografia'] || CURRENT_DIRECTOR_DEFAULTS.bio,
      image: props.images['diretor.atual.imagem'] || CURRENT_DIRECTOR_DEFAULTS.image
    });
  }, [props.images]);

  useEffect(() => {
    setTimelineTitle(props.images['historia.titulo'] || TIMELINE_PRESENTATION_DEFAULTS.title);
    setTimelineSubtitle(props.images['historia.subtitulo'] || TIMELINE_PRESENTATION_DEFAULTS.subtitle);
  }, [props.images['historia.titulo'], props.images['historia.subtitulo']]);

  useEffect(() => {
    setSiteTextDraft(Object.fromEntries(
      SITE_TEXT_FIELDS.map(({ key, defaultValue }) => [key, props.siteTexts[key] ?? defaultValue])
    ));
  }, [props.siteTexts]);

  const run = async (action: () => Promise<void>, successMessage: string) => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await action();
      setMessage(successMessage);
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : 'A operação não foi concluída.');
    } finally {
      setBusy(false);
    }
  };

  const handleWomanPhoto = async (file?: File) => {
    if (!file) return;
    await run(async () => setPortrait(await uploadImage(file, 'mulheres-ieepeanas')), 'Foto enviada.');
  };

  const handleGlobalImage = async (file?: File) => {
    if (!file) return;
    await run(async () => {
      if (imageKey.startsWith('visita.') && !imageKey.endsWith('.historica') && imageKey !== 'visita.apresentacao') {
        const bitmap = await createImageBitmap(file);
        const ratio = bitmap.width / bitmap.height;
        bitmap.close();
        if (ratio < 1.95 || ratio > 2.05) {
          throw new Error('Para uma sala 360°, selecione um panorama equiretangular com proporção 2:1.');
        }
      }
      const url = await uploadImage(file, 'imagens-site');
      await props.onSaveImage(imageKey, url);
    }, 'Imagem do site atualizada.');
  };

  const uploadToDraft = async (file: File | undefined, folder: string, onUploaded: (url: string) => void, successMessage: string) => {
    if (!file) return;
    await run(async () => onUploaded(await uploadImage(file, folder)), successMessage);
  };

  const handleVideoUpload = async (file?: File) => {
    if (!file || !turso) return;
    await run(async () => {
      if (!file.type.startsWith('video/')) throw new Error('Selecione um arquivo de vídeo.');
      if (file.size > 50 * 1024 * 1024) throw new Error('O vídeo ultrapassa o limite de 50 MB.');
      const extension = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'mp4';
      const path = `videos/${crypto.randomUUID()}.${extension}`;
      const { data: uploaded, error: uploadError } = await turso.storage.from(VIDEO_BUCKET).upload(path, file, {
        cacheControl: '3600',
        contentType: file.type,
        upsert: false
      });
      if (uploadError) throw uploadError;
      if (!uploaded?.path) throw new Error('O armazenamento não retornou o endereço do vídeo.');
      try {
        await props.onSaveVideo({ title: videoTitle.trim() || file.name, description: videoDescription.trim(), storage_path: uploaded.path });
        setVideoTitle('');
        setVideoDescription('');
        setVideoUrl('');
      } catch (saveError) {
        const { error: cleanupError } = await turso.storage.from(VIDEO_BUCKET).remove([uploaded.path]);
        if (cleanupError) console.error('Não foi possível remover o vídeo enviado após falha ao salvar os metadados.', cleanupError);
        throw saveError;
      }
    }, 'Vídeo publicado.');
  };

  const handleVideoLinkSave = () => {
    void run(async () => {
      const cleanUrl = videoUrl.trim();
      if (!getEmbedUrl(cleanUrl).isEmbed) throw new Error('Informe um link válido do YouTube ou Vimeo.');
      if (!videoTitle.trim()) throw new Error('Informe o título do vídeo.');
      await props.onSaveVideo({
        title: videoTitle.trim(),
        description: videoDescription.trim(),
        storage_path: cleanUrl
      });
      setVideoTitle('');
      setVideoDescription('');
      setVideoUrl('');
    }, 'Link do vídeo publicado.');
  };

  const handleProjectVisibilityVideoUpload = async (file?: File) => {
    if (!file || !turso) return;
    await run(async () => {
      if (!file.type.startsWith('video/')) throw new Error('Selecione um arquivo de vídeo.');
      if (file.size > 50 * 1024 * 1024) throw new Error('O vídeo ultrapassa o limite de 50 MB.');
      const extension = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'mp4';
      const path = `visibilidade-projeto/${crypto.randomUUID()}.${extension}`;
      const { data: uploaded, error: uploadError } = await turso.storage.from(VIDEO_BUCKET).upload(path, file, {
        cacheControl: '3600',
        contentType: file.type,
        upsert: false
      });
      if (uploadError) throw uploadError;
      if (!uploaded?.path) throw new Error('O armazenamento não retornou o endereço do vídeo.');
      setVisibilityDraft((current) => ({
        ...current,
        mediaType: 'video',
        url: uploaded.path
      }));
    }, 'Vídeo enviado para o mural.');
  };

  const submitWoman = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void run(async () => {
      await props.onSaveWoman({
        id: editingWomanId || `mulher-${crypto.randomUUID()}`,
        name: name.trim(),
        role: role.trim(),
        period: period.trim(),
        bio: bio.trim(),
        image: portrait,
        era: period.trim() || 'Século XX'
      });
      setName('');
      setRole('');
      setPeriod('');
      setBio('');
      setPortrait('');
      setEditingWomanId(null);
    }, editingWomanId ? 'Dados da mulher atualizados.' : 'Mulher Iepeana cadastrada.');
  };

  const beginWomanEdit = (woman: HistoricalWoman) => {
    setEditingWomanId(woman.id);
    setName(woman.name);
    setRole(woman.role);
    setPeriod(woman.period);
    setBio(woman.bio);
    setPortrait(woman.image);
  };

  const cancelWomanEdit = () => {
    setEditingWomanId(null);
    setName('');
    setRole('');
    setPeriod('');
    setBio('');
    setPortrait('');
  };

  const submitVideoUpdate = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingVideo) return;
    void run(async () => {
      await props.onUpdateVideo(editingVideo, {
        title: videoTitle.trim(),
        description: videoDescription.trim(),
        replacement: replacementVideo || undefined,
        externalUrl: replacementVideo ? undefined : videoUrl.trim() || undefined
      });
      setEditingVideo(null);
      setVideoTitle('');
      setVideoDescription('');
      setVideoUrl('');
      setReplacementVideo(null);
    }, 'Vídeo atualizado.');
  };

  const beginVideoEdit = (video: VideoEntry) => {
    setEditingVideo(video);
    setVideoTitle(video.title);
    setVideoDescription(video.description);
    setVideoUrl(getEmbedUrl(video.storage_path).isEmbed ? video.storage_path : '');
    setReplacementVideo(null);
  };

  const submitProjectVisibilityItem = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void run(async () => {
      await props.onSaveProjectVisibilityItem({
        ...visibilityDraft,
        id: visibilityDraft.id || `projeto-${crypto.randomUUID()}`,
        title: visibilityDraft.title.trim(),
        caption: visibilityDraft.caption.trim(),
        url: visibilityDraft.url.trim(),
        imageUrl: visibilityDraft.imageUrl.trim()
      });
      setVisibilityDraft({
        id: '',
        title: '',
        caption: '',
        mediaType: 'foto',
        url: '',
        imageUrl: '',
        eventDate: '',
        order: props.projectVisibilityItems.length,
        active: true
      });
    }, visibilityDraft.id ? 'Publicação atualizada.' : 'Publicação adicionada ao mural.');
  };

  const beginProjectVisibilityEdit = (item: ProjectVisibilityItem) => {
    setVisibilityDraft({ ...item });
  };

  const cancelProjectVisibilityEdit = () => {
    setVisibilityDraft({
      id: '',
      title: '',
      caption: '',
      mediaType: 'foto',
      url: '',
      imageUrl: '',
      eventDate: '',
      order: props.projectVisibilityItems.length,
      active: true
    });
  };

  const beginHistoricalDirectorEdit = (director: HistoricalDirector, index: number) => {
    setHistoricalDirectorDraft({ ...director, id: director.id || `diretor-inicial-${index + 1}` });
  };

  const submitHistoricalDirector = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!historicalDirectorDraft) return;
    void run(async () => {
      await props.onSaveHistoricalDirector(historicalDirectorDraft);
      setHistoricalDirectorDraft(null);
    }, historicalDirectorDraft.id ? 'Diretor histórico atualizado.' : 'Diretor histórico cadastrado.');
  };

  const beginMilestoneEdit = (milestone: Milestone, index: number) => {
    setMilestoneDraft({
      ...milestone,
      id: milestone.id || `marco-${milestone.year}-${index}`,
      order: milestone.order ?? index
    });
  };

  const submitMilestone = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!milestoneDraft) return;
    void run(async () => {
      await props.onSaveMilestone({
        ...milestoneDraft,
        year: milestoneDraft.year.trim(),
        title: milestoneDraft.title.trim(),
        tag: milestoneDraft.tag.trim(),
        desc: milestoneDraft.desc.trim(),
        quote: milestoneDraft.quote.trim(),
        imageCaption: milestoneDraft.imageCaption?.trim() || ''
      });
      setMilestoneDraft(null);
    }, 'Marco da linha do tempo salvo.');
  };

  const submitDirectorProfile = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void run(() => props.onSaveDirectorProfile(directorProfile), 'Informações e foto do diretor atualizadas.');
  };

  const submitUser = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void run(async () => {
      await props.onSaveUser({
        id: `acesso-${crypto.randomUUID()}`,
        name: userName.trim(),
        email: userEmail.trim().toLowerCase(),
        role: userRole,
        permissions: userPermissions,
        status: 'Ativo',
        lastAccess: ''
      });
      setUserName('');
      setUserEmail('');
    }, 'Permissões do colaborador salvas.');
  };

  return (
    <div className="space-y-8 text-left">
      <header>
        <h1 className="font-serif text-3xl font-bold text-primary">Gestão do Museu</h1>
        <p className="mt-2 text-sm text-on-surface-variant">Atualize o conteúdo e as imagens exibidas no site.</p>
      </header>
      {(error || message) && <p role={error ? 'alert' : 'status'} className={`rounded-lg p-3 text-sm ${error ? 'bg-red-50 text-red-800' : 'bg-green-50 text-green-800'}`}>{error || message}</p>}

      {activeSection === 'menu' ? (
        <nav aria-label="Opções de administração" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {[
            { id: 'diretor-atual' as const, label: 'Diretor atual', description: 'Nome, cargo, biografia e foto', visible: props.isSuperAdmin },
            { id: 'textos-site' as const, label: 'Textos do site', description: 'Editar os textos fixos organizados por página', visible: props.isSuperAdmin },
            { id: 'diretores' as const, label: 'Diretores históricos', description: 'Editar a galeria de gestores', visible: props.canEditContent },
            { id: 'linha-do-tempo' as const, label: 'Linha do tempo', description: 'Editar textos, fotos e destaques', visible: props.isSuperAdmin },
            { id: 'mulheres' as const, label: 'Mulheres Iepeanas', description: 'Cadastrar e editar biografias', visible: props.canEditContent },
            { id: 'imagens' as const, label: 'Carrossel e imagens', description: 'Slides iniciais e visita virtual', visible: props.isSuperAdmin },
            { id: 'biblioteca-imagens' as const, label: 'Biblioteca de imagens não utilizadas', description: 'Revisar arquivos de imagem sem referência no site', visible: props.isSuperAdmin },
            { id: 'depoimentos' as const, label: 'Moderação de depoimentos', description: 'Aprovar, recusar ou excluir relatos', visible: props.isSuperAdmin },
            { id: 'videos' as const, label: 'Vídeos', description: 'Publicar, editar ou substituir', visible: props.canAddArtifacts || props.canEditContent },
            { id: 'visibilidade-projeto' as const, label: 'Visibilidade do projeto', description: 'Fotos, vídeos e links em destaque', visible: props.isSuperAdmin },
            { id: 'acessos' as const, label: 'Acessos', description: 'Colaboradores e permissões', visible: props.isSuperAdmin },
            // { id: 'importar' as const, label: 'Importação inicial', description: 'Importar conteúdo ainda ausente', visible: props.isSuperAdmin }
          ].filter((item) => item.visible).map((item) => (
            <button key={item.id} type="button" onClick={() => setActiveSection(item.id)} className="rounded-xl border border-secondary/20 bg-surface-container-low p-3 text-left transition hover:border-secondary/50 hover:bg-surface-container sm:p-4">
              <span className="block font-serif text-sm font-bold text-primary">{item.label}</span>
              <span className="mt-1 block text-[11px] leading-snug text-on-surface-variant">{item.description}</span>
            </button>
          ))}
        </nav>
      ) : (
        <div className="space-y-5">
          <button type="button" onClick={() => setActiveSection('menu')} className="rounded-lg border border-secondary/25 px-3 py-2 text-xs font-semibold text-primary hover:bg-surface-container">
            ← Voltar às opções
          </button>

      {activeSection === 'biblioteca-imagens' && props.isSuperAdmin && <section className="rounded-2xl border border-secondary/15 bg-surface-container-low p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl font-bold text-primary">Biblioteca de imagens não utilizadas</h2>
            <p className="mt-1 max-w-3xl text-sm text-on-surface-variant">Lista imagens do Cloudflare R2 que não aparecem referenciadas nos dados do projeto. Confira cada prévia antes de excluir: arquivos usados fora dessas referências podem ser classificados como sem uso.</p>
            <p className="mt-2 text-xs text-red-700">A exclusão remove permanentemente o arquivo do armazenamento indicado.</p>
          </div>
          <button type="button" disabled={busy} onClick={() => void run(async () => setUnusedImages(await props.onFindUnusedImages()), 'Verificação concluída.')} className="rounded-lg border border-secondary/30 px-3 py-2 text-xs font-semibold disabled:opacity-50">
            {unusedImages === null ? 'Verificar imagens' : 'Atualizar lista'}
          </button>
        </div>
        {unusedImages === null ? (
          <p className="mt-5 rounded-lg border border-secondary/10 bg-background p-4 text-sm text-on-surface-variant">Verifique os armazenamentos para localizar imagens sem referências detectáveis.</p>
        ) : unusedImages.length === 0 ? (
          <p className="mt-5 rounded-lg border border-secondary/10 bg-background p-4 text-sm text-on-surface-variant">Nenhuma imagem sem uso foi encontrada.</p>
        ) : (
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {unusedImages.map((image) => <li key={`${image.bucket}/${image.path}`} className="overflow-hidden rounded-xl border border-secondary/15 bg-background">
              <img src={image.publicUrl} alt={`Prévia de ${image.path}`} loading="lazy" className="h-44 w-full bg-secondary/10 object-contain" />
              <div className="space-y-2 p-3">
                <p className="break-all text-xs font-semibold text-primary">{image.path}</p>
                <p className="text-[11px] text-on-surface-variant">{image.bucket} · {image.size.toLocaleString('pt-BR')} bytes</p>
                <button type="button" disabled={busy} onClick={() => {
                  if (window.confirm(`Excluir permanentemente "${image.path}" de ${image.bucket}? Esta ação não pode ser desfeita.`)) {
                    void run(async () => {
                      await props.onDeleteUnusedImage(image.bucket, image.path);
                      setUnusedImages((current) => current?.filter((item) => item.bucket !== image.bucket || item.path !== image.path) ?? null);
                    }, 'Imagem excluída permanentemente do armazenamento.');
                  }
                }} className="inline-flex items-center gap-1 text-red-700 hover:underline disabled:opacity-50"><Trash2 size={13} />Excluir permanentemente</button>
              </div>
            </li>)}
          </ul>
        )}
      </section>}

      {activeSection === 'depoimentos' && props.isSuperAdmin && <section className="rounded-2xl border border-secondary/15 bg-surface-container-low p-5 sm:p-7">
        <h2 className="font-serif text-xl font-bold text-primary">Moderação de depoimentos</h2>
        <p className="mb-5 mt-1 text-sm text-on-surface-variant">Confira todas as informações enviadas antes de aprovar ou recusar um relato.</p>
        {!props.testimonialsLoaded ? (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            Não foi possível confirmar os depoimentos carregados do banco. Atualize os dados antes de moderar.
            <button type="button" disabled={busy} onClick={() => void run(props.onReload, 'Dados atualizados.')} className="ml-2 font-semibold underline disabled:opacity-50">Tentar novamente</button>
          </div>
        ) : props.testimonials.length === 0 ? (
          <p className="rounded-lg border border-secondary/10 bg-background p-4 text-sm text-on-surface-variant">Nenhum depoimento encontrado.</p>
        ) : (
          <ul className="space-y-4">
            {props.testimonials.map((testimonial) => <li key={testimonial.id} className="rounded-xl border border-secondary/15 bg-background p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <h3 className="font-serif text-lg font-bold text-primary">{testimonial.author || 'Nome não informado'}</h3>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  testimonial.status === 'approved'
                    ? 'bg-green-100 text-green-800'
                    : testimonial.status === 'rejected'
                      ? 'bg-red-100 text-red-800'
                      : 'bg-amber-100 text-amber-800'
                }`}>
                  {testimonial.status === 'approved' ? 'Aprovado' : testimonial.status === 'rejected' ? 'Recusado' : 'Pendente'}
                </span>
              </div>
              <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                <div><dt className="inline font-semibold text-primary">Vínculo com o IEEP: </dt><dd className="inline text-on-surface-variant">{testimonial.tag || 'Não informado'}</dd></div>
                <div><dt className="inline font-semibold text-primary">Data informada: </dt><dd className="inline text-on-surface-variant">{testimonial.date || 'Não informada'}</dd></div>
                <div className="sm:col-span-2"><dt className="inline font-semibold text-primary">Recebido em: </dt><dd className="inline text-on-surface-variant">{formatCreatedAt(testimonial.createdAt)}</dd></div>
              </dl>
              <blockquote className="mt-4 whitespace-pre-wrap rounded-lg border-l-4 border-secondary/40 bg-surface-container-low p-4 text-sm leading-relaxed text-on-surface">
                {testimonial.quote}
              </blockquote>
              <div className="mt-4 flex flex-wrap gap-3">
                <button type="button" disabled={busy || testimonial.status === 'approved'} onClick={() => void run(() => props.onUpdateTestimonialStatus(testimonial.id, 'approved'), 'Depoimento aprovado.')} className="rounded-lg border border-green-200 px-3 py-2 text-xs font-semibold text-green-700 hover:bg-green-50 disabled:opacity-50">Aprovar</button>
                <button type="button" disabled={busy || testimonial.status === 'rejected'} onClick={() => void run(() => props.onUpdateTestimonialStatus(testimonial.id, 'rejected'), 'Depoimento recusado.')} className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50">Recusar</button>
                <button type="button" disabled={busy} onClick={() => {
                  if (window.confirm(`Apagar permanentemente o depoimento de "${testimonial.author || 'Nome não informado'}"? Esta ação não pode ser desfeita.`)) {
                    void run(() => props.onDeleteTestimonial(testimonial.id), 'Depoimento apagado permanentemente.');
                  }
                }} className="inline-flex items-center gap-1 px-2 py-2 text-xs font-semibold text-red-700 hover:underline disabled:opacity-50"><Trash2 size={13} />Apagar permanentemente</button>
              </div>
            </li>)}
          </ul>
        )}
      </section>}

      {activeSection === 'visibilidade-projeto' && props.isSuperAdmin && <section className="rounded-2xl border border-secondary/15 bg-surface-container-low p-5 sm:p-7">
        <h2 className="mb-2 font-serif text-xl font-bold text-primary">Visibilidade do projeto</h2>
        <p className="mb-5 text-sm text-on-surface-variant">Publique fotos, vídeos e links no mural da página “Sobre o Projeto”. Esta área é exclusiva da superadministradora.</p>
        <form onSubmit={submitProjectVisibilityItem} className="grid gap-3 sm:grid-cols-2">
          <input
            required
            value={visibilityDraft.title}
            onChange={(event) => setVisibilityDraft((current) => ({ ...current, title: event.target.value }))}
            placeholder="Título principal do acontecimento"
            className="rounded-lg border border-secondary/20 bg-background p-3 text-sm sm:col-span-2"
          />
          <select
            value={visibilityDraft.mediaType}
            onChange={(event) => setVisibilityDraft((current) => ({ ...current, mediaType: event.target.value as ProjectVisibilityItem['mediaType'] }))}
            className="rounded-lg border border-secondary/20 bg-background p-3 text-sm"
          >
            <option value="foto">Foto</option>
            <option value="video">Vídeo</option>
            <option value="link">Link geral</option>
            <option value="instagram">Instagram</option>
            <option value="outra-rede">Outra rede social</option>
          </select>
          <input
            type="date"
            value={visibilityDraft.eventDate}
            onChange={(event) => setVisibilityDraft((current) => ({ ...current, eventDate: event.target.value }))}
            className="rounded-lg border border-secondary/20 bg-background p-3 text-sm"
          />
          <input
            type="url"
            value={visibilityDraft.url}
            onChange={(event) => setVisibilityDraft((current) => ({ ...current, url: event.target.value }))}
            placeholder="Link do vídeo, postagem ou página"
            className="rounded-lg border border-secondary/20 bg-background p-3 text-sm sm:col-span-2"
          />
          {visibilityDraft.mediaType === 'video' && (
            <label className="rounded-lg border border-secondary/20 bg-background p-3 text-sm sm:col-span-2">
              Ou enviar vídeo do computador
              <input
                type="file"
                accept="video/*"
                onChange={(event) => void handleProjectVisibilityVideoUpload(event.target.files?.[0])}
                className="mt-2 block w-full text-xs"
              />
              <span className="mt-1 block text-[10px] text-on-surface-variant">Máximo de 50 MB.</span>
            </label>
          )}
          <textarea
            value={visibilityDraft.caption}
            onChange={(event) => setVisibilityDraft((current) => ({ ...current, caption: event.target.value }))}
            placeholder="Legenda explicando o acontecimento"
            rows={3}
            className="rounded-lg border border-secondary/20 bg-background p-3 text-sm sm:col-span-2"
          />
          <label className="rounded-lg border border-secondary/20 bg-background p-3 text-sm">
            Imagem de prévia
            <input
              type="file"
              accept="image/*"
              onChange={(event) => void uploadToDraft(event.target.files?.[0], 'imagens-projeto', (imageUrl) => setVisibilityDraft((current) => ({ ...current, imageUrl })), 'Prévia enviada.')}
              className="mt-2 block w-full text-xs"
            />
            <span className="mt-2 block text-[10px] leading-relaxed text-on-surface-variant">
              Ideal: 1600 × 1000 px (proporção 16:10). Para Instagram, use 1080 × 1080 px.
            </span>
          </label>
          {visibilityDraft.imageUrl && <img src={visibilityDraft.imageUrl} alt="Prévia da publicação" className="h-28 w-full rounded-lg object-cover" />}
          <label className="flex items-center gap-2 rounded-lg border border-secondary/20 bg-background p-3 text-sm">
            <input
              type="checkbox"
              checked={visibilityDraft.active}
              onChange={(event) => setVisibilityDraft((current) => ({ ...current, active: event.target.checked }))}
            />
            Publicado
          </label>
          <label className="rounded-lg border border-secondary/20 bg-background p-3 text-sm">
            Ordem
            <input
              type="number"
              min="0"
              value={visibilityDraft.order}
              onChange={(event) => setVisibilityDraft((current) => ({ ...current, order: Number(event.target.value) || 0 }))}
              className="mt-1 w-full rounded border border-secondary/20 bg-white p-2"
            />
          </label>
          <div className="flex gap-2 sm:col-span-2">
            <button disabled={busy || (!visibilityDraft.imageUrl && !visibilityDraft.url)} className="rounded-lg bg-primary px-4 py-3 text-sm font-bold text-[#ffdea5] disabled:opacity-50">
              {visibilityDraft.id ? 'Salvar alterações' : 'Adicionar ao mural'}
            </button>
            {visibilityDraft.id && <button type="button" onClick={cancelProjectVisibilityEdit} className="rounded-lg border border-secondary/30 px-4 py-3 text-sm">Cancelar</button>}
          </div>
        </form>

        <div className="mt-6 space-y-3">
          <h3 className="font-serif text-lg font-bold text-primary">Publicações cadastradas</h3>
          {props.projectVisibilityItems.length === 0 ? (
            <p className="rounded-lg border border-secondary/10 p-4 text-sm text-on-surface-variant">Nenhuma publicação cadastrada.</p>
          ) : props.projectVisibilityItems.map((item) => (
            <article key={item.id} className="flex flex-col gap-3 rounded-xl border border-secondary/15 bg-surface-container p-4 sm:flex-row sm:items-center">
              {item.imageUrl ? <img src={item.imageUrl} alt="" className="h-20 w-full rounded-lg object-cover sm:w-32" /> : <div className="h-20 w-full rounded-lg bg-secondary/10 sm:w-32" />}
              <div className="min-w-0 flex-1">
                <p className="font-serif font-bold text-primary">{item.title}</p>
                <p className="mt-1 text-xs text-on-surface-variant">{item.caption || 'Sem legenda'} · {item.active ? 'Publicado' : 'Oculto'} · Ordem {item.order}</p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => beginProjectVisibilityEdit(item)} className="rounded-lg border border-secondary/30 px-3 py-2 text-xs font-semibold">Editar</button>
                <button type="button" onClick={() => void run(() => props.onDeleteProjectVisibilityItem(item.id), 'Publicação removida.')} className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700">Excluir</button>
              </div>
            </article>
          ))}
        </div>
      </section>}

      {activeSection === 'importar' && props.isSuperAdmin && <section className="rounded-2xl border border-secondary/15 bg-surface-container-low p-5 sm:p-7">
        <h2 className="font-serif text-xl font-bold text-primary">Importação inicial</h2>
        <p className="my-2 text-sm text-on-surface-variant">Importa registros estáticos de acervo, mulheres, linha do tempo, salas e diretores para as tabelas em português. Itens com o mesmo ID já existentes são preservados.</p>
        <button type="button" disabled={busy} onClick={() => void run(props.onSeedInitialContent, 'Conteúdo inicial importado sem sobrescrever registros existentes.')} className="rounded-lg border border-secondary/30 px-4 py-2 text-xs font-semibold disabled:opacity-50">Importar registros ausentes</button>
      </section>}

      {activeSection === 'mulheres' && props.canEditContent && <section className="rounded-2xl border border-secondary/15 bg-surface-container-low p-5 sm:p-7">
        <h2 className="mb-4 font-serif text-xl font-bold text-primary">Mulheres Iepeanas</h2>
        <form onSubmit={submitWoman} className="grid gap-3 sm:grid-cols-2">
          <input required value={name} onChange={(event) => setName(event.target.value)} placeholder="Nome" className="rounded-lg border border-secondary/20 bg-background p-3 text-sm" />
          <input required value={role} onChange={(event) => setRole(event.target.value)} placeholder="Atuação" className="rounded-lg border border-secondary/20 bg-background p-3 text-sm" />
          <input value={period} onChange={(event) => setPeriod(event.target.value)} placeholder="Período/época" className="rounded-lg border border-secondary/20 bg-background p-3 text-sm" />
          <label className="rounded-lg border border-secondary/20 bg-background p-3 text-sm">Foto <input type="file" accept="image/*" onChange={(event) => void handleWomanPhoto(event.target.files?.[0])} className="mt-2 block w-full text-xs" /></label>
          {portrait && <img src={portrait} alt="Prévia da foto" className="h-28 w-28 rounded-full object-cover" />}
          <textarea required value={bio} onChange={(event) => setBio(event.target.value)} placeholder="Biografia" rows={3} className="rounded-lg border border-secondary/20 bg-background p-3 text-sm sm:col-span-2" />
          <div className="flex gap-2 sm:col-span-2">
            <button disabled={busy || !portrait} className="rounded-lg bg-primary px-4 py-3 text-sm font-bold text-[#ffdea5] disabled:opacity-50">{editingWomanId ? 'Salvar alterações' : 'Cadastrar mulher'}</button>
            {editingWomanId && <button type="button" onClick={cancelWomanEdit} className="inline-flex items-center gap-1 rounded-lg border border-secondary/30 px-4 py-3 text-sm"><X size={15} />Cancelar</button>}
          </div>
        </form>
        <ul className="mt-5 divide-y divide-secondary/10">
          {props.women.map((woman) => <li key={woman.id} className="flex items-center justify-between gap-4 py-3 text-sm"><span>{woman.name} — {woman.role}</span><div className="flex gap-3"><button type="button" disabled={busy} onClick={() => beginWomanEdit(woman)} className="inline-flex items-center gap-1 text-primary hover:underline"><Pencil size={13} />Editar</button><button type="button" disabled={busy} onClick={() => void run(() => props.onDeleteWoman(woman.id), 'Registro excluído.')} className="text-red-700 hover:underline">Excluir</button></div></li>)}
        </ul>
      </section>}

      {activeSection === 'diretor-atual' && props.isSuperAdmin && <section className="rounded-2xl border border-secondary/15 bg-surface-container-low p-5 sm:p-7">
        <h2 className="mb-4 font-serif text-xl font-bold text-primary">Gestão atual do IEEP</h2>
        <form onSubmit={submitDirectorProfile} className="grid gap-3 sm:grid-cols-2">
          <input required value={directorProfile.name} onChange={(event) => setDirectorProfile((current) => ({ ...current, name: event.target.value }))} placeholder="Nome do diretor" className="rounded-lg border border-secondary/20 bg-background p-3 text-sm" />
          <input required value={directorProfile.role} onChange={(event) => setDirectorProfile((current) => ({ ...current, role: event.target.value }))} placeholder="Cargo" className="rounded-lg border border-secondary/20 bg-background p-3 text-sm" />
          <input required value={directorProfile.title} onChange={(event) => setDirectorProfile((current) => ({ ...current, title: event.target.value }))} placeholder="Título exibido" className="rounded-lg border border-secondary/20 bg-background p-3 text-sm sm:col-span-2" />
          <textarea required rows={6} value={directorProfile.bio} onChange={(event) => setDirectorProfile((current) => ({ ...current, bio: event.target.value }))} placeholder="Biografia do diretor atual" className="rounded-lg border border-secondary/20 bg-background p-3 text-sm sm:col-span-2" />
          <label className="rounded-lg border border-secondary/20 bg-background p-3 text-sm">Trocar foto do diretor <input type="file" accept="image/*" disabled={busy} onChange={(event) => void uploadToDraft(event.target.files?.[0], 'diretor-atual', (url) => setDirectorProfile((current) => ({ ...current, image: url })), 'Foto do diretor carregada.')} className="mt-2 block w-full text-xs" /></label>
          <img src={directorProfile.image} alt="Prévia do diretor atual" className="h-28 w-28 rounded-xl object-cover" />
          <button disabled={busy || !directorProfile.image} className="rounded-lg bg-primary px-4 py-3 text-sm font-bold text-[#ffdea5] sm:col-span-2">Salvar dados do diretor</button>
        </form>
      </section>}

      {activeSection === 'diretores' && props.canEditContent && <section className="rounded-2xl border border-secondary/15 bg-surface-container-low p-5 sm:p-7">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="font-serif text-xl font-bold text-primary">Galeria de diretores históricos</h2><p className="mt-1 text-xs text-on-surface-variant">Edite nome, período, biografia e foto apresentados na página inicial.</p></div>
          <button type="button" onClick={() => setHistoricalDirectorDraft({ name: '', period: '', bio: '', image: '' })} className="rounded-lg border border-secondary/30 px-3 py-2 text-xs font-semibold">Adicionar diretor</button>
        </div>
        <ul className="divide-y divide-secondary/10">
          {props.directors.map((director, index) => <li key={director.id || director.name} className="flex items-center justify-between gap-4 py-3 text-sm">
            <span>{director.name}{director.period ? ` — ${director.period}` : ''}</span>
            <div className="flex items-center gap-3">
              <button type="button" disabled={busy} onClick={() => beginHistoricalDirectorEdit(director, index)} className="inline-flex items-center gap-1 text-primary hover:underline"><Pencil size={13} />Editar</button>
              {props.isSuperAdmin && director.id && <button type="button" disabled={busy} onClick={() => {
                const id = director.id;
                if (id && window.confirm(`Tem certeza que deseja excluir o diretor histórico "${director.name}"? Esta ação não pode ser desfeita.`)) {
                  void run(() => props.onDeleteHistoricalDirector(id), 'Diretor histórico excluído.');
                }
              }} className="inline-flex items-center gap-1 text-red-700 hover:underline"><Trash2 size={13} />Excluir</button>}
            </div>
          </li>)}
        </ul>
        {historicalDirectorDraft && <form onSubmit={submitHistoricalDirector} className="mt-5 grid gap-3 border-t border-secondary/15 pt-5 sm:grid-cols-2">
          <h3 className="font-serif font-bold text-primary sm:col-span-2">{historicalDirectorDraft.id ? 'Editar diretor histórico' : 'Novo diretor histórico'}</h3>
          <input required value={historicalDirectorDraft.name} onChange={(event) => setHistoricalDirectorDraft((current) => current && ({ ...current, name: event.target.value }))} placeholder="Nome" className="rounded-lg border border-secondary/20 bg-background p-3 text-sm" />
          <input value={historicalDirectorDraft.period || ''} onChange={(event) => setHistoricalDirectorDraft((current) => current && ({ ...current, period: event.target.value }))} placeholder="Período" className="rounded-lg border border-secondary/20 bg-background p-3 text-sm" />
          <textarea required rows={4} value={historicalDirectorDraft.bio} onChange={(event) => setHistoricalDirectorDraft((current) => current && ({ ...current, bio: event.target.value }))} placeholder="Biografia" className="rounded-lg border border-secondary/20 bg-background p-3 text-sm sm:col-span-2" />
          <label className="rounded-lg border border-secondary/20 bg-background p-3 text-sm">Foto do diretor <input type="file" accept="image/*" disabled={busy} onChange={(event) => void uploadToDraft(event.target.files?.[0], 'diretores-historicos', (url) => setHistoricalDirectorDraft((current) => current && ({ ...current, image: url })), 'Foto carregada.')} className="mt-2 block w-full text-xs" /></label>
          {historicalDirectorDraft.image && <img src={historicalDirectorDraft.image} alt="Prévia do diretor" className="h-28 w-28 rounded-xl object-cover" />}
          <div className="flex gap-2 sm:col-span-2"><button disabled={busy || !historicalDirectorDraft.image} className="rounded-lg bg-primary px-4 py-3 text-sm font-bold text-[#ffdea5]">Salvar diretor</button><button type="button" onClick={() => setHistoricalDirectorDraft(null)} className="inline-flex items-center gap-1 rounded-lg border border-secondary/30 px-4 py-3 text-sm"><X size={15} />Cancelar</button></div>
        </form>}
      </section>}

      {activeSection === 'linha-do-tempo' && props.isSuperAdmin && <section className="rounded-2xl border border-secondary/15 bg-surface-container-low p-5 sm:p-7">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="font-serif text-xl font-bold text-primary">Linha do tempo</h2><p className="mt-1 text-xs text-on-surface-variant">Apenas a superadmin pode alterar a apresentação, os marcos, as fotos e os destaques.</p></div>
          <button type="button" onClick={() => setMilestoneDraft({ order: props.milestones.length, year: '', title: '', tag: 'LINHA DO TEMPO — IEEP', desc: '', img: '', quote: '', imageCaption: '' })} className="rounded-lg border border-secondary/30 px-3 py-2 text-xs font-semibold">Adicionar novo ano</button>
        </div>
        <form onSubmit={(event) => {
          event.preventDefault();
          void run(
            () => props.onSaveTimelinePresentation(timelineTitle.trim(), timelineSubtitle.trim()),
            'Título e subtítulo da linha do tempo atualizados.'
          );
        }} className="mb-6 grid gap-3 rounded-xl border border-secondary/15 bg-background p-4 sm:grid-cols-2">
          <h3 className="font-serif font-bold text-primary sm:col-span-2">Título e apresentação da seção</h3>
          <label className="text-xs font-semibold text-primary sm:col-span-2">Título principal
            <input required value={timelineTitle} onChange={(event) => setTimelineTitle(event.target.value)} className="mt-1 w-full rounded-lg border border-secondary/20 bg-background p-3 text-sm font-normal" />
          </label>
          <label className="text-xs font-semibold text-primary sm:col-span-2">Subtítulo introdutório
            <textarea required rows={3} value={timelineSubtitle} onChange={(event) => setTimelineSubtitle(event.target.value)} className="mt-1 w-full rounded-lg border border-secondary/20 bg-background p-3 text-sm font-normal" />
          </label>
          <button disabled={busy} className="rounded-lg bg-primary px-4 py-3 text-sm font-bold text-[#ffdea5] disabled:opacity-50 sm:col-span-2">Salvar título e subtítulo</button>
        </form>
        <ul className="divide-y divide-secondary/10">
          {props.milestones.map((milestone, index) => <li key={milestone.id || `${milestone.year}-${index}`} className="flex items-center justify-between gap-4 py-3 text-sm">
            <span>{milestone.year} — {milestone.title}</span>
            <div className="flex items-center gap-3">
              <button type="button" disabled={busy} onClick={() => beginMilestoneEdit(milestone, index)} className="inline-flex items-center gap-1 text-primary hover:underline"><Pencil size={13} />Editar</button>
              {props.isSuperAdmin && milestone.id && <button type="button" disabled={busy} onClick={() => {
                const id = milestone.id;
                if (id && window.confirm(`Tem certeza que deseja excluir o marco "${milestone.year} — ${milestone.title}"? Esta ação não pode ser desfeita.`)) {
                  void run(() => props.onDeleteMilestone(id), 'Marco histórico excluído.');
                }
              }} className="inline-flex items-center gap-1 text-red-700 hover:underline"><Trash2 size={13} />Excluir</button>}
            </div>
          </li>)}
        </ul>
        {milestoneDraft && <form onSubmit={submitMilestone} className="mt-5 grid gap-3 border-t border-secondary/15 pt-5 sm:grid-cols-2">
          <h3 className="font-serif font-bold text-primary sm:col-span-2">{milestoneDraft.id ? 'Editar marco histórico' : 'Novo marco histórico'}</h3>
          <label className="text-xs font-semibold text-primary">Ano/período
            <input required value={milestoneDraft.year} onChange={(event) => setMilestoneDraft((current) => current && ({ ...current, year: event.target.value }))} placeholder="Ex.: 2026" className="mt-1 w-full rounded-lg border border-secondary/20 bg-background p-3 text-sm font-normal" />
          </label>
          <label className="text-xs font-semibold text-primary">Ordem na faixa
            <input required type="number" min="0" value={milestoneDraft.order ?? 0} onChange={(event) => setMilestoneDraft((current) => current && ({ ...current, order: Number(event.target.value) }))} className="mt-1 w-full rounded-lg border border-secondary/20 bg-background p-3 text-sm font-normal" />
          </label>
          <label className="text-xs font-semibold text-primary sm:col-span-2">Título principal do marco
            <input required value={milestoneDraft.title} onChange={(event) => setMilestoneDraft((current) => current && ({ ...current, title: event.target.value }))} className="mt-1 w-full rounded-lg border border-secondary/20 bg-background p-3 text-sm font-normal" />
          </label>
          <label className="text-xs font-semibold text-primary sm:col-span-2">Etiqueta ou chamada curta
            <input value={milestoneDraft.tag} onChange={(event) => setMilestoneDraft((current) => current && ({ ...current, tag: event.target.value }))} className="mt-1 w-full rounded-lg border border-secondary/20 bg-background p-3 text-sm font-normal" />
          </label>
          <label className="text-xs font-semibold text-primary sm:col-span-2">Subtítulo/descrição do marco
            <textarea required rows={4} value={milestoneDraft.desc} onChange={(event) => setMilestoneDraft((current) => current && ({ ...current, desc: event.target.value }))} className="mt-1 w-full rounded-lg border border-secondary/20 bg-background p-3 text-sm font-normal" />
          </label>
          <label className="text-xs font-semibold text-primary sm:col-span-2">Destaque ou citação
            <textarea rows={2} value={milestoneDraft.quote} onChange={(event) => setMilestoneDraft((current) => current && ({ ...current, quote: event.target.value }))} className="mt-1 w-full rounded-lg border border-secondary/20 bg-background p-3 text-sm font-normal" />
          </label>
          <label className="text-xs font-semibold text-primary sm:col-span-2">Legenda da foto
            <textarea rows={2} value={milestoneDraft.imageCaption || ''} onChange={(event) => setMilestoneDraft((current) => current && ({ ...current, imageCaption: event.target.value }))} className="mt-1 w-full rounded-lg border border-secondary/20 bg-background p-3 text-sm font-normal" />
          </label>
          <label className="rounded-lg border border-secondary/20 bg-background p-3 text-sm sm:col-span-2">Foto principal do marco
            <input type="file" accept="image/*" disabled={busy} onChange={(event) => void uploadToDraft(event.target.files?.[0], 'linha-do-tempo', (url) => setMilestoneDraft((current) => current && ({ ...current, img: url })), 'Foto da linha do tempo carregada.')} className="mt-2 block w-full text-xs" />
          </label>
          {milestoneDraft.img && <img src={milestoneDraft.img} alt="Prévia da foto do marco" className="h-28 w-40 rounded-lg object-cover" />}
          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <button disabled={busy} className="rounded-lg bg-primary px-4 py-3 text-sm font-bold text-[#ffdea5] disabled:opacity-50">Salvar marco</button>
            <button type="button" onClick={() => setMilestoneDraft(null)} className="inline-flex items-center gap-1 rounded-lg border border-secondary/30 px-4 py-3 text-sm"><X size={15} />Cancelar</button>
          </div>
        </form>}
      </section>}

      {activeSection === 'imagens' && props.isSuperAdmin && <section className="rounded-2xl border border-secondary/15 bg-surface-container-low p-5 sm:p-7">
        <h2 className="mb-4 font-serif text-xl font-bold text-primary">Imagens do carrossel e do site</h2>
        <p className="mb-4 text-sm text-on-surface-variant">A Joana pode trocar qualquer uma das três imagens do carrossel inicial, além das imagens das salas virtuais e das outras áreas.</p>
        {!props.isSuperAdmin && <p className="mb-3 text-xs text-on-surface-variant">As imagens podem ser alteradas apenas pela superadmin.</p>}
        <div className="grid gap-3 sm:grid-cols-[1fr_2fr]">
          <label className="text-xs font-semibold text-primary">Imagem a substituir
            <select value={imageKey} onChange={(event) => setImageKey(event.target.value)} className="mt-1 w-full rounded-lg border border-secondary/20 bg-background p-3 text-sm">
              {IMAGE_SLOTS.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              <optgroup label="Fotos panorâmicas 360° das salas">
                {props.rooms.map((room) => <option key={`360-${room.id}`} value={`visita.${room.id}`}>360° — {room.name}</option>)}
              </optgroup>
              <optgroup label="Imagens históricas das salas">
                {props.rooms.filter((room) => room.historicalImage).map((room) => <option key={`historica-${room.id}`} value={`visita.${room.id}.historica`}>Histórica — {room.name}</option>)}
              </optgroup>
              {Object.keys(props.images).filter((key) => !IMAGE_SLOTS.some(([slot]) => slot === key) && !props.rooms.some((room) => key === `visita.${room.id}` || key === `visita.${room.id}.historica`)).map((key) => <option key={key} value={key}>{key}</option>)}
            </select>
          </label>
          <label className="rounded-lg border border-secondary/20 bg-background p-3 text-sm">Enviar imagem para substituir <input type="file" accept="image/*" disabled={!props.isSuperAdmin || busy} onChange={(event) => void handleGlobalImage(event.target.files?.[0])} className="mt-2 block w-full text-xs" /></label>
        </div>
        {imageKey.startsWith('visita.') && !imageKey.endsWith('.historica') && imageKey !== 'visita.apresentacao' && <p className="mt-2 text-xs text-on-surface-variant">A imagem de sala 360° precisa ser um panorama equiretangular com proporção 2:1. O sistema verifica a proporção antes do envio.</p>}
        {props.images[imageKey] && <img src={props.images[imageKey]} alt="Imagem selecionada" className="mt-4 max-h-52 rounded-lg object-cover" />}
        {props.isSuperAdmin && <button type="button" disabled={busy} onClick={() => void run(props.onReload, 'Dados atualizados.')} className="mt-3 rounded-lg border border-secondary/30 px-4 py-2 text-xs font-semibold">Recarregar imagens</button>}
      </section>}

      {activeSection === 'videos' && <section className="rounded-2xl border border-secondary/15 bg-surface-container-low p-5 sm:p-7">
        <h2 className="mb-4 font-serif text-xl font-bold text-primary">Publicar vídeo</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <input value={videoTitle} onChange={(event) => setVideoTitle(event.target.value)} placeholder="Título do vídeo" className="rounded-lg border border-secondary/20 bg-background p-3 text-sm" />
          <input value={videoDescription} onChange={(event) => setVideoDescription(event.target.value)} placeholder="Descrição" className="rounded-lg border border-secondary/20 bg-background p-3 text-sm" />
         <label className="rounded-lg border border-secondary/20 bg-background p-3 text-sm sm:col-span-2">Link do YouTube ou Vimeo (recomendado para evitar uploads de arquivos grandes) <input type="url" value={videoUrl} onChange={(event) => setVideoUrl(event.target.value)} placeholder="https://www.youtube.com/watch?v=..." disabled={busy || !props.canAddArtifacts} className="mt-2 block w-full rounded-lg border border-secondary/20 bg-background p-2 text-xs" /></label>
         <button type="button" disabled={busy || !props.canAddArtifacts || !videoUrl.trim()} onClick={handleVideoLinkSave} className="rounded-lg bg-primary px-4 py-3 text-sm font-bold text-[#ffdea5] disabled:opacity-50 sm:col-span-2">Publicar link do vídeo</button>
         <label className="rounded-lg border border-secondary/20 bg-background p-3 text-sm sm:col-span-2">Ou enviar arquivo ao Cloudflare R2 (máx. 50 MB) <input type="file" accept="video/mp4,video/webm,video/ogg,video/quicktime" disabled={busy || !props.canAddArtifacts} onChange={(event) => void handleVideoUpload(event.target.files?.[0])} className="mt-2 block w-full text-xs" /></label>
        </div>
        {!props.canAddArtifacts && <p className="mt-2 text-xs text-on-surface-variant">Sua conta não possui permissão para adicionar vídeos.</p>}
        <ul className="mt-4 divide-y divide-secondary/10">
          {props.videos.map((video) => <li key={video.id} className="flex items-center justify-between gap-4 py-3 text-sm"><span>{video.title}</span>{props.canEditContent && <div className="flex gap-3"><button type="button" disabled={busy} onClick={() => beginVideoEdit(video)} className="inline-flex items-center gap-1 text-primary hover:underline"><Pencil size={13} />Editar</button><button type="button" disabled={busy} onClick={() => void run(() => props.onDeleteVideo(video), 'Vídeo excluído.')} className="text-red-700 hover:underline">Excluir</button></div>}</li>)}
        </ul>
        {editingVideo && props.canEditContent && <form onSubmit={submitVideoUpdate} className="mt-5 grid gap-3 border-t border-secondary/15 pt-5 sm:grid-cols-2">
          <h3 className="font-serif font-bold text-primary sm:col-span-2">Editando: {editingVideo.title}</h3>
          <input required value={videoTitle} onChange={(event) => setVideoTitle(event.target.value)} placeholder="Título do vídeo" className="rounded-lg border border-secondary/20 bg-background p-3 text-sm" />
          <input value={videoDescription} onChange={(event) => setVideoDescription(event.target.value)} placeholder="Descrição" className="rounded-lg border border-secondary/20 bg-background p-3 text-sm" />
         <label className="rounded-lg border border-secondary/20 bg-background p-3 text-sm sm:col-span-2">Link do YouTube ou Vimeo (opcional) <input type="url" value={videoUrl} onChange={(event) => setVideoUrl(event.target.value)} placeholder="https://www.youtube.com/watch?v=..." disabled={busy} className="mt-2 block w-full rounded-lg border border-secondary/20 bg-background p-2 text-xs" /></label>
         <label className="rounded-lg border border-secondary/20 bg-background p-3 text-sm sm:col-span-2">Ou substituir por arquivo no Cloudflare R2 (máx. 50 MB) <input type="file" accept="video/mp4,video/webm,video/ogg,video/quicktime" disabled={busy} onChange={(event) => setReplacementVideo(event.target.files?.[0] || null)} className="mt-2 block w-full text-xs" /></label>
         <div className="flex gap-2 sm:col-span-2"><button disabled={busy} className="rounded-lg bg-primary px-4 py-3 text-sm font-bold text-[#ffdea5]">Salvar vídeo</button><button type="button" onClick={() => { setEditingVideo(null); setReplacementVideo(null); setVideoUrl(''); }} className="inline-flex items-center gap-1 rounded-lg border border-secondary/30 px-4 py-3 text-sm"><X size={15} />Cancelar</button></div>
        </form>}
      </section>}

      {activeSection === 'textos-site' && props.isSuperAdmin && <section className="rounded-2xl border border-secondary/15 bg-surface-container-low p-5 sm:p-7">
        <div className="mb-6">
          <h2 className="font-serif text-xl font-bold text-primary">Editor de textos institucionais</h2>
          <p className="mt-2 max-w-4xl text-sm leading-relaxed text-on-surface-variant">
            Edite os textos fixos exibidos nas páginas públicas. Biografias, marcos históricos, salas virtuais, vídeos e itens do acervo continuam sendo gerenciados nas áreas próprias. As alterações são publicadas no site após salvar.
          </p>
          <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
            Esta ferramenta altera somente conteúdo textual, não código nem HTML. Para ocultar um texto, apague o campo e salve. Use “Restaurar padrão” para recuperar o texto original de cada campo.
          </p>
        </div>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-on-surface-variant">{SITE_TEXT_FIELDS.length} campos organizados em {new Set(SITE_TEXT_FIELDS.map((field) => field.section)).size} seções.</p>
          <button type="button" disabled={busy} onClick={() => setSiteTextDraft({ ...SITE_TEXT_DEFAULTS })} className="rounded-lg border border-secondary/30 px-3 py-2 text-xs font-semibold disabled:opacity-50">
            Restaurar todos os padrões
          </button>
        </div>
        <form onSubmit={(event) => {
          event.preventDefault();
          void run(() => props.onSaveSiteTexts(siteTextDraft), 'Textos do site salvos e publicados.');
        }} className="space-y-5">
          {[...new Set(SITE_TEXT_FIELDS.map((field) => field.section))].map((section) => {
            const fields = SITE_TEXT_FIELDS.filter((field) => field.section === section);
            return (
              <fieldset key={section} className="space-y-4 rounded-xl border border-secondary/15 bg-background p-4 sm:p-5">
                <legend className="px-2 font-serif text-lg font-bold text-primary">{section}</legend>
                {fields.map((field) => (
                  <div key={field.key} className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label htmlFor={`site-text-${field.key}`} className="text-xs font-semibold text-primary">{field.label}</label>
                      <button type="button" disabled={busy} onClick={() => setSiteTextDraft((current) => ({ ...current, [field.key]: field.defaultValue }))} className="text-[10px] font-semibold text-secondary hover:underline disabled:opacity-50">
                        Restaurar padrão
                      </button>
                    </div>
                    {field.rows === 1 ? (
                      <input
                        id={`site-text-${field.key}`}
                        value={siteTextDraft[field.key] ?? ''}
                        maxLength={20000}
                        disabled={busy}
                        onChange={(event) => setSiteTextDraft((current) => ({ ...current, [field.key]: event.target.value }))}
                        className="w-full rounded-lg border border-secondary/20 bg-surface-container-lowest p-3 text-sm"
                      />
                    ) : (
                      <textarea
                        id={`site-text-${field.key}`}
                        value={siteTextDraft[field.key] ?? ''}
                        maxLength={20000}
                        rows={field.rows || 4}
                        disabled={busy}
                        onChange={(event) => setSiteTextDraft((current) => ({ ...current, [field.key]: event.target.value }))}
                        className="w-full rounded-lg border border-secondary/20 bg-surface-container-lowest p-3 text-sm leading-relaxed"
                      />
                    )}
                    <details className="text-[10px] text-outline">
                      <summary className="cursor-pointer select-none">Ver texto padrão</summary>
                      <p className="mt-1 whitespace-pre-wrap rounded bg-surface-container-low p-2">{field.defaultValue || '(vazio)'}</p>
                    </details>
                  </div>
                ))}
              </fieldset>
            );
          })}
          <button disabled={busy} className="w-full rounded-lg bg-primary px-4 py-3 text-sm font-bold text-[#ffdea5] disabled:opacity-50">
            {busy ? 'Salvando textos…' : 'Salvar e publicar todos os textos'}
          </button>
        </form>
      </section>}

      {activeSection === 'acessos' && props.isSuperAdmin && (
        <section className="rounded-2xl border border-secondary/15 bg-surface-container-low p-5 sm:p-7">
          <h2 className="mb-2 font-serif text-xl font-bold text-primary">Acessos administrativos</h2>
          <p className="mb-4 text-xs text-on-surface-variant">Cadastre as permissões do colaborador aqui. A conta `curator` deve ser criada pelo responsável técnico com o comando local do projeto; senhas não são armazenadas nesta tabela.</p>
          <form onSubmit={submitUser} className="grid gap-3 sm:grid-cols-2">
            <input required value={userName} onChange={(event) => setUserName(event.target.value)} placeholder="Nome do colaborador" className="rounded-lg border border-secondary/20 bg-background p-3 text-sm" />
            <input required type="email" value={userEmail} onChange={(event) => setUserEmail(event.target.value)} placeholder="E-mail para login" className="rounded-lg border border-secondary/20 bg-background p-3 text-sm" />
            <select value={userRole} onChange={(event) => setUserRole(event.target.value as UserAccess['role'])} className="rounded-lg border border-secondary/20 bg-background p-3 text-sm">
              <option>Assistente de Acervo</option><option>Moderador de Vozes</option><option>Leitor Convidado</option><option>Curador-Chefe</option>
            </select>
            <fieldset className="flex flex-wrap gap-3 text-xs">
              {['Adicionar Artefatos', 'Editar Acervo', 'Moderar Depoimentos'].map((permission) => <label key={permission} className="flex items-center gap-1"><input type="checkbox" checked={userPermissions.includes(permission)} onChange={(event) => setUserPermissions((current) => event.target.checked ? [...current, permission] : current.filter((value) => value !== permission))} />{permission}</label>)}
            </fieldset>
            <button disabled={busy} className="rounded-lg bg-primary px-4 py-3 text-sm font-bold text-[#ffdea5] sm:col-span-2">Salvar acesso</button>
          </form>
          <ul className="mt-5 divide-y divide-secondary/10">
            {props.userAccessList.map((user) => <li key={user.id} className="space-y-2 py-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-3"><span>{user.name} · {user.email}</span><div className="flex items-center gap-3">
                <select aria-label={`Situação de ${user.name}`} value={user.status} disabled={busy} onChange={(event) => void run(() => props.onSaveUser({ ...user, status: event.target.value as UserAccess['status'] }), 'Situação atualizada.')} className="rounded border border-secondary/20 bg-background p-2 text-xs"><option>Ativo</option><option>Suspenso</option></select>
                <button type="button" disabled={busy} onClick={() => void run(() => props.onDeleteUser(user.id), 'Acesso removido.')} className="text-red-700 hover:underline">Excluir</button>
              </div></div>
              <div className="flex flex-wrap gap-3 text-xs">
                {['Adicionar Artefatos', 'Editar Acervo', 'Moderar Depoimentos'].map((permission) => <label key={permission} className="flex items-center gap-1"><input type="checkbox" checked={user.permissions.includes(permission)} disabled={busy} onChange={(event) => {
                  const permissions = event.target.checked ? [...user.permissions, permission] : user.permissions.filter((value) => value !== permission);
                  void run(() => props.onSaveUser({ ...user, permissions }), 'Permissões atualizadas.');
                }} />{permission}</label>)}
              </div>
            </li>)}
          </ul>
        </section>
      )}
        </div>
      )}
    </div>
  );
}
