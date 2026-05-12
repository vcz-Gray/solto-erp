# MKO-004: MK 오더팀 - 유성 오더리스트.xlsx

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/mk 오더/MK 오더팀 - 유성 오더리스트.xlsx |
| 공장 | 유성 (Yusung) — 한국 제조 공장 |
| 형식 | XLSX |
| 시트 수 | 61개 |
| 역할 | 유성 공장 전담 오더 관리 (델타 방식) |
| 특징 | **델타 업데이트** — 각 시트에 변경분/추가분만 기록 |

---

## 시트 목록

### 현재/최근 시즌
| 시트명 | 행 수 | 비고 |
|--------|-------|------|
| FALL'26 | 33 | 활성 시트 — 03/04 기준 추가&변경 건 |
| TRANS'26 | 3 | 헤더만 |
| SPRING'26 | 3 | 헤더만 |
| RESORT'26 | 4 | 헤더 + 1행 |
| FA'26 PENDING | 8 | F26 대기 |

### 과거 시즌 (F19~F25)
- FALL'25, TRANS'25, SPRING'25, RESORT'25, FALL'24~FALL'19 등 포함
- 대부분 3행 (헤더만) = 변경건 없음을 의미

### PROJECTION 시트 (별도 구조)
| 시트명 | 행 수 | 비고 |
|--------|-------|------|
| HOL'21 PROJECTION | 32 | Holiday 2021 프로젝션 |
| FALL'21 PROJECTION | 40 | Fall 2021 프로젝션 |
| T'21 PROJECTION | 86 | Trans 2021 프로젝션 |
| SPR'20 Projection | 70 | Spring 2020 프로젝션 |
| TRANS'20 Projection | 37 | |
| H'19 Projection | 45 | |

### 라벨/샘플 특수 시트
| 시트명 | 행 수 | 내용 |
|--------|-------|------|
| 마켓샘플리스트 | 44 | 마켓 샘플 목록 |
| 마켓라벨 | 13 | 마켓 라벨 |
| 마켓JS시몬느리스트 | 34 | JS/SIMONE 마켓 샘플 발송 목록 |
| 샘플발송요청 | 1 | 155컬럼 (다수 SP 정보) |
| CS-JS 라벨 | 47 | JS CORPORATION CS 라벨 |
| CS-SIMONE 라벨(CAM) | 41 | SIMONE 캄보디아 CS 라벨 |
| CS-SIMONE 라벨(INN) | 17 | SIMONE 인도네시아 CS 라벨 |
| CS-SIMONE 라벨(LA) | 11 | SIMONE 롱안(Long An) CS 라벨 |
| CS-SIMONE 라벨(TG1) | 113 | SIMONE 탄구엔1 CS 라벨 |
| CS-SIMONE 라벨(TG2) | 113 | SIMONE 탄구엔2 CS 라벨 |

---

## 컬럼 구조 (오더 시트 기준: FALL'26)

| # | 컬럼명 | 예시값 | 내용 |
|---|--------|--------|------|
| 0 | (빈칸) | | |
| 1 | FACTORY NAME | SIMONE CAMBODIA | SP명 |
| 2 | FACTORY ISSUED PO# | PMO 202606 (M) | SP 발행 PO번호 |
| 3 | MK ARTICLE NAME | MK SIG SEMI LUX SM | 아이템명 |
| 4 | MATERIAL COLOR | BROWN | 컬러명 |
| 5 | MATERIAL ORDER QUANTITY | 292 | 오더 수량(m) |
| 6 | 확인해준 날짜 | 2026-04-01 | 공장 확인일 |
| 7 | SHIP TO DESTINATION | CAMBODIA | 목적지 |
| 8 | SHIP TO METHOD | SEA | 운송 방식 |
| 9 | COMMENTS | "앞:씨원생산/뒤:유성생산" | 변동이력 메모 |
| 10 | DIVISION | MAINLINE | 사업부 |
| 11 | (변경 타입) | ADD ORDER / Cancel | 추가/취소 구분 |

---

## 델타 업데이트 방식 확인

```
FALL'26 시트 Row3: "03/04 기준 추가 & 변경 건 ※ 추가 :"
→ 날짜 기준으로 그 시점의 추가/변경사항만 기록
→ 취소: "03/04 : Cancel 4m" (취소 사유 + 수량)
→ 추가: "ADD ORDER" (col 11)
```

씨원 오더리스트(전체 스냅샷)와 달리, 유성은 **변경분만 누적** → 전체 현황 파악 위해 합산 필요

---

## SP별 PO번호 형식 (실제 확인)

