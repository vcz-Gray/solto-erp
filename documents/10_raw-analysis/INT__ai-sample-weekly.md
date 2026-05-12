# INT-007: AI-SAMPLE용 (MK Weekly 양식).xlsx

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/인터뷰/AI-SAMPLE용 (MK Weekly 양식).xlsx |
| 형식 | MK 위클리 실제 데이터 파일 (AI 분석 샘플용으로 제공) |
| 시트 수 | 66개 |
| 역할 | MK 오더 전체 이력의 마스터 파일 — 모든 파생 파일의 원천 |
| 참고 | 이 파일이 실제 위클리 구조 분석의 핵심 |

---

## 시트 구조

### 시즌별 시트 명명 패턴
```
[시즌코드][연도] [공장코드]

시즌코드:
  F = Fall (가을)
  T = Transition/Holiday
  S = Spring/Summer (봄/여름)
  R = Resort
  H = Holiday

공장코드:
  W   = 유성 (Yusung)
  M   = 씨원 (C1/Siwon)
  S   = 씨앤에스 (CNS)
  CHINA = 중국 공장
  VIETNAM = 베트남 (별도 구조)

예시: F26 W = Fall 2026, 유성 공장
```

### 특수 시트 목록
| 시트명 | 역할 |
|--------|------|
| `입고지 정보` | SP별 한국 입고 창고 주소/담당자/장치장코드 마스터 |
| `AIR P.P` | 항공 선불(Prepaid) 긴급 출고 관리 |
| `콜아웃&출고지연` | 불량/납기지연 클레임 이력 (1,410행) |
| `3자 가공` | 3자 가공 출고 내역 |
| `보상건` | 보상 출고 건 |
| `★FORTRESS 보상★` | FORTRESS 그룹 보상 건 |
| `보상 출고` | 보상 출고 이력 |
| `Sheet1` | 빈 시트 |

---

## 메인 시트 컬럼 구조 (F26 W 기준, 32컬럼)

| # | 컬럼명 | 타입 | 예시값 | 설명 |
|---|--------|------|--------|------|
| 0 | TYPE | 문자 | HB / FW | 핸드백(HB) / 풋웨어(FW) |
| 1 | FACTORY NAME | 문자 | CNDEGRE INTERNATIONAL | SP명 |
| 2 | PO# | 문자 | ISO26003 | SP가 발행한 PO번호 |
| 3 | MK ARTICLE NAME | 문자 | MK SIG SM | 아이템명 |
| 4 | MATERIAL COLOR | 문자 | BLACK/BLACK | 컬러 |
| 5 | Q'ty | 숫자 | 2460 | 오더 수량(m) |
| 6 | Actual ship Q'ty | 숫자 | 2454 | 실출고 수량(m) |
| 7 | Open Q'ty | 숫자 | 0 | 미출고 잔여 수량 |
| 8 | UNIT OF MEASURE | 문자 | M | 단위 (항상 미터) |
| 9 | PO ISSUED DATE | 날짜 | 2026-02-02 | PO 발행일 |
| 10 | 업체 납기 | 날짜 | 2026-03-23 | 바이어 요청 납기일 |
| 11 | 공장 납기 | 날짜 | 2026-03-23 | 공장 확정 납기일 |
| 12 | SUPPLIER ACTUAL ETD | 날짜 | 2026-03-23 | 공장 실제 출고예정일 |
| 13 | INVOICE# | 문자 | ST-26-K267 | 인보이스 번호 |
| 14 | PI 발송여부 | 문자 | O | O=발송완료, 공란=미발송 |
| 15 | MATERIAL PAYMENT TERMS | 문자 | FOB | 결제조건 |
| 16 | (Selling) Unit Price | 숫자 | 15.1 | 판매단가(USD) |
| 17 | (Selling) Total amount | 숫자 | 37055.4 | 판매금액(USD) |
| 18 | (Buying) Unit Price | 숫자 | 13.02 | 매입단가(USD) |
| 19 | (Buying) Total amount | 숫자 | 31951.08 | 매입금액(USD) |
| 20 | SHIP TO DESTINATION | 문자 | CAMBODIA / HK / INDIA | 목적지 |
| 21 | SHIP TO METHOD | 문자 | SEA / AIR / COURIER / LAND | 운송 방식 |
| 22 | COMMENTS | 문자 | 02/05 : 납기 변경 | 날짜별 변동이력 (비정형) |
| 23 | DIVISION | 문자 | OUTLET / MAINLINE / CUTUP | 사업부 구분 |
| 24 | ETD | 날짜 | 2026-03-11 | 실 ETD |
| 25 | 바잉엔셀링 여부 | 문자 | O | O=B&S 반영완료 |
| 26 | DEVELOPMENT STATUS | 문자 | - | 개발 상태 |
| 27 | PHYSICAL TEST RESULT | 문자 | PASS / FAIL | 물리 테스트 결과 |
| 28 | PHYSICAL TEST COMPLETED DATE | 날짜 | - | 물리 테스트 완료일 |
| 29 | CHEMICAL TEST SAMPLE SUBMIT DATE | 날짜 | - | 화학 테스트 샘플 제출일 |
| 30 | CHEMICAL TEST RESULT | 문자 | PASS / FAIL | 화학 테스트 결과 |
| 31 | CHEMICAL TEST COMPLETED DATE | 날짜 | - | 화학 테스트 완료일 |

