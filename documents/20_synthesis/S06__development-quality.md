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

**원천**: `MK STD list (메인).xls` 15시트 누적 약 7,000행.

**Sheet1 진짜 구조 — 10컬럼** (이전 분석에서 "80행×3컬럼"으로 잘못 추출됐던 것을 PDF 풀스캔으로 정정):

| # | 컬럼 | 의미 |
|---|------|------|
| 1 | DATE | 등록일 (YY-M-D) |
| 2 | SEASON | Holiday'17 / FALL'18 / SP'19 / TR'20 / NATIONAL AD 등 16+ |
| 3 | ITEM NAME | 풀 표기 ("MK SIG COATED TWILL SM with outlet/off price backing") |
| 4 | COLOR | 풀 표기 — base 명시 ("PALE BLUE (base: ADMIRAL)") |
| 5 | Submit date | 제출일 |
| 6 | Approval date | 승인일 |
| 7 | Trial # | "3rd trial 'B' APPROVED" 같은 자유 메모 |
| 8 | Approval Code | (대부분 빈칸) |
| 9 | Approval Swatch | 승인 스와치 이미지 |
| 10 | MILL | 컬럼명은 MILL이지만 실제로는 자유 메모 영역 |

**행 색상 의미**:
- 🟡 노랑 행 (~70%) = 활성 승인 STD
- 🔘 회색 행 = 사용 중지/대체 (예: MK Sig Glossy coated twill 사용중지)
- ⬜ 흰색 행 = 미승인/대기

**ITEM NAME 30+ 변형** (단일 "MK SIG SM" 계열):
- MK SIG COATED TWILL SM (MAINLINE) / MK SIG COATED TWILL SM with outlet/off price backing
- MK Heritage Coated canvas / MK Sig Glossy coated twill (사용중지)
- MK SIG SM/CANVAS BACKING (face = MAINLINE 동일) / MK SIG SOFT UNLINED SM / MK SIG ULTRA THIN SM
- MK SIG NEW LOGO SIZE / MK SIG LOGO on a smooth patent PVC (under glass)
- MK SIG RUBBER TEXTURE SM-REGULAR WEIGHT / MK BIAGIO SEMI LUX EM MK PEBBLE PVC (MAINLINE) / MK SIG SM UNDERGLASS PVC
- (총 약 30개)

→ ERP `items` 테이블에 단순 "MK SIG SM"으로 저장하면 안 됨. 풀 ITEM NAME 보존 + base_construction / size_class / backing / sub_line / special_feature로 분해.

**필요 ERP 구조**:
- `color_standards` 테이블 — 10컬럼 그대로 매핑 (item_name_full, color_name_full, base_color, season_code, season_suffix, registered_date, submit_date, approval_date, current_trial_note, approval_code, approval_swatch_url, status, notes/MILL)
- 4년 경과 자동 EXPIRED 알림
- 한국어 자동 요약(`mk_ny_comment_ko`) — INT-005 MK개발팀 #2 자동화

**PI 발행 PENDING/STD 경고의 진짜 의미**:
- 단순 status enum이 아니라 **`color_standards`에서 (item_id, color_id, APPROVED, NOT EXPIRED) 검색 → 없거나 too old면 경고**

**SEASON 코드 + suffix 분리**:
- 시즌 코드: Holiday'YY / FA'YY / SP'YY / TR(ANS)'YY / NATIONAL AD
- Suffix: MAINLINE / OUTLET / PROJECTION / for Footwear
→ `code_master.SEASON_CODE` + `season_suffix` 두 컬럼

### 6.2 개발차트 = `development_charts` + `development_trials` (MKD-008/009/012)

**원천**: `FA'26/SP'27 MK Development Chart.xlsx` 시즌별. 15컬럼:
DATE / Season / PRINT(컬러 스와치 이미지) / Requester / FDS / MKT / **PROJECTION (C/O 표기)** / ITEM NAME / QUALITY / COLOR NAME / 작업공장 / **COLOR STD (PANTONE)** / **ETD (1ST/2ND/3RD)** / **COMMENTS (다중 트라이얼)** / 내부코멘트

**4단계 상태 색상** (행 배경색으로 표시):
- 🔴 빨강 = DROP / HOLD (개발 중단/보류)
- 🟣 보라 = PENDING TRIAL (트라이얼 대기)
- 🟡 노랑 = SENT OUT (NY 본사로 발송 완료)
- 🟢 초록 = APPROVED (최종 승인)

→ `color_trials.status_color` ENUM('DROP_HOLD','PENDING_TRIAL','SENT_OUT','APPROVED').

**4사업부 KPI** (차트 우측 상단 박스):
- OUTLET DEV / MAINLINE DEV / Dev AW(Autumn-Winter) / CDLOD DEV / DROP / TOTAL
→ `color_trials.division` ENUM('OUTLET','MAINLINE','AW','CDLOD').

