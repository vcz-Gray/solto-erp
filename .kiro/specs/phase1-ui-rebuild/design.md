# Design Document — Phase 1 UI 전면 재구축

## Overview

솔토 ERP Phase 1 UI 전면 재구축은 기존 스캐폴딩 수준의 raw HTML+Tailwind 구현을 폐기하고, shadcn/ui 기반 컴포넌트 시스템 위에 전체 UI를 재구현하는 프로젝트이다.

### 핵심 목표

- packages/ui에 shadcn/ui 기반 공유 컴포넌트 라이브러리 구축
- Supabase Auth 연동 인증/인가 (로그인, 회원가입, 관리자 승인, 세션/라우트 보호)
- shadcn/ui Sidebar + Sheet 기반 반응형 레이아웃
- 마스터 데이터 5종 CRUD (Product, Color, Supplier, Factory, Season)
- MK+Coach 위클리 통합 페이지 (브랜드 탭, 가상 스크롤, 인라인 편집)
- Description 정규화 UI (토큰 사전, 매칭 큐, 통계)
- 대시보드 (KPI 카드 + 최근 활동)
- 공통 UI/UX 패턴 (Toast, Confirmation Dialog, Skeleton, 빈 상태 등)

### 기술 스택

- **프론트엔드**: Next.js 14+ (App Router) + Tailwind CSS + shadcn/ui
- **상태/폼**: React Hook Form + Zod (기존 스키마 활용)
- **테이블**: TanStack Table v8 + @tanstack/react-virtual
- **백엔드**: Supabase (PostgreSQL + Auth + RLS) — Server Actions
- **패키지**: Turborepo 모노레포 (npm workspaces)
- **배포**: Vercel + GitHub Actions

### 설계 원칙

1. **기존 인프라 보존**: packages/shared, packages/supabase, supabase/migrations 14개 파일 그대로 유지
2. **packages/ui 재구축**: shadcn/ui CLI로 컴포넌트 설치, cn() 유틸리티 제공
3. **apps/web 재구현**: 모든 페이지, 컴포넌트, Server Actions 재작성
4. **데이터 밀도 우선**: ERP 특성에 맞게 컴팩트한 패딩/폰트, 여백 최소화
5. **한국어 기본**: 모든 UI 텍스트 한국어

## Architecture

### 전체 아키텍처

```mermaid
graph TB
    subgraph "apps/web (Next.js 14 App Router)"
        MW[Middleware<br/>세션 검증 + RBAC]
        subgraph "Pages"
            AUTH["(auth)<br/>login / register / pending"]
            DASH["dashboard<br/>KPI + 최근 활동"]
            MASTER["master/*<br/>5종 CRUD"]
            WEEKLY["weekly<br/>MK+Coach 통합"]
            NORM["normalization/*<br/>사전/큐/통계"]
            ADMIN["admin/*<br/>사용자 관리"]
        end
        SA[Server Actions<br/>auth / master / weekly / normalization]
        COMP[Components<br/>Layout / Forms / Tables / Dialogs]
    end

    subgraph "packages/ui"
        SHADCN[shadcn/ui 컴포넌트<br/>Button, Table, Dialog, Sidebar...]
        CN[cn() 유틸리티]
        THEME[Tailwind CSS 변수 테마]
    end

    subgraph "packages/shared"
        TYPES[Types<br/>master-data, weekly, normalization]
        SCHEMAS[Zod Schemas<br/>product, color, supplier, auth, token...]
        CONST[Constants<br/>BRANDS, ROLES, CACHE_KEYS...]
        UTILS[Utils<br/>normalization, calculations, cache]
    end

    subgraph "packages/supabase"
        SC[Server Client]
        MC[Middleware Client]
        DBTYPES[Database Types]
    end

    subgraph "Supabase"
        PGDB[(PostgreSQL)]
        SAUTH[Auth]
        RLS[RLS Policies]
    end

    MW --> AUTH
    MW --> DASH
    MW --> MASTER
    MW --> WEEKLY
    MW --> NORM
    MW --> ADMIN
    SA --> SC
    SC --> PGDB
    MC --> SAUTH
    COMP --> SHADCN
    SA --> SCHEMAS
    SA --> TYPES
```

### 라우트 구조

