# D06: 3차 설계 역검증 + AI 기능 심화

> **목적**: (1) 1차 인터뷰/AI 요구사항 대비 D01~D05 누락 검증, (2) 기존 SRS 대비 갭 분석, (3) AI/MCP 활용 방안 심화.
> **배경**: documents/analysis/에 기존 SRS(2026-03-08)가 있음. 우리 3차 설계(D01~D05)는 1차 데이터 204개 + 2차 Synthesis 8개 + 402건 갭 기반으로 새로 작성. 두 문서의 갭을 분석.

---

## Part 1: 1차 인터뷰 대비 3차 설계 역검증

### 1.1 INT-001 (사장님 인터뷰) 대비

| INT-001 발언/요구 | D01~D05 반영 | 상태 |
|------------------|-------------|------|
| "옵션이 너무 많아서 일이 늘어남" | D05 §1 CEO 원칙 "옵션 최소화" | ✅ |
| "일을 위한 일 금지" | D05 §1 CEO 원칙 | ✅ |
| "돈 남는지만" | D05 §8 CEO 대시보드 마진 실시간 | ✅ |
| "잘못된 걸 찾는 게 핵심" (오류 감지) | D05 §6.1 이상 데이터 감지 — **부분만 반영** | ⚠️ |
| "마스터 DB만 있으면 쪼개서 내보내면 됨" | D01 §2.1~2.2 + D04 Master Data 13테이블 | ✅ |
| 시몬느 자체 ERP 접속 PO 다운로드 | D02 §2.2 + D05 §3.3 외부연동 | ✅ |
| 법인/개인 도착지별 자동 구분 | D01 §2.1 SoltoEntity.routing_rule | ✅ |
| PROJECTION 빨간/검정 색상 코딩 | D02 §6 파생문서 Projection | ✅ |

**⚠️ 누락 발견**: "잘못된 걸 찾는 게 제일 핵심" — **이상 데이터 감지 모듈**이 D04 테이블에 없음. 기존 SRS에는 10.17로 별도 모듈. → D04/D05 보완 필요.

### 1.2 INT-005 (AI 도입 필요업무) 대비

| 팀 | AI 요구사항 | D01~D05 반영 | 상태 |
|----|-----------|-------------|------|
| **MK개발** | PO 분석 자동화 (신규/기존 컬러 구분, 재고 비교) | D05 Phase 2 PO 파싱 | ✅ |
| **MK개발** | **MK Comment 자동 정리** (Approved/Rejected + **한국어 요약**) | **미반영** | 🔴 |
| **MK개발** | 라벨 자동 생성 | D05 Phase 3 §6.1 라벨 | ✅ |
| **MK개발** | **개발/컨펌/TEST 통합 조회** | **미반영** (통합 조회 화면 미설계) | 🔴 |
| **MK개발** | **도안 검색/비교** (유사 이미지 매칭) | D05 Phase 4 도안 비교 | ✅ (Phase 4) |
| **MK개발** | **구글 드라이브 검색 개선** | **미반영** | 🔴 |
| **MK오더** | 샘플 Invoice & 라벨 자동 | D05 Phase 3 | ✅ |
| **MK오더** | PI 작성 고도화 (업체 선택, PENDING 연동) | D05 Phase 3 + D02 §6 PI 상세 | ✅ |
| **MK오더** | Gmail 자동 분류 | D05 Phase 2 §5.1 | ✅ |
| **경리** | B&S 업체별 정리 자동 | D05 Phase 1 §4 B&S 자동 | ✅ |
| **경리** | B&S → 물품대 자동 | D05 Phase 1 §4 | ✅ |
| **코치개발** | 라벨 + submission form 세트 | D02 §6 + D05 Phase 3 | ✅ |
| **코치개발** | 샘플 용도별 m수 체크 | D01 SampleOrder.sr_stock/actual_stock | ✅ |
| **코치개발** | **납기 알람 → 캘린더 D-2~3** | D05 §6.3 알림 | ✅ |
| **코치개발** | PSD 분판 정보 추출 | D05 Phase 4 PSD | ✅ |
| **코치오더** | ECV 데이터 자동화 | D05 §3.3 Coach RMS 연동 | ✅ |
| **코치오더** | **Daily Report 자동** | D05 Phase 3 §6.1 | ✅ |
| **출고** | B&S 자동 | D05 Phase 1 | ✅ |
| **출고** | 전사지 5종 수량 관리 | D03 §3.3 전사지 5종 (SHP-011) | ✅ |
| **출고** | 포워더 부킹 자동화 | D05 Phase 3 §6.2 | ✅ |

