# D04c: 논리 스키마 보강 v2 (1차 docs 역검증 누락분)

> **작성**: 2026-04-28
> **배경**: D04/D04a/D04b가 1차 docs에서 명시한 시사점을 일부 누락. raw 파일(MK STD list 15시트, Coach VNP PDT Following 16,346컬럼, MK Development Chart, FDS, MK 파일 설명서)을 직접 열어 확인한 결과 발견.
> **범위**: 신규 테이블 4개 + 기존 테이블 컬럼 9개 + 핵심 연동 명세 1개

---

## 1. 신규 테이블

### 1.1 `color_standards` (컬러 STD 마스터) — MKD-006 시사점

**원천**: `MK STD list (메인).xls` 15시트, 9,000+ rows. 아이템×컬러별 컨펌/리젝 이력.

```sql
CREATE TABLE color_standards (
  std_id              BIGSERIAL PRIMARY KEY,
  item_id             VARCHAR(20) NOT NULL REFERENCES items(item_id),
  color_id            VARCHAR(30) REFERENCES color_variants(color_id),  -- nullable: STD 등록 시 컬러가 미정인 경우 있음
  raw_color_name      VARCHAR(100),                                      -- 원본 컬러명 (color_variants 매칭 전)

  -- STD 상태
  status              VARCHAR(20) NOT NULL CHECK (status IN ('PENDING','SUBMITTED','APPROVED','REJECTED','EXPIRED','CARRY_OVER')),
  approval_date       DATE,
  approval_from       VARCHAR(50),  -- 승인자 (Skylar 등 MK NY 담당자)

  -- Carry-Over 추적
  carry_over_from_season VARCHAR(10),    -- 'HOLIDAY17', 'TRANS20' 등 — C/O 원천 시즌
  is_too_old          BOOLEAN GENERATED ALWAYS AS (
    -- 4년 이상 경과 시 자동 too_old (Skylar 코멘트 분석 결과)
    approval_date IS NOT NULL AND approval_date < CURRENT_DATE - INTERVAL '4 years'
  ) STORED,

  -- 트라이얼
  trial_no            INT,
  submit_date         DATE,
  approval_scan_path  TEXT,
  approval_swatch_path TEXT,

  -- 제조 공장
  mill                VARCHAR(50),

  -- 발송 이력
  factory_dispatched  BOOLEAN DEFAULT FALSE,
  factory_dispatch_date DATE,
  factory_dispatch_method VARCHAR(20),  -- 버스/택배/경동/핸드캐리

  -- 변형 (face/backing)
  variant_type        VARCHAR(30),  -- OUTLET / TROLLY / CANVAS_BACKING / SOFT_UNLINED / ULTRA_THIN
  same_face_as        VARCHAR(20) REFERENCES items(item_id),  -- "face STD = normal MK SIG SM과 동일" 케이스

  -- 코멘트
  mk_ny_comment       TEXT,         -- Skylar 코멘트 (영문)
  mk_ny_comment_ko    TEXT,         -- AI 한국어 요약 (INT-005 #6 자동화)
  internal_comment    TEXT,
  additional_comments TEXT,         -- "추가컨펌 코멘트"

  -- 위치 + 재고
  std_location        VARCHAR(100), -- "9/6유성", "본사 STD실", "FULIN VN" 등
  extra_cuttings_qty  INT,

  -- ★★★ 2026-05-12 추가 — MKD-006 §8a 운영 4컬럼 (이전 D04c/D04e 분석 누락)
  factory_delivery_log         TEXT,        -- "2/6 YS전달 오경배 차장님 경동" 형식 자유 메모
  extra_cutting_history        JSONB,        -- [{date, recipient:'MK', items:[{cat:'HB',qty:30},{cat:'FTW',qty:12}]}]
  additional_approval_comment  TEXT,        -- "IVY AS DULLEST", "AS BLUEST"
  std_storage_code             VARCHAR(50),  -- "MK SIG STD 6 - 40" / "SOLID 1 - 23"

  created_at          TIMESTAMPTZ DEFAULT now(),
  updated_at          TIMESTAMPTZ DEFAULT now(),
  deleted_at          TIMESTAMPTZ
);

CREATE INDEX idx_color_std_item_color ON color_standards(item_id, color_id, status);
CREATE INDEX idx_color_std_status_date ON color_standards(status, approval_date DESC);
CREATE INDEX idx_color_std_too_old ON color_standards(is_too_old) WHERE is_too_old = TRUE;
CREATE INDEX idx_color_std_storage ON color_standards(std_storage_code);  -- 2026-05-12
```

