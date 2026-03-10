# Implementation Plan: Phase 1 UI 전면 재구축

## Overview

기존 스캐폴딩 수준의 raw HTML+Tailwind 구현을 폐기하고, shadcn/ui 기반 컴포넌트 시스템 위에 인증, 마스터 데이터 5종, 위클리 통합, Description 정규화, 대시보드, 사이드바/레이아웃, 조직도/주소록, 시스템 관리를 재구현한다. TypeScript + Next.js 14 App Router + Supabase 기반, 한국어 UI 기본.

대상 모듈: Y(공통UI), C(인증), D(마스터데이터), E(위클리), F(정규화), S(대시보드 기본), AD(조직도/주소록), AF(시스템관리)

## Tasks

- [x]   1. packages/ui — shadcn/ui 공유 컴포넌트 라이브러리 구축
    - [x] 1.1 packages/ui 패키지 재구성 및 shadcn/ui 초기 설정
    - [x] 1.2 shadcn/ui 핵심 컴포넌트 설치 및 내보내기 (1차: 기본 — Button, Input, Label, Select, Card, Badge, Separator, Skeleton, ScrollArea, Tooltip)
    - [x] 1.3 shadcn/ui 핵심 컴포넌트 설치 및 내보내기 (2차: 복합 — Dialog, AlertDialog, Sheet, Tabs, DropdownMenu, Popover, Command, Pagination, Table)
    - [x] 1.4 Sidebar 컴포넌트 및 Sonner(Toast) 설치
    - [x] 1.5 globals.css 테마 변수 및 다크 모드 설정
    - _Requirements: 1.1~1.5_

- [x]   2. Checkpoint — packages/ui 빌드 확인

- [x]   3. 공통 UI 패턴 컴포넌트 구현
    - [x] 3.1 공통 래퍼 컴포넌트 (ConfirmDialog, EmptyState, ErrorState, LoadingButton)
    - [x] 3.2 통화 포맷 유틸리티 (formatCurrency) 및 Toast 헬퍼
    - [x] 3.3 공통 DataTable 컴포넌트 (TanStack Table v8 기반, 검색/필터/정렬/페이지네이션)
    - _Requirements: 16.1~16.9_

- [x]   4. 인증 시스템 — 로그인 페이지
    - [x] 4.1 로그인 페이지 UI 재구현 (shadcn/ui Card, Zod 검증, LoadingButton)
    - [x] 4.2 로그인 Server Action 재구현 (signInWithPassword, Pending_User 차단, 비밀번호 재설정)
    - _Requirements: 2.1~2.7_

- [x]   5. 인증 시스템 — 회원가입 및 관리자 승인
    - [x] 5.1 회원가입 페이지 UI (Zod 검증, 비밀번호 강도 표시기)
    - [x] 5.2 회원가입 Server Action 및 대기 페이지
    - [x] 5.3 관리자 사용자 관리 페이지 (승인/거부 + ConfirmDialog)
    - _Requirements: 3.1~3.9_

- [x]   6. 사이드바 및 레이아웃 시스템 재구축
    - [x] 6.1 `apps/web/src/components/app-sidebar.tsx` 재작성 — shadcn/ui Sidebar 컴포넌트 기반
        - 메뉴 그룹: 대시보드, 오더관리(PO/위클리/PI), 출고관리(출고/선적), 개발관리(개발차트/전사지/라벨), 경리(B&S/물품대), 리포트(데일리/Projection), 마스터데이터(제품/칼라/업체/공장/시즌), 정규화(토큰사전/매칭큐), 이메일, 캘린더, 관리자(사용자관리/시스템설정)
        - 현재 활성 메뉴 하이라이트 (usePathname 기반)
        - 역할 기반 메뉴 표시/숨김 (ROLE_ROUTES 매핑)
        - 사이드바 상단: 솔토 로고 + "SOLTO ERP"
        - 사이드바 하단: 사용자 이름/역할 + 로그아웃 버튼
        - 접기/펼치기 토글 (768px 이상)
    - [x] 6.2 `apps/web/src/app/layout.tsx` 재작성 — SidebarProvider + 반응형 레이아웃
        - 768px 미만: Sheet 기반 슬라이드 오버 메뉴
        - 768px 이상: 고정 사이드바 + 접기/펼치기
        - 메인 콘텐츠 상단 브레드크럼 네비게이션 (Y-03)
        - 헤더에 사용자 이름/역할 표시 + 로그아웃 버튼
    - [x] 6.3 `apps/web/src/components/breadcrumb-nav.tsx` 생성 — 경로 기반 자동 브레드크럼
        - 라우트 매핑 테이블 (예: /po → "오더 관리 > PO 관리")
        - shadcn/ui Breadcrumb 컴포넌트 활용
    - _Requirements: 5.1~5.9, Y-02, Y-03_

