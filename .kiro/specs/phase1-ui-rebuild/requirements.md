# Requirements Document — Phase 1 UI 전면 재구축

## Introduction

솔토 ERP 시스템의 Phase 1 UI를 전면 재구축한다. 기존 스캐폴딩 수준의 raw HTML+Tailwind 구현을 폐기하고, shadcn/ui 기반 컴포넌트 시스템 위에 인증, 마스터 데이터 5종, 위클리 통합, Description 정규화, 대시보드, 사이드바/레이아웃을 재구현한다. 디자인은 ERP이지만 깔끔하고 데이터 밀도 높게, 여백 최소화, 모바일 반응형을 목표로 한다.

## Glossary

- **System**: 솔토 ERP 웹 애플리케이션 (Next.js 14+ App Router 기반)
- **UI_Library**: packages/ui 패키지에 구축되는 shadcn/ui 기반 공유 컴포넌트 라이브러리
- **Auth_Module**: Supabase Auth 연동 인증/인가 모듈 (로그인, 회원가입, 승인 워크플로우)
- **Master_Data_Module**: 제품(Product), 칼라(Color), 업체(Supplier), 공장(Factory), 시즌(Season) 5종 마스터 데이터 관리 모듈
- **Weekly_Module**: MK 위클리(32열) + Coach 위클리(34열) 통합 페이지 (브랜드 탭 전환)
- **Normalization_Module**: Description 정규화 엔진 UI (토큰 사전 관리, 매칭 확인 큐, 통계)
- **Dashboard_Module**: 기본 KPI 카드 + 최근 활동 대시보드
- **Layout_Module**: shadcn/ui Sidebar + Sheet 기반 반응형 레이아웃 (사이드바, 헤더, 모바일 대응)
- **Admin_User**: 시스템 관리자 역할 (role = 'admin')
- **Pending_User**: 회원가입 후 관리자 승인 대기 중인 사용자 (is_active = false)
- **Approved_User**: 관리자가 승인한 활성 사용자 (is_active = true)
- **Confirmation_Dialog**: 중요 데이터 변경(삭제, 상태 변경 등) 전 사용자 의사를 확인하는 모달 다이얼로그
- **Inline_Edit**: 테이블 셀을 클릭하여 직접 값을 수정하는 편집 방식
- **Virtual_Scroll**: 대용량 행(1,000~30,000행)을 DOM에 전부 렌더링하지 않고 뷰포트 내 행만 렌더링하는 기법
- **Brand_Tab**: MK / Coach 브랜드를 탭으로 전환하는 UI 요소
- **Row_Color**: 위클리 행의 출고 상태를 나타내는 색상 코딩 (WHITE=미출고, ORANGE=출고완료, GRAY=캔슬)
- **Token_Dictionary**: Description을 구성하는 토큰(BRAND_PREFIX, PRODUCT_TYPE, QUALITY 등)을 분류·관리하는 사전 테이블

## Requirements

### Requirement 1: shadcn/ui 기반 공유 컴포넌트 라이브러리 구축

**User Story:** 개발자로서, packages/ui에 shadcn/ui 기반 공유 컴포넌트 라이브러리를 구축하여, 모든 페이지에서 일관된 디자인 시스템을 사용하고 싶다.

#### Acceptance Criteria

1. THE UI_Library SHALL shadcn/ui의 Button, Input, Label, Select, Dialog, AlertDialog, Table, Card, Badge, Toast(Sonner), Sidebar, Sheet, Tabs, DropdownMenu, Separator, Skeleton, ScrollArea, Tooltip, Popover, Command, Pagination 컴포넌트를 포함한다.
2. THE UI_Library SHALL Tailwind CSS 변수 기반 테마 시스템(CSS custom properties)을 사용하여 라이트/다크 모드 전환을 지원한다.
3. THE UI_Library SHALL 모든 컴포넌트를 packages/ui/src/components/ui/ 경로에서 내보내고, apps/web에서 `@solto/ui` 경로로 임포트할 수 있도록 패키지를 구성한다.
4. THE UI_Library SHALL cn() 유틸리티 함수(clsx + tailwind-merge)를 제공하여 조건부 클래스 병합을 지원한다.
5. THE UI_Library SHALL 데이터 밀도가 높은 ERP 용도에 맞게 기본 패딩과 폰트 크기를 컴팩트하게 설정한다 (기본 텍스트 14px, 테이블 셀 패딩 8px 이하).

