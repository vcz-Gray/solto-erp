-- ============================================================
-- 00031 — pg_trgm 기반 fuzzy 검색 (items / color_variants)
-- ============================================================
-- 배경: /po/parse 화면에서 아이템·컬러 검색이 ILIKE %q% 정확매칭만 됨.
-- 한 글자만 틀려도 미스. trigram similarity로 오타 허용.
--
-- 영향: 신규 인덱스 2개 + 함수 2개. 데이터 변경 없음. RLS 무관 (SECURITY DEFINER 아님).
-- ============================================================

CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- GIN 인덱스 (trigram) — items.common_name / items.item_id
CREATE INDEX IF NOT EXISTS idx_items_common_name_trgm
  ON items USING gin (common_name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_items_item_id_trgm
  ON items USING gin (item_id gin_trgm_ops);

-- GIN 인덱스 — color_variants.color_name_en / color_name_zh_cn
CREATE INDEX IF NOT EXISTS idx_colors_name_en_trgm
  ON color_variants USING gin (color_name_en gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_colors_name_zh_cn_trgm
  ON color_variants USING gin (color_name_zh_cn gin_trgm_ops);

-- ----------------------------------------
-- search_items_fuzzy(q, lim)
-- ----------------------------------------
-- ILIKE %q% (substring) OR trigram similarity >= 0.2.
-- 정렬: similarity desc, common_name asc.
-- ----------------------------------------
CREATE OR REPLACE FUNCTION search_items_fuzzy(q text, lim int DEFAULT 30)
RETURNS TABLE (
  item_id        varchar,
  common_name    varchar,
  material_type  varchar,
  thickness_mm   numeric,
  status         varchar,
  similarity     real
)
LANGUAGE sql STABLE AS $$
  SELECT
    i.item_id,
    i.common_name,
    i.material_type,
    i.thickness_mm,
    i.status,
    GREATEST(
      similarity(i.common_name, q),
      similarity(i.item_id, q)
    ) AS similarity
  FROM items i
  WHERE i.status = 'ACTIVE'
    AND i.deleted_at IS NULL
    AND (
      i.common_name ILIKE '%' || q || '%'
      OR i.item_id ILIKE '%' || q || '%'
      OR similarity(i.common_name, q) >= 0.2
      OR similarity(i.item_id, q) >= 0.2
    )
  ORDER BY similarity DESC NULLS LAST, i.common_name
  LIMIT lim;
$$;

-- ----------------------------------------
-- search_colors_fuzzy(q, item_id_filter, lim)
-- ----------------------------------------
CREATE OR REPLACE FUNCTION search_colors_fuzzy(
  q                text,
  item_id_filter   varchar DEFAULT NULL,
  lim              int     DEFAULT 30
)
RETURNS TABLE (
  color_id          varchar,
  color_name_en     varchar,
  color_name_zh_cn  varchar,
  item_id           varchar,
  pantone_code      varchar,
  similarity        real
)
LANGUAGE sql STABLE AS $$
  SELECT
    c.color_id,
    c.color_name_en,
    c.color_name_zh_cn,
    c.item_id,
    c.pantone_code,
    GREATEST(
      similarity(COALESCE(c.color_name_en, ''), q),
      similarity(COALESCE(c.color_name_zh_cn, ''), q)
    ) AS similarity
  FROM color_variants c
  WHERE c.deleted_at IS NULL
    AND (item_id_filter IS NULL OR c.item_id = item_id_filter)
    AND (
      c.color_name_en ILIKE '%' || q || '%'
      OR c.color_name_zh_cn ILIKE '%' || q || '%'
      OR similarity(COALESCE(c.color_name_en, ''), q) >= 0.2
      OR similarity(COALESCE(c.color_name_zh_cn, ''), q) >= 0.2
    )
  ORDER BY similarity DESC NULLS LAST, c.color_name_en
  LIMIT lim;
$$;

GRANT EXECUTE ON FUNCTION search_items_fuzzy(text, int) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION search_colors_fuzzy(text, varchar, int) TO anon, authenticated, service_role;
