# D04e: PDF 풀스캔 결과 스키마 보충 (F-2 cascade)

## 배경

2026-04-29 기준 1차 raw-analysis 파일 중 11개를 LibreOffice PDF로 변환 후 정밀 재분석. xlsx → Python 분석에서 손실된 셀 색상/병합/이미지/사용자 메모를 시각적으로 재추출. 이 문서는 D04(논리 스키마) + D04c(보충) + D04d(STPO/Invoice rework)에 추가로 반영해야 할 컬럼/테이블 변경을 통합 정리한다.

## 영향받는 영역

| 도메인 | 영향 | 신규/변경 |
|--------|------|---------|
| Master Data | items, color_variants, business_partners | 컬럼 추가 |
| Sales | sales_orders | 6+ 컬럼 추가 |
| Logistics | shipments, vessel_schedule, invoices, shipment_lines, invoice_lines | 다수 |
| Finance | buying_selling | 컬럼 추가 |
| Development | color_standards (재설계), color_trial_events (신규), color_trial_comments (신규) |
| AI/Engine | vessel_schedule_inbox (신규) |
| 코드 마스터 | PORT_CODE, FG_MONTH_TO_SEASON, LINE_TYPE 카테고리 추가 |

---

## 1. Master Data 도메인

### 1.1 `items` 테이블 — ITEM NAME 변형 분해

원천: MK STD list / MK 위클리 PDF — "MK SIG SM"이 30+ 변형 존재.

```sql
ALTER TABLE items
  ADD COLUMN base_construction VARCHAR(50),  -- "COATED TWILL", "PEBBLE PVC", "Heritage canvas"
  ADD COLUMN size_class        VARCHAR(20),  -- SM/MD/XS/EM/XXS
  ADD COLUMN backing           VARCHAR(50),  -- "outlet/off price", "CANVAS", "UNDERGLASS", "50g nonwoven"
  ADD COLUMN sub_line          VARCHAR(20),  -- MAINLINE/OUTLET/SOFT_UNLINED/ULTRA_THIN
  ADD COLUMN special_feature   TEXT;          -- 자유 표기 보존
```

### 1.2 `color_variants` 테이블 — base/Pantone 분리

원천: MK STD list / Coach Weekly PDF — "PALE BLUE (base: ADMIRAL)" / Pantone P##### vs ##### 형식.

```sql
ALTER TABLE color_variants
  ADD COLUMN base_color       VARCHAR(50),    -- ADMIRAL, NATURAL
  ADD COLUMN logo_color       VARCHAR(50),    -- BLACK MK LOGO
  ADD COLUMN pantone_code     VARCHAR(20),     -- P24134 / 61930
  ADD COLUMN pantone_legacy   BOOLEAN DEFAULT FALSE,  -- 5자리 구형 P없음
  ADD COLUMN previous_pantone VARCHAR(20),     -- 변경 추적
  ADD COLUMN change_log       JSONB DEFAULT '{}';
```

### 1.3 `business_partners` — SP별 시각 컬러

원천: MK 위클리 PDF — SP별로 행 배경색이 자동 매핑됨.

```sql
ALTER TABLE business_partners
  ADD COLUMN display_color VARCHAR(10);  -- YELLOW/GREEN/ORANGE/BLUE/GRAY (위클리 행 컬러)
```

---

## 2. Sales 도메인

### 2.1 `sales_orders` — 6+ 신규 컬럼

원천: MK 위클리 / Coach Weekly PDF.