### Requirement 2: 인증 시스템 — 로그인

**User Story:** 사용자로서, 이메일과 비밀번호로 로그인하여 ERP 시스템에 접근하고 싶다.

#### Acceptance Criteria

1. WHEN 사용자가 로그인 폼에 유효한 이메일과 비밀번호를 입력하고 제출하면, THE Auth_Module SHALL Supabase Auth를 통해 인증을 수행하고 대시보드 페이지로 리다이렉트한다.
2. WHEN 사용자가 잘못된 이메일 또는 비밀번호를 입력하면, THE Auth_Module SHALL "이메일 또는 비밀번호가 올바르지 않습니다" 오류 메시지를 표시한다.
3. WHEN Pending_User가 로그인을 시도하면, THE Auth_Module SHALL "관리자 승인 대기 중입니다" 메시지를 표시하고 세션을 종료한다.
4. THE Auth_Module SHALL 로그인 폼을 shadcn/ui Card, Input, Button, Label 컴포넌트로 구성한다.
5. WHEN 로그인 요청이 처리 중이면, THE Auth_Module SHALL 제출 버튼에 로딩 스피너를 표시하고 중복 제출을 방지한다.
6. THE Auth_Module SHALL 로그인 폼에 Zod 스키마 기반 클라이언트 사이드 유효성 검사를 적용한다 (이메일 형식, 비밀번호 필수).
7. THE Auth_Module SHALL 비밀번호 재설정 링크를 로그인 폼에 제공하고, 클릭 시 Supabase Auth의 이메일 기반 비밀번호 재설정 플로우를 실행한다.

### Requirement 3: 인증 시스템 — 회원가입 및 관리자 승인

**User Story:** 신규 사용자로서, 이메일로 회원가입하고 관리자 승인을 받아 시스템에 접근하고 싶다.

#### Acceptance Criteria

1. WHEN 사용자가 회원가입 폼에 이름, 이메일, 비밀번호, 요청 역할을 입력하고 제출하면, THE Auth_Module SHALL Supabase Auth에 계정을 생성하고 user_profiles 테이블에 is_active=false로 프로필을 저장한다.
2. WHEN 회원가입이 완료되면, THE Auth_Module SHALL "관리자 승인 후 로그인할 수 있습니다" 안내 페이지로 이동한다.
3. THE Auth_Module SHALL 회원가입 폼에 Zod 스키마 기반 유효성 검사를 적용한다 (이름 2자 이상, 이메일 형식, 비밀번호 8자 이상 영문+숫자, 역할 필수 선택).
4. THE Auth_Module SHALL 비밀번호 강도 표시기를 회원가입 폼에 제공한다.
5. THE Auth_Module SHALL 회원가입 폼을 shadcn/ui Card, Input, Button, Label, Select 컴포넌트로 구성한다.
6. WHEN Admin_User가 관리자 페이지에서 Pending_User 목록을 조회하면, THE Auth_Module SHALL 이름, 이메일, 요청 역할, 가입일을 테이블로 표시한다.
7. WHEN Admin_User가 Pending_User를 승인하면, THE Auth_Module SHALL 해당 사용자의 is_active를 true로, role을 지정된 값으로 업데이트한다.
8. WHEN Admin_User가 Pending_User를 거부하면, THE Auth_Module SHALL 거부 사유를 입력받고 해당 사용자의 rejection_reason 필드에 저장한다.
9. WHEN Admin_User가 사용자 승인 또는 거부를 실행하기 전에, THE System SHALL Confirmation_Dialog를 표시하여 의사를 확인한다.

### Requirement 4: 인증 시스템 — 세션 및 라우트 보호

