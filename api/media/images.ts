import {
  DeleteObjectCommand,
  ListObjectsV2Command
} from '@aws-sdk/client-s3';
import {
  createR2Client,
  MediaApiError,
  authorizeMediaDelete,
  requireSuperAdmin,
  sendMediaError,
  type MediaRequest,
  type MediaResponse
} from '../../server/media';

const MEDIA_EXTENSION = /\.(avif|gif|jpe?g|png|svg|tiff?|webp|mp4|webm|ogv|mov|mkv|avi|3gp)$/i;

export default async function handler(req: MediaRequest, res: MediaResponse) {
  try {
    if (req.method === 'GET') await requireSuperAdmin(req);
    if (req.method !== 'GET' && req.method !== 'DELETE') {
      res.setHeader('Allow', 'GET, DELETE');
      return res.status(405).json({ error: 'Método não permitido.' });
    }
    const { client, settings } = createR2Client();

    if (req.method === 'GET') {
      const images = [];
      let continuationToken: string | undefined;
      do {
        const result = await client.send(new ListObjectsV2Command({
          Bucket: settings.bucket,
          ContinuationToken: continuationToken
        }));
        for (const object of result.Contents || []) {
          if (!object.Key || !/\.(avif|bmp|gif|jpe?g|png|svg|tiff?|webp)$/i.test(object.Key)) continue;
          images.push({
            bucket: 'cloudflare-r2' as const,
            path: object.Key,
            publicUrl: `${settings.publicBaseUrl}/${object.Key.split('/').map(encodeURIComponent).join('/')}`,
            size: Number(object.Size || 0),
            createdAt: object.LastModified?.toISOString()
          });
        }
        continuationToken = result.IsTruncated ? result.NextContinuationToken : undefined;
      } while (continuationToken);
      return res.json({ images });
    }

    if (req.method === 'DELETE') {
      const body = typeof req.body === 'object' && req.body !== null
        ? req.body as { path?: unknown }
        : {};
      if (typeof body.path !== 'string') {
        throw new MediaApiError('O caminho da imagem é inválido.', 400);
      }
      let key = body.path;
      if (/^https?:\/\//i.test(key)) {
        let publicUrl: URL;
        try {
          publicUrl = new URL(key);
        } catch {
          throw new MediaApiError('O caminho do arquivo é inválido.', 400);
        }
        if (publicUrl.origin !== new URL(settings.publicBaseUrl).origin) {
          throw new MediaApiError('O arquivo não pertence ao armazenamento do museu.', 400);
        }
        try {
          key = decodeURIComponent(publicUrl.pathname.replace(/^\/+/, ''));
        } catch {
          throw new MediaApiError('O caminho do arquivo é inválido.', 400);
        }
      }
      if (
        !key
        || key.startsWith('/')
        || key.split('/').some((part) => !part || part === '.' || part === '..')
        || key.length > 1024
        || !MEDIA_EXTENSION.test(key)
      ) {
        throw new MediaApiError('O caminho do arquivo é inválido.', 400);
      }
      await authorizeMediaDelete(req, key);
      await client.send(new DeleteObjectCommand({ Bucket: settings.bucket, Key: key }));
      return res.json({ deleted: true });
    }

    return res.status(405).json({ error: 'Método não permitido.' });
  } catch (error) {
    return sendMediaError(res, error, 'R2 Images');
  }
}
