# 솔토 ERP 시스템 요구사항 정의서 (SRS)

> 문서 버전: 1.0  
> 작성일: 2026-03-08  
> 목적: 개발 내부용 — 최종 시스템 기준 전체 요구사항 정의  
> 대상 독자: 개발팀, 아키텍트, QA

---

## 목차

1. [시스템 개요](#1-시스템-개요)
2. [기술 아키텍처](#2-기술-아키텍처)
3. [인증 및 권한 관리](#3-인증-및-권한-관리)
4. [시스템 보안](#4-시스템-보안)
5. [실시간 통신 (WebSocket / Realtime)](#5-실시간-통신)
6. [알림 시스템](#6-알림-시스템)
7. [관리자 페이지](#7-관리자-페이지)
8. [배포 및 운영](#8-배포-및-운영)
9. [공통 UI/UX 요구사항](#9-공통-uiux-요구사항)
10. [기능 모듈 상세](#10-기능-모듈-상세)
    - 10.1 마스터 데이터 관리
    - 10.2 Description 정규화 엔진
    - 10.3 PO 관리
    - 10.4 위클리 마스터 (중앙 허브)
    - 10.5 PI 관리
    - 10.6 공장 오더 배분
    - 10.7 출고/선적 관리
    - 10.8 B&S (Buying & Selling) 장부
    - 10.9 개발 관리
    - 10.10 전사지 관리
    - 10.11 라벨 생성
    - 10.12 데일리 리포트
    - 10.13 Projection 비교
    - 10.14 물품대 (미수금/미지급금)
    - 10.15 이메일 연동
    - 10.16 대시보드
    - 10.17 이상 데이터 감지
    - 10.18 도안 이미지 검색
    - 10.19 테스트 결과 OCR
    - 10.20 캘린더/일정 관리
11. [데이터 모델](#11-데이터-모델)
12. [외부 연동](#12-외부-연동)
13. [비기능 요구사항](#13-비기능-요구사항)

---

## 1. 시스템 개요

### 1.1 시스템 목적

솔토 산업의 인조가죽 원단 무역 중개 업무를 통합 관리하는 웹 기반 ERP 시스템. 현재 100% 엑셀+이메일 기반 업무를 단계적으로 자동화하되, 기존 업무 방식의 최소 변경을 원칙으로 한다.

### 1.2 핵심 설계 원칙

| 원칙          | 설명                                                                    |
| ------------- | ----------------------------------------------------------------------- |
| 최소 오버헤드 | CEO 철학 "일을 위한 일을 하지 말자" — 직원이 추가로 해야 할 일을 최소화 |
| 뒷단 자동화   | 사용자는 확인만, 시스템이 자동 처리                                     |
| 점진적 도입   | 엑셀 병행 운영 → 점진적 전환                                            |
| 단일 소스     | 위클리 마스터의 역할을 DB가 대체, Single Source of Truth                |
| 실시간 가시성 | 모든 팀이 동일한 데이터를 실시간으로 조회                               |

### 1.3 사용자 그룹

| 그룹          | 인원(추정) | 주요 기능                                  |
| ------------- | ---------- | ------------------------------------------ |
| CEO/경영진    | 1~2명      | 대시보드, B&S 조회, 데일리 리포트          |
| MK 오더팀     | 2~3명      | PO 관리, 위클리, PI, 공장 배분, Projection |
| 코치 오더팀   | 2~3명      | PO 관리, 위클리, PI, Projection, 플랜 단계 |
| MK 개발팀     | 2~3명      | 개발차트, 칼라 코멘트, 라벨, 도안 비교     |
| 코치 개발팀   | 2~3명      | 개발차트, 전사지, 라벨, 테스트, PSD        |
| 출고팀        | 2~3명      | 출고, 인보이스, B&S, 전사지 출고           |
| 경리팀        | 1~2명      | B&S 정산, 물품대, 환율                     |
| 베트남 공장   | 3~5명      | 오더 조회, 출고 입력, 재고                 |
| 시스템 관리자 | 1명        | 전체 관리, 마스터 데이터, 권한             |

### 1.4 지원 브랜드

- Michael Kors (MK) — Description 텍스트 기반, 제품코드 없음
- Coach — T코드(CM#) + P코드 체계, RMS 시스템 연동
- Kate Spade (KS) — Coach와 유사 체계

---

## 2. 기술 아키텍처

### 2.1 시스템 구성도

```
┌─────────────────────────────────────────────────────────────────┐
│                        Vercel (Edge Network)                     │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │              Next.js App Router (App Directory)            │  │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐ │  │
│  │  │ 오더 모듈 │  │ 출고 모듈 │  │ 개발 모듈 │  │ 관리 모듈 │ │  │
│  │  └──────────┘  └──────────┘  └──────────┘  └──────────┘ │  │
│  │  ┌──────────────────────────────────────────────────────┐ │  │
│  │  │           공통 컴포넌트 / UI 라이브러리               │ │  │
│  │  └──────────────────────────────────────────────────────┘ │  │
│  └───────────────────────────────────────────────────────────┘  │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │              API Routes (Server Actions)                    │  │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐ │  │
│  │  │ PO 파싱   │  │ PI 생성  │  │ B&S 처리 │  │ 리포트   │ │  │
│  │  └──────────┘  └──────────┘  └──────────┘  └──────────┘ │  │
│  └───────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                        Supabase Platform                         │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────────┐   │
│  │PostgreSQL │  │   Auth   │  │ Storage  │  │   Realtime   │   │
│  │  (DB)    │  │  (인증)  │  │ (파일)   │  │ (WebSocket)  │   │
│  └──────────┘  └──────────┘  └──────────┘  └──────────────┘   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │              Edge Functions (Deno Runtime)                │   │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐              │   │
│  │  │ LLM 호출 │  │ OCR 처리 │  │ 스케줄러 │              │   │
│  │  └──────────┘  └──────────┘  └──────────┘              │   │
│  └──────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                              │
              ┌───────────────┼───────────────┐
              ▼               ▼               ▼
        ┌──────────┐   ┌──────────┐   ┌──────────────┐
        │ Gmail API│   │ LLM API  │   │Google Calendar│
        │ (이메일) │   │(GPT/Claude)│  │   (일정)     │
        └──────────┘   └──────────┘   └──────────────┘
```

### 2.2 기술 스택 상세

| 계층           | 기술                               | 버전/사양 | 용도                                               |
| -------------- | ---------------------------------- | --------- | -------------------------------------------------- |
| 프론트엔드     | Next.js (App Router)               | 14+       | SSR/SSG, 라우팅, Server Actions                    |
| UI 라이브러리  | Tailwind CSS + shadcn/ui           | 최신      | 반응형 UI, 컴포넌트 시스템                         |
| 상태 관리      | React Query (TanStack Query)       | v5        | 서버 상태 캐싱, 실시간 동기화                      |
| 테이블         | TanStack Table                     | v8        | 대용량 데이터 테이블 (위클리 1,300~29,000행)       |
| 차트           | Recharts 또는 Chart.js             | 최신      | 대시보드 시각화                                    |
| PDF 생성       | @react-pdf/renderer 또는 puppeteer | 최신      | PI, 인보이스, 패킹리스트 PDF                       |
| Excel 처리     | SheetJS (xlsx)                     | 최신      | PO 파싱, 엑셀 내보내기                             |
| 배포           | Vercel                             | Pro Plan  | Edge Network, 자동 배포, Preview                   |
| DB             | Supabase PostgreSQL                | 최신      | 메인 데이터베이스                                  |
| 인증           | Supabase Auth                      | 최신      | 이메일/비밀번호 인증, RBAC                         |
| 파일 저장      | Supabase Storage                   | 최신      | PO 원본, 도안, 테스트 결과 PDF                     |
| 실시간         | Supabase Realtime                  | 최신      | 위클리 변경 알림, 출고 상태                        |
| Edge Functions | Supabase Edge Functions (Deno)     | 최신      | LLM 호출, OCR, 스케줄링                            |
| 이메일         | Gmail API (Google Workspace)       | v1        | PO 수신, PI 발송, 코멘트 파싱                      |
| 캘린더         | Google Calendar API                | v3        | 납기/마감 일정 관리                                |
| AI/LLM         | OpenAI GPT-4 또는 Anthropic Claude | 최신      | PO 파싱, Description 매칭, 이메일 분류             |
| OCR            | Google Vision API 또는 Tesseract   | 최신      | 이미지 PO, 테스트 결과 PDF                         |
| 벡터 검색      | Supabase pgvector                  | 최신      | 도안 이미지 유사도 검색                            |
| 캐싱           | Vercel KV (Redis 기반)             | 최신      | 마스터 데이터, 위클리 뷰, 토큰 사전, 대시보드 캐싱 |

### 2.3 데이터베이스 설계 원칙

- PostgreSQL 스키마: `public` (메인), `auth` (Supabase Auth 내장)
- UUID v4를 모든 테이블의 PK로 사용
- `created_at`, `updated_at` 타임스탬프 모든 테이블에 포함
- `created_by`, `updated_by` (auth.users FK) 모든 테이블에 포함
- Soft Delete: `deleted_at` 컬럼 (NULL이면 활성, 값이 있으면 삭제)
- RLS(Row Level Security) 모든 테이블에 적용
- 인덱스: 자주 조회되는 컬럼 (po_number, season_id, supplier_id, product_id 등)
- JSONB: 유연한 메타데이터 저장 (FDS 스펙, PO 원본 파싱 결과 등)
- Enum 타입: PostgreSQL ENUM 대신 별도 lookup 테이블 또는 CHECK 제약조건 사용 (확장성)

### 2.4 파일 저장소 구조 (Supabase Storage)

```
storage/
├── po-originals/          # PO 원본 파일 (PDF/Excel/이미지)
│   ├── {season_code}/
│   │   └── {supplier_short_name}/
│   │       └── {po_number}.{ext}
├── designs/               # 도안 파일 (PDF/AI)
│   ├── {season_code}/
│   │   └── {design_code}.{ext}
├── test-results/          # 테스트 결과 PDF
│   ├── {season_code}/
│   │   └── {product_code}_{test_type}.pdf
├── invoices/              # 생성된 인보이스/PI/PL
│   ├── {year}/
│   │   └── {month}/
│   │       └── {document_type}_{number}.pdf
├── labels/                # 생성된 라벨
│   └── {season_code}/
├── fds/                   # FDS (Fabric Data Sheet)
│   └── {product_code}/
└── transfer-paper/        # 전사지 관련 파일
    └── {roll_number}/
```

### 2.5 API 설계 원칙

- Next.js Server Actions를 기본 데이터 변경 방식으로 사용
- Supabase Client SDK를 통한 직접 DB 접근 (RLS로 보안)
- 외부 API 호출이 필요한 경우 Supabase Edge Functions 사용
- REST API 엔드포인트: `/api/v1/{resource}` 패턴 (외부 연동용)
- 페이지네이션: cursor 기반 (대용량 위클리 데이터)
- 에러 응답: `{ error: { code, message, details } }` 표준 형식

### 2.6 캐싱 전략 (Vercel KV)

Vercel KV(Redis 기반)를 활용한 서버 사이드 캐싱. 솔토 규모(20~30명)에서 별도 Redis 인프라 없이 Vercel 생태계 내에서 운영.

#### 캐싱 대상 분석

| 데이터                                                    | 캐싱 적합도      | TTL   | 무효화 조건          | 이유                                                   |
| --------------------------------------------------------- | ---------------- | ----- | -------------------- | ------------------------------------------------------ |
| 마스터 데이터 (Product, Color, Supplier, Factory, Season) | ⭐⭐⭐ 매우 높음 | 1시간 | 마스터 데이터 CUD 시 | 변경 빈도 극히 낮음 (월 수회), 모든 페이지에서 참조    |
| 토큰 사전 (Token Dictionary)                              | ⭐⭐⭐ 매우 높음 | 1시간 | 토큰 추가/수정 시    | PO 파싱마다 조회, 변경 빈도 낮음                       |
| ProductAlias / ColorAlias 매핑                            | ⭐⭐⭐ 매우 높음 | 30분  | Alias 추가/확인 시   | Description 정규화 시 매번 조회, 확인 후 안정적        |
| i18n 용어                                                 | ⭐⭐⭐ 매우 높음 | 1시간 | 용어 수정 시         | 모든 페이지 렌더링에 사용, 변경 극히 드묾              |
| 위클리 목록 뷰 (OrderLine 집계)                           | ⭐⭐ 높음        | 5분   | OrderLine CUD 시     | 최초 입력 후 변경 빈번하지 않음, 대용량 쿼리 비용 절감 |
| 대시보드 KPI 집계                                         | ⭐⭐ 높음        | 5분   | 관련 데이터 변경 시  | 복잡한 집계 쿼리, 실시간성 5분 허용                    |
| 공장별 용량/부하 현황                                     | ⭐⭐ 높음        | 10분  | 오더 배분 변경 시    | 오더 배분 화면에서 반복 조회                           |
| 업체별 물품대 잔액                                        | ⭐⭐ 높음        | 10분  | 입출금 처리 시       | 집계 쿼리 비용 절감, 실시간성 불필요                   |
| PO 파싱 템플릿                                            | ⭐⭐ 높음        | 1시간 | 템플릿 수정 시       | 업체별 파싱 시 매번 조회, 변경 드묾                    |
| 사용자 프로필/권한                                        | ⭐⭐ 높음        | 15분  | 역할 변경 시         | 모든 요청에서 권한 확인, 변경 극히 드묾                |
| 시즌별 Projection 집계                                    | ⭐ 보통          | 10분  | PO 입력 시           | 비교 화면 조회 시만 사용                               |
| 위클리 셀 편집 (개별 행)                                  | ❌ 부적합        | -     | -                    | 실시간 동기화 필요, Optimistic Update 사용             |
| B&S 결재 상태                                             | ❌ 부적합        | -     | -                    | 결재 워크플로우 실시간 반영 필요                       |
| 알림                                                      | ❌ 부적합        | -     | -                    | Realtime 구독 사용                                     |

#### 캐시 키 설계

```
// 마스터 데이터
cache:products                          → 전체 제품 목록
cache:products:{id}                     → 개별 제품 상세
cache:product-aliases:{product_id}      → 제품별 Alias 목록
cache:suppliers                         → 전체 업체 목록
cache:factories                         → 전체 공장 목록
cache:seasons:active                    → 활성 시즌 목록
cache:colors:{brand}                    → 브랜드별 칼라 목록

// 토큰 사전
cache:token-dict                        → 전체 토큰 사전
cache:token-dict:{category}             → 카테고리별 토큰

// i18n
cache:i18n:{locale}                     → 로케일별 전체 용어

// 위클리 집계
cache:weekly:{brand}:{season_id}:summary → 위클리 요약 (행 수, 총 수량, 총 금액)
cache:weekly:{brand}:{season_id}:page:{n} → 위클리 페이지별 데이터

// 대시보드
cache:dashboard:executive               → CEO 대시보드 KPI
cache:dashboard:{team}                  → 팀별 대시보드

// 기타
cache:factory-load:{factory_id}         → 공장별 부하 현황
cache:ap-balance:{supplier_id}          → 업체별 물품대 잔액
cache:po-template:{supplier_id}         → 업체별 PO 파싱 템플릿
cache:user-profile:{user_id}            → 사용자 프로필/권한
```

#### 캐시 무효화 전략

```typescript
// 1. Write-Through: 데이터 변경 시 캐시 즉시 무효화
async function updateProduct(id: string, data: ProductUpdate) {
    await supabase.from("products").update(data).eq("id", id);
    await kv.del(`cache:products`);
    await kv.del(`cache:products:${id}`);
}

// 2. Tag 기반 무효화: 관련 캐시 일괄 삭제
async function invalidateWeeklyCache(brand: string, seasonId: string) {
    const keys = await kv.keys(`cache:weekly:${brand}:${seasonId}:*`);
    if (keys.length > 0) await kv.del(...keys);
    await kv.del(`cache:dashboard:executive`);
    await kv.del(`cache:dashboard:${brand}_order`);
}

// 3. Supabase Realtime 연동 무효화
supabase
    .channel("cache-invalidation")
    .on(
        "postgres_changes",
        {
            event: "*",
            schema: "public",
            table: "products",
        },
        () => {
            kv.del("cache:products");
        },
    )
    .subscribe();
```

#### 캐싱 미들웨어 패턴

```typescript
// Next.js Server Action에서 캐시 활용 패턴
async function getProducts() {
    const cached = await kv.get<Product[]>("cache:products");
    if (cached) return cached;

    const { data } = await supabase
        .from("products")
        .select("*")
        .is("deleted_at", null)
        .order("canonical_name");

    await kv.set("cache:products", data, { ex: 3600 }); // 1시간 TTL
    return data;
}
```

#### 캐싱 모니터링

- Vercel KV 대시보드: 히트율, 메모리 사용량, 키 수
- 목표 캐시 히트율: 마스터 데이터 95%+, 위클리 집계 80%+, 대시보드 85%+
- 캐시 미스 시 DB 쿼리 폴백 (서비스 중단 없음)
- Vercel KV 장애 시: 캐시 바이패스 → DB 직접 조회 (graceful degradation)

---

## 3. 인증 및 권한 관리

### 3.1 인증 방식

- Supabase Auth 기반 이메일/비밀번호 인증
- 세션 관리: JWT 토큰 (Supabase 기본)
- 비밀번호 정책: 최소 8자, 영문+숫자 조합
- 비밀번호 재설정: 이메일 링크 방식
- 세션 만료: 24시간 (설정 가능)
- 동시 로그인: 허용 (디바이스별 세션)

### 3.2 역할(Role) 체계

| 역할          | 코드          | 설명                                              | 인원  |
| ------------- | ------------- | ------------------------------------------------- | ----- |
| 시스템 관리자 | `admin`       | 전체 시스템 관리, 사용자/권한/마스터 데이터       | 1명   |
| CEO/경영진    | `executive`   | 전체 데이터 조회, B&S Official/Internal 모두 접근 | 1~2명 |
| MK 오더팀     | `mk_order`    | MK PO, 위클리, PI, Projection, 데일리 리포트      | 2~3명 |
| 코치 오더팀   | `coach_order` | Coach PO, 위클리, PI, Projection, 플랜 단계       | 2~3명 |
| MK 개발팀     | `mk_dev`      | MK 개발차트, 칼라 코멘트, 라벨, 도안              | 2~3명 |
| 코치 개발팀   | `coach_dev`   | Coach 개발차트, 전사지, 라벨, 테스트              | 2~3명 |
| 출고팀        | `shipping`    | 출고, 인보이스, PL, B&S, 전사지 출고              | 2~3명 |
| 경리팀        | `accounting`  | B&S 정산, 물품대, 환율                            | 1~2명 |
| 베트남 공장   | `factory_vn`  | 오더 조회(읽기), 출고 입력, 재고 관리             | 3~5명 |
| 뷰어          | `viewer`      | 읽기 전용 (필요 시)                               | -     |

### 3.3 권한 매트릭스 (주요 기능별)

| 기능               | admin | executive | mk_order | coach_order | mk_dev | coach_dev | shipping | accounting | factory_vn |
| ------------------ | ----- | --------- | -------- | ----------- | ------ | --------- | -------- | ---------- | ---------- |
| 마스터 데이터 관리 | CRUD  | R         | R        | R           | R      | R         | R        | R          | R          |
| MK 위클리          | CRUD  | R         | CRUD     | R           | R      | R         | R        | R          | R          |
| Coach 위클리       | CRUD  | R         | R        | CRUD        | R      | R         | R        | R          | R          |
| PO 관리 (MK)       | CRUD  | R         | CRUD     | R           | R      | R         | R        | R          | R          |
| PO 관리 (Coach)    | CRUD  | R         | R        | CRUD        | R      | R         | R        | R          | R          |
| PI 생성/발송       | CRUD  | R         | CRUD     | CRUD        | -      | -         | R        | R          | -          |
| 출고/인보이스      | CRUD  | R         | R        | R           | R      | R         | CRUD     | R          | CRU        |
| B&S Official       | CRUD  | R         | -        | -           | -      | -         | CRUD     | R          | -          |
| B&S Internal       | CRUD  | R         | -        | -           | -      | -         | CRUD     | R          | -          |
| 개발차트 (MK)      | CRUD  | R         | R        | R           | CRUD   | R         | R        | -          | -          |
| 개발차트 (Coach)   | CRUD  | R         | R        | R           | R      | CRUD      | R        | -          | -          |
| 전사지 관리        | CRUD  | R         | R        | R           | R      | CRUD      | CRUD     | -          | R          |
| 라벨 생성          | CRUD  | R         | CRUD     | CRUD        | CRUD   | CRUD      | R        | -          | -          |
| 물품대             | CRUD  | R         | -        | -           | -      | -         | R        | CRUD       | -          |
| 대시보드           | R     | R         | R        | R           | R      | R         | R        | R          | R          |
| 사용자 관리        | CRUD  | R         | -        | -           | -      | -         | -        | -          | -          |

> C=Create, R=Read, U=Update, D=Delete, -=접근 불가

### 3.4 B&S Official/Internal 특수 권한

베트남 B&S는 Official(공식)과 Internal(내부) 이중 관리 체계를 가진다. 이는 별도의 세밀한 권한 제어가 필요하다.

| 접근 수준      | Official B&S | Internal B&S | 대상 역할                                            |
| -------------- | ------------ | ------------ | ---------------------------------------------------- |
| 전체 조회+편집 | ✅           | ✅           | admin, executive                                     |
| 조회+편집      | ✅           | ✅           | shipping                                             |
| 조회만         | ✅           | ✅           | accounting                                           |
| 접근 불가      | ❌           | ❌           | mk_order, coach_order, mk_dev, coach_dev, factory_vn |

- RLS 정책으로 `bs_records` 테이블의 `record_type` 컬럼 기반 필터링
- Internal B&S 데이터는 별도 RLS 정책으로 추가 보호
- 감사 로그에 B&S 접근 이력 기록

### 3.5 RLS 정책 설계

```sql
-- 예시: 팀별 위클리 데이터 접근 제어
CREATE POLICY "mk_order_weekly_access" ON order_lines
  FOR ALL
  USING (
    auth.jwt() ->> 'role' IN ('admin', 'executive')
    OR (auth.jwt() ->> 'role' = 'mk_order' AND brand = 'MK')
    OR (auth.jwt() ->> 'role' = 'coach_order' AND brand IN ('COACH', 'KS'))
    OR (auth.jwt() ->> 'role' IN ('shipping', 'accounting'))
  );

-- 예시: B&S Internal 접근 제어
CREATE POLICY "bs_internal_access" ON buying_selling
  FOR ALL
  USING (
    record_type = 'OFFICIAL'
    OR auth.jwt() ->> 'role' IN ('admin', 'executive', 'shipping', 'accounting')
  );
```

### 3.6 사용자 프로필 테이블

```sql
CREATE TABLE user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id),
  full_name VARCHAR(100) NOT NULL,
  role VARCHAR(30) NOT NULL,
  team VARCHAR(30),           -- mk_order, coach_order, mk_dev, coach_dev, shipping, accounting
  position VARCHAR(30),       -- 담당, 과장, 차장, 이사, 사장
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  is_active BOOLEAN DEFAULT true,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

---

## 4. 시스템 보안

### 4.1 데이터 보안

- 전송 암호화: HTTPS (TLS 1.3) — Vercel/Supabase 기본 제공
- 저장 암호화: Supabase PostgreSQL AES-256 암호화 (at rest)
- 파일 저장소: Supabase Storage 암호화 (at rest)
- 환경 변수: Vercel Environment Variables (서버 사이드 전용)
- API 키: Supabase anon key (클라이언트), service_role key (서버 전용, 절대 노출 금지)

### 4.2 Row Level Security (RLS)

- 모든 테이블에 RLS 활성화 필수
- 기본 정책: DENY ALL → 명시적 ALLOW 정책만 추가
- 정책 단위: 역할(role) + 브랜드(brand) + 데이터 유형(record_type)
- B&S Official/Internal 분리 정책 (3.4절 참조)
- 베트남 공장 역할은 읽기 위주 + 출고 입력만 허용

### 4.3 감사 로그 (Audit Log)

모든 데이터 변경에 대한 감사 추적.

```sql
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  table_name VARCHAR(100) NOT NULL,
  record_id UUID NOT NULL,
  action VARCHAR(10) NOT NULL,       -- INSERT, UPDATE, DELETE
  old_data JSONB,                     -- 변경 전 데이터
  new_data JSONB,                     -- 변경 후 데이터
  changed_fields TEXT[],              -- 변경된 필드 목록
  user_id UUID REFERENCES auth.users(id),
  user_role VARCHAR(30),
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

- PostgreSQL Trigger로 자동 기록 (INSERT/UPDATE/DELETE)
- B&S 관련 변경은 별도 상세 로그
- 로그 보존 기간: 최소 3년
- 관리자만 감사 로그 조회 가능

### 4.4 입력 검증

- 서버 사이드 검증 필수 (클라이언트 검증은 UX용)
- Zod 스키마 기반 입력 유효성 검사
- SQL Injection 방지: Supabase Client SDK 파라미터 바인딩 (기본 제공)
- XSS 방지: React 기본 이스케이핑 + DOMPurify (사용자 입력 HTML)
- CSRF: Next.js Server Actions 기본 보호
- Rate Limiting: Vercel Edge Middleware (API 엔드포인트별)

### 4.5 파일 업로드 보안

- 허용 파일 형식: PDF, XLS, XLSX, XLSM, JPG, PNG, PSD, AI
- 최대 파일 크기: 50MB (PO 원본), 200MB (도안 AI 파일)
- 파일명 정규화: UUID 기반 저장, 원본 파일명은 메타데이터로 보존
- 바이러스 스캔: 업로드 시 기본 MIME 타입 검증
- Storage Bucket별 RLS 정책 적용

---

## 5. 실시간 통신 (WebSocket / Realtime)

### 5.1 Supabase Realtime 활용

Supabase Realtime을 통해 데이터 변경 사항을 실시간으로 구독.

### 5.2 실시간 구독 대상

| 테이블/이벤트                | 구독 대상 역할                   | 트리거 조건                | 용도                  |
| ---------------------------- | -------------------------------- | -------------------------- | --------------------- |
| `order_lines` INSERT/UPDATE  | mk_order, coach_order, executive | 새 PO 입력, 수량/납기 변경 | 위클리 실시간 반영    |
| `shipments` INSERT/UPDATE    | shipping, executive, factory_vn  | 출고 상태 변경             | 출고 현황 실시간 추적 |
| `buying_selling` INSERT      | accounting, executive            | B&S 신규 기록              | 정산 알림             |
| `development_records` UPDATE | mk_dev, coach_dev                | 칼라 코멘트 변경           | 개발 상태 알림        |
| `transfer_papers` UPDATE     | coach_dev, shipping              | 전사지 재고 변경           | 재고 부족 알림        |
| `notifications` INSERT       | 해당 사용자                      | 새 알림 생성               | 인앱 알림             |

### 5.3 Realtime 채널 설계

```typescript
// 팀별 채널 구독 예시
const channel = supabase
    .channel("mk-order-updates")
    .on(
        "postgres_changes",
        {
            event: "*",
            schema: "public",
            table: "order_lines",
            filter: "brand=eq.MK",
        },
        (payload) => {
            // 위클리 테이블 실시간 업데이트
        },
    )
    .subscribe();
```

### 5.4 Presence (접속 상태)

- 현재 같은 위클리 시트를 편집 중인 사용자 표시
- 동시 편집 충돌 방지: Optimistic Locking (updated_at 기반)
- 충돌 발생 시: 후순위 저장자에게 알림 + 병합 UI 제공

### 5.5 성능 고려사항

- Realtime 구독은 필요한 페이지에서만 활성화 (메모리 관리)
- 대량 데이터 변경 시 배치 알림 (debounce 500ms)
- 오프라인 복구: 재접속 시 마지막 동기화 이후 변경분 fetch

---

## 6. 알림 시스템

### 6.1 알림 채널

| 채널      | 기술                                     | 용도                              | 대상               |
| --------- | ---------------------------------------- | --------------------------------- | ------------------ |
| 인앱 알림 | Supabase Realtime + notifications 테이블 | 모든 알림의 기본 채널             | 전 사용자          |
| 이메일    | Gmail API (Google Workspace)             | PI 발송, 데일리 리포트, 긴급 알림 | 외부 업체, CEO     |
| 카카오톡  | KakaoTalk API (비즈니스)                 | 한국 공장 출고 통보, 내부 긴급    | 한국 공장, 내부 팀 |
| Slack     | Slack Webhook                            | 개발팀 알림, 시스템 알림          | 내부 팀 (선택)     |

### 6.2 알림 이벤트 정의

| 이벤트                     | 알림 내용                                          | 채널                   | 수신자              |
| -------------------------- | -------------------------------------------------- | ---------------------- | ------------------- |
| 신규 PO 수신               | "새 PO가 접수되었습니다: {supplier} / {po_number}" | 인앱, 이메일           | 해당 브랜드 오더팀  |
| PO 파싱 완료               | "PO 자동 파싱 완료 — 확인이 필요합니다"            | 인앱                   | 해당 오더팀 담당자  |
| PI 발송 완료               | "PI가 {supplier}에 발송되었습니다"                 | 인앱                   | 해당 오더팀         |
| 납기 임박 (D-7)            | "납기 7일 전: {po_number} / {item}"                | 인앱, 이메일           | 오더팀, 출고팀      |
| 납기 초과                  | "납기 초과: {po_number} / {item} (D+{days})"       | 인앱, 이메일, 카카오톡 | 오더팀, 출고팀, CEO |
| 출고 완료                  | "출고 완료: {invoice_number}"                      | 인앱                   | 출고팀, 오더팀      |
| B&S 기록 완료              | "B&S 자동 기록: {invoice_number}"                  | 인앱                   | 출고팀, 경리팀      |
| 칼라 코멘트 수신           | "칼라 코멘트: {item} / {color} — {status}"         | 인앱, 이메일           | 해당 개발팀         |
| 전사지 재고 부족           | "전사지 재고 부족: {roll_number} (잔량: {qty})"    | 인앱, 카카오톡         | 코치 개발팀, 출고팀 |
| 물품대 연체                | "미수금 연체: {supplier} / {amount} (D+{days})"    | 인앱, 이메일           | 경리팀, CEO         |
| 이상 데이터 감지           | "이상 데이터: {type} — {detail}"                   | 인앱                   | 해당 팀 담당자      |
| 데일리 리포트              | "오늘의 수주 현황 리포트"                          | 이메일                 | CEO, 베트남 팀      |
| Description 매칭 확인 요청 | "새 Description 매칭 확인 필요: {alias}"           | 인앱                   | 오더팀 담당자       |

### 6.3 알림 테이블 구조

```sql
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id),
  type VARCHAR(50) NOT NULL,          -- po_received, shipment_complete, etc.
  title VARCHAR(200) NOT NULL,
  body TEXT,
  data JSONB,                          -- 관련 엔티티 ID, 링크 등
  channels TEXT[] DEFAULT '{in_app}',  -- in_app, email, kakao, slack
  is_read BOOLEAN DEFAULT false,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

### 6.4 알림 설정 (사용자별)

- 사용자별 알림 채널 on/off 설정
- 이벤트 유형별 알림 수신 여부 설정
- 방해 금지 시간대 설정 (야간 알림 차단)
- 이메일 다이제스트: 즉시/1시간/일일 요약 선택

---

## 7. 관리자 페이지

### 7.1 사용자 관리

- 사용자 목록 조회 (이름, 이메일, 역할, 팀, 상태, 마지막 로그인)
- 사용자 생성: 이메일 초대 방식 (Supabase Auth invite)
- 역할/팀 변경
- 계정 비활성화/활성화
- 비밀번호 초기화 (이메일 링크 발송)
- 로그인 이력 조회

### 7.2 마스터 데이터 관리

관리자 페이지에서 직접 관리하는 마스터 데이터:

| 마스터         | 관리 항목                              | 비고                                    |
| -------------- | -------------------------------------- | --------------------------------------- |
| 시즌           | 시즌 코드, 연도, 타입, 상태(활성/마감) | 시즌 마감 시 해당 시즌 데이터 편집 잠금 |
| 공장           | 공장명, 위치, 타입, 용량, 전문 제품    | 5개 공장 + 추가 가능                    |
| 환율           | USD/KRW 환율, 적용 기간                | 경리팀 정산용                           |
| 시스템 설정    | 납기 알림 기준일, 이메일 발송 시간 등  | 전역 설정                               |
| PO 파싱 템플릿 | 업체별 PO 양식 매핑 규칙               | 30+ 업체                                |

> Product, ProductAlias, Color, ColorAlias, Supplier는 별도 기능 모듈(10.1, 10.2)에서 관리

### 7.3 시스템 설정

| 설정 항목               | 기본값       | 설명                     |
| ----------------------- | ------------ | ------------------------ |
| 납기 알림 기준일        | D-7          | 납기 N일 전 알림         |
| 납기 초과 알림          | D+1          | 납기 초과 시 즉시 알림   |
| 데일리 리포트 발송 시간 | 18:00 KST    | 매일 자동 발송           |
| 위클리 카톡 발송        | 금요일 12:00 | Coach 위클리 카톡 발송   |
| Description 매칭 임계값 | 0.85         | AI 유사도 자동 매칭 기준 |
| 이상 데이터 감지 임계값 | ±30%         | 수량/단가 이상치 기준    |
| 세션 만료 시간          | 24시간       | 자동 로그아웃            |
| 파일 최대 크기          | 50MB/200MB   | 일반/도안 파일           |

### 7.4 다국어 용어 관리 (i18n)

관리자가 직접 용어를 입력/수정하면 웹에 즉시 반영되는 시스템.

```sql
CREATE TABLE i18n_terms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  term_key VARCHAR(200) NOT NULL UNIQUE,  -- 'order.status.pending'
  ko VARCHAR(500),                         -- 한국어
  en VARCHAR(500),                         -- 영어
  vi VARCHAR(500),                         -- 베트남어
  context TEXT,                            -- 용어 사용 맥락 설명
  updated_by UUID REFERENCES auth.users(id),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

- 관리자 UI에서 용어 검색/추가/수정
- 변경 즉시 반영 (Supabase Realtime 또는 캐시 무효화)
- 엑셀 일괄 업로드/다운로드 지원
- 미번역 용어 목록 조회 기능

### 7.5 감사 로그 조회

- 기간별 필터링
- 테이블/사용자/액션별 필터링
- 변경 전후 데이터 비교 뷰
- CSV 내보내기

---

## 8. 배포 및 운영

### 8.1 배포 환경

| 환경       | URL 패턴                  | 용도      | 배포 방식                |
| ---------- | ------------------------- | --------- | ------------------------ |
| Production | `erp.solto.co.kr`         | 실서비스  | main 브랜치 자동 배포    |
| Staging    | `staging-erp.solto.co.kr` | QA/테스트 | staging 브랜치 자동 배포 |
| Preview    | `{branch}-erp.vercel.app` | PR 리뷰   | PR 생성 시 자동          |
| Local      | `localhost:3000`          | 개발      | 로컬 개발 서버           |

### 8.2 CI/CD 파이프라인

```
코드 Push → GitHub Actions
    ├── Lint (ESLint)
    ├── Type Check (TypeScript)
    ├── Unit Tests (Vitest)
    ├── Build Check (next build)
    └── Vercel 자동 배포
         ├── Preview (PR)
         ├── Staging (staging 브랜치)
         └── Production (main 브랜치)
```

### 8.3 데이터베이스 마이그레이션

- Supabase CLI 기반 마이그레이션 관리
- 마이그레이션 파일: `supabase/migrations/` 디렉토리
- 명명 규칙: `{timestamp}_{description}.sql`
- Production 배포 전 Staging에서 마이그레이션 검증 필수
- 롤백 스크립트 항상 준비

### 8.4 모니터링

| 항목          | 도구                        | 알림 조건                 |
| ------------- | --------------------------- | ------------------------- |
| 에러 추적     | Sentry                      | 500 에러, 미처리 예외     |
| 성능 모니터링 | Vercel Analytics            | TTFB > 3s, LCP > 4s       |
| DB 모니터링   | Supabase Dashboard          | 커넥션 풀 80%+, 쿼리 > 5s |
| 업타임        | Vercel / UptimeRobot        | 다운타임 감지             |
| 로그          | Vercel Logs + Supabase Logs | 에러 패턴 감지            |

### 8.5 백업 및 복구

- DB 백업: Supabase 자동 일일 백업 (Pro Plan: 7일 보존)
- Point-in-Time Recovery: Supabase Pro Plan 기본 제공
- Storage 백업: Supabase Storage 자동 복제
- 수동 백업: 주 1회 pg_dump → 외부 저장소 (선택)
- 복구 테스트: 분기 1회 복구 훈련

### 8.6 운영 체크리스트

- [ ] SSL 인증서 자동 갱신 확인 (Vercel 기본)
- [ ] Supabase 프로젝트 리전: ap-northeast-1 (도쿄) 또는 ap-southeast-1 (싱가포르)
- [ ] 환경 변수 분리 (dev/staging/prod)
- [ ] CORS 설정: 허용 도메인만
- [ ] Rate Limiting 설정
- [ ] 에러 알림 채널 설정 (Slack/이메일)

---

## 9. 공통 UI/UX 요구사항

### 9.1 반응형 디자인

- 데스크톱 우선 (주 사용 환경: 사무실 PC)
- 태블릿 지원 (공장 현장 사용)
- 모바일: 대시보드, 알림 확인 등 읽기 위주 기능만
- 최소 지원 해상도: 1280×720 (데스크톱), 768×1024 (태블릿)

### 9.2 다국어 지원

| 언어     | 코드 | 대상 사용자         | 우선순위 |
| -------- | ---- | ------------------- | -------- |
| 한국어   | ko   | 한국 본사 전 팀     | 기본     |
| 영어     | en   | CEO, 해외 업체 대응 | 필수     |
| 베트남어 | vi   | 베트남 공장 팀      | 필수     |

- 관리자 용어 관리 시스템 (7.4절) 기반
- 브라우저 언어 자동 감지 + 수동 전환
- 날짜/숫자 포맷: 로케일별 자동 적용
- 통화 표시: KRW(₩), USD($) 자동 포맷

### 9.3 테이블 UI (핵심)

위클리 마스터가 ERP의 중심이므로, 대용량 테이블 UI가 매우 중요.

- 가상 스크롤링 (Virtual Scrolling): 1,000~30,000행 처리
- 고정 열 (Frozen Columns): 좌측 핵심 컬럼 고정 (업체명, PO#, 아이템)
- 열 리사이즈/재정렬: 사용자별 커스텀 레이아웃 저장
- 인라인 편집: 셀 클릭 → 직접 수정 (엑셀과 유사한 UX)
- 조건부 서식: 출고 상태별 색상 (흰색=미출고, 주황=출고완료, 회색=캔슬)
- 필터/정렬: 다중 컬럼 필터, 복합 정렬
- 검색: 전체 텍스트 검색 + 컬럼별 검색
- 엑셀 내보내기: 현재 뷰 기준 XLSX 다운로드
- 엑셀 가져오기: 기존 엑셀 데이터 일괄 업로드 (마이그레이션용)
- 행 색상 코딩: 기존 엑셀 색상 체계 유지

### 9.4 네비게이션 구조

```
┌─ 대시보드
├─ 오더 관리
│  ├─ PO 관리
│  ├─ 위클리 마스터 (MK / Coach 탭)
│  ├─ PI 관리
│  ├─ 공장 오더 배분
│  └─ Projection 비교
├─ 출고 관리
│  ├─ 출고/선적
│  ├─ 인보이스/PL
│  └─ B&S 장부
├─ 개발 관리
│  ├─ 개발차트 (MK / Coach 탭)
│  ├─ 전사지 관리
│  ├─ 라벨 생성
│  └─ 도안 검색
├─ 경리
│  ├─ 물품대
│  └─ 정산 현황
├─ 리포트
│  ├─ 데일리 리포트
│  ├─ 이상 데이터
│  └─ 테스트 결과
├─ 마스터 데이터
│  ├─ 제품/칼라
│  ├─ 업체/공장
│  └─ Description 정규화
├─ 이메일
│  └─ 수신함/분류
├─ 캘린더
└─ 관리자 (admin만)
   ├─ 사용자 관리
   ├─ 시스템 설정
   ├─ 다국어 용어
   └─ 감사 로그
```

### 9.5 공통 UI 패턴

- 토스트 알림: 성공/실패/경고 메시지 (우측 상단, 3초 자동 닫힘)
- 확인 다이얼로그: 삭제/중요 변경 시 "정말 삭제하시겠습니까?" 확인
- 로딩 상태: 스켈레톤 UI (테이블), 스피너 (버튼 액션)
- 빈 상태: 데이터 없을 때 안내 메시지 + 액션 버튼
- 에러 상태: 재시도 버튼 + 에러 상세 (개발 모드)
- 브레드크럼: 현재 위치 표시 (대시보드 > 오더 관리 > PO 관리)
- 키보드 단축키: Tab(다음 셀), Enter(저장), Esc(취소), Ctrl+S(저장)

---

## 10. 기능 모듈 상세

---

### 10.1 마스터 데이터 관리

#### 10.1.1 제품(Product) 관리

솔토가 취급하는 모든 인조가죽 원단 제품의 마스터 데이터.

**화면 구성:**

- 제품 목록 테이블 (검색, 필터, 정렬)
- 제품 상세/편집 폼
- 제품별 Alias(변형명) 관리 탭

**제품 필드:**

| 필드            | 타입    | 필수 | 설명                                                      |
| --------------- | ------- | ---- | --------------------------------------------------------- |
| internal_code   | VARCHAR | ✅   | 내부 제품코드 (예: MK-SIG-001) — 신규 구축                |
| canonical_name  | VARCHAR | ✅   | 정규화된 제품명 (Description 정규화 결과)                 |
| brand           | ENUM    | ✅   | MK / COACH / KS                                           |
| product_type    | ENUM    | ✅   | SIGNATURE / PRINT / SOLID / METALLIC / FLOATER / SAFFIANO |
| thickness_mm    | DECIMAL |      | 두께 (0.6, 0.9, 1.0, 1.6mm 등)                            |
| width_cm        | DECIMAL |      | 폭 (132cm 등)                                             |
| backing_type    | VARCHAR |      | 백킹 타입 (NAPPA PU, CNVS 등)                             |
| is_double_sided | BOOLEAN |      | 양면(DBLSD) 여부                                          |
| coach_t_code    | VARCHAR |      | Coach T코드 (T-XXXXX-XX) — Coach 제품만                   |
| moq             | INTEGER |      | 최소 발주 수량                                            |
| unit            | ENUM    | ✅   | M(미터) / YD(야드) / KG                                   |
| status          | ENUM    | ✅   | ACTIVE / INACTIVE / DEVELOPING                            |

**제품 Alias(변형명) 관리:**

| 필드        | 설명                        |
| ----------- | --------------------------- |
| alias_name  | 업체가 사용하는 변형 표기명 |
| supplier_id | 해당 업체 (NULL이면 범용)   |
| confidence  | AI 매칭 신뢰도 (0~1)        |
| verified    | 사람 확인 여부              |
| verified_by | 확인자                      |

- 하나의 제품에 N개의 Alias 연결
- Alias 추가: 수동 입력 또는 Description 정규화 엔진에서 자동 제안
- Alias 검증: 오더팀 담당자가 확인 버튼 클릭

**기능:**

- 제품 CRUD (생성/조회/수정/비활성화)
- 제품 검색: 내부코드, 정규화명, Alias, T코드 통합 검색
- 브랜드/타입/상태별 필터
- 제품별 Alias 목록 조회/추가/삭제
- 제품별 오더 이력 조회 (OrderLine 연결)
- 제품별 개발 이력 조회 (DevelopmentRecord 연결)
- 엑셀 일괄 업로드 (초기 마이그레이션용)
- 엑셀 내보내기

#### 10.1.2 칼라(Color) 관리

**화면 구성:**

- 칼라 목록 테이블
- 칼라 상세/편집 폼
- 칼라별 Alias 관리 탭

**칼라 필드:**

| 필드           | 타입    | 필수 | 설명                           |
| -------------- | ------- | ---- | ------------------------------ |
| canonical_name | VARCHAR | ✅   | 정규화된 칼라명                |
| p_code         | VARCHAR |      | Coach P코드 (PXXXXX) — Coach만 |
| hex_code       | VARCHAR |      | 색상 HEX 코드 (참고용)         |
| brand          | ENUM    | ✅   | MK / COACH / KS                |
| status         | ENUM    | ✅   | ACTIVE / INACTIVE              |

- 칼라 Alias: 제품 Alias와 동일 구조 (업체별 변형명)
- Coach P코드 ↔ 칼라명 매핑 관리
- 신규 P코드 생성 시 자동 칼라 레코드 생성

#### 10.1.3 업체(Supplier) 관리

20~30개 봉제업체 + 기타 거래처 관리.

**업체 필드:**

| 필드          | 타입    | 필수 | 설명                                  |
| ------------- | ------- | ---- | ------------------------------------- |
| name          | VARCHAR | ✅   | 정식 업체명                           |
| short_name    | VARCHAR | ✅   | 약칭 (위클리 표시용)                  |
| country       | VARCHAR | ✅   | 국가                                  |
| region        | VARCHAR |      | 지역                                  |
| brand_domain  | ENUM[]  | ✅   | 담당 브랜드 (MK/COACH/KS, 복수 가능)  |
| po_format     | ENUM    |      | PO 양식 타입 (PDF/XLS/XLSX/EMAIL/IMG) |
| payment_terms | VARCHAR |      | 결제 조건                             |
| contact_email | VARCHAR |      | 담당자 이메일                         |
| contact_name  | VARCHAR |      | 담당자명                              |
| sap_vendor_no | VARCHAR |      | SAP 벤더 번호 (Coach 연동)            |

**기능:**

- 업체 CRUD
- 업체별 PO 이력 조회
- 업체별 출고 이력 조회
- 업체별 물품대(미수금/미지급금) 현황
- 업체 그룹 관리 (SIMONE INN/V.LA/V.TG1 등 → SIMONE 그룹)
- 업체별 PO 파싱 템플릿 연결 (10.3절 참조)

#### 10.1.4 공장(Factory) 관리

| 필드             | 설명                                 |
| ---------------- | ------------------------------------ |
| name             | 공장명 (베트남, 유성, C1, CNS, 청주) |
| location         | 위치                                 |
| country          | 국가                                 |
| factory_type     | 원단 / 전사지 / 가공                 |
| capacity_monthly | 월간 생산 용량                       |
| specialties      | 전문 제품 타입 (시그니처, 프린트 등) |

#### 10.1.5 시즌(Season) 관리

| 필드        | 설명                                       |
| ----------- | ------------------------------------------ |
| code        | 시즌 코드 (SPR26, FA26, TR26, RS26, HOL26) |
| brand       | 브랜드                                     |
| year        | 연도                                       |
| season_type | Spring / Fall / Trans / Resort / Holiday   |
| fy_code     | Coach FY 코드 (FY27 등)                    |
| status      | ACTIVE / CLOSED                            |

- 시즌 마감(CLOSED) 시 해당 시즌 데이터 편집 잠금 (읽기 전용)
- Coach FY 코드와 일반 시즌 코드 매핑 관리

---

### 10.2 Description 정규화 엔진

모든 자동화의 근본 기반. MK 브랜드는 제품코드가 없어 Description 텍스트만으로 제품을 식별해야 하며, 20~30개 업체가 동일 제품에 대해 서로 다른 이름을 사용한다 (최대 10개+ 변형).

#### 10.2.1 토큰 사전 (Token Dictionary)

Description을 구성하는 토큰을 분류하고 관리하는 사전.

**토큰 카테고리:**

| 카테고리     | 예시                                        | 설명          |
| ------------ | ------------------------------------------- | ------------- |
| BRAND_PREFIX | MK, MICHAEL KORS, MMK                       | 브랜드 접두사 |
| PRODUCT_TYPE | SIG, SIGNATURE, SAFFIANO, FLOATER, METALLIC | 제품 유형     |
| QUALITY      | SM, MD, LG, SEMI LUX, LUX                   | 품질 등급     |
| THICKNESS    | 0.6mm, 1.0mm, 1.6mm                         | 두께          |
| WIDTH        | 132cm, 137cm                                | 폭            |
| SIDED        | DBLSD, DOUBLE SIDED, SINGLE SIDED           | 양면/단면     |
| BACKING      | NAPPA PU BACKING, CNVS BCK, NEW NAPPA PU    | 백킹 타입     |
| PATTERN      | GMMK95, SKETCHY, POP TOSSED, PAINTED FRUIT  | 프린트 패턴   |
| MODIFIER     | SOLTO, NEW, SOFT                            | 수식어        |
| SEPARATOR    | /, -, WITH                                  | 구분자        |

**토큰 사전 테이블:**

```sql
CREATE TABLE token_dictionary (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token VARCHAR(100) NOT NULL,
  category VARCHAR(30) NOT NULL,
  canonical_form VARCHAR(100),    -- 정규화된 형태
  synonyms TEXT[],                 -- 동의어 목록
  priority INTEGER DEFAULT 0,     -- 매칭 우선순위
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

#### 10.2.2 정규화 프로세스

```
입력: "1.6mm DBLSD MK SIG MD / NEW NAPPA PU BACKING"
    ↓
Step 1: 토큰 분해
    → ["1.6mm", "DBLSD", "MK", "SIG", "MD", "/", "NEW", "NAPPA", "PU", "BACKING"]
    ↓
Step 2: 토큰 분류
    → THICKNESS:1.6mm, SIDED:DBLSD, BRAND:MK, TYPE:SIG, QUALITY:MD, BACKING:NEW NAPPA PU
    ↓
Step 3: 핵심 토큰 추출
    → {brand:MK, type:SIG, quality:MD, thickness:1.6, sided:DOUBLE, backing:NAPPA_PU}
    ↓
Step 4: 기존 Product 매칭
    → Product DB에서 동일 핵심 토큰 조합 검색
    ↓
Step 5a: 매칭 성공 (confidence ≥ 0.85)
    → ProductAlias 자동 생성 (verified=false)
    → 담당자에게 확인 요청 알림
    ↓
Step 5b: 매칭 실패 또는 낮은 신뢰도
    → AI 유사도 매칭 (LLM 또는 임베딩 기반)
    → 후보 목록 제시 → 담당자 선택
    → 신규 제품이면 Product 생성 + Alias 등록
```

#### 10.2.3 AI 유사도 매칭

- 텍스트 임베딩: OpenAI text-embedding-3-small 또는 동급
- 벡터 저장: Supabase pgvector 확장
- 유사도 계산: 코사인 유사도
- 임계값: 0.85 이상 → 자동 매칭 제안, 0.70~0.85 → 후보 목록, 0.70 미만 → 수동 처리

#### 10.2.4 사람 확인 워크플로우 (Human-in-the-Loop)

**확인 대기 큐 화면:**

- 미확인 Alias 목록 (최신순)
- 각 항목: 원본 Description, 매칭된 Product, 신뢰도, 출처(업체/PO)
- 액션: 승인 / 거부 / 다른 제품 선택 / 신규 제품 생성
- 일괄 승인 기능 (동일 패턴 다건)

**학습 피드백:**

- 사람이 확인한 매칭 결과를 토큰 사전에 반영
- 거부된 매칭 패턴 기록 → 향후 동일 오류 방지
- 매칭 정확도 통계 대시보드 (일별/주별 추이)

---

### 10.3 PO 관리

20~30개 봉제업체에서 다양한 양식(PDF, Excel, 이메일 본문, 이미지)으로 PO를 수신하고, 이를 파싱하여 시스템에 등록하는 모듈.

#### 10.3.1 PO 수신

**수신 경로:**

- Gmail API 자동 수집: PO 관련 이메일 자동 감지 → 첨부파일 추출
- 수동 업로드: 드래그&드롭 또는 파일 선택

**PO 양식 유형 (30+ 업체):**

| 양식 타입        | 업체 예시                                                        | 파싱 방식                               |
| ---------------- | ---------------------------------------------------------------- | --------------------------------------- |
| Excel (XLS/XLSX) | JS CORPORATION (JSB/JSJ), BELT MASTER, LIDUO, POWER LOONG, MKF26 | SheetJS 파싱 + 템플릿 매핑              |
| PDF (구조화)     | VNPP, BWA, CWA, DDPOGD, EH, EK, ES, TSC, PO#408666               | PDF 텍스트 추출 + 템플릿 매핑           |
| PDF (비구조화)   | MK-ACC, Official order, SOLTO CP                                 | LLM 기반 동적 파싱                      |
| 이미지 (JPG)     | JT, JY                                                           | OCR → LLM 파싱                          |
| 중국어 PO        | SOLTO-MK, KH                                                     | OCR + 중국어 LLM 파싱                   |
| Coach 시스템     | RMPO-Confirm PO                                                  | Coach RMS 다운로드 → 구조화 파싱 (53열) |

#### 10.3.2 PO 파싱 엔진

**2단계 파싱 전략:**

1단계 — 템플릿 기반 파싱 (정확도 높음, 설정 필요):

```
업체별 PO 템플릿 등록
    ├── 파일 형식 (PDF/XLS/XLSX)
    ├── 데이터 시작 위치 (행/열 또는 좌표)
    ├── 필드 매핑 (어떤 셀이 PO번호, 아이템, 수량 등인지)
    └── 특수 규칙 (합계행 제외, 헤더 스킵 등)
```

2단계 — LLM 기반 동적 파싱 (유연, 신규 업체 대응):

```
PO 파일 → 텍스트/이미지 추출
    ↓
LLM 프롬프트: "이 PO에서 다음 정보를 추출하세요:
  - PO 번호, 업체명, 아이템명, 칼라, 수량, 단위, 단가, 납기, 배송지"
    ↓
구조화된 JSON 응답
    ↓
Description 정규화 엔진 (10.2) 연동
    ↓
파싱 결과 미리보기 → 담당자 확인/수정 → 저장
```

#### 10.3.3 PO 파싱 결과 확인 화면

- 원본 PO 파일 뷰어 (PDF/이미지 미리보기)
- 파싱 결과 테이블 (편집 가능)
- 원본 ↔ 파싱 결과 나란히 비교
- Description 매칭 상태 표시 (자동매칭/확인필요/미매칭)
- 일괄 승인 / 개별 수정 / 전체 거부(재파싱)
- 승인 시 → OrderLine 자동 생성 + 위클리 반영

#### 10.3.4 PO 테이블 구조

```sql
-- PurchaseOrder (PO 헤더)
CREATE TABLE purchase_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  po_number VARCHAR(100) NOT NULL,
  supplier_id UUID REFERENCES suppliers(id),
  season_id UUID REFERENCES seasons(id),
  brand VARCHAR(10) NOT NULL,           -- MK, COACH, KS
  channel VARCHAR(20),                   -- OUTLET, MAINLINE, CUTUP (MK)
  order_type VARCHAR(10),                -- HB(핸드백), FW(풋웨어)
  po_date DATE,
  total_amount DECIMAL(15,2),
  currency VARCHAR(3) DEFAULT 'USD',
  payment_terms VARCHAR(100),
  source_file_path TEXT,                 -- Storage 경로
  source_format VARCHAR(10),             -- PDF, XLS, XLSX, EMAIL, IMG
  parse_method VARCHAR(20),              -- TEMPLATE, LLM, MANUAL
  parse_confidence DECIMAL(3,2),         -- 파싱 신뢰도
  parsed_at TIMESTAMPTZ,
  confirmed_by UUID REFERENCES auth.users(id),
  confirmed_at TIMESTAMPTZ,
  status VARCHAR(20) DEFAULT 'RECEIVED', -- RECEIVED, PARSING, CONFIRMED, PROCESSING, COMPLETED, CANCELLED
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id),
  deleted_at TIMESTAMPTZ
);
```

#### 10.3.5 Coach RMS 연동

Coach 오더팀은 Coach RMS 시스템에서 RMPO-Confirm PO를 다운로드하여 사용.

- 다운로드 파일: 53열 상세 데이터 (Details 시트)
- T코드(CM#) 기반 자동 제품 매칭 (Description 정규화 불필요)
- P코드 기반 자동 칼라 매칭
- SAP Vendor# 기반 업체 매칭
- 플랜 단계 정보 포함 (FG Production Month, Order Priority)
- 파싱 정확도: 거의 100% (구조화된 데이터)

---

### 10.4 위클리 마스터 (중앙 허브)

현재 엑셀 위클리 파일의 역할을 ERP DB가 대체. 이름은 "위클리"이지만 실제로는 매일 업데이트되는 모든 업무의 중심 데이터.

#### 10.4.1 위클리 = OrderLine 테이블

위클리의 각 행은 `order_lines` 테이블의 레코드에 대응.

```sql
CREATE TABLE order_lines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  po_id UUID REFERENCES purchase_orders(id),
  product_id UUID REFERENCES products(id),
  color_id UUID REFERENCES colors(id),
  factory_id UUID REFERENCES factories(id),
  season_id UUID REFERENCES seasons(id),
  brand VARCHAR(10) NOT NULL,
  channel VARCHAR(20),                    -- OUTLET, MAINLINE, CUTUP (MK)
  order_type VARCHAR(10),                 -- HB, FW

  -- 수량
  quantity DECIMAL(12,2) NOT NULL,        -- 주문 수량
  shipped_quantity DECIMAL(12,2) DEFAULT 0,
  open_quantity DECIMAL(12,2) GENERATED ALWAYS AS (quantity - shipped_quantity) STORED,
  unit VARCHAR(5) DEFAULT 'M',            -- M, YD, KG

  -- 가격
  selling_price DECIMAL(10,4),            -- 판매 단가
  selling_total DECIMAL(15,2) GENERATED ALWAYS AS (quantity * selling_price) STORED,
  buying_price DECIMAL(10,4),             -- 매입 단가
  buying_total DECIMAL(15,2) GENERATED ALWAYS AS (quantity * buying_price) STORED,

  -- Coach 전용 가격 구조
  base_price DECIMAL(10,4),               -- Coach Base Price
  tooling_cost DECIMAL(10,4),             -- Coach Tooling Cost
  surcharge DECIMAL(10,4),                -- Coach Surcharge

  -- 납기
  supplier_requested_etd DATE,            -- 업체 요청 납기
  factory_confirmed_etd DATE,             -- 공장 확인 납기
  actual_ship_date DATE,                  -- 실제 출고일

  -- 배송
  destination VARCHAR(200),               -- 배송지
  ship_method VARCHAR(10),                -- AIR, SEA, TRUCK

  -- 상태
  invoice_number VARCHAR(100),            -- 인보이스 번호
  pi_sent BOOLEAN DEFAULT false,
  bs_processed BOOLEAN DEFAULT false,
  dev_status VARCHAR(30),                 -- 개발 상태
  physical_test VARCHAR(10),              -- PASS, FAIL, PENDING
  chemical_test VARCHAR(10),              -- PASS, FAIL, PENDING

  -- Coach 전용
  plan_month VARCHAR(20),                 -- 플랜 월
  plan_stage VARCHAR(20),                 -- PRELIM, LLT, FIRM, PBM
  intro_blanket_details TEXT,             -- 인트로/블랭킷 정보
  item_code VARCHAR(50),                  -- 업체별 아이템 코드
  order_priority INTEGER,                 -- 오더 우선순위

  -- 기타
  payment_terms VARCHAR(100),
  division VARCHAR(50),
  comments TEXT,

  -- 색상 코딩 (기존 엑셀 체계 유지)
  row_color VARCHAR(20) DEFAULT 'WHITE',  -- WHITE=미출고, ORANGE=출고완료, GRAY=캔슬

  status VARCHAR(20) DEFAULT 'PENDING',   -- PENDING, PRODUCING, SHIPPED, COMPLETED, CANCELLED
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id),
  deleted_at TIMESTAMPTZ
);
```

#### 10.4.2 MK 위클리 뷰 (32열)

MK 오더팀이 보는 위클리 화면. 기존 엑셀 32열 구조를 최대한 유지.

**컬럼 구성:**

| #   | 컬럼                | DB 필드                      | 편집 |
| --- | ------------------- | ---------------------------- | ---- |
| 1   | TYPE                | order_type                   | ✅   |
| 2   | FACTORY NAME        | supplier.short_name (via po) | ✅   |
| 3   | PO#                 | po.po_number                 | 읽기 |
| 4   | MK ARTICLE NAME     | product.canonical_name       | 읽기 |
| 5   | MATERIAL COLOR      | color.canonical_name         | 읽기 |
| 6   | Q'ty                | quantity                     | ✅   |
| 7   | Actual ship Q'ty    | shipped_quantity             | ✅   |
| 8   | Open Q'ty           | open_quantity                | 자동 |
| 9   | UNIT                | unit                         | ✅   |
| 10  | PO ISSUED DATE      | po.po_date                   | 읽기 |
| 11  | 업체 납기           | supplier_requested_etd       | ✅   |
| 12  | 공장 납기           | factory_confirmed_etd        | ✅   |
| 13  | SUPPLIER ACTUAL ETD | actual_ship_date             | ✅   |
| 14  | INVOICE#            | invoice_number               | ✅   |
| 15  | PI 발송여부         | pi_sent                      | ✅   |
| 16  | PAYMENT TERMS       | payment_terms                | ✅   |
| 17  | Selling Unit Price  | selling_price                | ✅   |
| 18  | Selling Total       | selling_total                | 자동 |
| 19  | Buying Unit Price   | buying_price                 | ✅   |
| 20  | Buying Total        | buying_total                 | 자동 |
| 21  | DESTINATION         | destination                  | ✅   |
| 22  | SHIP METHOD         | ship_method                  | ✅   |
| 23  | COMMENTS            | comments                     | ✅   |
| 24  | DIVISION            | division                     | ✅   |
| 25  | ETD                 | factory_confirmed_etd        | ✅   |
| 26  | B&S 여부            | bs_processed                 | ✅   |
| 27  | DEV STATUS          | dev_status                   | ✅   |
| 28  | PHYSICAL TEST       | physical_test                | ✅   |
| 29  | TEST DATE           | test_completed_date          | ✅   |

**시즌별 탭:** T26 W(Outlet/Cutup), T26 M(Mainline), F26 W, F26 M, VIETNAM 등
**행 색상:** 흰색(미출고), 주황(출고완료), 회색(캔슬) — 기존 엑셀 체계 유지

#### 10.4.3 Coach 위클리 뷰 (34열)

Coach 오더팀이 보는 위클리 화면. T코드/P코드 체계 반영.

**MK 위클리와의 차이점:**

| 차이 항목   | Coach 위클리                             | MK 위클리            |
| ----------- | ---------------------------------------- | -------------------- |
| 제품 식별   | CM# (T코드) 컬럼 추가                    | Description만        |
| 가격 구조   | Base + Tooling + Surcharge + Final (4열) | Buying/Selling (2열) |
| 플랜 관리   | Plan month, Month plan details 컬럼      | 없음                 |
| 블랭킷      | Intro & Blanket Details 컬럼             | 없음                 |
| 아이템 코드 | Item Code (업체별) 컬럼                  | 없음                 |
| 우선순위    | Order Priority 컬럼                      | 없음                 |
| 리드타임    | LT 컬럼                                  | 없음                 |
| 데이터 규모 | ~29,000행 (2020년~ 누적)                 | ~1,300행/시즌        |

**시트 구성:** SAMPLE, 벌크(2020년~), 카톡 로그, 업체별 매핑

#### 10.4.4 위클리 핵심 기능

- 인라인 편집: 셀 클릭 → 직접 수정 (엑셀과 동일한 UX)
- 자동 계산: Open Q'ty = Q'ty - Actual ship Q'ty, Selling/Buying Total = Q'ty × Unit Price
- 조건부 서식: 행 색상 자동 변경 (출고 상태 기반)
- 다중 필터: 업체, 시즌, 상태, 납기 범위 등 복합 필터
- 정렬: 다중 컬럼 정렬
- 고정 열: 좌측 핵심 컬럼 (업체명, PO#, 아이템, 칼라) 스크롤 시 고정
- 가상 스크롤: 대용량 데이터 (최대 29,000행) 성능 처리
- 변경 이력: 셀 변경 시 이전 값 기록 (감사 로그)
- 실시간 동기화: 다른 사용자의 변경 사항 실시간 반영
- 엑셀 내보내기: 현재 뷰 기준 XLSX 다운로드 (기존 엑셀 양식 유지)
- 엑셀 가져오기: 기존 위클리 엑셀 일괄 업로드 (마이그레이션)

#### 10.4.5 베트남 시트 특수 처리

MK 위클리의 VIETNAM 시트는 추가 컬럼이 있음:

- SEASON 컬럼 (SPR26, FA26 등)
- SIMONE PDT MONTH (시몬느 전용)
- CHEMICAL TEST 관련 컬럼
- MATERIAL PRICE 단일 컬럼 (Buying/Selling 미분리)

→ 베트남 공장 역할(`factory_vn`)은 이 뷰만 접근 가능

---

### 10.5 PI 관리

Proforma Invoice(견적 송장)를 자동 생성하고 업체에 이메일 발송하는 모듈.

#### 10.5.1 PI 생성 프로세스

```
위클리(OrderLine) 데이터 기준
    ↓
PI 대상 필터링 (pi_sent = false, status = PENDING/PRODUCING)
    ↓
업체별 그룹핑
    ↓
PI 문서 자동 생성 (PDF/Excel)
    ├── 솔토 회사 정보 헤더
    ├── 수신 업체 정보 (Supplier 마스터)
    ├── 오더 라인 목록 (아이템, 칼라, 수량, 단가, 총액)
    ├── 결제 조건
    └── 합계
    ↓
미리보기 → 담당자 확인
    ↓
이메일 자동 발송 (Gmail API)
    ↓
pi_sent = true 자동 업데이트
```

#### 10.5.2 PI 화면

- PI 대상 목록: pi_sent=false인 OrderLine 업체별 그룹핑
- PI 생성 버튼: 선택한 업체/오더에 대해 PI 생성
- PI 미리보기: PDF 뷰어
- PI 이력: 발송된 PI 목록 (날짜, 업체, 금액, 상태)
- PI 재발송: 기존 PI 수정 후 재발송

#### 10.5.3 PI 이메일 발송

- 발신: 솔토 공식 이메일 (Gmail API)
- 수신: Supplier.contact_email
- 제목: "[SOLTO] PI - {supplier_name} / {season_code} / {date}"
- 본문: 정형화된 템플릿 (다국어: 영어 기본)
- 첨부: PI PDF 파일
- 발송 로그: 발송 시간, 수신자, 상태 기록

---

### 10.6 공장 오더 배분

위클리 데이터를 기반으로 각 공장에 오더를 배분하는 모듈.

#### 10.6.1 배분 규칙

| 규칙      | 조건                      | 배분 공장        |
| --------- | ------------------------- | ---------------- |
| 제품 타입 | 시그니처 제품             | 유성 / C1 (한국) |
| 제품 타입 | 프린트 제품 (전사지 필요) | 베트남           |
| 수량      | 대량 오더 (MOQ 이상)      | 베트남           |
| 긴급도    | 긴급 오더 (납기 2주 이내) | 가용 공장        |
| 특수 가공 | 3자 가공 필요             | CNS              |
| 전사지    | 전사지 제작               | 청주             |

#### 10.6.2 배분 화면

- 미배분 오더 목록 (factory_id = NULL)
- 자동 배분 제안: 규칙 기반 추천 (담당자 확인 후 확정)
- 수동 배분: 드래그&드롭 또는 드롭다운 선택
- 공장별 현재 부하 표시 (월간 용량 대비 할당량)
- 배분 확정 → 공장별 오더리스트 자동 생성

#### 10.6.3 공장별 오더리스트

배분 확정 후 각 공장에 발송하는 오더리스트.

- 유성 오더리스트: 기존 엑셀 양식 유지 (12열)
- C1(씨원) 오더리스트: 기존 xlsm 양식 유지
- 베트남: 위클리 VIETNAM 시트 형태
- 발송: 이메일 (유성/C1) 또는 카카오톡 (한국 공장)

---

### 10.7 출고/선적 관리

공장에서 출고된 제품의 선적 관리, 인보이스/패킹리스트 생성 모듈.

#### 10.7.1 출고 등록

```
공장 출고 통보 수신 (이메일/카카오톡)
    ↓
출고 등록 화면
    ├── 출고 공장 선택
    ├── 위클리에서 해당 오더 라인 선택 (다건 선택 가능)
    ├── 실제 출고 수량 입력
    ├── 롤 수 입력
    ├── 배송 방법 (AIR/SEA/TRUCK)
    └── 배송지 확인
    ↓
출고 확정 → Shipment + ShipmentLine 생성
    ↓
OrderLine.shipped_quantity 자동 업데이트
OrderLine.row_color → ORANGE (출고완료)
```

#### 10.7.2 Commercial Invoice (CI) 자동 생성

출고 확정 시 자동 생성.

**CI 포함 정보:**

- 솔토 회사 정보
- 수신 업체 정보
- 인보이스 번호 (자동 채번: ST-{YY}-K{XXXX})
- 출고 라인 목록 (아이템, 칼라, 수량, 단가, 총액)
- 배송 정보 (출발지, 도착지, 배송 방법)
- 결제 조건
- HS Code (해외 출고 시)

**생성 형식:** PDF + Excel (기존 양식 유지)

#### 10.7.3 Packing List (PL) 자동 생성

CI와 동시 생성.

**PL 포함 정보:**

- 인보이스 번호 연결
- 롤별 상세 (롤 번호, 수량, 무게)
- 총 롤 수, 총 수량, 총 무게
- 포장 정보

#### 10.7.4 거래명세표 (국내 출고)

국내 출고 건에 대한 거래명세표 자동 생성.

- 한국 양식 준수
- 세금계산서 연동 고려

#### 10.7.5 4-Point Inspection Report (시몬느 전용)

시몬느 출고 건에 대한 검사 보고서.

- PO별 시트 자동 생성
- ROLL별 검사 데이터 입력 폼
- ITEM, COL, ROLL 정보 자동 채움 (위클리 연동)
- 템플릿 기반 자동 생성

#### 10.7.6 출고 현황 대시보드

- 출고 예정 리스트 (납기 기준)
- 출고 완료 리스트 (기간별)
- 공장별 출고 현황
- 업체별 출고 현황
- 미출고 잔량 (Open Q'ty) 현황

---

### 10.8 B&S (Buying & Selling) 장부

매출(Selling)과 매입(Buying)을 기록하는 장부 모듈. 출고 데이터 기반 자동 생성.

#### 10.8.1 B&S 유형

| 유형                | 구분           | 통화    | 관리 주체          |
| ------------------- | -------------- | ------- | ------------------ |
| 한국 B&S            | 국내 거래      | KRW     | 출고팀 → 경리팀    |
| 베트남 B&S Official | 해외 거래 공식 | USD     | 출고팀 → 경리팀    |
| 베트남 B&S Internal | 해외 거래 내부 | USD     | 출고팀 (제한 접근) |
| 샘플 B&S            | 샘플 거래      | KRW/USD | 출고팀             |

#### 10.8.2 B&S 자동 생성 프로세스

```
Shipment 생성 (출고 확정)
    ↓
B&S 레코드 자동 생성
    ├── 한국 출고 → 한국 B&S
    ├── 베트남 출고 → 베트남 B&S (Official + Internal 동시)
    └── 샘플 출고 → 샘플 B&S
    ↓
자동 계산
    ├── Buying Amount = Σ(quantity × buying_price)
    ├── Selling Amount = Σ(quantity × selling_price)
    ├── Margin = Selling - Buying
    └── 환율 적용 (베트남 B&S)
    ↓
결재 워크플로우
    ├── 담당 → 차장 → 사장
    └── 결재 완료 시 확정
```

#### 10.8.3 B&S 테이블 구조

```sql
CREATE TABLE buying_selling (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id UUID REFERENCES shipments(id),
  record_type VARCHAR(10) NOT NULL,       -- OFFICIAL, INTERNAL
  region VARCHAR(10) NOT NULL,            -- KOREA, VIETNAM
  category VARCHAR(10) NOT NULL,          -- SAMPLE, BULK

  buying_amount DECIMAL(15,2),
  selling_amount DECIMAL(15,2),
  margin DECIMAL(15,2) GENERATED ALWAYS AS (selling_amount - buying_amount) STORED,

  currency VARCHAR(3) DEFAULT 'USD',
  exchange_rate DECIMAL(10,4),            -- USD/KRW 환율

  -- 결재
  approval_status VARCHAR(20) DEFAULT 'DRAFT', -- DRAFT, PENDING, APPROVED, REJECTED
  approved_by UUID REFERENCES auth.users(id),
  approved_at TIMESTAMPTZ,

  processed_date DATE,
  notes TEXT,

  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  deleted_at TIMESTAMPTZ
);
```

#### 10.8.4 B&S 화면

- B&S 목록: 기간별, 유형별, 업체별 필터
- B&S 상세: 출고 라인별 Buying/Selling 내역
- B&S 리포트: 월별/분기별 매출/매입/마진 집계
- 결재 대기: 미결재 B&S 목록 (차장/사장 결재)
- Official vs Internal 탭 분리 (권한별 접근 제어)

#### 10.8.5 결재 워크플로우

```
B&S 생성 (DRAFT)
    ↓
담당자 제출 (PENDING)
    ↓
차장 승인 → 사장 승인 (APPROVED)
    또는
차장/사장 반려 (REJECTED) → 수정 후 재제출
```

- 결재 알림: 인앱 + 이메일
- 결재 이력: 누가 언제 승인/반려했는지 기록
- 대리 결재: 부재 시 지정 대리인 결재 가능

---

### 10.9 개발 관리

MK/Coach 브랜드의 신규 제품 개발, 샘플 관리, 칼라 컨펌, 테스트 결과를 통합 관리하는 모듈.

#### 10.9.1 개발차트 (Development Chart)

시즌별 모든 개발 제품의 마스터 화면.

**개발차트 필드:**

| 필드          | 설명                           | MK          | Coach      |
| ------------- | ------------------------------ | ----------- | ---------- |
| 시즌          | SPR27, FA26 등                 | ✅          | ✅         |
| 아이템명      | Description / T코드            | Description | T코드(CM#) |
| 칼라          | 칼라명 / P코드                 | 칼라명      | P코드      |
| 도안 코드     | GMMK 등                        | ✅          | ✅         |
| 개발 상태     | 개발중/샘플/컨펌대기/컨펌/양산 | ✅          | ✅         |
| 칼라 코멘트   | APPROVE/REJECT/REVISE          | ✅          | ✅         |
| 코멘트 상세   | 코멘트 내용                    | ✅          | ✅         |
| Physical Test | PASS/FAIL/PENDING              | ✅          | ✅         |
| Chemical Test | PASS/FAIL/PENDING              | ✅          | ✅         |
| 테스트 완료일 | 날짜                           | ✅          | ✅         |
| FDS 데이터    | 제품 스펙 (JSONB)              | ✅          | ✅         |
| 담당자        | 개발 담당                      | ✅          | ✅         |

#### 10.9.2 칼라 코멘트 자동 파싱

MK NY에서 이메일로 수신하는 칼라 코멘트를 자동 파싱.

```
Gmail API로 코멘트 이메일 감지
    ↓
이메일 본문/첨부 파싱
    ├── 아이템명 추출
    ├── 칼라명 추출
    └── 코멘트 상태 분류 (APPROVE/REJECT/REVISE)
    ↓
개발차트 자동 업데이트 제안
    ↓
담당자 확인 → 확정
```

**코멘트 상태:**

- APPROVE: 칼라 승인 → 양산 가능
- REJECT: 칼라 반려 → 재개발 필요 (사유 기록)
- REVISE: 수정 요청 → 수정 후 재제출

#### 10.9.3 FDS (Fabric Data Sheet) 관리

제품별 상세 스펙 시트.

**FDS 포함 정보 (JSONB):**

```json
{
    "physical": {
        "thickness_mm": 1.6,
        "width_cm": 132,
        "weight_gsm": 450,
        "tensile_strength": "...",
        "tear_strength": "...",
        "abrasion_resistance": "..."
    },
    "chemical": {
        "formaldehyde": "...",
        "azo_dyes": "...",
        "phthalates": "..."
    },
    "pricing": {
        "factory_price": 5.5,
        "selling_price": 7.2,
        "currency": "USD"
    },
    "supplier_info": {
        "main_supplier": "유성",
        "alternative": "C1"
    }
}
```

#### 10.9.4 통합 조회 시스템

하나의 화면에서 제품의 전체 이력을 조회.

- 제품명/T코드 검색 → 전체 이력 표시
- 개발 이력 타임라인 (시즌별)
- 칼라 코멘트 이력
- 테스트 결과 이력
- FDS 스펙
- 관련 오더 이력 (OrderLine 연결)
- 관련 출고 이력 (Shipment 연결)
- 시즌별/상태별 필터링

---

### 10.10 전사지 관리

전사지(Transfer Paper)는 원단 위에 패턴을 입히는 필름. 별도의 발주/재고/출고 관리가 필요.

#### 10.10.1 전사지 데이터 구조

```sql
CREATE TABLE transfer_papers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  roll_number VARCHAR(20) NOT NULL UNIQUE,  -- ST-XXXX 형식
  product_id UUID REFERENCES products(id),
  color_id UUID REFERENCES colors(id),
  plate_count INTEGER,                       -- 도수 (분판 수)

  -- 이중 재고
  fg_stock DECIMAL(12,2) DEFAULT 0,          -- 완제품(FG) 재고
  film_stock DECIMAL(12,2) DEFAULT 0,        -- 필름 재고

  factory_id UUID REFERENCES factories(id),  -- 제작 공장 (청주)
  order_date DATE,                            -- 발주일
  completion_date DATE,                       -- 완성일

  -- Coach P코드 연결
  p_code VARCHAR(20),

  status VARCHAR(20) DEFAULT 'ORDERED',      -- ORDERED, PRODUCING, COMPLETED, SHIPPED, DEPLETED
  notes TEXT,

  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  deleted_at TIMESTAMPTZ
);
```

#### 10.10.2 전사지 관리 화면

**재고 현황:**

- 롤 번호(ST-XXXX) 기반 목록
- FG STOCK / FILM STOCK 이중 재고 표시
- 코어 칼라 별도 섹션 (상시 재고 유지 대상)
- 재고 부족 알림 (임계값 이하 시 빨간색 표시)

**발주 관리:**

- 전사지 발주 등록 (청주 공장)
- 아이템 + 칼라 + P코드 조합 지정
- 수량, 도수(분판 수) 입력
- 발주 상태 추적 (발주 → 제작중 → 완료)

**출고 관리:**

- 전사지 출고 등록 (베트남/한국 공장으로)
- 출고 시 재고 자동 차감
- 해외 출고: 인보이스 + PL + Contract 자동 생성
- 국내 출고: 거래명세표 자동 생성

#### 10.10.3 전사지 그룹핑

같은 전사지를 여러 아이템이 공유하지만 칼라명이 미묘하게 다른 문제 해결.

- 그룹핑 기준: 아이템명 + 칼라명 + P코드 조합
- 아이템 퀄리티(두께, 소프트 등)에 따른 이름 변형 매핑
- Coach P코드 기준 자동 그룹핑 (가능한 경우)
- 수동 그룹핑 UI (드래그&드롭)

#### 10.10.4 PSD 분판 정보 자동 추출

코치 개발팀의 전사지 도안 PSD 파일에서 분판 정보 자동 추출.

- PSD 파일 업로드 → 메타데이터 파싱 (psd-tools 라이브러리)
- 분판 수(도수) 자동 추출
- 칼라 정보 추출
- 레이어 구조 분석
- 추출 결과 → 전사지 발주 시트 자동 연동

---

### 10.11 라벨 생성

샘플/벌크 발송 시 부착하는 라벨 스티커를 자동 생성하는 모듈.

#### 10.11.1 라벨 유형

| 유형            | 브랜드 | 용도      | 데이터 소스            |
| --------------- | ------ | --------- | ---------------------- |
| MK 샘플 라벨    | MK     | 샘플 발송 | 개발차트 + 업체 마스터 |
| MK 벌크 라벨    | MK     | 벌크 발송 | 위클리 + 업체 마스터   |
| Coach 샘플 라벨 | Coach  | 샘플 발송 | 개발차트 + T코드/P코드 |
| Coach 벌크 라벨 | Coach  | 벌크 발송 | 위클리 + T코드/P코드   |

#### 10.11.2 라벨 포함 정보

```
┌─────────────────────────────┐
│ TO: {업체명}                 │
│ ATTN: {담당자명}             │
│ FROM: SOLTO Industries       │
│                              │
│ PO#: {PO번호}                │
│ ITEM: {아이템명}             │
│ COLOR: {칼라명}              │
│ QTY: {수량} {단위}           │
│ DATE: {발송일}               │
└─────────────────────────────┘
```

#### 10.11.3 라벨 생성 프로세스

```
위클리/개발차트에서 발송 대상 선택 (다건)
    ↓
라벨 템플릿 선택 (MK/Coach, 샘플/벌크)
    ↓
업체 마스터에서 수신처 정보 자동 채움
    ↓
라벨 미리보기
    ↓
일괄 인쇄 (PDF 생성 → 라벨 프린터)
```

- 일괄 생성: 여러 오더 라인 선택 → 한 번에 라벨 생성
- 라벨 크기: 표준 라벨 스티커 규격 (설정 가능)
- 라벨 이력: 생성된 라벨 목록 조회

---

### 10.12 데일리 리포트

매일 CEO와 베트남 팀에 발송하는 수주 현황 리포트를 자동 생성하는 모듈.

#### 10.12.1 리포트 내용

**MK 데일리 리포트:**

- 당일 신규 수주 내역 (PO 접수 건)
- 당일 수량 변동 (증가/감소/취소)
- 시즌별 수주 현황 요약
- 미출고 잔량 현황

**Coach 데일리 리포트:**

- FY 시즌별 수량 변동
- Coach/MK/KS 통합 보고
- 변동 없을 시 "변동 없습니다" 표기
- 플랜 단계별 현황 (Prelim/LLT/Firm)

#### 10.12.2 자동 생성 프로세스

```
매일 설정 시간 (기본 18:00 KST)
    ↓
스케줄러 트리거 (Supabase Edge Function / Vercel Cron)
    ↓
당일 변동 데이터 집계
    ├── 신규 OrderLine (created_at = today)
    ├── 수정된 OrderLine (updated_at = today, 수량/납기 변경)
    ├── 출고 완료 건 (actual_ship_date = today)
    └── 취소 건 (status → CANCELLED today)
    ↓
리포트 생성 (HTML 이메일 + Excel 첨부)
    ↓
이메일 자동 발송 (Gmail API)
    ├── 수신: CEO, 베트남 팀
    └── 참조: 해당 오더팀
```

#### 10.12.3 리포트 화면

- 리포트 이력: 발송된 리포트 목록 (날짜별)
- 리포트 미리보기: 발송 전 확인
- 수동 발송: 자동 발송 외 수동 트리거
- 리포트 설정: 발송 시간, 수신자, 포함 항목 설정

---

### 10.13 Projection 비교

바이어(MK NY/Coach)의 가오더(Projection)와 실제 PO를 비교하는 모듈.

#### 10.13.1 MK Projection

- MK는 Projection 보장이 없음 (타이트하게 운영)
- 바이어 가오더 vs 실제 PO 수량 비교
- 업체별/아이템별 비교 테이블
- 차이 분석: 초과/미달/미수주 표시

#### 10.13.2 Coach Projection

Coach는 Blanket 보장 체계가 있어 더 구조화된 비교 가능.

**비교 유형:**

| 비교              | 설명                                                |
| ----------------- | --------------------------------------------------- |
| Blanket vs Actual | 블랭킷 보장 수량 vs 실제 PO 수량                    |
| VMI vs MTO        | VMI(Vendor Managed) vs MTO(Make to Order) 구분 비교 |
| 플랜 단계별       | Prelim → LLT → Firm 단계별 수량 변동 추적           |
| 월별              | 플랜 월별 수량 비교                                 |

#### 10.13.3 Projection 화면

- 비교 테이블: 아이템+칼라 행, 업체별 열 (기존 엑셀 업체별 파일 구조 유지)
- 색상 코딩: 초과(파란), 미달(빨간), 일치(녹색)
- 차이 요약: 총 Projection vs 총 실제 PO
- 시즌/채널별 필터
- 엑셀 내보내기

---

### 10.14 물품대 (미수금/미지급금)

업체별 미수금(Receivable)과 미지급금(Payable)을 관리하는 모듈.

#### 10.14.1 물품대 구조

```sql
CREATE TABLE accounts_payable (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier_id UUID REFERENCES suppliers(id),
  transaction_type VARCHAR(10) NOT NULL,   -- RECEIVABLE(미수금), PAYABLE(미지급금)

  -- 연결
  shipment_id UUID REFERENCES shipments(id),
  bs_id UUID REFERENCES buying_selling(id),

  amount DECIMAL(15,2) NOT NULL,
  currency VARCHAR(3) DEFAULT 'USD',
  exchange_rate DECIMAL(10,4),
  amount_krw DECIMAL(15,2),               -- KRW 환산액

  due_date DATE,                           -- 만기일
  paid_date DATE,                          -- 결제일
  paid_amount DECIMAL(15,2),               -- 결제 금액

  status VARCHAR(10) DEFAULT 'OPEN',       -- OPEN, PARTIAL, PAID, OVERDUE
  notes TEXT,

  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  deleted_at TIMESTAMPTZ
);
```

#### 10.14.2 물품대 화면

- 업체별 잔액 현황: 미수금/미지급금 합계
- 거래 내역: 업체별 입출금 이력
- 연체 목록: 만기일 초과 건 (빨간색 강조)
- 연체 알림: 자동 이메일/인앱 알림
- 환율 관리: USD/KRW 환율 입력, 자동 환산
- 월말 마감: 업체별 잔액 확정
- 엑셀 내보내기: 물품대 장부 다운로드

#### 10.14.3 자동 연동

- B&S 확정 → 물품대 자동 생성 (매출 → 미수금, 매입 → 미지급금)
- 입금 확인 → 미수금 차감 (수동 입력 또는 향후 은행 연동)
- 출금 처리 → 미지급금 차감

---

### 10.15 이메일 연동

Gmail API를 통한 이메일 자동 수집, 분류, 발송 모듈.

#### 10.15.1 이메일 수신 자동 분류

```
Gmail API 폴링 (5분 간격) 또는 Push Notification
    ↓
이메일 메타데이터 분석 (발신자, 제목, 본문 키워드)
    ↓
자동 분류 (LLM 또는 규칙 기반)
    ├── PO (신규 오더): 첨부파일에 PO 양식 → PO 관리 모듈로
    ├── 칼라 코멘트: MK NY 발신 + Approve/Reject 키워드 → 개발 관리로
    ├── 납기 요청: 납기/delivery/ETD 키워드 → 오더팀 알림
    ├── 제품 콜아웃: callout/cancel 키워드 → 오더팀 긴급 알림
    ├── ALLOCATION: allocation 키워드 → 오더팀 알림
    └── 기타: 미분류 → 수동 처리 큐
    ↓
분류 결과 + 원본 이메일 저장
    ↓
담당자에게 알림
```

#### 10.15.2 이메일 분류 규칙

| 분류        | 발신자 패턴      | 제목/본문 키워드               | 첨부파일 | 액션              |
| ----------- | ---------------- | ------------------------------ | -------- | ----------------- |
| 신규 PO     | 봉제업체 도메인  | PO, order, purchase            | PDF/XLS  | PO 파싱 큐 등록   |
| 칼라 코멘트 | @michaelkors.com | approve, reject, revise, color | JPG/PDF  | 개발차트 업데이트 |
| 납기 요청   | 봉제업체         | delivery, ETD, 납기            | -        | 오더팀 알림       |
| 콜아웃      | 봉제업체         | callout, cancel, 취소          | -        | 긴급 알림         |
| Allocation  | @michaelkors.com | allocation                     | XLS      | 오더팀 알림       |

#### 10.15.3 이메일 발송

시스템에서 자동 발송하는 이메일:

- PI 발송 (10.5절)
- 데일리 리포트 (10.12절)
- 공장 오더리스트 (10.6절)
- 납기 알림/독촉
- 물품대 연체 알림

#### 10.15.4 이메일 화면

- 수신함: 분류된 이메일 목록 (카테고리별 탭)
- 미분류: 자동 분류 실패 건 수동 처리
- 발송 이력: 시스템 발송 이메일 목록
- 이메일 설정: 분류 규칙 관리, 발신 계정 설정

---

### 10.16 대시보드

전사 실시간 KPI와 주요 현황을 한눈에 보여주는 대시보드.

#### 10.16.1 CEO/경영진 대시보드

| 위젯        | 내용                   | 시각화       |
| ----------- | ---------------------- | ------------ |
| 수주 현황   | 시즌별 총 수주량/금액  | 바 차트      |
| 출고 현황   | 월별 출고량/금액       | 라인 차트    |
| 미출고 잔량 | 브랜드별 Open Q'ty     | 도넛 차트    |
| B&S 요약    | 월별 매출/매입/마진    | 스택 바 차트 |
| 물품대 현황 | 미수금/미지급금 총액   | 숫자 카드    |
| 납기 현황   | 납기 준수율, 지연 건수 | 게이지 차트  |
| 업체별 수주 | 상위 10개 업체 수주량  | 수평 바 차트 |

#### 10.16.2 팀별 대시보드

**오더팀:**

- 오늘 접수된 PO 건수/금액
- 미처리 PO (파싱 대기)
- PI 미발송 건수
- 납기 임박 오더 (D-7 이내)

**출고팀:**

- 오늘 출고 건수/금액
- 출고 예정 (이번 주)
- B&S 미처리 건수
- 전사지 재고 부족 알림

**개발팀:**

- 칼라 코멘트 미처리 건수
- 개발 상태별 현황 (개발중/컨펌대기/컨펌)
- 테스트 대기 건수

**경리팀:**

- 미수금 총액/연체 건수
- 미지급금 총액/만기 임박
- 이번 달 정산 현황

#### 10.16.3 대시보드 기능

- 기간 필터: 일/주/월/분기/시즌
- 브랜드 필터: MK/Coach/KS/전체
- 자동 새로고침: 5분 간격 (Realtime 연동)
- 위젯 커스터마이징: 사용자별 위젯 배치 저장
- 드릴다운: 차트 클릭 → 상세 데이터 페이지 이동

---

### 10.17 이상 데이터 감지

수량, 단가, 납기 등의 이상치를 자동 감지하고 알림하는 모듈.

#### 10.17.1 감지 규칙

| 감지 유형 | 조건                                 | 심각도 | 알림 대상       |
| --------- | ------------------------------------ | ------ | --------------- |
| 수량 이상 | 동일 아이템 평균 대비 ±30% 초과      | 경고   | 오더팀          |
| 수량 이상 | 동일 아이템 평균 대비 ±50% 초과      | 위험   | 오더팀 + CEO    |
| 단가 이상 | 동일 아이템 이전 단가 대비 ±10% 초과 | 경고   | 오더팀          |
| 단가 이상 | Buying > Selling (역마진)            | 위험   | 오더팀 + CEO    |
| 납기 이상 | 납기 < PO 발행일 + 14일 (비현실적)   | 경고   | 오더팀          |
| 중복 PO   | 동일 PO번호 중복 입력                | 위험   | 오더팀          |
| 미매칭    | Description 매칭 실패                | 정보   | 오더팀          |
| 재고 부족 | 전사지 재고 < 임계값                 | 경고   | 개발팀 + 출고팀 |

#### 10.17.2 감지 프로세스

```
데이터 변경 이벤트 (INSERT/UPDATE on order_lines)
    ↓
PostgreSQL Trigger 또는 Application-level 검증
    ↓
이상 감지 규칙 평가
    ↓
이상 발견 시
    ├── anomaly_logs 테이블에 기록
    ├── 해당 담당자에게 알림 (인앱 + 이메일)
    └── 대시보드 이상 데이터 위젯 업데이트
    ↓
담당자 확인
    ├── 정상 처리 (오탐 마킹)
    └── 수정 처리 (데이터 수정)
```

#### 10.17.3 이상 데이터 화면

- 이상 데이터 목록: 미처리/처리완료 탭
- 상세: 이상 유형, 감지 값, 기준 값, 관련 데이터 링크
- 처리: 정상 확인 / 데이터 수정 / 무시
- 통계: 이상 감지 추이 (일별/주별)

---

### 10.18 도안 이미지 검색

신규 도안과 기존 도안의 유사도를 비교하는 AI 기반 검색 모듈.

#### 10.18.1 도안 DB 구축

```
과거 시즌 도안 파일 (PDF/AI) 수집
    ↓
이미지 추출 (PDF → 이미지 변환)
    ↓
벡터 임베딩 생성 (CLIP 또는 OpenAI Vision)
    ↓
Supabase pgvector에 저장
    ↓
메타데이터 연결 (시즌, 도안코드, 제품, 칼라)
```

#### 10.18.2 유사도 검색 프로세스

```
신규 도안 업로드 (PDF/이미지)
    ↓
벡터 임베딩 생성
    ↓
pgvector 코사인 유사도 검색
    ↓
유사 도안 목록 (유사도 순)
    ├── 도안 이미지 미리보기
    ├── 유사도 점수
    ├── 시즌/도안코드/제품 정보
    └── 기존 리핏 파일 존재 여부
    ↓
유사 도안 발견 → 기존 리핏 파일 활용
유사 도안 없음 → 신규 리핏 작업 의뢰
```

#### 10.18.3 도안 검색 화면

- 도안 업로드 영역 (드래그&드롭)
- 검색 결과: 그리드 뷰 (이미지 썸네일 + 유사도)
- 상세 비교: 신규 도안 ↔ 기존 도안 나란히 비교
- 필터: 시즌, 브랜드, 패턴 유형
- 도안 DB 관리: 도안 등록/삭제/메타데이터 편집

---

### 10.19 테스트 결과 OCR

SGS 등 테스트 기관의 결과 PDF에서 테이블 데이터를 자동 추출하는 모듈.

#### 10.19.1 테스트 결과 유형

| 테스트        | 기관           | 형식         | 추출 항목                             |
| ------------- | -------------- | ------------ | ------------------------------------- |
| Physical Test | SGS, 공장 자체 | PDF (테이블) | 인장강도, 인열강도, 마모, 두께 등     |
| Chemical Test | SGS            | PDF (테이블) | 포름알데히드, 아조염료, 프탈레이트 등 |

#### 10.19.2 OCR 프로세스

```
테스트 결과 PDF 업로드
    ↓
PDF 테이블 추출 (Google Vision API 또는 Camelot/Tabula)
    ↓
구조화된 데이터 변환
    ├── 테스트 항목명
    ├── 측정값
    ├── 기준값
    └── Pass/Fail 판정
    ↓
자동 Pass/Fail 판정
    ├── 측정값 vs 기준값 비교
    └── 전체 Pass/Fail 결정
    ↓
개발차트 자동 업데이트 제안
    ├── physical_test = PASS/FAIL
    ├── chemical_test = PASS/FAIL
    └── test_completed_date = today
    ↓
담당자 확인 → 확정
```

#### 10.19.3 테스트 결과 화면

- PDF 업로드 영역
- OCR 결과 미리보기 (원본 PDF ↔ 추출 데이터 비교)
- 수동 수정 기능 (OCR 오류 보정)
- 테스트 이력: 제품별/시즌별 테스트 결과 목록
- Pass/Fail 통계

---

### 10.20 캘린더/일정 관리

납기, 마감, 발송 일정을 캘린더로 관리하고 알림하는 모듈.

#### 10.20.1 캘린더 이벤트 유형

| 이벤트       | 소스                             | 자동 등록 | 알림          |
| ------------ | -------------------------------- | --------- | ------------- |
| PO 납기      | OrderLine.supplier_requested_etd | ✅        | D-7, D-3, D-1 |
| 공장 납기    | OrderLine.factory_confirmed_etd  | ✅        | D-7, D-3, D-1 |
| PI 발송 예정 | PI 생성 후 미발송                | ✅        | 당일          |
| 출고 예정    | Shipment 예정일                  | ✅        | D-3, D-1      |
| 물품대 만기  | AccountsPayable.due_date         | ✅        | D-7, D-1      |
| 시즌 마감    | Season.close_date                | ✅        | D-14, D-7     |
| 수동 일정    | 사용자 직접 등록                 | -         | 설정에 따라   |

#### 10.20.2 Google Calendar 연동

- Google Calendar API를 통한 양방향 동기화
- ERP 이벤트 → Google Calendar 자동 등록
- Google Calendar 이벤트 → ERP 캘린더 표시
- 팀별 캘린더 (MK 오더, Coach 오더, 출고 등)

#### 10.20.3 캘린더 화면

- 월간/주간/일간 뷰
- 이벤트 유형별 색상 코딩
- 팀별/브랜드별 필터
- 이벤트 클릭 → 관련 데이터 페이지 이동
- 드래그&드롭 일정 변경 (수동 일정만)

#### 10.20.4 알림 연동

- 캘린더 이벤트 기반 알림 자동 생성
- 알림 채널: 인앱, 이메일, 카카오톡, Slack (이벤트 유형별 설정)
- 카카오톡 알림: 한국 공장 납기/출고 관련 (비즈니스 API)
- Slack 알림: 내부 팀 일정 공유 (Webhook)

---

## 11. 데이터 모델

> 상세 엔티티 정의는 `analysis/process/08_데이터모델_분석.md` 참조.
> 이 섹션에서는 전체 ER 관계와 핵심 설계 결정을 요약한다.

### 11.1 핵심 엔티티 (15개)

| #   | 엔티티            | 테이블명            | 설명                    | 핵심 관계                              |
| --- | ----------------- | ------------------- | ----------------------- | -------------------------------------- |
| 1   | Product           | products            | 인조가죽 원단 제품      | 1:N ProductAlias, 1:N OrderLine        |
| 2   | ProductAlias      | product_aliases     | 업체별 제품명 변형      | N:1 Product, N:1 Supplier              |
| 3   | Color             | colors              | 칼라 마스터             | 1:N ColorAlias, 1:N OrderLine          |
| 4   | ColorAlias        | color_aliases       | 업체별 칼라명 변형      | N:1 Color                              |
| 5   | Supplier          | suppliers           | 봉제업체 (20~30곳)      | 1:N PurchaseOrder, 1:N AccountsPayable |
| 6   | Factory           | factories           | 생산 공장 (5곳)         | 1:N OrderLine, 1:N Shipment            |
| 7   | Season            | seasons             | 시즌 (SPR/FA/TR/RS/HOL) | 1:N PurchaseOrder, 1:N OrderLine       |
| 8   | PurchaseOrder     | purchase_orders     | PO 헤더                 | 1:N OrderLine, N:1 Supplier            |
| 9   | OrderLine         | order_lines         | 오더 라인 (위클리 행)   | N:1 PO, N:1 Product, N:1 Color         |
| 10  | Shipment          | shipments           | 출고/선적               | 1:N ShipmentLine, 1:N BuyingSelling    |
| 11  | ShipmentLine      | shipment_lines      | 출고 라인               | N:1 Shipment, N:1 OrderLine            |
| 12  | BuyingSelling     | buying_selling      | B&S 장부                | N:1 Shipment                           |
| 13  | TransferPaper     | transfer_papers     | 전사지                  | N:1 Product, N:1 Color                 |
| 14  | DevelopmentRecord | development_records | 개발 이력               | N:1 Product, N:1 Color, N:1 Season     |
| 15  | AccountsPayable   | accounts_payable    | 물품대                  | N:1 Supplier, N:1 Shipment             |

### 11.2 전체 ER 관계도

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

### 11.3 핵심 설계 결정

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

### 11.4 인덱스 전략

```sql
-- 자주 조회되는 패턴에 대한 인덱스
CREATE INDEX idx_order_lines_brand ON order_lines(brand);
CREATE INDEX idx_order_lines_season ON order_lines(season_id);
CREATE INDEX idx_order_lines_product ON order_lines(product_id);
CREATE INDEX idx_order_lines_status ON order_lines(status);
CREATE INDEX idx_order_lines_supplier_etd ON order_lines(supplier_requested_etd);
CREATE INDEX idx_purchase_orders_po_number ON purchase_orders(po_number);
CREATE INDEX idx_purchase_orders_supplier ON purchase_orders(supplier_id);
CREATE INDEX idx_product_aliases_alias ON product_aliases(alias_name);
CREATE INDEX idx_product_aliases_product ON product_aliases(product_id);
CREATE INDEX idx_shipments_date ON shipments(shipment_date);
CREATE INDEX idx_buying_selling_type ON buying_selling(record_type);
CREATE INDEX idx_transfer_papers_roll ON transfer_papers(roll_number);
CREATE INDEX idx_accounts_payable_supplier ON accounts_payable(supplier_id);
CREATE INDEX idx_accounts_payable_status ON accounts_payable(status);

-- 복합 인덱스
CREATE INDEX idx_order_lines_brand_season ON order_lines(brand, season_id);
CREATE INDEX idx_order_lines_brand_status ON order_lines(brand, status);

-- 전문 검색 (Description 정규화용)
CREATE INDEX idx_product_aliases_trgm ON product_aliases USING gin(alias_name gin_trgm_ops);
```

---

## 12. 외부 연동

### 12.1 Gmail API (Google Workspace)

| 항목      | 내용                                                         |
| --------- | ------------------------------------------------------------ |
| 용도      | PO 수신 감지, 칼라 코멘트 파싱, PI/리포트 발송, 이메일 분류  |
| 인증      | OAuth 2.0 (Google Workspace 서비스 계정)                     |
| 스코프    | gmail.readonly, gmail.send, gmail.modify                     |
| 폴링 주기 | 5분 (또는 Push Notification)                                 |
| 발송 제한 | Google Workspace: 2,000건/일 (충분)                          |
| 구현 위치 | Supabase Edge Function (스케줄러) + Next.js API Route (발송) |

### 12.2 Coach RMS 시스템

| 항목          | 내용                                                   |
| ------------- | ------------------------------------------------------ |
| 용도          | RMPO-Confirm PO 데이터 다운로드                        |
| 현재 방식     | 수동 다운로드 (웹 브라우저)                            |
| 자동화 가능성 | API 존재 여부 확인 필요 (Phase 2)                      |
| 대안          | 수동 다운로드 → 파일 업로드 → 자동 파싱                |
| 데이터        | 53열 상세 오더 데이터 (T코드, P코드, SAP Vendor# 포함) |

### 12.3 Google Calendar API

| 항목        | 내용                                         |
| ----------- | -------------------------------------------- |
| 용도        | 납기/마감/발송 일정 자동 등록, 양방향 동기화 |
| 인증        | OAuth 2.0 (Google Workspace)                 |
| 스코프      | calendar.events, calendar.readonly           |
| 동기화      | ERP → Calendar (자동), Calendar → ERP (읽기) |
| 팀별 캘린더 | 팀별 공유 캘린더 생성                        |

### 12.4 카카오톡 API

| 항목 | 내용                                             |
| ---- | ------------------------------------------------ |
| 용도 | 한국 공장 출고 통보, 내부 긴급 알림, 위클리 발송 |
| API  | 카카오톡 비즈니스 메시지 API (알림톡/친구톡)     |
| 대상 | 한국 공장 담당자, 내부 팀 (카카오톡 사용자)      |
| 제한 | 비즈니스 채널 등록 필요, 템플릿 사전 승인        |
| 대안 | 카카오톡 API 불가 시 → SMS 또는 Slack 대체       |

### 12.5 LLM API (AI)

| 항목      | 내용                                                   |
| --------- | ------------------------------------------------------ |
| 용도      | PO 동적 파싱, Description 매칭, 이메일 분류, 이상 감지 |
| 제공자    | OpenAI (GPT-4) 또는 Anthropic (Claude)                 |
| 호출 위치 | Supabase Edge Function (서버 사이드)                   |
| 비용 관리 | 토큰 사용량 모니터링, 캐싱 (동일 패턴 재사용)          |
| 폴백      | LLM 실패 시 → 규칙 기반 파싱 또는 수동 처리 큐         |

### 12.6 OCR API

| 항목      | 내용                                               |
| --------- | -------------------------------------------------- |
| 용도      | 이미지 PO 파싱, 테스트 결과 PDF 테이블 추출        |
| 제공자    | Google Vision API (우선) 또는 Tesseract (오픈소스) |
| 보조      | PDF 테이블 추출: Camelot 또는 Tabula (Python)      |
| 호출 위치 | Supabase Edge Function                             |

### 12.7 벡터 임베딩 API

| 항목   | 내용                                                  |
| ------ | ----------------------------------------------------- |
| 용도   | 도안 이미지 유사도 검색, Description 텍스트 유사도    |
| 제공자 | OpenAI text-embedding-3-small (텍스트), CLIP (이미지) |
| 저장   | Supabase pgvector 확장                                |
| 검색   | 코사인 유사도 (cosine similarity)                     |

### 12.8 Slack Webhook (선택)

| 항목 | 내용                                              |
| ---- | ------------------------------------------------- |
| 용도 | 내부 팀 알림, 시스템 알림                         |
| 방식 | Incoming Webhook                                  |
| 채널 | 팀별 채널 (#mk-order, #coach-order, #shipping 등) |

---

## 13. 비기능 요구사항

### 13.1 성능

| 항목                 | 목표             | 비고                                           |
| -------------------- | ---------------- | ---------------------------------------------- |
| 페이지 로드 (TTFB)   | < 1초            | Vercel Edge Network                            |
| 마스터 데이터 조회   | < 100ms          | Vercel KV 캐시 히트 시 (DB 조회 대비 10x 향상) |
| 위클리 테이블 렌더링 | < 2초 (1,000행)  | 가상 스크롤링 + 페이지별 캐싱                  |
| 위클리 테이블 렌더링 | < 5초 (29,000행) | 페이지네이션 + 가상 스크롤 + 캐싱              |
| 대시보드 KPI 로드    | < 500ms          | Vercel KV 캐시 (5분 TTL, 복잡 집계 쿼리 회피)  |
| 인라인 셀 편집 저장  | < 500ms          | Optimistic Update (캐시 무효화 비동기)         |
| PO 파싱 (템플릿)     | < 3초/건         | 서버 사이드 + 토큰 사전/Alias 캐시 활용        |
| PO 파싱 (LLM)        | < 30초/건        | LLM API 응답 시간 포함                         |
| Description 정규화   | < 1초            | 토큰 사전 + Alias 매핑 캐시 (히트율 95%+)      |
| 검색 응답            | < 1초            | PostgreSQL 인덱스                              |
| 도안 유사도 검색     | < 3초            | pgvector ANN 검색                              |
| 동시 사용자          | 20~30명          | 전 직원 동시 접속                              |

### 13.2 확장성

| 항목            | 현재 규모      | 3년 후 예상 | 대응               |
| --------------- | -------------- | ----------- | ------------------ |
| OrderLine 행 수 | ~30,000 (누적) | ~100,000    | PostgreSQL 충분    |
| PO 파일 수      | ~500/년        | ~1,500/년   | Supabase Storage   |
| 도안 이미지     | ~200/년        | ~600/년     | pgvector 충분      |
| 동시 사용자     | 15~20명        | 25~30명     | Vercel Pro 충분    |
| DB 크기         | ~1GB           | ~5GB        | Supabase Pro (8GB) |

### 13.3 가용성

| 항목              | 목표                             | 방안                  |
| ----------------- | -------------------------------- | --------------------- |
| 업타임            | 99.5% (월 3.6시간 다운타임 허용) | Vercel + Supabase SLA |
| 계획 다운타임     | 월 1회 이내, 업무 외 시간        | 배포 자동화           |
| 장애 복구 (RTO)   | < 1시간                          | Supabase PITR         |
| 데이터 손실 (RPO) | < 1시간                          | 일일 백업 + WAL       |

### 13.4 백업 및 복구

| 항목         | 정책                                    |
| ------------ | --------------------------------------- |
| 자동 백업    | Supabase 일일 백업 (Pro Plan: 7일 보존) |
| PITR         | Point-in-Time Recovery (Pro Plan 기본)  |
| 수동 백업    | 주 1회 pg_dump → 외부 저장소            |
| 복구 테스트  | 분기 1회                                |
| Storage 백업 | Supabase Storage 자동 복제              |

### 13.5 보안 (요약)

- 전송 암호화: HTTPS (TLS 1.3)
- 저장 암호화: AES-256 (at rest)
- 인증: Supabase Auth (JWT)
- 인가: RLS + RBAC
- 감사: 전체 데이터 변경 Audit Log
- 입력 검증: Zod 스키마 (서버 사이드)
- 상세: 4절 참조

### 13.6 호환성

| 브라우저                | 최소 버전     |
| ----------------------- | ------------- |
| Chrome                  | 최신 2개 버전 |
| Safari                  | 최신 2개 버전 |
| Firefox                 | 최신 2개 버전 |
| Edge                    | 최신 2개 버전 |
| Mobile Safari (iOS)     | iOS 15+       |
| Chrome Mobile (Android) | 최신          |

### 13.7 운영 모니터링

| 항목      | 도구                     | 알림             |
| --------- | ------------------------ | ---------------- |
| 에러 추적 | Sentry                   | Slack/이메일     |
| 성능      | Vercel Analytics         | 임계값 초과 시   |
| DB        | Supabase Dashboard       | 커넥션/쿼리 이상 |
| 업타임    | UptimeRobot              | 다운타임 즉시    |
| 비용      | Vercel/Supabase 대시보드 | 월간 리뷰        |

---

## 부록: 용어 사전

| 용어              | 설명                                              |
| ----------------- | ------------------------------------------------- |
| 위클리            | 모든 오더 데이터의 중앙 허브 파일 (매일 업데이트) |
| Description       | MK 제품명 텍스트 (업체별 변형 존재)               |
| T코드 (CM#)       | Coach 제품 고유 코드 (T-XXXXX-XX)                 |
| P코드             | Coach 칼라 고유 코드 (PXXXXX)                     |
| B&S               | Buying & Selling — 매입/매출 장부                 |
| Official/Internal | 베트남 B&S의 이중 관리 (공식/내부)                |
| PI                | Proforma Invoice — 견적 송장                      |
| CI                | Commercial Invoice — 상업 송장                    |
| PL                | Packing List — 포장 명세서                        |
| FDS               | Fabric Data Sheet — 원단 스펙 시트                |
| 전사지            | Transfer Paper — 원단에 패턴을 입히는 필름        |
| 도수              | 전사지 분판 수 (색상 분리 수)                     |
| DBLSD             | Double Sided — 양면                               |
| MOQ               | Minimum Order Quantity — 최소 발주 수량           |
| ETD               | Estimated Time of Departure — 출고 예정일         |
| RMS               | Coach의 내부 주문 관리 시스템                     |
| Projection        | 바이어의 가오더 (예상 주문량)                     |
| Blanket           | Coach의 수량 보장 체계                            |
| VMI               | Vendor Managed Inventory — 업체 관리 재고         |
| MTO               | Make to Order — 주문 생산                         |
| LLT               | Long Lead Time — 장기 리드타임                    |
| Prelim/Firm       | Coach 플랜 단계 (예비/확정)                       |
| PBM               | Pre-Buy Material — 사전 자재 구매                 |
| FG                | Finished Goods — 완제품                           |
| FILM              | 전사지 필름 원자재                                |

---

> 문서 끝. 최종 업데이트: 2026-03-08
