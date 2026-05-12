# D10: 내부 로직 + 공통 기능 요구사항

> **목적**: 화면(D09)의 뒤에서 동작하는 내부 로직, 미들웨어, 공통 유틸, 에러 처리, 보안 등을 정의한다.
> **원칙**: 모든 Server Action과 API Route에서 **공통으로 적용**되어야 하는 것들. 각 화면 스펙(D09)에서 반복하지 않고 여기서 한 번 정의.
> **기존 코드 참고**: middleware.ts(Rate Limit+Auth), rbac.ts(역할 기반 브랜드 필터), format.ts(통화/날짜/숫자 포매터)

---

## 1. 인증/권한 미들웨어 체계

### 1.1 미들웨어 레이어 (요청 처리 순서)

```
[사용자 요청]
     │
     ▼
[Layer 1] Next.js Middleware (Edge Runtime)
  ├── Rate Limiting (IP당 분당 60회)
  ├── 인증 체크 (Supabase Auth JWT 검증)
  ├── is_active 확인 (미승인 사용자 → /pending)
  ├── 라우트 접근 제어 (/admin → admin 역할만)
  └── i18n 로케일 감지 (Accept-Language → 쿠키 → 기본값)
     │
     ▼
[Layer 2] Server Action / API Route 진입
  ├── getUserContext() → userId, role, allowedBrands, locale, timezone
  ├── 브랜드 필터 자동 적용 (getBrandFilter)
  ├── 필드 가시성 제어 (마진=CEO만, 매입가=오더팀+경리만)
  └── 입력값 검증 (Zod 스키마)
     │
     ▼
[Layer 3] DB 쿼리 실행
  ├── RLS (Row Level Security) — Supabase 자동 적용
  ├── Audit 로그 자동 기록 (DB 트리거 또는 앱 레벨)
  ├── 이상 감지 체크 (anomaly_rules)
  └── 타임존 변환 (DB=UTC → 사용자 로케일)
     │
     ▼
[Layer 4] 응답 반환
  ├── 에러 핸들링 (표준 에러 응답 포맷)
  ├── Sentry 에러 보고 (500 에러)
  └── 캐시 헤더 설정
```

### 1.2 getUserContext() 확장 (기존 rbac.ts 기반)

```typescript
// packages/shared/src/types/auth.ts

export interface UserContext {
  userId: string
  email: string
  role: string                    // code_master ROLE 카테고리 코드
  allowedBrands: string[]         // ['MK'] or ['COACH','KS'] or ['MK','COACH','KS','DOMESTIC']
  departmentId: string | null
  location: 'KR' | 'VN'
  locale: string                  // 'ko' | 'en' | 'vi' | 'zh_cn'
  timezone: string                // 'Asia/Seoul' | 'Asia/Ho_Chi_Minh'
  
  // 필드 가시성
  canViewMargin: boolean          // CEO만 true
  canViewBuyingPrice: boolean     // 오더팀+출고+경리+CEO
  canViewSellingPrice: boolean    // 오더팀+출고+경리+CEO
  canViewBankAccount: boolean     // 경리+CEO만
}
```

```typescript
// apps/web/src/lib/rbac.ts (확장)

export async function getUserContext(): Promise<UserContext> {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new AuthError('UNAUTHENTICATED')

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('role, department_id, location, locale, timezone, is_active')
    .eq('id', user.id)
    .single()

  if (!profile?.is_active) throw new AuthError('INACTIVE_USER')

  const role = profile.role
  const roleConfig = await getRoleConfig(role)  // code_master에서 역할 설정 조회

  return {
    userId: user.id,
    email: user.email!,
    role,
    allowedBrands: roleConfig.brands,
    departmentId: profile.department_id,
    location: profile.location,
    locale: profile.locale || 'ko',
    timezone: profile.timezone || 'Asia/Seoul',
    canViewMargin: ['admin', 'executive'].includes(role),
    canViewBuyingPrice: ['admin','executive','mk_order','coach_order','shipping','accounting'].includes(role),
    canViewSellingPrice: ['admin','executive','mk_order','coach_order','shipping','accounting'].includes(role),
    canViewBankAccount: ['admin','accounting'].includes(role),
  }
}
```

### 1.3 Server Action 공통 래퍼

모든 Server Action은 이 래퍼를 통해 실행. 인증/권한/에러/감사를 자동 처리.

```typescript
// apps/web/src/lib/action-wrapper.ts

import { getUserContext, UserContext } from './rbac'
import { logAudit } from './audit'
import { captureException } from '@sentry/nextjs'

interface ActionOptions {
  requiredRole?: string[]         // 특정 역할만 허용
  requiredBrand?: string          // 특정 브랜드 접근 필요
  auditAction?: string            // 감사 로그에 기록할 액션명
}

export function createAction<TInput, TOutput>(
  options: ActionOptions,
  handler: (input: TInput, ctx: UserContext) => Promise<TOutput>
) {
  return async (input: TInput): Promise<ActionResult<TOutput>> => {
    try {
      // 1. 인증 + 컨텍스트
      const ctx = await getUserContext()

      // 2. 역할 체크
      if (options.requiredRole && !options.requiredRole.includes(ctx.role)) {
        return { success: false, error: { code: 'FORBIDDEN', message: '접근 권한이 없습니다.' } }
      }

      // 3. 브랜드 체크
      if (options.requiredBrand && !ctx.allowedBrands.includes(options.requiredBrand)) {
        return { success: false, error: { code: 'BRAND_ACCESS_DENIED', message: '해당 브랜드에 접근할 수 없습니다.' } }
      }

      // 4. 핸들러 실행
      const result = await handler(input, ctx)

      // 5. 감사 로그
      if (options.auditAction) {
        await logAudit({
          action: options.auditAction,
          userId: ctx.userId,
          input: sanitizeForAudit(input),  // 민감 정보 제거
          result: 'SUCCESS',
        })
      }

      return { success: true, data: result }

    } catch (error) {
      // 6. 에러 처리
      if (error instanceof AppError) {
        return { success: false, error: { code: error.code, message: error.message } }
      }

      // 7. 예상치 못한 에러 → Sentry
      captureException(error)
      console.error('[Action Error]', error)
      return { success: false, error: { code: 'INTERNAL_ERROR', message: '서버 오류가 발생했습니다.' } }
    }
  }
}

// 사용 예시
export const updateOrderQty = createAction(
  { requiredRole: ['mk_order', 'coach_order', 'admin'], auditAction: 'ORDER_QTY_CHANGE' },
  async (input: { orderId: string, newQty: number }, ctx) => {
    // ... 비즈니스 로직
  }
)
```

### 1.4 표준 응답 포맷

```typescript
// packages/shared/src/types/api.ts

/** 성공 응답 */
interface ActionSuccess<T> {
  success: true
  data: T
}

/** 에러 응답 */
interface ActionError {
  success: false
  error: {
    code: string              // 'VALIDATION_ERROR' | 'FORBIDDEN' | 'NOT_FOUND' | ...
    message: string           // 사용자에게 표시할 메시지 (i18n 키 또는 직접)
    details?: Record<string, string>  // 필드별 에러 (폼 검증)
  }
}

type ActionResult<T> = ActionSuccess<T> | ActionError

/** 에러 코드 체계 */
const ERROR_CODES = {
  // 인증/권한
  UNAUTHENTICATED: '로그인이 필요합니다.',
  INACTIVE_USER: '계정이 아직 승인되지 않았습니다.',
  FORBIDDEN: '접근 권한이 없습니다.',
  BRAND_ACCESS_DENIED: '해당 브랜드에 접근할 수 없습니다.',
  
  // 데이터
  NOT_FOUND: '데이터를 찾을 수 없습니다.',
  DUPLICATE: '이미 존재하는 데이터입니다.',
  CONFLICT: '다른 사용자에 의해 수정되었습니다. 새로고침해주세요.',
  VALIDATION_ERROR: '입력값이 올바르지 않습니다.',
  
  // 외부
  PARSE_FAILED: 'PO 파싱에 실패했습니다.',
  AI_ERROR: 'AI 분석 중 오류가 발생했습니다.',
  EMAIL_SEND_FAILED: '이메일 발송에 실패했습니다.',
  
  // 시스템
  INTERNAL_ERROR: '서버 오류가 발생했습니다.',
  RATE_LIMITED: '요청이 너무 많습니다. 잠시 후 다시 시도해주세요.',
}
```

---

## 2. Audit (감사 로그) 시스템

### 2.1 기록 대상

| 대상 | 기록 내용 | 예시 |
|------|---------|------|
| **데이터 변경** | CREATE/UPDATE/DELETE | "SO-2026-004567 수량 500→450 변경" |
| **상태 변경** | from_status → to_status | "CONFIRMED → IN_PRODUCTION" |
| **문서 생성** | PI/인보이스/STPO 생성 | "PI-2026-0123 생성 (DLUXE, 3건)" |
| **결재** | 승인/반려 | "CEO가 B&S 2026-04-W2 승인" |
| **인증** | 로그인/로그아웃 | "Stanley 로그인 (KR, 10:23)" |
| **시스템** | 설정 변경 | "code_master에 BRAND='NEW_BRAND' 추가" |

### 2.2 DB 트리거 기반 자동 기록

```sql
-- D04의 audit_log 테이블 활용
-- 모든 주요 테이블에 트리거 설치

CREATE OR REPLACE FUNCTION audit_trigger_func()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO audit_log (table_name, record_id, action, changed_fields, user_id, timestamp)
  VALUES (
    TG_TABLE_NAME,
    COALESCE(NEW.id, OLD.id)::text,
    TG_OP,                                    -- 'INSERT', 'UPDATE', 'DELETE'
    CASE
      WHEN TG_OP = 'UPDATE' THEN
        jsonb_build_object(
          'old', to_jsonb(OLD),
          'new', to_jsonb(NEW)
        )
      WHEN TG_OP = 'INSERT' THEN to_jsonb(NEW)
      WHEN TG_OP = 'DELETE' THEN to_jsonb(OLD)
    END,
    current_setting('app.current_user_id', true),   -- 앱에서 SET
    now()
  );
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- 주요 테이블에 트리거 설치
CREATE TRIGGER audit_sales_orders
  AFTER INSERT OR UPDATE OR DELETE ON sales_orders
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_func();

CREATE TRIGGER audit_invoices
  AFTER INSERT OR UPDATE OR DELETE ON invoices
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_func();

-- production_orders, shipments, buying_selling, non_conformances,
-- color_trials, ml_inventory, code_master 등에도 동일 적용
```