**2026-05-12 컬럼 추가 근거**: MKD-006 §8a 운영 스크린샷 정밀 분석 — Sheet1 실제는 14컬럼이며 PDF 풀스캔조차 4개 누락. 이 컬럼들이 없으면 운영팀이 STD 보관 위치 / Extra cutting 발송 / 추가 코멘트 추적이 불가능 → 엑셀로 회귀.

**비즈니스 규칙**:
- PI 발행 시: `(item_id, color_id, status='APPROVED', is_too_old=false)` 검색 → 없으면 **PENDING/STD 경고**
- 매주 cron: `is_too_old = TRUE` 행 → 알림 ("HOLIDAY'17 carry-over color, please submit new")
- Comment 자동 분류 (INT-005 MK개발팀 #2): `mk_ny_comment` (영문) → AI → `mk_ny_comment_ko` + status (APPROVED/REJECTED) 자동 갱신

### 1.2 `development_charts` (개발차트) — MKD-008/009 시사점

**원천**: `FA'26 MK Development Chart (2025).xlsx`, `SP27 MK development chart(2026).xlsx` — 시즌별 개발 진행 추적.

```sql
CREATE TABLE development_charts (
  dev_id              BIGSERIAL PRIMARY KEY,
  request_date        DATE NOT NULL,                                    -- DATE 컬럼
  season              VARCHAR(10) NOT NULL,                             -- 'SP27', 'FA26'
  brand               VARCHAR(20) NOT NULL DEFAULT 'MK',                -- MK/COACH/KS
  category            VARCHAR(20),                                       -- 'SIG_HBFW' / 'PRINT' / 'FTW' / 'PATTERN'

  -- 요청 정보
  print_orientation   VARCHAR(20),                                       -- '90도 회전' / '정방향'
  requester           VARCHAR(50),                                       -- 'Christii', 'REQUESTED BY F.F'
  fds_link            VARCHAR(200),                                      -- FDS 파일 참조
  is_mkt              BOOLEAN DEFAULT FALSE,                             -- MKT 표시 여부
  projection          VARCHAR(50),                                       -- 'C/O (SP'25)' / NULL

  -- 아이템
  item_id             VARCHAR(20) REFERENCES items(item_id),
  item_name_raw       VARCHAR(200),                                      -- 'MK SIG SM (OUTLET)'
  quality             VARCHAR(100),                                      -- 'MK PEBBLE & OUTLET' / 'SEMI LUX & OUTLET'
  color_name          VARCHAR(100),                                      -- 'LOTUS/#12-2903'
  color_std_pantone   VARCHAR(50),                                       -- 'PANTONE# 16-1338'
  working_factory     VARCHAR(50),                                       -- 'VN' / '2/27✔'

  -- 트라이얼 진행
  status              VARCHAR(20) NOT NULL CHECK (status IN ('DROP','HOLD','PENDING_TRIAL','SENT_OUT','APPROVED')),
  latest_trial_no     INT,
  latest_etd          DATE,
  trial_count         INT DEFAULT 0,                                     -- 1ST/2ND/3RD ...

  -- 코멘트
  comments            TEXT,                                              -- 다중 트라이얼 누적 코멘트
  internal_comment    TEXT,                                              -- 내부코멘트

  created_at          TIMESTAMPTZ DEFAULT now(),
  updated_at          TIMESTAMPTZ DEFAULT now(),
  deleted_at          TIMESTAMPTZ
);

CREATE INDEX idx_dev_chart_season_status ON development_charts(season, status);
CREATE INDEX idx_dev_chart_item ON development_charts(item_id);
```

### 1.3 `development_trials` (개별 트라이얼 이력)

**원천**: 같은 dev_id에 1ST/2ND/3RD 트라이얼이 누적되는 패턴.

```sql
CREATE TABLE development_trials (
  trial_id            BIGSERIAL PRIMARY KEY,
  dev_id              BIGINT NOT NULL REFERENCES development_charts(dev_id) ON DELETE CASCADE,
  trial_no            INT NOT NULL,                                      -- 1, 2, 3 (1ST, 2ND, 3RD)
  submit_date         DATE,
  comment_en          TEXT,                                              -- 영문 원본 (NYO 발신)
  comment_ko          TEXT,                                              -- AI 한국어 요약
  result              VARCHAR(20) CHECK (result IN ('APPROVED','REJECTED','PENDING','RESEND_AW')),
  rejection_reason    TEXT,                                              -- 'too pale', 'too dark', etc.
  created_at          TIMESTAMPTZ DEFAULT now(),

  UNIQUE (dev_id, trial_no)
);

CREATE INDEX idx_dev_trials_dev ON development_trials(dev_id);
```

**연동**: 새 트라이얼 발송 시 → development_charts.latest_trial_no, latest_etd 자동 갱신.

### 1.4 `pdt_following` (VN PDT 추적) — VNP-008 시사점

**원천**: `SELENA-COACH & KS PDT FOLLOWING.xlsx` 16,346 컬럼 (날짜별 상태). DB로 정규화.

```sql
CREATE TABLE pdt_following (
  pdt_id              BIGSERIAL PRIMARY KEY,
  cmp                 VARCHAR(50) NOT NULL,                              -- CM+P.code 복합키 (예: 'T-79783-90-P13772')
  cm_code             VARCHAR(20) NOT NULL,                              -- 'T-79783-90' (Coach material code)
  cm_description      TEXT,
  color_full          VARCHAR(200),                                      -- 'SIGCTEXT BROWN/KAHKI - P13772'
  p_code              VARCHAR(20),                                       -- 'P13772' (ECV 입력)
  scale               VARCHAR(20),                                       -- '10.6cm' (CM description에서 추출)
  has_script          BOOLEAN,                                           -- WITH/NO SCRIPT
  thickness_mm        NUMERIC(4,2),                                      -- 0.62, 0.65 등
  pu_color_approved   BOOLEAN DEFAULT FALSE,                             -- PU side color approval
  type_of_rp          VARCHAR(10),                                       -- Roll / Piece
  film_code           VARCHAR(30),
  backing_type        VARCHAR(30),
  submission_status   VARCHAR(30),
  month_plan          VARCHAR(20),

  created_at          TIMESTAMPTZ DEFAULT now(),
  updated_at          TIMESTAMPTZ DEFAULT now(),

  UNIQUE (cmp)
);

CREATE INDEX idx_pdt_cm_code ON pdt_following(cm_code);
CREATE INDEX idx_pdt_pu_approved ON pdt_following(pu_color_approved);
```

```sql
-- 날짜별 상태 로그 (16,346 컬럼 → 행 단위로 정규화)
CREATE TABLE pdt_status_log (
  log_id              BIGSERIAL PRIMARY KEY,
  pdt_id              BIGINT NOT NULL REFERENCES pdt_following(pdt_id) ON DELETE CASCADE,
  log_date            DATE NOT NULL,
  status              VARCHAR(50),                                       -- 'PRODUCING', 'INSPECTING', 'APPROVED' 등
  qty_m               NUMERIC(10,2),
  comment             TEXT,
  created_at          TIMESTAMPTZ DEFAULT now(),

  UNIQUE (pdt_id, log_date)
);
```

---

## 2. 기존 테이블 컬럼 보강

### 2.1 `sales_orders` 누락 컬럼 (MKO-001/COO-001 시사점)

```sql
ALTER TABLE sales_orders ADD COLUMN payment_terms VARCHAR(20);
-- 라인 단위 결제 조건 (FOB/CNF). business_partners.payment_terms 기본값 + 라인 override.
-- 출처: MK 위클리 col 16 'MATERIAL PAYMENT TERMS', INT-008

ALTER TABLE sales_orders ADD COLUMN bs_processed BOOLEAN DEFAULT FALSE;
-- 바잉앤셀링 처리 완료 플래그. 출고팀이 B&S 자동생성 시 true로.
-- 출처: MK 위클리 col 26 '바잉엔 셀링 여부', SHP-002

ALTER TABLE sales_orders ADD COLUMN base_price NUMERIC(10,4);
-- Coach 5단 가격의 Base Price (factory + base + tooling + surcharge → final).
-- 출처: Coach 위클리 SAMPLE col 17 'Base Price (US$)', COO-001
```

### 2.2 `items` 변형 관리 (MKD-006 시사점)

```sql
ALTER TABLE items ADD COLUMN variant_type VARCHAR(30);
-- 'OUTLET', 'TROLLY', 'CANVAS_BACKING', 'SOFT_UNLINED', 'ULTRA_THIN'
-- 동일 베이스 아이템(예: MK SIG SM)의 변형 구분

ALTER TABLE items ADD COLUMN base_item_id VARCHAR(20) REFERENCES items(item_id);
-- 변형 아이템의 베이스 아이템 (face STD = normal과 동일한 케이스)
-- 예: MK SIG SM/CANVAS BACKING의 base_item_id = MK SIG SM
```

### 2.3 `fabric_detail_sheets` (FDS) — 위클리 단가의 진짜 출처 명시

**MKO-011 핵심 발견**: "단가(판매가)와 납기는 개발팀의 FDS에서 가져온다."

D04 §6.4에 fabric_detail_sheets 테이블 이미 정의되어 있으나, **`getActivePrice` 우선순위**가 명세 안 됨. 보강:

```sql
-- price_lookup 우선순위:
-- 1. fabric_detail_sheets (item_id + bp_id + season) — 개발팀이 등록한 FDS 가격
-- 2. price_list_items (item_id + bp_id + ...) — 운영용 단가
-- 3. fabric_detail_sheets (item_id + season, bp 무관) — 일반 FDS 가격
-- 4. NULL (수동 입력 필요)
--
-- 즉 master/prices(price_list_items)는 "FDS 미등록 시 fallback".
```

`getActivePrice` 함수를 fabric_detail_sheets 우선 lookup으로 수정 필요.

---

## 3. PI PDF 템플릿 보강 (INT-008 시사점)

### 3.1 9개 조건 모두 — `pi_terms` JSONB

D04에 invoices.terms 필드를 JSONB로 보강:

```sql
ALTER TABLE invoices ADD COLUMN pi_terms JSONB;
-- 9개 조건 (MK PI.xls row 16~25)
-- {
--   "price_terms": "FOB",
--   "time_of_shipment": "ASAP after PI confirmation",
--   "payment_terms": "T/T AFTER SHIPMENT within 60 days",
--   "validity": "Good until THE END OF 2025",
--   "inspection": "Buyer inspection at factory",
--   "packing": "Standard export packing (Loose packing)",
--   "manufacturer": "SOLTO INDUSTRIES CO., LTD.",
--   "other": "...",
--   "additional_conditions": "Shipment tolerance ±3% acceptable"
-- }
```

### 3.2 `solto_entities` 보강 — Bank info 세분화 + Director

```sql
ALTER TABLE solto_entities ADD COLUMN bank_name VARCHAR(100);
ALTER TABLE solto_entities ADD COLUMN bank_branch VARCHAR(100);
ALTER TABLE solto_entities ADD COLUMN bank_address VARCHAR(200);
ALTER TABLE solto_entities ADD COLUMN bank_account_no VARCHAR(50);
ALTER TABLE solto_entities ADD COLUMN swift_code VARCHAR(20);
ALTER TABLE solto_entities ADD COLUMN director_name VARCHAR(50);     -- 'Michael Chang'
ALTER TABLE solto_entities ADD COLUMN director_title VARCHAR(50);    -- 'Managing Director'
ALTER TABLE solto_entities ADD COLUMN signature_image_path TEXT;     -- 서명 이미지 storage 경로
```

### 3.3 라인 그룹화 — `invoice_lines` 보강

```sql
ALTER TABLE invoice_lines ADD COLUMN location VARCHAR(20);
-- 'Korea' / 'Vietnam' (factory_id 기반 자동 결정 또는 수동 override)
ALTER TABLE invoice_lines ADD COLUMN group_key VARCHAR(50);
-- PDF 그룹화용 키 (location + item_id) — 같은 그룹은 description 1번 + 컬러 sub-row N개로 표시
```

---

## 4. PI PDF 렌더링 로직 변경

`apps/web/src/lib/pdf/pi-template.tsx` 보강 필요:

```typescript
interface PiPdfData {
  // ... 기존 ...
  terms: {
    price_terms?: string
    time_of_shipment?: string
    payment_terms?: string
    validity?: string
    inspection?: string
    packing?: string
    manufacturer?: string
    other?: string
    additional_conditions?: string
  }
  entity: {
    // ... +
    bank: {
      name: string
      branch?: string
      address: string
      account_no: string
      swift?: string
    }
    director: { name: string; title: string; signature_url?: string }
  }
  groups: PiGroup[]  // location → description → colors 그룹화
}

interface PiGroup {
  location: string         // 'Korea' / 'Vietnam'
  items: {
    description: string    // 'MK SIG MD' (한 번만 표시)
    colors: { color: string; qty: number; unit_price: number; amount: number; x_mill_date?: string }[]
  }[]
}
```

---

## 5. 마이그레이션 17 (이 파일의 DDL을 실제 DB에 적용)

별도 SQL 파일: `supabase/migrations/00017_d04c_supplement.sql`

```sql
BEGIN;

-- 2.1
ALTER TABLE sales_orders ADD COLUMN IF NOT EXISTS payment_terms VARCHAR(20);
ALTER TABLE sales_orders ADD COLUMN IF NOT EXISTS bs_processed BOOLEAN DEFAULT FALSE;
ALTER TABLE sales_orders ADD COLUMN IF NOT EXISTS base_price NUMERIC(10,4);

-- 2.2
ALTER TABLE items ADD COLUMN IF NOT EXISTS variant_type VARCHAR(30);
ALTER TABLE items ADD COLUMN IF NOT EXISTS base_item_id VARCHAR(20) REFERENCES items(item_id);

-- 1.1 color_standards
CREATE TABLE IF NOT EXISTS color_standards (...);  -- 위 정의

-- 1.2 development_charts
CREATE TABLE IF NOT EXISTS development_charts (...);

-- 1.3 development_trials
CREATE TABLE IF NOT EXISTS development_trials (...);

-- 1.4 pdt_following + pdt_status_log
CREATE TABLE IF NOT EXISTS pdt_following (...);
CREATE TABLE IF NOT EXISTS pdt_status_log (...);

-- 3.1 invoices.pi_terms
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS pi_terms JSONB;

-- 3.2 solto_entities 은행/디렉터
ALTER TABLE solto_entities ADD COLUMN IF NOT EXISTS bank_name VARCHAR(100);
-- ... (bank_branch, bank_address, bank_account_no, swift_code, director_name, director_title, signature_image_path)

-- 3.3 invoice_lines 그룹화
ALTER TABLE invoice_lines ADD COLUMN IF NOT EXISTS location VARCHAR(20);
ALTER TABLE invoice_lines ADD COLUMN IF NOT EXISTS group_key VARCHAR(50);

COMMIT;
```

---

## 6. 후속 화면 명세 (D09 보강 대상)

이 supplement는 스키마만 다룸. 다음 화면들은 별도 D09 보강 필요:

| 화면 | 신설/보강 | 의존 |
|---|---|---|
| `/development/std-list` (신설) | INT-005 MK개발팀 #4 통합 조회 | color_standards |
| `/development/dev-chart` (신설) | MKD-008 개발차트 | development_charts + development_trials |
| `/development/trials` (보강) | 다중 트라이얼 타임라인 | development_trials |
| `/quality/pdt-following` (신설) | VNP CMP 추적 | pdt_following + pdt_status_log |
| `/weekly` (보강) | payment_terms / bs_processed 컬럼, base_price 표시 | sales_orders |
| `/pi/create` & `/pi/[id]` (보강) | 9개 조건, 라인 그룹화, 은행/Director | invoices.pi_terms, invoice_lines.location/group_key, solto_entities |

---

## 7. 출처 매핑 (역추적용)

| 본 supplement 항목 | 1차 docs | 2차 누락 | 3차 누락 |
|---|---|---|---|
| 1.1 color_standards | MKD__std-list.md §시사점 1 | S06 | D04 |
| 1.2 development_charts | MKD__dev-chart-sp27.md §시사점 1 | S06 | D04 |
| 1.3 development_trials | MKD__dev-chart-sp27.md §시사점 2 | S06 | D04 |
| 1.4 pdt_following | VNP__pdt-following.md §시사점 1 | S06 | D04 |
| 2.1 sales_orders 컬럼 | MKO__weekly.md §시사점 1 | (S02 부분) | D04/D08 |
| 2.2 items 변형 | MKD__std-list.md §시사점 4 | S01 | D04 |
| 2.3 FDS 우선순위 | MKO__file-guide.md §시사점 2 | S02 | D04/D07 |
| 3.x PI 템플릿 | INT__pi-format.md §시사점 1~5 | (부분) | D09 §4 |