```sql
ALTER TABLE sales_orders
  -- MK 위클리 신규 컬럼
  ADD COLUMN of_mois              VARCHAR(10),   -- "OCT" / "NOV" 발주월
  ADD COLUMN mk_registered_at     DATE,           -- "미 등록일" (PO 등록일과 별도)
  ADD COLUMN std_status           VARCHAR(20),    -- APPROVED/PENDING/MISSING
  ADD COLUMN shipped_without_std  BOOLEAN DEFAULT FALSE,  -- "미 인증 발송 여부"
  ADD COLUMN row_color_override   VARCHAR(10),    -- 사용자 정의 컬러
  ADD COLUMN custom_notes         JSONB DEFAULT '{}',  -- (pink) 컬럼 사용자 메모

  -- Coach Weekly 신규 컬럼
  ADD COLUMN add_coh_code         VARCHAR(20),    -- AD-COH-857 (변경 발주 그룹)
  ADD COLUMN bulk_status          VARCHAR(20) DEFAULT 'BULK',  -- BULK/NO_BULK/SAMPLE_ONLY
  ADD COLUMN lead_time_weeks      INT,             -- 4/5/6/7 (LT 명시 단위)
  ADD COLUMN row_status_color     VARCHAR(10);     -- YELLOW/WHITE/GRAY/GRADIENT
```

### 2.2 `sales_orders.type` 누락 컬럼 추가 (1차→3차 cascade 갭 정정)

원천: MKO-001 col 0 TYPE 컬럼이 D04 본문에서 누락된 채 D07에서는 `division`으로 잘못 매핑되고 D04 `test_results.clarification`에만 ENUM으로 들어가 있던 것을 정정.

```sql
ALTER TABLE sales_orders
  ADD COLUMN type VARCHAR(2);   -- 'HB' (Handbag) / 'FW' (Footwear)
COMMENT ON COLUMN sales_orders.type IS '제품 카테고리: 핸드백(HB) vs 풋웨어(FW). MKO-001 col 0 TYPE.';
```

> **division과 별개 차원**:
> - `type` (HB/FW) = 제품 카테고리
> - `division` (OUTLET/MAINLINE/CUTUP) = 사업부
> 두 컬럼은 동시 존재하므로 ENUM 한 칸에 합치면 안 된다.

---

## 3. Logistics 도메인

### 3.1 `shipments` — Booking Request 풀 양식 반영

원천: VNS-006 Booking Request PDF.

```sql
ALTER TABLE shipments
  -- 운송 옵션 (3-way / 2-way / 토글)
  ADD COLUMN bl_type              VARCHAR(15) DEFAULT 'SURRENDER',  -- ORIGINAL/SURRENDER/SWB
  ADD COLUMN freight_terms        VARCHAR(10) DEFAULT 'COLLECT',    -- PREPAID/COLLECT
  ADD COLUMN service_type         VARCHAR(15),                       -- PORT_PORT/PORT_DOOR
  ADD COLUMN door_delivery_address TEXT,

  -- 화물 정보
  ADD COLUMN shipping_mark        VARCHAR(100),    -- "<DLX BAGS PHILS. INC.>"
  ADD COLUMN final_destination_note TEXT,           -- "AFAB Mariveles..." 자유무역지역
  ADD COLUMN bl_nature_code       VARCHAR(10),      -- 필리핀 통관 "24"
  ADD COLUMN bl_description       VARCHAR(50) DEFAULT 'WOVEN FABRIC',  -- 통관 품명
  
  -- 운송 항만
  ADD COLUMN place_of_receipt     VARCHAR(100),
  ADD COLUMN port_of_loading      VARCHAR(100),
  ADD COLUMN port_of_discharge    VARCHAR(100),
  ADD COLUMN place_of_delivery    VARCHAR(100),
  ADD COLUMN vessel_voyage        VARCHAR(100);
```

### 3.2 `vessel_schedule` — 신규 테이블 (CUT OFF 자유텍스트 정형화)

원천: VNS-017 CUT OFF PDF — VESSEL 시트들은 자유 텍스트 5필드 블록.