### 2.3 앱 레벨 감사 (비즈니스 이벤트)

DB 트리거는 데이터 변경만 기록. **비즈니스 이벤트**(이메일 발송, PO 파싱 시작, AI 분석 등)는 앱에서 직접 기록.

```typescript
// apps/web/src/lib/audit.ts

interface AuditEntry {
  action: string              // 'PI_EMAIL_SENT', 'PO_PARSE_STARTED', 'AI_COMMENT_ANALYZED'
  userId: string
  targetType?: string         // 'SALES_ORDER', 'INVOICE', 'PO_FILE'
  targetId?: string           // 'SO-2026-004567'
  input?: Record<string, any> // 요청 데이터 (민감 정보 제거)
  result: 'SUCCESS' | 'FAILURE'
  metadata?: Record<string, any>  // 추가 정보
}

export async function logAudit(entry: AuditEntry) {
  const supabase = await createServerSupabaseClient()
  await supabase.from('audit_log').insert({
    table_name: entry.targetType || '_system',
    record_id: entry.targetId || entry.action,
    action: entry.action,
    changed_fields: {
      input: entry.input,
      result: entry.result,
      metadata: entry.metadata,
    },
    user_id: entry.userId,
    timestamp: new Date().toISOString(),
  })
}

/** 감사 로그에서 민감 정보 제거 */
function sanitizeForAudit(data: any): any {
  if (!data) return data
  const sanitized = { ...data }
  // 비밀번호, 토큰, 계좌번호 등 마스킹
  const sensitiveKeys = ['password', 'token', 'bank_account', 'credit_card']
  for (const key of sensitiveKeys) {
    if (key in sanitized) sanitized[key] = '***REDACTED***'
  }
  return sanitized
}
```

### 2.4 Audit 조회 화면 (관리자)

Screen 추가: `/admin/audit-log`
- 테이블별 필터, 사용자별 필터, 기간 필터
- 변경 전/후 diff 비교 표시
- CSV 내보내기

---

## 3. 에러 모니터링 (Sentry)

### 3.1 설치

```bash
npx @sentry/wizard@latest -i nextjs
```

### 3.2 설정

```typescript
// apps/web/sentry.client.config.ts
import * as Sentry from '@sentry/nextjs'

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  environment: process.env.NODE_ENV,
  
  // 성능 모니터링
  tracesSampleRate: 0.1,        // 10% 샘플링 (프로덕션)
  
  // 에러 필터
  ignoreErrors: [
    'AbortError',               // fetch 취소 (정상)
    'ResizeObserver loop',      // 브라우저 이슈 (무시 가능)
  ],
  
  // 사용자 컨텍스트
  beforeSend(event) {
    // PII 제거
    if (event.user) {
      delete event.user.ip_address
    }
    return event
  },
})

// apps/web/sentry.server.config.ts
Sentry.init({
  dsn: process.env.SENTRY_DSN,
  tracesSampleRate: 0.1,
})
```

### 3.3 커스텀 에러 태깅

```typescript
// Server Action에서 에러 발생 시
import * as Sentry from '@sentry/nextjs'

try {
  // ... 비즈니스 로직
} catch (error) {
  Sentry.captureException(error, {
    tags: {
      module: 'po_parse',              // 모듈 식별
      brand: ctx.allowedBrands[0],     // 브랜드
      action: 'confirm_po',            // 액션
    },
    extra: {
      po_file_id: input.poFileId,
      parse_method: 'LLM',
      user_role: ctx.role,
    },
    user: {
      id: ctx.userId,
      email: ctx.email,
    },
  })
}
```

### 3.4 Sentry 알림 규칙

| 조건 | 알림 대상 | 채널 |
|------|---------|------|
| 500 에러 5분 내 3회 이상 | 개발팀 | Slack/이메일 |
| PO 파싱 실패율 20% 이상 | 개발팀 + 오더팀 | Slack |
| DB 연결 오류 | 개발팀 | Slack (긴급) |
| 인증 실패 연속 10회 (동일 IP) | 보안팀 | Slack |

---

## 4. 타임존 처리

### 4.1 원칙

```
[DB 저장]        UTC (TIMESTAMPTZ)      ← 모든 시간은 UTC로 저장
[서버 처리]      UTC                     ← 로직은 UTC로
[사용자 표시]    사용자 타임존 변환       ← 표시만 로컬 타임으로
```

### 4.2 사용자 타임존 매핑

| 위치 | 타임존 | UTC 오프셋 | 해당 역할 |
|------|--------|---------|---------|
| **한국 (KR)** | Asia/Seoul | UTC+9 | R01~R06, R16 |
| **베트남 (VN)** | Asia/Ho_Chi_Minh | UTC+7 | R07~R15 |
| **뉴욕 (MK NY)** | America/New_York | UTC-4/-5 | R17 |
| **FULIN** | Asia/Ho_Chi_Minh | UTC+7 | R18 |

### 4.3 타임존 유틸

```typescript
// packages/shared/src/utils/timezone.ts
import { formatInTimeZone, toZonedTime } from 'date-fns-tz'
import { ko, enUS, vi } from 'date-fns/locale'

const LOCALE_MAP = { ko, en: enUS, vi }

/** UTC 타임스탬프 → 사용자 로컬 표시 문자열 */
export function formatLocalDateTime(
  utcDate: string | Date,
  timezone: string,            // 'Asia/Seoul'
  locale: string = 'ko',      // 'ko' | 'en' | 'vi'
  format: string = 'yyyy.MM.dd HH:mm'
): string {
  if (!utcDate) return '-'
  return formatInTimeZone(
    new Date(utcDate),
    timezone,
    format,
    { locale: LOCALE_MAP[locale] || ko }
  )
}

/** UTC 타임스탬프 → 날짜만 (시간 없이) */
export function formatLocalDate(
  utcDate: string | Date,
  timezone: string,
  locale: string = 'ko'
): string {
  return formatLocalDateTime(utcDate, timezone, locale, 'yyyy.MM.dd')
}

/** 사용자 로컬 시간 → UTC (DB 저장용) */
export function toUTC(localDate: Date, timezone: string): Date {
  // date-fns-tz로 변환
  const zonedDate = toZonedTime(localDate, timezone)
  return zonedDate
}

/** "3시간 전", "어제" 등 상대 시간 */
export function formatRelativeTime(
  utcDate: string | Date,
  timezone: string,
  locale: string = 'ko'
): string {
  const now = new Date()
  const target = new Date(utcDate)
  const diffMs = now.getTime() - target.getTime()
  const diffMin = Math.floor(diffMs / 60000)
  const diffHour = Math.floor(diffMin / 60)
  const diffDay = Math.floor(diffHour / 24)

  if (locale === 'ko') {
    if (diffMin < 1) return '방금 전'
    if (diffMin < 60) return `${diffMin}분 전`
    if (diffHour < 24) return `${diffHour}시간 전`
    if (diffDay < 7) return `${diffDay}일 전`
    return formatLocalDate(utcDate, timezone, locale)
  }
  // en, vi 등 추가
  if (diffMin < 1) return 'just now'
  if (diffMin < 60) return `${diffMin}m ago`
  if (diffHour < 24) return `${diffHour}h ago`
  if (diffDay < 7) return `${diffDay}d ago`
  return formatLocalDate(utcDate, timezone, locale)
}
```

### 4.4 DB 컬럼 타입

```sql
-- 모든 시간 컬럼은 TIMESTAMPTZ (timezone-aware)
created_at  TIMESTAMPTZ DEFAULT NOW()    -- UTC 자동
updated_at  TIMESTAMPTZ DEFAULT NOW()
order_date  DATE                          -- 날짜만 (시간 무관) = DATE 타입 유지
confirmed_xmill DATE                      -- 날짜만
```

### 4.5 Cutoff 시간 처리 (특수 케이스)

VNS-017의 Cutoff은 **VN 로컬 시간**으로 표기 ("11AM MON" = VN 시간 오전 11시):

```typescript
// Cutoff 시간은 shipping_schedules에 VN 로컬로 저장
// 알림 발송 시: VN 로컬 → UTC 변환 → 스케줄러에 등록
function getCutoffUTC(cutoffDay: string, cutoffTime: string): Date {
  // "MON", "11:00" → 다음 월요일 VN 11:00 → UTC 04:00 (UTC+7)
}
```

---

## 5. 공통 포매터 / 유틸리티

### 5.1 포매터 확장 (기존 format.ts 기반)

```typescript
// packages/shared/src/utils/format.ts

/** 통화 포맷 (기존 + locale 대응) */
export function formatCurrency(
  amount: number | null,
  currency: string,          // 'USD' | 'KRW' | 'VND'
  locale: string = 'ko'
): string {
  if (amount == null || isNaN(amount)) return '-'
  
  const config: Record<string, { symbol: string, decimals: number, locale: string }> = {
    USD: { symbol: '$', decimals: 2, locale: 'en-US' },
    KRW: { symbol: '₩', decimals: 0, locale: 'ko-KR' },
    VND: { symbol: '₫', decimals: 0, locale: 'vi-VN' },
  }
  
  const c = config[currency] || config.USD
  return `${c.symbol}${amount.toLocaleString(c.locale, {
    minimumFractionDigits: c.decimals,
    maximumFractionDigits: c.decimals,
  })}`
}

/** 마진율 포맷 */
export function formatMarginPct(pct: number | null): string {
  if (pct == null || isNaN(pct)) return '-'
  const sign = pct >= 0 ? '' : ''
  return `${sign}${pct.toFixed(1)}%`
}

/** 수량 포맷 (미터) */
export function formatQuantity(qty: number | null, unit: string = 'M'): string {
  if (qty == null || isNaN(qty)) return '-'
  return `${qty.toLocaleString('ko-KR')}${unit}`
}

/** PO 번호 포맷 (길이 제한 + 툴팁) */
export function formatPONumber(poNumber: string | null, maxLength: number = 20): string {
  if (!poNumber) return '-'
  if (poNumber.length <= maxLength) return poNumber
  return poNumber.slice(0, maxLength) + '...'
}

/** 인보이스 번호에서 타입 추출 */
export function getInvoiceType(invoiceNumber: string): string {
  // ST-26-K108 → 'K', ST-26-V187 → 'V', ST-26-G023 → 'G', ST-26-0220 → '0'
  const match = invoiceNumber.match(/ST-\d{2}-([KVGO0])/)
  return match ? match[1] : 'UNKNOWN'
}

/** 상태 뱃지 색상 */
export function getStatusColor(status: string): string {
  const map: Record<string, string> = {
    DRAFT: 'gray', CONFIRMED: 'blue', IN_PRODUCTION: 'yellow',
    READY_TO_SHIP: 'orange', SHIPPED: 'green', CLOSED: 'green',
    CANCELLED: 'red', OVERDUE: 'red', PASS: 'green', FAIL: 'red',
    PENDING: 'gray', APPROVED: 'green', REJECTED: 'red',
  }
  return map[status] || 'gray'
}
```

