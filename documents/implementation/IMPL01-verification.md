# IMPL01 역검증 보고서 — 1·2·3차 + 원본 raw 파일 대조

> **검증 일시**: 2026-04-28
> **범위**: Phase 1~5 (단가/PO/PO파싱/위클리/PI)
> **방법**: D09 → S02·S05·S06 → INT/MKO/COO/RPT → raw .xlsx/.xls/.png 직접 확인
> **결론**: **8개 누락 발견** — 마이그레이션 1건 + 화면 보강 6건 + PDF 템플릿 1건

---

## 1. 위클리 (`/weekly`) — D09 Screen 03

### 검증 소스
- 3차: D09 §3, D08 §2.2 38필드 매핑표
- 1차: `MKO__weekly.md`, `COO__weekly-main.md`
- **원본 raw**:
  - `documents/raw/mk 오더/MK 오더팀 - 위클리.xlsx` — 4 시트 (VIETNAM/T26 W/T26 M/T26 S, 31~33 cols)
  - `documents/raw/코치 오더/오더 정리관련/Weekly Production Schedule import template(SOLTO)-Solto 2024~ 메인 데이터 정리파일.xlsx` — SAMPLE 시트 34 cols, 2020년~ 시트 32 cols
  - `documents/raw/인터뷰/AI-SAMPLE용 (MK Weekly 양식).xlsx` — 67 시트 (시즌×제품타입×국가 조합 + 특수 시트 7개: 보상건/AIR P.P/콜아웃&출고지연/3자 가공/입고지 정보 등)

### MK 위클리 컬럼 (T26 M, 33컬) vs 현재 구현

| MK 위클리 컬럼 | 현재 sales_orders | 위클리 화면 | 상태 |
|---|---|---|---|
| TYPE (HB/SB/SLG/CUTUP) | order_type | ✅ | OK |
| FACTORY NAME | factory_id | ✅ | OK |
| PO# | po_number | ✅ | OK |
| MK ARTICLE NAME | item_id → items.common_name | ✅ | OK |
| MATERIAL COLOR | color_id → color_variants | ✅ | OK |
| Q'ty | order_qty_m | ✅ | OK |
| Actual ship Q'ty | shipped_qty_m | ✅ | OK |
| Open Q'ty | open_qty_m | ✅ | OK |
| UNIT OF MEASURE | unit | ✅ | OK |
| PO ISSUED DATE | order_date | ✅ | OK |
| 업체 납기 | sp_request_date | ✅ | OK |
| 공장 납기 | confirmed_xmill | ✅ | OK |
| SUPPLIER ACTUAL ETD | actual_ship_date | ✅ | OK |
| IVOICE# | invoice_number | ✅ | OK |
| **PI 발송여부** | pi_issued | ✅ | OK |
| **MATERIAL PAYMENT TERMS** | ❌ | ❌ | **누락 1** |
| (Selling) Unit Price | selling_price | ✅ | OK |
| **(Selling) Total amount** | (계산) | ❌ | **누락 2** (계산 컬럼) |
| (Buying) Unit Price | buying_price | ✅ | OK |
| **(Buying) Total amount** | (계산) | ❌ | **누락 3** (계산 컬럼) |
| SHIP TO DESTINATION | ship_to_destination | ✅ | OK |
| SHIP TO METHOD | ship_mode | ✅ | OK |
| COMMENTS | comments | ✅ | OK |
| DIVISION | division | ✅ | OK |
| ETD | (별도 컬럼, 사실상 actual_ship_date 중복) | — | 무시 OK |
| **바잉엔 셀링 여부** | ❌ | ❌ | **누락 4** (B&S 처리 완료 플래그) |
| DEVELOPMENT STATUS | development_status | ✅ | OK |
| PHYSICAL TEST RESULT | physical_test | ✅ | OK |
| **PHYSICAL TEST SAMPLE SUBMIT DATE** | test_results JOIN 가능 | ❌ 화면 미표시 | **누락 5** |
| **PHYSICAL TEST COMPLETED DATE** | test_results JOIN 가능 | ❌ 화면 미표시 | **누락 6** |
| **CHEMICAL TEST SAMPLE SUBMIT DATE** | test_results JOIN 가능 | ❌ 화면 미표시 | **누락 7** |
| CHEMICAL TEST RESULT | chemical_test | ✅ | OK |
| **CHEMICAL TEST COMPLETED DATE** | test_results JOIN 가능 | ❌ 화면 미표시 | **누락 8** |

