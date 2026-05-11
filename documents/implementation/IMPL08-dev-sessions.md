# IMPL08 — 개발팀 구현 세션 분할 (Phase A~D)

## 기본 원칙

- **샘플 데이터로 시작**: 본격 이관(7,000행 등) 미루고 5~10건씩 INSERT
- **퍼블리싱된 화면에서 기능 위주**: 새 라우트는 신중히, 기존 페이지에 보강
- **한 세션 = 컨텍스트 한 번에 끝낼 분량** (DB + 액션 + 화면 + 컴포넌트 1세트)
- **1차 참조 체인 명시**: CLAUDE.md §3.2 준수, 구현 전 Read 필수
- **순차 작업**: 세션 의존성 있는 것은 반드시 순서대로

---

## 세션 의존 관계

```
S1 (DB) ─┬─→ S2 (STD list 보강)
         ├─→ S3 (STD Card 화면)
         └─→ S4 (통합 조회) ─→ S5 (트라이얼 4단계)
                              └─→ S6 (MK Comment AI)
                                  S7 (라벨)
                                  S8 (샘플 PO)
                                  S9 (캘린더)
```

S1은 모든 후속의 전제. S2~5는 STD/트라이얼 직접 관련. S6~9는 STD 갖춰진 후 개별.

---

## Session 1 — STD 마스터 DB 모델 보강 + 샘플 데이터

### 목표
color_standards 컬럼 보강 + std_card_distributions 신규 + 샘플 데이터 INSERT.
이후 모든 세션의 데이터 기반.

### 1차 참조 (구현 전 Read)
- `MKD__std-list.md` (MKD-006) — 10컬럼 + ITEM NAME 30+ 변형
- `VNV__solid-color-approval.md` (VNV-002) — Coach Internal 748행 + L/DIP + Jay 승인
- `VNP__std-card-dist.md` (VNP-012) — STD Card 배포 13컬럼
- `VNP__color-approval.md` (VNP-013) — Trial → 1st BULK → RESUBMIT
- `COD__label-coach-p25888.md` (COD-003) — Cross app (T-79788 ↔ T-82664)

### 작업 항목
1. **마이그레이션 00026** `d04f_std_master_extend.sql`:
   - `color_standards` 추가 컬럼:
     - `cross_approval_cm_codes` JSONB
     - `bulk_adoption_status` VARCHAR(20) — 'PENDING' / 'APPROVED' / 'RESUBMIT_REQUIRED'
     - `mif_id` REFERENCES fabric_detail_sheets (Coach 전용)
     - `lab_dip_round` INT — 1/2/3 L/DIP 차수 (Coach 전용)
     - `internal_approver` VARCHAR(50) — Jay 등 FULIN 담당자
     - `internal_approval_date` DATE
     - `source_system` VARCHAR(30) — 'MK_KR' / 'VN_COACH_INTERNAL' / 'VN_MK' / 'STD_CARD' / 'COLOR_APPROVAL_RECORD'
   - 인덱스 추가 (source_system, internal_approver)
2. **마이그레이션 00027** `d04f_std_card_distributions.sql`:
   - 신규 테이블 `std_card_distributions` (13컬럼)
     - brand / sp_id / cm_code / description / color / type_of_standard / remark / extra_20_pct / std_card_status('done'/'hold') / invoice_no / awb_no / date_sent / attn_name
3. **types.ts 갱신** (Management API typegen)
4. **샘플 데이터 INSERT** (Management API):
   - color_standards: MK STD list 10건 (Holiday'17 / FALL'18 / TR'19 / SP'27 등 다양한 시즌) + Coach Internal 5건 (T-79788-88 외) + VN MK 3건
   - std_card_distributions: 5건 (done/hold 섞어서)
5. **검증**: 쿼리 테스트 (source_system 별 COUNT, Carry-Over 후보 조회)