```sql
CREATE TABLE vessel_schedule (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  destination_code     VARCHAR(10) REFERENCES code_master(code),  -- MAA/CGP/MNL
  vessel_name          VARCHAR(100),                  -- "RACHA BHUM"
  voyage_no            VARCHAR(20),                   -- "W208"
  direct_flag          BOOLEAN DEFAULT TRUE,           -- Direct/Transit
  pol_code             VARCHAR(20),                    -- "CAT LAI (VNCLI)" / "ICD TRANSIMEX"
  etd_pol              DATE,
  eta_pod              DATE,
  cfs_cutoff_at        TIMESTAMPTZ,                    -- LCL 컷오프
  cy_cutoff_at         TIMESTAMPTZ,                    -- FCL CY 컷오프
  si_vgm_cutoff_at     TIMESTAMPTZ,                    -- FCL SI/VGM 컷오프
  forwarder_code       VARCHAR(20),
  tet_phase            VARCHAR(15),                    -- BEFORE_TET/AFTER_TET/NORMAL
  holiday_note         TEXT,                            -- "TET HOLIDAY - KEEP YOU UPDATED..."
  local_note           TEXT,                            -- 베트남어 원문
  source               VARCHAR(20),                     -- 'EXCEL' / 'KAKAOTALK_IMG' / 'MANUAL'
  source_image_url     TEXT,                            -- 카톡 캡처 이미지 (Storage)
  created_at           TIMESTAMPTZ DEFAULT now(),
  updated_at           TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_vessel_dest_etd ON vessel_schedule(destination_code, etd_pol);
CREATE INDEX idx_vessel_tet ON vessel_schedule(tet_phase) WHERE tet_phase IS NOT NULL;
```

### 3.3 `vessel_schedule_inbox` — 카톡 이미지 파싱 큐 (신규)

```sql
CREATE TABLE vessel_schedule_inbox (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  raw_text      TEXT,                        -- 카톡 원문 (붙여넣기)
  raw_image_url TEXT,                         -- 또는 캡처 이미지
  status        VARCHAR(20) DEFAULT 'PENDING_PARSE',  -- PENDING_PARSE/PARSED/MANUAL_REVIEW
  parsed_count  INT DEFAULT 0,
  parse_errors  JSONB,
  created_by    UUID REFERENCES users(id),
  created_at    TIMESTAMPTZ DEFAULT now(),
  parsed_at     TIMESTAMPTZ
);
```

### 3.4 `invoices` — Commercial Invoice 16박스 풀 반영

원천: VNS-015 Commercial Invoice PDF.

```sql
ALTER TABLE invoices
  ADD COLUMN bl_consignee_name      TEXT,           -- Box 3 B/L Consignee (≠ bill_to)
  ADD COLUMN bl_consignee_address   TEXT,
  ADD COLUMN payment_term_extra     VARCHAR(100),    -- "FOB HO CHI MINH" 등 인코텀즈
  ADD COLUMN beneficiary_bank_name  TEXT,
  ADD COLUMN beneficiary_bank_address TEXT,
  ADD COLUMN beneficiary_account_no VARCHAR(50),
  ADD COLUMN beneficiary_swift      VARCHAR(20),
  ADD COLUMN plan_remark            VARCHAR(50),     -- "2026 APR PLAN"
  ADD COLUMN issued_by_email        VARCHAR(100),    -- michael@solto.biz
  ADD COLUMN signature_image_url    TEXT;            -- Storage 서명 이미지
```

### 3.5 `invoice_lines` / `shipment_lines` — Coach 컬럼 + Packing 11컬럼

원천: VNS-015 CI / VNS-016 PL PDF.

```sql
ALTER TABLE invoice_lines
  ADD COLUMN cm_code           VARCHAR(30),     -- Coach Material 코드 (T-79788-88)
  ADD COLUMN tooling_cost_usd  DECIMAL(12,2);   -- Coach 개발 도구비

-- 패킹 리스트 롤별 상세 (별도 테이블 또는 shipment_lines 확장)
ALTER TABLE shipment_lines
  ADD COLUMN roll_no           VARCHAR(20),       -- "NO.5"
  ADD COLUMN roll_sequence     INT,                -- 사용자 입력 순서 (정렬 보존)
  ADD COLUMN rolls_qty_m       DECIMAL(10,2),      -- ROLL'S Q'TY (정상 미터)
  ADD COLUMN cps_qty_m         DECIMAL(10,2) DEFAULT 0,  -- CPS = Compensation 보상 미터
  ADD COLUMN total_qty_m       DECIMAL(10,2),      -- ROLL'S + CPS
  ADD COLUMN net_weight_kg     DECIMAL(10,2),
  ADD COLUMN gross_weight_kg   DECIMAL(10,2),
  ADD COLUMN roll_count        INT DEFAULT 1;
```

