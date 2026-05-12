# MKO-001: MK 오더팀 - 위클리.xlsx

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/mk 오더/MK 오더팀 - 위클리.xlsx |
| 역할 | **MK 오더 전체의 마스터 데이터 파일** — 모든 파생 문서의 원천 |
| 시트 수 | 4개 (T26 시즌 스냅샷) |
| 대상 시즌 | T26 (Transition 2026) |
| 참고 | INT-007(AI-SAMPLE)과 구조 동일 — T26 시즌 + VIETNAM만 포함된 현재 운영 파일 |

---

## 시트 목록

| 시트명 | 행 수 | 컬럼 수 | 내용 |
|--------|-------|---------|------|
| VIETNAM | 529 | 31 | 베트남 직접 공급 오더 |
| T26 W | 1,309 | 32 | T26 유성(Yusung) 공장 오더 |
| T26 M | 1,264 | 33 | T26 씨원(C1/Siwon) 공장 오더 |
| T26 S | 1,258 | 32 | T26 씨앤에스(CNS) 공장 오더 |

> **참고**: AI-SAMPLE용 파일(INT-007)은 66개 시트(F25~F26 복수 시즌 + 특수 시트) 포함.  
> 실제 운영 위클리는 현재 진행 시즌만 유지하는 방식으로 보임.

---

## 컬럼 구조 상세

### 한국 출고 시트 공통 구조 (T26 W / T26 S — 32컬럼)

| # | 컬럼명 | 타입 | 예시값 | 비고 |
|---|--------|------|--------|------|
| 0 | TYPE | 문자 | HB / FW | 핸드백 / 풋웨어 |
| 1 | FACTORY NAME | 문자 | SIMONE CAMBODIA | SP명 |
| 2 | PO# | 문자 | 1251013-086 | SP 발행 PO번호 |
| 3 | MK ARTICLE NAME | 문자 | MK SIG SEMI LUX SM | 아이템명 |
| 4 | MATERIAL COLOR | 문자 | BLACK/BLACK | 컬러명 |
| 5 | Q'ty | 숫자 | 2460 | 오더 수량(m) |
| 6 | Actual ship Q'ty | 혼합 | 2454 / "AIR" / "12/15 요청" | 실출고 수량 또는 출고 상태 메모 |
| 7 | Open Q'ty | 숫자 | 6 | 미출고 잔여 수량 |
| 8 | UNIT OF MEASURE | 문자 | M | 항상 미터 |
| 9 | PO ISSUED DATE | 날짜 | 2025-10-13 | PO 수신일 |
| 10 | 업체 납기 | 날짜 | 2025-11-27 | SP 요청 납기 |
| 11 | 공장 납기 | 날짜 | 2025-11-27 | 공장 확정 납기 |
| 12 | SUPPLIER ACTUAL ETD | 날짜 | 2025-11-27 | 공장 실제 출고예정일 |
| 13 | IVOICE# | 문자 | ST-25-K1339 | 인보이스 번호 (오타: INVOICE#) |
| 14 | PI 발송여부 | 문자 | O | O=발송완료, 공란=미발송 |
| 15 | MATERIAL PAYMENT TERMS | 문자 | FOB / CNF | 결제/인도 조건 |
| 16 | (Selling) Unit Price | 숫자 | 15.1 | 판매단가(USD) |
| 17 | (Selling) Total amount | 숫자 | 37055.4 | 판매금액(USD) |
| 18 | (Buying) Unit Price | 숫자 | 13.02 | 매입단가(USD) |
| 19 | (Buying) Total amount | 숫자 | 31951.08 | 매입금액(USD) |
| 20 | SHIP TO DESTINATION | 문자 | CAMBODIA / HK / TG1 | 목적지 |
| 21 | SHIP TO METHOD | 문자 | SEA / AIR / COURIER | 운송 방식 |
| 22 | COMMENTS | 문자 | "10/29 : 납기 조정" | 날짜별 변동이력 (비정형) |
| 23 | DIVISION | 문자 | OUTLET / MAINLINE / CUTUP | 사업부 |
| 24 | ETD | 날짜 | 실 ETD | 실제 출발일 |
| 25 | 바잉엔 셀링 여부 | 문자 | O | O=B&S 반영완료 |
| 26 | DEVELOPMENT STATUS | 문자 | (비어있음 다수) | 개발 상태 |
| 27 | PHYSICAL TEST RESULT | 문자 | PASS / FAIL / x | 물리 테스트 결과 |
| 28 | PHYSICAL TEST COMPLETED DATE | 날짜 | - | 물리 테스트 완료일 |
| 29 | CHEMICAL TEST SAMPLE SUBMIT DATE | 날짜 | - | 화학 테스트 샘플 제출일 |
| 30 | CHEMICAL TEST RESULT | 문자 | PASS / FAIL | 화학 테스트 결과 |
| 31 | CHEMICAL TEST COMPLETED DATE | 날짜 | - | 화학 테스트 완료일 |

