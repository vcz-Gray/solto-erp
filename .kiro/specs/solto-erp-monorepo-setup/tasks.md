# 구현 계획: 솔토 ERP 모노레포 셋업 및 1단계 기반 구축

## 개요

Turborepo 기반 모노레포 구조를 셋업하고, 인증/권한, 마스터 데이터, 위클리 마스터, Description 정규화 엔진, 공통 UI/UX, CI/CD 인프라를 순차적으로 구현한다. 인프라 → 인증 → 데이터 → UI → 통합 순서로 의존성을 따라 진행한다.

## Tasks

- [x]   1. 모노레포 프로젝트 구조 및 빌드 설정
    - [x] 1.1 루트 프로젝트 초기화 및 Turborepo 설정
        - `.nvmrc` (Node.js 22.18.0), `turbo.json`, 루트 `package.json` (workspaces 설정 포함) 생성
        - `tsconfig.base.json` (strict mode), `.eslintrc.js`, `.prettierrc` 공유 설정 생성
        - `.env.example` 파일 생성 (NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, OPENAI_API_KEY, ANTHROPIC_API_KEY, VERCEL_KV_URL)
        - _요구사항: 1.1, 1.5, 1.6, 1.7_

    - [x] 1.2 apps/web Next.js 애플리케이션 생성
        - `apps/web/` 디렉토리에 Next.js 14+ App Router 프로젝트 생성
        - `next.config.js`, `tsconfig.json`, `package.json` 설정
        - `src/app/layout.tsx` 루트 레이아웃 생성
        - _요구사항: 1.2_

    - [x] 1.3 packages/shared 패키지 생성
        - `packages/shared/` 디렉토리 구조 생성 (types/, schemas/, constants/, utils/)
        - `package.json`, `tsconfig.json` 설정
        - _요구사항: 1.3_

    - [x] 1.4 packages/ui 패키지 생성 및 Tailwind/shadcn 설정
        - `packages/ui/` 디렉토리 구조 생성 (components/, styles/)
        - `apps/web/tailwind.config.ts`에 ERP 최적화 디자인 토큰 설정 (최소 여백, 높은 데이터 밀도, 행 색상)
        - shadcn/ui 초기 설정
        - _요구사항: 1.3, 1.4_

    - [x] 1.5 packages/supabase 패키지 생성
        - `packages/supabase/` 디렉토리 구조 생성 (client.ts, server.ts, middleware.ts, types.ts)
        - Supabase 클라이언트 팩토리 함수 구현 (브라우저/서버/미들웨어용)
        - _요구사항: 1.3_

    - [x] 1.6 개발 서버 실행 검증
        - `npm install` 및 `npm run dev` 실행 시 에러 없이 개발 서버가 시작되는지 확인
        - Turborepo 빌드 파이프라인 (build, lint, typecheck, dev) 동작 확인
        - _요구사항: 1.9_

- [x]   2. 체크포인트 — 모노레포 구조 검증
    - 모든 패키지 빌드 및 lint/typecheck 통과 확인, 문제 발생 시 사용자에게 질문