```
apps/web/src/app/
├── (auth)/                    # Auth 그룹 (사이드바 없음)
│   ├── login/page.tsx
│   ├── register/page.tsx
│   └── pending/page.tsx
├── (protected)/               # 보호된 라우트 그룹 (사이드바 레이아웃)
│   ├── layout.tsx             # SidebarProvider + AppSidebar + 메인 콘텐츠
│   ├── page.tsx               # 대시보드 (기본 랜딩)
│   ├── master/
│   │   ├── products/page.tsx
│   │   ├── colors/page.tsx
│   │   ├── suppliers/page.tsx
│   │   ├── factories/page.tsx
│   │   └── seasons/page.tsx
│   ├── weekly/page.tsx        # MK+Coach 통합 (브랜드 탭)
│   ├── normalization/
│   │   ├── dictionary/page.tsx
│   │   ├── queue/page.tsx
│   │   └── stats/page.tsx
│   └── admin/
│       └── users/page.tsx
├── layout.tsx                 # Root Layout (html, body, Toaster)
├── globals.css                # Tailwind + shadcn/ui CSS 변수
└── not-found.tsx              # 404
```

### 데이터 흐름

```mermaid
sequenceDiagram
    participant U as 사용자 (브라우저)
    participant P as Next.js Page (RSC)
    participant SA as Server Action
    participant SB as Supabase Client
    participant DB as PostgreSQL + RLS

    U->>P: 페이지 요청
    P->>SB: 데이터 조회 (RSC에서 직접)
    SB->>DB: SELECT (RLS 적용)
    DB-->>SB: 결과
    SB-->>P: 데이터
    P-->>U: HTML 렌더링

    U->>SA: 폼 제출 / 인라인 편집
    SA->>SB: INSERT/UPDATE/DELETE
    SB->>DB: 쿼리 (RLS 적용)
    DB-->>SB: 결과
    SB-->>SA: 성공/실패
    SA-->>U: revalidatePath + Toast
```

## Components and Interfaces

### 1. packages/ui — shadcn/ui 컴포넌트 라이브러리

#### 컴포넌트 목록

| 컴포넌트       | 용도                 | 비고                                                                 |
| -------------- | -------------------- | -------------------------------------------------------------------- |
| Button         | 모든 액션 버튼       | variant: default/destructive/outline/ghost/link, size: sm/default/lg |
| Input          | 텍스트 입력          | 검색, 폼 필드                                                        |
| Label          | 폼 라벨              |                                                                      |
| Select         | 드롭다운 선택        | 브랜드, 상태, 카테고리 필터                                          |
| Dialog         | 모달 폼              | 생성/수정 폼                                                         |
| AlertDialog    | 확인 다이얼로그      | 삭제, 상태 변경 확인                                                 |
| Table          | 데이터 테이블        | 마스터 데이터, 토큰 사전, 매칭 큐                                    |
| Card           | 카드 레이아웃        | KPI, 통계, 로그인/회원가입 폼                                        |
| Badge          | 상태 뱃지            | ACTIVE/INACTIVE, 브랜드 표시                                         |
| Toast (Sonner) | 알림                 | 성공/실패/경고                                                       |
| Sidebar        | 좌측 네비게이션      | collapsible, 메뉴 그룹                                               |
| Sheet          | 모바일 슬라이드 메뉴 | 768px 미만                                                           |
| Tabs           | 탭 전환              | 위클리 브랜드 탭                                                     |
| DropdownMenu   | 컨텍스트 메뉴        | 행 액션 (편집/삭제)                                                  |
| Separator      | 구분선               |                                                                      |
| Skeleton       | 로딩 상태            | 테이블, 카드                                                         |
| ScrollArea     | 스크롤 영역          | 사이드바, 긴 목록                                                    |
| Tooltip        | 툴팁                 | 아이콘 버튼 설명                                                     |
| Popover        | 팝오버               | 필터 패널                                                            |
| Command        | 검색 커맨드          | 제품 검색 Dialog                                                     |
| Pagination     | 페이지네이션         | 마스터 데이터 테이블                                                 |

#### cn() 유틸리티

```typescript
// packages/ui/src/lib/utils.ts
import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}
```

#### 테마 설정 (CSS Custom Properties)

```css
/* 라이트 모드 기본, 다크 모드 지원 */
:root {
    --background: 0 0% 100%;
    --foreground: 222.2 84% 4.9%;
    --primary: 222.2 47.4% 11.2%;
    --primary-foreground: 210 40% 98%;
    /* ERP 컴팩트 설정 */
    --table-cell-padding: 6px 8px;
    --base-font-size: 14px;
}
```

#### 패키지 구조

