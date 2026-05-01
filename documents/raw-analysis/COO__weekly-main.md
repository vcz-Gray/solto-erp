# COO-001: Weekly Production Schedule import template(SOLTO) - 솔토용 메인 데이터 정리파일.xlsx

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/코치 오더/데이터 추출관련/ (및 오더 정리관련/ 중복) |
| 역할 | **코치 오더 전체의 마스터 데이터 파일** — MK 위클리에 대응 |
| 시트 수 | 6개 |
| 데이터 규모 | SAMPLE: 1,499행 / 2020년~: 12,282행 |
| 참고 | 코치 시스템(RMS)에서 다운로드한 데이터를 재구성한 파일 |

---

## 시트 목록

| 시트명 | 행 수 | 컬럼 수 | 내용 |
|--------|-------|---------|------|
| Options | 36 | 7 | 드롭다운 옵션 마스터 (Month Plan, Late Reason, MaterialSubtype 등) |
| SAMPLE | 1,499 | 34 | 현재 진행 샘플+오더 (메인 데이터) |
| 2020년~ | 12,282 | 32 | 과거 오더 히스토리 (2020년~) |
| 카톡 | 570 | 26 | 카톡 보고 이력 (매주 금요일 오전 12시) |
| T-45431-56 CHALK | 13 | 26 | 특정 T-code 관련 상세 |
| ECV, DLUXE_E | 3 | 5 | D'LUXE 법인명 매핑 + SP 참고사항 |

---

## 컬럼 구조 (SAMPLE 시트, 34컬럼)

| # | 컬럼명 | 예시값 | 내용 |
|---|--------|--------|------|
| 0 | FG vendor | SIMONE (SIM-CAMBODI) | SP명 (FG=Finished Goods) |
| 1 | PO number | MPO2066115-CK23055 | 코치 시스템 PO# |
| 2 | **ML** | (값) | **Market Leftover** — 잔여 재고 표시 |
| 3 | Order Date | 2024-01-09 | 오더 접수일 |
| 4 | confirmed x-mill | 2024-01-19 | 공장 확정 출고일 |
| 5 | Actual ship date | 2024-01-24 | 실제 출고일 |
| 6 | Order Q'ty | 5 | 오더 수량(m) |
| 7 | Actual Shipped Q'ty | 5 | 실출고 수량 |
| 8 | Open Q'ty | | 미출고 잔여 |
| 9 | Unit | M | 단위 |
| 10 | LT | 6 | Lead Time (주?) |
| 11 | **CM#** | **T-83809-92** | **Coach Material Code (T-코드)** |
| 12 | Color | OBU CTYT LKKIMTI/LPK - P2 | 풀 컬러명 + P코드 |
| 13 | Description | 87.54CM CITY TOTE OBU SIG | 아이템 설명 (폭+제품명) |
| 14 | Invoice# | ST-24-V170 | 인보이스 번호 |
| 15 | Factory Price (US$) | 25.2 | 매입단가 (Buying) |
| 16 | Base Price (US$) | 30.6 | 판매단가 (Selling) |
| 17 | Tooling cost (US$) | | 금형/도구 비용 |
| 18 | Surcharge (US$) | | 추가요금 |
| 19 | Final Price (US$) | 30.6 | 최종 가격 |
| 20 | Total Order Value (US$) | 153 | 총 오더 금액 |
| 21 | Ship mode | SEA / AIR / LAND / COURIER | 운송 방식 |
| 22 | Plan month | MAY PLAN | 계획월 |
| 23 | Month plan details | 2024 MAY PLAN | 계획월 상세 |
| 24 | Intro & Blanket Details | 8/1 MAY Firm Plan | 도입/블랭킷 상세 |
| 25 | Item Code (PUNGKOOK & SIT) | V-BA / FABCOH0000633 | SP 아이템코드 / COACH fabric코드 |
| 26 | Order Priority | SP Chase | 오더 우선순위 |
| 27 | SP Request | 2023-01-09 | SP 요청 출고일 |
| 28 | Remarks (Order Revision) | DTP SAMPLE | 변경이력 메모 |
| 29 | TC# | 00159834 | Test Certificate 번호? 또는 Coach 내부코드 |
| 30 | **STPO** | STPO-23-771 | **SOLTO 내부 발주 PO번호** |
| 31 | PI | ○ | PI 발송 여부 (○=완료) |