---

## 4. Finance 도메인

### 4.1 `buying_selling` — 색상/특수처리/거래명세표 분기

원천: SHP-002 B&S PDF.

```sql
ALTER TABLE buying_selling
  ADD COLUMN thickness        VARCHAR(20),                -- "0.8" / "1.2"
  ADD COLUMN line_type        VARCHAR(20) DEFAULT 'TRADE', -- TRADE / COST / DOMESTIC
  ADD COLUMN special_flag     VARCHAR(30),                 -- WAREHOUSE_SPLIT
  ADD COLUMN special_note     TEXT,                        -- "선우에서 보관 예정"
  ADD COLUMN highlight_color  VARCHAR(10);                 -- 'YELLOW'/'RED'/NULL
```

---

## 5. Development 도메인 ★★★ 대규모 재설계

### 5.1 `color_standards` — 풀 재설계 (10컬럼 STD 이력)

원천: MKD-006 MK STD list PDF — **기존 분석은 3컬럼이라 잘못됨**. 실제는 10컬럼 × 약 7,000행.

```sql
DROP TABLE IF EXISTS color_standards CASCADE;
CREATE TABLE color_standards (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  registered_date     DATE NOT NULL,                       -- DATE 컬럼
  season_code         VARCHAR(20) REFERENCES code_master(code),  -- Holiday'17/FALL'18 등
  season_suffix       VARCHAR(30),                         -- MAINLINE/OUTLET/PROJECTION/for Footwear
  item_id             UUID REFERENCES items(id),
  item_name_full      TEXT NOT NULL,                       -- 풀 ITEM NAME 보존
  color_id            UUID REFERENCES color_variants(id),
  color_name_full     VARCHAR(100) NOT NULL,                -- "PALE BLUE (base: ADMIRAL)"
  base_color          VARCHAR(50),
  submit_date         DATE,
  approval_date       DATE,
  current_trial_no    INT,
  current_trial_note  TEXT,                                 -- "3rd trial 'B' APPROVED" (Trial# 컬럼 raw)
  approval_code       VARCHAR(50),
  approval_swatch_url TEXT,                                 -- Storage 이미지
  status              VARCHAR(20),                          -- APPROVED/PENDING/OBSOLETE/MARKET_REF
  notes               TEXT,                                  -- MILL 컬럼 (자유 메모)
  created_at          TIMESTAMPTZ DEFAULT now(),
  updated_at          TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_color_std_item_color ON color_standards(item_id, color_id);
CREATE INDEX idx_color_std_status ON color_standards(status);
CREATE INDEX idx_color_std_season ON color_standards(season_code, season_suffix);
```

### 5.2 `color_trials` — 풀 재설계 (4단계 상태 + 사업부 + 이미지)

원천: MKD-012 FA26 개발차트 PDF — 4단계 색상 상태 / 4개 사업부 / 컬러 스와치 이미지.

```sql
ALTER TABLE color_trials
  ADD COLUMN status              VARCHAR(20),    -- DROP_HOLD/PENDING_TRIAL/SENT_OUT/APPROVED
  ADD COLUMN division            VARCHAR(20),    -- OUTLET/MAINLINE/AW/CDLOD
  ADD COLUMN requester_id        UUID REFERENCES users(id),
  ADD COLUMN swatch_image_url    TEXT,            -- PRINT 컬럼 컬러 이미지 (Storage)
  ADD COLUMN proto_factory_code  VARCHAR(10),     -- C1/YS/CNS (프로토 단계)
  ADD COLUMN mkt_factory_code    VARCHAR(10),     -- C1/YS/CNS (MKT 상품화)
  ADD COLUMN projection_id       UUID,             -- FA'26 Projection FK
  ADD COLUMN previous_pantone    VARCHAR(20),
  ADD COLUMN change_log          JSONB DEFAULT '{}';
```