### T26 M 차이점 (33컬럼 — ETD 컬럼 중복)
- col 13: IVOICE# (동일)
- **col 14: ETD (추가됨 — 중복 컬럼)**
- col 15~: PI 발송여부부터 이후 1칸씩 밀림
- col 25: ETD (중복 위치)
> T26 M 시트에만 ETD 컬럼이 2개 존재 → 데이터 입력 시 혼용 가능성 있음

### VIETNAM 시트 구조 (31컬럼)

| # | 컬럼명 | 차이점 |
|---|--------|--------|
| 0 | SEASON | **추가** — 시즌명 명시 (SPR26 등) |
| 5 | MATERIAL ORDER QUANTITY | Q'ty 대신 |
| 10 | SUPPLIER CONFIRMED ETD | 업체 납기 대신 |
| 11 | FACTORY REQUEST ETD | 공장 납기 대신 |
| 12 | SUPPLIER ACTUAL ETD | 동일 |
| 13 | # PRODUCTION WEEKS (DO NOT INPUT) | **추가** — 생산 주수 자동계산 |
| 16 | MATERIAL PRICE | **(Selling)/(Buying) 구분 없이 단일 가격** |
| 17 | TOTAL MATERIAL COST (DO NOT INPUT) | 자동계산 |
| 21 | INVOICE NUMBER | IVOICE# 오타 없음 |
| 22 | SIMONE PDT MONTH | **추가** — 시몬느 PDT 월 |
| 23-24 | DIVISION (중복) | DIVISION 컬럼 2개 존재 |
| 25 | PHYSICAL TEST SAMPLE SUBMIT DATE | 샘플 제출일 추가됨 |

---

## 실제 데이터 분석

### SP(공급업체) 목록

#### T26 W (유성 공장 담당 SP)
| SP명 | 비고 |
|------|------|
| AMPERSAND DESIGN | |
| CNDEGRE INTERNATIONAL | |
| DLUXE CAMBODIA | D'LUXE 그룹 |
| FMF MANUFACTURING | |
| FPF CORPORATION | |
| HQ FOOTWEAR (CAMBODIA) | |
| HQ FOOTWEAR (DONGGUAN) | |
| JINHUA AISHANG LEATHER GOODS | |
| JS CORPORATION | 3자 가공 (BOYOLALI 인도네시아) |
| JY LUX FOOTWEAR | |
| K H EXPORTS INDIA | KH EXPORTS |
| MERIT ASCENT | |
| MONTEREY MANUFACTURING PHILIPPINES | SUPERL 그룹 |
| POWER LOONG SHOES | |
| PROPERWELL VIETNAM | |
| PT.QUEEN PACIFIC SUKSESABADI | |
| PUNGKOOK | |
| RIVAL SHOES DESIGN | |
| SIGLO(CAMBODIA) | SUPERL 그룹 |
| SIMONE CAMBODIA | SIMONE 그룹 |
| SIMONE INN | SIMONE 그룹 (인도네시아) |
| SIMONE V.LA | SIMONE 그룹 (베트남 롱안) |
| SIMONE V.TG1 | SIMONE 그룹 (베트남 탄구엔1) |
| SIMONE V.TG2 | SIMONE 그룹 (베트남 탄구엔2) |
| STELLA INTERNATIONAL | |
| STELLA INTERNATIONAL (INN) | 인도네시아 |
| SUNGJIN INC | |
| SUPERL(CAMBODIA) | SUPERL 그룹 |
| TANGERINE SKIES | |
| THUAN PHAT SHOES COMPANY | = FUQING(CHINA) 별칭 |
| VENTURA LEATHERWARE | |
| VENTURA(HK) TRADING | |
| VICTORY INTERNATIONAL | |

