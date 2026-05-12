# MKD-012: FA26 MK development chart(2025).xlsx

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/MK 개발팀/3. 라벨 자동 생성/FA26 MK development chart(2025).xlsx |
| 역할 | **FALL'26 시즌 개발차트** — MKD-008(SP27)의 이전 시즌 버전 |
| 시트 | FA'26 SIG HB&FW (149행×15컬럼), FA'26 PRINT (2,834행×17컬럼), FA'26 FTW (60행), PATTERN, FA'26 Projection, 롤_CENTER STRIPE |

---

## MKD-008(SP27)과의 비교

| 항목 | SP27 (MKD-008) | FA26 (MKD-012) |
|------|---------------|---------------|
| 시즌 | SPRING'27 | **FALL'26** |
| SIG HB&FW | 78행 | **149행** (더 많음 = 확정 시즌) |
| PRINT | 있음 | **2,834행** (대규모!) |
| FTW | 있음 | 60행 |
| 추가 시트 | PATTERN | **FA'26 Projection + 롤_CENTER STRIPE** |

→ FA26은 이미 확정된 시즌이라 PRINT 2,834행 = 대규모 개발 이력
→ SP27은 진행 중 시즌이라 78행 = 초기 단계

---

## 추가 시트

### FA'26 Projection
- 시즌별 프로젝션 (예상 수량) → MKO-007 PROJECTION과 개발팀 시각

### 롤_CENTER STRIPE
- 전사지 롤 CENTER STRIPE 패턴 관리

---

## 컬럼 구조

MKD-008과 동일 (15컬럼):
DATE | Season | PRINT | Requester | FDS | MKT | PROJECTION | ITEM NAME | QUALITY | COLOR NAME | 작업공장 | COLOR STD | ETD | COMMENTS | 내부코멘트

---

## ERP 설계 시사점

1. **개발차트 시즌별 아카이브**: 시즌 완료 후에도 히스토리 보존 필요
2. **PRINT 2,834행**: 프린트 아이템 = 솔리드보다 훨씬 많은 개발 건수

---

## 타 파일과의 연결고리
- `MKD__dev-chart-sp27.md` (MKD-008): 동일 구조, 다음 시즌
- `MKD__label-req.md` (MKD-010): 이 차트 기반 라벨 생성
- `MKO__projection.md` (MKO-007): FA'26 Projection 시트와 연관

---

## 🆕 2026-04-29 PDF 풀스캔 (FA26 개발차트 시각/컬럼 정밀 분석) ★★★

### 분석 배경
xlsx Python 분석은 **상태 색상 범례, PRINT 컬럼의 컬러 스와치 이미지, 4단계 상태 워크플로우**를 손실. PDF 정밀 재확인.

### 1) ★ 4단계 상태 색상 범례 (xlsx에서 손실)

PDF 우측 상단에 명시된 색상 범례:

```
┌─────────────────┐
│ DROP or HOLD    │ 🔴 빨강 — 개발 중단/보류
├─────────────────┤
│ PENDING TRIAL   │ 🟣 보라 — 트라이얼 대기
├─────────────────┤
│ SENT OUT        │ 🟡 노랑 — NY 발송 완료
├─────────────────┤
│ APPROVED        │ 🟢 초록 — 최종 승인
└─────────────────┘
```

→ **모든 행은 4가지 상태 중 하나로 색상 매핑됨**.
→ PDF에서 확인: 거의 모든 행이 초록(APPROVED) 또는 노랑(SENT OUT). 빨강(DROP)은 "DROP - NOT PROCEED" 코멘트와 함께 일부.
→ ERP `color_trials.status` ENUM('DROP_HOLD','PENDING_TRIAL','SENT_OUT','APPROVED').

### 2) ★ 우측 상단 KPI 박스

```
OUTLET DEV  : 0
MAINLINE DEV: 1
Dev AW      : #NAME?
CDLOD DEV   : #NAME?
DROP        : #NAME?
TOTAL       : #NAME?
```

- 시즌별 개발 카운트 (사업부별)
- `#NAME?` = 엑셀 함수 오류 (수식 참조 깨짐)
- **OUTLET / MAINLINE / AW(Autumn-Winter) / CDLOD** 4개 사업부로 개발 분류
- ERP: 대시보드에 시즌별 사업부별 개발 카운트 위젯 필요

