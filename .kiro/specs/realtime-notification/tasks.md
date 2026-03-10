# Implementation Plan: SPEC-11 실시간 통신 + 알림 + 협업

## Overview

Supabase Realtime 기반 실시간 데이터 동기화, 다채널 알림 시스템, 엔티티별 코멘트/메모 협업. 대상 모듈: X(실시간/알림), AG(협업)

## Tasks

- [x]   1. DB 스키마 (완료)
    - [x] 1.1 notifications 테이블 (00059)

- [x]   2. DB 마이그레이션 추가
    - [x] 2.1 entity_comments 테이블 생성
    - [x] 2.2 notification_settings 테이블 생성
    - [x] 2.3 user_todos 테이블 생성
    - [x] 2.4 RLS 정책 추가
    - _00072_create_collaboration_tables.sql + 00073_create_collaboration_rls.sql_

- [x]   3. Supabase Realtime 실시간 동기화 (X-01~X-02)
    - [x] 3.1 Realtime 채널 설정 — realtime.ts
    - [x] 3.2 Presence 기능 — presence-avatars.tsx

- [x]   4. 인앱 알림 시스템 (X-03~X-05, X-08~X-10)
    - [x] 4.1 알림 센터 UI — notification-center.tsx
    - [x] 4.2 알림 이력 페이지 재구축
    - [x] 4.3 알림 트리거 시스템
    - [x] 4.4 사용자별 알림 설정 UI

- [x]   5. 이메일 알림 발송 (X-04)
    - [x] 5.1 Supabase Edge Function — notification-email

- [ ]   6. 카카오톡 비즈니스 API 연동 (X-06)
    - [ ] 6.1 카카오톡 비즈니스 채널 설정 _(외부 서비스 설정 — 스킵)_
    - [x] 6.2 Supabase Edge Function — notification-kakao

- [ ]   7. Slack Webhook 연동 (X-07)
    - [ ] 7.1 Slack Incoming Webhook 설정 _(외부 서비스 설정 — 스킵)_
    - [x] 7.2 팀별 채널 알림

- [x]   8. 핸드오프 알림 (X-11~X-12)
    - [x] 8.1 업무 단계 전환 시 자동 알림
    - [x] 8.2 핸드오프 규칙 관리 UI

- [x]   9. 엔티티별 코멘트/메모 (AG-01~AG-08)
    - [x] 9.1 코멘트 컴포넌트 — entity-comments.tsx
    - [x] 9.2 코멘트 Server Actions — comments.ts
    - [x] 9.3 코멘트 검색
    - [x] 9.4 팀 공지/핀 메모 (중요 메모 핀 고정)
    - [x] 9.5 코멘트 알림 설정 (엔티티별 구독/해제)
    - _entity-comments.tsx: 핀 메모 상단 표시 + comment_subscriptions 구독 토글_

- [ ]   10. Checkpoint — Realtime + 알림 + 코멘트 E2E 확인