**PRINT 컬럼 = 컬러 스와치 이미지** (xlsx에서 손실, PDF 풀스캔에서 발견):
- 각 행의 PRINT 셀에 작은 사각 이미지로 컬러 미리보기
- → `color_trials.swatch_image_url` (Storage)

**작업공정 컬럼 = PROTO vs MKT 단계 분리**:
- `PROTO: SPC C1` (프로토타입 단계, C1=씨원 공장)
- `MKT: BULK YS` (마켓 상품화 단계, YS=유성 공장)
- 같은 컬러도 PROTO와 MKT에서 작업 공장이 다를 수 있음
- → `proto_factory_code` + `mkt_factory_code` 별도 컬럼

**Pantone 변경 추적**:
- `LILAC/LT TONAL(#16-3904) 변경` 또는 `DEEP RED #19-1930 → #17-1522 (변경)` 형식
- → `color_variants.previous_pantone` + `change_log` JSONB

**다중 트라이얼 흐름**:
```
1ST → "too pale, needs improved saturation" → 2ND → "NEW A/W will be passed" → 3RD → "✔ Approved"
```

**ETD 컬럼 = 단순 날짜 아닌 events 배열**:
ETD 셀에는 `1/14: APVD - 2nd trial`, `1ST : 11/25 to NYO`, `MKT : 11/14 SENT`, `TR26 C/O`, `DROP - NOT PROCEED`, `CANCEL` 같이 상태+날짜 조합이 들어간다 — 단일 DATE 컬럼으로 표현 불가, **events 테이블로 정형화 필요**.

**내부코멘트 = MS 코멘트 위젯 스타일**:
xlsx의 메모가 아니라 작성자 프로필 + 답글 트리 + Like 반응 + 해결 표시(취소선)를 갖춘 협업 위젯.

**필요 ERP 구조**:
- `color_trials` 테이블 (status_color / division / swatch_image_url / proto_factory_code / mkt_factory_code / previous_pantone / change_log)
- `color_trial_events` 테이블 (trial_id × event_date × event_type ['SENT_TO_NY','APVD','DROP','CARRY_OVER',...] × trial_no × options × destination × notes_en × notes_ko)
- `color_trial_comments` 테이블 (parent_id 답글 / reactions JSONB / resolved)
- 시즌별 카운터 dashboard (DROP/PENDING/SENT/APPROVED + 4사업부 totals)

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

## 6a. ★★★ 2026-05-12 재정정 — STD list/개발차트 dual-system 명확화

### 6a.1 두 개의 평행 시스템 (혼동 주의)

코드베이스에는 개발 관련 평행 테이블 두 셋이 존재. **잘못된 시스템에 데이터를 쓰면 화면이 깨짐**.

```
┌─────────────────────────────────────────────────────────────────┐
│ 시스템 A: MK 개발차트 정통 (MKD-008/012, D04c §1.2, 00017)     │
├─────────────────────────────────────────────────────────────────┤
│ development_charts (헤더 1행 = 1개발건)                          │
│   ├ DATE / Season / category / requester                         │
│   ├ ITEM NAME (raw) / color_name / color_std_pantone             │
│   ├ working_factory / quality / projection                       │
│   ├ status: DROP/HOLD/PENDING_TRIAL/SENT_OUT/APPROVED ←★ 4단계   │
│   ├ latest_trial_no / latest_etd / trial_count                   │
│   └ comments / internal_comment                                   │
│         ↓ 1:N (dev_id FK)                                         │
│ development_trials (각 trial 행)                                  │
│   ├ dev_id (FK)                                                   │
│   ├ trial_no / submit_date                                        │
│   └ comment_en / comment_ko ← ★ AI 번역 결과 저장 위치 / result  │
│         ↓ result='APPROVED' 시                                    │
│ color_standards (STD list 등록)                                   │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│ 시스템 B: color_trials (D04e §5.2, 00008/00024, Coach 중심)     │
├─────────────────────────────────────────────────────────────────┤
│ color_trials (개별 trial)                                         │
│   ├ item_id / color_id (직접) ※ dev_id FK 없음!                  │
│   ├ dev_stage (Coach 4단계 PROTO/LO/DP2/MW) / trial_number       │
│   ├ comment_base/tonal/optic / ai_summary_kr                     │
│   └ swatch_image_url / proto/mkt_factory                         │
└─────────────────────────────────────────────────────────────────┘
```

### 6a.2 어느 시스템을 쓰는가

