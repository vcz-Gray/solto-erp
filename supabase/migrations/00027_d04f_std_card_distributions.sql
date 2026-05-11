-- S1: STD Card 배포 추적 테이블 신규
-- 출처: VNP-012 (HENRY-COACH & KS STD CARD DISTRIBUTION)
--   13컬럼: BRAND / SP / CM / DESCRIPTION / COLOR / TYPE OF STANDARD / REMARK / #20 (extra 20%)
--          / STD CARD(done/hold) / INVOICE / AWB / DATE SENT / Attn
--
-- ★ UI: D09에 별도 화면 없음. Screen 25(std-list)의 sub-tab 또는 Side panel에서 흡수 예정.
--   본 마이그레이션은 DB 모델만 구축. 사이드바 신규 항목 추가 금지.

BEGIN;

CREATE TABLE IF NOT EXISTS std_card_distributions (
  dist_id           BIGSERIAL PRIMARY KEY,
  brand             VARCHAR(20) NOT NULL,                               -- COACH / KS
  sp_id             VARCHAR(20) REFERENCES business_partners(bp_id),
  sp_name_raw       VARCHAR(100),                                        -- SP 미매칭 시 원문
  cm_code           VARCHAR(30) NOT NULL,                                -- T-82664-88
  description       TEXT,                                                -- 원단 설명
  color             VARCHAR(100),                                        -- 컬러 원문 (color_id 매칭 전)
  type_of_standard  VARCHAR(50),                                         -- VNP-012 TYPE OF STANDARD
  remark            TEXT,
  extra_20_pct      BOOLEAN DEFAULT FALSE,                               -- VNP-012 #20 컬럼
  std_card_status   VARCHAR(10) NOT NULL DEFAULT 'hold'                  -- VNP-012 STD CARD: done/hold
                    CHECK (std_card_status IN ('done','hold')),
  invoice_no        VARCHAR(40),
  awb_no            VARCHAR(40),
  date_sent         DATE,
  attn_name         VARCHAR(100),                                        -- 수령자
  notes             TEXT,
  std_id            BIGINT REFERENCES color_standards(std_id),           -- 연결되는 STD (있을 때)

  deleted_at        TIMESTAMPTZ,
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW(),
  created_by        UUID REFERENCES user_profiles(id)
);

CREATE INDEX IF NOT EXISTS idx_scd_brand        ON std_card_distributions(brand)       WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_scd_status       ON std_card_distributions(std_card_status) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_scd_sp           ON std_card_distributions(sp_id)       WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_scd_cm           ON std_card_distributions(cm_code);
CREATE INDEX IF NOT EXISTS idx_scd_std          ON std_card_distributions(std_id);

CREATE TRIGGER trg_scd_updated
  BEFORE UPDATE ON std_card_distributions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

ALTER TABLE std_card_distributions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "scd_read"  ON std_card_distributions FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "scd_write" ON std_card_distributions FOR ALL TO authenticated
  USING ((SELECT role FROM user_profiles WHERE id = auth.uid())
         IN ('admin','development','vn_pdt_mk','vn_pdt_quality'));

COMMENT ON TABLE std_card_distributions IS 'VNP-012 HENRY STD Card 배포 추적 — UI는 Screen 25 std-list 내 sub-view로 흡수';

COMMIT;
