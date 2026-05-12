# S02: 오더 수주 프로세스

> **목적**: PO 수신부터 위클리 입력까지의 전체 프로세스를 브랜드별로 정리하고, 자동화 포인트를 식별한다.

---

## 1. 전체 흐름 (공통)

```
바이어(MK/Coach/KS) → SP(20~30개) → 솔토 PO 수신
  → Description 정규화 (현재 100% 수작업)
    → 위클리 마스터 입력
      → 모든 파생 문서 자동 생성
```

**오더팀 소요시간** (INT-003/004):
- 위클리 정리: **5~6시간/일** (코치오더팀)
- 피크 시: MK 2~3시간 + 코치 5~6시간 = **합산 8시간+**
- 오기입 위험: 아이템/컬러/숫자 입력 오류 빈발 (INT-004 #32)

**출처**: RPT-001, MKO-011(파일가이드), INT-001(인터뷰), INT-003/004(소요시간)

---

## 2. Coach 오더 프로세스

### 2.1 데이터 흐름

```
Coach RMS(ECV 시스템)
  → RMPO 다운로드 (53컬럼, COO-003)
    → 별도 양식에 붙여넣기 (COO-006 AI문의)
      → 위클리 입력 (34컬럼, COO-001)
        ← "수정이 필요한 부분은 이 파일에서 수정 후 실제 오더를 입력하는 파일에 옮겨적는다"
```

### 2.2 핵심 특징
- **T-코드(CM#) 기반** → Description 정규화 불필요 (바이어가 코드 부여)
- **53컬럼 → 34컬럼 매핑** 필요 (COO-006에서 자동화 요청)
- **3단계 수기 이전**: RMS → 별도양식 → 위클리 (2단계 복붙 제거 = 자동화 핵심)
- **ECV 시스템에서 엑셀 다운로드** → API 가능 시 자동 연동
- **시몬느 자체 ERP 접속하여 PO 다운로드** (INT-001 #1) — RMS 외 별도 경로
- **Coach SP별 PO 양식 = MK PO와 별도 세트** (COD-017~030: YAMANI/THAIBINH/CY VINA 등 14개)

### 2.3 담당자
| KR | VN |
|----|-----|
| Darlene, Rowan (위클리) | VN Sales팀 (Shipment 파일 작성) |

### 2.4 위클리 컬럼 (COO-001 기준 34컬럼)
FG vendor | PO number | **ML** | Order Date | confirmed x-mill | Actual ship date | Order Q'ty | Open Q'ty | Unit | **LT** | **CM#** | Color | Description | Invoice# | **Factory Price** | **Base Price** | **Tooling cost** | **Surcharge** | **Final Price** | Total Value | Ship mode | **Plan month** | Month plan details | **Intro & Blanket** | **Item Code** | Order Priority | SP Request | Remarks | **TC#** | **STPO** | PI

**Coach만의 컬럼**: ML, LT, 5단 가격, Plan month, Intro & Blanket, Item Code, TC#, STPO

---

## 3. MK 오더 프로세스

### 3.1 데이터 흐름

```
MK SP(20~30개) → 이메일로 PO 발송 (PDF/XLS/JPG, 다양한 양식)
  → 오더팀이 이메일 확인 (MKO-013~017 Gmail)
    → Description 수기 정규화 (현재 100% 수작업!)
      → 위클리 입력 (32컬럼, MKO-001)
```

### 3.2 핵심 특징
- **T-코드 없음** → Description 정규화 필수 (RPT-001 핵심 과제)
- **PO 양식이 SP마다 전부 다름**: PDF 73%, XLSX 13%, XLS 7%, JPG 7% (PO-001~030)
- **중국어 컬러명** 혼재 (간체: 棕色/银色, 번체: 啡色/米白)
- **이메일 분류**: Gmail 자동 분류 → PO 자동 파싱 → 위클리 자동 입력
- **수량 변동 시 "100-5" 형태 이력 남김** (INT-003 #19) — 삭제 아닌 이력 보존
- **오더 상태 관리** (INT-006 #57): Closed=실출고+B&S완료, 부분출고=월별, 변경=색상+remark
- **라인 분리 기준** (INT-006 #58): **9개 필드 중 1개라도 다르면 별도 라인** 생성
- **MK Shipment = 시즌별 별도 파일** (VNS-004) — Coach/KS는 전 시즌 통합

### 3.3 Description 불일치 실례 (1차 분석에서 발견)

| SP | SP Description | 솔토 위클리명 | 차이점 |
|----|-------------|-----------|--------|
| JS | MK SIG COATED TWILL SM (OUTLET BACKING) | MK SIG SM | "COATED TWILL" + "OUTLET BACKING" |
| PROPERWELL | 139.5+/-2CM MK SIG COATED TWILL-SM | MK SIG SM | 폭+공차+명칭 |
| D'LUXE | S-02-0082 + TE00013768 | MK SIG SM | 코드만 있음 |
| PT.QUEEN | MK SIG SEMI LUX SM(MAINLINE/OFF PRICE BACKING) | MK SIG SEMI LUX SM | 사업부+backing 추가 |
| POWER LOONG | MK SIG SEMI LUX SM SHINY(OUTLET)VERSION C | MK SIG SEMI LUX SM | "SHINY VERSION C" 신규변형 |

### 3.4 담당자
| KR | VN |
|----|-----|
| Stanley, Eddy (위클리) | Jamie (MK PO Detail, VNP-004) |

### 3.5 위클리 컬럼 (MKO-001 기준 38컬럼)

T26 W/S 시트 기준. 한국 시트는 32컬럼이 기본 구조이며, PDF 정밀 분석 시 헤더 없는 분홍 자유 메모 컬럼 2개 + OF Mois / 미 등록일 / STD / 미 인증 발송 여부 6개가 추가로 확인된다 (총 38).

TYPE(HB/FW) | FACTORY NAME | PO# | MK ARTICLE NAME | MATERIAL COLOR | Q'ty | Actual ship Q'ty | Open Q'ty | UNIT | OF Mois | PO ISSUED DATE | 미 등록일 | 업체 납기 | 공장 납기 | SUPPLIER ACTUAL ETD | (분홍 메모) | IVOICE# | PI 발송여부 | MATERIAL PAYMENT TERMS | (Selling) Unit Price | (Selling) Total | (Buying) Unit Price | (Buying) Total | SHIP TO DESTINATION | SHIP TO METHOD | COMMENTS | DIVISION | ETD | STD | 미 인증 발송 여부 | 바잉엔 셀링 여부 | DEVELOPMENT STATUS | PHYSICAL TEST RESULT | PHYSICAL TEST COMPLETED DATE | CHEMICAL TEST SAMPLE SUBMIT DATE | CHEMICAL TEST RESULT | CHEMICAL TEST COMPLETED DATE | (분홍 메모)

**MK만의 컬럼**: Selling/Buying 이중 가격, DIVISION(OUTLET/MAINLINE/CUTUP), TYPE(HB/FW), 바잉엔셀링 여부, 미 인증 발송 여부

> **TYPE과 DIVISION은 별개 차원**: TYPE = 제품 카테고리(핸드백/풋웨어), DIVISION = 사업부(아울렛/메인라인/CUTUP). 두 컬럼이 동시에 존재하므로 ERP에서도 별도 필드로 분리해야 한다. T26 M(씨원) 시트는 ETD가 14번/25번 컬럼에 두 번 등장하는 것으로 확인되며, VIETNAM 시트는 한국 시트와 가격 구조가 다르다(MATERIAL PRICE 단일, Selling/Buying 분리 없음).

---

## 4. KS 오더 프로세스

Coach와 동일 시스템(RMS/ECV) 사용. Coach 오더팀이 KS도 관리.
규모: Coach의 0.8% (VNS-003에서 확인, 2,255m vs 283,856m).
추가 컬럼: FY, INTRO, SEASON, PLAN MONTH, LEADTIME, COMPOSITION (VNS-003에서 확인).

### 4.1 오더 타입 (VNP-020)

| 타입 | 의미 |
|------|------|
| **Blanket** | 바이어 예약 수량 (아직 확정 아님) |
| **MTO** (Made To Order) | 확정 오더 |
| **Project** | 프로젝트성 특별 오더 |

→ Coach의 Blanket/MTO 비율(전환율)을 추적하여 수요 예측 정확도 측정 (VNP-020).

---

## 5. VN 출하 오더 (VN Sales)

### 5.1 데이터 흐름 (VNS-001 cross-reference 기반)

```
Step 1: KR 위클리 기반 오더 입력
  → Coach Shipment (VNS-002) ← KR Coach 위클리
  → KS Shipment (VNS-003) ← KR KS 위클리
  → MK Shipment (VNS-004) ← KR MK 위클리
  → Input order MK (VNS-005) ← SP별 Material Code 참조

Step 2: 출하 준비
  → Booking request (VNS-006) ★ 허브 파일 (9개 연결)
  → GW/CBM 계산 (VNS-007~009) ← 원단 물성 마스터
  → 해외 배송 추적 (VNS-010~011)

Step 3: 출하 문서
  → Shipping instruction (VNS-012)
  → Packing (VNS-013~014) ← FULIN 공장 데이터

Step 4: 인보이스
  → Commercial Invoice (VNS-015) + Packing List (VNS-016)
  → CUT OFF 마감 (VNS-017) ← SP별 Cut-off+ETD+T/T+포워더
```

---

## 6. 파생 문서 목록 (MKO-011 파일가이드 기반)

위클리에서 파생되는 모든 문서:

| 파생 문서 | 자동화 수준 | 원천 | 상세 |
|---------|----------|------|------|
| PI (Proforma Invoice) | VBA 반자동 | 위클리 | **VBA 한계: 일괄만 가능, 특정 업체 선택 불가** (INT-005 #38). 9개 조건항목, Location(Korea/Vietnam), X-MILL Date 포함 (INT-008 #66~68). **발행 3일 이내 원칙 + 초과 시 알림** (INT-003 #20) |
| Projection 비교표 | 수작업 | 위클리+바이어 | **원본 15컬→가공본 10컬 2단계 가공** (INT-004 #36). **빨간=가오더, 검정=실오더** 색상 코딩 (INT-001 #3) |
| 공장별 오더리스트 | 수작업 | 위클리 | |
| Commercial Invoice + PL | VBA 일부 | 위클리 | |
| B&S (Buying & Selling) | **가장 시간 소요** (수작업) | 위클리 | |
| 라벨 + **submission form** | 수작업 | 위클리 | **라벨과 submission form 세트로 자동 생성** 요구 (INT-005 #40). 샘플 라벨 ATTN만 수동, 5/6 자동 (INT-004 #35) |
| 거래명세표 | 수작업 | 위클리+검사 | |
| 데일리/CEO 리포트 | 수작업 | 위클리 | |
| 공장 Allocation 메일 | 수작업 (매일 퇴근 전) | 위클리 변동분 | **에이전트 최소 입력 패키지**: 원본+엑셀+로그+메모 (INT-006 #54) |
| PI→PENDING/STD 차트 | 미연동 | PI | **미컨펌 자동 구분 필요** (INT-005 #39) |

### 6.1 단계적 자동화 전략 (COD-001)
- **즉시**: 엑셀 추출 → 정리차트에 복붙이라도 (최소한의 자동화)
- **Phase 1**: PO 파싱 → 위클리 매핑 → 파생 문서 자동 생성
- **Phase 2**: 전체 워크플로우 자동화

---

## 7. 자동화 우선순위

| 순서 | 과제 | 근거 | 영향 |
|------|------|------|------|
| **0** | Description 정규화 | 모든 자동화의 전제 (RPT-001) | 전사 |
| 1 | PO 자동 파싱 | 30+ SP × 다른 양식 → LLM 기반 | 오더팀 |
| 2 | 위클리 자동 입력 | PO → 위클리 매핑 | 오더팀 |
| 3 | B&S 자동 생성 | 위클리 → B&S 변환 (SHP-003 매핑 확인) | 출고팀+경리 |
| 4 | PI/Invoice/PL 자동 생성 | 위클리 → 세트 문서 | 오더팀+출고 |
| 5 | Allocation 메일 자동 발송 | 위클리 변동분 → 공장 이메일 | 오더팀 |
| 6 | CEO 리포트 자동 생성 | 위클리 → 일일 집계 | CEO |

---

## 8. 이 문서에서 연결된 1차 원천

| 주제 | 핵심 1차 문서 |
|------|-----------|
| Coach RMPO→위클리 | COO-003, COO-006, COO-001, INT-001(시몬느 ERP) |
| MK PO→위클리 | MKO-013~017, MKO-001, PO-001~030, VNS-004(시즌별 파일) |
| Coach SP PO | COD-017~030 (14개 SP별 양식) |
| VN 출하 워크플로우 | VNS-001(cross-ref), VNS-002~017 |
| 파생 문서 | MKO-011(파일가이드), SHP-003(B&S 매핑), INT-003~008(PI/라벨/PROJECTION 상세) |
| Description 불일치 | PO-001/004/005/015/019, INT-006(약어규칙) |
| 위클리 구조 | MKO-001(32컬), COO-001(34컬), INT-003(수량이력), INT-006(라인분리9필드) |
| 오더 타입 | INT-003(Blanket/MTO), VNP-020(+Project, 전환율) |

---

## 🆕 2026-04-22 INT-010 추가 반영

### PO ↔ PI 관계 재정의 (N:1 지원)

**기존 이해**: PO → Weekly → PI (1:1 암묵 가정)

**수정**: PO와 PI는 **1:1 또는 N:1 관계**
- 여러 PO를 묶어 **하나의 PI로 병합 발행** 가능
- PI 생성 화면에서 체크박스로 여러 오더 선택 → 병합 PI 발행

### 같은 PO 내 행 분리 (단가 기준)

같은 PO 수량을 **단가 기준으로 위클리에서 행 분리**할 수 있다.
- 예: PO 1,500m → ML 300m ($5.80) + 신규 1,200m ($7.25) = 2개 행
- PI 발행 시에도 단가가 다르면 **라인 분리해서 표시**

### 위클리 커스터마이징 (3단계)

1. **팀 단위 프리셋**: MK 오더팀 기본 / Coach 오더팀 기본 / 출고팀 기본 / 경리팀 기본
2. **개인별 프리셋**: 팀 프리셋 위에 개인이 자주 쓰는 필터·컬럼 조합 저장
3. **컬럼 순서 커스터마이징**: 38컬럼을 개인이 드래그 앤 드롭으로 재배열

**추가**: VN 팀은 한국 위클리 구조를 받되 **개인별 커스텀 필드 추가** 필요
- 예: Selena의 FULIN 검사 메모 컬럼, Julia의 포워더 확인 플래그
- 본인만 보이고 편집 가능

**스키마**:
- `user_profiles.ui_settings` JSONB — 프리셋·컬럼 순서 저장
- `sales_order_custom_fields` 신규 테이블 — user_id × order_id × field_key × value

### 위클리 벌크 편집 (신규 요구)

**작업 흐름**:
1. 위클리에 필터 적용 (예: SP = SIMONE, 상태 = 대기)
2. 체크박스로 N행 선택
3. "일괄 수정" 버튼 → 필드 선택 + 값 입력
4. 선택된 모든 행에 일괄 반영

**사용 예**:
- SIMONE 오더 10건 납기 일괄 변경
- 공장 배정 건 일괄 재배정
- 결제 조건 일괄 변경

**출처**: INT-010 §1, §2, §6

---

## 🆕 2026-04-28 D04c 반영 — FDS 상류화

> 1차 역검증(IMPL01) 결과: **FDS(Fabric Detail Sheet)는 위클리의 "참조"가 아니라 "상류 마스터"**다. 단가 결정 책임이 운영팀(위클리 직접 입력) → 개발팀(FDS final_cnf)로 이동.

### 수정된 흐름
```
[개발팀] FDS 작성 (final_cnf, base_price, surcharge)
    ↓
[STD list] color_standards 발송 → 4년 만료 사이클
    ↓
[운영팀] 위클리에서 SP/수량/납기만 입력 → 단가는 FDS에서 자동 lookup
    ↓
[PI 발행 시] color_standards.status = APPROVED 검증 (PENDING이면 차단)
    ↓
[B&S 자동화] sales_orders.bs_processed = true 시 트리거
```

### `getActivePrice` 우선순위 (개정)
1. FDS final_cnf (item+color+incoterm 매칭)
2. price_lists active row (fallback)
3. 수동 입력 (override 사유 필수)