**User Story:** 시스템 관리자로서, 인증되지 않은 사용자의 접근을 차단하고 역할별 페이지 접근을 제어하고 싶다.

#### Acceptance Criteria

1. WHEN 인증되지 않은 사용자가 보호된 페이지에 접근하면, THE System SHALL 로그인 페이지로 리다이렉트한다.
2. WHEN Approved_User가 권한이 없는 페이지에 접근하면, THE System SHALL 403 Forbidden 페이지를 표시한다.
3. THE System SHALL Next.js Middleware를 사용하여 모든 보호된 라우트에 대해 Supabase 세션 유효성을 검증한다.
4. WHILE 사용자가 로그인 상태이면, THE Layout_Module SHALL 헤더에 사용자 이름과 역할을 표시하고 로그아웃 버튼을 제공한다.
5. WHEN 사용자가 로그아웃 버튼을 클릭하면, THE Auth_Module SHALL Supabase 세션을 종료하고 로그인 페이지로 리다이렉트한다.

### Requirement 5: 사이드바 및 레이아웃 시스템

**User Story:** 사용자로서, 깔끔한 사이드바 네비게이션과 반응형 레이아웃을 통해 ERP 기능에 쉽게 접근하고 싶다.

#### Acceptance Criteria

1. THE Layout_Module SHALL shadcn/ui Sidebar 컴포넌트를 사용하여 좌측 사이드바 네비게이션을 구현한다.
2. THE Layout_Module SHALL 사이드바에 다음 메뉴 그룹을 표시한다: 대시보드, 마스터 데이터(제품/칼라/업체/공장/시즌), 위클리 마스터, Description 정규화(토큰 사전/매칭 큐/통계), 관리자(사용자 관리 — admin 역할만 표시).
3. THE Layout_Module SHALL 현재 활성 메뉴 항목을 시각적으로 강조 표시한다.
4. WHEN 화면 너비가 768px 미만이면, THE Layout_Module SHALL 사이드바를 숨기고 shadcn/ui Sheet 컴포넌트를 사용한 슬라이드 오버 메뉴로 전환한다.
5. WHEN 화면 너비가 768px 이상이면, THE Layout_Module SHALL 사이드바를 접기/펼치기 토글 버튼을 제공한다.
6. THE Layout_Module SHALL 사이드바 상단에 솔토 로고와 "SOLTO ERP" 텍스트를 표시한다.
7. THE Layout_Module SHALL 사이드바 하단에 로그인한 사용자의 이름, 역할, 로그아웃 버튼을 표시한다.
8. THE Layout_Module SHALL 메인 콘텐츠 영역 상단에 브레드크럼 네비게이션을 표시한다.
9. THE Layout_Module SHALL 역할 기반으로 사이드바 메뉴 항목의 표시 여부를 제어한다 (관리자 메뉴는 admin 역할에만 표시).

### Requirement 6: 마스터 데이터 — 제품(Product) 관리

**User Story:** 오더팀 담당자로서, 제품 마스터 데이터를 조회·생성·수정·삭제하여 정확한 제품 정보를 유지하고 싶다.

#### Acceptance Criteria

1. THE Master_Data_Module SHALL 제품 목록을 shadcn/ui Table 컴포넌트로 표시하고, 내부코드, 정규화명, 브랜드, 제품유형, 두께, 상태 컬럼을 포함한다.
2. THE Master_Data_Module SHALL 제품 목록에 텍스트 검색(내부코드, 정규화명, T코드 통합 검색) 기능을 제공한다.
3. THE Master_Data_Module SHALL 제품 목록에 브랜드(MK/COACH/KS), 제품유형, 상태별 필터 기능을 제공한다.
4. THE Master_Data_Module SHALL 제품 목록에 컬럼별 오름차순/내림차순 정렬 기능을 제공한다.
5. THE Master_Data_Module SHALL 제품 목록에 페이지네이션(페이지당 20/50/100건 선택)을 제공한다.
6. WHEN 사용자가 "제품 추가" 버튼을 클릭하면, THE Master_Data_Module SHALL shadcn/ui Dialog 컴포넌트로 제품 생성 폼을 표시한다.
7. THE Master_Data_Module SHALL 제품 생성/수정 폼에 Zod 스키마 기반 유효성 검사를 적용한다 (내부코드 필수, 정규화명 필수, 브랜드 필수, 제품유형 필수, 단위 필수).
8. WHEN 사용자가 제품 행의 편집 버튼을 클릭하면, THE Master_Data_Module SHALL 해당 제품 정보가 채워진 수정 Dialog를 표시한다.
9. WHEN 사용자가 제품 삭제를 요청하면, THE System SHALL Confirmation_Dialog를 표시하고 확인 후 soft delete(deleted_at 설정)를 수행한다.
10. WHEN 제품 생성/수정/삭제가 성공하면, THE System SHALL Toast 알림으로 결과를 표시하고 목록을 갱신한다.