| 사용 케이스 | 정답 시스템 | 이유 |
|---|---|---|
| MK NY → 솔토 KR 개발팀 (MK SIG/Saffiano/Heritage 등 MK 라인) | **시스템 A** | MKD-008/012 개발차트 = development_charts 직접 매핑 |
| Coach NY → FULIN VN → 솔토 내부 승인 (Jay L/DIP) | 시스템 B | D04e Coach Internal Approval 보강이 시스템 B |
| KS (Coach 동일 채널) | 시스템 B | Coach와 동일 처리 |

### 6a.3 MK Comment AI 자동 정리 — 진짜 흐름 (정정)

INT-005 MK개발팀 #2 + MKD-007 + MKD-009 + D06 §3.5 통합:

```
[1] Gmail 자동 수신
     │  ── 발신인 필터: Tiffany, Amanda, Sophia, Chart 등 (MKD-009/VNP-015)
     │  ── 첨부 이미지(MKD-009 손글씨 코멘트 시트) 포함
     ▼
[2] 메일 리스트 UI (개발팀 검토용)
     │  ── 미처리 코멘트 메일 큐 + 본문/첨부 미리보기
     ▼
[3] AI 자동 파싱 + 매칭
     │  ── 메일 본문/첨부 → BASE/TONAL DOTS/OPTIC WHITE DOTS 구조화 (MKD-009 3요소)
     │  ── item/color/season 자동 매칭 → development_charts FK 결정
     │  ── Approved/Approved w/Comments/Rejected/Drop 분류
     │  ── 한국어 핵심 요약 + 액션 아이템
     ▼
[4] 자동 반영 (트랜잭션)
     │  ── development_trials INSERT (dev_id FK + 다음 trial_no + comment_en/ko + result)
     │  ── development_charts UPDATE (latest_trial_no / latest_etd / trial_count / status)
     │  ── color_standards UPDATE (mk_ny_comment_ko 갱신 — D04c §1.1)
     │  ── result='REJECTED' 시: 다음 차수 trial 슬롯 자동 생성 (MKD-009 §ERP #3)
     ▼
[5] 알림 발송 → R03 James, R10 Jamie (D06 §3.5) + 카카오톡 옵션

폴백 트리:
  [1-2 실패] → /development/dev-chart 의 trial 추가 폼에서 수동 paste box 노출
  [3 실패] → 사용자가 수기로 BASE/TONAL/OPTIC + 판정 직접 입력
  [3 신뢰도 < 0.7] → AI 결과 + 수동 검토 동시 표시 → 사용자 확정 후 [4] 진행
```

### 6a.4 ❌ 안티패턴 (절대 금지)

- ❌ MK 코멘트를 `color_trials.ai_summary_kr`에만 쓰고 끝내기 — Coach 시스템에 데이터 고립
- ❌ `development_trials.comment_ko` 미갱신 — 개발차트 화면에 표시 안 됨
- ❌ `development_charts.status` 자동 갱신 누락 — 4단계 색상이 PENDING_TRIAL에 멈춤
- ❌ paste UI를 메인 흐름으로 설계 — 폴백이 메인이 되면 자동화 의미 상실

### 6a.5 STD list 컬럼 보강 필요 (MKD-006 §8a)

`color_standards`에 누락된 4개 컬럼 반영 필수:
- `factory_delivery_log` TEXT (스탠다드 공장전달)
- `extra_cutting_history` JSONB (Extra cutting 발송현황)
- `additional_approval_comment` TEXT (추가컨펌 코멘트)
- `std_storage_code` VARCHAR(50) (STD 위치)

### 6a.6 개발차트 카테고리 그룹핑 (UI)

스크린샷에서 확인: SP'27 개발차트는 **카테고리별 섹션 헤더** + 우측 상단 KPI 박스 구조.
```
SPRING'27 MK development chart - HANDBAG
  ├── PRINTED 섹션 (n행)
  ├── MK SIG CENTER STRIPE GRADIENT 섹션 (n행)
  └── JET SET GIRLS TEA TRIP _ FTW 섹션 (n행)
```
→ `development_charts.category` 기반 그룹 렌더링 필수. 현 `/development/dev-chart`는 flat 테이블 → 운영 누락.

### 6a.7 도안의뢰/REMARK 컬럼 (스크린샷 5)

screenshot 5에서 발견된 컬럼:
- **요청업체** (SIMONE/TW/HQ/EVA 등) — 외부 디자인 회사 또는 MK NY 디자이너
- **패턴 / SMPL** (PROTO/MKT)
- **FILM 진행/LAYOUT**
- **REMARK** (타임스탬프 로그: "9/18/2025 : 업체에 LAYOUT 전달 (DTP, FILM)")
- **도안의뢰** ("9/17 CNS 배열의뢰 / 9/15 일신 의뢰")

→ `development_charts`에 `requesting_company / smpl_type / film_layout_progress / artwork_request_log` 필드 추가 검토.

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
