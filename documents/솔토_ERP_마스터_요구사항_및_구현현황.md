# 솔토 ERP 마스터 요구사항 및 구현 현황 추적 문서

> 문서 버전: 2.6  
> 최종 업데이트: 2026-03-10  
> 목적: 전체 시스템 요구사항의 세부 정의 + 구현 진행 상태 추적 + Spec 단위 구현 계획  
> 상태 범례: ✅ 구현 완료 | 🔄 부분 구현 | ⬜ 미구현 | 🚫 보류/향후  
> 변경 이력: v2.0 — 인터뷰(1/2), AX 1순위 작업 보고, AX 파일인덱스 현황분석 인사이트 반영

---

## 목차

1. [시스템 개요 및 설계 원칙](#1-시스템-개요-및-설계-원칙)
2. [구현 현황 요약](#2-구현-현황-요약)
3. [Spec 단위 구현 계획](#3-spec-단위-구현-계획)
4. [모듈별 세부 요구사항 및 구현 상태](#4-모듈별-세부-요구사항-및-구현-상태)
5. [인프라 및 비기능 요구사항](#5-인프라-및-비기능-요구사항)
6. [외부 연동](#6-외부-연동)
7. [데이터 모델](#7-데이터-모델)

---

## 1. 시스템 개요 및 설계 원칙

### 1.1 시스템 목적

솔토 산업의 인조가죽 원단 무역 중개 업무를 통합 관리하는 웹 기반 ERP 시스템.
현재 100% 엑셀+이메일 기반 업무를 단계적으로 자동화하되, 기존 업무 방식의 최소 변경을 원칙으로 한다.

### 1.2 핵심 설계 원칙

| 원칙          | 설명                                                                                                                                                                |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 최소 오버헤드 | CEO 철학 "일을 위한 일을 하지 말자" — 이전 ERP 도입 실패 원인이 직원 업무 증가였음. 베트남 법인 반 이상이 부정적 반응. 직원에게 추가 입력 작업을 절대 요구하지 않음 |
| 뒷단 자동화   | 사용자는 "이거 맞아?" 확인만, 시스템이 자동 처리. 기존 업무 방식(이메일 PO 수신 → 위클리 입력) 그대로 유지하면서 뒷단에서 AI가 자동 매핑                            |
| 점진적 도입   | 엑셀 병행 운영 → 점진적 전환. 코치부터 선 구축(난이도 낮음, 빠른 성과 확인) → MK 확장 순서                                                                          |
| 단일 소스     | 위클리 마스터의 역할을 DB가 대체, Single Source of Truth. "마스터만 딱 제대로 잡아놓으면 그다음에 어떤 식으로 분류해서 내보내냐만 정해주면 됨" (출고팀)             |
| 실시간 가시성 | 모든 팀이 동일한 데이터를 실시간으로 조회. CEO는 "돈 남는지 안 남는지만 알면 됨" — 최소한의 관리 오버헤드                                                           |
| ERP 아닌 AX   | 모든 팀이 "ERP 수준"의 통합을 원하지만 "ERP의 복잡함"은 거부. 지능형 자동화(AI/Automation)를 통한 점진적 개선이 최적 전략                                           |

### 1.3 현황 진단 — 핵심 문제

#### 1.3.1 Description 정규화 = 모든 자동화의 전제 조건 (AX 1순위)

솔토의 모든 업무는 위클리 파일이라는 단일 엑셀에서 파생된다. 위클리에 데이터를 넣는 첫 번째 단계가 "20~30개 업체에서 각기 다른 이름으로 들어오는 PO의 제품명을 하나로 통합하는 작업"이며, 이것이 100% 수작업으로 이루어지고 있다.

| 핵심 수치                  | 값                                                                   |
| -------------------------- | -------------------------------------------------------------------- |
| PO 발신 업체 수            | 20~30개                                                              |
| 동일 제품의 서로 다른 이름 | ~10개 이상                                                           |
| 내부 마스터코드 체계       | 없음 (MK는 코드 없음, 코치만 T코드/P코드 존재)                       |
| 수작업 매핑 비율           | 100%                                                                 |
| 매핑 기준                  | "최신 이름" + 핵심 단어(semi lux, soft 등)로 담당자가 경험 기반 판단 |

#### 1.3.2 Description 불일치 유형 (6가지)

| 유형             | 예시                                | 발생 원인                |
| ---------------- | ----------------------------------- | ------------------------ |
| 약어/풀네임 혼용 | SIG SM ↔ SIGNATURE SMALL            | 업체별 관행              |
| 속성 추가/생략   | MKC SIG SM ↔ MKC SIG SM SEMI LUX    | 가공처리(유광) 별도 표기 |
| 이름 변경 이력   | 구명칭 사용 업체 존재               | 시점별 명칭 변경         |
| 코드 체계 불일치 | 업체A: ABC-123 / 업체B: 코드 없음   | 각 업체 자체 코드        |
| 소재 정보 혼입   | "PU Leather 1.2mm" 등 Material 포함 | 일부 업체 관행           |
| 단순 오타        | 한두 글자 차이                      | 수기 입력                |

#### 1.3.3 Description 미정규화 시 차단되는 하위 자동화

```
PO 수신 (20~30개 업체, 다양한 양식)
  │
  ▼  ← ★ 여기가 막힘 ★
[Description 정규화] ← 현재 100% 수작업
  │
  ▼
위클리 마스터 (모든 데이터의 허브)
  ├→ PI 자동 생성/발송
  ├→ 공장별 오더리스트
  ├→ Projection 비교표
  ├→ Commercial Invoice / Packing List
  ├→ B&S (Buying & Selling) 장부
  ├→ 라벨 자동생성
  ├→ 거래명세표
  └→ 데일리/CEO 리포트
```

#### 1.3.4 전사 파일 현황

| 부서        | 파일 수 | 핵심 파일                                                  |
| ----------- | ------- | ---------------------------------------------------------- |
| MK 오더팀   | ~45     | 위클리(마스터), PI, 발주서, Projection, 업체별 파일        |
| 코치 오더팀 | ~25     | 위클리 마스터, 연간 정리, 일일 보고                        |
| MK 개발팀   | ~35     | 5개 서브폴더 (PO분석/Comment정리/라벨생성/조회시스템/도안) |
| 코치 개발팀 | ~25     | 5개 서브폴더 (라벨/자료정리/포토샵/인보이스/테스트)        |
| 출고팀      | ~25     | 가장 많은 요청(14건), 8개 서브폴더, B&S/인보이스/전사지    |
| 경리팀      | ~8      | B&S 한국/베트남, 물품대                                    |
| **합계**    | **143** | 6개 부서, 35개 디렉토리, 40+ AX 요청                       |

#### 1.3.5 인터뷰 기반 업무 프로세스 핵심 인사이트

| 발견 사항                   | 상세                                                                                                                          |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| 위클리 = 매일 업데이트      | 이름은 "위클리"이지만 실제로는 매일 업데이트되는 마스터 데이터 파일. 6개 팀이 모두 이 위클리를 기반으로 작업                  |
| CI + PL = 세트 문서         | Commercial Invoice(돈 받으려고 보내는 서류) + Packing List(물건 나갔는지 알려주는 서류)는 항상 세트로 생성. 내용 거의 동일    |
| 인보이스 번호 체계          | V=베트남, K=한국, G=거래명세표. 예: ST-26-V0001(베트남), ST-26-K0001(한국)                                                    |
| 개인 솔토 + 법인 솔토       | 회사가 개인/법인 이중 구조. B&S에서 구분 필요                                                                                 |
| 공장 배분 기준              | 개발팀이 아이템별 공장 배정 파일 보유. 오더팀은 이를 참조하여 수기 입력. 시그니처→유성/C1, 프린트→베트남, 3자가공→CNS         |
| 코치 플랜 시스템            | 1~12월, 4시즌/년. 플랜별 인트로 날짜(뉴욕 매장 입고일) 연동. 빠른 플랜부터 처리                                               |
| CEO B&S 워크플로우          | 출고팀이 B&S 작성 → CEO에게 보고 → CEO가 자신의 파일로 재정리(자금 계획, 송금 관리). CEO 파일 자동화 시 업무 1/10로 감소 가능 |
| 테스트 결과 기준            | 3급 이상 = Pass, 3급 이하 = Fail. 인증 공장은 자체 테스트 가능, 미인증(한국 공장)은 SGS 등 외부 기관 필수                     |
| 전사지 그룹핑 복잡성        | 같은 전사지를 여러 아이템이 공유하지만 칼라명이 미묘하게 다름. P코드 기반 분류 가능하나 신규 칼라 시 새 P코드 생성 필요       |
| 공장명/도착지명 불일치      | 제품명 외에도 공장명, 도착지명이 각 팀/문서마다 다르게 기재. 같은 사전 방식으로 통일 필요                                     |
| 이메일 분류 미구현          | 현재 Gmail 수동 확인, 라벨링 없음. PO/칼라코멘트/납기요청/콜아웃 자동 분류 필요                                               |
| 카카오톡 = 주요 내부 메신저 | 한국 공장과의 소통은 카카오톡. 출고 통보, 긴급 알림 채널                                                                      |
| 리핏 작업 외주              | 도안 연결 작업은 외부 업체 1명이 담당. AI 자동화 가능성 있음                                                                  |
| PSD 분판 정보 추출          | 코치 개발팀: 전사지 분판/도수 정보를 PSD 파일에서 수기 캡처로 정리 중. psd-tools로 자동화 요청                                |
| 리핏 패턴 자동 생성 필요    | 브랜드 도안(AI/PDF)을 야드 단위 seamless repeat로 변환. 외주 1명 담당, 건당 2~3일 소요 — 병목 구간. AA 모듈로 신설            |
| 공정 관리/생산 추적 부재    | 코치 개발팀: 아이템별 공정 단계 추적, 복수 투입(1차/2차/3차) 관리, 납기 임박 알림 필요. AB 모듈로 신설                        |
| 샘플 원단 재고 관리 부재    | 코치 개발팀: 칼라별 잔여 미터 수 추적, 시즌 간 이월 관리. 전사지(M)와 별개. AC 모듈로 신설                                    |
| 신규/기존 제품 자동 분류    | MK 개발팀: PO 수신 시 신규 아이템과 기존 아이템 자동 분류 요청. G-19로 추가                                                   |
| 국내 소규모 거래선 특화     | 개인 이메일(한메일/네이버) 사용, 거래명세표(인보이스 번호 없음), 회사 도메인 없는 업체 관리. J-17로 추가                      |
| 공장 출고 데이터 수신       | 공장에서 매일 이메일/엑셀로 롤별 출고 데이터 전달 → 수동 패킹리스트 반영. 자동화 필요. J-16으로 추가                          |

### 1.4 기술 스택

| 계층           | 기술                              | 용도                     |
| -------------- | --------------------------------- | ------------------------ |
| 모노레포       | Turborepo + npm (Node.js 22.18.0) | 빌드 오케스트레이션      |
| 프론트엔드     | Next.js 14+ (App Router)          | SSR, Server Actions      |
| UI             | Tailwind CSS + shadcn/ui          | 컴포넌트 시스템          |
| DB             | Supabase PostgreSQL               | 메인 데이터베이스        |
| 인증           | Supabase Auth                     | 이메일/비밀번호, JWT     |
| 파일 저장      | Supabase Storage                  | PO, 도안, 테스트 결과    |
| 실시간         | Supabase Realtime                 | WebSocket 구독           |
| Edge Functions | Supabase Edge Functions (Deno)    | LLM, OCR, 스케줄러       |
| 캐싱           | Vercel KV (Redis)                 | 마스터 데이터, 토큰 사전 |
| 배포           | Vercel + GitHub Actions           | CI/CD                    |
| 테이블         | TanStack Table v8 + react-virtual | 대용량 가상 스크롤       |
| AI/LLM         | OpenAI GPT-4 / Claude             | PO 파싱, 매칭, 분류      |
| OCR            | Google Vision API                 | 이미지 PO, 테스트 PDF    |
| 벡터 검색      | Supabase pgvector                 | 도안 유사도              |
| 이메일         | Gmail API                         | PO 수신, PI 발송         |
| 캘린더         | Google Calendar API               | 납기/마감 일정           |
| PDF            | @react-pdf/renderer               | PI, 인보이스, 라벨       |
| Excel          | SheetJS (xlsx)                    | PO 파싱, 내보내기        |
| 차트           | Recharts                          | 대시보드 시각화          |
| 파일 미리보기  | react-pdf + @react-pdf/renderer   | PDF/이미지 원본 뷰어     |
| 온보딩         | react-joyride                     | 신규 사용자 가이드 투어  |

### 1.5 사용자 그룹 및 역할 (10개)

| 역할          | 코드        | 인원  | 주요 기능                |
| ------------- | ----------- | ----- | ------------------------ |
| 시스템 관리자 | admin       | 1명   | 전체 관리                |
| CEO/경영진    | executive   | 1~2명 | 대시보드, B&S 조회       |
| MK 오더팀     | mk_order    | 2~3명 | MK PO, 위클리, PI        |
| 코치 오더팀   | coach_order | 2~3명 | Coach PO, 위클리, PI     |
| MK 개발팀     | mk_dev      | 2~3명 | 개발차트, 라벨, 도안     |
| 코치 개발팀   | coach_dev   | 2~3명 | 개발차트, 전사지, 테스트 |
| 출고팀        | shipping    | 2~3명 | 출고, 인보이스, B&S      |
| 경리팀        | accounting  | 1~2명 | B&S 정산, 물품대         |
| 베트남 공장   | factory_vn  | 3~5명 | 오더 조회, 출고 입력     |
| 뷰어          | viewer      | -     | 읽기 전용                |

---

## 2. 구현 현황 요약

### 2.1 전체 진행률

| 대분류                    | 전체 항목 | 완료 | 부분 | 미구현 | 진행률 |
| ------------------------- | --------- | ---- | ---- | ------ | ------ |
| A. 인프라/모노레포        | 12        | 12   | 0    | 0      | 100%   |
| B. DB 스키마/마이그레이션 | 14+57     | 71   | 0    | 0      | 100%   |
| C. 인증/권한              | 15        | 10   | 5    | 0      | 83%    |
| D. 마스터 데이터          | 25        | 10   | 15   | 0      | 50%    |
| E. 위클리 마스터          | 20        | 8    | 12   | 0      | 50%    |
| F. Description 정규화     | 15        | 6    | 9    | 0      | 50%    |
| G. PO 관리                | 19        | 12   | 3    | 4      | 71%    |
| H. PI 관리                | 10        | 8    | 1    | 1      | 85%    |
| I. 공장 오더 배분         | 8         | 1    | 0    | 7      | 13%    |
| J. 출고/선적 관리         | 17        | 13   | 1    | 3      | 79%    |
| K. B&S 장부               | 12        | 9    | 1    | 2      | 79%    |
| L. 개발 관리              | 14        | 8    | 2    | 4      | 64%    |
| M. 전사지 관리            | 10        | 6    | 2    | 2      | 70%    |
| N. 라벨 생성              | 6         | 1    | 1    | 4      | 25%    |
| O. 데일리 리포트          | 8         | 2    | 0    | 6      | 25%    |
| P. Projection 비교        | 8         | 2    | 1    | 5      | 31%    |
| Q. 물품대                 | 10        | 6    | 1    | 3      | 65%    |
| R. 이메일 연동            | 10        | 1    | 0    | 9      | 10%    |
| S. 대시보드               | 18        | 6    | 3    | 9      | 42%    |
| T. 이상 데이터 감지       | 10        | 3    | 1    | 6      | 35%    |
| U. 도안 이미지 검색       | 6         | 1    | 0    | 5      | 8%     |
| V. 테스트 결과 OCR        | 6         | 0    | 1    | 5      | 8%     |
| W. 캘린더/일정            | 6         | 1    | 0    | 5      | 8%     |
| X. 실시간/알림            | 12        | 1    | 0    | 11     | 4%     |
| Y. 공통 UI/UX             | 31        | 8    | 12   | 11     | 45%    |
| Z. CI/CD/운영             | 10        | 8    | 2    | 0      | 90%    |
| AA. 리핏 패턴 자동 생성   | 6         | 0    | 1    | 5      | 8%     |
| AB. 공정 관리/생산 추적   | 10        | 4    | 1    | 5      | 45%    |
| AC. 샘플 재고 관리        | 6         | 1    | 1    | 4      | 25%    |
| AD. 조직도/주소록         | 6         | 0    | 0    | 6      | 0%     |
| AE. 파일 원본 관리        | 6         | 0    | 2    | 4      | 17%    |
| AF. 시스템 관리           | 10        | 0    | 1    | 9      | 5%     |
| AG. 협업/소통             | 8         | 0    | 0    | 8      | 0%     |
| AH. AI 어시스턴트         | 6         | 2    | 0    | 4      | 17%    |

### 2.2 완료된 Spec

| Spec                        | 상태      | 설명                                                                              |
| --------------------------- | --------- | --------------------------------------------------------------------------------- |
| solto-erp-monorepo-setup    | ✅ 완료   | 모노레포, DB, 인증, 마스터 데이터, 위클리, 정규화, CI/CD 기초 구현                |
| po-management               | 🔄 진행중 | PO 관리 — DB/Actions/Pages 구현됨, 파싱 엔진/Gmail 연동 미완                      |
| pi-management               | 🔄 진행중 | PI 관리 — DB/Actions/Pages/PDF 구현됨, Gmail 연동 미완                            |
| shipment-management         | 🔄 진행중 | 출고/선적 — DB/Actions/Pages/CI·PL·거래명세표 PDF 구현됨, 출고→B&S 자동 연동 미완 |
| bs-ledger                   | 🔄 진행중 | B&S 장부 — DB/Actions/Pages/결재/리포트/환율환산 구현됨, 출고→B&S 자동 연동 미완  |
| development-management      | 🔄 진행중 | 개발 관리 — DB/Actions/Pages/공정추적/일괄입력 구현됨, Gmail 연동/FDS UI 미완     |
| transfer-paper-label        | 🔄 진행중 | 전사지/라벨 — DB/Actions/Pages/발주·출고·재고관리 구현됨, PDF 생성/PSD 추출 미완  |
| report-projection           | 🔄 진행중 | 리포트/Projection — DB/Actions/Pages 구현됨, 스케줄러/발송 미완                   |
| accounts-payable            | 🔄 진행중 | 물품대 — DB/Actions/Pages 구현됨, 자동 연동/리포트 미완                           |
| dashboard-anomaly           | 🔄 진행중 | 대시보드/이상감지 — DB/Actions/KPI·차트·Todo 구현됨, 규칙엔진 미완                |
| email-integration           | 🔄 진행중 | 이메일 — DB/Pages 구현됨, Gmail API 실제 연동 미완                                |
| factory-allocation-calendar | 🔄 진행중 | 캘린더 — DB/Pages 구현됨, Google Calendar API 연동 미완                           |
| realtime-notification       | 🔄 진행중 | 알림 — DB/Pages 구현됨, Realtime/트리거 시스템 미완                               |
| design-search-ocr           | 🔄 진행중 | 도안/OCR — DB/Pages 구현됨, 벡터 검색/OCR 엔진 미완                               |
| ai-assistant                | 🔄 진행중 | AI 어시스턴트 — DB/Actions/Pages 구현됨, Text-to-SQL 엔진 미완                    |
| phase1-ui-rebuild           | ⬜ 미시작 | shadcn/ui 기반 전체 UI 재구축 (16개 요구사항 정의됨, 태스크 미시작)               |

---

## 3. Spec 단위 구현 계획

전체 시스템을 아래 Spec 단위로 나누어 순차 구현한다. 각 Spec은 독립적으로 배포 가능하며, 선행 의존성을 따른다.

### 3.1 Spec 로드맵

```
[SPEC-01] UI 재구축 (phase1-ui-rebuild)          ← 현재 위치
    ↓
[SPEC-02] PO 관리 + PO 파싱 엔진
    ↓
[SPEC-03] PI 자동 생성 + 이메일 발송
    ↓
[SPEC-04] 출고/선적 + 인보이스/PL 자동 생성
    ↓
[SPEC-05] B&S 장부 + 결재 워크플로우
    ↓
[SPEC-06] 개발 관리 (개발차트 + 칼라 코멘트 + FDS)
    ↓
[SPEC-07] 전사지 관리 + 라벨 생성
    ↓
[SPEC-08] 데일리 리포트 + Projection 비교
    ↓
[SPEC-09] 물품대 (미수금/미지급금)
    ↓
[SPEC-10] 통합 대시보드 + 이상 데이터 감지
    ↓
[SPEC-11] 실시간 통신 + 알림 + 협업
    ↓
[SPEC-12] 이메일 연동 (Gmail API 자동 분류)
    ↓
[SPEC-13] 공장 오더 배분 + 캘린더 연동
    ↓
[SPEC-14] 도안 이미지 AI 검색 + 테스트 OCR
    ↓
[SPEC-15] AI 어시스턴트 (자연어 질의)
```

### 3.2 Spec별 상세

| Spec ID | 이름                 | 선행 의존 | 예상 공수 | 대상 모듈                | 우선순위    |
| ------- | -------------------- | --------- | --------- | ------------------------ | ----------- |
| SPEC-01 | UI 재구축            | -         | 2주       | Y, C, D, E, F, S, AD, AF | P0 (진행중) |
| SPEC-02 | PO 관리              | SPEC-01   | 3주       | G, AE                    | P1          |
| SPEC-03 | PI 자동 생성         | SPEC-01   | 1주       | H                        | P1          |
| SPEC-04 | 출고/선적            | SPEC-02   | 2주       | J                        | P1          |
| SPEC-05 | B&S 장부             | SPEC-04   | 2주       | K                        | P1          |
| SPEC-06 | 개발 관리            | SPEC-01   | 2주       | L, AB, AC                | P1          |
| SPEC-07 | 전사지 + 라벨        | SPEC-06   | 2주       | M, N                     | P2          |
| SPEC-08 | 리포트 + Projection  | SPEC-02   | 1주       | O, P                     | P2          |
| SPEC-09 | 물품대               | SPEC-05   | 1주       | Q                        | P2          |
| SPEC-10 | 대시보드 + 이상감지  | SPEC-05   | 2주       | S, T                     | P2          |
| SPEC-11 | 실시간 + 알림 + 협업 | SPEC-04   | 2주       | X, AG                    | P3          |
| SPEC-12 | 이메일 연동          | SPEC-02   | 2주       | R                        | P3          |
| SPEC-13 | 공장 배분 + 캘린더   | SPEC-02   | 2주       | I, W                     | P3          |
| SPEC-14 | 도안 AI + OCR        | SPEC-06   | 3주       | U, V, AA                 | P4          |
| SPEC-15 | AI 어시스턴트        | SPEC-10   | 2주       | AH                       | P4          |

### 3.3 AX 구현 우선순위 매트릭스 (비즈니스 영향도 × 실현 난이도)

#### Phase 1: 즉시 가능 (1~2주) — 빠른 성과 창출

| 항목                     | 대상                         | 현황                      | 영향                   |
| ------------------------ | ---------------------------- | ------------------------- | ---------------------- |
| 위클리 → 파생문서 자동화 | PI, 인보이스, 라벨           | 일부 VBA 존재 → 전체 통일 | 매일 반복 수작업 제거  |
| B&S 자동생성             | 한국/베트남 B&S, 사장님 보고 | 출고팀 수기 작성          | CEO 보고 자동화 (매일) |
| 라벨 자동생성            | Sample 라벨, 개발팀 라벨     | 엑셀 템플릿 수기 입력     | 속도 향상 + 오류 감소  |
| 이메일 자동 분류 & 알림  | PO 수신, 지시사항            | Gmail 수동 확인           | 놓치는 요청 제거       |

#### Phase 2: 2~4주 이내 — 데이터 기반 마련

| 항목                    | 대상                       | 난이도                    | 영향                    |
| ----------------------- | -------------------------- | ------------------------- | ----------------------- |
| PO 자동 파싱            | 20~30 업체 다양 양식       | 높음 (OCR + 구조 인식)    | 위클리 입력 100% 자동화 |
| Description 정규화      | 제품명 통합 (20~30개 업체) | 높음 (모든 자동화의 근본) | 전체 자동화 기반        |
| 이상 데이터 감지 & 알림 | 오류/불일치 자동 감지      | 중간                      | 오더 정확성 향상        |
| 공장별 생산 일정 최적화 | 유성, C1, CNS 공장         | 중간                      | 생산 효율성             |

#### Phase 3: 1~2개월 — 통합 시스템

| 항목                    | 대상                   | 기술                | 영향                  |
| ----------------------- | ---------------------- | ------------------- | --------------------- |
| 통합 조회 시스템        | 웹 기반 통합 대시보드  | 웹 앱 (Next.js)     | 전사 실시간 상황 파악 |
| 테스트 결과 OCR & 정리  | SGS, 공장 테스트 PDF   | OCR (테이블 인식)   | 품질 추적 자동화      |
| PSD 분판 정보 자동 추출 | 전사지 분판, 도수 정보 | PSD 메타데이터 파싱 | 전사지 관리 체계화    |
| 캘린더 & 알림 연동      | 납기, 진행상황 추적    | Calendar + 카카오톡 | 납기 관리 자동화      |

#### Phase 4: 2~3개월 이후 — 고급 기능

| 항목                    | 대상                        | 기술                 | 영향                |
| ----------------------- | --------------------------- | -------------------- | ------------------- |
| 도안 이미지 유사도 검색 | 신규 도안 vs 기존 도안 비교 | 벡터 임베딩 + 유사도 | 중복 도안 개발 방지 |
| 전사지 그룹핑 자동화    | 아이템 + 칼라 + P코드 조합  | 규칙 기반 + ML       | 전사지 관리 효율화  |
| 수요 예측 & 최적 재고   | Projection vs 실제 오더     | 시계열 예측 모델     | 재고 최적화         |
| 공급업체 성과 평가      | 납기율, 품질, 가격          | SLA 기반 스코어링    | 협력사 관리 체계화  |

### 3.4 리스크 및 완화 전략

| 리스크                         | 영향                           | 완화 방안                                                                                           |
| ------------------------------ | ------------------------------ | --------------------------------------------------------------------------------------------------- |
| Description 표준화 지연        | 모든 자동화 지연 (근본 원인)   | 초기 30% 자동 분류 + 70% 수동 검증, 학습형 사전으로 점진적 정확도 상승                              |
| 업체 양식 수시 변경            | PO 파싱 자동화 난이도 증가     | 사전을 고정이 아닌 "학습형"으로 운영. 신규 변형 → 자동 후보 추천 + 확인 후 사전 누적                |
| 유사 제품 오판                 | 다른 제품을 같은 제품으로 매핑 | 유사도 임계값 보수적 설정. "세미 럭스" 같은 가공 관련 핵심 토큰은 필수 구분 토큰으로 지정           |
| 현업 직원 저항 (ERP 실패 경험) | 도입 지연, 수용도 저하         | 직원에게 추가 입력 작업 요구하지 않음. 기존 업무 방식 유지 + 뒷단 AI 자동 매핑. "이거 맞아?" 확인만 |
| 코치 vs MK 체계 차이           | 구현 난이도 차이               | 코치부터 선 구축(T코드 체계 존재, 난이도 낮음) → MK 확장. 코치 성공 경험이 MK 팀 수용도 레퍼런스    |
| 베트남 팀 협력                 | 원격 팀 참여도 부족            | 비동기 문서화 + 정기 온라인 회의                                                                    |
| 데이터 정확성                  | 자동화된 오류 반복             | 이상 데이터 감지 시스템 구축 (Phase 2)                                                              |

### 3.5 AI 강화 추천 백로그 (데이터 축적 후 검토)

> 아래 항목은 6개월~1년간 데이터가 충분히 축적된 후 도입을 검토하는 AI 강화 기능입니다.
> 현재 정식 요구사항에는 포함하지 않으며, 데이터 기반이 마련되면 우선순위를 재평가합니다.

| #    | 기능                   | 설명                                                                                 | 선행 조건                |
| ---- | ---------------------- | ------------------------------------------------------------------------------------ | ------------------------ |
| BL-1 | AI 이상 거래 패턴 감지 | 단순 임계값이 아닌 ML 기반 이상 패턴 감지, 계절성/트렌드 고려한 스마트 알림          | T 모듈 데이터 6개월+     |
| BL-2 | PO 수요 예측           | 시즌별/업체별 과거 오더 패턴 학습 → 다음 시즌 예상 물량 예측, Projection 정확도 향상 | P 모듈 데이터 2시즌+     |
| BL-3 | 문서 템플릿 AI 생성    | PI/인보이스/라벨 등 문서 양식을 업체별로 AI가 최적화 제안                            | H, J 모듈 운영 3개월+    |
| BL-4 | 공급망 리스크 스코어링 | 업체별 납기 준수율, 품질 이력, 가격 변동성 종합 스코어 + 대체 업체 추천              | J, AB 모듈 데이터 6개월+ |
| BL-5 | 스마트 알림 우선순위   | AI가 긴급도/중요도 자동 판단하여 알림 우선순위 조정, 알림 피로도 감소                | X 모듈 운영 3개월+       |
| BL-6 | 자동 보고서 내러티브   | 데일리/월간 리포트에 "전월 대비 MK 매출 12% 증가, 주요 원인은..." AI 서술 자동 추가  | O 모듈 데이터 3개월+     |

### 3.6 성공 지표

| 지표                                   | 현재                           | 목표                                       |
| -------------------------------------- | ------------------------------ | ------------------------------------------ |
| PO Description → 내부 제품명 매핑 방식 | 100% 수작업 (담당자 경험 의존) | 자동 매핑 85%+ / 확인만 필요 10% / 신규 5% |
| 위클리 신규 PO 입력 소요 시간          | 건당 3~5분 (확인·검색 포함)    | 건당 30초 미만 (확인 클릭만)               |
| 오입력(잘못된 제품 매핑) 발생률        | 비정기 발생 (발견 시 수정)     | 자동 교차검증으로 사전 차단                |
| 마스터코드 기반 하위 문서 자동 생성    | 불가능                         | PI, 오더리스트, Invoice 등 순차 연결 가능  |
| Phase 1 완료                           | -                              | 일일 반복 업무 50% 자동화                  |
| Phase 2 완료                           | -                              | PO 입력 90% 자동화                         |
| Phase 3 완료                           | -                              | 실시간 통합 조회 가능                      |
| 최종 목표                              | -                              | CEO 만족도 (최소한의 관리 오버헤드 유지)   |

---

## 4. 모듈별 세부 요구사항 및 구현 상태

---

### A. 인프라 / 모노레포 구조

| ID   | 요구사항                                                                                 | 상태 | 비고                          |
| ---- | ---------------------------------------------------------------------------------------- | ---- | ----------------------------- |
| A-01 | Turborepo 기반 모노레포 구조 (apps/web, packages/shared, packages/ui, packages/supabase) | ✅   |                               |
| A-02 | Node.js 22.18.0 (.nvmrc 고정)                                                            | ✅   |                               |
| A-03 | Next.js 14+ App Router (apps/web)                                                        | ✅   |                               |
| A-04 | TypeScript strict mode 공유 설정                                                         | ✅   |                               |
| A-05 | ESLint + Prettier 공유 설정                                                              | ✅   |                               |
| A-06 | Tailwind CSS + shadcn/ui 설정                                                            | ✅   | 기본 설정만, UI 재구축 필요   |
| A-07 | packages/shared (타입, 스키마, 유틸리티, 상수)                                           | ✅   |                               |
| A-08 | packages/supabase (클라이언트 팩토리: 브라우저/서버/미들웨어)                            | ✅   |                               |
| A-09 | packages/ui (공유 컴포넌트 라이브러리)                                                   | ✅   | 기초만, shadcn/ui 재구축 필요 |
| A-10 | .env.example (Supabase, OpenAI, Anthropic, Vercel KV)                                    | ✅   |                               |
| A-11 | npm install && npm run dev 정상 동작                                                     | ✅   |                               |
| A-12 | Turborepo 파이프라인 (build, lint, typecheck, dev)                                       | ✅   |                               |

---

### B. DB 스키마 / 마이그레이션

| ID   | 요구사항                                                                                                                                          | 상태 | 비고                       |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | -------------------------- |
| B-01 | Supabase CLI 설정 (supabase/config.toml)                                                                                                          | ✅   |                            |
| B-02 | user_profiles 테이블 + role CHECK + JWT claim 트리거                                                                                              | ✅   | 00001                      |
| B-03 | products 테이블 (internal_code, canonical_name, brand, product_type, thickness, width, backing, is_double_sided, coach_t_code, moq, unit, status) | ✅   | 00002                      |
| B-04 | suppliers 테이블 (name, short_name, country, brand_domain, po_format, payment_terms, contact, sap_vendor_no)                                      | ✅   | 00003                      |
| B-05 | product_aliases 테이블 (alias_name, supplier_id, confidence, verified, verified_by)                                                               | ✅   | 00004                      |
| B-06 | colors 테이블 (canonical_name, p_code, hex_code, brand, status)                                                                                   | ✅   | 00005                      |
| B-07 | color_aliases 테이블                                                                                                                              | ✅   | 00006                      |
| B-08 | seasons 테이블 (code, brand, year, season_type, fy_code, status)                                                                                  | ✅   | 00008                      |
| B-09 | order_lines 테이블 (MK 32열 + Coach 34열 통합, GENERATED 파생 필드)                                                                               | ✅   | 00009                      |
| B-10 | token_dictionary 테이블 (token, category, canonical_form, synonyms, priority)                                                                     | ✅   | 00010                      |
| B-11 | audit_logs 테이블 + 7개 테이블 트리거                                                                                                             | ✅   | 00011                      |
| B-12 | i18n_terms 테이블                                                                                                                                 | ✅   | 00012                      |
| B-13 | RLS 정책 (전 테이블, 역할별 ALLOW, 브랜드별 접근 제어)                                                                                            | ✅   | 00013                      |
| B-14 | 인덱스 + 시즌 마감 트리거 + 시드 데이터 + 롤백 스크립트                                                                                           | ✅   | 00014, seed.sql, rollback/ |

**미생성 테이블 (향후 Spec에서 마이그레이션 추가 필요):**

> ⚠️ 아래 목록은 v2.0 작성 시점 기준이었으나, 이후 마이그레이션 00015~00069가 추가되어 대부분 생성 완료됨.
> ✅ = 생성 완료, ⬜ = 미생성

| 테이블                      | 상태 | 마이그레이션 | 설명                                                                                                  |
| --------------------------- | ---- | ------------ | ----------------------------------------------------------------------------------------------------- |
| purchase_orders             | ✅   | 00015        | PO 헤더 (po_number, supplier_id, season_id, brand, source_file_path, parse_method, status)            |
| po_parse_templates          | ✅   | 00016        | 업체별 PO 파싱 템플릿                                                                                 |
| po_parse_lines              | ✅   | 00017        | PO 파싱 라인                                                                                          |
| po_parse_history            | ✅   | 00018        | PO 파싱 이력                                                                                          |
| file_attachments            | ✅   | 00019        | 파일 첨부 (entity_type, entity_id, file_path, file_name, file_size, version, uploaded_by)             |
| pi_documents                | ✅   | 00021        | PI 문서                                                                                               |
| pi_document_lines           | ✅   | 00022        | PI 문서 라인                                                                                          |
| pi_send_logs                | ✅   | 00023        | PI 발송 로그                                                                                          |
| shipments                   | ✅   | 00025        | 출고 헤더 (factory_id, shipment_date, ship_method, invoice_number)                                    |
| shipment_lines              | ✅   | 00026        | 출고 라인 (shipment_id, order_line_id, shipped_qty, roll_count)                                       |
| hs_codes                    | ✅   | 00027        | HS Code 관리                                                                                          |
| exchange_rates              | ✅   | 00029        | 환율 (date, from_currency, to_currency, rate, source)                                                 |
| buying_selling              | ✅   | 00030        | B&S 장부 (record_type, region, category, buying/selling_amount, approval_status)                      |
| buying_selling_lines        | ✅   | 00031        | B&S 라인                                                                                              |
| approval_histories          | ✅   | 00032        | 결재 이력                                                                                             |
| delegate_approvers          | ✅   | 00033        | 대리 결재자                                                                                           |
| development_records         | ✅   | 00035        | 개발 이력 (product_id, color_id, season_id, dev_status, color_comment, fds_data JSONB)                |
| color_comments              | ✅   | 00036        | 칼라 코멘트                                                                                           |
| process_stages              | ✅   | 00037        | 공정 단계                                                                                             |
| production_tracking         | ✅   | 00038        | 공정 추적 (order_line_id, batch_number, stage, qty, updated_at, factory_report_id)                    |
| order_qty_changes           | ✅   | 00039        | 오더 수량 변동 이력                                                                                   |
| sample_inventory            | ✅   | 00040        | 샘플 재고 (product_id, color_id, factory_id, season_id, qty_meters, updated_at)                       |
| transfer_groups             | ✅   | 00042        | 전사지 그룹                                                                                           |
| transfer_papers             | ✅   | 00043        | 전사지 (roll_number, plate_count, fg_stock, film_stock)                                               |
| transfer_orders             | ✅   | 00044        | 전사지 발주                                                                                           |
| transfer_shipments          | ✅   | 00045        | 전사지 출고                                                                                           |
| labels                      | ✅   | 00046        | 라벨                                                                                                  |
| daily_reports               | ✅   | 00048        | 데일리 리포트                                                                                         |
| report_settings             | ✅   | 00049        | 리포트 설정                                                                                           |
| projections                 | ✅   | 00050        | Projection 데이터 (season_id, product_id, projected_qty)                                              |
| accounts_payable            | ✅   | 00052        | 물품대 (supplier_id, transaction_type, amount, due_date, status)                                      |
| payment_records             | ✅   | 00053        | 입출금 기록                                                                                           |
| monthly_closings            | ✅   | 00054        | 월말 마감                                                                                             |
| dashboard_anomaly           | ✅   | 00056        | 이상 데이터 로그                                                                                      |
| todos_insights_usage        | ✅   | 00057        | Todo/인사이트/사용량                                                                                  |
| notifications               | ✅   | 00059        | 알림 (user_id, type, title, body, channels, is_read)                                                  |
| email_logs                  | ✅   | 00061        | 이메일 수신/발송 로그                                                                                 |
| calendar_events             | ✅   | 00062        | 캘린더 이벤트                                                                                         |
| design_images               | ✅   | 00063        | 도안 이미지 벡터 (embedding vector, metadata)                                                         |
| ai_assistant                | ✅   | 00065        | AI 질의 로그 (user_id, query_text, generated_sql, result_summary, execution_time_ms)                  |
| pending_factory_shipments   | ✅   | 00070        | 공장 출고 데이터 수신 대기 (factory_id, order_line_id, quantity, status)                              |
| production_stage_history    | ✅   | 00070        | 공정 단계 이동 이력 (production_tracking_id, from_stage_id, to_stage_id)                              |
| transfer_stock_transactions | ✅   | 00070        | 전사지 재고 입출고 이력 (transfer_paper_id, transaction_type, stock_type, quantity)                   |
| transfer_shipment_lines     | ✅   | 00070        | 전사지 출고 라인 (transfer_shipment_id, transfer_paper_id, quantity, stock_type)                      |
| test_results                | ✅   | 00070        | 테스트 결과 (product_id, color_id, test_type, test_institution, overall_result)                       |
| test_result_items           | ✅   | 00070        | 테스트 결과 항목 (test_result_id, test_item_name, standard_value, actual_value, result)               |
| repeat_patterns             | ✅   | 00070        | 리핏 패턴 (design_image_id, repeat_type, width_cm, height_cm, generation_type, status)                |
| factory_allocations         | ✅   | 00070        | 공장 배분 (order_line_id, factory_id, allocated_quantity, status)                                     |
| user_activity_logs          | ⬜   | -            | 사용자 활동 로그 (user_id, action, page, ip_address, user_agent, created_at)                          |
| user_favorites              | ⬜   | -            | 즐겨찾기 (user_id, entity_type, entity_id, pinned_at)                                                 |
| system_notices              | ⬜   | -            | 시스템 공지 (title, content, is_active, start_date, end_date, created_by)                             |
| code_masters                | ⬜   | -            | 공통 코드 (group_code, code, name, sort_order, is_active)                                             |
| user_todos                  | ⬜   | -            | 개인 할일 (user_id, title, entity_type, entity_id, due_date, auto_generated, rule_type, completed_at) |
| entity_comments             | ⬜   | -            | 엔티티 코멘트 (entity_type, entity_id, user_id, content, parent_id, mentions JSONB, pinned)           |

---

### C. 인증 / 권한 관리

| ID   | 요구사항                                                                                  | 상태 | Spec    | 비고                               |
| ---- | ----------------------------------------------------------------------------------------- | ---- | ------- | ---------------------------------- |
| C-01 | 이메일/비밀번호 로그인 (Supabase Auth signInWithPassword)                                 | ✅   | 완료    |                                    |
| C-02 | 로그인 실패 시 에러 메시지 표시                                                           | ✅   | 완료    |                                    |
| C-03 | Pending_User(is_active=false) 로그인 차단 + "승인 대기 중" 메시지                         | ✅   | 완료    |                                    |
| C-04 | 로그인 폼 shadcn/ui 컴포넌트 (Card, Input, Button, Label)                                 | 🔄   | SPEC-01 | 기본 구현됨, shadcn/ui 재구축 필요 |
| C-05 | 로그인 폼 Zod 스키마 유효성 검사                                                          | ✅   | 완료    |                                    |
| C-06 | 로그인 로딩 스피너 + 중복 제출 방지                                                       | 🔄   | SPEC-01 | 기본 구현, UI 개선 필요            |
| C-07 | 비밀번호 재설정 (이메일 링크)                                                             | ✅   | 완료    |                                    |
| C-08 | 회원가입 폼 (이름, 이메일, 비밀번호, 역할) + Zod 검증                                     | ✅   | 완료    |                                    |
| C-09 | 비밀번호 강도 표시기                                                                      | 🔄   | SPEC-01 | UI 재구축 시 추가                  |
| C-10 | 회원가입 완료 → "관리자 승인 대기" 안내 페이지                                            | ✅   | 완료    |                                    |
| C-11 | 관리자 Pending_User 목록 (이름, 이메일, 역할, 가입일)                                     | ✅   | 완료    |                                    |
| C-12 | 관리자 승인 (is_active=true, role 확정) + Confirmation_Dialog                             | 🔄   | SPEC-01 | 기능 있음, UI 개선 필요            |
| C-13 | 관리자 거부 (rejection_reason 기록) + Confirmation_Dialog                                 | 🔄   | SPEC-01 | 기능 있음, UI 개선 필요            |
| C-14 | Next.js Middleware 라우트 보호 (세션 검증, 역할 확인, 403)                                | ✅   | 완료    |                                    |
| C-15 | 세션 만료 24시간 + Rate Limiting (IP 기반 분당 60회)                                      | ✅   | 완료    |                                    |
| C-16 | 권한 관리 UI (역할별 메뉴 접근/데이터 접근 범위 조회·수정 화면, ROLE_ROUTES 매핑 관리)    | ⬜   | SPEC-01 | SaaS ERP 필수 — 관리자 전용        |
| C-17 | 사용자 활동 로그 (로그인/로그아웃/페이지 접근 이력 기록 + 관리자 조회 화면)               | ⬜   | SPEC-01 | user_activity_logs 테이블 필요     |
| C-18 | 데이터 잠금/해제 (관리자가 특정 기간/시즌 데이터를 잠금 처리하여 수정 방지, 월말 마감 등) | ⬜   | SPEC-01 | 시즌 마감(C-31) 확장               |

---

### D. 마스터 데이터 관리

#### D.1 제품(Product)

| ID   | 요구사항                                                                                 | 상태 | Spec    | 비고                                       |
| ---- | ---------------------------------------------------------------------------------------- | ---- | ------- | ------------------------------------------ |
| D-01 | 제품 목록 테이블 (internal_code, canonical_name, brand, product_type, thickness, status) | 🔄   | SPEC-01 | 기본 구현, shadcn/ui DataTable 재구축 필요 |
| D-02 | 제품 텍스트 검색 (internal_code + canonical_name + alias + coach_t_code 통합)            | 🔄   | SPEC-01 | Server Action 있음, UI 개선 필요           |
| D-03 | 제품 필터 (brand, product_type, status)                                                  | 🔄   | SPEC-01 |                                            |
| D-04 | 제품 컬럼별 정렬                                                                         | 🔄   | SPEC-01 |                                            |
| D-05 | 제품 페이지네이션 (20/50/100건)                                                          | 🔄   | SPEC-01 |                                            |
| D-06 | 제품 생성 Dialog + Zod 검증                                                              | 🔄   | SPEC-01 |                                            |
| D-07 | internal_code 자동 생성 ({BRAND}-{TYPE_ABBR}-{SEQ})                                      | ✅   | 완료    |                                            |
| D-08 | 제품 수정 Dialog                                                                         | 🔄   | SPEC-01 |                                            |
| D-09 | 제품 삭제 (soft delete + Confirmation_Dialog)                                            | 🔄   | SPEC-01 |                                            |
| D-10 | 제품 CRUD Toast 알림                                                                     | 🔄   | SPEC-01 |                                            |
| D-11 | ProductAlias 관리 (alias_name, supplier_id, confidence, verified)                        | ✅   | 완료    | Server Action 구현됨                       |
| D-12 | 제품 Excel 일괄 업로드 / 내보내기                                                        | ✅   | 완료    | Server Action 구현됨                       |
| D-13 | 제품별 오더 이력 조회 (OrderLine 연결)                                                   | ⬜   | SPEC-02 | PO 관리 구현 후                            |
| D-14 | 제품별 개발 이력 조회 (DevelopmentRecord 연결)                                           | ⬜   | SPEC-06 | 개발 관리 구현 후                          |

#### D.2 칼라(Color)

| ID   | 요구사항                                                 | 상태 | Spec    | 비고 |
| ---- | -------------------------------------------------------- | ---- | ------- | ---- |
| D-15 | 칼라 목록 테이블 (canonical_name, p_code, brand, status) | 🔄   | SPEC-01 |      |
| D-16 | 칼라 검색/필터/정렬/페이지네이션                         | 🔄   | SPEC-01 |      |
| D-17 | 칼라 생성/수정 Dialog + Zod 검증 (P코드 PXXXXX 형식)     | 🔄   | SPEC-01 |      |
| D-18 | 칼라 삭제 (soft delete + Confirmation_Dialog)            | 🔄   | SPEC-01 |      |
| D-19 | ColorAlias 관리                                          | ✅   | 완료    |      |
| D-20 | 신규 P코드 생성 시 자동 칼라 레코드 생성                 | ✅   | 완료    |      |

#### D.3 업체(Supplier)

| ID   | 요구사항                                                                          | 상태 | Spec     | 비고              |
| ---- | --------------------------------------------------------------------------------- | ---- | -------- | ----------------- |
| D-21 | 업체 목록 테이블 (name, short_name, country, brand_domain, payment_terms, status) | 🔄   | SPEC-01  |                   |
| D-22 | 업체 검색/필터/정렬/페이지네이션                                                  | 🔄   | SPEC-01  |                   |
| D-23 | 업체 생성/수정 Dialog + Zod 검증                                                  | 🔄   | SPEC-01  |                   |
| D-24 | 업체 그룹 관리 (group_id 자기 참조)                                               | ✅   | 완료     |                   |
| D-25 | 업체별 PO 이력 / 출고 이력 / 물품대 현황 조회                                     | ⬜   | SPEC-02+ | 관련 모듈 구현 후 |

#### D.4 공장(Factory)

| ID   | 요구사항                                                                           | 상태 | Spec    | 비고 |
| ---- | ---------------------------------------------------------------------------------- | ---- | ------- | ---- |
| D-26 | 공장 목록 테이블 (name, location, country, factory_type, capacity_monthly, status) | 🔄   | SPEC-01 |      |
| D-27 | 공장 CRUD + Zod 검증                                                               | 🔄   | SPEC-01 |      |
| D-28 | 5개 공장 시드 데이터 (베트남, 유성, C1, CNS, 청주)                                 | ✅   | 완료    |      |

#### D.5 시즌(Season)

| ID   | 요구사항                                                           | 상태 | Spec    | 비고             |
| ---- | ------------------------------------------------------------------ | ---- | ------- | ---------------- |
| D-29 | 시즌 목록 테이블 (code, brand, year, season_type, fy_code, status) | 🔄   | SPEC-01 |                  |
| D-30 | 시즌 CRUD + Zod 검증                                               | 🔄   | SPEC-01 |                  |
| D-31 | 시즌 CLOSED 시 데이터 편집 잠금 + Confirmation_Dialog              | ✅   | 완료    | DB 트리거 구현됨 |

#### D.6 환율(Exchange Rate)

| ID   | 요구사항                                                                  | 상태 | Spec    | 비고                        |
| ---- | ------------------------------------------------------------------------- | ---- | ------- | --------------------------- |
| D-32 | 환율 마스터 관리 화면 (USD/KRW 일일 환율 입력, 이력 조회, 기본 환율 설정) | ⬜   | SPEC-05 | B&S, 물품대에서 참조        |
| D-33 | 환율 자동 조회 (외부 API 연동 또는 수동 입력, 일일 기준 환율 저장)        | ⬜   | SPEC-05 | exchange_rates 테이블 필요  |
| D-34 | 환율 적용 규칙 (거래일 기준 환율 자동 적용, 수동 오버라이드 가능)         | ⬜   | SPEC-05 | B&S/물품대 자동 환산에 사용 |

---

### E. 위클리 마스터 (중앙 허브)

| ID   | 요구사항                                                                  | 상태 | Spec    | 비고                                        |
| ---- | ------------------------------------------------------------------------- | ---- | ------- | ------------------------------------------- |
| E-01 | MK/Coach 브랜드 탭 전환 (shadcn/ui Tabs)                                  | 🔄   | SPEC-01 | 기본 구현, UI 재구축 필요                   |
| E-02 | MK 위클리 32열 구조 표시                                                  | 🔄   | SPEC-01 | 컬럼 정의됨, UI 재구축 필요                 |
| E-03 | Coach 위클리 34열 구조 표시 (CM#, base_price, tooling_cost, surcharge 등) | 🔄   | SPEC-01 |                                             |
| E-04 | TanStack Table v8 + react-virtual 가상 스크롤 (최대 30,000행)             | 🔄   | SPEC-01 | VirtualDataTable 컴포넌트 있음, 재구축 필요 |
| E-05 | 좌측 고정 열 (업체명, PO#, 아이템명, 칼라)                                | 🔄   | SPEC-01 |                                             |
| E-06 | 인라인 편집 (셀 클릭→편집, Tab→다음, Enter→저장, Esc→취소)                | 🔄   | SPEC-01 | InlineEditCell 있음, 재구축 필요            |
| E-07 | 행 색상 코딩 (WHITE=미출고, ORANGE=출고완료, GRAY=캔슬)                   | 🔄   | SPEC-01 |                                             |
| E-08 | 다중 컬럼 필터 (업체, 시즌, 상태, 납기 범위)                              | 🔄   | SPEC-01 |                                             |
| E-09 | 다중 컬럼 정렬                                                            | 🔄   | SPEC-01 |                                             |
| E-10 | 전체 텍스트 검색                                                          | 🔄   | SPEC-01 |                                             |
| E-11 | 자동 계산 (Open Q'ty, Selling/Buying Total)                               | ✅   | 완료    | DB GENERATED 컬럼                           |
| E-12 | 셀 변경 → Server Action → DB 저장 + Toast                                 | 🔄   | SPEC-01 |                                             |
| E-13 | 시즌별 탭/필터 (T26 W, T26 M, F26 W, F26 M, VIETNAM)                      | 🔄   | SPEC-01 |                                             |
| E-14 | Optimistic Locking (updated_at 기반 동시 편집 충돌 방지)                  | ✅   | 완료    | Server Action 구현됨                        |
| E-15 | Excel 내보내기 (기존 엑셀 양식 유지)                                      | ✅   | 완료    |                                             |
| E-16 | Excel 가져오기 (마이그레이션용 일괄 업로드)                               | ✅   | 완료    |                                             |
| E-17 | 베트남 시트 특수 처리 (SEASON, SIMONE PDT MONTH, CHEMICAL TEST 추가 컬럼) | ⬜   | SPEC-01 |                                             |
| E-18 | 열 리사이즈/재정렬 (사용자별 커스텀 레이아웃 저장)                        | ⬜   | SPEC-01 |                                             |
| E-19 | 실시간 동기화 (다른 사용자 변경 사항 반영)                                | ⬜   | SPEC-11 | Supabase Realtime                           |
| E-20 | Presence (같은 시트 편집 중인 사용자 표시)                                | ⬜   | SPEC-11 |                                             |

---

### F. Description 정규화 엔진

| ID   | 요구사항                                                                                | 상태 | Spec    | 비고                                       |
| ---- | --------------------------------------------------------------------------------------- | ---- | ------- | ------------------------------------------ |
| F-01 | 토큰 사전 목록 테이블 (token, category, canonical_form, synonyms, priority, status)     | 🔄   | SPEC-01 | Server Action 있음, UI 재구축 필요         |
| F-02 | 토큰 사전 검색/필터(카테고리)/정렬/페이지네이션                                         | 🔄   | SPEC-01 |                                            |
| F-03 | 토큰 생성/수정/비활성화 Dialog + Zod 검증                                               | 🔄   | SPEC-01 |                                            |
| F-04 | 토큰 변경 시 Vercel KV 캐시 무효화                                                      | ✅   | 완료    |                                            |
| F-05 | Description 정규화 로직 (토큰 분해 → 분류 → 핵심 추출 → Product 매칭 → confidence 계산) | ✅   | 완료    | packages/shared/src/utils/normalization.ts |
| F-06 | confidence ≥ 0.85 → 자동 ProductAlias 생성 (verified=false)                             | ✅   | 완료    |                                            |
| F-07 | 0.70 ≤ confidence < 0.85 → 후보 목록 반환                                               | ✅   | 완료    |                                            |
| F-08 | confidence < 0.70 → 수동 처리 큐 라우팅                                                 | ✅   | 완료    |                                            |
| F-09 | Human-in-the-Loop 확인 큐 UI (원본 Description, 매칭 Product, confidence, 출처)         | 🔄   | SPEC-01 | 기본 UI 있음, 재구축 필요                  |
| F-10 | 확인 큐 액션: 승인 / 거부 / 다른 제품 선택 / 신규 생성                                  | 🔄   | SPEC-01 |                                            |
| F-11 | 일괄 승인 (동일 패턴 다건)                                                              | ✅   | 완료    | batchApproveMatches                        |
| F-12 | 확인/거부 시 토큰 사전 자동 업데이트 (synonyms 추가)                                    | ✅   | 완료    |                                            |
| F-13 | 정규화 통계 카드 (전체 Alias, 확인 완료, 미확인, 평균 신뢰도)                           | 🔄   | SPEC-01 |                                            |
| F-14 | 카테고리별 토큰 분포 표시                                                               | 🔄   | SPEC-01 |                                            |
| F-15 | 최근 7일 매칭 처리 추이 (일별 승인/거부 건수)                                           | 🔄   | SPEC-01 |                                            |

---

### G. PO 관리 (Purchase Order)

> **인터뷰 인사이트:**
>
> - 20~30개 업체에서 PDF/XLS/XLSX/이메일 본문/JPG 등 다양한 형식으로 PO 수신
> - 업체마다 양식이 다르고, 같은 업체도 시점에 따라 양식 변경
> - MK는 업체별 자유양식, 코치는 시스템 기반(T코드 부여, 양식 표준화) — 난이도 차이 큼
> - Coach RMS에서 RMPO-Confirm PO 53열 데이터 다운로드 가능
> - 코치부터 선 구축(난이도 낮음) → MK 확장 순서 권장

| ID   | 요구사항                                                                                            | 상태 | Spec    | 비고                                                      |
| ---- | --------------------------------------------------------------------------------------------------- | ---- | ------- | --------------------------------------------------------- |
| G-01 | Gmail API 자동 PO 수집 (PO 관련 이메일 감지 → 첨부파일 추출)                                        | ⬜   | SPEC-02 | Gmail API 미연동                                          |
| G-02 | 수동 PO 업로드 (드래그&드롭 / 파일 선택, PDF/XLS/XLSX/IMG 지원)                                     | ✅   | SPEC-02 | uploadPO + Storage 업로드 구현                            |
| G-03 | 업체별 PO 파싱 템플릿 등록 (파일 형식, 데이터 시작 위치, 필드 매핑, 특수 규칙)                      | ✅   | SPEC-02 | po_parse_templates 테이블 + po-templates.ts               |
| G-04 | 1단계 파싱: 템플릿 기반 파싱 (Excel SheetJS + PDF 텍스트 추출 + 템플릿 매핑)                        | ✅   | SPEC-02 | po-parser.ts 파싱 엔진 구현 (SheetJS + 템플릿 매핑)       |
| G-05 | 2단계 파싱: LLM 기반 동적 파싱 (비구조화 PDF, 이미지 PO, 중국어 PO 대응)                            | ⬜   | SPEC-02 | 미구현                                                    |
| G-06 | OCR 파싱: 이미지 PO (JT, JY 등) → Google Vision API → LLM 구조화                                    | ⬜   | SPEC-02 | 미구현                                                    |
| G-07 | Coach RMS 연동: RMPO-Confirm PO 53열 자동 파싱 (T코드/P코드/SAP Vendor# 기반 자동 매칭)             | ⬜   | SPEC-02 | 미구현                                                    |
| G-08 | PO 파싱 결과 확인 화면 (원본 PO 뷰어 + 파싱 결과 테이블 나란히 비교)                                | ✅   | SPEC-02 | /po/[id]/review 페이지 구현                               |
| G-09 | Description 정규화 엔진 연동 (파싱된 Description → Product 자동 매칭 + confidence 표시)             | 🔄   | SPEC-02 | matched_product_id/color_id 필드 존재, 자동 연동 미완     |
| G-10 | 파싱 결과 일괄 승인 / 개별 수정 / 전체 거부(재파싱)                                                 | ✅   | SPEC-02 | approveAllLines, approveSelectedLines, rejectAndReparse   |
| G-11 | 승인 시 → OrderLine 자동 생성 + 위클리 반영                                                         | ✅   | SPEC-02 | approveAllLines에서 order_lines insert 구현               |
| G-12 | purchase_orders 테이블 생성 (po_number, supplier_id, season_id, brand, source_file_path 등)         | ✅   | SPEC-02 | 00015 마이그레이션 완료                                   |
| G-13 | po_parse_templates 테이블 생성 (업체별 파싱 템플릿 저장)                                            | ✅   | SPEC-02 | 00016 마이그레이션 완료                                   |
| G-14 | PO 목록 화면 (상태별 필터: RECEIVED/PARSING/CONFIRMED/PROCESSING/COMPLETED/CANCELLED)               | ✅   | SPEC-02 | /po/page.tsx + getPurchaseOrders (필터/정렬/페이지네이션) |
| G-15 | PO 상세 화면 (PO 헤더 + 연결된 OrderLine 목록)                                                      | ✅   | SPEC-02 | /po/[id]/page.tsx + getPurchaseOrder                      |
| G-16 | PO 파싱 신뢰도(parse_confidence) 표시 + 낮은 신뢰도 건 강조                                         | 🔄   | SPEC-02 | parse_confidence 필드 존재, UI 표시 미확인                |
| G-17 | PO 파일 Storage 저장 (Supabase Storage, 원본 보존)                                                  | ✅   | SPEC-02 | Supabase Storage 'solto-files' 버킷 + file_attachments    |
| G-18 | PO 파싱 이력 관리 (파싱 방법, 시간, 확인자, 수정 내역)                                              | ✅   | SPEC-02 | po_parse_history 테이블 + getPOParseHistory               |
| G-19 | 신규 vs 기존 제품 자동 분류 (PO 수신 시 개발차트/마스터 대조 → 신규/기존 자동 태깅, 미분류 건 알림) | ⬜   | SPEC-02 | 인터뷰2 ~35:41 MK 개발팀 요청                             |

---

### H. PI 관리 (Proforma Invoice)

| ID   | 요구사항                                                                               | 상태 | Spec    | 비고                                                        |
| ---- | -------------------------------------------------------------------------------------- | ---- | ------- | ----------------------------------------------------------- |
| H-01 | PI 대상 자동 필터링 (pi_sent=false, status=PENDING/PRODUCING인 OrderLine)              | ✅   | SPEC-03 | getPITargets: pi_sent=false, status IN (PENDING, PRODUCING) |
| H-02 | 업체별 OrderLine 자동 그룹핑                                                           | ✅   | SPEC-03 | supplier_name + brand 기반 그룹핑 구현                      |
| H-03 | PI 문서 자동 생성 (PDF: 솔토 헤더 + 수신 업체 + 오더 라인 + 결제 조건 + 합계)          | ✅   | SPEC-03 | pi-pdf.tsx + pi-pdf-button.tsx 구현                         |
| H-04 | PI 미리보기 (PDF 뷰어) + 담당자 확인                                                   | ✅   | SPEC-03 | pi-pdf-button.tsx 미리보기 구현                             |
| H-05 | Gmail API 자동 발송 (제목: "[SOLTO] PI - {supplier} / {season} / {date}", PI PDF 첨부) | 🔄   | SPEC-03 | 발송 로직 구조 있으나 실제 Gmail API 미연동 (placeholder)   |
| H-06 | 발송 완료 시 pi_sent=true 자동 업데이트                                                | ✅   | SPEC-03 | confirmAndSendPI에서 order_lines.pi_sent=true 업데이트      |
| H-07 | PI 이력 목록 (발송 날짜, 업체, 금액, 상태)                                             | ✅   | SPEC-03 | /pi/history + getPIDocuments (필터/정렬/페이지네이션)       |
| H-08 | PI 재발송 (기존 PI 수정 후 재발송)                                                     | ✅   | SPEC-03 | resendPI 구현 (RESENT 상태 + 로그 기록)                     |
| H-09 | PI 발송 로그 (발송 시간, 수신자 이메일, 상태 기록)                                     | ✅   | SPEC-03 | /pi/logs + getPISendLogs                                    |
| H-10 | PI Excel 형식 생성 옵션 (PDF 외 Excel 첨부 선택 가능)                                  | ⬜   | SPEC-03 | 미구현                                                      |

---

### I. 공장 오더 배분

> **인터뷰 인사이트:**
>
> - 개발팀이 아이템별 공장 배정 파일을 보유 — 오더팀은 이를 참조하여 수기 입력
> - 공장 배분은 위클리에 없고, 별도 파일에서 칼라별로 공장을 나눔
> - 공장명이 팀/문서마다 다르게 기재됨 (예: 스텔라 본사 아래 인도네시아/중국/필리핀 공장)
> - 공장명 통일이 Description 정규화와 함께 필수 선행 작업

| ID   | 요구사항                                                                                       | 상태 | Spec    | 비고                                     |
| ---- | ---------------------------------------------------------------------------------------------- | ---- | ------- | ---------------------------------------- |
| I-01 | 미배분 오더 목록 (factory_id=NULL인 OrderLine)                                                 | ⬜   | SPEC-13 |                                          |
| I-02 | 자동 배분 규칙 엔진 (시그니처→유성/C1, 프린트→베트남, 대량→베트남, 긴급→가용공장, 3자가공→CNS) | ⬜   | SPEC-13 |                                          |
| I-03 | 자동 배분 제안 표시 + 담당자 확인 후 확정                                                      | ⬜   | SPEC-13 |                                          |
| I-04 | 수동 배분 (드래그&드롭 또는 드롭다운 선택)                                                     | ⬜   | SPEC-13 |                                          |
| I-05 | 공장별 현재 부하 표시 (월간 용량 대비 할당량)                                                  | ⬜   | SPEC-13 |                                          |
| I-06 | 배분 확정 → 공장별 오더리스트 자동 생성 (유성 12열, C1 xlsm, 베트남 위클리 형태)               | ⬜   | SPEC-13 |                                          |
| I-07 | 공장별 오더리스트 이메일 자동 발송 (유성/C1) 또는 카카오톡 (한국 공장)                         | ⬜   | SPEC-13 |                                          |
| I-08 | 배분 이력 관리 (배분일, 배분자, 변경 이력)                                                     | ✅   | SPEC-13 | factory_allocations 테이블(00070) 생성됨 |

---

### J. 출고/선적 관리

> **인터뷰 인사이트:**
>
> - CI(Commercial Invoice)는 돈 받으려고 보내는 서류, PL(Packing List)는 물건 나갔는지 알려주는 서류 — 항상 세트로 생성
> - 인보이스 번호 체계: V=베트남, K=한국, G=거래명세표 (예: ST-26-V0001)
> - 도착지가 없으면 본사와 동일하여 빈칸 처리
> - 출고팀이 가장 업무 건수 많음 (14건 AX 요청)
> - 개인 솔토 + 법인 솔토 이중 구조 — B&S에서 구분 필요

| ID   | 요구사항                                                                                                                    | 상태 | Spec    | 비고                                                                                              |
| ---- | --------------------------------------------------------------------------------------------------------------------------- | ---- | ------- | ------------------------------------------------------------------------------------------------- |
| J-01 | 출고 등록 화면 (공장 선택 → 위클리에서 오더 라인 선택 → 실제 출고 수량/롤 수/배송 방법 입력)                                | ✅   | SPEC-04 | /shipment/new + getShipmentTargets                                                                |
| J-02 | 출고 확정 → shipments + shipment_lines 테이블 생성                                                                          | ✅   | SPEC-04 | createAndConfirmShipment 구현                                                                     |
| J-03 | 출고 확정 시 OrderLine.shipped_quantity 자동 업데이트 + row_color→ORANGE                                                    | ✅   | SPEC-04 | 구현됨 (출고 시 + 취소 시 롤백)                                                                   |
| J-04 | Commercial Invoice(CI) 자동 생성 (PDF+Excel, 인보이스 번호 자동 채번 ST-{YY}-K{XXXX})                                       | ✅   | SPEC-04 | ci-pdf.tsx + shipment-pdf-buttons.tsx 구현                                                        |
| J-05 | Packing List(PL) 자동 생성 (롤별 상세, 총 롤 수/수량/무게)                                                                  | ✅   | SPEC-04 | pl-pdf.tsx 구현                                                                                   |
| J-06 | 거래명세표 자동 생성 (국내 출고 건, 한국 양식)                                                                              | ✅   | SPEC-04 | transaction-statement-pdf.tsx 구현                                                                |
| J-07 | 4-Point Inspection Report 자동 생성 (시몬느 전용, PO별 시트, ROLL별 검사 데이터)                                            | ✅   | SPEC-04 | inspection-report-pdf.tsx 구현                                                                    |
| J-08 | 출고 예정 리스트 (납기 기준)                                                                                                | ✅   | SPEC-04 | /shipment + getShipmentTargets                                                                    |
| J-09 | 출고 완료 리스트 (기간별 필터)                                                                                              | ✅   | SPEC-04 | /shipment/history + getShipments (필터)                                                           |
| J-10 | 공장별 출고 현황 대시보드                                                                                                   | ✅   | SPEC-04 | getShipmentDashboardByFactory 구현                                                                |
| J-11 | 업체별 출고 현황 대시보드                                                                                                   | ✅   | SPEC-04 | getShipmentDashboardBySupplier 구현                                                               |
| J-12 | 미출고 잔량(Open Q'ty) 현황 표시                                                                                            | ✅   | SPEC-04 | open_quantity > 0 필터 구현                                                                       |
| J-13 | shipments 테이블 생성 (factory_id, shipment_date, ship_method, invoice_number)                                              | ✅   | SPEC-04 | 00025 마이그레이션 완료                                                                           |
| J-14 | shipment_lines 테이블 생성 (shipment_id, order_line_id, shipped_qty, roll_count)                                            | ✅   | SPEC-04 | 00026 마이그레이션 완료                                                                           |
| J-15 | HS Code 관리 (해외 출고 시 CI에 포함)                                                                                       | ✅   | SPEC-04 | 00027_create_hs_codes 마이그레이션 완료                                                           |
| J-16 | 공장 출고 데이터 수신 자동화 (공장→솔토 이메일/엑셀 롤별 출고 데이터 자동 파싱 → 패킹리스트 연동, 오더 대비 차이 감지)      | ✅   | SPEC-04 | processFactoryShipmentData + getPendingFactoryShipments + pending_factory_shipments 테이블(00070) |
| J-17 | 국내 소규모 거래선 특화 관리 (개인 이메일(한메일/네이버) 업체 지원, 거래명세표 전용 워크플로우, 인보이스 번호 없는 건 처리) | ✅   | SPEC-04 | createDomesticSimpleShipment 구현                                                                 |

---

### K. B&S 장부 (Buying & Selling)

> **인터뷰 인사이트:**
>
> - B&S는 사장님 보고용 장부 (매출/매입 추적). "돈 받는 데는 그게 제일 중요한 파일"
> - CEO가 B&S를 받아서 자신의 파일로 재정리 (자금 계획, 송금 관리) — 이 과정 자동화 시 업무 1/10로 감소
> - MK와 코치는 지불 기간이 다름 — 브랜드 구분 필수
> - 개인 솔토 / 법인 솔토 이중 구조 — 각각 별도 B&S
> - 업체별로 묶은 후 그 안에서 상품별로 행 분리, 토탈 금액만 정리

| ID   | 요구사항                                                                                      | 상태 | Spec    | 비고                                                        |
| ---- | --------------------------------------------------------------------------------------------- | ---- | ------- | ----------------------------------------------------------- |
| K-01 | 출고(Shipment) 확정 시 B&S 레코드 자동 생성 (한국→한국B&S, 베트남→Official+Internal 동시)     | ⬜   | SPEC-05 | 자동 연동 미구현 (수동 생성만)                              |
| K-02 | B&S 유형 관리: 한국(KRW), 베트남 Official(USD), 베트남 Internal(USD), 샘플(KRW/USD)           | ✅   | SPEC-05 | record_type, region, category 필드로 구분                   |
| K-03 | 자동 계산 (Buying=Σ(qty×buying_price), Selling=Σ(qty×selling_price), Margin=Selling-Buying)   | ✅   | SPEC-05 | getBSSummary 업체별 집계 구현                               |
| K-04 | 환율 적용 (베트남 B&S: USD/KRW 환율 입력 + 자동 환산)                                         | ✅   | SPEC-05 | exchange_rates 테이블 + /bs/exchange-rates + 자동 환산 구현 |
| K-05 | 결재 워크플로우 (DRAFT→담당자 제출→차장 승인→사장 승인→APPROVED / REJECTED→수정 후 재제출)    | ✅   | SPEC-05 | submitBS, approveBS, rejectBS + 4단계 워크플로우            |
| K-06 | 결재 알림 (인앱 + 이메일) + 대리 결재 (부재 시 지정 대리인)                                   | 🔄   | SPEC-05 | delegate_approvers 테이블 존재, 알림 미연동                 |
| K-07 | B&S 목록 화면 (기간별, 유형별, 업체별 필터)                                                   | ✅   | SPEC-05 | /bs + getBSRecords (필터/정렬/페이지네이션)                 |
| K-08 | B&S 상세 화면 (출고 라인별 Buying/Selling 내역)                                               | ✅   | SPEC-05 | /bs/[id] + getBSRecord (라인 + 결재이력)                    |
| K-09 | B&S 리포트 (월별/분기별 매출/매입/마진 집계)                                                  | ✅   | SPEC-05 | getBSMonthlyReport + /bs/report 페이지 구현                 |
| K-10 | Official vs Internal 탭 분리 + 권한별 접근 제어 (Internal은 제한 접근)                        | ✅   | SPEC-05 | record_type 필터로 구분                                     |
| K-11 | buying_selling 테이블 생성 (shipment_id, record_type, region, category, amounts, approval 등) | ✅   | SPEC-05 | 00030 마이그레이션 완료                                     |
| K-12 | 결재 이력 관리 (누가 언제 승인/반려, 코멘트)                                                  | ✅   | SPEC-05 | approval_histories 테이블 + 이력 기록                       |

---

### L. 개발 관리

| ID   | 요구사항                                                                                         | 상태 | Spec    | 비고                                              |
| ---- | ------------------------------------------------------------------------------------------------ | ---- | ------- | ------------------------------------------------- |
| L-01 | 개발차트 화면 (시즌별 모든 개발 제품 마스터, MK/Coach 탭)                                        | ✅   | SPEC-06 | /dev + getDevelopmentRecords (브랜드 탭)          |
| L-02 | 개발차트 필드: 시즌, 아이템명/T코드, 칼라/P코드, 도안코드, 개발상태, 칼라코멘트, 테스트, FDS     | ✅   | SPEC-06 | 시즌, 아이템, 칼라, 상태 등 필드 구현             |
| L-03 | 개발 상태 관리 (개발중→샘플→컨펌대기→컨펌→양산)                                                  | ✅   | SPEC-06 | dev_status 5단계 + getDevStatusCounts             |
| L-04 | 칼라 코멘트 자동 파싱 (Gmail API → MK NY 이메일 감지 → APPROVE/REJECT/REVISE 분류)               | ⬜   | SPEC-06 | Gmail API 미연동                                  |
| L-05 | 칼라 코멘트 파싱 결과 → 개발차트 자동 업데이트 제안 → 담당자 확인                                | ⬜   | SPEC-06 | 미구현                                            |
| L-06 | FDS(Fabric Data Sheet) 관리 (JSONB: physical/chemical/pricing/supplier_info)                     | 🔄   | SPEC-06 | fds_data JSONB 필드 존재, 전용 UI 미구현          |
| L-07 | 통합 조회: 제품명/T코드 검색 → 개발이력 타임라인 + 칼라코멘트 + 테스트결과 + FDS + 오더/출고이력 | 🔄   | SPEC-06 | 상세 페이지 있으나 타임라인 뷰 미구현             |
| L-08 | development_records 테이블 생성 (product_id, color_id, season_id, dev_status, fds_data JSONB 등) | ✅   | SPEC-06 | 00035 마이그레이션 완료                           |
| L-09 | 시즌별/상태별/브랜드별 필터링                                                                    | ✅   | SPEC-06 | brand, season_id, dev_status, assigned_to, search |
| L-10 | 개발차트 인라인 편집 (위클리와 동일한 UX)                                                        | ⬜   | SPEC-06 | 미구현                                            |
| L-11 | 개발차트 Excel 내보내기/가져오기                                                                 | ⬜   | SPEC-06 | 미구현                                            |
| L-12 | Physical/Chemical Test 결과 연동 (V. 테스트 OCR 모듈과 연결)                                     | ⬜   | SPEC-06 | 미구현                                            |
| L-13 | 칼라 코멘트 이력 관리 (날짜별 APPROVE/REJECT/REVISE 기록)                                        | ✅   | SPEC-06 | color_comments 테이블 + getColorComments          |
| L-14 | 개발 담당자 배정 + 담당자별 필터                                                                 | ✅   | SPEC-06 | assigned_to 필드 + 필터                           |

---

### M. 전사지 관리 (Transfer Paper)

> **인터뷰 인사이트:**
>
> - 같은 전사지를 여러 아이템이 공유하지만 칼라명이 미묘하게 다름
> - 아이템 퀄리티(두께, 소프트 등)에 따라 이름 변형 발생
> - P코드(코치 칼라코드) 기준 분류 가능하나, 신규 칼라 시 새 P코드 생성 필요
> - 분류 체계: 아이템명 + 칼라명 + P코드 조합
> - 청주 공장에서 제작 후 베트남/한국 공장으로 발송
> - PSD 파일에서 도수/분판 정보 추출 요청 (현재 수기 캡처)

| ID   | 요구사항                                                                                    | 상태 | Spec    | 비고                                                                            |
| ---- | ------------------------------------------------------------------------------------------- | ---- | ------- | ------------------------------------------------------------------------------- |
| M-01 | 전사지 재고 현황 (롤 번호 ST-XXXX 기반, FG STOCK / FILM STOCK 이중 재고 표시)               | ✅   | SPEC-07 | getTransferPapers (fg_stock, film_stock)                                        |
| M-02 | 코어 칼라 별도 섹션 (상시 재고 유지 대상, 재고 부족 시 빨간색 알림)                         | ✅   | SPEC-07 | getCorePapers (is_core_color=true)                                              |
| M-03 | 전사지 발주 등록 (청주 공장, 아이템+칼라+P코드 조합, 수량, 도수/분판 수)                    | ✅   | SPEC-07 | createTransferOrder 구현                                                        |
| M-04 | 발주 상태 추적 (발주→제작중→완료)                                                           | ✅   | SPEC-07 | updateOrderStatus (ORDERED→IN_PRODUCTION→COMPLETED)                             |
| M-05 | 전사지 출고 등록 (베트남/한국 공장으로, 출고 시 재고 자동 차감)                             | ✅   | SPEC-07 | createTransferShipment + 재고 차감 + transfer_shipment_lines(00070) 구현        |
| M-06 | 해외 출고: 인보이스 + PL + Contract 자동 생성 / 국내 출고: 거래명세표 자동 생성             | ⬜   | SPEC-07 | 미구현                                                                          |
| M-07 | 전사지 그룹핑 (아이템명+칼라명+P코드 조합, 퀄리티별 이름 변형 매핑, 수동 그룹핑 UI)         | ✅   | SPEC-07 | transfer_groups 테이블 + group_id 연결                                          |
| M-08 | PSD 분판 정보 자동 추출 (psd-tools: 도수, 칼라, 레이어 구조 → 발주 시트 연동)               | ⬜   | SPEC-07 | 미구현                                                                          |
| M-09 | transfer_papers 테이블 생성 (roll_number, product_id, color_id, plate_count, fg/film_stock) | ✅   | SPEC-07 | 00043 마이그레이션 완료                                                         |
| M-10 | 전사지 재고 부족 알림 (임계값 설정 + 인앱/이메일 알림)                                      | ✅   | SPEC-07 | getLowStockTransferPapers + receiveTransferStock + getTransferStockSummary 구현 |

---

### N. 라벨 생성

| ID   | 요구사항                                                                  | 상태 | Spec    | 비고                                                               |
| ---- | ------------------------------------------------------------------------- | ---- | ------- | ------------------------------------------------------------------ |
| N-01 | 라벨 유형 관리 (MK 샘플/벌크, Coach 샘플/벌크)                            | ⬜   | SPEC-07 |                                                                    |
| N-02 | 위클리/개발차트에서 발송 대상 다건 선택 → 라벨 일괄 생성                  | ⬜   | SPEC-07 |                                                                    |
| N-03 | 라벨 포함 정보 (TO, ATTN, FROM, PO#, ITEM, COLOR, QTY, DATE) 자동 채움    | ⬜   | SPEC-07 |                                                                    |
| N-04 | 라벨 템플릿 선택 (MK/Coach, 샘플/벌크) + 업체 마스터에서 수신처 자동 채움 | ⬜   | SPEC-07 |                                                                    |
| N-05 | 라벨 미리보기 + PDF 생성 → 라벨 프린터 인쇄                               | ⬜   | SPEC-07 |                                                                    |
| N-06 | 라벨 생성 이력 관리                                                       | 🔄   | SPEC-07 | labels 테이블(00046) + /labels/history 페이지 구현, 생성 로직 미완 |

---

### O. 데일리 리포트

| ID   | 요구사항                                                                  | 상태 | Spec    | 비고                                                 |
| ---- | ------------------------------------------------------------------------- | ---- | ------- | ---------------------------------------------------- |
| O-01 | MK 데일리 리포트 (당일 신규 수주, 수량 변동, 시즌별 현황, 미출고 잔량)    | ✅   | SPEC-08 | getDailyReports + /reports 페이지 구현               |
| O-02 | Coach 데일리 리포트 (FY 시즌별 변동, MK/Coach/KS 통합, 플랜 단계별 현황)  | ✅   | SPEC-08 | getDailyReports 브랜드 필터 구현                     |
| O-03 | 스케줄러 자동 생성 (매일 18:00 KST, Supabase Edge Function / Vercel Cron) | ⬜   | SPEC-08 | 미구현                                               |
| O-04 | 당일 변동 데이터 자동 집계 (신규 OrderLine, 수정 건, 출고 완료, 취소 건)  | ⬜   | SPEC-08 | 미구현                                               |
| O-05 | 리포트 생성 (HTML 이메일 + Excel 첨부)                                    | ⬜   | SPEC-08 | 미구현                                               |
| O-06 | Gmail API 자동 발송 (수신: CEO+베트남팀, 참조: 해당 오더팀)               | ⬜   | SPEC-08 | 미구현                                               |
| O-07 | 리포트 이력 + 미리보기 + 수동 발송 트리거                                 | ⬜   | SPEC-08 | getReportSnapshots, getReportSendLogs 있으나 UI 미완 |
| O-08 | 리포트 설정 (발송 시간, 수신자, 포함 항목 커스터마이징)                   | ⬜   | SPEC-08 | report_settings 테이블 존재, UI 미구현               |

---

### P. Projection 비교

| ID   | 요구사항                                                                        | 상태 | Spec    | 비고                                               |
| ---- | ------------------------------------------------------------------------------- | ---- | ------- | -------------------------------------------------- |
| P-01 | MK Projection 비교 (바이어 가오더 vs 실제 PO 수량, 업체별/아이템별 비교 테이블) | ✅   | SPEC-08 | getProjectionComparison 구현                       |
| P-02 | Coach Projection 비교 (Blanket vs Actual, VMI vs MTO, 플랜 단계별, 월별 비교)   | ✅   | SPEC-08 | getProjectionComparison 브랜드 필터                |
| P-03 | 비교 테이블 (아이템+칼라 행, 업체별 열, 기존 엑셀 구조 유지)                    | 🔄   | SPEC-08 | /projection 페이지 있으나 엑셀 구조 완전 재현 미완 |
| P-04 | 색상 코딩 (초과=파란, 미달=빨간, 일치=녹색)                                     | ⬜   | SPEC-08 | 미구현                                             |
| P-05 | 차이 요약 (총 Projection vs 총 실제 PO)                                         | ⬜   | SPEC-08 | 미구현                                             |
| P-06 | 시즌/채널별 필터                                                                | ⬜   | SPEC-08 | 미구현                                             |
| P-07 | projections 테이블 생성 (season_id, product_id, projected_qty 등)               | ✅   | SPEC-08 | 00050 마이그레이션 완료                            |
| P-08 | Projection 데이터 Excel 가져오기/내보내기                                       | ⬜   | SPEC-08 | 미구현                                             |

---

### Q. 물품대 (미수금/미지급금)

| ID   | 요구사항                                                                    | 상태 | Spec    | 비고                                         |
| ---- | --------------------------------------------------------------------------- | ---- | ------- | -------------------------------------------- |
| Q-01 | B&S 확정 → 물품대 자동 생성 (매출→미수금 RECEIVABLE, 매입→미지급금 PAYABLE) | ⬜   | SPEC-09 | 자동 연동 미구현                             |
| Q-02 | 업체별 잔액 현황 (미수금/미지급금 합계)                                     | ✅   | SPEC-09 | getSupplierBalances (업체별 집계)            |
| Q-03 | 거래 내역 (업체별 입출금 이력)                                              | ✅   | SPEC-09 | getAPRecords (필터)                          |
| Q-04 | 연체 목록 (만기일 초과 건 빨간색 강조)                                      | ✅   | SPEC-09 | getOverdueRecords (due_date < today)         |
| Q-05 | 연체 알림 (자동 이메일 + 인앱 알림)                                         | ⬜   | SPEC-09 | 미구현                                       |
| Q-06 | 환율 관리 (USD/KRW 환율 입력, 자동 환산)                                    | 🔄   | SPEC-09 | exchange_rate 필드 있으나 자동 적용 미완     |
| Q-07 | 입금 확인 → 미수금 차감 (수동 입력 또는 향후 은행 연동)                     | ✅   | SPEC-09 | processPayment (부분/완납 처리)              |
| Q-08 | 출금 처리 → 미지급금 차감                                                   | ✅   | SPEC-09 | processPayment (부분/완납 처리)              |
| Q-09 | 월말 마감 (업체별 잔액 확정)                                                | ✅   | SPEC-09 | createMonthlyClosing + confirmMonthlyClosing |
| Q-10 | accounts_payable 테이블 생성 + 물품대 장부 Excel 내보내기                   | 🔄   | SPEC-09 | 00052 마이그레이션 완료, Excel 내보내기 미완 |

---

### R. 이메일 연동

| ID   | 요구사항                                                                             | 상태 | Spec    | 비고                                       |
| ---- | ------------------------------------------------------------------------------------ | ---- | ------- | ------------------------------------------ |
| R-01 | Gmail API 폴링 (5분 간격) 또는 Push Notification 기반 이메일 수신                    | ⬜   | SPEC-12 | 미구현                                     |
| R-02 | 이메일 자동 분류 (LLM/규칙 기반: PO, 칼라코멘트, 납기요청, 콜아웃, Allocation, 기타) | ⬜   | SPEC-12 | 미구현                                     |
| R-03 | 분류 규칙: 발신자 패턴 + 제목/본문 키워드 + 첨부파일 유형 조합                       | ⬜   | SPEC-12 | 미구현                                     |
| R-04 | 신규 PO 감지 → PO 파싱 큐 자동 등록                                                  | ⬜   | SPEC-12 | 미구현                                     |
| R-05 | 칼라 코멘트 감지 → 개발차트 업데이트 제안                                            | ⬜   | SPEC-12 | 미구현                                     |
| R-06 | 콜아웃/취소 감지 → 오더팀 긴급 알림                                                  | ⬜   | SPEC-12 | 미구현                                     |
| R-07 | 수신함 화면 (카테고리별 탭: PO, 코멘트, 납기, 콜아웃, 기타)                          | ⬜   | SPEC-12 | 미구현                                     |
| R-08 | 미분류 이메일 수동 처리 큐                                                           | ⬜   | SPEC-12 | 미구현                                     |
| R-09 | 시스템 발송 이메일 이력 (PI, 리포트, 오더리스트, 납기알림, 연체알림)                 | ✅   | SPEC-12 | getEmailLogs + /email 페이지 + 00061 완료  |
| R-10 | email_logs 테이블 생성 + 이메일 분류 규칙 관리 UI + 발신 계정 설정                   | ⬜   | SPEC-12 | 테이블 생성됨, 분류 규칙 UI/발신 설정 미완 |

---

### S. 대시보드

| ID   | 요구사항                                                                                                        | 상태 | Spec    | 비고                                               |
| ---- | --------------------------------------------------------------------------------------------------------------- | ---- | ------- | -------------------------------------------------- |
| S-01 | CEO/경영진 대시보드: 수주 현황 (시즌별 바 차트)                                                                 | ⬜   | SPEC-10 | 미구현                                             |
| S-02 | CEO/경영진 대시보드: 출고 현황 (월별 라인 차트)                                                                 | ⬜   | SPEC-10 | 미구현                                             |
| S-03 | CEO/경영진 대시보드: 미출고 잔량 (브랜드별 도넛 차트)                                                           | ⬜   | SPEC-10 | 미구현                                             |
| S-04 | CEO/경영진 대시보드: B&S 요약 (월별 매출/매입/마진 스택 바 차트)                                                | ⬜   | SPEC-10 | 미구현                                             |
| S-05 | CEO/경영진 대시보드: 물품대 현황 (미수금/미지급금 숫자 카드)                                                    | 🔄   | SPEC-10 | getDashboardKPI에 물품대 집계 포함                 |
| S-06 | CEO/경영진 대시보드: 납기 현황 (준수율 게이지 + 지연 건수)                                                      | ⬜   | SPEC-10 | 미구현                                             |
| S-07 | CEO/경영진 대시보드: 업체별 수주 (상위 10개 수평 바 차트)                                                       | ⬜   | SPEC-10 | 미구현                                             |
| S-08 | 오더팀 대시보드 (오늘 PO 건수, 미처리 PO, PI 미발송, 납기 임박 D-7)                                             | 🔄   | SPEC-10 | getDashboardKPI에 미처리PO 집계 포함               |
| S-09 | 출고팀 대시보드 (오늘 출고, 이번 주 예정, B&S 미처리, 전사지 재고 부족)                                         | 🔄   | SPEC-10 | getDashboardKPI에 출고/미출고 집계 포함            |
| S-10 | 개발팀 대시보드 (칼라코멘트 미처리, 개발상태별 현황, 테스트 대기)                                               | ⬜   | SPEC-10 | 미구현                                             |
| S-11 | 경리팀 대시보드 (미수금 총액/연체, 미지급금/만기 임박, 이번 달 정산)                                            | ⬜   | SPEC-10 | 미구현                                             |
| S-12 | 대시보드 공통: 기간/브랜드 필터, 5분 자동 새로고침, 위젯 커스터마이징, 드릴다운                                 | 🔄   | SPEC-10 | 기본 레이아웃만 존재                               |
| S-13 | 차트 라이브러리 (Recharts 기반 바/라인/도넛/게이지/스택 차트 공통 컴포넌트)                                     | ⬜   | SPEC-10 | 기술 스택에 Recharts 추가                          |
| S-14 | 사용자별 대시보드 위젯 커스터마이징 (위젯 추가/제거/순서 변경, 레이아웃 저장)                                   | ⬜   | SPEC-10 | user_dashboard_config JSONB                        |
| S-15 | 개인 Todo/태스크 위젯 (대시보드에 개인 할일 목록 + due date 알림 + 시스템 자동 생성 태스크: "PI 미발송 3건" 등) | ⬜   | SPEC-10 | user_todos 테이블 필요                             |
| S-16 | Todo 클릭 시 해당 화면 이동 (딥링크) + 완료/스누즈/삭제 액션 + 시스템 자동 태스크 규칙 관리                     | ⬜   | SPEC-10 | 자동 생성 규칙: 미처리 PO, PI 미발송, 납기 임박 등 |
| S-17 | AI 자동 인사이트 브리핑 (매일 아침 "어제 대비 변동 사항" AI 요약: 신규 PO, 출고, 매출 변동, 이상 감지 등)       | ⬜   | SPEC-10 | LLM 기반 자연어 요약                               |
| S-18 | 인사이트 발송 (이메일/인앱으로 역할별 맞춤 브리핑 자동 발송, 발송 시간/수신자 설정 가능)                        | ⬜   | SPEC-10 | CEO: 매출/마진, 오더팀: PO/납기, 출고팀: 출고 현황 |

---

### T. 이상 데이터 감지

| ID   | 요구사항                                                                                        | 상태 | Spec    | 비고                                                |
| ---- | ----------------------------------------------------------------------------------------------- | ---- | ------- | --------------------------------------------------- |
| T-01 | 수량 이상 감지 (동일 아이템 평균 대비 ±30% 경고, ±50% 위험)                                     | ⬜   | SPEC-10 | 미구현                                              |
| T-02 | 단가 이상 감지 (이전 단가 대비 ±10% 경고, Buying>Selling 역마진 위험)                           | ⬜   | SPEC-10 | 미구현                                              |
| T-03 | 납기 이상 감지 (납기 < PO발행일+14일 비현실적 경고)                                             | ⬜   | SPEC-10 | 미구현                                              |
| T-04 | 중복 PO 감지 (동일 PO번호 중복 입력 위험)                                                       | ⬜   | SPEC-10 | 미구현                                              |
| T-05 | Description 미매칭 감지 (정보 레벨)                                                             | ⬜   | SPEC-10 | 미구현                                              |
| T-06 | 전사지 재고 부족 감지 (임계값 이하 경고)                                                        | ⬜   | SPEC-10 | 미구현                                              |
| T-07 | 이상 감지 시 anomaly_logs 기록 + 담당자 알림 (인앱+이메일) + 대시보드 위젯 업데이트             | 🔄   | SPEC-10 | dashboard_anomaly 테이블(00056) 생성됨, 알림 미연동 |
| T-08 | 이상 데이터 화면 (미처리/처리완료 탭, 정상확인/수정/무시 액션, 감지 추이 통계)                  | ✅   | SPEC-10 | /anomaly 페이지 구현                                |
| T-09 | AI 단가 추천 (과거 거래 데이터 기반 신규 PO의 적정 Buying/Selling 단가 제안, 역마진 사전 경고)  | ⬜   | SPEC-10 | 데이터 축적 후 정확도 향상                          |
| T-10 | 단가 추천 신뢰도 표시 (과거 데이터 건수, 유사 거래 비교, 추천 근거 설명 + 수동 오버라이드 가능) | ⬜   | SPEC-10 | 미구현                                              |

---

### U. 도안 이미지 검색

| ID   | 요구사항                                                                                  | 상태 | Spec    | 비고                                     |
| ---- | ----------------------------------------------------------------------------------------- | ---- | ------- | ---------------------------------------- |
| U-01 | 도안 DB 구축 (과거 시즌 PDF/AI → 이미지 추출 → CLIP/OpenAI Vision 벡터 임베딩 → pgvector) | ⬜   | SPEC-14 | 미구현                                   |
| U-02 | 유사도 검색 (신규 도안 업로드 → 벡터 임베딩 → 코사인 유사도 검색)                         | ⬜   | SPEC-14 | 미구현                                   |
| U-03 | 검색 결과 그리드 뷰 (이미지 썸네일 + 유사도 점수 + 시즌/도안코드/제품 정보)               | ⬜   | SPEC-14 | 미구현                                   |
| U-04 | 상세 비교 (신규 도안 ↔ 기존 도안 나란히 비교)                                             | ⬜   | SPEC-14 | 미구현                                   |
| U-05 | 유사 도안 발견 → 기존 리핏 파일 활용 / 미발견 → 신규 리핏 작업 의뢰                       | ⬜   | SPEC-14 | 미구현                                   |
| U-06 | design_images 테이블 생성 (embedding vector, metadata) + 도안 DB 관리 UI                  | ✅   | SPEC-14 | 00063 마이그레이션 완료, /designs 페이지 |

---

### V. 테스트 결과 OCR

> **인터뷰 인사이트:**
>
> - 테스트 기준: 3급 이상 = Pass, 3급 이하 = Fail
> - 인증 공장(베트남)은 자체 테스트 가능 (동일 효력), 미인증(한국 공장)은 SGS 등 외부 기관 필수
> - 공장 자체 테스트는 스캔 PDF로 수신 — 테이블 추출 필요
> - Physical Test(마모도 등) + Chemical Test(유해물질) 두 종류
> - 코치/MK가 원하는 기준에 부합하는지 확인하는 품질 관문

| ID   | 요구사항                                                                                   | 상태 | Spec    | 비고                                     |
| ---- | ------------------------------------------------------------------------------------------ | ---- | ------- | ---------------------------------------- |
| V-01 | 테스트 결과 PDF 업로드 (Physical Test: SGS/공장자체, Chemical Test: SGS)                   | 🔄   | SPEC-14 | /tests 페이지 구현, 실제 업로드/OCR 미완 |
| V-02 | OCR 테이블 추출 (Google Vision API / Camelot/Tabula → 테스트 항목/측정값/기준값/Pass-Fail) | ⬜   | SPEC-14 |                                          |
| V-03 | 자동 Pass/Fail 판정 (측정값 vs 기준값 비교)                                                | ⬜   | SPEC-14 |                                          |
| V-04 | OCR 결과 미리보기 (원본 PDF ↔ 추출 데이터 비교) + 수동 수정                                | ⬜   | SPEC-14 |                                          |
| V-05 | 개발차트 자동 업데이트 제안 (physical_test/chemical_test/test_completed_date)              | ⬜   | SPEC-14 |                                          |
| V-06 | 테스트 이력 (제품별/시즌별 결과 목록) + Pass/Fail 통계                                     | ⬜   | SPEC-14 |                                          |

---

### W. 캘린더/일정 관리

| ID   | 요구사항                                                                                      | 상태 | Spec    | 비고                                                    |
| ---- | --------------------------------------------------------------------------------------------- | ---- | ------- | ------------------------------------------------------- |
| W-01 | 캘린더 이벤트 자동 등록 (PO 납기, 공장 납기, PI 발송 예정, 출고 예정, 물품대 만기, 시즌 마감) | ⬜   | SPEC-13 | 미구현                                                  |
| W-02 | Google Calendar API 양방향 동기화 (ERP→Calendar 자동, Calendar→ERP 읽기)                      | ⬜   | SPEC-13 | 미구현                                                  |
| W-03 | 팀별 캘린더 (MK 오더, Coach 오더, 출고 등)                                                    | ⬜   | SPEC-13 | 미구현                                                  |
| W-04 | 캘린더 화면 (월간/주간/일간 뷰, 이벤트 유형별 색상 코딩, 팀별/브랜드별 필터)                  | ✅   | SPEC-13 | /calendar + getCalendarEvents + /allocation 페이지 구현 |
| W-05 | 이벤트 클릭 → 관련 데이터 페이지 이동 + 수동 일정 드래그&드롭                                 | ⬜   | SPEC-13 | 미구현                                                  |
| W-06 | 알림 연동 (D-7, D-3, D-1 자동 알림, 채널: 인앱/이메일/카카오톡/Slack)                         | ⬜   | SPEC-13 | 미구현                                                  |

---

### X. 실시간 통신 / 알림 시스템

| ID   | 요구사항                                                                                                       | 상태 | Spec    | 비고                                            |
| ---- | -------------------------------------------------------------------------------------------------------------- | ---- | ------- | ----------------------------------------------- |
| X-01 | Supabase Realtime 기반 실시간 데이터 동기화 (위클리 셀 변경 즉시 반영)                                         | ⬜   | SPEC-11 | 미구현                                          |
| X-02 | Presence 기능 (같은 시트 편집 중인 사용자 아바타 표시)                                                         | ⬜   | SPEC-11 | 미구현                                          |
| X-03 | 인앱 알림 센터 (벨 아이콘 + 미읽음 배지 + 알림 목록 드롭다운)                                                  | ⬜   | SPEC-11 | 미구현                                          |
| X-04 | 알림 유형별 채널 설정 (인앱, 이메일, 카카오톡, Slack — 이벤트별 개별 설정)                                     | ⬜   | SPEC-11 | 미구현                                          |
| X-05 | notifications 테이블 생성 (user_id, type, title, body, channels, is_read)                                      | ✅   | SPEC-11 | 00059 마이그레이션 완료 + /notifications 페이지 |
| X-06 | 카카오톡 비즈니스 API 연동 (한국 공장 출고 통보, 내부 긴급 알림)                                               | ⬜   | SPEC-11 | 미구현                                          |
| X-07 | Slack Webhook 연동 (팀별 채널: #mk-order, #coach-order, #shipping 등)                                          | ⬜   | SPEC-11 | 미구현                                          |
| X-08 | 알림 트리거: PO 접수, 출고 완료, 결재 요청, 납기 임박, 이상 감지, 연체 등                                      | ⬜   | SPEC-11 | 미구현                                          |
| X-09 | 알림 읽음/미읽음 관리 + 일괄 읽음 처리                                                                         | ⬜   | SPEC-11 | 미구현                                          |
| X-10 | 사용자별 알림 설정 (수신 채널, 수신 유형 on/off)                                                               | ⬜   | SPEC-11 | 미구현                                          |
| X-11 | 핸드오프 알림 (업무 단계 전환 시 자동 알림: PO 파싱 완료→오더팀, 출고 완료→경리팀, 결재 완료→다음 단계 담당자) | ⬜   | SPEC-11 | 워크플로우 트리거 기반                          |
| X-12 | 핸드오프 규칙 관리 (관리자가 "이벤트→수신자→채널" 규칙 설정, 부서/역할 기반 자동 라우팅)                       | ⬜   | SPEC-11 | 미구현                                          |

---

### AA. 리핏(Repeat) 패턴 자동 생성

> **인터뷰 인사이트:**
>
> - 브랜드에서 받은 도안(AI/PDF)을 야드 단위 원단용 seamless repeat 패턴으로 변환하는 작업
> - 현재 외부 업체 1명에게 외주 중, 건당 2~3일 소요 — 병목 구간
> - 도안의 상하좌우 경계가 자연스럽게 이어지도록 슬라이스 지점을 찾아 반복 패턴 생성
> - 리핏 완성 후 브랜드 컨펌 → 샘플 생산 진행
> - AI 기반 자동화 가능성 높음 (인터뷰1 ~01:09:39-01:12:26)

| ID    | 요구사항                                                                                           | 상태 | Spec    | 비고                                      |
| ----- | -------------------------------------------------------------------------------------------------- | ---- | ------- | ----------------------------------------- |
| AA-01 | 도안 파일 업로드 (AI/PDF/PSD → 이미지 추출, Supabase Storage 저장)                                 | ⬜   | SPEC-14 |                                           |
| AA-02 | 리핏 가능성 분석 (도안 경계 색상/패턴 연속성 자동 판단, 리핏 불가 시 알림)                         | ⬜   | SPEC-14 |                                           |
| AA-03 | AI 기반 리핏 패턴 자동 생성 (경계 매칭 지점 탐색 → seamless tile 생성, 상하좌우 연결)              | ⬜   | SPEC-14 |                                           |
| AA-04 | 리핏 결과 미리보기 (원본 도안 ↔ 리핏 적용 야드 단위 프리뷰 나란히 비교)                            | ⬜   | SPEC-14 |                                           |
| AA-05 | 리핏 파일 다운로드 (AI/PSD/PNG 형식) + 브랜드 컨펌 요청 이메일 발송                                | ⬜   | SPEC-14 |                                           |
| AA-06 | 리핏 이력 관리 (도안별 리핏 버전, 컨펌 상태, 외주/자동 구분) + 기존 리핏 재활용 연동 (U 모듈 연계) | 🔄   | SPEC-14 | /repeats 페이지 구현, 이력 관리 로직 미완 |

---

### AB. 공정 관리 / 생산 진행 추적

> **인터뷰 인사이트:**
>
> - 코치 개발팀: 아이템별 공정 단계 추적 필요 (인터뷰2 ~01:17:03)
> - 오더가 일주일~2주에 걸쳐 분산 입고 → 일정 수량 도달 시 1차 투입, 추가분 2차/3차 투입
> - 투입 차수별(1차/2차/3차) 수량 및 공정 단계 개별 추적 필요
> - 공장에서 공정 진행 상황을 파일로 전달 → 현재 수기 업데이트
> - 납기 임박 시 알림 필요 (미완료 공정 + 납기 D-7 이내)

| ID    | 요구사항                                                                                                     | 상태 | Spec    | 비고                                                           |
| ----- | ------------------------------------------------------------------------------------------------------------ | ---- | ------- | -------------------------------------------------------------- |
| AB-01 | 공정 단계 마스터 정의 (원단생산→전사→검사→포장→출고, 아이템 유형별 커스텀 단계 지원)                         | ✅   | SPEC-06 | process_stages 테이블(00037) 생성됨                            |
| AB-02 | 아이템+칼라별 공정 현황 보드 (칸반 또는 테이블 뷰, 현재 단계 + 투입 차수별 진행률)                           | 🔄   | SPEC-06 | getProductionTrackings + /production 페이지 구현, 칸반 뷰 미완 |
| AB-03 | 복수 투입(Batch) 관리 (1차/2차/3차 투입별 수량, 투입일, 현재 공정 단계 개별 추적)                            | ✅   | SPEC-06 | createProductionBatch 구현                                     |
| AB-04 | 공정 업데이트 입력 (공장 데이터 수신 → 수동 입력 또는 엑셀 업로드 → 공정 단계 자동 갱신)                     | ✅   | SPEC-06 | moveProductionStage + bulkUpdateProduction 구현                |
| AB-05 | 오더 수량 변동 이력 (최초 오더 → 추가/캔슬/변경 날짜별 기록, 변동 전후 비교)                                 | 🔄   | SPEC-06 | order_qty_changes 테이블(00039) 생성됨, UI 미구현              |
| AB-06 | 납기 임박 알림 (미완료 공정 + 납기 D-7 이내 → 인앱/이메일 알림, 대시보드 위젯)                               | ⬜   | SPEC-06 | 미구현                                                         |
| AB-07 | 공장별 생산 현황 대시보드 (공장별 진행 중 아이템 수, 단계별 분포, 납기 준수율)                               | ✅   | SPEC-06 | getProductionSummary 구현                                      |
| AB-08 | production_tracking 테이블 생성 (order_line_id, batch_number, stage, qty, updated_at, factory_report_id)     | ✅   | SPEC-06 | 00038 마이그레이션 완료 + /production 페이지                   |
| AB-09 | AI 납기 예측 (공장별/아이템별 과거 리드타임 학습 → 신규 오더의 현실적 납기 예측, "이 공장은 평균 23일" 표시) | ⬜   | SPEC-06 | 데이터 축적 후 정확도 향상                                     |
| AB-10 | 납기 예측 대시보드 (예측 vs 실제 납기 비교, 공장별 리드타임 트렌드, 예측 정확도 추이)                        | ⬜   | SPEC-06 | 미구현                                                         |

---

### AC. 샘플 재고 관리

> **인터뷰 인사이트:**
>
> - 코치 개발팀: 샘플 원단 잔여 미터 수를 칼라별로 추적 (인터뷰2 ~01:10:23)
> - 시즌 간 이월 — 이전 시즌 잔여 재고를 다음 시즌에 재활용 가능
> - 베트남 공장 직원이 실물 재고 확인 후 엑셀로 전달 → 별도 재고관리용 엑셀에 기록
> - 전사지 모듈(M)과 별개 — 일반 샘플 원단(인조가죽) 재고 관리 필요
> - 미터 단위 관리, 칼라별 잔량 파악이 핵심

| ID    | 요구사항                                                                                           | 상태 | Spec    | 비고                                        |
| ----- | -------------------------------------------------------------------------------------------------- | ---- | ------- | ------------------------------------------- |
| AC-01 | 샘플 재고 현황 화면 (칼라별 잔여 미터 수, 공장별/시즌별 필터)                                      | ⬜   | SPEC-06 | 미구현                                      |
| AC-02 | 재고 입고 등록 (공장 생산분 입고, 엑셀 업로드 또는 수동 입력)                                      | ⬜   | SPEC-06 | 미구현                                      |
| AC-03 | 재고 출고 등록 (샘플 발송 시 자동 차감 — 개발차트/라벨 생성 연동)                                  | ⬜   | SPEC-06 | 미구현                                      |
| AC-04 | 시즌 이월 처리 (시즌 마감 시 잔여 재고 → 다음 시즌으로 자동 이월, 이월 이력 기록)                  | ⬜   | SPEC-06 | 미구현                                      |
| AC-05 | 재고 부족 알림 (칼라별 최소 재고 임계값 설정, 부족 시 인앱/이메일 알림)                            | ⬜   | SPEC-06 | 미구현                                      |
| AC-06 | sample_inventory 테이블 생성 (product_id, color_id, factory_id, season_id, qty_meters, updated_at) | ✅   | SPEC-06 | 00040 마이그레이션 완료 + /inventory 페이지 |

---

### AD. 조직도 / 주소록

> **SaaS ERP 기본 기능:**
>
> - 입력 데이터(PO, 오더, 출고 등)에 담당자 카드를 연동하여 "누가 담당하는지" 즉시 확인
> - 부서별 조직 구조, 연락처, 역할을 한 곳에서 관리
> - 업체 담당자 연락처도 통합 관리 (내부 직원 + 외부 거래처)

| ID    | 요구사항                                                                                            | 상태 | Spec    | 비고                                  |
| ----- | --------------------------------------------------------------------------------------------------- | ---- | ------- | ------------------------------------- |
| AD-01 | 조직도 화면 (부서별 트리 구조: MK오더/코치오더/MK개발/코치개발/출고/경리/베트남, 직원 카드 표시)    | ⬜   | SPEC-01 | user_profiles 확장                    |
| AD-02 | 직원 프로필 카드 (이름, 직급, 부서, 이메일, 전화, 담당 브랜드, 프로필 사진)                         | ⬜   | SPEC-01 | user_profiles에 department/phone 추가 |
| AD-03 | 담당자 카드 팝오버 (PO/오더/출고 등 데이터에서 담당자 이름 클릭 시 연락처+역할 카드 표시)           | ⬜   | SPEC-01 | Popover + UserCard 컴포넌트           |
| AD-04 | 외부 거래처 연락처 관리 (업체별 담당자 이름/이메일/전화/직급, suppliers 테이블 contacts JSONB 확장) | ⬜   | SPEC-01 | suppliers.contacts JSONB 활용         |
| AD-05 | 통합 주소록 검색 (내부 직원 + 외부 거래처 통합 검색, 이름/부서/업체명/이메일로 검색)                | ⬜   | SPEC-01 |                                       |
| AD-06 | 담당자 배정 연동 (오더/출고/개발 등에서 담당자 드롭다운 선택 시 주소록 연동, 담당자 변경 이력 기록) | ⬜   | SPEC-02 | 각 모듈에서 참조                      |

---

### AE. 파일 원본 관리

> **SaaS ERP 기본 기능:**
>
> - PO, 인보이스, 테스트 결과 등 업무 문서 원본을 중앙 저장소에서 관리
> - 파일 미리보기(PDF/이미지/Excel)를 ERP 내에서 바로 확인
> - 엔티티(PO, 출고, 개발 등)와 파일을 연결하여 관련 문서를 즉시 조회

| ID    | 요구사항                                                                                               | 상태 | Spec    | 비고                                                                               |
| ----- | ------------------------------------------------------------------------------------------------------ | ---- | ------- | ---------------------------------------------------------------------------------- |
| AE-01 | 파일 중앙 저장소 (Supabase Storage 기반, 폴더 구조: /po/{year}/, /invoice/, /test/, /design/, /label/) | 🔄   | SPEC-02 | file_attachments(00019) + Supabase Storage 'solto-files' 버킷 구현, 폴더 구조 미완 |
| AE-02 | 파일 업로드 (드래그&드롭, 다중 파일, 진행률 표시, 파일 크기 제한 50MB)                                 | ⬜   | SPEC-02 |                                                                                    |
| AE-03 | 파일 미리보기 (PDF: react-pdf 뷰어, 이미지: 확대/축소/회전, Excel: 시트 미리보기)                      | ⬜   | SPEC-02 | 기술 스택에 react-pdf 추가                                                         |
| AE-04 | 엔티티-파일 연결 (PO→원본PO파일, 출고→CI/PL PDF, 개발→테스트결과PDF, 전사지→PSD 파일)                  | 🔄   | SPEC-02 | file_attachments(00019) + files.ts Server Action 구현, 전체 엔티티 연결 미완       |
| AE-05 | 파일 버전 관리 (동일 문서의 수정본 업로드 시 버전 이력 유지, 이전 버전 조회 가능)                      | ⬜   | SPEC-02 |                                                                                    |
| AE-06 | 파일 검색 (파일명, 업로드일, 연결 엔티티, 파일 유형으로 검색 + 최근 파일 목록)                         | ⬜   | SPEC-02 |                                                                                    |

---

### AF. 시스템 관리

> **SaaS ERP 기본 기능:**
>
> - 관리자가 시스템 전반 설정을 한 곳에서 관리
> - 데이터 오류 발생 시 수작업 보정 도구 제공
> - 초기 데이터 마이그레이션 및 시스템 상태 모니터링

| ID    | 요구사항                                                                                               | 상태 | Spec    | 비고                                            |
| ----- | ------------------------------------------------------------------------------------------------------ | ---- | ------- | ----------------------------------------------- |
| AF-01 | 시스템 설정 화면 (인보이스 번호 체계, 기본 환율, 알림 기본값, 이메일 발송 계정, 캐시 TTL 등 설정 관리) | 🔄   | SPEC-01 | admin/settings 페이지 존재, 세부 설정 항목 미완 |
| AF-02 | 데이터 수작업 보정 화면 (관리자 전용: ProductAlias 일괄 수정, OrderLine 일괄 보정, soft delete 복구)   | ⬜   | SPEC-01 | 자동화 실패 시 수동 보정 필수                   |
| AF-03 | 초기 데이터 마이그레이션 도구 (기존 엑셀 데이터 일괄 이관: 제품/칼라/업체/오더 매핑 + 검증 + 적재)     | ⬜   | SPEC-01 | 엑셀→DB 마이그레이션 전용 화면                  |
| AF-04 | 시스템 상태 모니터링 (DB 연결, 외부 API 상태, 캐시 히트율, 최근 에러 로그 요약)                        | ⬜   | SPEC-01 | admin 전용 대시보드                             |
| AF-05 | 데이터 백업/복구 UI (백업 상태 확인, 수동 백업 트리거, 복구 요청, 백업 이력 조회)                      | ⬜   | SPEC-01 | Supabase pg_dump 연동                           |
| AF-06 | 시스템 공지사항 관리 (관리자가 전체 사용자에게 공지, 로그인 시 팝업 또는 배너 표시)                    | ⬜   | SPEC-01 | system_notices 테이블                           |
| AF-07 | 코드 마스터 관리 (공통 코드: 상태값, 카테고리, 유형 등을 관리자가 UI에서 추가/수정)                    | ⬜   | SPEC-01 | code_masters 테이블                             |
| AF-08 | 스케줄러 관리 (Cron Job 목록 조회, 실행 이력, 수동 실행 트리거, 활성/비활성 토글)                      | ⬜   | SPEC-08 | Edge Function 스케줄러 관리                     |
| AF-09 | API 키 관리 (OpenAI, Google Vision, Gmail 등 외부 API 키 등록/갱신/테스트)                             | ⬜   | SPEC-01 | 환경 변수 UI 관리                               |
| AF-10 | 시스템 사용 통계 (일별 활성 사용자, 페이지별 접속 수, 기능별 사용 빈도)                                | ⬜   | SPEC-10 | 운영 인사이트                                   |

---

### AG. 협업 / 소통

> **인사이트:**
>
> - 현재 카카오톡이 주요 내부 메신저 — ERP 내에서 엔티티 기반 소통 채널 필요
> - 오더/PO/출고 건에 팀원 메모를 남기고 @멘션으로 알림 전달
> - 업무 컨텍스트를 잃지 않고 해당 데이터 위에서 바로 소통

| ID    | 요구사항                                                                                                  | 상태 | Spec    | 비고                        |
| ----- | --------------------------------------------------------------------------------------------------------- | ---- | ------- | --------------------------- |
| AG-01 | 엔티티별 코멘트/메모 (오더/PO/출고/개발 건에 팀원 메모 작성, 마크다운 지원)                               | ⬜   | SPEC-11 | entity_comments 테이블 필요 |
| AG-02 | @멘션 알림 (코멘트에서 @사용자명 입력 시 해당 사용자에게 인앱/이메일 알림)                                | ⬜   | SPEC-11 | notifications 연동          |
| AG-03 | 코멘트 스레드 (답글 기능, 스레드별 접기/펼치기)                                                           | ⬜   | SPEC-11 | parent_comment_id 자기 참조 |
| AG-04 | 코멘트 검색 (전체 코멘트에서 키워드 검색, 내가 멘션된 코멘트 필터)                                        | ⬜   | SPEC-11 |                             |
| AG-05 | 코멘트 첨부파일 (이미지/PDF 첨부 가능, Supabase Storage 연동)                                             | ⬜   | SPEC-11 |                             |
| AG-06 | 코멘트 알림 설정 (엔티티별 "이 건의 모든 코멘트 알림 받기" 구독/해제)                                     | ⬜   | SPEC-11 |                             |
| AG-07 | 팀 공지/핀 메모 (특정 엔티티에 중요 메모를 핀 고정, 팀원 전체에게 표시)                                   | ⬜   | SPEC-11 |                             |
| AG-08 | entity_comments 테이블 생성 (entity_type, entity_id, user_id, content, parent_id, mentions JSONB, pinned) | ⬜   | SPEC-11 |                             |

---

### AH. AI 어시스턴트 (자연어 질의)

> **인사이트:**
>
> - 전체 사용자 대상 (CEO뿐 아니라 모든 역할)
> - "이번 달 MK 매출 얼마야?", "유성 공장 미출고 잔량 보여줘" 같은 자연어 질문
> - Text-to-SQL 방식: LLM이 DB 스키마를 참고하여 SQL 생성 → 읽기 전용 실행 → 결과 자연어 요약
> - Supabase Edge Function + OpenAI/Claude API 조합

| ID    | 요구사항                                                                                                | 상태 | Spec    | 비고                                            |
| ----- | ------------------------------------------------------------------------------------------------------- | ---- | ------- | ----------------------------------------------- |
| AH-01 | 자연어 질의 입력 UI (Cmd+J 또는 사이드바 AI 패널, 채팅 형태 인터페이스)                                 | ⬜   | SPEC-15 | shadcn/ui Chat 컴포넌트                         |
| AH-02 | Text-to-SQL 엔진 (LLM에 DB 스키마 + 테이블 설명 + 예시 질의 제공 → SQL 생성, 읽기 전용 SELECT만 허용)   | ⬜   | SPEC-15 | Edge Function 서버 사이드                       |
| AH-03 | 질의 결과 시각화 (테이블/차트/숫자 카드 자동 선택, 결과 자연어 요약 + 원본 데이터 토글)                 | ⬜   | SPEC-15 | Recharts 연동                                   |
| AH-04 | 역할 기반 데이터 접근 제어 (사용자 역할에 따라 접근 가능한 테이블/컬럼 제한, RLS 정책 연동)             | ⬜   | SPEC-15 | 보안 필수                                       |
| AH-05 | 질의 이력 관리 (최근 질의 목록, 자주 묻는 질의 즐겨찾기, 질의 공유 기능)                                | ✅   | SPEC-15 | getQueryLogs + toggleFavorite + /ai 페이지 구현 |
| AH-06 | 사전 정의 질의 템플릿 (역할별 자주 사용하는 질의 프리셋: "이번 달 매출", "미출고 잔량", "연체 현황" 등) | ✅   | SPEC-15 | getQueryTemplates 구현                          |

---

### Y. 공통 UI/UX

| ID   | 요구사항                                                                                                              | 상태 | Spec    | 비고                            |
| ---- | --------------------------------------------------------------------------------------------------------------------- | ---- | ------- | ------------------------------- |
| Y-01 | shadcn/ui 기반 전체 컴포넌트 시스템 (Button, Input, Dialog, Table, Card, Tabs 등)                                     | 🔄   | SPEC-01 | 기본 설정만, 재구축 필요        |
| Y-02 | 사이드바 네비게이션 (SRS 9.4 구조: 대시보드/오더/출고/개발/경리/리포트/마스터/이메일/캘린더)                          | 🔄   | SPEC-01 | app-sidebar.tsx 있음, 개선 필요 |
| Y-03 | 브레드크럼 (현재 위치 표시: 대시보드 > 오더 관리 > PO 관리)                                                           | ⬜   | SPEC-01 |                                 |
| Y-04 | 토스트 알림 (성공/실패/경고, 우측 상단, 3초 자동 닫힘)                                                                | 🔄   | SPEC-01 | 기본 구현, 개선 필요            |
| Y-05 | 확인 다이얼로그 (삭제/중요 변경 시 "정말 삭제하시겠습니까?" 확인)                                                     | 🔄   | SPEC-01 | 기본 구현, 개선 필요            |
| Y-06 | 로딩 상태 (스켈레톤 UI for 테이블, 스피너 for 버튼 액션)                                                              | 🔄   | SPEC-01 |                                 |
| Y-07 | 빈 상태 (데이터 없을 때 안내 메시지 + 액션 버튼)                                                                      | ⬜   | SPEC-01 |                                 |
| Y-08 | 에러 상태 (재시도 버튼 + 에러 상세 in 개발 모드)                                                                      | ⬜   | SPEC-01 |                                 |
| Y-09 | 키보드 단축키 (Tab→다음 셀, Enter→저장, Esc→취소, Ctrl+S→저장)                                                        | 🔄   | SPEC-01 |                                 |
| Y-10 | 반응형 레이아웃 (데스크톱 우선, 태블릿 지원)                                                                          | 🔄   | SPEC-01 |                                 |
| Y-11 | 다국어 용어 관리 (i18n_terms 테이블 기반, 한/영/중/베트남어)                                                          | ✅   | 완료    | DB 테이블 구현됨                |
| Y-12 | 통화 표시 자동 포맷 (KRW ₩, USD $)                                                                                    | 🔄   | SPEC-01 |                                 |
| Y-13 | 날짜 포맷 (YYYY-MM-DD 기본, 사용자 설정 가능)                                                                         | 🔄   | SPEC-01 |                                 |
| Y-14 | DataTable 공통 컴포넌트 (TanStack Table v8 + react-virtual + 고정열 + 인라인 편집)                                    | 🔄   | SPEC-01 | VirtualDataTable 있음, 재구축   |
| Y-15 | 검색 공통 컴포넌트 (전체 텍스트 + 컬럼별 검색)                                                                        | 🔄   | SPEC-01 |                                 |
| Y-16 | 필터 공통 컴포넌트 (다중 컬럼 필터, 날짜 범위)                                                                        | 🔄   | SPEC-01 |                                 |
| Y-17 | 정렬 공통 컴포넌트 (다중 컬럼 정렬)                                                                                   | 🔄   | SPEC-01 |                                 |
| Y-18 | 페이지네이션 공통 컴포넌트 (20/50/100건 선택)                                                                         | 🔄   | SPEC-01 |                                 |
| Y-19 | Excel 내보내기 공통 유틸 (현재 뷰 기준 XLSX 다운로드)                                                                 | ✅   | 완료    |                                 |
| Y-20 | 감사 로그 뷰어 (관리자: 전체 데이터 변경 이력 조회)                                                                   | ⬜   | SPEC-01 |                                 |
| Y-21 | 다국어(i18n) 런타임 전환 UI (한/영/베트남어 전환 드롭다운, i18n_terms 테이블 기반 동적 번역, 사용자별 언어 설정 저장) | ⬜   | SPEC-01 | 베트남 공장 사용자 필수         |
| Y-22 | 인쇄 최적화 (@media print CSS, PI/인보이스/라벨/거래명세표 인쇄 레이아웃, 인쇄 미리보기)                              | ⬜   | SPEC-04 | 출고 문서 인쇄 시 필수          |
| Y-23 | 글로벌 검색 (Cmd+K Command Palette, 제품/업체/PO/오더/칼라 통합 검색, 최근 검색 이력)                                 | ⬜   | SPEC-01 | shadcn/ui Command 컴포넌트 활용 |
| Y-24 | 즐겨찾기/핀 기능 (자주 조회하는 제품/업체/오더를 즐겨찾기 등록, 사이드바 또는 대시보드에서 빠른 접근)                 | ⬜   | SPEC-01 | user_favorites 테이블 필요      |
| Y-25 | 변경 이력 타임라인 뷰 (엔티티별 "누가 언제 뭘 바꿨는지" 시각화, audit_logs 기반 타임라인 UI)                          | ⬜   | SPEC-01 | 제품/오더/출고 상세 페이지 연동 |
| Y-26 | 온보딩/가이드 투어 (신규 사용자 역할별 단계별 가이드, 이전 ERP 실패 경험 고려 — 최소 클릭으로 핵심 기능 안내)         | ⬜   | SPEC-01 | react-joyride 또는 커스텀       |
| Y-27 | 컨텍스트 도움말 (각 화면 "?" 아이콘 → 기능 설명 + "기존 엑셀에서는 이렇게 했던 작업입니다" 대응 관계 표시)            | ⬜   | SPEC-01 | 현업 저항 완화 핵심             |
| Y-28 | 최근 작업 이력 — 내 활동 (내가 최근에 수정/생성/승인한 작업 목록, 실수 시 되돌리기 링크 제공)                         | ⬜   | SPEC-01 | audit_logs 기반 필터            |
| Y-29 | 데이터 완성도 표시 (오더/제품별 필수 정보 완성도 프로그레스 바, 빈 필드 하이라이트 + "여기를 채워주세요" 안내)        | ⬜   | SPEC-01 | 필수 필드 정의 필요             |
| Y-30 | 스마트 중복 감지 (제품/업체/칼라 등록 시 유사 데이터 실시간 경고, Levenshtein + trigram 유사도 기반)                  | ⬜   | SPEC-01 | pg_trgm 확장 활용               |
| Y-31 | 모바일 경량 뷰 (전체 사용자 대상 반응형 모바일 UI: B&S 요약, 미수금/미지급금, 출고 현황, Todo 위젯)                   | ⬜   | SPEC-01 | PWA 또는 반응형 웹              |

---

### Z. CI/CD / 운영

| ID   | 요구사항                                                        | 상태 | Spec    | 비고                         |
| ---- | --------------------------------------------------------------- | ---- | ------- | ---------------------------- |
| Z-01 | GitHub Actions CI (lint + typecheck + build, PR 트리거)         | ✅   | 완료    | .github/workflows/ci.yml     |
| Z-02 | GitHub Actions CD (main 브랜치 → Vercel 자동 배포)              | ✅   | 완료    | .github/workflows/deploy.yml |
| Z-03 | Vercel Preview 배포 (PR별 프리뷰 URL)                           | ✅   | 완료    |                              |
| Z-04 | Supabase 마이그레이션 관리 (순차 번호 + 롤백 스크립트)          | ✅   | 완료    | 71개 마이그레이션 + 롤백     |
| Z-05 | 환경 변수 관리 (.env.example + Vercel 환경 변수)                | ✅   | 완료    |                              |
| Z-06 | Sentry 에러 추적 연동                                           | ⬜   | SPEC-01 |                              |
| Z-07 | Vercel Analytics 성능 모니터링                                  | 🔄   | SPEC-01 | Vercel 기본 제공             |
| Z-08 | UptimeRobot 업타임 모니터링                                     | ⬜   | SPEC-01 |                              |
| Z-09 | Supabase 일일 백업 + PITR (Pro Plan)                            | ✅   | 완료    | Supabase 기본 제공           |
| Z-10 | 주 1회 수동 백업 (pg_dump → 외부 저장소) + 분기 1회 복구 테스트 | ✅   | 완료    | 프로세스 정의됨              |

---

## 5. 인프라 및 비기능 요구사항

### 5.1 성능 요구사항

| ID    | 요구사항                        | 목표값              | 상태 | 비고                               |
| ----- | ------------------------------- | ------------------- | ---- | ---------------------------------- |
| NF-01 | 페이지 로드 (TTFB)              | < 1초               | 🔄   | Vercel Edge Network 활용           |
| NF-02 | 마스터 데이터 조회 응답         | < 100ms (캐시 히트) | 🔄   | Vercel KV 캐시 구현됨              |
| NF-03 | 위클리 테이블 렌더링 (1,000행)  | < 2초               | 🔄   | 가상 스크롤 기본 구현              |
| NF-04 | 위클리 테이블 렌더링 (29,000행) | < 5초               | ⬜   | 페이지네이션+캐싱 최적화 필요      |
| NF-05 | 대시보드 KPI 로드               | < 500ms             | ⬜   | Vercel KV 캐시 (5분 TTL)           |
| NF-06 | 인라인 셀 편집 저장             | < 500ms             | 🔄   | Optimistic Update 구현됨           |
| NF-07 | PO 파싱 (템플릿 기반)           | < 3초/건            | ⬜   | 토큰 사전/Alias 캐시 활용          |
| NF-08 | PO 파싱 (LLM 기반)              | < 30초/건           | ⬜   | LLM API 응답 시간 포함             |
| NF-09 | Description 정규화              | < 1초               | ✅   | 캐시 히트율 95%+ 목표              |
| NF-10 | 검색 응답                       | < 1초               | 🔄   | PostgreSQL 인덱스 구현됨           |
| NF-11 | 도안 유사도 검색                | < 3초               | ⬜   | pgvector ANN 검색                  |
| NF-12 | 동시 사용자 지원                | 20~30명             | 🔄   | 현재 구조로 충분, 부하 테스트 필요 |

### 5.2 확장성

| ID    | 요구사항              | 현재 규모      | 3년 후 예상 | 상태 | 비고               |
| ----- | --------------------- | -------------- | ----------- | ---- | ------------------ |
| NF-13 | OrderLine 행 수 처리  | ~30,000 (누적) | ~100,000    | ✅   | PostgreSQL 충분    |
| NF-14 | PO 파일 저장          | ~500/년        | ~1,500/년   | ✅   | Supabase Storage   |
| NF-15 | 도안 이미지 벡터 저장 | ~200/년        | ~600/년     | ⬜   | pgvector 충분      |
| NF-16 | DB 크기               | ~1GB           | ~5GB        | ✅   | Supabase Pro (8GB) |

### 5.3 가용성 및 백업

| ID    | 요구사항                | 목표                             | 상태 | 비고                  |
| ----- | ----------------------- | -------------------------------- | ---- | --------------------- |
| NF-17 | 업타임                  | 99.5% (월 3.6시간 다운타임 허용) | ✅   | Vercel + Supabase SLA |
| NF-18 | 장애 복구 (RTO)         | < 1시간                          | ✅   | Supabase PITR         |
| NF-19 | 데이터 손실 (RPO)       | < 1시간                          | ✅   | 일일 백업 + WAL       |
| NF-20 | 자동 백업               | 일일 (7일 보존)                  | ✅   | Supabase Pro Plan     |
| NF-21 | 수동 백업 + 복구 테스트 | 주 1회 / 분기 1회                | ✅   | pg_dump → 외부 저장소 |

### 5.4 보안

| ID    | 요구사항                               | 상태 | 비고                    |
| ----- | -------------------------------------- | ---- | ----------------------- |
| NF-22 | 전송 암호화 (HTTPS TLS 1.3)            | ✅   | Vercel 기본 제공        |
| NF-23 | 저장 암호화 (AES-256 at rest)          | ✅   | Supabase 기본 제공      |
| NF-24 | 인증 (Supabase Auth JWT)               | ✅   | 구현 완료               |
| NF-25 | 인가 (RLS + RBAC, 10개 역할)           | ✅   | 전 테이블 RLS 정책 구현 |
| NF-26 | 감사 로그 (전체 데이터 변경 Audit Log) | ✅   | 7개 테이블 트리거 구현  |
| NF-27 | 입력 검증 (Zod 스키마, 서버 사이드)    | ✅   | 구현 완료               |
| NF-28 | Rate Limiting (IP 기반 분당 60회)      | ✅   | 미들웨어 구현           |
| NF-29 | 세션 만료 (24시간)                     | ✅   | 구현 완료               |

### 5.5 호환성

| ID    | 요구사항                     | 상태 | 비고                      |
| ----- | ---------------------------- | ---- | ------------------------- |
| NF-30 | Chrome 최신 2개 버전         | ✅   | 주요 대상                 |
| NF-31 | Safari 최신 2개 버전         | ✅   |                           |
| NF-32 | Firefox 최신 2개 버전        | ✅   |                           |
| NF-33 | Edge 최신 2개 버전           | ✅   |                           |
| NF-34 | Mobile Safari (iOS 15+)      | 🔄   | 반응형 레이아웃 개선 필요 |
| NF-35 | Chrome Mobile (Android 최신) | 🔄   | 반응형 레이아웃 개선 필요 |

### 5.6 운영 모니터링

| ID    | 요구사항                                  | 상태 | 비고                   |
| ----- | ----------------------------------------- | ---- | ---------------------- |
| NF-36 | Sentry 에러 추적                          | ⬜   | SPEC-01에서 설정       |
| NF-37 | Vercel Analytics 성능 모니터링            | 🔄   | 기본 제공, 커스텀 필요 |
| NF-38 | Supabase Dashboard DB 모니터링            | ✅   | 기본 제공              |
| NF-39 | UptimeRobot 업타임 모니터링               | ⬜   | 설정 필요              |
| NF-40 | 비용 모니터링 (Vercel/Supabase 월간 리뷰) | 🔄   | 대시보드 기본 제공     |

---

## 6. 외부 연동

| ID    | 연동 대상                    | 용도                                                        | 인증 방식                   | 상태 | Spec       | 비고                           |
| ----- | ---------------------------- | ----------------------------------------------------------- | --------------------------- | ---- | ---------- | ------------------------------ |
| EX-01 | Gmail API (Google Workspace) | PO 수신 감지, 칼라 코멘트 파싱, PI/리포트 발송, 이메일 분류 | OAuth 2.0 서비스 계정       | ⬜   | SPEC-03/12 | 스코프: readonly, send, modify |
| EX-02 | Coach RMS 시스템             | RMPO-Confirm PO 데이터 다운로드                             | 수동 다운로드 → 파일 업로드 | ⬜   | SPEC-02    | API 존재 여부 확인 필요        |
| EX-03 | Google Calendar API          | 납기/마감/발송 일정 자동 등록, 양방향 동기화                | OAuth 2.0                   | ⬜   | SPEC-13    | 팀별 공유 캘린더               |
| EX-04 | 카카오톡 비즈니스 API        | 한국 공장 출고 통보, 내부 긴급 알림                         | 비즈니스 채널 등록          | ⬜   | SPEC-11    | 템플릿 사전 승인 필요          |
| EX-05 | OpenAI GPT-4 / Claude        | PO 동적 파싱, Description 매칭, 이메일 분류, 이상 감지      | API Key                     | ⬜   | SPEC-02/12 | Edge Function 서버 사이드      |
| EX-06 | Google Vision API (OCR)      | 이미지 PO 파싱, 테스트 결과 PDF 테이블 추출                 | API Key                     | ⬜   | SPEC-02/14 | 보조: Camelot/Tabula           |
| EX-07 | OpenAI Embedding / CLIP      | 도안 이미지 유사도, Description 텍스트 유사도               | API Key                     | ⬜   | SPEC-14    | pgvector 저장                  |
| EX-08 | Slack Webhook                | 내부 팀 알림 (팀별 채널)                                    | Incoming Webhook            | ⬜   | SPEC-11    | 선택적 연동                    |
| EX-09 | Supabase Realtime            | WebSocket 실시간 데이터 동기화                              | Supabase Auth               | ⬜   | SPEC-11    | 위클리 실시간 편집             |
| EX-10 | Vercel KV (Redis)            | 마스터 데이터 캐싱, 토큰 사전 캐싱                          | Vercel 환경 변수            | ✅   | 완료       | 구현됨                         |

---

## 7. 데이터 모델

### 7.1 핵심 엔티티 (15개)

| #   | 엔티티             | 테이블명            | 구현 상태 | 설명                    | 핵심 관계                              |
| --- | ------------------ | ------------------- | --------- | ----------------------- | -------------------------------------- |
| 1   | Product            | products            | ✅        | 인조가죽 원단 제품      | 1:N ProductAlias, 1:N OrderLine        |
| 2   | ProductAlias       | product_aliases     | ✅        | 업체별 제품명 변형      | N:1 Product, N:1 Supplier              |
| 3   | Color              | colors              | ✅        | 칼라 마스터             | 1:N ColorAlias, 1:N OrderLine          |
| 4   | ColorAlias         | color_aliases       | ✅        | 업체별 칼라명 변형      | N:1 Color                              |
| 5   | Supplier           | suppliers           | ✅        | 봉제업체 (20~30곳)      | 1:N PurchaseOrder, 1:N AccountsPayable |
| 6   | Factory            | factories           | ✅        | 생산 공장 (5곳)         | 1:N OrderLine, 1:N Shipment            |
| 7   | Season             | seasons             | ✅        | 시즌 (SPR/FA/TR/RS/HOL) | 1:N PurchaseOrder, 1:N OrderLine       |
| 8   | PurchaseOrder      | purchase_orders     | ✅        | PO 헤더                 | 1:N OrderLine, N:1 Supplier            |
| 9   | OrderLine          | order_lines         | ✅        | 오더 라인 (위클리 행)   | N:1 PO, N:1 Product, N:1 Color         |
| 10  | Shipment           | shipments           | ✅        | 출고/선적               | 1:N ShipmentLine, 1:N BuyingSelling    |
| 11  | ShipmentLine       | shipment_lines      | ✅        | 출고 라인               | N:1 Shipment, N:1 OrderLine            |
| 12  | BuyingSelling      | buying_selling      | ✅        | B&S 장부                | N:1 Shipment                           |
| 13  | TransferPaper      | transfer_papers     | ✅        | 전사지                  | N:1 Product, N:1 Color                 |
| 14  | DevelopmentRecord  | development_records | ✅        | 개발 이력               | N:1 Product, N:1 Color, N:1 Season     |
| 15  | AccountsPayable    | accounts_payable    | ✅        | 물품대                  | N:1 Supplier, N:1 Shipment             |
| 16  | ProductionTracking | production_tracking | ✅        | 공정 추적 (투입 차수별) | N:1 OrderLine, N:1 Factory             |
| 17  | SampleInventory    | sample_inventory    | ✅        | 샘플 원단 재고          | N:1 Product, N:1 Color, N:1 Factory    |
| 18  | ExchangeRate       | exchange_rates      | ✅        | 환율 마스터             | B&S, 물품대에서 참조                   |

### 7.2 보조 엔티티

| #   | 엔티티          | 테이블명           | 구현 상태 | 설명                    |
| --- | --------------- | ------------------ | --------- | ----------------------- |
| 19  | UserProfile     | user_profiles      | ✅        | 사용자 프로필 + 역할    |
| 20  | TokenDictionary | token_dictionary   | ✅        | Description 정규화 사전 |
| 21  | AuditLog        | audit_logs         | ✅        | 감사 로그               |
| 22  | I18nTerm        | i18n_terms         | ✅        | 다국어 용어             |
| 23  | Notification    | notifications      | ✅        | 알림                    |
| 24  | AnomalyLog      | anomaly_logs       | ✅        | 이상 데이터 로그        |
| 25  | DesignImage     | design_images      | ✅        | 도안 이미지 벡터        |
| 26  | Projection      | projections        | ✅        | Projection 데이터       |
| 27  | EmailLog        | email_logs         | ✅        | 이메일 수신/발송 로그   |
| 28  | CalendarEvent   | calendar_events    | ✅        | 캘린더 이벤트           |
| 29  | POParseTemplate | po_parse_templates | ✅        | 업체별 PO 파싱 템플릿   |
| 30  | UserActivityLog | user_activity_logs | ⬜        | 사용자 활동 로그        |
| 31  | FileAttachment  | file_attachments   | ✅        | 파일 첨부 (원본 관리)   |
| 32  | UserFavorite    | user_favorites     | ⬜        | 즐겨찾기                |
| 33  | SystemNotice    | system_notices     | ⬜        | 시스템 공지사항         |
| 34  | CodeMaster      | code_masters       | ⬜        | 공통 코드 마스터        |
| 35  | UserTodo        | user_todos         | ⬜        | 개인 할일/태스크        |
| 36  | EntityComment   | entity_comments    | ⬜        | 엔티티별 코멘트/메모    |
| 37  | AIQueryLog      | ai_query_logs      | ✅        | AI 자연어 질의 로그     |

### 7.3 전체 ER 관계도

```
                    Season
                      │ 1:N
                      ▼
Supplier ──1:N──→ PurchaseOrder ──1:N──→ OrderLine
   │                                        │  │  │
   │                                        │  │  └── Factory
   │                                        │  └── Color ──1:N──→ ColorAlias
   │                                        └── Product ──1:N──→ ProductAlias
   │                                              │                    │
   │                                              │              N:1 Supplier
   │                                              │
   │                                        1:N   │  1:N
   │                                   ┌──────────┼──────────┐
   │                                   ▼          ▼          ▼
   │                            ShipmentLine  DevelopmentRecord  TransferPaper
   │                                   │
   │                              N:1  │
   │                                   ▼
   │                              Shipment
   │                                   │ 1:N
   │                                   ▼
   │                            BuyingSelling
   │
   └──1:N──→ AccountsPayable
```

### 7.4 핵심 설계 결정

| 결정                               | 이유                                                     |
| ---------------------------------- | -------------------------------------------------------- |
| Product + ProductAlias 분리        | 동일 제품의 10+ 변형명을 정규화하면서 원본 보존          |
| Color + ColorAlias 분리            | 칼라도 업체별 변형명 존재                                |
| OrderLine에 brand 컬럼             | RLS 정책에서 브랜드별 접근 제어에 사용                   |
| BuyingSelling에 record_type        | Official/Internal 이중 관리 지원                         |
| TransferPaper 별도 테이블          | 전사지는 독립적인 발주/재고/출고 사이클                  |
| JSONB for FDS                      | FDS 스펙은 제품마다 항목이 다를 수 있어 유연한 구조 필요 |
| Generated Column for open_quantity | quantity - shipped_quantity 자동 계산, 일관성 보장       |
| Soft Delete (deleted_at)           | 데이터 복구 가능성 + 감사 추적                           |

### 7.5 인덱스 전략

```sql
-- 기본 인덱스 (구현 완료 ✅)
CREATE INDEX idx_order_lines_brand ON order_lines(brand);
CREATE INDEX idx_order_lines_season ON order_lines(season_id);
CREATE INDEX idx_order_lines_product ON order_lines(product_id);
CREATE INDEX idx_order_lines_status ON order_lines(status);
CREATE INDEX idx_order_lines_supplier_etd ON order_lines(supplier_requested_etd);
CREATE INDEX idx_product_aliases_alias ON product_aliases(alias_name);
CREATE INDEX idx_product_aliases_product ON product_aliases(product_id);

-- 향후 추가 필요 인덱스 (⬜)
CREATE INDEX idx_purchase_orders_po_number ON purchase_orders(po_number);
CREATE INDEX idx_purchase_orders_supplier ON purchase_orders(supplier_id);
CREATE INDEX idx_shipments_date ON shipments(shipment_date);
CREATE INDEX idx_buying_selling_type ON buying_selling(record_type);
CREATE INDEX idx_transfer_papers_roll ON transfer_papers(roll_number);
CREATE INDEX idx_accounts_payable_supplier ON accounts_payable(supplier_id);
CREATE INDEX idx_accounts_payable_status ON accounts_payable(status);

-- 복합 인덱스 (구현 완료 ✅)
CREATE INDEX idx_order_lines_brand_season ON order_lines(brand, season_id);
CREATE INDEX idx_order_lines_brand_status ON order_lines(brand, status);

-- 전문 검색 (구현 완료 ✅)
CREATE INDEX idx_product_aliases_trgm ON product_aliases USING gin(alias_name gin_trgm_ops);
```

---

> **문서 끝**  
> 전체 요구사항 항목 수: 약 456개  
> 구현 완료(✅): ~135개 | 부분 구현(🔄): ~58개 | 미구현(⬜): ~263개  
> 전체 진행률: 약 50%  
> 최종 업데이트: 2026-03-10 (v2.6)  
> v2.0 추가 내용: 설계 원칙 보강, 현황 진단(Description 불일치 유형/파일 현황/인터뷰 인사이트), AX 구현 우선순위 매트릭스, 리스크 및 완화 전략, 성공 지표, 모듈별 인터뷰 기반 세부사항(G/I/J/K/M/V)  
> v2.1 추가 내용: 인터뷰 교차 점검 결과 반영 — 리핏 패턴 자동 생성(AA), 공정 관리/생산 추적(AB), 샘플 재고 관리(AC) 모듈 신설, G-19(신규/기존 제품 자동 분류), J-16(공장 출고 데이터 수신), J-17(국내 소규모 거래선) 요구사항 추가, 데이터 모델 업데이트(production_tracking, sample_inventory 테이블)  
> v2.2 추가 내용: SaaS ERP 기본 기능 점검 — 조직도/주소록(AD), 파일 원본 관리(AE), 시스템 관리(AF) 모듈 신설. 기존 모듈 확장: 다국어 런타임 전환(Y-21), 인쇄 최적화(Y-22), 글로벌 검색(Y-23), 즐겨찾기(Y-24), 변경 이력 타임라인(Y-25), 권한 관리 UI(C-16), 사용자 활동 로그(C-17), 데이터 잠금(C-18), 환율 마스터(D-32~34), 차트 라이브러리(S-13), 위젯 커스터마이징(S-14). 기술 스택에 Recharts, react-pdf 추가. 데이터 모델에 7개 테이블 추가(exchange_rates, user_activity_logs, file_attachments, user_favorites, system_notices, code_masters)  
> v2.3 추가 내용: UX/AI 인사이트 10개 항목 추가 — 협업/소통(AG) 모듈 신설(코멘트/메모 8개), AI 어시스턴트(AH) 모듈 신설(자연어 질의 6개). 기존 모듈 확장: 개인 Todo 위젯(S-15~16), 핸드오프 알림(X-11~12), 온보딩 가이드(Y-26), 컨텍스트 도움말(Y-27), 최근 활동(Y-28), 데이터 완성도(Y-29), 스마트 중복 감지(Y-30), 모바일 경량 뷰(Y-31). SPEC-15(AI 어시스턴트) 추가. 기술 스택에 react-joyride 추가. 데이터 모델에 3개 테이블 추가(user_todos, entity_comments, ai_query_logs)  
> v2.4 추가 내용: AI 강화 기능 — AI 단가 추천(T-09~10), AI 납기 예측(AB-09~10), AI 자동 인사이트 브리핑(S-17~18) 정식 추가. AI 강화 추천 백로그 섹션 신설(BL-1~6: 이상 거래 패턴, 수요 예측, 문서 템플릿, 공급망 리스크, 스마트 알림, 보고서 내러티브)
> v2.5 추가 내용: 실제 코드베이스 검증 기반 전체 구현 상태 보정 — G~AH 모듈 상태값 실제 구현 반영(0%→실제 진행률), 섹션 B 미생성 테이블 목록 전면 수정(69개 마이그레이션 반영), 섹션 7 데이터 모델 구현 상태 보정(핵심 엔티티 10개 + 보조 엔티티 9개 ⬜→✅), 섹션 N/V/AA/AE/AF 부분 구현 반영, Z-04 마이그레이션 수 14→69개 수정, 전체 진행률 23%→40% 보정
> v2.6 추가 내용: 2차 대규모 보완 작업 반영 — P1 핵심 비즈니스 로직 7건 전부 완료(CI/PL PDF, B&S 리포트/환율환산, PI PDF, 거래명세표, PO 파싱 엔진), 마이그레이션 00070~00071 추가(보완 테이블 8개 + RLS), 출고 대시보드(공장별/업체별), 공장 출고 데이터 수신 자동화(J-16), 국내 간편 출고(J-17), 4-Point Inspection Report(J-07), 공정 관리(Batch 생성/단계 이동/일괄 입력/현황 요약), 전사지(발주 생성/출고 생성/재고 부족 알림/입고 처리/재고 요약), 대시보드 KPI·차트·Todo 위젯. 전체 진행률 40%→50% 보정, 마이그레이션 수 69→71개
