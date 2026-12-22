import React, { useState } from 'react';
import { LoaderCircle, LockKeyhole } from 'lucide-react';
import { supabase } from '../supabase';

export default function AdminLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [setupLoading, setSetupLoading] = useState(false);
  const [setupMessage, setSetupMessage] = useState('');
  const [setupError, setSetupError] = useState('');

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase) return;
    setLoading(true);
    setError('');

    try {
      const { data, error: loginError } = await supabase.auth.signInWithPassword({ email, password });
      if (loginError) throw loginError;
      if (!['curator', 'super_admin'].includes(String(data.session?.user.app_metadata?.role || ''))) {
        await supabase.auth.signOut();
        throw new Error('Esta conta não tem permissão administrativa no Supabase.');
      }
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : 'Não foi possível iniciar a sessão.');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordSetupRequest = async () => {
    setSetupLoading(true);
    setSetupMessage('');
    setSetupError('');
    try {
      const response = await fetch('/api/access/request-password-setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      if (!response.ok) throw new Error('Não foi possível solicitar o link agora. Tente novamente mais tarde.');
      const result = await response.json() as { message?: string };
      setSetupMessage(result.message || 'Se o e-mail estiver autorizado, enviaremos um link para continuar.');
    } catch (requestError) {
      setSetupError(requestError instanceof Error ? requestError.message : 'Não foi possível solicitar o link agora.');
    } finally {
      setSetupLoading(false);
    }
  };

  if (!supabase) {
    return <p className="mx-auto max-w-lg rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">Configure o Supabase no arquivo `.env.local` do projeto final.</p>;
  }

  return (
    <section className="mx-auto max-w-md rounded-2xl border border-secondary/15 bg-surface-container-low p-6 sm:p-8">
      <div className="mb-6 text-left">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-secondary/10 text-[#775a19]"><LockKeyhole size={22} /></div>
        <h2 className="font-serif text-2xl font-bold text-primary">Acesso à curadoria</h2>
        <p className="mt-1 text-sm text-on-surface-variant">Entre com a conta administrativa cadastrada no Supabase.</p>
      </div>
      {error && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">{error}</p>}
      <form onSubmit={handleSubmit} className="space-y-4 text-left">
        <label className="block space-y-1">
          <span className="text-[10px] font-bold uppercase text-primary">E-mail</span>
          <input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} className="w-full rounded-md border border-secondary/20 bg-background p-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-secondary" />
        </label>
        <label className="block space-y-1">
          <span className="text-[10px] font-bold uppercase text-primary">Senha</span>
          <input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-md border border-secondary/20 bg-background p-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-secondary" />
        </label>
        <button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-xs font-bold text-[#ffdea5] disabled:opacity-60">
          {loading && <LoaderCircle size={15} className="animate-spin" />}Entrar
        </button>
      </form>
      <div className="mt-6 border-t border-secondary/10 pt-5 text-left">
        <h3 className="font-serif text-base font-bold text-primary">Primeiro acesso ou esqueceu a senha?</h3>
        <p className="mt-1 text-xs leading-relaxed text-on-surface-variant">
          Informe o e-mail autorizado pela professora. Enviaremos um link de verificação para esse endereço; não é possível criar ou trocar a senha apenas digitando o e-mail.
        </p>
        {setupMessage && <p role="status" className="mt-3 rounded-lg border border-green-200 bg-green-50 p-3 text-xs text-green-900">{setupMessage} Confira também o lixo eletrônico.</p>}
        {setupError && <p role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">{setupError}</p>}
        <button
          type="button"
          onClick={() => void handlePasswordSetupRequest()}
          disabled={setupLoading || !email.trim()}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-secondary/30 px-5 py-3 text-xs font-bold text-primary transition hover:bg-surface-container disabled:cursor-not-allowed disabled:opacity-50"
        >
          {setupLoading && <LoaderCircle size={15} className="animate-spin" />}
          Enviar link para este e-mail
        </button>
      </div>
    </section>
  );
}
