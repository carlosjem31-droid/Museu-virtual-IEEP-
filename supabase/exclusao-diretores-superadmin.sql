CREATE OR REPLACE FUNCTION public.impedir_exclusao_diretor_sem_superadmin()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.is_ieep_super_admin() THEN
    RAISE EXCEPTION 'Somente a superadmin pode excluir diretores históricos.'
      USING ERRCODE = '42501';
  END IF;

  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS proteger_exclusao_diretores_historicos
  ON public.diretores_historicos;

CREATE TRIGGER proteger_exclusao_diretores_historicos
  BEFORE DELETE ON public.diretores_historicos
  FOR EACH ROW
  EXECUTE FUNCTION public.impedir_exclusao_diretor_sem_superadmin();
