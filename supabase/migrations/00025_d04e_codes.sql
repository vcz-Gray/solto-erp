-- D04e §7: code_master 카테고리 7개 추가
-- PORT_CODE / BL_TYPE / FREIGHT_TERMS / TRIAL_STATUS / DEV_DIVISION / BS_LINE_TYPE / FG_MONTH_TO_SEASON

BEGIN;

-- ─────────────────────────────────────────────
-- PORT_CODE — 항구 마스터
-- ─────────────────────────────────────────────
INSERT INTO code_master (category, code, label, label_en, sort_order) VALUES
  ('PORT_CODE','MAA','첸나이, 인도','Chennai, India',10),
  ('PORT_CODE','CGP','치타공, 방글라데시','Chittagong, Bangladesh',20),
  ('PORT_CODE','MNL','마닐라, 필리핀','Manila, Philippines',30),
  ('PORT_CODE','VNCLI','깟라이, 호치민','Cat Lai, HCMC, Vietnam',40),
  ('PORT_CODE','ICD_TRANSIMEX','트란시멕스 ICD','Transimex Inland Container Depot',50)
ON CONFLICT (category, code) DO NOTHING;

-- ─────────────────────────────────────────────
-- BL_TYPE
-- ─────────────────────────────────────────────
INSERT INTO code_master (category, code, label, label_en, sort_order) VALUES
  ('BL_TYPE','ORIGINAL','원본 B/L','Original B/L',10),
  ('BL_TYPE','SURRENDER','서렌더','Surrender B/L',20),
  ('BL_TYPE','SWB','SWB','Sea Waybill',30)
ON CONFLICT (category, code) DO NOTHING;

-- ─────────────────────────────────────────────
-- FREIGHT_TERMS
-- ─────────────────────────────────────────────
INSERT INTO code_master (category, code, label, label_en, sort_order) VALUES
  ('FREIGHT_TERMS','PREPAID','선불','Freight Prepaid',10),
  ('FREIGHT_TERMS','COLLECT','착불','Freight Collect at Destination',20)
ON CONFLICT (category, code) DO NOTHING;

-- ─────────────────────────────────────────────
-- TRIAL_STATUS — 컬러 트라이얼 4단계 상태
-- ─────────────────────────────────────────────
INSERT INTO code_master (category, code, label, label_en, extra, sort_order) VALUES
  ('TRIAL_STATUS','DROP_HOLD','중단/보류','Drop or Hold','{"color":"#DC2626"}',10),
  ('TRIAL_STATUS','PENDING_TRIAL','트라이얼 대기','Pending Trial','{"color":"#9333EA"}',20),
  ('TRIAL_STATUS','SENT_OUT','발송 완료','Sent Out','{"color":"#FACC15"}',30),
  ('TRIAL_STATUS','APPROVED','승인','Approved','{"color":"#16A34A"}',40)
ON CONFLICT (category, code) DO NOTHING;

-- ─────────────────────────────────────────────
-- DEV_DIVISION — 개발차트 사업부
-- ─────────────────────────────────────────────
INSERT INTO code_master (category, code, label, label_en, sort_order) VALUES
  ('DEV_DIVISION','OUTLET','아울렛','Outlet',10),
  ('DEV_DIVISION','MAINLINE','메인라인','Mainline',20),
  ('DEV_DIVISION','AW','AW','Autumn-Winter',30),
  ('DEV_DIVISION','CDLOD','CDLOD','CDLOD',40)
ON CONFLICT (category, code) DO NOTHING;

-- ─────────────────────────────────────────────
-- BS_LINE_TYPE — B&S 라인 타입
-- ─────────────────────────────────────────────
INSERT INTO code_master (category, code, label, label_en, sort_order) VALUES
  ('BS_LINE_TYPE','TRADE','정상 거래','Trade Line',10),
  ('BS_LINE_TYPE','COST','부가 비용','Cost Line (택배비/파렛/부가세)',20),
  ('BS_LINE_TYPE','DOMESTIC','국내 거래','Domestic (G-code 거래명세표)',30)
ON CONFLICT (category, code) DO NOTHING;

-- ─────────────────────────────────────────────
-- FG_MONTH_TO_SEASON — FG 생산월 → 시즌 매핑
-- ─────────────────────────────────────────────
INSERT INTO code_master (category, code, label, label_en, extra, sort_order) VALUES
  ('FG_MONTH_TO_SEASON', 'FA', '가을(Fall)', 'Fall', '{"months":[6,7,8]}', 10),
  ('FG_MONTH_TO_SEASON', 'HO', '홀리데이(Holiday)', 'Holiday', '{"months":[9,10,11]}', 20),
  ('FG_MONTH_TO_SEASON', 'SP', '봄(Spring)', 'Spring', '{"months":[12,1,2]}', 30),
  ('FG_MONTH_TO_SEASON', 'SU', '여름(Summer)', 'Summer', '{"months":[3,4,5]}', 40)
ON CONFLICT (category, code) DO NOTHING;

COMMIT;
