# VNP-009: SELENA-INSPECTION (Fulin daily)

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/vietnam files/3. PDT TEAM/RELATED TO KR FILE/9. SELENA-INSPECTION (Fulin daily update)... |
| 역할 | **FULIN 일일 검사 업데이트** — 전 브랜드(Coach+KS+MK) 출하 건 검사 현황 |
| 시트 | 17MAR(214,536+71,299) — 1개 시트 |
| 데이터 | 649행 × 52컬럼 |
| 담당 | **SELENA** |

---

## 구조

VNS-002(Coach Shipment)와 **동일한 52컬럼 구조!**

```
"This file is VN shipment file..."
"Daily update to VN shipment..."

CMP | Match item | DO | SP NAME | PO | CM#/ITEM NAME | DESCRIPTION | COLOR | ORDER QTY | PACKING STATUS | ...
```

### 시트명: 17MAR(214,536 + 71,299)
- 214,536 = Coach 수량
- 71,299 = MK+KS 수량
- 합계: **285,835** (VNS-002의 283,856과 약간 다름 → 날짜 차이)

### 데이터 샘플

| CMP | SP | CM# | Color | QTY | Packing |
|-----|-----|-----|-------|-----|---------|
| T-79788-88-P15164 | DLUXE BATAAN | T-79788-88 | SIG TEXTURE CHARCOAL | 110 | Packed |
| T-84871-88-P15164 | DLUXE TARLAC | T-84871-88 | SIG TEXTURE CHARCOAL | 165 | Packed |
| T-84866-88-P17278 | PUNGKOOK MM | T-84866-88 | SIG TEXTURE SAND | 133 | Packed |

---

## VNS-002(Coach Shipment)와의 관계

| 항목 | VNS-002 | VNP-009 |
|------|---------|---------|
| 담당 팀 | **Sales** | **PDT** |
| 관점 | 출하 스케줄 관리 | **검사 현황** 관리 |
| 데이터 | 동일 구조 (52컬럼) | 동일 |
| 차이 | Sales 전용 컬럼(Jessica/Mary) | **검사/품질 전용 컬럼** |

→ **같은 데이터를 Sales팀은 출하 관점, PDT팀은 검사 관점으로 사용**

---

## 발견된 특이사항

### 1. "Daily update" = FULIN이 매일 검사 현황 업데이트
- → VN__all.md에서 확인한 "FULIN daily update" 프로세스의 실체

### 2. 전 브랜드 통합 (Coach+KS+MK)
- 214,536(Coach) + 71,299(KS+MK) = 전 브랜드 검사 현황 한 파일

---

## ERP 설계 시사점

1. **공유 데이터, 다른 뷰**: Sales뷰 vs PDT뷰 → DB에서는 단일 테이블 + 역할별 뷰
2. **FULIN 일일 업데이트**: `daily_inspection_sync` 프로세스

---

## 타 파일과의 연결고리
- `VNS__coach-shipment.md` (VNS-002): Sales팀 관점 (동일 데이터)
- `VNP__nc-before-shipment.md` (VNP-010): 검사 → NC 발견 시 이 파일에서 관리
- `COD__factory-test1.md` (COD-013): FULIN Tapestry 테스트 (관련 검사)