### 5.2 검증 유틸

```typescript
// packages/shared/src/utils/validation.ts

/** PO 번호 중복 체크 */
export async function checkDuplicatePO(poNumber: string, spId: string): Promise<boolean> {
  const { count } = await supabase
    .from('sales_orders')
    .select('*', { count: 'exact', head: true })
    .eq('po_number', poNumber)
    .eq('sp_id', spId)
  return (count || 0) > 0
}

/** 이상 감지 체크 */
export async function checkAnomalies(
  tableName: string,
  fieldName: string,
  value: any,
  context?: { itemId?: string, spId?: string }
): Promise<AnomalyWarning[]> {
  const rules = await supabase
    .from('anomaly_rules')
    .select('*')
    .eq('target_table', tableName)
    .eq('target_field', fieldName)
    .eq('is_active', true)
  
  const warnings: AnomalyWarning[] = []
  for (const rule of rules.data || []) {
    const condition = rule.condition_json
    
    switch (rule.rule_type) {
      case 'RANGE':
        if (value < condition.min || value > condition.max) {
          warnings.push({
            ruleId: rule.rule_id,
            severity: rule.severity,
            message: `${fieldName}이(가) 정상 범위(${condition.min}~${condition.max})를 벗어났습니다: ${value}`,
          })
        }
        break
      case 'DEVIATION':
        // 평균 ± N배 표준편차 체크
        break
      case 'DUPLICATE':
        // 중복 값 체크
        break
    }
  }
  return warnings
}

/** code_master 유효성 검증 */
export async function validateCode(category: string, code: string): Promise<boolean> {
  const codes = await getCodes(category)  // 캐시에서 조회
  return codes.some(c => c.code === code && c.is_active)
}
```

---

## 6. 캐싱 전략

### 6.1 캐시 레이어

```
[L1] React Query (클라이언트)    — 5분 staleTime, 브라우저 메모리
[L2] Upstash Redis (서버)        — TTL별 KV 캐시
[L3] Supabase PostgreSQL (DB)    — 원본 데이터
```

### 6.2 TTL 정책

| 데이터 | TTL | 갱신 트리거 | 캐시 키 패턴 |
|--------|-----|----------|-----------|
| **code_master** | 5분 | code 추가/수정 시 | `codes:{category}` |
| **i18n_terms** | 5분 | 번역 수정 시 | `i18n:{locale}:{namespace}` |
| **user_profiles** | 1분 | 프로필 수정 시 | `user:{userId}` |
| **아이템 마스터** | 10분 | 아이템 수정 시 | `items:list` / `items:{id}` |
| **SP 마스터** | 10분 | SP 수정 시 | `bp:list` / `bp:{id}` |
| **shipping_schedules** | 30분 | 스케줄 수정 시 | `shipping:{spId}` |
| **대시보드 집계** | 1분 | 실시간 갱신 | `dashboard:{period}` |
| **PO 파싱 템플릿** | 1시간 | 템플릿 수정 시 | `po-template:{spId}` |
| **토큰 사전** | 1시간 | 토큰 추가 시 | `tokens:{category}` |

### 6.3 캐시 무효화

```typescript
// 캐시 무효화 유틸
export async function invalidateCache(pattern: string) {
  // Upstash Redis: 패턴 매칭 삭제
  const keys = await redis.keys(pattern)
  if (keys.length > 0) await redis.del(...keys)
}

// 사용 예시: code_master 수정 시
await invalidateCache('codes:*')  // 전 카테고리 캐시 삭제

// i18n 수정 시
await invalidateCache('i18n:*')   // 전 언어 캐시 삭제
```

---

## 7. 파일 관리 (Supabase Storage)

### 7.1 버킷 구조

```
storage/
├── po-files/                    # PO 원본 파일 (PDF/XLS/IMG)
│   └── {year}/{month}/{po_file_id}.{ext}
├── invoices/                    # 생성된 인보이스/PI/PL PDF
│   └── {year}/{month}/{invoice_number}.pdf
├── avatars/                     # 프로필 사진
│   └── {user_id}.{ext}
├── labels/                      # 생성된 라벨 파일
│   └── {season}/{label_id}.pdf
├── test-results/                # SGS/FULIN 테스트 PDF
│   └── {year}/{report_number}.pdf
├── designs/                     # 도안 파일 (Phase 4)
│   └── {season}/{design_id}.{ext}
└── attachments/                 # 기타 첨부파일
    └── {table_name}/{record_id}/{filename}
```

### 7.2 파일 업로드 공통 로직

```typescript
// packages/shared/src/utils/file-upload.ts

const ALLOWED_TYPES: Record<string, string[]> = {
  'po-files': ['application/pdf', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'image/jpeg', 'image/png'],
  'avatars': ['image/jpeg', 'image/png', 'image/webp'],
  'test-results': ['application/pdf'],
}

const MAX_SIZES: Record<string, number> = {
  'po-files': 50 * 1024 * 1024,     // 50MB
  'avatars': 5 * 1024 * 1024,       // 5MB
  'test-results': 20 * 1024 * 1024, // 20MB
}

export async function uploadFile(
  bucket: string,
  file: File,
  path: string
): Promise<{ url: string, path: string }> {
  // 1. 타입 검증
  if (!ALLOWED_TYPES[bucket]?.includes(file.type)) {
    throw new AppError('VALIDATION_ERROR', '지원하지 않는 파일 형식입니다.')
  }
  
  // 2. 크기 검증
  if (file.size > (MAX_SIZES[bucket] || 10 * 1024 * 1024)) {
    throw new AppError('VALIDATION_ERROR', `파일이 너무 큽니다. (최대 ${formatFileSize(MAX_SIZES[bucket])})`)
  }
  
  // 3. 업로드
  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(path, file, { upsert: false })
  
  if (error) throw new AppError('INTERNAL_ERROR', '파일 업로드 실패')
  
  // 4. Public URL 생성
  const { data: { publicUrl } } = supabase.storage
    .from(bucket)
    .getPublicUrl(path)
  
  return { url: publicUrl, path: data.path }
}
```

---

## 8. Realtime (실시간 동기화)

### 8.1 구독 대상

| 테이블 | 이벤트 | 구독 화면 | 용도 |
|--------|--------|---------|------|
| sales_orders | INSERT/UPDATE | Screen 03(위클리) | 새 오더 추가, 인라인 편집 반영 |
| shipments | UPDATE | Screen 06(출하) | 패킹/출하 상태 변경 |
| po_files | UPDATE | Screen 01(PO수신) | 파싱 진행 상태 |
| notifications | INSERT | 헤더 알림 벨 | 새 알림 즉시 표시 |
| buying_selling | INSERT | Screen 08(B&S) | 자동 생성된 B&S |

### 8.2 구독 패턴

```typescript
// apps/web/src/lib/realtime.ts

export function useRealtimeTable<T>(
  table: string,
  filter?: string,              // 'brand=eq.MK'
  onInsert?: (record: T) => void,
  onUpdate?: (record: T) => void,
  onDelete?: (record: T) => void,
) {
  useEffect(() => {
    const channel = supabase
      .channel(`${table}-changes`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table,
        filter,
      }, (payload) => {
        switch (payload.eventType) {
          case 'INSERT': onInsert?.(payload.new as T); break
          case 'UPDATE': onUpdate?.(payload.new as T); break
          case 'DELETE': onDelete?.(payload.old as T); break
        }
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [table, filter])
}
```

---

## 9. 동시성 제어 (Optimistic Locking)

### 9.1 문제: 동일 오더를 두 사람이 동시에 수정

Stanley가 수량 500→450 수정하는 동안, Eddy가 같은 행의 납기를 변경.

### 9.2 해결: updated_at 기반 낙관적 잠금

```typescript
// PATCH /api/weekly/{order_id}
async function updateOrder(orderId: string, field: string, value: any, ctx: UserContext) {
  // 1. 현재 updated_at 조회
  const { data: current } = await supabase
    .from('sales_orders')
    .select('updated_at')
    .eq('order_id', orderId)
    .single()

  // 2. 업데이트 (WHERE updated_at = 이전값)
  const { data, error } = await supabase
    .from('sales_orders')
    .update({ [field]: value, updated_at: new Date().toISOString() })
    .eq('order_id', orderId)
    .eq('updated_at', current.updated_at)   // ← 낙관적 잠금
    .select()
    .single()

  if (!data) {
    // 다른 사용자가 이미 수정 → 충돌
    throw new AppError('CONFLICT', '다른 사용자에 의해 수정되었습니다. 새로고침해주세요.')
  }

  // 3. 변경 이력 기록
  await supabase.from('order_events').insert({
    order_id: orderId,
    event_type: `${field.toUpperCase()}_CHANGED`,
    from_status: null,
    to_status: null,
    delta_detail: JSON.stringify({ field, old: current[field], new: value }),
    user_id: ctx.userId,
  })

  return data
}
```

---

## 10. 스케줄러 (정기 작업)

### 10.1 Supabase Edge Function Cron