### Requirement 7: 마스터 데이터 — 칼라(Color) 관리

**User Story:** 오더팀 담당자로서, 칼라 마스터 데이터를 관리하여 정확한 칼라 정보를 유지하고 싶다.

#### Acceptance Criteria

1. THE Master_Data_Module SHALL 칼라 목록을 shadcn/ui Table 컴포넌트로 표시하고, 정규화명, P코드, 브랜드, 상태 컬럼을 포함한다.
2. THE Master_Data_Module SHALL 칼라 목록에 텍스트 검색(정규화명, P코드), 브랜드 필터, 상태 필터, 컬럼 정렬, 페이지네이션을 제공한다.
3. WHEN 사용자가 "칼라 추가" 버튼을 클릭하면, THE Master_Data_Module SHALL Dialog로 칼라 생성 폼을 표시한다.
4. THE Master_Data_Module SHALL 칼라 생성/수정 폼에 Zod 스키마 기반 유효성 검사를 적용한다 (정규화명 필수, 브랜드 필수).
5. WHEN 사용자가 칼라 삭제를 요청하면, THE System SHALL Confirmation_Dialog를 표시하고 확인 후 soft delete를 수행한다.
6. WHEN 칼라 생성/수정/삭제가 성공하면, THE System SHALL Toast 알림으로 결과를 표시하고 목록을 갱신한다.

### Requirement 8: 마스터 데이터 — 업체(Supplier) 관리

**User Story:** 오더팀 담당자로서, 봉제업체 마스터 데이터를 관리하여 정확한 거래처 정보를 유지하고 싶다.

#### Acceptance Criteria

1. THE Master_Data_Module SHALL 업체 목록을 shadcn/ui Table 컴포넌트로 표시하고, 정식명, 약칭, 국가, 담당 브랜드, 결제조건, 상태 컬럼을 포함한다.
2. THE Master_Data_Module SHALL 업체 목록에 텍스트 검색(정식명, 약칭), 브랜드 필터, 국가 필터, 컬럼 정렬, 페이지네이션을 제공한다.
3. WHEN 사용자가 "업체 추가" 버튼을 클릭하면, THE Master_Data_Module SHALL Dialog로 업체 생성 폼을 표시한다.
4. THE Master_Data_Module SHALL 업체 생성/수정 폼에 Zod 스키마 기반 유효성 검사를 적용한다 (정식명 필수, 약칭 필수, 국가 필수, 담당 브랜드 1개 이상 필수).
5. WHEN 사용자가 업체 삭제를 요청하면, THE System SHALL Confirmation_Dialog를 표시하고 확인 후 soft delete를 수행한다.
6. WHEN 업체 생성/수정/삭제가 성공하면, THE System SHALL Toast 알림으로 결과를 표시하고 목록을 갱신한다.

### Requirement 9: 마스터 데이터 — 공장(Factory) 관리

**User Story:** 시스템 관리자로서, 공장 마스터 데이터를 관리하여 생산 거점 정보를 유지하고 싶다.

#### Acceptance Criteria

