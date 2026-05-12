# D11: 결재 시스템 (Approval Workflow)

> **목적**: 모든 외부 발행 문서/내부 의사결정의 다단계 결재를 통합 처리.
> **설계 원칙**: "정확하지만 단순한 UX" — 일반 회사 그룹웨어(예: 더존, 영림원, KMC)의 결재 패턴을 ERP 안에 흡수.
> **상태**: 신규 설계 — 기존 D04 단일 `approval_status`/`approved_by` 패턴을 대체·확장.

---

## 1. 결재가 필요한 12개 대상 (1차 문서 기반)

| # | 대상 (`target_type`) | 출처 | 표준 결재 라인 | 결재 완료 시 자동 효과 |
|---|---|---|---|---|
| 1 | `STPO` (공장 발주) | MKO-006 §6 | 담당→과장→이사→이사 | status=ISSUED + 공장 이메일 |
| 2 | `BS` (매입매출) | SHP-002 §5, ACC-001 | 담당→차장→사장(CEO) | receivables 자동 생성 |
| 3 | `BOOKING` (선박 부킹 요청) | VNS-006 (Julia) | 담당(Julia)→매니저 | forwarder 이메일 |
| 4 | `COMMERCIAL_INVOICE` (K/V/G/0) | VNS-015 / INT-001 | 담당→과장→이사 | status=ISSUED + SP 이메일 + B&S 자동 INSERT + sales_orders.actual_ship_date 갱신 |
| 5 | `DEBIT_NOTE` (VN→KR 비용) | S05 VN B&S | VN Finance→KR 경리→이사 | 비용 정산 처리 |
| 6 | `SAMPLE_ORDER` | COD-006/007 | 매니저 | 샘플 출하 승인 |
| 7 | `COLOR_STD_DISPATCH` (공장 발송) | MKD-006 / D04c | 개발 매니저 | factory_dispatched=true |
| 8 | `ML_RECOLOR` (리컬러 결정) | VNP-007 | VN PDT→KR | recolor_target_season 확정 |
| 9 | `PRICE_CHANGE` | INT-010 §4 | 담당→이사 | price_list_items 효력 발생 |
| 10 | `NC_COMPENSATION` (CPS) | VNP-003 / S06 | VN PDT→이사 | 보상 출하 가능 |
| 11 | `FDS_PRICE_LOCK` (단가 잠금) | D04c | 개발 매니저 | final_cnf 효력 |
| 12 | `USER_REGISTRATION` | D03 | 관리자 | is_active=true |

---

## 2. 설계 원칙

### 2.1 **횡단 시스템** (Cross-cutting)

12개 도메인에 각각 결재 컬럼/로직을 박지 않고, **하나의 결재 엔진**이 모든 대상을 처리.

```
[기안자]                                                    [효과]
  │                                                           ▲
  └─► approval_requests (대상 ref + 결재선)                   │
        │                                                     │
        └─► approval_steps (단계별 결재자/서명/시각)           │
              │                                               │
              └─► (모든 단계 APPROVED) ─────────► 자동 트리거 ─┘
                       완료 콜백 (effect_handler)
```

### 2.2 **단순 UX 원칙**

| 원칙 | 구현 |
|---|---|
| 기본은 **조직도에서 자유 선택** | 기안 시 모달에서 사람 검색/추가, 단계 순서 드래그, 타입(결재/합의/참조) 지정 |
| 자주 쓰면 **개인 프리셋**으로 저장 | 한 번 짠 라인을 "내 프리셋으로 저장" — 다음 기안 시 1클릭 적용 |
| 시스템이 강제하는 결재선 **없음** | 회사 표준 라인이 필요하면 admin이 GLOBAL 프리셋으로 등록 가능 (선택지로 노출, 자동 적용 X) |
| 한 화면에서 모든 처리 | `/approvals` 단일 진입점 (대기/완료/내가올린/참조) |
| PDF에 결재란 자동 합성 | 단계별 서명 이미지 + 시각을 PDF 푸터에 합성 |
| 결재 도장처럼 시각적 | 승인=녹색 도장, 반려=빨간 도장, 대기=회색 |

### 2.3 결재 vs 합의 vs 참조

| 유형 | 의미 | 단계 진행 |
|---|---|---|
| `APPROVE` (결재) | 의사결정권자 | 순차. 한 명이라도 반려하면 전체 반려 |
| `CONSULT` (합의) | 관련 부서 의견 | 병렬. 모두 합의해야 진행 |
| `REFERENCE` (참조) | 통보용 | 자동 통과 |

