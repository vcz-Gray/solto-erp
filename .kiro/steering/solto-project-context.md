---
inclusion: auto
---

# 솔토(SOLTO) ERP 자동화 프로젝트 컨텍스트

## 회사 개요

- 회사명: 솔토 산업 (SOLTO)
- 업종: 인조가죽(합성피혁) 원단 제조/무역 중개
- 본사: 한국
- 공장: 베트남(메인), 한국(유성/원주, C1, CNS), 중국, 청주(전사지 전문)
- 주요 거래 브랜드: Michael Kors(MK), Coach(코치), Kate Spade(KS)
- 납품 대상: 각 브랜드의 완제품 제조업체(가방 봉제업체) 20~30곳
- 현재 IT 인프라: Google Workspace(Gmail, Drive), 엑셀 기반 업무, 카카오톡 소통

## 조직 구조 (6개 팀)

1. MK 오더팀 - MK 브랜드 벌크 오더 수주/관리
2. 코치 오더팀 - Coach 브랜드 벌크 오더 수주/관리
3. MK 개발팀 - MK 브랜드 신규 제품 개발/샘플
4. 코치 개발팀 - Coach 브랜드 신규 제품 개발/샘플
5. 출고팀 - 출고/선적/인보이스/패킹리스트/B&S 장부
6. 경리팀 - 매출/매입 정산, 물품대 관리

## 기술 스택 (구현 완료)

- 모노레포: Turborepo + npm workspaces (Node.js 22.18.0)
- 프론트엔드: Next.js 14+ (App Router) + Tailwind CSS + shadcn/ui
- 배포: Vercel + GitHub Actions (workflow_dispatch 수동 배포)
- 백엔드/DB: Supabase (PostgreSQL + Auth + RLS)
- 캐싱: Vercel KV (Redis) — graceful degradation 포함
- 패키지 구조: apps/web, packages/shared, packages/ui, packages/supabase
- 가상 스크롤: TanStack Table v8 + @tanstack/react-virtual
- 다국어: i18n_terms 테이블 + Vercel KV 캐시 (ko 기본, en/vi 지원)
- 권한/감사: RBAC 10개 역할 + RLS + audit_logs 트리거 + Edge Middleware

## 핵심 비즈니스 프로세스

```
바이어(MK/Coach) → 프로젝션(가오더) 전달
                         ↓
봉제업체(20~30곳) → PO(실주문) 발송 → 솔토 수신
                         ↓
솔토 오더팀 → 위클리(마스터) 파일에 수기 입력
                         ↓
         ┌──────────────────────────────────┐
         │  위클리 = 모든 데이터의 허브      │
         │  (이름은 위클리, 실제 매일 업데이트) │
         └──────────────────────────────────┘
                         ↓
    ┌─────────┬──────────┬──────────┬──────────┐
    PI생성    공장오더    Projection  CEO리포트
    (업체용)  (공장별)    비교표      (데일리)
              ↓
         공장 생산 → 출고 → Invoice/Packing List → B&S 장부
```

## 1순위 과제: Description 정규화 & 마스터코드 체계

- 20~30개 업체가 동일 제품에 대해 서로 다른 이름 사용 (최대 10개 변형)
- 내부 제품코드 체계 없음 (업체 코드도 있는 곳/없는 곳 혼재)
- 현재 100% 수작업 매핑 (담당자 경험 의존)
- 이것이 해결되지 않으면 모든 하위 자동화 불가능
- 해결 방향: 토큰 기반 용어 사전 + AI 유사도 매칭 + 사람 확인 워크플로우

## ERP 도입 실패 이력 & 교훈

- 과거 ERP 도입 시도 → 직원들 "일이 더 많아진다" 피드백으로 폐기
- CEO 철학: "일을 위한 일을 하지 말자"
- 핵심 원칙: 기존 업무 방식 최대한 유지, 뒷단에서 자동화, 직원은 확인만

## 위클리 마스터 파일 핵심 구조

### MK 위클리 (32열)

