# MKD-013: ST-25-K1523 JS sample INDONESIA.xls

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/MK 개발팀/3. 라벨 자동 생성/ST-25-K1523 - JS sample 2025.12.09- INDONESIA (BOYOLALI).xls |
| 형식 | 샘플 Commercial Invoice |
| INV# | ST-25-K1523 |
| 수신 | PT JSCORP BOYOLALI (인도네시아) |
| 날짜 | 2025-12-09 |

---

## 구조

MKO-009(샘플 인보이스)와 동일한 Commercial Invoice 양식:
- Shipper: SOLTO INDUSTRIES CO., LTD.
- For Account: **PT JSCORP BOYOLALI** (인도네시아 보얄리 JS 공장)
- 주소: DUKUH BUTUH RT.001/RW.002, KEC. MOJOSONGO, KAB. BOYOLALI (Postal: 57322)

---

## 발견된 특이사항

### 1. BOYOLALI = JS CORPORATION 인도네시아 공장 주소 확인
- PT JSCORP BOYOLALI → 보얄리 = JS의 인도네시아 생산 공장
- 위클리 DESTINATION "BOYOLALI"의 실제 주소

### 2. 개발팀 라벨 폴더에 인보이스 포함
- 개발팀이 PO를 받고 → 샘플 출고 시 인보이스를 직접 작성하는 경우
- 오더팀과 별개로 개발팀도 인보이스 작성 필요

---

## 타 파일과의 연결고리
- `MKO__sample-invoice.md` (MKO-009): 동일 양식 (THE WELL 수신)
- `SHP__sample-invoice-stella.md` (SHP-007): 동일 양식 (STELLA 수신)
- `MKD__label-req.md` (MKD-010): 이 인보이스가 참조 파일로 언급됨
