# Requirements Document — SPEC-12 이메일 연동 (Gmail API 자동 분류)

## Introduction

솔토 ERP 시스템의 이메일 연동(Module R) 모듈을 구축한다. Gmail API를 통해 이메일을 자동 수집하고, LLM/규칙 기반 분류 엔진으로 PO, 칼라코멘트, 납기요청, 콜아웃, Allocation, 기타 카테고리로 자동 분류한다. 분류 규칙은 발신자 패턴 + 제목/본문 키워드 + 첨부파일 유형의 조합으로 구성되며, 관리자가 UI에서 규칙을 추가/수정/삭제할 수 있다. 신규 PO 감지 시 PO 파싱 큐에 자동 등록하고, 칼라 코멘트 감지 시 개발차트 업데이트를 제안하며, 콜아웃/취소 감지 시 오더팀에 긴급 알림을 발송한다. 수신함 화면은 카테고리별 탭(PO, 코멘트, 납기, 콜아웃, Allocation, 기타)으로 구성되고, 미분류 이메일은 수동 처리 큐에서 담당자가 직접 분류한다. 시스템 발송 이메일(PI, 리포트, 오더리스트, 납기알림, 연체알림) 이력을 통합 관리하며, email_logs 테이블에 수신/발송 로그를 기록한다. 발신 계정 설정(OAuth 2.0 서비스 계정)도 본 Spec에서 함께 구현한다.

현재 Gmail 수동 확인 및 라벨링 없이 운영 중이며, PO/칼라코멘트/납기요청/콜아웃 등 중요 이메일을 놓치는 문제가 핵심 과제 중 하나이다. 이메일 자동 분류를 통해 놓치는 요청을 제거하고, 업무 흐름의 연속성을 보장한다.

### 선행 의존

- SPEC-02 (PO 관리): purchase_orders 테이블, PO 파싱 큐(po_parse_queue), PO 파싱 프로세스 연동
- SPEC-06 (개발 관리): 개발차트(development_charts) 테이블, 칼라 코멘트 업데이트 연동
- 기존 DB 스키마: user_profiles, suppliers 테이블
- Gmail API (OAuth 2.0 서비스 계정, Google Workspace)
- OpenAI GPT-4 / Anthropic Claude (LLM 기반 분류)
- Supabase Edge Functions (Deno, 스케줄링)

### 설계 원칙

- 자동 분류 우선: 수신 이메일의 대부분을 자동 분류하여 수동 확인 최소화
- 놓치는 요청 제거: PO/칼라코멘트/납기요청/콜아웃 자동 감지로 업무 누락 방지
- 규칙 + LLM 하이브리드: 명확한 패턴은 규칙 기반으로 빠르게 분류, 애매한 건은 LLM으로 보완
- 최소 오버헤드: 담당자는 분류 결과 확인만, 시스템이 자동 처리

## Glossary

- **System**: 솔토 ERP 웹 애플리케이션 (Next.js 14+ App Router 기반)
- **Email_Module**: Gmail API 기반 이메일 수신, 자동 분류, 발송 이력, 분류 규칙 관리를 담당하는 모듈 (R-01~R-10)
- **Email_Log**: 이메일 수신/발송 로그 레코드. email_logs 테이블에 저장
- **Classification_Engine**: 이메일 자동 분류 엔진. 규칙 기반 + LLM 기반 하이브리드 분류 수행
- **Classification_Rule**: 이메일 분류 규칙 레코드. email_classification_rules 테이블에 저장. 발신자 패턴, 키워드, 첨부파일 유형 조합
- **Email_Category**: 이메일 분류 카테고리. PO(신규 오더), COLOR_COMMENT(칼라 코멘트), DELIVERY_REQUEST(납기 요청), CALLOUT(콜아웃/취소), ALLOCATION(Allocation), OUTBOUND(시스템 발송), OTHER(기타/미분류)
- **Unclassified_Queue**: 자동 분류 실패 또는 신뢰도 낮은 이메일의 수동 처리 큐
- **Gmail_Account**: Gmail API OAuth 2.0 서비스 계정. gmail_accounts 테이블에 저장
- **Polling_Job**: Gmail API 폴링 스케줄 작업. Supabase Edge Function(Deno) 기반 5분 간격 실행
- **LLM_Classifier**: OpenAI GPT-4 또는 Anthropic Claude 기반 이메일 분류기. 규칙 기반 분류 실패 시 보조 분류 수행
- **PO_Parse_Queue**: PO 파싱 대기 큐 (SPEC-02에서 정의). 신규 PO 이메일 감지 시 자동 등록
- **Development_Chart**: 개발차트 (SPEC-06에서 정의). 칼라 코멘트 감지 시 업데이트 제안
- **Admin_User**: 시스템 관리자 역할 (role = 'admin')
- **Order_User**: 오더팀 담당자 역할 (role = 'mk_order' 또는 'coach_order')
- **Development_User**: 개발팀 담당자 역할 (role = 'mk_development' 또는 'coach_development')
- **Confirmation_Dialog**: 중요 데이터 변경 전 사용자 의사를 확인하는 모달 다이얼로그