---

## 3. 데이터 모델 (D04 §11 신규 추가)

### 3.1 `user_signatures` — 직원별 서명 이미지

```sql
CREATE TABLE user_signatures (
  signature_id      BIGSERIAL    PRIMARY KEY,
  user_id           UUID         NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  storage_path      TEXT         NOT NULL,
  is_active         BOOLEAN      DEFAULT TRUE,
  created_at        TIMESTAMPTZ  DEFAULT NOW(),
  UNIQUE (user_id, is_active) DEFERRABLE INITIALLY DEFERRED
);
```

> 한 사용자는 활성 서명 1개만 (다중 서명 지원 시 is_active=false 보관).

### 3.2 `approval_lines` — 결재선 프리셋 (개인 / GLOBAL)

```sql
CREATE TABLE approval_lines (
  line_id           BIGSERIAL    PRIMARY KEY,
  name              VARCHAR(100) NOT NULL,    -- '내 STPO 라인', '4월 B&S용' 등 사용자가 자유 명명
  target_type       VARCHAR(30),              -- NULL = 모든 대상에 사용 가능
  scope             VARCHAR(20)  NOT NULL DEFAULT 'PERSONAL',  -- PERSONAL / GLOBAL
  owner_id          UUID         REFERENCES user_profiles(id), -- PERSONAL이면 필수, GLOBAL이면 NULL
  created_at        TIMESTAMPTZ  DEFAULT NOW(),
  deleted_at        TIMESTAMPTZ,
  CHECK ((scope = 'PERSONAL' AND owner_id IS NOT NULL) OR (scope = 'GLOBAL' AND owner_id IS NULL))
);

CREATE INDEX idx_apl_owner ON approval_lines(owner_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_apl_scope ON approval_lines(scope, target_type) WHERE deleted_at IS NULL;

CREATE TABLE approval_line_steps (
  line_id           BIGINT       NOT NULL REFERENCES approval_lines(line_id) ON DELETE CASCADE,
  step_no           INT          NOT NULL,
  step_type         VARCHAR(15)  NOT NULL,    -- APPROVE / CONSULT / REFERENCE
  approver_user_id  UUID         NOT NULL REFERENCES user_profiles(id),
  PRIMARY KEY (line_id, step_no)
);
```

> **자동 적용 안 함**. 기안 시 사용자가 (1) 빈 라인부터 조직도에서 직접 짜거나 (2) 자기 프리셋을 골라서 불러오거나 (3) admin이 등록한 GLOBAL 프리셋을 골라서 불러옴. (2)/(3) 경우도 불러온 후 추가 편집 가능.
>
> **사람 기반**으로 단순화. 부서 이동 시 라인이 깨질 수 있으나, 라인은 매 기안마다 새로 인스턴스화(`approval_steps`로 복사)되므로 과거 결재 이력은 영향 없음. 라인 자체는 사용자가 다시 검토해서 갱신.

### 3.3 `approval_requests` — 결재 요청

```sql
CREATE TABLE approval_requests (
  request_id        BIGSERIAL    PRIMARY KEY,
  target_type       VARCHAR(30)  NOT NULL,    -- 'STPO', 'BS', 'COMMERCIAL_INVOICE', ...
  target_id         VARCHAR(50)  NOT NULL,    -- production_orders.po_id, invoices.invoice_id, ...
  title             VARCHAR(200) NOT NULL,    -- 'STPO-26-440 발주 (유성, MK SIG SM, 5,000m)'
  summary           TEXT,                      -- 1줄 요약
  amount            DECIMAL(14,2),             -- B&S/Invoice 등 금액 정렬용
  currency          VARCHAR(3),

  initiator_id      UUID         NOT NULL REFERENCES user_profiles(id),
  current_step_no   INT          DEFAULT 1,
  status            VARCHAR(20)  NOT NULL DEFAULT 'PENDING',
                    -- DRAFT / PENDING / APPROVED / REJECTED / WITHDRAWN
  metadata          JSONB,                    -- 도메인별 부가 정보

  submitted_at      TIMESTAMPTZ  DEFAULT NOW(),
  finalized_at      TIMESTAMPTZ,

  UNIQUE (target_type, target_id)             -- 한 대상에 한 결재만
);

CREATE INDEX idx_apr_status ON approval_requests(status);
CREATE INDEX idx_apr_initiator ON approval_requests(initiator_id);
CREATE INDEX idx_apr_target ON approval_requests(target_type, target_id);
```

