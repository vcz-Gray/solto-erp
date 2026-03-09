# 요구사항 정의서: 솔토 ERP 모노레포 셋업 및 1단계 기반 구축

## 소개

솔토 산업의 인조가죽 원단 무역 중개 업무를 통합 관리하는 웹 기반 ERP 시스템의 1단계(기반 구축) 구현을 위한 요구사항 정의서. Turborepo 기반 모노레포 구조로 프로젝트를 셋업하고, 인증/권한 시스템, 마스터 데이터 관리, 위클리 마스터 기본 CRUD, Description 정규화 엔진 기초를 구현한다.

## 용어 사전

- **ERP_System**: 솔토 ERP 웹 애플리케이션 전체 시스템
- **Monorepo**: Turborepo 기반 모노레포 프로젝트 구조
- **Auth_Module**: Supabase Auth 기반 인증/권한 관리 모듈
- **Master_Data_Module**: 제품(Product), 칼라(Color), 업체(Supplier), 공장(Factory), 시즌(Season) 마스터 데이터 관리 모듈
- **Weekly_Master**: 모든 오더 데이터의 중앙 허브 역할을 하는 위클리 마스터 모듈 (OrderLine 테이블 기반)
- **Normalization_Engine**: Description 정규화 엔진 — 토큰 사전 기반 제품명 분해/분류/매칭 시스템
- **Admin_User**: 시스템 관리자 역할(admin)을 가진 사용자
- **Registered_User**: 관리자 승인을 받아 활성화된 사용자
- **Pending_User**: 이메일 가입 후 관리자 승인 대기 중인 사용자
- **RLS**: Row Level Security — PostgreSQL 행 수준 보안 정책
- **RBAC**: Role-Based Access Control — 역할 기반 접근 제어
- **Token_Dictionary**: Description을 구성하는 토큰(BRAND_PREFIX, PRODUCT_TYPE, QUALITY, THICKNESS 등)을 분류하고 관리하는 사전
- **ProductAlias**: 동일 제품에 대해 업체별로 다르게 표기되는 변형명
- **Confirmation_Dialog**: 중요 데이터 변경 시 사용자에게 확인을 요청하는 UI 다이얼로그

## 요구사항

### 요구사항 1: 모노레포 프로젝트 구조 셋업

**사용자 스토리:** 개발자로서, Turborepo 기반 모노레포 구조로 프로젝트를 셋업하여, 추후 확장 가능한 코드베이스를 확보하고 싶다.

#### 인수 조건

1. THE Monorepo SHALL use Turborepo as the build orchestration tool with Node.js 22.18.0 pinned via .nvmrc file
2. THE Monorepo SHALL contain a Next.js 14+ App Router application in the `apps/web` directory as the main ERP web application
3. THE Monorepo SHALL contain shared packages in the `packages/` directory including `packages/ui` (공통 UI 컴포넌트), `packages/shared` (공통 타입/유틸리티), and `packages/supabase` (Supabase 클라이언트/타입)
4. THE Monorepo SHALL configure Tailwind CSS and shadcn/ui as the UI framework with ERP-optimized design tokens (최소 여백, 높은 데이터 밀도)
5. THE Monorepo SHALL include TypeScript strict mode configuration shared across all packages and applications
6. THE Monorepo SHALL include ESLint and Prettier configurations shared across all packages
7. THE Monorepo SHALL include a `.env.example` file with placeholder values for NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, OPENAI_API_KEY, ANTHROPIC_API_KEY, and VERCEL_KV_URL
8. WHEN a developer runs `npm install` and `npm run dev`, THE ERP_System SHALL start the development server without errors

### 요구사항 2: 이메일 기반 회원가입 및 관리자 승인 인증 시스템

**사용자 스토리:** 시스템 관리자로서, 이메일 전용 회원가입과 관리자 승인 워크플로우를 통해, 인가된 사용자만 시스템에 접근하도록 하고 싶다.

#### 인수 조건

