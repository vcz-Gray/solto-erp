# PO-024: SOLTO CP-202602_00384.pdf

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/mk 오더/각종 PO장 예시/SOLTO CP-202602_00384 2-28.pdf |
| SP | **Superl (Hong Kong) Limited** |
| PO# | **CP-202602/00384** |
| 날짜 | 2026-02-28 |

---

## PO 구조

| 필드 | 값 |
|------|-----|
| 주소 | 23/F, Clifford Centre, 778-784 Cheung Sha Wan Road, Lai Chi Kok, HK |
| Supplier No | **000400_085** (PO-010 SUPERL CAM과 동일!) |
| Payment Term | TT / Net 60 |
| Shipping Term | **EXW** (공장인도 — FOB와 다름!) |
| Department | T8 Merchandising |
| Purchaser | **Nicole Tang** |
| Month Plan | C |

---

## 발견된 특이사항

### 1. Shipping Term = **EXW** (Ex Works)
- 다른 SP: 대부분 **FOB** (본선인도)
- SUPERL HK: **EXW** (공장인도) → 운송 책임이 바이어에게
→ SP별 Incoterms가 다름 — `sp_incoterms` 필드

### 2. SUPERL 그룹 prefix 최종 확정
| prefix | 법인 | PO# 형식 |
|--------|------|---------|
| **EH** | SUPERL (CAM) | EH-YYYYMM/NNNNN |
| **EK** | SIGLO (CAM) | EK-YYYYMM/NNNNN |
| **ES** | MONTEREY (PH) | ES-YYYYMM/NNNNN |
| **CP** | SUPERL (HK) | **CP-YYYYMM/NNNNN** |

### 3. Supplier No 000400_085 = SUPERL 그룹 공통
- PO-010(SUPERL CAM): 000400_085
- PO-024(SUPERL HK): **000400_085** (동일!)
→ 법인이 달라도 **그룹 내 솔토 벤더 코드 동일**

---

## 타 파일과의 연결고리
- `PO__eh-takeover-ph.md` (PO-010): SUPERL CAM — 동일 벤더코드
- `PO__ek.md` (PO-011): SIGLO — 그룹 비교