### 5.3 `color_trial_events` — 신규 테이블 (ETD/COMMENTS 정형화)

원천: MKD-012 FA26 개발차트 PDF — ETD 컬럼은 단순 날짜 아닌 상태+날짜 events 패턴.

```sql
CREATE TABLE color_trial_events (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trial_id      UUID REFERENCES color_trials(id),
  event_date    DATE,
  event_type    VARCHAR(30),  -- SENT_TO_NY/SENT_TO_DGD/COMMENT/DROP/CANCEL/CARRY_OVER/APVD
  trial_no      INT,           -- 1/2/3
  options       VARCHAR(50),    -- A/B/A&B
  destination   VARCHAR(50),     -- DGD/Emily/NY
  notes_en      TEXT,
  notes_ko      TEXT,
  created_by    UUID REFERENCES users(id),
  created_at    TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_trial_events_trial ON color_trial_events(trial_id, event_date);
```

### 5.4 `color_trial_comments` — 신규 테이블 (MS 코멘트 위젯 스레드)

원천: MKD-012 FA26 개발차트 PDF — 내부코멘트 컬럼 = threading + 프로필 + Like + 답글.

```sql
CREATE TABLE color_trial_comments (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trial_id      UUID REFERENCES color_trials(id),
  parent_id     UUID REFERENCES color_trial_comments(id),  -- threading
  author_id     UUID REFERENCES users(id),
  body          TEXT NOT NULL,
  reactions     JSONB DEFAULT '{}',  -- {like: [user_id, user_id]}
  resolved      BOOLEAN DEFAULT FALSE,
  resolved_by   UUID REFERENCES users(id),
  resolved_at   TIMESTAMPTZ,
  created_at    TIMESTAMPTZ DEFAULT now(),
  updated_at    TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_trial_comments_thread ON color_trial_comments(trial_id, parent_id, created_at);
```

---

## 6. AI/Engine 도메인

### 6.1 RMPO 메타 보강

```sql
ALTER TABLE rmpo_imports  -- 또는 동등한 import 테이블
  ADD COLUMN filter_expression TEXT,        -- "(NOT 1) AND (2 OR 3)" 원문 보존
  ADD COLUMN created_at_utc    TIMESTAMPTZ; -- UTC 기준 명시
```

---

## 7. code_master 추가 카테고리

```sql
-- 항구 코드
INSERT INTO code_master (category, code, label_en, label_ko) VALUES
  ('PORT_CODE','MAA','Chennai, India','첸나이, 인도'),
  ('PORT_CODE','CGP','Chittagong, Bangladesh','치타공, 방글라데시'),
  ('PORT_CODE','MNL','Manila, Philippines','마닐라, 필리핀'),
  ('PORT_CODE','VNCLI','Cat Lai, HCMC, Vietnam','깟라이, 호치민, 베트남'),
  ('PORT_CODE','ICD_TRANSIMEX','Transimex Inland Container Depot','트란시멕스 ICD');

-- B/L Type
INSERT INTO code_master (category, code, label_en) VALUES
  ('BL_TYPE','ORIGINAL','Original B/L'),
  ('BL_TYPE','SURRENDER','Surrender B/L'),
  ('BL_TYPE','SWB','Sea Waybill');

-- Freight Terms
INSERT INTO code_master (category, code, label_en) VALUES
  ('FREIGHT_TERMS','PREPAID','Freight Prepaid'),
  ('FREIGHT_TERMS','COLLECT','Freight Collect at Destination');

-- 트라이얼 상태 (개발차트 4단계)
INSERT INTO code_master (category, code, label_en, extra) VALUES
  ('TRIAL_STATUS','DROP_HOLD','Drop or Hold','{"color":"#DC2626"}'),
  ('TRIAL_STATUS','PENDING_TRIAL','Pending Trial','{"color":"#9333EA"}'),
  ('TRIAL_STATUS','SENT_OUT','Sent Out','{"color":"#FACC15"}'),
  ('TRIAL_STATUS','APPROVED','Approved','{"color":"#16A34A"}');

-- 사업부 (개발차트 KPI)
INSERT INTO code_master (category, code, label_en) VALUES
  ('DEV_DIVISION','OUTLET','Outlet'),
  ('DEV_DIVISION','MAINLINE','Mainline'),
  ('DEV_DIVISION','AW','Autumn-Winter'),
  ('DEV_DIVISION','CDLOD','CDLOD');

-- B&S 라인 타입
INSERT INTO code_master (category, code, label_en) VALUES
  ('BS_LINE_TYPE','TRADE','Trade Line'),
  ('BS_LINE_TYPE','COST','Cost Line (택배비/파렛/부가세)'),
  ('BS_LINE_TYPE','DOMESTIC','Domestic (G-code 거래명세표)');

-- 시즌 → FG month 매핑
INSERT INTO code_master (category, code, label_en, extra) VALUES
  ('FG_MONTH_TO_SEASON', 'FA', 'Fall', '{"months":[6,7,8]}'),
  ('FG_MONTH_TO_SEASON', 'HO', 'Holiday', '{"months":[9,10,11]}'),
  ('FG_MONTH_TO_SEASON', 'SP', 'Spring', '{"months":[12,1,2]}'),
  ('FG_MONTH_TO_SEASON', 'SU', 'Summer', '{"months":[3,4,5]}');
```