### 1.3 누락 항목 정리 (🔴 3건)

| # | 누락 항목 | 출처 | 심각도 | 반영 방안 |
|---|---------|------|--------|---------|
| 1 | **MK Comment 자동 정리 + 한국어 요약** | INT-005 MK개발 #2 | 높음 | LLM으로 영어→한국어 핵심 요약 생성. ColorTrial에 ai_summary_kr 필드 추가 |
| 2 | **개발/컨펌/TEST 통합 조회** | INT-005 MK개발 #4 | 높음 | 아이템+컬러 입력 → ColorTrial + BulkSubmission + TestResult + FDS 통합 뷰 |
| 3 | **구글 드라이브 AI 검색 / ERP 전문 검색** | INT-005 MK개발 #6, INT-002 #13 | 중간 | ERP 내 전문 검색 엔진. 또는 MCP로 데이터 접근 가능한 AI 어시스턴트 |

---

## Part 2: 기존 SRS 대비 3차 설계 갭 분석

기존 SRS(documents/analysis/솔토_ERP_시스템_요구사항_정의서.md)는 20개 기능 모듈을 정의. 우리 D01~D05와 대조.

### 2.1 기존 SRS 모듈 vs D01~D05 커버리지

| SRS 모듈 | SRS 내용 | D01~D05 반영 | 갭 |
|----------|---------|-------------|-----|
| 10.1 마스터 데이터 | Product/Supplier/Color/Season | D01 §2.1 + D04 §1 | ✅ (우리가 더 상세) |
| 10.2 Description 정규화 | 토큰 사전, AI 유사도, Human-in-the-Loop | D05 §5 Phase 2 | ⚠️ SRS가 더 상세 (토큰 사전 DDL, 임베딩 임계값 0.85) |
| 10.3 PO 관리 | 2단계 파싱(템플릿+LLM), 파싱 결과 확인 화면 | D05 §5 Phase 2 | ⚠️ SRS가 더 상세 (30+ 업체별 파싱 방식 표) |
| 10.4 위클리 마스터 | OrderLine = 위클리 1행 | D01 SalesOrder = 위클리 1행 | ✅ |
| 10.5 PI 관리 | PI 자동생성 + 이메일 발송 | D05 Phase 3 | ✅ |
| 10.6 공장 오더 배분 | 규칙 기반 자동 배분 | D01 ProductionOrder + D05 Phase 3 | ✅ |
| 10.7 출고/선적 | 출고 프로세스 | D01 Shipment + D02 §4 | ✅ |
| 10.8 B&S | B&S 장부 | D01 BuyingSelling + D05 Phase 1 | ✅ |
| 10.9 개발 관리 | 개발차트, 컬러 코멘트 | D01 ColorTrial + D02 §7 | ✅ |
| 10.10 전사지 관리 | 전사지 발주/재고 | D01 FilmOrder + D02 §6 | ✅ |
| 10.11 라벨 생성 | 라벨 + submission form | D05 Phase 3 | ✅ |
| 10.12 데일리 리포트 | CEO 일일 보고 | D05 Phase 3 | ✅ |
| 10.13 Projection 비교 | 가오더 vs 실오더 | D02 §6 Projection | ✅ |
| 10.14 물품대 | 미수금/미지급금 | D01 Receivable/Payable + D04 §5 | ✅ |
| 10.15 이메일 연동 | Gmail API | D05 §3.3 | ✅ |
| 10.16 대시보드 | CEO 대시보드 | D05 §8 | ✅ |
| **10.17 이상 데이터 감지** | 수량/단가/납기 이상치 | **D05에 미포함** | 🔴 |
| **10.18 도안 이미지 검색** | 벡터 임베딩 + 유사도 | D05 Phase 4 (간략) | ⚠️ SRS가 더 상세 |
| **10.19 테스트 결과 OCR** | SGS PDF 자동 추출 | D05 Phase 4 (간략) | ⚠️ |
| 10.20 캘린더/일정 | Google Calendar 연동 | D05 §6.3 | ✅ |

