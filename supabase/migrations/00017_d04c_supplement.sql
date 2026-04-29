-- D04c supplement v2 — 1차 docs 역검증에서 발견된 누락분 반영
-- 출처: MKD-006, MKD-008, MKO-001, MKO-011, COO-001, INT-008, VNP-008
-- 일자: 2026-04-28

BEGIN;

-- ─────────────────────────────────────────────
-- 2.1 sales_orders 누락 컬럼
-- ─────────────────────────────────────────────

ALTER TABLE sales_orders ADD COLUMN IF NOT EXISTS payment_terms VARCHAR(20);
COMMENT ON COLUMN sales_orders.payment_terms IS '라인 단위 결제 조건 (FOB/CNF). business_partners.payment_terms 기본 + 라인 override. 출처: MK 위클리 col 16';

ALTER TABLE sales_orders ADD COLUMN IF NOT EXISTS bs_processed BOOLEAN DEFAULT FALSE;
COMMENT ON COLUMN sales_orders.bs_processed IS '바잉앤셀링 처리 완료 플래그. 출고팀이 B&S 자동생성 시 true. 출처: MK 위클리 col 26';

ALTER TABLE sales_orders ADD COLUMN IF NOT EXISTS base_price NUMERIC(10,4);
COMMENT ON COLUMN sales_orders.base_price IS 'Coach 5단 가격의 Base Price (factory + base + tooling + surcharge → final). 출처: Coach SAMPLE col 17';

-- ─────────────────────────────────────────────
-- 2.2 items 변형 관리
-- ─────────────────────────────────────────────

ALTER TABLE items ADD COLUMN IF NOT EXISTS variant_type VARCHAR(30);
COMMENT ON COLUMN items.variant_type IS 'OUTLET / TROLLY / CANVAS_BACKING / SOFT_UNLINED / ULTRA_THIN. 출처: MKD-006 §시사점 4';

ALTER TABLE items ADD COLUMN IF NOT EXISTS base_item_id VARCHAR(20) REFERENCES items(item_id);
COMMENT ON COLUMN items.base_item_id IS '변형 아이템의 베이스 (face STD = normal과 동일한 케이스). 예: MK SIG SM/CANVAS BACKING.base_item_id = MK SIG SM';

