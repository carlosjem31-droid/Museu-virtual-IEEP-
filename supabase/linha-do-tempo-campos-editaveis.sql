-- Adiciona legenda independente para as fotos dos marcos da linha do tempo.
ALTER TABLE public.marcos_historicos
  ADD COLUMN IF NOT EXISTS legenda_imagem text NOT NULL DEFAULT '';

-- Mantém a leitura pública, mas restringe toda alteração à superadmin.
ALTER TABLE public.marcos_historicos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Curadores gerenciam marcos historicos" ON public.marcos_historicos;
DROP POLICY IF EXISTS "Curadores editam marcos historicos" ON public.marcos_historicos;
DROP POLICY IF EXISTS "Superadministradora edita marcos historicos" ON public.marcos_historicos;
DROP POLICY IF EXISTS "Publico le marcos historicos" ON public.marcos_historicos;

CREATE POLICY "Publico le marcos historicos"
  ON public.marcos_historicos FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Superadministradora edita marcos historicos"
  ON public.marcos_historicos FOR ALL TO authenticated
  USING (public.is_ieep_super_admin())
  WITH CHECK (public.is_ieep_super_admin());