## Requirements

### Requirement 1: DB 스키마 — email_logs 테이블 (R-10)

**User Story:** 개발자로서, 이메일 수신/발송 로그를 저장하는 email_logs 테이블을 생성하여, 이메일 수신 자동 분류 및 발송 이력 관리의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL email_logs 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), direction(VARCHAR 10 NOT NULL, CHECK INBOUND/OUTBOUND), gmail_message_id(VARCHAR 100 UNIQUE), gmail_thread_id(VARCHAR 100), from_address(VARCHAR 300 NOT NULL), from_name(VARCHAR 200), to_addresses(JSONB NOT NULL DEFAULT '[]'), cc_addresses(JSONB DEFAULT '[]'), subject(VARCHAR 500), body_text(TEXT), body_html(TEXT), attachments(JSONB DEFAULT '[]'), category(VARCHAR 30, CHECK PO/COLOR_COMMENT/DELIVERY_REQUEST/CALLOUT/ALLOCATION/OUTBOUND/OTHER), classification_method(VARCHAR 10, CHECK RULE/LLM/MANUAL), classification_confidence(DECIMAL 3,2), classification_rule_id(UUID FK→email_classification_rules), is_classified(BOOLEAN DEFAULT false), is_processed(BOOLEAN DEFAULT false), processed_action(VARCHAR 50), processed_at(TIMESTAMPTZ), processed_by(UUID FK→auth.users), entity_type(VARCHAR 30), entity_id(UUID), gmail_account_id(UUID FK→gmail_accounts), received_at(TIMESTAMPTZ), sent_at(TIMESTAMPTZ), raw_headers(JSONB), created_at(TIMESTAMPTZ DEFAULT now()), updated_at(TIMESTAMPTZ DEFAULT now()).
2. THE System SHALL email_logs 테이블에 direction, category, is_classified, is_processed, gmail_message_id, gmail_thread_id, received_at, sent_at 컬럼에 인덱스를 생성한다.
3. THE System SHALL email_logs 테이블에 from_address + category 복합 인덱스를 생성한다.
4. THE System SHALL email_logs 테이블에 subject 컬럼에 GIN 인덱스(tsvector)를 생성하여 제목 전문 검색을 지원한다.
5. THE System SHALL email_logs 테이블에 RLS 정책을 적용하여, admin 역할은 전체 CRUD 접근하고, 나머지 역할은 자신의 팀/브랜드에 해당하는 이메일만 읽기 접근하도록 제한한다.
6. THE System SHALL email_logs 테이블에 audit_logs 트리거를 연결하여 INSERT/UPDATE/DELETE 시 변경 이력을 기록한다.

### Requirement 2: DB 스키마 — email_classification_rules 테이블 (R-03, R-10)

**User Story:** 개발자로서, 이메일 분류 규칙을 저장하는 email_classification_rules 테이블을 생성하여, 규칙 기반 자동 분류의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL email_classification_rules 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), rule_name(VARCHAR 200 NOT NULL), category(VARCHAR 30 NOT NULL, CHECK PO/COLOR_COMMENT/DELIVERY_REQUEST/CALLOUT/ALLOCATION), priority(INTEGER NOT NULL DEFAULT 0), sender_patterns(JSONB DEFAULT '[]'), subject_keywords(JSONB DEFAULT '[]'), body_keywords(JSONB DEFAULT '[]'), attachment_types(JSONB DEFAULT '[]'), match_mode(VARCHAR 5 NOT NULL DEFAULT 'AND', CHECK AND/OR), is_active(BOOLEAN DEFAULT true), description(TEXT), created_at(TIMESTAMPTZ DEFAULT now()), updated_at(TIMESTAMPTZ DEFAULT now()), created_by(UUID FK→auth.users).
2. THE System SHALL email_classification_rules 테이블에 category + is_active + priority 복합 인덱스를 생성한다.
3. THE System SHALL email_classification_rules 테이블에 RLS 정책을 적용하여, admin 역할만 CRUD 접근하고, 나머지 역할은 읽기만 가능하도록 제한한다.
4. THE System SHALL email_classification_rules 테이블에 audit_logs 트리거를 연결하여 INSERT/UPDATE/DELETE 시 변경 이력을 기록한다.

### Requirement 3: DB 스키마 — gmail_accounts 테이블 (R-10)

