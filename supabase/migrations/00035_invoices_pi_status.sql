-- ============================================================
-- 00035 — invoices.pi_status (FIRM/TENTATIVE)
-- ============================================================
-- INT-008 / MKO-005: PI 제목에 (FIRM) 또는 (TENTATIVE) 표기.
-- 기존 코드가 invoices.status에 'FIRM' 박던 것 정리.
-- ============================================================

BEGIN;

ALTER TABLE invoices
  ADD COLUMN IF NOT EXISTS pi_status VARCHAR(15) DEFAULT 'FIRM';

COMMENT ON COLUMN invoices.pi_status IS
  'PI 단계 상태 — FIRM(확정) / TENTATIVE(임시). status(워크플로 ISSUED/SENT 등)와 분리.';

-- 기존 'FIRM'/'TENTATIVE'가 status에 박혀 있던 잘못된 row → 정상화
UPDATE invoices
SET pi_status = status, status = 'ISSUED'
WHERE invoice_type = 'PI' AND status IN ('FIRM', 'TENTATIVE');

COMMIT;