- TYPE, FACTORY NAME, PO#, MK ARTICLE NAME, MATERIAL COLOR
- Q'ty, Actual ship Q'ty, Open Q'ty, UNIT OF MEASURE
- PO ISSUED DATE, 업체 납기, 공장 납기, SUPPLIER ACTUAL ETD
- INVOICE#, PI 발송여부, MATERIAL PAYMENT TERMS
- (Selling) Unit Price/Total, (Buying) Unit Price/Total
- SHIP TO DESTINATION, SHIP TO METHOD, COMMENTS
- DIVISION, ETD, 바잉엔 셀링 여부, DEVELOPMENT STATUS
- PHYSICAL TEST RESULT, PHYSICAL TEST COMPLETED DATE

### Coach 위클리 (34열)

- FG vendor, PO number, ML, Order Date, confirmed x-mill
- Actual ship date, Order Q'ty, Actual Shipped Q'ty, Open Q'ty
- Unit, LT, **CM# (T코드)**, Color, Description
- Invoice#, Factory/Base/Tooling/Surcharge/Final Price (US$)
- Total Order Value, Ship mode, Plan month, Month plan details
- **Intro & Blanket Details**, Item Code, Order Priority
- SP Request, Remarks

## 핵심 데이터 엔티티 (15개)

1. Product (제품) + ProductAlias (변형명) - Description 정규화 핵심
2. Color (칼라) + ColorAlias (변형명) - P코드 연동
3. Supplier (봉제업체 20~30곳) - PO 양식별 파싱 템플릿
4. Factory (공장 5곳) - 유성/C1/CNS/베트남/청주
5. Season (시즌) - SPR/FA/TR/RS/HOL + 연도
6. PurchaseOrder + OrderLine - PO 수주 관리
7. Shipment + ShipmentLine - 출고/선적 관리
8. BuyingSelling - B&S 장부 (Official/Internal 이중)
9. TransferPaper - 전사지 관리 (롤번호/도수/재고)
10. DevelopmentRecord - 개발 이력/컨펌/테스트
11. AccountsPayable - 물품대/미수금/미지급금

## 자동화 우선순위 요약

- Phase 0 (1~2주): Description 정규화 마스터 DB, 업체/칼라 마스터
- Phase 1 (2~3주): PI, B&S, 라벨, 데일리리포트, 인보이스 자동화
- Phase 2 (3~6주): PO 파싱, 이메일 분류, 공장 배분, 이상 감지
- Phase 3 (1~2개월): 통합 대시보드, OCR, 캘린더 연동
- Phase 4 (2~3개월): 도안 검색, 수요 예측, 성과 평가

## 프로젝트 문서 위치

### 핵심 산출물

- `documents/솔토_ERP_마스터_요구사항_및_구현현황.md` - **마스터 요구사항 및 구현 현황 추적 문서** — 전체 시스템 요구사항 세부 정의 + 구현 진행 상태 추적 + Spec 단위 구현 계획 (SPEC-01~15 로드맵, 모듈별 상세 요구사항 ID, 구현 상태). **스펙 작성 시 반드시 이 문서를 참조할 것.**
- `documents/analysis/솔토_ERP_시스템_요구사항_정의서.md` - **시스템 요구사항 정의서 (SRS)** — 개발 내부용, 최종 시스템 기준 전체 요구사항 (아키텍처, 인증, 보안, 20개 기능 모듈, 데이터 모델, 외부 연동, 비기능 요구사항)
- `documents/analysis/솔토_ERP_구현계획서.md` - ERP 구현 계획서 (5단계 배포, 192 man-days)
- `documents/analysis/솔토_ERP_통합보고서.html` - 통합 보고서 HTML (9개 섹션, 전체 분석 결과)

### 분석 문서

