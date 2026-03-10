# Design Document — SPEC-03 PI 자동 생성 + 이메일 발송

## Overview

PI(Proforma Invoice) 자동 생성 및 발송 모듈. OrderLine에서 pi_sent=false인 건을 업체별로 그룹핑하여 PI 문서를 생성하고, 미리보기 후 이메일 발송. 발송 완료 시 pi_sent=true 자동 업데이트.

## Architecture

### 데이터 흐름

```
order_lines (pi_sent=false)
  → 업체별 그룹핑 (supplier_name + brand)
  → PI 문서 생성 (PDF/Excel)
  → pi_documents + pi_document_lines 저장
  → 미리보기 확인
  → 이메일 발송 (Gmail API placeholder)
  → pi_send_logs 기록
  → order_lines.pi_sent = true 업데이트
```

### DB 스키마

#### pi_documents 테이블

```sql
CREATE TABLE pi_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pi_number VARCHAR(100) UNIQUE NOT NULL,
  supplier_id UUID REFERENCES suppliers(id),
  season_id UUID REFERENCES seasons(id),
  brand VARCHAR(10) NOT NULL CHECK (brand IN ('MK','COACH','KS')),
  document_format VARCHAR(10) DEFAULT 'PDF' CHECK (document_format IN ('PDF','EXCEL','BOTH')),
  file_path TEXT,
  total_lines INTEGER DEFAULT 0,
  total_quantity DECIMAL(12,2) DEFAULT 0,
  total_amount DECIMAL(15,2) DEFAULT 0,
  currency VARCHAR(3) DEFAULT 'USD',
  payment_terms VARCHAR(200),
  status VARCHAR(20) DEFAULT 'DRAFT' CHECK (status IN ('DRAFT','CONFIRMED','SENT','RESENT')),
  confirmed_by UUID REFERENCES auth.users(id),
  confirmed_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id),
  deleted_at TIMESTAMPTZ
);
```

#### pi_document_lines 테이블

```sql
CREATE TABLE pi_document_lines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pi_document_id UUID NOT NULL REFERENCES pi_documents(id) ON DELETE CASCADE,
  order_line_id UUID NOT NULL REFERENCES order_lines(id),
  line_number INTEGER NOT NULL,
  product_name VARCHAR(200),
  color_name VARCHAR(100),
  quantity DECIMAL(12,2) NOT NULL,
  unit VARCHAR(5) DEFAULT 'YD',
  unit_price DECIMAL(10,4),
  line_total DECIMAL(15,2) GENERATED ALWAYS AS (quantity * unit_price) STORED,
  po_number VARCHAR(100),
  delivery_date DATE,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(pi_document_id, order_line_id)
);
```

#### pi_send_logs 테이블

```sql
CREATE TABLE pi_send_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pi_document_id UUID NOT NULL REFERENCES pi_documents(id),
  recipient_email VARCHAR(255),
  email_subject VARCHAR(500),
  email_body_template VARCHAR(50) DEFAULT 'default',
  gmail_message_id VARCHAR(200),
  send_status VARCHAR(20) DEFAULT 'PENDING' CHECK (send_status IN ('PENDING','SENT','FAILED','BOUNCED')),
  error_message TEXT,
  sent_at TIMESTAMPTZ,
  sent_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT now()
);
```

### 타입 정의 (packages/shared/src/types/pi.ts)

```typescript
export type PIStatus = 'DRAFT' | 'CONFIRMED' | 'SENT' | 'RESENT';
export type PIDocumentFormat = 'PDF' | 'EXCEL' | 'BOTH';
export type PISendStatus = 'PENDING' | 'SENT' | 'FAILED' | 'BOUNCED';

export interface PIDocument { ... }
export interface PIDocumentLine { ... }
export interface PISendLog { ... }
export interface PITargetGroup { ... }  // 업체별 그룹핑 결과
export interface PIFilters { ... }
export interface PIDocumentDetail extends PIDocument { ... }
```

### Server Actions (apps/web/src/actions/pi.ts)

| Action                                     | 설명                                |
| ------------------------------------------ | ----------------------------------- |
| getPITargets(filters)                      | PI 미발송 대상 조회 (업체별 그룹핑) |
| createPI(supplierId, orderLineIds, format) | PI 문서 생성                        |
| getPIDocuments(filters)                    | PI 이력 목록 조회                   |
| getPIDocument(piId)                        | PI 상세 조회                        |
| confirmAndSendPI(piId)                     | PI 확인 + 이메일 발송               |
| resendPI(piId, mode)                       | PI 재발송                           |
| getPISendLogs(filters)                     | 발송 로그 조회                      |
| createBatchPI(groups)                      | 일괄 PI 생성                        |

### 페이지 구조

| 경로        | 설명                                |
| ----------- | ----------------------------------- |
| /pi         | PI 대상 목록 (pi_sent=false 그룹핑) |
| /pi/history | PI 이력 목록                        |
| /pi/[id]    | PI 상세 + 미리보기                  |
| /pi/logs    | 발송 로그                           |

### PI 번호 채번 규칙

`PI-{YY}{MM}-{XXXX}` (예: PI-2603-0001)

- 해당 월 내 순차 번호, pi_documents에서 MAX 조회 후 +1

### 이메일 발송 (Phase 1: Placeholder)

현재 단계에서는 Gmail API 실제 연동 대신 pi_send_logs에 기록만 하고 status를 SENT로 처리.
실제 Gmail API 연동은 SPEC-12 (이메일 연동)에서 구현.

## Constraints

- PDF 생성: @react-pdf/renderer (서버사이드에서 생성 불가 → 클라이언트에서 생성 후 업로드 또는 Edge Function)
    - 현재 단계에서는 PDF 생성 로직은 placeholder로 처리
- Excel 생성: SheetJS (xlsx) — 서버사이드 가능
- 파일 저장: Supabase Storage `/invoice/{year}/{month}/`
