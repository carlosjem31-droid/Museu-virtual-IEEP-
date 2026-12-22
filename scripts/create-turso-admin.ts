import { randomUUID } from 'node:crypto';
import { stdin, stdout } from 'node:process';
import dotenv from 'dotenv';
import { createTursoClient } from '../server/turso';
import { ensureAuthSchema, hashPassword } from '../server/auth';

dotenv.config({ path: ['.env.local', '.env'] });

const SUPER_ADMIN_EMAILS = new Set(['joana@ieep.com', 'carlosufo1231@gmail.com']);

async function readHidden(label: string) {
  if (!stdin.isTTY || typeof stdin.setRawMode !== 'function') {
    throw new Error('Execute este comando em um terminal interativo para digitar a senha sem exibi-la.');
  }
  stdout.write(label);
  stdin.setRawMode(true);
  stdin.resume();
  stdin.setEncoding('utf8');
  let value = '';
  return new Promise<string>((resolve, reject) => {
    const cleanup = () => {
      stdin.setRawMode(false);
      stdin.pause();
      stdin.removeListener('data', onData);
    };
    const onData = (chunk: string) => {
      for (const character of chunk) {
        if (character === '\u0003') {
          cleanup();
          stdout.write('\n');
          reject(new Error('Operação cancelada.'));
          return;
        }
        if (character === '\r' || character === '\n') {
          cleanup();
          stdout.write('\n');
          resolve(value);
          return;
        }
        if (character === '\u007f' || character === '\b') {
          value = value.slice(0, -1);
        } else {
          value += character;
        }
      }
    };
    stdin.on('data', onData);
  });
}

async function main() {
  const args = new Map<string, string>();
  for (let index = 2; index < process.argv.length; index += 2) {
    const key = process.argv[index];
    const value = process.argv[index + 1];
    if (key?.startsWith('--') && value) args.set(key.slice(2), value);
  }
  const email = (args.get('email') || '').trim().toLowerCase();
  const role = args.get('role');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || (role !== 'super_admin' && role !== 'curator')) {
    throw new Error('Uso: npm run create:turso-admin -- --email EMAIL --role super_admin|curator');
  }
  if (role === 'super_admin' && !SUPER_ADMIN_EMAILS.has(email)) {
    throw new Error('A criação de superadmin está restrita aos e-mails previamente autorizados.');
  }

  await ensureAuthSchema();
  const password = await readHidden('Nova senha (mínimo 12 caracteres): ');
  const confirmation = await readHidden('Confirme a senha: ');
  if (password.length < 12 || password.length > 1024) throw new Error('A senha precisa ter de 12 a 1024 caracteres.');
  if (password !== confirmation) throw new Error('As senhas não conferem.');

  const client = createTursoClient();
  try {
    let permissions: string[] = [];
    if (role === 'curator') {
      const access = await client.execute({
        sql: 'SELECT permissoes,situacao FROM acessos_administrativos WHERE email=? COLLATE NOCASE LIMIT 1',
        args: [email]
      });
      const row = access.rows[0];
      if (!row || row.situacao !== 'Ativo') {
        throw new Error('Cadastre primeiro o curador como Ativo no painel, depois execute novamente este comando.');
      }
      const parsed: unknown = JSON.parse(String(row.permissoes || '[]'));
      permissions = Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
    }

    await client.execute({
      sql: `INSERT INTO auth_users (id,email,password_hash,role,permissions,active,created_at) VALUES (?,?,?,?,?,?,?)
            ON CONFLICT(email) DO UPDATE SET password_hash=excluded.password_hash,role=excluded.role,
              permissions=excluded.permissions,active=excluded.active`,
      args: [randomUUID(), email, await hashPassword(password), role, JSON.stringify(permissions), 1, new Date().toISOString()]
    });
    console.log(`Conta ${role} criada ou atualizada para ${email}. A senha não foi exibida nem armazenada em texto aberto.`);
  } finally {
    client.close();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Falha ao criar a conta.');
  process.exitCode = 1;
});
