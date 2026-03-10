# Requirements Document — SPEC-15 AI 어시스턴트 (자연어 질의)

## Introduction

솔토 ERP 시스템의 AI 어시스턴트(Module AH) 모듈을 구축한다. AI 어시스턴트는 모든 역할의 사용자가 자연어로 ERP 데이터를 질의할 수 있는 채팅 기반 인터페이스를 제공한다. "이번 달 MK 매출 얼마야?", "유성 공장 미출고 잔량 보여줘" 같은 자연어 질문을 Text-to-SQL 방식으로 처리하여, LLM이 DB 스키마를 참고하여 읽기 전용 SQL을 생성하고 실행한 뒤 결과를 자연어로 요약한다. CEO의 "돈 남는지 안 남는지만 알면 됨" 요구를 충족하면서, 각 역할별 데이터 접근 제어(RLS 연동)를 통해 보안을 유지한다. 질의 결과는 테이블/차트/숫자 카드 형태로 자동 시각화되며, 질의 이력 관리와 사전 정의 질의 템플릿을 통해 사용 편의성을 극대화한다.

Supabase Edge Function(Deno)에서 OpenAI GPT-4 / Anthropic Claude API를 호출하여 SQL을 생성하고, Supabase PostgreSQL에서 읽기 전용으로 실행한다. 프론트엔드는 shadcn/ui Chat 컴포넌트 기반 채팅 인터페이스와 Recharts 기반 결과 시각화를 제공한다.

### 선행 의존

- SPEC-10 (통합 대시보드 + 이상 데이터 감지): 대시보드 데이터, 이상 감지 결과
- 전체 DB 스키마: 모든 테이블에 대한 읽기 접근 (RLS 정책 연동)
- Supabase Edge Functions (Deno): LLM API 호출
- OpenAI GPT-4 / Anthropic Claude: Text-to-SQL 생성

### 설계 원칙

- 최소 오버헤드: 자연어 한 줄로 복잡한 데이터 조회 가능. SQL 지식 불필요
- 보안 우선: 읽기 전용 SELECT만 허용, RLS 정책 연동, SQL 인젝션 방지, 쿼리 타임아웃/행 수 제한
- 역할 기반 접근: 사용자 역할에 따라 접근 가능한 테이블/컬럼을 제한하여 데이터 보안 유지
- 점진적 학습: 질의 이력과 템플릿을 통해 사용자가 점차 효율적으로 질의할 수 있도록 지원

## Glossary

- **System**: 솔토 ERP 웹 애플리케이션 (Next.js 14+ App Router 기반)
- **AI_Module**: AI 어시스턴트 채팅 UI, Text-to-SQL 엔진, 결과 시각화, 질의 이력, 템플릿 관리를 담당하는 모듈 (AH-01~AH-06)
- **Chat_Panel**: shadcn/ui Chat 컴포넌트 기반 AI 질의 채팅 인터페이스. 사이드바 패널 또는 Cmd+J 단축키로 접근
- **Query_Input**: 사용자가 자연어 질문을 입력하는 채팅 입력 필드
- **Text_to_SQL_Engine**: LLM(GPT-4/Claude)에 DB 스키마 + 테이블 설명 + 예시 질의를 제공하여 자연어를 SQL로 변환하는 서버 사이드 엔진. Supabase Edge Function에서 실행
- **Generated_SQL**: Text_to_SQL_Engine이 생성한 읽기 전용 SELECT SQL 문
- **Query_Result**: Generated_SQL 실행 결과 데이터셋
- **Result_Visualization**: Query_Result를 테이블/차트/숫자 카드 형태로 자동 시각화하는 컴포넌트
- **Natural_Language_Summary**: Query_Result를 LLM이 자연어로 요약한 텍스트
- **Query_Log**: AI 질의 로그 레코드. ai_query_logs 테이블에 저장
- **Query_Template**: 사전 정의된 질의 프리셋. ai_query_templates 테이블에 저장
- **Schema_Context**: LLM에 제공하는 DB 스키마 정보 (테이블명, 컬럼명, 타입, 설명, 관계)
- **Role_Access_Map**: 사용자 역할별 접근 가능한 테이블/컬럼 매핑 정보
- **SQL_Validator**: Generated_SQL의 안전성을 검증하는 서버 사이드 검증기 (SELECT만 허용, 위험 키워드 차단)
- **Edge_Function**: Supabase Edge Function (Deno 런타임). LLM API 호출 및 SQL 생성/실행 담당
- **LLM_Provider**: OpenAI GPT-4 또는 Anthropic Claude API
- **Admin_User**: 시스템 관리자 역할 (role = 'admin')
- **Executive_User**: CEO/경영진 역할 (role = 'executive')
- **Authenticated_User**: 시스템에 로그인한 모든 사용자
- **Confirmation_Dialog**: 중요 데이터 변경 전 사용자 의사를 확인하는 모달 다이얼로그

