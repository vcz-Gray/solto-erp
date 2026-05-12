# 솔토 비즈니스 프로세스 상세 분석

> 작성일: 2026-04-14  
> 기반 자료: 인터뷰1.txt, 인터뷰2.txt, ERP 설문(통합본), MK 오더팀 설문, AX 설문

---

## 1. 전체 사업 흐름

솔토의 핵심 사업 모델:

```
바이어 브랜드 (Coach / MK / KS)
    ↓ Projection (시즌 예상 수량) → 가오더
    ↓ PO 발행 (실제 확정 수량)
솔토 한국 본사 (수주 · 생산계획 · 서류)
    ↓ 생산발주
국내 공장 (유성씨앤에프 / 씨원케미칼 / 씨앤에스 / 진영엘이 / 선우테크)
    + FULIN (베트남)
    ↓ 원단 납품
가방·신발 제조 공장 (SP, 30여 개사)
  - 캄보디아: D'LUXE CAM, SUPERL-SIGLO, LUEN THAI, SIM, PARK
  - 인도네시아: SIMONE (TG1/TG2/INN), PUNGKOOK INDO, TBS, PT.QUEEN PACIFIC
  - 베트남: BL LEATHER, CY VINA, PUNGKOOK BENTRE, WELL GRACE
  - 필리핀: D'LUXE BATAAN, STELLA, SUPERL PH, MERIT FOCUS
  - 인도: KH EXPORTS, TANGERINE SKIES, BHARTIYA
  - 중국: DONGRUN, KWUN KEE, RONG SHENG, HUA QIANG
  - 홍콩: THE WELL, ELITE, SUPERL HK, D'LUXE HK
  - 방글라데시: YOUNGONE, VENTURA, KARNAPHU
    ↓
바이어 완성품 (가방, 신발) 생산
```

---

## 2. 브랜드별 오더 채널 구분

### MK (Michael Kors)
- 채널: MK 뉴욕 본사 이메일
- 오더 형태: PROJECTION 메일 → 각 SP로부터 PO (20~30종 다양한 양식)
- 특이사항:
  - SP별로 PO 양식이 완전히 다름 (표기법, 아이템명, 수량 단위 상이)
  - OUTLET / MAINLINE / CUTUP / VN / CHINA / MENS 등 Division 분리
  - 아이템명: MK SIG SM, MK SIG SEMI LUX SM, MK SIG MD 등 약어 조합
  - 컬러명: 텍스트 그대로 (영문, 예: BROWN, BALLET ROSE, BRIGHT CORNFLOWER 등)

### Coach
- 채널: ECV 시스템 (Coach 자체 B2B 시스템) 다운로드
- 오더 형태: Reservation(Blanket/MTO) → Allocation → 실제 RMPO
- 특이사항:
  - CM# 사용 (T-45431-56 등 Coach 자체 자재 코드)
  - P코드 사용 (컬러코드, P13772 등 — 모든 SP 공통 표준)
  - 4단계 오더 타입: VMI/Green Lantern → Prelim → LLT → Firm
  - 시즌 구조: FY27 FALL, FY27 SPRING 등 회계연도 기준

### Kate Spade
- Coach와 동일한 ECV 시스템
- 오더 구조도 Coach와 유사

---

## 3. 팀별 상세 워크플로우

### 3.1 MK 오더팀

```
① Projection 수신 (MK NY 이메일)
   → PROJECTION 파일 생성 (시즌/아이템/컬러별 예상 수량)
   
② 각 SP로부터 PO 수신 (이메일 첨부 또는 이메일 본문)
   → PO 형식이 SP마다 상이 → 수기로 아이템명/수량 파싱
   → 위클리 파일에 신규 행 추가:
     FACTORY NAME / PO# / MK ARTICLE NAME / MATERIAL COLOR / Q'ty /
     PO ISSUED DATE / 업체납기 / 공장납기 / DIVISION /
     Selling Unit Price / Buying Unit Price

③ 위클리 업데이트 후 파생 작업 (매일)
   - 유성 오더리스트 업데이트 (당일 변동분, 색상 표시)
   - 씨원 오더리스트 업데이트 (전체 누적 파일)
   - 씨앤에스 오더리스트 업데이트
   - PI 생성 (특정 SP에 발송) → VBA 매크로 부분 자동화 중
   - 업체별 파일 업데이트 (SP별 배분 크로스탭)
   - ALLOCATION 메일 발송 (전 SP에 배분 현황 공유)

④ 사장님 일일 보고
   - 당일 변동 수량 요약 (시즌별/카테고리별 집계)
   - 수동 작성 (1~2시간 소요)

⑤ 특수 케이스
   - 납기 변경 요청 (MK NY 이메일 수신 → 공장 협의 → 위클리 업데이트)
   - 콜아웃(불량 클레임): 검사수량/불량수량/교체수량 → 위클리 보상건 시트 추가
   - 취소(Cancellation): 위클리 색상 표시로만 구분 (회색 = 취소)

⑥ 시즌 마무리
   - 출고 완료 확인
   - 미출고 잔량(Open Q'ty) 정리
   - 다음 시즌 위클리 시트 생성
```

