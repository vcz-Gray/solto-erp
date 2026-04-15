# MKO-008: MK 오더팀 - 사장님 현황보고 파일 (일일 마감).xlsx

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/mk 오더/MK 오더팀 - 사장님 현황보고 파일 (일일 마감).xlsx |
| 형식 | CEO 일일 마감 보고서 (오더 현황) |
| 시트 수 | 1개 (Sheet1) |
| 보고 기준일 | 2026-03-05 |
| 역할 | 당일 신규 PO + 누적 시즌 합계 CEO 보고 |

---

## 레이아웃 구조

```
[좌측: 신규 PO 목록]                [우측: 시즌별 SP 합계]
col1: SP명
col2: PO#                          col8: 시즌/SP 구분
col3: 아이템명                      col9: 누적 수량
col4: 컬러
col5: 수량
```

### 좌측 섹션 (신규 PO, 당일 기준)
- `<MK FALL'26>`: 일반 오더
- `<MK FALL'26 MENS>`: 남성용 오더
- `<MK FALL'26 VIETNAM>`: 베트남 직공 오더
- *(CANCELATION 섹션도 존재)*

---

## 신규 PO 내역 (2026-03-05 기준)

### MK FALL'26 오더
| SP | PO# | 아이템 | 컬러 | 수량(m) |
|----|-----|--------|------|--------|
| SIMONE CAMBODIA | PMO 202604 (M) | MK SIG SEMI LUX SM | BROWN | 851 |
| SIMONE CAMBODIA | PMO 202604 (M) | MK SIG SEMI LUX SM | VANILLA | 1,608 |
| SIMONE CAMBODIA | PMO 202606 (M) | MK SIG SEMI LUX SM | BROWN | 976 |
| SIMONE CAMBODIA | PMO 202606 (M) | MK SIG SEMI LUX SM | VANILLA | 915 |
| POWER LOONG SHOES | BL260131-8565W | MK SIG SEMI LUX SM | BRIGHT WHITE | 48 |
| POWER LOONG SHOES | BL260131-8805AX | MK SIG SM | LODEN/LIGHT TONAL | 17 |
| MERIT ASCENT | JT260304015 | MK SIG SEMI LUX SM | BROWN | 40 |
| JY LUX FOOTWEAR | JY260304012 | MK SIG SEMI LUX SM | BROWN | 115 |
| JY LUX FOOTWEAR | JY260304015 | MK SIG SM | BROWN | 550 |
| PT.QUEEN PACIFIC | F26 - C002 | MK SIG SM | BLACK/BROWN/VANILLA/... | 합계 |
| DLUXE PH | 1100029465MKTE B | MK SIG POP PEBBLE PVC | LILAC MULTI / MUSHROOM MULTI | 30 |
| **MK FALL'26 소계** | | | | **9,358m** |

### MK FALL'26 MENS
| SP | PO# | 아이템 | 수량 |
|----|-----|--------|------|
| STELLA INTERNATIONAL (INN) | DDPOGD26030050 | MK SIG SEMI LUX SM | 94 |
| HQ FOOTWEAR (CAMBODIA) | KH260304-020 | MK SIG SEMI LUX SM | 818 |
| **MENS 소계** | | | **912m** |

### MK FALL'26 VIETNAM (직공)
| SP | PO# | 아이템 | 수량 |
|----|-----|--------|------|
| FASHION FOCUS MFG. LTD | 314144 | MK SOLTO SAFFIANO PVC 1.0mm | 2 |
| THE WELL LEATHERWARE | WSPO203405 | MK SOLTO SAFFIANO PVC 1.0mm | 11 |
| JS CORPORATION | JS-OF26-DGOL079-JSB | MK SOLTO SAFFIANO PVC 1.0mm | 23 |
| JS CORPORATION | JS-OF26-DGML471 | MK SOLTO CROSSGRAIN PVC 1.0mm | 8 |
| **VN 소계** | | | **45m** |

---

## 우측 섹션 (시즌별 누적 합계)

