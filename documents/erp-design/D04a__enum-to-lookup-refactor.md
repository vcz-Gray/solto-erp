# D04a: ENUM → 룩업 테이블 리팩토링

> **목적**: D04의 약 70개 ENUM 사용처를 점검하여, 확장 가능한 필드는 룩업 테이블로 전환한다.
> **원칙**: "값이 늘어날 수 있으면 룩업 테이블, 시스템 로직에 박혀있으면 ENUM 유지"
> **근거**: brand 필드의 ENUM 한계 → 새 브랜드 추가 시 스키마 변경 필요 → 부적절

---

## 1. 판정 기준

| 기준 | ENUM 유지 | 룩업 테이블 전환 |
|------|---------|-------------|
| **값의 변동성** | 시스템 수명 동안 변하지 않음 | 비즈니스 변화로 값 추가 가능 |
| **로직 의존** | 코드에서 값으로 분기 (if/switch) | 표시/분류 용도만 |
| **사용자 관리** | 개발자만 변경 | 관리자가 화면에서 추가 가능해야 함 |
| **예시** | PASS/FAIL, 요일(MON~SUN), 결제유형(RECEIVABLE/PAYABLE) | 브랜드, 소재타입, 거래선유형, NC코드 |

---

## 2. 전수 점검 결과

### 2.1 🔴 룩업 테이블로 전환 (18종)

비즈니스 변화에 따라 값이 추가될 수 있는 것들.

| # | 현재 ENUM | 사용 테이블 | 전환 이유 | 룩업 테이블명 |
|---|---------|----------|---------|-----------|
| 1 | **brand** ('COACH','MK','KS','DOMESTIC','OTHER') | sales_orders, bp_brands, buying_selling, color_trials, test_results, non_conformances, shipments | **새 브랜드 추가 빈번** | `lu_brands` |
| 2 | **material_type** ('PVC','PU','GP4') | items, film_orders | 새 소재 타입 가능 | `lu_material_types` |
| 3 | **bp_type** ('CUSTOMER','SUPPLIER',...) | business_partners | 거래처 유형 확장 가능 | `lu_bp_types` |
| 4 | **bp_level** ('GROUP','ENTITY','FACTORY') | business_partners | 계층 구조 확장 가능 | `lu_bp_levels` |
| 5 | **payment_terms** ('TT_30','TT_60',...) | business_partners | 새 결제 조건 가능 (LC, DP 등) | `lu_payment_terms` |
| 6 | **material_code_system** ('TPMK','LFAB',...) | business_partners | 새 SP = 새 코드 체계 | `lu_material_code_systems` |
| 7 | **alias_type** ('CM_NUMBER','TPMK',...) | item_aliases | material_code_system과 연동, 확장 | `lu_alias_types` |
| 8 | **division** ('OUTLET','MAINLINE','CUTUP','OFF_PRICE') | sales_orders | MK 사업부 변경/추가 가능 | `lu_divisions` |
| 9 | **order_type** ('BLANKET','MTO','PROJECT') | sales_orders | 새 오더 유형 가능 | `lu_order_types` |
| 10 | **price_list_type** ('SELLING','BUYING','FACTORY',...) | price_lists | 새 가격 유형 가능 | `lu_price_list_types` |
| 11 | **incoterm** ('FOB','CNF_SEA',...) | price_list_items | 무역 조건 추가 가능 (CIF, DAP 등) | `lu_incoterms` |
| 12 | **shipment_type** ('KR_EXPORT','VN_EXPORT',...) | shipments | 새 출하 유형 가능 | `lu_shipment_types` |
| 13 | **invoice_type** ('K','V','G','ZERO') | invoices | 새 인보이스 유형 가능 | `lu_invoice_types` |
| 14 | **note_type** ('DTP_SAMPLE','DTP_BULK',...) | debit_notes | 새 비용 유형 가능 | `lu_debit_note_types` |
| 15 | **nc_code** ('ARTICLE','COLOR','DEFECT','OTHER') | non_conformances | NC 유형 추가 가능 | `lu_nc_codes` |
| 16 | **test_category** ('PHYSICAL','CHEMICAL','FW','RSL') | test_results | 새 테스트 카테고리 가능 | `lu_test_categories` |
| 17 | **test_lab** ('SGS','FULIN','KR_FACTORY') | test_results | 새 테스트 기관 가능 | `lu_test_labs` |
| 18 | **inspector_type** ('FULIN_DAILY','FOUR_POINT_KR','SGS_AUDIT') | inspections | 새 검사 유형 가능 | `lu_inspector_types` |

