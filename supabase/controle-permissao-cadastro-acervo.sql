-- Cadastro permitido para a superadministradora e colaboradores autorizados por ela.
-- Execute no SQL Editor do Supabase depois de controle-acesso-administrativo.sql.

drop policy if exists "Curadores podem inserir artefatos" on public.artefatos_acervo;
drop policy if exists "Curadores gerenciam artefatos" on public.artefatos_acervo;
drop policy if exists "Signed-in curators can insert artifacts" on public.artefatos_acervo;

create policy "Colaboradores autorizados podem inserir artefatos"
  on public.artefatos_acervo for insert
  to authenticated
  with check (
    public.has_ieep_permission('Adicionar Artefatos')
    and dados ->> 'id' = id
  );
