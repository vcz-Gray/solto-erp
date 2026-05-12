# 마스터 데이터 정의 — Description 정규화 전략

> 작성일: 2026-04-14  
> 핵심 과제: "Description 정규화가 0번 인프라 — 이게 해결되면 모든 자동화가 연쇄적으로 가능"  
> (출처: 솔토_AX_1순위_작업_보고.html)

---

## 1. 왜 마스터 데이터가 먼저인가

현재 상황:
- 동일한 원단이 SP마다 다른 이름으로 들어옴:
  ```
  SIMONE:    "MK SIG SEMI LUX SM"
  DLUXE:     "MK Signature Semi-Luxe Small"
  JS:        "MK SIG SEMI LUX SM (OUTLET BACKING)"
  SUPERL:    "SOLTO MK SIG SEMI LUX SM 1.2mm"
  ```
- 동일한 색상도 다르게 표기:
  ```
  "BROWN"  /  "DARK BROWN"  /  "DEEP BROWN"  /  "MDM BROWN"
  ```
- 내부적으로도 통일된 코드 체계 없음 → 자동화 불가

**해결 방법**: 아이템 마스터 + 컬러 마스터 + 매핑 테이블 구축

---

## 2. 아이템 마스터 코드 체계

### MK 브랜드 코드 설계

```
형식: MK - [라인] - [사이즈] - [옵션]

[라인]
  SIG     = Signature
  MG      = Mercer Grain  
  SF      = Saffiano
  CG      = Crossgrain

[사이즈]
  SM      = Small
  MD      = Medium
  LG      = Large
  XL      = Extra Large
  TOTE    = Tote

[옵션] (해당되는 경우만)
  SLX     = Semi Luxe (반광)
  LUX     = Luxe (광)
  PP      = PP Film / Transfer Print
  NW      = Non-Woven backing
  POP     = POP 패턴
```

**예시 매핑:**
| 내부 코드 | 풀네임 | SP별 표기 예시 |
|----------|--------|--------------|
| MK-SIG-SM | MK SIG SM | MK SIG SM / MK Signature Small / SOLTO MK SIG SM 1.2mm |
| MK-SIG-SEMI-SM | MK SIG SEMI LUX SM | MK SIG SEMI LUX SM / MK Sig Semi-Luxe SM / SEMI LUX SM |
| MK-SIG-MD | MK SIG MD | MK SIG MD / MK Signature Medium |
| MK-SF-1MM | METALLIC SAFFIANO PVC 1.0MM | MK SOLTO SAFFIANO PVC / SAFFIANO PVC 1.0mm |
| MK-CG-PVC | CROSSGRAIN PVC | CROSSGRAIN PVC / CG PVC |

### Coach 브랜드 코드

Coach는 이미 T코드 체계가 있으므로 **그대로 활용**.

```
형식: T-XXXXX-XX (바이어 기존 코드)

예시:
T-45431-56   Signature Canvas / PVC
T-89716-88   특정 PU 원단
```

**내부 코드 = T코드** (별도 솔토 코드 불필요)

단, 같은 T코드가 두께/가공에 따라 세분화되는 경우 메모 필드로 관리.

### Kate Spade
Coach와 동일 T코드 체계 사용. brand_id만 KS로 구분.

---

## 3. 컬러 마스터

### MK 컬러
- 코드 없음 → 텍스트 그대로 관리
- 대소문자 통일, 공백 정규화
- 유사 컬러 매핑:

| 대표 컬러명 | 동의어 목록 |
|-----------|-----------|
| BROWN | DARK BROWN, MDM BROWN, BROWN/GOLD |
| BLACK | BLACK/GOLD, JET BLACK |
| BALLET ROSE | BALLET, BALLET PINK |
| VANILLA | VANILLA CREAM, CREAM/VANILLA |
| BRIGHT CORNFLOWER | CORNFLOWER, B/CORNFLOWER |