```
packages/ui/
├── src/
│   ├── components/ui/        # shadcn/ui 컴포넌트 (CLI 설치)
│   │   ├── button.tsx
│   │   ├── input.tsx
│   │   ├── table.tsx
│   │   ├── dialog.tsx
│   │   ├── alert-dialog.tsx
│   │   ├── sidebar.tsx
│   │   ├── sheet.tsx
│   │   ├── tabs.tsx
│   │   ├── card.tsx
│   │   ├── badge.tsx
│   │   ├── select.tsx
│   │   ├── label.tsx
│   │   ├── dropdown-menu.tsx
│   │   ├── separator.tsx
│   │   ├── skeleton.tsx
│   │   ├── scroll-area.tsx
│   │   ├── tooltip.tsx
│   │   ├── popover.tsx
│   │   ├── command.tsx
│   │   ├── pagination.tsx
│   │   └── sonner.tsx         # Toast (Sonner)
│   ├── lib/
│   │   └── utils.ts           # cn() 유틸리티
│   └── index.ts               # 모든 컴포넌트 re-export
├── package.json
├── tsconfig.json
└── tailwind.config.ts
```

### 2. apps/web — 주요 컴포넌트 인터페이스

#### 2.1 레이아웃 컴포넌트

```typescript
// AppSidebar — shadcn/ui Sidebar 기반
interface AppSidebarProps {
    user: { name: string; role: string; email: string };
}

// 메뉴 구조
interface SidebarMenuItem {
    title: string;
    icon: LucideIcon;
    href: string;
    roles?: string[]; // 표시 허용 역할 (없으면 전체)
    children?: SidebarMenuItem[];
}

// Breadcrumb
interface BreadcrumbItem {
    label: string;
    href?: string;
}
```

#### 2.2 마스터 데이터 공통 패턴

5종 마스터 데이터(Product, Color, Supplier, Factory, Season)는 동일한 CRUD 패턴을 따른다:

```typescript
// 공통 테이블 Props
interface DataTableProps<T> {
    data: T[];
    columns: ColumnDef<T>[];
    searchPlaceholder?: string;
    filters?: FilterConfig[];
    pagination?: { page: number; pageSize: number; total: number };
    onPageChange?: (page: number) => void;
    onPageSizeChange?: (size: number) => void;
}

// 공통 필터 설정
interface FilterConfig {
    key: string;
    label: string;
    options: { value: string; label: string }[];
}

// 공통 CRUD Dialog Props
interface CrudDialogProps<TCreate, TUpdate> {
    mode: 'create' | 'edit';
    open: boolean;
    onOpenChange: (open: boolean) => void;
    defaultValues?: Partial<TUpdate>;
    onSubmit: (data: TCreate | TUpdate) => Promise<void>;
}
```

#### 2.3 위클리 컴포넌트

```typescript
// 위클리 통합 페이지
interface WeeklyPageProps {
    initialBrand: 'MK' | 'COACH';
}

// 가상 스크롤 테이블
interface VirtualTableProps {
    data: OrderLine[];
    columns: ColumnDef<OrderLine>[];
    frozenColumns: string[]; // 고정 열 키
    rowHeight: number; // 행 높이 (px)
    onCellEdit: (rowId: string, field: string, value: unknown) => Promise<void>;
}

// 인라인 편집 셀
interface EditableCellProps {
    value: unknown;
    field: string;
    rowId: string;
    type: 'text' | 'number' | 'date' | 'select';
    options?: { value: string; label: string }[]; // select 타입용
    onSave: (value: unknown) => Promise<void>;
}

// 행 색상 매핑
const ROW_COLOR_MAP: Record<RowColor, string> = {
    WHITE: 'bg-white',
    ORANGE: 'bg-orange-50',
    GRAY: 'bg-gray-100 text-gray-400',
};
```

#### 2.4 정규화 컴포넌트

```typescript
// 매칭 큐 항목 액션
interface MatchQueueActions {
    onApprove: (aliasId: string) => Promise<void>;
    onReject: (aliasId: string) => Promise<void>;
    onReassign: (aliasId: string, newProductId: string) => Promise<void>;
}

// 제품 검색 Dialog (Command 기반)
interface ProductSearchDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSelect: (product: Product) => void;
}
```

### 3. Server Actions 인터페이스

