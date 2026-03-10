# Implementation Plan: SPEC-02 PO 관리 + PO 파싱 엔진

## Overview

PO(Purchase Order) 수신부터 파싱, 확인, OrderLine 생성까지의 전체 파이프라인 구현. Gmail API 자동 수집, 템플릿/LLM/OCR 3단계 파싱, Coach RMS 연동, 파일 원본 관리(AE) 포함.

대상 모듈: G(PO관리), AE(파일원본관리)

## Tasks

- [x]   1. DB 스키마 (완료)
    - [x] 1.1 purchase_orders, po_parse_templates, po_parse_lines, po_parse_history 테이블 (00015~00018)
    - [x] 1.2 file_attachments 테이블 (00019)
    - [x] 1.3 RLS 정책

- [x]   2. 타입 정의 + Server Actions 기본 (완료)
    - [x] 2.1 PO 관련 TypeScript 타입 정의
    - [x] 2.2 PO CRUD Server Actions (getPurchaseOrders, getPurchaseOrder, uploadPO 등)
    - [x] 2.3 PO 파싱 엔진 기본 (po-parser.ts — SheetJS + 템플릿 매핑)
    - [x] 2.4 PO 파싱 결과 승인/거부 Actions (approveAllLines, approveSelectedLines, rejectAndReparse)
    - [x] 2.5 PO 파싱 템플릿 관리 Actions (po-templates.ts)

- [x]   3. UI 페이지 기본 (완료)
    - [x] 3.1 PO 목록 페이지 (/po) — 상태별 필터, 정렬, 페이지네이션
    - [x] 3.2 PO 상세 페이지 (/po/[id]) — PO 헤더 + 연결된 OrderLine 목록
    - [x] 3.3 PO 파싱 결과 확인 페이지 (/po/[id]/review) — 원본 뷰어 + 파싱 결과 비교

- [x]   4. Gmail API 자동 PO 수집 (G-01)
    - [x] 4.1 Supabase Edge Function 생성 — `supabase/functions/po-email-collector/index.ts`
        - Gmail API OAuth 2.0 서비스 계정 인증
        - PO 관련 이메일 감지 (제목/발신자 패턴 매칭)
        - 첨부파일 추출 (PDF/XLS/XLSX/IMG) → Supabase Storage 저장
        - purchase_orders 레코드 자동 생성 (status=RECEIVED)
    - [x] 4.2 스케줄러 설정 — 5분 간격 폴링 또는 Gmail Push Notification (Pub/Sub)
    - [x] 4.3 이메일 수집 로그 기록 (email_logs 테이블 연동)
    - _Requirements: G-01_

- [x]   5. LLM 기반 동적 파싱 (G-05)
    - [x] 5.1 `packages/shared/src/utils/po-parser-llm.ts` 생성 — LLM 파싱 엔진
    - [x] 5.2 Supabase Edge Function — `supabase/functions/po-llm-parser/index.ts`
    - _Requirements: G-05_

- [x]   6. OCR 파싱 — 이미지 PO (G-06)
    - [x] 6.1 Supabase Edge Function — `supabase/functions/po-ocr-parser/index.ts`
    - [x] 6.2 이미지 PO 업로드 UI 확장 — JPG/PNG 지원 + OCR 파싱 트리거
    - _Requirements: G-06_

- [ ]   7. Coach RMS 연동 (G-07)
    - [x] 7.1 Coach RMS RMPO-Confirm PO 53열 파싱 템플릿 생성
        - T코드/P코드/SAP Vendor# 기반 자동 매칭 로직
        - `packages/shared/src/utils/po-parser-coach-rms.ts`
    - [x] 7.2 Coach RMS 파일 업로드 UI — 53열 Excel 전용 업로드 + 자동 파싱
    - _Requirements: G-07_

- [x]   8. Description 정규화 엔진 자동 연동 (G-09)
    - [x] 8.1 PO 파싱 완료 시 자동 정규화 트리거
        - 파싱된 Description → normalization 엔진 호출 → matched_product_id/color_id 자동 설정
        - confidence 표시 + 낮은 신뢰도 건 강조 (UI 배지)
    - [x] 8.2 파싱 결과 확인 화면에 정규화 결과 통합 표시
    - _Requirements: G-09, G-16_

- [x]   9. 신규 vs 기존 제품 자동 분류 (G-19)
    - [x] 9.1 PO 수신 시 개발차트/마스터 대조 → 신규/기존 자동 태깅
        - products 테이블 매칭 → 기존, 미매칭 → 신규
        - 미분류 건 알림 (notifications 테이블 연동)
    - _Requirements: G-19_

- [ ]   10. 파일 원본 관리 확장 (AE 모듈)
    - [x] 10.1 파일 업로드 컴포넌트 — `apps/web/src/components/file-upload.tsx`
        - 드래그&드롭 + 다중 파일 + 진행률 표시 + 50MB 제한
    - [x] 10.2 파일 미리보기 컴포넌트 — `apps/web/src/components/file-preview.tsx`
        - PDF: react-pdf 뷰어, 이미지: 확대/축소/회전, Excel: 시트 미리보기
    - [x] 10.3 파일 버전 관리 (file_attachments.version 활용, 이전 버전 조회)
    - [x] 10.4 파일 검색 (파일명, 업로드일, 연결 엔티티, 파일 유형)
    - [x] 10.5 `apps/web/src/app/files/page.tsx` 재작성 — 파일 중앙 저장소 UI
    - _Requirements: AE-01~AE-06_

- [ ]   11. Checkpoint — 전체 빌드 + PO 파싱 파이프라인 E2E 확인
