# MKD-006: MK STD list (메인).xls

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/MK 개발팀/1. PO 분석 자동화/스탠다드 차트/MK STD list (메인).xls |
| 역할 | **MK 컬러 스탠다드(STD) 마스터** — 아이템별 승인/리젝 컬러 이력 |
| 시트 수 | 15개 |
| 핵심 시트 | Sheet1 (아이템별 STD 현황, 80행 × 3컬럼) |

---

## 시트 목록

| 시트명 | 내용 |
|--------|------|
| **Sheet1** | 아이템별 컬러 STD 현황 + MK NY(Skylar) 코멘트 |
| STD, Extra set up newly | 신규 STD 추가 설정 |
| STD 발송기록 | STD 샘플 발송 이력 |
| 1st Bulk | 1차 벌크 관련 |
| MK SIG STD list | MK SIG 전용 STD 리스트 |
| STD | STD 참조 |
| comments | 코멘트 이력 |
| MK Quality approval | MK 품질 승인 |
| PRINT STD item list | 프린트 아이템 STD |
| MEN'S STD item list | 남성용 아이템 STD |
| file list / file list Men's / file list Biagio | 파일 인덱스 |

---

## Sheet1 구조 (아이템별 컬러 STD 현황)

```
col0: 아이템명 / 컬러명
col1: STD 상태 설명
col2: Skylar's comments (MK NY 담당자)
```

---

## 아이템별 STD 데이터

### MK SIG MD (OUTLET)
| Color | STD 상태 | Skylar 코멘트 |
|-------|---------|-------------|
| BLACK | HOLIDAY'17 carry-over | **too old — please submit new** |
| BRIGHT WHITE | FALL'19 carry-over | too old |
| BROWN | HOLIDAY'17 carry-over | too old |
| DARK KHAKI/BAROLO | Reference sent 5/29 | **ok** |
| SKY | Reference sent 5/29 | ok |
| VANILLA | HOLIDAY'17 carry-over | too old |

### MK SIG SEMI LUX SM
| Color | STD 상태 | 코멘트 |
|-------|---------|--------|
| ADMIRAL/PALE BLUE | TRANS'20 carry-over | ok |
| BALLET | TRANS'20 carry-over | ok |
| BLACK | TRANS'20 carry-over | ok |
| BROWN | TRANS'20 carry-over | ok |
| CAMEL/WHITE | ETD: 6/19 | ok |
| VANILLA | TRANS'20 carry-over | ok |
| (총 15개 컬러) | | |

### MK SIG SM (OUTLET)
| Color | STD 상태 | 코멘트 |
|-------|---------|--------|
| ADMIRAL | FALL'18 carry-over | **too old** |
| BLACK | HOLIDAY'17 carry-over | too old |
| BROWN | HOLIDAY'18 carry-over | too old |
| DARK SANGRIA | Reference sent 5/29 | ok |
| VANILLA | HOLIDAY'17 carry-over | too old |

### 기타 아이템
| 아이템 | 컬러 수 | 비고 |
|--------|---------|------|
| MK SIG SEMI LUX MD | 8 | |
| MK SIG SEMI LUX XS | 11 | |
| MK SIG SM (TROLLY) | 2 | "face STD = normal MK SIG SM과 동일" |
| MK SIG SM/CANVAS BACKING | 3 | "face STD = normal과 동일" |
| MK SIG SOFT UNLINED SM (MAINLINE) | 13 | 다수 "MKT order 미수신" |
| MK SIG ULTRA THIN SM (MAINLINE) | 2 | |

---

## 발견된 특이사항

### 1. Carry-Over(C/O) 시스템
- `"It is HOLIDAY'17 carry-over color"` → HO'17부터 이월된 컬러
- C/O 컬러 = 이전 시즌 승인 컬러를 다음 시즌에도 사용
- "too old" = C/O가 너무 오래되어 **새로 STD 제출 필요**

### 2. Skylar = MK NY STD 담당자
- col2 = "Skylar's comments"
- ok / too old / please submit new / please send / noted