- [x]   3. 데이터베이스 스키마 및 마이그레이션
    - [x] 3.1 Supabase CLI 설정 및 마이그레이션 디렉토리 구조 생성
        - `supabase/config.toml` 설정
        - `supabase/migrations/` 디렉토리 생성
        - _요구사항: 11.1_

    - [x] 3.2 user_profiles 테이블 마이그레이션 생성
        - `00001_create_user_profiles.sql` — user_profiles 테이블, role CHECK 제약, handle_user_role_claim 트리거 함수
        - _요구사항: 3.2, 11.2_

    - [x] 3.3 products 및 product_aliases 테이블 마이그레이션 생성
        - `00002_create_products.sql` — products 테이블, 인덱스 (brand, status, internal_code, coach_t_code)
        - `00003_create_suppliers.sql` — suppliers 테이블 (FK 의존성 충족을 위해 product_aliases보다 먼저 생성)
        - `00004_create_product_aliases.sql` — product_aliases 테이블, 인덱스 (products, suppliers FK 참조)
        - _요구사항: 4.2, 4.4, 11.2_

    - [x] 3.4 colors 및 color_aliases 테이블 마이그레이션 생성
        - `00005_create_colors.sql`, `00006_create_color_aliases.sql`
        - _요구사항: 5.2, 5.3, 11.2_

    - [x] 3.5 suppliers, factories, seasons 테이블 마이그레이션 생성
        - suppliers는 00003에서 이미 생성됨 (FK 의존성 순서 조정)
        - `00007_create_factories.sql`, `00008_create_seasons.sql`
        - _요구사항: 6.1, 7.1, 7.3, 11.2_

    - [x] 3.6 order_lines 테이블 마이그레이션 생성
        - `00009_create_order_lines.sql` — MK 32열 + Coach 34열 통합 스키마, GENERATED ALWAYS AS 파생 필드 (open_quantity, selling_total, buying_total), 인덱스
        - _요구사항: 8.1, 8.4, 11.2_

    - [x] 3.7 token_dictionary, audit_logs, i18n_terms 테이블 마이그레이션 생성
        - `00010_create_token_dictionary.sql`, `00011_create_audit_logs.sql` (감사 트리거 함수 + 7개 테이블 트리거), `00012_create_i18n_terms.sql`
        - _요구사항: 9.1, 3.8, 10.7, 11.2_

    - [x] 3.8 RLS 정책 마이그레이션 생성
        - `00013_create_rls_policies.sql` — 모든 테이블 RLS 활성화, get_user_role()/is_active_user() 헬퍼 함수, 테이블별 역할 기반 ALLOW 정책
        - order_lines 브랜드별 접근 제어 (mk_order→MK, coach_order→COACH/KS)
        - _요구사항: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 11.4_

    - [x] 3.9 인덱스 및 시즌 마감 트리거 마이그레이션 생성
        - `00014_create_indexes.sql` — 추가 인덱스
        - `check_season_not_closed()` 트리거 함수 — CLOSED 시즌 오더 수정 방지
        - _요구사항: 7.4, 7.5_

    - [x] 3.10 시드 데이터 생성
        - `supabase/seed.sql` — 5개 공장 레코드 (베트남(메인), 유성, C1, CNS, 청주(전사지)), 초기 토큰 사전 엔트리, 시스템 설정 기본값
        - _요구사항: 7.2, 11.3_

    - [x] 3.11 롤백 마이그레이션 스크립트 생성
        - 각 마이그레이션에 대응하는 롤백 SQL 스크립트 작성
        - _요구사항: 11.7_

- [x]   4. 체크포인트 — 데이터베이스 마이그레이션 검증
    - 모든 마이그레이션 파일 SQL 문법 확인, 문제 발생 시 사용자에게 질문

- [x]   5. 공통 타입, Zod 스키마, 유틸리티 함수
    - [x] 5.1 공통 타입 정의
        - `packages/shared/src/types/auth.ts` — UserRole (10개 역할), UserProfile, RegisterInput, LoginInput 타입
        - `packages/shared/src/types/master-data.ts` — Product, ProductAlias, Color, ColorAlias, Supplier, Factory, Season 타입
        - `packages/shared/src/types/weekly.ts` — OrderLine, OrderLineFilters, SortConfig 타입
        - `packages/shared/src/types/normalization.ts` — Token, TokenSet, NormalizationResult, ConfirmationItem 타입
        - `packages/shared/src/types/errors.ts` — ActionResult, ErrorCode 타입
        - _요구사항: 3.1, 4.2, 5.2, 6.1, 7.1, 7.3, 8.1, 9.1_

    - [x] 5.2 Zod 검증 스키마 구현
        - `packages/shared/src/schemas/auth.schema.ts` — registerSchema (비밀번호 8자+영숫자), loginSchema
        - `packages/shared/src/schemas/product.schema.ts` — productCreateSchema, productUpdateSchema
        - `packages/shared/src/schemas/color.schema.ts` — colorCreateSchema (P코드 PXXXXX 형식 검증)
        - `packages/shared/src/schemas/supplier.schema.ts` — supplierCreateSchema
        - `packages/shared/src/schemas/order-line.schema.ts` — orderLineUpdateSchema (필드별 검증)
        - `packages/shared/src/schemas/token.schema.ts` — tokenCreateSchema
        - _요구사항: 2.8, 3.7, 4.2, 5.2, 6.1, 9.1_

    - [x] 5.3 유틸리티 함수 구현
        - `packages/shared/src/utils/internal-code.ts` — internal_code 자동 생성 (`{BRAND}-{TYPE_ABBR}-{SEQ}`)
        - `packages/shared/src/utils/calculations.ts` — 파생 필드 계산 (open_quantity, selling_total, buying_total)
        - `packages/shared/src/utils/normalization.ts` — 토큰 분해(tokenize), 분류(classify), confidence 계산
        - `packages/shared/src/utils/cache.ts` — Vercel KV 캐시 헬퍼 (getCachedOrFetch, invalidateCache)
        - `packages/shared/src/constants/` — 역할, 상태, 브랜드, 제품 유형 상수
        - _요구사항: 4.3, 8.4, 9.3_

