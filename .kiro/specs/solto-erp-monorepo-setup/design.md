# 설계 문서: 솔토 ERP 모노레포 셋업 및 1단계 기반 구축

## 개요

본 설계 문서는 솔토 산업의 인조가죽 원단 무역 중개 업무를 통합 관리하는 웹 기반 ERP 시스템의 1단계(기반 구축) 구현을 위한 기술 설계를 정의한다.

### 설계 범위

- Turborepo 기반 모노레포 프로젝트 구조 셋업
- Supabase Auth 기반 이메일 인증 + 관리자 승인 워크플로우
- RBAC/RLS 기반 10개 역할 접근 제어
- 마스터 데이터 관리 (Product, Color, Supplier, Factory, Season)
- 위클리 마스터 기본 CRUD (MK 32열, Coach 34열, 가상 스크롤링)
- Description 정규화 엔진 기초 (토큰 사전 + AI 유사도 매칭 + Human-in-the-Loop)
- 공통 UI/UX 및 반응형 디자인
- 개발 인프라 (Supabase CLI, CI/CD, 마이그레이션)

### 핵심 설계 원칙

| 원칙          | 설명                                                           |
| ------------- | -------------------------------------------------------------- |
| 최소 오버헤드 | CEO 철학 "일을 위한 일을 하지 말자" — 기존 엑셀 UX 최대한 유지 |
| 뒷단 자동화   | 사용자는 확인만, 시스템이 자동 처리                            |
| 점진적 도입   | 엑셀 병행 운영 → 점진적 전환                                   |
| 데이터 밀도   | ERP 특성에 맞는 최소 여백, 높은 데이터 밀도                    |
| 보안 우선     | RLS + RBAC + Audit Log + Zod 검증                              |

### 기술 스택 요약

| 계층       | 기술                         | 용도                          |
| ---------- | ---------------------------- | ----------------------------- |
| 빌드       | Turborepo + npm              | 모노레포 빌드 오케스트레이션  |
| 프론트엔드 | Next.js 14+ (App Router)     | SSR/SSG, Server Actions       |
| UI         | Tailwind CSS + shadcn/ui     | ERP 최적화 컴포넌트           |
| 테이블     | TanStack Table v8            | 대용량 가상 스크롤 테이블     |
| 상태 관리  | TanStack Query v5            | 서버 상태 캐싱                |
| DB/인증    | Supabase (PostgreSQL + Auth) | 메인 DB, 인증, RLS            |
| 캐싱       | Vercel KV (Redis)            | 마스터 데이터, 토큰 사전 캐싱 |
| 검증       | Zod                          | 서버/클라이언트 입력 검증     |
| 배포       | Vercel + GitHub Actions      | 수동 트리거 배포 (버전 입력)  |
| AI         | OpenAI / Anthropic API       | Description 유사도 매칭       |

## 아키텍처

### 시스템 아키텍처 다이어그램

```mermaid
graph TB
    subgraph "Vercel Edge Network"
        subgraph "Next.js App Router (apps/web)"
            Pages["페이지 레이어<br/>(App Router)"]
            ServerActions["Server Actions<br/>(데이터 변경)"]
            Middleware["Edge Middleware<br/>(Rate Limiting, Auth)"]
        end
    end

    subgraph "Shared Packages"
        UI["packages/ui<br/>(shadcn/ui 기반 공통 컴포넌트)"]
        Shared["packages/shared<br/>(타입, 유틸리티, Zod 스키마)"]
        SupabasePkg["packages/supabase<br/>(클라이언트, 타입, RLS 헬퍼)"]
    end

    subgraph "Supabase Platform"
        PostgreSQL["PostgreSQL<br/>(RLS 적용)"]
        Auth["Supabase Auth<br/>(JWT + 역할)"]
        Storage["Supabase Storage<br/>(파일 저장)"]
    end

    subgraph "External Services"
        VercelKV["Vercel KV<br/>(Redis 캐싱)"]
        LLM["OpenAI / Anthropic<br/>(AI 매칭)"]
    end

    Pages --> UI
    Pages --> Shared
    ServerActions --> SupabasePkg
    ServerActions --> VercelKV
    SupabasePkg --> PostgreSQL
    SupabasePkg --> Auth
    SupabasePkg --> Storage
    ServerActions --> LLM
    Middleware --> Auth
```

### 모노레포 디렉토리 구조

```
solto-erp/
├── .github/
│   └── workflows/
│       └── ci.yml                    # GitHub Actions CI 파이프라인
├── .nvmrc                            # Node.js 22.18.0
├── .env.example                      # 환경 변수 템플릿
├── turbo.json                        # Turborepo 설정
├── package.json                      # 루트 패키지 (workspaces 설정 포함)
├── tsconfig.base.json                # 공유 TypeScript 설정
├── .eslintrc.js                      # 공유 ESLint 설정
├── .prettierrc                       # 공유 Prettier 설정
│
├── apps/
│   └── web/                          # Next.js 14+ App Router
│       ├── next.config.js
│       ├── tailwind.config.ts        # ERP 최적화 디자인 토큰
│       ├── tsconfig.json
│       ├── package.json
│       ├── middleware.ts             # Edge Middleware (Rate Limiting)
│       └── src/
│           ├── app/                  # App Router 페이지
│           │   ├── layout.tsx        # 루트 레이아웃 (사이드바 네비게이션)
│           │   ├── (auth)/           # 인증 관련 페이지 그룹
│           │   │   ├── login/
│           │   │   ├── register/
│           │   │   └── pending/
│           │   ├── (dashboard)/      # 대시보드
│           │   ├── master/           # 마스터 데이터
│           │   │   ├── products/
│           │   │   ├── colors/
│           │   │   ├── suppliers/
│           │   │   ├── factories/
│           │   │   └── seasons/
│           │   ├── weekly/           # 위클리 마스터
│           │   │   ├── mk/
│           │   │   └── coach/
│           │   ├── normalization/    # Description 정규화
│           │   │   ├── dictionary/
│           │   │   ├── queue/
│           │   │   └── stats/
│           │   └── admin/            # 관리자
│           │       ├── users/
│           │       └── settings/
│           ├── actions/              # Server Actions
│           ├── hooks/                # 커스텀 훅
│           ├── lib/                  # 유틸리티
│           └── styles/               # 글로벌 스타일
│
├── packages/
│   ├── ui/                           # 공통 UI 컴포넌트
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   ├── src/
│   │   │   ├── components/           # shadcn/ui 기반 컴포넌트
│   │   │   │   ├── data-table/       # ERP 테이블 컴포넌트
│   │   │   │   ├── confirmation-dialog.tsx
│   │   │   │   ├── toast.tsx
│   │   │   │   └── ...
│   │   │   └── styles/
│   │   │       └── erp-tokens.css    # ERP 디자인 토큰
│   │
│   ├── shared/                       # 공통 타입/유틸리티
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   ├── src/
│   │   │   ├── types/                # 공통 타입 정의
│   │   │   │   ├── database.ts       # Supabase 생성 타입
│   │   │   │   ├── auth.ts           # 인증/역할 타입
│   │   │   │   ├── master-data.ts    # 마스터 데이터 타입
│   │   │   │   ├── weekly.ts         # 위클리 마스터 타입
│   │   │   │   └── normalization.ts  # 정규화 엔진 타입
│   │   │   ├── schemas/              # Zod 검증 스키마
│   │   │   │   ├── auth.schema.ts
│   │   │   │   ├── product.schema.ts
│   │   │   │   ├── color.schema.ts
│   │   │   │   ├── supplier.schema.ts
│   │   │   │   ├── order-line.schema.ts
│   │   │   │   └── token.schema.ts
│   │   │   ├── constants/            # 상수 (역할, 상태, 브랜드 등)
│   │   │   └── utils/                # 유틸리티 함수
│   │   │       ├── internal-code.ts  # 내부 코드 생성기
│   │   │       ├── normalization.ts  # 토큰 분해/분류 로직
│   │   │       └── calculations.ts   # 파생 필드 계산
│   │
│   └── supabase/                     # Supabase 클라이언트/타입
│       ├── package.json
│       ├── tsconfig.json
│       └── src/
│           ├── client.ts             # Supabase 클라이언트 팩토리
│           ├── server.ts             # 서버 사이드 클라이언트
│           ├── middleware.ts         # 미들웨어용 클라이언트
│           └── types.ts             # 생성된 DB 타입
│
└── supabase/                         # Supabase CLI 설정
    ├── config.toml
    ├── seed.sql                      # 시드 데이터
    └── migrations/                   # DB 마이그레이션
        ├── 00001_create_user_profiles.sql
        ├── 00002_create_products.sql
        ├── 00003_create_colors.sql
        ├── 00004_create_suppliers.sql
        ├── 00005_create_factories.sql
        ├── 00006_create_seasons.sql
        ├── 00007_create_order_lines.sql
        ├── 00008_create_token_dictionary.sql
        ├── 00009_create_audit_logs.sql
        ├── 00010_create_i18n_terms.sql
        ├── 00011_create_rls_policies.sql
        └── 00012_create_indexes.sql
```

