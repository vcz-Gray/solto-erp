# IMPL07 — 개발팀(MK + Coach) 공통 우선순위 도출

## 검토 범위

1차 + 인터뷰 + 개발팀 문서를 직접 Read하여 도출:
- INT-005 AI 도입 필요업무 (MK 개발팀 6 / Coach 개발팀 7)
- MKD-001~019 (MK 개발팀 19개 파일)
- COD-001~017 (Coach 개발팀 17개 파일)
- VNV-000~010 (VN Dev팀)
- VNP-001~021 (VN PDT팀)
- S06 개발/품질 종합
- D09 Screen 11~13 (트라이얼/테스트/NC)

---

## 1. 개발팀 = 누구가 무엇을 하는가

### 1.1 한국 MK 개발팀
- 담당: James(매니저) + Kelly + 기타
- 핵심 산출물: **MK STD list** + **MK Development Chart** + **FDS**
- 코멘트 소통: MK NY (Tiffany/Amanda/Sophia/Chart — 영어 이메일)

### 1.2 VN Dev팀 (Coach 개발)
- 담당: SAM(시즌별 개발/필름) / JASMINE(컬러 스탠다드 4파일) / BELLA(샘플/배송)
- 핵심 산출물: **COACH SOLID COLOR APPROVAL INTERNAL** (FULIN↔SOLTO 748행) + **COACH FALL FY27 SEASONAL DEV CHART** + **MK SOLID COLOR APPROVAL**

### 1.3 VN PDT팀 (Coach 품질·STD 배포)
- 담당: HENRY(테스트 + 컬러 승인 + STD 카드) / Selena(검사 일일) / Jamie(MK 전담) / Luffy(STD 보관)
- 핵심 산출물: **STD Card 실물 배포** (VNP-012, done/hold) + **COLOR APPROVAL RECORD** (VNP-013, Trial→1st BULK→RESUBMIT)

---

## 2. 개발팀 데이터 자산 — 모든 자동화의 기반

### 2.1 STD (Standard) 마스터 — 3개 시스템에 분산