---

## 8. 마이그레이션 적용 순서

D04 베이스 + D04c 보충 + D04d STPO/Invoice rework 가 이미 적용된 상태에서:

1. **00020_d04e_master_data.sql** — items / color_variants / business_partners 컬럼 추가
2. **00021_d04e_sales.sql** — sales_orders 신규 컬럼 (MK/Coach 위클리)
3. **00022_d04e_logistics.sql** — shipments / vessel_schedule(신규) / invoices / lines
4. **00023_d04e_finance.sql** — buying_selling 컬럼
5. **00024_d04e_development.sql** — color_standards 재설계 / color_trials 컬럼 / events/comments 신규
6. **00025_d04e_engine.sql** — rmpo_imports 컬럼 / vessel_schedule_inbox 신규
7. **00026_d04e_codes.sql** — code_master 카테고리/코드 추가

---

## 9. 사후 작업

이 D04e 적용 후 필요한 추가 cascade:
- **D08** (통합 위클리): 기존 38필드 → 44+필드로 확장 (sales_orders 신규 컬럼 반영)
- **D09 Screen 03** (통합 위클리): 행 색상 SP별 자동 매핑 + 6개 신규 컬럼 표시
- **D09 Screen 06** (출하): vessel_schedule + 카톡 입력 폼
- **D09 Screen 07** (인보이스): cm_code + tooling_cost_usd + B/L Consignee 라벨
- **D09 Screen 11** (컬러 트라이얼): 4단계 상태 / 컬러 스와치 / 코멘트 스레드 / KPI 박스 / events 타임라인
- **D09 Screen Add** (STD list 전용 화면 신규): 10컬럼 그리드 + 시즌/상태 필터
- **D06** (AI): 카톡 OCR / 한국어 토큰 사전 / Tet 감지 / Pantone 변경 추적

---

## 10. 영향 분석 요약

| 항목 | 변경 규모 |
|------|---------|
| 컬럼 추가 | 약 50개 (sales_orders 10 + shipments 12 + invoices 10 + invoice_lines 2 + shipment_lines 8 + buying_selling 5 + 기타) |
| 신규 테이블 | 4개 (vessel_schedule / vessel_schedule_inbox / color_trial_events / color_trial_comments) |
| 재설계 테이블 | 2개 (color_standards / color_trials 대규모 변경) |
| code_master 신규 카테고리 | 7개 (PORT_CODE/BL_TYPE/FREIGHT_TERMS/TRIAL_STATUS/DEV_DIVISION/BS_LINE_TYPE/FG_MONTH_TO_SEASON) |

→ Phase 0 인프라 위에서 운영 화면 구현 전에 마이그레이션 7개 적용 필요.