### 데이터 흐름 아키텍처

```mermaid
sequenceDiagram
    participant User as 사용자 (브라우저)
    participant MW as Edge Middleware
    participant Page as Next.js Page
    participant SA as Server Action
    participant KV as Vercel KV
    participant DB as Supabase PostgreSQL
    participant Auth as Supabase Auth

    User->>MW: HTTP 요청
    MW->>Auth: JWT 검증
    Auth-->>MW: 역할 정보
    MW->>Page: 인가된 요청

    Note over Page,KV: 읽기 경로 (캐시 우선)
    Page->>KV: 캐시 조회
    alt 캐시 히트
        KV-->>Page: 캐시 데이터
    else 캐시 미스
        Page->>DB: RLS 적용 쿼리
        DB-->>Page: 데이터
        Page->>KV: 캐시 저장 (TTL)
    end
    Page-->>User: 렌더링된 페이지

    Note over User,DB: 쓰기 경로 (Server Action)
    User->>SA: 데이터 변경 요청
    SA->>SA: Zod 스키마 검증
    SA->>DB: RLS 적용 INSERT/UPDATE
    DB->>DB: Audit Trigger 실행
    SA->>KV: 관련 캐시 무효화
    SA-->>User: 결과 반환
```

### Turborepo 빌드 파이프라인

```json
// turbo.json
{
    "$schema": "https://turbo.build/schema.json",
    "globalDependencies": ["**/.env.*local"],
    "pipeline": {
        "build": {
            "dependsOn": ["^build"],
            "outputs": [".next/**", "!.next/cache/**", "dist/**"]
        },
        "lint": { "dependsOn": ["^build"] },
        "typecheck": { "dependsOn": ["^build"] },
        "test": { "dependsOn": ["^build"] },
        "dev": { "cache": false, "persistent": true }
    }
}
```

## 컴포넌트 및 인터페이스

### 인증 흐름 (Auth Flow)

```mermaid
stateDiagram-v2
    [*] --> 회원가입폼: 이메일/비밀번호 입력
    회원가입폼 --> Supabase_Auth_생성: 폼 제출
    Supabase_Auth_생성 --> user_profiles_생성: is_active=false
    user_profiles_생성 --> 승인대기화면: "관리자 승인 대기 중"
    승인대기화면 --> 로그인시도: 사용자 재방문
    로그인시도 --> 승인대기화면: is_active=false
    로그인시도 --> 대시보드: is_active=true

    state 관리자_승인큐 {
        대기목록 --> 승인: 역할 배정
        대기목록 --> 거부: 사유 기록
    }

    승인 --> is_active_true: role 확정
    거부 --> Auth_비활성화: 계정 비활성화
```

#### 인증 Server Actions

```typescript
// apps/web/src/actions/auth.ts

// 회원가입
async function registerUser(data: RegisterInput): Promise<ActionResult> {
    // 1. Zod 스키마 검증 (full_name, email, password, requested_role)
    // 2. Supabase Auth signUp (email, password)
    // 3. user_profiles INSERT (is_active=false, role=requested_role)
    // 4. 관리자에게 알림 발송
}

// 로그인
async function loginUser(data: LoginInput): Promise<ActionResult> {
    // 1. Supabase Auth signInWithPassword
    // 2. user_profiles.is_active 확인
    // 3. is_active=false → 에러 "승인 대기 중"
    // 4. is_active=true → JWT에 role claim 포함, 리다이렉트
}

// 관리자: 사용자 승인
async function approveUser(
    userId: string,
    role: UserRole,
): Promise<ActionResult> {
    // 1. 관리자 권한 확인
    // 2. user_profiles UPDATE (is_active=true, role=확정된 역할)
    // 3. Supabase Auth user metadata에 role 저장 (JWT claim용)
}

// 관리자: 사용자 거부
async function rejectUser(
    userId: string,
    reason: string,
): Promise<ActionResult> {
    // 1. 관리자 권한 확인
    // 2. Supabase Auth admin.deleteUser 또는 ban
    // 3. user_profiles UPDATE (is_active=false, rejection_reason)
}

// 비밀번호 재설정
async function resetPassword(email: string): Promise<ActionResult> {
    // Supabase Auth resetPasswordForEmail
}
```

### Edge Middleware (인증 + Rate Limiting)

```typescript
// apps/web/middleware.ts
import { createMiddlewareClient } from "@/packages/supabase/middleware";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export async function middleware(req: NextRequest) {
    // 1. Rate Limiting: IP 기반 분당 60회 제한
    // 2. Supabase Auth 세션 검증
    // 3. 보호된 경로 접근 시 role 확인
    // 4. 미인증 → /login 리다이렉트
    // 5. is_active=false → /pending 리다이렉트
    // 6. 권한 부족 → 403 응답 + audit_logs 기록
}

export const config = {
    matcher: ["/((?!_next/static|_next/image|favicon.ico|api/health).*)"],
};
```

### 마스터 데이터 Server Actions

```typescript
// apps/web/src/actions/products.ts

// 제품 CRUD
async function createProduct(
    data: ProductCreateInput,
): Promise<ActionResult<Product>> {
    // 1. Zod 검증 (productCreateSchema)
    // 2. internal_code 자동 생성: {BRAND}-{TYPE_ABBR}-{SEQ}
    // 3. Supabase INSERT (RLS 적용)
    // 4. Vercel KV 캐시 무효화 (cache:products)
}

async function updateProduct(
    id: string,
    data: ProductUpdateInput,
): Promise<ActionResult<Product>> {
    // 1. Zod 검증
    // 2. Supabase UPDATE (RLS 적용)
    // 3. audit_logs 자동 기록 (DB trigger)
    // 4. Vercel KV 캐시 무효화
}

async function deleteProduct(id: string): Promise<ActionResult> {
    // 1. Soft delete: deleted_at = now()
    // 2. Vercel KV 캐시 무효화
}

// 제품 검색 (internal_code, canonical_name, alias_name, coach_t_code 통합)
async function searchProducts(
    query: string,
    filters: ProductFilters,
): Promise<Product[]> {
    // 1. Vercel KV 캐시 확인
    // 2. Supabase 풀텍스트 검색 (products + product_aliases JOIN)
    // 3. 결과 캐싱
}

// ProductAlias 관리
async function createProductAlias(
    data: AliasCreateInput,
): Promise<ActionResult<ProductAlias>>;
async function verifyProductAlias(aliasId: string): Promise<ActionResult>;

// Excel 일괄 업로드/내보내기
async function bulkUploadProducts(file: File): Promise<BulkUploadResult>;
async function exportProducts(filters: ProductFilters): Promise<Blob>;
```

```typescript
// apps/web/src/actions/colors.ts — 칼라 CRUD (제품과 동일 패턴)
// apps/web/src/actions/suppliers.ts — 업체 CRUD
// apps/web/src/actions/factories.ts — 공장 CRUD
// apps/web/src/actions/seasons.ts — 시즌 CRUD + 시즌 마감 처리
```

### 위클리 마스터 Server Actions