| 시스템 | 파일 | 담당 | 규모 | 비고 |
|--------|------|------|------|------|
| **MK STD list** (KR) | MKD-006 | James | 약 7,000행, 15시트 | 10컬럼 (DATE/SEASON/ITEM NAME/COLOR/Submit/Approval/Trial #/Code/Swatch/MILL). 2017~ 누적 |
| **Coach STD Card 배포** (VN) | VNP-012 | HENRY | 13컬럼 (BRAND/SP/CM/COLOR/TYPE OF STANDARD/STD CARD done/hold/INVOICE/AWB/DATE SENT/Attn) | 실물 카드를 SP에 발송. done/hold 추적 |
| **Coach Solid Color Approval Internal** (VN) | VNV-002 | JASMINE | 748행 × 16컬럼 | FULIN↔SOLTO 내부 승인. **1st/2nd/3rd L/DIP + Jay 승인** |
| **MK Color Standard Input** (VN) | VNV-010 | JASMINE | (Youngil 8년치) | VN 측 MK 컬러 STD 입력 |
| **Coach & KS Color Approval Record** (VN) | VNP-013 | HENRY | Trial→1st BULK→RESUBMIT 파이프라인 | 컬러 승인 전체 흐름 |

**문제: 같은 컬러를 3~5곳에 따로 관리** — 한국 MK STD list / VN Coach Internal / VN STD Card 배포 / Coach Color Approval Record / VN MK Color Standard Input. 어디가 진실인지 불명확.

### 2.2 개발차트 — 시즌별 트라이얼 이력

| 시스템 | 파일 | 규모 |
|--------|------|------|
| **MK Development Chart** (KR) | MKD-008(SP27) / MKD-012(FA26) | FA26 = SIG 149행 + PRINT 2,834행 + FTW 60행 |
| **Coach FALL FY27 Seasonal Dev Chart** (VN) | VNV-008 | SAM 담당 |
| **HO20 MK Development Chart** | MKD-018 (도안 검색비교용) | 과거 시즌 |

### 2.3 FDS (Fabric Detail Sheet) — 소재 상세 사양서

| 시스템 | 파일 |
|--------|------|
| **MK FDS** | MKD-015 (가격/스펙) |
| **MIF (Material Information Form)** | COD-004 (Coach FDS 등가) |

---

## 3. 개발팀 요구 13개 항목 (INT-005)

### 3.1 MK 개발팀 (6개)

| # | 기능 | 1차 원천 |
|---|------|---------|
| 1 | **PO 분석 자동화** — PO → MKT SAMPLE CHART 자동 + 기존/신규 컬러 자동 구분 | MKD-002 |
| 2 | **MK Comment 자동 정리** — Approved/Rejected 분류 + 영문→한국어 요약 + STD 자동 업데이트 | MKD-007 |
| 3 | **라벨 자동 생성** — 개발차트 MKT 표시 아이템 → 라벨 6장 자동 (오타 검출) | MKD-010 |
| 4 | **개발/컨펌/TEST 통합 조회** — 아이템·컬러 입력 → 개발이력+STD+TEST+FDS 통합 | MKD-014 |
| 5 | 도안 검색/비교 (이미지 유사도) | MKD-017~019 |
| 6 | 구글 드라이브 AI 검색 | (Phase 4) |

### 3.2 Coach 개발팀 (7개, COD-001)

| # | 기능 | 1차 원천 |
|---|------|---------|
| 1 | **라벨 + submission form 세트 자동 생성** (Coach/KS) — 원단정보 입력 → 엑셀 저장 | COD-002, COD-003 |
| 2 | **Sample PO → 오더정리 파일 자동** | COD-006 |
| 3 | **샘플 사용량 m수 체크** — 용도별 m수 별도 파일 추출 | COD-007 |
| 4 | **샘플 납기 캘린더 알람** — 프린트차트 납기 → Google Calendar + D-2/3 알람 | COD-004 |
| 5 | **PSD 분판 정보 추출** — 도수·분판 → 엑셀 (WBS 24번과 연결) | — |
| 6 | **아이템·컬러·수량 → 인보이스 자동 생성** | COD-008 |
| 7 | **VN 샘플 발송 후 SP별 인보이스 자동** | COD-008 |

---

## 4. 양 팀 공통 우선순위 도출

### 4.1 두 팀 모두 요구하는 것

| 공통 요구 | MK | Coach | 우선순위 |
|---------|-----|-------|---------|
| **라벨 자동 생성** | MK #3 (개발차트→라벨 6장) | Coach #1 (라벨+submission form) | ★★★ |
| **샘플 인보이스 자동 생성** | (MK 오더팀 #1과 연결) | Coach #6, #7 | ★★★ |
| **STD 통합 관리** | MK #4 통합 조회의 핵심 | Coach #1 라벨 정보 원천 | ★★★ |
| **컬러 트라이얼 이력** | MK #2 Comment | Coach STD Card / Color Approval | ★★ |
| **샘플 관리** | (MKD-005 MKT Sample Order List) | Coach #2 Sample PO + #3 m수 | ★★ |

### 4.2 개발팀 작업의 기반 데이터 흐름

```
   [트라이얼 1st/2nd/3rd]        [라벨 출력]
        ↓ APPROVED                  ↑
   ┌─────────────────────┐          │
   │     STD 마스터       │ ─────────┘
   │  (STD list +         │
   │   Color Approval +   │ ─────────┐
   │   STD Card 배포)     │          ↓
   └─────────────────────┘    [개발/컨펌/TEST 통합 조회]
        ↓ 시즌별                      ↑
   [개발차트]                   [위클리 STD 자동 매칭]
        ↓
   [라벨 출력]
```

**결론: STD 마스터가 모든 개발팀 작업의 단일 진실(single source of truth)**.

---

## 5. 가장 먼저 해야 할 일 — STD 마스터 통합

### 5.1 현재 구현 상태

✅ 완료:
- `color_standards` 테이블 (D04c + D04e §5.1) — 10컬럼 MK STD list 구조
- `/development/std-list` 화면 (10컬럼 그리드 + 행 색상 + Carry-Over 감지)
- `color_trials` 테이블 (4단계 상태 + 4사업부 + PROTO/MKT)
- `color_trial_events` (이력 타임라인)
- `color_trial_comments` (스레드)

🟡 부분:
- 위클리 STD 자동 매칭 (D08e §4) — lookupStdStatus 액션은 있음

❌ 미구현 — **여기가 작업 시작점**:

| 구분 | 미구현 항목 | 1차 원천 |
|------|----------|---------|
| **VN Coach STD 흡수** | FULIN↔SOLTO Internal Approval (748행, 1st/2nd/3rd L/DIP + Jay 승인) → color_standards에 어떻게 흡수할지 모델링 안 됨 | VNV-002 |
| **STD Card 배포 추적** | done/hold 상태, SP별 발송 이력, AWB 번호, Attn 담당자 — 별도 테이블 필요 | VNP-012 |
| **Coach Trial→Bulk Submission 파이프라인** | RESUBMIT 컬럼 + Bulk Adoption + Cross app (T-79788 ↔ T-82664) — color_trials에 cross_approval 없음 | VNP-013, COD-003 |
| **VN MK Color Standard Input** | Youngil 8년치 데이터 — color_standards로 통합? | VNV-010 |
| **MIF (Coach FDS 등가)** | fabric_detail_sheets 테이블 활용? Coach 전용 컬럼 필요? | COD-004 |
| **Carry-Over UI 트리거** | checkCarryOver 액션은 있으나 STD 등록 폼에서 자동 안내 없음 | MKD-006 |
| **"too old" 4년 알림 배치** | anomaly_rules에 등록만, 실행 안 됨 | INT-006 #50 |

### 5.2 STD 마스터 통합 — 구현 범위 제안

**Phase A — DB 모델 보강** (1~2일):
1. `color_standards` 컬럼 추가:
   - `cross_approval_cm_codes` JSONB — Cross app T-코드 (예: T-79788-88 ↔ T-82664)
   - `bulk_adoption_status` ENUM('PENDING','APPROVED','RESUBMIT_REQUIRED')
   - `mif_id` REFERENCES fabric_detail_sheets — Coach MIF 연결
2. `std_card_distributions` 신규 테이블 — STD Card 배포 추적 (BRAND/SP/CM/COLOR/TYPE OF STANDARD/STD CARD done|hold/INVOICE/AWB/DATE SENT/Attn)
3. `color_trial_lab_dips` 신규 또는 `color_trial_events.event_type` 확장 — 1st/2nd/3rd L/DIP 구분 + Jay 승인 컬럼

**Phase B — 데이터 이관** (2~3일):
1. MKD-006 약 7,000행 → color_standards INSERT (xlsx 파서)
2. VNV-002 748행 → color_standards (Coach Internal Approval, dev_stage='LAB_DIP')
3. VNV-010 Youngil 8년치 → color_standards (legacy 마킹)
4. VNP-012 STD Card 배포 이력 → std_card_distributions
5. VNP-013 Color Approval Record → color_trials/events

**Phase C — 화면 보강** (1주):
1. `/development/std-list` Carry-Over UI 트리거 (같은 item×color × 다른 season 입력 시 모달)
2. `/development/std-list` 4년 too-old 자동 강조 + 매월 1회 배치 알림
3. `/development/std-cards` 신규 화면 — STD Card 배포 추적 (HENRY 업무)
4. `/development/trials` 4단계(Proto/LO/DP2/MW) UI 분기 — Coach 트라이얼 시
5. **개발/컨펌/TEST 통합 조회** (`/development/items/[id]`) — 아이템 입력 → 개발이력+STD+TEST+FDS 한 화면 (MK #4 + Coach 요구 흡수)

**Phase D — STD 기반 자동화 확장** (1~2주):
1. **위클리 STD 자동 매칭 강화** — 컬러 변경 시 자동 매칭 + Pantone 변경 추적 (D04e previous_pantone)
2. **MK Comment AI 가져오기** (MK #2) — 이메일 → LLM → Approved/Rejected 분류 + 한국어 요약 → STD 자동 INSERT
3. **PI 발행 시 PENDING/STD 차트 연동** (MK 오더팀 #2 + MK개발 #4)
4. **라벨 자동 생성** (MK #3 + Coach #1) — STD 마스터 데이터로 6장 세트

---

## 6. 도출된 작업 순서 (개발팀 공통 우선순위)

| 우선 | 항목 | 근거 | 추정 |
|------|------|------|------|
| **1** | STD 마스터 DB 모델 보강 + 5개 시스템 통합 | 모든 개발팀 자동화의 기반, 두 팀 모두 요구 | 1주 |
| **2** | 데이터 이관 (MKD-006 7,000 + VNV-002 748 + VNV-010 + VNP-012 + VNP-013) | 통합 완료 시 STD 단일 진실 확보 | 1주 |
| **3** | **개발/컨펌/TEST 통합 조회 화면** (MK #4 + Coach 필수) | 두 팀 모두 가장 시간 절약되는 기능 | 1주 |
| **4** | STD Card 배포 추적 화면 (HENRY) + Carry-Over UI + too-old 배치 | VN PDT팀 일상 업무 | 3~4일 |
| **5** | Coach 4단계 워크플로우(Proto/LO/DP2/MW) UI 분기 | Coach 트라이얼 정합성 | 2일 |
| **6** | **MK Comment AI 가져오기** (MK #2) | 영문 이메일 → 한국어 요약 + STD 자동 입력. MK개발 핵심 요청 | 1주 |
| **7** | **라벨 자동 생성** (MK #3 + Coach #1) | 두 팀 공통 요구. 양식 PDF 풀스캔 후 진행 | 1주 |
| **8** | Coach 샘플 PO/m수 관리 + 인보이스 자동 (Coach #2/3/6/7) | Coach 단독 4항목 묶어서 | 1주 |
| **9** | Coach 샘플 납기 캘린더 알람 (Coach #4) | Google Calendar API | 2~3일 |
| 10 | PO 분석 자동화 (MK #1) | 위클리 자동 매핑 — 3단계 PO AI 파싱 (Phase 3) | 별도 |
| 11 | 도안 검색/비교 (MK #5) | Phase 4 | 별도 |
| 12 | PSD 분판 정보 (Coach #5) | Phase 4 | 별도 |

총 추정: **약 6~8주** (1~9번까지)

---

## 7. 결론

**가장 먼저 할 일 = STD 마스터 통합**.

근거:
- 한국 MK STD list / VN Coach Internal Approval / STD Card 배포 / Color Approval Record / VN MK Standard 5개가 **현재 따로 관리됨** — 어떤 컬러가 승인됐는지 알려면 5곳을 다 봐야 함
- 라벨 / 인보이스 / PI / 통합 조회 / 위클리 STD 매칭 — **모두 STD 마스터에서 데이터를 가져옴**
- 두 팀 요구가 STD 마스터 없이는 충족 불가

**현재 상태**: D04e에서 color_standards 10컬럼 구조는 정의됨. /development/std-list 화면 ✅. 그러나 **데이터 이관 전 + VN 시스템 통합 전 + 4단계 워크플로우 미흡 + STD Card 배포 추적 미구현**.

→ Phase A(DB 보강) + Phase B(데이터 이관) + Phase C(화면 보강) = **3주 분량을 먼저 끝내야 라벨/인보이스/MK Comment AI/PI 연동 등 다음 작업이 정합성 있게 진행됨**.

---

## 8. 권장 다음 단계

1. **이 보고서로 사용자 합의** — 우선순위 확정
2. **Phase A DB 모델** — color_standards 컬럼 추가 / std_card_distributions 신규 마이그레이션 (00026~00027)
3. **Phase B 데이터 이관** — xlsx 파서 + INSERT 스크립트 (현업 실데이터 필요)
4. 이후 화면 + 자동화 순차 진행