1. THE Master_Data_Module SHALL 공장 목록을 shadcn/ui Table 컴포넌트로 표시하고, 공장명, 위치, 국가, 공장유형, 월간용량, 상태 컬럼을 포함한다.
2. THE Master_Data_Module SHALL 공장 목록에 텍스트 검색, 국가 필터, 공장유형 필터, 컬럼 정렬, 페이지네이션을 제공한다.
3. WHEN 사용자가 "공장 추가" 버튼을 클릭하면, THE Master_Data_Module SHALL Dialog로 공장 생성 폼을 표시한다.
4. THE Master_Data_Module SHALL 공장 생성/수정 폼에 Zod 스키마 기반 유효성 검사를 적용한다 (공장명 필수, 위치 필수, 국가 필수, 공장유형 필수).
5. WHEN 사용자가 공장 삭제를 요청하면, THE System SHALL Confirmation_Dialog를 표시하고 확인 후 soft delete를 수행한다.
6. WHEN 공장 생성/수정/삭제가 성공하면, THE System SHALL Toast 알림으로 결과를 표시하고 목록을 갱신한다.

### Requirement 10: 마스터 데이터 — 시즌(Season) 관리

**User Story:** 시스템 관리자로서, 시즌 마스터 데이터를 관리하여 시즌별 데이터 분류와 마감 제어를 수행하고 싶다.

#### Acceptance Criteria

1. THE Master_Data_Module SHALL 시즌 목록을 shadcn/ui Table 컴포넌트로 표시하고, 시즌코드, 브랜드, 연도, 시즌유형, FY코드, 상태 컬럼을 포함한다.
2. THE Master_Data_Module SHALL 시즌 목록에 브랜드 필터, 상태 필터(ACTIVE/CLOSED), 컬럼 정렬, 페이지네이션을 제공한다.
3. WHEN 사용자가 "시즌 추가" 버튼을 클릭하면, THE Master_Data_Module SHALL Dialog로 시즌 생성 폼을 표시한다.
4. THE Master_Data_Module SHALL 시즌 생성/수정 폼에 Zod 스키마 기반 유효성 검사를 적용한다 (시즌코드 필수, 브랜드 필수, 연도 필수, 시즌유형 필수).
5. WHEN Admin_User가 시즌 상태를 CLOSED로 변경하면, THE System SHALL Confirmation_Dialog를 표시하고 확인 후 해당 시즌의 데이터 편집을 잠금 처리한다.
6. WHEN 시즌 생성/수정/상태변경이 성공하면, THE System SHALL Toast 알림으로 결과를 표시하고 목록을 갱신한다.

### Requirement 11: 위클리 마스터 — MK+Coach 통합 페이지

**User Story:** 오더팀 담당자로서, MK와 Coach 위클리 데이터를 하나의 페이지에서 브랜드 탭으로 전환하며 조회·편집하고 싶다.

#### Acceptance Criteria

