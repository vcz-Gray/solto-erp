# PO-014: JY260302004.jpg

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/mk 오더/각종 PO장 예시/JY260302004.jpg |
| SP | **DIM TAI INDUSTRIAL LIMITED** (홍콩) → JY LUX FOOTWEAR |
| PO# | **JY260302004** |
| 형식 | **JPG** (사진 캡처 — PO-013과 동일 양식!) |
| 주소 | SUITE 603, 6/F HANG COMM BLDG, 33 TORREN ST, CHEUNG SHA WAN, KL. |

---

## 이미지 내용 (OCR 수동 판독)

이전 세션에서 확인한 내용:
- DIM TAI INDUSTRIAL LIMITED = **JY LUX FOOTWEAR의 홍콩 법인명**
- 주소: Cheung Sha Wan (홍콩 장사완)
- 양식: MERIT ASCENT(PO-013)와 **동일한 양식 형태**

### 라인아이템
- MK SIG 관련 아이템들
- 수량: 100+ M 규모
- 단가: 확인 필요

---

## 발견된 특이사항

### 1. DIM TAI = JY LUX FOOTWEAR 법인명 확정
- 위클리: "JY LUX FOOTWEAR"
- PO: **"DIM TAI INDUSTRIAL LIMITED"**
→ `sp_aliases` 매핑: DIM TAI = JY LUX FOOTWEAR

### 2. MERIT ASCENT와 동일 양식
- PO-013(JT)과 PO-014(JY) = 동일한 PO 양식 사용
- 두 SP가 같은 시스템/양식 공유?
→ 중국 동관/홍콩 지역 SP들이 공통 양식 사용 가능성

### 3. JY prefix
- MKO-008 CEO 보고: "JY260304012" → 동일 형식
- JY = JY LUX의 약어

---

## ERP 설계 시사점

1. **SP alias**: DIM TAI INDUSTRIAL = JY LUX FOOTWEAR → `sp_aliases` 테이블
2. **공통 양식 그룹**: MERIT ASCENT + JY LUX = 동일 양식 → 파싱 템플릿 공유

---

## 타 파일과의 연결고리
- `PO__jt-jpg.md` (PO-013): MERIT ASCENT — 동일 양식
- `MKO__ceo-report.md` (MKO-008): JY260304015, JY260304012 PO# 확인
