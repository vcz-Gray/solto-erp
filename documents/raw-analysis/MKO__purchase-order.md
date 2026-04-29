# MKO-006: MK 오더팀 - 발주서.xls

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/mk 오더/MK 오더팀 - 발주서.xls |
| 형식 | SOLTO → 한국 공장 발행 발주서 (Purchase Order) |
| 시트 수 | 1개 (MK) |
| 대상 | 발주처: 솔토 → 수주처: ㈜유성 C&F |
| 시즌 | TRANS'26 |

---

## 문서 구조

**발주서 (PURCHASE ORDER)**  
SOLTO INDUSTRIES CO., LTD. → ㈜유성 C&F

---

## 헤더 정보

| 필드 | 값 | 비고 |
|------|-----|------|
| TO | ㈜유성 C&F | 유성 공장 |
| ATTN | 조학동 전무님, 조덕호 팀장님 | 담당자명 |
| PO NO | STPO-25-440 | 솔토 발행 PO번호 |
| DATE | (2025-10 추정) | Excel 시리얼 45992 |
| 결재란 | 담당 / 과장 / 이사 / 이사 | 내부 결재 구조 |

---

## 발주서 PO 번호 형식

```
STPO-YY-NNN

ST   = SOLTO
PO   = Purchase Order
YY   = 연도 (25 = 2025)
NNN  = 일련번호 (440)
```

---

## 라인 아이템 구조

**컬럼**: DESCRIPTION | EMBOSS | WIDTH&THICKNESS | COLOR | QUANTITY | U/PRICE(FOB) | AMOUNT

