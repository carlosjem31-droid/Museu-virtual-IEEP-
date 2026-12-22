import dotenv from 'dotenv';
import { createClient as createSupabaseClient, type SupabaseClient } from '@supabase/supabase-js';
import { createTursoClient } from '../server/turso';

dotenv.config({ path: ['.env.local', '.env'] });

const targetUrl = process.env.VITE_SUPABASE_URL?.trim();
const migrationKey = process.env.SUPABASE_MIGRATION_KEY?.trim();

function requiredValue(name: string, value: string | undefined) {
  if (!value) throw new Error(`Configure ${name} no .env.local da cópia Turso.`);
  return value;
}

async function readTable(
  supabase: SupabaseClient,
  table: string,
  columns = '*'
) {
  const rows: Record<string, unknown>[] = [];
  const pageSize = 1000;
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase
      .from(table)
      .select(columns)
      .range(from, from + pageSize - 1);
    if (error) throw new Error(`Falha ao ler ${table}: ${error.message}`);
    if (!data?.length) break;
    for (const row of data as unknown[]) {
      if (typeof row === 'object' && row !== null && !Array.isArray(row)) {
        rows.push(row as Record<string, unknown>);
      }
    }
    if (data.length < pageSize) break;
  }
  return rows;
}

function text(value: unknown) {
  return value == null ? null : String(value);
}