## Requirements

### Requirement 1: DB 스키마 — ai_query_logs 테이블 (AH-05)

**User Story:** 개발자로서, AI 질의 로그를 저장하는 ai_query_logs 테이블을 생성하여, 질의 이력 관리 및 즐겨찾기/공유 기능의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL ai_query_logs 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), user_id(UUID FK→auth.users NOT NULL), query_text(TEXT NOT NULL), generated_sql(TEXT), result_summary(TEXT), result_data(JSONB), visualization_type(VARCHAR 20, CHECK TABLE/BAR_CHART/LINE_CHART/PIE_CHART/NUMBER_CARD), row_count(INTEGER), execution_time_ms(INTEGER), is_favorite(BOOLEAN DEFAULT false), shared_with(JSONB DEFAULT '[]'), is_error(BOOLEAN DEFAULT false), error_message(TEXT), created_at(TIMESTAMPTZ DEFAULT now()).
2. THE System SHALL ai_query_logs 테이블에 user_id, is_favorite, created_at 컬럼에 인덱스를 생성한다.
3. THE System SHALL ai_query_logs 테이블에 RLS 정책을 적용하여, 각 사용자는 자신의 질의 로그와 shared_with에 자신의 user_id가 포함된 공유 로그만 읽기 접근하도록 제한한다.
4. THE System SHALL ai_query_logs 테이블에 query_text 컬럼에 GIN 인덱스(pg_trgm)를 생성하여 질의 텍스트 검색 성능을 확보한다.

### Requirement 2: DB 스키마 — ai_query_templates 테이블 (AH-06)

**User Story:** 개발자로서, 사전 정의 질의 템플릿을 저장하는 ai_query_templates 테이블을 생성하여, 역할별 자주 사용하는 질의 프리셋의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL ai_query_templates 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), template_name(VARCHAR 200 NOT NULL), description(TEXT), query_text(TEXT NOT NULL), target_roles(JSONB NOT NULL DEFAULT '[]'), category(VARCHAR 50 NOT NULL), sort_order(INTEGER DEFAULT 0), is_active(BOOLEAN DEFAULT true), created_at(TIMESTAMPTZ DEFAULT now()), updated_at(TIMESTAMPTZ DEFAULT now()), created_by(UUID FK→auth.users).
2. THE System SHALL ai_query_templates 테이블에 category, is_active, sort_order 컬럼에 인덱스를 생성한다.
3. THE System SHALL ai_query_templates 테이블에 RLS 정책을 적용하여, 모든 인증된 사용자는 자신의 역할이 target_roles에 포함된 활성 템플릿을 읽기 접근하고, admin 역할만 CRUD 접근하도록 제한한다.
4. THE System SHALL ai_query_templates 테이블에 template_name + category 복합 유니크 제약 조건을 설정하여 동일 카테고리 내 같은 이름의 템플릿이 중복되지 않도록 한다.

### Requirement 3: 자연어 질의 입력 UI (AH-01)

**User Story:** 사용자로서, 채팅 형태의 인터페이스에서 자연어로 ERP 데이터를 질의하여, SQL 지식 없이도 원하는 정보를 조회하고 싶다.

