# PO-006: 1000105386MKTE P (Rv1).pdf

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/mk 오더/각종 PO장 예시/1000105386MKTE P (Rv1).pdf |
| SP | **D'LUXE GROUP (SUPERL 계열)** |
| PO# | **1000105386MKTE P** |
| 형식 | PDF 3페이지 (PO-005의 6페이지보다 짧음) |
| Created | 2026-02-02 / Revised: 2026-02-04 |

---

## PO-005(MKTE B) vs PO-006(MKTE P) 비교

| 항목 | MKTE B (PO-005) | MKTE P (PO-006) |
|------|----------------|----------------|
| PO# suffix | **B** (Blank=단색) | **P** (Print=프린트) |
| 페이지 | 6 | **3** (프린트 물량이 적음) |
| 아이템 | MK SIG COATED TWILL-MD | SAFFIANO PVC 1.0MM + MK SIG COATED TWILL SM + MD |
| 단가 | $8.35 | **$4.50** (SAFFIANO) / $8.15 (SM) / $8.35 (MD) |

---

## SUPP No. (솔토 공급자 코드) 매핑 확정

| SUPP No. | Description | 대응 위클리명 |
|---------|-------------|------------|
| **S-02-0012** | SAFFIANO PVC 1.0MM | MK SOLTO SAFFIANO PVC 1.0mm |
| **S-02-0042** | MK SIG COATED TWILL-MD | MK SIG MD |
| **S-02-0082** | MK SIG COATED TWILL SM (OUTLET BACKING) | MK SIG SM |

→ **솔토 내부 아이템 코드 3개 확정** (PO-005의 S-02-0042와 합산)

---

## TE 코드 (D'LUXE 아이템 코드)

| TE 코드 | 아이템 |
|---------|--------|
| TE00000635 | SAFFIANO PVC 1.0MM - LILAC |
| TE00000659 | SAFFIANO PVC 1.0MM - PEARL GREY |
| TE00013768 | MK SIG COATED TWILL SM - CAMEL/DARK TONAL |
| TE00016443 | MK SIG COATED TWILL-MD - LILAC/LIGHT TONAL |
| TE00016448 | (추가 아이템) |

---

## 발견된 특이사항

### 1. SAFFIANO PVC $4.50 vs MK SIG SM $8.15
- SAFFIANO PVC = $4.50/M → 가장 저렴한 아이템
- MK SIG SM(COATED TWILL) = $8.15/M
- MK SIG MD = $8.35/M
→ 아이템별 단가 차이 2배 가까이

### 2. Composition 차이
- SAFFIANO PVC: **88.92% PVC, 11.08% polyester** (PU 없음)
- COATED TWILL: PVC 89.4%, Polyester 9.6%, PU 1%
→ SAFFIANO와 COATED TWILL의 소재 구성이 다름

### 3. "(M = 1 YD)" 표기
- SAFFIANO PVC 행에 "(M = 1 YD)" → 미터=야드로 환산?
- 실제로는 미터 단위 (위클리 확인)

### 4. MKTE P = 소량/프린트
- B(단색) 6페이지 vs P(프린트) 3페이지
- 프린트 아이템은 벌크 대비 소량

---

## ERP 설계 시사점

1. **SUPP No. 매핑 테이블**: S-02-0012/0042/0082 → 아이템 마스터코드 연결
2. **TE 코드 매핑**: D'LUXE TE코드 → 솔토 아이템+컬러 매핑
3. **MKTE B/P 자동 구분**: PO# suffix 파싱 → Blank/Print 태깅

---

## 타 파일과의 연결고리
- `PO__mkte-b-rv1.md` (PO-005): MKTE B(단색) 버전 — SUPP No. 비교
- `MKD__test-form-new.md` (MKD-015): FDS Composition과 이 PO Description 비교
- `MKO__pi.md` (MKO-005): D'LUXE PI와 이 PO 대응
