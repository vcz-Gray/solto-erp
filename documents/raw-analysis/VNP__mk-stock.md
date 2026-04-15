# VNP-016: JAMIE-TOTAL MK STOCK

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/vietnam files/3. PDT TEAM/UNRELATED TO KR FILE/16. JAMIE-TOTALMK STOCK... |
| 역할 | **MK 재고 총량 관리** + ★★★ **ML(Market Leftover) 규칙 정의!** |
| 시트 | FROM HO21 + BEFORE HO21 + HO23-SP25 + FROM HO21(2)-JAMIE + **EXPLAINATION** |
| 담당 | **JAMIE** |

---

## EXPLAINATION 시트 — ★★★★★ ML 규칙 공식 정의!

```
File to manage used and remaining inventory by season,
and to distinguish between ML and regular stock.

At the end of the season, Fulin will update the inventory.

ML rule:
Based on our agreement with FL, Solto is responsible as follows:

PO < 300m (MOQ): remaining stock is ML.
300m–1000m: Solto covers 5% extra stock.
1000m–3000m: Solto covers 3% extra stock.
```

### ML 규칙 표

| PO 수량 | ML 규칙 |
|---------|---------|
| **< 300m (MOQ 미만)** | **남은 재고 전체 = ML** |
| **300m ~ 1,000m** | 솔토가 **5% 초과 재고** 부담 |
| **1,000m ~ 3,000m** | 솔토가 **3% 초과 재고** 부담 |

→ **INT-003에서 언급된 ML(Market Leftover)의 정확한 비즈니스 규칙이 여기 있었음!**

---

## 재고 데이터 구조 (FROM HO21 시트)

### 컬럼
```
NO. | SEASON | PRO CODE | ITEM NAME | COLOR | RMPO | LOT Q'TY | Used stock | ...
```

### 데이터 샘플

| SEASON | PRO CODE | ITEM | COLOR | RMPO | Used |
|--------|---------|------|-------|------|------|
| HOLIDAY 21 | PS15D1135-5 | MK SOLTO CROSSGRAIN PVC | WILD BERRY | 132 | |
| HOLIDAY 21 | PS16D1053-5 | MK SOLTO CROSSGRAIN PVC | PALE BLUE | 96 | |

### 시즌별 시트 구분
- **BEFORE HO21**: HO21 이전 재고 (오래된 ML)
- **FROM HO21**: HO21 이후 재고 (최근 ML)
- **HO23-SP25**: HO23~SP25 시즌 재고

---

## 발견된 특이사항 ★★★★★

### 1. ML 규칙의 공식 정의!
- PO < MOQ(300m) → 전부 ML
- 300~1000m → 5% 초과분 = ML
- 1000~3000m → 3% 초과분 = ML
→ **ERP에서 ML 자동 계산 가능!** (PO 수량 × 비율 → ML 예상량)

### 2. "FULIN이 시즌 종료 시 재고 업데이트"
- FULIN 공장이 재고 실사 → 잔여 재고 보고 → ML 확정
→ FULIN 재고 연동 프로세스

### 3. RMPO = 발주 수량 vs Used stock = 사용 수량
- 차이 = ML (잔여 재고)

### 4. HO21부터 현재까지 = 5년치 ML 이력
- 시즌별 어떤 아이템/컬러에 ML이 발생했는지 추적

---

## ERP 설계 시사점

1. **ML 자동 계산 로직**:
   ```
   if PO < 300: ML = remaining_stock (전량)
   elif 300 <= PO < 1000: ML = remaining_stock - (PO * 0.05)
   elif 1000 <= PO < 3000: ML = remaining_stock - (PO * 0.03)
   ```
2. **`ml_inventory` 테이블**: season, item, color, rmpo_qty, used_qty, ml_qty
3. **시즌 종료 → FULIN 재고 실사 → ML 확정** 워크플로우
4. **ML → 리컬러(VNP-007) 또는 다음 시즌 소진** 연결

---

## 타 파일과의 연결고리
- `INT__erp-survey-basic.md` (INT-003): ML 개념 최초 언급
- `VNP__mk-recolor.md` (VNP-007): ML → 리컬러 재활용
- `VNP__mk-po-detail.md` (VNP-004): STOCK 우선 소진 = ML 소진
- `VNS__coach-shipment.md` (VNS-002): "ML use" SOURCE 컬럼
- `COO__sp-distribution.md` (COO-002): "ML from ECV" 컬럼
