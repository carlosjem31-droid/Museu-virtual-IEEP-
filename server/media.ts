import { S3Client } from '@aws-sdk/client-s3';
import { createClient, type User } from '@supabase/supabase-js';

export type MediaRequest = {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
};

export type MediaResponse = {
  setHeader(name: string, value: string): void;
  status(code: number): MediaResponse;
  json(body: unknown): void;
};

export class MediaApiError extends Error {
  constructor(message: string, readonly statusCode: number) {
    super(message);
  }
}

export function getR2Settings() {
  const accountId = process.env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  const bucket = process.env.R2_BUCKET_NAME?.trim();
  const publicBaseUrl = process.env.R2_PUBLIC_BASE_URL?.trim().replace(/\/+$/, '');
  if (!accountId || !accessKeyId || !secretAccessKey || !bucket || !publicBaseUrl) {
    throw new MediaApiError('A configuração do Cloudflare R2 está incompleta.', 503);
  }

  let publicUrl: URL;
  try {
    publicUrl = new URL(publicBaseUrl);
  } catch {
    throw new MediaApiError('R2_PUBLIC_BASE_URL precisa ser uma URL pública válida.', 503);
  }
  if (publicUrl.protocol !== 'https:') {
    throw new MediaApiError('R2_PUBLIC_BASE_URL precisa usar HTTPS.', 503);
  }

  return { accountId, accessKeyId, secretAccessKey, bucket, publicBaseUrl };
}

export function createR2Client() {
  const settings = getR2Settings();
  return {
    settings,
    client: new S3Client({
      region: 'auto',
      endpoint: `https://${settings.accountId}.r2.cloudflarestorage.com`,
      forcePathStyle: true,
      credentials: {
        accessKeyId: settings.accessKeyId,
        secretAccessKey: settings.secretAccessKey
      }
    })
  };
}

function getBearerToken(req: MediaRequest) {
  const header = req.headers.authorization;
  const value = Array.isArray(header) ? header[0] : header;
  const match = value?.match(/^Bearer\s+(.+)$/i);
  if (!match) throw new MediaApiError('É necessário entrar como administrador.', 401);
  return match[1];
}

export async function getAuthenticatedUser(req: MediaRequest): Promise<User> {
  const url = process.env.VITE_SUPABASE_URL?.trim();
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY?.trim();
  if (!url || !anonKey) throw new MediaApiError('As credenciais públicas do Supabase não estão configuradas no servidor.', 503);

  const token = getBearerToken(req);
  const client = createClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false }
  });
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user) throw new MediaApiError('A sessão administrativa expirou. Entre novamente.', 401);
  return data.user;
}

export async function requireSuperAdmin(req: MediaRequest) {
  const user = await getAuthenticatedUser(req);
  if (user.app_metadata?.role !== 'super_admin') {
    throw new MediaApiError('Somente a superadmin pode gerenciar imagens no Cloudflare R2.', 403);
  }
  return user;
}

const SUPERADMIN_IMAGE_FOLDERS = new Set([
  'imagens-projeto',
  'diretor-atual',
  'diretores-historicos',
  'linha-do-tempo',
  'imagens-site'
]);

export async function authorizeImageUpload(req: MediaRequest, folder: string) {
  const user = await getAuthenticatedUser(req);
  if (user.app_metadata?.role === 'super_admin') return;
  if (user.app_metadata?.role !== 'curator' || SUPERADMIN_IMAGE_FOLDERS.has(folder)) {
    throw new MediaApiError('Sua conta não tem permissão para enviar imagens para esta área.', 403);
  }

  const url = process.env.VITE_SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceRoleKey) {
    throw new MediaApiError('A validação de permissões do Supabase não está configurada no servidor.', 503);
  }
  const admin = createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false }
  });
  const { data, error } = await admin
    .from('acessos_administrativos')
    .select('situacao,permissoes')
    .ilike('email', user.email || '')
    .limit(1)
    .maybeSingle();
  if (error) throw new MediaApiError(`Não foi possível verificar as permissões: ${error.message}`, 503);
  if (!data || data.situacao !== 'Ativo') {
    throw new MediaApiError('Esta conta administrativa não está ativa.', 403);
  }

  const permissions = Array.isArray(data.permissoes) ? data.permissoes : [];
  const allowed = folder === 'acervo'
    ? permissions.includes('Editar Acervo') || permissions.includes('Adicionar Artefatos')
    : permissions.includes('Editar Acervo');
  if (!allowed) throw new MediaApiError('Sua conta não tem permissão para enviar imagens para esta área.', 403);
}

export function sendMediaError(res: MediaResponse, error: unknown, label: string) {
  if (error instanceof MediaApiError) return res.status(error.statusCode).json({ error: error.message });
  console.error(`[${label}]`, error);
  return res.status(500).json({ error: 'Não foi possível concluir a operação de imagens.' });
}
