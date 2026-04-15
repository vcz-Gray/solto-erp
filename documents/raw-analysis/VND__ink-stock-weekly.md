# VND-001: 2026 WEEKLY INK STOCK UPDATE

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/vietnam files/4. DESIGN TEAM/UNRELATED TO KR FILES/1. 2026 WEEKLY INK STOCK UPDATE-Nhiem.xlsx |
| 역할 | **주간 잉크 재고 업데이트** — 인쇄기별 CMYK+특수 잉크 잔량 추적 |
| 시트 | explanations + **Jan** (42행×38컬럼) + **Feb** |
| 담당 | **Nhiem** |

---

## 데이터 구조

### 헤더
```
WEEK 1 | 날짜 | Printer S80610 Machine name
                C | M | Y | BK | LC | LM | R | ...
                total (box)
                Machine1 | Machine3 | Machine6 | Machine7
```

### 잉크 색상
| 코드 | 의미 |
|------|------|
| **C** | Cyan (시안) |
| **M** | Magenta (마젠타) |
| **Y** | Yellow (옐로) |
| **BK** | Black (블랙) |
| **LC** | Light Cyan (라이트 시안) |
| **LM** | Light Magenta (라이트 마젠타) |
| **R** | Red (레드) — 특수 잉크! |

→ **7색 잉크 관리** (일반 CMYK 4색 + LC/LM/R 3색 특수)

### 인쇄기별 잔량
| Machine | C | M | Y | BK | LC | LM | R |
|---------|-----|-----|-----|------|-----|-----|-----|
| Machine 1 | 0.15 | 0.24 | 0.005 | 0.31 | 0.09 | 0.07 | 0.18 |
| Machine 3 | 0.33 | 0.07 | 0.24 | 0.24 | 0.12 | 0.10 | 0.05 |
| Machine 6 | 0.39 | 0.01 | 0.38 | 0.37 | 0.41 | 0.26 | 0.45 |
| Machine 7 | 0.21 | 0.14 | 0.12 | 0.18 | 0.58 | 0.24 | 0.12 |
| **total (box)** | **12** | **14** | **15** | **17** | **15** | **16** | **13** |

→ 단위: box (잉크 박스)

---

## 발견된 특이사항

### 1. **인쇄기 4대** — Machine 1/3/6/7
- 번호가 연속이 아님 (2, 4, 5 없음) → 일부 기계 비가동?
- 각 기계별 잉크 소비 패턴이 다름

### 2. Printer S80610 = 인쇄기 모델
- 전사지(PP Film) 인쇄 전용 디지털 프린터

### 3. 잉크 = DTP 공정의 핵심 소모품
- 잉크 부족 → DTP 중단 → 전사지 생산 중단 → 원단 생산 지연
→ **잉크 재고 관리 = 생산 연속성의 핵심**

### 4. "We want the ink data for weekly update..." (설명 시트)
- 주간 단위 잉크 재고 추적 → 소비 예측 + 발주 계획

---

## ERP 설계 시사점

1. **`ink_inventory` 테이블**: machine_id, ink_color(C/M/Y/BK/LC/LM/R), quantity(box), week, date
2. **잉크 소비 예측**: 주간 소비량 → 발주 시점 자동 알림
3. **인쇄기 가동 관리**: `printer_master` (S80610 Machine 1/3/6/7)

---

## 타 파일과의 연결고리
- `VND__ink-accounting.md` (VND-002): 월간 잉크 회계
- `VND__ink-consumption.md` (VND-003): 잉크 소비량 + 발주 계획
