# VNS-012: Shipping instruction (DLUXE BATAAN)

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/vietnam files/1. SALES TEAM/Unrelated to KR file/11. Shipping instruction... |
| 역할 | 배송 지시서 예시 (DLUXE BATAAN SEA ST-26-V001) |
| 데이터 | "Already explained" — VNS-006(Booking)과 세트 |

---

## 핵심

Booking request(VNS-006) → **Shipping instruction** → Invoice/PL 생성 순서.
VNS-001 cross-reference: 5, 13과 연결 (부킹 → 배송지시 → 패킹).

---

## 타 파일과의 연결고리
- `VNS__booking-request.md` (VNS-006): 부킹 요청 → 이 배송지시 생성
- `VNS__packing-detail.md` (VNS-014): 배송지시 → 패킹 상세