**핵심 파일:**
- `위클리.xlsx` — 마스터
- `업체별 파일.xlsx` — SP별 배분 뷰
- `씨원 오더리스트.xlsm` — 씨원 공장 발주 추적
- `유성 오더리스트.xlsx` — 유성 공장 발주 추적
- `PROJECTION.xlsx` — 시즌 예상 수량
- `PI.xls` — 판매 견적서
- `발주서.xls` — 구매 발주서
- `샘플 인보이스.xls` — 샘플 상업 송장
- `샘플 라벨.xlsx` — 샘플 배송 라벨
- `사장님 현황보고 파일.xlsx` — 일일 보고

---

### 3.2 코치 오더팀

```
① ECV 시스템에서 오더 다운로드
   → 솔토 위클리 양식에 재입력 (형식이 달라 수기 변환 필요)
   → 코치는 오더 타입이 다양: VMI/Prelim/LLT/Firm/Blanket/MTO

② Allocation 파일 관리
   - Reservation 수령 → Allocation 파일 생성
   - ML(Margin Left, 잔여 배분 가능 수량) 관리
   - 주간 기준으로 업데이트 및 SP에 배분

③ RMPO 확정 후 위클리 갱신
   - ECV 확정 PO → 위클리 연동
   - ML 재고 차감

④ 베트남 법인 공유
   - 매주 Weekly Production Schedule 파일을 VN Sales팀에 공유
   - VN이 이 파일을 기반으로 출하 추적 파일 업데이트

⑤ PI 발행 및 데일리 보고
   (MK와 유사한 구조)

⑥ ECV 특이사항
   - CM# 기반 (T-XXXXX-XX 형식, 코치 자체 자재 코드)
   - STPO (Solto Production Order) 번호 별도 관리
```

**핵심 파일:**
- `Weekly Production Schedule import template.xlsx` — 코치/KS 마스터
- `2025년도 오더 총 정리.xlsx` — 연간 시즌별 총정리
- `ORDER 현황보고.xlsx` — 데일리 사장 보고 + VN 공유

---

### 3.3 MK 개발팀

```
개발 4단계:
PROTO → 마켓샘플(MKT) → 가오더(Projection 단계) → 벌크

① PROTO 단계
   - 신규 도안 수신 → PSD 파일 검토 (도수/분판 정보 수동 추출)
   - 기존 유사 도안과 비교 (시즌별 개발차트 수동 탐색)
   - 필름 진행 (공장 발주)

② 마켓샘플(MKT) 단계
   - MK NY로 레퍼런스/컬러 트라이얼 발송
   - 발송 라벨 수기 생성 (컬러/Division/6장 출력)
   - MK NY 코멘트 수신 (이메일 이미지 첨부)
   - Approved/Rejected 수기 정리 → 개발차트 업데이트
   - 코멘트 영문 → 공장 전달용 정리

③ 컬러 스탠다드 단계
   - Approved 컬러 → STD(스탠다드) 차트 등록
   - STD 카드 발행

④ 벌크 단계
   - PO 수신 후 MKT SAMPLE CHART 정리
   - 신규/기존 컬러 구분 (재고 확인)
   - 공장 발주 (씨원/유성에 전달)

⑤ 지속 관리
   - 테스트 결과 (SGS 등) 차트에 입력
   - 샘플 납기 관리
   - FDS(Factory Detail Sheet) 파일 관리 (아이템별 가격·스펙)
```

**핵심 파일:**
- `FA26 MK development chart.xlsx` — 시즌별 전체 개발 이력
- `MK STD list.xls` — 컬러 스탠다드 차트
- `MK Market Sample Order List.xlsx` — 마켓샘플 차트
- `(From SP'26) MK SIG SEMI LUX SM.xls` — FDS 파일

---

### 3.4 코치 개발팀