---

## MK 위클리와의 구조 비교

| 항목 | MK 위클리 | 코치 위클리 |
|------|----------|-----------|
| 제품 식별 | MK ARTICLE NAME (자유 텍스트) | **CM# (T-코드)** — 체계적 |
| 컬러 | MATERIAL COLOR (짧은 텍스트) | Full Color Name + P코드 |
| 가격 구조 | Selling + Buying (2컬럼) | Factory + Base + Tooling + Surcharge + Final (5컬럼) |
| 시즌/배송 계획 | (없음) | Plan month + Intro & Blanket Details |
| 내부 PO | (없음) | **STPO** (STPO-YY-NNN) |
| Lead Time | (없음) | LT 컬럼 |
| ML (Market Leftover) | (없음) | **ML 컬럼** |
| SP 아이템코드 | (없음) | FABCOH######, V-BA 등 |

---

## SP 목록 (코치, 35개)

| SP명 (파일 표기) | 비고 |
|----------------|------|
| SIMONE (SIM-CAMBODI) | 캄보디아 |
| SIMONE VT (SIM-VIET TG) | 베트남 탄구엔 |
| PUNGKOOK BENTRE | 베트남 벤째 |
| PUNGKOOK INDO (PT.PUNGK) | 인도네시아 |
| PUNGKOOK MM | 미얀마 |
| DLUXE CAM (LUENTHAI CAM) | 캄보디아 (= Luenthai) |
| DLUXE BATAAN (DLX BAGS) | 필리핀 바탄 |
| DLUXE TARLAC (DLUXE HB-PH) | 필리핀 타를락 |
| SUPERL HK (SUPERL 2) | 홍콩 |
| SIGLO CAM (SUP-SIGLO CM) | 캄보디아 |
| MONTEREY (SUPERL PH-AA) | 필리핀 |
| ANGELES (SUPERL PH-AA) | 필리핀 |
| VENTURA CAM (VENTURA-WELL) | 캄보디아 |
| VENTURA BD (VENTURA LEAT) | 방글라데시 |
| STELLA IT-PERPETUAL | 인도네시아 |
| KH EXPORTS | 인도 |
| ELITE MM (UNI-ELITE EMC) | 미얀마 |
| FASHION FOCUS (MERIT FPH) | 필리핀 |
| GIGI MM | 미얀마 |
| THE WELL (SHENZEN SABR) | 중국 선전 |
| TBS (TBS GROU) | |
| TBS BD (TBS GROU) | 방글라데시 |
| CY VINA | 베트남 |
| TANGERINE SKIES | |
| MERAKI | |
| BHARTIYA | |
| YAMANI VN (YAM-DYNASTY) | 베트남 |
| YAMANI INDO (YAM-DYNASTY) | 인도네시아 |
| YOUNGONE BD (KARNAPHU) | 방글라데시 |
| BBK (EXPO) | |
| DERUII-SHEN | |
| JOINT WELL | |
| PARK CAM | 캄보디아 |
| SITOY HK | 홍콩 |
| SITOY INDO | 인도네시아 |

---

## Options 시트 (드롭다운 마스터)

| 카테고리 | 값 목록 |
|---------|--------|
| LateReason | Late PO, Late Approval, Late Pay, RMS Delay, SP Hold, New Add |
| MaterialSubtype | Logo Jacquard, Prints, PVC, PU/Coated Canvas, Other shell, Misc Shell, Asian Faille, Non logo, Polysatin, Prints lining, Other lining, Rayon webbing, Grossgrain, Acrylic, Logo Webbing, Label, Misc Woven Trim |
| Comment/Remark | Regular Plan, Preliminary Plan, PCR, Pilot, Special Project, LPLT, CPF |
| YesNO | YES, NO |

