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
