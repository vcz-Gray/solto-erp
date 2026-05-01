# D09e: 화면 스펙 PDF 풀스캔 보충 (F-3 cascade)

## 배경

D09 화면 스펙(25 화면)은 1차 분석 기반. PDF 풀스캔에서 발견된 시각적 디테일/신규 컬럼/AI 활용을 반영하여 5개 핵심 화면을 보완하고 1개 신규 화면을 추가.

영향 범위:
- **Screen 03 통합 위클리** — 6필드 + 행 색상 + STD 연동
- **Screen 06 출하** — vessel_schedule + 카톡 OCR
- **Screen 07 인보이스/PL** — 16박스 + Coach 컬럼 + B/L Consignee
- **Screen 08 B&S** — 11컬럼 + 색상 코딩 + 부가 비용
- **Screen 11 컬러 트라이얼** — 4단계 상태 + 컬러 스와치 + 코멘트 스레드 + KPI 박스
- **Screen 21 (신규) STD list 전용** — 10컬럼 STD 이력 마스터 (MKD-006)

---

## 1. Screen 03 통합 위클리 보완

### 1.1 컬럼 변경

D09 Screen 03 §3.1 38필드 → **46필드** 확장 (D08e §1 참조).

신규 8필드 표시:
```
공통 영역:                     [TYPE][SP][PO#][Item][Color][Qty][...]
[MK 전용]                      [OF Mois][미 등록일][미 인증][pink-1][pink-2]
[Coach 전용]                  [CM#][Tooling][Plan][AD-COH][LT 5W]
[STD/품질 (공통)]              [STD ✓][미 인증 발송][Dev Status][PT][CT]
```

### 1.2 행 색상 자동 매핑

D08e §3 규칙을 화면에서 직접 렌더링:
```tsx
const rowBackground = (order: SalesOrder) => {
  // 1순위: 사용자 명시 색상
  if (order.row_color_override) return order.row_color_override;
  // 2순위: bulk_status (Coach NO BULK)
  if (order.bulk_status === 'NO_BULK') return 'GRAY';
  // 3순위: AD-COH 그라디언트
  if (order.add_coh_code) return 'GRADIENT_GREEN';
  // 4순위: SP의 display_color (MK 그룹별 표시)
  if (order.business_partner.display_color) return order.business_partner.display_color;
  // 기본: YELLOW (활성)
  return 'YELLOW';
};
```

### 1.3 셀별 강조 (조건부 렌더링)

| 조건 | 셀 효과 |
|------|--------|
| `qty != prev_qty` (수량 변경) | 분홍 글자 |
| `actual_etd > factory_deadline` | 빨강 글자 |
| `factory_deadline - today <= 3` | 주황 배경 |
| `unit_price` 평균 ±20% 벗어남 | 빨강 글자 (anomaly) |
| `shipped_without_std = true` | 빨강 배경 |
| `add_coh_code` 있음 | PO# 셀 빨강 글자 |

### 1.4 STD 자동 연동

위클리 행 입력 시:
- `item_id` × `color_id` 변경 → 자동 `color_standards` 조회
- `std_status` 자동 채움 (APPROVED/PENDING/MISSING)
- MISSING 상태에서 출하 시도 → 경고 모달:
  ```
  ⚠️ STD 미등록 컬러
  이 컬러는 MKD-006 STD list에 등록되지 않았습니다.
  미 인증 발송으로 진행하시겠습니까?
  
  [미 인증 발송으로 처리] [STD 먼저 등록]
  ```
- 미 인증 발송 처리 시 `shipped_without_std = true` + CEO 대시보드 KPI 카운트

### 1.5 사용자 컬럼 설정

위클리 헤더 우측 "⚙️ 컬럼 설정" 버튼 → 모달:
- 표시/숨김 토글
- 순서 변경 (drag & drop)
- 폭 조정
- (pink) 사용자 메모 컬럼 이름 변경
- 사용자별 저장 (`user_preferences.weekly_columns`)

---

## 2. Screen 06 출하 보완

### 2.1 Vessel Schedule 캘린더 위젯

기존 D09 Screen 06 + **Vessel Schedule 캘린더** 신규 위젯:

```
┌── Vessel Schedule (CUT OFF) ──────────────────┐
│ [목적지 ▼] [시즌 ▼] [Tet 표시 ☑️]              │
│                                                │
│ 4월 2026                                       │
│ ┌─────┬─────┬─────┬─────┬─────┬─────┬─────┐ │
│ │  S  │  M  │  T  │  W  │  T  │  F  │  S  │ │
│ ├─────┼─────┼─────┼─────┼─────┼─────┼─────┤ │
│ │     │     │     │  1  │  2  │  3  │  4  │ │
│ │     │     │     │     │     │CFS! │     │ │
│ │     │     │     │     │     │MAA  │     │ │
│ ├─────┼─────┼─────┼─────┼─────┼─────┼─────┤ │
│ │  5  │  6  │  7  │  8  │  9  │ 10  │ 11  │ │
│ │ETD  │     │     │     │     │CFS! │     │ │
│ │MAA  │     │     │     │     │MAA  │     │ │
│ └─────┴─────┴─────┴─────┴─────┴─────┴─────┘ │
│                                                │
│ ⚠️ Tet 명절: 02/10 ~ 02/17                    │
│   Before holiday vessel: 02/11 ETD             │
│   After holiday vessel: 02/25 ETD              │
└────────────────────────────────────────────────┘
```

특징:
- ETD/CFS Cutoff/CY Cutoff 색상 분리 표시
- Tet 기간 자동 회색 음영 + Before/After vessel 강조
- LCL/FCL 토글 → 해당 컷오프만 표시
- 빨강 마커: Cutoff 임박 (24시간 이내)

### 2.2 카톡 입력 폼 (신규 액션)

VN Sales 카톡으로 받은 항해 일정을 ERP에 등록하는 폼:

```
┌── 카톡 → 항해 등록 ──────────────────────────┐
│                                                │
│ 입력 방식: ○ 텍스트 붙여넣기  ○ 이미지 업로드  │
│                                                │
│ [텍스트 영역 또는 이미지 드롭존]                │
│   "Vessel name: WAN HAI 358 0013N              │
│   ETD HCM: 04 Mar 2026                         │
│   ETA MNL: 07 Mar 2026                         │
│   Max cut off time at ICD TRANSIMEX: 11AM 02 Mar│
│   ..."                                          │
│                                                │
│ [AI 파싱] → 자동 인식 결과 미리보기              │
│                                                │
│ ┌──────────────────────────────┐               │
│ │ Vessel: WAN HAI 358 0013N    │ ✓             │
│ │ ETD: 2026-03-04              │ ✓             │
│ │ ETA: 2026-03-07              │ ✓             │
│ │ Cutoff: 2026-03-02 11:00     │ ✓             │
│ │ POL: ICD TRANSIMEX           │ ✓             │
│ │ Destination: MNL             │ ✓             │
│ └──────────────────────────────┘               │
│                                                │
│ [수정 후 등록]                                  │
└────────────────────────────────────────────────┘
```

백엔드:
- 텍스트: 정규식 + LLM 파싱
- 이미지: Vision 모델 OCR → 정규식 파싱
- `vessel_schedule_inbox` 큐에 저장 → Edge Function이 파싱 → `vessel_schedule` 등록

### 2.3 Booking Request 자동 생성

기존 화면 + Booking Request 1page 출력 (`renderBookingPdf()`):
- 빨강 강조 8셀 자동 적용
- 헤더 4×2 그리드 + 운송 5컬럼 + 화물 3컬럼
- B/L Type / Freight Terms / Service Type 토글 선택값만 굵게

---

## 3. Screen 07 인보이스/PL 보완

### 3.1 16박스 공통 헤더 컴포넌트

```tsx
<SixteenBoxHeader 
  document={invoice}
  showBLConsignee   // Box 3 안 "B/L Consignee" 라벨
  showPaymentTerm   // Box 9 2줄 (T/T + 인코텀즈)
  showBankInfo      // Box 10 5줄 (Company/Bank/ADD/A/C/Swift)
  showRemarks       // Box 11 (Plan Remark)
  showSignature     // Box 16 서명 이미지
/>
```

Invoice / Packing List / Booking Request 3개 화면에서 재사용.

