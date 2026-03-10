# Implementation Plan: SPEC-09 물품대 (미수금/미지급금)

## Overview

물품대 관리, 입출금 기록, 월말 마감, 연체 관리, 자동 연동. 대상 모듈: Q(물품대)

## Tasks

- [x]   1. DB 스키마 (완료)
    - [x] 1.1 accounts_payable, payment_records, monthly_closings 테이블 (00052~00054)
    - [x] 1.2 RLS 정책

- [x]   2. 타입 정의 + Server Actions 기본 (완료)
    - [x] 2.1 물품대 TypeScript 타입 정의
    - [x] 2.2 물품대 Server Actions (CRUD, 입출금, 마감)

- [x]   3. UI 페이지 기본 (완료)
    - [x] 3.1 물품대 목록 (/ap)
    - [x] 3.2 물품대 거래 내역 (/ap/transactions)
    - [x] 3.3 연체 관리 (/ap/overdue)
    - [x] 3.4 월말 마감 (/ap/closing)
    - [x] 3.5 물품대 리포트 (/ap/report)

- [x]   4. 출고 → 물품대 자동 연동 (Q-03)
    - [x] 4.1 출고 확정 시 accounts_payable 레코드 자동 생성
    - [x] 4.2 B&S 레코드와 물품대 레코드 연결
    - _createAndConfirmShipment() in shipment.ts — AP 자동 생성 포함_

- [x]   5. 입출금 처리 고도화 (Q-04~Q-06)
    - [x] 5.1 입금 등록 시 미수금 자동 차감 + 잔액 계산
    - [x] 5.2 출금 등록 시 미지급금 자동 차감 + 잔액 계산
    - [x] 5.3 부분 입출금 처리 (분할 결제)
    - [x] 5.4 환율 차이 자동 계산

- [x]   6. 연체 관리 고도화 (Q-07~Q-08)
    - [x] 6.1 연체 자동 감지
    - [x] 6.2 연체 알림
    - [x] 6.3 업체별 연체 현황 대시보드
    - _apps/web/src/app/ap/overdue-dashboard/page.tsx_

- [x]   7. 물품대 리포트 고도화 (Q-09~Q-10)
    - [x] 7.1 월간 물품대 요약 리포트
    - [x] 7.2 물품대 리포트 Excel 내보내기
    - [x] 7.3 CEO 물품대 요약

- [ ]   8. Checkpoint — 물품대 자동 연동 + 연체 알림 E2E 확인
