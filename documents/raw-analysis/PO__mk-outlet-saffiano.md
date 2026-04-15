# PO-016: MK FA26 WOMENS OUTLET SAFFIANO PVC PO#ISO26006.pdf

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/mk 오더/각종 PO장 예시/MK FA26 WOMENS OUTLET ORDER ACC BULK ORDER SAFFIANO PVC PO#ISO26006.pdf |
| SP | **CNDEGRE INTERNATIONAL (KH) CO., LTD** |
| PO# | **ISO26006** |
| 합약호 | No. 003PO2601310024 |
| 형식 | PDF 2페이지 — PO-015와 동일 합동서(CONTRACT) 형식 |

---

## PO-015 vs PO-016 비교

| 항목 | PO-015 (ISO26003) | PO-016 (ISO26006) |
|------|-----------------|-----------------|
| PO# | ISO26**003** | ISO26**006** |
| 합약호 | 003PO26013100**19** | 003PO26013100**24** |
| 아이템 | 1.6mm DBLSD MK SIG SM | **SAFFIANO PVC** |
| 기타 | 동일 (동일 날짜, 동일 양식) | 동일 |

→ 동일 날짜(01/31)에 아이템별로 별도 CONTRACT 발행
→ CNDEGRE는 **아이템별 1건 = 1계약** 방식

---

## 발견된 특이사항

### 1. ISO PO# 체계 확정
- **ISO26** + **NNN** = ISO(CNDEGRE 내부코드?) + YY + 일련번호
- ISO26003 = 3번째, ISO26006 = 6번째
→ 3~6 사이 다른 계약(004, 005)도 존재 추정

### 2. 합약호 내부 구조
- 003PO26013100**19** → **003** = SP코드? / **PO** = Purchase Order / **260131** = 날짜 / **0019** = 일련
- 003PO26013100**24** → 같은 날짜, 일련번호만 다름

### 3. CNDEGRE = 아이템별 별도 계약 (대형 SP 특성)
- 다른 SP는 1건 PO에 복수 아이템
- CNDEGRE는 1건 CONTRACT = 1개 아이템 → **문서 수가 많음**

---

## 타 파일과의 연결고리
- `PO__mk-outlet-sig-sm.md` (PO-015): DBLSD 계약 — 동일 양식
- `MKO__weekly.md` (MKO-001): CNDEGRE INTERNATIONAL 위클리