#### VIETNAM 시트 추가 SP (한국 시트 미포함)
| SP명 | 비고 |
|------|------|
| BELT MASTER VN | 베트남 벨트 제조 |
| DLUXE HK | D'LUXE 그룹 HK |
| DONGGUAN LIDUO SHOES PRODUCTS | |
| FASHION FOCUS MFG. LTD | |
| FUJIAN HUAZENG SHOES TECHNOLOGY | |
| HUA QUIANG CAM | |
| HUA QUIANG DG | |
| STELLA INTERNATIONAL (SERCO) | |
| SUPERL(HONG KONG) LIMITED | SUPERL 그룹 HK |
| THE WELL LEATHERWARE | |
| ZHEJIANG JINHUA HUATAI TRAVELLING GOODS | |

### 아이템명 (T26 W 기준, 27종)

| 아이템명 | 특이사항 |
|---------|---------|
| MK SIG SM | 기본형 |
| MK SIG SM (50g nonwoven) | 50g 부직포 backing 추가 |
| MK SIG SEMI LUX SM | 유광 가공 |
| MK SIG SEMI LUX SM (50g nonwoven) | 유광 + 부직포 |
| MK SIG SEMI LUX MD | |
| MK SIG SEMI LUX XS | |
| MK SIG SEMI LUX XXS | |
| MK SIG MD | |
| MK NAPPA PU 0.9mm | 나파 PU |
| 1.6mm DBLSD MK SIG SM / NEW NAPPA PU BACKING | 양면(double-sided) |
| 1.6mm DBLSD MK SIG MD / NEW NAPPA PU BACKING | |
| 1.6mm DBLSD MK SIG SEMI LUX SM / NEW NAPPA PU BACK | |
| 1.8mm DBLSD MK SIG SM with SAFFIANO PVC | |
| METALLIC MK SIG SM | 메탈릭 |
| METALLIC MK SIG SM (50g nonwoven) | |
| ABSTRACT TIGER MK SIG PEBBLE PVC | 프린트 |
| GMMK95 SKETCHY MK PRIDE PEBBLE PVC | 프린트 |
| PAINTED FRUIT SM ON MK SIG SM | 프린트 |
| DBLSD FLOATER MK SIG SM | |
| DOUBLE SIDED SOLID SAFFIANO PVC | |
| SOLID MK PEBBLE PVC | |
| (기타...) | |

#### VIETNAM 시트 아이템명 (5종 — raw material 형식)
| 아이템명 | 의미 |
|---------|------|
| MK SOLTO SAFFIANO PVC 0.6mm | 사피아노 PVC 0.6mm |
| MK SOLTO SAFFIANO PVC 0.8mm | 사피아노 PVC 0.8mm |
| MK SOLTO SAFFIANO PVC 1.0mm | 사피아노 PVC 1.0mm |
| MK SOLTO CROSSGRAIN PVC 1.0mm | 크로스그레인 PVC 1.0mm |
| MK SOLTO METALLIC SAFFIANO PVC 0.8mm | 메탈릭 사피아노 PVC 0.8mm |

