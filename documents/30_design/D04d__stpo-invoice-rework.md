# D04d: STPO + Commercial Invoice 풀 양식 반영 — 스키마 재설계

> **배경**: PDF 풀스캔 결과 (MKO-006 STPO-25-440, ST-26-K108, ST-26-K130) 기존 D04 단순 모델로는 양식 표현 불가능. 마이그레이션 19로 재설계.
> **작성일**: 2026-04-29
> **출처**: 1차 MKO-006/MKO-009/SHP-007 PDF 글자별 분석, 2차 S03/S04 종합

---

## 1. STPO 측 변경

### 1.1 `production_orders` 헤더 — 컬럼 추가

> **2026-04-29 보정**: code_master 등록 코드(PAYMENT_TERMS, INCOTERM)를 직접 자유 텍스트로 박지 않고 코드 참조. ATTN은 business_partners.contact_name에서 자동, override만 별도. PACKING은 99% 표준값이므로 PDF 템플릿 고정 + 예외만 `packing_note`.

```sql
ALTER TABLE production_orders
  -- ATTN: factory.contact_name 자동 사용. 다른 사람 지정 시만 override.
  ADD COLUMN IF NOT EXISTS attn_override        VARCHAR(300),
  -- 시즌: 자유 텍스트 (sales_orders.season 등 기존 시스템과 동일 패턴)
  ADD COLUMN IF NOT EXISTS season               VARCHAR(20),         -- 'TRANS'26'
  -- 입고지: 'TO BUSAN' 등. 입고지 마스터는 별도 페이즈
  ADD COLUMN IF NOT EXISTS delivery_to          VARCHAR(100),
  -- 결제 조건: code_master(PAYMENT_TERMS) 참조. 'TT_60' / 'TT_90' / 'TT_BEFORE' / 'CUSTOM'
  ADD COLUMN IF NOT EXISTS payment_terms_code   VARCHAR(30),
  -- 표준 외 패킹만 입력. 표준 'STANDARD EXPORT PACKING'은 PDF 템플릿 고정
  ADD COLUMN IF NOT EXISTS packing_note         TEXT,
  ADD COLUMN IF NOT EXISTS color_std_note       TEXT,                 -- 'STD와 동일하게 작업해주세요'
  ADD COLUMN IF NOT EXISTS non_phthalate        BOOLEAN DEFAULT TRUE;

-- business_partners.contact_name 다중 명 표기 지원
ALTER TABLE business_partners
  ALTER COLUMN contact_name TYPE VARCHAR(300);  -- '조학동 전무님, 조덕호 팀장님' 같은 다중 표기 허용

-- 기존 헤더 컬럼은 deprecated (호환 유지 — production_order_lines로 이전됨)
COMMENT ON COLUMN production_orders.item_id IS 'DEPRECATED: 단일 아이템 가정. lines 테이블 참조';
COMMENT ON COLUMN production_orders.color_id IS 'DEPRECATED: 단일 컬러 가정. lines 테이블 참조';
COMMENT ON COLUMN production_orders.total_qty_m IS 'DEPRECATED: 합계는 lines SUM으로 계산';
COMMENT ON COLUMN production_orders.stock_qty_m IS 'DEPRECATED: lines.stock_qty_m 합계';
COMMENT ON COLUMN production_orders.approval_chain IS 'DEPRECATED: D11 결재 시스템 사용';
```

NOT NULL 제약 완화:
```sql
ALTER TABLE production_orders ALTER COLUMN item_id DROP NOT NULL;
ALTER TABLE production_orders ALTER COLUMN color_id DROP NOT NULL;
ALTER TABLE production_orders ALTER COLUMN total_qty_m DROP NOT NULL;
```

### 1.2 `production_order_lines` 신규