- [x]   6. 체크포인트 — 공통 패키지 검증
    - 모든 패키지 빌드 및 typecheck 통과 확인, 문제 발생 시 사용자에게 질문

- [x]   7. 인증 시스템 (Auth Module)
    - [x] 7.1 Edge Middleware 구현
        - `apps/web/middleware.ts` — Rate Limiting (IP 기반 분당 60회), Supabase Auth 세션 검증, 보호 경로 role 확인, 미인증→/login 리다이렉트, is_active=false→/pending 리다이렉트, 권한 부족→403 + audit_logs 기록
        - _요구사항: 3.9, 3.10_

    - [x] 7.2 회원가입 Server Action 및 페이지 구현
        - `apps/web/src/actions/auth.ts` — registerUser (Zod 검증 → Supabase Auth signUp → user_profiles INSERT is_active=false)
        - `apps/web/src/app/(auth)/register/page.tsx` — 회원가입 폼 (full_name, email, password, requested_role)
        - `apps/web/src/app/(auth)/pending/page.tsx` — "관리자 승인 대기 중" 안내 페이지
        - _요구사항: 2.1, 2.2, 2.3_

    - [x] 7.3 로그인 Server Action 및 페이지 구현
        - `apps/web/src/actions/auth.ts` — loginUser (signInWithPassword → is_active 확인 → JWT role claim)
        - `apps/web/src/app/(auth)/login/page.tsx` — 로그인 폼, is_active=false 시 "승인 대기 중" 메시지
        - 비밀번호 재설정 기능 (resetPasswordForEmail)
        - _요구사항: 2.4, 2.9, 2.10_

    - [x] 7.4 관리자 사용자 승인/거부 기능 구현
        - `apps/web/src/actions/auth.ts` — approveUser (is_active=true, role 확정, JWT metadata 업데이트), rejectUser (Auth 비활성화, rejection_reason 기록)
        - `apps/web/src/app/admin/users/page.tsx` — 승인 대기 큐 (full_name, email, requested_role, 등록일 표시)
        - _요구사항: 2.5, 2.6, 2.7_

- [x]   8. 체크포인트 — 인증 시스템 검증
    - 인증 흐름 (가입→대기→승인→로그인) 동작 확인, 문제 발생 시 사용자에게 질문

- [x]   9. 마스터 데이터 관리 — 제품(Product)
    - [x] 9.1 제품 CRUD Server Actions 구현
        - `apps/web/src/actions/products.ts` — createProduct (Zod 검증, internal_code 자동 생성, Supabase INSERT, KV 캐시 무효화), updateProduct, deleteProduct (soft delete), searchProducts (internal_code + canonical_name + alias_name + coach_t_code 통합 검색)
        - _요구사항: 4.2, 4.3, 4.5_

    - [x] 9.2 ProductAlias 관리 Server Actions 구현
        - `apps/web/src/actions/products.ts` — createProductAlias (alias_name, supplier_id, confidence, verified), verifyProductAlias
        - _요구사항: 4.4_

    - [x] 9.3 제품 목록 페이지 구현
        - `apps/web/src/app/master/products/page.tsx` — DataTable (검색, 필터: brand/product_type/status, 정렬), ConfirmationDialog (삭제/비활성화 시)
        - _요구사항: 4.1, 4.7_

    - [x] 9.4 제품 Excel 일괄 업로드/내보내기 구현
        - `apps/web/src/actions/products.ts` — bulkUploadProducts (Excel 파싱 → 일괄 INSERT), exportProducts (Excel 생성)
        - _요구사항: 4.6_

