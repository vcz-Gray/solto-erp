# COO-002: 2026 FY27 FALL) 업체별 파일.xlsx

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/코치 오더/오더 정리관련/2026 FY27 FALL) 9.1 Jun & 10.1 Jul & 11.1 Aug & Q1 PBM (2026.03.05) - 업체별 파일 (메인 데이터를 기준으로 각 업체별 생산수량 파악용).xlsx |
| 역할 | FY27 FALL 시즌 Plan 단계별 × 공장별 × SP별 수량 배분 현황 |
| 시트 수 | 8개 |
| 기준일 | 2026.03.05 |

---

## 시트 목록

| 시트명 | 행 수 | 컬럼 수 | 내용 |
|--------|-------|---------|------|
| Jun&Jul&Aug VMI | 198 | 78 | VMI(재고 기반) — MTO 없는 사전 생산분 |
| Apr Firm & May LLT & Firm | 203 | 79 | 4월 확정 + 5월 LLT/확정 |
| Jun & July & Aug Prelim | 261 | 79 | 예비 계획 |
| Jun LLT | 234 | 78 | 6월 Long Lead Time |
| Jul LLT | 356 | 78 | 7월 LLT |
| Jun Firm&Jul LLT | 331 | 79 | 6월 확정 + 7월 LLT |
| Q1 FY27 PBM | 157 | 84 | Q1 Pre-Buy Meeting (BLANKET + PO + RMPO) |
| WALNUT&CHARCOAL STATUS | 43 | 23 | WALNUT/CHARCOAL 컬러 생산 상태 추적 |

---

## 컬럼 구조 상세

### 3행 헤더 구조
```
Row1: [시트 타이틀]     |     [시트 타이틀 계속]
Row2: [소계 헤더]  MTO | PO Qty(발주) | Factory Price | FOB Price | First Bulk | ...
Row3: [공장 구분]  VN | C1 | YS | CNS | VN | C1 | YS | CNS
```