---

## ECV, DLUXE_E 시트 (법인명 매핑)

| 파일 표기 | 실제 법인명 |
|----------|-----------|
| D'LUXE GROUP LIMITED (CAM) | D'luxe international Co LTD |
| D'LUXE GROUP LIMITED (PH) | D'Luxe Bags Philippines, Inc. |
| D'LUXE GROUP LIMITED (BT) | DLX BAGS PHILS. INC. |

SP 참고사항: JS CORPORATION = "납기에 문제 있다고 컴플레인 들어온 건 아니면 confirmed x-mill 기준"

---

## 카톡 시트
- 매주 금요일 오전 12시 전에 파일 첨부로 단톡방에 보고
- 2019년부터의 카톡 보고 이력
- 570행 축적

---

## 발견된 특이사항

### 1. T-코드(CM#) = 코치 마스터코드
- `T-NNNNN-NN` 형식 (T + 5자리 + 2자리 품질코드)
- MK와 달리 바이어가 체계적 코드 부여 → Description 정규화 불필요

### 2. FABCOH코드 = Coach Fabric 코드
- `FABCOH0000633` 형식 → 코치 시스템 원단 ID
- SP별 아이템코드(V-BA, I-GB1 등)와 조합으로 식별

### 3. STPO = SOLTO 내부 PO
- `STPO-23-771 (item 2,129m)` — 발주서 파일(MKO-006)과 동일 체계
- 코치 위클리에 내부 PO# 직접 기재

### 4. 가격 5단 구조
- Factory Price → Base Price → Tooling cost → Surcharge → Final Price
- MK는 Selling/Buying 2단, 코치는 5단으로 세분화

### 5. Plan month / Intro & Blanket Details
- "8/1 MAY Firm Plan" = 8/1일에 MAY 확정 계획 수립
- "9/1 JUN Prelim" = 9/1일에 JUN 예비 계획
- Blanket = 바이어 예약 수량 체계

### 6. 12,282행 히스토리 (2020년~)
- 5년치 코치 오더 히스토리 보유
- ERP 마이그레이션 시 이 데이터 활용 가능

---

## ERP 설계 시사점

