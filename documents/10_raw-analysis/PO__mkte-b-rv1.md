# PO-005: 1000105385MKTE B (Rv1).pdf

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/mk 오더/각종 PO장 예시/1000105385MKTE B (Rv1).pdf |
| SP | **D'LUXE GROUP (SUPERL 계열)** |
| PO# | **1000105385MKTE B** |
| 형식 | PDF 6페이지 |
| Created | 2026-02-02 / Revised: 2026-02-04 |
| Created By | **SOKNAY SAM** |

---

## PO 구조

### 헤더
| 필드 | 값 |
|------|-----|
| MESSRS | 1111061 - SOLTO INDUSTRIES CO., LTD. |
| Contact | Michael Chang |
| PONo. | 1000105385**MKTE B** |
| VAT | 0.000% |

### 라인아이템 컬럼
```
ITEM | SUPP No. | DESCRIPTION | COLOR | SPEC | DELIVERY DATE | QUANTITY | UNIT PRICE | AMOUNT
```

### 데이터 (Page 1)

| ITEM | SUPP No. | DESCRIPTION | COLOR/SPEC | Delivery | QTY | Price | Amount |
|------|---------|-------------|-----------|---------|-----|-------|--------|
| TE00000499 | S-02-0042 | MK SIG COATED TWILL-MD (Outlet/off price backing) | Brown / 137CM | 2026-02-09 | 432 | 8.35/M | 3,607.20 |

### ★ DESCRIPTION에 소재 스펙 전부 포함!
```
MK SIG COATED TWILL-MD (Outlet/off price backing);
Composition: PVC 89.4%, Polyester 9.6%, PU 1%;
Backing: 100% polyester;
Cutable Width: 137cm;
Measurement Tolerance: +/- 2%
```

### ★ INVOICE NAME: 중국어
```
INVOICE NAME: PVC人造革
```
→ "PVC 인조가죽" — 인보이스에 기재할 품명 (중국어)

### Page 2 — MK Order Reference 포함
```
FA26 WOMEN'S OUTLET
MK WOMEN FA26 ACC, 06/2026, D1, 01/27 WOMENS OUTLET ORDERS, 1095
MK WOMEN FA26 ACC, 06/2026, D2, 01/27 WOMENS OUTLET ORDERS, 1095
MK WOMEN FA26 ACC, 06/2026, D3, 01/27 WOMENS OUTLET ORDERS, 1095
```
→ **D1/D2/D3 배송 단계별 수량 1,095m씩** — Projection의 D1~D5와 연결

---

## 발견된 특이사항 ★★★

### 1. MKTE B = "B" = Blank (단색)
- PO-006의 MKTE **P** = Print와 구분
- D'LUXE 시스템에서 Blank/Print 구분을 PO# suffix로 관리

### 2. SUPP No. = 솔토 내부 아이템 코드
- **S-02-0042** → 솔토 공급자 코드 (솔토가 D'LUXE에 등록한 코드)
- → `solto_supplier_codes` 마스터

### 3. ITEM 코드: TE00000499 / TE00002720
- D'LUXE 시스템 아이템 코드
- → `dluxe_item_codes` 매핑

### 4. Description에 FDS 스펙 전부 포함
- Composition, Backing, Cutable Width, Tolerance
- MKD-015(FDS)와 동일 정보가 PO Description에 그대로 들어감
→ **PO 파싱 시 FDS 스펙 자동 추출 가능**

### 5. D1/D2/D3 배분 = Projection 연동
- 각 배송 단계(D1, D2, D3)별 수량이 PO에 직접 기재
- MKO-007(Projection)의 D1/D2와 연결되는 증거

### 6. Rv1 = Revision 1
- PO 수정 이력 관리: Created 02/02 → Revised 02/04

### 7. SOLTO 등록 코드: 1111061
- D'LUXE 시스템에서 솔토 = **1111061**

---

## ERP 설계 시사점

1. **Description에서 FDS 스펙 파싱**: Composition, Backing, Width, Tolerance 자동 추출
2. **D1/D2/D3 배분 파싱**: MK Order Reference → 배송 단계별 수량
3. **MKTE B/P 구분**: Blank(단색)/Print(프린트) 자동 태깅
4. **SUPP No. 매핑**: 솔토 공급자 코드 ↔ 내부 아이템 코드
5. **INVOICE NAME 중국어**: 인보이스 품명 자동 생성 참조

---

## 타 파일과의 연결고리
- `PO__mkte-p-rv1.md` (PO-006): MKTE P(Print) 버전 비교
- `MKD__test-form-new.md` (MKD-015): FDS 스펙과 PO Description 일치 확인
- `MKO__projection.md` (MKO-007): D1/D2/D3 배분과 연결
- `MKO__pi.md` (MKO-005): D'LUXE PI와 이 PO 대응
