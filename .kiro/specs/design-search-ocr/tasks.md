# Implementation Plan: SPEC-14 도안 이미지 AI 검색 + 테스트 OCR + 리핏 패턴

## Overview

도안 이미지 벡터 유사도 검색, 테스트 결과 PDF OCR 자동 추출, 리핏 패턴 AI 자동 생성. 대상 모듈: U(도안검색), V(테스트OCR), AA(리핏패턴)

## Tasks

- [x]   1. DB 스키마 (완료)
    - [x] 1.1 design_images 테이블 (00063)
    - [x] 1.2 test_results, test_result_items 테이블 (00070)
    - [x] 1.3 repeat_patterns 테이블 (00070)
    - [x] 1.4 RLS 정책

- [x]   2. UI 페이지 기본 (완료)
    - [x] 2.1 도안 관리 페이지 (/designs)
    - [x] 2.2 테스트 결과 페이지 (/tests)
    - [x] 2.3 리핏 패턴 페이지 (/repeats)

- [x]   3. 도안 DB 구축 + 벡터 임베딩 (U-01)
    - [x] 3.1 도안 이미지 업로드 → Supabase Storage 저장
    - [x] 3.2 Supabase Edge Function — design-embedding
    - [x] 3.3 과거 시즌 도안 일괄 임베딩

- [x]   4. 도안 유사도 검색 (U-02~U-05)
    - [x] 4.1 유사도 검색 엔진 — design-search.ts
    - [x] 4.2 검색 결과 UI — designs/search/page.tsx
    - [x] 4.3 유사 도안 발견 → 기존 리핏 활용 / 미발견 → 신규 리핏 의뢰
    - _apps/web/src/app/designs/search/compare/page.tsx_

- [x]   5. 도안 관리 UI 고도화 (U-06)
    - [x] 5.1 도안 그리드 뷰 (썸네일 + 메타데이터) + 시즌/브랜드/제품 필터 + 상세 뷰어
    - _apps/web/src/app/designs/page.tsx (page-rebuild.tsx 통합)_

- [x]   6. 테스트 결과 OCR (V-01~V-06)
    - [x] 6.1 테스트 결과 PDF 업로드 UI
    - [x] 6.2 Supabase Edge Function — test-ocr
    - [x] 6.3 OCR 결과 미리보기 UI
    - [x] 6.4 자동 Pass/Fail 판정
    - [x] 6.5 개발차트 자동 업데이트 제안
    - [x] 6.6 테스트 이력 + Pass/Fail 통계
    - _autoUpdateDevChartFromTestResult() in development.ts, tests/history/page.tsx_

- [x]   7. 리핏 패턴 AI 자동 생성 (AA-01~AA-06)
    - [x] 7.1 도안 파일 업로드
    - [x] 7.2 리핏 가능성 분석
    - [x] 7.3 AI 기반 리핏 패턴 자동 생성
    - [x] 7.4 리핏 결과 미리보기
    - [x] 7.5 리핏 파일 다운로드 + 브랜드 컨펌 요청
    - [x] 7.6 리핏 이력 관리

- [ ]   8. Checkpoint — 도안 검색 + OCR + 리핏 E2E 확인
