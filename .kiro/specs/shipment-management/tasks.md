# Implementation Plan: SPEC-04 출고/선적 관리

## Overview

출고 등록, CI/PL/거래명세표/Inspection Report 자동 생성, 출고→B&S 자동 연동, 공장 출고 데이터 수신, 국내 소규모 거래선 지원. 대상 모듈: J(출고/선적), Y-22(인쇄)

## Tasks

- [x]   1. DB 스키마 (완료)
    - [x] 1.1 shipments, shipment_lines, hs_codes 테이블 (00025~00027)
    - [x] 1.2 pending_factory_shipments 테이블 (00070)
    - [x] 1.3 RLS 정책

- [x]   2. 타입 정의 + Server Actions 기본 (완료)
    - [x] 2.1 출고 관련 TypeScript 타입 정의
    - [x] 2.2 출고 Server Actions (getShipmentTargets, createAndConfirmShipment, getShipments 등)
    - [x] 2.3 CI PDF (ci-pdf.tsx), PL PDF (pl-pdf.tsx), 거래명세표 PDF, 4-Point Inspection Report PDF

- [x]   3. UI 페이지 기본 (완료)
    - [x] 3.1 출고 등록 (/shipment/new) — 공장 선택 → 오더 라인 선택 → 수량/롤 수 입력
    - [x] 3.2 출고 예정 리스트 (/shipment) — 납기 기준
    - [x] 3.3 출고 완료 리스트 (/shipment/history) — 기간별 필터
    - [x] 3.4 공장별/업체별 출고 현황 대시보드

- [x]   4. 출고 → B&S 자동 연동 (J-12)
    - [x] 4.1 출고 확정 시 buying_selling 레코드 자동 생성 트리거
        - `apps/web/src/actions/shipment.ts` 확장 — createAndConfirmShipment 내 B&S 자동 생성 로직
        - Buying: factory_price × shipped_qty, Selling: selling_price × shipped_qty
        - 환율 자동 적용 (exchange_rates 테이블 참조)
    - [x] 4.2 B&S 자동 생성 결과 Toast + 출고 상세에서 연결된 B&S 레코드 링크
    - _Requirements: J-12_

- [x]   5. 출고 취소/수정 워크플로우 (J-13)
    - [x] 5.1 출고 취소 시 shipped_quantity 롤백 + B&S 레코드 취소 처리
    - [x] 5.2 출고 수정 (수량 변경) → B&S 자동 재계산
    - [x] 5.3 취소/수정 이력 기록 (audit_logs)
    - _Requirements: J-13_

- [x]   6. 공장 출고 데이터 자동 수신 (J-16)
    - [x] 6.1 공장 이메일/엑셀 출고 데이터 파싱
        - pending_factory_shipments 테이블 활용
        - 롤별 출고 데이터 → 패킹리스트 자동 반영
    - [x] 6.2 공장 출고 데이터 확인 UI — 수신 데이터 검토 + 승인/거부
    - _Requirements: J-16_

- [x]   7. 국내 소규모 거래선 특화 (J-17)
    - [x] 7.1 개인 이메일(한메일/네이버) 업체 지원
    - [x] 7.2 거래명세표 전용 워크플로우 (인보이스 번호 없는 간편 출고)
    - [x] 7.3 회사 도메인 없는 업체 관리 UI
    - _Requirements: J-17_

- [ ]   8. 인쇄 최적화 (Y-22)
    - [x] 8.1 @media print CSS — CI/PL/거래명세표/라벨 인쇄 레이아웃
    - [x] 8.2 인쇄 미리보기 컴포넌트 — `apps/web/src/components/print-preview.tsx`
    - _Requirements: Y-22_

- [ ]   9. Checkpoint — 출고 → B&S 자동 연동 E2E 확인
