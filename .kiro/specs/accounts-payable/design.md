# Design Document — SPEC-09 물품대 (미수금/미지급금)

## Overview

물품대 관리 모듈. B&S 확정 시 자동 생성되는 미수금/미지급금 추적, 입출금 처리, 업체별 잔액 현황, 연체 관리, 월말 마감 기능. 연체 알림(이메일/인앱), Excel 내보내기, 환율 자동 환산은 후속 구현.

## DB Schema (3개 테이블)

1. accounts_payable — 물품대 레코드 (미수금/미지급금)
2. payment_records — 입출금 이력
3. monthly_closings — 월말 마감 이력

## Types

- `packages/shared/src/types/accounts-payable.ts` — APRecord, PaymentRecord, MonthlyClosing, APFilters 등

## Server Actions

- `apps/web/src/actions/accounts-payable.ts` — 물품대 CRUD, 입출금 처리, 잔액 현황, 연체 목록, 월말 마감

## Pages

- `/ap` — 업체별 잔액 현황
- `/ap/transactions` — 거래 내역
- `/ap/overdue` — 연체 목록
- `/ap/closing` — 월말 마감

## 사이드바 메뉴

```
물품대
  ├── 잔액 현황      /ap
  ├── 거래 내역      /ap/transactions
  ├── 연체 목록      /ap/overdue
  └── 월말 마감      /ap/closing
```