1. THE Auth_Module SHALL provide an email/password registration form that collects full_name, email, password, and requested team/role
2. WHEN a user submits the registration form, THE Auth_Module SHALL create a Supabase Auth account and a user_profiles record with `is_active = false` status
3. WHEN a user registers, THE Auth_Module SHALL display a message informing the Pending_User that the account requires administrator approval before access is granted
4. WHILE a user_profiles record has `is_active = false`, THE Auth_Module SHALL deny login access and display a "승인 대기 중" (approval pending) message
5. THE Auth_Module SHALL provide the Admin_User with a pending user approval queue displaying full_name, email, requested role, and registration date
6. WHEN the Admin_User approves a Pending_User, THE Auth_Module SHALL set `is_active = true` and assign the confirmed role from the 10 defined roles (admin, executive, mk_order, coach_order, mk_dev, coach_dev, shipping, accounting, factory_vn, viewer)
7. WHEN the Admin_User rejects a Pending_User, THE Auth_Module SHALL deactivate the Supabase Auth account and record the rejection reason
8. THE Auth_Module SHALL enforce password policy of minimum 8 characters with alphanumeric combination
9. THE Auth_Module SHALL provide password reset functionality via email link
10. THE Auth_Module SHALL set session expiry to 24 hours with configurable duration

### 요구사항 3: 역할 기반 접근 제어 (RBAC) 및 RLS 보안

**사용자 스토리:** 시스템 관리자로서, 10개 역할에 따른 데이터 접근 제어를 구현하여, 각 팀이 권한 범위 내에서만 데이터를 조회/수정할 수 있도록 하고 싶다.

#### 인수 조건

1. THE ERP_System SHALL implement 10 roles: admin, executive, mk_order, coach_order, mk_dev, coach_dev, shipping, accounting, factory_vn, viewer
2. THE ERP_System SHALL store user role in the user_profiles table and include the role in the JWT token claims
3. THE ERP_System SHALL apply RLS policies on all database tables with a default DENY ALL policy, adding explicit ALLOW policies per role
4. WHEN a user with mk_order role accesses order data, THE ERP_System SHALL restrict visibility to MK brand data only
5. WHEN a user with coach_order role accesses order data, THE ERP_System SHALL restrict visibility to COACH and KS brand data only
6. THE ERP_System SHALL restrict B&S Official and Internal data access to admin, executive, shipping, and accounting roles only
7. THE ERP_System SHALL implement server-side input validation using Zod schemas for all data mutation endpoints
8. THE ERP_System SHALL log all data changes (INSERT, UPDATE, DELETE) to an audit_logs table recording table_name, record_id, action, old_data, new_data, changed_fields, user_id, and timestamp
9. THE ERP_System SHALL implement rate limiting on API endpoints via Vercel Edge Middleware
10. IF an unauthorized user attempts to access a restricted resource, THEN THE ERP_System SHALL return a 403 Forbidden response and log the access attempt

### 요구사항 4: 제품(Product) 마스터 데이터 관리

**사용자 스토리:** 오더팀 담당자로서, 인조가죽 원단 제품의 마스터 데이터를 관리하여, 정확한 제품 정보를 기반으로 업무를 처리하고 싶다.

#### 인수 조건

1. THE Master_Data_Module SHALL provide a product list table with search, filter (brand, product_type, status), and sort capabilities
2. THE Master_Data_Module SHALL support product CRUD operations with fields: internal_code, canonical_name, brand (MK/COACH/KS), product_type (SIGNATURE/PRINT/SOLID/METALLIC/FLOATER/SAFFIANO), thickness_mm, width_cm, backing_type, is_double_sided, coach_t_code, moq, unit (M/YD/KG), status (ACTIVE/INACTIVE/DEVELOPING)
3. THE Master_Data_Module SHALL auto-generate internal_code in the format `{BRAND}-{TYPE_ABBR}-{SEQ}` (예: MK-SIG-001) when creating a new product
4. THE Master_Data_Module SHALL manage ProductAlias records per product, storing alias_name, supplier_id, confidence score (0~1), verified status, and verified_by
5. WHEN a user searches for a product, THE Master_Data_Module SHALL search across internal_code, canonical_name, alias_name, and coach_t_code fields simultaneously
6. THE Master_Data_Module SHALL support Excel bulk upload for initial data migration and Excel export of current product data
7. WHEN a user attempts to delete or deactivate a product, THE ERP_System SHALL display a Confirmation_Dialog requiring explicit user confirmation before proceeding

### 요구사항 5: 칼라(Color) 마스터 데이터 관리

**사용자 스토리:** 오더팀 담당자로서, 칼라 마스터 데이터와 Coach P코드 매핑을 관리하여, 정확한 칼라 정보를 기반으로 업무를 처리하고 싶다.

#### 인수 조건

