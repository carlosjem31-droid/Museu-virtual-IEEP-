import type { Request, Response } from 'express';
import { randomUUID } from 'node:crypto';
import { createTursoClient } from './turso';
import { getAuthenticatedUser, type AuthUser } from './auth';

type DbRow = Record<string, unknown>;
type Filter = { column: string; operator: 'eq' | 'ilike'; value: unknown };
type SqlValue = string | number | null;

const tableDefinitions: Record<string, { columns: string[]; primaryKey: string[]; jsonColumns?: string[]; booleanColumns?: string[] }> = {
  acessos_administrativos: {
    columns: ['id', 'nome', 'email', 'funcao', 'permissoes', 'situacao', 'ultimo_acesso'],
    primaryKey: ['id'],
    jsonColumns: ['permissoes']
  },
  artefatos_acervo: {
    columns: ['id', 'dados', 'atualizado_em'],
    primaryKey: ['id'],
    jsonColumns: ['dados']
  },
  configuracoes_site: {
    columns: ['chave', 'valor', 'publico', 'atualizado_em'],
    primaryKey: ['chave'],
    jsonColumns: ['valor'],
    booleanColumns: ['publico']
  },
  conteudos_textuais_site: { columns: ['chave', 'valor', 'atualizado_em'], primaryKey: ['chave'] },
  depoimentos: { columns: ['id', 'autor', 'vinculo_com_ieep', 'relato', 'situacao', 'data_registro', 'criado_em'], primaryKey: ['id'] },
  diretores_historicos: { columns: ['id', 'nome', 'periodo', 'biografia', 'imagem'], primaryKey: ['id'] },
  marcos_historicos: { columns: ['id', 'ano', 'titulo', 'etiqueta', 'descricao', 'imagem', 'citacao', 'ordem', 'legenda_imagem'], primaryKey: ['id'] },
  mulheres_ieepeanas: { columns: ['id', 'nome', 'atuacao', 'periodo', 'biografia', 'imagem'], primaryKey: ['id'] },
  projeto_visibilidade: {
    columns: ['id', 'titulo', 'legenda', 'tipo_midia', 'url', 'imagem_url', 'data_acontecimento', 'ordem', 'ativo', 'criado_em', 'atualizado_em'],
    primaryKey: ['id'],
    booleanColumns: ['ativo']
  },
  registros_site: { columns: ['tipo_conteudo', 'id_registro', 'ordem', 'dados', 'atualizado_em'], primaryKey: ['tipo_conteudo', 'id_registro'], jsonColumns: ['dados'] },
  salas_virtuais: {
    columns: ['id', 'nome', 'categoria', 'imagem', 'descricao', 'pontos_interativos', 'imagem_historica', 'ano_historico', 'detalhes_historicos', 'prompt_ia', 'elementos_historicos'],
    primaryKey: ['id'],
    jsonColumns: ['pontos_interativos', 'elementos_historicos']
  },
  site_content_revision: { columns: ['id', 'updated_at'], primaryKey: ['id'], booleanColumns: ['id'] },
  videos_acervo: { columns: ['id', 'titulo', 'descricao', 'caminho_arquivo', 'criado_em'], primaryKey: ['id'] }
};

const publicReadTables = new Set([
  'artefatos_acervo',
  'depoimentos',
  'mulheres_ieepeanas',
  'marcos_historicos',
  'salas_virtuais',
  'diretores_historicos',
  'videos_acervo',
  'projeto_visibilidade',
  'configuracoes_site',
  'conteudos_textuais_site'
]);

function sendError(res: Response, status: number, message: string) {
  return res.status(status).json({ error: message });
}

function parseBody(req: Request) {
  const body: unknown = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  return body as Record<string, unknown>;
}

function validateFilters(value: unknown, columns: string[]): Filter[] | null {
  if (!Array.isArray(value)) return [];
  const filters: Filter[] = [];
  for (const item of value) {
    if (!item || typeof item !== 'object') return null;
    const filter = item as Record<string, unknown>;
    if (
      typeof filter.column !== 'string'
      || !columns.includes(filter.column)
      || (filter.operator !== 'eq' && filter.operator !== 'ilike')
    ) return null;
    filters.push({ column: filter.column, operator: filter.operator, value: filter.value });
  }
  return filters;
}

