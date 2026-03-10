# Design Document — SPEC-15 AI 어시스턴트 (자연어 질의)

## Overview

AI 어시스턴트 채팅 UI, 질의 로그/템플릿 DB, 관리 페이지를 구현한다. Text-to-SQL 엔진(Edge Function + LLM)은 후속 구현이며, 이번 단계에서는 DB 스키마 + 타입 + 질의 로그/템플릿 CRUD + 채팅 UI 셸을 구축한다.

## DB Schema

1. ai_query_logs — AI 질의 로그
2. ai_query_templates — 사전 정의 질의 템플릿

## Pages

- `/ai` — AI 어시스턴트 채팅 UI (전체 페이지)
- 사이드바에 AI 어시스턴트 메뉴 추가

## Server Actions

- `ai.ts` — getQueryLogs, getQueryTemplates
