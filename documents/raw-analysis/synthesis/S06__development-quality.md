# S06: 개발/품질/테스트

> **목적**: MK/Coach 제품 개발, 컬러 승인, 테스트, 환경 인증 프로세스를 통합 정리한다.

---

## 1. 개발 프로세스 (MK vs Coach)

### 1.1 MK 개발 (한국 MK 개발팀)

```
MK NY 요청 → 솔토 개발팀 → 컬러 트라이얼(1st/2nd/3rd...)
  → MK NY 코멘트 (Base/Tonal Dots/Optic White 각각 OK/리젝)
    → Approved → STD list 등록 (MKD-006)
    → 리젝 → 다음 차수 → 재발송
```

**핵심 파일**: MKD-008(개발차트), MKD-006(STD list), MKD-009(코멘트 예시)

**코멘트 3요소**: Base(배경색) + Tonal Dots(로고 무늬 동일톤) + Optic White(흰색 부분)

**MK 개발 추가 규칙**:
- **MK 컬러 유효기간 = 4시즌** (INT-006 #50)
- **TRIAL NO# 앞 숫자 = 시도 차수**, carry-over = 기존 컬러 이월 (INT-006 #51)
- **TOILE = 도안명** (패턴명/소재명이 아님, INT-006 #52)
- **PENDING 차트 = STD 컨펌 TO-DO 리스트** (INT-003 #28)
- **드랍된 개발 이력 보존**: status=ARCHIVED, **삭제 금지** (INT-002 #11)
- **MK NY 컬러 담당자**: Tiffany, Amanda, Sophia, Chart (VNP-015)
- **MK 벌크 제출 히스토리**: 7년치(2018~) 1,191행 (VNP-006), PURPOSE 유형: BULK REFERENCE / CUTTINGS FOR C/O / 2ND-3RD SUBMISSION
- **Extra 20 = +20% 추가 생산분** (VNP-006 #20, VNP-012)
- **Youngil = 이전 공급자/컬러 STD 제공자** (VNV-010)

### 1.2 Coach 개발 (VN Dev팀)

```
Coach NY → FULIN Lab Dip (1st/2nd/3rd L/DIP)
  → FULIN↔SOLTO 내부 승인 (VNV-002, Jay 담당)
    → Coach 승인 → STD Card 배포 (VNP-012, done/hold 상태 추적)
```

**Coach 개발 4단계** (COD-004):
```
Proto(outlet) → Line Opening(BA)(outlet) → DP2(retail) → Line Opening/MW(retail)
각 단계별: Print order → MIF → Milestone meeting → LO sample DDD → film → DTP
```

**MIF = Material Information Form** (COD-004): FDS와 유사한 소재 정보 양식

**핵심 파일**: VNV-002(FULIN↔SOLTO 내부 승인, 748행), VNV-008(개발차트 VN), COD-004(프린트차트), COD-001(AI요청서)

**L/DIP = Lab Dip** = 컬러 트라이얼의 정식 명칭 (VNV-002에서 확인)

**Coach 컬러 승인 파이프라인** (VNP-013):
```
Trial → FL Production(FULIN 샘플) → 1ST BULK SUBMISSION → RESUBMIT(재제출)
```

**승인 상태 유형**: Approved / **Approved w/ Comments** / Rejected (COD-002)

**라벨**: Coach 라벨 ≠ KS 라벨 (별도 양식). Coach 라벨에 FOB 단가 포함 ($10.2, COD-003). 1시트 2라벨 병렬 인쇄 (COD-003)

### 1.3 비교

| 항목 | MK (한국) | Coach (VN) |
|------|---------|-----------|
| 코드 체계 | **없음** (텍스트) | **T-코드** |
| 트라이얼 | 1st/2nd/3rd ETD | **1st/2nd/3rd L/DIP** |
| 코멘트 | MK NY (영어) | Coach NY + **FULIN(Jay)** |
| STD 관리 | STD list (MKD-006) | **STD Card 실물 배포** (VNP-012) |
| 승인 기록 | 개발차트 COMMENTS | VNV-002 COLOR APPROVAL |
| 개발 단계 | (없음) | **Proto→LO→DP2→MW** 4단계 |
| 컬러 유효기간 | **4시즌** | (미확인) |
| 히스토리 | MKD-006 STD list | VNP-021 (8년치 벌크 참조) |

---

## 2. 테스트 체계

### 2.1 테스트 종류

| 테스트 | 기관 | 파일 | 비고 |
|--------|------|------|------|
| **SGS 공인 테스트** | SGS (외부 인증) | COD-012 | Report# VNSL+날짜코드 |
| **FULIN Tapestry 테스트** | FULIN (**Tapestry 인증 Audited Lab**) | COD-013~015 | Report# FL26/01(FULIN+연도+순번) |
| **한국 테스트 정리** | 솔토 KR | COD-016 (5개 항목) | **한국 공장=랩 인증 없음 → SGS 필수** (INT-002 #15) |
| **VN Coach 테스트** | VN PDT팀 (HENRY) | VNP-001 (592행 SGS + 990행 RSL) | HB/FW 구분(CLARIFICATION 필드) |
| **VN MK&KS 테스트** | VN PDT팀 (HENRY) | VNP-002 | **Physical/Chemical/FW 3분류 시트 분리** |

**한국 vs VN 테스트 환경** (INT-002 #15):
- **한국 공장** = 자체 랩 인증 없음 → **SGS 필수**
- **FULIN(VN)** = Tapestry 인증 시험소 보유 → **자체 테스트 가능**

### 2.1a 테스트 파이프라인 (VNP-001)

```
allocation 업데이트 → 테스트 대상 자동 추가
  → SGS tested(Y/N) → Date test → Report received(Y/N) → Phenollic Yellowing(Y) → Result(P/F)
  → ECV updated
```

**테스트 리드타임**: 요청→발행 **약 9일** (COD-016)
**위클리 PHYSICAL TEST = 5개 항목 전체 PASS일 때만 PASS** 판정 (COD-016 #95)
**트라이얼 차수별 테스트 반복**: Trial 컬럼으로 관리 (COD-016 #96)

### 2.1b MK+KS 테스트 관리 (VNP-002)

Coach는 별도(VNP-001), **MK+KS는 통합**(VNP-002) 관리.
"TO MK" = VN에서 테스트 후 MK 본사(뉴욕)에 보고.

**ChatGPT로 테스트 결과 임시 정리 중** (INT-002 #14) — 현재 AI 활용 시도

### 2.2 테스트 항목 통합

| 항목 | 한국(COD-016) | VN(VNP-001) | 의미 |
|------|-------------|------------|------|
| Abrasion Taber | ✅ | ✅ | 마모 |
| Bally Flex | ✅ | ✅ | 굴곡 |
| Tong Tear | ✅ | | 인열 |
| Color Fastness Crocking | ✅ | | 색상 견뢰도(마찰) |
| Color Fastness Water | ✅ | | 색상 견뢰도(물) |
| **Phenollic Yellowing** | ❌ | **✅** | ★ **VN만 추가! PVC 황변** |
| **RSL (Restricted Substances)** | | **연간 테스트** | 제한 물질 |

→ **VN에서만 Phenollic Yellowing 테스트를 함** — PVC 원단 특성상 중요

---

## 3. NC(Non-Conformance) / 품질 관리

### 3.1 2단계 NC 관리 (VNP-003, VNP-010)

| 단계 | 시점 | 주체 | 파일 | 규모 |
|------|------|------|------|------|
| **Step 1** | 출하 전 | **FULIN 사전 검수** | VNP-010 | 813행 |
| **Step 2** | 출하 후 | **SP 수령 후 클레임** | VNP-003 | 1,013행 |

**NC code 유형**: Article(아이템 오류), Color(컬러 오류), Defect(결함)
**등급 분류**: GRADE A(양품) vs Defective(불량)
**보상 프로세스**: NC → CPS 수량 결정 → CPS Cut-off date → 보상 출고 → 인보이스 발행

**KR NC**: 한국 출고 건도 VN에서 통합 관리 (VNP-003 KR NC 시트)
**클레임 이메일 연동**: 콜아웃 Gmail 링크 보존 = 클레임에 이메일 연결 (INT-007 #59)

### 3.2 Coach 샘플 오더 관리 (COD-006~007)

- **샘플 오더 정리**: 726행, SR#/PO-CODE/CM# 기반 (COD-006)
- **샘플 재고 이중 관리**: SR STOCK(기준) vs ACTUAL STOCK(실재고) — 차이 추적 (COD-007)
- **시즌별 사용량 트래킹**: FY27 LO 컬럼 등 (COD-007)

---

## 4. 환경 인증 (ESG)

### 3.1 TC(Transaction Certificate)

| 항목 | 내용 | 출처 |
|------|------|------|
| TC# | 거래 인증서 번호 | VNP-011 (12,597행!) |
| Earth Protex | 재활용 소재 인증 | VNP-011 (별도 시트) |
| OLD → NEW CM# | 석유 기반 → **재활용 소재** 전환 | VNP-014 |
| REACH | 유럽 화학물질 규제 | PO-015(CNDEGRE) |
| California Prop 65 | 미국 캘리포니아 규제 | PO-015 |
| NON PHTHALATE | 프탈레이트 프리 | MKO-006(발주서) |

### 4.1a Wrong TC# 관리 (VNP-011)

TC 번호 **오류 빈발** → Wrong TC# / Correct TC# 컬럼으로 교정 추적 (12,597행 중). TC 번호 형식: 00168221Y9M300. ERP에서: TC 번호 자동 검증 로직 필요.

### 4.1b DTP 폐기물 = ESG 데이터 (VND-008)

DTP 공정 폐기물 관리: 잉크 + 세정 카트리지 등, 매월 실측 수기 입력 → 환경 보고서 활용

### 4.2 재활용 소재 전환 진행 중

VNP-014: "New CM# (New recycle)" 컬럼 → **OLD(석유 기반) → NEW(재활용) 전환 중**
→ ERP: `is_recycled` 필드 + TC 인증 연동

---

## 4. FDS (Fabric Detail Sheet)

MKD-015에서 확인한 FDS 구조:
| 필드 | 내용 |
|------|------|
| Article Name | (SP'26~) MK SIG SEMI LUX SM (Outlet) |
| EX-FTY Price | $8.55 |
| FOB Price (BUSAN) | $8.55 |
| CNF SEA/AIR × 18개국 | $8.59~$15.66 |
| Composition | PVC 89.4%, Polyester 9.6%, PU 1% |
| Thickness | 1.15mm |
| Width | 142cm (Cutable: 139.5cm) |
| MOQ Sample/Production | 50M / 300M |
| Lead Time | 3W(Sample) / 5W(Production) |
| Price Validity | 6 MONTHS |

→ **목적지별 CNF 가격이 18개국 개별 관리** — ERP에서 `item_pricing` 테이블

---

## 5. 이 문서에서 연결된 1차 원천

| 주제 | 핵심 1차 문서 |
|------|-----------|
| MK 개발 | MKD-006/008/009, MKD-015(FDS), INT-006(컬러유효기간/TRIAL/TOILE), VNP-006(벌크7년), VNP-015(MK NY담당), VNV-010(Youngil/8년치STD) |
| Coach 개발 | VNV-002(L/DIP), COD-001~007(라벨/샘플/차트), VNP-012(STD Card), VNP-013(파이프라인), VNP-021(8년치벌크) |
| 테스트 | COD-012~016, VNP-001/002, INT-002(한국=SGS필수/VN=자체테스트) |
| NC/품질 | VNP-003(NC 1,013행+KR), VNP-010(출하전 813행), INT-007(Gmail연동) |
| 환경 인증 | VNP-011(TC+Wrong TC#), VNP-014(재활용), PO-015(REACH), VND-008(폐기물) |
| 샘플 관리 | COD-006(726행), COD-007(이중재고), INT-002(ARCHIVED삭제금지) |
| 도안 비교 | MKD-017~019 (Phase 4) |

---

## 6. 1차→2차 누락 보강 (2026-04-28 역검증)

> 이전 S06이 1차 docs(MKD-006, MKD-008/009, MKO-011, VNP-008)의 **테이블 시사점**을 일부 누락. 본 섹션이 보강.

### 6.1 STD 시스템 = `color_standards` 테이블 (MKD-006)

**원천**: `MK STD list (메인).xls` 15시트 9000+ rows.
- Sheet1: 아이템×컬러 STD 현황 + Skylar 코멘트 ("HOLIDAY'17 carry-over → too old please submit")
- MK SIG STD list (2,693행) + STD (3,318행): 메인 컨펌 컬러 DB
- comments (1,649행): 트라이얼 결과 누적
- 발송기록 / 1st Bulk / Quality approval / PRINT / MEN'S / 변형(OUTLET/TROLLY/CANVAS_BACKING/SOFT_UNLINED/ULTRA_THIN)

**필요 ERP 구조**:
- `color_standards` 테이블 — `item_id × color_id × status (PENDING/SUBMITTED/APPROVED/REJECTED/EXPIRED/CARRY_OVER) × approval_date × approval_from × carry_over_from_season × variant_type × same_face_as`
- 4년 경과 자동 EXPIRED 알림
- 한국어 자동 요약(`mk_ny_comment_ko`) — INT-005 MK개발팀 #2 자동화

**PI 발행 PENDING/STD 경고의 진짜 의미**:
- 단순 status enum이 아니라 **`color_standards`에서 (item_id, color_id, APPROVED, NOT EXPIRED) 검색 → 없거나 too old면 경고**

### 6.2 개발차트 = `development_charts` + `development_trials` (MKD-008/009)

**원천**: `FA'26/SP'27 MK Development Chart.xlsx` 시즌별. 15컬럼:
DATE / Season / PRINT(90도 회전 표기) / Requester / FDS / MKT / **PROJECTION (C/O 표기)** / ITEM NAME / QUALITY / COLOR NAME / 작업공장 / **COLOR STD (PANTONE)** / **ETD (1ST/2ND/3RD)** / **COMMENTS (다중 트라이얼)** / 내부코멘트

**상태 카운터**: DROP/HOLD, PENDING TRIAL, SENT OUT, APPROVED + DEV totals (OUTLET/MAINLINE/Dev AW/COLOR DEV/DROP/TOTAL)

**다중 트라이얼 흐름**:
```
1ST → "too pale, needs improved saturation" → 2ND → "NEW A/W will be passed" → 3RD → "✔ Approved"
```

**필요 ERP 구조**:
- `development_charts` 테이블 (시즌×아이템×컬러×상태)
- `development_trials` 테이블 (dev_id × trial_no × submit_date × comment_en × comment_ko × result)
- 시즌별 카운터 dashboard (DROP/PENDING/SENT/APPROVED + DEV totals)

### 6.3 위클리 단가의 진짜 출처 = FDS (MKO-011)

`◆MK 오더팀 - 각 파일에 대한 설명◆.xlsx` 메타 발견:
> 위클리 | 단가(판매가)와 납기는 **개발팀쪽 FDS 연동**

**의미**:
- `master/prices` (price_list_items) = 운영용 단가 (실제 거래 단가)
- `fabric_detail_sheets` (FDS) = 개발팀이 등록하는 **마스터 단가 + 18개국 CNF + 스펙**
- 위클리에서 새 오더 입력 시 **FDS가 1차 lookup** (개발팀이 등록한 단가/납기), price_list_items는 fallback
- `getActivePrice` 함수의 우선순위: FDS → price_list_items → NULL(수동 입력)

### 6.4 VN PDT Following = `pdt_following` + `pdt_status_log` (VNP-008)

**원천**: `SELENA-COACH & KS PDT FOLLOWING.xlsx` 16,346 컬럼 (엑셀 한계 16,384 근접!)

**구조**:
- 기본 정보 ~15컬럼: CMP(CM+P.code 복합키), CM, CM DESCRIPTION, COLOR, P.CODE(ECV), SCALE, **SCRIPT(WITH/NO)**, THICKNESS, **PU side color approval**, TYPE OF R/P, FILM CODE, BACKING TYPE, SUBMISSION STATUS, MONTH PLAN
- 날짜별 상태 16,330+ 컬럼 → **`pdt_status_log` 정규화**

**필요 ERP 구조**:
- `pdt_following` (헤더, UNIQUE cmp)
- `pdt_status_log` (pdt_id × log_date × status × qty_m × comment)

---

## 7. 3차 D04로 전달된 보강 항목

위 §6의 모든 시사점은 **`D04c__supplement-v2.md`**(2026-04-28 작성) + **`migration 00017_d04c_supplement.sql`**(라이브 적용 완료)로 반영됨:

| §6 항목 | 신규 테이블 | 기존 컬럼 보강 |
|---|---|---|
| 6.1 STD | color_standards | items.variant_type, items.base_item_id |
| 6.2 개발차트 | development_charts, development_trials | — |
| 6.3 FDS 우선순위 | — (기존 fabric_detail_sheets) | (앱 레벨 lookup 변경) |
| 6.4 PDT | pdt_following, pdt_status_log | — |
| (PI 보강) | — | invoices.pi_terms, solto_entities.bank_*, solto_entities.director_*, invoice_lines.location, invoice_lines.group_key |
| (위클리 보강) | — | sales_orders.payment_terms, sales_orders.bs_processed, sales_orders.base_price |