**User Story:** 개발자로서, Gmail API 연동 계정 정보를 저장하는 gmail_accounts 테이블을 생성하여, 발신 계정 설정 및 다중 계정 관리의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL gmail_accounts 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), email_address(VARCHAR 300 NOT NULL UNIQUE), display_name(VARCHAR 200), account_type(VARCHAR 15 NOT NULL, CHECK RECEIVE/SEND/BOTH), oauth_token_encrypted(TEXT), oauth_refresh_token_encrypted(TEXT), token_expires_at(TIMESTAMPTZ), is_active(BOOLEAN DEFAULT true), last_sync_at(TIMESTAMPTZ), last_sync_history_id(VARCHAR 100), polling_interval_minutes(INTEGER DEFAULT 5), created_at(TIMESTAMPTZ DEFAULT now()), updated_at(TIMESTAMPTZ DEFAULT now()), created_by(UUID FK→auth.users).
2. THE System SHALL gmail_accounts 테이블에 email_address, is_active 인덱스를 생성한다.
3. THE System SHALL gmail_accounts 테이블에 RLS 정책을 적용하여, admin 역할만 CRUD 접근하도록 제한한다.
4. THE System SHALL gmail_accounts 테이블의 oauth_token_encrypted, oauth_refresh_token_encrypted 컬럼을 Supabase Vault 또는 AES-256 암호화로 저장하여 토큰 유출을 방지한다.

### Requirement 4: Gmail API 이메일 수신 (R-01)

**User Story:** 시스템 관리자로서, Gmail API를 통해 이메일을 자동으로 수집하여, 수동 Gmail 확인 없이 업무 관련 이메일을 시스템에서 관리하고 싶다.

#### Acceptance Criteria

1. THE Email_Module SHALL Supabase Edge Function(Deno) 기반 Polling_Job을 구현하여, gmail_accounts 테이블에 등록된 활성 계정(is_active=true)의 이메일을 polling_interval_minutes 간격(기본 5분)으로 수집한다.
2. WHEN Polling_Job이 실행되면, THE Email_Module SHALL Gmail API의 users.messages.list 엔드포인트를 호출하여 마지막 동기화(last_sync_history_id) 이후 수신된 새 이메일 목록을 조회한다.
3. WHEN 새 이메일이 감지되면, THE Email_Module SHALL Gmail API의 users.messages.get 엔드포인트를 호출하여 이메일 메타데이터(발신자, 수신자, 참조, 제목, 날짜)와 본문(text/plain, text/html)을 가져온다.
4. WHEN 이메일에 첨부파일이 포함되어 있으면, THE Email_Module SHALL 첨부파일 메타데이터(파일명, MIME 타입, 크기)를 추출하고, PO 관련 첨부파일(PDF, XLS, XLSX)은 Supabase Storage에 다운로드하여 저장한다.
5. THE Email_Module SHALL 수집된 이메일을 email_logs 테이블에 direction=INBOUND로 저장하고, gmail_message_id와 gmail_thread_id를 기록한다.
6. THE Email_Module SHALL 이메일 수집 완료 후 gmail_accounts 테이블의 last_sync_at과 last_sync_history_id를 업데이트한다.
7. IF Gmail API 호출이 실패하면(네트워크 오류, 인증 만료 등), THEN THE Email_Module SHALL 실패 로그를 기록하고, 3회까지 지수 백오프(exponential backoff)로 재시도한다.
8. IF OAuth 토큰이 만료되면, THEN THE Email_Module SHALL oauth_refresh_token을 사용하여 자동으로 새 access_token을 발급받고, gmail_accounts 테이블에 업데이트한다.
9. THE Email_Module SHALL gmail_message_id 유니크 제약 조건을 통해 동일 이메일의 중복 저장을 방지한다.

### Requirement 5: 이메일 자동 분류 — 규칙 기반 (R-02, R-03)

**User Story:** 오더팀 담당자로서, 수신 이메일이 PO/칼라코멘트/납기요청/콜아웃/Allocation으로 자동 분류되어, 중요 이메일을 놓치지 않고 즉시 대응하고 싶다.

#### Acceptance Criteria

1. WHEN 새 이메일이 email_logs에 저장되면, THE Classification_Engine SHALL email_classification_rules 테이블에서 is_active=true인 규칙을 priority 내림차순으로 조회하여 순차적으로 매칭을 시도한다.
2. THE Classification_Engine SHALL 각 규칙의 sender_patterns를 이메일 from_address와 매칭한다 (정규식 또는 도메인 패턴 매칭).
3. THE Classification_Engine SHALL 각 규칙의 subject_keywords를 이메일 subject와 매칭하고, body_keywords를 이메일 body_text와 매칭한다 (대소문자 무시, 부분 일치).
4. THE Classification_Engine SHALL 각 규칙의 attachment_types를 이메일 첨부파일의 MIME 타입 또는 확장자와 매칭한다.
5. WHEN 규칙의 match_mode가 AND이면, THE Classification_Engine SHALL 모든 조건(sender_patterns, subject_keywords, body_keywords, attachment_types 중 비어있지 않은 조건)이 충족될 때 매칭으로 판정한다.
6. WHEN 규칙의 match_mode가 OR이면, THE Classification_Engine SHALL 하나 이상의 조건이 충족될 때 매칭으로 판정한다.
7. WHEN 규칙 매칭에 성공하면, THE Classification_Engine SHALL email_logs의 category를 해당 규칙의 category로 설정하고, classification_method를 RULE로, classification_rule_id를 해당 규칙 ID로, is_classified를 true로 업데이트한다.
8. THE Classification_Engine SHALL 기본 분류 규칙을 시드 데이터로 제공한다: PO(봉제업체 도메인 + PO/order/purchase 키워드 + PDF/XLS 첨부), 칼라코멘트(@michaelkors.com + approve/reject/revise/color 키워드), 납기요청(봉제업체 + delivery/ETD/납기/shipment date 키워드), 콜아웃(@tapestry.com + callout/cancel/취소 키워드), Allocation(@michaelkors.com + allocation 키워드 + XLS 첨부).

