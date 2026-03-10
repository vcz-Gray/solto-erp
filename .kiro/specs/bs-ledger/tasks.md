# Implementation Plan: SPEC-05 B&S 장부 + 결재 워크플로우

## Overview

B&S(Buying & Selling) 장부 관리, 결재 워크플로우, 환율 마스터, CEO 보고용 자동 정리. 대상 모듈: K(B&S), D-32~34(환율)

## Tasks

- [x]   1. DB 스키마 (완료)
    - [x] 1.1 buying_selling, buying_selling_lines 테이블 (00030~00031)
    - [x] 1.2 approval_histories, delegate_approvers 테이블 (00032~00033)
    - [x] 1.3 exchange_rates 테이블 (00029)
    - [x] 1.4 RLS 정책

- [x]   2. 타입 정의 + Server Actions 기본 (완료)
    - [x] 2.1 B&S 관련 TypeScript 타입 정의
    - [x] 2.2 B&S Server Actions (getBuyingSellingRecords, createBSRecord, approveBSRecord 등)
    - [x] 2.3 환율 Server Actions (getExchangeRates, createExchangeRate)
    - [x] 2.4 B&S 리포트 + 환율 환산 로직

- [x]   3. UI 페이지 기본 (완료)
    - [x] 3.1 B&S 목록 (/bs) — 기간/업체/브랜드 필터
    - [x] 3.2 B&S 상세 (/bs/[id])
    - [x] 3.3 B&S 결재 (/bs/approval)
    - [x] 3.4 B&S 리포트 (/bs/report)
    - [x] 3.5 환율 관리 (/bs/exchange-rates)

- [x]   4. 출고 → B&S 자동 연동 완성 (K-03)
    - [x] 4.1 출고 확정 시 B&S 레코드 자동 생성 (SPEC-04 Task 4와 연동)
        - Official/Internal 이중 관리 지원 (record_type)
        - 개인 솔토 / 법인 솔토 구분
    - [x] 4.2 B&S 자동 생성 시 환율 자동 적용 (거래일 기준)
    - _Requirements: K-03_

- [x]   5. CEO B&S 워크플로우 자동화 (K-10)
    - [x] 5.1 출고팀 B&S 작성 → CEO 보고 자동 정리
        - CEO 전용 B&S 요약 뷰 (자금 계획, 송금 관리)
        - 월간/주간 B&S 요약 자동 생성
    - [x] 5.2 CEO B&S 리포트 PDF/Excel 자동 생성 + 이메일 발송
    - _Requirements: K-10_

- [x]   6. 결재 워크플로우 고도화 (K-06~K-08)
    - [x] 6.1 다단계 결재 (작성자 → 팀장 → CEO)
    - [x] 6.2 대리 결재자 설정 (delegate_approvers 활용)
    - [x] 6.3 결재 요청 시 알림 (notifications 연동)
    - [x] 6.4 결재 이력 타임라인 뷰
    - _Requirements: K-06~K-08_

- [ ]   7. 환율 마스터 관리 확장 (D-32~D-34)
    - [x] 7.1 환율 자동 조회 — 외부 API 연동 (한국은행 API 또는 exchangerate-api)
        - 일일 기준 환율 자동 저장
    - [x] 7.2 환율 적용 규칙 — 거래일 기준 환율 자동 적용, 수동 오버라이드 가능
    - [x] 7.3 환율 이력 차트 (Recharts)
    - _Requirements: D-32~D-34_

- [x]   8. B&S 한국/베트남 분리 관리 (K-11)
    - [x] 8.1 region 필터 (한국/베트남) + 지역별 B&S 요약
    - [x] 8.2 지역별 통화 자동 적용 (한국=KRW, 베트남=USD)
    - _Requirements: K-11_

- [ ]   9. Checkpoint — B&S 자동 연동 + 결재 E2E 확인
