-- S1: STD 마스터 컬럼 보강 (D09 Screen 25 + 5계통 통합)
-- 출처:
--   - MKD-006 (MK STD list 10컬럼) → 기본 컬럼 (00017에 이미 있음)
--   - VNV-002 (FULIN-SOLTO Coach Internal) → 1ST/2ND/3RD L/DIP + Jay 승인 + Bulk Adoption
--   - VNP-013 (HENRY Color Approval Record) → Trial → 1ST BULK → RESUBMIT 파이프라인
--   - COD-003 (Coach P25888 라벨) → Cross app T-코드
--   - VNV-010 (VN MK Color Std Input) / VNP-012 (STD Card) → source_system 구분
-- 범위: ALTER ADD COLUMN IF NOT EXISTS + CHECK 확장. 기존 데이터 파괴 없음.

BEGIN;

-- status CHECK 확장: OBSOLETE/MARKET_REF 추가
-- (00017 원본: PENDING/SUBMITTED/APPROVED/REJECTED/EXPIRED/CARRY_OVER)
ALTER TABLE color_standards DROP CONSTRAINT IF EXISTS color_standards_status_check;
ALTER TABLE color_standards ADD CONSTRAINT color_standards_status_check
  CHECK (status IN ('PENDING','SUBMITTED','APPROVED','REJECTED','EXPIRED','CARRY_OVER','OBSOLETE','MARKET_REF'));

ALTER TABLE color_standards
  ADD COLUMN IF NOT EXISTS cross_approval_cm_codes JSONB,        -- COD-003: ["T-82664"] 형태
  ADD COLUMN IF NOT EXISTS bulk_adoption_status    VARCHAR(20),  -- VNV-002: PENDING/APPROVED/RESUBMIT_REQUIRED
  ADD COLUMN IF NOT EXISTS mif_id                  BIGINT REFERENCES fabric_detail_sheets(fds_id),
  ADD COLUMN IF NOT EXISTS lab_dip_round           INT,          -- VNV-002: 1/2/3 (L/DIP 차수)
  ADD COLUMN IF NOT EXISTS internal_approver       VARCHAR(50),  -- VNV-002: Jay/Tiffany
  ADD COLUMN IF NOT EXISTS internal_approval_date  DATE,
  ADD COLUMN IF NOT EXISTS source_system           VARCHAR(30);  -- MK_KR / VN_COACH_INTERNAL / VN_MK / STD_CARD / COLOR_APPROVAL_RECORD

COMMENT ON COLUMN color_standards.cross_approval_cm_codes IS 'COD-003 Cross app — 교차 승인되는 다른 T-코드 배열';
COMMENT ON COLUMN color_standards.bulk_adoption_status    IS 'VNV-002 Bulk Adoption 컬럼 — PENDING/APPROVED/RESUBMIT_REQUIRED';
COMMENT ON COLUMN color_standards.mif_id                  IS 'Coach MIF (Material Information Form) FK';
COMMENT ON COLUMN color_standards.lab_dip_round           IS 'VNV-002 1st/2nd/3rd L/DIP 차수 (Coach Internal)';
COMMENT ON COLUMN color_standards.internal_approver       IS 'VNV-002 FULIN 내부 승인자 (Jay 등)';
COMMENT ON COLUMN color_standards.source_system           IS '원천 5계통 구분 — MKD-006/VNV-002/VNV-010/VNP-012/VNP-013';

CREATE INDEX IF NOT EXISTS idx_cs_source_system ON color_standards(source_system) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_cs_internal_approver ON color_standards(internal_approver) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_cs_cross_approval ON color_standards USING gin (cross_approval_cm_codes);

COMMIT;
