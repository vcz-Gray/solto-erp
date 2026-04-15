# PO-012: ES-202601-01263 SOLTO MK.pdf

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/mk 오더/각종 PO장 예시/ES-202601-01263 SOLTO MK.pdf |
| SP | **MONTEREY MANUFACTURING PHILIPPINES INC.** |
| PO# | **ES-202601/01263** |
| 형식 | PDF 5페이지 |
| 주소 | Block 2, Lot 8 & 10, **Angeles Industrial Park-Special Economic Zone**, Bacolor, Pampanga, Philippines |

---

## SUPERL 그룹 3법인 PO 비교 확정

| 항목 | EH-SUPERL(CAM) | EK-SIGLO(CAM) | ES-MONTEREY(PH) |
|------|---------------|-------------|----------------|
| prefix | EH | EK | **ES** |
| Item Code | TPMK0051 | TPMK0127 | **TPMK0051** (=SUPERL과 동일!) |
| 단가 | $8.15 | $8.55 | **$8.60** |
| 양식 | 동일 | 동일 | **다름!** (인코딩 문제 없음, 깨끗한 PDF) |

---

## 발견된 특이사항

### 1. MONTEREY PO = 인코딩 문제 없음
- SUPERL/SIGLO PDF는 폰트 깨짐, MONTEREY는 정상
- 동일 그룹이지만 **PDF 생성 시스템이 다름**

### 2. 동일 Item Code(TPMK0051) 다른 단가
- SUPERL: $8.15 / MONTEREY: **$8.60** → SP(법인)별로 단가가 다름!
- 동일 아이템인데 캄보디아 vs 필리핀 = 운송비 차이로 인한 단가 차이

### 3. Angeles Industrial Park SEZ
- 필리핀 경제특구 내 공장 → 관세 혜택

---

## 타 파일과의 연결고리
- `PO__eh-takeover-ph.md` (PO-010): SUPERL(CAM) 비교
- `PO__ek.md` (PO-011): SIGLO(CAM) 비교
- `MKO__sp-distribution.md` (MKO-002): MONTEREY MANUFACTURING PHILIPPINES