function encodeValue(column: string, value: unknown, definition: typeof tableDefinitions[string]): SqlValue {
  if (value === undefined) return null;
  if (definition.jsonColumns?.includes(column)) return JSON.stringify(value) ?? 'null';
  if (definition.booleanColumns?.includes(column)) return value === true || value === 1 || value === 'true' ? 1 : 0;
  if (value === null) return null;
  if (typeof value === 'string' || typeof value === 'number') return value;
  return String(value);
}

function decodeRow(row: Record<string, unknown>, definition: typeof tableDefinitions[string]) {
  const decoded = { ...row };
  for (const column of definition.jsonColumns || []) {
    if (typeof decoded[column] === 'string') {
      decoded[column] = JSON.parse(decoded[column] as string);
    }
  }
  for (const column of definition.booleanColumns || []) {
    if (column in decoded) decoded[column] = Boolean(decoded[column]);
  }
  return decoded;
}

async function authorize(user: AuthUser | null, operation: string, table: string, rows: DbRow[]) {
  if (operation === 'select') {
    if (table === 'acessos_administrativos') {
      return user ? null : 'Acesso negado.';
    }
    if (table === 'registros_site') {
      return user?.role === 'super_admin' ? null : 'Acesso negado.';
    }
    if (!publicReadTables.has(table)) return 'Acesso negado.';
    return null;
  }

  if (table === 'depoimentos' && operation === 'insert' && !user) {
    return rows.every((row) => row.situacao === undefined || row.situacao === 'pending')
      ? null
      : 'Depoimentos públicos precisam permanecer pendentes.';
  }
  if (!user) return 'Entre como administrador para alterar este conteúdo.';
  if (user.role === 'super_admin') return null;

  const editCollection = user.permissions.includes('Editar Acervo');
  const addArtifacts = user.permissions.includes('Adicionar Artefatos');
  if (table === 'artefatos_acervo') {
    if (operation === 'insert' && addArtifacts) return null;
    if (operation !== 'insert' && editCollection) return null;
  }
  if (table === 'videos_acervo' && operation === 'insert' && (editCollection || addArtifacts)) return null;
  if (table === 'depoimentos') return 'Somente a superadministradora pode moderar depoimentos.';
  if (['mulheres_ieepeanas', 'marcos_historicos', 'salas_virtuais', 'diretores_historicos', 'videos_acervo'].includes(table) && editCollection) {
    return null;
  }
  return 'Sua conta não tem permissão para esta alteração.';
}

function buildWhere(filters: Filter[], args: Array<string | number | null>, definition: typeof tableDefinitions[string]) {
  return filters.map((filter) => {
    args.push(filter.value == null
      ? null
      : definition.booleanColumns?.includes(filter.column)
        ? filter.value === true || filter.value === 1 || filter.value === 'true' ? 1 : 0
        : String(filter.value));
    return filter.operator === 'ilike'
      ? `LOWER(${filter.column}) LIKE LOWER(?)`
      : `${filter.column} IS ?`;
  }).join(' AND ');
}

function normalizeRows(value: unknown): DbRow[] | null {
  const rows = Array.isArray(value) ? value : [value];
  if (!rows.length) return [];
  if (!rows.every((row) => row && typeof row === 'object' && !Array.isArray(row))) return null;
  return rows as DbRow[];
}

function addEmail(emails: Set<string>, value: unknown) {
  if (typeof value === 'string' && value.trim()) emails.add(value.trim().toLowerCase());
}