```typescript
// apps/web/src/actions/auth.ts
export async function loginAction(formData: FormData): Promise<ActionResult>;
export async function registerAction(formData: FormData): Promise<ActionResult>;
export async function logoutAction(): Promise<void>;
export async function approveUserAction(userId: string, role: string): Promise<ActionResult>;
export async function rejectUserAction(userId: string, reason: string): Promise<ActionResult>;
export async function resetPasswordAction(email: string): Promise<ActionResult>;

// apps/web/src/actions/master.ts (5종 공통 패턴)
export async function createProduct(data: ProductCreateSchema): Promise<ActionResult>;
export async function updateProduct(id: string, data: ProductUpdateSchema): Promise<ActionResult>;
export async function deleteProduct(id: string): Promise<ActionResult>;
// Color, Supplier, Factory, Season도 동일 패턴

// apps/web/src/actions/weekly.ts
export async function updateOrderLine(
    id: string,
    data: OrderLineUpdateSchema,
): Promise<ActionResult>;
export async function getOrderLines(filters: OrderLineFilters): Promise<OrderLine[]>;

// apps/web/src/actions/normalization.ts
export async function createToken(data: TokenCreateSchema): Promise<ActionResult>;
export async function updateToken(id: string, data: TokenUpdateSchema): Promise<ActionResult>;
export async function deleteToken(id: string): Promise<ActionResult>;
export async function approveAlias(aliasId: string): Promise<ActionResult>;
export async function rejectAlias(aliasId: string): Promise<ActionResult>;
export async function reassignAlias(aliasId: string, productId: string): Promise<ActionResult>;

// 공통 결과 타입
interface ActionResult {
    success: boolean;
    error?: string;
    data?: unknown;
}
```

### 4. 공통 UI 패턴 컴포넌트

```typescript
// 확인 다이얼로그 (AlertDialog 래퍼)
interface ConfirmDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    description: string;
    confirmLabel?: string; // 기본: "확인"
    cancelLabel?: string; // 기본: "취소"
    variant?: 'default' | 'destructive';
    onConfirm: () => Promise<void>;
    loading?: boolean;
}

// 빈 상태
interface EmptyStateProps {
    icon?: LucideIcon;
    title: string;
    description?: string;
    actionLabel?: string;
    onAction?: () => void;
}

// 에러 상태
interface ErrorStateProps {
    message: string;
    onRetry?: () => void;
}

// 로딩 버튼
interface LoadingButtonProps extends ButtonProps {
    loading?: boolean;
}

// 통화 포맷
function formatCurrency(amount: number, currency: 'KRW' | 'USD'): string;
```

## Data Models

### 기존 데이터 모델 (보존)

기존 packages/shared/src/types/와 supabase/migrations/에 정의된 데이터 모델을 그대로 활용한다. 새로운 테이블이나 마이그레이션은 추가하지 않는다.

#### 핵심 엔티티 (기존)

| 엔티티       | 테이블           | 타입 파일        | 스키마 파일          |
| ------------ | ---------------- | ---------------- | -------------------- |
| Product      | products         | master-data.ts   | product.schema.ts    |
| ProductAlias | product_aliases  | master-data.ts   | —                    |
| Color        | colors           | master-data.ts   | color.schema.ts      |
| ColorAlias   | color_aliases    | master-data.ts   | —                    |
| Supplier     | suppliers        | master-data.ts   | supplier.schema.ts   |
| Factory      | factories        | master-data.ts   | —                    |
| Season       | seasons          | master-data.ts   | —                    |
| OrderLine    | order_lines      | weekly.ts        | order-line.schema.ts |
| Token        | token_dictionary | normalization.ts | token.schema.ts      |
| UserProfile  | user_profiles    | —                | auth.schema.ts       |

#### 파생 필드 (DB GENERATED ALWAYS AS)

- `order_lines.open_quantity` = quantity - shipped_quantity
- `order_lines.selling_total` = quantity × selling_price
- `order_lines.buying_total` = quantity × buying_price

#### RLS 정책 (기존)

- 모든 테이블에 RLS 활성화
- `get_user_role()` / `is_active_user()` 헬퍼 함수
- 역할별 CRUD 권한 분리 (admin 전체, 팀별 브랜드 필터)
- `deleted_at IS NULL` 조건으로 soft delete 필터링

### 추가 필요 스키마 (packages/shared 확장)

#### Factory 생성/수정 스키마 (신규)

