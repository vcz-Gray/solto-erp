# SHP-007: 샘플 인보이스 STELLA ST-26-K130.xls

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/출고/1. 샘플 바잉앤셀링/샘플 인보이스 STELLA ST-26-K130(2026.02.27) - MK Indonesia (sample).xls |
| 역할 | 샘플 Commercial Invoice + Packing List 세트 문서 |
| 시트 | SUPERL (113행 × 8컬럼 — 하나의 시트에 Invoice + PL 연속) |
| 인보이스# | ST-26-K130 |
| 날짜 | 2026-02-27 |

---

## Commercial Invoice 부분 (Row 1~58)

### 헤더 정보
| 필드 | 값 |
|------|-----|
| Shipper | SOLTO INDUSTRIES CO., LTD. |
| Bill to | STELLA INTERNATIONAL TRADING (MACAO COMMERCIAL OFFSHORE) LTD |
| 주소 | AVENIDA DE MARCIANO BAPTISTA NO.26, CENTRO COMERCIAL CHONG FOK B10, MACAU |
| Notify Party | **PT.YOUNG TREE INDUSTRIES** (인도네시아) |
| 주소 | JALAN RAYA BANAR RT 7 RW 2 KETIMANG, WONOAYU SIDOARJO 61261, INDONESIA |
| ATTN | DEA |
| Port of loading | SEOUL/KOREA |
| Final destination | INDONESIA |
| Carrier | **DHL** (DHL ACC: 953481107) |
| Payment | T/T |

### 라인 아이템
```
*FOB KOREA
*PVC LEATHER

GOLDEN STAR  (SP 공장명)
PO#: DDSOGD26020090
```

| ITEM | COLOR | QTY(m) | U/PRICE | AMOUNT |
|------|-------|--------|---------|--------|
| MK SIG SM | BROWN | 2 | 8.15 | 16.3 |
| MK SIG SM (50g nonwoven) | BROWN | 2 | 7.45 | 14.9 |
| **TOTAL** | | **4** | | **31.20** |

---

## Packing List 부분 (Row 60~113)

### 헤더 동일 + 추가 정보
- ATTN: **ERIC WANG/GENERAL MANAGER** (인보이스와 다른 담당자)

### Packing 상세
```
14. Quantity / NET WEIGHT / GROSS WEIGHT
    ACTUAL Q'TY | CPS Q'TY | TOTAL Q'TY | N/W | G/W
```

| ITEM | COLOR | Actual | Total | N/W(kg) | G/W(kg) | Carton |
|------|-------|--------|-------|---------|---------|--------|
| MK SIG SM | BROWN | 2.0 | 2.0 | 2.64 | 3.14 | 1 |
| MK SIG SM (50g nonwoven) | BROWN | 2.0 | 2.0 | 2.64 | 3.14 | 1 |
| **TOTAL** | | **4.0** | **4.0** | **5.28** | **6.28** | **2** |

---

## 발견된 특이사항

### 1. Commercial Invoice + Packing List = 세트 (한 파일)
- 하나의 시트(SUPERL)에 Invoice(Row 1~58) + PL(Row 60~113) 연속
- 동일 INV# (ST-26-K130) 사용

### 2. Bill to ≠ Notify Party
- **Bill to**: STELLA INTERNATIONAL TRADING **(마카오)** — 결제 법인
- **Notify Party**: PT.YOUNG TREE INDUSTRIES **(인도네시아)** — 실제 수화인
- → 3자 무역 구조 (솔토 → 마카오 STELLA → 인도네시아 PT.YOUNG TREE)

### 3. GOLDEN STAR = STELLA 하위 공장
- 시트명: SUPERL (SP 그룹?)
- Invoice 내: "GOLDEN STAR" (공장명)
- PO#: DDSOGD26020090

### 4. DHL 계정번호 명시
- DHL ACC: 953481107 → 솔토 DHL 계정

### 5. CPS Q'TY 컬럼
- CPS = Compensation? 보상 수량 컬럼 (이 건에서는 비어있음)
- MKO-009에서도 COMPENSATION QTY 컬럼 확인됨

### 6. MADE IN KOREA 원산지
- "ORIGINAL COUNTRY: MADE IN KOREA" 명기
- 유성 씨앤에프 생산 → 한국산