| 작업 | 주기 | 내용 |
|------|------|------|
| **PI 미발행 알림** | 매일 09:00 KST | created_at+3일 < now AND pi_issued=false → 알림 |
| **미수금 연체 체크** | 매일 09:00 KST | due_date+60 < now AND status=OPEN → CEO 알림 |
| **Cutoff D-1 알림** | 매일 07:00 VN시간 | 내일 cutoff인 출하 건 → VN Sales 알림 |
| **납기 D-3 알림** | 매일 09:00 KST | confirmed_xmill-3 = today → 오더팀 알림 |
| **Gmail 동기화** | 15분마다 | 새 PO 이메일 자동 수집 |
| **캐시 정리** | 매일 03:00 UTC | 만료된 KV 캐시 정리 |
| **CEO 리포트** | 매일 18:00 KST | 당일 변동 집계 → CEO 이메일 |

### 10.2 구현 (Supabase pg_cron 또는 Edge Function)

```sql
-- Supabase pg_cron 예시
SELECT cron.schedule(
  'pi-overdue-check',
  '0 0 * * *',                    -- 매일 UTC 00:00 (KST 09:00)
  $$
  INSERT INTO notifications (user_id, type, category, title, body, link)
  SELECT 
    so.created_by,
    'SYSTEM',
    'pi_overdue',
    'PI 3일 초과 미발행',
    'PO#' || so.po_number || ' PI가 아직 발행되지 않았습니다.',
    '/weekly?search=' || so.order_id
  FROM sales_orders so
  WHERE so.pi_issued = false
    AND so.created_at < NOW() - INTERVAL '3 days'
    AND so.status NOT IN ('CANCELLED', 'CLOSED')
  $$
);
```

---

## 11. 환경 변수 관리

### 11.1 필수 환경 변수

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...

# Sentry
NEXT_PUBLIC_SENTRY_DSN=https://xxx@sentry.io/xxx
SENTRY_AUTH_TOKEN=sntrys_...

# AI
ANTHROPIC_API_KEY=sk-ant-...

# 이메일
GOOGLE_CLIENT_ID=xxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-...
GMAIL_REFRESH_TOKEN=1//...

# 캐시
UPSTASH_REDIS_REST_URL=https://xxx.upstash.io
UPSTASH_REDIS_REST_TOKEN=AXxx...

# 카카오톡
KAKAO_REST_API_KEY=xxx
KAKAO_ADMIN_KEY=xxx

# Google Calendar
GOOGLE_CALENDAR_API_KEY=AIza...
```

### 11.2 환경별 분리

```
.env.local          # 로컬 개발 (gitignore)
.env.development    # 개발 서버
.env.production     # 프로덕션
```

---

## 12. Structured Logging (구조화 로그)

### 12.1 Pino 기반 JSON 로그

```typescript
// packages/shared/src/utils/logger.ts
import pino from 'pino'

export const logger = pino({
  level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  transport: process.env.NODE_ENV !== 'production'
    ? { target: 'pino-pretty' }  // 개발: 읽기 좋은 형태
    : undefined,                  // 프로덕션: JSON (Vercel/Datadog 파싱)
})

// 요청별 request_id 추적
export function createRequestLogger(requestId: string, userId?: string) {
  return logger.child({ requestId, userId })
}
```

### 12.2 로그 레벨 정책

| 레벨 | 용도 | 예시 |
|------|------|------|
| **error** | 서비스 장애, 데이터 손실 위험 | DB 연결 실패, PO 파싱 크래시 |
| **warn** | 이상 징후, 성능 저하 | PO 파싱 30초 초과, 캐시 미스 연속 |
| **info** | 주요 비즈니스 이벤트 | 오더 생성, 인보이스 발행, B&S 결재 |
| **debug** | 디버깅용 상세 (개발만) | SQL 쿼리, API 요청/응답 |

### 12.3 민감 정보 마스킹

```typescript
// 로그에 절대 남기면 안 되는 필드
const REDACT_FIELDS = [
  'password', 'token', 'bank_account', 'credit_card',
  'SUPABASE_SERVICE_ROLE_KEY', 'ANTHROPIC_API_KEY'
]

const logger = pino({
  redact: REDACT_FIELDS.map(f => `*.${f}`),
})
```

---

## 13. 보안 헤더 (CSP + CORS)

### 13.1 Content Security Policy

```typescript
// next.config.js — 보안 헤더
const securityHeaders = [
  {
    key: 'Content-Security-Policy',
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://*.supabase.co https://*.sentry.io",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https://*.supabase.co",
      "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://*.sentry.io https://oapi.koreaexim.go.kr",
      "font-src 'self'",
      "frame-ancestors 'none'",
    ].join('; '),
  },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
]
```

### 13.2 CORS (외부 포털용)

```typescript
// 외부 포털(MK NY, FULIN)에서 API 접근 시
// middleware.ts에 추가
const ALLOWED_ORIGINS = [
  'https://portal.solto.biz',       // 외부 포털 도메인
  'https://erp.solto.biz',          // 메인 ERP
]

if (pathname.startsWith('/api/external/')) {
  const origin = req.headers.get('origin')
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    response.headers.set('Access-Control-Allow-Origin', origin)
    response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PATCH')
    response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  }
}
```

---

## 14. Error Boundary (UI 에러 격리)

### 14.1 글로벌 Error Boundary

```typescript
// apps/web/src/app/error.tsx (Next.js App Router 규약)
'use client'
import * as Sentry from '@sentry/nextjs'

export default function GlobalError({ error, reset }: { error: Error, reset: () => void }) {
  useEffect(() => { Sentry.captureException(error) }, [error])

  return (
    <div className="flex flex-col items-center justify-center min-h-screen">
      <h2 className="text-xl font-bold mb-4">문제가 발생했습니다</h2>
      <p className="text-muted-foreground mb-4">{error.message}</p>
      <Button onClick={reset}>다시 시도</Button>
      <Button variant="ghost" onClick={() => window.location.href = '/'}>홈으로</Button>
    </div>
  )
}
```

### 14.2 화면별 Error Boundary

```
/weekly/error.tsx      → 위클리 화면 에러 시 (다른 메뉴는 정상 동작)
/po/parse/error.tsx    → PO 파싱 화면 에러 시
/finance/bs/error.tsx  → B&S 화면 에러 시
```

→ **한 화면에서 에러 나도 전체 앱이 죽지 않음.**

---

## 15. Toast / 알림 추상화

### 15.1 Toast 유틸 (sonner 래퍼)

```typescript
// apps/web/src/lib/toast.ts
import { toast } from 'sonner'

export const notify = {
  success: (message: string) => toast.success(message, { duration: 3000 }),
  error: (message: string) => toast.error(message, { duration: 5000 }),
  warning: (message: string) => toast.warning(message, { duration: 4000 }),
  
  /** 되돌리기 가능한 액션 Toast */
  undoable: (message: string, onUndo: () => void) => {
    toast(message, {
      duration: 5000,
      action: { label: '되돌리기', onClick: onUndo },
    })
  },
  
  /** 로딩 → 성공/실패 전환 Toast */
  promise: <T>(
    promise: Promise<T>,
    messages: { loading: string, success: string, error: string }
  ) => toast.promise(promise, messages),
  
  /** 긴 작업 프로그레스 Toast */
  progress: (id: string, message: string, progress: number) => {
    toast(message, { id, description: `${Math.round(progress)}% 완료`, duration: Infinity })
    if (progress >= 100) toast.dismiss(id)
  },
}

// 사용 예시
notify.undoable('수량이 500 → 450으로 변경되었습니다.', async () => {
  await revertOrderQty(orderId, 500)  // 되돌리기 실행
})

notify.promise(confirmPO(poFileId), {
  loading: '위클리에 반영 중...',
  success: 'PO가 위클리에 반영되었습니다.',
  error: '반영 실패. 다시 시도해주세요.',
})
```

---

## 16. Debounce / Throttle

### 16.1 위클리 인라인 편집 Debounce

```typescript
// 셀 편집 시 300ms 후 저장 (연속 타이핑 중에는 대기)
import { useDebouncedCallback } from 'use-debounce'

const debouncedSave = useDebouncedCallback(
  async (orderId: string, field: string, value: any) => {
    const result = await updateOrder(orderId, field, value)
    if (!result.success) notify.error(result.error.message)
  },
  300
)
```

### 16.2 검색 Debounce

```typescript
// 전체 검색 (⌘K) 500ms debounce
const debouncedSearch = useDebouncedCallback(
  async (query: string) => {
    const results = await search(query)
    setResults(results)
  },
  500
)
```

---

## 17. Skeleton / Loading / Empty State

### 17.1 공통 패턴

| 상태 | 표시 | 컴포넌트 |
|------|------|---------|
| **데이터 로딩** | 테이블 스켈레톤 (행 5개 + 깜빡임) | `<TableSkeleton rows={5} />` |
| **액션 실행 중** | 버튼 내 스피너 + 비활성화 | `<Button loading>저장 중...</Button>` |
| **전체 페이지** | 상단 프로그레스바 (NProgress 스타일) | `<PageLoadingBar />` |
| **데이터 없음** | 아이콘 + 안내 메시지 + CTA | `<EmptyState icon="inbox" message="PO가 없습니다" action={<Button>업로드</Button>} />` |
| **에러 상태** | 에러 아이콘 + 메시지 + 재시도 | `<ErrorState message="..." onRetry={refetch} />` |

---

## 18. Keyboard Shortcuts

### 18.1 전역 단축키

| 단축키 | 동작 | 적용 범위 |
|--------|------|---------|
| `⌘K` / `Ctrl+K` | 전체 검색 (Command Palette) | 전역 |
| `⌘S` / `Ctrl+S` | 현재 폼 저장 | 편집 화면 |
| `Esc` | 모달/다이얼로그 닫기 | 전역 |
| `Enter` | 확인/제출 | 다이얼로그 |
| `⌘Z` / `Ctrl+Z` | 마지막 편집 되돌리기 | 위클리 인라인 편집 |

### 18.2 위클리 테이블 네비게이션

| 키 | 동작 |
|----|------|
| `↑↓←→` | 셀 이동 |
| `Enter` | 셀 편집 진입 |
| `Tab` | 다음 셀로 이동 |
| `Esc` | 편집 취소 |
| `⌘A` | 전체 선택 |

→ **엑셀과 유사한 키보드 네비게이션** — CEO 원칙 "기존 방식 최대한 유지"

---

## 19. Undo (되돌리기)

### 19.1 인라인 편집 Undo 스택

```typescript
// apps/web/src/lib/undo-stack.ts