#### Acceptance Criteria

1. THE AI_Module SHALL shadcn/ui Chat 컴포넌트 기반의 채팅 인터페이스를 사이드바 패널로 제공한다.
2. THE AI_Module SHALL Cmd+J(macOS) / Ctrl+J(Windows) 단축키로 Chat_Panel을 토글(열기/닫기)할 수 있도록 한다.
3. THE AI_Module SHALL Chat_Panel 하단에 Query_Input 필드를 제공하고, 플레이스홀더로 "무엇이든 물어보세요... (예: 이번 달 매출 얼마야?)"를 표시한다.
4. WHEN Authenticated_User가 Query_Input에 자연어 질문을 입력하고 Enter 키 또는 전송 버튼을 클릭하면, THE AI_Module SHALL 질문을 사용자 메시지 버블로 표시하고 Text_to_SQL_Engine에 질의를 전송한다.
5. THE AI_Module SHALL 질의 처리 중 AI 응답 영역에 타이핑 인디케이터(로딩 애니메이션)를 표시한다.
6. THE AI_Module SHALL 채팅 이력을 세션 내에서 유지하여, 이전 질의와 응답을 스크롤하여 확인할 수 있도록 한다.
7. THE AI_Module SHALL Chat_Panel 상단에 "새 대화" 버튼을 제공하여, 채팅 이력을 초기화하고 새로운 대화를 시작할 수 있도록 한다.
8. THE AI_Module SHALL Query_Input에 최대 500자 입력 제한을 적용하고, 초과 시 남은 글자 수를 표시한다.

### Requirement 4: Text-to-SQL 엔진 (AH-02)

**User Story:** 개발자로서, LLM 기반 Text-to-SQL 엔진을 구축하여, 사용자의 자연어 질문을 안전한 읽기 전용 SQL로 변환하고 싶다.

#### Acceptance Criteria

1. THE Text_to_SQL_Engine SHALL Supabase Edge Function(Deno)에서 실행되고, LLM_Provider(OpenAI GPT-4 또는 Anthropic Claude) API를 호출하여 자연어를 SQL로 변환한다.
2. THE Text_to_SQL_Engine SHALL LLM에 다음 컨텍스트를 제공한다: DB 스키마(테이블명, 컬럼명, 타입, 설명), 테이블 간 관계(FK), 예시 질의-SQL 쌍(few-shot), 현재 사용자의 Role_Access_Map.
3. THE Text_to_SQL_Engine SHALL 생성된 SQL이 SELECT 문만 포함하도록 제한하고, INSERT, UPDATE, DELETE, DROP, ALTER, TRUNCATE, CREATE, GRANT, REVOKE 키워드가 포함된 SQL을 차단한다.
4. THE Text_to_SQL_Engine SHALL Generated_SQL을 SQL_Validator로 검증한 후에만 실행한다.
5. THE Text_to_SQL_Engine SHALL Generated_SQL 실행 시 읽기 전용 데이터베이스 연결(read replica 또는 read-only 트랜잭션)을 사용한다.
6. THE Text_to_SQL_Engine SHALL 쿼리 실행 시간을 10초로 제한하고, 타임아웃 초과 시 쿼리를 중단하고 에러를 반환한다.
7. THE Text_to_SQL_Engine SHALL 쿼리 결과 행 수를 최대 1000행으로 제한하고, 초과 시 상위 1000행만 반환하며 "결과가 1000행을 초과합니다. 상위 1000행만 표시합니다." 메시지를 포함한다.
8. THE Text_to_SQL_Engine SHALL 쿼리 실행 후 Query_Result와 함께 execution_time_ms를 반환한다.
9. THE Text_to_SQL_Engine SHALL Query_Result를 기반으로 Natural_Language_Summary를 생성하여 반환한다.
10. THE Text_to_SQL_Engine SHALL 질의 처리 결과(query_text, generated_sql, result_summary, execution_time_ms, row_count, is_error, error_message)를 ai_query_logs 테이블에 자동 기록한다.
11. IF LLM이 자연어 질문을 SQL로 변환할 수 없으면, THEN THE Text_to_SQL_Engine SHALL "질문을 이해하지 못했습니다. 다른 표현으로 다시 질문해 주세요." 에러 메시지를 반환한다.
12. IF LLM API 호출이 실패하면, THEN THE Text_to_SQL_Engine SHALL "AI 서비스에 일시적인 문제가 발생했습니다. 잠시 후 다시 시도해 주세요." 에러 메시지를 반환한다.
13. FOR ALL 유효한 자연어 질의에 대해, Text_to_SQL_Engine이 생성한 Generated_SQL을 파싱하여 SQL 구문 트리를 추출한 후 다시 SQL 문자열로 변환하면 동일한 의미의 SQL을 생성한다 (SQL 파싱 라운드트립 속성).

