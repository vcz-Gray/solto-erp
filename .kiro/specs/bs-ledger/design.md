# Design Document — SPEC-05 B&S 장부 + 결재 워크플로우

## Overview

출고 확정 시 B&S(Buying & Selling) 레코드를 자동 생성하고, 결재 워크플로우(DRAFT→SUBMITTED→MANAGER_APPROVED→APPROVED)를 통해 확정하는 모듈. 환율 마스터 관리, B&S 목록/상세, 리포트 화면을 포함한다.

## DB Schema

### exchange_rates 테이블

```sql
CREATE TABLE exchange_rates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  rate_date DATE NOT NULL,
  from_currency VARCHAR(3) NOT NULL DEFAULT 'USD',
  to_currency VARCHAR(3) NOT NULL DEFAULT 'KRW',
  rate DECIMAL(10,4) NOT NULL,
  source VARCHAR(20) CHECK (source IN ('MANUAL','API','DEFAULT')),
  is_default BOOLEAN DEFAULT false,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id)
);
-- UNIQUE(rate_date, from_currency, to_currency)
-- INDEX on rate_date, is_default
```

### buying_selling 테이블

```sql
CREATE TABLE buying_selling (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id UUID REFERENCES shipments(id),
  record_type VARCHAR(10) NOT NULL CHECK (record_type IN ('OFFICIAL','INTERNAL')),
  region VARCHAR(10) NOT NULL CHECK (region IN ('KOREA','VIETNAM')),
  category VARCHAR(10) NOT NULL CHECK (category IN ('BULK','SAMPLE')),
  entity_type VARCHAR(15) CHECK (entity_type IN ('PERSONAL','CORPORATE')),
  brand VARCHAR(10) NOT NULL CHECK (brand IN ('MK','COACH','KS')),
  supplier_name VARCHAR(200),
  total_lines INTEGER DEFAULT 0,
  buying_amount DECIMAL(15,2) DEFAULT 0,
  selling_amount DECIMAL(15,2) DEFAULT 0,
  margin DECIMAL(15,2) GENERATED ALWAYS AS (selling_amount - buying_amount) STORED,
  currency VARCHAR(3) DEFAULT 'USD',
  exchange_rate_id UUID REFERENCES exchange_rates(id),
  krw_buying_amount DECIMAL(15,0),
  krw_selling_amount DECIMAL(15,0),
  krw_margin DECIMAL(15,0) GENERATED ALWAYS AS (krw_selling_amount - krw_buying_amount) STORED,
  approval_status VARCHAR(20) DEFAULT 'DRAFT' CHECK (approval_status IN ('DRAFT','SUBMITTED','MANAGER_APPROVED','APPROVED','REJECTED')),
  submitted_by UUID REFERENCES auth.users(id),
  submitted_at TIMESTAMPTZ,
  processed_date DATE,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id),
  deleted_at TIMESTAMPTZ
);
```

### buying_selling_lines 테이블

```sql
CREATE TABLE buying_selling_lines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bs_id UUID NOT NULL REFERENCES buying_selling(id) ON DELETE CASCADE,
  shipment_line_id UUID REFERENCES shipment_lines(id),
  order_line_id UUID REFERENCES order_lines(id),
  line_number INTEGER,
  product_name VARCHAR(200),
  color_name VARCHAR(100),
  quantity DECIMAL(12,2),
  unit VARCHAR(5),
  buying_unit_price DECIMAL(10,4),
  selling_unit_price DECIMAL(10,4),
  buying_amount DECIMAL(15,2) GENERATED ALWAYS AS (quantity * buying_unit_price) STORED,
  selling_amount DECIMAL(15,2) GENERATED ALWAYS AS (quantity * selling_unit_price) STORED,
  margin DECIMAL(15,2) GENERATED ALWAYS AS (quantity * selling_unit_price - quantity * buying_unit_price) STORED,
  po_number VARCHAR(100),
  created_at TIMESTAMPTZ DEFAULT now()
);
-- UNIQUE(bs_id, shipment_line_id)
```

### approval_histories 테이블

```sql
CREATE TABLE approval_histories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bs_id UUID NOT NULL REFERENCES buying_selling(id) ON DELETE CASCADE,
  step VARCHAR(20) NOT NULL CHECK (step IN ('SUBMIT','MANAGER_REVIEW','EXECUTIVE_REVIEW')),
  action VARCHAR(10) NOT NULL CHECK (action IN ('APPROVE','REJECT')),
  actor_id UUID NOT NULL REFERENCES auth.users(id),
  is_delegate BOOLEAN DEFAULT false,
  delegate_for UUID REFERENCES auth.users(id),
  comment TEXT,
  acted_at TIMESTAMPTZ DEFAULT now()
);
```

