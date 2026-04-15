# 솔토 ERP 프로젝트 규칙

## 이 프로젝트의 핵심 정신

> **속도보다 정확성. 양보다 질. 추측보다 근거.**
> 이 프로젝트는 204개 원시 파일을 하나씩 열어서 분석하고, 402건의 누락을 검증하고, 45개 테이블을 설계하고, 25개 화면과 39개 내부 로직을 정의한 결과물이다. 이 모든 것이 "꼼꼼하게 하나씩"이라는 원칙 위에 쌓여 있다. 이 원칙을 무너뜨리면 전체가 무너진다.

---

## 1. 절대 규칙

### 1.1 병렬 처리 금지
- 파일 분석, 문서 검증, 화면 설계 — 모두 **하나씩 순차적으로**.
- Python/Bash 스크립트로 여러 파일을 한번에 처리하지 않는다.
- Agent 병렬 실행 금지. background agent 금지.
- grep으로 여러 파일을 한번에 스캔하여 결론 내리지 않는다.

### 1.2 속도보다 정확성
- "빨리 끝내야 한다"는 유혹에 빠지지 않는다.
- 컨텍스트가 부족하면 _PROGRESS.md 업데이트 후 다음 세션으로 넘긴다.
- 하나의 파일/화면/테이블에서도 여러 건의 신규 발견이 나온다.

### 1.3 매 단계마다 역검증
- 새 문서를 작성하면 **이전 문서들과 대조**하여 빠진 것이 없는지 확인한다.
- 역검증에서 발견된 누락은 **즉시 보완**한다 (나중으로 미루지 않는다).
- 역검증 체크리스트를 문서 안에 포함시킨다.

### 1.4 근거 기반 설계
- 모든 설계 결정에는 **1차/2차 문서의 구체적 출처**를 명시한다.
- "일반적으로 이렇게 합니다"가 아니라 "INT-001에서 CEO가 이렇게 말했습니다"가 기준.
- 추측이나 가정으로 설계하지 않는다. 근거가 없으면 질문한다.

### 1.5 설계 문서를 먼저 만들고, 구현은 그 뒤에
- 바로 코드부터 작성하지 않는다.
- 문서(D01~D10) → 역검증 → 승인 → 구현 순서.
- 코드 작성 중에도 설계 문서를 수시로 참조한다.

---

## 2. 과거 실수에서 배운 교훈

### 반복된 실수 패턴 (10회 이상 지적받음)

| 실수 | 결과 | 교훈 |
|------|------|------|
| "끊지말고 계속"을 "빠르게"로 오해 | 일괄 생성 → 품질 저하 | "계속"은 꼼꼼하게 이어가라는 뜻 |
| COO 카테고리 일괄 작성 | 전부 재분석 | 개별 파일마다 5+건 신규 발견 |
| PO 30개 + VN 63개 Python 일괄 생성 | 전부 재작성 | 스크립트로는 디테일 캐치 불가 |
| INT-005~009 묶어서 검증 | 개별 시 건당 7~11건 추가 발견 | 묶으면 놓침 |
| MKO-003~017 grep 일괄 스캔 | 재검증 지적 | 직접 열어봐야 맥락 파악 가능 |
| ENUM으로 brand 설계 | 확장성 문제 → code_master 리팩토링 | **변동 가능한 값은 룩업 테이블** |
| KR↔VN 차이 검증 누락 | VN 전용 화면 5개 추가 발견 | **반드시 양쪽 운영 차이 검증** |
| D10을 질문 전에 바로 작성 | 사용자의 의도와 다른 범위 | **먼저 방향을 확인**하고 진행 |

### 이 실수들을 방지하는 체크리스트

새 작업을 시작할 때:
- [ ] _PROGRESS.md 먼저 읽었는가?
- [ ] 관련 1차/2차/3차 문서를 참조했는가?
- [ ] KR↔VN 양쪽 운영 차이를 고려했는가?
- [ ] 이전 단계 문서와 역검증 했는가?
- [ ] 사용자에게 방향/범위를 먼저 확인했는가? (큰 작업 시)

