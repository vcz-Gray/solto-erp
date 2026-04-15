# COD-008: ST-26-V187 UNIVERSAL Invoice.xlsx

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/코치 개발팀/4. 인보이스 자동화/VN샘플발송/ST-26-V187- UNIVERSAL-3 MAR ETD.xlsx |
| 역할 | **베트남 샘플 Commercial Invoice** — 3자 무역 구조 |
| 시트 | PL-V1270 (57행 × 10컬럼) |
| INV# | ST-26-V187 |
| 날짜 | 2026-03-03 |

---

## 핵심: 3자 무역 구조 확인

```
Shipper/Exporter: FULIN PLASTIC INDUSTRY JOINT STOCK COMPANY BRANCH
                  PLOT NO.109 AMATA INDUSTRIAL PARK, DONG NAI, VIETNAM
                  **ON BEHALF OF SOLTO INDUSTRIES CO., LTD.**

Exporter/Seller: SOLTO INDUSTRIES CO., LTD.

Payment: FOB HO CHI MINH
         T/T 90 DAYS AFTER SHIPMENT
```

→ **FULIN이 SOLTO를 대신하여(on behalf of) 출고** — 3자 무역 구조
- 실제 물건: FULIN(베트남 공장) → SP
- 서류상: SOLTO(한국) → SP
- 결제: SP → SOLTO (T/T 90일) → FULIN

---

## 발견된 특이사항

### 1. "ON BEHALF OF SOLTO" = 위탁 출하
- FULIN이 SOLTO 이름으로 출하
- INT-003 기본설문의 "FULIN→SP 직출" 확인

### 2. T/T 90 DAYS = 코치/KS 결제 조건
- MK: 60일 / COACH·KS: **90일** (INT-008 확인)

### 3. V코드 인보이스: ST-26-V187
- V = Vietnam 출고 인보이스

---

## ERP 설계 시사점

1. **3자 무역 인보이스**: shipper=FULIN, seller=SOLTO → `on_behalf_of` 관계
2. **VN 인보이스 자동생성**: FULIN 출고 → 인보이스 자동 생성 (FULIN 주소+SOLTO 명의)

---

## 타 파일과의 연결고리
- `COD__pl-vn-sample.md` (COD-009): 동일 건의 Packing List (PDF)
- `SHP__contract-corp.md` (SHP-018): FULIN 계약서
- `SHP__invoice-film-fulin.md` (SHP-019): FULIN 전사지 인보이스