```sql
CREATE TABLE production_order_lines (
  line_id              BIGSERIAL PRIMARY KEY,
  po_id                VARCHAR(30) NOT NULL REFERENCES production_orders(po_id) ON DELETE CASCADE,
  group_no             INT NOT NULL DEFAULT 1,             -- DESCRIPTION 그룹 번호
  description_category VARCHAR(50),                          -- 'PVC LEATHER', 'PU LEATHER' 등
  item_id              VARCHAR(20) NOT NULL REFERENCES items(item_id),
  color_id             VARCHAR(20) NOT NULL REFERENCES color_variants(color_id),
  qty_m                DECIMAL(10,1) NOT NULL,
  stock_qty_m          DECIMAL(10,1) NOT NULL DEFAULT 0,    -- 내부 관리 (VNP-004), PDF 미표시
  unit_price           DECIMAL(10,4),
  -- INCOTERM: code_master(INCOTERM) 참조. 'FOB' / 'CNF_SEA' / 'CNF_AIR' / 'EXW' / 'DDP' / 'CIF' / 'DAP'
  unit_price_term_code VARCHAR(20) DEFAULT 'FOB',
  currency             VARCHAR(3)  NOT NULL DEFAULT 'USD',
  line_amount          DECIMAL(12,2) GENERATED ALWAYS AS (qty_m * unit_price) STORED,
  line_no              INT NOT NULL,                         -- 그룹 내 표시 순서
  -- D02 워크플로 상태 전이용 — issueProductionOrder 가 이 sales_orders 의 status 를 CONFIRMED → IN_PRODUCTION 으로 갱신
  order_id             VARCHAR(30) REFERENCES sales_orders(order_id),  -- 발주 소스 sales_order (NULL=legacy/그룹 발주)
  created_at           TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (po_id, group_no, line_no)
);

CREATE INDEX idx_pol_po ON production_order_lines(po_id);
CREATE INDEX idx_pol_item ON production_order_lines(item_id);
CREATE INDEX idx_pol_order ON production_order_lines(order_id);
```

### 1.3 `production_order_remarks` 신규

```sql
CREATE TABLE production_order_remarks (
  remark_id   BIGSERIAL PRIMARY KEY,
  po_id       VARCHAR(30) NOT NULL REFERENCES production_orders(po_id) ON DELETE CASCADE,
  seq         INT NOT NULL,                          -- 1~6 표시 순서
  text        TEXT NOT NULL,
  is_warning  BOOLEAN DEFAULT FALSE,                 -- 빨간색 강조 (광택 주의 등)
  UNIQUE (po_id, seq)
);

CREATE INDEX idx_por_po ON production_order_remarks(po_id);
```

### 1.4 자동 채움 로직 (서버 액션 단)

STPO 생성 시 `items` 마스터에서 REMARKS 1~5 자동 생성:
```
seq=1 'Cuttable / Full width : {items.cutable_width_cm}cm / {items.full_width_cm}cm'
seq=2 'Thickness : {items.thickness_mm}mm'
seq=3 'Emboss : {items.embossing_type 또는 등록값}'
seq=4 'Backing : {items.backing_type}'
seq=5 'Martindale Abrasion : Grade {품질 등급}' (옵션)
seq=6 (사용자 입력)
```

NON PHTHALATE는 헤더 boolean → COLOR STD 블록에 자동 표기.

---

## 2. Commercial Invoice 측 변경

### 2.1 `invoices` — 16박스 양식 컬럼 추가

```sql
ALTER TABLE invoices
  ADD COLUMN IF NOT EXISTS bill_to_label        VARCHAR(50)  DEFAULT 'For account&Risk messrs',
  ADD COLUMN IF NOT EXISTS account_bp_id        VARCHAR(20)  REFERENCES business_partners(bp_id),
  ADD COLUMN IF NOT EXISTS notify_party_text    TEXT,                  -- "SAME AS ABOVE" 또는 별도 주소 블록
  ADD COLUMN IF NOT EXISTS port_of_loading      VARCHAR(100),
  ADD COLUMN IF NOT EXISTS final_destination    VARCHAR(100),
  ADD COLUMN IF NOT EXISTS carrier              VARCHAR(50),           -- 'NSE' / 'DHL' / 'FV/MP' 등
  ADD COLUMN IF NOT EXISTS sailing_date         DATE,
  ADD COLUMN IF NOT EXISTS lc_no_date           VARCHAR(100),          -- Box 9 (없으면 'T/T')
  ADD COLUMN IF NOT EXISTS lc_issuing_bank      TEXT,                  -- Box 10 (없으면 entity bank)
  ADD COLUMN IF NOT EXISTS remarks_text         TEXT,                  -- Box 11
  ADD COLUMN IF NOT EXISTS shipping_marks       JSONB,                 -- Box 12 5필드 (3자무역 마커)
                                                                       -- {brand, po, item, qty, carton_no, original_country}
  ADD COLUMN IF NOT EXISTS show_compensation_col BOOLEAN DEFAULT FALSE,-- Box 14 컬럼 4개 모드
  ADD COLUMN IF NOT EXISTS show_sample_label    BOOLEAN DEFAULT FALSE, -- Box 13 *SAMPLE
  ADD COLUMN IF NOT EXISTS show_fob_label       BOOLEAN DEFAULT FALSE, -- Box 13 *FOB KOREA
  ADD COLUMN IF NOT EXISTS hs_code              VARCHAR(20),           -- Box 13 *HS CODE 풀 10자리
  ADD COLUMN IF NOT EXISTS freight_account_no   VARCHAR(50);           -- Box 11 DHL ACC 등

COMMENT ON COLUMN invoices.shipping_marks IS '3자무역 5필드 마커: {brand, po, item, qty, carton_no, original_country}';
```