```
① 신규 도안 수신 (AI/PSD 파일)
   - 포토샵 파일에서 도수(색상 수)/분판 정보 수동 추출
   - 도안 PDF 비교 (기존 개발건 수동 검색)

② 필름 진행
   - 도안 확인 → 필름 발주 (FULIN/VN으로 발송)
   - 필름 재고 관리 (INPUT/OUTPUT 추적)

③ 컬러 승인
   - FULIN 공장에서 색상 샘플 제작
   - P코드 기반 색상 관리 (Coach 표준)
   - 바이어(Coach NY) 승인 요청
   - Approved/Rejected 결과 → 차트 업데이트
   - STD 카드 발행 → PDT팀에 전달

④ 샘플 발송
   - 각 SP에 샘플 발송 (라벨 수기 생성, 인보이스 생성)
   - 베트남 법인으로 샘플 발송 (VN용 인보이스)
   - 쿠리어 Tracking# 별도 기록

⑤ 벌크 전달
   - 승인된 색상 → 오더팀에 단가 등록 (FDS 업데이트)
   - 벌크 컷팅 승인
```

---

### 3.5 출고팀

```
① 위클리 다음 주 오더 확인
   → 출고의뢰서 작성

② 포워더 부킹
   → 선적 가능 일정 확인 → SEA/AIR 부킹

③ 출하 서류 작성
   - Commercial Invoice (인보이스 번호: ST-YY-KXXX 또는 ST-YY-VXXX)
   - Packing List (롤 단위, 공장에서 실수량 확인 후 작성)
   - 거래명세표 (시몬느 등 특정 SP 요청)
   - Sales Contract (전사지 Film 발송 시)

④ 통관 및 수출 신고
   → HS Code 기재
   → 면장(수출 면허) 신청

⑤ B&S 리포트 입력
   - 출하 완료 후 B&S에 기록
   - DATE / INV NO / ITEM / Q'ty / Buying 단가·금액 / Selling 단가·금액

⑥ 특수 유형
   - 샘플 B&S (소량, 별도 시트)
   - 베트남 B&S (FULIN 경유, 별도 파일)
   - 전사지(PP FILM) 별도 관리
   - 보상 출고 (콜아웃 건)

⑦ 결제 추적
   - MK: 출고 후 60일 T/T
   - Coach: 출고 후 90일 T/T
   - 기한 도래 시 바이어에 송금 요청
```

**핵심 파일:**
- `위클리.xlsx` — 출하 스케줄 소스
- `BUYING AND SELLING 한국.xlsx` — 한국 B&S
- `BUYING AND SELLING 베트남.xlsx` — 베트남 B&S
- `물품대 복사본.xlsx` — 입출금 추적
- 시몬느 거래명세표, 풍국 출고예정 리스트 등

---

### 3.6 경리팀

```
① B&S 데이터 수집 (출고팀에서)
   → 매월 B&S 데이터 정리 (한국·베트남 분리)
   → 샘플/벌크 분리

② 물품대 관리
   - 매입처 지급 계획: 유성 / 씨원 / 선우 / FULIN
   - 매출처 입금 확인: Coach Inc, MK, KS, 각 SP
   - 결제 조건: 60일 T/T (MK), 90일 T/T (Coach)
   - FULIN 매입: 관세 등 추가 부담분 차액 관리

③ 자금 계획
   - 월별 예상 입금 / 지급 현황 집계
   - 미수금 (Due Date 도래 미입금) 관리

④ 인센티브 관리
   - 입출금_인센티브 관리 파일 별도 운영
   - 소계정 분류 작업 (월별 정산)
```

---

### 3.7 베트남 SALES팀

```
Step 1: KR 파일 수신 및 오더 입력
   - 한국 본사로부터 매주 Weekly Production Schedule 수신
   - 출하 파일(52컬럼)에 오더 데이터 입력
   - 브랜드별: Coach Shipment File / KS Shipment Schedule / MK VN Shipment Schedule

Step 2: Booking Request
   - 포워더에 선적 공간 예약
   - GW/CBM 계산 (박스 중량·부피)
   - CUT-OFF 날짜 관리

Step 3: Shipping Instruction (SI)
   - Booking과 동일 형식 + 실제 수량
   - 선적 지시서 발송

Step 4: 선적 서류 자동 생성 (Patrick 매크로)
   - Commercial Invoice
   - Packing List (FULIN 공장으로부터 상세 패킹 수신 후)

특수 관리:
   - 해외 선적 추적 (TRACKING OVERSEA SHIPMENT)
   - CUT OFF DETAILS 관리
```

---

## 4. 시즌 코드 체계

### MK 시즌
| 코드 | 의미 | 예시 |
|------|------|------|
| FALL/FA | 가을 시즌 | FA'26 = Fall 2026 |
| TRANS/T | 트랜지션(봄/가을 사이) | TRANS'26 |
| SPRING/SP | 봄 시즌 | SP'26 |
| RESORT/R | 리조트(겨울 리조트) | RESORT'26 |
| HOLIDAY/HO | 홀리데이 시즌 | HO'26 |