| 시즌 구분 | SP | 수량(m) |
|----------|-----|--------|
| MK FALL'26 | SIMONE | 4,350 |
| | POWER LOONG SHOES | 446 |
| | MERIT ASCENT | 65 |
| | JY LUX FOOTWEAR | 900 |
| | PT.QUEEN PACIFIC SUKSESABADI | 3,394 |
| | DLUXE PH | 30 |
| | **TOTAL** | **9,358** |
| MK FALL'26 MENS | STELLA INTERNATIONAL (INN) | 94 |
| | HQ FOOTWEAR (CAMBODIA) | 818 |
| | **TOTAL** | **912** |
| MK FALL'26 VIETNAM | FASHION FOCUS / THE WELL / JS | 45 |
| MK FALL'26 CHINA | (SP 목록) | **8,612** |
| **MK FALL'26 전체** | | **526,475** |
| MK TRANS'26 | | **212,100** |
| MK TRANS'26 MENS | | **15,974** |
| MK TRANS'26 CHINA | | **557** |
| MK TRANS'26 VIETNAM | | **14,340** |

---

## 신규 PO# 형식 발견

| SP | PO# 형식 | 예시 |
|----|---------|------|
| POWER LOONG SHOES | `BL+YYMMDD-NNNNX` | BL260131-8565W |
| JY LUX FOOTWEAR | `JY+YYMMDD+###` | JY260304015 |
| MERIT ASCENT | `JT+YYMMDD+###` | JT260304015 |
| HQ FOOTWEAR (CAMBODIA) | `KH+YYMMDD-###` | KH260304-020 |
| PT.QUEEN PACIFIC | `F26 - C###` (시즌+내부번호) | F26 - C002 |
| FASHION FOCUS MFG. LTD | 6자리 숫자 | 314144 |
| THE WELL LEATHERWARE | `WSPO+YYMM##` | WSPO203405 |
| STELLA (INN) | `DDPOGD+YYMMDD##` | DDPOGD26030050 |
| JS (VN direct) | `JS-OF+YY-STYLE-CODE` | JS-OF26-DGOL079-JSB |
| DLUXE PH | `1100######MKTE B` | 1100029465MKTE B |

---

## 발견된 특이사항

### 1. 세 개의 하위 카테고리
- **FALL'26 (일반)**: 한국/캄보디아/인도네시아 등 공장 → 한국 제품 출고
- **FALL'26 MENS**: 남성용 (STELLA INN, HQ FOOTWEAR 전담)
- **FALL'26 VIETNAM**: VN 직공 (MK SOLTO raw material 아이템)

### 2. 누적 시즌 규모
- F26 전체 누적 수량: **526,475m** (약 53만m) — 대규모
- T26: ~242,000m
- 모든 시즌 합산 시 100만m 이상 추정

### 3. JS-OF26 PO# 형식 (베트남)
- `JS-OF26-DGOL079-JSB`: JS(업체) - OF26(오더 F26) - DGOL079(스타일코드) - JSB
- 이 JS는 동관(DG) 공장으로 보임 (JS CORPORATION 중국 공장)

### 4. POWDER BLUSH/?? — 미확정 컬러
- `POWDER BLUSH/??` → 토날 컬러 미확정 상태에서 오더 접수
- 나중에 확정되면 수정 필요

### 5. 보고서 구조의 복잡성
- 좌측(상세) + 우측(요약) 2단 구성
- 동일 시트에 하위 카테고리(FALL, MENS, VN, CHINA)가 혼재
- → ERP에서는 필터/드릴다운으로 대체 가능

---

## ERP 설계 시사점

1. **CEO 대시보드 자동생성**: 
   - 당일 신규 PO 목록 + SP별 소계 + 시즌별 누적 합계
   - 하위 카테고리 구분: 일반 / MENS / VIETNAM / CHINA

2. **시즌별 누적 집계**: `season_totals` 뷰 — 시즌+카테고리별 합계 실시간

3. **PO# 형식 다양성**: 20+ SP가 모두 다른 형식 → `sp_po_format` 마스터에 형식 저장

4. **미확정 컬러 처리**: `?? TBD` 컬러 → pending 상태로 저장, 확정 시 업데이트

5. **일일 마감 보고**: 영업일 마감 시 자동 생성/발송 (CEO + 관련 팀)

---

## 타 파일과의 연결고리
- `MKO__weekly.md` (MKO-001): 이 보고서의 원천 데이터
- `RPT__ax-priority-report.md`: Description 정규화 필요성 재확인
- `INT__erp-survey-basic.md`: CEO = "돈 남는지만 알면 됨" → 집계 위주
- `COO__ceo-report.md`: 코치 오더팀 CEO 보고 구조 비교
