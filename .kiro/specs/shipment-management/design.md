# Design Document — SPEC-04 출고/선적 + 인보이스/PL 자동 생성

## Overview

출고/선적 관리 모듈. 공장 출고 통보 → 오더 라인 선택 → 수량/롤 입력 → 출고 확정 → 인보이스 번호 자동 채번 → shipped_quantity 업데이트 → 문서 자동 생성(CI/PL/거래명세표). Phase 1에서는 DB + 타입 + Server Actions + UI 페이지를 구현하고, PDF/Excel 문서 생성은 placeholder로 처리.

## DB 스키마

### shipments 테이블

출고 헤더. factory_id, supplier_id, season_id, brand, invoice_number, shipment_date, ship_method, destination, origin, shipment_type(EXPORT/DOMESTIC/SAMPLE), document_type(CI_PL/TRANSACTION_STATEMENT), status(DRAFT/CONFIRMED/CANCELLED).

### shipment_lines 테이블

출고 라인. shipment_id, order_line_id, line_number, product_name, color_name, shipped_quantity, unit, roll_count, weight_kg, buying_unit_price, selling_unit_price, buying_amount(GENERATED), selling_amount(GENERATED), hs_code, po_number.

### hs_codes 테이블

HS Code 마스터. code, description_ko, description_en, product_type, is_active.

## 인보이스 번호 채번

`ST-{YY}-{PREFIX}{XXXX}` 형식:

- V: 베트남 공장 해외 출고
- K: 한국 공장 해외 출고
- G: 국내 거래명세표

연도별 순번 초기화. shipments 테이블에서 MAX 조회.

## Server Actions

| Action                      | 설명                                             |
| --------------------------- | ------------------------------------------------ |
| getShipmentTargets(filters) | 미출고 오더 라인 조회                            |
| createShipment(data)        | 출고 등록 (DRAFT)                                |
| confirmShipment(id)         | 출고 확정 + 인보이스 채번 + shipped_qty 업데이트 |
| cancelShipment(id, reason)  | 출고 취소 + shipped_qty 복원                     |
| getShipments(filters)       | 출고 목록 조회                                   |
| getShipment(id)             | 출고 상세 조회                                   |

## 페이지 구조

| 경로              | 설명                         |
| ----------------- | ---------------------------- |
| /shipment         | 출고 예정 (미출고 오더 라인) |
| /shipment/new     | 출고 등록                    |
| /shipment/history | 출고 완료 목록               |
| /shipment/[id]    | 출고 상세                    |

## Phase 1 범위

- DB 마이그레이션 + 타입 + Server Actions + UI 페이지
- 인보이스 번호 자동 채번
- shipped_quantity 자동 업데이트
- PDF/Excel 문서 생성은 placeholder (파일 경로만 기록)
- 이메일 발송은 SPEC-12에서 구현
- 대시보드 차트는 SPEC-10에서 구현