```typescript
// packages/shared/src/schemas/factory.schema.ts
export const factoryCreateSchema = z.object({
    name: z.string().min(1, '공장명을 입력하세요').max(100),
    location: z.string().min(1, '위치를 입력하세요').max(200),
    country: z.string().min(1, '국가를 입력하세요').max(50),
    factory_type: z.enum(['원단', '전사지', '가공']),
    capacity_monthly: z.number().int().positive().optional().nullable(),
    specialties: z.array(z.string()).default([]),
});

export const factoryUpdateSchema = factoryCreateSchema.partial().extend({
    status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
});
```

#### Season 생성/수정 스키마 (신규)

```typescript
// packages/shared/src/schemas/season.schema.ts
export const seasonCreateSchema = z.object({
    code: z.string().min(1, '시즌코드를 입력하세요').max(20),
    brand: z.enum(['MK', 'COACH', 'KS']),
    year: z.number().int().min(2020).max(2099),
    season_type: z.enum(['Spring', 'Fall', 'Trans', 'Resort', 'Holiday']),
    fy_code: z.string().max(20).optional().nullable(),
});

export const seasonUpdateSchema = seasonCreateSchema.partial().extend({
    status: z.enum(['ACTIVE', 'CLOSED']).optional(),
});
```

#### Auth 타입 (신규 — UserProfile 타입)

```typescript
// packages/shared/src/types/auth.ts
export const USER_ROLES = [
    'admin',
    'executive',
    'mk_order',
    'coach_order',
    'mk_dev',
    'coach_dev',
    'shipping',
    'accounting',
    'factory_vn',
    'viewer',
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export interface UserProfile {
    id: string;
    full_name: string;
    role: UserRole;
    team: string | null;
    position: string | null;
    email: string;
    phone: string | null;
    is_active: boolean;
    requested_role: string | null;
    rejection_reason: string | null;
    last_login_at: string | null;
    created_at: string;
    updated_at: string;
}
```

### 페이지별 데이터 요구사항

| 페이지      | 조회 데이터                                                                              | 쓰기 액션                   |
| ----------- | ---------------------------------------------------------------------------------------- | --------------------------- |
| 대시보드    | seasons(count), order_lines(집계), product_aliases(미확인 count), order_lines(최근 10건) | —                           |
| 제품 관리   | products (페이지네이션, 필터, 정렬)                                                      | create, update, soft delete |
| 칼라 관리   | colors (페이지네이션, 필터, 정렬)                                                        | create, update, soft delete |
| 업체 관리   | suppliers (페이지네이션, 필터, 정렬)                                                     | create, update, soft delete |
| 공장 관리   | factories (페이지네이션, 필터, 정렬)                                                     | create, update, soft delete |
| 시즌 관리   | seasons (페이지네이션, 필터, 정렬)                                                       | create, update, status 변경 |
| 위클리      | order_lines (가상 스크롤, 필터, 정렬)                                                    | 인라인 셀 업데이트          |
| 토큰 사전   | token_dictionary (페이지네이션, 필터, 정렬)                                              | create, update, delete      |
| 매칭 큐     | product_aliases (미확인, 필터)                                                           | approve, reject, reassign   |
| 정규화 통계 | product_aliases(집계), token_dictionary(집계)                                            | —                           |
| 사용자 관리 | user_profiles (Pending 목록)                                                             | approve, reject             |

## Correctness Properties

_A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees._

### Property 1: Zod 스키마 유효성 검사 — 유효 입력 수용, 무효 입력 거부

_For any_ 입력 데이터에 대해, 각 Zod 스키마(loginSchema, registerSchema, productCreateSchema, colorCreateSchema, supplierCreateSchema, factoryCreateSchema, seasonCreateSchema, tokenCreateSchema)는 유효한 입력을 수용하고 무효한 입력을 거부해야 한다. 구체적으로:

- registerSchema: 이름 2자 미만, 이메일 형식 불일치, 비밀번호 8자 미만 또는 영문/숫자 미포함, 역할 미선택 시 거부
- productCreateSchema: internal_code 또는 canonical_name 빈 문자열 시 거부
- colorCreateSchema: p_code가 PXXXXX 형식이 아닌 경우 거부
- supplierCreateSchema: brand_domain이 빈 배열이어도 수용 (기본값)

**Validates: Requirements 2.6, 3.3, 6.7, 7.4, 8.4, 9.4, 10.4, 12.4**

### Property 2: 마스터 데이터 검색 필터링 — 결과 일관성