- [x]   10. 마스터 데이터 관리 — 칼라(Color)
    - [x] 10.1 칼라 CRUD Server Actions 구현
        - `apps/web/src/actions/colors.ts` — createColor (P코드 PXXXXX 형식 시 자동 brand=COACH 설정), updateColor, deleteColor (soft delete)
        - ColorAlias 관리 (createColorAlias, verifyColorAlias)
        - _요구사항: 5.2, 5.3, 5.4_

    - [x] 10.2 칼라 목록 페이지 구현
        - `apps/web/src/app/master/colors/page.tsx` — DataTable (검색, 필터: brand/status, 정렬), ConfirmationDialog
        - _요구사항: 5.1, 5.5_

- [x]   11. 마스터 데이터 관리 — 업체(Supplier)
    - [x] 11.1 업체 CRUD Server Actions 구현
        - `apps/web/src/actions/suppliers.ts` — createSupplier, updateSupplier, deleteSupplier (soft delete)
        - 업체 그룹 관리 (group_id 자기 참조를 통한 그룹 연결)
        - _요구사항: 6.1, 6.2_

    - [x] 11.2 업체 목록 페이지 구현
        - `apps/web/src/app/master/suppliers/page.tsx` — DataTable (검색, 필터: brand_domain/country, 정렬), ConfirmationDialog
        - _요구사항: 6.3, 6.4_

- [x]   12. 마스터 데이터 관리 — 공장(Factory) 및 시즌(Season)
    - [x] 12.1 공장 CRUD Server Actions 및 페이지 구현
        - `apps/web/src/actions/factories.ts` — createFactory, updateFactory
        - `apps/web/src/app/master/factories/page.tsx` — DataTable
        - _요구사항: 7.1_

    - [x] 12.2 시즌 CRUD Server Actions 및 페이지 구현
        - `apps/web/src/actions/seasons.ts` — createSeason, updateSeason, closeSeason (status=CLOSED 설정 + ConfirmationDialog 경고)
        - `apps/web/src/app/master/seasons/page.tsx` — DataTable, 시즌 마감 시 "모든 관련 데이터가 읽기 전용이 됩니다" 경고
        - _요구사항: 7.3, 7.4, 7.5_

- [x]   13. 체크포인트 — 마스터 데이터 검증
    - 모든 마스터 데이터 CRUD 동작 확인, 문제 발생 시 사용자에게 질문

- [x]   14. RBAC 및 감사 로그
    - [x] 14.1 브랜드 기반 오더 접근 제어 Server Action 로직 구현
        - Server Actions에서 사용자 역할 기반 브랜드 필터링 적용 (mk_order→MK만, coach_order→COACH/KS만)
        - RLS 정책과 연동하여 이중 검증
        - _요구사항: 3.4, 3.5_