### Coach/KS 컬러 (P코드)
```
형식: P + 5자리 숫자 (예: P25674)
유효 기간: 4시즌 (등록 시즌 포함)
재확인 시: 코드 유지 + 승인 날짜 갱신

매핑 예시:
P25674 = MTISIGNOSCPT GRN/BLK (공식 컬러명)
P13772 = CHALK (내부 사용 이름)
```

---

## 4. 거래처 마스터 (Partners)

### SP 목록 (납품처)

| 내부 코드 | 표시명 | 국가 | 별칭들 |
|----------|-------|------|-------|
| SIMONE_TG1 | SIMONE TG1 | 인도네시아 | SIM-TG1, SIMONE TANGERANG 1 |
| SIMONE_TG2 | SIMONE TG2 | 인도네시아 | SIM-TG2, SIMONE TANGERANG 2 |
| SIMONE_INN | SIMONE INN | 인도네시아 | SIM-INN, SIMONE INANAM |
| SIMONE_VN | SIMONE VN | 베트남 | SIM-VIET |
| DLUXE_BATAAN | D'LUXE BATAAN | 필리핀 | DLUXE BATAAN, DLUXE-BATAAN |
| DLUXE_TARLAC | D'LUXE TARLAC | 필리핀 | DLUXE TARLAC |
| DLUXE_CAM | D'LUXE CAMBODIA | 캄보디아 | DLUXE CAM, D'LUXE INT'L |
| DLUXE_HK | D'LUXE HK | 홍콩 | D'LUXE INTERNATIONAL |
| SUPERL_CAM | SUPERL CAMBODIA | 캄보디아 | SIGLO(CAM), SUPERL-SIGLO |
| SUPERL_PH | SUPERL PHILIPPINES | 필리핀 | SUPERL PH-AA |
| SUPERL_HK | SUPERL HK | 홍콩 | |
| PUNGKOOK_INN | PUNGKOOK INDONESIA | 인도네시아 | PT.PUNGK, PUNG KOOK INDO |
| PUNGKOOK_MM | PUNGKOOK MYANMAR | 미얀마 | PUNG KOOK MM |
| PUNGKOOK_BENTRE | PUNGKOOK BENTRE | 베트남 | PUNG-BEN TRE |
| KH_EXPORTS | K.H. EXPORTS | 인도 | KH EXPORTS INDIA |
| TANGERINE | TANGERINE SKIES | 인도 | TANGERINE SKIES PVT. LTD |
| BHARTIYA | BHARTIYA | 인도 | |
| GIGI_MM | MYANMAR GIGI | 미얀마 | GIGI, MYANMAR GIGI LEATHER |
| JS | JS CORPORATION | | JS |
| THE_WELL | THE WELL LEATHERWARE | 홍콩 | THE WELL |
| MERIT | MERIT FOCUS | 필리핀 | MERIT ASCENT |
| STELLA | STELLA | 필리핀 | STELLA IT |
| TBS | TBS INDONESIA | 인도네시아 | TBS IDN |
| PT_QUEEN | PT. QUEEN PACIFIC | 인도네시아 | PT QUEEN |
| WELL_GRACE | WELL GRACE | 베트남 | |
| VENTURA_CAM | VENTURA CAMBODIA | 캄보디아 | VENTURA-WELL |
| VENTURA_BD | VENTURA BANGLADESH | 방글라데시 | VENTURA LEAT |
| YOUNGONE | YOUNGONE BANGLADESH | 방글라데시 | KARNAPHU |
| POWER_LOONG | POWER LOONG SHOES | 중국 | |
| JY_LUX | JY LUX FOOTWEAR | 중국 | JY LUX |
| VICTORY | VICTORY | 중국 | |
| DONGGUAN_LIDUO | DONGGUAN LIDUO | 중국 | |
| JINJIANG | JINJIANG | 중국 | |
| RONG_SHENG | RONG SHENG | 홍콩 | |
| KWUN_KEE | KWUN KEE | 홍콩 | |
| ELITE_HK | ELITE | 홍콩 | |
| FMF | FMF MANUFACTURING | | FMF |
| PROPERWELL | PROPERWELL | 베트남 | |
| CY_VINA | CY VINA | 베트남 | CY-VINA |
| BL_LEATHER | BL LEATHER | 베트남 | |
| MERAKI | MERAKI | 베트남 | |
| LUEN_THAI | LUEN THAI | 캄보디아 | |
| PARK_CAM | PARK HANDBAG | 캄보디아 | PARK(CAM) |
| JOINT_WELL | JOINT WELL | 캄보디아 | |
| AMPERSAND | AMPERSAND | | |
| BELT_MASTER | BELT MASTER | | |
| PERPETUAL | PERPETUAL PRIME MFG. | 필리핀 | PERPETUAL PRIME |
| PT_YOUNG | PT YOUNG | 인도네시아 | |
| FASHION_FOCUS | FASHION FOCUS | 베트남 | |
| UNI_ELITE | UNI-ELITEEMC | 미얀마 | |
| NANTONG | NANTONG | 중국 | |
| FUQING | FUQING | 중국 | |
| XINGHAI | XINGHAI | 중국 | |
| ALPINE | ALPINE | | |
| STRONG_HEALTH | STRONG HEALTH | | |
| JINHUA | JINHUA AISHANG | 중국 | |
| BBK_EXPO | BBK EXPO | 인도 | |
| SIMONE_CAM | SIMONE CAMBODIA | 캄보디아 | SIM(CAM) |

