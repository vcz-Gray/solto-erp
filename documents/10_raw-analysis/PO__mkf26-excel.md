# PO-019: MKF26260306-1 To. Solto.xlsx

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/mk 오더/각종 PO장 예시/MKF26260306-1 To. Solto .xlsx |
| SP | **DONGGUAN LIDUO SHOES PRODUCTS CO., LTD** (중국 동관) |
| PO# | **MKF26260306-1** |
| 형식 | XLSX (22행 × 16컬럼) — 가장 체계적인 PO 양식 |
| 날짜 | 2026-03-06 |
| Purchaser | **Joanne** |

---

## PO 구조

### 헤더
| 필드 | 값 |
|------|-----|
| TANNERY | SOLTO INDUSTRIES (= 원단 공급자를 **"무두질 공장"**으로 칭함) |
| Attn | Stanley@solto.biz; Rowan |
| Order Number | MKF26260306-1 |

### ★ 가장 체계적인 컬럼 구조 (16컬럼)

| 컬럼 | 예시 | 내용 |
|------|------|------|
| Item | 1 | 일련번호 |
| **BRAND** | MICHAEL KORS | 브랜드 |
| **SEASON/GENDER/DIVISION** | F26/WOMEN'S/MAINLINE | 시즌+성별+사업부 |
| **STYLE** | **MK81-2** | 완제품 스타일 번호 |
| **FACTORY** | **GALLI #1138** | 완제품 봉제 공장 + 공장번호 |
| Material Article Name | MK SIG SEMI LUX SM(MAINLINE BACKING) | 원단 아이템명 |
| COLOR | VANILLA | 컬러 |
| QTY (MT) | 117 | 수량(m) |
| CUTTABLE WIDTH | 139.5 | 가용 폭(cm) |
| Unit Price (USD$) | (빈칸) | 단가 |
| Total (USD$) | (빈칸) | 합계 |
| **TYPE** | **PRODUCTION** | 오더 타입 |

### 데이터

| Brand | Season | Style | Factory | Article | Color | Qty | Width | Type |
|-------|--------|-------|---------|---------|-------|-----|-------|------|
| MICHAEL KORS | F26/WOMEN'S/MAINLINE | MK81-2 | GALLI #1138 | MK SIG SEMI LUX SM(MAINLINE BACKING) | VANILLA | 117 | 139.5 | PRODUCTION |

---

## 발견된 특이사항 ★★★

### 1. "TANNERY" = 솔토를 가죽 공장으로 인식
- 일반적으로 TANNERY = 가죽 무두질 공장
- PVC 원단 공급자인 솔토를 TANNERY로 칭함
→ 업계 관행 또는 LIDUO 시스템의 분류

### 2. **STYLE = MK81-2** → 완제품 스타일 번호!
- PO-009(STELLA)의 "Model Name: KAIA TRAINER"과 같은 개념
- 원단 PO에 **완제품 스타일 번호가 기재** → 역추적 가능
→ `product_styles` 테이블 (MK81-2 = 어떤 핸드백/신발?)

### 3. **FACTORY = GALLI #1138** → 최종 봉제 공장
- DONGGUAN LIDUO = SP (주문자)
- GALLI #1138 = **최종 봉제 공장** (원단이 들어가는 곳)
→ SP와 최종 생산 공장이 다를 수 있음!

### 4. "MAINLINE BACKING" vs "OUTLET BACKING"
- PO-001(JS): "OUTLET BACKING"
- PO-019(LIDUO): **"MAINLINE BACKING"**
→ backing이 사업부에 따라 다름 (메인라인 vs 아울렛)

### 5. TYPE = PRODUCTION
- 다른 PO에는 없는 명시적 오더 타입
- PRODUCTION / SAMPLE / DEVELOPMENT 등 구분 가능

### 6. 솔토 담당자 2명
- Stanley@solto.biz + Rowan → 2명에게 동시 전달

### 7. Notes
- "Follow MICHAEL KORS quality standard"
- "Material must be..." → 품질 조건
- "Need to provide passes..." → 통과 증명 필요

---

## ERP 설계 시사점

1. **완제품 스타일 연결**: `product_styles` (MK81-2 → 원단 아이템 역추적)
2. **최종 봉제 공장**: `end_factory` (GALLI #1138) — SP와 별도
3. **오더 타입**: PRODUCTION/SAMPLE 구분 → `order_type` ENUM
4. **MAINLINE/OUTLET backing 구분**: `backing_variant` 필드

---

## 타 파일과의 연결고리
- `PO__ddpo.md` (PO-009): STELLA의 Model Name과 동일 개념 (완제품↔원단 연결)
- `PO__jsb-outlet-fa26.md` (PO-001): OUTLET BACKING vs MAINLINE BACKING 비교
- `MKD__test-form-new.md` (MKD-015): FDS cutable width 139.5cm 일치