### Requirement 6: 이메일 자동 분류 — LLM 기반 (R-02)

**User Story:** 시스템 관리자로서, 규칙 기반 분류에 실패한 이메일을 LLM이 보조 분류하여, 미분류 이메일을 최소화하고 싶다.

#### Acceptance Criteria

1. WHEN 규칙 기반 분류에서 매칭되는 규칙이 없으면, THE Classification_Engine SHALL LLM_Classifier를 호출하여 이메일을 분류한다.
2. THE LLM_Classifier SHALL 이메일의 from_address, subject, body_text(최대 2000자), 첨부파일 목록을 입력으로 받아, 카테고리(PO, COLOR_COMMENT, DELIVERY_REQUEST, CALLOUT, ALLOCATION, OTHER)와 신뢰도(0.0~1.0)를 반환한다.
3. WHEN LLM_Classifier의 분류 신뢰도가 0.7 이상이면, THE Classification_Engine SHALL email_logs의 category를 LLM 분류 결과로 설정하고, classification_method를 LLM으로, classification_confidence를 신뢰도 값으로, is_classified를 true로 업데이트한다.
4. WHEN LLM_Classifier의 분류 신뢰도가 0.7 미만이면, THE Classification_Engine SHALL email_logs의 category를 OTHER로 설정하고, is_classified를 false로 유지하여 Unclassified_Queue에 포함시킨다.
5. THE LLM_Classifier SHALL Supabase Edge Function에서 OpenAI GPT-4 또는 Anthropic Claude API를 호출하고, API 키를 환경 변수로 관리하여 클라이언트 코드에 노출하지 않는다.
6. IF LLM API 호출이 실패하면, THEN THE Classification_Engine SHALL 실패 로그를 기록하고, 해당 이메일을 Unclassified_Queue에 포함시킨다 (category=OTHER, is_classified=false).

### Requirement 7: 신규 PO 감지 → PO 파싱 큐 자동 등록 (R-04)

**User Story:** 오더팀 담당자로서, PO로 분류된 이메일이 자동으로 PO 파싱 큐에 등록되어, 수동으로 PO를 찾아 등록하는 작업 없이 파싱 프로세스가 시작되길 원한다.

#### Acceptance Criteria

1. WHEN 이메일이 category=PO로 분류되면, THE Email_Module SHALL 해당 이메일의 첨부파일(PDF, XLS, XLSX)을 PO_Parse_Queue에 자동 등록한다.
2. THE Email_Module SHALL PO_Parse_Queue 등록 시 이메일 발신자(from_address)를 기반으로 suppliers 테이블에서 업체를 매칭하고, supplier_id를 설정한다.
3. THE Email_Module SHALL PO_Parse_Queue 등록 시 email_logs의 id를 source_email_id로 연결하여 원본 이메일 추적을 가능하게 한다.
4. WHEN PO 파싱 큐 등록이 완료되면, THE Email_Module SHALL email_logs의 is_processed를 true로, processed_action을 'PO_QUEUE_REGISTERED'로, processed_at을 현재 시각으로 업데이트한다.
5. WHEN PO 파싱 큐 등록이 완료되면, THE Email_Module SHALL 해당 브랜드 Order_User에게 "신규 PO 이메일 감지: {from_name} / {subject}" 인앱 알림을 생성한다.
6. IF 이메일에 첨부파일이 없거나 지원하지 않는 형식이면, THEN THE Email_Module SHALL 해당 이메일을 Unclassified_Queue로 이동하고, "PO 분류되었으나 첨부파일 없음" 메모를 기록한다.

### Requirement 8: 칼라 코멘트 감지 → 개발차트 업데이트 제안 (R-05)

**User Story:** 개발팀 담당자로서, MK NY에서 수신한 칼라 코멘트 이메일이 자동 감지되어 개발차트 업데이트가 제안되길 원한다.

#### Acceptance Criteria