> **베트남 시트는 완제품 아이템명이 아닌 원자재(raw material) 명칭 사용**  
> 형식: `MK SOLTO [패턴] [소재] [두께]`  
> → 베트남 직접 공급 구조임을 나타냄

### 목적지 코드 정리

| 코드 | 실제 의미 |
|------|---------|
| CAMBODIA | 캄보디아 |
| HK | 홍콩 |
| INDIA | 인도 |
| INN | 인도네시아 (SIMONE INN) |
| BOYOLALI | 인도네시아 JS CORPORATION 공장 지역 |
| JAKARTA | 인도네시아 자카르타 |
| TG1 | 베트남 탄구엔 1공장 (SIMONE V.TG1) |
| TG2 | 베트남 탄구엔 2공장 (SIMONE V.TG2) |
| LA | 베트남 롱안 (SIMONE V.LA) |
| VN | 베트남 (일반) |
| VN(DANANG) | 베트남 다낭 |
| VN(HAIPHONG) | 베트남 하이퐁 (STELLA) |
| VN(HOCHIMINH) | 베트남 호치민 |
| CHINA | 중국 |
| BANGLADESH | 방글라데시 |
| PH | 필리핀 |
| PKIG | PUNGKOOK IG 공장 |
| PKS2-A | PUNGKOOK S2-A 공장 |
| BAROM | |
| Dominican | 도미니카공화국 |
| JS사무실 | JS CORPORATION 사무실 (국내?) |

### 결제 조건
| 값 | 의미 |
|----|------|
| FOB | Free On Board (가장 일반적) |
| CNF | Cost and Freight (C&F) |

---

## 발견된 특이사항

### 1. IVOICE# 오타 (컬럼명 오류)
- T26 W, T26 M, T26 S 모두 `IVOICE#` (I가 하나 빠짐)
- VIETNAM 시트는 `INVOICE NUMBER` (정상)
- → ERP에서는 `invoice_no` 로 통일

### 2. T26 M 시트 ETD 컬럼 중복
- col 14: ETD (중간 삽입)
- col 25: ETD (기존 위치)
- 두 ETD 컬럼이 동시 존재 → 어떤 게 실제 사용 중인지 확인 필요
- 사유 추정: 컬럼 삽입 시 기존 컬럼 삭제 미완료

### 3. Actual ship Q'ty 컬럼의 비정형 데이터
수량 값 외에 다음 텍스트가 혼재:
- `"AIR"` : 항공 출고 상태
- `"COURIER"` : 택배 출고
- `"DHL"` : DHL 특송
- `"12/15 요청"` : 출고 요청일 메모
- `"Holding"` : 출고 보류
- `"SKY WORLD"` : 물류사명?
- `"15일부터 출고가능"` : 메모
→ 수량 컬럼을 메모 용도로도 사용 중 → ERP에서는 수량/상태/메모 분리 필요

### 4. INVOICE# 한 행에 복수 값
- `"ST-25-K1339, ST-25-K1339"`처럼 복수 인보이스 번호 콤마로 연결
- 하나의 PO 라인이 분할 출고된 경우
→ ERP에서 1:N 구조 필요 (order_line → multiple shipments)

### 5. VIETNAM 시트 이중 DIVISION 컬럼
- col 23: DIVISION
- col 24: DIVISION (중복)
→ 불필요 중복, 실제 사용 컬럼 확인 필요

### 6. VIETNAM은 Selling/Buying 이중 가격 없음
- 한국 시트: (Selling) Unit Price + (Buying) Unit Price
- VIETNAM 시트: MATERIAL PRICE (단일)
→ 베트남 직공 모델에서는 B&S 구조 다름 (INT-006 AX설문 확인 필요)

### 7. 시즌 스냅샷 방식 운영 확인
- 이 파일: T26 시즌만 4개 시트
- INT-007 AI샘플: F25~F26 66개 시트 (복수 시즌 누적)
- 실제 운영: 현재 진행 시즌만 유지 → 완료된 시즌은 별도 보관 또는 삭제

---

## ERP 설계 시사점