> **참고**: 위 목록은 raw 파일에서 확인된 SP 기준. 실제 운영 전 현업(오더팀)과 함께 전수 검토 및 별칭 보완 필요.

### 생산 공장 목록

| 내부 코드 | 표시명 | 국가 | 유형 |
|----------|-------|------|------|
| YUSEONG | 유성씨앤에프 | 한국 | FACTORY |
| CWON | 씨원케미칼 | 한국 | FACTORY |
| CNS | 씨앤에스 | 한국 | FACTORY |
| JINYOUNG | 진영엘이 | 한국 | FACTORY |
| SUNWOO | 선우테크 | 한국 | FACTORY |
| FULIN | FULIN | 베트남 | FACTORY |

### 포워더 목록

raw 파일 분석 범위에서 포워더 업체명이 명시적으로 등장하지 않았음. 출고팀이 부킹하는 포워더 목록은 ERP 구축 전 출고팀 인터뷰를 통해 별도 확보 필요.

현재 파악된 정보:
- 한국 출고: 부산항 경유, SEA/AIR 혼합 사용
- 베트남 출고: 하이퐁항 경유 (FULIN → SP 직납)
- 일부 AIR P.P(선불 항공) 건이 위클리 별도 시트로 존재 (소량·긴급 건)

| 내부 코드 | 표시명 | 담당 루트 |
|----------|-------|---------|
| (추후 오더팀 인터뷰로 확보) | | |

---

## 5. SP 표기명 → 마스터코드 매핑 전략

### 자동 매핑 로직

```
Step 1: PO 파일 파싱 시 SP 이름 추출
Step 2: aliases 테이블에서 정확히 일치하는 항목 검색
Step 3: 없으면 Fuzzy Match (유사도 기반)
  - 90% 이상: 자동 매핑
  - 70~90%: "혹시 이 거래처인가요?" 확인 팝업
  - 70% 미만: 신규 거래처 등록 화면
Step 4: 사용자 확인 후 aliases에 추가 → 다음 번 자동 처리
```

---

## 6. 시즌 마스터

### MK 시즌 코드 체계

| 코드 | 이름 | 주기 |
|------|------|------|
| FA[YY] | Fall | 연 1회 |
| TRANS[YY] | Transition | 연 1회 |
| SP[YY] | Spring | 연 1회 |
| RESORT[YY] | Resort | 연 1회 |
| HOLIDAY[YY] | Holiday | 연 1회 |

예: FA26, TRANS26, SP26, RESORT26, HOLIDAY26

### Coach 시즌 코드 체계 (회계연도 기준)

