import { createClient, type Client } from '@libsql/client';

export function createTursoClient(): Client {
  const url = process.env.DATABSEURLTURSO?.trim();
  const authToken = process.env.TURSO_AUTH_TOKEN?.trim();
  if (!url) throw new Error('DATABSEURLTURSO não está configurada.');
  if (!authToken) throw new Error('TURSO_AUTH_TOKEN não está configurada.');
  return createClient({ url, authToken });
}