1. **`order_lines` 테이블 핵심 컬럼**:
   - `season` (T26, F26 등)
   - `factory_code` (W=유성, M=씨원, S=씨앤에스)
   - `type` (HB/FW)
   - `sp_id` (SP 마스터 FK)
   - `po_number`
   - `article_id` (아이템 마스터 FK)
   - `color` (컬러명)
   - `qty_ordered`
   - `qty_shipped` (숫자만 저장)
   - `qty_open` (계산 필드)
   - `po_date`, `deadline_sp`, `deadline_factory`, `etd_actual`, `etd_confirmed`
   - `invoice_no` (복수 가능 → 별도 테이블)
   - `pi_sent` (boolean)
   - `payment_terms` (FOB/CNF)
   - `selling_unit_price`, `selling_total`
   - `buying_unit_price`, `buying_total`
   - `destination`
   - `ship_method`
   - `division` (OUTLET/MAINLINE/CUTUP)
   - `bs_synced` (boolean)
   - `development_status`

2. **`shipments` 테이블**: invoice_no 기준 별도 관리 (1:N with order_lines)

3. **`tests` 테이블**: physical + chemical test 결과/날짜

4. **Actual ship Q'ty 처리**: 텍스트 메모는 `shipping_note` 컬럼 분리, 수량만 `qty_shipped`에 저장

5. **VIETNAM 분리 모델**: MATERIAL_PRICE 단일 → B&S 없음 또는 별도 테이블

6. **컬럼명 정규화**: IVOICE# → invoice_no, ETD 중복 → 단일 컬럼

7. **시즌/공장 시트 구조 → DB**: `season` + `factory_code` 필드로 분리하여 단일 테이블에 통합

---

## 타 파일과의 연결고리
- `INT__ai-sample-weekly.md` (INT-007): 이 파일의 66시트 확장 버전 — 컬럼 구조 참조
- `MKO__sp-distribution.md` (MKO-002): 업체별 파일 — SP별 정산
- `MKO__factory-cwon.md` (MKO-003): 씨원 오더리스트 — T26 M 파생
- `MKO__factory-yusung.md` (MKO-004): 유성 오더리스트 — T26 W 파생
- `MKO__pi.md` (MKO-005): PI 파일 — PI 자동생성 원천
- `SHP__bs-format.md`: B&S 파일 — col25(바잉엔셀링) 연계
- `MKO__projection.md` (MKO-007): Projection — 위클리 수주 비교

---

## 🆕 2026-04-29 PDF 풀스캔 (MK 위클리 시각적 구조 정밀 분석)

### 분석 배경
xlsx Python 분석은 **6가지 행 색상 + 셀별 강조**의 의미를 손실. PDF로 시각 확인.

### 1) ★ 행 색상 코딩 — 6가지 의미 (Coach 4종보다 더 세분화)

| 색상 | 의미 | ERP 처리 |
|------|------|---------|
| 🟡 노랑 (대다수) | **활성 진행 중** — 주력 표시 | `is_active = true` |
| 🟢 연녹색 | **개발 단계** 또는 신규 추가 행 | `status = 'DEVELOPMENT'` |
| 🟠 오렌지 | **DLUXE CAMBODIA 그룹** 행 (특정 SP 강조) | SP별 컬러 자동 매핑 |
| 🟢 진녹색 | 다른 SP 그룹 (CASHCRE / FUKINGGI 등) | SP별 컬러 자동 매핑 |
| ⬜ 흰색 | 완료/마감/미사용 | `is_active = false` |
| 🔘 회색 | 보류/취소 | `status = 'HOLD/CANCELLED'` |

→ 한국 위클리는 **SP별로 행 배경색**을 자동 매핑하는 관행 — 특정 SP 그룹 시각적 식별.
→ ERP: SP 마스터에 `display_color` 컬럼 추가 → 위클리 행 자동 색칠.

### 2) ★ 셀별 강조 (xlsx에서 손실됨)