### 2.2 `invoice_lines` — 그룹 + 변형 표기 + 보상

```sql
ALTER TABLE invoice_lines
  ADD COLUMN IF NOT EXISTS group_no                  INT DEFAULT 1,
  ADD COLUMN IF NOT EXISTS group_label               VARCHAR(100),  -- SP의 PO# (WSPO203088, DDSOGD26020090)
  ADD COLUMN IF NOT EXISTS item_description_override VARCHAR(200), -- 'MK SIG SM (50g nonwoven)' 변형
  ADD COLUMN IF NOT EXISTS color_pantone             VARCHAR(20),  -- '#14-4122'
  ADD COLUMN IF NOT EXISTS compensation_qty_m        DECIMAL(10,1) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS line_no                   INT;          -- 그룹 내 순서

CREATE INDEX IF NOT EXISTS idx_il_group ON invoice_lines(invoice_id, group_no, line_no);
```

### 2.3 카테고리 마커 (Box 13 *PVC LEATHER 등)

별도 컬럼 대신 `invoices.metadata JSONB`로:
```sql
-- 이미 있을 수도 있음. 없으면:
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS metadata JSONB;

-- 사용 예:
-- {"category_marker": "PVC LEATHER", "extra_markers": ["FOB KOREA"]}
```

### 2.4 `solto_entities` 표기 통일

```sql
-- KAIMA vs KIMA 표기 불일치 정리. solto_entities.address가 단일 진실의 원천.
-- 모든 PDF는 entity.address를 그대로 출력 (양식별 직접 입력 금지).
```

---

## 3. 마이그레이션 19 SQL (전체)