interface UndoEntry {
  orderId: string
  field: string
  oldValue: any
  newValue: any
  timestamp: number
}

const UNDO_TIMEOUT = 5000  // 5초 이내 되돌리기 가능

class UndoStack {
  private stack: UndoEntry[] = []

  push(entry: UndoEntry) {
    this.stack.push(entry)
    // 5초 후 자동 만료
    setTimeout(() => {
      this.stack = this.stack.filter(e => e.timestamp !== entry.timestamp)
    }, UNDO_TIMEOUT)
  }

  async undo(): Promise<boolean> {
    const entry = this.stack.pop()
    if (!entry) return false
    
    await updateOrder(entry.orderId, entry.field, entry.oldValue)
    notify.success('되돌리기 완료')
    return true
  }
}

export const undoStack = new UndoStack()
```

---

## 20. Soft Delete

### 20.1 모든 주요 테이블에 deleted_at 컬럼

```sql
-- D04 테이블에 추가
ALTER TABLE sales_orders ADD COLUMN deleted_at TIMESTAMPTZ DEFAULT NULL;
ALTER TABLE items ADD COLUMN deleted_at TIMESTAMPTZ DEFAULT NULL;
ALTER TABLE business_partners ADD COLUMN deleted_at TIMESTAMPTZ DEFAULT NULL;
-- ... 모든 주요 테이블

-- RLS에서 자동 필터
CREATE POLICY "hide_deleted" ON sales_orders
  FOR SELECT USING (deleted_at IS NULL);

-- 삭제 = deleted_at 설정 (실제 DELETE 아님)
-- INT-002 #11: "ARCHIVED 삭제 금지" → status='ARCHIVED' + deleted_at=NULL (보존)
```

---

## 21. Optimistic Update (낙관적 업데이트)

### 21.1 TanStack Query Mutation

```typescript
// 위클리 인라인 편집 시 즉시 UI 반영 → 실패 시 롤백
const mutation = useMutation({
  mutationFn: (params: { orderId: string, field: string, value: any }) =>
    updateOrder(params.orderId, params.field, params.value),
  
  // 즉시 UI 반영 (서버 응답 전)
  onMutate: async (params) => {
    await queryClient.cancelQueries({ queryKey: ['weekly'] })
    const previous = queryClient.getQueryData(['weekly'])
    
    queryClient.setQueryData(['weekly'], (old: any) => ({
      ...old,
      items: old.items.map((item: any) =>
        item.order_id === params.orderId
          ? { ...item, [params.field]: params.value }
          : item
      ),
    }))
    
    return { previous }
  },
  
  // 실패 시 롤백
  onError: (err, params, context) => {
    queryClient.setQueryData(['weekly'], context?.previous)
    notify.error('저장 실패. 되돌려집니다.')
  },
  
  onSettled: () => {
    queryClient.invalidateQueries({ queryKey: ['weekly'] })
  },
})
```

---

## 22. Batch Operations (일괄 처리)

### 22.1 다건 선택 → 프로그레스

```typescript
// 10건 이상 일괄 처리 시 프로그레스 표시
async function batchProcess(orderIds: string[], action: string) {
  const total = orderIds.length
  const toastId = `batch-${Date.now()}`
  
  for (let i = 0; i < total; i++) {
    await processOne(orderIds[i], action)
    notify.progress(toastId, `${action} 진행 중...`, ((i + 1) / total) * 100)
  }
  
  notify.success(`${total}건 처리 완료`)
}
```

---

## 23. Data Export 공통

### 23.1 Excel / CSV / PDF 내보내기

```typescript
// packages/shared/src/utils/export.ts

/** 현재 테이블 데이터 → Excel */
export async function exportToExcel(
  data: any[],
  columns: { key: string, header: string }[],
  filename: string,
  locale: string
) {
  const XLSX = await import('xlsx')
  
  // 헤더 i18n 적용
  const headers = columns.map(c => t(c.header, locale))
  const rows = data.map(row => columns.map(c => formatExportValue(row[c.key], c.key)))
  
  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows])
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Data')
  XLSX.writeFile(wb, `${filename}_${formatDate(new Date())}.xlsx`)
}

/** 현재 테이블 데이터 → CSV */
export function exportToCSV(data: any[], columns: any[], filename: string) { ... }