---

## VIETNAM 시트 — 추가/다른 컬럼 (31컬럼)

일반 시트 대비 차이점:
| 추가 컬럼 | 위치 | 내용 |
|---------|------|------|
| SEASON | col0 | 시즌명 명시 (FALL26 등) — 일반 시트에는 없음 |
| # PRODUCTION WEEKS | col13 | 생산 주수 자동 계산 (입력 금지) |
| SIMONE PDT MONTH | col22 | 시몬느 PDT(Product Development Team) 월별 관리 |

VIETNAM 시트 특이사항:
- 목적지: CAMBODIA를 통해 LAND(육로)로 베트남 공장 출고
- V코드 인보이스 사용: `ST-26-V202`
- 콜럼 구조 약간 다름

---

## 인보이스 번호 형식 최종 확인

| 예시 | 의미 |
|------|------|
| ST-26-K267 | SOLTO 2026 한국 공장(K) 267번째 |
| ST-26-V202 | SOLTO 2026 베트남(V) 202번째 |
| ST-25-G463 | SOLTO 2025 거래명세표(G) 463번째 |

---

## 특수 시트 상세

### 입고지 정보 (6컬럼, 약 50행) ★ 마스터 데이터
| 컬럼 | 내용 |
|------|------|
| FACTORY NAME | SP명 |
| DESTINATION | 출발 국가/도시 |
| SHIP MODE | SEA / AIR |
| 입고지 | 한국 입고 창고 주소 + 담당자 + 장치장코드 |

- 물류 회사별 창고: (주)글로벌로지텍, 동서콘솔, (주)동영로지스틱스, 하나로TNS, AWOT GLOBAL 등
- 항공: AWOT GLOBAL 공항 입고지 (인천공항물류센터)
- 해상: 부산/창원 신항 CFS 창고들

### 콜아웃&출고지연 (18컬럼, 약 1,410행)
| 컬럼 | 내용 |
|------|------|
| 시즌 | F25, R26 등 |
| 공장명 | YS=유성, C1=씨원 |
| 업체명 | SP명 |
| PO# | PO번호 |
| 아이템 | 아이템명 |
| 칼라 | 컬러 |
| 수량 | 오더 수량 |
| **보상수량** | 불량으로 보상된 수량 |
| PO 받은 날짜 | |
| 출고일 | 실제 출고 |
| **콜아웃 날짜** | 클레임 제기일 |
| **보상분 출고일** | 보상 출고 완료일 |
| 목적지 | 국가 |
| 쉽모드 | AIR PP / NSE / 참좋은날 등 |
| **발생된 비용** | 원화(₩) — 콜아웃 처리 비용 |
| **납기 지연 또는 불량 여부** | 비고 텍스트 |
| 비고 1 | 추가 설명 |
| 비고 2 | Gmail 검색 링크 (이메일 추적용) |