### Requirement 5: SQL 검증 및 보안 (AH-02, AH-04)

**User Story:** 시스템 관리자로서, LLM이 생성한 SQL의 안전성을 검증하여, SQL 인젝션 및 무단 데이터 접근을 방지하고 싶다.

#### Acceptance Criteria

1. THE SQL_Validator SHALL Generated_SQL을 파싱하여 SELECT 문만 포함하는지 검증한다.
2. THE SQL_Validator SHALL Generated_SQL에 세미콜론(;)으로 구분된 다중 문(multi-statement)이 포함된 경우 차단한다.
3. THE SQL_Validator SHALL Generated_SQL에 서브쿼리 내 데이터 변경 문(INSERT/UPDATE/DELETE)이 포함된 경우 차단한다.
4. THE SQL_Validator SHALL Generated_SQL에 시스템 카탈로그 테이블(pg_catalog, information_schema) 접근이 포함된 경우 차단한다.
5. THE SQL_Validator SHALL Generated_SQL에 사용자 정의 함수(UDF) 호출이 포함된 경우, 허용 목록(whitelist)에 있는 함수만 허용한다.
6. THE SQL_Validator SHALL Generated_SQL이 현재 사용자의 Role_Access_Map에 정의된 테이블/컬럼만 접근하는지 검증한다.
7. IF SQL_Validator가 검증 실패를 감지하면, THEN THE AI_Module SHALL "보안 정책에 의해 해당 질의를 실행할 수 없습니다." 에러 메시지를 반환하고, 해당 시도를 ai_query_logs에 is_error=true로 기록한다.
8. THE SQL_Validator SHALL 검증 실패 시 차단 사유를 로그에 기록한다 (error_message 컬럼).

### Requirement 6: 역할 기반 데이터 접근 제어 (AH-04)

**User Story:** 시스템 관리자로서, 사용자 역할에 따라 AI 질의로 접근 가능한 테이블과 컬럼을 제한하여, 민감 데이터의 무단 조회를 방지하고 싶다.

#### Acceptance Criteria

1. THE AI_Module SHALL 역할별 접근 가능 테이블/컬럼을 정의하는 Role_Access_Map을 관리한다.
2. THE AI_Module SHALL admin 역할에게 전체 테이블 접근 권한을 부여한다.
3. THE AI_Module SHALL executive 역할에게 전체 테이블 읽기 권한을 부여하되, B&S, 매출, 물품대 등 경영 데이터 중심으로 Schema_Context를 구성한다.
4. THE AI_Module SHALL mk_order, coach_order 역할에게 오더, PO, 위클리 관련 테이블 접근 권한을 부여한다.
5. THE AI_Module SHALL mk_dev, coach_dev 역할에게 개발, 테스트, 도안 관련 테이블 접근 권한을 부여한다.
6. THE AI_Module SHALL shipping 역할에게 출고, 선적, B&S 관련 테이블 접근 권한을 부여한다.
7. THE AI_Module SHALL accounting 역할에게 B&S, 물품대, 환율 관련 테이블 접근 권한을 부여한다.
8. THE AI_Module SHALL factory_vn 역할에게 해당 사용자의 공장 관련 데이터만 접근하도록 제한한다.
9. THE AI_Module SHALL viewer 역할에게 읽기 전용으로 제한된 테이블만 접근하도록 제한한다.
10. THE AI_Module SHALL Text_to_SQL_Engine에 현재 사용자의 Role_Access_Map만 Schema_Context로 제공하여, LLM이 접근 불가 테이블에 대한 SQL을 생성하지 않도록 한다.
11. THE AI_Module SHALL Generated_SQL 실행 시 Supabase RLS 정책을 적용하여, 행 수준 접근 제어를 수행한다.
12. IF 사용자가 접근 권한이 없는 데이터를 질의하면, THEN THE AI_Module SHALL "해당 데이터에 대한 접근 권한이 없습니다." 메시지를 반환한다.

