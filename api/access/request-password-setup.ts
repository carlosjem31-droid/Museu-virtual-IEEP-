import { createClient, type AuthUser } from '@supabase/supabase-js';

type ApiRequest = {
  method?: string;
  body?: unknown;
};

type ApiResponse = {
  setHeader(name: string, value: string): void;
  status(code: number): ApiResponse;
  json(body: unknown): void;
};

const requests = new Map<string, { count: number; expiresAt: number }>();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUESTS = 3;

function allowRequest(email: string): boolean {
  const now = Date.now();
  for (const [key, request] of requests) {
    if (request.expiresAt <= now) requests.delete(key);
  }

  const existing = requests.get(email);
  if (!existing || existing.expiresAt <= now) {
    if (!existing && requests.size >= 10000) return false;
    requests.set(email, { count: 1, expiresAt: now + WINDOW_MS });
    return true;
  }
  if (existing.count >= MAX_REQUESTS) return false;
  existing.count += 1;
  return true;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Método não permitido.' });
  }

  const body = typeof req.body === 'object' && req.body !== null
    ? req.body as { email?: unknown }
    : {};
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Informe um endereço de e-mail válido.' });
  }
  if (!allowRequest(email)) {
    return res.status(429).json({ error: 'Aguarde alguns minutos antes de tentar novamente.' });
  }

  const supabaseUrl = process.env.VITE_SUPABASE_URL?.trim();
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    console.error('[Password Setup] Supabase server credentials are not configured.');
    return res.status(503).json({ error: 'O serviço de acesso está temporariamente indisponível.' });
  }

  const genericMessage = 'Se o e-mail estiver autorizado, enviaremos um link para continuar. Confira também o lixo eletrônico.';
  try {
    const adminSupabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false }
    });
    const { data: accessRows, error: accessError } = await adminSupabase
      .from('acessos_administrativos')
      .select('email')
      .eq('situacao', 'Ativo');
    if (accessError) throw accessError;

    const isAuthorized = (accessRows || []).some(
      (row) => typeof row.email === 'string' && row.email.trim().toLowerCase() === email
    );
    if (!isAuthorized) return res.json({ message: genericMessage });

    const deploymentUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
    const redirectBase = process.env.APP_BASE_URL?.trim()
      || (deploymentUrl ? `https://${deploymentUrl}` : 'http://localhost:3000');
    const redirectTo = new URL('/definir-senha', redirectBase).toString();
    const publicSupabase = createClient(supabaseUrl, anonKey, {
      auth: { autoRefreshToken: false, persistSession: false }
    });

    const findAuthUser = async (): Promise<AuthUser | null> => {
      for (let page = 1; ; page += 1) {
        const result = await adminSupabase.auth.admin.listUsers({ page, perPage: 1000 });
        if (result.error) throw result.error;
        const users = result.data.users;
        const foundUser = users.find((user) => user.email?.toLowerCase() === email);
        if (foundUser) return foundUser;
        if (users.length < 1000) return null;
      }
    };

    let existingUser = await findAuthUser();
    if (!existingUser) {
      const { data, error } = await adminSupabase.auth.admin.inviteUserByEmail(email, { redirectTo });
      if (error) throw error;
      existingUser = data.user;
    }
    if (!existingUser) throw new Error('Supabase did not return the invited user.');

    if (existingUser.app_metadata?.role !== 'super_admin') {
      const { error } = await adminSupabase.auth.admin.updateUserById(existingUser.id, {
        app_metadata: { ...existingUser.app_metadata, role: 'curator' }
      });
      if (error) throw error;
    }

    const isConfirmed = Boolean(existingUser.email_confirmed_at || existingUser.confirmed_at);
    if (isConfirmed) {
      const { error } = await publicSupabase.auth.resetPasswordForEmail(email, { redirectTo });
      if (error) throw error;
    }

    return res.json({ message: genericMessage });
  } catch (error) {
    console.error('[Password Setup] Failed to process an authorized access request:', error);
    return res.status(503).json({ error: 'Não foi possível processar a solicitação agora. Tente novamente mais tarde.' });
  }
}
