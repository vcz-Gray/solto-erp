# PO-011: EK-202602_00887 MK SOLTO.pdf

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/mk 오더/각종 PO장 예시/EK-202602_00887--MK--SOLTO.pdf |
| SP | **SIGLO (CAMBODIA) CO., LTD.** |
| PO# | **EK-202602/00887** |
| 형식 | PDF 5페이지 (PO-010과 동일 인코딩 문제) |

---

## PO-010(SUPERL CAM) vs PO-011(SIGLO CAM) 비교

| 항목 | EH (SUPERL) | EK (SIGLO) |
|------|------------|-----------|
| PO# prefix | **EH** | **EK** |
| Item Code | TPMK**0051** | TPMK**0127** |
| 단가 | $8.15 (SM), $8.8 (MD) | **$8.55** (SEMI LUX?) |
| 양식 | 동일 | 동일 (SUPERL 그룹 공통 양식) |

---

## 발견된 특이사항

### 1. SUPERL 그룹 PO# prefix 확정
| prefix | 법인 |
|--------|------|
| **EH** | SUPERL (CAMBODIA) |
| **EK** | SIGLO (CAMBODIA) |
| **ES** | MONTEREY (PH) |
| **CP** | SUPERL (HK) |

### 2. TPMK0127 = 새로운 아이템 코드
- TPMK0051 (SM), TPMK01 (MD), **TPMK0127** (SEMI LUX SM — $8.55 기준)
→ SIGLO는 SEMI LUX SM 위주 거래

### 3. 양식 완전 동일
- SUPERL 그룹(SUPERL/SIGLO/MONTEREY) = 동일 ERP 시스템 사용
- → PO 파싱 템플릿 1개로 3개 법인 커버 가능

---

## 타 파일과의 연결고리
- `PO__eh-takeover-ph.md` (PO-010): SUPERL(CAM) — 동일 양식
- `PO__es.md` (PO-012): MONTEREY(PH) — 동일 양식
- `PO__cp-solto.md` (PO-024): SUPERL(HK) — 비교 필요