### 3. 아이템 변형 체계 확인
| 아이템 | 구분 |
|--------|------|
| MK SIG SM (OUTLET) | 아울렛용 SM |
| MK SIG SM (TROLLY) | 트롤리용 SM |
| MK SIG SM/CANVAS BACKING | 캔버스 backing SM |
| MK SIG SOFT UNLINED SM (MAINLINE) | 메인라인용 소프트 언라인드 |
| MK SIG ULTRA THIN SM (MAINLINE) | 메인라인용 울트라 씬 |

→ 동일 "MK SIG SM"이지만 사업부/backing/두께에 따라 변형 존재

### 4. "face STD = normal MK SIG SM과 동일"
- TROLLY, CANVAS BACKING 버전은 face(앞면) STD가 일반 MK SIG SM과 동일
- backing만 다름 → STD 관리에서 face/backing 분리 필요

---

## ERP 설계 시사점

1. **`color_standards` 테이블**: 아이템 × 컬러 × 승인상태(ok/too old/pending) × C/O 시즌 × MK NY 코멘트
2. **C/O 시즌 추적**: `carry_over_from_season` 필드
3. **STD 만료 관리**: "too old" 자동 감지 → 새 STD 제출 알림
4. **아이템 변형 관리**: face/backing 분리 → `item_variants` (OUTLET/TROLLY/CANVAS/SOFT/ULTRA THIN)

---

## 타 파일과의 연결고리
- `MKD__po-analysis-req.md` (MKD-002): 신규/기존 컬러 구분에 이 STD list 사용
- `MKD__dev-chart-sp27.md` (MKD-008): 개발차트의 COLOR STD 컬럼 = 이 STD 기준
- `INT__ax-survey.md` (INT-006): PENDING/STD 차트 구조 언급
- `RPT__ax-priority-report.md` (RPT-001): 마스터코드 체계 = STD 기반

---

## 🆕 2026-04-29 PDF 풀스캔 (MK STD list 양식 정밀 분석) ★★★ 중대 정정

### 분석 배경
xlsx Python 분석은 Sheet1을 **"80행 × 3컬럼"**으로 표시 — 셀 색상/병합/실제 컬럼 헤더를 인식하지 못해 잘못 추출한 것.
PDF 변환 후 확인: 실제 Sheet1은 **10컬럼 × 142페이지(수천 행)** 의 대규모 STD 이력 장부.

### 1) ★ Sheet1 진짜 구조 — 10컬럼 (3컬럼 ❌)

```
┌──────┬────────┬───────────┬──────┬──────────┬──────────┬────────┬──────────┬──────────┬──────┐
│ DATE │ SEASON │ ITEM NAME │COLOR │ Submit   │ Approval │ Trial #│ Approval │ Approval │ MILL │
│      │        │           │      │ date     │ date     │        │ Code     │ Swatch   │      │
└──────┴────────┴───────────┴──────┴──────────┴──────────┴────────┴──────────┴──────────┴──────┘
  녹색헤더(메인)                                                                                     
```

| # | 컬럼 | 의미 |
|---|------|------|
| 1 | DATE | 등록일(YY-M-D 형식, 예: 17-12-26) |
| 2 | SEASON | Holiday'17 / FALL'18 / TRANS'19 / SP'19 / HO'18 / TR'20 / NATIONAL AD 등 |
| 3 | ITEM NAME | "MK SIG COATED TWILL SM(MAINLINE)" / "MK SIG COATED TWILL SM with outlet/off price backing" 등 매우 상세 |
| 4 | COLOR | BROWN / VANILLA / DAMSON-ROSE / OYSTER BASE W/BLACK LACE 등 (괄호 안에 base 색 명시 — "(base: NATURAL)") |
| 5 | Submit date | 제출일 (M/D 짧은 표기) |
| 6 | Approval date | 승인일 (또는 5/8 NeedsToMK KR meeting 같은 메모) |
| 7 | **Trial #** | "1st trial" / "3rd trial 'B' APPROVED" / "1st DTP trial option B" / "Market Sample Reference" 등 — **현업 자유 메모** |
| 8 | Approval Code | (대부분 빈칸) |
| 9 | Approval Swatch | (대부분 빈칸) |
| 10 | MILL | 공장명 또는 한국어 메모 ("carry over 풀어달라요 모두 신청 됨" 등) |