```typescript
// apps/web/src/actions/order-lines.ts

// OrderLine 목록 조회 (가상 스크롤용 페이지네이션)
async function getOrderLines(params: {
    brand: "MK" | "COACH";
    seasonId: string;
    offset: number;
    limit: number;
    filters?: OrderLineFilters;
    sort?: SortConfig[];
}): Promise<{ data: OrderLine[]; total: number }>;

// 인라인 셀 편집 (단일 필드 업데이트)
async function updateOrderLineField(params: {
    id: string;
    field: string;
    value: unknown;
    updatedAt: string; // optimistic locking
}): Promise<ActionResult<OrderLine>> {
    // 1. Zod 필드별 검증
    // 2. updated_at 비교 (충돌 감지)
    // 3. 충돌 시 → ConflictError 반환
    // 4. Supabase UPDATE (RLS 적용)
    // 5. audit_logs 자동 기록
    // 6. Vercel KV 위클리 캐시 무효화
}

// Excel 가져오기/내보내기
async function importOrderLines(
    file: File,
    brand: Brand,
    seasonId: string,
): Promise<BulkUploadResult>;
async function exportOrderLines(
    brand: Brand,
    seasonId: string,
    filters?: OrderLineFilters,
): Promise<Blob>;
```

### Description 정규화 엔진 Server Actions

```typescript
// apps/web/src/actions/normalization.ts

// Description 정규화 실행
async function normalizeDescription(
    description: string,
): Promise<NormalizationResult> {
    // 1. 토큰 분해 (tokenize)
    // 2. 토큰 분류 (classify) — Token Dictionary 참조 (KV 캐시)
    // 3. 핵심 토큰 추출
    // 4. Product DB 매칭 (confidence 계산)
    // 5. confidence >= 0.85 → 자동 ProductAlias 생성 (verified=false)
    // 6. 0.70 <= confidence < 0.85 → 후보 목록 반환
    // 7. confidence < 0.70 → 수동 처리 큐 라우팅
}

// 토큰 사전 CRUD
async function createToken(
    data: TokenCreateInput,
): Promise<ActionResult<Token>>;
async function updateToken(
    id: string,
    data: TokenUpdateInput,
): Promise<ActionResult<Token>>;
async function deactivateToken(id: string): Promise<ActionResult>;

// HITL 확인 큐
async function getConfirmationQueue(
    filters?: QueueFilters,
): Promise<ConfirmationItem[]>;
async function approveMatch(aliasId: string): Promise<ActionResult>;
async function rejectMatch(aliasId: string): Promise<ActionResult>;
async function batchApproveMatches(aliasIds: string[]): Promise<ActionResult>;

// 매칭 통계
async function getMatchingStats(
    period: "daily" | "weekly",
): Promise<MatchingStats>;
```

### UI 컴포넌트 계층 구조

```mermaid
graph TD
    subgraph "packages/ui (공통 컴포넌트)"
        DataTable["DataTable<br/>(TanStack Table v8 래퍼)"]
        VirtualTable["VirtualDataTable<br/>(가상 스크롤 + 고정 열)"]
        InlineEdit["InlineEditCell<br/>(셀 인라인 편집)"]
        ConfirmDialog["ConfirmationDialog<br/>(확인 다이얼로그)"]
        Toast["Toast<br/>(알림 토스트)"]
        Sidebar["AppSidebar<br/>(사이드바 네비게이션)"]
        Breadcrumb["Breadcrumb<br/>(경로 표시)"]
        SearchInput["SearchInput<br/>(통합 검색)"]
        FilterPanel["FilterPanel<br/>(다중 필터)"]
        ExcelBtn["ExcelImportExport<br/>(엑셀 가져오기/내보내기)"]
        SkeletonTable["SkeletonTable<br/>(로딩 스켈레톤)"]
    end

    subgraph "apps/web 페이지 컴포넌트"
        LoginPage["LoginPage"]
        RegisterPage["RegisterPage"]
        PendingPage["PendingApprovalPage"]
        ProductList["ProductListPage"]
        ColorList["ColorListPage"]
        SupplierList["SupplierListPage"]
        WeeklyMK["WeeklyMasterMKPage"]
        WeeklyCoach["WeeklyMasterCoachPage"]
        TokenDict["TokenDictionaryPage"]
        ConfirmQueue["ConfirmationQueuePage"]
        MatchStats["MatchingStatsPage"]
        AdminUsers["AdminUsersPage"]
    end

    VirtualTable --> DataTable
    VirtualTable --> InlineEdit
    ProductList --> DataTable
    ProductList --> SearchInput
    ProductList --> FilterPanel
    ProductList --> ConfirmDialog
    ProductList --> ExcelBtn
    WeeklyMK --> VirtualTable
    WeeklyMK --> FilterPanel
    WeeklyCoach --> VirtualTable
    ConfirmQueue --> DataTable
```

### ERP 디자인 토큰 (Tailwind 확장)

```typescript
// apps/web/tailwind.config.ts
const erpTokens = {
    spacing: {
        "erp-xs": "2px", // 최소 여백
        "erp-sm": "4px", // 셀 내부 패딩
        "erp-md": "8px", // 컴포넌트 간격
        "erp-lg": "12px", // 섹션 간격
    },
    fontSize: {
        "erp-xs": ["11px", { lineHeight: "14px" }], // 테이블 셀
        "erp-sm": ["12px", { lineHeight: "16px" }], // 기본 텍스트
        "erp-base": ["13px", { lineHeight: "18px" }], // 폼 입력
        "erp-lg": ["14px", { lineHeight: "20px" }], // 헤더
    },
    colors: {
        "row-default": "#FFFFFF", // 미출고 (흰색)
        "row-shipped": "#FFA500", // 출고완료 (주황)
        "row-cancelled": "#D3D3D3", // 캔슬 (회색)
        "erp-primary": "#1a56db", // 주요 액션
        "erp-danger": "#dc2626", // 삭제/경고
    },
};
```

## 데이터 모델

### ER 다이어그램

```mermaid
erDiagram
    user_profiles ||--o{ audit_logs : "변경 기록"
    products ||--o{ product_aliases : "변형명"
    products ||--o{ order_lines : "오더"
    colors ||--o{ color_aliases : "변형명"
    colors ||--o{ order_lines : "칼라"
    suppliers ||--o{ product_aliases : "업체별 alias"
    suppliers ||--o{ color_aliases : "업체별 alias"
    factories ||--o{ order_lines : "배정 공장"
    seasons ||--o{ order_lines : "시즌"

    user_profiles {
        uuid id PK
        varchar full_name
        varchar role
        varchar team
        varchar email
        boolean is_active
        varchar requested_role
        text rejection_reason
        timestamptz last_login_at
        timestamptz created_at
        timestamptz updated_at
    }

    products {
        uuid id PK
        varchar internal_code UK
        varchar canonical_name
        varchar brand
        varchar product_type
        decimal thickness_mm
        decimal width_cm
        varchar backing_type
        boolean is_double_sided
        varchar coach_t_code
        integer moq
        varchar unit
        varchar status
        timestamptz created_at
        timestamptz updated_at
        uuid created_by FK
        uuid updated_by FK
        timestamptz deleted_at
    }

    product_aliases {
        uuid id PK
        uuid product_id FK
        uuid supplier_id FK
        varchar alias_name
        decimal confidence
        boolean verified
        uuid verified_by FK
        timestamptz verified_at
        timestamptz created_at
    }

    colors {
        uuid id PK
        varchar canonical_name
        varchar p_code
        varchar hex_code
        varchar brand
        varchar status
        timestamptz created_at
        timestamptz updated_at
        uuid created_by FK
        uuid updated_by FK
        timestamptz deleted_at
    }

    color_aliases {
        uuid id PK
        uuid color_id FK
        uuid supplier_id FK
        varchar alias_name
        decimal confidence
        boolean verified
        uuid verified_by FK
        timestamptz verified_at
        timestamptz created_at
    }

    suppliers {
        uuid id PK
        varchar name
        varchar short_name
        varchar country
        varchar region
        text brand_domain
        varchar po_format
        varchar payment_terms
        varchar contact_email
        varchar contact_name
        varchar sap_vendor_no
        uuid group_id FK
        varchar status
        timestamptz created_at
        timestamptz updated_at
        uuid created_by FK
        uuid updated_by FK
        timestamptz deleted_at
    }

    factories {
        uuid id PK
        varchar name
        varchar location
        varchar country
        varchar factory_type
        integer capacity_monthly
        text specialties
        varchar status
        timestamptz created_at
        timestamptz updated_at
    }

    seasons {
        uuid id PK
        varchar code UK
        varchar brand
        integer year
        varchar season_type
        varchar fy_code
        varchar status
        timestamptz created_at
        timestamptz updated_at
    }

    order_lines {
        uuid id PK
        uuid product_id FK
        uuid color_id FK
        uuid factory_id FK
        uuid season_id FK
        varchar brand
        decimal quantity
        decimal shipped_quantity
        decimal open_quantity
        varchar unit
        decimal selling_price
        decimal selling_total
        decimal buying_price
        decimal buying_total
        varchar status
        varchar row_color
        timestamptz created_at
        timestamptz updated_at
        uuid created_by FK
        uuid updated_by FK
        timestamptz deleted_at
    }

    token_dictionary {
        uuid id PK
        varchar token
        varchar category
        varchar canonical_form
        text synonyms
        integer priority
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    audit_logs {
        uuid id PK
        varchar table_name
        uuid record_id
        varchar action
        jsonb old_data
        jsonb new_data
        text changed_fields
        uuid user_id FK
        varchar user_role
        inet ip_address
        timestamptz created_at
    }

    i18n_terms {
        uuid id PK
        varchar term_key UK
        varchar ko
        varchar en
        varchar vi
        text context
        uuid updated_by FK
        timestamptz updated_at
    }
```