| 셀 | 강조 | 의미 |
|-----|------|------|
| Q'ty 셀 (일부) | 🟪 분홍/진홍 글자 | **수량 변경 알림** (이전 값 대비 증감) |
| Actual ship 날짜 셀 | 🟪 빨강 글자 | **납기 지연** (공장 납기 < 실제 출고일) |
| 공장 납기 셀 | 🟧 주황 배경 | 납기 임박 (D-3 이내) |
| SUPPLIER ACTUAL ETD 셀 | 🟪 빨강/회색 다중 | 변경 이력 표시 |
| (pink) 컬럼 (col 15) | 🌸 연분홍 헤더 | **사용자 정의 컬럼** (현장 메모용) |
| Comments 컬럼 | 🟧 주황 글자 | 중요 메모 ("10/29: 납기 조정" 등) |

### 3) ★ 신규 발견 — `(pink)` 빈 컬럼 = 사용자 메모 영역

PDF에서 헤더 행에 분홍 배경 + 빈 컬럼이 **2개** 발견됨:
```
SUPPLIER ACTUAL ETD │ (pink) │ 미 등록일 │ MATERIAL PAYMENT TERMS
                    └────────┘  ↑          ↑
                    사용자       사용자       정식 컬럼
                    임시 메모    임시 메모
```

기존 분석에는 누락됨. 이 컬럼들은:
- 컬럼 헤더 없음 (분홍 배경만)
- 사용자가 임의로 메모 추가하는 영역
- ERP: `custom_notes` JSONB 컬럼 또는 자유 메모 필드

### 4) ★ T26 W 헤더 32컬럼 풀 정밀 (PDF 확인)

```
TYPE | FACTORY NAME | PO# | MK ARTICLE NAME | MATERIAL COLOR | Q'ty | Actual ship | Open Q'ty | UNIT | OF Mois 
| PO 등록일 | 출하일 | 공장 납기 | SUPPLIER ACTUAL ETD | (pink) | 미 등록일 | MATERIAL PAYMENT TERMS 
| (Selling) Unit Price | (Selling) Total Amount | (Buying) Unit Price | (Buying) Total Amount 
| SHIP TO DESTINATION | SHIP TO METHOD | COMMENTS | DIVISION | STD | 미 인증 발송 여부 | DEVELOPMENT STATUS 
| PHYSICAL TEST RESULT | PHYSICAL TEST COMPLETED DATE | CHEMICAL TEST SAMPLE SUBMIT DATE 
| CHEMICAL TEST RESULT | CHEMICAL TEST COMPLETED DATE
```

기존 분석과 비교한 **신규 발견 컬럼**:
- col 9: **OF Mois** — 프랑스어 "Of Month" 또는 발주월 코드 (기존 분석 누락)
- col 10: PO 등록일 (기존 "PO ISSUED DATE"와 동일)
- col 14: **(pink)** — 비표시 사용자 메모 1
- col 15: **미 등록일** — MK 미등록 여부/일자 (한국어, 기존 누락)
- col 25: **STD** — STD 승인 여부 (기존 col 26 DEVELOPMENT STATUS와 분리)
- col 26: **미 인증 발송 여부** — MK 인증 미수령 발송 여부 (한국어, 기존 누락)

### 5) ★ STD / 미 인증 발송 여부 컬럼

신규 발견 — 매우 중요:
- **STD** 컬럼: 해당 컬러의 STD 승인 상태 (✓ / 공란 / "Pending")
  - MKD-006(MK STD list)와 자동 연결 — STD list에서 status=APPROVED인지 자동 체크
- **미 인증 발송 여부** 컬럼: STD 미승인 상태에서 발송했는지 여부
  - 위험 발송 추적 — CEO 보고용 KPI
  - ERP: `sales_orders.shipped_without_std` BOOL

### 6) ★ "OF Mois" — 신규 컬럼 (프랑스어/약어)

