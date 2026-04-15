# VNP-007: JAMIE-MK RECOLOR

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/vietnam files/3. PDT TEAM/RELATED TO KR FILE/7. JAMIE-MK RECOLOR... |
| 역할 | **MK 리컬러(재염색) 이력** — 재고 컬러를 다른 시즌 컬러로 변환 |
| 시트 | **Solto recolor list** (971행×25컬럼) + Recolor fee + M.price + EXPLAINATION |
| 담당 | **JAMIE** |

---

## Solto recolor list 컬럼

| 컬럼 | 내용 | 예시 |
|------|------|------|
| DATE | 요청일 | 2020-11-11 |
| **TARGET SEASON** | 변환 목표 시즌 | TR21 |
| **STOCK'S SEASON** | 원래 재고 시즌 | SP21, TR20, SP20 |
| PRD CODE | 제품 코드 | PS9BD1078-3 |
| ITEM NAME | 아이템명 | MK SOLTO SAFFIANO PVC 0.6mm |
| **MATERIAL COLOR** | 원래 컬러 | OPTIC WHITE, LUGGAGE |
| **STOCK Q'TY (M)** | 재고 수량 | 278, 22, 117 |
| PO QTY | PO 수량 | x (= 리컬러 전용, PO 없음) |
| **FULIN COMMENT** | FULIN 의견 | "ok to recolor" / "**Can not recolor**" / "darker, but Ricky..." |
| REQUEST RECOLOR DATE | 리컬러 요청일 | |
| SEAN CFM CAN RECOLOR | Sean 확인 | |

---

## 데이터 샘플

| TARGET | STOCK SEASON | ITEM | COLOR | STOCK | FULIN COMMENT |
|--------|-------------|------|-------|-------|-------------|
| TR21 | SP21 | MK DERBY PVC 0.6mm | LUGGAGE | 278 | darker, but Ricky... |
| TR21 | TR20 | MK SOLTO SAFFIANO PVC 0.6mm | OPTIC WHITE | 22 | **ok to recolor** |
| TR21 | SP20 | MK SOLTO SAFFIANO PVC 0.6mm | LUGGAGE | 36 | **Can not recolor** |

---

## 발견된 특이사항 ★★★

### 1. **리컬러 = 재고 재활용 프로세스!**
- 이전 시즌 남은 재고(ML) → 새 시즌 컬러로 재염색
- → INT-003의 "ML(Market Leftover) 우선 소진" 정책의 **실행 메커니즘!**
- ML 재고 중 컬러가 안 맞는 것 → 리컬러로 활용

### 2. **FULIN이 리컬러 가능 여부 판단**
- "ok to recolor" = 재염색 가능
- "Can not recolor" = 재염색 불가 (소재 특성상)
- "darker, but Ricky recommended" = 조건부 가능
→ FULIN 공장의 기술적 판단이 필요

### 3. 971행 = 5년치(2020~) 리컬러 이력!
- 솔토의 재고 관리 전략의 핵심 데이터

### 4. Recolor fee 시트 = 리컬러 비용
- "có tính tiền" = 베트남어 "비용 있음"
- 리컬러에는 추가 비용 발생 → 비용 대비 효과 판단 필요

### 5. PRD CODE = PS9BD1078-3 형태
- 코치 시스템의 Production Code와 유사한 구조

---

## ERP 설계 시사점

1. **`recolor_history` 테이블**: target_season, stock_season, item, color, stock_qty, fulin_comment, recolor_possible(Y/N)
2. **ML → 리컬러 프로세스**: ML 재고 발견 → 리컬러 가능 여부 FULIN 확인 → 승인 시 리컬러 실행
3. **리컬러 비용 관리**: `recolor_costs` 테이블

---

## 타 파일과의 연결고리
- `INT__erp-survey-basic.md` (INT-003): ML 우선 소진 정책
- `VNS__coach-shipment.md` (VNS-002): "ML use" SOURCE 컬럼 → 리컬러된 재고 포함?
- `VNP__mk-po-detail.md` (VNP-004): STOCK 우선 소진 → 리컬러 재고 포함
- `VNP__mk-stock.md` (VNP-016): TOTAL MK STOCK → 리컬러 가능 재고 파악
