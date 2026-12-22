import { S3Client } from '@aws-sdk/client-s3';
import type { Request, Response } from 'express';
import { getAuthenticatedUser as authenticate, type AuthUser } from './auth';

export type MediaRequest = Pick<Request, 'method' | 'headers' | 'body'>;
export type MediaResponse = Response;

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

export async function getAuthenticatedUser(req: MediaRequest): Promise<AuthUser> {
  const user = await authenticate(req);
  if (!user) throw new MediaApiError('É necessário entrar como administrador.', 401);
  return user;
}

export async function requireSuperAdmin(req: MediaRequest) {
  const user = await getAuthenticatedUser(req);
  if (user.role !== 'super_admin') {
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
  if (user.role === 'super_admin') return;
  if (user.role !== 'curator' || SUPERADMIN_IMAGE_FOLDERS.has(folder)) {
    throw new MediaApiError('Sua conta não tem permissão para enviar imagens para esta área.', 403);
  }

  const allowed = folder === 'acervo' || folder === 'videos'
    ? user.permissions.includes('Editar Acervo') || user.permissions.includes('Adicionar Artefatos')
    : user.permissions.includes('Editar Acervo');
  if (!allowed) throw new MediaApiError('Sua conta não tem permissão para enviar imagens para esta área.', 403);
}

export async function authorizeMediaDelete(req: MediaRequest, key: string) {
  const user = await getAuthenticatedUser(req);
  if (user.role === 'super_admin') return;
  if (
    user.role === 'curator'
    && (key.startsWith('videos/') || key.startsWith('acervo/'))
    && user.permissions.includes('Editar Acervo')
  ) return;
  throw new MediaApiError('Sua conta não tem permissão para excluir este arquivo.', 403);
}

export function sendMediaError(res: MediaResponse, error: unknown, label: string) {
  if (error instanceof MediaApiError) return res.status(error.statusCode).json({ error: error.message });
  console.error(`[${label}]`, error);
  return res.status(500).json({ error: 'Não foi possível concluir a operação de imagens.' });
}
