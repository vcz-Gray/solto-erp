# MKD-015: (From SP'26) MK SIG SEMI LUX SM (new form).xls

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/MK 개발팀/4. 개발 및 컨펌 이력TEST 관련 통합 조회 시스템/(From SP'26) MK SIG SEMI LUX SM (new form).xls |
| 역할 | **FDS (Fabric Detail Sheet)** = 아이템별 가격/스펙/물성 정보 마스터 |
| 시트 | LDS (빈 템플릿), **MIS (실제 데이터)** |
| 대상 아이템 | MK SIG SEMI LUX SM |

---

## 시트 구조

### LDS = Leather Development Sheet (빈 템플릿)
- 54행 × 6컬럼 — 필드명만 있고 데이터 없음

### MIS = Material Information Sheet (실제 데이터) ★핵심

---

## MIS 시트 상세 (MK SIG SEMI LUX SM)

### 기본 정보
| 필드 | 값 |
|------|-----|
| Original Date | 2021-01-14 |
| Revised Date | 2025-10-14 |
| Supplier Name | SOLTO INDUSTRIES CO., LTD. |
| Contact Person | **JAMES LEE / KELLY JUNG** |
| Email | james@solto.biz / yumi@solto.biz |
| Tel | (82) 2 2658 2042 |
| BOM Material Name | MK SIG SM SEMI LUX PVC-C022754 / MK SIG SEMI LUX SM |
| **Article Name** | (SP'26~) MK SIG SEMI LUX SM (Outlet) |

### 가격 정보 (18개국 목적지별)

| 가격 타입 | 값 |
|---------|-----|
| **EX-FTY Price** | **$8.55** |
| **FOB Price (BUSAN)** | **$8.55** |
| CNF SEA - HONG KONG | $8.59 |
| CNF SEA - CAMBODIA (Phnom Penh) | $8.79 |
| CNF SEA - BANGLADESH (Dakka) | $8.91 |
| CNF SEA - THAILAND (Bangkok) | $8.61 |
| CNF SEA - INDONESIA (Jakarta) | $8.59 |
| CNF SEA - MYANMAR (Yangon) | $8.79 |
| CNF SEA - VIETNAM (Ho Chi Minh) | $8.59 |
| CNF SEA - INDIA (Chennai) | $8.67 |
| CNF SEA - PHILIPPINES (Manila) | $8.59 |
| CNF SEA - VIETNAM (Haiphong) | $8.60 |
| CNF SEA - CHINA (Fuzhou) | $8.78 |
| CNF SEA - CHINA (Shenzhen) | $8.91 |
| CNF SEA - VIETNAM (Danang) | $8.67 |
| CNF AIR - HONG KONG | $10.57 |
| CNF AIR - CAMBODIA | $12.24 |
| CNF AIR - ETHIOPIA (Addis Ababa) | $15.66 |
| 가격 유효기간 | **6 MONTHS** |

### 소재 스펙
| 필드 | 값 |
|------|-----|
| **Composition** | **PVC 89.4%, Polyester 9.6%, PU 1%** |
| Backing | 100% polyester |
| MK Backing Type | **FELT BACKING** |
| Backing Sub Type | **NON WOVEN** |
| Backing Content | 100% polyester |
| **Weight** | **880 GSM (+/-5%)** |
| **Width (Max)** | **142cm** (TR'26~) |
| **Cutable Width** | **139.5cm** (TR'26~) |
| Measurement Tolerance | +/- 2% |
| **Thickness** | **1.15mm (+/-0.1mm)** |
| Country of Origin | KOREA |
| Shipping Method | BY SEA |

### 오더 조건
| 필드 | 값 |
|------|-----|
| Payment (Sample) | T/T AFTER SHIPMENT or L/C AT SIGHT |
| Payment (Production) | T/T AFTER SHIPMENT or L/C AT SIGHT |
| **MOQ (Sample)** | **50M/COLOR** |
| **MOQ (Production)** | **300M/COLOR** |
| **Lead Time (Sample)** | **3 WEEKS** after order confirmation |
| **Lead Time (Production)** | **5 WEEKS** after order confirmation |

---

## 핵심 발견사항

### 1. BOM Material Name = 솔토 내부명 + MK 시스템명
- `MK SIG SM SEMI LUX PVC-C022754` → C022754 = MK 시스템 BOM코드
- `MK SIG SEMI LUX SM` → 솔토 내부 아이템명
→ **BOM코드가 마스터코드의 기초** (RPT-001)

### 2. 18개국 목적지별 CNF 가격 보유
- FOB BUSAN = $8.55 (기본)
- 해상(SEA) + 항공(AIR) × 목적지 = 약 25개 가격 조합
→ 위클리 Selling Price의 근거 = 이 FDS

### 3. MOQ 확인
- 샘플: 50M/COLOR → 매우 소량
- 생산: **300M/COLOR** → 최소 발주 수량

### 4. Lead Time 확인
- 샘플: 3주 / 생산: 5주
→ COO-001 위클리의 LT 컬럼 값과 대응

### 5. 원단 스펙 완전 확인
- PVC 89.4% / 무게 880GSM / 폭 142cm(가용 139.5cm) / 두께 1.15mm
- MKO-006 발주서의 REMARKS 스펙과 일치

---

## ERP 설계 시사점

1. **`item_specifications` (FDS) 테이블**:
   - article_name, bom_material_name, bom_code(C022754)
   - composition, backing_type, weight_gsm, width_cm, cutable_width_cm, thickness_mm
   - moq_sample, moq_production, lead_time_sample_weeks, lead_time_production_weeks
   
2. **`item_pricing` 테이블**: 아이템 × 목적지 × 운송방식(SEA/AIR) × CNF가격
   - validity_months(6) → 가격 유효기간 관리

3. **BOM코드 연동**: C022754 → MK 시스템과의 식별자 매핑

---

## 타 파일과의 연결고리
- `MKD__dev-history-req.md` (MKD-014): FDS 조회 요청
- `MKO__purchase-order.md` (MKO-006): 발주서 REMARKS = FDS 스펙 참조
- `MKO__weekly.md` (MKO-001): Selling Price = FDS 가격 기반
- `INT__ai-needs.md` (INT-005): FDS 조회 자동화 요청
