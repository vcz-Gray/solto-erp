# INT-008: PI 형식.xlsx

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/인터뷰/PI 형식.xlsx |
| 문서 종류 | Proforma Invoice (PI) — 실제 양식 |
| 발행 주체 | SOLTO INDUSTRIES CO., LTD. |
| 수취 주체 | SP (예: SUPERL(CAMBODIA)) |
| 날짜 | APR. 30th, 2025 |
| 시트 | 1개 (PI) |

---

## PI 헤더 필드

| 필드 | 값 | 비고 |
|------|-----|------|
| 발신 | SOLTO INDUSTRIES CO., LTD. | 법인 |
| 주소 | 4/5 Floor, KIMA BLDG, 14, Teheran-ro 81-gil, Gangnam-gu, Seoul 06168 | 고정 |
| TEL | (822) 2658-2042 | |
| FAX | (822) 2658-3717 | |
| PO NO | EH-202504/00220 | SUPERL 발행 PO번호 |
| 날짜 | APR. 30th, 2025 | 발행일 |
| 수신 | SUPERL(CAMBODIA) | SP명 |

---

## PI 본문 항목

| 항목 | 내용 |
|------|------|
| 1. Price term | FOB |
| 2. Time of Shipment | (입력란) |
| 3. Terms of Payment | T/T after shipment within **60 days** |
| 4. Terms of validity | Good until THE END OF 2026 |
| 5. Inspection | (입력란) |
| 6. Packing | Standard export packing (Loose packing) |
| 7. Manufacturer | (입력란) |
| 8. Other | (입력란) |
| 9. Additional Conditions | Shipment tolerance for quantity & amount is **+2% acceptable** |

---

## PI 라인 항목 (컬럼)

| 컬럼 | 예시값 | 내용 |
|------|--------|------|
| Location | Korea | 공장 소재 국가 |
| Description | MK SIG SEMI LUX SM | 아이템명 |
| (하위행) | BLACK | 컬러명 |
| Quantity | 77 | 수량(m) |
| Unit Price | 8.8 | 단가(USD) |
| Amount | 677.6 | 금액(USD) |
| X-MILL Date | 2025-05-19 | 공장 출고예정일 |

---

## 하단 은행 정보 (고정값)

| 항목 | 내용 |
|------|------|
| BANK NAME | INDUSTRIAL BANK OF KOREA (GAYANG-DONG BRANCH) |
| ADD | 684-1, DUNGCHON-DONG, GANGSEO-GU, SEOUL, KOREA |
| A/C NO | 311-062859-56-00015 |
| 계좌명 | SOLTO INDUSTRIES CO, LTD. |
| 서명자 | Michael Chang / Managing Director |

---

## 특이사항

1. **결제 조건**: T/T after shipment within 60 days (MK SP 기준 60일 — 코치/KS는 90일)
2. **수량 허용 오차**: +2% 허용 (`Shipment tolerance +2% acceptable`)
3. **법인 솔토**: `SOLTO INDUSTRIES CO., LTD.` — 법인 (개인사업자와 구분)
4. **PI 구조**: 헤더(SP 정보) + 조건 9개 항목 + 라인별 아이템/컬러/수량/단가 + 합계 + 은행정보
5. **Location 컬럼**: "Korea" — 한국 공장 출고를 의미 (베트남 출고시 "Vietnam"?)

---

## ERP 설계 시사점

1. **PI 자동 생성 입력값**: SP명, PO NO, 날짜, 아이템+컬러+수량+단가 목록, X-MILL 날짜
2. **결제 조건 자동 설정**: 브랜드별 (MK=60일, COACH/KS=90일) → SP 마스터에 저장
3. **은행 정보**: 고정값 → 설정 파일로 관리
4. **수량 허용 오차**: +2% → 출고 수량 검증 로직
5. **Location**: Korea / Vietnam → 솔토 법인 구분과 연동

---

## 타 파일과의 연결고리
- `INT__ai-sample-weekly.md`: col14(PI 발송여부) = 이 PI 발행 여부
- `INT__erp-survey-mkorder.md`: PI 작성 자동화 — 위클리 기반 일괄 생성
- `INT__ai-needs.md`: PI 고도화 — 특정 업체만 선택, PENDING/STD 차트 연동
- `ACC__payments.md`: T/T 60일 → 결제일 계산 연동

---

## 🆕 2026-04-29 PDF 풀스캔 (PI 형식 정밀 분석)

### 양식 좌표 (실제 PDF 그대로)

