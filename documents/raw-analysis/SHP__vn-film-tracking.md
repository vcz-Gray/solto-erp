# SHP-020: VN COACH KS FILM.xlsx

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/출고/8. 전사지 인보이스,패킹리스트,contract file/VN COACH KS FILM.xlsx |
| 역할 | **전사지(PP Film) 마스터 추적 파일** — 인보이스/패킹/계약서 생성 원천 |
| 시트 수 | 9개 |
| 데이터 | VN FILM: 3,629행 (2018년~현재), 48컬럼 |

---

## 시트 목록

| 시트명 | 행 수 | 컬럼 수 | 내용 |
|--------|-------|---------|------|
| VN FILM (3) | 3,629 | 48 | **전사지 전체 오더 히스토리** (2018~현재) |
| Strategy stock qty | 8 | 28 | 전략 재고 수량 (안전재고) |
| 리스트 | 5 | 8 | 월별 발주/출고/재고 요약 |
| 2026.03 schedule | 38 | 26 | 2026년 3월 생산 스케줄 |
| 2026.02 schedule | 58 | 26 | 2026년 2월 스케줄 |
| 2026.01 schedule | 65 | 26 | 2026년 1월 스케줄 |
| 2025.12 schedule | 53 | 26 | |
| 2025.11 schedule | 78 | 26 | |
| 2025.10 schedule | 79 | 26 | |

---

## VN FILM (3) 시트 — 전체 컬럼 구조 (48컬럼)

### 거래 정보 (col0~14)
| # | 컬럼명 | 예시 | 내용 |
|---|--------|------|------|
| 0 | BRAND | COACH | 브랜드 |
| 1 | **법인/개인** | | **법인 or 개인사업자 구분** |
| 2 | Po Issue Date | 2018-05-11 | PO 발행일 |
| 3 | 작업일정 (Production schedule) | | 생산 스케줄 |
| 4 | X-mill Date | 2018-06-05 | 공장 출고일 |
| 5 | INV# | ST-26-K131 | 인보이스 번호 |
| 6 | SCHEDULE | | 스케줄 참조 |
| 7 | PO# | | PO 번호 |
| 8 | PI# | | PI 번호 |
| 9 | Unit price | 3.0 | 단가($) |
| 10 | **Total amount (원화)** | | **원화 금액** |
| 11 | Before unit price | | 이전 단가 |
| 12 | Total amount | | USD 금액 |
| 14 | 1st bulk film trial | | 1차 벌크 필름 트라이얼 |

### 제품 정보 (col15~20)
| # | 컬럼명 | 예시 | 내용 |
|---|--------|------|------|
| 15 | ROLL NO# | ST-1748 | 전사지 롤 번호 |
| 16 | Color# | 4 | 색상 도수 |
| 17 | PLAN | | Plan 구분 |
| 18 | ITEM | 10.6CM SIG C LUXE PEBBLE | 소재명 |
| 19 | COLOR | SIGCTEXT BROWN/KAHKI | 컬러 + P코드 |
| 20 | QTY | | 수량(m) |

### 운송/비용 (col21~24)
| # | 컬럼명 | 내용 |
|---|--------|------|
| 21 | SHIP MODE | AIR / SEA / COURIER |
| 22 | Remark | 비고 |
| 23 | Checking reservation, rmpo | 예약/RMPO 확인 |
| 24 | COURIER FEE | 택배비 |

---

## Strategy stock qty 시트 (안전 재고)

| ROLL NO# | Color# | ITEM | COLOR | Strategy stock QTY | priority | FL order qty |
|----------|--------|------|-------|-------------------|----------|-------------|
| ST-1748 | 4 | 10.6CM SIG C LUXE PE | SIGCTEXT BROWN/KAHKI | **40,000** | 1 | 3,950 |
| ST-2312 | 3 | 10.6CM SIG C LUXE PE | SIG TEXTURE CHARCOAL | **30,000** | 1 | 5,800 |
| ST-1934 | 4 | 10.6CM SIG C LUXE PE | SIG TEXTURE SAND | **30,000** | 2 | |
| ST-2312 | 3 | 10.6CM SIG C LUXE PE | SIGCTEXT WALNUT | | 2 | 1,450 |

→ **Strategy stock**: ROLL별 목표 재고 수준 (40,000m 등)
→ **priority**: 1=최우선, 2=차순위

---

## 리스트 시트 (월별 요약)