### 2) ★ 색상 코딩 (xlsx에서 손실됨)

| 색상 | 의미 | ERP 처리 |
|------|------|---------|
| 🟢 초록 헤더 | 컬럼 헤더 행 | 시각적 강조만 |
| 🟡 노랑 행 (대부분) | **승인된 STD** — 활성 카드 | `status = 'APPROVED'` 또는 `is_active = true` |
| ⬜ 흰색 행 | 미승인/대기/메모만 있는 항목 | `status = 'PENDING'` |
| 🔘 회색 행 | 특수 처리 — 사용 중지/대체 항목 (예: MK Sig Glossy coated twill BLACK/BROWN) | `status = 'OBSOLETE'` 또는 `replaced_by` |

### 3) ★ 실제 데이터 패턴 (PDF에서 확인)

```
17-12-26 │ Holiday'17 │ MK SIG COATED TWILL SM(MAINLINE)              │ BROWN    │ 4/12 │ 4/19 │ 3rd trial 'B' APPROVED
17-1-19  │ Holiday'17 │ MK Heritage Coated canvas                     │ ADMIRAL  │ 3/2  │ 3/7  │ 3/7 1st approved
17-1-19  │ Holiday'17 │ MK SIG COATED TWILL MD with outlet/off..      │ BLACK    │ 4/19 │ 4/19 │ 3rd trial 'B' APPROVED
17-1-19  │ Holiday'17 │ MK Sig Glossy coated twill                    │ BLACK/BR │      │      │ (회색 = obsolete)
17-1-19  │ Holiday'17 │ MK Heritage Coated canvas                     │ LT GREY  │ 4/27 │ 5/11 │ 5/11: 4th 'B' approved (old name: BLACK)
```

### 4) ★ ITEM NAME 변형 — 단일 ITEM에 30+ 변형 (매우 중요)

PDF에서 발견된 **단일 "MK SIG SM" 계열 변형**:

```
MK SIG COATED TWILL SM (MAINLINE)
MK SIG COATED TWILL SM with outlet/off price backing
MK SIG COATED TWILL MD (MAINLINE)
MK SIG COATED TWILL MD with outlet/off price backing
MK Heritage Coated canvas
MK Sig Glossy coated twill                          (사용중지)
MK SIG SM (MAINLINE)
MK SIG SM/CANVAS BACKING (face = MAINLINE 동일)
MK SIG SOFT UNLINED SM (MAINLINE)
MK SIG ULTRA THIN SM (MAINLINE)
MK SIG NEW LOGO SIZE
MK SIG LOGO on a smooth patent PVC (under glass)
MK SIG RUBBER TEXTURE SM-REGULAR WEIGHT
MK BIAGIO SEMI LUX EM MK PEBBLE PVC (MAINLINE)
MK SIG SM UNDERGLASS PVC
MK SIG LOGO on a smooth patent PVC (under glass)
MK SIG SEMI LUX SM/MD/XS
... (수십 개)
```

→ ERP `items` 테이블에 단순 "MK SIG SM"으로 저장하면 안 됨.
→ **풀 ITEM NAME** 그대로 보존 + `item_attributes` 분해 (base/backing/treatment/sub_line):

```sql
ALTER TABLE items
  ADD COLUMN base_construction VARCHAR(50),   -- "COATED TWILL", "PEBBLE PVC", "Heritage canvas"
  ADD COLUMN size_class        VARCHAR(20),   -- SM/MD/XS/EM
  ADD COLUMN backing           VARCHAR(50),   -- "outlet/off price", "CANVAS", "UNDERGLASS"
  ADD COLUMN sub_line          VARCHAR(20),   -- MAINLINE/OUTLET/SOFT UNLINED/ULTRA THIN
  ADD COLUMN special_feature   TEXT;          -- "with outlet/off price backing" 등 자유 표기
```

