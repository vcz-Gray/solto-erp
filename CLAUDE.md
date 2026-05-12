# 솔토 ERP 프로젝트 규칙

## 이 프로젝트의 핵심 정신

> **속도보다 정확성. 양보다 질. 추측보다 근거.**
> 204개 파일 → 402건 갭 검증 → 45테이블 → 25화면 → 39로직. 이 모든 것이 "꼼꼼하게 하나씩"이라는 원칙 위에 쌓여 있다.
>
> **가장 큰 교훈**: 설계 문서를 아무리 잘 만들어도, **구현 시점에 그 문서를 다시 열어보지 않으면 의미 없다.**
> 3단계 문서 체계(Raw→Synthesis→Design)를 만든 이유는 구현할 때 **근거를 추적**하기 위함이다.

---

## 1. 절대 규칙

### 1.1 구현 전 반드시 설계 문서를 연다
- **코드를 한 줄이라도 쓰기 전에**, 해당 화면의 D09 스펙을 연다.
- D09가 참조하는 D07/D08/D04를 연다.
- D09/S문서에 명시된 **1차 raw-analysis 파일의 구체적 필드/발언**을 확인한다.
- **"기억에 의존하여 코딩하지 않는다."** 반드시 문서를 Read 도구로 열어서 확인한다.

### 1.2 병렬 처리 금지
- 파일 분석, 문서 검증, 화면 구현 — 모두 **하나씩 순차적으로**.
- Agent 병렬 실행 금지.

### 1.3 속도보다 정확성
- "빨리 끝내야 한다"는 유혹에 빠지지 않는다.
- **"퍼블리싱"이라도 D09 스펙의 모든 필드/상호작용을 구현한다.** 단순히 "화면이 보이면 된다"가 아님.
- 목업 데이터라도 **설계 문서의 전체 필드**를 포함한다.

### 1.4 매 단계마다 역검증
- 화면 1개 구현 완료 시 → D09 스펙과 대조 → 빠진 필드/기능 확인
- **구현 후 1차 raw-analysis 문서와 대조** → 현업 요구가 실제로 반영되었는지 확인
- 역검증에서 발견된 누락은 즉시 보완한다

### 1.5 근거 기반 구현
- 모든 UI 필드에는 **D07 필드 매핑**의 DB 컬럼이 대응되어야 한다.
- 모든 버튼/액션에는 **D09 API 명세**가 대응되어야 한다.
- 모든 상태값에는 **D04 ENUM/code_master**가 대응되어야 한다.

### 1.6 Import 경로 규칙
- `apps/web`에서 `apps/web/src` 내부 모듈을 import할 때는 `@/*` module alias를 사용한다.
- `./src/*`, `../src/*`, 깊은 상대 경로로 app source를 참조하지 않는다.
- 상대 import는 `packages/ui/src`처럼 app alias가 없는 패키지 내부 구현에서만 허용한다.
- import를 추가하기 전 주변 유사 코드의 module-boundary 스타일을 먼저 확인한다.

---

## 2. 과거 실수에서 배운 교훈

| 실수 | 결과 | 교훈 |
|------|------|------|
| "끊지말고 계속"을 "빠르게"로 오해 | 일괄 생성 → 품질 저하 | "계속"은 꼼꼼하게 이어가라는 뜻 |
| ENUM으로 brand 설계 | 확장성 문제 → code_master 리팩토링 | 변동 가능한 값은 룩업 테이블 |
| KR↔VN 차이 검증 누락 | VN 전용 화면 5개 추가 발견 | 반드시 양쪽 운영 차이 검증 |
| D10을 질문 전에 바로 작성 | 사용자 의도와 다른 범위 | 먼저 방향 확인 |
| **★ 구현 시 D09 스펙을 열어보지 않음** | **위클리 38필드 중 14개만 구현, 인라인 편집/컬럼 설정 전부 누락** | **구현 전 반드시 설계 문서를 Read로 열어서 확인** |
| **★ 구현 시 1차 문서(INT-005) 참조 안 함** | **33개 팀별 요구사항 중 25개(76%) 미반영** | **구현 완료 후 INT-005 역검증 필수** |
| **★ "일단 보이는 것부터" 마인드** | **표시만 되고 기능은 없는 빈 껍데기 화면** | **화면 1개를 완전히 구현한 후 다음으로** |

### 구현 시작 전 체크리스트