### 2.2 SRS에는 있지만 D01~D05에 부족한 영역 (4건)

| # | 영역 | SRS 수준 | D01~D05 수준 | 보완 방안 |
|---|------|---------|-------------|---------|
| 1 | **이상 데이터 감지** | 독립 모듈 (10.17) | 미포함 | D04에 anomaly_rules 테이블 추가, D05에 Phase 1 삽입 |
| 2 | **Description 정규화 상세** | 토큰 사전 DDL, 임베딩 임계값, Human-in-the-Loop UI | 개념만 | Phase 2 상세화 시 SRS 10.2 참조 |
| 3 | **PO 파싱 상세** | 30+ 업체별 파싱 방식 표, 2단계 전략 | 개념만 | Phase 2 상세화 시 SRS 10.3 참조 |
| 4 | **기술 아키텍처** | Next.js+Supabase+Vercel 상세 | 미포함 (논리 설계만) | 구현 단계에서 SRS 참조 |

---

## Part 3: AI/MCP 활용 방안 심화

### 3.1 AI 활용 영역 종합 (5대 영역)

```
┌─────────────────────────────────────────────────────────┐
│                    AI 활용 5대 영역                       │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  ① Description 정규화 엔진 (LLM + Embedding)            │
│     → PO Description → 내부 아이템 자동 매핑             │
│     → 토큰 분해 + 유사도 매칭 + Human-in-the-Loop       │
│                                                         │
│  ② PO 자동 파싱 (LLM + OCR)                             │
│     → 30+ SP × 다른 양식 → 구조화된 JSON                │
│     → 중국어 OCR, 이미지 PO, 비구조화 PDF               │
│                                                         │
│  ③ AI 어시스턴트 / MCP 데이터 접근                       │
│     → 자연어로 ERP 데이터 질의                           │
│     → "이번 달 MK 마진은?" "DLUXE 미수금 현황은?"        │
│     → MCP로 DB 직접 접근 → 실시간 답변                   │
│                                                         │
│  ④ MK Comment 자동 요약 (LLM)                            │
│     → 영어 코멘트 → 한국어 핵심 요약 + 승인/리젝 분류    │
│     → 공장 전달용 간결 요약 자동 생성                     │
│                                                         │
│  ⑤ 이상 감지 + 예측 (ML/규칙)                            │
│     → 수량/단가/납기 이상치 자동 경고                     │
│     → Blanket→MTO 전환율 예측, ML 소진 예측              │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

### 3.2 ① Description 정규화 엔진 (상세)

기존 SRS 10.2의 설계를 기반으로, 우리 D04 item_aliases와 통합.

```
[입력] SP PO: "MK SIG COATED TWILL SM (OUTLET BACKING)"

[Step 1] 토큰 분해 (규칙 기반)
  → BRAND:MK, TYPE:SIG, QUALITY:SM, MODIFIER:COATED TWILL, BACKING:OUTLET

[Step 2] item_aliases DB 조회 (정확 매칭)
  SELECT item_id FROM item_aliases 
  WHERE alias_name ILIKE '%MK%SIG%SM%'
  → 매칭 시: confidence=1.0 → 자동 적용

[Step 3] 매칭 실패 시 → 벡터 유사도 (LLM Embedding)
  → text-embedding-3-small로 PO Description 임베딩
  → item_aliases.alias_name의 임베딩과 코사인 유사도 비교
  → threshold 0.85 이상: 자동 제안 (사용자 확인)
  → 0.70~0.85: 후보 목록 제시
  → 0.70 미만: 수동 처리

[Step 4] 사용자 확인 → 학습 피드백
  → 승인 시: item_aliases에 신규 alias 등록 (is_primary=false)
  → 거부 시: negative_match 기록 → 향후 동일 오류 방지