### 2.2 ✅ ENUM 유지 (15종)

시스템 로직에 박혀 있거나, 값이 물리적으로 고정된 것들.

| # | ENUM | 사용처 | 유지 이유 |
|---|------|--------|---------|
| 1 | **status** (DRAFT/CONFIRMED/SHIPPED/CLOSED...) | sales_orders, production_orders, shipments, invoices 등 | **상태 머신** — 코드에서 전환 로직 의존 |
| 2 | **PASS/FAIL/PENDING** | test_results 개별 항목, overall_result, physical_test | **이진+대기 판정** — 로직 의존 |
| 3 | **요일** (MON~SUN) | shipping_schedules | **물리적 고정** — 요일은 7개 |
| 4 | **SEA/AIR/COURIER** (ship_mode) | sales_orders, shipments | **운송 방식은 극히 안정적** |
| 5 | **M/YD** (unit) | sales_orders | **단위는 고정** |
| 6 | **KR/VN** (location, bs_region, destination) | factory_details, buying_selling, film_orders | **솔토 거점은 2곳 고정** (변경 시 사업 구조 변경) |
| 7 | **RECEIVABLE/PAYABLE** (payment_type) | payments | **회계 분류 고정** |
| 8 | **SURRENDER/ORIGINAL** (bl_type) | shipments | **B/L 유형 고정** |
| 9 | **COLLECT/PREPAID** (freight_terms) | shipments | **운임 조건 고정** |
| 10 | **YES/NO/PENDING** (recolor_possible) | ml_inventory | **삼진 판정** |
| 11 | **context_type** ('BRAND','SP','INTERNAL') | item_aliases, color_variant_aliases | **맥락 분류 고정** |
| 12 | **PRE_SHIPMENT/POST_SHIPMENT** (nc_stage) | non_conformances | **NC 2단계 고정** |
| 13 | **HB/FW** (clarification) | test_results | **핸드백/풋웨어 이진 분류** |
| 14 | **DONE/PENDING** (allocation_status) | sample_orders | **이진 상태** |
| 15 | **entity_type** (CORPORATION/PERSONAL/VN_DTP) | solto_entities | **솔토 법인은 3개 고정** |

### 2.3 ⚠️ 경계 판단 (4종) — ENUM 유지하되 주석으로 확장 가능성 기록

| # | ENUM | 판단 | 이유 |
|---|------|------|------|
| 1 | **dev_stage** (PROTO/LINE_OPENING/DP2/MW) | ENUM 유지 | Coach 개발 4단계는 Coach가 정한 것. 변경 시 Coach 프로세스 자체가 바뀜. 다만 새 브랜드의 개발 단계가 다를 수 있으므로 **주석 표기** |
| 2 | **trial_type** (LAB_DIP/ETD) | ENUM 유지 | Coach vs MK 고정. 새 브랜드 시 확장 가능 → **주석 표기** |
| 3 | **purpose** (BULK_REFERENCE/CUTTINGS_FOR_CO/...) | ENUM 유지 | 벌크 제출 유형은 안정적. 다만 **주석 표기** |
| 4 | **token category** (BRAND_PREFIX/PRODUCT_TYPE/...) | ENUM 유지 | 토큰 분류는 정규화 엔진 로직에 의존. 다만 **주석 표기** |

---

## 3. 코드 마스터 (통합 룩업 테이블)

### 3.1 설계 결정: 18개 개별 테이블 → 1개 코드 마스터

18개 룩업 테이블이 전부 동일한 구조(code, label, label_en, sort_order, is_active)이고, 각각 데이터는 3~20행 수준. **1개 코드 마스터 테이블로 통합.**

| 비교 | 개별 18개 테이블 | 코드 마스터 1개 |
|------|-------------|-------------|
| 테이블 수 | 18개 | **1개** |
| CRUD 코드 | 18벌 | **1벌** |
| 관리 화면 | 18개 탭 | **1개 화면 + 카테고리 필터** |
| 새 코드 유형 추가 | ALTER TABLE 필요 | **INSERT만** (카테고리 값 추가) |
| 총 행 수 | ~150행 (분산) | ~150행 (1테이블) |
| FK 참조 | `REFERENCES lu_brands(code)` | `CHECK (category, code) IN code_master` 또는 앱 레벨 검증 |

