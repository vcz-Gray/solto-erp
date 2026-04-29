# MKO-009: MK 오더팀 - 샘플 인보이스.xls

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/mk 오더/MK 오더팀 - 샘플 인보이스.xls |
| 문서 종류 | COMMERCIAL INVOICE (샘플 출고용) |
| 시트 수 | 1개 |
| 수신처 | THE WELL LEATHERWARE MFY.LTD. (홍콩) |
| 인보이스 번호 | ST-26-K108 |
| 역할 | 샘플 소량 출고 시 발행하는 인보이스 (정규 인보이스와 구조 동일) |

---

## 문서 구조

### 헤더 필드

| 필드 | 값 |
|------|-----|
| 1. Shipper/Exporter | SOLTO INDUSTRIES CO., LTD. |
| 2. For account & Risk | THE WELL LEATHERWARE MFY.LTD. |
| 주소 | 3A, 3/F, FOOK ON FACTORY BLDG, 1123 CANTON ROAD, MONGKOK, KOWLOON, HONGKONG |
| Attn | Mila Fang / Tel: 852-23916317 |
| 3. Notify Party | SAME AS ABOVE |
| 4. Port of loading | SEOUL/KOREA |
| 5. Final destination | HK (홍콩) |
| 6. Carrier | NSE |
| 7. Sailing on or about | (Excel 시리얼 날짜) |
| 8. Invoice No & Date | ST-26-K108 / (날짜) |
| 9. L/C | (공란) |
| 10. Payment account | 311-062859-56-00015 (IBK 기업은행) |
| Swift Code | IBKOKRSEXXX |

### 라인 아이템 구조

**컬럼**: Marks & Numbers | Description | QTY(MT) | Compensation QTY(MT) | USD Unit | USD Total

