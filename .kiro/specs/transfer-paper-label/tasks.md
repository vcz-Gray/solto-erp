# Implementation Plan: SPEC-07 전사지 관리 + 라벨 생성

## Overview

전사지 그룹/발주/출고/재고 관리, 라벨 PDF 자동 생성. 대상 모듈: M(전사지), N(라벨)

## Tasks

- [x]   1. DB 스키마 (완료)
    - [x] 1.1 transfer_groups, transfer_papers, transfer_orders, transfer_shipments 테이블 (00042~00045)
    - [x] 1.2 labels 테이블 (00046)
    - [x] 1.3 transfer_stock_transactions, transfer_shipment_lines 테이블 (00070)
    - [x] 1.4 RLS 정책

- [x]   2. 타입 정의 + Server Actions 기본 (완료)
    - [x] 2.1 전사지/라벨 TypeScript 타입 정의
    - [x] 2.2 전사지 Server Actions (발주 생성, 출고 생성, 재고 관리, 입고 처리, 재고 요약)
    - [x] 2.3 라벨 Server Actions

- [x]   3. UI 페이지 기본 (완료)
    - [x] 3.1 전사지 관리 페이지 (그룹/발주/출고/재고)
    - [x] 3.2 라벨 이력 페이지

- [x]   4. 전사지 그룹핑 고도화 (M-01~M-04)
    - [x] 4.1 전사지 그룹 관리 UI 재구축
    - [x] 4.2 전사지 재고 현황 대시보드

- [x]   5. PSD 분판 정보 자동 추출 (M-07)
    - [x] 5.1 PSD 파일 업로드 → psd-tools 기반 메타데이터 추출
    - [x] 5.2 추출 결과 전사지 레코드에 자동 반영
    - _applyPsdExtractionToTransfer() in transfer.ts_

- [x]   6. 전사지 발주/출고 워크플로우 고도화 (M-05~M-06)
    - [x] 6.1 전사지 발주 → 입고 → 출고 전체 플로우 UI
    - [x] 6.2 전사지 출고 시 재고 자동 차감 + 이력 기록 (transfer_stock_transactions)
    - [x] 6.3 전사지 재고 입출고 이력 타임라인
    - _apps/web/src/app/transfer/workflow/page.tsx_

- [x]   7. 라벨 PDF 자동 생성 (N-01~N-04)
    - [x] 7.1 라벨 템플릿 관리
    - [x] 7.2 라벨 PDF 생성
    - [x] 7.3 라벨 일괄 생성 (다건 선택 → 일괄 PDF)
    - [x] 7.4 라벨 인쇄 최적화 (@media print CSS)
    - _apps/web/src/app/labels/batch/page.tsx_

- [x]   8. 라벨 이력 관리 (N-05~N-06)
    - [x] 8.1 라벨 생성 이력 목록 (생성일, 대상 제품, 수량, 생성자)
    - [x] 8.2 라벨 재생성 (기존 라벨 수정 후 재생성)
    - _apps/web/src/app/labels/manage/page.tsx_

- [ ]   9. Checkpoint — 전사지 + 라벨 E2E 확인
