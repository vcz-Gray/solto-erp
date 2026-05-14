/**
 * Audit Log 헬퍼 — D10 §2 표준
 *
 * 모든 비즈니스 변경(INSERT/UPDATE/DELETE)은 이 함수로 기록.
 * Server Actions에서 호출 — createAction wrapper에서 자동 호출 가능.
 */

import 'server-only'
import { createServiceRoleClient } from '@solto/supabase/admin'

export interface AuditEntry {
  table_name: string
  record_id: string
  action: 'INSERT' | 'UPDATE' | 'DELETE' | 'EXECUTE' | 'SPLIT' | 'UNSPLIT'
  user_id?: string | null
  before?: Record<string, unknown> | null
  after?: Record<string, unknown> | null
  comment?: string
  metadata?: Record<string, unknown>
}

/**
 * audit_log에 1건 기록.
 * 실패해도 비즈니스 로직은 진행 (로깅 실패가 사용자 액션을 막지 않음).
 */
export async function logAudit(entry: AuditEntry): Promise<void> {
  try {
    const sb = createServiceRoleClient()
    // audit_log 스키마: changed_fields JSONB에 {before, after, comment, metadata} 통합 저장
    const changed_fields = {
      ...(entry.before !== undefined ? { before: entry.before } : {}),
      ...(entry.after !== undefined ? { after: entry.after } : {}),
      ...(entry.comment ? { comment: entry.comment } : {}),
      ...(entry.metadata ? { metadata: entry.metadata } : {}),
    }
    await sb.from('audit_log').insert({
      table_name: entry.table_name,
      record_id: entry.record_id,
      action: entry.action,
      user_id: entry.user_id ?? null,
      changed_fields: changed_fields as never,
    })
  } catch (err) {
    console.error('[audit] logAudit failed:', err)
  }
}

/**
 * order_events에 1건 기록 — 위클리 변경 이력 패널에 표시되는 사용자 친화 이벤트.
 * audit_log와 별개 — audit_log는 모든 테이블 무차별, order_events는 SO 한정 + UI 표시용.
 */
export interface OrderEvent {
  order_id: string
  event_type: 'CREATED' | 'UPDATED' | 'STATUS_CHANGED' | 'PI_ISSUED' | 'PI_EMAIL_SENT' | 'PI_CANCELLED' | 'STPO_CREATED' | 'CANCELLED' | 'CONFIRMED' | 'SHIPPED_WITHOUT_STD' | 'SPLIT' | 'UNSPLIT'
  user_id?: string | null
  from_status?: string | null
  to_status?: string | null
  field_changes?: { field: string; from: unknown; to: unknown }[] | null
  notes?: string | null
  metadata?: Record<string, unknown>
}

export async function logOrderEvent(ev: OrderEvent): Promise<void> {
  try {
    const sb = createServiceRoleClient()
    await sb.from('order_events').insert({
      order_id: ev.order_id,
      event_type: ev.event_type,
      user_id: ev.user_id ?? null,
      from_status: ev.from_status ?? null,
      to_status: ev.to_status ?? null,
      field_changes: (ev.field_changes ?? null) as never,
      notes: ev.notes ?? null,
      metadata: (ev.metadata ?? null) as never,
    })
  } catch (err) {
    console.error('[audit] logOrderEvent failed:', err)
  }
}