| Section | PO# | 아이템 | 컬러 | QTY(m) | 단가 | 금액 |
|---------|-----|--------|------|--------|------|------|
| *PVC LEATHER | WSPO203088 | MK SIG SEMI LUX SM | BRIGHT CORNFLOWER/LT TONAL(#14-) | 5 | 8.55 | 42.75 |
| | | | PRUSSIAN BLUE/LT TONAL(#19-392-) | 5 | 8.55 | 42.75 |
| | | | GRENADINE/LT TONAL(#16-1539) | 5 | 8.55 | 42.75 |
| | | | KHAKI/DK TONAL(#17-1038) | 5 | 8.55 | 42.75 |
| | | | OPTIC WHITE/ALUMINUM | 3 | 8.55 | 25.65 |
| | | | PALE JADE/OPTIC WHITE | 3 | 8.55 | 25.65 |
| | | | SOFT PINK/OXBLOOD | 3 | 8.55 | 25.65 |
| | WSPO203270 | 1.6mm DBLSD MK SIG MD / NAPPA | BROWN/LUGGAGE | 3 | 15.1 | 45.30 |
| **합계** | | | | **32m** | | **USD 293.25** |

---

## 발견된 특이사항

### 1. 샘플 전용 마킹
- `*SAMPLE` — Description에 명시
- `*HS CODE: 5903 10 0000` — PVC 원단 HS코드
- 소량(3~5m) 출고

### 2. 컬러명에 Pantone 코드 포함
- `BRIGHT CORNFLOWER/LT TONAL(#14-)` — Pantone 컬러 코드 포함
- `PRUSSIAN BLUE/LT TONAL(#19-392-)` — # 이후가 Pantone 번호
- → 샘플 인보이스에는 색상 관리용 Pantone 코드 포함

### 3. Carrier: NSE
- NSE = Not Shipped/Express? 또는 특수 운송사
- 소량 샘플이므로 일반 해상/항공과 다른 운송 방식

### 4. HS CODE: 5903 10 0000
- 직물제품 (PVC 코팅 원단) 관세 코드
- 모든 MK/COACH PVC 소재 = 이 HS코드 추정

### 5. THE WELL LEATHERWARE 담당자
- Mila Fang / Tel: 852-23916317
- 홍콩 사무소 담당자

### 6. COMPENSATION QTY 컬럼
- `14. Quantity / COMPENSATION QTY` — 수량/보상수량 컬럼
- 보상 출고분이 있을 경우 별도 수량 기재
- 이 파일에서는 COMPENSATION은 비어있음

---

## ERP 설계 시사점

1. **샘플 인보이스 구분**: 정규 Commercial Invoice와 동일 템플릿, `is_sample=True` 플래그
2. **Pantone 코드**: 컬러명에 Pantone 코드 포함 → `color_pantone` 컬럼 별도 관리
3. **HS CODE**: 제품 카테고리별 HS코드 마스터 (`hs_code_master` 테이블)
4. **COMPENSATION 수량**: 보상 출고분 별도 컬럼 (`compensation_qty`)
5. **Swift Code 고정값**: `IBKOKRSEXXX` → 시스템 설정값으로 관리

---

## 타 파일과의 연결고리
- `INT__pi-format.md` (INT-008): PI 구조와 Commercial Invoice 구조 비교
- `MKO__pi.md` (MKO-005): PI → Commercial Invoice 연결
- `SHP__commercial-invoice.md`: 정규 Commercial Invoice 상세

---

## 🆕 2026-04-29 PDF 풀스캔 (ST-26-K108 — 16박스 양식 정밀 분석)

### 0. 양식 좌표 (Grid 16-Box)

```
                          COMMERCIAL INVOICE (가운데 큰 글자)
┌───────────────────────────────────┬──────────────────────────────────────────┐
│ 1. Shipper/Exporter               │ 8. No.& date of invoice                  │
│   SOLTO INDUSTRIES CO., LTD.      │   ST-26-K108        2026.2.20            │
│   4/5 Floor, KIMA BLDG, 14,       │                                          │
│   Teheran-ro 81-gil, Gangnam-gu,  │ 9. No. & date of L/C                     │
│   Seoul, Republic of Korea, 06168 │   (비어있음)                              │
│   Tel:(82-2)2658-2042 Fax:...     │                                          │
├───────────────────────────────────┼──────────────────────────────────────────┤
│ 2. For account&Risk messrs        │ 10. L/C issuing bank                     │
│   THE WELL LEATHERWARE MFY.LTD.   │   Payment account: 311-062859-56-00015   │
│   3A ,3/F , FOOK ON FACTORY BLDG, │   Bank Name: Industrial Bank of Korea    │
│   1123 CANTON ROAD, MONGKOK       │     (Gayang-Dong Branch)                 │
│   KOWLOON, HONGKONG               │   Bank Address: 684-1, Dungchon-Dong,    │
│   Attn:Mila Fang Tel:852-23916317 │     Gangseo-Gu, Seoul, Korea             │
│                                   │   Swift Code: IBKOKRSEXXX                │
├───────────────────────────────────┼──────────────────────────────────────────┤
│ 3. Notify Party                   │ 11. Remarks                              │
│   SAME AS ABOVE                   │   (비어있음)                              │
├───────────────┬───────────────────┼──────────────────────────────────────────┤
│ 4. Port of    │ 5. Final          │ (병합 영역 — Box 10 연결)                  │
│  loading      │  destination      │                                          │
│  SEOUL/KOREA  │  HK               │                                          │
├───────────────┼───────────────────┤                                          │
│ 6. Carrier    │ 7. Sailing on or  │                                          │
│  NSE          │  about 20.Feb.26  │                                          │
├───────────────┴───────────────────┴───────────────────────────────────────────┤
│ 12. Marks and numbers │ 13. Description │ 14. Quantity / COMPENSATION QTTY /  │
│   of PKGS             │  of goods       │      Unit-price / Amount            │
│   (비어있음)           │  *PVC LEATHER   │      MT     MT     USD     USD       │
│                       │  *HS CODE:      │                                     │
│                       │   5903 10 0000  │                                     │
│                       │  *SAMPLE        │                                     │
│                       │                 │                                     │
│                       │ WSPO203088      │                                     │
│                       │ MK SIG SEMI...  │                                     │
│                       │  BRIGHT CORN... │      5.0MT          $8.55  $42.75   │
│                       │  PRUSSIAN BLUE  │      5.0MT          $8.55  $42.75   │
│                       │  GRENADINE      │      5.0MT          $8.55  $42.75   │
│                       │  KHAKI/DK TONAL │      5.0MT          $8.55  $42.75   │
│                       │  OPTIC WHITE/AL │      3.0MT          $8.55  $25.65   │
│                       │  PALE JADE/OPT  │      3.0MT          $8.55  $25.65   │
│                       │  SOFT PINK/OXBL │      3.0MT          $8.55  $25.65   │
│                       │                 │                                     │
│                       │ WSPO203270      │                                     │
│                       │ 1.6mm DBLSD MK  │                                     │
│                       │ SIG MD/NAPPA PU │                                     │
│                       │ BACKING         │                                     │
│                       │  BROWN/LUGGAGE  │      3.0MT          $15.10 $45.30   │
│                       │                 │                                     │
│                       │ <PAYMENT ACCT>  │                                     │
│                       │ BANK NAME:...   │                                     │
│                       │ ADD:...         │                                     │
│                       │ A/C NO:...      │                                     │
│                       │ Swift Code:...  │                                     │
│                       │                 │                                     │
│                       │   TOTAL  32.0MT          US$293.25                    │
│                       │   ////////////////////////////////                    │
├───────────────────────┴─────────────────┼─────────────────────────────────────┤
│ 15. Tel : (822)2658-2042                │ 16. Signed by                       │
│     Fax : (822)2658-3717                │   (도장: SOLTO INDUSTRIES CO., LTD. │
│     E-Mail : michael@solto.biz          │    + Michael Chang President 서명)  │
└─────────────────────────────────────────┴─────────────────────────────────────┘
```

### 1. Box별 정확한 의미

| Box | 라벨 | 데이터 | 가변성 |
|---|---|---|---|
| **1** | Shipper/Exporter | 솔토 정보 | 고정 (entity) |
| **2** | **For account&Risk messrs** | SP 정보 (이 양식의 라벨 — K130에선 "Bill to") | **라벨 가변** |
| **3** | Notify Party | 실 수하인 (SAME AS ABOVE 가능) | |
| **4** | Port of loading | SEOUL/KOREA (KR 출고) | shipment.etd_port |
| **5** | Final destination | HK | shipment.destination |
| **6** | Carrier | NSE (포워더 코드) | |
| **7** | Sailing on or about | 20.Feb.26 (ETD 날짜) | shipment.etd |
| **8** | No. & date of invoice | ST-26-K108 / 2026.2.20 | invoices.invoice_number, invoice_date |
| **9** | No. & date of L/C | (비어있음) | T/T 시 비움 |
| **10** | L/C issuing bank | Payment account 정보 (L/C 없으면 솔토 계좌 정보) | |
| **11** | Remarks | (비어있음 — K108) | DHL ACC 등 들어갈 자리 |
| **12** | Marks and numbers of PKGS | (비어있음 — K108) | 3자무역시 GOLDEN STAR 등 |
| **13** | Description of goods | 카테고리 + HS code + 분류(*SAMPLE) + PO# 그룹별 라인 | |
| **14** | Quantity /COMPENSATION QTTY/ Unit-price / Amount | 4컬럼 (보상 컬럼 포함) | **3 or 4 가변** |
| **15** | Tel/Fax/Email | 솔토 연락처 | 고정 |
| **16** | Signed by | Authorized Signature + 도장 | 결재 시스템 연동 |

### 2. Box 13 Description 구조 (한 인보이스 = 다중 PO 그룹)

```
*PVC LEATHER         ← 카테고리 마커 (별표 *)
*HS CODE: 5903 10 0000 ← HS 10자리 풀
*SAMPLE              ← 인보이스 분류 마커

[그룹 1: SP의 PO 번호]
WSPO203088           ← SP 측 PO# (이게 마커)
MK SIG SEMI LUX SM   ← 아이템 메인명
  BRIGHT CORNFLOWER/LT TONAL(#14-4122)  ← 컬러 + (Pantone 코드)
  PRUSSIAN BLUE/LT TONAL(#19-3928)
  GRENADINE/LT TONAL(#16-1539)
  KHAKI/DK TONAL(#17-1038)
  OPTIC WHITE/ALUMINUM     ← Pantone 미표기 가능
  PALE JADE/OPTIC WHITE
  SOFT PINK/OXBLOOD

[그룹 2: 다른 PO]
WSPO203270
1.6mm DBLSD MK SIG MD / NAPPA PU BACKING  ← 아이템명에 두께/양면/백킹 포함 변형
  BROWN/LUGGAGE
```

### 3. Box 14 4컬럼 모드 (보상 출고)

| Qty (MT) | Compensation QTTY (MT) | Unit Price (USD) | Amount (USD) |
|---|---|---|---|
| 5.0MT | (비어있음) | $8.55 | $42.75 |
| ... | ... | ... | ... |

이 양식의 Compensation 컬럼은 **NC 보상 출고(CPS)**일 때 채워짐. 정상 출고는 비워둠. 양식엔 4컬럼이 있으나 데이터는 Q'ty만.

### 4. 누락 발견 (이전 분석본에서 빠진 것)

1. **HS CODE 풀 10자리** "5903 10 0000" (이전 6자리 392112만 언급)
2. **Box 13의 PO 그룹 마커 패턴** (WSPO203088 등 SP의 PO 번호로 그룹 분리)
3. **컬러 옆 Pantone 코드** (#14-4122 등)
4. **아이템명 변형** ("1.6mm DBLSD MK SIG MD / NAPPA PU BACKING" — 두께/양면/백킹 표기)
5. **Box 13 안에 PAYMENT ACCOUNT 블록 한 번 더 표시** (Box 10과 중복 — 강조용)
6. **TOTAL 행 아래 //// 슬래시** (라인 마감 표시)
7. **Box 16 도장** — 회사명+직책+이름 (Michael Chang President)
