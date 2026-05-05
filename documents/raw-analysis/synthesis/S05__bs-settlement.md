# S05: B&S / 정산 / 경리

> **목적**: Buying & Selling, 물품대(매출채권/매입채무), 경리 프로세스를 통합 정리한다.

---

## 1. B&S (Buying & Selling) 보고서

### 1.1 한국 B&S (SHP-002, ACC-001)

```
BUYING AND SELLING REPORT
                            담당  차장  사장
DATE | INV NO. | ETD | ITEM | THICK. | Q'TY | FAC.(₩) | U/PRICE | AMOUNT | BUYER($) | U/PRICE | AMOUNT
```

- **Buying(매입) = 원화(₩)**: 공장(유성/씨원/선우) → 솔토
- **Selling(매출) = USD($)**: 솔토 → SP
- **마진 = USD 매출 - KRW 매입 (환율 적용)**
- **결재**: 담당 → 차장 → 사장(CEO)

### 1.2 베트남 B&S (SHP-009, ACC-002, VNF-002)

동일 양식이지만 **컬럼 라벨이 역전!**:
- 한국: FAC(매입) + BUYER(매출)
- 베트남: **BUYER(매입=FULIN)** + **FAC(매출=SP)**
- 실제 데이터 흐름은 동일 (공장에서 사서 SP에 팔기)

**T-코드 사용**: 베트남 B&S는 아이템을 T-코드로 표기 (한국은 MK Article Name)
**Plan month 표기**: 소계 행에 "2025 APR PLAN" 등 기재

### 1.3 B&S 원천 = 위클리

**SHP-003 (A1 구현 설명)에서 확인된 매핑**:
| B&S 필드 | 위클리 컬럼 |
|---------|-----------|
| 출고 날짜 | SUPPLIER ACTUAL ETD |
| 인보이스 번호 | IVOICE# |
| 아이템 | MK ARTICLE NAME |
| 출고 수량 | Q'ty |
| 공장 | 시트 구분 (W=유성, M=씨원, S=씨앤에스) |
| 공장 단가 | (Buying) Unit Price |
| SP | FACTORY NAME |

→ **8개 필드 매핑으로 B&S 자동 생성 가능**

### 1.4 마진 정의 (INT-007 #64)

**Selling - Buying 차액 = 마진** (명시적 정의)
- 한국: USD 매출(Selling) - KRW 매입(Buying) × 환율
- 베트남: USD 매출 - USD 매입 (환율 변동 없음)
- 샘플: Solto Price vs Fulin Price 차이 = 샘플 마진 (VNV-007)

### 1.5 B&S 분류 관리 (INT-005 #47, VNF-002)