```

**D04 보완 필요**: `token_dictionary` 테이블 (SRS 10.2.1 참조)

```sql
CREATE TABLE token_dictionary (
  token_id        BIGINT PRIMARY KEY AUTO_INCREMENT,
  token           VARCHAR(100) NOT NULL,
  category        ENUM('BRAND_PREFIX','PRODUCT_TYPE','QUALITY','THICKNESS',
                       'WIDTH','SIDED','BACKING','PATTERN','MODIFIER','SEPARATOR') NOT NULL,
  canonical_form  VARCHAR(100),    -- 정규화된 형태
  synonyms        JSON,            -- 동의어 목록
  priority        INT DEFAULT 0,
  is_active       BOOLEAN DEFAULT TRUE,
  UNIQUE KEY uk_token (token, category)
);
```

#### 🆕 구현 상태 (2026-05)

- **테이블 생성**: 마이그레이션 00009 + 시드 00039 (19행: BRAND_PREFIX × 3, PRODUCT_TYPE × 4, QUALITY × 3, PATTERN × 3, SIDED × 2, BACKING × 2, MODIFIER × 2)
- **UI**: `/product-codes` 화면에서 CRUD + 카테고리 필터 + 검색
- **PO Parser 통합** (`apps/web/src/lib/po-parser.ts`): Step 1 시작 시 `normalizeDescription(raw)` 호출하여 canonical_form 치환, 그 후 alias/items 매칭
- **미매칭 큐 적재**: 모든 매칭 단계 실패 시 `enqueueUnmatched({ po_file_id, raw_description, source_sp_id, source_brand, suggestions: top3 })` → `unmatched_alias_queue` 테이블

#### 🆕 unmatched_alias_queue 테이블 (Step 4 학습 피드백)

```sql
CREATE TABLE unmatched_alias_queue (
  queue_id          BIGSERIAL PRIMARY KEY,
  po_file_id        UUID         REFERENCES po_files(po_file_id) ON DELETE SET NULL,
  raw_description   VARCHAR(500) NOT NULL,
  raw_color         VARCHAR(200),
  source_sp_id      VARCHAR(20)  REFERENCES business_partners(bp_id),
  source_brand      VARCHAR(30),
  suggested_item_id VARCHAR(20)  REFERENCES items(item_id),
  suggested_score   DECIMAL(5,4),
  suggestions       JSONB,                       -- [{item_id, item_name, similarity, reason}]
  status            VARCHAR(20)  NOT NULL DEFAULT 'PENDING'
                     CHECK (status IN ('PENDING','APPROVED','REJECTED')),
  resolved_item_id  VARCHAR(20)  REFERENCES items(item_id),
  resolved_by       UUID         REFERENCES user_profiles(id),
  resolved_at       TIMESTAMPTZ,
  rejection_reason  TEXT,
  created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
-- 동일 raw_description + sp 조합 중복 PENDING 방지
CREATE UNIQUE INDEX uniq_uaq_pending_desc_sp
  ON unmatched_alias_queue(raw_description, COALESCE(source_sp_id, ''))
  WHERE status = 'PENDING';
```

- **UI**: `/product-codes/queue` 화면 — 페이지네이션 30 + KPI 카드(PENDING/APPROVED/REJECTED) + 후보별 Approve(→ `item_aliases` 자동 등록) / Reject(사유) 처리
- **승인 시 alias 등록 컨텍스트**: source_brand(있으면) → source_sp_id → INTERNAL 우선순위로 `item_aliases.context_type` 결정, `alias_type='PO_DESCRIPTION'`, `is_primary=false`

---

### 🆕 3.2a 단가 master 강제 (INT-010 §4.2~§4.4)

**원칙**: 위클리 행의 `selling_price` 는 `price_list_items` 등록분에서만 선택 가능. 사용자 임의 입력 차단.

**스키마 변경** (sales_orders 보강 — D04 §2.1):
- `price_list_item_id` BIGINT FK → 선택한 master 단가 스냅샷
- `price_source` VARCHAR(20) = 'NEW' / 'ML' / 'CARRY_OVER' / 'SURCHARGE' (master에서 복사)
- `po_raw_unit_price` / `po_raw_currency` — PO에 적힌 원본 단가 (정보 보존, 비교 표시)

**UX**:
- PO 확정 화면(`/po/parse/[id]`)에서 단가 칸 = `PriceMasterSelect` 드롭다운
- 옵션 표시: `{currency} {price} · {price_source} · min {min_qty} · ~{valid_to}` (활성 기간 내, item × bp 매칭)
- PO 원본 단가와 다르면 ℹ️ tooltip ("PO $7.20 / 적용 $7.25 — diff $0.05")
- master에 활성 단가 0건 → 확정 차단 ("단가 미등록 — 등록 후 사용"). 권한자가 master 등록 후 재시도.

**`confirmPoToWeekly` 검증**:
1. `line.price_list_item_id` 필수 (없으면 MISSING_PRICE_LIST_ITEM 에러)
2. `pli.item_id === line.item_id` 일치 확인 (PRICE_ITEM_MISMATCH 차단)
3. master에서 `price_list_items` 조회하여 price/currency/price_source 복사 + `price_snapshot_at = NOW()`

**관련 서버 액션**:
- `listActivePrices({ item_id, bp_id, qty_m, destination_country, incoterm })` — 드롭다운 옵션 (master_data.ts)
- `getActivePrice(...)` — 단일 추천 (기존)

### 3.3 ② PO 자동 파싱 (상세)

기존 SRS 10.3의 2단계 전략을 우리 D04와 통합.

**D04 보완 필요**: `po_parse_templates` 테이블

```sql
CREATE TABLE po_parse_templates (
  template_id     BIGINT PRIMARY KEY AUTO_INCREMENT,
  bp_id           VARCHAR(20) NOT NULL REFERENCES business_partners(bp_id),
  source_format   ENUM('PDF','XLS','XLSX','EMAIL','IMG') NOT NULL,
  parse_method    ENUM('TEMPLATE','LLM','OCR_LLM','MANUAL') NOT NULL,
  field_mappings  JSON NOT NULL,   -- {"po_number": "A2", "item_name": "C5:C100", ...}
  header_skip     INT DEFAULT 0,
  special_rules   JSON,            -- {"exclude_totals": true, "chinese_color": true}
  accuracy_rate   DECIMAL(5,2),    -- 실측 정확도
  last_used_at    TIMESTAMP,
  INDEX idx_bp (bp_id)
);
```

**30+ SP 파싱 방식** (SRS 10.3.1 기반):

| 파싱 방식 | SP 예시 | 비율 |
|---------|---------|------|
| Excel 템플릿 (정확도 99%) | JS, BELT MASTER, LIDUO, POWER LOONG | ~40% |
| PDF 구조화 템플릿 (95%) | SUPERL(EH/EK/ES), D'LUXE, VENTURA | ~30% |
| PDF 비구조화 → LLM (85%) | MK-ACC, Official order | ~15% |
| 이미지 → OCR+LLM (80%) | JT, JY (JPG PO) | ~7% |
| 중국어 → OCR+LLM (75%) | POWER LOONG, HUA QIANG, KH | ~8% |

### 3.4 ③ AI 어시스턴트 / MCP 데이터 접근 (★신규)

**기존 SRS에도 없는 완전히 새로운 개념.**

#### 3.4.1 비전

```
사용자: "이번 달 Coach 마진은 어때?"
AI: "4월 Coach 매출 $812K, 매입 $479K, 마진 $333K (41.0%). 
     전월 대비 +2.3%p. DLUXE가 43%로 최고, JS가 35%로 최저입니다."

사용자: "SUPERL에서 온 PO 중에 아직 공장 배정 안 된 거 있어?"
AI: "SUPERL 미배정 PO 3건입니다:
     1. EH-202604/00123 - MK SIG SM 500m (4/12 수신)
     2. ES-202604/00456 - MK SAFFIANO 0.8mm 200m (4/13 수신)
     3. EK-202604/00789 - MK CROSSGRAIN 1.0mm 150m (4/14 수신)
     공장 배정하시겠습니까?"

사용자: "FULIN에 ML로 남아있는 재고 중에 리컬러 가능한 거 보여줘"
AI: "리컬러 가능(FULIN 확인 완료) ML 재고 5건:
     1. Saffiano 0.6mm / LUGGAGE / 278m / SP21 시즌
     2. Crossgrain 1.0mm / ACORN / 156m / FA25 시즌
     ..."
```

#### 3.4.2 MCP(Model Context Protocol) 구현 방식

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│  사용자 채팅   │────→│  AI (Claude)  │────→│  MCP Server   │
│  (웹 UI)      │←────│  자연어 이해   │←────│  (ERP DB 접근) │
└──────────────┘     └──────────────┘     └──────────────┘
                                                  │
                                           ┌──────▼──────┐
                                           │  Supabase    │
                                           │  PostgreSQL  │
                                           │  (D04 40개   │
                                           │   테이블)     │
                                           └─────────────┘
```

**MCP Tools 정의:**

| Tool | 설명 | D04 접근 테이블 |
|------|------|-------------|
| `query_sales_orders` | 오더 조회 (브랜드/SP/상태 필터) | sales_orders, business_partners |
| `query_margin` | 마진 조회 (기간/브랜드/SP별) | buying_selling |
| `query_receivables` | 미수금 조회 (SP별/기간별) | receivables, invoices |
| `query_ml_inventory` | ML 재고 조회 | ml_inventory |
| `query_production_status` | 생산 현황 | production_orders, production_lots |
| `query_shipment_status` | 출하 현황 | shipments |
| `query_nc_status` | NC 현황 | non_conformances |
| `query_test_results` | 테스트 현황 | test_results |
| `query_item_info` | 아이템 통합 조회 (alias + 스펙 + 가격 + 테스트) | items, item_aliases, price_list_items, test_results |
| `create_sales_order` | 오더 생성 (PO 파싱 결과 확인 후) | sales_orders |
| `assign_factory` | 공장 배정 | sales_orders, production_orders |

**권한 제어**: MCP Tool은 사용자의 role_id에 따라 접근 가능한 데이터 범위가 D03 §5에 따라 제한됨.
- R16(CEO): 전체 접근
- R01(MK오더): brand='MK'인 데이터만
- R07(VN Sales): shipment_type IN ('VN_EXPORT','VN_SAMPLE')만

#### 3.4.3 AI 어시스턴트 활용 시나리오 (역할별)

| 역할 | 시나리오 | 효과 |
|------|---------|------|
| **R16 CEO** | "이번 달 수익은?" "어떤 브랜드가 가장 마진 높아?" "미수금 60일 넘은 거 있어?" | **실시간 경영 현황 파악 — 보고서 대기 불필요** |
| **R01 MK오더** | "POWER LOONG에서 PO 왔는데 이 아이템 뭔지 찾아줘" "棕色이 무슨 컬러야?" | **Description 정규화 보조** |
| **R03 개발** | "T-79788-88의 개발 이력 보여줘" (통합 조회) | **개발/컨펌/TEST 통합 조회 (INT-005 #4 해결!)** |
| **R07 VN Sales** | "이번 주 Cutoff 임박한 건 뭐야?" "DLUXE BATAAN 출하 준비 상태는?" | **출하 관리 효율화** |
| **R06 경리** | "이번 달 미수금 총액은? 30일/60일 구분해서" | **물품대 즉시 파악** |

→ **"구글 드라이브 검색 개선" 요구(INT-005 #6, INT-002 #13)의 궁극적 해결** = ERP 데이터를 자연어로 검색 가능한 AI 어시스턴트

### 3.5 ④ MK Comment 자동 요약 (상세)

> ★★★ **2026-05-12 정정**: 본 기능의 정답 target 테이블은 `development_trials` + `development_charts` (시스템 A = MK 개발차트 정통).
> `color_trials.ai_summary_kr` 단독 갱신은 **안티패턴** (시스템 B = Coach 중심) — S06 §6a 참조.

#### 진짜 흐름 (Gmail 인입 → AI → 자동 반영)

```
[1] Gmail inbox 모니터링 (cron 5분 간격 또는 webhook)
     발신인 화이트리스트: Tiffany, Amanda, Sophia, Chart, Skylar (MKD-009/VNP-015)

[2] /development/dev-chart Inbox sub-view에 미처리 메일 큐 표시
     본문 + 첨부 미리보기 (MKD-009 손글씨 시트 이미지 포함)

[3] AI 자동 파싱 + 매칭
     ├ 메일 본문/첨부 → BASE / TONAL DOTS / OPTIC WHITE DOTS 3요소 구조화
     ├ item/color/season 추출 → development_charts FK 결정 (신뢰도 임계 0.85)
     └ 분류: APPROVED / APPROVED_WITH_COMMENTS / REJECTED / DROP / PENDING

[4] 자동 반영 (단일 트랜잭션)
     INSERT development_trials (
       dev_id              = matched_dev_id,
       trial_no            = development_charts.latest_trial_no + 1,
       submit_date         = email_received_date,
       comment_en          = AI 추출 EN (Base/Tonal/Optic 합본 또는 raw),
       comment_ko          = AI 한국어 요약,
       result              = APPROVED | APPROVED_WITH_COMMENTS | REJECTED | DROP | PENDING,
       rejection_reason    = (REJECTED 시 사유)
     )

     UPDATE development_charts SET
       latest_trial_no = NEW.trial_no,
       latest_etd      = NEW.submit_date,
       trial_count     = trial_count + 1,
       status          = APPROVED → 'APPROVED',
                         REJECTED → 'PENDING_TRIAL' (다음 차수 대기),
                         DROP → 'DROP'
     WHERE dev_id = matched_dev_id

     UPDATE color_standards SET
       mk_ny_comment     = email_body,
       mk_ny_comment_ko  = AI 한국어 요약,
       status            = APPROVED → 'APPROVED'
     WHERE item_id = matched_item AND color_id = matched_color

     -- 다음 차수 슬롯 자동 생성 (REJECTED 시, MKD-009 §ERP #3)
     IF result = 'REJECTED' THEN
       INSERT development_trials (dev_id, trial_no = NEW.trial_no + 1, status = 'PENDING')

[5] notifications insert → R03(James), R10(Jamie)
     "MK 코멘트 도착: <item> / <color> / <trial_no>차 / <result>"
     (카카오톡 알림 옵션 — D03 §7)

폴백 트리:
  [1-2] Gmail 인입 실패  → /development/dev-chart 의 trial 추가 폼 paste box
  [3]   AI 파싱 실패      → 수기 입력 (BASE/TONAL/OPTIC + result)
  [3]   신뢰도 < 0.7      → AI 결과 + 수동 검토 동시 노출 → 사용자 확정 후 [4]
```

#### color_trials vs development_trials — 어느 시스템?

| 브랜드 | 사용 시스템 | 비고 |
|---|---|---|
| **MK** | **시스템 A** (development_charts + development_trials) | 본 §3.5 흐름 |
| Coach | 시스템 B (color_trials) | FULIN Jay L/DIP 1~3차, D04e §5.2 |
| KS | 시스템 B | Coach와 동일 채널 |

#### ❌ 안티패턴 (절대 금지)

- ❌ MK 코멘트를 `color_trials.ai_summary_kr`에만 쓰고 끝 — 개발차트 화면에 표시 안 됨
- ❌ `development_charts.status` 미갱신 — 4단계 색상이 멈춤
- ❌ paste UI를 메인 흐름으로 설계 — 폴백을 메인으로 만들면 자동화 의미 상실
- ❌ feature_flag `ai_comment_summary` 게이트 누락 (D10 §25.1)
- ❌ 다음 차수 trial 슬롯 자동 생성 누락 (REJECTED 시)
- ❌ `color_standards.mk_ny_comment_ko` 미갱신 (D04c §1.1 명시)

### 3.6 ⑤ 이상 감지 + 예측 (상세)

**D04 보완 필요**: `anomaly_rules` 테이블

```sql
CREATE TABLE anomaly_rules (
  rule_id         BIGINT PRIMARY KEY AUTO_INCREMENT,
  rule_name       VARCHAR(100) NOT NULL,
  target_table    VARCHAR(50) NOT NULL,     -- 'sales_orders' / 'invoices'
  target_field    VARCHAR(50) NOT NULL,     -- 'order_qty_m' / 'selling_price'
  rule_type       ENUM('RANGE','DEVIATION','DUPLICATE','MISSING','CUSTOM') NOT NULL,
  condition_json  JSON NOT NULL,
  -- 예: {"min": 10, "max": 50000} (RANGE)
  -- 예: {"std_dev_multiplier": 3} (DEVIATION — 평균 ± 3σ)
  -- 예: {"fields": ["po_number","item_id"]} (DUPLICATE)
  severity        ENUM('WARNING','CRITICAL') DEFAULT 'WARNING',
  is_active       BOOLEAN DEFAULT TRUE
);

CREATE TABLE anomaly_log (
  log_id          BIGINT PRIMARY KEY AUTO_INCREMENT,
  rule_id         BIGINT REFERENCES anomaly_rules(rule_id),
  target_table    VARCHAR(50),
  record_id       VARCHAR(50),
  detected_value  VARCHAR(200),
  expected_range  VARCHAR(200),
  severity        ENUM('WARNING','CRITICAL'),
  resolved        BOOLEAN DEFAULT FALSE,
  resolved_by     VARCHAR(50),
  detected_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_resolved (resolved),
  INDEX idx_severity (severity)
);
```

**기본 감지 규칙:**

| 규칙 | 대상 | 조건 | 심각도 |
|------|------|------|--------|
| 수량 범위 | order_qty_m | <10 또는 >50,000 | WARNING |
| 단가 범위 | selling_price | <$1 또는 >$50 | WARNING |
| 단가 급변 | selling_price | 전월 대비 ±30% | CRITICAL |
| 납기 역전 | confirmed_xmill | < order_date | CRITICAL |
| 중복 PO | po_number + item_id | 동일 조합 존재 | WARNING |
| HS코드 불일치 | 인보이스 HS vs items.hs_code | 다름 | WARNING |
| TC번호 오류 | tc_number | VNP-011 Wrong TC# 패턴 | WARNING |
| PI 3일 초과 | pi_issued_date - created_at > 3 | | WARNING |
| 미수금 60일 | due_date + 60 < today | | CRITICAL |

---

## Part 4: 다음 단계 제안

### 4.1 즉시 반영 (D04/D05 보완)

| 보완 항목 | 대상 문서 | 내용 |
|---------|---------|------|
| token_dictionary 테이블 | D04 | SRS 10.2.1 기반 토큰 사전 DDL |
| po_parse_templates 테이블 | D04 | SRS 10.3 기반 업체별 파싱 템플릿 |
| anomaly_rules + anomaly_log | D04 | 이상 감지 규칙/로그 |
| color_trials.ai_summary_kr | D04 | MK Comment 한국어 요약 필드 |
| AI 어시스턴트 MCP Tools | D05 | 신규 섹션 추가 |

### 4.2 상세 요구사항 정의서 (SRS) 방향

기존 SRS(2026-03-08)를 우리 3차 설계 기반으로 **업데이트**하는 것을 권장:
- D01~D05는 **비즈니스 관점** 설계 (무엇을 해야 하는가)
- SRS는 **기술 관점** 설계 (어떻게 만들 것인가)
- D04의 40+3 테이블 DDL → SRS의 데이터 모델 섹션 교체
- D05의 Phase 정의 → SRS의 자동화 우선순위 교체
- SRS의 기술 스택(Next.js/Supabase) → 유지 (구현 검증 완료)

### 4.3 전체 문서 체계 정리

```
[1차] raw-analysis/     204개 파일 개별 분석 (데이터 기반)
[2차] synthesis/        S01~S08 + _GAPS.md (주제별 종합)
[3차] erp-design/       D01~D06 (ERP 설계)
[기존] analysis/         SRS + 프로세스 분석 (기술 설계 — 3차와 병합 필요)
[다음] → 구현 착수 (Phase 0 마스터 데이터 마이그레이션)
```

---

## 이 문서의 출처

| 영역 | 근거 |
|------|------|
| 인터뷰 역검증 | INT-001(사장님), INT-005(AI 요구사항), INT-002(VN 요구) |
| 기존 SRS 갭 | documents/analysis/솔토_ERP_시스템_요구사항_정의서.md |
| AI 영역 | SRS 10.2(정규화)/10.3(PO파싱)/10.17(이상감지)/10.18(도안)/10.19(OCR) |
| MCP 어시스턴트 | 신규 제안 (기존 SRS/D01~D05 모두 미포함) |
| MK Comment | INT-005 MK개발 #2 ("한국어 핵심 요약"), S06 §1.1 |
