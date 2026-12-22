import { FormEvent, useEffect, useState } from 'react';
import { ArrowLeft, KeyRound, LockKeyhole } from 'lucide-react';
import { Session } from '@supabase/supabase-js';
import { supabase } from '../supabase';

interface PasswordSetupViewProps {
  onComplete: () => void;
}

export default function PasswordSetupView({ onComplete }: PasswordSetupViewProps) {
  const [session, setSession] = useState<Session | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const isEmailConfirmed = Boolean(session?.user.email_confirmed_at || session?.user.confirmed_at);

  useEffect(() => {
    if (!supabase) {
      setCheckingSession(false);
      setError('O serviço de autenticação não está configurado. Avise a equipe responsável pelo site.');
      return;
    }

    let active = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      setCheckingSession(false);
    });

    void supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return;
      if (sessionError) setError(sessionError.message);
      setSession(data.session);
      setCheckingSession(false);
    }).catch((sessionError: unknown) => {
      if (!active) return;
      setError(sessionError instanceof Error ? sessionError.message : 'Não foi possível validar o link de acesso.');
      setCheckingSession(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('Escolha uma senha com pelo menos 8 caracteres.');
      return;
    }
    if (password !== confirmPassword) {
      setError('As senhas não conferem. Verifique os dois campos.');
      return;
    }
    if (!supabase || !session) {
      setError('Sua sessão expirou. Solicite um novo convite para definir a senha.');
      return;
    }
    if (!isEmailConfirmed) {
      setError('O e-mail desta conta ainda não foi confirmado. Abra o link de confirmação enviado para sua caixa de entrada antes de definir a senha.');
      return;
    }

    setBusy(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      setPassword('');
      setConfirmPassword('');
      setSuccess(true);
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : 'Não foi possível salvar a senha. Tente novamente.');
    } finally {
      setBusy(false);
    }
  };

  const linkError = (() => {
    const params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    return params.get('error_description') || params.get('error');
  })();

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4 py-10 text-[#1b1c19]">
      <div className="pointer-events-none absolute inset-0 marajoara-bg opacity-50" />
      <section className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-secondary/25 bg-surface-container-lowest shadow-2xl">
        <div className="h-2 bg-[#775a19]" />
        <div className="space-y-6 p-6 sm:p-10">
          <header className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-secondary/30 bg-secondary/10 text-[#775a19]">
              {success ? <KeyRound size={28} /> : <LockKeyhole size={28} />}
            </div>
            <p className="text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-[#775a19]">
              Museu Digital do IEEP
            </p>
            <h1 className="mt-2 font-serif text-2xl font-bold text-primary sm:text-3xl">
              {success ? 'Senha salva com sucesso' : 'Defina sua senha'}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-on-surface-variant">
              {success
                ? 'Sua conta já pode usar a senha nova para entrar na área administrativa.'
                : 'Crie uma senha pessoal para proteger o seu acesso à curadoria do museu.'}
            </p>
          </header>

          {checkingSession ? (
            <p role="status" className="rounded-xl border border-secondary/15 bg-surface-container p-4 text-center text-sm text-on-surface-variant">
              Validando seu convite…
            </p>
          ) : success ? (
            <div className="space-y-4">
              <div role="status" className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm leading-relaxed text-green-900">
                Anote sua senha em um local privado e seguro, ou guarde-a em um gerenciador de senhas. Não a compartilhe com outras pessoas.
              </div>
              <button
                type="button"
                onClick={onComplete}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-[#ffdea5] transition hover:bg-surface-tint"
              >
                Ir para o painel administrativo
              </button>
            </div>
          ) : session && isEmailConfirmed ? (
            <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-bold uppercase tracking-wide text-primary">Nova senha</span>
                <input
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="w-full rounded-xl border border-secondary/25 bg-background px-4 py-3 text-sm outline-none transition focus:border-[#775a19] focus:ring-2 focus:ring-secondary/20"
                  placeholder="Pelo menos 8 caracteres"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-bold uppercase tracking-wide text-primary">Confirme a nova senha</span>
                <input
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  className="w-full rounded-xl border border-secondary/25 bg-background px-4 py-3 text-sm outline-none transition focus:border-[#775a19] focus:ring-2 focus:ring-secondary/20"
                  placeholder="Digite a mesma senha novamente"
                />
              </label>

              <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-relaxed text-amber-950">
                <strong>Importante:</strong> você precisará lembrar desta senha para entrar novamente. Anote-a e guarde a anotação em um local seguro e privado, ou use um gerenciador de senhas. Não use uma senha fácil de adivinhar e não a compartilhe.
              </div>

              {(error || linkError) && (
                <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                  {error || `O link informou um problema: ${linkError}. Solicite um novo convite à responsável pelo sistema.`}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-[#ffdea5] transition hover:bg-surface-tint disabled:cursor-wait disabled:opacity-60"
              >
                <KeyRound size={17} />
                {busy ? 'Salvando senha…' : 'Salvar minha senha'}
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm leading-relaxed text-red-800">
                {error || (linkError
                  ? `Este link não pôde ser validado: ${linkError}.`
                  : session
                    ? 'O e-mail desta conta ainda não foi confirmado. Confirme o endereço pelo e-mail recebido antes de criar a senha.'
                    : 'Não encontramos uma sessão válida para este convite. O link pode ter expirado ou já ter sido usado.')}
                {' '}Se o link expirou, peça à responsável pelo sistema que solicite o reenvio do convite no Supabase e abra o link mais recente.
              </p>
              <a href="/" className="flex w-full items-center justify-center gap-2 rounded-xl border border-secondary/25 px-5 py-3 text-sm font-semibold text-primary transition hover:bg-surface-container">
                <ArrowLeft size={16} /> Voltar ao site
              </a>
            </div>
          )}

          <p className="border-t border-secondary/10 pt-4 text-center text-[11px] leading-relaxed text-outline">
            Esta senha é privada. A equipe do museu não precisa solicitá-la nem recebê-la.
          </p>
        </div>
      </section>
    </main>
  );
}
