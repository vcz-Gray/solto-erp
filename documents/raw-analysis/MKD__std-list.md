# MKD-006: MK STD list (메인).xls

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/MK 개발팀/1. PO 분석 자동화/스탠다드 차트/MK STD list (메인).xls |
| 역할 | **MK 컬러 스탠다드(STD) 마스터** — 아이템별 승인/리젝 컬러 이력 |
| 시트 수 | 15개 |
| 핵심 시트 | Sheet1 (아이템별 STD 현황, 80행 × 3컬럼) |

---

## 시트 목록

| 시트명 | 내용 |
|--------|------|
| **Sheet1** | 아이템별 컬러 STD 현황 + MK NY(Skylar) 코멘트 |
| STD, Extra set up newly | 신규 STD 추가 설정 |
| STD 발송기록 | STD 샘플 발송 이력 |
| 1st Bulk | 1차 벌크 관련 |
| MK SIG STD list | MK SIG 전용 STD 리스트 |
| STD | STD 참조 |
| comments | 코멘트 이력 |
| MK Quality approval | MK 품질 승인 |
| PRINT STD item list | 프린트 아이템 STD |
| MEN'S STD item list | 남성용 아이템 STD |
| file list / file list Men's / file list Biagio | 파일 인덱스 |

---

## Sheet1 구조 (아이템별 컬러 STD 현황)

```
col0: 아이템명 / 컬러명
col1: STD 상태 설명
col2: Skylar's comments (MK NY 담당자)
```

---

## 아이템별 STD 데이터

### MK SIG MD (OUTLET)
| Color | STD 상태 | Skylar 코멘트 |
|-------|---------|-------------|
| BLACK | HOLIDAY'17 carry-over | **too old — please submit new** |
| BRIGHT WHITE | FALL'19 carry-over | too old |
| BROWN | HOLIDAY'17 carry-over | too old |
| DARK KHAKI/BAROLO | Reference sent 5/29 | **ok** |
| SKY | Reference sent 5/29 | ok |
| VANILLA | HOLIDAY'17 carry-over | too old |

### MK SIG SEMI LUX SM
| Color | STD 상태 | 코멘트 |
|-------|---------|--------|
| ADMIRAL/PALE BLUE | TRANS'20 carry-over | ok |
| BALLET | TRANS'20 carry-over | ok |
| BLACK | TRANS'20 carry-over | ok |
| BROWN | TRANS'20 carry-over | ok |
| CAMEL/WHITE | ETD: 6/19 | ok |
| VANILLA | TRANS'20 carry-over | ok |
| (총 15개 컬러) | | |

### MK SIG SM (OUTLET)
| Color | STD 상태 | 코멘트 |
|-------|---------|--------|
| ADMIRAL | FALL'18 carry-over | **too old** |
| BLACK | HOLIDAY'17 carry-over | too old |
| BROWN | HOLIDAY'18 carry-over | too old |
| DARK SANGRIA | Reference sent 5/29 | ok |
| VANILLA | HOLIDAY'17 carry-over | too old |

### 기타 아이템
| 아이템 | 컬러 수 | 비고 |
|--------|---------|------|
| MK SIG SEMI LUX MD | 8 | |
| MK SIG SEMI LUX XS | 11 | |
| MK SIG SM (TROLLY) | 2 | "face STD = normal MK SIG SM과 동일" |
| MK SIG SM/CANVAS BACKING | 3 | "face STD = normal과 동일" |
| MK SIG SOFT UNLINED SM (MAINLINE) | 13 | 다수 "MKT order 미수신" |
| MK SIG ULTRA THIN SM (MAINLINE) | 2 | |

---

## 발견된 특이사항

### 1. Carry-Over(C/O) 시스템
- `"It is HOLIDAY'17 carry-over color"` → HO'17부터 이월된 컬러
- C/O 컬러 = 이전 시즌 승인 컬러를 다음 시즌에도 사용
- "too old" = C/O가 너무 오래되어 **새로 STD 제출 필요**

### 2. Skylar = MK NY STD 담당자
- col2 = "Skylar's comments"
- ok / too old / please submit new / please send / noted

### 3. 아이템 변형 체계 확인
| 아이템 | 구분 |
|--------|------|
| MK SIG SM (OUTLET) | 아울렛용 SM |
| MK SIG SM (TROLLY) | 트롤리용 SM |
| MK SIG SM/CANVAS BACKING | 캔버스 backing SM |
| MK SIG SOFT UNLINED SM (MAINLINE) | 메인라인용 소프트 언라인드 |
| MK SIG ULTRA THIN SM (MAINLINE) | 메인라인용 울트라 씬 |

→ 동일 "MK SIG SM"이지만 사업부/backing/두께에 따라 변형 존재

### 4. "face STD = normal MK SIG SM과 동일"
- TROLLY, CANVAS BACKING 버전은 face(앞면) STD가 일반 MK SIG SM과 동일
- backing만 다름 → STD 관리에서 face/backing 분리 필요

---

## ERP 설계 시사점

1. **`color_standards` 테이블**: 아이템 × 컬러 × 승인상태(ok/too old/pending) × C/O 시즌 × MK NY 코멘트
2. **C/O 시즌 추적**: `carry_over_from_season` 필드
3. **STD 만료 관리**: "too old" 자동 감지 → 새 STD 제출 알림
4. **아이템 변형 관리**: face/backing 분리 → `item_variants` (OUTLET/TROLLY/CANVAS/SOFT/ULTRA THIN)

---

## 타 파일과의 연결고리
- `MKD__po-analysis-req.md` (MKD-002): 신규/기존 컬러 구분에 이 STD list 사용
- `MKD__dev-chart-sp27.md` (MKD-008): 개발차트의 COLOR STD 컬럼 = 이 STD 기준
- `INT__ax-survey.md` (INT-006): PENDING/STD 차트 구조 언급
- `RPT__ax-priority-report.md` (RPT-001): 마스터코드 체계 = STD 기반