/** 현재 테이블 데이터 → PDF */
export async function exportToPDF(data: any[], columns: any[], filename: string, title: string) {
  // @react-pdf/renderer 활용
}
```

---

## 24. Pagination 전략

### 24.1 화면별 전략

| 화면 | 행 수 | 전략 | 구현 |
|------|------|------|------|
| 통합 위클리 | ~18,000 | **가상 스크롤** (전체 로드 + DOM 50행만) | TanStack Virtual |
| PO 수신함 | ~200 | **페이지네이션** (50건/페이지) | cursor 기반 |
| 인보이스 목록 | ~1,000 | **무한 스크롤** | intersection observer |
| 알림 목록 | ~500 | **무한 스크롤** | intersection observer |
| Audit 로그 | ~100,000+ | **서버 페이지네이션** (cursor 필수) | DB cursor |

---

## 25. Feature Flags

### 25.1 DB 테이블

```sql
CREATE TABLE feature_flags (
  flag_key      VARCHAR(50) PRIMARY KEY,      -- 'ai_po_parsing', 'ceo_dashboard_v2'
  is_enabled    BOOLEAN DEFAULT FALSE,
  description   VARCHAR(200),
  target_type   VARCHAR(20) DEFAULT 'ALL',    -- 'ALL', 'ROLE', 'USER', 'PERCENT'
  target_value  JSONB,                         -- {"roles":["admin","mk_order"]} 또는 {"percent":20}
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 초기 플래그
INSERT INTO feature_flags VALUES
  ('ai_po_parsing',      false, 'AI PO 자동 파싱', 'ALL', null),
  ('ai_comment_summary', false, 'MK Comment AI 한국어 요약', 'ROLE', '{"roles":["mk_dev"]}'),
  ('ceo_dashboard_v2',   false, 'CEO 대시보드 v2', 'ROLE', '{"roles":["admin","executive"]}'),
  ('realtime_weekly',    true,  '위클리 실시간 동기화', 'ALL', null);
```

### 25.2 사용

```typescript
// packages/shared/src/utils/feature-flags.ts
export async function isFeatureEnabled(flagKey: string, userContext?: UserContext): Promise<boolean> {
  const flag = await getFlag(flagKey)  // 캐시 조회
  if (!flag || !flag.is_enabled) return false
  
  switch (flag.target_type) {
    case 'ALL': return true
    case 'ROLE': return flag.target_value.roles.includes(userContext?.role)
    case 'USER': return flag.target_value.users.includes(userContext?.userId)
    case 'PERCENT': return Math.random() * 100 < flag.target_value.percent
    default: return false
  }
}

// 화면에서 사용
if (await isFeatureEnabled('ai_po_parsing', ctx)) {
  // AI 파싱 UI 표시
} else {
  // 수동 입력만
}
```

---

## 26. Maintenance Mode

```typescript
// middleware.ts에 추가
const MAINTENANCE_MODE = process.env.MAINTENANCE_MODE === 'true'

if (MAINTENANCE_MODE && !pathname.startsWith('/maintenance') && !pathname.startsWith('/api/health')) {
  return NextResponse.redirect(new URL('/maintenance', req.url))
}

// /maintenance 페이지
// "시스템 점검 중입니다. 04/19(토) 09:00~12:00 예정. 불편을 드려 죄송합니다."
```

---

## 27. 환율 관리

### 27.1 한국수출입은행 Open API 자동 조회

```typescript
// packages/shared/src/utils/exchange-rate.ts

const KOREAEXIM_API_URL = 'https://oapi.koreaexim.go.kr/site/program/financial/exchangeJSON'
const KOREAEXIM_API_KEY = process.env.KOREAEXIM_API_KEY

interface ExchangeRate {
  cur_unit: string    // 'USD'
  deal_bas_r: string  // '1,477.94' (매매 기준율)
  bkpr: string        // '1,477' (장부가격)
}

/** 오늘 환율 조회 (한국수출입은행 API) */
export async function fetchTodayRate(currency: string = 'USD'): Promise<number> {
  // 1. 캐시 확인 (1일 TTL)
  const cached = await redis.get(`exchange_rate:${currency}`)
  if (cached) return parseFloat(cached)
  
  // 2. API 호출
  const today = formatDate(new Date(), 'yyyyMMdd')
  const res = await fetch(
    `${KOREAEXIM_API_URL}?authkey=${KOREAEXIM_API_KEY}&searchdate=${today}&data=AP01`
  )
  const data: ExchangeRate[] = await res.json()
  
  const rate = data.find(r => r.cur_unit === currency)
  if (!rate) throw new Error(`환율 조회 실패: ${currency}`)
  
  const rateValue = parseFloat(rate.deal_bas_r.replace(',', ''))
  
  // 3. 캐시 저장 (24시간)
  await redis.set(`exchange_rate:${currency}`, rateValue.toString(), { ex: 86400 })
  
  // 4. DB에도 이력 저장
  await supabase.from('exchange_rates').upsert({
    date: today,
    currency,
    rate: rateValue,
    source: 'KOREAEXIM',
  })
  
  return rateValue
}

/** 마진 계산 시 환율 자동 적용 */
export async function calculateMargin(
  sellingAmount: number,    // USD
  buyingAmount: number,     // KRW (한국 B&S) 또는 USD (베트남 B&S)
  buyingCurrency: string    // 'KRW' 또는 'USD'
): Promise<{ marginAmount: number, marginPct: number, exchangeRate: number }> {
  let exchangeRate = 1
  let buyingInUSD = buyingAmount
  
  if (buyingCurrency === 'KRW') {
    exchangeRate = await fetchTodayRate('USD')
    buyingInUSD = buyingAmount / exchangeRate
  }
  
  const marginAmount = sellingAmount - buyingInUSD
  const marginPct = sellingAmount > 0 ? (marginAmount / sellingAmount) * 100 : 0
  
  return { marginAmount, marginPct, exchangeRate }
}
```

### 27.2 환율 DB 테이블

```sql
CREATE TABLE exchange_rates (
  date        DATE NOT NULL,
  currency    VARCHAR(3) NOT NULL,     -- 'USD'
  rate        DECIMAL(10,2) NOT NULL,  -- 1477.94
  source      VARCHAR(20) NOT NULL,    -- 'KOREAEXIM' / 'MANUAL'
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (date, currency)
);
```

### 27.3 스케줄러 — 매일 자동 조회

```sql
-- pg_cron: 매일 KST 09:30에 환율 조회 (은행 영업시간 이후)
SELECT cron.schedule('fetch-exchange-rate', '30 0 * * 1-5', -- UTC 00:30 = KST 09:30, 평일만
  $$ SELECT net.http_post('https://erp.solto.biz/api/cron/exchange-rate', '{}') $$
);
```

### 27.4 환율 조회 실패 대응

```
평일 09:30 → 한국수출입은행 API 호출
  → 성공: 캐시 + DB 저장
  → 실패 (공휴일/점검):
    1차: 30분 후 재시도
    2차: 실패 시 → 전일 환율 사용 + 관리자 알림
    → 관리자가 수동 입력 가능 (source='MANUAL')
```

---

## 28. Notification Dispatcher (알림 분배기)

### 28.1 알림 생성 → 채널별 분배

```typescript
// packages/shared/src/utils/notification-dispatcher.ts

interface NotificationPayload {
  userId: string
  type: string              // 'SYSTEM' | 'ANOMALY' | 'APPROVAL' | 'TASK'
  category: string          // 'pi_overdue' | 'nc_detected' | ...
  title: string
  body: string
  link?: string
  severity?: 'CRITICAL' | 'WARNING' | 'INFO'
}

export async function dispatchNotification(payload: NotificationPayload) {
  const user = await getUserProfile(payload.userId)
  const settings = user.notification_settings || { inapp: true, email: false, kakao: false }
  
  // 1. 인앱 알림 (항상)
  await supabase.from('notifications').insert({
    user_id: payload.userId,
    type: payload.type,
    category: payload.category,
    title: payload.title,
    body: payload.body,
    link: payload.link,
    metadata: { severity: payload.severity },
  })
  
  // 2. 이메일 (사용자 설정 + 심각도)
  if (settings.email || payload.severity === 'CRITICAL') {
    await sendEmail({
      to: user.email,
      subject: `[솔토 ERP] ${payload.title}`,
      body: payload.body,
    })
  }
  
  // 3. 카카오톡 (사용자 동의 + 심각도)
  if (settings.kakao && user.phone) {
    await sendKakaoNotification(user.phone, payload.category, {
      title: payload.title,
      body: payload.body,
    })
  }
}
```

---

## 29. Email Template Engine

### 29.1 PI/인보이스 이메일 템플릿

```typescript
// packages/shared/src/templates/email-templates.ts

export function getPIEmailTemplate(data: {
  spName: string
  contactName: string
  poNumber: string
  totalQty: number
  totalAmount: number
  piPdfUrl: string
}, locale: string): { subject: string, body: string } {
  if (locale === 'ko') {
    return {
      subject: `[SOLTO] Proforma Invoice - ${data.poNumber}`,
      body: `Dear ${data.contactName},\n\nPlease find attached Proforma Invoice for PO# ${data.poNumber}.\n\nTotal: ${data.totalQty}m / USD ${data.totalAmount.toFixed(2)}\n\nBest regards,\nSolto Industries Co., Ltd.`,
    }
  }
  // en, vi 등
}
```

---

## 30. 인보이스/STPO 번호 채번기

### 30.1 동시성 안전 채번 (DB Sequence)

```sql
-- 인보이스 번호 시퀀스 (연도별 리셋)
CREATE SEQUENCE inv_k_seq START 1;  -- K코드
CREATE SEQUENCE inv_v_seq START 1;  -- V코드
CREATE SEQUENCE inv_g_seq START 1;  -- G코드
CREATE SEQUENCE inv_0_seq START 1;  -- 0코드
CREATE SEQUENCE stpo_seq START 1;   -- STPO

-- 채번 함수
CREATE OR REPLACE FUNCTION generate_invoice_number(inv_type TEXT)
RETURNS TEXT AS $$
DECLARE
  year_prefix TEXT;
  seq_val INT;
BEGIN
  year_prefix := TO_CHAR(NOW(), 'YY');  -- '26'
  
  CASE inv_type
    WHEN 'K' THEN seq_val := nextval('inv_k_seq');
    WHEN 'V' THEN seq_val := nextval('inv_v_seq');
    WHEN 'G' THEN seq_val := nextval('inv_g_seq');
    WHEN '0' THEN seq_val := nextval('inv_0_seq');
  END CASE;
  
  RETURN 'ST-' || year_prefix || '-' || inv_type || LPAD(seq_val::TEXT, 4, '0');
  -- 결과: ST-26-K0108, ST-26-V0187, ST-26-G0023
END;
$$ LANGUAGE plpgsql;
```

---

## 31. 전체 공통 로직 체크리스트 (39개)

구현 시 모든 Server Action/API에 적용해야 하는 항목:

| # | 카테고리 | 항목 | 구현 방식 | 적용 범위 |
|---|--------|------|---------|---------|
| **인프라** | | | | |
| 1 | 인증 | **인증 체크** | getUserContext() | 전 API |
| 2 | 권한 | **역할/브랜드 권한** | createAction 래퍼 | 전 Server Action |
| 3 | 보안 | **CSP + 보안 헤더** | next.config.js | 전역 |
| 4 | 보안 | **CORS** | middleware.ts | 외부 API |
| 5 | 모니터링 | **Sentry 에러 보고** | @sentry/nextjs | 전 API |
| 6 | 로깅 | **Structured Logging** | Pino JSON 로그 | 전 서버 코드 |
| 7 | 캐시 | **Redis 캐싱** | Upstash (TTL별) | 마스터/코드/i18n |
| 8 | 환경 | **환경 변수 관리** | .env.local/.prod | 전역 |
| 9 | 운영 | **Maintenance Mode** | middleware.ts 환경변수 | 전역 |
| 10 | 배포 | **Feature Flags** | feature_flags 테이블 | Phase별 기능 온/오프 |
| **데이터** | | | | |
| 11 | 검증 | **입력값 검증 (Zod)** | Zod 스키마 | 전 write API |
| 12 | 검증 | **code_master 유효성** | validateCode() | 모든 코드 필드 |
| 13 | 검증 | **이상 감지** | anomaly_rules 체크 | 위클리/인보이스/B&S |
| 14 | 감사 | **Audit 로그** | DB 트리거 + 앱 레벨 | 전 write API |
| 15 | 삭제 | **Soft Delete** | deleted_at + RLS | 전 주요 테이블 |
| 16 | 동시성 | **Optimistic Locking** | updated_at WHERE절 | 인라인 편집 |
| 17 | 실시간 | **Realtime 구독** | Supabase Realtime | 위클리/출하/알림 |
| 18 | 채번 | **인보이스/STPO 채번** | DB Sequence | 인보이스/STPO 생성 |
| 19 | 환율 | **자동 환율 조회** | 한국수출입은행 API | B&S 마진 계산 |
| 20 | 페이징 | **Pagination 전략** | 가상스크롤/커서/무한 | 화면별 |
| **API/응답** | | | | |
| 21 | 포맷 | **표준 응답 포맷** | ActionResult<T> | 전 Server Action |
| 22 | 에러 | **에러 코드 체계** | AppError + 코드맵 | 전 API |
| 23 | 에러 | **Error Boundary** | 화면별 error.tsx | 전 페이지 |
| 24 | 일괄 | **Batch Operations** | 프로그레스 Toast | 다건 처리 |
| 25 | 내보내기 | **Data Export** | Excel/CSV/PDF | 전 테이블 화면 |
| **UX** | | | | |
| 26 | 알림 | **Toast 추상화** | sonner 래퍼 (되돌리기 포함) | 전 화면 |
| 27 | 알림 | **Notification Dispatcher** | 인앱+이메일+카카오톡 | 전 알림 |
| 28 | 입력 | **Debounce/Throttle** | 300ms 편집 / 500ms 검색 | 위클리/검색 |
| 29 | 입력 | **Keyboard Shortcuts** | ⌘K/⌘S/⌘Z/방향키 | 전역+위클리 |
| 30 | 입력 | **Undo 스택** | 5초 내 되돌리기 | 위클리 인라인 |
| 31 | 상태 | **Optimistic Update** | TanStack Query mutation | 인라인 편집 |
| 32 | 상태 | **Skeleton/Loading/Empty** | 공통 컴포넌트 | 전 화면 |
| **공통 유틸** | | | | |
| 33 | 포맷 | **통화 포매터** | formatCurrency (USD/KRW/VND) | 전 금액 표시 |
| 34 | 포맷 | **날짜/시간 포매터** | formatLocalDateTime (타임존) | 전 날짜 표시 |
| 35 | 포맷 | **숫자/수량 포매터** | formatNumber/formatQuantity | 전 숫자 표시 |
| 36 | 포맷 | **상대 시간** | formatRelativeTime ("3시간 전") | 알림/활동 |
| 37 | 파일 | **파일 업로드 검증** | 타입/크기 체크 | PO/프로필/테스트 |
| 38 | 국제화 | **i18n** | next-intl + DB + 캐시 | 전 UI + 에러 |
| 39 | 스케줄 | **스케줄러** | pg_cron / Edge Function | 알림/환율/리포트 |
| 40 | 테이블 | **ERP 데이터 테이블 표준** (§32) | TanStack Table v8 + Virtual + 필터빌더 + 우클릭 + 인라인편집 | 위클리/B&S/PI 등 11개 화면 |

---

## 32. ERP 데이터 테이블 공통 표준 (TanStack Table 기반)

> **목적**: 위클리·B&S·물품대·PI·STPO·트라이얼 등 **모든 테이블 화면에서 동일한 사용자 경험**을 제공한다.
> **기반**: TanStack Table v8 + TanStack Virtual v3 (이미 프로젝트 설치됨)
> **참조**: D08 통합 위클리, D09 §3 위클리 §3.7~3.10, INT-010

### 32.1 설계 원칙

| 원칙 | 설명 |
|------|------|
| **엑셀 사용자 친화** | 20년 엑셀 사용자가 어색함 없이 쓸 수 있도록 (Ctrl+C, Tab, 방향키, 더블클릭) |
| **공통 컴포넌트** | `<ErpDataTable>` 1개로 모든 화면 통일. 화면별 컬럼/이벤트만 주입 |
| **권한 통합** | RBAC와 자동 연동 — 마진/가격 컬럼 가시성 자동 마스킹 |
| **상태 영속화** | 필터/정렬/뷰 → URL(nuqs) + 사용자 프리셋(DB) 양방향 동기화 |
| **점진적 향상** | MVP → Phase 2~4 순차 도입 (모두 한번에 X) |

### 32.2 기능 6대 영역

#### A. 데이터 조작 (필수, MVP)

| 기능 | 구현 | 키보드 |
|------|------|--------|
| **정렬** | TanStack `getSortedRowModel`. 헤더 클릭 1→2→3회 = 오름/내림/해제 | — |
| **다중 정렬** | Shift+헤더 클릭 — 1순위, 2순위 표시 | Shift+클릭 |
| **글로벌 검색** | `globalFilter` 상태 + 디바운스 300ms | Ctrl/⌘+F (집중) |
| **페이지네이션 / 가상 스크롤** | `@tanstack/react-virtual` — 18,000행을 50 DOM 노드로 처리 | Page Up/Down |

#### B. 필터 시스템 (커스텀 빌더)

```
┌─ 활성 필터 칩 ───────────────────────────────────────────────┐
│ [브랜드: MK ✕] [컬러: BLACK,NAVY ✕] [잔여>0 ✕]  [모두 초기화] │
└─ 필터 추가 팝오버 ───────────────────────────────────────────┘

필드 타입별 연산자:
- 텍스트: equals, not_equals, contains, starts_with, is_empty
- 숫자: =, ≠, >, <, ≥, ≤, between
- 날짜: on, before, after, between, today, this_week, last_n_days
- 불리언: true, false
- 다중선택: in, not_in
```

**구현 방식**:
- TanStack `columnFilters` + 커스텀 `<FilterBuilder>` 컴포넌트
- 컬럼 메타데이터: `{ filterType: 'text' | 'number' | 'date' | 'boolean' | 'multi-select', options?: [...] }`
- 활성 필터 칩 = 시각적 피드백 + 1클릭 제거

#### C. 뷰 커스터마이징

| 기능 | 구현 |
|------|------|
| **컬럼 가시성** 토글 | 컬럼 설정 패널 (이미 구현, 보강) |
| **컬럼 순서 DnD** | `@dnd-kit/sortable` + `columnOrder` state |
| **컬럼 핀닝** (좌/우 고정) | TanStack `columnPinning` + CSS `position: sticky` |
| **컬럼 리사이징** | TanStack `columnResizing` — 헤더 경계 드래그 |
| **컬럼 그룹** (Header Groups) | "수량" 그룹 = order/shipped/open 3개 묶음 |
| **저장된 뷰 (Preset)** | INT-010 통합 — `user_profiles.ui_settings.weekly_presets[]` |

#### D. 행 인터랙션 (ERP의 핵심)

| 기능 | 구현 | 트리거 |
|------|------|--------|
| **체크박스 다중 선택** | TanStack `rowSelection` | 클릭 / Shift+클릭(범위) |
| **인라인 편집** | 셀 더블클릭 → input 모드. Enter=저장, Esc=취소 | 더블클릭 / Enter |
| **우클릭 컨텍스트 메뉴** | 별도 컴포넌트 `<RowContextMenu>` (D09 §3.8) | 우클릭 |
| **호버 액션** | 행 마우스오버 시 우측 끝 "···" 또는 빠른 액션 노출 | hover |
| **행 더블클릭 → 상세** | 일반적으로 상세 화면 또는 인라인 편집 모드 진입 | 더블클릭 |
| **키보드 내비게이션** | ↑↓=행, Tab/Shift+Tab=셀, Enter=편집, Esc=취소 | 키보드 |
| **행 확장 (Master-Detail)** | TanStack `getExpandedRowModel` — 분할 출고 자식 행 | ▶ 클릭 |

**우클릭 메뉴 표준 항목** (D09 §3.8 기준):
```
┌── 컨텍스트 메뉴 ───────────────────┐
│  📄 상세 보기                       │
│  ✏️  수정                           │
│  ──────────────────────             │
│  📋 PI 생성     [Ctrl+P]            │
│  🏭 STPO 생성   [Ctrl+S]            │
│  🚢 출하 등록   [Ctrl+H]            │
│  ──────────────────────             │
│  🕐 변경 이력                       │
│  🔍 같은 SP 전체 보기                │
│  📋 행 복사     [Ctrl+C]            │
│  📥 Excel로 내보내기                │
└────────────────────────────────────┘
```

#### E. 엑셀 친화 기능 (가장 ERP 사용자가 원하는 것)

| 기능 | 구현 |
|------|------|
| **셀 영역 선택** (드래그) | 마우스 드래그로 시작-끝 셀 박싱 |
| **Ctrl+C 복사** | 선택 영역을 TSV로 클립보드 — 엑셀에 그대로 붙여넣기 가능 |
| **Ctrl+V 붙여넣기** | TSV 클립보드 데이터를 셀에 붙여넣기 (편집 권한 체크) |
| **Fill Down** (Ctrl+D) | 위 셀 값으로 아래 셀 자동 채우기 |
| **엑셀 내보내기** | xlsx 라이브러리 — 현재 필터/정렬 반영 |
| **엑셀 가져오기** | 양식 파일 업로드 → 미리보기 → 검증 → 일괄 입력 |

#### F. 시각적 도움 / 협업

| 기능 | 구현 |
|------|------|
| **조건부 서식** | 컬럼 메타 `cellClassName: (row) => string` (예: 잔여>0 = orange) |
| **집계 행** (Footer) | TanStack `getFacetedRowModel` — 합계/평균/카운트 |
| **그룹핑** (Group by) | `getGroupedRowModel` — "공장별로 묶기" → 접기/펼치기 |
| **얼룩말 줄무늬** | CSS `:nth-child(even)` (이미 적용) |
| **링크 셀** | INV# 셀 클릭 → 인보이스 화면 점프 |
| **변경 이력** | 우클릭 → "변경 이력" → `order_events` 조회 패널 |
| **셀 코멘트** | 우클릭 → "코멘트 추가" — `cell_comments` 테이블 (선택) |
| **Realtime 동기화** | Supabase Realtime — 다른 사용자 편집 시 행 강조 + 토스트 |
| **URL 상태** | `nuqs`로 필터/정렬/검색을 URL 쿼리스트링 동기화 (공유 가능) |

### 32.3 공통 컴포넌트 API 설계

```typescript
// packages/ui/src/components/erp-data-table.tsx
import { ColumnDef } from '@tanstack/react-table'

export interface ErpColumnDef<T> extends ColumnDef<T> {
  /** 필터 타입 (자동 빌더용) */
  filterType?: 'text' | 'number' | 'date' | 'boolean' | 'multi-select'
  filterOptions?: { value: string; label: string }[]
  /** 권한별 가시성 */
  visibleFor?: (ctx: UserContext) => boolean
  /** 인라인 편집 가능 여부 */
  editable?: boolean | ((row: T, ctx: UserContext) => boolean)
  /** 셀 단위 조건부 클래스 */
  cellClassName?: (row: T) => string
}

export interface ErpDataTableProps<T> {
  data: T[]
  columns: ErpColumnDef<T>[]

  /** 페이지네이션 */
  pagination?: { pageSize?: number } | 'virtual'  // virtual = 가상 스크롤

  /** 행 클릭/더블클릭 동작 */
  onRowClick?: (row: T) => void
  onRowDoubleClick?: (row: T) => void

  /** 우클릭 컨텍스트 메뉴 항목 */
  contextMenu?: ContextMenuItem<T>[]

  /** 인라인 편집 시 저장 콜백 */
  onCellEdit?: (row: T, columnKey: string, newValue: unknown) => Promise<void>

  /** 벌크 액션 (체크박스 선택 시 활성) */
  bulkActions?: BulkAction<T>[]

  /** 저장된 뷰 (프리셋) */
  preset?: WeeklyPreset
  onPresetChange?: (preset: WeeklyPreset) => void

  /** Realtime 채널 (선택) */
  realtimeChannel?: string

  /** URL 상태 동기화 (nuqs) */
  syncUrl?: boolean

  /** 빈 상태 */
  emptyState?: { icon?: LucideIcon; title: string; description?: string }
}
```

### 32.4 도입 우선순위 (위클리 기준)

| Phase | 기간 | 기능 |
|-------|------|------|
| **MVP** (1주) | 즉시 | TanStack 마이그레이션 · 정렬 · 필터 빌더 + 활성 칩 · 우클릭 메뉴 · 호버 액션 · URL 상태 |
| **Phase 2** (2주) | 직후 | 인라인 편집 · 키보드 내비게이션 · 가상 스크롤 · 컬럼 DnD/리사이징 |
| **Phase 3** (2주) | 후속 | 셀 복사/붙여넣기 · 변경 이력 패널 · Realtime · 엑셀 가져오기 |
| **Phase 4** (선택) | 추후 | 그룹핑(Group by) · 셀 코멘트 · Fill Down · 셀 영역 선택 |

### 32.5 적용 화면 매트릭스

| 화면 | 정렬 | 필터 빌더 | 인라인 편집 | 우클릭 | 가상스크롤 | Realtime |
|------|:---:|:------:|:--------:|:----:|:--------:|:------:|
| 통합 위클리 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| PI 관리 | ✅ | ✅ | — | ✅ | — | — |
| 출하 스케줄 | ✅ | ✅ | ✅ (패킹) | ✅ | — | ✅ |
| 인보이스 | ✅ | ✅ | — | ✅ | — | — |
| B&S | ✅ | ✅ | ✅ (결재만) | ✅ | — | — |
| 물품대 | ✅ | ✅ | ✅ (입금) | ✅ | — | — |
| 컬러 트라이얼 | ✅ | ✅ | ✅ | ✅ | — | — |
| 테스트 결과 | ✅ | ✅ | — | — | — | — |
| NC 관리 | ✅ | ✅ | — | ✅ | — | — |
| ML 관리 | ✅ | ✅ | ✅ (리컬러) | ✅ | — | — |
| 마스터 (items/SP/colors/prices) | ✅ | ✅ | ✅ | ✅ | — | — |

### 32.6 구현 가이드

**1. TanStack Table 마이그레이션 단계**:
```typescript
// 1. useReactTable 훅 도입
const table = useReactTable({
  data, columns,
  getCoreRowModel: getCoreRowModel(),
  getSortedRowModel: getSortedRowModel(),
  getFilteredRowModel: getFilteredRowModel(),
  state: { sorting, columnFilters, columnOrder, columnVisibility, rowSelection },
  onSortingChange: setSorting,
  // ... etc
})

// 2. 헤더에 정렬 핸들러
<th onClick={header.column.getToggleSortingHandler()}>
  {flexRender(header.column.columnDef.header, header.getContext())}
  {{ asc: ' ↑', desc: ' ↓' }[header.column.getIsSorted() as string] ?? null}
</th>

// 3. 행은 그대로
{table.getRowModel().rows.map(row => ... )}
```

**2. 필터 빌더 컴포넌트 구조**:
```
<FilterBuilder>
  <ActiveFilterChips filters={columnFilters} onRemove={removeFilter} />
  <Popover>
    <FieldSelector />
    <OperatorSelector dependsOn={fieldType} />
    <ValueInput dependsOn={fieldType} />
  </Popover>
</FilterBuilder>
```

**3. 우클릭 메뉴**:
- shadcn/ui의 `<ContextMenu>` 활용
- 행 우클릭 → `event.preventDefault()` → 메뉴 표시

**4. URL 상태 동기화 (nuqs)**:
```typescript
import { useQueryStates, parseAsString, parseAsArrayOf } from 'nuqs'

const [filters, setFilters] = useQueryStates({
  brand: parseAsArrayOf(parseAsString),
  status: parseAsArrayOf(parseAsString),
  search: parseAsString,
})
```

### 32.7 권한 통합

데이터 테이블 컴포넌트가 `UserContext`를 받아서 자동으로 처리:

```typescript
// 마진 컬럼은 CEO/경리만
{ key: 'margin_pct', visibleFor: ctx => ctx.canViewMargin }

// 가격은 권한별 마스킹
{ key: 'selling_price', visibleFor: ctx => ctx.canViewSellingPrice }

// 인라인 편집은 자기 브랜드만
{ key: 'confirmed_xmill', editable: (row, ctx) => ctx.allowedBrands.includes(row.brand) }
```

### 32.8 사용 예시 (위클리)

```typescript
<ErpDataTable
  data={orders}
  columns={WEEKLY_COLUMNS}
  pagination="virtual"
  syncUrl
  realtimeChannel="sales_orders"
  preset={currentPreset}
  onPresetChange={savePreset}

  onRowDoubleClick={(order) => router.push(`/weekly/${order.order_id}`)}

  contextMenu={[
    { label: '상세 보기', icon: FileText, onClick: (row) => ... },
    { label: '수정', icon: Edit, onClick: (row) => ... },
    { divider: true },
    { label: 'PI 생성', icon: Receipt, shortcut: 'Ctrl+P', onClick: (rows) => ... },
    { label: 'STPO 생성', icon: Factory, shortcut: 'Ctrl+S', onClick: (rows) => ... },
    { divider: true },
    { label: '변경 이력', icon: History, onClick: (row) => ... },
    { label: 'Excel로 내보내기', icon: Download, onClick: (rows) => ... },
  ]}

  onCellEdit={async (row, key, value) => {
    await updateOrder({ order_id: row.order_id, [key]: value })
  }}

  bulkActions={[
    { label: '일괄 수정', onClick: (rows) => openBulkEditDialog(rows) },
    { label: 'PI 생성', onClick: (rows) => generatePI(rows) },
  ]}
/>
```

---

## 이 문서의 출처

| 영역 | 근거 |
|------|------|
| 미들웨어 | 기존 middleware.ts + D03 역할 매트릭스 |
| RBAC | 기존 rbac.ts 확장 + D03 §5 필드 가시성 |
| Audit | D04 audit_log 테이블 + INT-001("잘못된 걸 찾는 게 핵심") |
| Sentry | 프로덕션 에러 모니터링 표준 |
| Logging | [Pino + JSON 구조화 로그](https://blog.arcjet.com/structured-logging-in-json-for-next-js/) |
| 보안 | CSP/CORS — 웹 보안 표준 |
| Error Boundary | [React 19 Error Boundaries](https://weblogtrips.com/programming-languages/web-development/react-suspense-error-boundaries-modern-guide-2026/) |
| Debounce | [TanStack Pacer](https://tanstack.com/pacer/latest/docs/guides/debouncing) 검토 |
| Soft Delete | [Supabase 공식 가이드](https://supabase.com/docs/guides/troubleshooting/soft-deletes-with-supabase-js) |
| Feature Flags | [Next.js + Supabase Feature Flags](https://www.freecodecamp.org/news/how-to-build-a-production-ready-feature-flag-system-with-nextjs-and-supabase/) |
| 환율 | [한국수출입은행 Open API](https://oapi.koreaexim.go.kr) — 무료, 매일 환율 제공 |
| 타임존 | S07(KR UTC+9 / VN UTC+7), INT-002 #17(VN 영문UI) |
| 포매터 | 기존 format.ts 확장 + S05(KRW/USD) |
| 캐싱 | D04a code_master + Upstash Redis |
| Realtime | Supabase Realtime + D09 Screen 03(위클리 동시편집) |
| 동시성 | Optimistic Locking + TanStack Query optimistic mutations |
| 스케줄러 | D05 Phase 1(PI 3일, 미수금 60일, 환율 조회) |
| 채번 | D04 invoices + production_orders 번호 체계 |
| 알림 | D09 Screen 18(알림 센터) + 카카오톡 알림톡 API |

---

## 🆕 2026-04-27 인증·이메일·i18n 인프라 보완

### 이메일 인프라 — Supabase Auth 내장 SMTP 재활용

**패턴**: 자체 메일 서비스(Resend/SendGrid) 도입 대신 Supabase Auth가 이미 사용 중인 SMTP를 활용.

| 설정 | 값 |
|------|-----|
| SMTP host | `smtp.naver.com` |
| SMTP port | `465` (SSL/TLS) |
| OTP length | 6자리 |
| OTP expiry | 600초 (10분) |
| Rate limit | 동일 이메일 60초 |

**구현**:
- 발송: `supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: '${SITE_URL}/auth/callback' } })`
- 검증 (코드 입력): `supabase.auth.verifyOtp({ email, token, type: 'email' })`
- 검증 (매직링크): `/auth/callback`이 `verifyOtp({ token_hash, type })` 처리

**장점**: SMTP가 비밀번호 재설정에 이미 작동 중 → 추가 인프라 비용/관리 없음. 자체 추상화 (`apps/web/src/lib/email.ts`)는 미래 전환 대비용으로만 유지 (현재 console mode).

**Supabase Auth 설정** (Management API로 적용):
- `site_url`: 프로덕션 도메인
- `uri_allow_list`: 콜백/리셋 URL 화이트리스트 (preview 빌드 와일드카드 포함)
- `mailer_otp_length: 6`, `mailer_otp_exp: 600`
- Magic Link 템플릿: `{{ .Token }}` (6자리 박스) + `{{ .ConfirmationURL }}` (버튼) 모두 포함

**환경변수**:
| 키 | 용도 |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | 매직링크 redirect 도메인. 미설정 시 요청 origin 폴백 |
| `EMAIL_PROVIDER` | `console`(기본 dev) / `resend`(미래 전환 시) |
| `RESEND_API_KEY` | Resend 사용 시 |

### MFA 쿠키 모델

| 쿠키 | scope | 수명 | 용도 |
|------|-------|------|------|
| Supabase Auth 세션 | httpOnly | 1시간 (refresh) | 인증 |
| `solto.mfa_verified` | httpOnly, sameSite=lax | 세션 (브라우저 종료 시 만료) | MFA 통과 표시 — 매 로그인마다 재검증 |
| `solto.locale` | not httpOnly | 1년 | 언어 |

### 미들웨어 분기 (개정)

```
1. 세션 없음 → /login (redirect 쿼리 보존)
2. is_active=false → /pending
3. mfa_setup_completed_at IS NULL && mfa_enrolled → /mfa/setup     (첫 로그인 onboarding)
4. mfa_enrolled && !mfa_verified 쿠키 → /mfa/verify                  (정상 검증)
5. !mfa_enrolled && mfa_required → /mfa/setup                       (관리자 강제 + 미등록)
6. 정상 진행
```

### i18n 캐시 전략

**다층 캐시**:
```
[브라우저] ─ next-intl 클라이언트 (RSC/SSR 통해 받은 messages)
[서버 인스턴스] ─ db-messages.ts: Map<Locale, {version, loadedAt, messages}>
                  TTL 5분 + bumpI18nVersion()으로 강제 무효화
