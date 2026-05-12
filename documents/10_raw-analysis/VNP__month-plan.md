# VNP-020: SELENA-MONTH PLAN SUMMARY

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/vietnam files/3. PDT TEAM/UNRELATED TO KR FILE/20. SELENA-MONTH PLAN SUMMARY... |
| 역할 | **월간 Plan 요약** — 브랜드별 시즌별 RMPO/Blanket/MTO 수량 |
| 데이터 | 847행 × 40컬럼, 3시트 |
| 담당 | **SELENA** |
| 내부 전용 | v |

---

## 컬럼 구조 (Row 5)

| 컬럼 | 내용 |
|------|------|
| BRAND | Coach/MK/KS |
| YEAR | 연도 |
| SEASON | 시즌 |
| TYPE | 구분 |
| MONTH PLAN | 계획월 |
| **Blanket/MTO/Project** | Blanket(예약)/MTO(실오더)/Project 구분 |
| **RMPO QTY** | RMPO 수량 |
| **Coach: BLANKET/MTO RATIO** | Coach 블랭킷/MTO 비율 |

→ INT-003에서 언급된 **Blanket vs MTO 구분**의 실제 관리 파일!

---

## 발견된 특이사항

### 1. Blanket/MTO/Project = 3가지 오더 타입
- **Blanket**: 바이어 예약 수량 (아직 확정 아님)
- **MTO**: 확정 오더 (Made To Order)
- **Project**: 프로젝트성 특별 오더
→ ERP에서: `order_type` ENUM (BLANKET/MTO/PROJECT)

### 2. BLANKET/MTO RATIO = 예약 대비 실오더 비율
- Coach가 Blanket 수량 예약 → 실제 MTO로 전환되는 비율 추적
→ 수요 예측 정확도 측정

---

## 타 파일과의 연결고리
- `INT__erp-survey-basic.md` (INT-003): Blanket vs MTO 개념
- `COO__sp-distribution.md` (COO-002): VMI/MTO/PO 구분
- `MKO__projection.md` (MKO-007): MK Projection(D1/D2) = 유사 개념