### 3.4 `approval_steps` — 단계별 결재 이력

```sql
CREATE TABLE approval_steps (
  step_id           BIGSERIAL    PRIMARY KEY,
  request_id        BIGINT       NOT NULL REFERENCES approval_requests(request_id) ON DELETE CASCADE,
  step_no           INT          NOT NULL,
  step_type         VARCHAR(15)  NOT NULL,     -- APPROVE / CONSULT / REFERENCE
  approver_id       UUID         NOT NULL REFERENCES user_profiles(id),
  delegated_from    UUID         REFERENCES user_profiles(id),  -- 대결 시 원본
  status            VARCHAR(20)  NOT NULL DEFAULT 'PENDING',
                    -- PENDING / APPROVED / REJECTED / SKIPPED
  decided_at        TIMESTAMPTZ,
  signature_path    TEXT,                       -- 결재 시점 서명 이미지 스냅샷
  comment           TEXT,
  UNIQUE (request_id, step_no)
);

CREATE INDEX idx_aps_pending ON approval_steps(approver_id, status) WHERE status = 'PENDING';
```

### 3.5 `approval_delegations` — 대결 (출장/휴가)

```sql
CREATE TABLE approval_delegations (
  delegation_id     BIGSERIAL    PRIMARY KEY,
  delegator_id      UUID         NOT NULL REFERENCES user_profiles(id),
  delegate_id       UUID         NOT NULL REFERENCES user_profiles(id),
  start_date        DATE         NOT NULL,
  end_date          DATE         NOT NULL,
  reason            VARCHAR(200),
  is_active         BOOLEAN      DEFAULT TRUE,
  created_at        TIMESTAMPTZ  DEFAULT NOW()
);
```

> 결재 라우팅 시 `now() BETWEEN start AND end` 인 활성 위임이 있으면 delegate에게 대신 라우팅. `delegated_from`에 원래 결재자 기록.

---

## 4. 핵심 로직

### 4.1 기안 (Submit)

```
submitApproval(target_type, target_id, steps[])
  steps[] = [{ approver_user_id, step_type }, ...]  ← 모달에서 사용자가 짠 단계 그대로

  1. steps 검증 (최소 1단계, APPROVE 단계 1개 이상, 중복 사용자 경고)
  2. 활성 위임 체크 → delegate로 치환 (delegated_from 기록)
  3. approval_requests INSERT (status=PENDING, current_step_no=1)
  4. approval_steps 전 단계 INSERT (1단계 PENDING, 나머지 PENDING 대기)
  5. 1단계 결재자에게 알림 (notifications + 이메일)

서브 기능:
  loadFromPreset(line_id) → steps[] 반환 (모달에서 1클릭 적용)
  saveAsPreset(name, steps[]) → approval_lines + approval_line_steps INSERT (PERSONAL)
```

### 4.2 결재 (Decide)

```
decideStep(step_id, decision, comment?)
  - decision = APPROVE | REJECT
  - 본인 서명 활성본 자동 첨부
  - APPROVE:
      step.status = APPROVED
      마지막 APPROVE 단계인가?
        Yes → request.status = APPROVED, finalized_at = now()
              → effect_handler 트리거 (target_type 별)
        No  → CONSULT 단계는 모두 합의됐는가? → 다음 APPROVE 단계로
  - REJECT:
      step.status = REJECTED
      request.status = REJECTED, finalized_at = now()
      → 기안자에게 반려 알림
      → 이후 단계 SKIPPED
  - 기안자에게 진행 알림
```

### 4.3 회수 (Withdraw)

기안자 본인이 PENDING 상태에서만 가능. status=WITHDRAWN, 모든 PENDING step → SKIPPED.

### 4.4 effect_handler (자동 트리거)

```typescript
const APPROVAL_EFFECTS: Record<TargetType, (req) => Promise<void>> = {
  STPO: async (req) => {
    await updateProductionOrderStatus({ po_id: req.target_id, status: 'ISSUED' })
    await sendStpoEmail(req.target_id)  // 공장 이메일 + PDF
  },
  COMMERCIAL_INVOICE: async (req) => {
    await issueCommercialInvoice({ invoice_id: req.target_id })
    await generateBSFromInvoice(req.target_id)  // SHP-003 매핑
    await sendInvoiceEmail(req.target_id)  // SP 이메일 + Invoice + PL
  },
  BS: async (req) => {
    await generateReceivableFromBS(req.target_id)
  },
  // ...
}
```

