-- F3: color_standards 운영 4컬럼 보강
-- 원천: MKD-006 §8a (2026-05-12 운영 스크린샷 정밀 분석)
--   실제 STD list = 14컬럼 (1차 분석 10컬럼도 누락 4개)
--
-- 누락 4컬럼:
--   11. 스탠다드 공장전달 ("2/6 YS전달 오경배 차장님 경동")
--   12. Extra cutting 발송현황 ("2/25 MK발송(HB(30)+FTW(12))")
--   13. 추가컨펌 코멘트 ("IVY AS DULLEST")
--   14. STD 위치 ("MK SIG STD 6 - 40")
--
-- 범위: ALTER ADD COLUMN IF NOT EXISTS. 기존 데이터 파괴 없음.

BEGIN;

ALTER TABLE color_standards
  ADD COLUMN IF NOT EXISTS factory_delivery_log         TEXT,
  ADD COLUMN IF NOT EXISTS extra_cutting_history        JSONB,
  ADD COLUMN IF NOT EXISTS additional_approval_comment  TEXT,
  ADD COLUMN IF NOT EXISTS std_storage_code             VARCHAR(50);

COMMENT ON COLUMN color_standards.factory_delivery_log
  IS 'MKD-006 §8a #11 "스탠다드 공장전달" — 자유 메모 (날짜+공장+담당자+운송수단)';
COMMENT ON COLUMN color_standards.extra_cutting_history
  IS 'MKD-006 §8a #12 "Extra cutting 발송현황" — JSONB array [{date, recipient, items:[{cat,qty}]}]';
COMMENT ON COLUMN color_standards.additional_approval_comment
  IS 'MKD-006 §8a #13 "추가컨펌 코멘트" — 메인 trial# 코멘트와 분리';
COMMENT ON COLUMN color_standards.std_storage_code
  IS 'MKD-006 §8a #14 "STD 위치" — "MK SIG STD 6 - 40" 형식 (보관함-슬롯)';

CREATE INDEX IF NOT EXISTS idx_cs_storage ON color_standards(std_storage_code) WHERE deleted_at IS NULL;

COMMIT;