- 인터뷰 원본: `documents/raw/인터뷰/`
- 인터뷰 분석 보고서: `documents/raw/인터뷰 정리/`
- 팀별 파일/양식: `documents/raw/{팀명}/`
- 엑셀 파일 구조 분석: `documents/analysis/`
- 프로세스 분석 문서: `documents/analysis/process/`
    - `01_업무프로세스_전체흐름.md` - 전체 비즈니스 프로세스
    - `02_MK오더팀_상세프로세스.md` - MK 오더팀 상세 (위클리 32열 구조, PO 양식 30+종)
    - `03_코치오더팀_상세프로세스.md` - 코치 오더팀 상세 (T코드/P코드, RMS 연동)
    - `04_MK개발팀_상세프로세스.md` - MK 개발팀 상세 (5개 자동화 카테고리)
    - `05_코치개발팀_상세프로세스.md` - 코치 개발팀 상세 (전사지 관리 핵심)
    - `06_출고팀_상세프로세스.md` - 출고팀 상세 (B&S, 인보이스, 전사지)
    - `07_경리팀_상세프로세스.md` - 경리팀 상세 (정산, 물품대)
    - `08_데이터모델_분석.md` - 15개 엔티티 정의, ER 관계, Supabase 스키마
    - `09_자동화_우선순위.md` - Phase 0~4 로드맵, 리스크, KPI

## 핵심 아키텍처 결정 (SRS 기준)

### 기술 스택

- Frontend: Next.js 14+ (App Router) + Tailwind CSS + shadcn/ui
- Backend/DB: Supabase (PostgreSQL + Auth + Storage + Realtime + Edge Functions)
- 배포: Vercel (Pro Plan)
- 캐싱: Vercel KV (Redis 기반) — 마스터 데이터, 토큰 사전, Alias 매핑, 위클리 집계, 대시보드 KPI
- AI: OpenAI GPT-4 또는 Claude (PO 파싱, Description 매칭, 이메일 분류)
- OCR: Google Vision API (이미지 PO, 테스트 결과)
- 벡터 검색: Supabase pgvector (도안 유사도, Description 유사도)

### 인증/권한

- Supabase Auth (이메일/비밀번호)
- 10개 역할: admin, executive, mk_order, coach_order, mk_dev, coach_dev, shipping, accounting, factory_vn, viewer
- RLS 기반 데이터 접근 제어 (브랜드별 + 역할별)
- B&S Official/Internal 별도 권한 정책

### 20개 기능 모듈

1. 마스터 데이터 (Product/Color/Supplier/Factory/Season)
2. Description 정규화 엔진 (토큰 사전 + AI 매칭 + Human-in-the-Loop)
3. PO 관리 (30+ 양식 파싱: 템플릿 + LLM 2단계)
4. 위클리 마스터 (MK 32열 + Coach 34열, 가상 스크롤, 인라인 편집)
5. PI 관리 (자동 생성 + Gmail API 발송)
6. 공장 오더 배분 (규칙 기반 자동 추천)
7. 출고/선적 (CI, PL, 거래명세표, 4-Point Inspection)
8. B&S 장부 (한국/베트남, Official/Internal, 결재 워크플로우)
9. 개발 관리 (개발차트, 칼라 코멘트 파싱, FDS, 통합 조회)
10. 전사지 관리 (ST-XXXX 롤 추적, FG/FILM 이중 재고)
11. 라벨 생성 (MK/Coach, 샘플/벌크, 템플릿 기반)
12. 데일리 리포트 (자동 생성 + CEO 이메일)
13. Projection 비교 (MK 가오더 vs 실오더, Coach Blanket/VMI/MTO)
14. 물품대 (미수금/미지급금, 연체 알림, 환율)
15. 이메일 연동 (Gmail API, 자동 분류: PO/코멘트/납기/콜아웃)
16. 대시보드 (CEO + 팀별, 실시간 KPI)
17. 이상 데이터 감지 (수량/단가/납기 이상치 + 알림)
18. 도안 이미지 검색 (벡터 임베딩 + 코사인 유사도)
19. 테스트 결과 OCR (SGS PDF 테이블 추출 + Pass/Fail 자동 판정)
20. 캘린더/일정 (Google Calendar API + 카카오톡/Slack 알림)
