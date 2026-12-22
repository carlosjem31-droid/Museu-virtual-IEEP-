-- Remove marcos com os mesmos dados editoriais, preservando uma linha por grupo.
-- Faça um backup da tabela antes de executar no SQL Editor do Supabase.
WITH classificados AS (
  SELECT
    id,
    row_number() OVER (
      PARTITION BY ano, titulo, etiqueta, descricao, citacao
      ORDER BY
        CASE WHEN id LIKE 'marco-' || ano || '-%' THEN 1 ELSE 0 END,
        ordem NULLS LAST,
        id
    ) AS repeticao
  FROM public.marcos_historicos
),
removidos AS (
  DELETE FROM public.marcos_historicos AS marco
  USING classificados
  WHERE marco.id = classificados.id
    AND classificados.repeticao > 1
  RETURNING marco.id, marco.ano, marco.titulo
)
SELECT * FROM removidos;