### 3자 가공 (컬럼 동일)
- 가공 전/후 아이템 코드 동일 (코드 변경 없음)
- INVOICE# 에 G코드 사용: `ST-25-G463` (거래명세표)
- 특이사항: `"자재 솔토에 있음"` 코멘트 — 솔토 사무실에 자재 재고 있음 의미

### AIR P.P (긴급 항공 선불 출고)
- NSE, SPC 등 특수 운송 상태 코드 사용
- `"통관 비용"` 비고 — 항공 선불 시 통관비 발생
- AIR P.P = Air Prepaid (항공 선불로 비용 솔토 부담)

---

## 특수 값 코드 정리

| 코드 | 의미 |
|------|------|
| NSE | Not Shipped/출고 미완료 |
| SPC | Special (특수 처리) |
| AIR P.P | 항공 선불 출고 |
| TRIAL SAMPLE | 시험용 샘플 (소량) |
| CS/PP SAMPLE | Color Standard / Pre-Production 샘플 |
| O | 완료 (PI발송, B&S반영 등) |
| BOYOLALI | JS Corporation 인도네시아 공장 지역명 |
| TG1, TG2 | 시몬느 베트남 탄구엔(TG) 공장 1·2번 |
| VN(HAIPHONG) | STELLA 베트남 하이퐁 공장 |

---

## 발견된 특이사항

### 1. Selling/Buying 이중 단가
- Selling = SP에 청구하는 가격 (솔토 매출)
- Buying = 공장(유성/씨원/씨앤에스)에서 매입하는 가격
- 차액 = 솔토의 마진
→ B&S(Buying & Selling) 파일이 이 두 가격 기반

### 2. SIMONE 목적지 세분화 확인
- SIMONE V.TG1 = 베트남 탄구엔 1공장
- SIMONE V.TG2 = 베트남 탄구엔 2공장
- SIMONE V.LA = 베트남 롱안(Long An) 공장
- SIMONE INN = 인도네시아 공장
→ 시몬느는 단일 SP이지만 복수 납품처 존재

### 3. 콜아웃 Gmail 링크 보존
- 비고2 컬럼에 Gmail 검색 URL 저장
- 클레임 근거 이메일 바로 접근 가능
- ERP에서 클레임 건에 이메일 링크 연결 필요

### 4. 3자 가공 G코드 인보이스
- 3자 가공 건은 G코드 발행 (거래명세표)
- JS CORPORATION 인도네시아 공장에 재료 보내서 가공 후 최종 SP로 출고

### 5. 공장 코드 확정
- W = 유성 (YUSUNG)
- M = 씨원 (C1/SIWON)
- S = 씨앤에스 (CNS) — AX설문에서 확인

---

## ERP 설계 시사점

1. **위클리 테이블 컬럼**: 32개 컬럼 + 시즌/공장 구분 → DB에서는 season + factory_code 필드로 분리
2. **Selling/Buying 이중 단가**: `order_lines` 테이블에 selling_price + buying_price 별도 컬럼
3. **PHYSICAL/CHEMICAL 테스트**: `tests` 테이블 별도 (submit_date, result, completed_date)
4. **B&S 반영 여부**: boolean 플래그 (`bs_synced`)
5. **PI 발송 여부**: boolean 플래그 (`pi_sent`)
6. **콜아웃 관리**: `callouts` 테이블 (보상수량, 발생비용, Gmail 링크)
7. **3자 가공**: `processing_orders` 테이블 (일반 오더 라인과 구분)
8. **AIR P.P**: 운송비 선불 처리 플래그 + 통관비 컬럼
9. **입고지 정보**: `partner_warehouses` 테이블 (SP + 운송수단 + 창고주소 조합)

---

## 타 파일과의 연결고리
- `MKO__weekly.md`: 실제 위클리 원본 파일 (더 상세한 분석 필요)
- `INT__erp-survey-mkorder.md`: 위클리 파생 파일들 (오더리스트, 라벨 등)
- `INT__ax-survey.md`: 위클리 변경이력 자동화, B&S Closed 기준
- `SHP__bs-format.md`: col25(바잉엔셀링 여부)와 연계
- `ACC__payments.md`: Selling/Buying 단가 → 물품대 연결
