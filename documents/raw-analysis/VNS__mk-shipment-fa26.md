# VNS-004: MK VN SHIPMENT SCHEDULE FALL26 (step 1)

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/vietnam files/1. SALES TEAM/Related to KR file/3. MK VN SHIPMENT... |
| 역할 | **MK VN 출하 스케줄** — **시즌별 파일** (Coach/KS와 다른 구조!) |
| 시트 | Brief explanation + 12MAR (336행 × 52컬럼) + Sheet1 |
| KR 연동 | **Related** — **Stanley/Eddy의 weekly file** (=MK Bulk weekly) |

---

## Coach vs KS vs MK Shipment 비교 ★

| 항목 | Coach (VNS-002) | KS (VNS-003) | MK (VNS-004) |
|------|----------------|-------------|-------------|
| 데이터 행 | 616 | 21 | **336** |
| 총 수량 | 283,856m | 2,255m | **72,378m + 684m** |
| KR 담당자 | Darlene/Rowan | (동일?) | **Stanley/Eddy** |
| CMP 형식 | T-코드+P-코드 | 동일 | **아이템명+컬러** |
| 시즌 관리 | 전 시즌 통합 | 전 시즌 통합 | **시즌별 별도 파일** |
| 추가 컬럼 | 없음 | FY/INTRO/SEASON 등 6개 | **HIERARCHY, SIMONE PDT MONTH, PK's DO#** |

---

## 데이터 헤더 (52컬럼 중 핵심)

| 컬럼 | 예시 | Coach/KS 대비 차이 |
|------|------|-----------------|
| CM-Color | MK SOLTO METALLIC SAFFIANO PVC 0.8mm-SILVER | ★ **아이템명+컬러 결합** (T코드 아님!) |
| SEASON | FALL26 | |
| **HIERARCHY/ORDER TYPE** | Womens Accessories Outlet | ★ 추가 (MK 전용) |
| **SIMONE'S PDT MONTH** | | ★ 추가 (시몬느 PDT 월) |
| **MATERIAL CODE/ITEM** | | ★ MK 소재 코드 |
| **PK's DO#** | | ★ 풍국 DO 번호 |
| SP NAME | SUNGJIN INC | |
| PO | S26MK0018 / MK_SAMPLE2026-0051 | |
| CM#/ITEM NAME | MK SOLTO METALLIC SAFFIANO PVC 0.8mm | |
| ORDER QTY | 34 | |
| PACKING STATUS | Packed | |
| ORDER REVISION | Revise PO# from... | |

---

## 발견된 특이사항 ★★★

### 1. MK는 T코드가 아닌 **아이템명+컬러** 결합 키
- Coach: `T-79788-88-P15164` (T코드+P코드)
- MK: `MK SOLTO METALLIC SAFFIANO PVC 0.8mm-SILVER` (**텍스트 기반**)
→ **Coach는 코드 체계적, MK는 Description 텍스트** — RPT-001 정규화의 핵심 이유!

### 2. "시즌별 별도 파일" = MK 운영 방식
- Brief: "MK order files are organized by season. Each season is recorded in a separate file."
- Coach/KS: 전 시즌 한 파일 / MK: **시즌별 파일 분리**
→ ERP에서: MK는 시즌 필터로, Coach는 전체 뷰로

### 3. Stanley/Eddy = MK 위클리 담당자 (한국)
- Darlene/Rowan = Coach 위클리
- **Stanley/Eddy = MK 위클리**
→ 브랜드별 다른 한국 담당자

### 4. HIERARCHY = "Womens Accessories Outlet"
- MK 전용 컬럼 — MK 시스템의 상품 분류 체계

### 5. SIMONE'S PDT MONTH = 시몬느 전용 컬럼
- MK 위클리 VIETNAM 시트의 "SIMONE PDT MONTH"과 동일

### 6. PK's DO# = 풍국(PUNGKOOK) Delivery Order 번호
- 풍국 전용 추적 번호

---

## ERP 설계 시사점

1. **MK 식별자 = 텍스트 기반**: T코드 없음 → Description 정규화 필수
2. **시즌별 파일 → DB**: 시즌 필터로 통합 관리
3. **브랜드별 담당자**: `brand_kr_contacts` (Coach=Darlene/Rowan, MK=Stanley/Eddy)
4. **HIERARCHY**: MK 상품 분류 → `mk_product_hierarchy`

---

## 타 파일과의 연결고리
- `VNS__coach-shipment.md` (VNS-002): Coach 출하와 구조 비교
- `MKO__weekly.md` (MKO-001): Stanley/Eddy의 MK Bulk weekly = 이 파일의 원천
- `RPT__ax-priority-report.md` (RPT-001): MK = 텍스트 기반 → Description 정규화
