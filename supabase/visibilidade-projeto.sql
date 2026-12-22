-- Mural público da página Sobre o Projeto.
-- Este cadastro é exclusivo da superadministradora.

create table if not exists public.projeto_visibilidade (
  id text primary key,
  titulo text not null,
  legenda text not null default '',
  tipo_midia text not null default 'foto'
    check (tipo_midia in ('foto', 'video', 'link', 'instagram', 'outra-rede')),
  url text not null default '',
  imagem_url text not null default '',
  data_acontecimento date,
  ordem integer not null default 0,
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

alter table public.projeto_visibilidade enable row level security;

drop policy if exists "Publico le visibilidade ativa do projeto" on public.projeto_visibilidade;
drop policy if exists "Superadministradora gerencia visibilidade do projeto" on public.projeto_visibilidade;

create policy "Publico le visibilidade ativa do projeto"
  on public.projeto_visibilidade for select
  to anon, authenticated
  using (ativo = true);

create policy "Superadministradora gerencia visibilidade do projeto"
  on public.projeto_visibilidade for all
  to authenticated
  using (public.is_ieep_super_admin())
  with check (public.is_ieep_super_admin());
