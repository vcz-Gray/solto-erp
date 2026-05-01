-- D04e §3: Logistics — Booking/Vessel/Invoice/PL 풀 양식 반영
-- 출처: VNS-006 Booking / VNS-015 CI / VNS-016 PL / VNS-017 CUT OFF PDF

BEGIN;

-- ─────────────────────────────────────────────
-- shipments — Booking Request 풀 양식 반영
-- 기존 컬럼: bl_type / freight_terms / on_behalf_of / description_of_goods / port_of_loading / final_destination / carrier / sailing_date (00006 + 00019)
-- ─────────────────────────────────────────────
ALTER TABLE shipments
  ADD COLUMN IF NOT EXISTS service_type            VARCHAR(15),
  ADD COLUMN IF NOT EXISTS door_delivery_address   TEXT,
  ADD COLUMN IF NOT EXISTS shipping_mark           VARCHAR(100),
  ADD COLUMN IF NOT EXISTS final_destination_note  TEXT,
  ADD COLUMN IF NOT EXISTS bl_nature_code          VARCHAR(10),
  ADD COLUMN IF NOT EXISTS place_of_receipt        VARCHAR(100),
  ADD COLUMN IF NOT EXISTS port_of_discharge       VARCHAR(100),
  ADD COLUMN IF NOT EXISTS place_of_delivery       VARCHAR(100);

COMMENT ON COLUMN shipments.service_type           IS 'PORT_PORT / PORT_DOOR (Booking Request 토글)';
COMMENT ON COLUMN shipments.shipping_mark          IS '<DLX BAGS PHILS. INC.> Marks & Numbers 좌측';
COMMENT ON COLUMN shipments.final_destination_note IS '"AFAB Mariveles..." 자유무역지역 명시';
COMMENT ON COLUMN shipments.bl_nature_code         IS '필리핀 통관 "24" 등';

-- ─────────────────────────────────────────────
-- vessel_schedule — CUT OFF 자유 텍스트 정형화 (신규)
-- 출처: VNS-017 PDF "VESSEL IN APR/MAR/FEB" 시트
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS vessel_schedule (
  vessel_schedule_id   BIGSERIAL PRIMARY KEY,
  destination_code     VARCHAR(10),                 -- code_master(PORT_CODE): MAA/CGP/MNL
  vessel_name          VARCHAR(100),
  voyage_no            VARCHAR(20),
  direct_flag          BOOLEAN DEFAULT TRUE,
  pol_code             VARCHAR(20),                 -- VNCLI / ICD_TRANSIMEX
  etd_pol              DATE,
  eta_pod              DATE,
  cfs_cutoff_at        TIMESTAMPTZ,                  -- LCL
  cy_cutoff_at         TIMESTAMPTZ,                  -- FCL CY
  si_vgm_cutoff_at     TIMESTAMPTZ,                  -- FCL SI/VGM
  forwarder_id         VARCHAR(20) REFERENCES business_partners(bp_id),
  tet_phase            VARCHAR(15),                  -- BEFORE_TET/AFTER_TET/NORMAL
  holiday_note         TEXT,
  local_note           TEXT,                          -- 베트남어 원문
  source               VARCHAR(20),                   -- EXCEL / KAKAOTALK_IMG / MANUAL
  source_image_url     TEXT,
  deleted_at           TIMESTAMPTZ,
  created_at           TIMESTAMPTZ DEFAULT NOW(),
  updated_at           TIMESTAMPTZ DEFAULT NOW(),
  created_by           UUID REFERENCES user_profiles(id)
);

CREATE INDEX IF NOT EXISTS idx_vs_dest_etd ON vessel_schedule(destination_code, etd_pol) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_vs_tet     ON vessel_schedule(tet_phase) WHERE tet_phase IS NOT NULL AND deleted_at IS NULL;

CREATE TRIGGER trg_vs_updated
  BEFORE UPDATE ON vessel_schedule FOR EACH ROW EXECUTE FUNCTION update_updated_at();

ALTER TABLE vessel_schedule ENABLE ROW LEVEL SECURITY;
CREATE POLICY "vs_read"  ON vessel_schedule FOR SELECT TO authenticated USING (deleted_at IS NULL);
CREATE POLICY "vs_write" ON vessel_schedule FOR ALL TO authenticated
  USING ((SELECT role FROM user_profiles WHERE id = auth.uid()) IN ('admin','vn_sales','shipping'));

COMMENT ON TABLE vessel_schedule IS 'VN Sales 항해 일정 마스터 (CUT OFF). 카톡 OCR 결과 + 수동 입력';

