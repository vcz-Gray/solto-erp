# Design Document — SPEC-13 공장 오더 배분 + 캘린더

## Overview

공장 배분 현황, 캘린더 이벤트 관리. 핵심 DB(factory_allocations, calendar_events), 타입, 배분 현황 조회, 캘린더 UI를 우선 구현. 자동 배분 규칙 엔진, Google Calendar 동기화, 오더리스트 Excel 생성은 후속.

## DB Schema

1. factory_allocations — 공장 배분 이력
2. calendar_events — 캘린더 이벤트

## Pages

- `/allocation` — 공장 배분 현황
- `/calendar` — 캘린더