1. **코치 마스터**: `coach_material_master` — T-코드(CM#) + FABCOH 코드 + Description
2. **가격 5단**: `order_lines.factory_price, base_price, tooling_cost, surcharge, final_price`
3. **ML 컬럼**: `order_lines.is_market_leftover` (boolean) — ML 재고 우선 소진 로직
4. **STPO 연동**: 코치 위클리의 STPO = 공장 발주서 번호 → 자동 매칭
5. **Lead Time**: `order_lines.lead_time_weeks`
6. **카톡 보고 자동화**: 매주 금요일 → 위클리 기반 자동 보고 생성

---

## 타 파일과의 연결고리
- `MKO__weekly.md` (MKO-001): MK 위클리와 구조 비교
- `COO__rmpo.md` (COO-003): RMPO = 코치 시스템 원본 데이터
- `COO__sp-distribution.md` (COO-002): 업체별 파일
- `INT__ax-survey.md`: T-코드, P-코드, Coach/MK 차이점 확인
- `MKO__purchase-order.md` (MKO-006): STPO 번호 체계 확인

---

## 🆕 2026-04-29 PDF 풀스캔 (Coach Weekly SAMPLE 시트 정밀 분석)

### 분석 배경
xlsx Python 분석은 색상 코딩(Yellow/White/Pink/Gray)과 텍스트 강조(Red bold) 손실.
PDF 변환 후 첫 3페이지만 정밀 재확인 (전체 1,499행 중 약 200행).

### 1) ★ 행 색상 코딩 — 4가지 의미

| 색상 | 의미 | 빈도 | ERP 처리 |
|------|------|------|---------|
| 🟡 노랑 (대다수) | **활성 진행 중인 오더** — 주력 표시 | ~70% | `is_active = true` (기본) |
| ⬜ 흰색 | 완료/마감된 오더 또는 다른 상태 | ~25% | status별 분기 |
| 🔘 회색 | **NO BULK** — 벌크 미발생/취소 | 소수 | `bulk_status = 'NO_BULK'` |
| 🟢 그라디언트 (PO# 셀만) | "PN-...(AD-COH-..." 같은 **AD-COH 코드** | 산발 | `coa_code` 별도 컬럼 |

### 2) ★ 텍스트 색상 — 빨강 강조 패턴

| 위치 | 빨강 의미 |
|------|---------|
| **PO number 셀** | "PN-20240122-3157(AD-COH-850)" 같은 **AD-COH 변경 PO** — 추가/수정된 PO |
| **confirmed x-mill 셀** | 확정 출고일 — 단순 강조 (모든 행) |
| **Factory Price (US$)** | 특이값 ($16.00, $13.30, $14.80, $17.70 등 평균보다 비싸거나 변경된 단가) |
| **Base Price (US$)** | Factory Price와 함께 강조 — 대조 가능 |

→ ERP: 단가 변경/이상치 감지 시 자동 빨강 표시 (anomaly highlight)

### 3) ★ "NO BULK" 셀 처리

confirmed x-mill 컬럼에 "NO BULK" 텍스트 + 회색 배경:

```
ELITE MM 1800027211CCHTE C │ 8-Mar-24 │ NO BULK │ - │ - │ M │ 4W │ T-79788-88 │ ...
```

- Order Q'ty / Actual Shipped Q'ty 모두 비어 있거나 "-"
- 의미: 샘플만 진행, 벌크 발주 미발생
- ERP: `production_orders.status = 'NO_BULK'` 또는 `sales_orders.has_bulk = false`

### 4) ★ AD-COH 코드 — PO 변경 추적

```
PN-20240122-3157(AD-COH-850)
PN-20240208-3009(AD-COH-852)
PN-20240306-3060(AD-COH-865)
PN-20240307-3255(AD-COH-863)
PN-20240307-3321(AD-COH-857)
PN-20240307-3344(AD-COH-859)
PN-20240307-3345(AD-COH-857)
```

- AD-COH-### = **추가/변경 발주(Add Coach)** 코드
- 같은 AD-COH-857이 여러 PO에 부여됨 → **변경 그룹 ID** 역할
- ERP: `sales_orders.add_coh_code` 컬럼 + 같은 코드 그룹화

### 5) ★ 추가 발견된 LT(Lead Time) 패턴

```
LT 컬럼: 4W / 5W / 6W / 7W
```

- **W = 주(Week)** — 기존 분석은 단위 미언급
- 4W = 4주 / 5W = 5주 (Coach 표준) / 6W = 6주 / 7W = 7주
- 5W가 압도적 다수 (~70%) — Coach 표준 리드타임
- ERP: `lead_time_weeks` INT (4~7)

### 6) ★ Description 컬럼 — 폭(CM) + 등급 + 후처리

```
"10.6cm Lghtwght PVC"           ← 폭 + 두께/처리(Lightweight PVC)
"10.6cm Sig C Luxe Pebble"      ← 폭 + Coach 등급(Sig C Luxe) + 표면(Pebble)
"Softer1.15mm10.6cmS"           ← Softer + 두께(1.15mm) + 폭
"28.34CM LEOPARD S..."          ← 폭 + 패턴(LEOPARD)
"32CM CLASSIC CAMO..."          ← 폭 + 패턴(CAMO)
"4.96cm Diagonal H&C..."        ← 폭 + 패턴(Diagonal)
"27.6CM LIGHTNING H..."         ← 폭 + 패턴(LIGHTNING)
"Alpina Emboss Muska"           ← 표면(Alpina Emboss) + Muska 패턴
"SpCLuxePebbPV"                 ← Sp(Special) + C Luxe + Pebble + PV(PVC) 약어
```

→ 정규화 토큰 사전 보강 필요:
- 폭 단위: `cm` / `CM` / `mm` (혼용)
- 등급: "Sig C Luxe", "Lghtwght", "Softer"
- 표면: "Pebble", "Emboss", "Diagonal", "Alpina"
- 패턴: "LEOPARD", "CAMO", "LIGHTNING", "Muska"

### 7) ★ Color 컬럼 — Pantone(P####) 형식

```
"OBU CTYT LKKIMTI/LPK - P24134"
"SIGCTEXT BROWN/KAHKI - P13772"
"SIGCTEXT WALNUT - P24089"
"SIG TEXTURE CHARCOAL - P15164"
"SIG TEXTURE SAND - P17278"
"WALNUT/BOLD RED - P24259"
"WALNUT/OXBLOODNWOXB - P24175"
"OXBLOOD/NEW OXBLOOD - 61930"   ← P 없는 6자리 (구형 코드)
"BRWN KHKI/ANTLP BRWN - P24177"
"BRN/KHKI-BERRY - P14612"
"BLACK-001"                      ← 단순 코드
"KHAKI-KHA P1177"                ← KHA prefix
```

→ Pantone 코드 패턴:
- 신형: `- P#####` (5자리, P prefix)
- 구형: ` - #####` (5자리, P 없음 — 61930)
- ETC: `-001`, `KHA P1177` 등 변형

### 8) ★ Invoice# 컬럼 — V-코드 (베트남 출하)

```
ST-24-V170 / V202 / V422 / V260 / V428 / V427 / V445 / V754 / V288...
```

- 모두 ST-24-V### 형식 → **2024년 베트남(V) 인보이스**
- Coach 위클리 = VN 출하 위주 (FULIN → 직출)
- 같은 인보이스에 여러 라인 그룹화 (예: ST-24-V628, ST-24-V488 다수 행)

### 9) 신규 발견 디테일

| # | 항목 | 기존 분석 | PDF 재분석 |
|---|------|---------|-----------|
| 1 | 행 색상 코딩 (4종) | 미언급 | Yellow/White/Gray/Gradient 4종 의미 |
| 2 | "NO BULK" 셀 | 미언급 | 회색 배경 + 명시적 마커 |
| 3 | AD-COH-### 코드 | 미언급 | 변경 발주 그룹 ID |
| 4 | LT 단위 | "Lead Time (주?)" 추정 | "W" suffix 명시 (4W~7W) |
| 5 | 빨강 강조 패턴 | 미언급 | PO/Price 변경 표시 |
| 6 | Description 토큰 | 일부만 | 폭/등급/표면/패턴 4단계 |
| 7 | Pantone 신/구형 | 미언급 | P##### vs ##### 구분 |

### 10) ERP 설계 보완

```sql
ALTER TABLE sales_orders
  ADD COLUMN add_coh_code      VARCHAR(20),    -- AD-COH-857
  ADD COLUMN bulk_status       VARCHAR(20) DEFAULT 'BULK',  -- BULK/NO_BULK/SAMPLE_ONLY
  ADD COLUMN lead_time_weeks   INT,             -- 4/5/6/7
  ADD COLUMN row_status_color  VARCHAR(10);     -- YELLOW/WHITE/GRAY (시각적 상태)

ALTER TABLE color_variants
  ADD COLUMN pantone_code      VARCHAR(20),     -- P24134 / 61930
  ADD COLUMN pantone_legacy    BOOLEAN DEFAULT FALSE;  -- 5자리 구형 여부
```

### 11) 화면 구현 시사점 (D09 Screen 03 통합 위클리 보완)

- **행 색상 자동 매핑**: status → 행 배경색 자동 (yellow/white/gray)
- **AD-COH 그룹 펼침**: 같은 AD-COH 코드 묶어서 한 그룹 펼침/접힘 UI
- **NO BULK 마커**: confirmed x-mill 셀에 "NO BULK" 배지
- **단가 이상치 빨강**: 평균 ±20% 벗어나면 자동 빨강 강조
- **LT W suffix**: 입력/표시 모두 "5W" 같이 W 명시