---

## ERP 설계 시사점

1. **Invoice+PL 세트 자동생성**: 한 번에 Invoice + Packing List 세트로 생성
2. **3자 무역 구조**: Bill to(결제법인) ≠ Notify Party(수화인) → `bill_to_id` + `notify_party_id`
3. **Packing 상세**: N/W(순중량), G/W(총중량), Carton 수 → `packing_details` 테이블
4. **DHL 계정**: 물류업체별 계정번호 마스터

---

## 타 파일과의 연결고리
- `MKO__sample-invoice.md` (MKO-009): THE WELL 수신 인보이스 (동일 양식, 다른 수신처)
- `SHP__sample-bs.md` (SHP-006): ST-26-K130 건이 B&S에 기재됨
- `SHP__invoice-film-fulin.md` (SHP-019): FULIN 인보이스 (다른 제품군, 동일 양식)

---

## 🆕 2026-04-29 PDF 풀스캔 (ST-26-K130 — 16박스 변형)

### 0. K108 vs K130 차이 (양식 변형 매트릭스)

같은 16박스 양식이지만 **셀별 라벨/데이터 가변**:

| Box | K108 (HK) | K130 (Indonesia) | 차이 트리거 |
|---|---|---|---|
| **2** 라벨 | "For account&Risk messrs" | **"Bill to"** | SP 관행 |
| **2** 데이터 | THE WELL LEATHERWARE (직접 수하) | STELLA INTERNATIONAL TRADING MACAO (3자) | 3자무역 |
| **3** Notify | SAME AS ABOVE | **PT.YOUNG TREE INDUSTRIES** (실 인도네시아 공장) | 실 수하 표시 |
| **6** Carrier | NSE (해상) | **DHL** | 샘플 → 항공 |
| **9** | (비어있음) | **"T/T"** | 결제조건 라벨로 활용 |
| **10** | Bank Payment account 정보 | **(비어있음)** | K130은 Box 11에 |
| **11** Remarks | (비어있음) | **Bank info + DHL ACC: 953481107** | 항공 시 ACC 필요 |
| **12** Marks | (비어있음) | **GOLDEN STAR** + PO# / ITEM# / COLOR / Q'TY / CARTON NO. / ORIGINAL COUNTRY: MADE IN KOREA | 3자무역 마커 |
| **13** PO 그룹 마커 | WSPO203088 (SP 자체) | **DDSOGD26020090** (다른 형식 SP 코드) | SP별 PO 형식 |
| **14** 컬럼 | 4컬럼 (Compensation 포함) | **3컬럼** | 보상 가능성 |
| **14** *SAMPLE | 표시 | (Box 13 *FOB KOREA 표시) | |

### 1. K130 양식 좌표 (그리는 순서)