### 산출물
- `supabase/migrations/00026_*.sql`, `00027_*.sql`
- `packages/supabase/src/types.ts` 갱신
- 샘플 데이터 18건 INSERT 확인
- 빌드 통과

### 추정
3~4시간 (마이그레이션 작성 + 적용 + 샘플 + 검증)

---

## Session 2 — STD list 화면 보강 (Carry-Over + too-old + Coach 흡수)

### 목표
`/development/std-list` 화면에 신규 기능 추가. VN Coach Internal Approval도 같이 표시.

### 1차 참조
- `MKD__std-list.md` (MKD-006) — Carry-Over, 4년 too-old
- `VNV__solid-color-approval.md` (VNV-002) — Coach Internal L/DIP
- `INT__ai-needs.md` MK #4 — 통합 조회의 기반

### 작업 항목
1. **Server Action 보강** (`actions/dev-quality.ts`):
   - `checkCarryOver` UI 트리거 연결 (이미 액션은 있음)
   - `getStdListWithSource` — source_system 필터 추가
   - `getOldStdAlerts` — approval_date < now - 4년 + status='APPROVED'
2. **화면 보강** (`/development/std-list/page.tsx`):
   - source_system 컬럼 추가 (KR / VN-Coach / VN-MK / STD-Card 배지)
   - too-old 행 자동 강조 (회색 배경 + ⚠️ 4년 초과)
   - Coach Internal 항목: lab_dip_round / internal_approver / bulk_adoption_status 컬럼 추가 표시
   - 필터: source_system / too-old만 / Carry-Over 후보만
3. **컴포넌트 신규**:
   - `<CarryOverModal />` — STD 등록 폼에서 item×color 입력 시 자동 trigger
   - `<TooOldBadge />` — D-30/D-7/D-Day 색상 분기
4. **STD 등록 폼**:
   - `<StdEditModal />` 보강 — Carry-Over 후보 자동 안내 ("이 컬러는 Holiday'17 시점에 승인된 적 있음. Carry-Over로 등록하시겠습니까?")

### 산출물
- `apps/web/src/app/(dashboard)/development/std-list/page.tsx` 보강
- `apps/web/src/components/std/carry-over-modal.tsx` 신규
- 액션 3개 추가

### 추정
4~5시간

---

## Session 3 — STD Card 배포 추적 화면 신규

### 목표
VN PDT팀(HENRY) 업무 — SP별 STD Card 실물 배포 추적.