1. WHEN 이메일이 category=COLOR_COMMENT로 분류되면, THE Email_Module SHALL 이메일 본문에서 아이템명, 칼라명, 코멘트 상태(Approve/Reject/Revise)를 추출한다.
2. THE Email_Module SHALL 추출된 아이템명과 칼라명을 기반으로 Development_Chart에서 매칭되는 레코드를 조회한다.
3. WHEN 매칭되는 개발차트 레코드가 존재하면, THE Email_Module SHALL "칼라 코멘트 업데이트 제안" 화면에 이메일 원문, 추출된 정보, 매칭된 개발차트 레코드를 표시하고, Development_User에게 확인을 요청한다.
4. WHEN Development_User가 업데이트를 승인하면, THE Email_Module SHALL Development_Chart의 해당 레코드 상태를 업데이트하고, email_logs의 is_processed를 true로, processed_action을 'DEV_CHART_UPDATED'로 업데이트한다.
5. WHEN 칼라 코멘트가 감지되면, THE Email_Module SHALL 해당 브랜드 Development_User에게 "칼라 코멘트 수신: {from_name} / {아이템명} / {코멘트 상태}" 인앱 알림을 생성한다.
6. IF 매칭되는 개발차트 레코드가 없으면, THEN THE Email_Module SHALL Development_User에게 "매칭 실패: 수동 확인 필요" 알림을 생성하고, 해당 이메일을 수동 처리 대상으로 표시한다.

### Requirement 9: 콜아웃/취소 감지 → 오더팀 긴급 알림 (R-06)

**User Story:** 오더팀 담당자로서, 콜아웃/취소 이메일이 감지되면 즉시 긴급 알림을 수신하여, 빠르게 대응하고 싶다.

#### Acceptance Criteria

1. WHEN 이메일이 category=CALLOUT으로 분류되면, THE Email_Module SHALL 해당 브랜드 Order_User에게 긴급 알림을 생성한다: "콜아웃/취소 감지: {from_name} / {subject}".
2. THE Email_Module SHALL 콜아웃 긴급 알림을 인앱 + 이메일 채널로 동시 발송한다.
3. THE Email_Module SHALL 콜아웃 이메일의 본문에서 PO 번호, 아이템명, 수량 등 핵심 정보를 추출하여 알림 본문에 포함한다.
4. WHEN 콜아웃 이메일이 처리되면, THE Email_Module SHALL email_logs의 is_processed를 true로, processed_action을 'CALLOUT_ALERT_SENT'로 업데이트한다.
5. THE Email_Module SHALL 콜아웃 이메일을 수신함 화면의 "콜아웃" 탭에서 빨간색 배경으로 강조 표시한다.

### Requirement 10: 납기요청/Allocation 감지 → 오더팀 알림 (R-06 확장)

**User Story:** 오더팀 담당자로서, 납기요청 및 Allocation 이메일이 감지되면 알림을 수신하여, 적시에 대응하고 싶다.

#### Acceptance Criteria

1. WHEN 이메일이 category=DELIVERY_REQUEST로 분류되면, THE Email_Module SHALL 해당 브랜드 Order_User에게 "납기 요청 수신: {from_name} / {subject}" 인앱 알림을 생성한다.
2. THE Email_Module SHALL 납기요청 이메일의 본문에서 납기일(delivery date, ETD), PO 번호 등 핵심 정보를 추출하여 알림 본문에 포함한다.
3. WHEN 이메일이 category=ALLOCATION으로 분류되면, THE Email_Module SHALL 해당 브랜드 Order_User에게 "Allocation 수신: {from_name} / {subject}" 인앱 알림을 생성하고, 첨부파일(XLS)을 다운로드 링크와 함께 표시한다.
4. WHEN 납기요청 또는 Allocation 이메일이 처리되면, THE Email_Module SHALL email_logs의 is_processed를 true로, processed_action을 각각 'DELIVERY_ALERT_SENT' 또는 'ALLOCATION_ALERT_SENT'로 업데이트한다.

### Requirement 11: 수신함 화면 — 카테고리별 탭 (R-07)

**User Story:** 오더팀/개발팀 담당자로서, 수신 이메일을 카테고리별 탭으로 분류하여 조회하고, 각 이메일의 분류 결과와 처리 상태를 확인하고 싶다.

#### Acceptance Criteria

1. THE Email_Module SHALL 수신함 화면을 제공하고, 카테고리별 탭을 포함한다: 전체, PO, 칼라코멘트, 납기요청, 콜아웃, Allocation, 기타.
2. THE Email_Module SHALL 각 탭에서 해당 카테고리의 이메일 목록을 received_at 내림차순으로 표시한다.
3. THE Email_Module SHALL 이메일 목록의 각 항목에 다음 정보를 표시한다: 발신자(from_name, from_address), 제목(subject), 수신일시(received_at, 상대 시간), 카테고리 배지, 분류 방법(규칙/LLM/수동), 처리 상태(미처리/처리완료), 첨부파일 아이콘(첨부 있을 시).
4. THE Email_Module SHALL 각 카테고리 탭에 미처리 건수를 배지로 표시한다.
5. WHEN 사용자가 이메일 항목을 클릭하면, THE Email_Module SHALL 이메일 상세 화면을 표시하고, 이메일 원문(발신자, 수신자, 참조, 제목, 본문, 첨부파일), 분류 정보(카테고리, 분류 방법, 신뢰도, 적용 규칙), 처리 이력을 포함한다.
6. THE Email_Module SHALL 이메일 상세 화면에서 첨부파일 다운로드 링크를 제공한다.
7. THE Email_Module SHALL 수신함 화면에 필터를 제공한다: 기간(시작일~종료일), 발신자, 처리 상태(미처리/처리완료), 분류 방법(규칙/LLM/수동).
8. THE Email_Module SHALL 수신함 화면에 제목/발신자 텍스트 검색 기능을 제공한다.
9. THE Email_Module SHALL 수신함 화면에 페이지네이션(페이지당 20/50/100건 선택)을 제공한다.