---

## 3. 프로젝트 구조

### 3.1 문서 체계

```
documents/
├── raw/                      ← 원본 엑셀/PDF 204개 (읽기만)
├── raw-analysis/             ← 1차: 파일별 개별 분석 204개
│   ├── synthesis/            ← 2차: 주제별 종합 S01~S08 + _GAPS.md(402건)
│   └── _PROGRESS.md          ← ★ 세션 재개 시 가장 먼저 읽을 것
├── erp-design/               ← 3차: ERP 설계 D01~D10
│   ├── D01 도메인 모델        (7 도메인, 25+ 엔티티, 4 Cross-cutting)
│   ├── D02 프로세스 흐름도    (27 이벤트, 7 경로, 브랜드 분기/합류)
│   ├── D03 역할×기능          (18 역할, CRUD, 화면, 권한, 알림)
│   ├── D04 논리 스키마        (45 테이블 DDL)
│   ├── D04a 코드 마스터       (ENUM→code_master 1개 통합)
│   ├── D05 자동화 로드맵      (Phase 0~4, CEO 대시보드, KPI)
│   ├── D06 AI 심화            (정규화, PO파싱, MCP 어시스턴트, Comment 요약, 이상감지)
│   ├── D07 필드 매핑          (위클리 컬럼↔DB 필드, PO→PI→B&S 흐름)
│   ├── D08 통합 위클리        (MK32+Coach34→통합38필드, 역할별 뷰)
│   ├── D09 화면 스펙          (25개 화면, ~38 API, Screen 01~20 + N1~N5)
│   └── D10 내부 로직          (39개 공통 항목: 인프라/데이터/API/UX/유틸)
└── analysis/                 ← 기존 분석 + 구현계획서/통합보고서/CEO보고서
```

### 3.2 코드 구조 (monorepo)

```
apps/web/                     ← Next.js 14+ App Router
  ├── src/app/                ← 라우트 (App Router)
  ├── src/actions/            ← Server Actions
  ├── src/lib/                ← 유틸 (rbac, format, realtime, toast, ...)
  └── middleware.ts           ← Rate Limit + Auth + 라우트 접근제어

packages/
  ├── ui/                     ← shadcn/ui + Radix + TanStack Table
  ├── shared/                 ← 타입, Zod 스키마, 공통 유틸
  └── supabase/               ← Supabase 클라이언트 (client/server/admin/middleware)
```

### 3.3 핵심 기술 스택

| 기술 | 용도 |
|------|------|
| Next.js 14+ (App Router) | 프론트엔드 + Server Actions |
| Supabase (PostgreSQL) | DB + Auth + Storage + Realtime |
| shadcn/ui + Radix UI | UI 컴포넌트 |
| TanStack Table + Virtual | 대용량 테이블 (18,000행 가상 스크롤) |
| Tailwind CSS | 스타일링 |
| Turborepo | monorepo 빌드 |
| Pino | 구조화 로그 |
| Sentry | 에러 모니터링 |
| Upstash Redis | 캐싱 (code_master, i18n, 환율) |
| Claude API (Vercel AI SDK) | PO 파싱, Comment 요약, AI 어시스턴트 |
| 한국수출입은행 API | 환율 자동 조회 |

---

## 4. DB 설계 원칙

### 4.1 테이블 구조 (45개)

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
| System | 2 | users(user_profiles), audit_log |
| 코드 마스터 | **1** | **code_master** (18개 카테고리 통합) |

### 4.2 핵심 설계 결정

- **ENUM vs 룩업**: 변동 가능한 값 18종 → `code_master` 1개 테이블. 상태 머신/이진값 15종 → ENUM 유지.
- **통합 위클리**: MK 32컬 + Coach 34컬 → `sales_orders` 1개 테이블 38필드. `brand` 필드로 구분.
- **Soft Delete**: 모든 주요 테이블에 `deleted_at`. 실제 DELETE 금지. ARCHIVED도 보존.
- **시간**: 모든 TIMESTAMPTZ = UTC 저장. 표시만 사용자 타임존으로 변환.
- **3-currency**: 거래통화(USD) + 기능통화(KRW/VND) + 마진 자동 계산.
- **문서 참조**: `document_references` 범용 테이블로 PO→STPO→출하→인보이스→B&S 전체 추적.