-- ─────────────────────────────────────────────
-- 1.1 color_standards (컬러 STD 마스터)
-- ─────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS color_standards (
  std_id              BIGSERIAL PRIMARY KEY,
  item_id             VARCHAR(20) NOT NULL REFERENCES items(item_id),
  color_id            VARCHAR(30) REFERENCES color_variants(color_id),
  raw_color_name      VARCHAR(100),

  status              VARCHAR(20) NOT NULL CHECK (status IN ('PENDING','SUBMITTED','APPROVED','REJECTED','EXPIRED','CARRY_OVER')),
  approval_date       DATE,
  approval_from       VARCHAR(50),

  carry_over_from_season VARCHAR(10),
  -- is_too_old은 GENERATED 불가(now() not immutable). 쿼리/앱에서 approval_date < now() - 4 years 로 판정.

  trial_no            INT,
  submit_date         DATE,
  approval_scan_path  TEXT,
  approval_swatch_path TEXT,

  mill                VARCHAR(50),

  factory_dispatched  BOOLEAN DEFAULT FALSE,
  factory_dispatch_date DATE,
  factory_dispatch_method VARCHAR(20),

  variant_type        VARCHAR(30),
  same_face_as        VARCHAR(20) REFERENCES items(item_id),

  mk_ny_comment       TEXT,
  mk_ny_comment_ko    TEXT,
  internal_comment    TEXT,
  additional_comments TEXT,

  std_location        VARCHAR(100),
  extra_cuttings_qty  INT,

  created_at          TIMESTAMPTZ DEFAULT now(),
  updated_at          TIMESTAMPTZ DEFAULT now(),
  deleted_at          TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_color_std_item_color ON color_standards(item_id, color_id, status);
CREATE INDEX IF NOT EXISTS idx_color_std_status_date ON color_standards(status, approval_date DESC);
CREATE INDEX IF NOT EXISTS idx_color_std_old_dates ON color_standards(approval_date) WHERE approval_date IS NOT NULL;
COMMENT ON TABLE color_standards IS 'MK STD list — 아이템×컬러 컨펌/리젝 마스터. 출처: MKD-006 (15시트 9000+ rows)';

-- ─────────────────────────────────────────────
-- 1.2 development_charts (시즌별 개발차트)
-- ─────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS development_charts (
  dev_id              BIGSERIAL PRIMARY KEY,
  request_date        DATE NOT NULL,
  season              VARCHAR(10) NOT NULL,
  brand               VARCHAR(20) NOT NULL DEFAULT 'MK',
  category            VARCHAR(20),

  print_orientation   VARCHAR(20),
  requester           VARCHAR(50),
  fds_link            VARCHAR(200),
  is_mkt              BOOLEAN DEFAULT FALSE,
  projection          VARCHAR(50),

  item_id             VARCHAR(20) REFERENCES items(item_id),
  item_name_raw       VARCHAR(200),
  quality             VARCHAR(100),
  color_name          VARCHAR(100),
  color_std_pantone   VARCHAR(50),
  working_factory     VARCHAR(50),

  status              VARCHAR(20) NOT NULL CHECK (status IN ('DROP','HOLD','PENDING_TRIAL','SENT_OUT','APPROVED')),
  latest_trial_no     INT,
  latest_etd          DATE,
  trial_count         INT DEFAULT 0,

  comments            TEXT,
  internal_comment    TEXT,

  created_at          TIMESTAMPTZ DEFAULT now(),
  updated_at          TIMESTAMPTZ DEFAULT now(),
  deleted_at          TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_dev_chart_season_status ON development_charts(season, status);
CREATE INDEX IF NOT EXISTS idx_dev_chart_item ON development_charts(item_id);
COMMENT ON TABLE development_charts IS '시즌별 개발 차트 (FA26/SP27 등). 15컬럼 + 다중 트라이얼. 출처: MKD-008/009';

-- ─────────────────────────────────────────────
-- 1.3 development_trials (개별 트라이얼)
-- ─────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS development_trials (
  trial_id            BIGSERIAL PRIMARY KEY,
  dev_id              BIGINT NOT NULL REFERENCES development_charts(dev_id) ON DELETE CASCADE,
  trial_no            INT NOT NULL,
  submit_date         DATE,
  comment_en          TEXT,
  comment_ko          TEXT,
  result              VARCHAR(20) CHECK (result IN ('APPROVED','REJECTED','PENDING','RESEND_AW')),
  rejection_reason    TEXT,
  created_at          TIMESTAMPTZ DEFAULT now(),

  UNIQUE (dev_id, trial_no)
);

CREATE INDEX IF NOT EXISTS idx_dev_trials_dev ON development_trials(dev_id);
COMMENT ON TABLE development_trials IS '트라이얼 1ST/2ND/3RD 이력 + 영문 코멘트 + AI 한국어 요약. 출처: MKD-008';

-- ─────────────────────────────────────────────
-- 1.4 pdt_following (VN PDT 추적)
-- ─────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS pdt_following (
  pdt_id              BIGSERIAL PRIMARY KEY,
  cmp                 VARCHAR(50) NOT NULL,
  cm_code             VARCHAR(20) NOT NULL,
  cm_description      TEXT,
  color_full          VARCHAR(200),
  p_code              VARCHAR(20),
  scale               VARCHAR(20),
  has_script          BOOLEAN,
  thickness_mm        NUMERIC(4,2),
  pu_color_approved   BOOLEAN DEFAULT FALSE,
  type_of_rp          VARCHAR(10),
  film_code           VARCHAR(30),
  backing_type        VARCHAR(30),
  submission_status   VARCHAR(30),
  month_plan          VARCHAR(20),

  created_at          TIMESTAMPTZ DEFAULT now(),
  updated_at          TIMESTAMPTZ DEFAULT now(),

  UNIQUE (cmp)
);

CREATE INDEX IF NOT EXISTS idx_pdt_cm_code ON pdt_following(cm_code);
CREATE INDEX IF NOT EXISTS idx_pdt_pu_approved ON pdt_following(pu_color_approved);
COMMENT ON TABLE pdt_following IS 'VN PDT 추적 (CMP=CM+P.code 복합키). 16,346 컬럼 엑셀 → 정규화. 출처: VNP-008';

CREATE TABLE IF NOT EXISTS pdt_status_log (
  log_id              BIGSERIAL PRIMARY KEY,
  pdt_id              BIGINT NOT NULL REFERENCES pdt_following(pdt_id) ON DELETE CASCADE,
  log_date            DATE NOT NULL,
  status              VARCHAR(50),
  qty_m               NUMERIC(10,2),
  comment             TEXT,
  created_at          TIMESTAMPTZ DEFAULT now(),

  UNIQUE (pdt_id, log_date)
);

CREATE INDEX IF NOT EXISTS idx_pdt_log_date ON pdt_status_log(pdt_id, log_date DESC);
COMMENT ON TABLE pdt_status_log IS 'PDT 날짜별 상태 로그. 16,330+ 날짜 컬럼 → 정규화';

-- ─────────────────────────────────────────────
-- 3.1 invoices.pi_terms (9개 조건)
-- ─────────────────────────────────────────────

ALTER TABLE invoices ADD COLUMN IF NOT EXISTS pi_terms JSONB;
COMMENT ON COLUMN invoices.pi_terms IS 'PI 9개 조건항목 JSONB (price_terms/time_of_shipment/payment_terms/validity/inspection/packing/manufacturer/other/additional_conditions). 출처: INT-008';

-- ─────────────────────────────────────────────
-- 3.2 solto_entities 은행 + 디렉터
-- ─────────────────────────────────────────────

ALTER TABLE solto_entities ADD COLUMN IF NOT EXISTS bank_name VARCHAR(100);
ALTER TABLE solto_entities ADD COLUMN IF NOT EXISTS bank_branch VARCHAR(100);
ALTER TABLE solto_entities ADD COLUMN IF NOT EXISTS bank_address VARCHAR(200);
ALTER TABLE solto_entities ADD COLUMN IF NOT EXISTS bank_account_no VARCHAR(50);
ALTER TABLE solto_entities ADD COLUMN IF NOT EXISTS swift_code VARCHAR(20);
ALTER TABLE solto_entities ADD COLUMN IF NOT EXISTS director_name VARCHAR(50);
ALTER TABLE solto_entities ADD COLUMN IF NOT EXISTS director_title VARCHAR(50);
ALTER TABLE solto_entities ADD COLUMN IF NOT EXISTS signature_image_path TEXT;

-- ─────────────────────────────────────────────
-- 3.3 invoice_lines 그룹화 (PI PDF Korea/Vietnam → Description → Color 그룹)
-- ─────────────────────────────────────────────

ALTER TABLE invoice_lines ADD COLUMN IF NOT EXISTS location VARCHAR(20);
COMMENT ON COLUMN invoice_lines.location IS 'Korea / Vietnam — PI PDF Location 그룹. 출처: INT-008';
ALTER TABLE invoice_lines ADD COLUMN IF NOT EXISTS group_key VARCHAR(50);
COMMENT ON COLUMN invoice_lines.group_key IS 'PDF 그룹화 키 (location + item_id) — Description 1번 + 컬러 sub-row N개';

COMMIT;