### Requirement 12: 미분류 이메일 수동 처리 큐 (R-08)

**User Story:** 오더팀 담당자로서, 자동 분류에 실패한 이메일을 수동으로 분류하고 처리하여, 모든 업무 이메일이 적절히 관리되도록 하고 싶다.

#### Acceptance Criteria

1. THE Email_Module SHALL 미분류 큐 화면을 제공하고, is_classified=false인 이메일 목록을 received_at 내림차순으로 표시한다.
2. THE Email_Module SHALL 미분류 큐의 각 이메일 항목에 발신자, 제목, 수신일시, LLM 분류 제안(신뢰도 포함)을 표시한다.
3. WHEN 사용자가 미분류 이메일을 선택하면, THE Email_Module SHALL 이메일 상세와 함께 카테고리 선택 드롭다운(PO, COLOR_COMMENT, DELIVERY_REQUEST, CALLOUT, ALLOCATION, OTHER)을 표시한다.
4. WHEN 사용자가 카테고리를 선택하고 "분류" 버튼을 클릭하면, THE Email_Module SHALL email_logs의 category를 선택된 값으로, classification_method를 MANUAL로, is_classified를 true로 업데이트하고, 해당 카테고리의 후속 액션(PO 큐 등록, 알림 생성 등)을 실행한다.
5. THE Email_Module SHALL 미분류 큐에서 다건 선택 후 일괄 분류 기능을 제공한다.
6. THE Email_Module SHALL 미분류 큐의 총 건수를 사이드바 메뉴 배지로 표시한다.
7. THE Email_Module SHALL 미분류 이메일에 "무시" 버튼을 제공하고, 클릭 시 해당 이메일을 category=OTHER, is_classified=true, is_processed=true로 업데이트하여 큐에서 제거한다.

### Requirement 13: 시스템 발송 이메일 이력 (R-09)

**User Story:** 시스템 관리자로서, 시스템에서 자동 발송한 이메일(PI, 리포트, 오더리스트, 납기알림, 연체알림)의 이력을 조회하여, 발송 상태를 추적하고 싶다.

#### Acceptance Criteria

1. THE Email_Module SHALL 발송 이력 화면을 제공하고, direction=OUTBOUND인 email_logs 레코드를 sent_at 내림차순으로 표시한다.
2. THE Email_Module SHALL 발송 이력 목록의 각 항목에 다음 정보를 표시한다: 수신자(to_addresses), 제목(subject), 발송일시(sent_at), 발송 유형(PI/REPORT/ORDER_LIST/DELIVERY_ALERT/OVERDUE_ALERT), 발송 상태(성공/실패), 연결 엔티티(entity_type, entity_id).
3. WHEN 시스템에서 이메일을 발송하면(PI, 리포트, 오더리스트, 납기알림, 연체알림), THE Email_Module SHALL email_logs 테이블에 direction=OUTBOUND, category=OUTBOUND로 레코드를 생성하고, 발송 결과(성공/실패)를 기록한다.
4. THE Email_Module SHALL 발송 이력 화면에 필터를 제공한다: 기간(시작일~종료일), 발송 유형, 수신자, 발송 상태(성공/실패).
5. WHEN 사용자가 발송 이력 항목을 클릭하면, THE Email_Module SHALL 발송 이메일 상세(수신자, 참조, 제목, 본문, 첨부파일, 발송 결과)를 표시한다.
6. THE Email_Module SHALL 발송 이력 화면에 페이지네이션(페이지당 20/50/100건 선택)을 제공한다.

### Requirement 14: 분류 규칙 관리 UI (R-10)

**User Story:** 시스템 관리자로서, 이메일 분류 규칙을 추가/수정/삭제하여, 변화하는 업무 패턴에 맞게 분류 정확도를 개선하고 싶다.

#### Acceptance Criteria