### 3) ★ PRINT 컬럼 = 컬러 스와치 이미지 (xlsx에서 손실됨)

PDF에서 발견:
```
┌────┬────────┬───────┬──────────┐
│DATE│ Season │PRINT  │Requester │
├────┼────────┼───────┼──────────┤
│8/26│ FA'26  │ ██   │ Bill Le │   ← PRINT 셀에 실제 컬러 이미지
│    │ MMK    │ BLACK │          │
├────┼────────┼───────┼──────────┤
│10/24│FA'26  │ ░░   │ Bill Le │   ← BLACK SHINY 컬러 이미지
└────┴────────┴───────┴──────────┘
```

- **PRINT 컬럼 = 실제 컬러 PRINT 이미지/스와치**
- 작은 사각형 이미지로 컬러 시각 미리보기
- ERP: Storage에 컬러 이미지 저장 + `color_trials.swatch_image_url`

### 4) ★ Requester 사용자 — 부서별 매핑

PDF에서 발견된 Requester:
```
Bill Le    → MMK (MK Korea?)
Christi    → MKO (MK Order)
Emily      → MKO
Carmen     → MMK
Cassandra  → MMK
Kela       → MKO
add        → 정체불명 (자동입력?)
```

→ Requester는 부서별 매핑된 사용자. ERP: `users.dept_code` 자동 표시.
→ 행 하단에 "Season"과 함께 "MMK" / "MKO" 부서 코드 함께 표기됨.

### 5) ★ 내부코멘트 (한국어) 컬럼 — 협업 스레드

PDF 우측 끝의 "내부코멘트" 컬럼은 **MS 코멘트 위젯** 형태:

```
[프로필 이미지] Tiffany | 2025-XX-XX
Hi James,
We need to flow...
[취소선] resolve된 코멘트는 strikethrough

답글:
2 (Tiffany like) - Lina is OK to use this dotted...
3 (Tiffany like) - Updated...

별도 코멘트:
Best Regards,
Tiffany R.
```

- 각 코멘트에 작성자 프로필 이미지 + 이름 + 날짜
- 답글 / Like / 해결 표시
- 한국어 + 영어 혼용
- ERP: `color_trials_comments` 테이블 (threading + reactions 지원)

```sql
CREATE TABLE color_trial_comments (
  id            UUID PRIMARY KEY,
  trial_id      UUID REFERENCES color_trials(id),
  parent_id     UUID REFERENCES color_trial_comments(id),  -- threading
  author_id     UUID REFERENCES users(id),
  body          TEXT,
  reactions     JSONB,  -- {like: [user_id, user_id]}
  resolved      BOOLEAN DEFAULT FALSE,
  created_at    TIMESTAMPTZ DEFAULT now()
);
```

### 6) ★ COMMENTS 컬럼 — 풍부한 트라이얼 이력 (영어)

```
"10/22/2025: PANTONE Dots는 ok지만 GROUND가 너무 어두워 (일부 한국어 혼용)"
"11/25/2025: Sent 1m to DGD"
"11/20/2025: Sent 1m to DGD"
"11/20/2025: Forward to Emily in person"
"2025/12/12: GROUND IS OK. SENDING OTHER DOT OPTIONS TO TRY AND..."
"2025/12/12: OREGANO; A LITTLE TOO DIRTY..."
"3RD : 1/20 SENT" / "1ST : 8/13 SENT"
"2026/01/02: 2nd trial has been sent to NY (A,B) - (#16-0518, #16-0713)"
"DROP - NOT PROCEED" (빨강 글자)
"CANCEL" (빨강 글자)
"TR26 C/O" (캐리오버 표시)
```

→ COMMENTS 패턴 정형화:
```sql
CREATE TABLE color_trial_events (
  id            UUID PRIMARY KEY,
  trial_id      UUID REFERENCES color_trials(id),
  event_date    DATE,
  event_type    VARCHAR(30),  -- SENT_TO_NY/COMMENT/DROP/CANCEL/CARRY_OVER
  destination   VARCHAR(50),   -- DGD/Emily/NY
  trial_no      INT,            -- 1st, 2nd, 3rd
  options       VARCHAR(50),    -- A, B, A&B
  notes         TEXT,
  created_by    UUID
);
```

