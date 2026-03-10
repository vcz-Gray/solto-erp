# Design Document — SPEC-12 이메일 연동

## Overview

이메일 수신/발송 로그 관리, 분류 규칙 관리. 핵심 DB(email_logs, email_rules), 타입, 이메일 로그 조회, 수신함 UI를 우선 구현. Gmail API 연동, LLM 분류, 자동 PO 파싱 큐 등록은 후속.

## DB Schema

1. email_logs — 이메일 수신/발송 로그
2. email_rules — 분류 규칙

## Pages

- `/email` — 이메일 수신함
