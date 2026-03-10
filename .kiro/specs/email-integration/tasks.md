# Implementation Plan: SPEC-12 이메일 연동 (Gmail API 자동 분류)

## Overview

Gmail API 연동을 통한 이메일 자동 수집, 분류, PO/칼라코멘트/납기요청 자동 파싱. 대상 모듈: R(이메일)

## Tasks

- [x]   1. DB 스키마 (완료)
    - [x] 1.1 email_logs 테이블 (00061)

- [x]   2. DB 마이그레이션 추가
    - [x] 2.1 email_rules 테이블 생성
    - [x] 2.2 email_attachments 테이블 생성
    - [x] 2.3 RLS 정책 추가
    - _00072_create_collaboration_tables.sql + 00073_create_collaboration_rls.sql_

- [ ]   3. Gmail API OAuth 설정 (R-01)
    - [ ] 3.1 Google Cloud Console 설정 _(외부 서비스 설정 — 스킵)_
    - [ ] 3.2 환경 변수 설정 _(외부 서비스 설정 — 스킵)_
    - [x] 3.3 Gmail API 클라이언트 유틸 — gmail-client.ts

- [x]   4. 이메일 자동 수집 + 분류 (R-02~R-05)
    - [x] 4.1 Supabase Edge Function — email-collector
    - [x] 4.2 이메일 자동 분류 엔진 — email-classifier.ts
    - [x] 4.3 분류 결과 → 자동 액션 트리거
    - _deadline-alerts.ts: triggerEmailAutoAction()_

- [x]   5. 이메일 분류 규칙 관리 UI (R-06~R-07)
    - [x] 5.1 분류 규칙 관리 — email/rules/page.tsx
    - [x] 5.2 분류 결과 확인 UI — email/classify/page.tsx

- [x]   6. 이메일 수신함 UI 재구축 (R-08~R-10)
    - [x] 6.1 이메일 수신함 — email/page.tsx
    - [x] 6.2 이메일 검색 — email/search/page.tsx
    - [x] 6.3 이메일 → 엔티티 연결 — email/search/page.tsx

- [x]   7. 이메일 발송 통합 (R-09)
    - [x] 7.1 ERP 내 이메일 발송 통합 인터페이스
    - _apps/web/src/app/email/send/page.tsx_

- [ ]   8. Checkpoint — Gmail 수집 + 분류 + 발송 E2E 확인