### Coach 위클리 (SAMPLE, 34컬) 추가 필드

| Coach 컬럼 | 현재 sales_orders | 상태 |
|---|---|---|
| ML | ml_flag | ✅ |
| LT (Lead Time) | lead_time_weeks | ✅ |
| **CM#** (Coach Material Code) | items.coach_p_code | ✅ JOIN 가능 |
| Description (Material Name) | items.common_name | ✅ |
| **Factory Price (US$)** | factory_price | ✅ |
| **Base Price (US$)** | ❌ | **누락 9** |
| Tooling cost (US$) | tooling_cost | ✅ |
| Surcharge (US$) | surcharge | ✅ |
| Final Price (US$) | selling_price | ✅ (semantic 매핑) |
| Total Order Value (US$) | (계산) | 누락 2와 같음 |
| Plan month | plan_month | ✅ |
| Month plan details | ❌ 자유 텍스트 | (옵션) |
| Intro & Blanket Details | intro_blanket | ✅ |
| Item Code (PUNGKOOK / SITOY / DERUI) | item_code | ✅ (단일 필드) |
| Order Priority | order_priority | ✅ |
| SP Request | sp_request_date | ✅ |
| Remarks (Order Revision) | comments | ✅ |
| TC# | tc_number | ✅ |
| STPO | stpo_number | ✅ |
| PI | pi_issued | ✅ |

### 위클리 검증 결과 요약

**스키마 누락 3건**:
1. `payment_terms` — 라인 단위 결제 조건 (현재 BP단위만 가능)
2. `bs_processed` — 바잉엔 셀링 여부 (B&S 처리 완료 플래그)
3. `base_price` — Coach Final Price 계산용 base

**화면 표시 누락 5건** (DB는 있음 또는 JOIN 가능):
4. (Selling) Total amount — 계산 컬럼 (qty × price)
5. (Buying) Total amount — 동일
6~9. test 4개 날짜 — test_results JOIN 후 표시

---

## 2. PI 발행 (`/pi/create`, `/pi/[id]`) — D09 Screen 04

### 검증 소스
- 3차: D09 §4
- 1차: `INT__pi-format.md`
- **원본 raw**: `documents/raw/mk 오더/MK 오더팀 - PI.xls`

### PI 9개 조건항목 (raw 양식 row 16~25)

| # | 조건 | 예시 (원본) | PDF 템플릿 | 상태 |
|---|---|---|---|---|
| 1 | Price terms | FOB | `terms.shipment_term` | ✅ |
| 2 | Time of Shipment | (변동) | ❌ | **누락** |
| 3 | Terms of Payment | T/T AFTER SHIPMENT within 60 days | `terms.payment_terms` | ✅ |
| 4 | Terms of validity | Good until THE END OF 2025 | `terms.validity` | ✅ |
| 5 | Inspection | (변동) | ❌ | **누락** |
| 6 | Packing | Standard export packing (Loose packing) | ❌ | **누락** |
| 7 | Manufacturer | (변동) | ❌ | **누락** |
| 8 | Other | (변동) | ❌ | **누락** |
| 9 | Additional Conditions | Shipment tolerance ±3% | ❌ | **누락** |

### 라인 그룹화

원본 PI 양식:
```
Korea
  MK SIG MD
    BALLET    113   8.6   971.8    X-Mill
    BLACK     132   8.6   1135.2   X-Mill
    BROWN     133   8.6   1143.8   X-Mill
  MK SIG SM
    BROWN     47    8.4   394.8    X-Mill
    VANILLA   47    8.4   394.8    X-Mill
Vietnam
  MK SOLTO SAFFIANO PVC 1.0mm
    BLACK     10    4.65  46.5     X-Mill
    LUGGAGE   15    4.65  69.75    X-Mill

TOTAL : 4156.65 / 497
```