### 3.2 코드 마스터 DDL

```sql
CREATE TABLE code_master (
  category    VARCHAR(30)   NOT NULL,         -- 'BRAND', 'MATERIAL_TYPE', 'BP_TYPE', ...
  code        VARCHAR(30)   NOT NULL,         -- 'COACH', 'PVC', 'CUSTOMER', ...
  label       VARCHAR(100)  NOT NULL,         -- 화면 표시명 (한국어)
  label_en    VARCHAR(100),                   -- 영문명 (VN/외부 UI)
  sort_order  INT           DEFAULT 0,        -- 표시 순서 (카테고리 내)
  is_active   BOOLEAN       DEFAULT TRUE,     -- 비활성화 (삭제 대신)
  description VARCHAR(500),                   -- 관리자 메모
  extra       JSONB,                          -- 카테고리별 추가 데이터
  created_at  TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP     DEFAULT CURRENT_TIMESTAMP,
  
  PRIMARY KEY (category, code)
);

CREATE INDEX idx_code_master_category ON code_master(category);
CREATE INDEX idx_code_master_active ON code_master(category, is_active);
```

### 3.3 extra(JSONB) 활용 — 카테고리별 추가 데이터

대부분의 코드는 label/label_en만 있으면 되지만, 일부 카테고리는 추가 정보가 필요:

| 카테고리 | extra 예시 | 용도 |
|---------|----------|------|
| **PAYMENT_TERMS** | `{"days": 60}` | 결제일수 자동 계산 |
| **INVOICE_TYPE** | `{"prefix": "K"}` | 인보이스 번호 자동채번 접두어 |
| **INCOTERM** | `{"description": "Free On Board — 출발항까지 솔토 책임"}` | 툴팁 설명 |
| **NC_CODE** | `{"description": "아이템 종류 오류"}` | NC 등록 시 안내 |
| 나머지 14개 | `null` 또는 `{}` | 추가 데이터 불필요 |

### 3.4 초기 데이터

