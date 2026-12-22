-- Remove diretores com a mesma foto, preservando o registro inicial do projeto.
-- Faça um backup da tabela antes de executar no SQL Editor do Supabase.
WITH classificados AS (
  SELECT
    id,
    row_number() OVER (
      PARTITION BY btrim(imagem)
      ORDER BY
        CASE WHEN id::text LIKE 'diretor-inicial-%' THEN 0 ELSE 1 END,
        id::text
    ) AS repeticao
  FROM public.diretores_historicos
  WHERE NULLIF(btrim(imagem), '') IS NOT NULL
),
removidos AS (
  DELETE FROM public.diretores_historicos AS diretor
  USING classificados
  WHERE diretor.id = classificados.id
    AND classificados.repeticao > 1
  RETURNING diretor.id, diretor.nome
)
SELECT * FROM removidos;