화면 1개를 구현하기 전에 반드시:
- [ ] _PROGRESS.md 읽었는가?
- [ ] **해당 화면의 D09 스펙을 Read로 열어서 전체 읽었는가?**
- [ ] **D07(필드 매핑)에서 해당 화면의 필드 목록을 확인했는가?**
- [ ] **D08(통합 위클리)의 38필드 전체를 확인했는가?** (위클리 관련 시)
- [ ] **해당 화면의 1차 원천 파일(INT/MKO/COO/SHP/VNP 등)을 확인했는가?**
- [ ] KR↔VN 양쪽 운영 차이를 고려했는가?
- [ ] 구현 완료 후 D09 스펙과 1:1 대조했는가?

---

## 3. 문서 참조 체인 (★ 핵심)

### 3.1 3단계 문서 구조

```
[1차 Raw Analysis]     → 204개 파일 개별 분석. 현업의 실제 데이터/발언/요구.
  ↓ (402건 갭 검증)
[2차 Synthesis]        → S01~S08. 주제별 종합. 1차의 디테일이 여기에 녹아있음.
  ↓ (역검증)
[3차 ERP Design]       → D01~D10. 설계. 2차의 요구를 시스템 구조로 변환.
  ↓ (★ 여기서 끊김 방지)
[구현]                  → 코드. 반드시 3→2→1로 거슬러 올라가며 검증.
```

### 3.2 화면별 참조 체인 (구현 시 반드시 읽어야 할 문서)

#### `/weekly` (통합 위클리 — 가장 중요)
```
구현 전 필수 참조:
  [3차] D09 Screen 03 전체 (§3.1~§3.12)    ← 38필드, 인라인 편집, 컬럼 설정, Realtime
  [3차] D08 §2.2 전체 매핑표               ← 38필드 × MK/Coach/국내/신규 매핑
  [3차] D07 §1~§2                          ← MK 32컬럼 ↔ DB, Coach 34컬럼 ↔ DB
  [3차] D04 §2.1 sales_orders DDL          ← 실제 필드명
  [2차] S02 §2~§3 (MK/Coach 오더 프로세스)  ← 위클리 컬럼 원천
  [1차] MKO-001 (MK 위클리 32컬럼 상세)     ← 실제 엑셀 컬럼명
  [1차] COO-001 (Coach 위클리 34컬럼 상세)  ← 실제 엑셀 컬럼명
  [1차] INT-001 (CEO: "엑셀 형태 유지")     ← UX 원칙
  [1차] INT-005 (전팀: 위클리 관련 요구)     ← 필터/검색/자동화 요구
```

#### `/po` + `/po/parse` (PO 수신/파싱)
```
  [3차] D09 Screen 01~02 전체              ← PO 파일, AI 파싱 3단계, 정규화 UX
  [3차] D06 §3.2~3.3 (정규화 엔진, PO 파싱) ← 토큰 분해, 임계값 0.85
  [3차] D04 §8 po_files, token_dictionary   ← DDL
  [2차] S02 §3 (MK PO → 위클리)            ← 30+ SP 양식
  [1차] INT-005 MK오더팀 #2 (PI), MK개발팀 #1 (PO 분석) ← 팀별 요구
  [1차] PO-001~030 (SP별 PO 양식 분석)     ← 실제 양식 구조
  [1차] RPT-001 (Description 정규화 분석)   ← 정규화 핵심 보고서
```

#### `/finance/bs` + `/finance/receivables` (B&S + 물품대)
```
  [3차] D09 Screen 08~09 전체              ← B&S 8필드 매핑, CEO 결재, 미수금
  [3차] D07 §3.2 STEP 5 (Invoice→B&S→Receivable) ← 필드 흐름
  [3차] D04 §5 buying_selling, receivables  ← DDL
  [2차] S05 전체 (B&S/정산/경리)            ← KR vs VN B&S 차이, 마진 정의
  [1차] SHP-002 (B&S 양식)                 ← 실제 엑셀 양식
  [1차] SHP-003 (B&S 8필드 매핑 원본)       ← 위클리→B&S 변환 규칙
  [1차] ACC-003 (물품대 256컬럼)            ← 현업 물품대 구조
  [1차] INT-001 (CEO: "돈 남는지만")         ← B&S = CEO 핵심 KPI
  [1차] INT-005 경리팀 #1~2                 ← B&S→물품대 자동화 요구
```