### Coach 시즌 (FY = 회계연도)
| 코드 | 의미 |
|------|------|
| FY27 FALL | 회계연도 27년 가을 (= 2026년 생산) |
| FY26 SPRING | 회계연도 26년 봄 |

### 원단 타입 코드
| 코드 | 의미 |
|------|------|
| W | WOVEN (직물 베이스) |
| M | MICROFIBER |
| S | SUEDE |
| CHINA | 중국 공장 납품 건 |
| VN | 베트남 법인 납품 건 |

---

## 5. 인보이스 번호 체계

```
ST - YY - K XXX
│    │    │  └── 순번 (001~999+)
│    │    └── K = 한국 출고, V = 베트남 출고
│    └── 연도 2자리 (26 = 2026)
└── SOLTO 고정

예시:
- ST-26-K126: 2026년 한국 출고 126번
- ST-26-V187: 2026년 베트남 출고 187번
- ST-26-K131: 필름(PP FILM) 포함 가능
```

---

## 5-1. 솔토 사업자 구분 — 개인사업자 vs 법인

> 인터뷰 직접 발언: *"저희가 회사가 개인 솔토가 있고 법인 솔토가 있거든요.  
> 저희 법인 솔토는 인보이스 아래에 '주 솔토'라고 써놔요.  
> 개인은 공란이에요. 이게 도착지 별로 나눠져 있거든요."*

### 구조

솔토는 **두 개의 사업자 등록**을 운영한다.

| 구분 | 명칭 | 인보이스 표기 | 비고 |
|------|------|------------|------|
| **법인** | 주식회사 솔토 | "주 솔토" | 대부분의 일반 출고 |
| **개인** | 개인사업자 솔토 | 상호 공란 | 특정 도착지 납품 건 |

### 실제 파일 증거
- `ST-26-K096 ... 개인.xlsx` — 파일명 자체에 "개인" 명시된 Sales Contract
- `VN COACH KS FILM.xlsx` — 내부 컬럼으로 **`법인/개인`** 구분 항목 존재

### ERP 처리 방식
- `shipments` 테이블의 `solto_entity` 필드: `CORPORATE` / `PERSONAL`
- 출고 입력 시 해당 도착지(SP)에 따라 **기본값 자동 설정** (마스터 데이터 확정 후)
- 인보이스 PDF 생성 시 `CORPORATE` → "주식회사 솔토" 출력, `PERSONAL` → 공란
- B&S 리포트, 서류 발행 모두 동일 구분 적용

> ⚠️ **Phase 0 확인 필요**: 어느 SP/도착지가 개인사업자 기준인지 경리팀과 출고팀에 리스트 확인 필요.

---

## 6. 가격 구조

```
[원가 구조]

Factory Price (공장 매입가)
    ↓ + Tooling Cost (기구비)
    ↓ + Surcharge (할증)
= SOLTO BASE PRICE
    ↓ 마진 추가
= SOLTO FINAL UNIT PRICE (FOB 기준)
    ↓ SP에 판매
= SP PRICE (SP가 솔토에 지불하는 가격)

DISCREPANCY = SP Price - Solto Final Price (차이 모니터링)

[B&S 기록]
- Buying Unit Price = Factory Price (유성/씨원/FULIN 매입가)
- Selling Unit Price = SOLTO FINAL UNIT PRICE (SP 판매가)
- Margin = (Selling - Buying) × Q'ty
```

---

## 7. 결제 조건 (Payment Terms)

| 거래 방향 | 결제 조건 | 비고 |
|----------|----------|------|
| Coach → 솔토 | T/T 90일 (출고 후) | FOB 기준 |
| MK → 솔토 | T/T 60일 (출고 후) | FOB 기준 |
| 솔토 → 유성/씨원 | 월별 정산 | 국내 거래 |
| 솔토 → FULIN | 별도 계약 | VN 법인 |

---

## 8. 특수 업무 유형

### 콜아웃 (Callout / Claim)
- SP가 불량 원단 발견 시 클레임 제기
- 검사수량 / 불량수량 / 교체 요청 수량 관리
- 위클리의 `보상건` 시트에 별도 관리
- 교체 출고 시 보상 출고로 B&S 기록

### 전사지 (PP Film)
- 인쇄 패턴 원단에 사용되는 필름
- FULIN 공장으로 발송 (Commercial Invoice + Packing List)
- 인보이스 번호 별도 체계 사용 가능

### 샘플 발송
- 개발팀: 바이어에 신제품 샘플 발송
- 오더팀: SP 요청에 의한 소량 샘플 발송
- 인보이스에 `*SAMPLE` 표기, HS Code 별도

### 3자 가공
- 위클리 내 별도 시트로 관리
- 솔토가 중간 가공 역할을 하는 특수 건