| 년도 | 월 | 발주수량 | 재고 출고분 | 발주 출고분 | 재고수량 |
|------|-----|---------|-----------|-----------|---------|
| 2025 | 10 | 154,750 | 3,445 | 144,650 | **10,100** |
| 2025 | 11 | 187,000 | 6,150 | 177,800 | **9,200** |
| 2025 | 12 | 152,600 | 6,350 | 139,350 | **12,750** |
| 2026 | 1 | 183,000 | 6,150 | 181,500 | **1,500** |
| 2026 | 2 | 115,800 | 2,650 | 110,300 | **6,000** |

→ **월 15~18만m 발주 규모** (전사지 단독)
→ 재고수량: 1,500~12,750m 변동 → 적정 재고 관리 중요

---

## 2026.03 schedule 시트 (월간 생산 스케줄)

| 발주일 | ROLL# | Color# | 시즌 | ITEM | Order qty | FL request qty | AIR | SEA |
|--------|-------|--------|------|------|----------|---------------|-----|-----|
| 2026-03-03 | ST-1748 | 4 | 26'JUN | 10.6CM SIG C LUXE | 28,000 | 15,450 | 20,000 | |
| | ST-1748 | 4 | 26'JUN | (PU) | | 8,700 | 8,000 | PU |
| 재고(stock) | ST-2503 | 2 | 26'JUN,JUL | 10.6cm Lghtwght | 재고(stock) | 1,500 | 1,500 | |

→ **필름컨펌차수**: 컬러 확정 차수  
→ **FL request qty**: FULIN 요청 수량  
→ **AIR/SEA/COURIER/STOCK**: 운송수단별 배분  
→ **priority**: 발주 우선순위  
→ **order x-mill date**: 공장 출고 목표일

---

## 발견된 특이사항

### 1. "법인/개인" 컬럼
- 인보이스 발행 시 법인 계좌 / 개인 계좌 구분
- SHP-017(개인) / SHP-018(법인) 두 가지 계약서의 구분 근거가 이 컬럼

### 2. 2018년부터 6년치 데이터 (3,629행)
- 전사지 오더 전체 히스토리
- ERP 마이그레이션 시 이 데이터 활용

### 3. Strategy stock = 안전 재고 40,000m
- ROLL ST-1748(BROWN/KAHKI) = 40,000m 안전 재고 유지 목표
- → 자동 발주 트리거 (재고 < 안전 재고 → 발주 알림)

### 4. 월 15~18만m 규모
- 전사지 사업 = 솔토의 주요 사업 중 하나
- 단가 $3/M → 월 $45~54만 규모

### 5. "재고(stock)" 행 = 기존 재고 출고분
- 신규 발주가 아닌 기존 재고에서 출고하는 건
- 발주수량 대신 "재고(stock)" 텍스트

### 6. FULIN 요청수량 ≠ 솔토 발주수량
- FL request qty: FULIN이 필요하다고 요청한 수량
- Order qty: 솔토가 선우테크에 발주한 수량
- 두 수량이 다를 수 있음 (재고 고려)

---

## ERP 설계 시사점

1. **`film_orders` 테이블**: 
   - BRAND, 법인/개인, PO Date, X-mill, INV#, PO#, PI#
   - Unit price(원화), Unit price(USD)
   - ROLL#, Color#, PLAN, ITEM, COLOR, QTY
   - SHIP MODE, COURIER FEE

2. **`film_strategy_stock` 테이블**: ROLL별 안전 재고 + priority → 자동 발주 트리거

3. **`film_monthly_summary` 뷰**: 월별 발주/출고/재고 자동 집계

4. **`film_schedule` 테이블**: 월별 생산 스케줄 (발주일, ROLL, 수량, 운송수단 배분)

5. **법인/개인 자동 구분**: 인보이스 생성 시 법인 or 개인 계좌 자동 선택

6. **인보이스/패킹/계약서 자동생성**: 이 파일 데이터 → SHP-017~019 문서 자동 생성

---

## 타 파일과의 연결고리
- `SHP__contract-personal.md` (SHP-017): 개인 계약서 → 이 파일의 "개인" 행
- `SHP__contract-corp.md` (SHP-018): 법인 계약서 → 이 파일의 "법인" 행
- `SHP__invoice-film-fulin.md` (SHP-019): 인보이스 → 이 파일에서 자동 생성
- `SHP__order-status.md` (SHP-011): 전사지 오더현황 = 이 파일의 요약 버전
- `INT__ai-needs.md` (INT-005): 전사지 5종 수량 / Connie 수량