### 7) ★ "PROTO: SPC", "MKT" 컬럼 표기

작업공정(production process) 컬럼에 다음 코드 발견:
```
PROTO: SPC LILAC #14-3904
PROTO: SPC OREGANO #16-0713
PROTO: SPC C1 (#16-0713)
PROTO: SPC YS (#17-1322)
PROTO: SPC MUSHROOM #16-1305
PROTO: SPC MARION #17-1609
MKT: C1
MKT: YS
MKT: CNS
MKT: BULK YS
```

- **PROTO: SPC** = 프로토타입 시제품 SPC 코드 + 컬러 + 코드번호
- **MKT** = MarKeTing approval (NY 보낸 후) — 공장 코드 (C1=씨원, YS=유성, CNS=씨앤에스)
- ERP: 작업공정을 `proto_factory_code` + `mkt_factory_code` 분리.

### 8) ★ ETD 컬럼 — 다단계 발송 일자

```
"1/14: APVD - 2nd trial"
"1/22: APVD - 3rd trial (B)"
"2/9: APVD - 3rd trial"
"1ST : 11/25 to NYO"
"1ST : 11/20 (To Emily in person)"
"3RD : 1/20 SENT"
"1ST : 8/13"
"MKT : 11/14 SENT"
"TR26 C/O"
"DROP - NOT PROCEED"
"CANCEL"
"2/6: APVD - 1st trial"  ← 신규 추가 (ADD)
```

ETD 컬럼은 단순 날짜가 아닌 **상태+날짜 조합**:
- `<Nth>: <date> <action> [trial number] [option]` 형식
- ERP: 단순 ETD 컬럼이 아닌 **events 테이블** + UI에서 마지막 이벤트 표시.

### 9) ★ COLOR STD 컬럼 — STD 매핑

```
COLOR STD 컬럼 예시:
"LILAC #14-3904"
"OREGANO #16-0713"
"MUSHROOM #16-1406"
"MUSHROOM #16-1305"
"MARION #17-1609"
"DEEP RED #19-1930"
"PALE GOLD/CHOCOLATE"
"DEEP ORANGE #15-1331"
"NUTMEG/BUTTERNUT"
```

- COLOR STD 형식: `<COLOR_NAME> #<PANTONE>` (대부분)
- 일부는 슬래시(`/`)로 복합 컬러
- MKD-006(STD list)와 직접 연결 — `color_standards.id` FK

### 10) ★ 새로운 컬럼 발견 — `PROJECTION` (col 7)

기존 분석은 "PROJECTION" 컬럼 미언급:
```
ITEM NAME 좌측에 "PROJECT ION" 헤더 (2줄로 깨짐)
```
- 이는 "PROJECTION" — 시즌 예상 수량 계획 연결
- FA'26 Projection 시트와 연동 (이 컬럼이 FK 역할)
- ERP: `color_trials.projection_id` REFERENCES projections(id)

### 11) ★ 신규 발견 — 컬러명 변경 표기 ("변경" suffix)

```
LILAC/LT TONAL(#16-3904) 변경     ← "변경" = 변경된 컬러
ORGANIC/LT TONAL(#16-0713) 변경
NUTMEG/LT TONAL(#17-1322) 변경
OREGANO/LT TONAL(#16-0713) 변경
DEEP RED #19-1930 → #17-1522 (변경)
LODEN #19-0618 → #17-1311
```

→ 컬러 코드 변경 시 화살표(→) 또는 "(변경)" suffix로 표기.
→ ERP: `color_variants.previous_pantone` + `change_log` JSONB.

### 12) ★ COMMENTS에 한국어 혼용

PDF에서 발견:
```
"FA'26 TR'26.D'에 첫 번째 추가하고 2nd 진행"
"PANTONE Dots는 #17-1522 TCX..."
"외형은 좋게 했음"
"머리 받송시한주"
"별도 위급공장에서 매서 별송예정"
"색상 매상속도산지 못한증"
```

→ 한국어/영어 혼용 비율 상당. 자연어 처리 시 한국어 토큰 사전 보강 필요.

### 13) 신규 발견 디테일