PDF 헤더에 "OF Mois" 표시. 추정:
- "Of Month" = 발주월 (예: "OCT" / "NOV" / "DEC")
- 또는 "Order Form Mois" = 월간 오더 폼

확인 필요. ERP: `order_month` VARCHAR(10) 또는 자동 계산 필드.

### 7) ★ "미 등록일" 컬럼 (한국어)

PDF에서 명시적으로 발견. 의미:
- "미(MK) 등록일" = MK 시스템에 등록된 날짜
- vs "PO 등록일" = SP가 PO 발행한 날짜
- 두 날짜의 갭 = MK 시스템 등록 지연 일수

ERP: `mk_registered_at` DATE.

### 8) 신규 발견 디테일

| # | 항목 | 기존 분석 | PDF 재분석 |
|---|------|---------|-----------|
| 1 | 행 색상 6종 | 미언급 | Yellow/연녹/오렌지/진녹/흰/회 (SP별 자동 매핑) |
| 2 | 셀별 강조 (분홍/빨강 글자) | 미언급 | 수량 변경/지연 자동 표시 |
| 3 | (pink) 빈 컬럼 2개 | 미언급 | 사용자 임시 메모 영역 |
| 4 | OF Mois 컬럼 | 미언급 | 발주월 코드 |
| 5 | 미 등록일 컬럼 | 미언급 | MK 시스템 등록일 (한국어) |
| 6 | STD 컬럼 | 미언급 | MKD-006과 자동 연동 |
| 7 | 미 인증 발송 여부 | 미언급 | 위험 발송 추적 KPI |
| 8 | DEVELOPMENT STATUS = 별도 컬럼 | 일부 | STD 컬럼과 분리됨 |

### 9) ERP 설계 보완

```sql
ALTER TABLE sales_orders
  ADD COLUMN of_mois              VARCHAR(10),    -- "OCT" / "NOV"
  ADD COLUMN mk_registered_at     DATE,            -- 미 등록일
  ADD COLUMN std_status           VARCHAR(20),     -- APPROVED/PENDING/MISSING
  ADD COLUMN shipped_without_std  BOOLEAN DEFAULT FALSE,  -- 미 인증 발송
  ADD COLUMN row_color_override   VARCHAR(10),     -- 사용자 정의 색상 (SP 기본 위에)
  ADD COLUMN custom_notes         JSONB;            -- (pink) 컬럼들 사용자 메모

-- SP 마스터에 시각적 컬러
ALTER TABLE business_partners
  ADD COLUMN display_color VARCHAR(10);            -- YELLOW/GREEN/ORANGE 등
```

### 10) 화면 구현 시사점 (D09 Screen 03 핵심 화면 보완)

- **SP별 행 색상 자동 매핑**: 위클리 표시 시 BP의 display_color로 자동 색칠
- **수량 변경 분홍 글자**: 직전 값과 비교, 변경 시 분홍 처리
- **납기 지연 빨강**: actual_etd > factory_deadline 시 빨강 글자
- **(pink) 사용자 메모 컬럼 2개**: 위클리에 자유 메모 컬럼 2개 노출
- **STD 자동 체크**: 컬러 입력 시 MKD-006 STD list 조회 → APPROVED 표시
- **"미 인증 발송" 경고**: STD 미승인인데 출하 진행 시 경고 모달
- **OF Mois 자동 계산**: PO 등록일 → 월 자동 추출
- **"미 등록일" 입력 UI**: PO 등록일 별도로 MK 등록일 추적

### 11) 작업 우선순위

D09 Screen 03 (통합 위클리)는 이미 38필드로 통합 설계됐으나:
- 기존 38필드에 위 6개 신규 컬럼 추가 필요 (OF Mois / 미 등록일 / STD / 미 인증 / pink ×2)
- 행 색상 자동 매핑 = SP 마스터 + 위클리 렌더링 함께 작업
- F-3 단계에서 D08 §2.2 통합 매핑표 보완
- F-4 단계에서 현재 구현된 weekly 화면 점검 (이 컬럼들 누락 여부)