### Requirement 7: 질의 결과 시각화 (AH-03)

**User Story:** 사용자로서, AI 질의 결과를 테이블, 차트, 숫자 카드 형태로 자동 시각화하여, 데이터를 직관적으로 이해하고 싶다.

#### Acceptance Criteria

1. THE AI_Module SHALL Query_Result의 데이터 특성에 따라 시각화 유형을 자동 선택한다: 단일 숫자 결과→숫자 카드, 카테고리별 집계→바 차트 또는 파이 차트, 시계열 데이터→라인 차트, 다중 행 데이터→테이블.
2. THE AI_Module SHALL 숫자 카드 시각화를 제공하고, 단일 숫자 결과를 큰 폰트로 표시하며 통화 포맷(천 단위 구분자, USD/KRW 기호)을 적용한다.
3. THE AI_Module SHALL Recharts 기반 바 차트 시각화를 제공하고, 카테고리별 집계 데이터를 표시한다.
4. THE AI_Module SHALL Recharts 기반 라인 차트 시각화를 제공하고, 시계열 데이터의 추이를 표시한다.
5. THE AI_Module SHALL Recharts 기반 파이/도넛 차트 시각화를 제공하고, 비율 데이터를 표시한다.
6. THE AI_Module SHALL 테이블 시각화를 제공하고, 다중 행 결과를 정렬 가능한 테이블로 표시한다.
7. THE AI_Module SHALL 시각화 상단에 Natural_Language_Summary를 표시하고, 하단에 "원본 데이터 보기" 토글을 제공하여 원본 테이블 데이터를 확인할 수 있도록 한다.
8. THE AI_Module SHALL 시각화 영역에 "SQL 보기" 토글을 제공하여, Generated_SQL을 확인할 수 있도록 한다.
9. THE AI_Module SHALL 시각화 유형을 사용자가 수동으로 변경할 수 있는 시각화 유형 선택 버튼(테이블/바 차트/라인 차트/파이 차트/숫자 카드)을 제공한다.
10. THE AI_Module SHALL 모든 차트에 반응형 레이아웃을 적용하여 Chat_Panel 크기에 맞게 자동 조절한다.
11. IF Query_Result가 빈 결과(0행)이면, THEN THE AI_Module SHALL "조건에 맞는 데이터가 없습니다." 메시지를 표시한다.

### Requirement 8: 질의 이력 관리 (AH-05)

**User Story:** 사용자로서, 최근 질의 목록을 조회하고, 자주 묻는 질의를 즐겨찾기하며, 유용한 질의를 동료에게 공유하여, 반복 질의를 효율적으로 처리하고 싶다.

#### Acceptance Criteria

