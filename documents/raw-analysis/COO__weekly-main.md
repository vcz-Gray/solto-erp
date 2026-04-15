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
