# COD-010: ST-26-0220 FULIN PP FILM 400M.xls

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/코치 개발팀/4. 인보이스 자동화/필름발송/ST-26-0220 FULIN PP FILM 400M 2026.02.20-AGD.xls |
| 형식 | 전사지(PP Film) 소량 인보이스 — FULIN 발송 |
| INV# | ST-26-0220 (0-시리즈 = 전사지 전용?) |
| 수량 | 400M (소량 필름 발송) |
| 날짜 | 2026-02-20 |

---

## 구조
SHP-019(FULIN PP FILM 27,000M)과 동일 양식, 규모만 다름 (27,000M vs 400M).
- Shipper: SOLTO INDUSTRIES CO LTD
- Consignee: FULIN PLASTIC (TAX CODE: 02 00109445 002)
- 시트: inv (인보이스)

---

## 발견된 특이사항

### 1. INV# "ST-26-0220" — 0시리즈
- K코드(한국), V코드(베트남), G코드(거래명세표)와 다른 **0코드**
- 전사지 전용 인보이스 번호 체계?

---

## 타 파일과의 연결고리
- `SHP__invoice-film-fulin.md` (SHP-019): 대량 전사지 인보이스 (동일 양식)
- `COD__film-item-list.md` (COD-011): 필름 발송 아이템 리스트
