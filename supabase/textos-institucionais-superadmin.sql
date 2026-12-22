-- Store public, fixed-site copy with write access restricted to the IEEP superadmin.
create table if not exists public.conteudos_textuais_site (
  chave text primary key check (char_length(chave) between 1 and 120),
  valor text not null check (char_length(valor) <= 20000),
  atualizado_em timestamptz not null default now()
);

alter table public.conteudos_textuais_site enable row level security;

drop policy if exists "Public can read institutional site text" on public.conteudos_textuais_site;
create policy "Public can read institutional site text"
  on public.conteudos_textuais_site
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Superadmin manages institutional site text" on public.conteudos_textuais_site;
create policy "Superadmin manages institutional site text"
  on public.conteudos_textuais_site
  for all
  to authenticated
  using (public.is_ieep_super_admin())
  with check (public.is_ieep_super_admin());

revoke all on public.conteudos_textuais_site from public;
grant select on public.conteudos_textuais_site to anon, authenticated;
grant insert, update, delete on public.conteudos_textuais_site to authenticated;

create or replace function public.set_institutional_site_text_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.atualizado_em := now();
  return new;
end
$$;

drop trigger if exists set_institutional_site_text_updated_at on public.conteudos_textuais_site;
create trigger set_institutional_site_text_updated_at
  before update on public.conteudos_textuais_site
  for each row execute function public.set_institutional_site_text_updated_at();

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
    and not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = 'conteudos_textuais_site'
    ) then
    alter publication supabase_realtime add table public.conteudos_textuais_site;
  end if;

  if to_regclass('public.site_content_revision') is not null
    and to_regprocedure('public.bump_site_content_revision()') is not null then
    drop trigger if exists notify_site_change on public.conteudos_textuais_site;
    create trigger notify_site_change
      after insert or update or delete on public.conteudos_textuais_site
      for each statement execute function public.bump_site_content_revision();
  end if;
end
$$;