1. THE AI_Module SHALL Chat_Panel에 "질의 이력" 탭을 제공하고, 현재 사용자의 ai_query_logs를 created_at 내림차순으로 표시한다.
2. THE AI_Module SHALL 질의 이력 목록에 질의 텍스트, 결과 요약, 실행 시간, 즐겨찾기 여부, 생성일시를 표시한다.
3. WHEN 사용자가 질의 이력 항목을 클릭하면, THE AI_Module SHALL 해당 질의를 다시 실행하고 결과를 표시한다.
4. THE AI_Module SHALL 각 질의 이력 항목에 즐겨찾기 토글 버튼(별 아이콘)을 제공한다.
5. WHEN 사용자가 즐겨찾기 버튼을 클릭하면, THE AI_Module SHALL ai_query_logs의 is_favorite 값을 토글한다.
6. THE AI_Module SHALL 질의 이력에 "즐겨찾기만 보기" 필터를 제공한다.
7. THE AI_Module SHALL 각 질의 이력 항목에 "공유" 버튼을 제공한다.
8. WHEN 사용자가 "공유" 버튼을 클릭하면, THE AI_Module SHALL 공유 대상 사용자를 선택하는 다이얼로그를 표시하고, 선택 시 ai_query_logs의 shared_with에 대상 user_id를 추가한다.
9. THE AI_Module SHALL 다른 사용자가 공유한 질의를 "공유받은 질의" 섹션에 표시한다.
10. THE AI_Module SHALL 질의 이력에 텍스트 검색 기능을 제공하여, 질의 텍스트로 이력을 검색할 수 있도록 한다.
11. THE AI_Module SHALL 질의 이력을 최대 500건까지 보관하고, 초과 시 가장 오래된 비즐겨찾기 이력부터 자동 삭제한다.

### Requirement 9: 사전 정의 질의 템플릿 (AH-06)

**User Story:** 사용자로서, 역할별 자주 사용하는 질의 프리셋을 선택하여, 복잡한 질문을 직접 입력하지 않고도 원하는 데이터를 조회하고 싶다.

#### Acceptance Criteria

1. THE AI_Module SHALL Chat_Panel에 "템플릿" 탭을 제공하고, 현재 사용자의 역할에 해당하는 활성 템플릿을 카테고리별로 그룹핑하여 표시한다.
2. THE AI_Module SHALL 기본 템플릿을 제공한다: "이번 달 매출" (카테고리: 매출, 대상: executive, admin, accounting), "미출고 잔량" (카테고리: 출고, 대상: executive, admin, shipping, mk_order, coach_order), "연체 현황" (카테고리: 경리, 대상: executive, admin, accounting), "이번 주 출고 예정" (카테고리: 출고, 대상: shipping, admin), "브랜드별 수주 현황" (카테고리: 오더, 대상: executive, admin, mk_order, coach_order), "업체별 미지급금" (카테고리: 경리, 대상: accounting, admin).
3. WHEN 사용자가 템플릿을 클릭하면, THE AI_Module SHALL 해당 템플릿의 query_text를 Query_Input에 자동 입력하고 즉시 질의를 실행한다.
4. THE AI_Module SHALL Admin_User에게 템플릿 관리 화면을 제공하고, 템플릿 추가/수정/삭제/활성화/비활성화/정렬 순서 변경 기능을 포함한다.
5. THE AI_Module SHALL 템플릿 관리 화면에서 대상 역할(target_roles)을 다중 선택할 수 있도록 한다.
6. THE AI_Module SHALL 신규 사용자 온보딩 시 Chat_Panel에 "이런 질문을 해보세요" 안내와 함께 추천 템플릿 3~5개를 표시한다.
7. THE AI_Module SHALL 각 템플릿에 설명(description)을 표시하여, 사용자가 템플릿의 용도를 이해할 수 있도록 한다.

### Requirement 10: 사이드바 메뉴 및 접근성 통합

**User Story:** 사용자로서, 사이드바에서 AI 어시스턴트에 접근하고, 키보드 단축키로 빠르게 질의를 시작하여, 어떤 화면에서든 AI 기능을 사용하고 싶다.

#### Acceptance Criteria

