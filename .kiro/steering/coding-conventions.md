---
inclusion: auto
---

# 코딩 컨벤션

## 타입 규칙

- `any` 타입 사용 금지. 반드시 적절한 타입을 선언할 것.
- `as unknown as ...` 이중 캐스트 금지. 단일 `as` 캐스트는 필요시 허용.
- `Record<string, unknown>` 으로 Supabase 데이터를 캐스팅하지 말 것. Supabase가 이미 타입을 제공함.
- Supabase 쿼리 결과는 실제 테이블 스키마에 맞출 것. `any`나 `Record<string, unknown>`으로 우회 금지.
- Supabase `Tables<'table_name'>` 헬퍼 타입은 `@solto/supabase`에서 import.

## 컴포넌트 규칙

- 테이블은 반드시 `VirtualDataTable`을 `@solto/ui`에서 import하여 사용.
- `DataTable` (`@/components/data-table`) 사용 금지.
- `VirtualDataTable` props: `data`, `columns`, `rowHeight?`, `stickyColumns?`, `globalFilter?`, `onRowClick?`, `getRowClassName?`, `loading?`, `emptyMessage?`
- `searchKey`, `searchPlaceholder`, `pageSize` 등 DataTable 전용 props는 VirtualDataTable에 없음.
- `VirtualDataTable`을 `Card` 컴포넌트 안에 넣지 말 것. Card의 border/padding이 스크롤을 막음.

## 레이아웃 규칙

- `calc(100vh - Npx)` 같은 매직넘버 금지. `flex-1`로 공간을 채울 것.
- `sidebar-layout.tsx`의 main은 `overflow-auto`. 일반 페이지는 main이 스크롤을 담당.
- 테이블 중심 페이지 (VirtualDataTable + `flex-1 min-h-0` 래퍼 사용):
    - 최상위 div: `className="h-full overflow-hidden flex flex-col gap-4"`
    - 테이블 래퍼: `<div className="flex-1 min-h-0">` 안에 `VirtualDataTable` 배치.
    - `overflow-hidden`이 main 스크롤을 막고, 테이블이 내부 스크롤을 관리.
- 폼/콘텐츠 중심 페이지 (VirtualDataTable 없거나 보조적 사용):
    - 최상위 div: `className="flex flex-col gap-4"` (h-full 없음)
    - 또는 `className="space-y-4 p-4"` 등 자유 레이아웃.
    - 콘텐츠가 넘치면 main의 `overflow-auto`가 스크롤 생성.

## 코드 수정 방식

- 대량 파일 수정 시 스크립트(Node.js 등)로 코드를 수정하지 말 것. 파일별로 개별 수정.
- `git checkout`으로 작업 디렉토리 파일을 되돌리지 말 것. 커밋되지 않은 작업이 소실됨.

## 프로젝트 구조

- Next.js App Router + Supabase 백엔드
- Supabase 타입: `packages/supabase/src/types.ts` (자동 생성)
- 공유 타입: `packages/shared/src/types/`
- UI 컴포넌트: `packages/ui/` (`@solto/ui`)
- `user_profiles` 테이블에는 `team` 컬럼 있음 (`department` 아님)
- `comments` 테이블은 `user_profiles`에 FK 없음 (join 불가)