#### `/shipment` + `/shipment/invoice` (출하/인보이스)
```
  [3차] D09 Screen 06~07                   ← 칸반, CUT OFF, K/V/G/0 코드
  [3차] D04 §4 shipments, invoices          ← DDL + 채번 시퀀스
  [2차] S04 전체 (출하/물류)                ← KR/VN 경로, 3자무역
  [1차] VNS-017 (CUT OFF 25포워더)          ← SP별 Cutoff/ETD/T/T
  [1차] VNS-006 (부킹 요청 = 허브)          ← Switched B/L, WOVEN FABRIC
  [1차] INT-001 (K/V/G 코드, 법인/개인 구분) ← 인보이스 체계
  [1차] INT-005 출고팀 #7~11                ← 출고 관련 11개 요구
```

#### `/development/trials` (컬러 트라이얼)
```
  [3차] D09 Screen 11 전체                 ← AI 코멘트, Coach 4단계, 타임라인
  [3차] D04 §6.1 color_trials              ← DDL
  [2차] S06 §1 (MK vs Coach 개발)          ← 트라이얼 프로세스
  [1차] MKD-008 (MK 개발차트)               ← 실제 컬럼 구조
  [1차] VNV-002 (Coach L/DIP 748행)         ← Coach 내부 승인
  [1차] INT-005 MK개발팀 #2 (Comment 요약)  ← AI 한국어 요약 요구
  [1차] INT-006 §48~55 (MK 약어/유효기간/TRIAL 규칙) ← 비즈니스 규칙
```

#### `/quality/tests` (테스트 결과)
```
  [3차] D09 Screen 12 전체                 ← 5+1항목, OCR, 위클리 연동
  [3차] D04 §7.1 test_results              ← DDL
  [2차] S06 §2 (테스트 체계)               ← SGS/FULIN/KR 차이
  [1차] COD-016 (테스트 차트 5항목)         ← 항목별 Pass/Fail
  [1차] VNP-001 (Coach 테스트 592+990행)   ← Phenollic Yellowing
  [1차] INT-002 #15 (KR=SGS필수, VN=자체)  ← 테스트 환경 차이
```

#### `/quality/nc` (NC 관리)
```
  [3차] D09 Screen 13 전체                 ← 2단계, CPS 워크플로우
  [3차] D04 §7.2 non_conformances          ← DDL
  [2차] S06 §3 (NC/품질)                   ← NC code, GRADE A, Gmail 연결
  [1차] VNP-003 (NC recap 1,013행)          ← 실제 NC 데이터
  [1차] VNP-010 (출하전 NC 813행)           ← FULIN 사전 검수
  [1차] INT-007 #59 (Gmail 링크 보존)       ← 클레임 이메일 연결
```

#### `/inventory/ml` (ML 관리)
```
  [3차] D09 Screen 14 전체                 ← ML 규칙, 리컬러
  [3차] D04 §3.5 ml_inventory              ← DDL
  [2차] S01 §5 (ML 규칙)                   ← <300=전량, 300~1000=5%, 1000~3000=3%
  [1차] VNP-016 (ML 규칙 공식 정의)         ← 원본 규칙
  [1차] VNP-007 (리컬러 971행)              ← FULIN "ok/can not recolor"
  [1차] INT-004 #37 (한국도 ML 존재)        ← KR 공장 ML
```

#### `/admin/codes` (코드 관리)
```
  [3차] D09 Screen 19                      ← 좌측 카테고리 + 우측 코드
  [3차] D04a (code_master 통합)             ← 18카테고리, extra JSONB
  [3차] D04 DDL                            ← code_master 테이블
```

#### CEO 대시보드 (`/`)
```
  [3차] D09 Screen 10 전체                 ← KPI 4개, 드릴다운, Activity Feed
  [3차] D05 §8 (CEO 대시보드 설계)          ← 상세 레이아웃
  [2차] S05 §1.4 (마진 정의)               ← selling - buying × 환율
  [1차] INT-001 (CEO: "돈 남는지만")         ← 핵심 원칙
```

### 3.3 참조 원칙

