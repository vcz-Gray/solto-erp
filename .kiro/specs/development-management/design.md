# Design Document — SPEC-06 개발 관리

## Overview

개발차트(MK/Coach 탭), 칼라 코멘트, FDS, 공정 관리, 샘플 재고를 포함하는 대규모 모듈. 핵심 DB 스키마와 기본 CRUD UI를 우선 구현하고, AI 파싱/예측 등 고급 기능은 후속 구현.

## DB Schema (7개 테이블)

1. development_records — 개발차트 레코드
2. color_comments — 칼라 코멘트 이력
3. process_stage_masters — 공정 단계 마스터 (시드 데이터 포함)
4. production_tracking — 투입 차수별 공정 추적
5. production_stage_logs — 공정 단계 변경 이력
6. order_qty_changes — 오더 수량 변동 이력
7. sample_inventory + inventory_transactions — 샘플 재고

## Types

- `packages/shared/src/types/development.ts` — DevelopmentRecord, ColorComment, ProcessStage, ProductionTracking, SampleInventory 등

## Server Actions

- `apps/web/src/actions/development.ts` — 개발차트 CRUD, 칼라 코멘트 CRUD
- `apps/web/src/actions/production.ts` — 공정 추적 CRUD, 투입 관리
- `apps/web/src/actions/sample-inventory.ts` — 샘플 재고 CRUD

## Pages

- `/dev` — 개발차트 (MK/Coach 탭)
- `/dev/[id]` — 개발 레코드 상세 (FDS, 코멘트, 테스트)
- `/dev/comments` — 칼라 코멘트 확인 큐
- `/dev/search` — 통합 조회
- `/production` — 공정 현황 보드
- `/production/dashboard` — 생산 대시보드
- `/inventory` — 샘플 재고 현황
- `/inventory/in` — 입고 등록
- `/inventory/out` — 출고 등록

## 사이드바 메뉴

```
개발 관리
  ├── 개발차트      /dev
  ├── 칼라 코멘트    /dev/comments
  ├── 통합 조회      /dev/search
  ├── 공정 현황      /production
  ├── 생산 대시보드   /production/dashboard
  └── 샘플 재고      /inventory
```