```sql
-- ① 브랜드 (BRAND)
INSERT INTO code_master (category, code, label, label_en, sort_order) VALUES
  ('BRAND', 'COACH',    'Coach',         'Coach',         1),
  ('BRAND', 'MK',       'Michael Kors',  'Michael Kors',  2),
  ('BRAND', 'KS',       'Kate Spade',    'Kate Spade',    3),
  ('BRAND', 'DOMESTIC', '국내 거래',      'Domestic',      4);

-- ② 소재 타입 (MATERIAL_TYPE)
INSERT INTO code_master (category, code, label, label_en, sort_order) VALUES
  ('MATERIAL_TYPE', 'PVC', 'PVC', 'PVC', 1),
  ('MATERIAL_TYPE', 'PU',  'PU',  'PU',  2),
  ('MATERIAL_TYPE', 'GP4', 'GP4', 'GP4', 3);

-- ③ 거래처 유형 (BP_TYPE)
INSERT INTO code_master (category, code, label, label_en, sort_order) VALUES
  ('BP_TYPE', 'CUSTOMER',  '고객',      'Customer',  1),
  ('BP_TYPE', 'SUPPLIER',  '공급자',     'Supplier',  2),
  ('BP_TYPE', 'FACTORY',   '공장',      'Factory',   3),
  ('BP_TYPE', 'FORWARDER', '포워더',     'Forwarder', 4),
  ('BP_TYPE', 'INTERNAL',  '내부',      'Internal',  5);

-- ④ 거래처 계층 (BP_LEVEL)
INSERT INTO code_master (category, code, label, label_en, sort_order) VALUES
  ('BP_LEVEL', 'GROUP',   '그룹',  'Group',   1),
  ('BP_LEVEL', 'ENTITY',  '법인',  'Entity',  2),
  ('BP_LEVEL', 'FACTORY', '공장',  'Factory', 3);

-- ⑤ 결제 조건 (PAYMENT_TERMS)
INSERT INTO code_master (category, code, label, label_en, sort_order, extra) VALUES
  ('PAYMENT_TERMS', 'TT_30',     'T/T 30일',  'T/T 30 days',     1, '{"days": 30}'),
  ('PAYMENT_TERMS', 'TT_60',     'T/T 60일',  'T/T 60 days',     2, '{"days": 60}'),
  ('PAYMENT_TERMS', 'TT_90',     'T/T 90일',  'T/T 90 days',     3, '{"days": 90}'),
  ('PAYMENT_TERMS', 'TT_BEFORE', '선불',       'Prepaid',         4, '{"days": 0}'),
  ('PAYMENT_TERMS', 'CUSTOM',    '기타',       'Custom',          5, null);

-- ⑥ SP Material Code 체계 (MATERIAL_CODE_SYSTEM)
INSERT INTO code_master (category, code, label, label_en, sort_order) VALUES
  ('MATERIAL_CODE_SYSTEM', 'TPMK',   'TPMK (SUPERL)',   'TPMK',   1),
  ('MATERIAL_CODE_SYSTEM', 'LFAB',   'LFAB (KH)',       'LFAB',   2),
  ('MATERIAL_CODE_SYSTEM', 'S02_TE', 'S-02+TE (DLUXE)', 'S02_TE', 3),
  ('MATERIAL_CODE_SYSTEM', 'FABMKS', 'FABMKS (풍국)',    'FABMKS', 4),
  ('MATERIAL_CODE_SYSTEM', 'NONE',   '없음',             'None',   5);

-- ⑦ Alias 유형 (ALIAS_TYPE)
INSERT INTO code_master (category, code, label, label_en, sort_order) VALUES
  ('ALIAS_TYPE', 'CM_NUMBER',  'Coach CM#',       'CM Number',      1),
  ('ALIAS_TYPE', 'TPMK',      'TPMK (SUPERL)',   'TPMK',           2),
  ('ALIAS_TYPE', 'LFAB',      'LFAB (KH)',       'LFAB',           3),
  ('ALIAS_TYPE', 'S02_TE',    'S-02+TE (DLUXE)', 'S02_TE',         4),
  ('ALIAS_TYPE', 'FABMKS',    'FABMKS (풍국)',    'FABMKS',         5),
  ('ALIAS_TYPE', 'BOM',       'BOM 코드',         'BOM Code',       6),
  ('ALIAS_TYPE', 'ARTICLE_NO','솔토 아티클#',     'Solto Article#', 7),
  ('ALIAS_TYPE', 'MK_WEEKLY', 'MK 위클리명',      'MK Weekly Name', 8),
  ('ALIAS_TYPE', 'MK_ARTICLE','MK Article',       'MK Article',     9),
  ('ALIAS_TYPE', 'PO_DESC',   'PO Description',   'PO Description',10);

-- ⑧~⑱ (나머지 카테고리도 동일 패턴)
-- DIVISION: OUTLET, MAINLINE, CUTUP, OFF_PRICE
-- ORDER_TYPE: BLANKET, MTO, PROJECT
-- PRICE_LIST_TYPE: SELLING, BUYING, FACTORY, FOB, CNF_SEA, CNF_AIR, EXW, TRANSFER, FDS
-- INCOTERM: FOB, CNF_SEA, CNF_AIR, EXW, DDP, CIF, DAP (extra에 description)
-- SHIPMENT_TYPE: KR_EXPORT, VN_EXPORT, KR_DOMESTIC, VN_SAMPLE, FILM, CPS_COMPENSATION
-- INVOICE_TYPE: K, V, G, ZERO (extra에 prefix)
-- DEBIT_NOTE_TYPE: DTP_SAMPLE, DTP_BULK, DESIGN, RECOLOR
-- NC_CODE: ARTICLE, COLOR, DEFECT, OTHER (extra에 description)
-- TEST_CATEGORY: PHYSICAL, CHEMICAL, FW, RSL
-- TEST_LAB: SGS, FULIN, KR_FACTORY
-- INSPECTOR_TYPE: FULIN_DAILY, FOUR_POINT_KR, SGS_AUDIT
```

### 3.5 코드 조회 헬퍼