### 전체 데이터베이스 스키마 (Phase 1)

#### 1. user_profiles

```sql
CREATE TABLE user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name VARCHAR(100) NOT NULL,
  role VARCHAR(30) NOT NULL DEFAULT 'viewer'
    CHECK (role IN ('admin','executive','mk_order','coach_order','mk_dev','coach_dev','shipping','accounting','factory_vn','viewer')),
  team VARCHAR(30),
  position VARCHAR(30),
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  is_active BOOLEAN DEFAULT false,
  requested_role VARCHAR(30),
  rejection_reason TEXT,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- 역할을 JWT claim에 포함시키는 함수
CREATE OR REPLACE FUNCTION public.handle_user_role_claim()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE auth.users
  SET raw_app_meta_data = raw_app_meta_data || jsonb_build_object('role', NEW.role)
  WHERE id = NEW.id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_user_profile_role_change
  AFTER INSERT OR UPDATE OF role ON user_profiles
  FOR EACH ROW EXECUTE FUNCTION handle_user_role_claim();
```

#### 2. products

```sql
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  internal_code VARCHAR(30) NOT NULL UNIQUE,
  canonical_name VARCHAR(300) NOT NULL,
  brand VARCHAR(10) NOT NULL CHECK (brand IN ('MK','COACH','KS')),
  product_type VARCHAR(20) NOT NULL
    CHECK (product_type IN ('SIGNATURE','PRINT','SOLID','METALLIC','FLOATER','SAFFIANO')),
  thickness_mm DECIMAL(4,2),
  width_cm DECIMAL(5,1),
  backing_type VARCHAR(100),
  is_double_sided BOOLEAN DEFAULT false,
  coach_t_code VARCHAR(30),
  moq INTEGER,
  unit VARCHAR(5) DEFAULT 'M' CHECK (unit IN ('M','YD','KG')),
  status VARCHAR(15) DEFAULT 'ACTIVE'
    CHECK (status IN ('ACTIVE','INACTIVE','DEVELOPING')),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_products_brand ON products(brand) WHERE deleted_at IS NULL;
CREATE INDEX idx_products_status ON products(status) WHERE deleted_at IS NULL;
CREATE INDEX idx_products_internal_code ON products(internal_code);
CREATE INDEX idx_products_coach_t_code ON products(coach_t_code) WHERE coach_t_code IS NOT NULL;
```

#### 3. product_aliases

```sql
CREATE TABLE product_aliases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  supplier_id UUID REFERENCES suppliers(id),
  alias_name VARCHAR(500) NOT NULL,
  confidence DECIMAL(3,2) DEFAULT 0 CHECK (confidence >= 0 AND confidence <= 1),
  verified BOOLEAN DEFAULT false,
  verified_by UUID REFERENCES auth.users(id),
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_product_aliases_product ON product_aliases(product_id);
CREATE INDEX idx_product_aliases_alias ON product_aliases(alias_name);
CREATE INDEX idx_product_aliases_supplier ON product_aliases(supplier_id);
CREATE INDEX idx_product_aliases_unverified ON product_aliases(verified) WHERE verified = false;
```

#### 4. colors

```sql
CREATE TABLE colors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  canonical_name VARCHAR(200) NOT NULL,
  p_code VARCHAR(10),
  hex_code VARCHAR(7),
  brand VARCHAR(10) NOT NULL CHECK (brand IN ('MK','COACH','KS')),
  status VARCHAR(15) DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','INACTIVE')),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_colors_brand ON colors(brand) WHERE deleted_at IS NULL;
CREATE INDEX idx_colors_p_code ON colors(p_code) WHERE p_code IS NOT NULL;
```

#### 5. color_aliases

```sql
CREATE TABLE color_aliases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  color_id UUID NOT NULL REFERENCES colors(id) ON DELETE CASCADE,
  supplier_id UUID REFERENCES suppliers(id),
  alias_name VARCHAR(300) NOT NULL,
  confidence DECIMAL(3,2) DEFAULT 0 CHECK (confidence >= 0 AND confidence <= 1),
  verified BOOLEAN DEFAULT false,
  verified_by UUID REFERENCES auth.users(id),
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_color_aliases_color ON color_aliases(color_id);
CREATE INDEX idx_color_aliases_alias ON color_aliases(alias_name);
```

#### 6. suppliers

```sql
CREATE TABLE suppliers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(200) NOT NULL,
  short_name VARCHAR(50) NOT NULL,
  country VARCHAR(50),
  region VARCHAR(100),
  brand_domain TEXT[] DEFAULT '{}',  -- '{MK,COACH,KS}'
  po_format VARCHAR(10) CHECK (po_format IN ('PDF','XLS','XLSX','EMAIL','IMG')),
  payment_terms VARCHAR(200),
  contact_email VARCHAR(255),
  contact_name VARCHAR(100),
  sap_vendor_no VARCHAR(50),
  group_id UUID REFERENCES suppliers(id),  -- 업체 그룹 (자기 참조)
  status VARCHAR(15) DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','INACTIVE')),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_suppliers_brand_domain ON suppliers USING GIN(brand_domain) WHERE deleted_at IS NULL;
CREATE INDEX idx_suppliers_group ON suppliers(group_id) WHERE group_id IS NOT NULL;
```

#### 7. factories

```sql
CREATE TABLE factories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  location VARCHAR(200),
  country VARCHAR(50),
  factory_type VARCHAR(20) CHECK (factory_type IN ('원단','전사지','가공')),
  capacity_monthly INTEGER,
  specialties TEXT[],
  status VARCHAR(15) DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','INACTIVE')),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);
```

#### 8. seasons

```sql
CREATE TABLE seasons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(20) NOT NULL UNIQUE,
  brand VARCHAR(10) NOT NULL CHECK (brand IN ('MK','COACH','KS')),
  year INTEGER NOT NULL,
  season_type VARCHAR(15) NOT NULL
    CHECK (season_type IN ('Spring','Fall','Trans','Resort','Holiday')),
  fy_code VARCHAR(10),
  status VARCHAR(10) DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','CLOSED')),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_seasons_brand_status ON seasons(brand, status);
```

#### 9. order_lines

