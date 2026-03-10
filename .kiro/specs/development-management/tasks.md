# Implementation Plan: SPEC-06 개발 관리 (개발차트 + 칼라 코멘트 + FDS + 공정 + 샘플재고)

## Overview

개발차트, 칼라 코멘트, FDS(Fabric Data Sheet), 공정 관리/생산 추적, 샘플 재고 관리. 대상 모듈: L(개발), AB(공정), AC(샘플재고)

## Tasks

- [x]   1. DB 스키마 (완료)
    - [x] 1.1 development_records, color_comments 테이블 (00035~00036)
    - [x] 1.2 process_stages, production_tracking, order_qty_changes 테이블 (00037~00039)
    - [x] 1.3 sample_inventory 테이블 (00040)
    - [x] 1.4 production_stage_history 테이블 (00070)
    - [x] 1.5 RLS 정책

- [x]   2. 타입 정의 + Server Actions 기본 (완료)
    - [x] 2.1 개발 관련 TypeScript 타입 정의
    - [x] 2.2 개발 Server Actions (getDevelopmentRecords, createDevelopmentRecord 등)
    - [x] 2.3 공정 Server Actions (getProductionTrackings, createProductionBatch, moveProductionStage, bulkUpdateProduction)
    - [x] 2.4 공정 현황 요약 (getProductionSummary)

- [x]   3. UI 페이지 기본 (완료)
    - [x] 3.1 개발차트 목록 (/dev) — 제품/시즌/상태 필터
    - [x] 3.2 개발차트 상세 (/dev/[id])
    - [x] 3.3 FDS 페이지 (/dev/fds)

- [x]   4. 개발차트 UI 고도화 (L-01~L-06)
    - [x] 4.1 개발차트 DataTable 재구축 — shadcn/ui 기반
        - 컬럼: 제품명, 칼라, 시즌, 개발상태, Physical Test, Chemical Test, 테스트일, FDS 상태
        - 인라인 편집 (개발상태, 테스트 결과)
        - 브랜드 탭 (MK/Coach)
    - [x] 4.2 칼라 코멘트 관리 UI
        - 이메일 수신 칼라 코멘트 자동 파싱 (Gmail 연동 후)
        - 코멘트 이력 타임라인
    - [x] 4.3 FDS(Fabric Data Sheet) UI 재구축
        - JSONB 기반 동적 폼 (제품마다 항목이 다름)
        - FDS 비교 뷰 (시즌 간 변경 사항)
    - _Requirements: L-01~L-06_

- [x]   5. 개발차트 일괄 입력 (L-07~L-08)
    - [x] 5.1 Excel 일괄 업로드 → 개발차트 일괄 생성/업데이트
    - [x] 5.2 개발차트 Excel 내보내기
    - _Requirements: L-07~L-08_

- [x]   6. 공정 관리 칸반 뷰 (AB-02)
    - [x] 6.1 `apps/web/src/app/dev/production/page.tsx` — 공정 현황 칸반 보드
        - 공정 단계별 칼럼 (원단생산→전사→검사→포장→출고)
        - 아이템+칼라 카드 드래그&드롭으로 단계 이동
        - 투입 차수별(1차/2차/3차) 진행률 표시
    - [x] 6.2 테이블 뷰 토글 (칸반 ↔ 테이블)
    - _Requirements: AB-02_

- [ ]   7. 오더 수량 변동 이력 UI (AB-05)
    - [x] 7.1 오더 상세 내 수량 변동 타임라인
        - 최초 오더 → 추가/캔슬/변경 날짜별 기록
        - 변동 전후 비교 표시
    - _Requirements: AB-05_

- [x]   8. 납기 임박 알림 (AB-06)
    - [x] 8.1 미완료 공정 + 납기 D-7 이내 → 인앱/이메일 알림
    - [x] 8.2 대시보드 위젯 — 납기 임박 아이템 목록
    - _Requirements: AB-06_

- [ ]   9. 샘플 재고 관리 (AC 모듈)
    - [x] 9.1 `apps/web/src/app/inventory/page.tsx` 재작성 — 샘플 재고 현황
        - 칼라별 잔여 미터 수, 공장별/시즌별 필터
    - [x] 9.2 재고 입고 등록 (공장 생산분 입고, 엑셀 업로드 또는 수동 입력)
    - [x] 9.3 재고 출고 등록 (샘플 발송 시 자동 차감)
    - [x] 9.4 시즌 이월 처리 (시즌 마감 시 잔여 재고 → 다음 시즌 자동 이월)
    - [x] 9.5 재고 부족 알림 (칼라별 최소 재고 임계값 설정)
    - _Requirements: AC-01~AC-06_

- [ ]   10. Checkpoint — 개발차트 + 공정 칸반 + 샘플재고 E2E 확인
