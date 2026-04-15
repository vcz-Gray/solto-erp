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