1. THE Master_Data_Module SHALL provide a color list table with search, filter (brand, status), and sort capabilities
2. THE Master_Data_Module SHALL support color CRUD operations with fields: canonical_name, p_code (Coach P코드, PXXXXX format), hex_code, brand (MK/COACH/KS), status (ACTIVE/INACTIVE)
3. THE Master_Data_Module SHALL manage ColorAlias records per color, storing alias_name, supplier_id, confidence score, verified status, and verified_by
4. WHEN a new Coach P코드 is created, THE Master_Data_Module SHALL automatically create a corresponding color record
5. WHEN a user attempts to delete or deactivate a color, THE ERP_System SHALL display a Confirmation_Dialog requiring explicit user confirmation before proceeding

### 요구사항 6: 업체(Supplier) 마스터 데이터 관리

**사용자 스토리:** 오더팀 담당자로서, 20~30개 봉제업체 정보를 통합 관리하여, 업체별 PO 이력과 약칭 변형을 정확히 추적하고 싶다.

#### 인수 조건

1. THE Master_Data_Module SHALL support supplier CRUD operations with fields: name, short_name, country, region, brand_domain (MK/COACH/KS, 복수 선택), po_format (PDF/XLS/XLSX/EMAIL/IMG), payment_terms, contact_email, contact_name, sap_vendor_no
2. THE Master_Data_Module SHALL support supplier group management to link related entities (예: SIMONE INN, SIMONE V.LA, SIMONE V.TG1 → SIMONE 그룹)
3. THE Master_Data_Module SHALL provide a supplier list table with search, filter (brand_domain, country), and sort capabilities
4. WHEN a user attempts to delete or deactivate a supplier, THE ERP_System SHALL display a Confirmation_Dialog requiring explicit user confirmation before proceeding

### 요구사항 7: 공장(Factory) 및 시즌(Season) 마스터 데이터 관리

**사용자 스토리:** 시스템 관리자로서, 공장 정보와 시즌 정보를 관리하여, 오더 배분과 시즌별 데이터 관리의 기반을 마련하고 싶다.

#### 인수 조건

1. THE Master_Data_Module SHALL support factory CRUD operations with fields: name, location, country, factory_type (원단/전사지/가공), capacity_monthly, specialties
2. THE Master_Data_Module SHALL pre-populate 5 factory records: 베트남(메인), 유성, C1, CNS, 청주(전사지)
3. THE Master_Data_Module SHALL support season CRUD operations with fields: code (예: SPR26, FA26), brand, year, season_type (Spring/Fall/Trans/Resort/Holiday), fy_code (Coach FY 코드), status (ACTIVE/CLOSED)
4. WHEN a season status is set to CLOSED, THE Master_Data_Module SHALL lock all data associated with that season to read-only mode
5. WHEN a user attempts to close a season, THE ERP_System SHALL display a Confirmation_Dialog warning that all associated data will become read-only

### 요구사항 8: 위클리 마스터 기본 CRUD

**사용자 스토리:** 오더팀 담당자로서, 위클리 마스터(OrderLine) 데이터를 웹에서 조회/입력/수정하여, 엑셀 기반 업무를 점진적으로 전환하고 싶다.

#### 인수 조건