export async function handleDataApi(req: Request, res: Response) {
  const body = parseBody(req);
  if (!body || typeof body.table !== 'string' || typeof body.operation !== 'string') {
    return sendError(res, 400, 'Solicitação de banco inválida.');
  }

  const { table, operation } = body;
  const definition = tableDefinitions[table];
  if (!definition) return sendError(res, 400, 'Tabela não permitida.');
  if (!['select', 'insert', 'upsert', 'update', 'delete'].includes(operation)) {
    return sendError(res, 400, 'Operação não permitida.');
  }

  const columns = body.columns === '*' || body.columns === undefined
    ? definition.columns
    : typeof body.columns === 'string'
      ? body.columns.split(',').map((column) => column.trim())
      : [];
  if (!columns.length || columns.some((column) => !definition.columns.includes(column))) {
    return sendError(res, 400, 'Colunas inválidas.');
  }

  const filters = validateFilters(body.filters, definition.columns);
  if (!filters) return sendError(res, 400, 'Filtros inválidos.');
  const user = await getAuthenticatedUser(req);
  const rows = normalizeRows(body.values);
  const authorizationRows = rows || [];
  const denied = await authorize(user, operation, table, authorizationRows);
  if (denied) return sendError(res, user ? 403 : (operation === 'select' ? 403 : 401), denied);

  if (operation === 'select' && table === 'depoimentos' && !user) {
    filters.push({ column: 'situacao', operator: 'eq', value: 'approved' });
  }
  if (operation === 'select' && table === 'acessos_administrativos' && user?.role === 'curator') {
    filters.push({ column: 'email', operator: 'ilike', value: user.email });
  }
  if (operation === 'select' && table === 'configuracoes_site' && user?.role !== 'super_admin') {
    filters.push({ column: 'publico', operator: 'eq', value: 1 });
  }
  if (operation === 'select' && table === 'projeto_visibilidade' && user?.role !== 'super_admin') {
    filters.push({ column: 'ativo', operator: 'eq', value: 1 });
  }
  if (operation === 'update' || operation === 'delete') {
    if (!filters.length) return sendError(res, 400, 'Atualizações e exclusões exigem filtro.');
  }

  const client = createTursoClient();
  try {
    const curatorEmailsToRevoke = new Set<string>();
    if (table === 'acessos_administrativos' && operation !== 'select') {
      if (operation === 'insert' || operation === 'upsert') {
        for (const row of rows || []) {
          addEmail(curatorEmailsToRevoke, row.email);
          if (typeof row.id === 'string') {
            const existing = await client.execute({ sql: 'SELECT email FROM acessos_administrativos WHERE id=?', args: [row.id] });
            addEmail(curatorEmailsToRevoke, existing.rows[0]?.email);
          }
        }
      } else {
        const lookupArgs: Array<string | number | null> = [];
        const matchingRows = await client.execute({
          sql: `SELECT email FROM acessos_administrativos WHERE ${buildWhere(filters, lookupArgs, definition)}`,
          args: lookupArgs
        });
        matchingRows.rows.forEach((row) => addEmail(curatorEmailsToRevoke, row.email));
        if (operation === 'update' && body.values && typeof body.values === 'object' && !Array.isArray(body.values)) {
          addEmail(curatorEmailsToRevoke, (body.values as DbRow).email);
        }
      }
    }

    const args: Array<string | number | null> = [];
    let resultRows: Record<string, unknown>[] = [];
    if (operation === 'select') {
      const where = filters.length ? ` WHERE ${buildWhere(filters, args, definition)}` : '';
      const orderings = Array.isArray(body.order)
        ? body.order.filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        : [];
      const orderSql = orderings.map((item) => {
        if (typeof item.column !== 'string' || !definition.columns.includes(item.column)) return null;
        return `${item.column} ${item.ascending === false ? 'DESC' : 'ASC'}`;
      }).filter((value): value is string => Boolean(value));
      const range = body.range && typeof body.range === 'object' ? body.range as Record<string, unknown> : {};
      const offset = Number.isSafeInteger(range.from) && Number(range.from) >= 0 ? Number(range.from) : 0;
      const defaultLimit = 1000;
      const limit = Number.isSafeInteger(range.to) && Number(range.to) >= offset
        ? Math.min(Number(range.to) - offset + 1, defaultLimit)
        : defaultLimit;
      args.push(limit, offset);
      const sql = `SELECT ${columns.join(',')} FROM ${table}${where}${orderSql.length ? ` ORDER BY ${orderSql.join(',')}` : ''} LIMIT ? OFFSET ?`;
      const result = await client.execute({ sql, args });
      resultRows = result.rows.map((row) => decodeRow({ ...row }, definition));
    } else {
      const validRows = rows || [];
      if (['insert', 'upsert'].includes(operation)) {
        if (!validRows.length) return sendError(res, 400, 'Nenhum registro informado.');
        for (const input of validRows) {
          const row = { ...input };
          if (Object.keys(row).some((column) => !definition.columns.includes(column))) {
            return sendError(res, 400, 'O registro contém colunas não permitidas.');
          }
          const now = new Date().toISOString();
          if (table === 'videos_acervo' && !row.id) row.id = randomUUID();
          if (['depoimentos', 'projeto_visibilidade', 'videos_acervo'].includes(table) && !row.criado_em) row.criado_em = now;
          if (['artefatos_acervo', 'configuracoes_site', 'conteudos_textuais_site', 'projeto_visibilidade'].includes(table) && !row.atualizado_em) row.atualizado_em = now;
          if (table === 'site_content_revision' && !row.id) row.id = true;
          if (table === 'site_content_revision' && !row.updated_at) row.updated_at = now;
          if (table === 'acessos_administrativos' && !row.ultimo_acesso) row.ultimo_acesso = '';
          const insertColumns = Object.keys(row).filter((column) => definition.columns.includes(column));
          if (!insertColumns.length) return sendError(res, 400, 'Registro sem colunas válidas.');
          const insertArgs = insertColumns.map((column) => encodeValue(column, row[column], definition));
          const keyColumns = definition.primaryKey;
          const updateColumns = insertColumns.filter((column) => !keyColumns.includes(column));
          const conflict = operation === 'upsert'
            ? body.ignoreDuplicates === true || updateColumns.length === 0
              ? ` ON CONFLICT (${keyColumns.join(',')}) DO NOTHING`
              : ` ON CONFLICT (${keyColumns.join(',')}) DO UPDATE SET ${updateColumns.map((column) => `${column}=excluded.${column}`).join(',')}`
            : '';
          await client.execute({
            sql: `INSERT INTO ${table} (${insertColumns.join(',')}) VALUES (${insertColumns.map(() => '?').join(',')})${conflict}`,
            args: insertArgs
          });
        }
      } else {
        const where = ` WHERE ${buildWhere(filters, args, definition)}`;
        if (operation === 'update') {
          const values = body.values && typeof body.values === 'object' && !Array.isArray(body.values)
            ? body.values as DbRow
            : {};
          if (Object.keys(values).some((column) => !definition.columns.includes(column))) {
            return sendError(res, 400, 'A atualização contém colunas não permitidas.');
          }
          const updateValues = { ...values };
          const timestampColumn = definition.columns.includes('atualizado_em')
            ? 'atualizado_em'
            : definition.columns.includes('updated_at')
              ? 'updated_at'
              : null;
          if (timestampColumn && !(timestampColumn in updateValues)) updateValues[timestampColumn] = new Date().toISOString();
          const updateColumns = Object.keys(updateValues).filter((column) => definition.columns.includes(column));
          if (!updateColumns.length) return sendError(res, 400, 'Nenhuma coluna válida para atualizar.');
          const updateArgs = updateColumns.map((column) => encodeValue(column, updateValues[column], definition));
          const updateResult = await client.execute({
            sql: `UPDATE ${table} SET ${updateColumns.map((column) => `${column}=?`).join(',')}${where}`,
            args: [...updateArgs, ...args]
          });
          if (body.returning === true) {
            const readArgs: Array<string | number | null> = [];
            const result = await client.execute({
              sql: `SELECT ${columns.join(',')} FROM ${table} WHERE ${buildWhere(filters, readArgs, definition)}`,
              args: readArgs
            });
            resultRows = result.rows.map((row) => decodeRow({ ...row }, definition));
          }
          if (body.single && updateResult.rowsAffected === 0) resultRows = [];
        } else {
          if (body.returning === true) {
            const beforeDelete = await client.execute({
              sql: `SELECT ${columns.join(',')} FROM ${table}${where}`,
              args: [...args]
            });
            resultRows = beforeDelete.rows.map((row) => decodeRow({ ...row }, definition));
          }
          await client.execute({ sql: `DELETE FROM ${table}${where}`, args });
        }
      }
    }

    for (const email of curatorEmailsToRevoke) {
      await client.execute({
        sql: `DELETE FROM auth_sessions
              WHERE user_id IN (SELECT id FROM auth_users WHERE role='curator' AND LOWER(email)=?)`,
        args: [email]
      });
    }

    const single = body.single === true;
    if (single) {
      if (resultRows.length > 1) return sendError(res, 406, 'A consulta retornou mais de um registro.');
      return res.json({ data: resultRows[0] || null, error: null });
    }
    return res.json({ data: resultRows, error: null });
  } catch (error) {
    console.error('[Turso data API]', error);
    return sendError(res, 500, 'Não foi possível processar a consulta do banco.');
  } finally {
    client.close();
  }
}
