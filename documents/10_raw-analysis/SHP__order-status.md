# SHP-011: 오더현황 Jun firm, Jul llt rmpo.xlsx

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/출고/3. 전사지 파일/오더현황 Jun firm, Jul llt rmpo, FW blanket 3.06.xlsx |
| 역할 | **전사지(PP Film) 오더 현황 종합** — 5종 수량 + 재고 + 소재별 분류 |
| 시트 | Core color (6행), 3.06 (266행 × 39컬럼) |
| 기준일 | 2026-03-06 |

---

## Core color 시트 (주요 컬러 요약)

| ITEM | COLOR | TOTAL | FG STOCK | FILM STOCK | 3/03~3/06 오더 |
|------|-------|-------|---------|------------|-------------|
| 10.6CM WITH SCRIPT | SIGCTEXT BROWN/KAHKI - P13772 | 6,167 | LW 3,670 | 3,000 | LW 503 |
| | SIG TEXTURE SAND - P17278 | 11,870 | LW 7,320 | 4,550 | |
| 10.6CM NO SCRIPT | SIGCTEXT BROWN/KAHKI - P13772 | 4,312 | LW 3,462 | 850 | |
| | SIG TEXTURE SAND - P17278 | 4,792 | SOFT 642 | 4,150 | |
| **TOTAL** | | **27,141** | **15,094** | **12,550** | **503** |

→ **LW/SOFT**: FG STOCK의 원단 타입 (Light Weight / Soft)
→ **WITH SCRIPT / NO SCRIPT**: 로고 유무 구분 (T-90671-01 = No Script?)

---

## 3.06 시트 컬럼 구조 (39컬럼)

### 기본 정보 (col0~4)
| 컬럼 | 예시 | 내용 |
|------|------|------|
| ROLL# | ST-1748 | 전사지 롤 번호 (SOLTO 고유 번호) |
| 도수 | 4 | 인쇄 도수 (색상 수) |
| Material Name | 10.6CM SIG C LUXE PEBBLE | 소재명 |
| COLOR | SIGCTEXT BROWN/KAHKI | 컬러 + P코드 |
| Total | (5종 구분) | Connie / Reservation / RMPO 별 구분 |

### 5종 수량 체계 (col4~5, 행 단위)
각 롤 아이템은 **3행으로 구성**:
```
Row N  : [ROLL#] [도수] [Material] [COLOR] Connie     [수량]
Row N+1:                                   Reservation [수량]
Row N+2:                                   RMPO        [수량]
```

| 수량 종류 | 예시값 | 의미 |
|---------|--------|------|
| **Connie** | 30,129 | **Connie 담당자 기준 총 필요수량** (이메일 기반) |
| **Reservation** | 2,536 | **예약 수량** (바이어 사전 배정) |
| **RMPO** | 32,452 | **Raw Material Purchase Order 수량** (확정) |

### 오더/발주 (col6~10)
| 컬럼 | 내용 |
|------|------|
| 3/03~05 받은 오더 | 최근 3일간 신규 오더 |
| 발주한 수량 (col7) | 이미 발주한 양 |
| 발주한 수량 (col8) | (중복 컬럼 — 다른 기준?) |
| 발주 필요수량 | 추가 발주 필요량 |
| Connie 기준 필요수량 | Connie 수량 대비 부족분 |

### 재고 (col11~22) — 4곳 재고 동시 관리
| 컬럼 | 내용 |
|------|------|
| 베트남 예상 재고 (3/03 기준) | 베트남 재고 |
| PVC / PU | FULIN 요청수량 (03/03 기준) |
| 작업일정 | 출고완료 / 3/11~12 등 |
| Connie (10%) | Connie 수량의 10% |
| 비고 | "3,571 오더 추가, lw 242()" 등 메모 |
| 3호기작업 | 3호기 생산 여부 |
| Connie 수량 전 비축출고분 | 사전 출고분 |
| **FL FG 재고 (03/03 기준)** | FULIN 완제품(FG) 재고 |
| **PBM ML** | PBM Market Leftover |
| **FL film 재고 (03/03 기준)** | FULIN Film 원자재 재고 |
| **한국 재고** | 한국 창고 재고 |