### 5) ★ COLOR 컬럼의 base 표기

```
PALE BLUE (base: ADMIRAL)
CITRUS (base: NATURAL)
PEACH (base: NATURAL)
BLACK/WHITE (=WHITE BASE with BLACK MK LOGO)
```

→ 컬러는 `display_color` + `base_color` 분리:
```sql
ALTER TABLE color_variants
  ADD COLUMN base_color   VARCHAR(50),    -- ADMIRAL, NATURAL
  ADD COLUMN logo_color   VARCHAR(50);    -- BLACK MK LOGO
```

### 6) ★ Trial # 컬럼 — 자유 메모, 정형화 필요

PDF에서 발견된 패턴:

| 패턴 | 예시 | ERP 매핑 |
|------|------|---------|
| `Nth trial` | "1st trial", "3rd trial" | `trial_number` INT |
| `option 'X'` | "option A", "option B-3", "option 'C'" | `option_code` VARCHAR(10) |
| `APPROVED` | "B APPROVED", "approved" | `is_approved` BOOL |
| `DTP trial` | "1st DTP trial option B" | `trial_type` ENUM('LDIP','DTP','FILM_PRINT') |
| `Film print method` | "1st trial by Film print method" | trial_type = 'FILM_PRINT' |
| `Market Sample Reference` | "Market Sample Reference" | `is_market_reference` BOOL |
| 한국어 메모 | "외형은 좋게 했음", "carry over 풀어달라요 모두 신청 됨" | `local_note` TEXT |
| 일자 prefix | "5/13: 3rd trial option A" | `trial_date` + 본문 |

→ 신규 테이블 또는 trial_history 정형화:
```sql
CREATE TABLE color_std_trials (
  id              UUID PRIMARY KEY,
  std_id          UUID REFERENCES color_standards(id),
  trial_date      DATE,
  trial_number    INT,                    -- 1, 2, 3...
  trial_type      VARCHAR(20),            -- LDIP/DTP/FILM_PRINT/MARKET_REF
  option_code     VARCHAR(10),            -- A/B/C/B-3
  is_approved     BOOLEAN,
  raw_note        TEXT,                    -- 원본 자유 메모 그대로 보존
  local_note      TEXT,                    -- 한국어 메모
  cnf_status      VARCHAR(50)              -- C&S option B-3 같은 보조 정보
);
```

### 7) ★ MILL 컬럼 — 한국어 메모가 자주 들어감

```
"carry over 풀어달라요 모두 신청 됨"           ← 캐리오버 사용 가능 요청 + 신청 완료
"Only approved for pre-buy, base color needs to be more saturated"  ← 영문 메모
"NEW MK 폼, 좋게 됨"                          ← 신규 MK 폼 + 양호 평가
"DTP trial with white logo adjustment (for review)"
```

→ MILL 컬럼은 **공장명**이 아닌 **자유 메모 박스**로 사용됨. 컬럼명은 MILL이지만 실제 의미는 `notes`.

### 8) ★ SEASON 코드 체계 (PDF에서 확인된 전체 목록)

```
Holiday'17, Holiday'18, FALL'18, FALL'19, SP'19, SP'19 MAINLINE, SP'19 PROJECTION,
TR'19, TR'20, TRANS'19, TRANS'20, HO'18, HO'19, FALL'19 OUTLET, FALL'19 for Footwear,
NATIONAL AD
```

→ 코드 체계:
- `Holiday'YY` = HO'YY (Holiday season)
- `FALL'YY` / `SP'YY` / `TR(ANS)'YY` = 정규 시즌
- `NATIONAL AD` = 광고 캠페인용
- `+ MAINLINE / OUTLET / PROJECTION / for Footwear` = 사업부 suffix

