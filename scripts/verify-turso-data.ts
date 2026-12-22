import dotenv from 'dotenv';
import { createTursoClient } from '../server/turso';

dotenv.config({ path: ['.env.local', '.env'] });

const tables = [
  'acessos_administrativos',
  'artefatos_acervo',
  'configuracoes_site',
  'conteudos_textuais_site',
  'depoimentos',
  'diretores_historicos',
  'marcos_historicos',
  'mulheres_ieepeanas',
  'projeto_visibilidade',
  'registros_site',
  'salas_virtuais',
  'site_content_revision',
  'videos_acervo'
];

async function main() {
  const client = createTursoClient();
  let total = 0;
  for (const table of tables) {
    const result = await client.execute(`SELECT COUNT(*) AS count FROM ${table}`);
    const count = Number(result.rows[0]?.count || 0);
    total += count;
    console.log(`${table}: ${count}`);
  }
  console.log(`Total de registros: ${total}`);
  client.close();
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