### 소재별 분류 (col23~37)
| 컬럼 | 내용 |
|------|------|
| GP4 Thinner | GP4 얇은 타입 |
| GP4 Thicker | GP4 두꺼운 타입 |
| **LW** | Light Weight |
| Cotton/Linen | 면/린넨 |
| 50/50 (TC) | TC 50/50 혼방 |
| 63 backing | 63g 부직포 backing |
| **Soft (1.15)** | 소프트 1.15mm |
| **Super soft (0.95)** | 수퍼소프트 0.95mm |
| Thinner (0.65) | 씬 0.65mm |
| LW PU | LW PU 타입 |
| Soft PU | 소프트 PU |
| Thicker PU | 두꺼운 PU |
| PATENT | 에나멜(Patent) |
| PBM | PBM 물량 |
| FW blanket | 풋웨어 블랭킷 |

---

## 데이터 샘플

| ROLL# | 도수 | Material | Color | 구분 | 수량 | 발주 | VN재고 | FL FG | FL Film | 한국 |
|-------|------|----------|-------|------|------|------|--------|-------|---------|------|
| ST-1748 | 4 | 10.6CM SIG C LUXE PEBBLE | SIGCTEXT BROWN/KAHKI | Connie | 30,129 | 28,000 | 6,954 | 3,104 | | |
| | | | | Reservation | 2,536 | | | | | |
| | | | | RMPO | 32,452 | | | | | |
| ST-2312 | 3 | 10.6CM SIG C LUXE PEBBLE | SIG TEXTURE CHARCOAL | Connie | (없음) | | | | | |
| | | | | RMPO | (없음) | 193 (신규) | | | | |
| ST-1934 | 4 | 10.6CM SIG C LUXE PEBBLE | SIG TEXTURE SAND | Connie | 17,538 | 10,000 | 13,333 | 7,320 | | |
| | | | | Reservation | 690 | | | | | |
| | | | | RMPO | 42,802 | 101 (신규) | | | | |

---

## 발견된 특이사항

### 1. ROLL# 형식: ST-NNNN
- ST-1748, ST-2312, ST-2450, ST-1934 → SOLTO 고유 롤 번호
- 각 ROLL# = 고유한 전사지 디자인/패턴

### 2. Connie = 사람 이름 확정
- "Connie 기준 필요수량", "Connie (10%)" → Connie 담당자가 보내는 수량
- COO-002의 "Email from Connie" 컬럼과 동일인
- Connie = 코치 본사(또는 FULIN?)의 수요 관리 담당자

### 3. 3행 구조 (Connie/Reservation/RMPO)
- 각 ROLL+COLOR 조합이 3행으로 구성
- 5종 중 3종(Connie/Reservation/RMPO)이 행 단위, 나머지는 컬럼

### 4. 소재별 15종 분류 (col23~37)
- PVC 계열: GP4 Thinner/Thicker, LW, Soft, Super soft, Thinner, PATENT
- PU 계열: LW PU, Soft PU, Thicker PU
- 원단 계열: Cotton/Linen, 50/50 TC, 63 backing
- 기타: PBM, FW blanket
→ 전사지 = 단순한 "필름" 아님, 15종 이상의 소재/두께 변형 존재

### 5. 작업일정 값
- "출고완료" = 이미 발송
- "3/11~12" = 생산 예정일
→ 전사지 생산 스케줄 관리

### 6. "3호기작업" 컬럼
- 선우테크(전사지 공장)의 3호기 = 특정 생산설비
- 설비별 작업 할당 관리

---

## ERP 설계 시사점

1. **`film_master` 테이블**: ROLL# + 도수 + Material Name + Color → 전사지 마스터
2. **`film_demand` 테이블**: Connie/Reservation/RMPO 3종 수량 × ROLL 단위
3. **멀티 재고**: 베트남/FL FG/FL Film/한국 = 4곳 재고 동시 관리
4. **소재 타입 태깅**: 15종 소재 분류 → `film_material_types` 마스터
5. **선우테크 생산 스케줄**: 작업일정 + 호기 배정 → `film_production_schedule`
6. **Connie 연동**: Connie 담당자 이메일 → 자동 수량 파싱 (향후 자동화)

---

## 타 파일과의 연결고리
- `INT__ai-needs.md` (INT-005): 전사지 5종 수량 구조 언급 (Connie/Reservation/RMPO/Blanket/기타)
- `COO__sp-distribution.md` (COO-002): "Email from Connie" 컬럼 = 동일 Connie
- `SHP__film-weekly.md` (SHP-010): 코치 위클리 기반 참조 데이터
- `SHP__vn-film-tracking.md` (SHP-020): VN COACH KS FILM = 전사지 마스터 추적 파일
- `SHP__contract-personal.md` (SHP-017): SALES CONTRACT = 이 오더의 계약서
