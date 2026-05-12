# VNP-010: SELENA-NC BEFORE SHIPMENT

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/vietnam files/3. PDT TEAM/RELATED TO KR FILE/10. SELENA-NC BEFORE SHIPMENT... |
| 역할 | **출하 전 NC(부적합) 검사** — FULIN 사전 검수 결과 |
| 시트 | Explanation + **VN NC-SP** (813행 × 39컬럼) |
| 담당 | **SELENA** |

---

## 설명 (Row 1~2)

```
"This file is used for Fulin's advance checking before shipment..."
"After checking, Solto will inform SP about NC details..."
```

→ FULIN이 출하 전 사전 검수 → NC 발견 시 솔토가 SP에 통보 → CPS(보상) 처리

---

## 컬럼 구조 (39컬럼 중 핵심)

### 원본 출하 정보 (col0~12)
| 컬럼 | 내용 |
|------|------|
| Date called out | NC 발생일 |
| Brand | Coach/MK |
| SEASON | SPR25 등 |
| SP | SIMONE/SIMONE INN 등 |
| PO | 4000399333CA11FL / BMO 202412 (O) |
| CM# / ITEM NAME | T-79771-88 |
| DESCRIPTION | 12CM LGHTWGHT PVC REPS PEBBLE |
| COLOR | IVORY/CREAM - P1635 |
| ORDER QTY | 2,092 |
| CONFIRMED X-MILL | 2024-08-30 |
| INTRO AND BLANKET DETAILS | 2/1 NOV Firm Plan |
| ACTUAL XMILL DATE | 2024-08-21 |
| INVOICE# | |

### NC 상세 (col13~18)
| 컬럼 | 내용 |
|------|------|
| **DEFECTIVE QTY** | 불량 수량 |
| **GRADE A** | A등급 수량 (양품) |
| **CPS qty** | 보상 수량 |
| **Type of defects** | 결함 유형 |
| **NC details** | NC 상세 설명 |
| **Informed SP date** | SP 통보일 |

---

## VNP-003(NC recap)과의 차이

| 항목 | VNP-003 (NC recap) | VNP-010 (NC before shipment) |
|------|------------------|---------------------------|
| 시점 | 출하 **후** NC | 출하 **전** NC (사전 검수) |
| 주체 | SP가 발견 | **FULIN이 사전 검수** |
| 행 수 | 1,013 | 813 |
| 담당 | HENRY | **SELENA** |

→ **출하 전 NC(FULIN 검수) + 출하 후 NC(SP 클레임) = 2단계 품질 관리**

---

## 발견된 특이사항

### 1. FULIN 사전 검수 = 품질 게이트
- 출하 전 FULIN이 검수 → 불량 발견 시 사전 차단
- SHP-012(시몬느 4Point 검사)의 VN 버전

### 2. GRADE A = 양품 분류
- 검수 결과: DEFECTIVE(불량) vs **GRADE A**(양품)
→ 등급 분류 개념 존재

### 3. Coach + MK 통합 관리
- Coach: T-코드 + PO(4000399333CA11FL)
- MK: MK SOLTO SAFFIANO PVC + PO(BMO 202412)
→ 브랜드 관계없이 통합 NC 관리

---

## ERP 설계 시사점

1. **2단계 NC**: `nc_pre_shipment`(FULIN 검수) + `nc_post_shipment`(SP 클레임)
2. **등급 관리**: GRADE A / Defective → `quality_grade`
3. **FULIN 검수 → SP 통보 프로세스**: NC 발견 → 솔토 확인 → SP 통보 → CPS 처리

---

## 타 파일과의 연결고리
- `VNP__nc-recap.md` (VNP-003): 출하 후 NC — 2단계 품질 관리의 두번째
- `SHP__simone-delivery-note.md` (SHP-012): 4Point 검사 (한국 검수)
- `COD__factory-test1.md` (COD-013): FULIN Tapestry 테스트
