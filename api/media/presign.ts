import { PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import {
  authorizeImageUpload,
  createR2Client,
  MediaApiError,
  sendMediaError,
  type MediaRequest,
  type MediaResponse
} from '../../server/media';

const IMAGE_TYPES: Record<string, string> = {
  'image/avif': 'avif',
  'image/gif': 'gif',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp'
};
const VIDEO_TYPES: Record<string, string> = {
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/ogg': 'ogv',
  'video/quicktime': 'mov',
  'video/x-matroska': 'mkv',
  'video/x-msvideo': 'avi',
  'video/3gpp': '3gp'
};
const IMAGE_FOLDERS = new Set([
  'acervo',
  'diretor-atual',
  'diretores-historicos',
  'imagens-projeto',
  'imagens-site',
  'linha-do-tempo',
  'mulheres-ieepeanas',
  'videos',
  'visibilidade-projeto'
]);
const MAX_IMAGE_SIZE = 10 * 1024 * 1024;
const MAX_VIDEO_SIZE = 50 * 1024 * 1024;

export default async function handler(req: MediaRequest, res: MediaResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Método não permitido.' });
  }

  try {
    const body = typeof req.body === 'object' && req.body !== null
      ? req.body as { folder?: unknown; contentType?: unknown; size?: unknown }
      : {};
    if (typeof body.folder !== 'string' || !IMAGE_FOLDERS.has(body.folder)) {
      throw new MediaApiError('A área de envio de imagem é inválida.', 400);
    }
    if (typeof body.contentType !== 'string' || (!IMAGE_TYPES[body.contentType] && !VIDEO_TYPES[body.contentType])) {
      throw new MediaApiError('Formato de arquivo não suportado.', 400);
    }
    const isVideo = Boolean(VIDEO_TYPES[body.contentType]);
    const maxSize = isVideo ? MAX_VIDEO_SIZE : MAX_IMAGE_SIZE;
    if (typeof body.size !== 'number' || !Number.isFinite(body.size) || body.size <= 0 || body.size > maxSize) {
      throw new MediaApiError(`O arquivo deve ter até ${isVideo ? '50' : '10'} MB.`, 400);
    }
    const extension = IMAGE_TYPES[body.contentType] || VIDEO_TYPES[body.contentType];
    if ((isVideo && !['videos', 'acervo', 'visibilidade-projeto'].includes(body.folder)) || (body.folder === 'videos' && !isVideo)) {
      throw new MediaApiError('O tipo de arquivo não corresponde à área de envio.', 400);
    }
    await authorizeImageUpload(req, body.folder);

    const { client, settings } = createR2Client();
    const key = `${body.folder}/${crypto.randomUUID()}.${extension}`;
    const command = new PutObjectCommand({
      Bucket: settings.bucket,
      Key: key,
      ContentLength: body.size,
      ContentType: body.contentType,
      CacheControl: 'public, max-age=31536000, immutable'
    });
    const uploadUrl = await getSignedUrl(client, command, { expiresIn: 300 });
    const publicUrl = `${settings.publicBaseUrl}/${key.split('/').map(encodeURIComponent).join('/')}`;
    return res.json({ uploadUrl, publicUrl, path: key });
  } catch (error) {
    return sendMediaError(res, error, 'R2 Presign');
  }
}