**누락**:
- **Location 그룹화** (Korea / Vietnam 헤더로 라인 묶음)
- **Description 그룹화** (같은 아이템 → description 1번 + 컬러 sub-row N개)
- **TOTAL 행** — qty 합계 + 금액 합계 (현재는 amount만)

### Bank Info + Signature

원본 양식 row 50~55:
```
BANK NAME: INDUSTRIAL BANK OF KOREA
            (GAYANG-DONG BRANCH)              Michael Chang
ADD: 684-1, DUNGCHON-DONG, GANGSEO-GU,        Managing Director
     SEOUL, KOREA
A/C NO: 311-062859-56-00015
```

현재 `entity.bank_info` 단일 텍스트. **세분화 필요** (BANK NAME, BRANCH, ADDRESS, A/C NO 분리) + **Managing Director 이름/직책** (현재 누락).

### PI 검증 결과 요약

**PDF 템플릿 누락**:
- 9개 조건 중 **5개 누락** (Time of Shipment / Inspection / Packing / Manufacturer / Other / Additional Conditions)
- **라인 그룹화 미구현** (Location → Description → Color)
- **Total qty 행** 미구현
- **Bank info 세분화** + Managing Director signature

---

## 3. PO 관리 / 파싱 (`/po`, `/po/parse/[id]`) — D09 Screen 01·02

### 검증 소스
- 3차: D09 §1·§2, D06 §3
- 1차: `INT__ai-needs.md` MK오더팀 #1, RPT-001
- 원본 raw: PO 파일 30+종 (`documents/raw/mk 오더/`, `documents/raw/코치 오더/RMPO-Confirm PO...xlsx` 등)

### 결과: 핵심 누락 없음

- ✅ Gmail 동기화 (per-user OAuth)
- ✅ 수동 업로드 (50MB, MIME 검증)
- ✅ Status 6단계 (PENDING/PARSING/PARSED/CONFIRMED/FAILED/CANCELLED)
- ✅ 처리 로그 (단계별 영속 + Realtime)
- ✅ Stuck reaper (PENDING > 5분 자동 FAILED)
- ✅ 정규화 (alias exact + token jaccard, embedding은 후속)
- ✅ 컨피던스 임계값 (≥0.85 / 0.70~0.84 / <0.70)
- ✅ 라인별 user 수정 + alias 학습
- ✅ 중복 PO 검증 + 409 다이얼로그

**미구현 (후속 Phase)**:
- pgvector 임베딩 — Phase 6
- token_dictionary 시드 데이터 (RPT-001 분석 결과 적재)

---

## 4. 단가 관리 (`/master/prices`) — D09 §M1.4

### 결과: D09 §3435 강화 사항 모두 구현 ✅
다차원 (item × bp × destination × incoterm × source × min_qty), 인라인 편집, 변경 이력, 신규 등록 모달, ACTIVE/EXPIRED 자동 판정 모두 구현.

---

## 5. INT-005 33개 요구사항 역검증 (Phase 1-5 관련)

| # | 팀 | 요구 | 상태 |
|---|---|---|---|
| 1 | MK오더 | PI 자동화 (특정 업체 선택) | ✅ |
| 2 | MK오더 | PENDING 차트 연동 | ✅ |
| 3 | MK오더 | STANDARD 차트 연동 | 부분 (warning_pending 통합) |
| 4 | MK오더 | Gmail 자동 분류 | ✅ (per-user) |
| 5 | MK개발 | PO 분석 자동화 | ✅ |
| 6 | MK개발 | Comment 자동 정리 | 후속 |
| 7 | MK개발 | 라벨 자동 생성 | 후속 |
| 8 | MK개발 | 통합 조회 | ✅ (위클리 + 변경 이력) |
| 9 | 코치오더 | Daily Report | 후속 |
| 10 | 코치오더 | Weekly Mail 자동 | 후속 |