```
                           COMMERCIAL INVOICE
┌───────────────────────────────────┬──────────────────────────────────────────┐
│ 1. Shipper/Exporter               │ 8. No.& date of invoice                  │
│   SOLTO INDUSTRIES CO., LTD.      │   ST-26-K130        2026.2.27            │
│   4/5 Floor, KIMA BLDG, 14,       │ 9. No. & date of L/C                     │
│   Teheran-ro 81-gil, Gangnam-gu,  │   T/T  ← 결제조건 라벨로 활용              │
│   Seoul, Republic of Korea, 06168 │                                          │
│   TEL :822-2658 2042 FAX:...      │                                          │
├───────────────────────────────────┼──────────────────────────────────────────┤
│ 2. Bill to                        │ 10. L/C issuing bank                     │
│   STELLA INTERNATIONAL TRADING    │   (비어있음)                              │
│   (MACAO COMMERCIAL OFFSHORE) LTD │                                          │
│   AVENI A DE MARCIANO BAPTISTA    │                                          │
│   NO.26.54B, MACAU                │                                          │
│   TEL: 853-28785370               │                                          │
├───────────────────────────────────┼──────────────────────────────────────────┤
│ 3. Notify Party                   │ 11. Remarks                              │
│   PT.YOUNG TREE INDUSTRIES        │   BANK NAME: INDUSTRIAL BANK OF KOREA    │
│   JALAN RAYA BANAR RT 7 RW 2      │     (GAYANG-DONG BRANCH)                 │
│   KETIMANG, WONOAYU SIDOARJO      │   ADD: 684-1, DUNGCHON-DONG,...          │
│   61261, INDONESIA                │   A/C NO: 311-062859-56-00015            │
│   ATTN: DEA                       │     SOLTO INDUSTRIES CO, LTD.            │
│   TEL :(62)31-8857417             │   Swift Code: IBKOKRSEXXX                │
│   FAX:(62)31-8857416              │   DHL ACC: 953481107  ← 운송 계정         │
├───────────────┬───────────────────┼──────────────────────────────────────────┤
│ 4. Port of    │ 5. Final          │                                          │
│  loading      │  destination      │                                          │
│  SEOUL/KOREA  │  INDONESIA        │                                          │
├───────────────┼───────────────────┤                                          │
│ 6. Carrier    │ 7. Sailing on or  │                                          │
│  DHL          │  about 2026.2.27  │                                          │
├───────────────┴───────────────────┴──────────────────────────────────────────┤
│ 12. Marks and numbers│ 13.Description of goods│ 14. Quantity / Unit-price /  │
│   of PKGS            │   *FOB KOREA           │      Amount                  │
│                      │   * PVC LEATHER        │      (MTS)  USD     USD      │
│   GOLDEN STAR        │                        │                              │
│   PO# :              │   DDSOGD26020090       │                              │
│   ITEM# :            │   MK SIG SM            │                              │
│   COLOR :            │     BROWN              │      2MTS  $8.15  $16.30     │
│   Q'TY :             │                        │                              │
│   CARTON NO.:        │   DDSOGD26020090       │                              │
│   ORIGINAL COUNTRY : │   MK SIG SM            │                              │
│   MADE IN KOREA      │   (50g nonwoven)       │                              │
│                      │     BROWN              │      2MTS  $7.45  $14.90     │
│                      │                        │                              │
│                      │   TOTAL  4MTS                       US$31.20          │
│                      │   //////////////////                                  │
├──────────────────────┴────────────────────────┼─────────────────────────────┤
│ 15. Tel : (822)2658-2042                      │ 16. Signed by               │
│     Fax : (822)2658-3717                      │   (SOLTO INDUSTRIES CO LTD  │
│     E-Mail : michael@solto.biz                │   + Michael Chang President │
│                                               │    서명 + 도장)              │
└───────────────────────────────────────────────┴─────────────────────────────┘
```

### 2. Box 12 "GOLDEN STAR" 마커 의미

3자무역 시 **선적 마커**:
- "GOLDEN STAR" = 매수인이 정한 마크명 (브랜드/코드)
- PO# / ITEM# / COLOR / Q'TY / CARTON NO. = 박스에 새기는 정보 라벨 (마커)
- ORIGINAL COUNTRY: MADE IN KOREA = 원산지 표기 (통관용)

→ ERP에선 `shipments.shipping_marks JSONB` 같은 컬럼으로 보관 (브랜드/PO/CartonNo/Origin 5필드 자유 입력).

### 3. Box 11 DHL ACC 의미

샘플은 **DHL Express** 항공 → 발신자(솔토) 부담으로 DHL 계정번호(ACC) 명시. SP가 자기 DHL 계정 사용 시 ACC 박스에 SP 계정 번호 기재 (이건 "Freight Collect at Destination" 패턴).

→ ERP `invoices` 또는 `shipments`에 `freight_account_number` 컬럼 권장.

### 4. K130 누락 발견

1. **Box 12 "GOLDEN STAR" 5필드 마커** 양식 (PO#/ITEM#/COLOR/Q'TY/CARTON NO./ORIGIN)
2. **Box 9 "T/T"가 결제조건 라벨로 활용** (No. & date of L/C 자리)
3. **Box 11에 Bank info + DHL ACC가 함께** (K108은 Box 10에 Bank, Box 11 비움)
4. **Box 13 *FOB KOREA** 마커 (가격 조건 명시 — K108은 *PVC LEATHER만)
5. **아이템 변형 "(50g nonwoven)" 부가 설명** — 같은 PO# 내에 2번 등장 (다른 백킹 두 가지)
6. **회사명 표기 K130 = "KIMA BLDG"** (K108과 동일, STPO의 KAIMA와 다름)