- 경리팀: **B&S SP 정리 시트 / FULIN 정리 시트 별도 분류** (INT-005 #47)
- VN: **브랜드별 B&S 별도 시트** (Coach/MK/KS, VNF-002)
→ ERP에서: `brand` + `entity_type(SP/FULIN)` 필터로 통합 관리

### 1.4 부가 항목 (SHP-002, SHP-006)

| 항목 | 내용 | 위치 |
|------|------|------|
| 택배비 | 샘플 배송 비용 | Selling에 포함 |
| 수출용 파렛 | 팔레트 비용 | Buying에 포함 |
| 부가세 (SEA/AIR) | 부가가치세 | Buying에 포함 |
| 통관비 | | Buying에 포함 |
| COURIER FEE | SP에 청구 | Selling에 포함 |

> **부가 비용은 별도 시트가 아니라 같은 INV NO. 그룹의 행으로 들어간다**:
> 정상 거래 라인 다음에 "택배비/수출용 파렛/부가세(SEA)/부가세(AIR)/통관비" 행이 차례로 들어가고, INV NO. 그룹 마지막에 굵은 글씨/회색 배경의 **소계 행**이 자동 표시된다 (수량/매출 비어 있고 매입 금액만 합산). ERP는 `bs_lines.line_type` ENUM('TRADE','COST','DOMESTIC')으로 구분하고, 화면에서는 INV NO. groupBy + 소계 footer로 렌더링한다.

### 1.5 B&S 시각 룰 (SHP-002 PDF 풀스캔)

| 색 | 위치 | 의미 | DB |
|----|------|------|-----|
| 🟡 노란 셀 | FAC. 컬럼 일부 | 특정 공장 강조 ("육성", "씨엔에프") | `bs_lines.highlight_color = 'YELLOW'` |
| 🔴 빨간 행 | 행 전체 | 특수 처리 — "선우에서 보관 예정", "선우 보관문에서 출고" 같이 일반 흐름과 다른 출하 | `highlight_color = 'RED'` + `special_flag = 'WAREHOUSE_SPLIT'` + `special_note` |

### 1.6 G-code 거래명세표 — KRW only 분기

INV NO.가 "G-..."로 시작하는 행은 국내 시몬느/풍국 납품(거래명세표)이다. 매입/매출 모두 KRW로 기록되며 USD 컬럼은 비어 있다 — `bs_lines.line_type = 'DOMESTIC'`.

### 1.7 결재란 위치 (SHP-002 PDF)

B&S 양식 우측 상단에 **3칸 박스**(담당 / 차장 / 사장)가 있다. STPO 4단계 결재(담당/대리/과장/팀장)와 다른 보고용 3단 결재. PDF 출력에서도 우측 상단에 같은 박스를 재현한다.

---

## 2. 물품대 (ACC-003)

### 2.1 구조 (6시트)

| 시트 | 내용 | 성격 |
|------|------|------|
| 결제내역(입금) | SP별 매출채권 | **256컬럼!** (날짜별 입금 추적) |
| 결제내역(출금-유성) | 유성 매입채무 | 665행 |
| 결제내역(출금-씨원) | 씨원 매입채무 | 429행 |
| 결제내역(출금-선우) | 선우 매입채무 | 285행 |
| 결제내역(FULIN매출) | FULIN 전사지 매출 | 207행 |
| 결제내역(FULIN매입) | FULIN PVC 매입 | 1,490행 |

### 2.2 입금 추적 (256컬럼!)

```
거래처 | INV DATE | ETD | INV NO | DESC | Q'TY | AMOUNT | [입금일1] | [입금일2] | ...
COACH INC | 2026-01-20 | | STDN-2601-01 | SAMPLE | 10 | 241.8 | | |
```

→ **엑셀 256컬럼 한계** — 날짜별 입금을 컬럼으로 확장
→ **DB 전환 시**: `payments` 테이블 (invoice_id, payment_date, amount)

### 2.3 B&S → 물품대 연결 = 경리팀 최대 업무

> "가장 시간이 오래 걸리는 업무" (INT-003)

```
출고팀: B&S 작성 (위클리 기반)
  → 경리팀: B&S → 물품대 전환 (수작업!)
    → 입금 추적 + 출금 추적
```

→ **ERP 최대 효과**: B&S 등록 → 물품대 자동 생성 → 입금/출금 자동 추적
→ **DUE DATE 미수금 자동 집계** 요구 (INT-003 #27)
→ **세무사 3개월 주기 제출**: 인보이스 + CONTRACT FILE (INT-003 #25)

---

## 3. FULIN 양방향 거래

```
솔토 → FULIN: 전사지(PP Film) 매출 (SHP-017~019, ACC-003 FULIN매출)
FULIN → 솔토: PVC 원단 매입 (ACC-003 FULIN매입, 1,490행!)
```

→ FULIN과는 **매출과 매입이 동시에 발생** — 상계(netting) 가능성

---

## 4. 결제 조건 종합

| SP 유형 | 결제 조건 | 출처 |
|---------|---------|------|
| MK SP (대부분) | T/T 60일 | INT-008 |
| Coach, KS SP | T/T 90일 | COD-008 |
| CNDEGRE | T/T **30일** | PO-015 |
| FULIN | T/T **30일** | SHP-017 |
| HUA QIANG | **선불 (TT BEFORE)** | PO-025 |
| PROPERWELL | **선불** | MKD-004 |

---

## 5. Debit Note (VN → KR 내부 비용 청구)

| 문서 | 내용 | 출처 |
|------|------|------|
| DTP SAMPLE DEBIT NOTE | DTP 샘플 비용 VN→KR | VND-004 |
| DESIGN DEBIT NOTE | 디자인 작업비 VN→KR | VND-005 |
| DTP BULK PAYMENT | DTP 벌크 결제 VN→KR | VND-007 |

| **리컬러 비용** | ML 재고 재염색 비용 | VNP-007 |

→ **Intercompany 내부 거래** — 솔토 KR ↔ SKS(VN DTP)
→ 리컬러 비용도 VN↔KR 내부 비용 발생 (VNP-007)

---

## 6. 이 문서에서 연결된 1차 원천

| 주제 | 핵심 1차 문서 |
|------|-----------|
| 한국 B&S | SHP-002, ACC-001, SHP-003(매핑), SHP-006(샘플) |
| 베트남 B&S | SHP-009, ACC-002, VNF-002 |
| 물품대 | ACC-003 (256컬럼), ACC-005/006(정리법 이미지) |
| FULIN 양방향 | ACC-003 FULIN매출/매입, SHP-017~019 |
| 결제 조건 | PO-015/025, MKD-004, INT-008, COD-008 |
| Debit Note | VND-004/005/007 |

---

## 🆕 2026-04-22 INT-010 추가 반영

### 단가 이질성이 B&S에 미치는 영향

같은 PO 내에서도 단가가 여러 개일 수 있다 (ML vs 신규 생산 차이).

**B&S 기록 시 원칙**:
- 같은 PO·인보이스여도 **price_source별로 B&S 라인을 분리**
- 예: ST-26-K126 1,500m → B&S에 2라인
  - 라인 1: ML 300m × $5.80 = $1,740
  - 라인 2: NEW 1,200m × $7.25 = $8,700

### 써차지 (Surcharge) 처리

Coach 긴급 생산 시 써차지를 지급하여 우선순위 생산을 보장.
- 기존 `surcharge` 필드가 Coach 위클리에 존재 (COO-001)
- B&S 기록 시 써차지는 **선택적 부가 항목**으로 기록
- 마진 계산 시 써차지 공제 여부는 정책에 따라 결정 (TBD)

**출처**: INT-010 §4, §5

---

## 🆕 2026-04-28 D04c 반영 — B&S 자동화 플래그

> SHP-003 8필드 매핑은 D07에 있으나, **트리거 조건**이 명확하지 않았다. `sales_orders.bs_processed BOOLEAN` 플래그로 멱등성 확보(중복 생성 방지).

### 트리거 흐름
```
[출고팀] 출하 완료 → 인보이스 발행 → "B&S 생성" 클릭
    ↓
sales_orders.bs_processed 체크
  - false → buying_selling INSERT + bs_processed = true
  - true  → 차단 ("이미 생성됨")
    ↓
[CEO] B&S 결재 (D09 Screen 08)
    ↓
승인 시 receivables (물품대) auto-INSERT
```

### 누락 보완 (D04c)
- `sales_orders.payment_terms` (FOB/CNF 라인 단위) — bp 기본 + override
- `sales_orders.base_price` (Coach 5단의 base) — final_cnf 분해 추적
- `solto_entities.bank_*` + `director_*` — 인보이스/PI 자동 채움 (INT-008)
- `invoice_lines.location` (Korea/Vietnam) + `group_key` — PI PDF 그룹화

---

## 🆕 2026-04-29 결재 시스템 통합 (D11)

> **상세**: D11__approval-system.md

B&S 결재 (SHP-002 §5 "담당→차장→사장")는 풀 결재 워크플로우로 처리. CEO 결재 완료 시 effect_handler가:
- buying_selling.approval_status = APPROVED
- receivables 자동 INSERT (B&S → 물품대 자동화)
- sales_orders.bs_processed = true (멱등성)

Commercial Invoice 결재 완료 시:
- invoices.status = ISSUED
- buying_selling 자동 INSERT (SHP-003 8필드 매핑)
- sales_orders.actual_ship_date 갱신
- SP에 Invoice + PL 세트 이메일 발송