### 좌측 기본 컬럼 (Row 4+)
| 컬럼 | 내용 | 예시 |
|------|------|------|
| col0 | T-코드 (CM#) | T-79771-88 |
| col1 | Description | 12cm Lghtwght PVC Reps Pebble |
| col2 | Color + P코드 | IVORY/CREAM - P1635 |
| col3 | Lead Time | 5w |

### 수량 블록 (col4~11)
```
MTO (col4-7):  VN | C1 | YS | CNS  → 실오더 수량
PO Qty (col8-11): VN | C1 | YS | CNS → 발주 수량
```

### 가격 블록 (col12~14)
| 컬럼 | 내용 |
|------|------|
| Factory Price | 공장 매입가 |
| FOB Price | FOB 판매가 |
| First Bulk | 최초 벌크 오더 날짜 |

### 재고/수급 블록 (col15~20)
| 컬럼 | 내용 |
|------|------|
| VN (col15) | 베트남 현재 수량? |
| Email from Connie (col16) | Connie 수량 (이메일 기반) |
| Final pot. RSV qty (col17) | 최종 잠재 Reservation 수량 |
| Sum of RSV 90% (col18) | Reservation 90% 합계 |
| Actual Stock (col19) | 실재고 |
| ML from ECV (col20) | Market Leftover (ECV 기준) |

### RMPO 블록 (col22)
| 컬럼 | 내용 |
|------|------|
| RMPO | Raw Material Purchase Order 수량 |

### SP별 수량 블록 (col24~66)
| 지역 | SP 목록 |
|------|--------|
| DEFAULT | 기본 |
| VN (베트남) | BL LEATHER, CY VINA, MERAKI, PUNG-BEN TRE, SIM-VIET(TG), TBS, YAM-DYNASTY |
| CAM (캄보디아) | LUEN THAI, PARK, JOINT WELL, SIM(CAM), SUP-SIGLO, VENTURA-WELL |
| PH (필리핀) | DLUXE HB-PH, DLX BAGS-BATAAN, MERIT FOCUS, STELLA, SUPERL PH-AA |
| INDIA | BBK EXPO, BHARTIYA, TANGERINE SKIES, KH EXPORTS |
| MM (미얀마) | GIGI, PUNG KOOK, UNI-ELITEEMC |
| BD (방글라데시) | KARNAPHU-YOUNG ONE, VENTURA LEAT |
| IDN (인도네시아) | PT.SIMO, PT.PUNGK |
| HK | SUPERL 2, ELITE, RONG SHENG, THE WELL SHI-SABRINASCALA, SHENZEN SABR-THE WELL, D'LUXE(HK) |
| CHINA | DEART-CHIN DERUII-SHEN, KWUN KEE |
| 기타 | GAP |

### 공장별 BLANK/RMPO 블록 (col68~75)
```
VN BLANK | VN RMPO | C1 BLANK | C1 RMPO | YS BLANK | YS RMPO | CNS BLANK | CNS RMPO
```

---

## Q1 FY27 PBM 시트 차이점

Q1 PBM 시트는 추가 컬럼 보유:
| 컬럼 | 내용 |
|------|------|
| ML from ECV | Market Leftover |
| BLANKET | 바이어 예약 수량 |
| PO Qty (발주) | 실발주 |
| RMPO | Raw Material PO |
| Factory Price | |
| Coach Price | 코치 판매가 |
| First Bulk | |

---

## WALNUT&CHARCOAL STATUS 시트

특정 컬러(WALNUT/CHARCOAL)의 생산 상태 추적:
- LW (Light Weight) / SOFT / PU BACKED 3종 구분
- "WALNUT: SOFT PVC / PU section ONLY" → 특정 소재에만 해당

---

## MK 업체별 파일(MKO-002)과의 핵심 차이

| 항목 | MK 업체별 파일 | 코치 업체별 파일 |
|------|-------------|--------------|
| 행 단위 | 아이템+컬러 | **T-코드+Description+Color+LT** |
| 열 단위 | SP별 수량 | **공장별(VN/C1/YS/CNS) × 구분(MTO/PO/BLANK/RMPO)** + SP별 |
| Plan 단위 | 시트=사업부(Outlet/Mainline/Cutup) | **시트=계획단계(VMI/LLT/Firm/Prelim/PBM)** |
| 가격 | 없음 | Factory Price + FOB Price |
| 재고 | 없음 | Actual Stock, ML from ECV, VN 재고 |

---

## 발견된 특이사항

### 1. Plan 단계 체계 확정
```
VMI (사전 생산, MTO 없음)
  → Prelim (예비 계획)
    → LLT (Long Lead Time — 장납기 자재 선발주)
      → Firm (확정)
        → PBM (Pre-Buy Meeting — 최종)
```

### 2. BLANK = 미배정 수량
- `VN BLANK`, `C1 BLANK` 등 → 공장은 정해졌으나 SP 미배정

### 3. Connie 수량 재확인
- "Email from Connie" 컬럼 → Connie는 **사람 이름** (이메일로 수량 받는 담당자)
- INT-005에서 미확인이었던 "Connie 수량" = Connie 담당자가 보내는 필요 수량

### 4. ECV (Electronic Color Viewer?)
- "ML from ECV" → ECV 시스템에서 가져오는 Market Leftover 데이터
- `COO__weekly-main.md`의 ECV, DLUXE_E 시트와 연관

### 5. Lead Time 명시: 5w (5주)
- 각 아이템 행에 LT 값 직접 기재

### 6. SP 40+ 개 — 지역별 체계적 분류
- VN(7) + CAM(6) + PH(5) + INDIA(4) + MM(3) + BD(2) + IDN(2) + HK(6) + CHINA(2) + 기타(1)
- MK(33개)보다 더 많은 SP 거래처

---

## ERP 설계 시사점

1. **`production_plans` 테이블**: T-코드 × 컬러 × 공장(VN/C1/YS/CNS) × Plan단계(VMI/Prelim/LLT/Firm/PBM) × 수량
2. **Plan 단계 코드**: `plan_stage` ENUM (VMI, PRELIM, LLT, FIRM, PBM)
3. **BLANK/RMPO 분리**: 공장별 미배정(BLANK) vs RMPO 수량 별도 추적
4. **Connie 수량**: `connie_required_qty` — 담당자 이메일 기반 입력 (추후 자동화 대상)
5. **ML from ECV**: Market Leftover 자동 연동
6. **SP 지역 분류**: `sp_master.region` (VN/CAM/PH/INDIA/MM/BD/IDN/HK/CHINA)

---

## 타 파일과의 연결고리
- `COO__weekly-main.md` (COO-001): 메인 데이터 원천 + ECV 시트
- `MKO__sp-distribution.md` (MKO-002): MK 업체별 파일과 구조 비교
- `COO__rmpo.md` (COO-003): RMPO 컬럼의 원천 데이터
- `INT__ai-needs.md` (INT-005): Connie 수량 / 5종 수량 구조
- `SHP__order-status.md` (SHP-011): 전사지 오더현황에도 Connie 수량 등장