```typescript
// packages/shared/src/utils/code-master.ts

/** 특정 카테고리의 활성 코드 목록 조회 (캐시 적용) */
async function getCodes(category: string): Promise<CodeMasterItem[]> {
  // KV 캐시 → DB 폴백
  const cached = await kv.get(`codes:${category}`)
  if (cached) return cached
  
  const { data } = await supabase
    .from('code_master')
    .select('*')
    .eq('category', category)
    .eq('is_active', true)
    .order('sort_order')
  
  await kv.set(`codes:${category}`, data, { ex: 300 }) // 5분 캐시
  return data
}

/** 코드 유효성 검증 */
function isValidCode(category: string, code: string): boolean {
  // 앱 레벨에서 검증 (FK 대신)
}

// 사용 예시
const brands = await getCodes('BRAND')
// → [{code:'COACH', label:'Coach', ...}, {code:'MK', ...}, ...]

const paymentTerms = await getCodes('PAYMENT_TERMS')
// → [{code:'TT_60', label:'T/T 60일', extra:{days:60}}, ...]
```

### 3.6 FK 참조 방식 변경

기존 (개별 테이블):
```sql
brand VARCHAR(30) NOT NULL REFERENCES lu_brands(code)
```

변경 (코드 마스터):
```sql
brand VARCHAR(30) NOT NULL
-- FK 대신 앱 레벨 검증 + CHECK 제약조건 (선택)
-- CHECK (brand IN (SELECT code FROM code_master WHERE category='BRAND' AND is_active=true))
-- ↑ PostgreSQL은 서브쿼리 CHECK 미지원 → 트리거 또는 앱 레벨로
```

**실용적 방안**: FK 대신 **앱 레벨 검증** (Server Action에서 코드 유효성 체크) + **DB 트리거** (INSERT/UPDATE 시 code_master 존재 확인). 이 방식이 ERP에서 가장 일반적.

---

## 4. D04 변경 사항 요약

### 4.1 ENUM → VARCHAR 변경

기존:
```sql
brand ENUM('COACH','MK','KS','DOMESTIC','OTHER') NOT NULL
```

변경:
```sql
brand VARCHAR(30) NOT NULL  -- code_master(category='BRAND') 참조, 앱 레벨 검증
```

이 패턴을 18종 모두에 적용. FK가 아닌 **앱 레벨 검증 + 캐시 조회**.

### 4.2 영향받는 D04 테이블

| 테이블 | ENUM→FK 변경 필드 | 참조 룩업 테이블 |
|--------|----------------|-------------|
| items | material_type | lu_material_types |
| item_aliases | alias_type | lu_alias_types |
| business_partners | bp_type, bp_level, payment_terms, material_code_system | lu_bp_types, lu_bp_levels, lu_payment_terms, lu_material_code_systems |
| bp_brands | brand | lu_brands |
| price_lists | price_list_type | lu_price_list_types |
| price_list_items | incoterm | lu_incoterms |
| sales_orders | brand, division, order_type | lu_brands, lu_divisions, lu_order_types |
| production_orders | (없음) | |
| shipments | shipment_type, brand | lu_shipment_types, lu_brands |
| invoices | invoice_type | lu_invoice_types |
| buying_selling | brand | lu_brands |
| debit_notes | note_type | lu_debit_note_types |
| color_trials | brand | lu_brands |
| test_results | brand, test_category, test_lab | lu_brands, lu_test_categories, lu_test_labs |
| non_conformances | brand, nc_code | lu_brands, lu_nc_codes |
| inspections | inspector_type | lu_inspector_types |

### 4.3 테이블 수 변경

| 구분 | 이전(개별 룩업) | 현재(코드 마스터) |
|------|-------------|-------------|
| 기존 테이블 | 44 | 44 |
| 룩업 테이블 | +18개 (개별) | **+1개** (code_master) |
| **합계** | **62** | **45** |

→ **17개 테이블 감소!** 코드 마스터 1개로 통합.

---

## 5. ENUM 유지 필드 최종 확인

ENUM으로 유지하는 15종이 정말 확장 불필요한지 재확인:

