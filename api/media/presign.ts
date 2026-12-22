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
const IMAGE_FOLDERS = new Set([
  'acervo',
  'diretor-atual',
  'diretores-historicos',
  'imagens-projeto',
  'imagens-site',
  'linha-do-tempo',
  'mulheres-ieepeanas'
]);
const MAX_IMAGE_SIZE = 10 * 1024 * 1024;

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
    if (typeof body.contentType !== 'string' || !IMAGE_TYPES[body.contentType]) {
      throw new MediaApiError('Formato de imagem não suportado. Envie JPG, PNG, WebP, GIF ou AVIF.', 400);
    }
    if (typeof body.size !== 'number' || !Number.isFinite(body.size) || body.size <= 0 || body.size > MAX_IMAGE_SIZE) {
      throw new MediaApiError('A imagem deve ter até 10 MB.', 400);
    }
    await authorizeImageUpload(req, body.folder);

    const { client, settings } = createR2Client();
    const key = `${body.folder}/${crypto.randomUUID()}.${IMAGE_TYPES[body.contentType]}`;
    const command = new PutObjectCommand({
      Bucket: settings.bucket,
      Key: key,
      ContentLength: body.size,
      ContentType: body.contentType,
      CacheControl: 'public, max-age=31536000, immutable'
    });
    const uploadUrl = await getSignedUrl(client, command, { expiresIn: 300 });
    const publicUrl = `${settings.publicBaseUrl}/${key.split('/').map(encodeURIComponent).join('/')}`;
    return res.json({ uploadUrl, publicUrl });
  } catch (error) {
    return sendMediaError(res, error, 'R2 Presign');
  }
}