1. THE Weekly_Master SHALL display OrderLine data in a high-density table using TanStack Table v8 with virtual scrolling supporting up to 29,000 rows
2. THE Weekly_Master SHALL support MK view (32 columns) and Coach view (34 columns) as separate tabs, matching the existing Excel column structure
3. THE Weekly_Master SHALL support inline cell editing with Excel-like UX: cell click to edit, Tab for next cell, Enter to save, Esc to cancel
4. THE Weekly_Master SHALL auto-calculate derived fields: open_quantity = quantity - shipped_quantity, selling_total = quantity × selling_price, buying_total = quantity × buying_price
5. THE Weekly_Master SHALL apply conditional row coloring: white (미출고), orange (출고완료), gray (캔슬) matching the existing Excel color scheme
6. THE Weekly_Master SHALL support frozen left columns (supplier name, PO#, item name, color) that remain visible during horizontal scrolling
7. THE Weekly_Master SHALL support multi-column filtering, compound sorting, and full-text search across all columns
8. THE Weekly_Master SHALL provide season-based tab navigation (예: T26 W, T26 M, F26 W, F26 M, VIETNAM)
9. THE Weekly_Master SHALL support Excel export of the current view maintaining the existing Excel format
10. THE Weekly_Master SHALL support Excel import for bulk data upload during initial migration
11. WHEN a user modifies an OrderLine field, THE ERP_System SHALL record the change in the audit_logs table with previous and new values
12. WHEN a user attempts to modify quantity, price, or status fields, THE ERP_System SHALL display a Confirmation_Dialog requiring explicit user confirmation before saving
13. THE Weekly_Master SHALL implement optimistic locking using the updated_at field to prevent concurrent edit conflicts

### 요구사항 9: Description 정규화 엔진 기초

**사용자 스토리:** 오더팀 담당자로서, 업체별로 다르게 표기되는 동일 제품명을 자동으로 매칭하여, 수작업 매핑 시간을 줄이고 정확도를 높이고 싶다.

#### 인수 조건

1. THE Normalization_Engine SHALL maintain a Token_Dictionary table with fields: token, category (BRAND_PREFIX/PRODUCT_TYPE/QUALITY/THICKNESS/WIDTH/SIDED/BACKING/PATTERN/MODIFIER/SEPARATOR), canonical_form, synonyms array, priority, is_active
2. THE Normalization_Engine SHALL provide a Token_Dictionary management UI for admin users to add, edit, and deactivate tokens
3. WHEN a Description text is submitted for normalization, THE Normalization_Engine SHALL decompose the text into tokens, classify each token by category, extract core tokens, and attempt to match against existing Product records
4. WHEN the matching confidence score is 0.85 or above, THE Normalization_Engine SHALL automatically create a ProductAlias record with verified=false and send a confirmation notification to the responsible team member
5. WHEN the matching confidence score is between 0.70 and 0.85, THE Normalization_Engine SHALL present a ranked list of candidate products for the user to select from
6. WHEN the matching confidence score is below 0.70, THE Normalization_Engine SHALL route the Description to a manual processing queue
7. THE Normalization_Engine SHALL provide a Human-in-the-Loop confirmation queue displaying: original Description, matched Product, confidence score, source supplier/PO, with actions: approve, reject, select different product, create new product
8. THE Normalization_Engine SHALL support batch approval for multiple aliases matching the same pattern
9. WHEN a user confirms or rejects a match, THE Normalization_Engine SHALL update the Token_Dictionary to improve future matching accuracy
10. THE Normalization_Engine SHALL provide a matching accuracy statistics dashboard showing daily and weekly trends

### 요구사항 10: 공통 UI/UX 및 반응형 디자인

**사용자 스토리:** 모든 사용자로서, ERP 특성에 맞는 고밀도 데이터 표시와 모바일 반응형 UI를 통해, 사무실 PC와 현장 태블릿/모바일에서 효율적으로 업무를 처리하고 싶다.

#### 인수 조건

1. THE ERP_System SHALL implement a desktop-first responsive design with minimum supported resolution of 1280×720 (desktop) and 768×1024 (tablet)
2. THE ERP_System SHALL apply ERP-optimized design principles: minimal padding/margins, compact typography, high data density per screen
3. THE ERP_System SHALL provide mobile-responsive views for dashboard and notification features (read-only)
4. THE ERP_System SHALL implement the navigation structure defined in SRS section 9.4 with sidebar navigation
5. THE ERP_System SHALL implement common UI patterns: toast notifications (success/failure/warning, 3-second auto-dismiss), skeleton loading for tables, spinner for button actions, empty state messages with action buttons, breadcrumb navigation
6. THE ERP_System SHALL support keyboard shortcuts: Tab (next cell), Enter (save), Esc (cancel), Ctrl+S (save)
7. THE ERP_System SHALL support Korean (ko) as the default language with the i18n term management system for future English (en) and Vietnamese (vi) support

### 요구사항 11: 환경 설정 및 개발 인프라

**사용자 스토리:** 개발자로서, Supabase 로컬 개발 환경과 CI/CD 파이프라인을 구성하여, 안정적인 개발/배포 워크플로우를 확보하고 싶다.

#### 인수 조건

1. THE ERP*System SHALL include Supabase CLI configuration with migration files in `supabase/migrations/` directory following `{timestamp}*{description}.sql` naming convention
2. THE ERP_System SHALL include initial database migration files for all Phase 1 tables: user_profiles, products, product_aliases, colors, color_aliases, suppliers, factories, seasons, order_lines, token_dictionary, audit_logs, i18n_terms
3. THE ERP_System SHALL include seed data for factories (5 records), initial token dictionary entries, and system configuration defaults
4. THE ERP_System SHALL configure Supabase RLS policies for all Phase 1 tables as part of migration files
5. THE ERP_System SHALL include a GitHub Actions CI pipeline configuration with: ESLint, TypeScript type check, and Next.js build check
6. THE ERP_System SHALL include a GitHub Actions manual deployment workflow (`workflow_dispatch`) that accepts a version string input and deploys to Vercel, creating a git tag upon successful deployment
7. IF a database migration fails during deployment, THEN THE ERP_System SHALL have a corresponding rollback migration script available