```
                    ╔═════════════════════╗
                    ║      SOLTO          ║   ← 큰 로고 (대문자, 가운데)
                    ╚═════════════════════╝

┌─ 좌상단 ──────────────────────┬─ 우상단 ────────────────┐
│ 4/5 Floor, KIMA BLDG, 14,    │  TEL : (822) 2658-2042 │
│ Teheran-ro 81-gil, Gangnam-gu,│  FAX : (822) 2658-3717 │
│ Seoul, Republic of Korea, 06168│                       │
└──────────────────────────────┴────────────────────────┘

                    SOLTO INDUSTRIES CO., LTD.   ← 가운데 (정식 법인명)

┌─ PO NO ──────────────────┐                 APR. 30th, 2025
│ PO NO : EH-202504/00220 │  ← SP의 PO# (수신처 PO 그대로 인용)
│ SUPERL(CAMBODIA)         │  ← 수신처
└──────────────────────────┘

                    ╔════ PROFORMA INVOICE ════╗   ← 제목 (밑줄)
                              (FIRM)              ← (FIRM) 또는 (TENTATIVE)

  Dear Sirs,
  we have pleasure to present you our offer under following terms and conditions.

  1. Price term       : FOB
  2. Time of Shipment :
  3. Terms of Payment : T/T after shipment within 60 days
  4. Terms of validity: Good until THE END OF 2026
  5. Inspection       :
  6. Packing          : Standard export packing (Loose packing)
  7. Manufacturer     :
  8. Other            :
  9. Additional Conditions :
                       Shipment tolerance for quantity & amount is +2% acceptable
                                                                    ↑ 빨간색 강조

┌──────────┬───────────────────────┬──────────┬──────────┬──────────┬────────────┐
│ Location │ Description           │ Quantity │ Unit Price│ Amount   │ X-MILL Date│
├──────────┼───────────────────────┼──────────┼──────────┼──────────┼────────────┤
│  Korea   │ MK SIG SEMI LUX SM    │          │          │          │            │
│          │   BLACK               │  77MTS   │ US$8.80  │ US$677.60│ 2025-05-19 │
│          │                       │          │          │          │            │
│          │  (빈 공간 길게 — 라인 추가용)                                          │
└──────────┴───────────────────────┴──────────┴──────────┴──────────┴────────────┘
                                    TOTAL : US$677.60   77MTS
                                    ──────────────────────────

BANK NAME: INDUSTRIAL BANK OF KOREA       ┌─ 도장 ─────────────────────┐
        (GAYANG-DONG BRANCH)              │ SOLTO INDUSTRIES CO., LTD. │
ADD: 684-1, DUNGCHON-DONG, GANGSEO-GU,    │  (빨간 친필 서명)            │
     SEOUL, KOREA                         │  MICHAEL CHANG PRESIDENT   │
A/C NO: 311-062859-56-00015               └────────────────────────────┘
        SOLTO INDUSTRIES CO, LTD.            Michael Chang
        ↑ 파란색 강조                          Managing Director

                                          ──────────────────
                                            Accepted by   ← 수령자 서명 자리
```

### 1. 누락 발견 (이전 분석본에서 빠진 것)

이전 INT-008 분석에서 명시하지 않았던 항목:

1. **상단 큰 SOLTO 로고** (대문자 SOLTO, 가운데 정렬, 별도 워드마크) — 모든 PI에 고정
2. **PO NO 표기 위치 — 좌상단 (수신처보다 위)**, 일반 인보이스의 박스 8 (우측)과 다름
3. **(FIRM) vs (TENTATIVE) 마커** — 제목 아래 한 줄. PI 발행 단계 표시 (FIRM=확정, TENTATIVE=임시)
4. **"Dear Sirs," + 본문 1줄** — 비즈니스 레터 양식. PI는 "offer 제시" 형태(인보이스보다 격식체)
5. **+2% tolerance**가 9번 항목 *아래에 들여쓰기*로 들어감 — 빨간색 강조
6. **`A/C NO`와 `SOLTO INDUSTRIES CO, LTD.` 파란색 강조** — 결제 정보 시각적 부각
7. **2개 서명 영역**:
   - 좌측: "Accepted by" — 수령자(SP) 서명 자리 (인쇄 후 받음)
   - 우측: SOLTO 도장 + Michael Chang Managing Director (발행 시 자동)