| 코드 | 이름 | 의미 |
|------|------|------|
| FY[YY]_FALL | FY27 FALL | 회계연도 27년 가을 (실제 생산 2026년) |
| FY[YY]_SPRING | FY27 SPRING | 회계연도 27년 봄 |
| FY[YY]_RESORT | FY27 RESORT | 회계연도 27년 리조트 |

---

## 7. Division (제품 라인) 코드

| 코드 | 의미 | 비고 |
|------|------|------|
| OUTLET | 아울렛 전용 | 가장 큰 물량 |
| MAINLINE | 정규 라인 | |
| CUTUP | 컷업 | |
| VN | 베트남 생산 | |
| CHINA | 중국 생산 | |
| MENS | 남성 라인 | |
| FOOTWEAR | 신발 | FW |

---

## 8. 오더 타입 코드

### MK 오더 타입
| 코드 | 의미 |
|------|------|
| BULK | 일반 벌크 오더 |
| SAMPLE | 샘플 오더 |
| PROJECTION | 가오더 (Projection) |

### Coach 오더 타입 (복잡, 단계별)
| 코드 | 의미 | 특징 |
|------|------|------|
| VMI | Vendor Managed Inventory | 재고 관리형 |
| GREEN_LANTERN | Green Lantern | VMI 일종 |
| PRELIM | Preliminary | 예비 오더 |
| LLT | Long Lead Time | 장기 리드타임 |
| FIRM | Firm Order | 확정 오더 |
| BLANKET | Blanket Order | 포괄 오더 |
| MTO | Make to Order | 주문 생산 |
| RMPO | RMS Purchase Order | Coach 시스템 확정 PO |

---

## 9. 인보이스 번호 채번 규칙

```
솔토 인보이스: ST - YY - [K/V] - XXX

예:
ST-26-K001  = 2026년 한국 출고 1번
ST-26-V001  = 2026년 베트남 출고 1번

자동 채번:
- 연도 변경 시 순번 리셋
- K(한국) / V(베트남) 별도 순번 관리
- 생성 시 중복 체크 필수
```

---

## 10. Phase 0 사전 작업 항목 (ERP 코딩 착수 전 현업 협업 필수)

> 이 문서(master-data.md)는 데이터 구조와 코드 체계의 **설계 원칙**을 기술한 것이다.  
> 아래 항목들은 실제 데이터(위클리 파일, ECV 데이터 등)를 열고 현업 담당자와 함께 확정해야 하는 **실행 태스크**이며, 문서 분석만으로는 완성할 수 없다.

| 태스크 | 담당 | 방법 |
|--------|------|------|
| MK 아이템 마스터 목록 확정 | MK 오더팀 + 개발팀 | 위클리 Description 전수 추출 → 코드 부여 워크샵 |
| MK 컬러명 정규화 | MK 오더팀 | 동의어 목록 검토 및 대표명 확정 |
| Coach T코드 목록 정리 | 코치 오더팀 | ECV 다운로드 + 기존 파일에서 전수 취합 |
| Coach P코드 현황 정리 | 코치 오더팀 + 개발팀 | 현재 활성 P코드 목록 + 만료 현황 |
| SP 거래처 + 별칭 목록 확정 | MK/코치 오더팀 | PO 양식에 등장하는 모든 SP 표기 수집 |
| **그룹사 계층 확정** | 오더팀 전체 | 동일 본사 산하 공장이 여러 곳인 SP 목록 정리 (STELLA 등) |
| 공장 마스터 | 오더팀 전체 | 유성/씨원/씨앤에스/진영/선우/FULIN 기본 정보 |
| 포워더 목록 | 출고팀 | 현재 거래 중인 포워더 업체명 + 담당자 |
| 시즌 마스터 소급 | 오더팀 전체 | 현재 진행 시즌 + 최근 3시즌 데이터 등록 |
| **개인/법인 솔토 도착지 매핑** | 경리팀 + 출고팀 | 어느 SP/도착지 건이 개인사업자 명의로 처리되는지 목록 확정 |
