# VNS-016: Solto Packing List (DLUXE BATAAN)

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/vietnam files/1. SALES TEAM/Unrelated to KR file/15. Solto Packing List... |
| 역할 | VN 발행 Packing List — VNS-015(Invoice)와 세트 |
| 데이터 | 89행 × 23컬럼 |
| INV# | ST-26-V001 (동일) |

---

## 핵심

VNS-015(Commercial Invoice)와 동일 INV#의 Packing List.
Invoice + PL = 세트로 발행 (SHP-007에서도 확인된 패턴).

89행 × 23컬럼 → 롤별 상세 패킹 정보 (NW/GW/CBM).

VNS-001 cross-reference: 12, 14와 연결.

---

## 타 파일과의 연결고리
- `VNS__commercial-invoice.md` (VNS-015): 동일 INV# 인보이스
- `VNS__full-packing-list.md` (VNS-013): FULIN 패킹 상세 → 이 PL의 원천
- `SHP__sample-invoice-stella.md` (SHP-007): Invoice+PL 세트 구조