### 3.2 Coach 라인 그리드 — Tooling Cost 표시

Coach 인보이스인 경우 7컬럼:
```
PO# | CM | COLOR | ORDER QTY (MTS) | Tooling Cost (USD) | UNIT PRICE (USD) | TOTAL AMOUNT (USD)
```

- `tooling_cost_usd = NULL` → "$ -" 표기 (0이 아님)
- `cm_code` 표시 (예: T-79788-88)

### 3.3 Packing List 11컬럼 그리드

```
PO ORDER | CM | COLOR | ORDER QTY | ROLL NO | ROLL'S Q'TY (MTS) | CPS (MTS) 
| TOTAL QTY (MTS) | N/W (KGS) | G/W (KGS) | ROLL Q'TY
```

특징:
- ROLL NO 사용자 입력 순서 보존 (자동 정렬 ❌)
- CPS 빈값 시 "0" 표기
- TOTAL 행 6개 합계 자동 계산
- 마지막 잔량 롤 자동 계산 (발주 미터 - 누적)

### 3.4 신규 화면: PDF 출력 (`renderPackingPdf()`)

기존 `invoice-template.tsx`는 인보이스만. **`packing-list-template.tsx` 신규 작업** 필요:
- 16박스 헤더 + 11컬럼 그리드
- TOTAL 6합계 footer
- 한국어 폰트 적용 (이미 등록된 NotoSansKR)

---

## 4. Screen 08 B&S 보완

### 4.1 11컬럼 그리드 (좌측 4컬럼 sticky)

```
[고정 sticky]    DATE | INV NO. | ETD | ITEM
[가로 스크롤]   THICK. | Q'TY | FAC. | 매입 단가/금액 | BUYER | 판매 단가/금액
```

### 4.2 행 그룹핑 + 자동 소계

같은 INV NO. 묶어서 표시 + 마지막에 소계 행 자동 삽입 (DB 저장 X, 렌더링만):
```
ST-25-K1448 │ POLYPROPYLENE FILM │ 6,000 │ 선우테크 │ 4,800,000 │ ...
            │ POLYPROPYLENE FILM │ 10,500 │         │ 10,605,000 │ ...
            │ 택배비             │       │         │   100,000 │ ...
            │ 부가세(SEA)        │       │         │ 1,554,300 │ ...
─── 소계 ─── │                    │ 16,500 │         │ 17,097,300 │ ...
```

### 4.3 색상 토글 + 특수 플래그

각 행 우클릭:
- "FAC. 셀에 노란 강조" → `highlight_color = 'YELLOW'`
- "행 전체 빨간 강조" → `highlight_color = 'RED'` + `special_flag = 'WAREHOUSE_SPLIT'`
- "특수 메모 추가" → `special_note` 입력 모달

### 4.4 비용 라인 추가 액션

