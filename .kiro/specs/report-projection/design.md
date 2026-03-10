# Design Document — SPEC-08 데일리 리포트 + Projection 비교

## Overview

데일리 리포트 자동 생성/발송과 Projection 비교 모듈. 핵심 DB 스키마, 타입, 기본 CRUD, 리포트 이력/Projection 비교 UI를 우선 구현. Gmail API 연동, 스케줄러, Excel 가져오기/내보내기는 후속.

## DB Schema (5개 테이블)

1. daily_reports — 데일리 리포트 이력
2. daily_report_snapshots — 리포트 스냅샷 데이터
3. report_send_logs — 이메일 발송 로그
4. report_settings — 리포트 설정 (시드 2건)
5. projections — Projection 데이터

## Types

- `packages/shared/src/types/report.ts` — DailyReport, ReportSnapshot, ReportSendLog, ReportSettings, Projection 등

## Server Actions

- `apps/web/src/actions/reports.ts` — 리포트 CRUD, 이력 조회
- `apps/web/src/actions/projections.ts` — Projection CRUD, 비교 데이터 조회

## Pages

- `/reports` — 리포트 이력
- `/projection` — Projection 비교 (MK/Coach 탭)

## 사이드바 메뉴

```
리포트
  └── 리포트 이력    /reports
Projection
  └── Projection 비교  /projection
```