| # | 항목 | 기존 분석 | PDF 재분석 |
|---|------|---------|-----------|
| 1 | 4단계 상태 색상 (DROP/PENDING/SENT/APPROVED) | 미언급 | 명확한 범례 + 행 색상 매핑 |
| 2 | 우측 상단 KPI 박스 (OUTLET/MAINLINE/AW/CDLOD) | 미언급 | 사업부별 개발 카운트 |
| 3 | PRINT = 컬러 스와치 이미지 | "PRINT" 컬럼만 언급 | 실제 컬러 이미지 셀 |
| 4 | Requester ↔ 부서 매핑 (MMK/MKO) | 미언급 | 사용자별 부서 자동 표시 |
| 5 | 내부코멘트 = MS 코멘트 위젯 | "내부코멘트" 컬럼만 | threading + 프로필 + 답글 + Like |
| 6 | PROTO: SPC vs MKT 분리 | "작업공정" 표시만 | 프로토 vs MKT(상품화) 단계 분리 |
| 7 | ETD = 상태+날짜 조합 | "ETD" 단순 날짜 | events 테이블로 정형화 필요 |
| 8 | PROJECTION 컬럼 | 미언급 | FA'26 Projection 시트 FK |
| 9 | 컬러 변경 "변경" suffix | 미언급 | Pantone 변경 추적 패턴 |
| 10 | COMMENTS 한국어 혼용 | 미언급 | NLP 한국어 토큰 사전 보강 |

### 14) ERP 설계 보완 (대규모 — D04 §6 development 도메인)

```sql
-- color_trials 풀 재설계
ALTER TABLE color_trials
  ADD COLUMN status              VARCHAR(20),    -- DROP_HOLD/PENDING_TRIAL/SENT_OUT/APPROVED
  ADD COLUMN division            VARCHAR(20),    -- OUTLET/MAINLINE/AW/CDLOD
  ADD COLUMN requester_id        UUID REFERENCES users(id),
  ADD COLUMN swatch_image_url    TEXT,            -- PRINT 컬러 이미지
  ADD COLUMN proto_factory_code  VARCHAR(10),     -- C1/YS/CNS (프로토)
  ADD COLUMN mkt_factory_code    VARCHAR(10),     -- C1/YS/CNS (MKT 상품화)
  ADD COLUMN projection_id       UUID,             -- FA'26 Projection 연결
  ADD COLUMN previous_pantone    VARCHAR(20),
  ADD COLUMN change_log          JSONB;

-- 트라이얼 이벤트 (ETD/COMMENTS 정형화)
CREATE TABLE color_trial_events (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trial_id      UUID REFERENCES color_trials(id),
  event_date    DATE,
  event_type    VARCHAR(30),  -- SENT_TO_NY/SENT_TO_DGD/COMMENT/DROP/CANCEL/CARRY_OVER/APVD
  trial_no      INT,
  options       VARCHAR(50),   -- A/B/A&B
  destination   VARCHAR(50),
  notes_en      TEXT,
  notes_ko      TEXT,
  created_by    UUID,
  created_at    TIMESTAMPTZ DEFAULT now()
);

-- 코멘트 스레드
CREATE TABLE color_trial_comments (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trial_id      UUID REFERENCES color_trials(id),
  parent_id     UUID REFERENCES color_trial_comments(id),
  author_id     UUID REFERENCES users(id),
  body          TEXT,
  reactions     JSONB DEFAULT '{}',
  resolved      BOOLEAN DEFAULT FALSE,
  created_at    TIMESTAMPTZ DEFAULT now()
);
```

### 15) 화면 구현 시사점 (D09 Screen 11 컬러 트라이얼 — 대폭 보완)

- **상태 칩 (4-color)**: DROP/PENDING/SENT/APPROVED 색상 칩 + 행 배경
- **컬러 스와치 미리보기**: PRINT 컬럼 셀에 실제 이미지 (Storage에서 thumb)
- **사업부 KPI 위젯**: 시즌별 OUTLET/MAINLINE/AW/CDLOD 개발 건수 카운트
- **타임라인 뷰**: events 테이블 기반 트라이얼 이력 시각화
- **코멘트 사이드패널**: trial 상세 우측에 코멘트 스레드 (Slack/Notion 스타일)
- **요청자 자동 매핑**: 로그인 사용자 → 부서 자동 표기
- **Pantone 변경 추적**: previous_pantone 표시 + 변경 이력 모달

