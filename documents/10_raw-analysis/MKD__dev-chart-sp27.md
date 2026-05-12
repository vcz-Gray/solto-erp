# MKD-008: SP27 MK development chart(2026).xlsx

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/MK 개발팀/2. MK Comment 자동 정리/개발차트/SP27 MK development chart(2026).xlsx |
| 역할 | **MK 제품 개발 마스터 차트** — SPRING'27 시즌 전체 개발 이력 |
| 시트 | SP'27 SIG HB&FW (78행×15컬럼), SP'27 PRINT, SP'27 FTW, PATTERN |
| 날짜 | 2026-03-05 기준 |

---

## 시트 구조

| 시트명 | 내용 |
|--------|------|
| SP'27 SIG HB&FW | 시그니처 핸드백/풋웨어 개발 (메인) |
| SP'27 PRINT | 프린트 아이템 개발 |
| SP'27 FTW | 풋웨어 전용 |
| PATTERN | 패턴 관리 |

---

## SIG HB&FW 컬럼 구조 (15컬럼)

| # | 컬럼명 | 예시값 | 내용 |
|---|--------|--------|------|
| 0 | DATE | 2026-01-28 | 개발 시작일 |
| 1 | Season | SP'27 MKO | 시즌+사업부 |
| 2 | PRINT | | 프린트 여부 |
| 3 | Requester | Christii | MK NY 요청자 |
| 4 | FDS | 90도 회전 | FDS 방향 (전사지 인쇄 방향) |
| 5 | MKT | | 마켓 발주 여부 |
| 6 | PROJECTION | C/O (SP'25) | Carry-Over 시즌 |
| 7 | **ITEM NAME** | MK SIG SM (OUTLET) | 아이템명 |
| 8 | **QUALITY** | MK PEBBLE & OUTLET | 퀄리티 (소재/사업부) |
| 9 | **COLOR NAME** | LOTUS/#12-2903 | 컬러명 + Pantone 코드 |
| 10 | 작업공장 | 2/27✔ | 공장 확인 날짜 + 체크 |
| 11 | **COLOR STD** | LOTUS #12-2903 PANTONE | 컬러 스탠다드 참조 |
| 12 | **ETD** | 1ST: 2/6 SENT / 2ND: 2/27 | **트라이얼 차수 + 발송일** |
| 13 | COMMENTS | "2026/2/19: Lotus - ..." | MK NY 코멘트 (영문) |
| 14 | 내부코멘트 | | 솔토 내부 메모 |

---

## 상태 집계 (상단)

| 상태 | 의미 |
|------|------|
| DROP or HOLD | 드랍/보류 |
| PENDING TRIAL | 트라이얼 대기 |
| SENT OUT | 발송 완료 |
| APPROVED | 승인 완료 |

| 구분 | 의미 |
|------|------|
| OUTLET DEV | 아울렛 개발 건수 |
| MAINLINE DEV | 메인라인 개발 건수 |
| Dev AW | 개발 진행 중 |
| COLOR DEV | 컬러 개발 건수 |
| DROP | 드랍 건수 |

---

## 데이터 샘플

| DATE | Season | Requester | FDS | PROJECTION | ITEM | QUALITY | COLOR | ETD | COMMENTS |
|------|--------|-----------|-----|-----------|------|---------|-------|-----|---------|
| 2026-01-28 | SP'27 MKO | Christii | 90도회전 | | MK SIG SM (OUTLET) | MK PEBBLE & OUTLET | LOTUS/#12-2903 | 1ST: 2/6 SENT | 2026/2/19: Lotus... |
| 2026-02-10 | SP'27 MKO | Christii | 90도회전 | C/O (SP'25) | MK SIG SM (OUTLET) | MK PEBBLE & OUTLET | ORANGE PUNCH/LT.TONAL | 2ND: 2/27 / 1ST: 2/1 | base - too light |
| 2026-02-27 | SP'27 MKO | Christii | 90도회전 | | PATENT SAFFIANO 1.0M | PATENT SAFFIANO | MEADOW GREEN | 1ST: | VN 공장 |

---

## PRINT 시트 차이점

PRINT 시트 추가 컬럼:
| 컬럼 | 내용 |
|------|------|
| 방향 | FDS 대신 — 인쇄 방향 (정방향/90도회전) |
| Roll시뮬레이션 | 롤 시뮬레이션 |
| BULK | 벌크 발주 여부 |
| ARTWORK | 아트워크 파일 참조 |

---

## 발견된 특이사항

### 1. ETD = 트라이얼 차수 관리
- `1ST: 2/6 SENT` = 1차 트라이얼 2/6 발송 완료
- `2ND: 2/27 / 1ST: 2/1` = 2차 2/27, 1차 2/1
- → INT-006의 TRIAL NO# 구조와 일치

### 2. C/O (Carry-Over) 표기
- PROJECTION 컬럼: `C/O (SP'25)` = Spring 2025에서 이월
- 신규 vs C/O 구분이 이 컬럼에서 이루어짐

### 3. Pantone 코드 사용
- COLOR NAME: `LOTUS/#12-2903` → Pantone #12-2903
- COLOR STD: `LOTUS #12-2903 PANTONE#16-1539`

### 4. 작업공장 컬럼 = 날짜+체크
- `2/27✔` = 2월 27일 공장 확인 완료
- → boolean이 아닌 날짜 기반 확인

### 5. FDS "90도 회전" = 전사지 방향
- 전사지 인쇄 시 패턴 방향 (90도 회전/정방향)

---

## ERP 설계 시사점

1. **`development_items` 테이블**:
   - season, requester, item_name, quality, color_name, pantone_code
   - status (DROP/PENDING/SENT/APPROVED)
   - carry_over_from (C/O 시즌)
   - trial_count, latest_trial_date
   - fds_direction (90도회전/정방향)
   - factory_confirmed_date
   - mk_ny_comment, internal_comment

2. **트라이얼 이력**: `development_trials` (trial_no, sent_date, comment)

3. **개발차트 = 개발팀의 위클리**: 매일 업데이트되는 핵심 파일

---

## 타 파일과의 연결고리
- `MKD__std-list.md` (MKD-006): Approved → STD list 반영
- `MKD__comment-req.md` (MKD-007): COMMENTS 컬럼의 자동 정리 요청
- `INT__ax-survey.md` (INT-006): TRIAL NO# 구조 확인
- `MKO__weekly.md` (MKO-001): 위클리 DEVELOPMENT STATUS, TEST RESULT 컬럼과 연동
