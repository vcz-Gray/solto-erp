# VNP-004: JAMIE-MK FALL26 PO DETAIL

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/vietnam files/3. PDT TEAM/RELATED TO KR FILE/4. JAMIE-MK-FALL 26-PO DETAIL... |
| 역할 | **FULIN에 발행하는 MK PO 상세** — STPO(솔토 내부 PO) 기반 |
| 시트 | EXPLAINATION + **PO sheet 11 MAR** |
| 담당 | **JAMIE** |

---

## 구조

### Purpose
> "Issue PO sheet to FL for..."
→ FULIN에 발주하는 PO 상세 시트

### 컬럼 (STOCK + 1ST LOT + 2ND LOT)

| 컬럼 | 내용 | 입력 방식 |
|------|------|---------|
| SEASON | 현재 시즌 | |
| **STPO #** | **솔토 내부 PO번호** | Stanley 지시 |
| ITEM | 아이템명 | Excel 함수 (두께 포함) |
| COLOR NAME | 컬러명 | Excel 함수 |
| **STOCK** | **재고 수량** | 수동 입력 |
| STOCK DETAILS | 재고 상세 | 수동 (명확히 기재) |
| **F26 (1ST LOT)** | 1차 LOT 수량 | Excel 함수 (총 오더 기반) |
| TOTAL (1ST) | 1차 합계 | Excel 함수 |
| **F26 (2ND LOT)** | 2차 LOT 수량 | Excel 함수 |
| TOTAL (2ND) | 2차 합계 | Excel 함수 |

---

## 발견된 특이사항

### 1. **STPO# = Stanley가 지시**
- 한국의 Stanley가 STPO 번호를 VN Jamie에게 전달
- MKO-006(발주서)의 STPO-YY-NNN과 동일 체계
→ KR(Stanley) → VN(Jamie) STPO 전달 프로세스

### 2. STOCK + 1ST LOT + 2ND LOT 구조
- **재고(STOCK) 우선 소진** → 부족분을 1차/2차 LOT로 발주
→ INT-003의 "ML(Market Leftover) 우선 소진" 정책의 실제 구현!

### 3. "Issue PO sheet to FL" = FULIN에 발주
- 이 파일이 FULIN 공장에 전달되는 실제 발주서
→ 솔토 KR → VN Jamie → FULIN 공장 순서

---

## ERP 설계 시사점

1. **STPO 연동**: KR 발행 STPO → VN PDT팀 → FULIN 발주
2. **재고 우선 소진 로직**: STOCK 먼저 → 부족분 LOT 발주
3. **LOT 관리**: 1st/2nd LOT → `production_lots` 테이블

---

## 타 파일과의 연결고리
- `MKO__purchase-order.md` (MKO-006): STPO 발주서 원본 (한국)
- `VNP__mk-stock.md` (VNP-016): TOTAL MK STOCK = STOCK 컬럼 원천
- `VNS__mk-shipment-fa26.md` (VNS-004): MK Shipment 기반