```sql
CREATE TABLE order_lines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID REFERENCES products(id),
  color_id UUID REFERENCES colors(id),
  factory_id UUID REFERENCES factories(id),
  season_id UUID NOT NULL REFERENCES seasons(id),
  brand VARCHAR(10) NOT NULL CHECK (brand IN ('MK','COACH','KS')),
  channel VARCHAR(20),
  order_type VARCHAR(10),

  -- PO 정보 (Phase 1에서는 직접 입력, Phase 2에서 PO 테이블 FK 추가)
  supplier_name VARCHAR(200),
  po_number VARCHAR(100),

  -- 수량
  quantity DECIMAL(12,2) NOT NULL DEFAULT 0,
  shipped_quantity DECIMAL(12,2) DEFAULT 0,
  open_quantity DECIMAL(12,2) GENERATED ALWAYS AS (quantity - shipped_quantity) STORED,
  unit VARCHAR(5) DEFAULT 'M' CHECK (unit IN ('M','YD','KG')),

  -- 가격
  selling_price DECIMAL(10,4),
  selling_total DECIMAL(15,2) GENERATED ALWAYS AS (quantity * selling_price) STORED,
  buying_price DECIMAL(10,4),
  buying_total DECIMAL(15,2) GENERATED ALWAYS AS (quantity * buying_price) STORED,

  -- Coach 전용 가격
  base_price DECIMAL(10,4),
  tooling_cost DECIMAL(10,4),
  surcharge DECIMAL(10,4),

  -- 납기
  supplier_requested_etd DATE,
  factory_confirmed_etd DATE,
  actual_ship_date DATE,

  -- 배송
  destination VARCHAR(200),
  ship_method VARCHAR(10) CHECK (ship_method IN ('AIR','SEA','TRUCK')),

  -- 상태 필드
  invoice_number VARCHAR(100),
  pi_sent BOOLEAN DEFAULT false,
  bs_processed BOOLEAN DEFAULT false,
  dev_status VARCHAR(30),
  physical_test VARCHAR(10) CHECK (physical_test IN ('PASS','FAIL','PENDING')),
  test_completed_date DATE,

  -- Coach 전용
  plan_month VARCHAR(20),
  plan_stage VARCHAR(20),
  intro_blanket_details TEXT,
  item_code VARCHAR(50),
  order_priority INTEGER,
  lead_time INTEGER,

  -- 기타
  payment_terms VARCHAR(100),
  division VARCHAR(50),
  comments TEXT,
  row_color VARCHAR(20) DEFAULT 'WHITE' CHECK (row_color IN ('WHITE','ORANGE','GRAY')),

  status VARCHAR(20) DEFAULT 'PENDING'
    CHECK (status IN ('PENDING','PRODUCING','SHIPPED','COMPLETED','CANCELLED')),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX idx_order_lines_brand_season ON order_lines(brand, season_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_order_lines_status ON order_lines(status) WHERE deleted_at IS NULL;
CREATE INDEX idx_order_lines_supplier ON order_lines(supplier_name) WHERE deleted_at IS NULL;
CREATE INDEX idx_order_lines_po ON order_lines(po_number) WHERE deleted_at IS NULL;
CREATE INDEX idx_order_lines_product ON order_lines(product_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_order_lines_updated ON order_lines(updated_at);
```

#### 10. token_dictionary

```sql
CREATE TABLE token_dictionary (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token VARCHAR(100) NOT NULL,
  category VARCHAR(30) NOT NULL
    CHECK (category IN ('BRAND_PREFIX','PRODUCT_TYPE','QUALITY','THICKNESS','WIDTH','SIDED','BACKING','PATTERN','MODIFIER','SEPARATOR')),
  canonical_form VARCHAR(100),
  synonyms TEXT[] DEFAULT '{}',
  priority INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_token_dict_category ON token_dictionary(category) WHERE is_active = true;
CREATE INDEX idx_token_dict_token ON token_dictionary(token);
```

#### 11. audit_logs

```sql
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  table_name VARCHAR(100) NOT NULL,
  record_id UUID NOT NULL,
  action VARCHAR(10) NOT NULL CHECK (action IN ('INSERT','UPDATE','DELETE')),
  old_data JSONB,
  new_data JSONB,
  changed_fields TEXT[],
  user_id UUID REFERENCES auth.users(id),
  user_role VARCHAR(30),
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_audit_logs_table ON audit_logs(table_name, created_at DESC);
CREATE INDEX idx_audit_logs_record ON audit_logs(record_id);
CREATE INDEX idx_audit_logs_user ON audit_logs(user_id);

-- 감사 로그 자동 기록 트리거 함수
CREATE OR REPLACE FUNCTION audit_trigger_func()
RETURNS TRIGGER AS $$
DECLARE
  changed TEXT[];
  col TEXT;
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO audit_logs (table_name, record_id, action, new_data, user_id, user_role)
    VALUES (TG_TABLE_NAME, NEW.id, 'INSERT', to_jsonb(NEW),
            auth.uid(), current_setting('request.jwt.claims', true)::jsonb->>'role');
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    changed := '{}';
    FOR col IN SELECT column_name FROM information_schema.columns
      WHERE table_name = TG_TABLE_NAME AND table_schema = TG_TABLE_SCHEMA
    LOOP
      IF to_jsonb(NEW) -> col IS DISTINCT FROM to_jsonb(OLD) -> col THEN
        changed := array_append(changed, col);
      END IF;
    END LOOP;
    INSERT INTO audit_logs (table_name, record_id, action, old_data, new_data, changed_fields, user_id, user_role)
    VALUES (TG_TABLE_NAME, NEW.id, 'UPDATE', to_jsonb(OLD), to_jsonb(NEW), changed,
            auth.uid(), current_setting('request.jwt.claims', true)::jsonb->>'role');
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO audit_logs (table_name, record_id, action, old_data, user_id, user_role)
    VALUES (TG_TABLE_NAME, OLD.id, 'DELETE', to_jsonb(OLD),
            auth.uid(), current_setting('request.jwt.claims', true)::jsonb->>'role');
    RETURN OLD;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 감사 대상 테이블에 트리거 적용
CREATE TRIGGER audit_products AFTER INSERT OR UPDATE OR DELETE ON products
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_func();
CREATE TRIGGER audit_colors AFTER INSERT OR UPDATE OR DELETE ON colors
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_func();
CREATE TRIGGER audit_suppliers AFTER INSERT OR UPDATE OR DELETE ON suppliers
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_func();
CREATE TRIGGER audit_order_lines AFTER INSERT OR UPDATE OR DELETE ON order_lines
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_func();
CREATE TRIGGER audit_token_dictionary AFTER INSERT OR UPDATE OR DELETE ON token_dictionary
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_func();
CREATE TRIGGER audit_seasons AFTER INSERT OR UPDATE OR DELETE ON seasons
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_func();
CREATE TRIGGER audit_user_profiles AFTER INSERT OR UPDATE OR DELETE ON user_profiles
  FOR EACH ROW EXECUTE FUNCTION audit_trigger_func();
```

#### 12. i18n_terms

```sql
CREATE TABLE i18n_terms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  term_key VARCHAR(200) NOT NULL UNIQUE,
  ko VARCHAR(500),
  en VARCHAR(500),
  vi VARCHAR(500),
  context TEXT,
  updated_by UUID REFERENCES auth.users(id),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_i18n_term_key ON i18n_terms(term_key);
```

### RLS 정책 설계

모든 테이블에 RLS를 활성화하고, 기본 DENY ALL 정책 위에 역할별 ALLOW 정책을 추가한다.

#### 공통 헬퍼 함수

```sql
-- 현재 사용자 역할 조회
CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS TEXT AS $$
  SELECT COALESCE(
    current_setting('request.jwt.claims', true)::jsonb->>'role',
    'viewer'
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- 현재 사용자 활성 상태 확인
CREATE OR REPLACE FUNCTION public.is_active_user()
RETURNS BOOLEAN AS $$
  SELECT COALESCE(
    (SELECT is_active FROM user_profiles WHERE id = auth.uid()),
    false
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER;
```

#### 테이블별 RLS 정책