1. THE Weekly_Module SHALL Brand_Tab(MK / Coach)을 shadcn/ui Tabs 컴포넌트로 제공하여 브랜드별 위클리 뷰를 전환한다.
2. WHEN MK 탭이 선택되면, THE Weekly_Module SHALL MK 위클리 32열 구조(TYPE, FACTORY NAME, PO#, MK ARTICLE NAME, MATERIAL COLOR, Q'ty, Actual ship Q'ty, Open Q'ty, UNIT, PO ISSUED DATE, 업체 납기, 공장 납기, SUPPLIER ACTUAL ETD, INVOICE#, PI 발송여부, PAYMENT TERMS, Selling Unit Price, Selling Total, Buying Unit Price, Buying Total, DESTINATION, SHIP METHOD, COMMENTS, DIVISION, ETD, B&S 여부, DEV STATUS, PHYSICAL TEST, TEST DATE)를 표시한다.
3. WHEN Coach 탭이 선택되면, THE Weekly_Module SHALL Coach 위클리 34열 구조(FG vendor, PO number, ML, Order Date, confirmed x-mill, Actual ship date, Order Q'ty, Actual Shipped Q'ty, Open Q'ty, Unit, LT, CM#, Color, Description, Invoice#, Factory Price, Base Price, Tooling cost, Surcharge, Final Price, Total Order Value, Ship mode, Plan month, Month plan details, Intro & Blanket Details, Item Code, Order Priority, SP Request, Remarks)를 표시한다.
4. THE Weekly_Module SHALL TanStack Table v8과 @tanstack/react-virtual을 사용하여 Virtual_Scroll을 구현하고, 최대 30,000행을 성능 저하 없이 렌더링한다.
5. THE Weekly_Module SHALL 좌측 핵심 컬럼(업체명, PO#, 아이템명, 칼라)을 고정 열(frozen columns)로 설정하여 가로 스크롤 시에도 표시한다.
6. THE Weekly_Module SHALL Inline_Edit를 지원하여 편집 가능한 셀을 클릭하면 해당 셀이 입력 모드로 전환되고, Enter 키로 저장, Esc 키로 취소한다.
7. THE Weekly_Module SHALL Row_Color를 적용하여 행의 출고 상태에 따라 배경색을 표시한다 (WHITE=미출고, ORANGE=출고완료, GRAY=캔슬).
8. THE Weekly_Module SHALL 다중 컬럼 필터(업체, 시즌, 상태, 납기 범위)와 다중 컬럼 정렬을 제공한다.
9. THE Weekly_Module SHALL 전체 텍스트 검색 입력란을 제공하여 모든 컬럼에서 키워드를 검색한다.
10. THE Weekly_Module SHALL Open Q'ty(= Q'ty - Actual ship Q'ty)와 Selling/Buying Total(= Q'ty × Unit Price)을 자동 계산하여 표시한다.
11. WHEN 사용자가 위클리 셀 값을 변경하면, THE Weekly_Module SHALL Server Action을 통해 DB에 저장하고 성공/실패를 Toast로 알린다.
12. THE Weekly_Module SHALL 시즌별 필터 또는 탭을 제공하여 특정 시즌의 데이터만 조회할 수 있도록 한다.

### Requirement 12: Description 정규화 — 토큰 사전 관리

**User Story:** 오더팀 담당자로서, Description을 구성하는 토큰 사전을 관리하여 정규화 정확도를 높이고 싶다.

#### Acceptance Criteria

1. THE Normalization_Module SHALL 토큰 사전 목록을 shadcn/ui Table 컴포넌트로 표시하고, 토큰, 카테고리(BRAND_PREFIX/PRODUCT_TYPE/QUALITY/THICKNESS/WIDTH/SIDED/BACKING/PATTERN/MODIFIER/SEPARATOR), 정규화 형태, 동의어, 우선순위, 상태 컬럼을 포함한다.
2. THE Normalization_Module SHALL 토큰 사전 목록에 텍스트 검색(토큰, 정규화 형태), 카테고리 필터, 컬럼 정렬, 페이지네이션을 제공한다.
3. WHEN 사용자가 "토큰 추가" 버튼을 클릭하면, THE Normalization_Module SHALL Dialog로 토큰 생성 폼을 표시한다.
4. THE Normalization_Module SHALL 토큰 생성/수정 폼에 Zod 스키마 기반 유효성 검사를 적용한다 (토큰 필수, 카테고리 필수).
5. WHEN 사용자가 토큰 삭제를 요청하면, THE System SHALL Confirmation_Dialog를 표시하고 확인 후 삭제를 수행한다.
6. WHEN 토큰 생성/수정/삭제가 성공하면, THE System SHALL Toast 알림으로 결과를 표시하고 목록을 갱신한다.

### Requirement 13: Description 정규화 — 매칭 확인 큐

**User Story:** 오더팀 담당자로서, AI가 제안한 Description 매칭 결과를 확인·승인·거부하여 제품 Alias를 관리하고 싶다.

#### Acceptance Criteria

1. THE Normalization_Module SHALL 미확인 ProductAlias 목록을 shadcn/ui Table 컴포넌트로 표시하고, 원본 Description, 매칭된 제품명, 신뢰도(confidence), 출처 업체, 생성일 컬럼을 포함한다.
2. THE Normalization_Module SHALL 매칭 확인 큐에 신뢰도 범위 필터(0.85 이상/0.70~0.85/0.70 미만), 업체 필터를 제공한다.
3. WHEN 사용자가 매칭 항목의 "승인" 버튼을 클릭하면, THE Normalization_Module SHALL 해당 ProductAlias의 verified를 true로, verified_by를 현재 사용자로 업데이트한다.
4. WHEN 사용자가 매칭 항목의 "거부" 버튼을 클릭하면, THE Normalization_Module SHALL 해당 ProductAlias를 삭제하거나 비활성화한다.
5. WHEN 사용자가 매칭 항목의 "다른 제품 선택" 버튼을 클릭하면, THE Normalization_Module SHALL 제품 검색 Dialog를 표시하여 올바른 제품을 선택할 수 있도록 한다.
6. THE Normalization_Module SHALL 승인/거부 액션 전에 Confirmation_Dialog를 표시하여 의사를 확인한다.
7. WHEN 승인/거부가 성공하면, THE System SHALL Toast 알림으로 결과를 표시하고 큐 목록을 갱신한다.

### Requirement 14: Description 정규화 — 통계 대시보드

**User Story:** 오더팀 담당자로서, Description 정규화 현황을 한눈에 파악하여 미처리 건을 관리하고 싶다.

#### Acceptance Criteria

1. THE Normalization_Module SHALL 정규화 통계를 shadcn/ui Card 컴포넌트로 표시한다: 전체 Alias 수, 확인 완료 수, 미확인 수, 평균 신뢰도.
2. THE Normalization_Module SHALL 카테고리별 토큰 분포를 표시한다 (각 카테고리의 토큰 수).
3. THE Normalization_Module SHALL 최근 7일간 매칭 처리 추이(일별 승인/거부 건수)를 표시한다.

### Requirement 15: 대시보드

**User Story:** 사용자로서, 로그인 후 주요 KPI와 최근 활동을 한눈에 파악하고 싶다.

#### Acceptance Criteria

1. THE Dashboard_Module SHALL 기본 KPI를 shadcn/ui Card 컴포넌트로 표시한다: 활성 시즌 수, 전체 오더 라인 수, 미출고 잔량(Open Q'ty 합계), 미확인 매칭 건수.
2. THE Dashboard_Module SHALL 최근 활동 목록을 표시한다: 최근 생성/수정된 오더 라인, 최근 승인된 매칭, 최근 등록된 제품/칼라 (최대 10건).
3. THE Dashboard_Module SHALL 각 KPI 카드에 Skeleton 로딩 상태를 표시한다.
4. THE Dashboard_Module SHALL 대시보드 페이지를 로그인 후 기본 랜딩 페이지로 설정한다.

### Requirement 16: 공통 UI/UX 패턴

**User Story:** 사용자로서, 일관된 UI 패턴을 통해 직관적으로 시스템을 사용하고 싶다.

#### Acceptance Criteria

1. THE System SHALL 모든 데이터 변경 성공/실패 시 shadcn/ui Toast(Sonner) 컴포넌트로 알림을 표시한다 (성공=초록, 실패=빨강, 경고=노랑).
2. THE System SHALL 모든 삭제 및 중요 상태 변경 전에 shadcn/ui AlertDialog 컴포넌트로 Confirmation_Dialog를 표시한다.
3. THE System SHALL 데이터 로딩 중 shadcn/ui Skeleton 컴포넌트로 로딩 상태를 표시한다 (테이블, 카드).
4. THE System SHALL 데이터가 없을 때 빈 상태 안내 메시지와 액션 버튼(예: "첫 제품을 추가하세요")을 표시한다.
5. THE System SHALL 서버 에러 발생 시 에러 메시지와 재시도 버튼을 표시한다.
6. THE System SHALL 한국어를 기본 UI 언어로 사용한다.
7. THE System SHALL 통화 표시에 KRW(₩)와 USD($) 포맷을 자동 적용한다.
8. THE System SHALL 모든 테이블에 행 호버 효과와 선택 상태 시각적 피드백을 제공한다.
9. THE System SHALL 폼 제출 중 버튼에 로딩 스피너를 표시하고 중복 제출을 방지한다.