- [x]   15. 위클리 마스터 기본 CRUD
    - [x] 15.1 OrderLine Server Actions 구현
        - `apps/web/src/actions/order-lines.ts` — getOrderLines (브랜드/시즌별 페이지네이션, 필터, 정렬), updateOrderLineField (Zod 필드별 검증, optimistic locking via updated_at, 충돌 시 ConflictError, KV 캐시 무효화)
        - _요구사항: 8.1, 8.3, 8.7, 8.11, 8.13_

    - [x] 15.2 VirtualDataTable 컴포넌트 구현
        - `packages/ui/src/components/data-table/virtual-data-table.tsx` — TanStack Table v8 + @tanstack/react-virtual 조합, 29,000행 가상 스크롤, 좌측 고정 열 (supplier_name, po_number, item_name, color — position: sticky)
        - _요구사항: 8.1, 8.6_

    - [x] 15.3 InlineEditCell 컴포넌트 구현
        - `packages/ui/src/components/data-table/inline-edit-cell.tsx` — 셀 클릭→편집, Tab→다음 셀, Enter→저장, Esc→취소, Ctrl+S→저장
        - quantity/price/status 필드 편집 시 ConfirmationDialog 표시
        - _요구사항: 8.3, 8.12, 10.6_

    - [x] 15.4 위클리 마스터 MK 뷰 페이지 구현
        - `apps/web/src/app/weekly/mk/page.tsx` — MK 32열 컬럼 정의, 조건부 행 색상 (WHITE/ORANGE/GRAY), 시즌 탭 네비게이션
        - `apps/web/src/lib/weekly-columns.ts` — mkColumns 정의
        - _요구사항: 8.2, 8.5, 8.8_

    - [x] 15.5 위클리 마스터 Coach 뷰 페이지 구현
        - `apps/web/src/app/weekly/coach/page.tsx` — Coach 34열 컬럼 정의 (coach_t_code, base_price, tooling_cost, surcharge 등 Coach 전용 필드 포함)
        - _요구사항: 8.2_

    - [x] 15.6 위클리 마스터 다중 필터/정렬/검색 구현
        - FilterPanel 컴포넌트 연동, 복합 정렬, 전체 컬럼 풀텍스트 검색
        - _요구사항: 8.7_

    - [x] 15.7 위클리 마스터 Excel 가져오기/내보내기 구현
        - `apps/web/src/actions/order-lines.ts` — importOrderLines (Excel 파싱 → 일괄 INSERT), exportOrderLines (기존 Excel 형식 유지)
        - _요구사항: 8.9, 8.10_

- [x]   16. 체크포인트 — 위클리 마스터 검증
    - 위클리 마스터 CRUD 및 가상 스크롤 동작 확인, 문제 발생 시 사용자에게 질문

- [x]   17. Description 정규화 엔진 기초
    - [x] 17.1 토큰 사전 CRUD Server Actions 및 관리 UI 구현
        - `apps/web/src/actions/normalization.ts` — createToken, updateToken, deactivateToken (Vercel KV 캐시 무효화 포함)
        - `apps/web/src/app/normalization/dictionary/page.tsx` — 토큰 사전 관리 UI (admin 전용, 토큰 추가/편집/비활성화)
        - _요구사항: 9.1, 9.2_

    - [x] 17.2 Description 정규화 로직 구현
        - `apps/web/src/actions/normalization.ts` — normalizeDescription (토큰 분해 → 분류 → 핵심 토큰 추출 → Product DB 매칭 → confidence 계산)
        - confidence ≥ 0.85 → 자동 ProductAlias 생성 (verified=false)
        - 0.70 ≤ confidence < 0.85 → 후보 목록 반환 (confidence 내림차순)
        - confidence < 0.70 → 수동 처리 큐 라우팅
        - _요구사항: 9.3, 9.4, 9.5, 9.6_

    - [x] 17.3 Human-in-the-Loop 확인 큐 구현
        - `apps/web/src/actions/normalization.ts` — getConfirmationQueue, approveMatch, rejectMatch, batchApproveMatches
        - `apps/web/src/app/normalization/queue/page.tsx` — 확인 큐 UI (원본 Description, 매칭 Product, confidence, 출처 업체/PO, 승인/거부/다른 제품 선택/신규 생성 액션)
        - 확인/거부 시 Token Dictionary 업데이트 (synonyms 추가 등)
        - _요구사항: 9.7, 9.8, 9.9_

    - [x] 17.4 매칭 정확도 통계 대시보드 구현
        - `apps/web/src/actions/normalization.ts` — getMatchingStats (daily/weekly)
        - `apps/web/src/app/normalization/stats/page.tsx` — 일별/주별 매칭 정확도 트렌드 차트
        - _요구사항: 9.10_

- [x]   18. 체크포인트 — 정규화 엔진 검증
    - 정규화 엔진 동작 확인, 문제 발생 시 사용자에게 질문