### 1차 참조
- `VNP__std-card-dist.md` (VNP-012) — 13컬럼 (BRAND/SP/CM/COLOR/TYPE OF STANDARD/REMARK/#20/STD CARD/INVOICE/AWB/DATE SENT/Attn)

### 작업 항목
1. **Server Action 신규** (`actions/std-cards.ts`):
   - `getStdCards` (필터: brand/sp_id/status/date_range)
   - `createStdCardDistribution`
   - `updateStdCardStatus` (done ↔ hold)
   - `getStdCardKpi` (done/hold 카운트)
2. **신규 라우트** `/development/std-cards`:
   - 13컬럼 그리드 (TanStack Table)
   - KPI 카드 (done / hold / 이번 달 발송 / 대기)
   - 행 색상: done=green, hold=red
   - 필터 + 검색
   - 우클릭: "Done 처리" / "Hold 처리" / "AWB 갱신"
3. **컴포넌트**:
   - `<StdCardEditModal />` — 신규 발송 등록 폼

### 산출물
- 신규 라우트 + 액션 4개 + 컴포넌트

### 추정
4~5시간

---

## Session 4 — 개발/컨펌/TEST 통합 조회 (MK #4 핵심)

### 목표
**아이템 입력 → 개발이력 + STD + TEST + FDS 한 화면**.
MK 개발팀 #4 요구 + Coach 개발팀 공통 요구.

### 1차 참조
- `MKD__dev-history-req.md` (MKD-014) — 요구사항
- `MKD__std-list.md` (MKD-006) — STD 이력
- `MKD__dev-chart-fa26.md` (MKD-012) — 개발차트
- `MKD__test-form-new.md` (MKD-015) — FDS

### 작업 항목
1. **Server Action 신규** (`actions/dev-quality.ts`):
   - `getItemDossier({ item_id })`:
     - color_standards (모든 컬러 × 시즌)
     - color_trials (시즌별 트라이얼 이력)
     - test_results (SGS/FULIN/KR 결과)
     - fabric_detail_sheets (FDS — 가격/스펙)
     - 관련 sales_orders 최근 N건
2. **신규 라우트** `/development/items/[item_id]/dossier`:
   - 상단: 아이템 기본 정보 + base/size/backing/sub_line
   - 좌측 컬러 리스트 (color_standards 그룹핑) → 선택 시 우측 갱신
   - 우측: 탭 (STD 이력 / 트라이얼 / 테스트 / FDS / 최근 오더)
   - 위클리에서 행 우클릭 → "이 아이템 통합 조회" 연결
3. **컴포넌트**:
   - `<ItemDossierTabs />` — 5개 탭
   - `<ColorSummaryList />` — 좌측 컬러 그룹

### 산출물
- 신규 라우트 + 액션 1개(다중 join) + 컴포넌트 2개

### 추정
5~6시간

---

## Session 5 — Coach 트라이얼 4단계 워크플로우 UI

### 목표
Coach 트라이얼에 Proto/LO/DP2/MW 4단계 진행 표시 + L/DIP 차수 + Jay 승인.

### 1차 참조
- `VNV__solid-color-approval.md` (VNV-002) — 1st/2nd/3rd L/DIP
- `VNP__color-approval.md` (VNP-013) — Trial → 1st BULK → RESUBMIT
- `COD__dev-print-chart.md` (COD-004) — Coach 4단계 (Proto/LO/DP2/MW)
- `COD__label-coach-p25888.md` (COD-003) — Cross app

### 작업 항목
1. **Server Action 보강** (`actions/dev-quality.ts`):
   - `getCoachTrialPipeline({ trial_id })` — 4단계 진행 + L/DIP events
   - `advanceCoachTrialStage` — Proto → LO → DP2 → MW
2. **화면 보강** (`/development/trials/page.tsx` + 사이드 패널):
   - Coach 브랜드 행 클릭 시 사이드 패널 상단에 **Stepper UI** (4단계)
   - L/DIP 1st/2nd/3rd 표시 + Jay 승인 상태
   - Cross app T-코드 표시 (T-79788-88 ↔ T-82664)
   - "다음 단계로" 버튼 (단계 진행)
3. **컴포넌트**:
   - `<CoachStageStepper />` — 4단계 진행 시각화
   - `<LabDipEventList />` — L/DIP 이벤트

### 산출물
- 트라이얼 화면 보강 + 컴포넌트 2개

### 추정
4~5시간

---

## Session 6 — MK Comment AI 가져오기

### 목표
이메일 텍스트 → LLM 분석 (Approved/Rejected + 한국어 요약) → 트라이얼 자동 반영.
MK 개발팀 #2 핵심 요청.

### 1차 참조
- `MKD__comment-req.md` (MKD-007) — AI 분류 + 번역
- `MKD__color-comment-example.md` (MKD-009) — 코멘트 예시
- D09 Screen 11.5 — MK Comment AI 가져오기 플로우

### 작업 항목
1. **Server Action 신규** (`actions/dev-quality.ts`):
   - `parseMkCommentEmail({ raw_text })`:
     - Anthropic API 호출 (system prompt: Approved/Rejected 분류 + Base/Tonal Dots/Optic White 결과 + 한국어 요약)
     - 자동 매칭 (item × color × season × 차수)
     - 결과 반환 (확인 전)
   - `applyMkCommentResult({ trial_id, parsed_data })`:
     - color_trials.status_color 갱신
     - color_trials.ai_summary_kr 채움
     - color_trial_events INSERT (event_type='COMMENT' + notes_en + notes_ko)
2. **컴포넌트 신규**:
   - `<MkCommentAiModal />` — 이메일 텍스트 입력 + AI 분석 → 결과 미리보기 → 확인 후 반영
3. **트라이얼 사이드 패널**: "📧 이메일에서 가져오기 (AI)" 버튼 추가

### 산출물
- 액션 2개 + 모달 컴포넌트 + Anthropic API 통합

### 추정
5~6시간 (LLM 프롬프트 튜닝 포함)

---

## Session 7 — 라벨 자동 생성 (MK + Coach 공통)

### 사전 준비 필요
**라벨 양식 1차 풀스캔이 충분한지 검증 필요**:
- MKD-011 (MKT REF FA26) PDF 풀스캔 확인 — MK 라벨 6장 세트 양식
- COD-002 (KS 라벨) / COD-003 (Coach 라벨) — 이미 일부 분석됨

### 1차 참조
- `MKD__label-req.md` (MKD-010) — MK 라벨 6장 세트
- `MKD__mkt-ref-fa26.md` (MKD-011) — 실제 라벨 양식 파일
- `COD__label-coach-p25888.md` (COD-003) — Coach Development Approval 라벨
- `COD__label-ks-p24840.md` (COD-002) — KS 라벨

### 작업 항목
1. **PDF 템플릿 신규**:
   - `lib/pdf/mk-label-template.tsx` (6장 세트)
   - `lib/pdf/coach-label-template.tsx` (Coach Development Approval)
   - `lib/pdf/ks-label-template.tsx` (KS — 별도 양식)
   - `lib/pdf/submission-form-template.tsx` (Coach #1 submission form 세트)
2. **Server Action**:
   - `renderMkLabelPdf({ chart_row_id })` — 개발차트 행 → 6장 세트
   - `renderCoachLabelSet({ trial_id })` — Coach 라벨 + submission form
3. **화면 액션 연결**:
   - 개발차트(MKT 표시 아이템) 우클릭 → "라벨 생성"
   - 트라이얼 사이드 패널 → "라벨 + Submission Form 다운로드"
4. **데이터 검증**:
   - 차트 데이터와 라벨 입력값 불일치 자동 감지 (MK #3 요구)

### 산출물
- PDF 템플릿 3~4개 + 액션 2개 + 화면 연결

### 추정
5~7시간 (양식 정확도 확인 + 데이터 검증 로직)

---

## Session 8 — Coach 샘플 PO 정리 + 사용량 m수

### 목표
Coach #2 (Sample PO → 오더정리) + Coach #3 (샘플 용도별 m수 체크).

### 1차 참조
- `COD__sample-order.md` (COD-006) — 오더정리 파일 (726행)
- `COD__sample-stock.md` (COD-007) — 샘플 재고
- `MKD__sample-order-list.md` (MKD-005) — MKT Sample Order List

### 작업 항목
1. **DB 보강** (필요 시):
   - `sample_orders.usage_purpose` ENUM ('BULK_REF' / 'TRIAL' / 'TEST' / 'MARKET_REF' / 'CUTTINGS_CO')
2. **Server Action**:
   - `getSampleOrders` (필터 + 용도별 집계)
   - `getSampleUsageByPurpose` (m수 합계 + 차트 데이터)
   - `importSamplePoFromExcel` (xlsx 붙여넣기 → INSERT)
3. **신규 라우트** `/development/samples`:
   - 상단: 용도별 m수 KPI 카드 (BULK_REF / TRIAL / TEST / MARKET_REF / CUTTINGS_CO)
   - 그리드: 샘플 PO 라인 (날짜 / SP / 아이템 / 컬러 / 수량 / 용도 / 발송 상태)
   - 엑셀 가져오기 + Excel 내보내기
4. **컴포넌트**:
   - `<SampleUsageChart />` — 용도별 막대 차트

### 산출물
- 신규 라우트 + 액션 3개 + 컴포넌트 1개

### 추정
4~5시간

---

## Session 9 — Coach 샘플 납기 캘린더 + 알람

### 목표
Coach #4 — 프린트차트 납기 → Google Calendar 자동 등록 + D-2/3 알람.

### 1차 참조
- `COD__dev-print-chart.md` (COD-004) — 프린트차트
- D04에 `notifications` 테이블 (D03 §7 알림 시스템)

### 작업 항목
1. **Server Action**:
   - `getUpcomingSampleDeadlines` — D-7 이내 샘플 납기 조회
   - `syncToGoogleCalendar` (Google Calendar API) — 납기 → 캘린더 이벤트
   - `setupSampleDeadlineAlerts` — D-2/3 알림 자동 생성 (notifications INSERT)
2. **Edge Function 또는 cron**:
   - 매일 09:00 — 다가오는 납기 스캔 → 알림 발송
3. **신규 라우트** `/development/sample-calendar`:
   - 캘린더 뷰 (월 단위)
   - 납기 색상: D-7 노랑 / D-3 주황 / D-Day 빨강 / 지난 회색
   - 우측 패널: 오늘/이번 주 납기 리스트
4. **컴포넌트**:
   - `<SampleCalendarView />` — 월간 캘린더
   - `<DeadlineList />` — 임박 납기 리스트

### 산출물
- 신규 라우트 + 액션 3개 + cron 1개 + 컴포넌트 2개

### 추정
4~5시간 (Google Calendar API OAuth 처리 포함)

---

## 세션 요약

| # | 세션 | 의존성 | 추정 시간 | 우선순위 |
|---|------|--------|---------|---------|
| 1 | STD 마스터 DB + 샘플 데이터 | — | 3~4h | ★★★ (전제) |
| 2 | STD list 화면 보강 | S1 | 4~5h | ★★★ |
| 3 | STD Card 배포 추적 | S1 | 4~5h | ★★ |
| 4 | 통합 조회 (Dossier) | S1, S2 | 5~6h | ★★★ |
| 5 | Coach 트라이얼 4단계 | S1 | 4~5h | ★★ |
| 6 | MK Comment AI | S1 | 5~6h | ★★★ |
| 7 | 라벨 자동 생성 | S1, (양식 확인) | 5~7h | ★★★ |
| 8 | Coach 샘플 PO + m수 | (S1 일부) | 4~5h | ★★ |
| 9 | Coach 캘린더 알람 | S8 | 4~5h | ★ |

**총: 38~48시간 (= 약 5~6일 풀타임, 또는 1~1.5주)**

---

## 권장 진행 순서

```
1주차: S1 → S2 → S4 → S3      (DB + STD list + 통합조회 + STD Card)
2주차: S5 → S6 → S7           (Coach 4단계 + MK Comment AI + 라벨)
3주차: S8 → S9                (샘플 PO + 캘린더)
```

S7(라벨)은 양식 정확도가 가장 중요하므로 **S7 직전에 MKD-011 + COD-002/003 PDF 풀스캔 1회 확인** 권장.

---

## 각 세션 진입 시 체크리스트

1. [ ] CLAUDE.md 절대 규칙 확인 (병렬 X, 직접 Read, 속도보다 정확성)
2. [ ] 위 1차 참조 파일 모두 Read (구현 전)
3. [ ] D04e + 관련 D04~D11 + S06 해당 섹션 Read
4. [ ] 마이그레이션 작성 시 IF NOT EXISTS, 기존 컬럼과 충돌 점검
5. [ ] 화면 작업 시 D09 Screen 해당 섹션 Read
6. [ ] 샘플 데이터로 검증 (전체 이관 X)
7. [ ] 빌드/타입체크 통과 후 커밋
8. [ ] 커밋 메시지: 어떤 세션 어떤 1차 원천 어떤 D-문서 근거 명시