### delegate_approvers 테이블

```sql
CREATE TABLE delegate_approvers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  original_approver_id UUID NOT NULL REFERENCES auth.users(id),
  delegate_id UUID NOT NULL REFERENCES auth.users(id),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  reason TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  CHECK (end_date >= start_date)
);
```

## Types

```typescript
// packages/shared/src/types/bs.ts

export type RecordType = 'OFFICIAL' | 'INTERNAL';
export type BSRegion = 'KOREA' | 'VIETNAM';
export type BSCategory = 'BULK' | 'SAMPLE';
export type EntityType = 'PERSONAL' | 'CORPORATE';
export type ApprovalStatus = 'DRAFT' | 'SUBMITTED' | 'MANAGER_APPROVED' | 'APPROVED' | 'REJECTED';
export type ApprovalStep = 'SUBMIT' | 'MANAGER_REVIEW' | 'EXECUTIVE_REVIEW';
export type ApprovalAction = 'APPROVE' | 'REJECT';

export interface ExchangeRate {
    id;
    rate_date;
    from_currency;
    to_currency;
    rate;
    source;
    is_default;
    notes;
    created_at;
    updated_at;
    created_by;
}
export interface BSRecord {
    id;
    shipment_id;
    record_type;
    region;
    category;
    entity_type;
    brand;
    supplier_name;
    total_lines;
    buying_amount;
    selling_amount;
    margin;
    currency;
    exchange_rate_id;
    krw_buying_amount;
    krw_selling_amount;
    krw_margin;
    approval_status;
    submitted_by;
    submitted_at;
    processed_date;
    notes;
    created_at;
    updated_at;
    created_by;
    updated_by;
    deleted_at;
}
export interface BSLine {
    id;
    bs_id;
    shipment_line_id;
    order_line_id;
    line_number;
    product_name;
    color_name;
    quantity;
    unit;
    buying_unit_price;
    selling_unit_price;
    buying_amount;
    selling_amount;
    margin;
    po_number;
    created_at;
}
export interface ApprovalHistory {
    id;
    bs_id;
    step;
    action;
    actor_id;
    is_delegate;
    delegate_for;
    comment;
    acted_at;
}
export interface DelegateApprover {
    id;
    original_approver_id;
    delegate_id;
    start_date;
    end_date;
    reason;
    is_active;
    created_at;
    created_by;
}
```

## Server Actions

- `apps/web/src/actions/bs.ts`:
    - `getBSRecords(filters)` — B&S 목록 조회 (필터, 페이지네이션, 정렬)
    - `getBSRecord(id)` — B&S 상세 조회 (라인 + 결재 이력 포함)
    - `submitBS(id)` — B&S 제출 (DRAFT→SUBMITTED)
    - `approveBS(id, comment?)` — B&S 승인 (SUBMITTED→MANAGER_APPROVED 또는 MANAGER_APPROVED→APPROVED)
    - `rejectBS(id, comment)` — B&S 반려 (→REJECTED)
    - `resubmitBS(id)` — B&S 재제출 (REJECTED→SUBMITTED)

- `apps/web/src/actions/exchange-rates.ts`:
    - `getExchangeRates(filters)` — 환율 목록 조회
    - `createExchangeRate(input)` — 환율 등록
    - `updateExchangeRate(id, input)` — 환율 수정
    - `getExchangeRateForDate(date)` — 특정 날짜 환율 조회 (없으면 기본 환율)

## Pages

- `/bs` — B&S 목록 (Official/Internal 탭)
- `/bs/[id]` — B&S 상세 (라인 테이블 + 결재 이력 + 결재 버튼)
- `/bs/approval` — 결재 대기 목록
- `/bs/report` — B&S 리포트 (월별/분기별 집계, 차트)
- `/bs/exchange-rates` — 환율 마스터 관리

## 사이드바 메뉴

```
B&S 장부
  ├── B&S 목록      /bs
  ├── 결재 대기      /bs/approval
  ├── B&S 리포트    /bs/report
  └── 환율 관리      /bs/exchange-rates
```

## 핵심 로직

1. 출고 확정 시 B&S 자동 생성은 `createAndConfirmShipment` 내에서 호출 (또는 별도 함수로 분리)
2. 한국 출고 → OFFICIAL 1건 (KRW)
3. 베트남 출고 → OFFICIAL 1건 + INTERNAL 1건 (USD, 환율 적용)
4. 결재 워크플로우: DRAFT → SUBMITTED → MANAGER_APPROVED → APPROVED
5. 알림은 SPEC-11 (realtime-notification)에서 구현 예정, 현재는 placeholder