INV NO. 그룹 하단에 "+" 버튼 → 비용 라인 추가 모달:
- 라인 타입: 택배비 / 수출용 파렛 / 부가세(SEA) / 부가세(AIR) / 통관비 / 기타
- 금액만 입력 (Q'TY/THICK/BUYER/SELLING 자동 빈칸)
- `line_type = 'COST'` 자동

### 4.5 G-code 거래명세표 분기

INV NO.가 "G-..." 시작 → **국내 거래명세표** 모드:
- BUYING/SELLING 모두 KRW
- USD 컬럼 비활성화
- `line_type = 'DOMESTIC'`

---

## 5. Screen 11 컬러 트라이얼 ★★★ 대폭 보완

### 5.1 KPI 박스 (좌측 상단)

시즌 선택 → 4사업부 카운트 자동:
```
┌── FA'26 개발 현황 ──┐
│ 🔴 DROP/HOLD:    3 │
│ 🟣 PENDING:     12 │
│ 🟡 SENT OUT:    45 │
│ 🟢 APPROVED:   178 │
│ ─────────────────  │
│ OUTLET DEV:     0 │
│ MAINLINE DEV:   1 │
│ AW DEV:         0 │
│ CDLOD DEV:      0 │
│ TOTAL:        238 │
└─────────────────── ┘
```

### 5.2 트라이얼 그리드

15컬럼 + 상태별 행 색상:
```
DATE | Season | PRINT | Requester | FDS | MKT | PROJECTION | ITEM NAME 
| QUALITY | COLOR NAME | 작업공정 | COLOR STD | ETD | COMMENTS | 내부코멘트
```

특징:
- 상태별 행 배경: DROP/PENDING/SENT/APPROVED 4색
- PRINT 컬럼 = 컬러 스와치 thumb 이미지 (Storage)
- Requester 컬럼 = 사용자 + 부서 (Bill Le[MMK])
- COMMENTS 컬럼 = 마지막 이벤트 + "..." (전체는 우측 패널에서)

### 5.3 트라이얼 상세 사이드 패널

행 클릭 → 우측 사이드 패널:
```
┌── MK SIG SM (OUTLET) - LILAC ──────────┐
│ Status: 🟢 APPROVED                     │
│ Division: MAINLINE                      │
│ Requester: Christi (MKO)                │
│ COLOR STD: LILAC #14-3904               │
│                                          │
│ [트라이얼 타임라인]                       │
│  ●─ 7/30  1st DTP trial — option A,B   │
│  │       NY로 발송                       │
│  ●─ 9/4   2nd trial — option A         │
│  │       (#16-0518, #16-0713)          │
│  ●─ 1/14  APVD - 2nd trial             │
│  ●─ 1/22  APVD - 3rd trial (B)         │
│                                          │
│ [내부 코멘트] (n=8)                      │
│ ┌─ Tiffany | 2025-12-12               │
│ │  Hi James, We need to flow...        │
│ │  ❤️ 2  답글 3                        │
│ │  ┌─ James | 2025-12-13              │
│ │  │  Lina is OK to use this dotted    │
│ │  └─ ...                              │
│ └─                                       │
│                                          │
│ [+ 코멘트 작성] [트라이얼 추가]            │
└──────────────────────────────────────────┘
```

### 5.4 Pantone 변경 추적

COLOR STD 셀 우측 작은 아이콘 → 클릭 → 변경 이력:
```
DEEP RED #19-1930  ⓘ
            ↓
변경 이력:
  2025-11-05 → #19-1930 (final)
  2025-10-22 → #17-1522 (rejected)
  2025-09-15 → #15-1331 (initial)
```

### 5.5 컬러 스와치 업로드

PRINT 컬럼 셀 클릭 → 이미지 업로드:
- 카메라 / 파일 / 드래그
- 자동 thumb 생성 (50×50px)
- 원본은 Storage `color-swatches/` 버킷

---

## 6. Screen 21 (신규) STD list 전용 화면 ★★★

원천: MKD-006 MK STD list — 10컬럼 × 약 7,000행. 기존 화면 없음.

### 6.1 그리드 구조

```
┌── MK STD list ────────────────────────────────────────────────────────┐
│ [시즌 ▼] [상태 ▼] [아이템 ▼] [컬러 ▼] [검색...]   [+ STD 추가]        │
│                                                                         │
│ ┌──────┬──────┬───────────────────────┬─────┬────┬────┬────────────┐  │
│ │DATE  │시즌  │ITEM NAME              │COLOR│Sub │APV │ Trial #    │  │
│ ├──────┼──────┼───────────────────────┼─────┼────┼────┼────────────┤  │
│ │17-12-26│Holiday'17│MK SIG COATED TWILL SM│BROWN│4/12│4/19│3rd 'B'   │ ◀ 노랑 (APPROVED)
│ │17-1-19│Holiday'17│MK Sig Glossy coated  │BLACK│    │    │            │ ◀ 회색 (OBSOLETE)
│ │17-1-19│Holiday'17│MK Heritage Coated    │L.GRY│4/27│5/11│4th 'B' ok │ ◀ 노랑
│ │...   │      │                       │     │    │    │            │  │
│ └──────┴──────┴───────────────────────┴─────┴────┴────┴────────────┘  │
│                                                                         │
│ 7,142건 / 노랑 6,210 / 회색 432 / 흰색 500                              │
└─────────────────────────────────────────────────────────────────────────┘
```

### 6.2 행 클릭 → 상세 모달

```
┌── STD 상세 ───────────────────────────────────────────┐
│ DATE: 2017-12-26      Season: Holiday'17 / MAINLINE   │
│ ITEM: MK SIG COATED TWILL SM (MAINLINE)               │
│ COLOR: BROWN          Base: NATURAL                    │
│                                                         │
│ Submit: 4/12   Approval: 4/19                          │
│ Trial: 3rd trial 'B' APPROVED                          │
│                                                         │
│ Approval Code: ___      Swatch: [업로드]                │
│                                                         │
│ Status: 🟡 APPROVED                                     │
│                                                         │
│ Notes (MILL): "carry over 풀어달라요 모두 신청 됨"      │
│                                                         │
│ [편집] [Carry-Over로 사용] [사용 중지 (OBSOLETE)]       │
└─────────────────────────────────────────────────────────┘
```

### 6.3 Carry-Over 자동 감지

같은 ITEM × COLOR가 다른 SEASON에 새로 등록 시도 → 알림:
```
ℹ️ 이 컬러는 Holiday'17에 이미 승인된 STD가 있습니다.
   Carry-Over로 사용하시겠습니까?
   
   [Carry-Over로 등록] [신규 트라이얼 시작]
```

### 6.4 너무 오래된 STD 알림

`registered_date > 5년` + `status = 'APPROVED'` → 자동 알림:
- 매월 1회 배치 → 해당 STD에 "too old" 플래그
- 위클리/개발차트 사용 시 노란 경고 배지
- "Skylar 패턴" — MK NY 담당자 코멘트 자동 생성

### 6.5 Excel 내보내기 / 가져오기

- 내보내기: 현재 필터/정렬 상태 그대로 xlsx
- 가져오기: 현업이 사용하는 형식 그대로 업로드 → 자동 매핑 + 미스매치 미리보기

---

## 7. 추가 cascade 항목

### 7.1 Screen 10 CEO 대시보드

신규 KPI 추가:
- **미 인증 발송 건수** (월간) — 위험 발송 추적
- **시즌별 개발 진행률** (개발차트 KPI 연동)
- **STD 미승인 컬러 추적** (출하 임박)

### 7.2 Screen 19 코드 관리

D04e §7의 7개 신규 카테고리 추가:
- PORT_CODE / BL_TYPE / FREIGHT_TERMS / TRIAL_STATUS / DEV_DIVISION / BS_LINE_TYPE / FG_MONTH_TO_SEASON

### 7.3 N1 알림 시스템

신규 알림 규칙:
- Cutoff 임박 (24시간 / 48시간)
- Tet 영향 항해 (1주일 전부터)
- STD 미승인 출하 시도
- Pantone 변경 (이상치 추적)

---

## 8. AI 활용 (D06과 연계)

PDF 풀스캔에서 발견된 AI 활용 포인트:

| 활용 | 입력 | 출력 | 모델 |
|------|------|------|------|
| 카톡 이미지 OCR | vessel_schedule_inbox.raw_image | 5필드 항해 블록 | Vision |
| 한국어 메모 자동 번역 | 한국어 raw_note | 영어 번역 + 키워드 | LLM |
| Pantone 변경 추적 | color_variants.previous_pantone | 변경 이상치 알림 | 룰 기반 |
| Tet 영향 자동 감지 | etd_pol + 베트남 명절 캘린더 | tet_phase 자동 분류 | 룰 기반 |
| Description 정규화 | "10.6cm Lghtwght PVC" | 폭/등급/표면/패턴 분해 | 토큰 사전 + LLM |
| 컬러 스와치 자동 매핑 | 업로드 이미지 | 가장 가까운 Pantone 추천 | Vision + 컬러 거리 |
| MS 코멘트 요약 | 트라이얼 코멘트 스레드 | 핵심 결정사항 요약 | LLM |

D06 §3에 위 7개 활용을 정형화 — 우선순위는 **카톡 OCR > Tet 자동 감지 > Description 정규화** 순.

---

## 9. 사후 작업

- D04e 마이그레이션 적용 후 본 D09e 화면 보완 작업 시작
- Screen 21 STD list 전용은 신규 라우트 (`/development/std-list`)
- 현재 구현된 5개 화면 (위클리/출하/인보이스/B&S/트라이얼) 점검 → IMPL04에서 갭 식별
