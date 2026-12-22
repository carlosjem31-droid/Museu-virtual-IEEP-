import {
  DeleteObjectCommand,
  ListObjectsV2Command
} from '@aws-sdk/client-s3';
import {
  createR2Client,
  MediaApiError,
  requireSuperAdmin,
  sendMediaError,
  type MediaRequest,
  type MediaResponse
} from '../../server/media';

const IMAGE_EXTENSION = /\.(avif|gif|jpe?g|png|svg|tiff?)$/i;

export default async function handler(req: MediaRequest, res: MediaResponse) {
  try {
    await requireSuperAdmin(req);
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
          if (!object.Key || !IMAGE_EXTENSION.test(object.Key)) continue;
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
      if (
        typeof body.path !== 'string'
        || body.path.startsWith('/')
        || body.path.includes('..')
        || !IMAGE_EXTENSION.test(body.path)
      ) {
        throw new MediaApiError('O caminho da imagem é inválido.', 400);
      }
      await client.send(new DeleteObjectCommand({ Bucket: settings.bucket, Key: body.path }));
      return res.json({ deleted: true });
    }

    res.setHeader('Allow', 'GET, DELETE');
    return res.status(405).json({ error: 'Método não permitido.' });
  } catch (error) {
    return sendMediaError(res, error, 'R2 Images');
  }
}