기존 `code_master.SEASON`에 다음 추가 필요:
- 시즌 코드 + sub_line(suffix) 조합 가능한 구조
- 또는 SEASON_BASE + SEASON_SUFFIX 두 컬럼

### 8a) ★★★ 2026-05-12 재정정 — Sheet1 실제 14컬럼 (PDF분석 10컬럼도 누락 4개)

운영 스크린샷 풀스캔으로 본 분석조차 누락한 4개 컬럼 발견. **녹색 헤더(메인) 10컬럼 우측에 추가 운영 컬럼 4개 존재**:

| # | 컬럼 | 예시값 | 의미 | ERP 매핑 |
|---|------|--------|------|---------|
| 11 | **스탠다드 공장전달** | "2/6 YS전달 오경배 차장님 경동" | 발송 일자 + 공장 코드 + 담당자(이름·직급) + 운송수단(경동/택배 등) | `color_standards.factory_delivery_log` TEXT (자유 메모) — 또는 정형화: `delivery_date + delivery_factory_code + recipient_name + recipient_title + courier_method` |
| 12 | **Extra cutting 발송현황** | "2/25 MK발송(HB(30)+FTW(12))", "2/27 MK발송(M(10))" | 발송일 + 수신처(MK) + 카테고리별 수량 (HB=Handbag, M=Metallic, FTW=Footwear) | `color_standards.extra_cutting_history` JSONB `[{date, recipient, items:[{cat, qty}]}]` |
| 13 | **추가컨펌 코멘트** | "IVY AS DULLEST", "AS BLUEST" | 메인 Trial# 코멘트와 분리된 추가 컨펌 시 코멘트 | `color_standards.additional_approval_comment` TEXT |
| 14 | **STD 위치** | "MK SIG STD 6 - 40", "SOLID 1 - 23", "BIAGIO STD 1 - 21" | 실물 STD 보관 위치 (보관함 코드 - 슬롯 번호) | `color_standards.std_storage_code` VARCHAR(50) — 정형화: `storage_cabinet + slot_number` |

→ Trial# 자유 메모는 "1st trial"뿐 아니라 **"1st trial for carry-over"**, **"2nd trial for carry-over"** 같이 `for carry-over` suffix 빈번. §10 `color_std_trials.trial_type`에 `CARRY_OVER_TRIAL` 추가 필요.

**운영 시사점**:
- `extra_cutting_history`: MK 본사 발송 이력(샘플 수량 단위). VNP-006 Extra 20과 연관.
- `std_storage_code`: R12(Luffy, VN STD 보관) 또는 KR STD실 관리자 사용. 물리 위치 검색용.
- **위 4개 컬럼이 누락되면 운영팀이 화면에서 STD 보관 위치/Extra cutting 추적 불가 → 엑셀로 회귀.**
- D04c §1.1/D04e §5.1 모두 본 4개 컬럼을 누락. 마이그레이션 추가 필수.

### 9) 신규 발견 디테일 — 매우 중요

| # | 항목 | 기존 분석 | PDF 재분석 |
|---|------|---------|-----------|
| 1 | **Sheet1 컬럼 수** | **3컬럼** | **10컬럼** ← 분석 자체가 잘못됨 (2026-05-12 추가: **실제는 14컬럼**) |
| 2 | **Sheet1 행 수** | 80행 | **142페이지 × 약 50행/페이지 = 약 7,000행 STD 이력** |
| 3 | DATE 컬럼 | 미언급 | YY-M-D 형식 (예: 17-12-26) |
| 4 | SEASON 컬럼 | 미언급 | 16+ 시즌 코드 |
| 5 | Submit/Approval date 분리 | 미언급 | 2개 별도 컬럼 |
| 6 | Trial # 자유 메모 | "Skylar 코멘트" 1개로 단순화 | 정형화 가능한 N개 패턴 |
| 7 | Approval Code/Swatch | 미언급 | 2개 컬럼 (대부분 빈칸 — 향후 사용 예정) |
| 8 | MILL 컬럼 = 자유 메모 | 미언급 | 컬럼명 ≠ 실사용 |
| 9 | 노랑/회색/흰색 행 의미 | 미언급 | 승인/사용중지/대기 상태 표현 |
| 10 | COLOR base 표기 | 미언급 | "PALE BLUE (base: ADMIRAL)" 패턴 |
| 11 | ITEM NAME 변형 | OUTLET/TROLLY 등만 | 30+ 정밀 변형 (backing/treatment/sub_line) |
| 12 | Skylar 코멘트 | "Sheet1 col2" | 실제로는 별도 시트(comments?)일 가능성 — 재확인 필요 |