_For any_ 마스터 데이터 목록(제품, 칼라, 업체, 공장, 시즌, 토큰)과 _for any_ 검색어 및 필터 조합에 대해, 반환된 모든 항목은 해당 검색어를 지정된 필드에 포함하고, 모든 활성 필터 조건을 만족해야 한다.

**Validates: Requirements 6.2, 6.3, 7.2, 8.2, 9.2, 10.2, 12.2**

### Property 3: 마스터 데이터 정렬 및 페이지네이션

_For any_ 마스터 데이터 목록과 _for any_ 정렬 컬럼/방향 및 페이지 크기(20/50/100)에 대해:

- 정렬: 반환된 목록의 인접한 두 항목은 지정된 컬럼과 방향에 따라 올바른 순서여야 한다
- 페이지네이션: 반환된 항목 수는 pageSize 이하여야 하고, 전체 항목 수는 필터링된 총 개수와 일치해야 한다

**Validates: Requirements 6.4, 6.5, 7.2, 8.2, 9.2, 10.2, 12.2**

### Property 4: Soft Delete 불변성

_For any_ 마스터 데이터 항목(제품, 칼라, 업체, 공장)에 대해, 삭제 수행 후 해당 항목의 deleted_at 필드는 null이 아닌 타임스탬프여야 하며, 이후 일반 목록 조회에서 해당 항목이 반환되지 않아야 한다.

**Validates: Requirements 6.9, 7.5, 8.5, 9.5**

### Property 5: 사용자 승인/거부 워크플로우 상태 전환

_For any_ Pending_User에 대해:

- 승인 시: is_active가 true로, role이 지정된 값으로 변경되어야 한다
- 거부 시: rejection_reason이 입력된 사유 문자열과 일치해야 한다
- 승인/거부 후 원래 상태(is_active=false)로 돌아가지 않아야 한다

**Validates: Requirements 3.7, 3.8**

### Property 6: 라우트 보호 — 미인증 사용자 리다이렉트

_For any_ 보호된 라우트 경로에 대해, 세션이 없는 요청은 로그인 페이지로 리다이렉트되어야 한다.

**Validates: Requirements 4.1**

### Property 7: 역할 기반 접근 제어 (RBAC)

_For any_ 사용자 역할과 _for any_ 라우트 경로에 대해, ROLE_ROUTES 매핑에 해당 경로가 포함되지 않은 역할의 사용자는 403 응답을 받아야 한다.

**Validates: Requirements 4.2**

### Property 8: 역할 기반 사이드바 메뉴 필터링

_For any_ 사용자 역할에 대해, 사이드바에 표시되는 메뉴 항목은 해당 역할의 허용 목록에 포함된 항목만이어야 한다. 특히 admin 역할이 아닌 사용자에게는 관리자 메뉴가 표시되지 않아야 한다.

**Validates: Requirements 5.9**

### Property 9: 시즌 CLOSED 상태 편집 잠금

_For any_ 시즌에 대해, status가 CLOSED로 변경된 후에는 해당 시즌의 데이터 편집 요청이 거부되어야 한다.

**Validates: Requirements 10.5**

### Property 10: 위클리 Row_Color 매핑

_For any_ OrderLine에 대해, row_color 값(WHITE/ORANGE/GRAY)은 해당하는 CSS 클래스(bg-white/bg-orange-50/bg-gray-100)로 정확히 매핑되어야 한다.

**Validates: Requirements 11.7**

### Property 11: 위클리 필터/검색 결과 일관성

_For any_ 필터 조합(업체, 시즌, 상태, 납기 범위)과 _for any_ 검색 키워드에 대해, 반환된 모든 OrderLine은 모든 활성 필터 조건을 만족하고, 검색 키워드가 하나 이상의 컬럼에 포함되어야 한다.

**Validates: Requirements 11.8, 11.9, 11.12**

### Property 12: 위클리 자동 계산 불변성

_For any_ OrderLine에 대해:

- open_quantity는 항상 quantity - shipped_quantity와 같아야 한다
- selling_total은 항상 quantity × selling_price와 같아야 한다 (selling_price가 null이 아닌 경우)
- buying_total은 항상 quantity × buying_price와 같아야 한다 (buying_price가 null이 아닌 경우)

**Validates: Requirements 11.10**

### Property 13: Alias 승인/거부 워크플로우

_For any_ 미확인 ProductAlias에 대해:

- 승인 시: verified가 true로, verified_by가 현재 사용자 ID로 설정되어야 한다
- 거부 시: 해당 alias가 목록에서 제거되거나 비활성화되어야 한다

