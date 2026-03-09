# 솔토 ERP (Solto ERP)

솔토 산업 통합 ERP 시스템 — 인조가죽 원단 제조/무역 중개 업무 자동화

## 기술 스택

- **모노레포**: Turborepo + npm workspaces
- **프론트엔드**: Next.js 14+ (App Router), Tailwind CSS, TanStack Table v8
- **백엔드/DB**: Supabase (PostgreSQL + Auth + RLS)
- **캐싱**: Vercel KV (Redis)
- **배포**: Vercel + GitHub Actions
- **Node.js**: 22.18.0

## 프로젝트 구조

```
solto-erp/
├── apps/
│   └── web/                    # Next.js 웹 애플리케이션
│       └── src/
│           ├── actions/        # Server Actions (CRUD)
│           ├── app/            # App Router 페이지
│           ├── components/     # 앱 전용 컴포넌트
│           └── lib/            # 유틸리티 (RBAC, 컬럼 정의)
├── packages/
│   ├── shared/                 # 공통 타입, 스키마, 유틸리티, 상수
│   ├── supabase/               # Supabase 클라이언트 팩토리
│   └── ui/                     # 공통 UI 컴포넌트
├── supabase/
│   ├── migrations/             # SQL 마이그레이션 (00001~00014)
│   ├── migrations/rollback/    # 롤백 스크립트
│   └── seed.sql                # 시드 데이터
└── .github/workflows/          # CI/CD 파이프라인
```

## 로컬 개발 환경 설정

### 1. Node.js 설치

```bash
nvm install 22.18.0
nvm use 22.18.0
```

### 2. 의존성 설치

```bash
npm install
```

### 3. 환경 변수 설정

```bash
cp .env.example .env
```

`.env` 파일에 Supabase 프로젝트 정보를 입력하세요:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

### 4. 개발 서버 실행

```bash
npm run dev
```

## 빌드 & 검증

```bash
npm run build       # 전체 빌드
npm run typecheck   # 타입 체크
npm run lint        # ESLint
```

## 배포

GitHub Actions `workflow_dispatch`로 수동 배포:

1. Actions 탭 → Deploy 워크플로우
2. 버전 입력 (예: v1.0.0)
3. 환경 선택 (production / preview)
4. Run workflow 클릭

필요 Secrets: `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`
