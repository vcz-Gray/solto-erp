# Implementation Plan: SPEC-08 데일리 리포트 + Projection 비교

## Overview

데일리/CEO 리포트 자동 생성 및 발송, Projection vs 실제 오더 비교표. 대상 모듈: O(데일리리포트), P(Projection), AF-08(스케줄러)

## Tasks

- [x]   1. DB 스키마 (완료)
    - [x] 1.1 daily_reports, report_settings 테이블 (00048~00049)
    - [x] 1.2 projections 테이블 (00050)
    - [x] 1.3 RLS 정책

- [x]   2. 타입 정의 + Server Actions 기본 (완료)
    - [x] 2.1 리포트/Projection TypeScript 타입 정의
    - [x] 2.2 리포트 Server Actions
    - [x] 2.3 Projection Server Actions

- [x]   3. UI 페이지 기본 (완료)
    - [x] 3.1 리포트 페이지
    - [x] 3.2 Projection 페이지

- [x]   4. 데일리 리포트 자동 생성 (O-01~O-04)
    - [x] 4.1 데일리 리포트 생성 엔진
    - [x] 4.2 CEO 리포트 생성
    - [x] 4.3 리포트 PDF/Excel 생성
    - [x] 4.4 리포트 미리보기 UI

- [x]   5. 리포트 자동 발송 스케줄러 (O-05~O-06)
    - [x] 5.1 Supabase Edge Function — daily-report-scheduler
    - [x] 5.2 리포트 발송 이력 관리
    - _apps/web/src/app/reports/history/page.tsx_

- [x]   6. 리포트 커스터마이징 (O-07~O-08)
    - [x] 6.1 리포트 설정 UI
    - [x] 6.2 역할별 리포트 템플릿

- [x]   7. Projection 비교표 (P-01~P-05)
    - [x] 7.1 Projection 데이터 입력 UI
    - [x] 7.2 Projection vs 실제 오더 비교표
    - [x] 7.3 Projection 정확도 추이
    - [x] 7.4 Projection 비교표 Excel 내보내기
    - [x] 7.5 Projection 알림
    - _apps/web/src/app/projection/compare/page.tsx_

- [x]   8. 스케줄러 관리 UI (AF-08)
    - [x] 8.1 스케줄러 관리 페이지

- [ ]   9. Checkpoint — 리포트 자동 생성 + Projection 비교 E2E 확인