**Validates: Requirements 13.3, 13.4**

### Property 14: 매칭 큐 신뢰도 필터

_For any_ 신뢰도 범위 필터(0.85 이상 / 0.70~0.85 / 0.70 미만)에 대해, 반환된 모든 ProductAlias의 confidence 값은 해당 범위 내에 있어야 한다.

**Validates: Requirements 13.2**

### Property 15: 정규화 통계 집계 정확성

_For any_ ProductAlias 집합과 Token 집합에 대해:

- 전체 Alias 수 = 확인 완료 수 + 미확인 수
- 평균 신뢰도 = 모든 alias의 confidence 합 / 전체 수
- 카테고리별 토큰 수의 합 = 전체 활성 토큰 수

**Validates: Requirements 14.1, 14.2**

### Property 16: 대시보드 KPI 집계 정확성

_For any_ 데이터셋에 대해:

- 활성 시즌 수 = seasons 테이블에서 status='ACTIVE'인 행 수
- 전체 오더 라인 수 = order_lines에서 deleted_at IS NULL인 행 수
- 미출고 잔량 = order_lines에서 open_quantity > 0인 행의 open_quantity 합계
- 미확인 매칭 건수 = product_aliases에서 verified=false인 행 수

**Validates: Requirements 15.1**

### Property 17: 최근 활동 목록 상한

_For any_ 데이터셋에 대해, 대시보드의 최근 활동 목록은 최대 10건을 반환하며, updated_at 기준 내림차순으로 정렬되어야 한다.

**Validates: Requirements 15.2**

### Property 18: 통화 포맷 정확성

_For any_ 숫자 값과 통화 타입(KRW/USD)에 대해:

- KRW: "₩" 접두사 + 천 단위 콤마 구분 (소수점 없음)
- USD: "$" 접두사 + 천 단위 콤마 구분 + 소수점 2자리

**Validates: Requirements 16.7**

### Property 19: Toast 타입별 색상 매핑

_For any_ Toast 알림 타입(success/error/warning)에 대해, 표시되는 색상 변형이 정확히 매핑되어야 한다 (success→초록, error→빨강, warning→노랑).

**Validates: Requirements 16.1**

### Property 20: cn() 유틸리티 클래스 병합

_For any_ Tailwind CSS 클래스 문자열 조합에 대해, cn() 함수는 충돌하는 유틸리티 클래스를 올바르게 병합하여 마지막에 지정된 클래스가 우선해야 한다 (예: cn('p-4', 'p-2') → 'p-2').

**Validates: Requirements 1.4**

## Error Handling

### 인증 에러

| 에러 상황              | 처리 방식                                                 |
| ---------------------- | --------------------------------------------------------- |
| 잘못된 이메일/비밀번호 | Toast(error) + "이메일 또는 비밀번호가 올바르지 않습니다" |
| Pending_User 로그인    | Toast(warning) + "관리자 승인 대기 중입니다" + 세션 종료  |
| 세션 만료              | 로그인 페이지 리다이렉트 (redirect 파라미터 포함)         |
| 권한 없는 접근         | 403 Forbidden 페이지                                      |

### 데이터 CRUD 에러

| 에러 상황                   | 처리 방식                                                                  |
| --------------------------- | -------------------------------------------------------------------------- |
| 유효성 검사 실패            | 폼 필드별 인라인 에러 메시지 (Zod 에러)                                    |
| 중복 키 (unique constraint) | Toast(error) + "이미 존재하는 [필드명]입니다"                              |
| RLS 권한 거부               | Toast(error) + "권한이 없습니다"                                           |
| 네트워크 에러               | Toast(error) + "서버 연결에 실패했습니다. 다시 시도해주세요" + 재시도 버튼 |
| Supabase 서비스 에러        | Toast(error) + "일시적인 오류가 발생했습니다" + 재시도 버튼                |

### 위클리 인라인 편집 에러

| 에러 상황             | 처리 방식                                                     |
| --------------------- | ------------------------------------------------------------- |
| 셀 저장 실패          | Toast(error) + 셀 값 원래 값으로 롤백                         |
| 동시 편집 충돌        | Toast(warning) + "다른 사용자가 수정했습니다. 새로고침하세요" |
| CLOSED 시즌 편집 시도 | Toast(warning) + "마감된 시즌은 편집할 수 없습니다"           |

### 공통 에러 처리 패턴

