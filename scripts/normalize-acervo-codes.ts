import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config({ path: ['.env.local', '.env'] });

const targetUrl = process.env.SUPABASE_MEDIA_TARGET_URL?.trim();
const targetKey = process.env.SUPABASE_MEDIA_TARGET_SERVICE_ROLE_KEY?.trim();
const applying = process.argv.includes('--apply');

const prefixes: Record<string, string> = {
  'Documento': 'DOC',
  'Objeto': 'OBJ',
  'Vídeo': 'VID',
  'Foto': 'FOTO',
  'Foto de Alunos': 'FALU',
  'Mobiliário': 'MOB',
  'Laboratório': 'LAB',
  'Espaço Físico': 'ESP',
  'Formatura': 'FORM'
};

function isRow(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function dateValue(value: unknown) {
  if (typeof value !== 'string') return '';
  return value;
}

async function main() {
  if (!targetUrl || !targetKey) {
    throw new Error('Configure SUPABASE_MEDIA_TARGET_URL e SUPABASE_MEDIA_TARGET_SERVICE_ROLE_KEY no .env.local.');
  }

  const target = createClient(targetUrl, targetKey, {
    auth: { autoRefreshToken: false, persistSession: false }
  });
  const { data, error } = await target
    .from('artefatos_acervo')
    .select('id,dados')
    .order('id');
  if (error) throw error;

  const usedByPrefix = new Map<string, Set<number>>();
  const planned = new Map<string, { prefix: string; sequence: number; code: string }>();
  const rows = (data || []).filter(isRow);

  for (const row of rows) {
    const dados = row.dados;
    if (!isRow(dados)) continue;
    const type = typeof dados.type === 'string' ? dados.type : '';
    const prefix = prefixes[type];
    if (!prefix) continue;
    const code = typeof dados.code === 'string' ? dados.code : '';
    const match = code.match(new RegExp(`^${prefix}-(\\d{3,})-IEEP$`, 'i'));
    if (!match) continue;
    const used = usedByPrefix.get(prefix) || new Set<number>();
    used.add(Number(match[1]));
    usedByPrefix.set(prefix, used);
  }

  const sorted = [...rows].sort((left, right) => {
    const leftDados = isRow(left.dados) ? left.dados : {};
    const rightDados = isRow(right.dados) ? right.dados : {};
    const leftDate = dateValue(leftDados.registrationDate);
    const rightDate = dateValue(rightDados.registrationDate);
    if (leftDate && rightDate && leftDate !== rightDate) return leftDate.localeCompare(rightDate, 'pt-BR');
    return String(left.id).localeCompare(String(right.id), 'pt-BR');
  });

  let changed = 0;
  for (const row of sorted) {
    const dados = row.dados;
    if (!isRow(dados)) continue;
    const type = typeof dados.type === 'string' ? dados.type : '';
    const prefix = prefixes[type];
    if (!prefix) continue;
    const oldCode = typeof dados.code === 'string' ? dados.code : '';
    if (new RegExp(`^${prefix}-\\d{3,}-IEEP$`, 'i').test(oldCode)) continue;

    const used = usedByPrefix.get(prefix) || new Set<number>();
    let sequence = 1;
    while (used.has(sequence)) sequence += 1;
    used.add(sequence);
    usedByPrefix.set(prefix, used);
    const code = `${prefix}-${String(sequence).padStart(3, '0')}-IEEP`;
    planned.set(String(row.id), { prefix, sequence, code });
    changed += 1;

    if (applying) {
      const nextDados = { ...dados, code };
      const { error: updateError } = await target
        .from('artefatos_acervo')
        .update({ dados: nextDados })
        .eq('id', row.id);
      if (updateError) throw updateError;
    }
  }

  console.log(`Modo: ${applying ? 'APLICAR' : 'simulação (nenhum registro alterado)'}`);
  console.log(`Registros do Acervo encontrados: ${rows.length}`);
  console.log(`Códigos que serão/foram padronizados: ${changed}`);
  for (const [prefix, used] of usedByPrefix) {
    const values = [...used].sort((left, right) => left - right);
    if (values.length) console.log(`${prefix}: ${values.length} código(s) em uso`);
  }
  if (!applying) console.log('Após revisar, execute novamente com --apply.');
}

main().catch((error: unknown) => {
  console.error('Padronização interrompida:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