---

## 6. 결론 — 보강 항목 (우선순위 순)

### 우선 (이번 라운드 처리)
1. **마이그레이션** — `sales_orders`에 `payment_terms`, `bs_processed`, `base_price` 추가
2. **위클리 화면** — Total amount 2개(계산 셀), payment_terms 컬럼, bs_processed 체크박스 추가
3. **PI PDF 템플릿** — 9개 조건 모두 + Location/Description 그룹화 + TOTAL 행 + Bank info 세분화

### 후속 (Phase 6+)
4. test_results JOIN — 위클리에 4개 날짜 컬럼 (PHYSICAL/CHEMICAL × SUBMIT/COMPLETED)
5. token_dictionary 시드 (RPT-001 데이터)
6. pgvector 임베딩
7. 출고팀 11개 항목 (B&S 자동, 전사지 정리 등)
8. 보상건 / AIR P.P / 콜아웃 등 특수 위클리 뷰 (필터 또는 별도 페이지)

---

# ★ 라운드 2 — 1차 raw 폴더 전수 점검 (2026-04-28 추가)

> 최초 검증은 `위클리.xlsx`/`PI.xls`/AI sample 위클리만 봤음. 사용자 지적대로 **MK 개발팀, 코치 개발팀, 출고팀, 경리, vietnam files 폴더 전체를 빠뜨림.** 이번에 전수 점검.

## A. 누락된 핵심 영역 (Phase 1-5 직접 영향)

### A.1 MK STD list (스탠다드 차트) — 15 시트, 9,000+ rows

원본: `documents/raw/MK 개발팀/1. PO 분석 자동화/스탠다드 차트/MK STD list (메인).xls`

