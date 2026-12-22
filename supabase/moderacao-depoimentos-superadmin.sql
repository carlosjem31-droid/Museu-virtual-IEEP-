ALTER TABLE public.depoimentos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Publico le depoimentos aprovados" ON public.depoimentos;
DROP POLICY IF EXISTS "Somente depoimentos aprovados sao publicos" ON public.depoimentos;
DROP POLICY IF EXISTS "Publico envia depoimentos pendentes" ON public.depoimentos;
DROP POLICY IF EXISTS "Somente pendentes ou superadmin podem enviar depoimentos" ON public.depoimentos;
DROP POLICY IF EXISTS "Superadmin modera depoimentos" ON public.depoimentos;
DROP POLICY IF EXISTS "Somente superadmin atualiza depoimentos" ON public.depoimentos;
DROP POLICY IF EXISTS "Superadmin apaga depoimentos" ON public.depoimentos;
DROP POLICY IF EXISTS "Somente superadmin apaga depoimentos" ON public.depoimentos;

CREATE POLICY "Publico le depoimentos aprovados"
  ON public.depoimentos
  FOR SELECT TO anon, authenticated
  USING (situacao = 'approved' OR public.is_ieep_super_admin());

CREATE POLICY "Somente depoimentos aprovados sao publicos"
  ON public.depoimentos
  AS RESTRICTIVE
  FOR SELECT TO public
  USING (situacao = 'approved' OR public.is_ieep_super_admin());

CREATE POLICY "Publico envia depoimentos pendentes"
  ON public.depoimentos
  FOR INSERT TO anon, authenticated
  WITH CHECK (situacao = 'pending' OR public.is_ieep_super_admin());

CREATE POLICY "Somente pendentes ou superadmin podem enviar depoimentos"
  ON public.depoimentos
  AS RESTRICTIVE
  FOR INSERT TO public
  WITH CHECK (situacao = 'pending' OR public.is_ieep_super_admin());

CREATE POLICY "Superadmin modera depoimentos"
  ON public.depoimentos
  FOR UPDATE TO authenticated
  USING (public.is_ieep_super_admin())
  WITH CHECK (public.is_ieep_super_admin());

CREATE POLICY "Somente superadmin atualiza depoimentos"
  ON public.depoimentos
  AS RESTRICTIVE
  FOR UPDATE TO public
  USING (public.is_ieep_super_admin())
  WITH CHECK (public.is_ieep_super_admin());

CREATE POLICY "Superadmin apaga depoimentos"
  ON public.depoimentos
  FOR DELETE TO authenticated
  USING (public.is_ieep_super_admin());

CREATE POLICY "Somente superadmin apaga depoimentos"
  ON public.depoimentos
  AS RESTRICTIVE
  FOR DELETE TO public
  USING (public.is_ieep_super_admin());