```sql
-- ===== user_profiles =====
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

-- 자기 프로필 조회
CREATE POLICY "users_read_own" ON user_profiles FOR SELECT
  USING (id = auth.uid());
-- admin: 전체 조회/수정
CREATE POLICY "admin_manage_users" ON user_profiles FOR ALL
  USING (get_user_role() = 'admin');
-- executive: 전체 조회
CREATE POLICY "executive_read_users" ON user_profiles FOR SELECT
  USING (get_user_role() = 'executive');

-- ===== products =====
ALTER TABLE products ENABLE ROW LEVEL SECURITY;

-- 활성 사용자: 조회 가능
CREATE POLICY "active_users_read_products" ON products FOR SELECT
  USING (is_active_user() AND deleted_at IS NULL);
-- admin: 전체 CRUD
CREATE POLICY "admin_manage_products" ON products FOR ALL
  USING (get_user_role() = 'admin');

-- ===== product_aliases =====
ALTER TABLE product_aliases ENABLE ROW LEVEL SECURITY;

CREATE POLICY "active_users_read_aliases" ON product_aliases FOR SELECT
  USING (is_active_user());
CREATE POLICY "admin_manage_aliases" ON product_aliases FOR ALL
  USING (get_user_role() = 'admin');
-- 오더팀/개발팀: alias 생성/검증 가능
CREATE POLICY "order_dev_manage_aliases" ON product_aliases FOR ALL
  USING (get_user_role() IN ('mk_order','coach_order','mk_dev','coach_dev'));

-- ===== colors =====
ALTER TABLE colors ENABLE ROW LEVEL SECURITY;

CREATE POLICY "active_users_read_colors" ON colors FOR SELECT
  USING (is_active_user() AND deleted_at IS NULL);
CREATE POLICY "admin_manage_colors" ON colors FOR ALL
  USING (get_user_role() = 'admin');

-- ===== color_aliases =====
ALTER TABLE color_aliases ENABLE ROW LEVEL SECURITY;

CREATE POLICY "active_users_read_color_aliases" ON color_aliases FOR SELECT
  USING (is_active_user());
CREATE POLICY "admin_order_dev_manage_color_aliases" ON color_aliases FOR ALL
  USING (get_user_role() IN ('admin','mk_order','coach_order','mk_dev','coach_dev'));

-- ===== suppliers =====
ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "active_users_read_suppliers" ON suppliers FOR SELECT
  USING (is_active_user() AND deleted_at IS NULL);
CREATE POLICY "admin_manage_suppliers" ON suppliers FOR ALL
  USING (get_user_role() = 'admin');

-- ===== factories =====
ALTER TABLE factories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "active_users_read_factories" ON factories FOR SELECT
  USING (is_active_user());
CREATE POLICY "admin_manage_factories" ON factories FOR ALL
  USING (get_user_role() = 'admin');

-- ===== seasons =====
ALTER TABLE seasons ENABLE ROW LEVEL SECURITY;

CREATE POLICY "active_users_read_seasons" ON seasons FOR SELECT
  USING (is_active_user());
CREATE POLICY "admin_manage_seasons" ON seasons FOR ALL
  USING (get_user_role() = 'admin');

-- ===== order_lines (핵심: 브랜드별 접근 제어) =====
ALTER TABLE order_lines ENABLE ROW LEVEL SECURITY;

-- admin/executive: 전체 접근
CREATE POLICY "admin_exec_all_orders" ON order_lines FOR ALL
  USING (get_user_role() IN ('admin','executive'));
-- mk_order: MK 브랜드만 CRUD
CREATE POLICY "mk_order_brand_filter" ON order_lines FOR ALL
  USING (get_user_role() = 'mk_order' AND brand = 'MK' AND deleted_at IS NULL);
-- coach_order: COACH/KS 브랜드만 CRUD
CREATE POLICY "coach_order_brand_filter" ON order_lines FOR ALL
  USING (get_user_role() = 'coach_order' AND brand IN ('COACH','KS') AND deleted_at IS NULL);
-- shipping/accounting: 전체 조회
CREATE POLICY "shipping_accounting_read_orders" ON order_lines FOR SELECT
  USING (get_user_role() IN ('shipping','accounting') AND deleted_at IS NULL);
-- 개발팀: 조회만
CREATE POLICY "dev_read_orders" ON order_lines FOR SELECT
  USING (get_user_role() IN ('mk_dev','coach_dev') AND deleted_at IS NULL);
-- factory_vn: 조회만
CREATE POLICY "factory_vn_read_orders" ON order_lines FOR SELECT
  USING (get_user_role() = 'factory_vn' AND deleted_at IS NULL);
-- viewer: 조회만
CREATE POLICY "viewer_read_orders" ON order_lines FOR SELECT
  USING (get_user_role() = 'viewer' AND deleted_at IS NULL);

-- ===== token_dictionary =====
ALTER TABLE token_dictionary ENABLE ROW LEVEL SECURITY;

CREATE POLICY "active_users_read_tokens" ON token_dictionary FOR SELECT
  USING (is_active_user());
CREATE POLICY "admin_manage_tokens" ON token_dictionary FOR ALL
  USING (get_user_role() = 'admin');

-- ===== audit_logs =====
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- admin만 감사 로그 조회 가능
CREATE POLICY "admin_read_audit" ON audit_logs FOR SELECT
  USING (get_user_role() = 'admin');
-- 트리거에서 SECURITY DEFINER로 INSERT하므로 별도 INSERT 정책 불필요

-- ===== i18n_terms =====
ALTER TABLE i18n_terms ENABLE ROW LEVEL SECURITY;

CREATE POLICY "all_read_i18n" ON i18n_terms FOR SELECT
  USING (true);  -- 모든 사용자 조회 가능 (다국어 렌더링용)
CREATE POLICY "admin_manage_i18n" ON i18n_terms FOR ALL
  USING (get_user_role() = 'admin');
```

### 시즌 마감 시 읽기 전용 처리

```sql
-- order_lines UPDATE 시 시즌 상태 확인
CREATE OR REPLACE FUNCTION check_season_not_closed()
RETURNS TRIGGER AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM seasons WHERE id = NEW.season_id AND status = 'CLOSED') THEN
    RAISE EXCEPTION 'Cannot modify data in a closed season';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER prevent_closed_season_edit
  BEFORE UPDATE ON order_lines
  FOR EACH ROW EXECUTE FUNCTION check_season_not_closed();
```

### 캐싱 전략 (Vercel KV)

#### 캐시 키 설계

```
cache:products                          → 전체 제품 목록 (TTL: 1시간)
cache:products:{id}                     → 개별 제품 상세 (TTL: 1시간)
cache:product-aliases:{product_id}      → 제품별 Alias 목록 (TTL: 30분)
cache:suppliers                         → 전체 업체 목록 (TTL: 1시간)
cache:factories                         → 전체 공장 목록 (TTL: 1시간)
cache:seasons:active                    → 활성 시즌 목록 (TTL: 1시간)
cache:colors:{brand}                    → 브랜드별 칼라 목록 (TTL: 1시간)
cache:token-dict                        → 전체 토큰 사전 (TTL: 1시간)
cache:token-dict:{category}             → 카테고리별 토큰 (TTL: 1시간)
cache:i18n:{locale}                     → 로케일별 전체 용어 (TTL: 1시간)
cache:weekly:{brand}:{season_id}:summary → 위클리 요약 (TTL: 5분)
cache:dashboard:executive               → CEO 대시보드 KPI (TTL: 5분)
cache:user-profile:{user_id}            → 사용자 프로필/권한 (TTL: 15분)
```

#### 캐시 무효화 패턴

```typescript
// packages/shared/src/utils/cache.ts

type CacheTag =
    | "products"
    | "colors"
    | "suppliers"
    | "factories"
    | "seasons"
    | "token-dict"
    | "i18n"
    | "weekly"
    | "user-profile";

async function invalidateCache(
    kv: VercelKV,
    tags: CacheTag[],
    params?: Record<string, string>,
) {
    const keysToDelete: string[] = [];
    for (const tag of tags) {
        switch (tag) {
            case "products":
                keysToDelete.push("cache:products");
                if (params?.id)
                    keysToDelete.push(`cache:products:${params.id}`);
                break;
            case "weekly":
                if (params?.brand && params?.seasonId) {
                    const pattern = `cache:weekly:${params.brand}:${params.seasonId}:*`;
                    const keys = await kv.keys(pattern);
                    keysToDelete.push(...keys);
                }
                keysToDelete.push("cache:dashboard:executive");
                break;
            // ... 기타 태그별 무효화
        }
    }
    if (keysToDelete.length > 0) await kv.del(...keysToDelete);
}
```

### Description 정규화 엔진 아키텍처

