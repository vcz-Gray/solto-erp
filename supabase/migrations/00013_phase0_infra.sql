-- Phase 0 인프라 보강
-- 1. Storage 버킷 (PO 파일 + PI PDF)
-- 2. price_list_items.price_source 컬럼 (D04 정의 누락분)
-- 3. invoices PDF/email 추적 컬럼
-- 4. 핵심 인덱스 추가
-- 5. PI 채번 함수 (advisory lock)

-- =========================================================
-- 1. Storage 버킷 정의
-- =========================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'po-files',
    'po-files',
    false,
    52428800, -- 50 MB
    ARRAY[
      'application/pdf',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel.sheet.macroenabled.12',
      'image/jpeg',
      'image/png',
      'image/webp',
      'message/rfc822',
      'text/csv'
    ]
  ),
  (
    'pi-pdfs',
    'pi-pdfs',
    false,
    10485760, -- 10 MB
    ARRAY['application/pdf']
  )
ON CONFLICT (id) DO NOTHING;

-- Storage RLS — 인증 사용자는 자기 영역에 업로드/읽기
DROP POLICY IF EXISTS "po-files: authenticated read" ON storage.objects;
CREATE POLICY "po-files: authenticated read"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'po-files');

DROP POLICY IF EXISTS "po-files: authenticated insert" ON storage.objects;
CREATE POLICY "po-files: authenticated insert"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'po-files');

DROP POLICY IF EXISTS "po-files: owner update" ON storage.objects;
CREATE POLICY "po-files: owner update"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'po-files' AND owner = auth.uid());

DROP POLICY IF EXISTS "pi-pdfs: authenticated read" ON storage.objects;
CREATE POLICY "pi-pdfs: authenticated read"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'pi-pdfs');

DROP POLICY IF EXISTS "pi-pdfs: service insert" ON storage.objects;
CREATE POLICY "pi-pdfs: service insert"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'pi-pdfs');

-- =========================================================
-- 2. price_list_items.price_source
-- =========================================================

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema='public' AND table_name='price_list_items' AND column_name='price_source'
  ) THEN
    ALTER TABLE price_list_items
      ADD COLUMN price_source VARCHAR(20) NOT NULL DEFAULT 'NEW'
      CHECK (price_source IN ('NEW','ML','CARRY_OVER','SURCHARGE'));
    COMMENT ON COLUMN price_list_items.price_source IS '가격 출처: NEW(신규)/ML(기보유)/CARRY_OVER(이월)/SURCHARGE(추가차지)';
  END IF;
END$$;

-- =========================================================
-- 3. invoices PDF/email 추적 컬럼
-- =========================================================

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='invoices' AND column_name='pdf_storage_path') THEN
    ALTER TABLE invoices ADD COLUMN pdf_storage_path TEXT;
    COMMENT ON COLUMN invoices.pdf_storage_path IS 'pi-pdfs 버킷 내 경로 (예: PI-K-2604-001.pdf)';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='invoices' AND column_name='email_sent_at') THEN
    ALTER TABLE invoices ADD COLUMN email_sent_at TIMESTAMPTZ;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='invoices' AND column_name='gmail_message_id') THEN
    ALTER TABLE invoices ADD COLUMN gmail_message_id VARCHAR(100);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='invoices' AND column_name='email_to') THEN
    ALTER TABLE invoices ADD COLUMN email_to TEXT[];
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='invoices' AND column_name='email_cc') THEN
    ALTER TABLE invoices ADD COLUMN email_cc TEXT[];
  END IF;
END$$;

-- =========================================================
-- 4. 인덱스
-- =========================================================

CREATE INDEX IF NOT EXISTS idx_sales_orders_brand_status_xmill
  ON sales_orders(brand, status, confirmed_xmill);

CREATE INDEX IF NOT EXISTS idx_sales_orders_pi_issued_brand
  ON sales_orders(pi_issued, brand) WHERE pi_issued = false;

CREATE INDEX IF NOT EXISTS idx_po_files_status_received
  ON po_files(status, received_at DESC);

CREATE INDEX IF NOT EXISTS idx_invoices_type_sp_date
  ON invoices(invoice_type, sp_id, invoice_date DESC);

CREATE INDEX IF NOT EXISTS idx_invoices_email_sent
  ON invoices(email_sent_at) WHERE email_sent_at IS NOT NULL;

-- price_list_items에는 valid_from/to가 없음 (parent price_lists에 있음). lookup 인덱스만.
CREATE INDEX IF NOT EXISTS idx_price_list_items_lookup
  ON price_list_items(item_id, bp_id, price_list_id);
CREATE INDEX IF NOT EXISTS idx_price_lists_validity
  ON price_lists(valid_from DESC, valid_to);

-- =========================================================
-- 5. PI 채번 함수 (advisory lock)
-- =========================================================

CREATE OR REPLACE FUNCTION next_pi_number(
  p_entity_code VARCHAR,  -- 'K' | 'V' | 'G'
  p_yymm VARCHAR          -- '2604'
)
RETURNS VARCHAR
LANGUAGE plpgsql
AS $$
DECLARE
  v_lock_key BIGINT;
  v_max_seq INT;
  v_next VARCHAR;
BEGIN
  -- 동시성 제어: entity+yymm 조합 advisory lock
  v_lock_key := hashtext(p_entity_code || ':' || p_yymm);
  PERFORM pg_advisory_xact_lock(v_lock_key);

  -- 같은 entity+yymm의 최대 seq 조회
  SELECT COALESCE(MAX(
    CAST(SPLIT_PART(invoice_number, '-', 4) AS INT)
  ), 0)
  INTO v_max_seq
  FROM invoices
  WHERE invoice_type = 'PI'
    AND invoice_number LIKE 'PI-' || p_entity_code || '-' || p_yymm || '-%';

  v_next := 'PI-' || p_entity_code || '-' || p_yymm || '-' || LPAD((v_max_seq + 1)::TEXT, 3, '0');
  RETURN v_next;
END;
$$;

COMMENT ON FUNCTION next_pi_number IS 'PI 채번 — entity(K/V/G) + YYMM별 시퀀스. advisory lock으로 동시성 보장. 형식: PI-K-2604-001';

-- =========================================================
-- 6. order_events 보강 — 기존 테이블에 컬럼 추가
-- =========================================================

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='order_events' AND column_name='field_changes') THEN
    ALTER TABLE order_events ADD COLUMN field_changes JSONB;
    COMMENT ON COLUMN order_events.field_changes IS '필드 변경 [{field, from, to}, ...] — UPDATE 이벤트 상세';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='order_events' AND column_name='metadata') THEN
    ALTER TABLE order_events ADD COLUMN metadata JSONB;
  END IF;
END$$;

CREATE INDEX IF NOT EXISTS idx_order_events_order_at
  ON order_events(order_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_events_type
  ON order_events(event_type, created_at DESC);