- [x]   19. 공통 UI/UX 컴포넌트 및 반응형 디자인
    - [x] 19.1 공통 UI 컴포넌트 구현
        - `packages/ui/src/components/confirmation-dialog.tsx` — ConfirmationDialog (중요 데이터 변경 확인)
        - `packages/ui/src/components/toast.tsx` — Toast 알림 (success/failure/warning, 3초 자동 닫힘)
        - `packages/ui/src/components/data-table/` — DataTable (TanStack Table v8 래퍼), SkeletonTable (로딩 스켈레톤)
        - `packages/ui/src/components/search-input.tsx`, `filter-panel.tsx`, `excel-import-export.tsx`
        - _요구사항: 10.5_

    - [x] 19.2 사이드바 네비게이션 및 레이아웃 구현
        - `apps/web/src/app/layout.tsx` — AppSidebar (SRS 9.4 네비게이션 구조), Breadcrumb
        - 데스크톱 우선 반응형 디자인 (최소 1280×720 데스크톱, 768×1024 태블릿)
        - 모바일 대시보드/알림 읽기 전용 뷰
        - _요구사항: 10.1, 10.2, 10.3, 10.4_

    - [x] 19.3 키보드 단축키 구현
        - Tab (다음 셀), Enter (저장), Esc (취소), Ctrl+S (저장) 전역 키보드 핸들러
        - _요구사항: 10.6_

    - [x] 19.4 i18n 용어 관리 시스템 구현
        - `packages/shared/src/utils/i18n.ts` — getTranslations (Vercel KV 캐시 → Supabase i18n_terms 조회), useTranslation 훅
        - `apps/web/src/app/admin/settings/page.tsx` — 관리자 용어 수정 UI (ko 기본, en/vi 향후 지원)
        - _요구사항: 10.7_

- [x]   20. CI/CD 및 배포 인프라
    - [x] 20.1 GitHub Actions CI 파이프라인 구현
        - `.github/workflows/ci.yml` — ESLint, TypeScript 타입 체크, Next.js 빌드 체크
        - _요구사항: 11.5_

    - [x] 20.2 GitHub Actions 수동 배포 워크플로우 구현
        - `.github/workflows/deploy.yml` — workflow_dispatch (version 문자열 입력, environment 선택: production/preview)
        - 검증 단계 (lint → typecheck → build) → Vercel CLI 배포 → git tag 생성
        - 배포 완료 Summary (버전, 환경, URL, 배포자, 시간)
        - 필요 Secrets: VERCEL_TOKEN, VERCEL_ORG_ID, VERCEL_PROJECT_ID
        - _요구사항: 11.6_

- [x]   21. 통합 및 최종 연결
    - [x] 21.1 전체 컴포넌트 연결 및 라우팅 완성
        - 모든 페이지 라우트 연결 (auth, master, weekly, normalization, admin)
        - 사이드바 네비게이션에서 모든 페이지 접근 가능하도록 연결
        - 에러 처리 계층 통합 (useAction 훅 → toast/dialog 표시)
        - _요구사항: 1.2, 10.4_

    - [x] 21.2 Vercel KV 캐싱 전략 통합
        - 모든 Server Actions에 캐시 읽기/무효화 로직 적용
        - KV 장애 시 graceful degradation (DB 직접 조회 폴백)
        - _요구사항: 3.9_

    - [x] 21.3 Steering 문서 업데이트
        - `.kiro/steering/solto-project-context.md` — 구현된 기술 스택, 패키지 구조, 주요 결정 사항 반영
        - 패키지 매니저 npm, 모노레포 구조, Supabase 설정 등 실제 구현 내용과 동기화

    - [x] 21.4 README.md 작성
        - 루트 `README.md` — 프로젝트 개요, 기술 스택, 모노레포 구조, 로컬 개발 환경 설정 가이드 (Node.js 22.18.0, npm install, 환경 변수 설정, Supabase 로컬 설정), 빌드/배포 방법, 디렉토리 구조 설명

- [x]   22. 최종 체크포인트 — 전체 시스템 검증
    - lint/typecheck/build 성공 확인, 문제 발생 시 사용자에게 질문

## 참고 사항

- 각 태스크는 추적 가능성을 위해 특정 요구사항을 참조합니다
- 체크포인트는 점진적 검증을 보장합니다