```mermaid
flowchart TD
    Input["입력: Description 텍스트<br/>예: '1.6mm DBLSD MK SIG MD / NEW NAPPA PU BACKING'"]

    subgraph "Step 1: 토큰 분해 (Tokenizer)"
        T1["공백/구분자 기준 분리"]
        T2["복합 토큰 인식<br/>(NAPPA PU → 단일 토큰)"]
    end

    subgraph "Step 2: 토큰 분류 (Classifier)"
        C1["Token Dictionary 조회<br/>(Vercel KV 캐시)"]
        C2["카테고리 매핑<br/>THICKNESS:1.6mm<br/>SIDED:DBLSD<br/>BRAND:MK<br/>TYPE:SIG<br/>QUALITY:MD<br/>BACKING:NAPPA_PU"]
    end

    subgraph "Step 3: 핵심 토큰 추출"
        E1["핵심 토큰 조합 생성<br/>{brand, type, quality, thickness, sided, backing}"]
    end

    subgraph "Step 4: Product 매칭"
        M1["DB 검색: 동일 핵심 토큰 조합"]
        M2["Confidence Score 계산"]
    end

    subgraph "Step 5: 결과 분기"
        R1["≥ 0.85: 자동 Alias 생성<br/>(verified=false)"]
        R2["0.70~0.85: 후보 목록 제시"]
        R3["< 0.70: 수동 처리 큐"]
    end

    Input --> T1 --> T2 --> C1 --> C2 --> E1 --> M1 --> M2
    M2 -->|"≥ 0.85"| R1
    M2 -->|"0.70~0.85"| R2
    M2 -->|"< 0.70"| R3
```

#### Confidence Score 계산 로직

```typescript
// packages/shared/src/utils/normalization.ts

interface TokenSet {
    brand?: string;
    productType?: string;
    quality?: string;
    thickness?: number;
    width?: number;
    sided?: "SINGLE" | "DOUBLE";
    backing?: string;
    pattern?: string;
}

function calculateConfidence(input: TokenSet, candidate: TokenSet): number {
    const weights = {
        brand: 0.2, // 브랜드 일치
        productType: 0.25, // 제품 유형 일치
        quality: 0.15, // 품질 등급 일치
        thickness: 0.15, // 두께 일치
        sided: 0.1, // 양면/단면 일치
        backing: 0.1, // 백킹 일치
        pattern: 0.05, // 패턴 일치
    };

    let score = 0;
    let totalWeight = 0;

    for (const [key, weight] of Object.entries(weights)) {
        const inputVal = input[key as keyof TokenSet];
        const candidateVal = candidate[key as keyof TokenSet];
        if (inputVal !== undefined && candidateVal !== undefined) {
            totalWeight += weight;
            if (inputVal === candidateVal) score += weight;
        }
    }

    return totalWeight > 0 ? score / totalWeight : 0;
}
```

### 위클리 마스터 테이블 설계

#### 가상 스크롤링 + 고정 열 구현

```typescript
// packages/ui/src/components/data-table/virtual-data-table.tsx

interface VirtualDataTableProps<T> {
    columns: ColumnDef<T>[];
    data: T[];
    totalRows: number;
    frozenColumnCount: number; // 좌측 고정 열 수 (기본: 4)
    rowHeight: number; // 행 높이 (기본: 28px, ERP 밀도)
    overscan: number; // 가상 스크롤 오버스캔 (기본: 10)
    onCellEdit: (rowId: string, field: string, value: unknown) => void;
    onLoadMore: (offset: number, limit: number) => Promise<T[]>;
    rowColorAccessor: (row: T) => "WHITE" | "ORANGE" | "GRAY";
}

// TanStack Table v8 + @tanstack/react-virtual 조합
// - useReactTable: 컬럼 정의, 필터, 정렬
// - useVirtualizer: 가상 스크롤 (29,000행 지원)
// - 고정 열: position: sticky + z-index 레이어링
```

#### 인라인 편집 UX

```typescript
// packages/ui/src/components/data-table/inline-edit-cell.tsx

interface InlineEditCellProps {
    value: unknown;
    field: string;
    rowId: string;
    type: "text" | "number" | "date" | "select" | "boolean";
    options?: { label: string; value: string }[]; // select 타입용
    requireConfirmation?: boolean; // quantity, price, status 필드
    onSave: (rowId: string, field: string, value: unknown) => Promise<void>;
}

// 키보드 단축키:
// - 셀 클릭 → 편집 모드 진입
// - Tab → 다음 셀로 이동
// - Enter → 저장 후 아래 셀로 이동
// - Esc → 편집 취소
// - Ctrl+S → 현재 셀 저장
```

#### MK 뷰 (32열) / Coach 뷰 (34열) 컬럼 정의

```typescript
// apps/web/src/lib/weekly-columns.ts

const mkColumns: ColumnDef<OrderLine>[] = [
    // 고정 열 (4개)
    { accessorKey: "supplier_name", header: "FACTORY NAME", frozen: true },
    { accessorKey: "po_number", header: "PO#", frozen: true },
    {
        accessorKey: "product_canonical_name",
        header: "MK ARTICLE NAME",
        frozen: true,
    },
    {
        accessorKey: "color_canonical_name",
        header: "MATERIAL COLOR",
        frozen: true,
    },
    // 수량 (자동 계산 포함)
    {
        accessorKey: "quantity",
        header: "Q'ty",
        editable: true,
        requireConfirmation: true,
    },
    {
        accessorKey: "shipped_quantity",
        header: "Actual ship Q'ty",
        editable: true,
    },
    { accessorKey: "open_quantity", header: "Open Q'ty", computed: true },
    { accessorKey: "unit", header: "UNIT", editable: true },
    // 납기
    {
        accessorKey: "supplier_requested_etd",
        header: "업체 납기",
        editable: true,
        type: "date",
    },
    {
        accessorKey: "factory_confirmed_etd",
        header: "공장 납기",
        editable: true,
        type: "date",
    },
    {
        accessorKey: "actual_ship_date",
        header: "ACTUAL ETD",
        editable: true,
        type: "date",
    },
    // 가격
    {
        accessorKey: "selling_price",
        header: "Selling Unit Price",
        editable: true,
        requireConfirmation: true,
    },
    { accessorKey: "selling_total", header: "Selling Total", computed: true },
    {
        accessorKey: "buying_price",
        header: "Buying Unit Price",
        editable: true,
        requireConfirmation: true,
    },
    { accessorKey: "buying_total", header: "Buying Total", computed: true },
    // ... 나머지 17열
];

const coachColumns: ColumnDef<OrderLine>[] = [
    // MK와 유사하나 Coach 전용 필드 추가:
    // coach_t_code (CM#), base_price, tooling_cost, surcharge, final_price,
    // plan_month, plan_stage, intro_blanket_details, item_code, order_priority, lead_time
];
```

### i18n 아키텍처

```typescript
// packages/shared/src/utils/i18n.ts

type Locale = "ko" | "en" | "vi";

// Server Component에서 i18n 용어 로드
async function getTranslations(
    locale: Locale,
): Promise<Record<string, string>> {
    // 1. Vercel KV 캐시 확인: cache:i18n:{locale}
    // 2. 캐시 미스 → Supabase i18n_terms 테이블 조회
    // 3. 결과 캐싱 (TTL: 1시간)
    // 4. { 'order.status.pending': '대기', ... } 형태 반환
}

// Client Component용 훅
function useTranslation() {
    // React Context에서 현재 locale + translations 접근
    // t('order.status.pending') → '대기'
}

// 관리자 용어 수정 시 캐시 무효화
async function updateTerm(
    termKey: string,
    translations: Partial<Record<Locale, string>>,
) {
    // 1. Supabase UPDATE
    // 2. 변경된 locale의 캐시 무효화: cache:i18n:{locale}
}
```

## 에러 처리

### 에러 응답 표준 형식

