# Implementation Plan: SPEC-13 공장 오더 배분 + 캘린더 연동

## Overview

공장 오더 자동 배분 규칙 엔진, 공장별 오더리스트 생성, Google Calendar API 양방향 동기화. 대상 모듈: I(공장배분), W(캘린더)

## Tasks

- [x]   1. DB 스키마 (완료)
    - [x] 1.1 factory_allocations 테이블 (00070)
    - [x] 1.2 calendar_events 테이블 (00062)
    - [x] 1.3 RLS 정책

- [x]   2. UI 페이지 기본 (완료)
    - [x] 2.1 캘린더 페이지 (/calendar)
    - [x] 2.2 배분 페이지 (/allocation)

- [x]   3. 미배분 오더 목록 + 자동 배분 규칙 엔진 (I-01~I-03)
    - [x] 3.1 미배분 오더 목록 UI
    - [x] 3.2 자동 배분 규칙 엔진 — factory-allocation-rules.ts
    - [x] 3.3 자동 배분 제안 UI

- [x]   4. 수동 배분 + 공장 부하 표시 (I-04~I-05)
    - [x] 4.1 수동 배분 UI
    - [x] 4.2 공장별 현재 부하 표시
    - _apps/web/src/app/allocation/manual/page.tsx_

- [x]   5. 공장별 오더리스트 자동 생성 (I-06~I-07)
    - [x] 5.1 배분 확정 → 공장별 오더리스트 Excel 자동 생성
    - [x] 5.2 오더리스트 이메일 자동 발송
    - _apps/web/src/app/allocation/factory-orders/page.tsx_

- [x]   6. 배분 이력 관리 (I-08)
    - [x] 6.1 배분 이력 UI

- [x]   7. 캘린더 이벤트 자동 등록 (W-01)
    - [x] 7.1 이벤트 자동 생성 트리거
    - _deadline-alerts.ts: createCalendarEventTrigger()_

- [x]   8. Google Calendar API 양방향 동기화 (W-02~W-03)
    - [x] 8.1 Supabase Edge Function — calendar-sync
    - [x] 8.2 팀별 캘린더
    - _apps/web/src/app/calendar/team/page.tsx_

- [x]   9. 캘린더 UI 고도화 (W-04~W-06)
    - [x] 9.1 캘린더 화면 재구축 (월간/주간/일간 뷰)
    - [x] 9.2 이벤트 클릭 → 관련 데이터 페이지 이동
    - [x] 9.3 수동 일정 드래그&드롭
    - [x] 9.4 알림 연동 (D-7, D-3, D-1 자동 알림)
    - _calendar/rebuild/page.tsx: 드래그&드롭 + setEventAlarm()_

- [ ]   10. Checkpoint — 공장 배분 + 캘린더 동기화 E2E 확인
