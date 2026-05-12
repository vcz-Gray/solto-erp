# PO-002: (JSJ) MMK FAL26 OUTLET MAINBUY ORDER SHEET.xlsx

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/mk 오더/각종 PO장 예시/(JSJ) MMK FAL26 OUTLET MAINBUY ORDER SHEET(260131)SOLTO1 (1).xlsx |
| SP | **JS CORPORATION (JSJ = Jakarta Office)** |
| PO# | **1260131-072** |
| 형식 | XLSX (77행 × 18컬럼) |
| Ship To | **PT JS JAKARTA(1041)** |

---

## PO-001 (JSB) vs PO-002 (JSJ) 비교

| 항목 | JSB (Dongguan) | JSJ (Jakarta) |
|------|---------------|-------------|
| PO# | 1260131-**074** | 1260131-**072** |
| Ship To | PT JS BOYOLALI(**1265**) | PT JS JAKARTA(**1041**) |
| 컬럼 수 | 15 | **18** (3개 추가) |
| 행 수 | 99 | 77 |
| 아이템 | 6종 | **5종** (DOUBLE SIDED 없음) |

### 아이템 차이
JSJ에만 있는 변형:
- `MK SIG COATED TWILL SM (1.2CM/OUTLET-**137CM**)` — 폭 137cm (JSB에는 없음)

JSB에만 있는 아이템:
- `DOUBLE SIDED MK SIG SM/SAFFIANO PVC BACKING`
- `DOUBLE SIDED SAFFIANO PVC`

→ **동일 SP(JS)인데 공장(JSB/JSJ)에 따라 아이템 구성이 다름**

---

## 발견된 특이사항

### 1. 같은 JS인데 공장별 다른 PO
- JSB(1265) = BOYOLALI = 인도네시아 → DOUBLE SIDED 포함
- JSJ(1041) = JAKARTA = 자카르타 → DOUBLE SIDED 없음
→ ERP에서 JS CORPORATION 하위 **공장코드별 분리 관리** 필요

### 2. PO# 일련번호 차이
- 같은 날(260131) 발행, JSB=-074, JSJ=-072 → 공장별 별도 PO

### 3. 18컬럼 (JSB 15컬럼 + 3개 추가)
- 자카르타 공장 전용 필드 존재

---

## 타 파일과의 연결고리
- `PO__jsb-outlet-fa26.md` (PO-001): JSB(Dongguan) 비교
- `MKD__po-js-of26.md` (MKD-003): 개발팀 수신 JS PO (다른 양식)