```typescript
// Server Action 공통 에러 핸들링
async function handleServerAction<T>(action: () => Promise<T>): Promise<ActionResult<T>> {
    try {
        const data = await action();
        return { success: true, data };
    } catch (error) {
        if (error instanceof z.ZodError) {
            return { success: false, error: error.errors[0].message };
        }
        if (error?.code === '23505') {
            // unique_violation
            return { success: false, error: '이미 존재하는 데이터입니다' };
        }
        if (error?.code === '42501') {
            // insufficient_privilege
            return { success: false, error: '권한이 없습니다' };
        }
        return { success: false, error: '일시적인 오류가 발생했습니다' };
    }
}
```

## Testing Strategy

### 테스트 프레임워크

사용자 요구에 따라 Vitest, fast-check 등 property-based testing 라이브러리는 사용하지 않는다.

### 테스트 접근 방식

#### 1. 수동 테스트 체크리스트

각 요구사항의 Acceptance Criteria를 기반으로 수동 테스트 체크리스트를 작성한다:

- **인증 플로우**: 로그인 → 대시보드 리다이렉트, 잘못된 자격증명 에러, Pending 사용자 차단, 로그아웃
- **회원가입 플로우**: 폼 유효성 검사, 가입 완료 → 안내 페이지, 관리자 승인/거부
- **마스터 데이터 5종**: 목록 조회, 검색, 필터, 정렬, 페이지네이션, 생성, 수정, 삭제(soft delete), Toast 알림
- **위클리**: 브랜드 탭 전환, 가상 스크롤 성능, 인라인 편집, 필터/검색, 자동 계산, Row_Color
- **정규화**: 토큰 CRUD, 매칭 큐 승인/거부/재지정, 통계 정확성
- **대시보드**: KPI 정확성, 최근 활동
- **공통 패턴**: Toast, Confirmation Dialog, Skeleton, 빈 상태, 에러 상태, 반응형

#### 2. Zod 스키마 검증

기존 packages/shared/src/schemas/의 Zod 스키마가 런타임 유효성 검사를 수행한다. 이는 Property 1에 해당하는 검증을 폼 제출 시점에 자동으로 수행한다.

#### 3. TypeScript 타입 안전성

packages/shared/src/types/의 타입 정의와 Supabase Database 타입이 컴파일 타임에 데이터 구조 정합성을 보장한다.

#### 4. RLS 정책 검증

Supabase RLS 정책이 DB 레벨에서 역할 기반 접근 제어를 강제한다. Property 6, 7에 해당하는 보안 검증을 DB 레벨에서 수행한다.

#### 5. DB GENERATED 컬럼 검증

PostgreSQL GENERATED ALWAYS AS 컬럼이 Property 12의 자동 계산 불변성을 DB 레벨에서 보장한다.

### Correctness Properties와 검증 매핑

| Property             | 검증 방식                                        |
| -------------------- | ------------------------------------------------ |
| 1. Zod 스키마 유효성 | Zod 런타임 검증 + TypeScript 컴파일              |
| 2. 검색 필터링       | Server Action 로직 + RLS                         |
| 3. 정렬/페이지네이션 | SQL ORDER BY + LIMIT/OFFSET                      |
| 4. Soft Delete       | SQL UPDATE deleted_at + WHERE deleted_at IS NULL |
| 5. 사용자 승인/거부  | Server Action + DB 트리거                        |
| 6. 라우트 보호       | Next.js Middleware                               |
| 7. RBAC              | Middleware ROLE_ROUTES + RLS                     |
| 8. 메뉴 필터링       | 클라이언트 역할 체크                             |
| 9. 시즌 편집 잠금    | Server Action 상태 체크                          |
| 10. Row_Color 매핑   | 클라이언트 매핑 함수                             |
| 11. 위클리 필터/검색 | SQL WHERE + 클라이언트 필터                      |
| 12. 자동 계산        | DB GENERATED ALWAYS AS                           |
| 13. Alias 승인/거부  | Server Action + DB                               |
| 14. 신뢰도 필터      | SQL WHERE confidence BETWEEN                     |
| 15. 정규화 통계      | SQL COUNT/AVG 집계                               |
| 16. KPI 집계         | SQL COUNT/SUM 집계                               |
| 17. 최근 활동 상한   | SQL ORDER BY + LIMIT 10                          |
| 18. 통화 포맷        | formatCurrency() 유틸리티                        |
| 19. Toast 색상       | Sonner variant 매핑                              |
| 20. cn() 병합        | clsx + tailwind-merge                            |