### 10) ★ ERP 설계 대폭 보완

```sql
-- color_standards 완전 재설계
DROP TABLE IF EXISTS color_standards CASCADE;
CREATE TABLE color_standards (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  registered_date     DATE NOT NULL,                -- DATE
  season_code         VARCHAR(20) REFERENCES code_master,  -- Holiday'17, FALL'18 등
  season_suffix       VARCHAR(30),                  -- MAINLINE/OUTLET/PROJECTION/for Footwear
  item_id             UUID REFERENCES items(id),
  item_name_full      TEXT NOT NULL,                 -- 풀 ITEM NAME 보존 (정정 후 분해된 데이터와 함께)
  color_id            UUID REFERENCES color_variants(id),
  color_name_full     VARCHAR(100) NOT NULL,         -- "PALE BLUE (base: ADMIRAL)"
  base_color          VARCHAR(50),
  submit_date         DATE,
  approval_date       DATE,
  current_trial_no    INT,
  current_trial_note  TEXT,                          -- "3rd trial 'B' APPROVED"
  approval_code       VARCHAR(50),
  approval_swatch_url TEXT,                          -- Storage 이미지
  status              VARCHAR(20),                   -- APPROVED/PENDING/OBSOLETE/MARKET_REF
  notes               TEXT,                           -- MILL 컬럼 (자유 메모)
  -- 메타
  created_at          TIMESTAMPTZ DEFAULT now(),
  updated_at          TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_color_std_item_color ON color_standards(item_id, color_id);
CREATE INDEX idx_color_std_status ON color_standards(status);
CREATE INDEX idx_color_std_season ON color_standards(season_code, season_suffix);
```

### 11) 화면 구현 시사점 (D09 Screen 11/12 보완)

- **STD 마스터 조회**: `/development/std-list`
  - 10컬럼 그리드 (TanStack Table) + 색상 행 강조 (yellow/gray/white = 상태별)
  - 시즌/아이템/컬러/상태 필터
  - 행 클릭 → 상세 모달 (trial 이력 + Approval Swatch 이미지)
- **STD 등록 폼**: 10컬럼 입력 (DATE 자동 / season dropdown / item search / color search / trials 자유 입력)
- **C/O(carry-over) 자동 감지**: 같은 ITEM × COLOR가 다른 SEASON으로 다시 등록 → C/O 표시
- **너무 오래된 STD 알림**: registered_date > 5년 + status='APPROVED' → "too old, please submit new" 알림 (Skylar 패턴)
- **ITEM NAME 변형 자동 인식**: 입력 시 base_construction/backing/sub_line 자동 분해 (정규화 엔진 활용)

### 12) ★ 작업 우선순위

이 발견은 **D04(스키마)/D07(필드매핑)/D09(Screen 11)** 모두에 영향:
1. F-3 단계에서 D04 §6 development 도메인 보완 (color_standards 풀 컬럼)
2. D07 §X에 STD list 10컬럼 매핑 추가
3. D09 Screen 11 보완 — 기존 색상 트라이얼 화면 외에 **STD list 전용 화면** 신규 필요
4. F-4 (IMPL04) 단계에서 현재 구현 중인 dev/quality 모듈 점검 — STD 데이터 모델이 제대로 반영되었는지