1. THE Email_Module SHALL Admin_User에게 분류 규칙 관리 화면을 제공하고, email_classification_rules 테이블의 규칙 목록을 priority 내림차순으로 표시한다.
2. THE Email_Module SHALL 규칙 목록의 각 항목에 규칙명, 카테고리, 우선순위, 발신자 패턴, 키워드 요약, 매칭 모드(AND/OR), 활성화 상태를 표시한다.
3. THE Email_Module SHALL 규칙 생성/수정 폼을 제공하고, 다음 필드를 포함한다: 규칙명, 카테고리(드롭다운), 우선순위(숫자), 발신자 패턴(다중 입력, 정규식 지원), 제목 키워드(다중 입력), 본문 키워드(다중 입력), 첨부파일 유형(다중 선택: PDF/XLS/XLSX/DOC/JPG/PNG), 매칭 모드(AND/OR 라디오), 설명, 활성화 여부.
4. WHEN Admin_User가 규칙을 생성/수정하고 저장하면, THE Email_Module SHALL email_classification_rules 테이블에 반영하고 Toast 알림으로 저장 완료를 표시한다.
5. WHEN Admin_User가 규칙을 삭제하면, THE Email_Module SHALL Confirmation_Dialog를 표시하고, 확인 시 삭제를 수행한다.
6. THE Email_Module SHALL 규칙의 활성화/비활성화 토글을 제공하여, 규칙을 삭제하지 않고 일시 중지할 수 있도록 한다.
7. THE Email_Module SHALL 규칙 테스트 기능을 제공하여, 이메일 샘플(발신자, 제목, 본문, 첨부파일 유형)을 입력하면 해당 규칙의 매칭 결과를 미리 확인할 수 있도록 한다.
8. THE Email_Module SHALL 규칙 우선순위 드래그&드롭 재정렬 기능을 제공한다.

### Requirement 15: 발신 계정 설정 (R-10)

**User Story:** 시스템 관리자로서, Gmail API 연동 계정을 등록하고 관리하여, 이메일 수신/발송 기능의 기반을 설정하고 싶다.

#### Acceptance Criteria

1. THE Email_Module SHALL Admin_User에게 발신 계정 설정 화면을 제공하고, gmail_accounts 테이블의 계정 목록을 표시한다.
2. THE Email_Module SHALL 계정 목록의 각 항목에 이메일 주소, 표시 이름, 계정 유형(수신/발송/수신+발송), 활성화 상태, 마지막 동기화 시각, 폴링 간격을 표시한다.
3. THE Email_Module SHALL 계정 등록 시 Google OAuth 2.0 인증 플로우를 제공하여, 사용자가 Gmail 계정 접근 권한을 승인하면 access_token과 refresh_token을 자동으로 저장한다.
4. WHEN Admin_User가 계정을 등록하면, THE Email_Module SHALL gmail_accounts 테이블에 레코드를 생성하고, OAuth 토큰을 암호화하여 저장한다.
5. THE Email_Module SHALL 계정별 폴링 간격(분 단위)을 설정할 수 있도록 한다 (기본 5분, 최소 1분, 최대 60분).
6. THE Email_Module SHALL 계정의 활성화/비활성화 토글을 제공하여, 비활성화 시 해당 계정의 폴링을 중지한다.
7. THE Email_Module SHALL 계정별 "지금 동기화" 버튼을 제공하여, 수동으로 즉시 이메일 수집을 실행할 수 있도록 한다.
8. THE Email_Module SHALL 계정의 OAuth 토큰 상태를 표시하고(유효/만료/오류), 토큰 오류 시 "재인증" 버튼을 제공한다.
9. WHEN Admin_User가 계정을 삭제하면, THE Email_Module SHALL Confirmation_Dialog를 표시하고, 확인 시 계정을 비활성화(소프트 삭제)한다. 해당 계정의 email_logs 데이터는 유지한다.

### Requirement 16: 이메일 카테고리 재분류

**User Story:** 오더팀 담당자로서, 잘못 분류된 이메일의 카테고리를 수동으로 변경하여, 정확한 분류 상태를 유지하고 싶다.

#### Acceptance Criteria

1. THE Email_Module SHALL 이메일 상세 화면에서 "카테고리 변경" 버튼을 제공한다.
2. WHEN 사용자가 "카테고리 변경" 버튼을 클릭하면, THE Email_Module SHALL 카테고리 선택 드롭다운을 표시하고, 변경 사유 입력 필드를 제공한다.
3. WHEN 사용자가 새 카테고리를 선택하고 "변경" 버튼을 클릭하면, THE Email_Module SHALL email_logs의 category를 변경하고, classification_method를 MANUAL로 업데이트하며, 변경 이력을 audit_logs에 기록한다.
4. WHEN 카테고리가 변경되면, THE Email_Module SHALL 이전 카테고리의 후속 액션을 취소(가능한 경우)하고, 새 카테고리의 후속 액션을 실행한다.
5. THE Email_Module SHALL 카테고리 변경 시 Confirmation_Dialog를 표시하여 의도하지 않은 변경을 방지한다.

### Requirement 17: 분류 통계 대시보드

**User Story:** 시스템 관리자로서, 이메일 분류 통계를 조회하여, 분류 정확도를 모니터링하고 규칙을 개선하고 싶다.

