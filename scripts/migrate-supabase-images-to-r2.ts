import { ListObjectsV2Command, PutObjectCommand } from '@aws-sdk/client-s3';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import { createR2Client } from '../server/media';

dotenv.config({ path: ['.env.local', '.env'] });

const BUCKETS = ['ieep-imagens', 'ieep-videos'] as const;
const IMAGE_EXTENSION = /\.(avif|bmp|gif|jpe?g|png|svg|webp|tiff?)$/i;
const PAGE_SIZE = 100;
const applying = process.argv.includes('--apply');

type StorageImage = {
  bucket: typeof BUCKETS[number];
  path: string;
  contentType: string;
  size: number;
};

type Row = Record<string, unknown>;

function isRow(value: unknown): value is Row {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function requiredEnv(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Configure ${name} no .env.local antes de continuar.`);
  return value;
}

function publicUrl(baseUrl: string, key: string) {
  return `${baseUrl}/${key.split('/').map(encodeURIComponent).join('/')}`;
}

async function listImages(client: SupabaseClient, bucket: StorageImage['bucket']): Promise<StorageImage[]> {
  const files: StorageImage[] = [];
  const folders = [''];
  while (folders.length) {
    const folder = folders.pop();
    if (folder === undefined) continue;
    for (let offset = 0; ; offset += PAGE_SIZE) {
      const { data, error } = await client.storage.from(bucket).list(folder, {
        limit: PAGE_SIZE,
        offset,
        sortBy: { column: 'name', order: 'asc' }
      });
      if (error) throw new Error(`Falha ao listar imagens do bucket ${bucket}: ${error.message}`);
      for (const entry of data || []) {
        const path = folder ? `${folder}/${entry.name}` : entry.name;
        if (entry.id === null) {
          folders.push(path);
          continue;
        }
        const contentType = entry.metadata?.mimetype || '';
        if (!contentType.startsWith('image/') && !IMAGE_EXTENSION.test(entry.name)) continue;
        files.push({
          bucket,
          path,
          contentType: contentType || 'application/octet-stream',
          size: Number(entry.metadata?.size || 0)
        });
      }
      if (!data || data.length < PAGE_SIZE) break;
    }
  }
  return files;
}

async function readRows(
  client: SupabaseClient,
  table: string,
  columns: string,
  orderColumn: string
): Promise<Row[]> {
  const rows: Row[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await client
      .from(table)
      .select(columns)
      .order(orderColumn)
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw new Error(`Falha ao ler ${table}: ${error.message}`);
    const payload: unknown = JSON.parse(JSON.stringify(data || []));
    if (!Array.isArray(payload)) throw new Error(`Resposta inválida ao ler ${table}.`);
    const page = payload.filter(isRow);
    rows.push(...page);
    if (page.length < PAGE_SIZE) return rows;
  }
}

function collectTablePlans(client: SupabaseClient) {
  return [
    {
      table: 'artefatos_acervo',
      key: 'id',
      columns: 'id,dados',
      order: 'id',
      fields: ['dados']
    },
    {
      table: 'mulheres_ieepeanas',
      key: 'id',
      columns: 'id,imagem',
      order: 'id',
      fields: ['imagem']
    },
    {
      table: 'marcos_historicos',
      key: 'id',
      columns: 'id,imagem',
      order: 'id',
      fields: ['imagem']
    },
    {
      table: 'salas_virtuais',
      key: 'id',
      columns: 'id,imagem,imagem_historica,pontos_interativos',
      order: 'id',
      fields: ['imagem', 'imagem_historica', 'pontos_interativos']
    },
    {
      table: 'diretores_historicos',
      key: 'id',
      columns: 'id,imagem',
      order: 'id',
      fields: ['imagem']
    },
    {
      table: 'configuracoes_site',
      key: 'chave',
      columns: 'chave,valor',
      order: 'chave',
      fields: ['valor']
    },
    {
      table: 'projeto_visibilidade',
      key: 'id',
      columns: 'id,url,imagem_url',
      order: 'id',
      fields: ['url', 'imagem_url']
    },
    {
      table: 'videos_acervo',
      key: 'id',
      columns: 'id,caminho_arquivo',
      order: 'id',
      fields: ['caminho_arquivo']
    }
  ].map((plan) => ({ ...plan, client }));
}

function makeUrlRewriter(sourceUrl: string, urlMap: Map<string, string>) {
  const sourceHost = new URL(sourceUrl).host;
  let rewrittenReferences = 0;
  let unmatchedReferences = 0;

  const rewrite = (value: unknown): unknown => {
    if (typeof value === 'string') {
      let storagePath: string | null = null;
      const directPath = value.match(/^(ieep-imagens|ieep-videos)\/(.+)$/);
      if (directPath) storagePath = `${directPath[1]}/${directPath[2]}`;

      if (!storagePath) {
        try {
          const url = new URL(value);
          if (url.host !== sourceHost) return value;
          const marker = url.pathname.match(/\/storage\/v1\/object\/(?:public|sign|authenticated)\/(ieep-imagens|ieep-videos)\/(.+)$/);
          if (marker) {
            storagePath = `${marker[1]}/${decodeURIComponent(marker[2])}`;
          }
        } catch {
          return value;
        }
      }

      if (!storagePath) return value;
      const replacement = urlMap.get(storagePath);
      if (!replacement) {
        unmatchedReferences += 1;
        return value;
      }
      if (replacement !== value) rewrittenReferences += 1;
      return replacement;
    }
    if (Array.isArray(value)) return value.map(rewrite);
    if (value && typeof value === 'object') {
      return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, rewrite(child)]));
    }
    return value;
  };

  return {
    rewrite,
    get rewrittenReferences() { return rewrittenReferences; },
    get unmatchedReferences() { return unmatchedReferences; }
  };
}

async function main() {
  const sourceUrl = requiredEnv('SUPABASE_MEDIA_SOURCE_URL');
  const sourceKey = requiredEnv('SUPABASE_MEDIA_SOURCE_SERVICE_ROLE_KEY');
  const targetUrl = requiredEnv('SUPABASE_MEDIA_TARGET_URL');
  const targetKey = requiredEnv('SUPABASE_MEDIA_TARGET_SERVICE_ROLE_KEY');
  const sourceHost = new URL(sourceUrl).host;
  const targetHost = new URL(targetUrl).host;
  if (sourceHost === targetHost) {
    throw new Error('O Supabase de origem e o de teste precisam ser projetos diferentes. Nenhum dado foi alterado.');
  }

  const source = createClient(sourceUrl, sourceKey, {
    auth: { autoRefreshToken: false, persistSession: false }
  });
  const target = createClient(targetUrl, targetKey, {
    auth: { autoRefreshToken: false, persistSession: false }
  });
  const { client: r2, settings } = createR2Client();
  const images = (await Promise.all(BUCKETS.map((bucket) => listImages(source, bucket)))).flat();
  const urlMap = new Map(images.map((image) => [
    `${image.bucket}/${image.path}`,
    publicUrl(settings.publicBaseUrl, `${image.bucket}/${image.path}`)
  ]));
  const rewriter = makeUrlRewriter(sourceUrl, urlMap);
  const pendingUpdates: Array<{ table: string; key: string; value: unknown; patch: Row }> = [];
  let changedRows = 0;
  let copiedBytes = 0;
  const expectedBytes = images.reduce((total, image) => total + image.size, 0);

  for (const plan of collectTablePlans(target)) {
    const rows = await readRows(plan.client, plan.table, plan.columns, plan.order);
    for (const row of rows) {
      const patch: Row = {};
      for (const field of plan.fields) {
        const nextValue = rewriter.rewrite(row[field]);
        if (JSON.stringify(nextValue) !== JSON.stringify(row[field])) patch[field] = nextValue;
      }
      if (Object.keys(patch).length === 0) continue;
      changedRows += 1;
      pendingUpdates.push({ table: plan.table, key: plan.key, value: row[plan.key], patch });
    }
  }

  if (applying) {
    for (const image of images) {
      const { data, error } = await source.storage.from(image.bucket).download(image.path);
      if (error) throw new Error(`Falha ao baixar ${image.bucket}/${image.path}: ${error.message}`);
      const body = Buffer.from(await data.arrayBuffer());
      await r2.send(new PutObjectCommand({
        Bucket: settings.bucket,
        Key: `${image.bucket}/${image.path}`,
        Body: body,
        ContentType: image.contentType,
        CacheControl: 'public, max-age=31536000, immutable'
      }));
      copiedBytes += body.byteLength;
    }

    for (const update of pendingUpdates) {
      const { error } = await target.from(update.table)
        .update(update.patch)
        .eq(update.key, update.value);
      if (error) throw new Error(`Falha ao atualizar ${update.table}: ${error.message}`);
    }
  }

  console.log(`Modo: ${applying ? 'APLICAR' : 'simulação (nenhum arquivo ou registro alterado)'}`);
  console.log(`Imagens encontradas na origem: ${images.length}`);
  console.log(`Tamanho total das imagens: ${applying ? copiedBytes : expectedBytes} bytes`);
  console.log(`Registros do Supabase de teste que serão/foram atualizados: ${changedRows}`);
  console.log(`Referências de imagem sem arquivo correspondente no Storage de origem: ${rewriter.unmatchedReferences}`);
  if (rewriter.unmatchedReferences > 0) {
    console.warn('Revise as referências não correspondidas antes de apagar qualquer arquivo antigo.');
  }
  if (!applying) console.log('Após revisar este resultado, rode novamente com --apply para copiar e atualizar.');
  console.log('Os arquivos antigos do Supabase não são excluídos por este script.');
}

main().catch((error: unknown) => {
  console.error('Migração de imagens interrompida:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