---

## 5. UI 설계

### 5.0 기안 모달 — 결재선 짜기

각 문서 상세에서 "결재 요청" 버튼 → 모달:

```
┌── 결재 요청 ─────────────────────────────────────────────────┐
│  대상: STPO-26-440  (유성, MK SIG SM, 5,000m)                │
│                                                              │
│  프리셋: [────────────── ▼]  [내 프리셋으로 저장]            │
│           ├─ ⭐ 내 프리셋                                    │
│           │   • 내 STPO 라인                                 │
│           │   • 4월 B&S용                                    │
│           ├─ 🏢 회사 프리셋 (GLOBAL)                         │
│           │   • STPO 4단 (참고용)                            │
│           └─ — 빈 상태로 시작 —                              │
│                                                              │
│  결재선:                                                     │
│  ┌────────────────────────────────────────────────────┐     │
│  │ ① [APPROVE ▼] Stanley         (MK 오더팀)   [✕]   │     │
│  │ ② [APPROVE ▼] 김과장           (MK 오더팀)   [✕]   │     │
│  │ ③ [CONSULT ▼] 박개발           (개발팀)      [✕]   │     │
│  │ ④ [APPROVE ▼] 이이사           (이사회)      [✕]   │     │
│  │ [+ 단계 추가]                                       │     │
│  └────────────────────────────────────────────────────┘     │
│                                                              │
│  [+ 단계 추가] 클릭 → 조직도 검색 모달                       │
│  ┌── 조직도에서 선택 ─────────────────────────────┐         │
│  │ 검색: [김________]                              │         │
│  │ 부서: [전체 ▼]                                  │         │
│  │ ─────────────────────────────────────────────  │         │
│  │ 🇰🇷 한국 본사                                   │         │
│  │  └─ MK 오더팀                                   │         │
│  │      ☐ 김과장  김민수  Mgr  kim@solto.biz       │         │
│  │      ☐ 김주임  김지훈  Staff                    │         │
│  └─────────────────────────────────────────────────┘         │
│                                                              │
│  [취소]  [결재 요청]                                          │
└──────────────────────────────────────────────────────────────┘
```

저장 흐름:
- "결재 요청" → `submitApproval` 즉시 실행
- "내 프리셋으로 저장" → 라인 이름 prompt → `approval_lines` (PERSONAL) INSERT (저장 후에도 결재는 별도 클릭으로 요청)

### 5.1 결재 진입점 (단일 화면)

```
┌── /approvals ──────────────────────────────────────────────────────┐
│                                                                     │
│  탭: [내 결재 대기 (3)] [내 합의 대기 (1)] [내가 올린 (12)] [완료] │
│                                                                     │
│  ┌── 내 결재 대기 ─────────────────────────────────────────────┐   │
│  │ 🔴 D-1   STPO-26-440  유성 발주 5,000m       Stanley 기안 │   │
│  │ 🟡 D+0   B&S 4월 2주차  마진 35.2%             다은 기안   │   │
│  │ 🟢       Invoice ST-26-V189  DLUXE $5,100      Julia 기안 │   │
│  │ ────────────────────────────────────────────────────────── │   │
│  │ 행 클릭 → 인라인 결재 카드 (오른쪽 슬라이드)                  │   │
│  └──────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
```

### 5.2 인라인 결재 카드 (각 문서 상세 안에)

```
┌── 결재 진행 ────────────────────────────────────────────┐
│  요청 단계: 3 / 4 (이사1 결재 대기)                      │
│                                                          │
│  ① Stanley (담당)   ✅ 04-29 14:23  [서명 이미지]        │
│  ② 김과장 (과장)    ✅ 04-29 15:01  [서명 이미지]        │
│  ③ 박이사 (이사1)   ⏳ 결재 대기                         │
│  ④ 이이사 (이사2)   ⚪ 미진행                            │
│                                                          │
│  코멘트: "수량 확인 완료" — 김과장                       │
│                                                          │
│  [본인 차례] [✅ 결재] [❌ 반려] [✏️ 코멘트만]          │
└──────────────────────────────────────────────────────────┘
```

### 5.3 PDF 결재란 자동 합성

기존 `pi-template.tsx` 패턴으로:

