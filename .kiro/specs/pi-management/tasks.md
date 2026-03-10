# Implementation Plan: SPEC-03 PI 자동 생성 + 이메일 발송

## Overview

PI(Proforma Invoice) 대상 자동 필터링, 업체별 그룹핑, PDF 생성, Gmail API 자동 발송, 이력 관리. 대상 모듈: H(PI관리)

## Tasks

- [x]   1. DB 스키마 (완료)
    - [x] 1.1 pi_documents, pi_document_lines, pi_send_logs 테이블 (00021~00023)
    - [x] 1.2 RLS 정책

- [x]   2. 타입 정의 + Server Actions 기본 (완료)
    - [x] 2.1 PI 관련 TypeScript 타입 정의
    - [x] 2.2 PI Server Actions (getPITargets, getPIDocuments, confirmAndSendPI, resendPI, getPISendLogs)
    - [x] 2.3 PI PDF 생성 (pi-pdf.tsx + pi-pdf-button.tsx)

- [x]   3. UI 페이지 기본 (완료)
    - [x] 3.1 PI 대상 목록 (/pi) — pi_sent=false, status IN (PENDING, PRODUCING) 필터
    - [x] 3.2 PI 이력 (/pi/history) — 발송 날짜, 업체, 금액, 상태
    - [x] 3.3 PI 발송 로그 (/pi/logs)
    - [x] 3.4 PI PDF 미리보기

- [x]   4. Gmail API 자동 발송 연동 (H-05)
    - [x] 4.1 Supabase Edge Function — `supabase/functions/pi-email-sender/index.ts`
    - [x] 4.2 `apps/web/src/actions/pi.ts` 확장 — sendPIViaGmail Action
        - Edge Function 호출 → 발송 결과 반환 → Toast 알림
    - _Requirements: H-05, H-06_

- [x]   5. PI Excel 형식 생성 옵션 (H-10)
    - [x] 5.1 PI Excel 생성 유틸 — `apps/web/src/lib/pi-excel.ts`
        - SheetJS 기반 PI Excel 파일 생성 (PDF와 동일 데이터)
    - [x] 5.2 PI 발송 시 PDF/Excel 선택 옵션 UI
    - _Requirements: H-10_

- [ ]   6. Checkpoint — PI 발송 E2E 확인
