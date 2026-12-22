import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import type { Request, Response } from 'express';
import { createTursoClient } from './turso';

const scrypt = promisify(scryptCallback);
const SESSION_COOKIE = 'museum_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

export interface AuthUser {
  id: string;
  email: string;
  role: 'super_admin' | 'curator';
  permissions: string[];
  emailConfirmedAt: string;
}

type AuthRequest = Pick<Request, 'headers'>;

function digest(value: string) {
  return createHash('sha256').update(value).digest('hex');
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex');
  const key = await scrypt(password, salt, 64) as Buffer;
  return `scrypt$${salt}$${key.toString('hex')}`;
}

export async function verifyPassword(password: string, storedHash: string) {
  const [algorithm, salt, keyHex] = storedHash.split('$');
  if (algorithm !== 'scrypt' || !/^[a-f0-9]{32}$/i.test(salt || '') || !/^[a-f0-9]{128}$/i.test(keyHex || '')) return false;
  const expected = Buffer.from(keyHex, 'hex');
  const actual = await scrypt(password, salt, expected.length) as Buffer;
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export async function ensureAuthSchema() {
  const client = createTursoClient();
  try {
    await client.batch([
      `CREATE TABLE IF NOT EXISTS auth_users (id TEXT PRIMARY KEY, email TEXT COLLATE NOCASE NOT NULL UNIQUE, password_hash TEXT NOT NULL, role TEXT NOT NULL CHECK (role IN ('super_admin','curator')), permissions TEXT NOT NULL DEFAULT '[]', active INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL)`,
      `CREATE TABLE IF NOT EXISTS auth_sessions (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE, expires_at TEXT NOT NULL, created_at TEXT NOT NULL)`,
      `CREATE INDEX IF NOT EXISTS auth_sessions_user_idx ON auth_sessions(user_id)`,
      `CREATE TABLE IF NOT EXISTS auth_login_attempts (attempt_key TEXT PRIMARY KEY, attempts INTEGER NOT NULL, window_started_at TEXT NOT NULL)`
    ]);
  } finally {
    client.close();
  }
}

function parseCookies(header: string | undefined) {
  const cookies = new Map<string, string>();
  for (const part of (header || '').split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    const key = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (key) {
      try {
        cookies.set(key, decodeURIComponent(value));
      } catch {
        continue;
      }
    }
  }
  return cookies;
}

export async function getAuthenticatedUser(req: AuthRequest): Promise<AuthUser | null> {
  const token = parseCookies(req.headers.cookie).get(SESSION_COOKIE);
  if (!token) return null;

  const client = createTursoClient();
  try {
    const result = await client.execute({
      sql: `SELECT u.id, u.email, u.role,
                   CASE WHEN u.role='curator' AND a.permissoes IS NOT NULL THEN a.permissoes ELSE u.permissions END AS permissions
            FROM auth_sessions s JOIN auth_users u ON u.id=s.user_id
            LEFT JOIN acessos_administrativos a ON LOWER(a.email)=LOWER(u.email) AND a.situacao='Ativo'
            WHERE s.token_hash=? AND s.expires_at > ? AND u.active=1
              AND (u.role='super_admin' OR (a.id IS NOT NULL AND a.situacao='Ativo'))`,
      args: [digest(token), new Date().toISOString()]
    });
    const row = result.rows[0];
    if (!row) return null;
    const parsed: unknown = JSON.parse(String(row.permissions || '[]'));
    if (!Array.isArray(parsed) || !parsed.every((item) => typeof item === 'string')) {
      throw new Error('As permissões da conta administrativa estão inválidas.');
    }
    const permissions = parsed as string[];
    return {
      id: String(row.id),
      email: String(row.email),
      role: row.role === 'super_admin' ? 'super_admin' : 'curator',
      permissions,
      emailConfirmedAt: new Date().toISOString()
    };
  } finally {
    client.close();
  }
}

export async function requireAuthenticatedUser(req: AuthRequest) {
  const user = await getAuthenticatedUser(req);
  if (!user) throw Object.assign(new Error('Entre novamente para continuar.'), { statusCode: 401 });
  return user;
}

export function isSuperAdmin(user: AuthUser | null | undefined) {
  return user?.role === 'super_admin';
}

export async function createSession(userId: string, req: Request, res: Response) {
  const token = randomBytes(32).toString('base64url');
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_SECONDS * 1000);
  const client = createTursoClient();
  try {
    await client.execute({
      sql: 'INSERT INTO auth_sessions (token_hash,user_id,expires_at,created_at) VALUES (?,?,?,?)',
      args: [digest(token), userId, expiresAt.toISOString(), now.toISOString()]
    });
  } finally {
    client.close();
  }
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_TTL_SECONDS}${secure}`
  );
  const user = await getAuthenticatedUser({ headers: { ...req.headers, cookie: `${SESSION_COOKIE}=${encodeURIComponent(token)}` } });
  if (!user) {
    await clientCleanupSession(digest(token));
    res.setHeader('Set-Cookie', `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`);
  }
  return user;
}

async function clientCleanupSession(tokenHash: string) {
  const client = createTursoClient();
  try {
    await client.execute({ sql: 'DELETE FROM auth_sessions WHERE token_hash=?', args: [tokenHash] });
  } finally {
    client.close();
  }
}

export async function destroySession(req: Request, res: Response) {
  const token = parseCookies(req.headers.cookie).get(SESSION_COOKIE);
  if (token) {
    const client = createTursoClient();
    try {
      await client.execute({ sql: 'DELETE FROM auth_sessions WHERE token_hash=?', args: [digest(token)] });
    } finally {
      client.close();
    }
  }
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`);
}

export async function checkLoginRateLimit(key: string) {
  const client = createTursoClient();
  const now = Date.now();
  const windowStartedAt = new Date(now - 15 * 60 * 1000).toISOString();
  try {
    await client.execute({ sql: 'DELETE FROM auth_login_attempts WHERE window_started_at < ?', args: [windowStartedAt] });
    const result = await client.execute({
      sql: 'SELECT attempts,window_started_at FROM auth_login_attempts WHERE attempt_key=?',
      args: [digest(key)]
    });
    const row = result.rows[0];
    if (!row || String(row.window_started_at) < windowStartedAt) {
      await client.execute({
        sql: `INSERT INTO auth_login_attempts (attempt_key,attempts,window_started_at) VALUES (?,?,?)
              ON CONFLICT(attempt_key) DO UPDATE SET attempts=excluded.attempts,window_started_at=excluded.window_started_at`,
        args: [digest(key), 1, new Date(now).toISOString()]
      });
      return true;
    }
    const attempts = Number(row.attempts);
    if (attempts >= 8) return false;
    await client.execute({
      sql: 'UPDATE auth_login_attempts SET attempts=attempts+1 WHERE attempt_key=?',
      args: [digest(key)]
    });
    return true;
  } finally {
    client.close();
  }
}

export async function clearLoginAttempts(key: string) {
  const client = createTursoClient();
  try {
    await client.execute({ sql: 'DELETE FROM auth_login_attempts WHERE attempt_key=?', args: [digest(key)] });
  } finally {
    client.close();
  }
}

export function getSessionView(user: AuthUser) {
  return {
    access_token: '',
    token_type: 'bearer',
    expires_in: SESSION_TTL_SECONDS,
    expires_at: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
    refresh_token: '',
    user: {
      id: user.id,
      email: user.email,
      app_metadata: { role: user.role },
      user_metadata: {},
      aud: 'authenticated',
      created_at: '',
      email_confirmed_at: user.emailConfirmedAt
    }
  };
}
