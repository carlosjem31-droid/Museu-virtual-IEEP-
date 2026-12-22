-- Habilita eventos em tempo real para as tabelas consumidas pelo projeto final.
-- Execute os scripts de tabelas, incluindo textos-institucionais-superadmin.sql, antes deste arquivo.
create table if not exists public.site_content_revision (
  id boolean primary key default true check (id),
  updated_at timestamptz not null default now()
);

insert into public.site_content_revision (id)
values (true)
on conflict (id) do nothing;

alter table public.site_content_revision enable row level security;
drop policy if exists "Public can read site change notifications" on public.site_content_revision;
create policy "Public can read site change notifications"
  on public.site_content_revision for select
  to anon, authenticated
  using (true);

revoke all on public.site_content_revision from public, anon, authenticated;
grant select on public.site_content_revision to anon, authenticated;

create or replace function public.bump_site_content_revision()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.site_content_revision
  set updated_at = clock_timestamp()
  where id = true;
  return null;
end
$$;

create or replace function public.bump_site_media_revision()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  source_bucket text;
  target_bucket text;
begin
  if tg_op = 'DELETE' then
    source_bucket := old.bucket_id;
  else
    source_bucket := new.bucket_id;
  end if;

  if tg_op = 'UPDATE' then
    target_bucket := old.bucket_id;
  end if;

  if source_bucket in ('ieep-imagens', 'ieep-videos')
    or target_bucket in ('ieep-imagens', 'ieep-videos') then
    update public.site_content_revision
    set updated_at = clock_timestamp()
    where id = true;
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end
$$;

do $$
declare
  tabela text;
  tabelas text[] := array[
    'site_content_revision',
    'artefatos_acervo',
    'depoimentos',
    'mulheres_ieepeanas',
    'marcos_historicos',
    'salas_virtuais',
    'diretores_historicos',
    'videos_acervo',
    'projeto_visibilidade',
    'configuracoes_site',
    'conteudos_textuais_site',
    'acessos_administrativos'
  ];
begin
  if not exists (
    select 1 from pg_publication where pubname = 'supabase_realtime'
  ) then
    raise exception 'A publicação supabase_realtime não existe neste projeto.';
  end if;

  foreach tabela in array tabelas loop
    if to_regclass(format('public.%I', tabela)) is null then
      raise exception 'A tabela public.% não existe. Execute as migrações anteriores primeiro.', tabela;
    end if;

    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = tabela
    ) then
      execute format('alter publication supabase_realtime add table public.%I', tabela);
    end if;
  end loop;

  foreach tabela in array array[
    'artefatos_acervo',
    'depoimentos',
    'mulheres_ieepeanas',
    'marcos_historicos',
    'salas_virtuais',
    'diretores_historicos',
    'videos_acervo',
    'projeto_visibilidade',
    'configuracoes_site',
    'conteudos_textuais_site',
    'acessos_administrativos'
  ] loop
    execute format('drop trigger if exists notify_site_change on public.%I', tabela);
    execute format(
      'create trigger notify_site_change after insert or update or delete on public.%I for each statement execute function public.bump_site_content_revision()',
      tabela
    );
  end loop;
end
$$;

drop trigger if exists notify_site_media_change on storage.objects;
create trigger notify_site_media_change
  after insert or update or delete on storage.objects
  for each row execute function public.bump_site_media_revision();
