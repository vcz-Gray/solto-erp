# Implementation Plan: SPEC-15 AI 어시스턴트 (자연어 질의)

## Overview

자연어 질의 → Text-to-SQL → 결과 시각화. 전체 사용자 대상 AI 기반 데이터 조회 인터페이스. 대상 모듈: AH(AI어시스턴트)

## Tasks

- [x]   1. DB 스키마 (완료)
    - [x] 1.1 ai_assistant 테이블 (00065)

- [x]   2. 타입 정의 + Server Actions 기본 (완료)
    - [x] 2.1 AI 관련 TypeScript 타입 정의
    - [x] 2.2 AI Server Actions

- [x]   3. UI 페이지 기본 (완료)
    - [x] 3.1 AI 페이지 (/ai)

- [x]   4. 자연어 질의 UI (AH-01)
    - [x] 4.1 AI 채팅 인터페이스 — ai/page.tsx
    - [x] 4.2 질의 입력 자동완성 (최근 질의, 자주 묻는 질의 제안)
    - _ai/page.tsx: 자동완성 구현_

- [x]   5. Text-to-SQL 엔진 (AH-02)
    - [x] 5.1 Supabase Edge Function — text-to-sql
    - [x] 5.2 역할 기반 데이터 접근 제어
    - [x] 5.3 SQL 실행 타임아웃 + 결과 행 수 제한 (최대 1,000행)
    - _text-to-sql/index.ts: role-based access + 30s timeout + 1000 row limit_

- [x]   6. 질의 결과 시각화 (AH-03)
    - [x] 6.1 결과 자동 시각화
    - [x] 6.2 결과 자연어 요약 (LLM 기반)
    - [x] 6.3 원본 SQL + 데이터 토글 표시
    - _ai/page.tsx: SQL 토글 + 자연어 요약_

- [x]   7. 질의 이력 + 템플릿 (AH-05~AH-06)
    - [x] 7.1 질의 이력 관리 UI
    - [x] 7.2 사전 정의 질의 템플릿 UI

- [ ]   8. Checkpoint — AI 질의 → SQL → 시각화 E2E 확인