- [x]   7. 마스터 데이터 — 제품(Product) 관리 UI 재구축
    - [x] 7.1 `apps/web/src/app/master/products/page.tsx` 재작성 — DataTable 기반 제품 목록
        - 컬럼: internal_code, canonical_name, brand, product_type, thickness, width, backing, coach_t_code, status
        - 텍스트 검색 (internal_code + canonical_name + coach_t_code 통합)
        - 필터: brand(MK/COACH/KS), product_type, status
        - 컬럼별 정렬 + 페이지네이션(20/50/100)
    - [x] 7.2 제품 생성/수정 Dialog 컴포넌트
        - `apps/web/src/app/master/products/_components/product-form-dialog.tsx`
        - Zod 스키마 검증 (internal_code 자동생성, canonical_name 필수, brand 필수, product_type 필수)
        - 생성 모드 / 수정 모드 (기존 데이터 프리필)
    - [x] 7.3 제품 삭제 (soft delete + ConfirmDialog) + CRUD Toast 알림
    - [x] 7.4 ProductAlias 관리 UI — 제품 상세 내 Alias 목록/추가/삭제 탭
    - _Requirements: 6.1~6.10, D-01~D-12_

- [x]   8. 마스터 데이터 — 칼라(Color) 관리 UI 재구축
    - [x] 8.1 `apps/web/src/app/master/colors/page.tsx` 재작성 — DataTable 기반 칼라 목록
        - 컬럼: canonical_name, p_code, hex_code, brand, status
        - 검색/필터(brand, status)/정렬/페이지네이션
    - [x] 8.2 칼라 생성/수정 Dialog (Zod 검증, P코드 PXXXXX 형식)
    - [x] 8.3 칼라 삭제 (soft delete + ConfirmDialog) + CRUD Toast
    - _Requirements: 7.1~7.6, D-15~D-20_

- [x]   9. 마스터 데이터 — 업체(Supplier) 관리 UI 재구축
    - [x] 9.1 `apps/web/src/app/master/suppliers/page.tsx` 재작성 — DataTable 기반 업체 목록
        - 컬럼: name, short_name, country, brand_domain, payment_terms, status
        - 검색/필터(brand_domain, country)/정렬/페이지네이션
    - [x] 9.2 업체 생성/수정 Dialog (Zod 검증)
    - [x] 9.3 업체 삭제 (soft delete + ConfirmDialog) + CRUD Toast
    - _Requirements: 8.1~8.6, D-21~D-24_

- [x]   10. 마스터 데이터 — 공장(Factory) + 시즌(Season) 관리 UI 재구축
    - [x] 10.1 `apps/web/src/app/master/factories/page.tsx` 재작성 — DataTable 기반 공장 목록
        - 컬럼: name, location, country, factory_type, capacity_monthly, status
        - CRUD Dialog + Zod 검증 + ConfirmDialog
    - [x] 10.2 `apps/web/src/app/master/seasons/page.tsx` 재작성 — DataTable 기반 시즌 목록
        - 컬럼: code, brand, year, season_type, fy_code, status
        - CRUD Dialog + Zod 검증
        - 시즌 CLOSED 시 데이터 잠금 ConfirmDialog
    - _Requirements: 9.1~9.6, 10.1~10.6, D-26~D-31_