-- ─────────────────────────────────────────────
-- vessel_schedule_inbox — 카톡 메시지 파싱 큐 (신규)
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS vessel_schedule_inbox (
  inbox_id      BIGSERIAL PRIMARY KEY,
  raw_text      TEXT,
  raw_image_url TEXT,
  status        VARCHAR(20) DEFAULT 'PENDING_PARSE', -- PENDING_PARSE/PARSED/MANUAL_REVIEW/FAILED
  parsed_count  INT DEFAULT 0,
  parse_errors  JSONB,
  created_by    UUID REFERENCES user_profiles(id),
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  parsed_at     TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_vsi_status ON vessel_schedule_inbox(status);

ALTER TABLE vessel_schedule_inbox ENABLE ROW LEVEL SECURITY;
CREATE POLICY "vsi_read"  ON vessel_schedule_inbox FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "vsi_write" ON vessel_schedule_inbox FOR ALL TO authenticated
  USING ((SELECT role FROM user_profiles WHERE id = auth.uid()) IN ('admin','vn_sales','shipping'));

-- ─────────────────────────────────────────────
-- invoices — Coach VN 인보이스 추가 보강
-- 기존: bill_to_label/account_bp_id/notify_party_text/port_of_loading/final_destination/carrier/sailing_date/lc_no_date/lc_issuing_bank/remarks_text/shipping_marks/show_compensation_col/show_sample_label/show_fob_label/hs_code/freight_account_no/metadata (00019)
-- ─────────────────────────────────────────────
ALTER TABLE invoices
  ADD COLUMN IF NOT EXISTS bl_consignee_name        TEXT,
  ADD COLUMN IF NOT EXISTS bl_consignee_address     TEXT,
  ADD COLUMN IF NOT EXISTS payment_term_extra       VARCHAR(100),
  ADD COLUMN IF NOT EXISTS beneficiary_bank_name    TEXT,
  ADD COLUMN IF NOT EXISTS beneficiary_bank_address TEXT,
  ADD COLUMN IF NOT EXISTS beneficiary_account_no   VARCHAR(50),
  ADD COLUMN IF NOT EXISTS beneficiary_swift        VARCHAR(20),
  ADD COLUMN IF NOT EXISTS plan_remark              VARCHAR(50),
  ADD COLUMN IF NOT EXISTS issued_by_email          VARCHAR(100),
  ADD COLUMN IF NOT EXISTS signature_image_url      TEXT;

COMMENT ON COLUMN invoices.bl_consignee_name IS 'Box 3 "B/L Consignee" — Account&Risk와 분리';
COMMENT ON COLUMN invoices.payment_term_extra IS 'Box 9 인코텀즈 ("FOB HO CHI MINH") - T/T 옆 2번째 줄';
COMMENT ON COLUMN invoices.plan_remark IS '"2026 APR PLAN" Box 11 자동';

-- ─────────────────────────────────────────────
-- invoice_lines — Coach 전용 컬럼
-- 기존: group_no/group_label/item_description_override/color_pantone/compensation_qty_m/line_no (00019)
-- ─────────────────────────────────────────────
ALTER TABLE invoice_lines
  ADD COLUMN IF NOT EXISTS cm_code          VARCHAR(30),
  ADD COLUMN IF NOT EXISTS tooling_cost_usd DECIMAL(12,2);

COMMENT ON COLUMN invoice_lines.cm_code          IS 'Coach Material 코드 (T-79788-88)';
COMMENT ON COLUMN invoice_lines.tooling_cost_usd IS 'Coach 개발 도구비 (NULL 시 PDF에 "$ -" 표기)';

-- ─────────────────────────────────────────────
-- shipment_lines — 패킹 리스트 11컬럼 (롤별 상세)
-- ─────────────────────────────────────────────
ALTER TABLE shipment_lines
  ADD COLUMN IF NOT EXISTS roll_no         VARCHAR(20),
  ADD COLUMN IF NOT EXISTS roll_sequence   INT,
  ADD COLUMN IF NOT EXISTS rolls_qty_m     DECIMAL(10,2),
  ADD COLUMN IF NOT EXISTS cps_qty_m       DECIMAL(10,2) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_qty_m     DECIMAL(10,2),
  ADD COLUMN IF NOT EXISTS net_weight_kg   DECIMAL(10,2),
  ADD COLUMN IF NOT EXISTS gross_weight_kg DECIMAL(10,2),
  ADD COLUMN IF NOT EXISTS roll_count      INT DEFAULT 1;

COMMENT ON COLUMN shipment_lines.cps_qty_m IS 'CPS = Compensation 보상 미터 (롤별)';

CREATE INDEX IF NOT EXISTS idx_sl_shipment_seq ON shipment_lines(shipment_id, roll_sequence);

COMMIT;