```typescript
// packages/shared/src/types/errors.ts

interface ActionResult<T = void> {
    success: boolean;
    data?: T;
    error?: {
        code: ErrorCode;
        message: string;
        details?: Record<string, string[]>; // 필드별 검증 에러
    };
}

type ErrorCode =
    | "VALIDATION_ERROR" // Zod 스키마 검증 실패
    | "UNAUTHORIZED" // 미인증
    | "FORBIDDEN" // 권한 부족
    | "NOT_FOUND" // 리소스 없음
    | "CONFLICT" // 낙관적 잠금 충돌
    | "SEASON_CLOSED" // 마감된 시즌 수정 시도
    | "DUPLICATE" // 중복 데이터 (unique 제약 위반)
    | "RATE_LIMITED" // Rate Limit 초과
    | "PENDING_APPROVAL" // 승인 대기 중 로그인 시도
    | "INTERNAL_ERROR"; // 서버 내부 오류
```

### 에러 처리 계층

| 계층            | 에러 유형               | 처리 방식                                 |
| --------------- | ----------------------- | ----------------------------------------- |
| Edge Middleware | Rate Limit 초과, 미인증 | 429/401 응답, 로그 기록                   |
| Server Action   | Zod 검증 실패           | VALIDATION_ERROR 반환, 필드별 에러 메시지 |
| Server Action   | RLS 위반                | FORBIDDEN 반환, audit_logs 기록           |
| Server Action   | Optimistic Lock 충돌    | CONFLICT 반환, 최신 데이터 포함           |
| Server Action   | 시즌 마감 수정 시도     | SEASON_CLOSED 반환                        |
| DB Trigger      | Unique 제약 위반        | DUPLICATE 반환                            |
| Supabase Client | 네트워크 오류           | 재시도 (3회) 후 INTERNAL_ERROR            |
| Vercel KV       | 캐시 장애               | Graceful degradation → DB 직접 조회       |
| AI API          | LLM 호출 실패           | 수동 처리 큐로 폴백                       |

### 클라이언트 에러 표시

```typescript
// apps/web/src/hooks/use-action.ts

function useAction<T>(action: (...args: any[]) => Promise<ActionResult<T>>) {
    // 1. 로딩 상태 관리
    // 2. 성공 시 → toast.success() + 데이터 갱신
    // 3. VALIDATION_ERROR → 폼 필드별 에러 표시
    // 4. CONFLICT → "다른 사용자가 수정했습니다. 새로고침하시겠습니까?" 다이얼로그
    // 5. SEASON_CLOSED → "마감된 시즌의 데이터는 수정할 수 없습니다" toast.warning()
    // 6. FORBIDDEN → "접근 권한이 없습니다" toast.error()
    // 7. INTERNAL_ERROR → "서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요" toast.error()
}
```

### Vercel KV 장애 대응

```typescript
// packages/shared/src/utils/cache.ts

async function getCachedOrFetch<T>(
    kv: VercelKV,
    key: string,
    fetcher: () => Promise<T>,
    ttl: number,
): Promise<T> {
    try {
        const cached = await kv.get<T>(key);
        if (cached) return cached;
    } catch {
        // KV 장애 시 무시하고 DB에서 직접 조회
    }

    const data = await fetcher();

    try {
        await kv.set(key, data, { ex: ttl });
    } catch {
        // 캐시 저장 실패 시 무시 (다음 요청에서 재시도)
    }

    return data;
}
```

## CI 파이프라인

```yaml
# .github/workflows/ci.yml
name: CI
on: [push, pull_request]
jobs:
    test:
        runs-on: ubuntu-latest
        steps:
            - uses: actions/checkout@v4
            - uses: actions/setup-node@v4
              with:
                  node-version-file: ".nvmrc"
                  cache: "npm"
            - run: npm ci
            - run: npm run lint # ESLint
            - run: npm run typecheck # TypeScript 타입 체크
            - run: npm run build # Next.js 빌드 체크
```

### 수동 배포 워크플로우 (GitHub Actions → Vercel)

GitHub Actions의 `workflow_dispatch`를 사용하여, 버전명을 입력하고 버튼을 눌러 배포하는 방식.

```yaml
# .github/workflows/deploy.yml
name: Deploy to Vercel

on:
    workflow_dispatch:
        inputs:
            version:
                description: "배포 버전 (예: v1.0.0, v1.1.0-beta.1)"
                required: true
                type: string
            environment:
                description: "배포 환경"
                required: true
                default: "production"
                type: choice
                options:
                    - production
                    - preview

env:
    VERCEL_ORG_ID: ${{ secrets.VERCEL_ORG_ID }}
    VERCEL_PROJECT_ID: ${{ secrets.VERCEL_PROJECT_ID }}

jobs:
    validate:
        name: 검증
        runs-on: ubuntu-latest
        steps:
            - uses: actions/checkout@v4
            - uses: actions/setup-node@v4
              with:
                  node-version-file: ".nvmrc"
                  cache: "npm"
            - run: npm ci
            - run: npm run lint
            - run: npm run typecheck
            - run: npm run build

    deploy:
        name: 배포 (${{ github.event.inputs.environment }})
        needs: validate
        runs-on: ubuntu-latest
        environment: ${{ github.event.inputs.environment }}
        steps:
            - uses: actions/checkout@v4
            - uses: actions/setup-node@v4
              with:
                  node-version-file: ".nvmrc"
                  cache: "npm"
            - run: npm ci

            - name: Install Vercel CLI
              run: npm install -g vercel

            - name: Pull Vercel Environment
              run: vercel pull --yes --environment=${{ github.event.inputs.environment }} --token=${{ secrets.VERCEL_TOKEN }}

            - name: Build
              run: vercel build ${{ github.event.inputs.environment == 'production' && '--prod' || '' }} --token=${{ secrets.VERCEL_TOKEN }}

            - name: Deploy
              id: deploy
              run: |
                  URL=$(vercel deploy --prebuilt ${{ github.event.inputs.environment == 'production' && '--prod' || '' }} --token=${{ secrets.VERCEL_TOKEN }})
                  echo "deploy_url=$URL" >> $GITHUB_OUTPUT

            - name: Git Tag
              run: |
                  git config user.name "github-actions[bot]"
                  git config user.email "github-actions[bot]@users.noreply.github.com"
                  git tag -a "${{ github.event.inputs.version }}" -m "Release ${{ github.event.inputs.version }}"
                  git push origin "${{ github.event.inputs.version }}"

            - name: 배포 완료 Summary
              run: |
                  echo "## 배포 완료 ✅" >> $GITHUB_STEP_SUMMARY
                  echo "- **버전**: ${{ github.event.inputs.version }}" >> $GITHUB_STEP_SUMMARY
                  echo "- **환경**: ${{ github.event.inputs.environment }}" >> $GITHUB_STEP_SUMMARY
                  echo "- **URL**: ${{ steps.deploy.outputs.deploy_url }}" >> $GITHUB_STEP_SUMMARY
                  echo "- **배포자**: ${{ github.actor }}" >> $GITHUB_STEP_SUMMARY
                  echo "- **시간**: $(date -u '+%Y-%m-%d %H:%M:%S UTC')" >> $GITHUB_STEP_SUMMARY
```

#### 배포 프로세스 흐름

```mermaid
sequenceDiagram
    participant Dev as 개발자
    participant GH as GitHub Actions
    participant Vercel as Vercel

    Dev->>GH: workflow_dispatch<br/>(버전: v1.0.0, 환경: production)
    GH->>GH: 검증 (lint → typecheck → test → build)
    alt 검증 실패
        GH-->>Dev: ❌ 검증 실패 알림
    else 검증 성공
        GH->>Vercel: vercel pull (환경 변수)
        GH->>Vercel: vercel build --prod
        GH->>Vercel: vercel deploy --prebuilt --prod
        Vercel-->>GH: 배포 URL
        GH->>GH: git tag v1.0.0
        GH-->>Dev: ✅ 배포 완료 Summary
    end
```

#### 필요한 GitHub Secrets

| Secret              | 설명                                                      |
| ------------------- | --------------------------------------------------------- |
| `VERCEL_TOKEN`      | Vercel API 토큰 (Settings → Tokens)                       |
| `VERCEL_ORG_ID`     | Vercel 조직 ID (`.vercel/project.json` 또는 대시보드)     |
| `VERCEL_PROJECT_ID` | Vercel 프로젝트 ID (`.vercel/project.json` 또는 대시보드) |