| SP | PO# 형식 | 예시 |
|----|---------|------|
| DLUXE CAMBODIA | `1000######MKTE B/P` | 1000106125MKTE B |
| JS CORPORATION | `YYMMDD-###` | 1260303-099 |
| SIMONE CAMBODIA | `PMO YYYYMM (M)` | PMO 202606 (M) |
| SIMONE INN | `BMO YYYYMM (M)` | BMO 202605 (M) |
| SIMONE V.LA | `VMO YYYYMM (M)` | VMO 202605 (M) |
| SUPERL(HK) | `EP-YYYYMM/NNNNN` | EP-202602/00210 |

---

## CS 라벨 구조

```
TO    : SIMONE V.TG1
ATTN  : 김동현 부장님
FROM  : SOLTO Industries CO., LTD
ITEM NAME : MK SIG SEMI LUX SM
PO#   : 4000362020
COLOR&QTY : LUGGAGE/BAROLO - 1M
```

### SIMONE CS 라벨 분류
- **CAM**: SIMONE 캄보디아
- **INN**: SIMONE 인도네시아
- **LA**: SIMONE 베트남 롱안
- **TG1**: SIMONE 베트남 탄구엔1 (113건)
- **TG2**: SIMONE 베트남 탄구엔2 (113건)

---

## 마켓JS시몬느리스트 구조

```
헤더: 업체 | PO# | 아이템 | 칼라 | 수량
JS - DG : JS-OT24-SC041 | MK DOTTED EMPIRE LOGO SM SAFFIANO | BROWN MULTI | 7
```

→ 마켓 샘플 발송 시 JS와 SIMONE 분류 목록
→ JS는 DG(동관), JSJ 등 하위 목적지 구분

---

## 발견된 특이사항

### 1. 델타 방식 확인 — "03/04 기준 추가 & 변경 건"
- 각 시트 Row3에 날짜 기준 명시
- 이 파일 자체가 날짜별 변경 사항 누적본
- 전체 오더 현황 = 위클리 파일에서 파악해야 함

### 2. SIMONE PO# prefix로 목적지 유추
| prefix | 추정 의미 |
|--------|---------|
| PMO | SIMONE CAMBODIA (P=Phnom Penh?) |
| BMO | SIMONE INN (B=Bali/Indonesia?) |
| VMO | SIMONE V.LA (V=Vietnam) |

### 3. 씨원-유성 분업 언급
COMMENTS: `"앞 : 씨원생산 / 뒤 : 유성생산"`
→ 하나의 PO 라인이 씨원과 유성 공장으로 분리 생산됨
→ ERP에서 하나의 아이템을 복수 공장에 분배하는 기능 필요

### 4. SIMONE CS 라벨 TG1=TG2 동일 수량(113건)
→ 탄구엔1,2 동시에 동일 컬러스탠다드 샘플 발송

### 5. 샘플발송요청 시트 (155컬럼)
- 1행이지만 155컬럼 → SP 수 기준 컬럼 구조
- 엔지니어링 관점에서 SP 목록 전체 파악 가능

### 6. 오래된 히스토리 (2018~)
- MK Holiday'18 CS SAMPLE
- MK Trans'19, MK Spring'19 등
- 2018-2019 PREBUY ORDER/CHASE ORDER 형식 (현재와 다른 오더 형식)

---

## ERP 설계 시사점

1. **델타 방식 → ERP**: 오더 변경 이력 (`order_changes` 테이블) — 원본 + 변경분 추적
2. **공장 분배**: 하나의 PO 라인 → 복수 공장 할당 (`production_factory_assignments`)
3. **CS 라벨 자동생성**: SP별로 분류된 라벨 — SIMONE(CAM/INN/LA/TG1/TG2) 각각 자동 생성
4. **SIMONE PO# prefix 파싱**: PMO/BMO/VMO → 목적지 자동 유추
5. **DLUXE PO# 형식**: `1000######MKTE B/P` → B=Blank(공란), P=Plain(단색)?
6. **마켓 샘플 관리**: `market_samples` 테이블 — SP별 발송 이력 관리

---

## 타 파일과의 연결고리
- `MKO__weekly.md` (MKO-001): T26 W 시트 → 이 파일의 원천
- `MKO__factory-cwon.md` (MKO-003): 씨원 오더리스트 — 전체 스냅샷 vs 델타 비교
- `INT__erp-survey-basic.md`: "씨원=전체 스냅샷, 유성=델타" 업데이트 방식 언급
- `MKO__sample-label.md` (MKO-010): 샘플 라벨 구조 비교