| 섹션 | 아이템 | 컬러 | 수량(m) | 단가(USD) | 금액 |
|------|--------|------|--------|---------|------|
| PVC LEATHER | MK SIG SEMI LUX SM (TRANS'26) | BALLET | 119 | 7.25 | 862.75 |
| | | BLACK | 1,083 | 7.25 | 7,851.75 |
| | | BRIGHT WHITE | 177 | 7.25 | 1,283.25 |
| | | BROWN | **22,308** | 7.25 | 161,733.00 |
| | | EGGSHELL/DK TONAL | 1,199 | 7.25 | 8,692.75 |
| | | HONEYWHEAT/LT TONAL | 6 | 7.25 | 43.50 |
| | | LT BERRY SORBET/LT TONAL | 77 | 7.25 | 558.25 |
| | | LODEN/LT TONAL | 1,324 | 7.25 | 9,599.00 |
| | | OPTIC WHITE/NAVY | 36 | 7.25 | 261.00 |
| | | PRIMROSE/PINK | 560 | 7.25 | 4,060.00 |
| | | VANILLA | **17,434** | 7.25 | 126,396.50 |
| **합계** | | | **44,323m** | | **USD 321,341.75** |

---

## 하단 조건

| 항목 | 내용 |
|------|------|
| DELIVERY | TO BUSAN (부산 납품) |
| PACKING | STANDARD EXPORT PACKING |
| PAYMENT | T/T |

### REMARKS (제품 사양)
1. Cuttable / Full width: **139cm**
2. Thickness: **1.20mm**
3. Emboss: **MK Pebble Emboss**
4. Backing: Nonwoven (100% Polyester)
5. Martindale Abrasion: Grade (기준값)
6. **광택 주의** (광택 관련 특별 지시)

### COLOR STD 지시
- "STD와 동일하게 작업해주세요" → 개발팀 컬러 스탠다드 기준 작업 지시
- **NON PHTHALATE 작업 요망** → 환경 규제 준수 (PHTHALATE FREE)

---

## 발견된 특이사항

### 1. 발주서 PO 번호 형식: STPO-YY-###
- 솔토가 자체 발행하는 공장 발주서 번호
- SP의 PO번호(SP → 솔토)와 구별됨
- → ERP에서 `internal_po_no` 별도 관리

### 2. 부산 납품 지시
- DELIVERY TO BUSAN → 부산 신항/창원 신항 CFS로 납품
- INT__ai-sample-weekly.md의 `입고지 정보` 시트와 연동

### 3. 제품 사양 정보 (REMARKS)
- 폭(139cm), 두께(1.20mm), 엠보(MK Pebble Emboss), 원단 구성(100% PO 부직포)
- 이 스펙 정보가 FDS(Fabric Detail Sheet)와 연동되어야 함

### 4. NON PHTHALATE 요구
- 환경 규제 항목 (프탈레이트 프리)
- COACH, MK 모두 환경 기준 준수 요구
- → ERP에서 생산 지시 시 NON PHTHALATE 자동 표기

### 5. 광택 주의
- Semi Lux 아이템 = 유광 가공
- 공장 작업 시 광택 수준 엄격 관리 필요

### 6. 결재 구조
- 담당 → 과장 → 이사(2명) 결재
- ERP의 문서 승인 워크플로우 필요

### 7. BROWN(22,308m) + VANILLA(17,434m) 집중
- 전체 44,323m 중 BROWN+VANILLA = 39,742m (89.7%)
- MK SIG SEMI LUX SM의 주력 색상 = 브라운/바닐라

---

## ERP 설계 시사점

1. **`internal_purchase_orders` 테이블**: STPO-YY-### 내부 발주서
   - `internal_po_no`, `factory_id`, `season`, `item_id`
   - `width_cm`, `thickness_mm`, `emboss_type`, `backing_type`
   - `color_std_ref`: 컬러 스탠다드 참조
   - `is_non_phthalate` (boolean)
   - `delivery_to` (BUSAN 등)

2. **FDS 연동**: 폭/두께/엠보/원단 구성 → `item_specifications` 테이블에서 자동 불러오기

3. **발주서 자동생성**: 위클리의 Buying 단가 + 공장 배분 정보로 자동 생성 가능

4. **결재 워크플로우**: 담당→과장→이사 승인 단계

5. **NON PHTHALATE 자동 표기**: 환경 기준은 모든 발주서에 기본 포함

---

## 타 파일과의 연결고리
- `MKO__weekly.md` (MKO-001): Buying Unit Price → 발주서 단가 원천
- `MKD__fds.md`: 제품 사양 (폭, 두께, 엠보, 원단 구성)
- `INT__ai-sample-weekly.md`: 입고지 정보 — 부산 납품 창고
- `MKO__factory-yusung.md` (MKO-004): 유성 공장 오더 관리

---

## 🆕 2026-04-29 PDF 풀스캔 (실제 STPO-25-440 양식 글자별 분석)

### 0. 양식 좌표 매핑 (그리는 순서 — PDF 그대로)

```
┌─────────────────────────────────────┬──────────────────────────────────┐
│ ◆ 발행자 헤더 (좌상단)                │ ◆ 결재란 (우상단)                  │
│ SOLTO INDUSTRIES CO., LTD.          │ ┌────┬─────┬─────┬─────┬─────┐  │
│ 4/5 Floor, KAIMA BLDG, 14,          │ │결재│담당  │과장  │이사  │이사  │  │
│ Teheran-ro 81-gil, Gangnam-gu,      │ │    │      │      │      │      │  │
│ Seoul, Republic of Korea, 06168     │ └────┴─────┴─────┴─────┴─────┘  │
│ Fax : (02) 2658-3717                │                                  │
│ Tel : 82-2- 2658-2042               │                                  │
│ E-mail : michael@solto.biz          │                                  │
└─────────────────────────────────────┴──────────────────────────────────┘

                        ◆ PURCHASE ORDER (가운데)

                                            PO NO. : STPO-25-440
                                            DATE   : Dec, 01, 2025

TO    : ㈜유성 C&F
ATTN  : 조학동 전무님, 조덕호 팀장님

THIS IS TO CONFIRM OUR AGREEMENT ON PROCESSING CHARGE OF THE FOLLOWING
GOODS IN ACCORDANCE WITH THE PARTICULARS GIVEN BELOW :

┌──────────────┬────────┬─────────────────┬──────────┬────────┬──────────┬────────┐
│ DESCRIPTION  │ EMBOSS │ WIDTH&THICKNESS │  COLOR   │ QUANTITY│ U/PRICE │ AMOUNT │
│              │        │                 │          │         │ (FOB)   │        │
├──────────────┼────────┼─────────────────┼──────────┼────────┼──────────┼────────┤
│ PVC LEATHER  │        │                 │          │         │          │        │
│ MK SIG SEMI  │TRANS'26│                 │ BALLET   │ 119MT   │ US$7.25 │ US$862 │
│ LUX SM       │        │                 │ BLACK    │1,083MT  │ US$7.25 │ US$7K  │
│ (병합 셀)     │        │                 │ ...      │ ...     │ ...     │ ...    │
│              │        │                 │ VANILLA  │17,434MT │ US$7.25 │ US$126K│
└──────────────┴────────┴─────────────────┴──────────┴────────┴──────────┴────────┘
                                          TOTAL :    44,323MT  US$321,341.75

DELIVERY : TO BUSAN
PACKING  : STANDARD EXPORT PACKING
PAYMENT  : T/T
REMARKS  : 1) Cuttable / Full width : 139.5cm / 142cm
           2) Thickness : 1.20mm
           3) Emboss : MK Pebble Emboss
           4) Backing : Nonwoven (100% Polyester)
           5) Martindale Abrasion : Grade 4 after 25,000 cycles.
           6) 광택 주의                                ← 빨간색 강조

* COLOR STD : STD와 동일하게 작업해주세요.
              NON PHTHALATE 작업 요망

REMARK : QUALITY OF THE GOODS MUST BE OF USUAL STANDARD AND SIZE AND
         SAME AS SAMPLE SUBMITTED OR CONFIRMED. IF NOT, BUYERS HAVE
         THE OPTION TO CANCEL ABOVE PURCHASING ITEM(S).

┌─────────────────────────────┬────────────────────────────────────┐
│ CONFIRMED & ACCEPTED BY :    │  For and on behalf of              │
│                              │  SOLTO INDUSTRIES CO., LTD.        │
│   ___________________        │   ___________________              │
│   Authorized Signature       │   Authorized Signature             │
└─────────────────────────────┴────────────────────────────────────┘
```

### 1. 라인 테이블 7컬럼 — 정확한 의미

| 컬럼 | 의미 | 비고 |
|---|---|---|
| **DESCRIPTION** | "카테고리(PVC LEATHER) + 아이템 메인명(MK SIG SEMI LUX SM)" 2단 텍스트, 같은 그룹의 모든 컬러 행에 걸쳐 병합 | 한 STPO 안에 여러 DESCRIPTION 그룹 가능 (이 샘플은 1개) |
| **EMBOSS** | "TRANS'26" — 시즌 코드(TR=Transition 26=2026). 엠보 정보가 아니라 시즌 라벨 | 그룹별 1회 표시 |
| **WIDTH&THICKNESS** | 컬럼 헤더만 있고 값은 비어있음 — 실제 값은 REMARKS 1·2번 | 구조상 존재만 |
| **COLOR** | 컬러명. 슬래시(`/`) 구분 표기 가능 (EGGSHELL/DK TONAL = 톤 표기) | 1 그룹 = 1+ COLOR sub-row |
| **QUANTITY** | 수량 + `MT` 단위 표기. 실제는 미터(M). 표기 관례 | DECIMAL |
| **U/PRICE (FOB)** | 단가 + 통화. (FOB) 부가 표기 — 가격 조건 명시 | 같은 STPO 내 동일 단가 가능 (이 샘플은 11색 모두 $7.25) |
| **AMOUNT** | 단가 × 수량. 자동 계산 | DECIMAL(12,2) |

### 2. 누락 발견 (이전 분석본에서 빠진 것)

이전 1차 분석(2026-03 라운드)에서 명시되지 않았던 항목:

1. **본문 도입 문구**: "THIS IS TO CONFIRM OUR AGREEMENT ON PROCESSING CHARGE OF THE FOLLOWING GOODS IN ACCORDANCE WITH THE PARTICULARS GIVEN BELOW :" — 모든 STPO에 고정으로 들어감
2. **WIDTH&THICKNESS 컬럼** 자체 (헤더 존재, 값은 비어있고 REMARKS에서 명시)
3. **DELIVERY/PACKING/PAYMENT 라인** — 별도 항목으로 PDF에 그려짐
4. **COLOR STD 별도 영역** — REMARKS와 분리. 컬러 표준 + NON PHTHALATE 지시
5. **법적 REMARK** — "QUALITY OF THE GOODS MUST BE..." 1문장 고정
6. **서명 영역 2개**:
   - 좌: `CONFIRMED & ACCEPTED BY :` (수령자=공장 측 서명)
   - 우: `For and on behalf of SOLTO INDUSTRIES CO., LTD.` (발행자=솔토 대표 서명)
7. **회사명 표기 차이**: STPO에선 `KAIMA BLDG`, 인보이스에선 `KIMA BLDG` — **양식 간 표기 불일치 존재** (둘 중 하나는 오타. 확인 필요)
8. **결재란 "결재" 한글 라벨**: 결재 행 좌측 셀
9. **"광택 주의" 빨간색**: 6번 항목이 다른 색(빨강) — 우선순위 강조
10. **단위 "MT" 관례**: 실제는 미터(m)이지만 표기는 MT (혼용)

### 3. 한 STPO에 다중 DESCRIPTION 그룹 가능성

이 샘플(STPO-25-440)은 단일 그룹(MK SIG SEMI LUX SM)이지만, 양식 구조상 다중 그룹 허용:
- DESCRIPTION 컬럼이 병합 셀 — 여러 row에 걸쳐서 1개 그룹
- 그룹 변경 시 새 DESCRIPTION 셀 시작

VNP-004(Jamie의 FULIN PO Detail) 분석에서도 한 STPO 안에 여러 ITEM 컬럼 존재 → **다중 아이템 STPO 가능**.

### 4. 단가 패턴

- **그룹 내 동일 단가**: 11색 모두 $7.25 (이 샘플). 같은 아이템은 같은 단가가 일반적.
- **그룹 간 다른 단가 가능**: PVC LEATHER vs PU 등 소재가 다르면 단가 다름.

### 5. ERP 매핑 시사점 (재작성)

기존 `internal_purchase_orders` 1:1 단순 매핑 안 됨. 풀 모델 필요:

```
production_orders (헤더)
  ├─ po_id (STPO-YY-###)
  ├─ factory_id
  ├─ attn (string — 조학동 전무님, 조덕호 팀장님)
  ├─ season (string — TRANS'26)
  ├─ delivery_to (TO BUSAN)
  ├─ packing (STANDARD EXPORT PACKING)
  ├─ payment_terms (T/T)
  ├─ color_std_note ("STD와 동일하게 작업해주세요")
  ├─ non_phthalate (BOOLEAN, default true)
  ├─ legal_remark ("QUALITY OF THE GOODS...")  ← template 자동 채움
  ├─ status (DRAFT/PENDING_APPROVAL/ISSUED/IN_PRODUCTION/COMPLETED/CANCELLED)
  └─ approval_request_id → D11 결재 시스템

production_order_lines (라인)
  ├─ po_id (FK)
  ├─ group_no (1, 2, 3 … DESCRIPTION 그룹)
  ├─ description_category (PVC LEATHER)  ← 그룹 헤더
  ├─ item_id  ← 그룹의 메인 아이템
  ├─ color_id ← sub-row
  ├─ qty_m
  ├─ stock_qty_m  ← 내부 관리(VNP-004), PDF 미표시
  ├─ unit_price
  ├─ unit_price_term (FOB)
  ├─ currency (USD)
  └─ line_amount

production_order_remarks (REMARKS 6항)
  ├─ po_id (FK)
  ├─ seq (1~N)
  ├─ text
  └─ is_warning (광택 주의 같은 빨강 강조)
```

### 6. PDF 양식 자동 채움 매핑

| PDF 영역 | 데이터 소스 |
|---|---|
| 헤더(SOLTO 정보) | `solto_entities` (KR_LEGAL) |
| 결재란 4셀 | `approval_steps` 단계별 서명 이미지 합성 (D11) |
| PO NO / DATE | `production_orders.po_id`, `issued_date` |
| TO / ATTN | `business_partners`(factory_id) `kr_display_name` / `attn` 컬럼 |
| 도입 문구 | 템플릿 고정 |
| 라인 테이블 | `production_order_lines` 그룹화 출력 |
| TOTAL | 합계 자동 계산 |
| DELIVERY | `delivery_to` |
| PACKING / PAYMENT | 컬럼값 |
| REMARKS 6항 | `production_order_remarks` 정렬 출력 (`is_warning=true`는 빨강) |
| COLOR STD 블록 | `color_std_note` + `non_phthalate` 부울 → "NON PHTHALATE 작업 요망" |
| 법적 REMARK | 템플릿 고정 |
| 좌 서명 (CONFIRMED & ACCEPTED) | 공란 (PDF 출력 후 공장이 직접 서명/스캔) |
| 우 서명 (For and on behalf of SOLTO) | 결재 시스템 마지막 결재자 서명 또는 `solto_entities.signature_image_path` |