#### Acceptance Criteria

1. THE Email_Module SHALL 분류 통계 화면을 제공하고, 기간별 이메일 수신 건수, 카테고리별 분류 건수, 분류 방법별(규칙/LLM/수동) 건수를 표시한다.
2. THE Email_Module SHALL 카테고리별 분류 비율을 파이 차트(Recharts)로 시각화한다.
3. THE Email_Module SHALL 일별 이메일 수신 추이를 라인 차트로 시각화한다.
4. THE Email_Module SHALL 미분류율(is_classified=false 비율)을 표시하고, 미분류율이 20%를 초과하면 경고 메시지를 표시한다.
5. THE Email_Module SHALL 규칙별 매칭 건수를 표시하여, 각 규칙의 활용도를 파악할 수 있도록 한다.
6. THE Email_Module SHALL 통계 화면에 기간 필터(일/주/월)를 제공한다.

### Requirement 18: 사이드바 메뉴 통합

**User Story:** 사용자로서, 사이드바에서 이메일 관리 메뉴에 접근하여, 이메일 관련 기능을 쉽게 사용하고 싶다.

#### Acceptance Criteria

1. THE System SHALL 사이드바에 "이메일" 메뉴 그룹을 추가하고, 다음 하위 메뉴를 포함한다: 수신함, 미분류 큐, 발송 이력, 분류 규칙(admin만), 계정 설정(admin만), 분류 통계(admin만).
2. THE System SHALL "이메일" 메뉴 그룹을 모든 인증된 사용자에게 표시한다. 단, 분류 규칙, 계정 설정, 분류 통계 메뉴는 admin 역할에만 표시한다.
3. THE System SHALL "미분류 큐" 메뉴 옆에 미분류 이메일 건수 배지를 표시한다.
4. THE System SHALL "수신함" 메뉴 옆에 미처리 이메일 건수 배지를 표시한다.

### Requirement 19: 공통 UI/UX 패턴 — 이메일 모듈

**User Story:** 사용자로서, 이메일 관리 모듈에서 일관된 UI 패턴을 통해 직관적으로 작업하고 싶다.

#### Acceptance Criteria

1. THE Email_Module SHALL 모든 데이터 변경 성공/실패 시 Toast(Sonner) 알림을 표시한다.
2. THE Email_Module SHALL 모든 삭제/변경 액션 전에 Confirmation_Dialog를 표시한다.
3. THE Email_Module SHALL 데이터 로딩 중 Skeleton 컴포넌트로 로딩 상태를 표시한다.
4. THE Email_Module SHALL 데이터가 없을 때 빈 상태 안내 메시지를 표시한다.
5. THE Email_Module SHALL 폼 제출 및 분류 처리 중 버튼에 로딩 스피너를 표시하고 중복 제출을 방지한다.
6. THE Email_Module SHALL 한국어를 기본 UI 언어로 사용한다.
7. THE Email_Module SHALL 이메일 본문 렌더링 시 HTML 새니타이징(DOMPurify)을 적용하여 XSS 공격을 방지한다.
8. IF 서버 에러가 발생하면, THEN THE Email_Module SHALL 에러 메시지와 재시도 버튼을 표시한다.

### Requirement 20: 데이터 권한 및 보안 — 이메일 모듈

**User Story:** 시스템 관리자로서, 이메일 데이터에 대한 역할별 접근 권한을 설정하여, 데이터 보안을 유지하고 싶다.

#### Acceptance Criteria

1. THE System SHALL admin 역할에게 email_logs, email_classification_rules, gmail_accounts 테이블의 전체 CRUD 권한을 부여한다.
2. THE System SHALL mk_order, coach_order 역할에게 email_logs 테이블에서 자신의 브랜드에 해당하는 이메일(PO, DELIVERY_REQUEST, CALLOUT, ALLOCATION 카테고리)의 읽기 권한을 부여한다.
3. THE System SHALL mk_development, coach_development 역할에게 email_logs 테이블에서 자신의 브랜드에 해당하는 이메일(COLOR_COMMENT 카테고리)의 읽기 권한을 부여한다.
4. THE System SHALL shipping, accounting 역할에게 email_logs 테이블에서 direction=OUTBOUND인 발송 이력의 읽기 권한을 부여한다.
5. THE System SHALL Gmail API OAuth 토큰, LLM API 키 등 외부 서비스 인증 정보를 환경 변수 또는 Supabase Vault로 관리하고, 클라이언트 코드에 노출하지 않는다.
6. THE System SHALL 이메일 분류, 재분류, 규칙 변경, 계정 설정 변경 작업에 대한 감사 로그를 audit_logs 테이블에 기록한다.
7. IF 권한이 없는 사용자가 분류 규칙 관리, 계정 설정, 분류 통계 화면에 직접 URL로 접근을 시도하면, THEN THE System SHALL 403 Forbidden 응답을 반환하고 "접근 권한이 없습니다" 메시지를 표시한다.