| 시트 | 행수 | 핵심 데이터 |
|---|---|---|
| Sheet1 | 80 | Carry-over 만료 컬러 + 코멘트 ("HOLIDAY'17 carry-over color, too old please submit") |
| **STD, Extra set up newly** | 291 | BOX No, STD No, DATE, SEASON, Description/quality, Color, Submit/Approval date, Approval from, Extra cuttings, Quantity |
| **STD 발송기록** | 172 | 발송일, 공장, 발송수단(버스/경동/택배), 아이템, 컬러, 내용, 반환일, 담당자 |
| 1st Bulk | 9 | 1st 벌크 제출 추적 (Status, Approved by, MK Comment, Solto Comment) |
| **MK SIG STD list** | 2,693 | **메인 컨펌 컬러 DB** (DATE, SEASON, ITEM NAME, COLOR, Submit/Approval, Trial#, Approval scan/swatch, MILL, 스탠다드 공장전달, Extra cutting&STD 재고현황, 추가컨펌 코멘트) |
| **STD** | 3,318 | 동일 구조 (Description 기반) |
| comments | 1,649 | 트라이얼 결과 코멘트 |
| MK Quality approval | 8 | 품질 이슈 별도 추적 (Saffiano 1.0mm 50g nonwoven 등 스펙 문제) |
| PRINT STD item list / MEN'S STD item list | 198/81 | 프린트/남성 전용 |
| file list / file list Men's / file list Biagio | - | 파일 인벤토리 |

**현재 구현 vs 실제 요구**:
- 현재: `sales_orders.development_status` 단일 필드 (PENDING/STD/CONFIRMED) 뿐
- 실제: (item, color) → STD list에서 Approval date 조회 → 만료 여부, Trial 진행 단계, 추가 코멘트 모두 확인 필요
- **PI 발행 시 PENDING/STD 경고**도 단순 status가 아니라 STD list 컬러 컨펌 만료 데이터에서 가져와야 함

### A.2 Development Chart (개발차트) — 시즌별

원본: `documents/raw/MK 개발팀/2. MK Comment 자동 정리/개발차트/SP27 MK development chart(2026).xlsx` (4 시트 + 별도 FA'26 파일)

**컬럼 (15개)**:
DATE / Season / PRINT (90도 회전 표기) / Requester / FDS / MKT / **PROJECTION** (Carry-over 표기) / ITEM NAME / QUALITY (PEBBLE & OUTLET, SEMI LUX) / COLOR NAME / 작업공장 (VN/2/27✔) / COLOR STD (PANTONE) / **ETD** (1ST/2ND/3RD 트라이얼 일자) / **COMMENTS** (다중 트라이얼 결과) / 내부코멘트

**상태 카운터**:
- DROP or HOLD / PENDING TRIAL / SENT OUT / APPROVED
- OUTLET DEV / MAINLINE DEV / Dev AW / COLOR DEV / DROP / TOTAL

**다중 트라이얼 흐름** (실제 데이터 예):
```
2026/2/6 : 1st DTP reference for proto review (No finishing, not for color approval) sent to NYO
2026/2/19 : Lotus - too pale, needs improved saturation / Dots - a little too blue
2026/2/26 : base - too dark and dull, dot - are too faint
2026/2/27 : ✔ Approved
```

**현재 `/development/trials` 화면**: D04 §6.1 color_trials 단일 테이블만 — 실제 차트의 다중 트라이얼 + 시즌 카운터 + Carry-over 추적 등 **거의 모두 미구현**.

### A.3 FDS (Fabric Detail Sheet) — 단가의 진짜 출처

원본: `(From SP'26) MK SIG SEMI LUX SM (new form).xls`

`◆MK 오더팀 - 각 파일에 대한 설명◆.xlsx` 메타파일 발견:

> **위클리** | Gmail 자동 분류를 통한 오더 입력 / **단가(판매가)와 납기는 개발팀쪽 FDS 연동** / 단가(구매가)는…

**중요 발견**: **위클리 단가의 진짜 출처는 master/prices가 아니라 개발팀의 FDS 파일**.
- FDS = Fabric Detail Sheet = 아이템별 가격 + 기본 정보 (스펙, MOQ, Lead Time, 단가)
- D04에 `fabric_detail_sheets`, `fds_cnf_prices` 테이블 정의됨
- 현재 `getActivePrice` 함수는 master/prices만 조회 — **FDS 연동 누락**

### A.4 출고팀 자동화 8개 항목 (`자동화관련 26.02.27.docx`)

| # | 항목 | 의존 |
|---|---|---|
| 1 | 샘플 바잉앤셀링 | 샘플 인보이스 → B&S 자동 |
| 2 | 베트남 바잉앤셀링 | 위클리 기반 SP별 자동 |
| 3 | 전사지 파일 정리 part1 (5개 수량 입력) | Connie/Reservation/RMPO/Plan/Blanket + VN 재고 |
| 4 | 전사지 파일 정리 part2 (현황) | 위클리 → 플랜별 아이템별 |
| 5 | 시몬느 거래명세표 | MK 위클리 → 공장별/도착지별 |
| 6 | 풍국 거래명세표 + 출고예정 + 부킹 | 동일 |
| 7 | 시몬느/풍국 출고예정 리스트 | |
| 8 | VN COACH KS FILM 인보이스/패킹리스트/contract | |

**현재 구현**: 0/8. Phase 6 이후 작업.

### A.5 경리 — B&S 한국/베트남 + 물품대 + 결제내역

원본: `BUYING AND SELLING 한국.xlsx`, `BUYING AND SELLING 베트남.xlsx`, `물품대 복사본.xlsx`, `예시.xlsx`

`예시.xlsx` 시트 구조:
- 결제내역(입금) — 거래처별 입금내역 (897행 × 256컬럼!)
- 결제내역(FULIN매입) — 거래처별 출금내역 (412행 × 13컬럼)
- B&S 예시

**현재 구현**: B&S(invoices) 테이블은 있으나 **실 사용 양식 미반영** + **256컬럼 결제내역 양식 분석 안 함**.

### A.6 베트남 PDT 팀 12개 추적 파일

원본: `vietnam files/3. PDT TEAM/RELATED TO KR FILE/`
- HENRY: COACH TEST LIST, MK&KS TEST LIST, NC recap, COACH&KS STD CARD DISTRIBUTION
- JAMIE: MK FALL26 PO DETAIL, COACH&KS FILM MANAGEMENT, 1st BULK SUBMISSION STATUS, MK RECOLOR
- SELENA: COACH&KS PDT FOLLOWING, INSPECTION (Fulin daily), NC BEFORE SHIPMENT, TC Q'TY UPDATE

**`SELENA-COACH & KS PDT FOLLOWING`** PDT Flow 시트 컬럼:
- CMP (CM+P.code, B6"-"&right(D6,6) 엑셀 함수로 합성)
- CM (Coach Material code)
- CM DESCRIPTION
- COLOR (P.code 포함)
- P.CODE (ECV에서 입력)
- SCALE (10.6cm 등 — CM description에서 추출)
- SCRIPT (W.Scrpt / 없음 — CM description에서 추출)
- THICKNESS (0.62/0.65 등)

**현재 미구현**: VN PDT 추적 시스템 전체. items 테이블에 P.code, scale, script, thickness 매핑 필요 가능성.

### A.7 코치 개발팀 — 라벨/포토샵/인보이스 자동화

원본: `코치 개발팀/`
- 1. 라벨자동생성 — `T-79788-88-Softer1.15mm10.6cmSigCLuxePebbPVCCnvsBck 2-SIGCTXT DK BLCKCRRNT - P25888.xlsx` (CM 코드 기반 라벨 양식)
- 2. 자료정리자동화 — 샘플 오더 정리 + 시즌별 샘플 오더 재고 차트
- 3. 포토샵 정보 자동화 — `.psd` 파일 (도수/분판 정보 자동 추출)
- 4. 인보이스 자동화 — VN샘플발송, 필름발송 별도 양식
- 5. 테스트 관련 — SGS 테스트 결과 PDF + 공장 테스트결과 3종

**현재 구현**: 라벨/인보이스 자동화 없음. 테스트 관련은 D04 test_results 정의되어 있으나 **PDF OCR/연동 미구현**.

### A.8 MK 오더팀 메타 (`◆MK 오더팀 - 각 파일에 대한 설명◆.xlsx`)

위클리가 모든 파생문서의 "마스터 시트"임을 확인. 16개 파생문서 정의:

| 파생문서 | 위클리 기준 → 생성 |
|---|---|
| Gmail 자동 분류 | 5종류 메일 (PO/콜아웃/납기/Allocation/MK본사) — 자동 라벨링 |
| 위클리 | 기준 시트 (단가는 FDS 연동) |
| **PI** | Material/Color/Q'ty/X-mil/Price |
| 업체별 파일 | DIVISION 구분 + 업체별 실제 오더 (검은) / PROJECTION (파랑) |
| 유성/씨원 오더리스트 | 매일 퇴근 전 변동사항 전달 |
| 발주서 | 아이템별 + 컬러별 단가/스펙 |
| 샘플 라벨 | 업체/담당자/아이템/PO#/컬러/수량 |
| 샘플 인보이스 | 업체별 발송 자재 |
| **PROJECTION** | 시즌별 예상 수량 (OUTLET 시즌시작전 / MAINLINE …) |
| **사장님 현황보고 (일일 마감)** | 매일 퇴근 전 수량 변동 (ALLOCATION 메일 발송) |

**현재 구현**: PI(Phase 5) ✓, Gmail PO 수집(Phase 2) ✓ — 나머지 **8개 파생문서 모두 미구현**.

---

## B. Phase 1-5 보강이 필요한 항목 (즉시)

### B.1 위클리 — 라운드 1 누락 8건 + 라운드 2 신규 발견

**라운드 1 (sales_orders 스키마/화면)**:
1-3. payment_terms / bs_processed / base_price 컬럼
4-5. (Selling)/(Buying) Total amount 계산 컬럼
6-9. test 4개 날짜 (test_results JOIN)

**라운드 2 신규**:
10. **STD list 연동** — `development_status` 단일 필드로는 불충분. (item, color) → STD list 조회로 컨펌 만료 추적 필요
11. **FDS 연동** — 단가 자동 채움 시 master/prices 외에 fabric_detail_sheets 테이블도 조회

### B.2 PI PDF — 라운드 1 + 라운드 2

**라운드 1**:
- 9개 조건 중 5개 누락 (Time of Shipment / Inspection / Packing / Manufacturer / Other / Additional Conditions)
- 라인 그룹화 (Location → Description → 컬러)
- TOTAL 행 (qty + amount)
- Bank info 세분화 + Managing Director signature

**라운드 2 신규**:
- **PENDING/STD 경고 정확화** — 단순 status가 아닌 실제 STD list 만료 확인
- **PI Excel 출력** — 메타파일에 "Excel 다운로드"도 명시 (현재 PDF만)

### B.3 Color Trial / Development Chart — `/development/trials` 전체 재설계

**현재**: D04 color_trials 1개 테이블 단순 CRUD

**실제 필요**:
- Development Chart 15컬럼 모두 (PRINT 90도 회전, Requester, FDS link, MKT, PROJECTION carry-over flag, QUALITY grade, 작업공장, COLOR STD PANTONE, ETD multi-trial, COMMENTS multi-trial, 내부코멘트)
- 시즌별 카운터 dashboard (DROP/PENDING/SENT/APPROVED + DEV totals)
- Multi-trial timeline (1ST → 2ND → 3RD with comment history)
- 자동 한국어 요약 (NYO 영어 코멘트 → 한국어, INT-005 #6)

### B.4 STD list 화면 신설 (`/quality/std-list` or 통합 조회 시스템)

**INT-005 MK개발팀 #4** 요구:
> 아이템/컬러명 입력하면 자동으로 해당 아이템 관련 개발 이력 및 컬러 컨펌 이력 및 현황, 테스트 결과, fds 파일 자동으로 조회가능한지

**필요한 통합 조회**:
- 아이템 → STD list (3318행 메인 + 2693행 SIG STD) → 컬러별 Approval 상태
- 아이템 → Development Chart → 트라이얼 이력
- 아이템 → test_results → SGS/FULIN 테스트 결과
- 아이템 → fabric_detail_sheets (FDS) → 가격/스펙

---

## C. 후속 페이즈로 미루는 영역 (Phase 6+)

### C.1 출고팀 자동화 8개 (A.4)
### C.2 경리 256컬럼 결제내역 + B&S 한국/베트남 (A.5)
### C.3 VN PDT 12개 파일 (A.6)
### C.4 코치 개발팀 라벨/포토샵/인보이스 (A.7)
### C.5 MK 오더팀 8개 파생문서 (A.8) — Allocation 메일/사장님 현황보고/PROJECTION/업체별 파일/공장 오더리스트/발주서/샘플 라벨·인보이스

---

## D. 결론 — 진짜 누락 카운트

| 영역 | 라운드 1 발견 | 라운드 2 추가 | 총 |
|---|---:|---:|---:|
| 위클리 (스키마) | 3 | 0 | 3 |
| 위클리 (화면) | 5 | 2 (STD/FDS) | 7 |
| PI PDF | 8 | 2 | 10 |
| Color Trial 전체 재설계 | 0 | 1 (대규모) | 1 |
| STD list 통합조회 화면 신설 | 0 | 1 (신설) | 1 |
| **Phase 6+ 후속** | - | 5개 영역 | 5 |
| **합계** | **16** | **11+** | **27+** |

**핵심 인사이트**: 라운드 1은 "위클리에 빠진 컬럼" 수준이었지만, 라운드 2는 **개발팀 STD/Development Chart 전체 시스템 누락** 발견. 이건 단순 컬럼이 아니라 **별도 테이블 + 별도 화면**이 필요한 수준.

또한 `◆설명◆.xlsx` 메타파일에서 발견한 "**위클리 단가 = 개발팀 FDS 연동**" 사실은 현재 구현의 가격 시스템이 **반쪽**임을 의미. master/prices(운영용)만 있고 fabric_detail_sheets(개발용)와 연결 안 됨.
