# Design Document — SPEC-07 전사지 관리 + 라벨 생성

## Overview

전사지(Transfer Paper) 재고 관리, 발주, 출고, 그룹핑과 라벨 생성 모듈. 핵심 DB 스키마, 기본 CRUD, 재고 현황 UI를 우선 구현. PSD 파싱, PDF 문서 자동 생성 등 고급 기능은 후속.

## DB Schema (7개 테이블)

1. transfer_groups — 전사지 그룹 (아이템+칼라+P코드 조합)
2. transfer_papers — 전사지 레코드 (롤 번호 기반, FG/FILM 이중 재고)
3. transfer_orders — 전사지 발주
4. transfer_shipments — 전사지 출고
5. transfer_shipment_lines — 전사지 출고 라인
6. label_templates — 라벨 템플릿 (4종 시드)
7. labels — 라벨 생성 이력

## Types

- `packages/shared/src/types/transfer.ts` — TransferPaper, TransferGroup, TransferOrder, TransferShipment, Label, LabelTemplate 등

## Server Actions

- `apps/web/src/actions/transfer.ts` — 전사지 CRUD, 발주, 출고
- `apps/web/src/actions/labels.ts` — 라벨 CRUD, 일괄 생성

## Pages

- `/transfer` — 전사지 재고 현황 (코어 칼라 섹션 포함)
- `/transfer/orders` — 발주 관리
- `/transfer/shipments` — 출고 관리
- `/transfer/groups` — 그룹 관리
- `/labels` — 라벨 생성
- `/labels/history` — 라벨 이력
- `/labels/templates` — 템플릿 관리

## 사이드바 메뉴

```
전사지 관리
  ├── 재고 현황      /transfer
  ├── 발주 관리      /transfer/orders
  ├── 출고 관리      /transfer/shipments
  └── 그룹 관리      /transfer/groups
라벨
  ├── 라벨 생성      /labels
  ├── 라벨 이력      /labels/history
  └── 템플릿 관리    /labels/templates
```