---

## 5. 작업 방식

### 5.1 새 세션 시작 시

1. **이 파일(CLAUDE.md) 읽기** — 프로젝트 규칙과 현재 상태 파악
2. **_PROGRESS.md 읽기** — 마지막 작업 위치와 다음 할 일 파악
3. 관련 설계 문서(D01~D10) 필요 시 참조
4. 사용자에게 방향 확인 후 진행

### 5.2 문서 작성 시

1. 관련 1차/2차 문서를 먼저 읽는다 (근거 확보)
2. 한 번에 하나씩 작성한다 (병렬 금지)
3. 작성 후 이전 문서와 역검증한다
4. 역검증에서 발견된 누락은 즉시 보완한다
5. _PROGRESS.md를 업데이트한다

### 5.3 구현 시

1. D04(스키마) + D09(화면 스펙) + D10(내부 로직)을 참조한다
2. Server Action은 `createAction` 래퍼를 사용한다 (인증+권한+감사+에러 자동)
3. code_master 참조 필드는 `validateCode()`로 검증한다
4. 모든 날짜는 UTC 저장 → `formatLocalDateTime()`으로 표시한다
5. 에러는 `AppError` 클래스 → Sentry 자동 보고
6. Feature Flag로 미완성 기능 숨김

### 5.4 사용자와 소통 시

- 큰 작업 시작 전에 **방향과 범위를 먼저 확인**한다
- "진행해"는 "현재 방향으로 꼼꼼하게 이어가라"는 뜻
- 의사결정이 필요한 분기점에서는 **선택지를 제시**한다 (단독 결정 X)
- 중간 결과를 **요약표**로 정리하여 보여준다

---

## 6. KR↔VN 운영 차이 (반드시 고려)

이 ERP는 한국(서울) + 베트남(동나이)에서 동시에 사용된다. 모든 설계/구현에서 양쪽을 모두 고려해야 한다.

| 항목 | 한국 (KR) | 베트남 (VN) |
|------|---------|-----------|
| 언어 | 한국어 | **영어** |
| 타임존 | UTC+9 (Asia/Seoul) | UTC+7 (Asia/Ho_Chi_Minh) |
| 통화 | KRW + USD | USD (+ VND 내부) |
| 공장 | 유성/씨원/CNS | FULIN |
| 출하 | 직접 출하 (K코드) | 3자무역 ON BEHALF OF (V코드) |
| B&S | KRW매입+USD매출 | USD매입+USD매출 (라벨 역전) |
| 테스트 | SGS 필수 (자체랩 없음) | FULIN 자체 시험소 (Tapestry 인증) |
| 인보이스 법인 | 해외=법인, 국내=개인 | 법인 (ON BEHALF OF) |
| 전용 화면 | — | PDT Following, DTP/잉크, Backing, 전사지 |
| 내부 비용 | — | Debit Note (VN→KR) |
| 회계 시스템 | — | MISA (trial) |

---

## 7. 현재 진행 상태

- **1차 완료**: 204개 파일 개별 분석 ✅
- **2차 완료**: S01~S08 + 402건 갭 검증/반영 ✅  
- **3차 완료**: D01~D10 ERP 설계 ✅
  - D01~D08: 도메인→프로세스→역할→스키마(45테이블)→자동화→AI→필드매핑→통합위클리
  - D09: 25개 화면 상세 스펙 (~38 API)
  - D10: 39개 내부 로직/공통 유틸
- **다음**: 구현 착수 (Phase 0 마스터 데이터 마이그레이션)

**상세 진행 현황**: `documents/raw-analysis/_PROGRESS.md` 참조