- [x]   11. 위클리 마스터 — MK+Coach 통합 페이지 재구축
    - [x] 11.1 `apps/web/src/app/weekly/page.tsx` 재작성 — MK/Coach 브랜드 탭 전환 (shadcn/ui Tabs)
    - [x] 11.2 MK 위클리 32열 컬럼 정의 + Coach 위클리 34열 컬럼 정의
        - TanStack Table v8 columnDef 배열 생성 (기존 weekly-columns.ts 활용)
        - 좌측 고정 열 (업체명, PO#, 아이템명, 칼라) — sticky column 구현
    - [x] 11.3 TanStack Table v8 + @tanstack/react-virtual 가상 스크롤 구현
        - 기존 `packages/ui/src/components/data-table/virtual-data-table.tsx` 활용
        - 최대 30,000행 성능 목표 (< 5초 렌더링)
        - 행 색상 코딩 (WHITE=미출고, ORANGE=출고완료, GRAY=캔슬)
    - [x] 11.4 인라인 편집 (InlineEditCell) 재구현
        - 기존 `packages/ui/src/components/data-table/inline-edit-cell.tsx` 활용
        - 셀 클릭 → 편집 모드, Tab → 다음 셀, Enter → 저장, Esc → 취소
        - Server Action 호출 → DB 저장 + Toast 알림
        - Optimistic Locking (updated_at 기반 충돌 방지)
    - [x] 11.5 다중 컬럼 필터 (업체, 시즌, 상태, 납기 범위) + 다중 컬럼 정렬 + 전체 텍스트 검색
    - [x] 11.6 시즌별 탭/필터 (동적 시즌 로드)
    - [x] 11.7 Excel 내보내기/가져오기 버튼 연동 (기존 Server Action 활용)
    - _Requirements: 11.1~11.12, E-01~E-16_

- [x]   12. Description 정규화 UI 재구축
    - [x] 12.1 `apps/web/src/app/normalization/dictionary/page.tsx` 재작성 — 토큰 사전 DataTable
        - 컬럼: token, category, canonical_form, synonyms, priority, status
        - 카테고리 필터 + 검색 + 정렬 + 페이지네이션
        - 토큰 생성/수정/비활성화 Dialog + ConfirmDialog
    - [x] 12.2 `apps/web/src/app/normalization/queue/page.tsx` 재작성 — 매칭 확인 큐
        - 미확인 ProductAlias 목록 (원본 Description, 매칭 제품, confidence, 출처 업체)
        - 신뢰도 범위 Badge (≥0.85 / 0.70~0.85 / <0.70)
        - 액션: 승인 / 거부 + ConfirmDialog
        - 일괄 승인 (체크박스 선택)
    - [x] 12.3 `apps/web/src/app/normalization/stats/page.tsx` 재작성 — 정규화 통계
        - 통계 카드: 전체 Alias, 확인 완료, 미확인, 평균 신뢰도 (shadcn/ui Card)
        - Confidence 분포 바 차트
    - _Requirements: 12.1~12.6, 13.1~13.7, 14.1~14.3, F-01~F-15_

- [x]   13. 대시보드 기본 구현
    - [x] 13.1 `apps/web/src/app/page.tsx` 재작성 — 로그인 후 기본 랜딩 페이지
        - KPI 카드: 활성 시즌 수, 전체 오더 라인 수, 미출고 잔량(Open Q'ty 합계), 미확인 매칭 건수
        - Skeleton 로딩 상태
    - [x] 13.2 최근 활동 목록 (최근 생성/수정된 오더, 최근 승인된 매칭, 최근 등록 제품/칼라 — 최대 10건)
    - _Requirements: 15.1~15.4, S-01~S-04_

- [x]   14. 인증/권한 확장
    - [x] 14.1 권한 관리 UI — `apps/web/src/app/admin/settings/roles/page.tsx`
        - 역할별 메뉴 접근/데이터 접근 범위 조회·수정 화면
        - ROLE_ROUTES 매핑 관리 테이블
    - [x] 14.2 사용자 활동 로그 — `apps/web/src/app/admin/settings/activity-logs/page.tsx`
        - 로그인/로그아웃/페이지 접근 이력 기록
        - 액션 필터 + DataTable
    - [x] 14.3 데이터 잠금/해제 — `apps/web/src/app/admin/settings/data-lock/page.tsx`
        - 관리자가 특정 시즌 데이터를 잠금/해제 처리 (월말 마감 등)
    - _Requirements: C-16~C-18_

- [x]   15. 공통 UI/UX 확장
    - [x] 15.1 글로벌 검색 (Cmd+K) — `apps/web/src/components/global-search.tsx`
        - shadcn/ui Command 컴포넌트 활용
        - 제품/업체/칼라 통합 검색 + 바로가기 링크
    - [x] 15.2 빈 상태 + 에러 상태 전체 페이지 적용
        - 모든 DataTable에 EmptyState/ErrorState 컴포넌트 연동
    - [x] 15.3 키보드 단축키 확장 — `apps/web/src/hooks/use-keyboard-shortcuts.ts`
    - [x] 15.4 날짜 포맷 통일 (YYYY-MM-DD 기본) + 통화 포맷 전체 적용 (기존 lib/format.ts 활용)
    - _Requirements: Y-03, Y-07, Y-08, Y-09, Y-12, Y-13, Y-23_

- [x]   16. 조직도/주소록 (AD 모듈)
    - [x] 16.1 DB 마이그레이션 — user_profiles 확장 (department, phone, profile_image_url 컬럼)
    - [x] 16.2 `apps/web/src/app/admin/organization/page.tsx` — 조직도 화면
        - 부서별 트리 구조 (MK오더/코치오더/MK개발/코치개발/출고/경리/베트남)
        - 직원 프로필 카드 (이름, 직급, 부서, 이메일, 전화)
    - [x] 16.3 담당자 카드 팝오버 — `apps/web/src/components/user-card-popover.tsx`
        - 담당자 이름 클릭 시 연락처+역할 카드 표시
    - [x] 16.4 외부 거래처 연락처 관리 — suppliers.contacts JSONB 활용
    - [x] 16.5 통합 주소록 검색 (내부 직원 + 외부 거래처)
    - _Requirements: AD-01~AD-06_

- [x]   17. 시스템 관리 (AF 모듈)
    - [x] 17.1 `apps/web/src/app/admin/settings/page.tsx` 확장 — 시스템 설정 + 용어 관리 탭
        - 시스템 설정 CRUD + i18n 용어 관리 (Tabs 기반)
    - [x] 17.2 DB 마이그레이션 — system_notices, code_masters 테이블 (UI 준비 완료)
    - [x] 17.3 시스템 공지사항 관리 UI — `apps/web/src/app/admin/settings/notices/page.tsx`
    - [x] 17.4 코드 마스터 관리 UI — `apps/web/src/app/admin/settings/code-masters/page.tsx`
    - [x] 17.5 데이터 수작업 보정 화면 — `apps/web/src/app/admin/settings/data-correction/page.tsx`
        - ProductAlias 일괄 수정, OrderLine 일괄 보정, soft delete 복구
    - [x] 17.6 초기 데이터 마이그레이션 도구 — `apps/web/src/app/admin/settings/migration/page.tsx`
    - [x] 17.7 시스템 상태 모니터링 — `apps/web/src/app/admin/settings/monitoring/page.tsx`
        - DB 연결, Auth, Storage 상태 체크 + 테이블 통계
    - _Requirements: AF-01~AF-07, AF-09_

- [ ]   18. Checkpoint — 전체 빌드 + typecheck 확인
    - `npm run build` 성공 확인
    - `npm run typecheck` 성공 확인
    - 주요 페이지 라우팅 정상 동작 확인