1. **구현할 때 3단계(D09)만 보면 안 된다.** D09가 참조하는 2단계(S문서)와 1단계(INT/MKO/COO/SHP/VNP)까지 거슬러 올라가야 한다.
2. **특히 1차 문서의 "현업 발언"과 "실제 엑셀 컬럼"이 구현에 빠지면 안 된다.** 이것이 3단계 문서 체계의 존재 이유이다.
3. **"기억"이 아니라 "문서"를 신뢰한다.** Read 도구로 직접 열어서 확인한다.

---

## 4. 프로젝트 구조

### 4.1 문서 체계

```
documents/                                ★ 진입점: 25_overview/README.md
├── 00_raw/                  ← 원본 엑셀/PDF (data source)
├── 00_raw_pdf/              ← 원본 PDF 렌더링본
├── 10_raw-analysis/         ← 1차: 파일별 개별 분석 212개
│   ├── _INDEX.md            카테고리별 파일 리스트
│   ├── _PROGRESS.md         ★ 세션 재개 시 가장 먼저 읽을 것
│   └── _TEMPLATES.md
├── 20_synthesis/            ← 2차: 주제별 종합 S01~S08 + _GAPS.md(402건)
├── 25_overview/             ← 별도 시각의 ERP 전체 개요 (README.md = 포털)
├── 30_design/               ← 3차: ERP 설계 D01~D11
│   ├── D01 도메인 모델        (7 도메인, 25+ 엔티티)
│   ├── D02 프로세스 흐름도
│   ├── D03 역할×기능          (18 역할)
│   ├── D04~D04e 논리 스키마   (45 테이블 + 4단 보강)
│   ├── D05 자동화 로드맵
│   ├── D06 AI 심화            ★ Comment AI 정답 흐름 (§3.5)
│   ├── D07 필드 매핑
│   ├── D08(+e) 통합 위클리
│   ├── D09(+e) 화면 스펙      (Screen 01~29)
│   ├── D10 내부 로직          (feature_flags §25)
│   └── D11 결재 시스템
├── 40_implementation/       ← 4차: 구현 검증/계획 (IMPL01~IMPL08)
└── 90_archive/              ← 과거 분석/요구사항 (참조용 보관)
```

**문서 포털**: `documents/25_overview/README.md` — 전체 진입점, 폴더 맵, 핵심 1차 원천, 진행 중 이슈 추적

### 4.2 핵심 1차 문서 (구현 시 자주 참조)

| 문서 | 경로 | 내용 | 참조 시점 |
|------|------|------|---------|
| **INT-001** | 10_raw-analysis/INT__interview1.md | CEO 원칙, 인보이스 K/V/G, 법인/개인 | 전체 UI 설계 |
| **INT-005** | 10_raw-analysis/INT__ai-needs.md | **6개 팀 33개 AI/자동화 요구** | 모든 화면 완료 후 역검증 |
| **MKO-001** | 10_raw-analysis/MKO__weekly.md | **MK 위클리 32컬럼 상세** | /weekly 구현 |
| **COO-001** | 10_raw-analysis/COO__weekly-main.md | **Coach 위클리 34컬럼 상세** | /weekly 구현 |
| **SHP-002** | 10_raw-analysis/SHP__bs-format.md | B&S 양식 | /finance/bs 구현 |
| **SHP-003** | 10_raw-analysis/SHP__a1-spec.md | **B&S 8필드 매핑** | /finance/bs 자동화 |
| **VNS-017** | 10_raw-analysis/VNS__cutoff-details.md | **25포워더 CUT OFF** | /shipment 구현 |
| **VNP-016** | 10_raw-analysis/VNP__mk-stock.md | **ML 규칙** | /inventory/ml 구현 |
| **COD-016** | 10_raw-analysis/COD__test-chart.md | **테스트 5항목** | /quality/tests 구현 |

---

## 5. DB 설계 원칙

### 5.1 테이블 구조 (45개 + code_master 1)

| 도메인 | 테이블 수 | 핵심 |
|--------|---------|------|
| Master Data | 13 | items, item_aliases, color_variants, business_partners, price_lists |
| Sales | 2 | **sales_orders**(통합 위클리 = 핵심), order_events |
| Production | 5 | production_orders(STPO), production_lots, film_orders, ink_inventory, ml_inventory |
| Logistics | 5 | shipments, shipment_lines, invoices, invoice_lines, document_references |
| Finance | 5 | buying_selling, receivables, payables, payments, debit_notes |
| Development | 5 | color_trials, bulk_submissions, fabric_detail_sheets, fds_cnf_prices, sample_orders |
| Quality | 3 | test_results, non_conformances, inspections |
| AI/Engine | 4 | token_dictionary, po_parse_templates, anomaly_rules, anomaly_log |
| System | 7 | user_profiles, departments, audit_log, notifications, announcements, feature_flags, exchange_rates |
| 코드 마스터 | **1** | **code_master** (18개 카테고리 통합) |
| i18n | 1 | i18n_terms |
| PO 파일 | 1 | po_files |

