# D05: 자동화 로드맵 + CEO 대시보드

> **목적**: CEO 원칙("돈 남는지만")을 최우선으로, 자동화 단계를 정의하고 KPI 대시보드를 설계한다.
> **원칙**: (1) 일을 위한 일 금지 (2) 옵션 최소화 (3) 돈 남는지만 — INT-001 CEO 3원칙.
> **역검증 기준**: D02의 모든 프로세스 단계가 자동화 대상으로 분류되어야 한다. D04의 테이블이 자동화를 지원해야 한다.

---

## 1. CEO 3원칙과 설계 반영

| CEO 원칙 | 의미 | ERP 설계 반영 |
|---------|------|-------------|
| **"일을 위한 일 금지"** | ERP가 추가 업무를 만들면 안 됨 | 기존 엑셀 워크플로우를 그대로 디지털화. 새로운 입력 필드 최소화. 자동 채움 극대화 |
| **"옵션 최소화"** | 선택지를 줄여야 함 | 드롭다운 고정값, 기본값 자동 설정 (공장/포워더/결제조건 등) |
| **"돈 남는지만"** | 수익성 확인이 핵심 | **마진 대시보드 = 최종 산출물**. B&S 자동 생성 → 마진 실시간 집계 |

**과거 ERP 실패 이유** (INT-003 #26): **포맷 강요, 자유도 부족** → 사용자가 기존 방식을 버려야 했음.
→ **전략**: 엑셀에서 하던 것을 그대로 하되, 수작업 부분만 자동화. 사용자에게 새로운 프로세스를 강요하지 않음.

---

## 2. 자동화 Phase 정의

### 전체 로드맵

```
Phase 0 ─── 마스터 데이터 구축 (ERP 기초)
   │
Phase 1 ─── 위클리→B&S→물품대 (CEO "돈 남는지" = 최대 ROI)
   │
Phase 2 ─── PO 파싱 + Description 정규화 (오더팀 최대 병목)
   │
Phase 3 ─── 전체 워크플로우 자동화 (파생문서, 부킹, 알림)
   │
Phase 4 ─── AI/OCR 고도화 (PSD 파싱, SGS PDF OCR, 예측)
```

---

## 3. Phase 0: 마스터 데이터 구축

**목표**: D04의 마스터 테이블에 기존 데이터를 마이그레이션.

### 3.1 마이그레이션 대상

| 테이블 | 시드 데이터 출처 | 행 수(추정) | 우선순위 |
|--------|-------------|----------|---------|
| **items** | VNP-014(1,013행 스펙), MKD-015(FDS) | ~200 아이템 | ★★★ |
| **item_aliases** | VNS-005(4체계), VNS-009(Coach↔MK 12종), PO-001~030 | ~2,000 alias | ★★★ |
| **color_variants** | VNP-014(Coach details 1,164행), VNV-010(MK 1,744행) | ~1,500 컬러 | ★★★ |
| **business_partners** | MKO-002(SP 목록), S08(8개 그룹 상세), VNS-005(54행 SP명) | ~100 BP | ★★★ |
| **shipping_schedules** | VNS-017(25개 포워더, SP별 Cut-off) | ~100 스케줄 | ★★ |
| **price_lists + items** | MKO-001(위클리 Buying/Selling), MKD-015(FDS 18개국) | ~500 가격 | ★★ |
| **ml_inventory** | VNP-016(시즌별 재고), VNP-007(리컬러 971행) | ~500 ML | ★ |

### 3.2 마이그레이션 순서

```
1. items (아이템) ← VNP-014 "GENERAL (NEW)" 시트 1,013행
2. color_variants (컬러) ← VNP-014 "Coach details" 1,164행 + VNV-010 1,744행
3. business_partners (거래선) ← MKO-002 + S08 그룹 구조
4. item_aliases (이름 매핑) ← VNS-005 + VNS-009 + PO 분석 결과
5. price_lists (가격) ← MKO-001 위클리 + MKD-015 FDS
6. shipping_schedules (물류) ← VNS-017
7. solto_entities (법인) ← 3개 법인 수동 입력
```

### 3.3 외부 시스템 연동 계획

| 시스템 | 연동 방식 | Phase |
|--------|---------|-------|
| **Coach ECV/RMS** | API 또는 엑셀 다운로드 자동 파싱 | Phase 1 (RMPO 자동 입력) |
| **시몬느 자체 ERP** | 접속→PO 다운로드 (INT-001) | Phase 2 |
| **MISA (VN 회계)** | 인보이스 데이터 import/export | Phase 3 |
| **Gmail** | PO 이메일 자동 분류 + 파싱 | Phase 2 |
| **Google Calendar** | 납기 D-2~3 알람 자동 등록 | Phase 1 |
| **카카오톡** | 공장 결과 전달 알림 | Phase 3 |

---

## 4. Phase 1: 위클리 → B&S → 물품대 자동화

**CEO "돈 남는지" = B&S가 자동으로 나와야 함.** 현재 가장 시간 소요되는 업무 (INT-003).

### 4.1 자동화 흐름

```
[기존 수작업]
위클리 입력 (5~6시간/일)
  → B&S 수작업 생성 ("가장 시간 소요")
    → 물품대 수작업 전환 (256컬럼!)
      → 입금 수동 추적
        → CEO 보고 수작업

[Phase 1 자동화]
위클리 입력 (SalesOrder 등록)
  → 출하 확정 시 → B&S 자동 생성 (8필드 매핑, SHP-003)
    → 인보이스 발행 시 → 매출채권 자동 등록
      → 입금 시 → 자동 매칭
        → CEO 대시보드 실시간 갱신
```

### 4.2 구체적 자동화 항목

| 자동화 | 트리거 | 입력 | 출력 | D04 테이블 |
|--------|--------|------|------|-----------|
| **B&S 자동 생성** | Shipment.status=SHIPPED | sales_orders 8필드 | buying_selling 행 | buying_selling |
| **매출채권 자동 등록** | Invoice.status=ISSUED | invoices.total_amount + payment_terms | receivables 행 | receivables |
| **DUE DATE 알림** | receivables.due_date - 7일 | | R06/R16 알림 | receivables |
| **미수금 60일 경고** | receivables.due_date + 60 < today | | R16 CEO 대시보드 | receivables |
| **마진 자동 계산** | buying_selling CREATE | selling - buying × exchange_rate | margin_amount, margin_pct | buying_selling |
| **PI 3일 초과 알림** | sales_orders.created_at + 3일, pi_issued=false | | R01/R02 알림 | sales_orders |

### 4.3 B&S 자동 생성 매핑 (SHP-003 확인)

| B&S 필드 | SalesOrder 매핑 원천 |
|---------|-------------------|
| etd | sales_orders.actual_ship_date 또는 confirmed_xmill |
| invoice_number | sales_orders.invoice_number |
| item | items.common_name (→ MK: mk_article_name, Coach: T-코드) |
| qty | shipment_lines.qty_m |
| factory | factory_details.factory_code (W/M/S/FL) |
| buying_price | sales_orders.buying_price |
| selling_price | sales_orders.selling_price |
| sp | business_partners.kr_display_name |

### 4.4 Phase 1 영향 분석

| 역할 | 현재 소요 | 자동화 후 | 절감 |
|------|---------|---------|------|
| R05 출고 (B&S) | ~3시간/일 | ~30분/일 (검증만) | **83%** |
| R06 경리 (물품대) | ~4시간/일 | ~1시간/일 (예외 처리) | **75%** |
| R16 CEO (리포트) | 수작업 보고 대기 | **실시간 대시보드** | ∞ |

---

## 5. Phase 2: PO 파싱 + Description 정규화

**오더팀 최대 병목 해소.** MK PO가 30+ SP × 다른 양식으로 들어옴.

### 5.1 자동화 흐름

```
[기존 수작업]
이메일 PO 수신 (PDF/XLS/JPG)
  → 수동으로 Gmail에서 확인
    → Description을 보고 아이템 판단 (100% 수작업)
      → 위클리에 수동 입력 (32컬럼)
        = 5~6시간/일

[Phase 2 자동화]
이메일 PO 수신
  → Gmail API로 자동 수집
    → LLM 기반 PO 파싱 (PDF/XLS/JPG → 구조화)
      → item_aliases 조회 → 내부 item_id 자동 매핑
        → SalesOrder 자동 생성 (사용자는 검증+확인만)
          = ~1시간/일 (검증만)
```

### 5.2 Description 정규화 엔진

```
[입력] SP PO Description: "MK SIG COATED TWILL SM (OUTLET BACKING)"

[Step 1] 토큰 분해
  → "MK" + "SIG" + "COATED TWILL" + "SM" + "OUTLET" + "BACKING"

[Step 2] item_aliases 조회
  Query: SELECT item_id FROM item_aliases
         WHERE alias_name LIKE '%MK%SIG%SM%'
         OR alias_code = 'S-02-0082'  -- 코드만 있는 경우
  → item_id = 'SOLTO-001'

[Step 3] 컬러 매핑
  → color_variants 조회: color_name_en / coach_cmp / color_name_zh_cn
  → "棕色" → color_name_zh_cn = '棕色' → color_id = 'CLR-BROWN'

[Step 4] 부가 정보 추출
  → "OUTLET" → division = 'OUTLET'
  → "BACKING" → backing 정보 (90% 생략, 10% 특수만)

[출력] SalesOrder: item_id=SOLTO-001, color_id=CLR-BROWN, division=OUTLET
```

### 5.3 난이도별 처리 전략

| 난이도 | 사례 | 처리 방식 |
|--------|------|---------|
| **쉬움** (70%) | "MK SOLTO SAFFIANO PVC 0.6mm - BROWN" | item_aliases 직접 매칭 |
| **중간** (20%) | "MK SIG COATED TWILL SM (OUTLET BACKING)" | 토큰 분해 + 유사도 매칭 |
| **어려움** (8%) | "S-02-0082 + TE00013768" (코드만) | alias_code 역매핑 |
| **불가** (2%) | "SHINY VERSION C" (신규 변형) | **사용자 확인 요청** → 매핑 등록 → 학습 |

### 5.4 Coach RMPO 자동 입력

```
[기존] RMS 엑셀 다운로드 (53컬) → 별도양식 붙여넣기 → 위클리 입력 (34컬)
[자동화] RMS 엑셀 → 자동 파싱 → 53→34컬럼 매핑 → SalesOrder 자동 생성
```

Coach는 T-코드 기반이므로 Description 정규화 불필요. **53→34 컬럼 매핑 규칙**만 정의하면 자동화 가능.

### 5.5 Phase 2 영향 분석

| 역할 | 현재 소요 | 자동화 후 | 절감 |
|------|---------|---------|------|
| R01 MK오더 | 5~6시간/일 | ~1시간/일 (검증) | **80%** |
| R02 Coach오더 | 3~4시간/일 | ~30분/일 (검증) | **85%** |

---

## 6. Phase 3: 전체 워크플로우 자동화

### 6.1 파생 문서 자동 생성

| 파생 문서 | 자동화 방식 | 트리거 | D04 지원 |
|---------|----------|--------|---------|
| **PI** | SalesOrder → PI 템플릿 자동 채움 | 오더 확정 후 자동 (3일 이내) | sales_orders.pi_issued |
| **STPO (발주서)** | SalesOrder → ProductionOrder 자동 생성 | 공장 배정 시 | production_orders |
| **인보이스+PL** | Shipment 확정 → Invoice+PL 자동 생성 | E13 SHIPPED | invoices + invoice_lines |
| **거래명세표** | KR 국내 출하 → G코드 자동 | ship_to_country='KR' | invoices(type='G') |
| **라벨+submission** | SalesOrder → 라벨 템플릿 자동 | 오더 등록 시 | (템플릿 엔진) |
| **Allocation 메일** | 위클리 변동분 추출 → 공장별 이메일 자동 | 매일 퇴근 전 자동 | order_events(당일 변동) |
| **CEO 리포트** | 위클리 집계 → 일일 보고 | 매일 자동 | sales_orders 집계 |
| **Projection** | 위클리 + 바이어 Projection → 비교표 | 수동 트리거 | sales_orders vs 외부 데이터 |

### 6.2 부킹/물류 자동화

| 자동화 | 방식 | D04 지원 |
|--------|------|---------|
| **부킹 자동 생성** | 위클리 출고 확정 → ShippingSchedule 참조 → Booking 자동 | shipments + shipping_schedules |
| **GW/CBM 자동 계산** | items.m_per_roll, kg_per_roll → 수량 기반 자동 | items 물성 필드 |
| **ETA 자동 계산** | ETD + shipping_schedules.transit_days | shipments.eta |
| **Cutoff 알림** | D-1 자동 알림 → 미출하 건 경고 | shipping_schedules.cutoff_day/time |
| **VESSEL 스케줄 참조** | 부킹 시 vessel_schedules 자동 조회 | vessel_schedules |

### 6.3 알림/연동 자동화

| 알림 | 채널 | 수신 역할 |
|------|------|---------|
| 납기 D-3 | Google Calendar + ERP | R01, R02, R07 |
| PI 3일 초과 | ERP 내 알림 | R01, R02 |
| Cutoff D-1 | ERP 내 알림 | R07 |
| NC 발생 | ERP + 이메일 | R01/R02, R09, R11 |
| 잉크 부족 | 카카오톡 + ERP | R13 |
| Backing 재고 부족 | ERP | R11 |
| 미수금 60일 초과 | CEO 대시보드 | R06, R16 |
| Description 미매핑 PO | ERP 경고 | R01 |

---

## 7. Phase 4: AI/OCR 고도화

| 과제 | 기술 | 효과 |
|------|------|------|
| **SGS PDF OCR** | PDF → 테스트 항목별 Pass/Fail 자동 추출 | R09 테스트 수동 입력 제거 |
| **PSD 메타데이터** | 포토샵 파일 → 도수/분판 정보 자동 추출 | R03 개발팀 수작업 제거 |
| **ML 소진 예측** | 시즌별 ML 데이터 → 소진 시점 예측 | 리컬러 의사결정 지원 |
| **수요 예측** | Blanket→MTO 전환율 + 히스토리 → 다음 시즌 예측 | 생산 계획 최적화 |
| **PO 양식 학습** | 새 SP PO 양식 → 자동 파서 생성 | Phase 2 PO 파싱 정확도 향상 |
| **도안 비교** | MKD-017~019 PSD 도안 자동 비교 | R03 개발팀 |

---

## 8. CEO 대시보드 설계

### 8.1 메인 대시보드 (R16)

```
┌──────────────────────────────────────────────────────────────┐
│  💰 솔토 경영 현황                              2026년 4월     │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌─── 매출/마진 ──────────────────────────────────────────┐  │
│  │  총 매출: $1,234,567    총 매입: $742,345              │  │
│  │  마진: $492,222 (39.9%)  전월 대비: +5.2% ▲            │  │
│  │                                                        │  │
│  │  [Coach] $812K (41%) ▲  [MK] $385K (38%) ▼  [KS] $37K│  │
│  └────────────────────────────────────────────────────────┘  │
│                                                              │
│  ┌─── 미수금 ──────────────┐  ┌─── 출하 현황 ────────────┐  │
│  │  총 미수금: $456,789     │  │  금월 출하: 89건          │  │
│  │  30일 이내: $234K (정상)  │  │  진행 중: 23건            │  │
│  │  31~60일: $156K (주의)   │  │  지연: 3건 🔴             │  │
│  │  60일 초과: $67K 🔴      │  │  납기 준수율: 96.6%       │  │
│  └─────────────────────────┘  └──────────────────────────┘  │
│                                                              │
│  ┌─── ML 현황 ─────────────┐  ┌─── NC 현황 ──────────────┐  │
│  │  총 ML 재고: 12,345m     │  │  미해결 NC: 5건           │  │
│  │  추정 금액: ₩23.4M       │  │  이번 달 NC율: 2.3%       │  │
│  │  리컬러 대기: 3건         │  │  CPS 미처리: 2건 🔴       │  │
│  │  ML 소진율: 78%          │  │  전월 대비: -0.5% ▼       │  │
│  └─────────────────────────┘  └──────────────────────────┘  │
│                                                              │
│  ┌─── 결재 대기 ───────────────────────────────────────────┐  │
│  │  B&S 승인: 2건 | STPO 승인: 1건 (대형) | 가격 변경: 0건  │  │
│  └────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────┘
```

### 8.2 KPI 정의

| KPI | 산식 | 출처 테이블 | 목표 |
|-----|------|-----------|------|
| **마진율** | (selling - buying×환율) / selling × 100 | buying_selling | >35% |
| **납기 준수율** | 정시 출하 건 / 전체 출하 건 × 100 | shipments (actual ≤ confirmed) | >95% |
| **NC 비율** | NC 건수 / 출하 건수 × 100 | non_conformances / shipments | <3% |
| **ML 소진율** | consumed ML / total ML × 100 | ml_inventory | >80% |
| **미수금 회전일** | 평균 (payment_date - invoice_date) | payments + invoices | <70일 |
| **PI 발행 준수율** | 3일 이내 PI / 전체 오더 × 100 | sales_orders (pi_issued_date - created_at ≤ 3) | >95% |
| **B&S→물품대 자동화율** | 자동 생성 B&S / 전체 B&S × 100 | buying_selling (auto vs manual) | >90% |
| **PO 자동 매핑률** | 자동 매핑 PO / 전체 PO × 100 | (Phase 2 이후) | >95% |

### 8.3 드릴다운 구조

```
마진율 39.9%
  ├→ 브랜드별: Coach 41% / MK 38% / KS 42%
  │     ├→ SP별: DLUXE 43% / SUPERL 37% / JS 35%
  │     │     └→ 건별: SO-2026-001234 마진 $45.20
  │     └→ 아이템별: Softer PVC 42% / Nappa PU 35%
  └→ 월별 추이: 1월 37% → 2월 38% → 3월 40% → 4월 39.9%
```

---

## 9. 역검증

### 9.1 D02 전 이벤트 → Phase 배정

| D02 이벤트 | Phase | 자동화 방식 |
|-----------|-------|----------|
| E01 PO 수신 | **Phase 2** | Gmail API + LLM PO 파싱 |
| E02 Description 매핑 | **Phase 2** | item_aliases 자동 조회 |
| E03 위클리 입력 | **Phase 2** | PO→SalesOrder 자동 생성 |
| E04 PI 발행 | **Phase 3** | SalesOrder→PI 자동 |
| E05 공장 배정 | **Phase 3** | 규칙 기반 자동 배정 |
| E06 STPO 발행 | **Phase 3** | SalesOrder→ProductionOrder 자동 |
| E07 전사지 발주 | **Phase 3** | 4~5주 역산 자동 알림 |
| E08~E09 생산 | (공장 측) | 공장 연동 시 자동 상태 업데이트 |
| E10 QC | **Phase 4** | SGS PDF OCR |
| E10a~d NC | **Phase 3** | NC 등록→CPS 워크플로우 자동 |
| E11 부킹 | **Phase 3** | ShippingSchedule 기반 자동 부킹 |
| E12 패킹 | (FULIN) | FULIN 연동 시 자동 |
| E13 출하 | **Phase 3** | 출하 확정 트리거 |
| E14 인보이스 | **Phase 1/3** | Shipment→Invoice 자동 |
| **E15 B&S** | **Phase 1** ★ | 8필드 매핑 자동 |
| **E16 매출채권** | **Phase 1** ★ | Invoice→Receivable 자동 |
| **E17 입금** | **Phase 1** ★ | 은행 연동 시 자동 매칭 |
| E18 오더 마감 | **Phase 3** | 전 조건 충족 시 자동 |
| E19~E23 ML | **Phase 3** | ML 규칙 자동 계산 |

**전 이벤트 Phase 배정 완료.** Phase 1 = CEO 직결 항목 3개(B&S, 매출채권, 입금).

### 9.2 D04 테이블 → 자동화 지원 확인

| Phase | 핵심 D04 테이블 | 자동화 가능 여부 |
|-------|-------------|-------------|
| Phase 0 | items, item_aliases, business_partners, color_variants | ✅ 마이그레이션 대상 |
| Phase 1 | buying_selling, receivables, payments | ✅ 8필드 매핑 명확 (SHP-003) |
| Phase 2 | item_aliases (alias_code 역매핑), sales_orders | ✅ alias 조회 구조 |
| Phase 3 | shipments, invoices, production_orders, order_events | ✅ 상태 전환 + 트리거 |
| Phase 4 | test_results (OCR→행 자동 생성) | ✅ 개별 항목 컬럼 존재 |

### 9.3 D03 역할별 자동화 혜택

| 역할 | Phase 1 혜택 | Phase 2 혜택 | Phase 3 혜택 |
|------|------------|------------|------------|
| R01 MK오더 | PI 알림 | **PO 자동 파싱 (80% 절감)** | 파생문서 자동 |
| R02 Coach오더 | PI 알림 | **RMPO 자동 매핑 (85% 절감)** | 파생문서 자동 |
| R05 출고 | **B&S 자동 (83% 절감)** | | 인보이스 자동 |
| R06 경리 | **물품대 자동 (75% 절감)** | | 결제 추적 자동 |
| R07 VN Sales | | | **부킹+인보이스 자동** |
| R10 VN MK | | | ML 자동 계산 |
| R11 VN 품질 | | | NC 워크플로우 자동 |
| **R16 CEO** | **실시간 마진 대시보드** | | 전사 실시간 현황 |

---

## 10. 구현 추정 일정

| Phase | 기간(추정) | 핵심 산출물 | 전제조건 |
|-------|---------|----------|---------|
| **Phase 0** | 4~6주 | 마스터 데이터 DB + 마이그레이션 | 기존 엑셀 데이터 정제 |
| **Phase 1** | 6~8주 | B&S 자동 + 물품대 자동 + CEO 대시보드 | Phase 0 완료 |
| **Phase 2** | 8~12주 | PO 파싱 엔진 + Description 정규화 + 위클리 자동 | Phase 0 완료, LLM API |
| **Phase 3** | 12~16주 | 전 파생문서 + 부킹 + 알림 + 연동 | Phase 1+2 완료 |
| **Phase 4** | 지속 | OCR + AI 예측 + 고도화 | Phase 3 안정화 후 |

**총 추정**: Phase 0~3 = **약 30~42주** (7~10개월)

---

## 11. 이 문서의 출처

| 영역 | 근거 |
|------|------|
| CEO 3원칙 | INT-001 #5 ("일을 위한 일 금지", "옵션 최소화", "돈 남는지만") |
| ERP 실패 이유 | INT-003 #26 ("포맷 강요, 자유도 부족") |
| 자동화 우선순위 | S02 §7 (Priority 0~6), INT-003/004 (소요시간) |
| B&S 매핑 | SHP-003 (8필드 매핑 확인), S05 §1.3 |
| PO 파싱 | RPT-001, S02 §3 (30+ SP 양식), PO-001~030 (실 양식 분석) |
| 마이그레이션 | VNP-014(1,013행), VNV-010(1,744행), VNS-005(4체계), VNS-017(25포워더) |
| 외부 시스템 | S07 §5 (ECV/RMS/MISA/Gmail/Calendar/카카오톡) |
| KPI | S05 §1.4(마진), S04 §4(납기), S06 §3(NC), S01 §5(ML) |
| 대시보드 | INT-001(CEO원칙), S05(B&S 결재), D03 §4(화면시나리오) |
