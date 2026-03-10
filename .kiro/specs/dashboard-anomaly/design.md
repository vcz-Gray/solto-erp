# Design Document — SPEC-10 통합 대시보드 + 이상 데이터 감지

## Overview

통합 대시보드(역할별 KPI 위젯)와 이상 데이터 감지 모듈. 핵심 DB 스키마, 타입, 대시보드 Server Actions, 역할별 대시보드 UI, 이상 데이터 관리 화면을 우선 구현. AI 인사이트, 위젯 커스터마이징(드래그앤드롭), 사용 통계, 이메일 알림은 후속.

## DB Schema (5개 테이블)

1. dashboard_layouts — 사용자별 위젯 배치
2. anomaly_logs — 이상 감지 결과
3. todos — 개인 할일/시스템 태스크
4. ai_insights — AI 인사이트 브리핑
5. usage_stats — 시스템 사용 통계

## Types

- `packages/shared/src/types/dashboard.ts` — DashboardLayout, AnomalyLog, TodoItem, AIInsight, UsageStat 등

## Server Actions

- `apps/web/src/actions/dashboard.ts` — 대시보드 KPI 데이터 조회
- `apps/web/src/actions/anomaly.ts` — 이상 데이터 CRUD, 상태 변경

## Pages

- `/` — 역할별 대시보드 (기존 페이지 교체)
- `/anomaly` — 이상 데이터 관리

## 사이드바 메뉴

```
이상 데이터    /anomaly
```