### 5.2 핵심 설계 결정

- **ENUM vs 룩업**: 변동 가능한 값 18종 → `code_master` 1개 테이블.
- **통합 위클리**: MK 32컬 + Coach 34컬 → `sales_orders` 1개 테이블 38필드. `brand` 필드로 구분.
- **Soft Delete**: 모든 주요 테이블에 `deleted_at`. 실제 DELETE 금지.
- **시간**: 모든 TIMESTAMPTZ = UTC 저장. 표시만 사용자 타임존으로 변환.
- **문서 참조**: `document_references` 범용 테이블로 PO→STPO→출하→인보이스→B&S 전체 추적.

---

## 6. 작업 방식

### 6.1 새 세션 시작 시
1. **이 파일(CLAUDE.md) 읽기**
2. **_PROGRESS.md 읽기** — 마지막 위치 + 다음 할 일
3. 관련 설계 문서 필요 시 **Read로 열어서** 참조
4. 사용자에게 방향 확인

### 6.2 화면 구현 시 (★ 가장 중요)
1. **§3.2 참조 체인에서 해당 화면의 문서 목록을 확인한다**
2. **D09 해당 Screen을 Read로 열어서 전체 읽는다** — 필드, API, UX 상태, 에지케이스
3. **D07/D08에서 해당 필드 매핑을 Read로 확인한다**
4. **1차 원천 파일(MKO-001, SHP-003 등)을 Read로 열어서 실제 컬럼을 확인한다**
5. **코드를 작성한다** — 설계 문서의 모든 필드/상호작용을 포함
6. **구현 완료 후 D09 스펙과 1:1 대조한다** — 빠진 것 있으면 즉시 보완
7. **INT-005와 대조한다** — 해당 팀의 요구사항이 반영되었는지 확인

### 6.3 Server Action / API 구현 시
1. `createAction` 래퍼 사용 (인증+권한+감사+에러 자동)
2. code_master 참조 필드는 `validateCode()` 검증
3. 모든 날짜 UTC 저장 → `formatLocalDateTime()` 표시
4. 에러는 `AppError` 클래스 → Sentry 자동 보고

### 6.4 사용자와 소통 시
- 큰 작업 시작 전에 방향/범위 먼저 확인
- "진행해" = "현재 방향으로 꼼꼼하게"
- 의사결정 분기점에서는 선택지 제시

---

## 7. KR↔VN 운영 차이 (반드시 고려)

| 항목 | 한국 (KR) | 베트남 (VN) |
|------|---------|-----------|
| 언어 | 한국어 | **영어** |
| 타임존 | UTC+9 | UTC+7 |
| 통화 | KRW + USD | USD (+ VND) |
| 공장 | 유성/씨원/CNS | FULIN |
| 출하 | 직접 출하 (K코드) | 3자무역 ON BEHALF OF (V코드) |
| B&S | KRW매입+USD매출 | USD매입+USD매출 (라벨 역전) |
| 테스트 | SGS 필수 | FULIN 자체 시험소 |
| 인보이스 | 해외=법인, 국내=개인 | 법인 (ON BEHALF OF) |
| 전용 화면 | — | PDT Following, DTP/잉크, Backing, 전사지 |
| 내부 비용 | — | Debit Note (VN→KR) |

---

## 8. 현재 진행 상태

- **1차 완료**: 204개 파일 개별 분석 ✅
- **2차 완료**: S01~S08 + 402건 갭 검증/반영 ✅
- **3차 완료**: D01~D10 ERP 설계 ✅
- **Phase 0**: DB 52테이블 migration 완료, 인프라 구축 완료
- **퍼블리싱**: 25개 화면 목업 데이터 기반 구현 (빌드 통과)
- **★ 현업 검증**: INT-005 33개 요구 중 33% 반영, 51% 미반영 → **보완 진행 중**

**상세 진행**: `documents/10_raw-analysis/_PROGRESS.md` 참조