| ENUM | 확장 시나리오 | 판정 |
|------|-----------|------|
| status (상태 머신) | 새 상태 추가? → 코드 로직도 함께 변경해야 함 → **ENUM 맞음** | ✅ 유지 |
| PASS/FAIL | 새 판정? → CONDITIONAL은 Inspection에 있음 → **ENUM 맞음** | ✅ 유지 |
| MON~SUN | 8번째 요일? → 없음 | ✅ 유지 |
| SEA/AIR/COURIER | 새 운송? → LAND 추가 가능? → 국내 택배=COURIER로 커버. **현재는 ENUM** | ✅ 유지 (주석 표기) |
| M/YD | 새 단위? → KG 등 → 극히 낮음 | ✅ 유지 |
| KR/VN | 새 거점? → 사업 구조 변경 수준 | ✅ 유지 |
| RECEIVABLE/PAYABLE | 회계 분류 고정 | ✅ 유지 |
| SURRENDER/ORIGINAL | B/L 유형 고정 | ✅ 유지 |
| COLLECT/PREPAID | 운임 조건 고정 | ✅ 유지 |
| YES/NO/PENDING | 삼진 판정 | ✅ 유지 |
| BRAND/SP/INTERNAL | 맥락 분류 | ✅ 유지 |
| PRE/POST_SHIPMENT | NC 2단계 | ✅ 유지 |
| HB/FW | 핸드백/풋웨어 | ✅ 유지 |
| DONE/PENDING | 이진 상태 | ✅ 유지 |
| CORPORATION/PERSONAL/VN_DTP | 솔토 법인 3개 | ✅ 유지 |

**전 항목 재확인 완료. 15종 ENUM 유지 판정 타당.**

---

## 6. 관리 화면 (D09 Screen 19 업데이트)

**코드 마스터 1개 테이블** → 1개 화면에서 카테고리 탭으로 전체 관리:

```
┌── 시스템 설정 > 코드 관리 ──────────────────────────────────────────┐
│                                                                      │
│  카테고리: [BRAND ▼]                                                  │
│  ┌── 카테고리 목록 (좌측 사이드바) ──┐  ┌── 코드 목록 (우측) ──────┐ │
│  │  BRAND (4건)           ← 선택    │  │  코드   │표시명    │영문명│ │
│  │  MATERIAL_TYPE (3건)              │  │  COACH  │Coach    │Coach│ │
│  │  BP_TYPE (5건)                    │  │  MK     │M.Kors   │M.K  │ │
│  │  BP_LEVEL (3건)                   │  │  KS     │K.Spade  │K.S  │ │
│  │  PAYMENT_TERMS (5건)              │  │  DOMESTIC│국내거래 │Dom. │ │
│  │  MATERIAL_CODE_SYSTEM (5건)       │  │                          │ │
│  │  ALIAS_TYPE (10건)                │  │  [+ 코드 추가]           │ │
│  │  DIVISION (4건)                   │  │                          │ │
│  │  ORDER_TYPE (3건)                 │  │  ※ 비활성화한 코드는     │ │
│  │  PRICE_LIST_TYPE (9건)            │  │    신규 선택 불가,       │ │
│  │  INCOTERM (7건)                   │  │    기존 데이터 유지      │ │
│  │  SHIPMENT_TYPE (6건)              │  │                          │ │
│  │  INVOICE_TYPE (4건)               │  │  결제조건 선택 시:       │ │
│  │  DEBIT_NOTE_TYPE (4건)            │  │  extra 편집 가능:        │ │
│  │  NC_CODE (4건)                    │  │  {"days": 60} ← JSON    │ │
│  │  TEST_CATEGORY (4건)              │  │                          │ │
│  │  TEST_LAB (3건)                   │  │                          │ │
│  │  INSPECTOR_TYPE (3건)             │  │                          │ │
│  │                                   │  │                          │ │
│  │  [+ 새 카테고리 추가]             │  │                          │ │
│  └───────────────────────────────────┘  └──────────────────────────┘ │
│                                                                      │
│  총 18개 카테고리 / ~150건 코드                                       │
│  ※ 새 카테고리 추가 = 좌측에 새 항목 등장 → 코드 추가 가능            │
│  ※ DB 스키마 변경 없이 코드 유형 확장                                  │
└──────────────────────────────────────────────────────────────────────┘
```

**장점**:
- 개발자: CRUD 코드 **1벌**만 작성 (18벌 → 1벌)
- 관리자: **1개 화면**에서 모든 코드 관리
- 확장: 새 코드 유형 = 카테고리 추가 (INSERT만, ALTER TABLE 불필요)

---

## 이 문서의 출처

| 영역 | 근거 |
|------|------|
| ENUM 전수 점검 | D04 전체 DDL (70곳 ENUM 사용) |
| 룩업 vs ENUM 기준 | DB 설계 베스트 프랙티스: "변경 빈도에 따라 결정" |
| brand 확장 필요 | D08 (통합 위클리 — 국내/신규 브랜드 대응) |
| 룩업 테이블 패턴 | SAP/Oracle: CHECK 제약조건 대신 별도 lookup 테이블 |