```sql
-- 00019_stpo_invoice_full_format.sql

BEGIN;

-- ─────────────────────────────────────────────────────────
-- STPO 헤더 보강
-- ─────────────────────────────────────────────────────────
ALTER TABLE production_orders
  ADD COLUMN IF NOT EXISTS attn_override      VARCHAR(300),
  ADD COLUMN IF NOT EXISTS season             VARCHAR(20),
  ADD COLUMN IF NOT EXISTS delivery_to        VARCHAR(100),
  ADD COLUMN IF NOT EXISTS payment_terms_code VARCHAR(30),
  ADD COLUMN IF NOT EXISTS packing_note       TEXT,
  ADD COLUMN IF NOT EXISTS color_std_note     TEXT,
  ADD COLUMN IF NOT EXISTS non_phthalate      BOOLEAN DEFAULT TRUE;

ALTER TABLE production_orders ALTER COLUMN item_id DROP NOT NULL;
ALTER TABLE production_orders ALTER COLUMN color_id DROP NOT NULL;
ALTER TABLE production_orders ALTER COLUMN total_qty_m DROP NOT NULL;

-- 다중 ATTN 지원
ALTER TABLE business_partners ALTER COLUMN contact_name TYPE VARCHAR(300);

-- ─────────────────────────────────────────────────────────
-- STPO 라인
-- ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS production_order_lines (
  line_id              BIGSERIAL PRIMARY KEY,
  po_id                VARCHAR(30) NOT NULL REFERENCES production_orders(po_id) ON DELETE CASCADE,
  group_no             INT NOT NULL DEFAULT 1,
  description_category VARCHAR(50),
  item_id              VARCHAR(20) NOT NULL REFERENCES items(item_id),
  color_id             VARCHAR(20) NOT NULL REFERENCES color_variants(color_id),
  qty_m                DECIMAL(10,1) NOT NULL,
  stock_qty_m          DECIMAL(10,1) NOT NULL DEFAULT 0,
  unit_price           DECIMAL(10,4),
  unit_price_term_code VARCHAR(20) DEFAULT 'FOB',
  currency             VARCHAR(3)  NOT NULL DEFAULT 'USD',
  line_amount          DECIMAL(12,2) GENERATED ALWAYS AS (qty_m * unit_price) STORED,
  line_no              INT NOT NULL DEFAULT 1,
  created_at           TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (po_id, group_no, line_no)
);

CREATE INDEX IF NOT EXISTS idx_pol_po ON production_order_lines(po_id);
CREATE INDEX IF NOT EXISTS idx_pol_item ON production_order_lines(item_id);

-- ─────────────────────────────────────────────────────────
-- STPO REMARKS
-- ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS production_order_remarks (
  remark_id   BIGSERIAL PRIMARY KEY,
  po_id       VARCHAR(30) NOT NULL REFERENCES production_orders(po_id) ON DELETE CASCADE,
  seq         INT NOT NULL,
  text        TEXT NOT NULL,
  is_warning  BOOLEAN DEFAULT FALSE,
  UNIQUE (po_id, seq)
);

CREATE INDEX IF NOT EXISTS idx_por_po ON production_order_remarks(po_id);

-- ─────────────────────────────────────────────────────────
-- Invoice 16박스 보강
-- ─────────────────────────────────────────────────────────
ALTER TABLE invoices
  ADD COLUMN IF NOT EXISTS bill_to_label         VARCHAR(50)  DEFAULT 'For account&Risk messrs',
  ADD COLUMN IF NOT EXISTS account_bp_id         VARCHAR(20)  REFERENCES business_partners(bp_id),
  ADD COLUMN IF NOT EXISTS notify_party_text     TEXT,
  ADD COLUMN IF NOT EXISTS port_of_loading       VARCHAR(100),
  ADD COLUMN IF NOT EXISTS final_destination     VARCHAR(100),
  ADD COLUMN IF NOT EXISTS carrier               VARCHAR(50),
  ADD COLUMN IF NOT EXISTS sailing_date          DATE,
  ADD COLUMN IF NOT EXISTS lc_no_date            VARCHAR(100),
  ADD COLUMN IF NOT EXISTS lc_issuing_bank       TEXT,
  ADD COLUMN IF NOT EXISTS remarks_text          TEXT,
  ADD COLUMN IF NOT EXISTS shipping_marks        JSONB,
  ADD COLUMN IF NOT EXISTS show_compensation_col BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS show_sample_label     BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS show_fob_label        BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS hs_code               VARCHAR(20),
  ADD COLUMN IF NOT EXISTS freight_account_no    VARCHAR(50),
  ADD COLUMN IF NOT EXISTS metadata              JSONB;

-- ─────────────────────────────────────────────────────────
-- Invoice 라인 그룹
-- ─────────────────────────────────────────────────────────
ALTER TABLE invoice_lines
  ADD COLUMN IF NOT EXISTS group_no                  INT DEFAULT 1,
  ADD COLUMN IF NOT EXISTS group_label               VARCHAR(100),
  ADD COLUMN IF NOT EXISTS item_description_override VARCHAR(200),
  ADD COLUMN IF NOT EXISTS color_pantone             VARCHAR(20),
  ADD COLUMN IF NOT EXISTS compensation_qty_m        DECIMAL(10,1) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS line_no                   INT;

CREATE INDEX IF NOT EXISTS idx_il_group ON invoice_lines(invoice_id, group_no, line_no);

-- ─────────────────────────────────────────────────────────
-- RLS — 신규 테이블
-- ─────────────────────────────────────────────────────────
ALTER TABLE production_order_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE production_order_remarks ENABLE ROW LEVEL SECURITY;

-- production_order_lines RLS — production_orders와 동일 정책 따름
CREATE POLICY "pol_read" ON production_order_lines
  FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "pol_write" ON production_order_lines
  FOR ALL TO authenticated
  USING (
    (SELECT role FROM user_profiles WHERE id = auth.uid()) IN ('admin','mk_order','coach_order')
  );

CREATE POLICY "por_read" ON production_order_remarks
  FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "por_write" ON production_order_remarks
  FOR ALL TO authenticated
  USING (
    (SELECT role FROM user_profiles WHERE id = auth.uid()) IN ('admin','mk_order','coach_order')
  );

COMMIT;
```

---

## 4. ER 모델 (요약)

```
production_orders 1 ── N production_order_lines  ── N production_lots
                  1 ── N production_order_remarks
                  1 ── 1 approval_requests (D11)

invoices 1 ── N invoice_lines
         1 ── 1 shipments
         1 ── 1 approval_requests (D11)
         N ── 1 solto_entities (entity_id) — 발행 법인
         N ── 1 business_partners (sp_id, account_bp_id, forwarder_id 가변)
```

---

## 5. 호환성 노트

- 기존 `production_orders.item_id/color_id/total_qty_m/stock_qty_m`는 **유지하되 NOT NULL 해제**, 신규 STPO는 lines로만 채움. 이미 있는 행은 그대로(레거시).
- `approval_chain` 텍스트 컬럼은 D11 시스템과 별개로 deprecated 상태 유지 (히스토리 용).
- 기존 `invoices` 컬럼 (entity_id/sp_id/invoice_type/status) 그대로 유지.
- `account_bp_id`는 D04c v2에서도 언급됐으나 본 마이그에서 명시적으로 추가 (이미 있으면 IF NOT EXISTS로 skip).
