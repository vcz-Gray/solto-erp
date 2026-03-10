# Design Document — SPEC-11 실시간 통신 + 알림 + 협업

## Overview

알림 센터, 코멘트/메모 기능. 핵심 DB(notifications, comments), 타입, 알림 CRUD, 코멘트 CRUD, 알림 센터 UI, 코멘트 UI를 우선 구현. Supabase Realtime, 카카오톡/Slack 연동, 핸드오프 규칙 엔진은 후속.

## DB Schema

1. notifications — 알림 레코드
2. notification_settings — 사용자별 알림 설정
3. comments — 엔티티별 코멘트

## Pages

- `/notifications` — 알림 이력
- 코멘트는 각 엔티티 상세 페이지에 인라인 표시