[DB] ─ i18n_terms (1014+ rows)
[폴백] ─ apps/web/src/messages/{en,ko,vi,zh_cn}.json (DB 실패 시)
```

**무효화 트리거**:
- `/admin/i18n` 편집/저장 → `bumpI18nVersion()` + `revalidatePath('/', 'layout')`
- 명시적 "캐시 초기화" 버튼

**중요 — Supabase JS 1000행 제한**: 모든 `.select()`에 `.range(from, from+999)` 페이지네이션 필수. 1000개 초과 시 silently 누락. 영향:
- `apps/web/src/i18n/db-messages.ts:loadFromDb`
- `apps/web/scripts/seed-i18n.mjs:fill mode`

### 시드 스크립트 정책

`apps/web/scripts/seed-i18n.mjs` 두 모드:
- `--mode=fill` (기본, **운영 안전**): 신규 키 INSERT + 기존 행의 NULL 번역 채움. admin 편집 보존.
- `--mode=overwrite` (위험, **초기 부트스트랩만**): JSON 값으로 모든 행 덮어쓰기.

**워크플로**:
```
개발자 새 키 추가
  → JSON 파일 편집 (apps/web/src/messages/*.json)
  → seed-i18n.mjs --mode=fill (배포 후크 또는 수동)
  → DB 갱신 (admin 편집 안전)
  → bumpI18nVersion (선택) → 즉시 캐시 무효화
```
