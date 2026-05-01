-- D04e §2: Sales 도메인 — 위클리 신규 8필드
-- MK 위클리 6 + Coach 위클리 2
-- 출처: MKO-001 PDF / COO-001 PDF

BEGIN;

ALTER TABLE sales_orders
  -- MK 위클리 신규 6 컬럼
  ADD COLUMN IF NOT EXISTS of_mois              VARCHAR(10),
  ADD COLUMN IF NOT EXISTS mk_registered_at     DATE,
  ADD COLUMN IF NOT EXISTS std_status           VARCHAR(20),
  ADD COLUMN IF NOT EXISTS shipped_without_std  BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS row_color_override   VARCHAR(10),
  ADD COLUMN IF NOT EXISTS custom_notes         JSONB DEFAULT '{}'::jsonb,
  -- Coach 위클리 신규 2 컬럼
  ADD COLUMN IF NOT EXISTS add_coh_code         VARCHAR(20),
  ADD COLUMN IF NOT EXISTS bulk_status          VARCHAR(20) DEFAULT 'BULK',
  ADD COLUMN IF NOT EXISTS lead_time_weeks      INT,
  ADD COLUMN IF NOT EXISTS row_status_color     VARCHAR(10);

COMMENT ON COLUMN sales_orders.of_mois             IS '발주월 코드 (OCT/NOV/DEC) — MK 위클리';
COMMENT ON COLUMN sales_orders.mk_registered_at    IS 'MK 시스템 등록일 (PO 등록일과 별도) — MK 위클리 "미 등록일"';
COMMENT ON COLUMN sales_orders.std_status          IS 'APPROVED / PENDING / MISSING — color_standards 자동 매칭 결과';
COMMENT ON COLUMN sales_orders.shipped_without_std IS 'STD 미승인 상태로 출하 진행 — CEO 위험 KPI';
COMMENT ON COLUMN sales_orders.row_color_override  IS '사용자 정의 색상 (BP display_color 위에 override)';
COMMENT ON COLUMN sales_orders.custom_notes        IS '(pink) 컬럼 사용자 임의 메모 {note_1,note_2,...}';
COMMENT ON COLUMN sales_orders.add_coh_code        IS 'AD-COH-### Coach 변경 발주 그룹 코드';
COMMENT ON COLUMN sales_orders.bulk_status         IS 'BULK / NO_BULK / SAMPLE_ONLY';
COMMENT ON COLUMN sales_orders.lead_time_weeks     IS '4/5/6/7 (W단위)';
COMMENT ON COLUMN sales_orders.row_status_color    IS 'YELLOW/WHITE/GRAY/GRADIENT — Coach 위클리';

CREATE INDEX IF NOT EXISTS idx_so_std_status ON sales_orders(std_status) WHERE std_status IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_so_shipped_no_std ON sales_orders(shipped_without_std) WHERE shipped_without_std = TRUE;
CREATE INDEX IF NOT EXISTS idx_so_add_coh ON sales_orders(add_coh_code) WHERE add_coh_code IS NOT NULL;

COMMIT;