```tsx
<View style={styles.signatureBox}>
  {steps.map((s) => (
    <View key={s.step_no} style={styles.signCell}>
      <Text>{s.label}</Text>
      {s.status === 'APPROVED' && s.signature_path && (
        <Image src={s.signature_path} style={styles.signImg} />
      )}
      <Text style={styles.signerName}>{s.approver_name}</Text>
      {s.decided_at && <Text>{formatDate(s.decided_at)}</Text>}
    </View>
  ))}
</View>
```

### 5.4 프로필 / 관리자 화면

- **`/profile`** — 서명 이미지 업로드, 위임(대결) 설정, **내 결재선 프리셋 관리** (이름 변경/순서 편집/삭제)
- **`/admin/approval-lines`** (admin 전용) — 회사 GLOBAL 프리셋 CRUD. 사용자가 모달에서 "회사 프리셋" 섹션으로 보게 됨. **자동 적용 안 함** — 어디까지나 선택지.

---

## 6. 권한 (D03 갱신)

```
새 액션:
  - approvals.submit              (모든 역할)
  - approvals.decide               (자기에게 라우팅된 step만)
  - approvals.withdraw             (자기 기안만)
  - approvals.delegate             (자기 위임만)
  - approval_lines.manage_personal (본인 PERSONAL 라인만)
  - approval_lines.manage_global   (admin 전용)
  - user_signatures.manage         (본인만)
  - org_chart.read                 (모든 역할 — 결재자 검색용)
```

RLS:
- `approval_requests` SELECT: 기안자, 단계의 결재자, admin
- `approval_steps` UPDATE: step.approver_id = auth.uid() AND status = 'PENDING'

---

## 7. 알림 (D03 §7 갱신)

| 이벤트 | 채널 | 대상 |
|---|---|---|
| 결재 도착 | 인앱 + 이메일 + 카카오톡 | 단계 결재자 |
| 결재 승인 | 인앱 | 기안자 |
| 결재 반려 | 인앱 + 이메일 + 카카오톡 | 기안자 |
| 결재 완료 | 인앱 | 기안자 + 모든 결재자 |
| 결재 D+1 미처리 | 인앱 + 이메일 | 결재자 (independent) |

---

## 8. 마이그레이션 호환성

기존 단일 `approval_status` 컬럼은 **유지**. 신규 시스템 도입 후:

- `production_orders.approval_chain` (텍스트) → deprecated, 유지
- `buying_selling.approval_status/approved_by` → 결재 시스템과 동기화 (effect_handler에서 갱신)
- `color_trials.approver` → 그대로 유지 (개발 도메인 자체 plus 결재 시스템 보완)

---

## 9. 구현 페이즈

### Phase D-1: 기반 (1일)
- 마이그레이션 18 (`user_signatures`, `approval_lines`, `approval_line_steps`, `approval_requests`, `approval_steps`, `approval_delegations`)
- 시드 없음 — 기본 라인 자동 적용을 안 하므로 빈 상태로 시작. (선택) admin이 GLOBAL 프리셋 5종을 나중에 추가
- types.ts 수동 추가

### Phase D-2: 액션 (1일)
- `actions/approvals.ts`: submit / decide / withdraw / get / list
- `effect_handler` 등록 5종 (STPO/BS/Invoice/Booking/DebitNote)
- 알림 연결

### Phase D-3: 화면 (1.5일)
- `/approvals` 단일 진입점 (4 탭)
- 각 문서 상세에 인라인 결재 카드
- `/profile` 서명 업로드 + 위임 설정
- `/admin/approval-lines` CRUD

### Phase D-4: PDF 결재란 합성 + Phase A~C 갭 보완 (이후)
- PDF 5종 + 결재란 자동 합성
- IMPL02 우선순위 🟡 항목 일괄 적용

**총 ~3.5일** (Phase D-1~D-3) + 후속 PDF/이메일 작업.

---

## 10. 출처

- 1차: MKO-006 (STPO 4단), SHP-002 (B&S 3단), VNS-006 (Booking), VNS-015 (Invoice), MKD-006 (STD), VNP-007 (ML recolor), COD-006 (Sample), INT-001 (CEO 결재 원칙)
- 2차: S03 §1.3 (발주서), S05 §1 (B&S 결재 라인)
- 3차: D04 (단일 status), D04c (서명/은행 컬럼), D09 §5/§7/§8 (결재 명시 but 미구현), IMPL02 갭 정리