function integer(value: unknown) {
  if (value == null || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function booleanValue(value: unknown) {
  return value === true || value === 'true' || value === 1 ? 1 : 0;
}

function jsonText(value: unknown) {
  return value == null ? null : JSON.stringify(value);
}

async function main() {
  const supabaseUrl = requiredValue('VITE_SUPABASE_URL', targetUrl);
  const sourceKey = requiredValue('SUPABASE_MIGRATION_KEY', migrationKey);
  const supabase = createSupabaseClient(supabaseUrl, sourceKey, {
    auth: { autoRefreshToken: false, persistSession: false }
  });
  const turso = createTursoClient();

  await turso.batch([
    `CREATE TABLE IF NOT EXISTS acessos_administrativos (id TEXT PRIMARY KEY, nome TEXT NOT NULL, email TEXT NOT NULL, funcao TEXT NOT NULL, permissoes TEXT NOT NULL DEFAULT '[]', situacao TEXT NOT NULL, ultimo_acesso TEXT NOT NULL DEFAULT '')`,
    `CREATE TABLE IF NOT EXISTS artefatos_acervo (id TEXT PRIMARY KEY, dados TEXT NOT NULL, atualizado_em TEXT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS configuracoes_site (chave TEXT PRIMARY KEY, valor TEXT NOT NULL, publico INTEGER NOT NULL DEFAULT 0, atualizado_em TEXT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS conteudos_textuais_site (chave TEXT PRIMARY KEY, valor TEXT NOT NULL, atualizado_em TEXT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS depoimentos (id TEXT PRIMARY KEY, autor TEXT NOT NULL, vinculo_com_ieep TEXT NOT NULL, relato TEXT NOT NULL, situacao TEXT NOT NULL DEFAULT 'pending', data_registro TEXT NOT NULL, criado_em TEXT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS diretores_historicos (id TEXT PRIMARY KEY, nome TEXT NOT NULL, periodo TEXT NOT NULL DEFAULT '', biografia TEXT NOT NULL DEFAULT '', imagem TEXT NOT NULL DEFAULT '')`,
    `CREATE TABLE IF NOT EXISTS marcos_historicos (id TEXT PRIMARY KEY, ano TEXT NOT NULL, titulo TEXT NOT NULL, etiqueta TEXT NOT NULL DEFAULT '', descricao TEXT NOT NULL, imagem TEXT NOT NULL DEFAULT '', citacao TEXT NOT NULL DEFAULT '', ordem INTEGER NOT NULL DEFAULT 0, legenda_imagem TEXT NOT NULL DEFAULT '')`,
    `CREATE TABLE IF NOT EXISTS mulheres_ieepeanas (id TEXT PRIMARY KEY, nome TEXT NOT NULL, atuacao TEXT NOT NULL, periodo TEXT NOT NULL DEFAULT '', biografia TEXT NOT NULL, imagem TEXT NOT NULL DEFAULT '')`,
    `CREATE TABLE IF NOT EXISTS projeto_visibilidade (id TEXT PRIMARY KEY, titulo TEXT NOT NULL, legenda TEXT NOT NULL DEFAULT '', tipo_midia TEXT NOT NULL DEFAULT 'foto', url TEXT NOT NULL DEFAULT '', imagem_url TEXT NOT NULL DEFAULT '', data_acontecimento TEXT, ordem INTEGER NOT NULL DEFAULT 0, ativo INTEGER NOT NULL DEFAULT 1, criado_em TEXT NOT NULL, atualizado_em TEXT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS registros_site (tipo_conteudo TEXT NOT NULL, id_registro TEXT NOT NULL, ordem INTEGER NOT NULL DEFAULT 0, dados TEXT NOT NULL, atualizado_em TEXT NOT NULL, PRIMARY KEY (tipo_conteudo, id_registro))`,
    `CREATE TABLE IF NOT EXISTS salas_virtuais (id TEXT PRIMARY KEY, nome TEXT NOT NULL, categoria TEXT NOT NULL DEFAULT '', imagem TEXT NOT NULL DEFAULT '', descricao TEXT NOT NULL DEFAULT '', pontos_interativos TEXT NOT NULL DEFAULT '[]', imagem_historica TEXT, ano_historico INTEGER, detalhes_historicos TEXT, prompt_ia TEXT, elementos_historicos TEXT NOT NULL DEFAULT '[]')`,
    `CREATE TABLE IF NOT EXISTS site_content_revision (id INTEGER PRIMARY KEY CHECK (id = 1), updated_at TEXT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS videos_acervo (id TEXT PRIMARY KEY, titulo TEXT NOT NULL, descricao TEXT NOT NULL DEFAULT '', caminho_arquivo TEXT NOT NULL UNIQUE, criado_em TEXT NOT NULL)`
  ]);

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

  for (const table of tables) {
    const rows = await readTable(supabase, table);
    let inserted = 0;
    for (const row of rows) {
      let statement: string;
      let args: Array<string | number | null> = [];
      if (table === 'acessos_administrativos') {
        statement = `INSERT OR REPLACE INTO acessos_administrativos (id,nome,email,funcao,permissoes,situacao,ultimo_acesso) VALUES (?,?,?,?,?,?,?)`;
        args = [text(row.id), text(row.nome), text(row.email), text(row.funcao), jsonText(row.permissoes), text(row.situacao), text(row.ultimo_acesso)];
      } else if (table === 'artefatos_acervo') {
        statement = `INSERT OR REPLACE INTO artefatos_acervo (id,dados,atualizado_em) VALUES (?,?,?)`;
        args = [text(row.id), jsonText(row.dados), text(row.atualizado_em)];
      } else if (table === 'configuracoes_site') {
        statement = `INSERT OR REPLACE INTO configuracoes_site (chave,valor,publico,atualizado_em) VALUES (?,?,?,?)`;
        args = [text(row.chave), jsonText(row.valor), booleanValue(row.publico), text(row.atualizado_em)];
      } else if (table === 'conteudos_textuais_site') {
        statement = `INSERT OR REPLACE INTO conteudos_textuais_site (chave,valor,atualizado_em) VALUES (?,?,?)`;
        args = [text(row.chave), text(row.valor), text(row.atualizado_em)];
      } else if (table === 'depoimentos') {
        statement = `INSERT OR REPLACE INTO depoimentos (id,autor,vinculo_com_ieep,relato,situacao,data_registro,criado_em) VALUES (?,?,?,?,?,?,?)`;
        args = [text(row.id), text(row.autor), text(row.vinculo_com_ieep), text(row.relato), text(row.situacao), text(row.data_registro), text(row.criado_em)];
      } else if (table === 'diretores_historicos') {
        statement = `INSERT OR REPLACE INTO diretores_historicos (id,nome,periodo,biografia,imagem) VALUES (?,?,?,?,?)`;
        args = [text(row.id), text(row.nome), text(row.periodo), text(row.biografia), text(row.imagem)];
      } else if (table === 'marcos_historicos') {
        statement = `INSERT OR REPLACE INTO marcos_historicos (id,ano,titulo,etiqueta,descricao,imagem,citacao,ordem,legenda_imagem) VALUES (?,?,?,?,?,?,?,?,?)`;
        args = [text(row.id), text(row.ano), text(row.titulo), text(row.etiqueta), text(row.descricao), text(row.imagem), text(row.citacao), integer(row.ordem), text(row.legenda_imagem)];
      } else if (table === 'mulheres_ieepeanas') {
        statement = `INSERT OR REPLACE INTO mulheres_ieepeanas (id,nome,atuacao,periodo,biografia,imagem) VALUES (?,?,?,?,?,?)`;
        args = [text(row.id), text(row.nome), text(row.atuacao), text(row.periodo), text(row.biografia), text(row.imagem)];
      } else if (table === 'projeto_visibilidade') {
        statement = `INSERT OR REPLACE INTO projeto_visibilidade (id,titulo,legenda,tipo_midia,url,imagem_url,data_acontecimento,ordem,ativo,criado_em,atualizado_em) VALUES (?,?,?,?,?,?,?,?,?,?,?)`;
        args = [text(row.id), text(row.titulo), text(row.legenda), text(row.tipo_midia), text(row.url), text(row.imagem_url), text(row.data_acontecimento), integer(row.ordem), booleanValue(row.ativo), text(row.criado_em), text(row.atualizado_em)];
      } else if (table === 'registros_site') {
        statement = `INSERT OR REPLACE INTO registros_site (tipo_conteudo,id_registro,ordem,dados,atualizado_em) VALUES (?,?,?,?,?)`;
        args = [text(row.tipo_conteudo), text(row.id_registro), integer(row.ordem), jsonText(row.dados), text(row.atualizado_em)];
      } else if (table === 'salas_virtuais') {
        statement = `INSERT OR REPLACE INTO salas_virtuais (id,nome,categoria,imagem,descricao,pontos_interativos,imagem_historica,ano_historico,detalhes_historicos,prompt_ia,elementos_historicos) VALUES (?,?,?,?,?,?,?,?,?,?,?)`;
        args = [text(row.id), text(row.nome), text(row.categoria), text(row.imagem), text(row.descricao), jsonText(row.pontos_interativos), text(row.imagem_historica), integer(row.ano_historico), text(row.detalhes_historicos), text(row.prompt_ia), jsonText(row.elementos_historicos)];
      } else if (table === 'site_content_revision') {
        statement = `INSERT OR REPLACE INTO site_content_revision (id,updated_at) VALUES (?,?)`;
        args = [1, text(row.updated_at)];
      } else {
        statement = `INSERT OR REPLACE INTO videos_acervo (id,titulo,descricao,caminho_arquivo,criado_em) VALUES (?,?,?,?,?)`;
        args = [text(row.id), text(row.titulo), text(row.descricao), text(row.caminho_arquivo), text(row.criado_em)];
      }
      await turso.execute(statement, args);
      inserted += 1;
    }
    console.log(`${table}: ${inserted}`);
  }

  turso.close();
  console.log('Migração inicial Turso concluída.');
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
