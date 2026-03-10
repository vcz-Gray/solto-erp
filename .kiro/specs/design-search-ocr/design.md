# Design Document — SPEC-14 도안 이미지 AI 검색 + 테스트 OCR + 리핏 패턴

## Overview

도안 이미지 DB(벡터 임베딩 + 유사도 검색), 테스트 결과 OCR(PDF → 자동 Pass/Fail), 리핏 패턴 관리를 위한 DB + 타입 + Server Actions + UI를 구현한다. AI 처리(벡터 임베딩, OCR, 리핏 생성)는 후속 Edge Function으로 구현하며, 이번 단계에서는 데이터 CRUD + 관리 UI를 우선 구축한다.

## DB Schema

1. design_images — 도안 이미지 + 벡터 임베딩 (pgvector 확장 필요, 우선 embedding 컬럼은 TEXT로 placeholder)
2. test_results — 테스트 결과 헤더
3. test_result_items — 테스트 항목별 결과
4. repeat_patterns — 리핏 패턴 이력

## Pages

- `/designs` — 도안 DB 관리 (그리드 뷰)
- `/designs/search` — 유사도 검색
- `/tests` — 테스트 이력
- `/tests/upload` — 테스트 결과 업로드
- `/repeats` — 리핏 이력

## Server Actions

- `designs.ts` — getDesignImages, getDesignImage
- `tests.ts` — getTestResults, getTestResult, getTestResultItems
- `repeats.ts` — getRepeatPatterns