1. THE System SHALL 사이드바에 "AI 어시스턴트" 메뉴를 추가하고, 클릭 시 Chat_Panel을 열도록 한다.
2. THE System SHALL "AI 어시스턴트" 메뉴를 모든 인증된 사용자에게 표시한다.
3. THE System SHALL Cmd+J(macOS) / Ctrl+J(Windows) 단축키를 전역으로 등록하여, 어떤 화면에서든 Chat_Panel을 토글할 수 있도록 한다.
4. THE System SHALL Chat_Panel을 화면 우측 사이드 패널로 표시하고, 현재 페이지 콘텐츠와 나란히 표시한다.
5. THE System SHALL Chat_Panel의 너비를 드래그로 조절할 수 있도록 한다.
6. THE System SHALL Chat_Panel 열기/닫기 상태를 세션 내에서 유지한다.

### Requirement 11: 공통 UI/UX 패턴 — AI 어시스턴트 모듈

**User Story:** 사용자로서, AI 어시스턴트 모듈에서 일관된 UI 패턴을 통해 직관적으로 작업하고 싶다.

#### Acceptance Criteria

1. THE AI_Module SHALL 질의 처리 중 Chat_Panel에 타이핑 인디케이터(점 3개 애니메이션)를 표시한다.
2. THE AI_Module SHALL 질의 성공/실패 시 Toast(Sonner) 알림을 표시한다.
3. THE AI_Module SHALL 질의 결과 로딩 중 시각화 영역에 Skeleton 컴포넌트로 로딩 상태를 표시한다.
4. THE AI_Module SHALL 한국어를 기본 UI 언어로 사용한다.
5. THE AI_Module SHALL 통화 표시에 USD($) 및 KRW(₩) 포맷을 적용하고, 천 단위 구분자를 포함한다.
6. THE AI_Module SHALL 질의 전송 중 전송 버튼에 로딩 스피너를 표시하고 중복 전송을 방지한다.
7. IF Edge_Function 또는 LLM API 에러가 발생하면, THEN THE AI_Module SHALL 에러 메시지와 "다시 시도" 버튼을 채팅 버블로 표시한다.
8. THE AI_Module SHALL Chat_Panel에 키보드 접근성을 지원하여, Tab 키로 포커스 이동, Enter 키로 질의 전송, Escape 키로 패널 닫기를 수행할 수 있도록 한다.

### Requirement 12: 데이터 권한 및 보안 — AI 어시스턴트

**User Story:** 시스템 관리자로서, AI 어시스턴트의 데이터 접근 및 질의 실행에 대한 보안 정책을 설정하여, 시스템 안전성을 유지하고 싶다.

#### Acceptance Criteria

1. THE System SHALL Generated_SQL 실행 시 읽기 전용 SELECT만 허용하고, INSERT, UPDATE, DELETE, DROP, ALTER, TRUNCATE, CREATE, GRANT, REVOKE 문을 차단한다.
2. THE System SHALL Generated_SQL 실행 시 Supabase RLS 정책을 적용하여, 사용자 역할에 따른 행 수준 접근 제어를 수행한다.
3. THE System SHALL Generated_SQL에 SQL 인젝션 패턴이 감지되면 실행을 차단하고 보안 로그를 기록한다.
4. THE System SHALL 쿼리 실행 시간을 10초로 제한하고, 타임아웃 초과 시 쿼리를 강제 중단한다.
5. THE System SHALL 쿼리 결과 행 수를 최대 1000행으로 제한한다.
6. THE System SHALL 민감 데이터 컬럼(개인정보, 급여 등)에 대해 역할별 마스킹 정책을 적용한다.
7. THE System SHALL 모든 AI 질의 실행을 ai_query_logs 테이블에 기록하여 감사 추적을 지원한다.
8. THE System SHALL ai_query_logs 테이블의 RLS 정책을 통해 각 사용자가 자신의 질의 로그만 조회하도록 제한한다.
9. THE System SHALL LLM API 키를 Supabase Edge Function의 환경 변수로 관리하고, 클라이언트 사이드에 노출하지 않는다.
10. IF 동일 사용자가 1분 내 10회 이상 질의를 전송하면, THEN THE System SHALL 속도 제한(rate limiting)을 적용하고 "질의 빈도가 너무 높습니다. 잠시 후 다시 시도해 주세요." 메시지를 반환한다.
