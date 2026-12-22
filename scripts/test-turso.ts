import dotenv from 'dotenv';
import { createTursoClient } from '../server/turso';

dotenv.config({ path: ['.env.local', '.env'] });

async function main() {
  const client = createTursoClient();
  const result = await client.execute('SELECT 1 AS ok');
  if (result.rows[0]?.ok !== 1) throw new Error('O Turso não respondeu ao teste.');
  console.log('Conexão Turso: OK');
  client.close();
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
