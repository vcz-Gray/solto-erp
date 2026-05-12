# VNP-018: SELENA-BACKING UPDATE

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/vietnam files/3. PDT TEAM/UNRELATED TO KR FILE/18. SELENA-BACKING UPDATE... |
| 역할 | **FULIN Backing 재고 관리** — backing 소재별 재고/생산/입고 추적 |
| 시트 | explanation + **backing** (938행×20컬럼) + **FL backing stock** + report to James + Taylor-prepare |
| 담당 | **SELENA** |

---

## backing 시트 컬럼

| 컬럼 | 내용 |
|------|------|
| BACKING ITEMS | backing 아이템명 |
| **Supplier** | backing 공급자 |
| **Type of fabric/base** | 원단/베이스 타입 |
| **Fulin code** | FULIN 내부 코드 |
| **Fabric density/color** | 원단 밀도/컬러 |
| **BACKING STOCK IN FULIN** | **FULIN 현재 backing 재고** |
| **CURRENT PDT** | 현재 생산 중 |
| **EST STOCK AFTER CURRENT PDT** | 현 생산 후 예상 재고 |
| **COMING LOT QUANTITY** | 다음 LOT 수량 |
| **COMING LOT SCHEDULE** | 다음 LOT 일정 |

---

## 발견된 특이사항

### 1. Backing = 별도 공급체인!
- Backing 소재는 **별도 supplier**에서 FULIN으로 공급
→ 솔토(face PVC) + backing supplier → FULIN이 합성
→ **2가지 원자재 공급체인 관리** 필요

### 2. FULIN backing 재고 추적
- 현재 재고 → 생산 중 → 예상 잔여 → 다음 LOT 입고
→ 재고 예측 로직

### 3. 938행 = backing 아이템 수
- backing도 다양한 종류 존재 (Felt, Non-woven, Canvas 등)

### 4. "report to James" + "Taylor-prepare" 시트
- **James = 한국 솔토 담당** (MKD-015에서 james@solto.biz 확인)
- **Taylor** = FULIN 또는 VN 담당자
→ FULIN → VN Selena → KR James 보고 체인

---

## ERP 설계 시사점

1. **`backing_inventory` 테이블**: item, supplier, fulin_code, density/color, stock, coming_lot
2. **Backing 공급자 마스터**: face PVC 공급(솔토) + backing 공급(별도) → `backing_suppliers`
3. **재고 예측**: current_stock - current_pdt + coming_lot = est_stock

---

## 타 파일과의 연결고리
- `VNP__items-spec.md` (VNP-014): BACKING TYPE 컬럼 → 이 파일의 backing items
- `VNP__pdt-following.md` (VNP-008): PDT Following의 BACKING TYPE과 연동
- `MKD__test-form-new.md` (MKD-015): FDS의 "Backing: 100% polyester"