8. **빈 라인 영역이 길게 비어있음** — 1페이지에 다중 라인 추가 가능 (FOB 단가 다양 시)
9. **회사명 표기 — `KIMA BLDG`** (STPO 양식의 KAIMA와 다름. STPO 양식이 오타. PI/Invoice는 KIMA로 일관)
10. **A/C NO 전용 줄** + 다음 줄에 SOLTO INDUSTRIES CO, LTD. (계좌명) — 2줄 포맷

### 2. 라인 테이블 6컬럼 (Location 컬럼 핵심)

| 컬럼 | 의미 | 비고 |
|---|---|---|
| **Location** | "Korea" / "Vietnam" — **공장 국가** | 라인이 KR 출고/VN 출고인지 표시. D04c invoice_lines.location 컬럼과 동일 패턴 |
| Description | 아이템명 (굵게) + 컬러 (sub-line) | STPO와 비슷한 2단 표기 |
| Quantity | "77MTS" — MT 표기 | M의 미터 |
| Unit Price | "US$8.80" — FOB 기준 | 1번 항목 Price term와 일치 |
| Amount | "US$677.60" — qty × price | |
| **X-MILL Date** | "2025-05-19" — 공장 출고예정일 | sales_orders.confirmed_xmill 매핑 |

### 3. 9개 조건 항목 정형화 패턴

기존 분석에서도 언급됐으나 풀스캔으로 확인:
- 대부분 라인이 비어있음 (": " 콜론만) → 해당 PI에 의미 없는 조건은 비움
- **3번 Terms of Payment**가 거의 항상 채워짐 — SP별 디폴트(60/90)
- **6번 Packing**도 거의 항상 — "Standard export packing (Loose packing)" 디폴트
- **1번 Price term**도 거의 항상 — "FOB" 디폴트
- 4번 Validity는 연도 끝까지 — "Good until THE END OF YYYY" 패턴

### 4. ERP 매핑 시사점 (재정리)

기존 매핑은 단일 라인 기준이었음. 풀스캔 결과:

| PI 영역 | DB 매핑 |
|---|---|
| SOLTO 로고 + 회사명 + 주소/Tel/Fax | `solto_entities` 헤더 — KR_LEGAL |
| PO NO (수신 PO#) | `invoices.metadata` 또는 별도 `external_po_number` |
| 발행일자 | `invoices.invoice_date` |
| 수신처 (SUPERL(CAMBODIA)) | `invoices.sp_id` → bp_id |
| (FIRM)/(TENTATIVE) | `invoices.status` (FIRM='ISSUED'/TENTATIVE='DRAFT' 매핑 또는 별도 컬럼) |
| 9개 조건 | `invoices.metadata` JSONB — 9개 키 또는 별도 `invoice_terms` 테이블 |
| Location 컬럼 | `invoice_lines.location` (이미 D04c에 있음 — Korea/Vietnam) |
| Description (item+color) | `invoice_lines.item_id + color_id` |
| X-MILL Date | `sales_orders.confirmed_xmill` 또는 `invoice_lines.x_mill_date` |
| Bank info | `solto_entities.bank_name/branch/address/account_no/swift_code` (이미 D04c) |
| 도장 + 서명 + 직책 | `solto_entities.signature_image_path` + `director_name`/`director_title` (이미 D04c) |
| Accepted by 자리 | 빈 자리 (수령자 인쇄 후 서명) — PDF 템플릿 고정 |

### 5. PI vs Commercial Invoice (양식 차이)

| 항목 | PI | Commercial Invoice (16박스) |
|---|---|---|
| 제목 | PROFORMA INVOICE | COMMERCIAL INVOICE |
| 헤더 형식 | SOLTO 로고 + 좌/우 정보 (자유 형식) | 16박스 그리드 |
| 발행 시점 | **출하 전** (오더 확정 후) | **출하 후** (선적 시) |
| Box 12 마커 | 없음 | 3자무역 마커 5필드 |
| 9개 조건 항목 | 있음 (price term/payment/inspection 등) | 없음 (각 박스에 분산) |
| L/C 정보 박스 | 없음 (3번 항목으로) | Box 9, 10 (별도) |
| (FIRM)/(TENTATIVE) | 있음 | 없음 (status로 표기) |
| Bank info 위치 | 페이지 2 또는 하단 | Box 10 또는 13 안 |
| Accepted by | 있음 (수령자 서명) | 없음 (Box 16 발행자만) |

→ PI와 Invoice는 **다른 양식**. ERP에서 둘 다 `invoices` 테이블에 저장하지만 invoice_type으로 구분 + 다른 PDF 템플릿 사용.
