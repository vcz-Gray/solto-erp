# Implementation Plan: SPEC-10 통합 대시보드 + 이상 데이터 감지

## Overview

통합 대시보드 KPI/차트/위젯, 이상 데이터 규칙 엔진, AI 단가 추천. 대상 모듈: S(대시보드), T(이상감지), AF-10(사용통계)

## Tasks

- [x]   1. DB 스키마 (완료)
    - [x] 1.1 dashboard_anomaly 테이블 (00056)
    - [x] 1.2 todos_insights_usage 테이블 (00057)
    - [x] 1.3 RLS 정책

- [x]   2. 타입 정의 + Server Actions 기본 (완료)
    - [x] 2.1 대시보드/이상감지 TypeScript 타입 정의
    - [x] 2.2 대시보드 Server Actions (KPI, 차트, Todo)
    - [x] 2.3 이상감지 Server Actions

- [x]   3. UI 페이지 기본 (완료)
    - [x] 3.1 대시보드 KPI 카드 + 차트 + Todo 위젯
    - [x] 3.2 이상 데이터 화면 (/anomaly)

- [x]   4. 대시보드 고도화 (S-05~S-12)
    - [x] 4.1 브랜드별 매출/매입 추이 차트
    - [x] 4.2 업체별 오더 현황 차트
    - [x] 4.3 공장별 생산 현황 차트
    - [x] 4.4 납기 준수율 차트 (목표 vs 실적)
    - [x] 4.5 미출고 잔량 추이 (시계열)
    - [x] 4.6 역할별 대시보드 커스터마이징
    - _dashboard-role-charts.tsx: DeliveryComplianceChart, OpenBalanceTrendChart 추가_

- [x]   5. 대시보드 위젯 시스템 (S-14~S-16)
    - [x] 5.1 위젯 커스터마이징 — WidgetManager
    - [x] 5.2 개인 Todo 위젯 — TodoWidget
    - [x] 5.3 AI 인사이트 위젯 — AIInsightWidget
    - _dashboard-widgets.tsx_

- [x]   6. 이상 데이터 규칙 엔진 (T-01~T-06)
    - [x] 6.1 규칙 엔진 구현 — anomaly-rules.ts
    - [x] 6.2 이상 감지 시 anomaly_logs 기록 + 담당자 알림
    - [x] 6.3 이상 감지 스케줄러
    - _deadline-alerts.ts: createAnomalyNotification()_

- [x]   7. 이상 데이터 UI 고도화 (T-08)
    - [x] 7.1 이상 데이터 화면 재구축

- [x]   8. AI 단가 추천 (T-09~T-10)
    - [x] 8.1 과거 거래 데이터 기반 적정 단가 제안
    - [x] 8.2 단가 추천 UI

- [x]   9. AI 자동 인사이트 브리핑 (S-17~S-18)
    - [x] 9.1 대시보드 상단 AI 브리핑 카드
    - [x] 9.2 브리핑 이력 관리 + 수동 새로고침
    - _AIInsightWidget: getAIBriefing() + 이력 토글 + 새로고침_

- [x]   10. 시스템 사용 통계 (AF-10)
    - [x] 10.1 일별 활성 사용자, 페이지별 접속 수
    - [x] 10.2 관리자 전용 사용 통계 대시보드

- [ ]   11. Checkpoint — 대시보드 + 이상감지 규칙엔진 E2E 확인
