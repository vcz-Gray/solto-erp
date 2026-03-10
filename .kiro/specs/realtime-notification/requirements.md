# Requirements Document — SPEC-11 실시간 통신 + 알림 + 협업

## Introduction

솔토 ERP 시스템의 실시간 통신(Module X) 및 협업/소통(Module AG) 모듈을 구축한다. 실시간 통신 모듈은 Supabase Realtime WebSocket 기반으로 위클리 셀 변경 즉시 반영, Presence(같은 시트 편집 중인 사용자 아바타 표시), 인앱 알림 센터(벨 아이콘 + 미읽음 배지 + 드롭다운 목록)를 제공한다. 알림 채널은 인앱, 이메일, 카카오톡, Slack 4가지를 지원하며, 이벤트별 개별 채널 설정이 가능하다. 알림 트리거는 PO 접수, 출고 완료, 결재 요청, 납기 임박, 이상 감지, 연체 등 핵심 업무 이벤트를 포함한다. 핸드오프 알림 기능으로 업무 단계 전환 시(PO 파싱 완료→오더팀, 출고 완료→경리팀, 결재 완료→다음 단계 담당자) 자동 알림을 발송하여 업무 흐름의 연속성을 보장한다. 관리자는 "이벤트→수신자→채널" 핸드오프 규칙을 설정하고, 부서/역할 기반 자동 라우팅을 구성할 수 있다.

협업/소통 모듈은 엔티티별(오더/PO/출고/개발 건) 코멘트/메모 기능을 제공하여, 업무 컨텍스트를 잃지 않고 해당 데이터 위에서 바로 소통할 수 있도록 한다. 마크다운 지원, @멘션 알림, 스레드(답글), 코멘트 검색, 첨부파일(이미지/PDF, Supabase Storage 연동), 코멘트 구독/해제, 팀 공지/핀 메모 기능을 포함한다. 카카오톡은 한국 공장과의 주요 내부 메신저로 활용되며, 출고 통보 및 내부 긴급 알림에 사용된다.

### 선행 의존

- SPEC-04 (출고/선적 관리): shipments 이벤트, 출고 완료 트리거
- 기존 DB 스키마: order_lines, user_profiles, suppliers, purchase_orders 테이블
- Supabase Realtime (WebSocket)
- 카카오톡 비즈니스 API, Slack Webhook, Gmail API

### 설계 원칙

- 카카오톡 = 주요 내부 메신저: 한국 공장과의 소통에 카카오톡 비즈니스 API를 활용
- 업무 컨텍스트 유지: 해당 데이터(오더/PO/출고/개발 건) 위에서 바로 소통하여 컨텍스트 전환 최소화
- 핸드오프 자동화: 업무 단계 전환 시 자동 알림으로 업무 흐름 연속성 보장, 수동 전달 누락 방지
- 실시간 가시성: Supabase Realtime 기반으로 다른 사용자의 변경 사항을 즉시 반영

## Glossary

- **System**: 솔토 ERP 웹 애플리케이션 (Next.js 14+ App Router 기반)
- **Realtime_Module**: Supabase Realtime 기반 실시간 데이터 동기화, Presence, 알림 센터, 알림 채널 관리, 핸드오프 알림을 담당하는 모듈 (X-01~X-12)
- **Collab_Module**: 엔티티별 코멘트/메모, @멘션, 스레드, 검색, 첨부파일, 구독, 핀 메모를 담당하는 모듈 (AG-01~AG-08)
- **Notification**: 알림 레코드. notifications 테이블에 저장. 사용자에게 전달되는 개별 알림 메시지
- **Notification_Channel**: 알림 전달 채널. IN_APP(인앱), EMAIL(이메일), KAKAO(카카오톡), SLACK(Slack) 4가지 유형
- **Notification_Type**: 알림 유형. PO_RECEIVED(PO 접수), SHIPMENT_COMPLETED(출고 완료), APPROVAL_REQUESTED(결재 요청), DELIVERY_IMMINENT(납기 임박), ANOMALY_DETECTED(이상 감지), OVERDUE(연체), HANDOFF(핸드오프), MENTION(멘션), COMMENT(코멘트) 등
- **Handoff_Rule**: 핸드오프 규칙 레코드. handoff_rules 테이블에 저장. "이벤트→수신자→채널" 매핑 규칙
- **Handoff_Alert**: 업무 단계 전환 시 자동 발송되는 알림. Handoff_Rule에 따라 생성
- **Presence**: Supabase Realtime Presence 기능. 같은 시트/화면을 편집 중인 사용자 목록을 실시간으로 추적
- **Entity_Comment**: 엔티티별 코멘트 레코드. entity_comments 테이블에 저장
- **Comment_Thread**: 코멘트의 답글 체인. parent_id를 통한 자기 참조 구조
- **Comment_Subscription**: 엔티티별 코멘트 알림 구독 레코드. comment_subscriptions 테이블에 저장
- **Mention**: 코멘트 내 @사용자명 태그. mentions JSONB 필드에 멘션된 사용자 ID 배열로 저장
- **Pin_Memo**: 특정 엔티티에 핀 고정된 중요 메모. entity_comments 테이블의 pinned=true 레코드
- **Entity_Type**: 코멘트/알림 대상 엔티티 유형. ORDER_LINE, PURCHASE_ORDER, SHIPMENT, DEVELOPMENT 등
- **Admin_User**: 시스템 관리자 역할 (role = 'admin')
- **Confirmation_Dialog**: 중요 데이터 변경 전 사용자 의사를 확인하는 모달 다이얼로그

## Requirements

### Requirement 1: DB 스키마 — notifications 테이블 (X-05)

**User Story:** 개발자로서, 사용자별 알림 데이터를 저장하는 notifications 테이블을 생성하여, 인앱 알림 센터 및 다채널 알림 발송의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL notifications 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), user_id(UUID FK→auth.users NOT NULL), type(VARCHAR 30 NOT NULL), title(VARCHAR 300 NOT NULL), body(TEXT), channels(JSONB NOT NULL DEFAULT '["IN_APP"]'), is_read(BOOLEAN DEFAULT false), read_at(TIMESTAMPTZ), entity_type(VARCHAR 30), entity_id(UUID), deep_link(VARCHAR 500), metadata(JSONB), created_at(TIMESTAMPTZ DEFAULT now()), created_by(UUID FK→auth.users).
2. THE System SHALL notifications 테이블에 user_id + is_read 복합 인덱스를 생성한다.
3. THE System SHALL notifications 테이블에 user_id + created_at 복합 인덱스를 생성한다.
4. THE System SHALL notifications 테이블에 type, entity_type + entity_id 인덱스를 생성한다.
5. THE System SHALL notifications 테이블에 RLS 정책을 적용하여, 각 사용자는 자신의 알림만 읽기 및 읽음 처리 접근하도록 제한한다.
6. THE System SHALL notifications 테이블에 Supabase Realtime 구독을 활성화하여, 새 알림 INSERT 시 해당 사용자에게 실시간 푸시한다.

### Requirement 2: DB 스키마 — notification_settings 테이블 (X-04, X-10)

**User Story:** 개발자로서, 사용자별 알림 수신 설정을 저장하는 notification_settings 테이블을 생성하여, 알림 유형별 채널 설정의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL notification_settings 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), user_id(UUID FK→auth.users NOT NULL), notification_type(VARCHAR 30 NOT NULL), channel_in_app(BOOLEAN DEFAULT true), channel_email(BOOLEAN DEFAULT false), channel_kakao(BOOLEAN DEFAULT false), channel_slack(BOOLEAN DEFAULT false), is_enabled(BOOLEAN DEFAULT true), created_at(TIMESTAMPTZ DEFAULT now()), updated_at(TIMESTAMPTZ DEFAULT now()).
2. THE System SHALL notification_settings 테이블에 user_id + notification_type 복합 유니크 제약 조건을 설정하여 동일 사용자의 같은 알림 유형 설정이 중복되지 않도록 한다.
3. THE System SHALL notification_settings 테이블에 user_id 인덱스를 생성한다.
4. THE System SHALL notification_settings 테이블에 RLS 정책을 적용하여, 각 사용자는 자신의 설정만 CRUD 접근하도록 제한한다.

### Requirement 3: DB 스키마 — handoff_rules 테이블 (X-11, X-12)

**User Story:** 개발자로서, 핸드오프 알림 규칙을 저장하는 handoff_rules 테이블을 생성하여, 업무 단계 전환 시 자동 알림 라우팅의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL handoff_rules 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), rule_name(VARCHAR 200 NOT NULL), trigger_event(VARCHAR 50 NOT NULL), source_role(VARCHAR 20), target_role(VARCHAR 20), target_user_id(UUID FK→auth.users), channels(JSONB NOT NULL DEFAULT '["IN_APP"]'), message_template(TEXT NOT NULL), is_active(BOOLEAN DEFAULT true), priority(INTEGER DEFAULT 0), created_at(TIMESTAMPTZ DEFAULT now()), updated_at(TIMESTAMPTZ DEFAULT now()), created_by(UUID FK→auth.users).
2. THE System SHALL handoff_rules 테이블에 trigger_event + is_active 복합 인덱스를 생성한다.
3. THE System SHALL handoff_rules 테이블에 target_role 인덱스를 생성한다.
4. THE System SHALL handoff_rules 테이블에 RLS 정책을 적용하여, admin 역할만 CRUD 접근하고, 나머지 역할은 읽기만 가능하도록 제한한다.
5. THE System SHALL handoff_rules 테이블에 audit_logs 트리거를 연결하여 INSERT/UPDATE/DELETE 시 변경 이력을 기록한다.

### Requirement 4: DB 스키마 — entity_comments 테이블 (AG-08)

**User Story:** 개발자로서, 엔티티별 코멘트/메모 데이터를 저장하는 entity_comments 테이블을 생성하여, 협업 소통 기능의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL entity_comments 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), entity_type(VARCHAR 30 NOT NULL), entity_id(UUID NOT NULL), user_id(UUID FK→auth.users NOT NULL), content(TEXT NOT NULL), content_html(TEXT), parent_id(UUID FK→entity_comments), mentions(JSONB DEFAULT '[]'), pinned(BOOLEAN DEFAULT false), attachments(JSONB DEFAULT '[]'), created_at(TIMESTAMPTZ DEFAULT now()), updated_at(TIMESTAMPTZ DEFAULT now()), deleted_at(TIMESTAMPTZ).
2. THE System SHALL entity_comments 테이블에 entity_type + entity_id 복합 인덱스를 생성한다.
3. THE System SHALL entity_comments 테이블에 parent_id 인덱스를 생성한다.
4. THE System SHALL entity_comments 테이블에 user_id 인덱스를 생성한다.
5. THE System SHALL entity_comments 테이블에 content 컬럼에 GIN 인덱스(tsvector)를 생성하여 전문 검색을 지원한다.
6. THE System SHALL entity_comments 테이블에 RLS 정책을 적용하여, 모든 인증된 사용자는 읽기 접근하고, 작성자 본인만 수정/삭제 접근하도록 제한한다. admin 역할은 모든 코멘트에 대한 삭제 권한을 가진다.
7. THE System SHALL entity_comments 테이블에 Supabase Realtime 구독을 활성화하여, 새 코멘트 INSERT 시 해당 엔티티를 조회 중인 사용자에게 실시간 반영한다.

### Requirement 5: DB 스키마 — comment_subscriptions 테이블 (AG-06)

**User Story:** 개발자로서, 엔티티별 코멘트 알림 구독 정보를 저장하는 comment_subscriptions 테이블을 생성하여, 코멘트 알림 구독/해제 기능의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL comment_subscriptions 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), user_id(UUID FK→auth.users NOT NULL), entity_type(VARCHAR 30 NOT NULL), entity_id(UUID NOT NULL), is_active(BOOLEAN DEFAULT true), created_at(TIMESTAMPTZ DEFAULT now()).
2. THE System SHALL comment_subscriptions 테이블에 user_id + entity_type + entity_id 복합 유니크 제약 조건을 설정하여 동일 사용자의 같은 엔티티 구독이 중복되지 않도록 한다.
3. THE System SHALL comment_subscriptions 테이블에 entity_type + entity_id + is_active 복합 인덱스를 생성한다.
4. THE System SHALL comment_subscriptions 테이블에 RLS 정책을 적용하여, 각 사용자는 자신의 구독만 CRUD 접근하도록 제한한다.

### Requirement 6: Supabase Realtime 기반 실시간 데이터 동기화 (X-01, E-19)

**User Story:** 사용자로서, 다른 사용자가 위클리 셀을 변경하면 새로고침 없이 즉시 반영되어, 항상 최신 데이터를 기반으로 작업하고 싶다.

#### Acceptance Criteria

1. THE Realtime_Module SHALL Supabase Realtime WebSocket 채널을 구독하여, order_lines 테이블의 INSERT/UPDATE/DELETE 이벤트를 실시간으로 수신한다.
2. WHEN 다른 사용자가 order_lines 레코드를 변경하면, THE Realtime_Module SHALL 해당 변경 사항을 현재 화면에 표시 중인 모든 사용자의 UI에 즉시 반영한다.
3. THE Realtime_Module SHALL 실시간 동기화 시 화면 깜빡임 없이 변경된 셀만 업데이트한다.
4. THE Realtime_Module SHALL 변경된 셀에 하이라이트 애니메이션(2초간 배경색 변경)을 적용하여 변경 사항을 시각적으로 표시한다.
5. WHEN WebSocket 연결이 끊어지면, THE Realtime_Module SHALL 자동 재연결을 시도하고, 연결 상태를 화면 상단에 표시한다 (연결됨=초록, 재연결 중=노란, 연결 끊김=빨간).
6. WHEN WebSocket 재연결에 성공하면, THE Realtime_Module SHALL 연결 끊김 동안 발생한 변경 사항을 일괄 동기화한다.
7. THE Realtime_Module SHALL 실시간 동기화 대상 테이블을 order_lines, purchase_orders, shipments로 설정한다.

### Requirement 7: Presence 기능 (X-02, E-20)

**User Story:** 사용자로서, 같은 시트를 편집 중인 다른 사용자를 실시간으로 확인하여, 동시 편집 충돌을 방지하고 싶다.

#### Acceptance Criteria

1. THE Realtime_Module SHALL Supabase Realtime Presence 기능을 활용하여, 같은 화면(위클리 시트, PO 상세, 출고 상세 등)을 조회 중인 사용자 목록을 실시간으로 추적한다.
2. THE Realtime_Module SHALL 현재 화면에 접속 중인 다른 사용자의 아바타(프로필 이미지 또는 이니셜)를 화면 상단에 표시한다.
3. THE Realtime_Module SHALL 아바타에 마우스 호버 시 사용자 이름과 역할을 툴팁으로 표시한다.
4. WHEN 새 사용자가 같은 화면에 접속하면, THE Realtime_Module SHALL 해당 사용자의 아바타를 즉시 추가 표시한다.
5. WHEN 사용자가 화면을 떠나면, THE Realtime_Module SHALL 해당 사용자의 아바타를 즉시 제거한다.
6. THE Realtime_Module SHALL 동시 접속 사용자가 5명을 초과하면 "+N명" 형태로 축약 표시하고, 클릭 시 전체 목록을 드롭다운으로 표시한다.
7. THE Realtime_Module SHALL 각 사용자의 커서 위치 또는 현재 편집 중인 셀 정보를 다른 사용자에게 표시하여, 동시 편집 영역을 시각적으로 구분한다.

### Requirement 8: 인앱 알림 센터 (X-03, X-09)

**User Story:** 사용자로서, 헤더의 벨 아이콘을 통해 알림을 확인하고, 미읽음 배지로 새 알림 여부를 파악하여, 중요한 업무 이벤트를 놓치지 않고 싶다.

#### Acceptance Criteria

1. THE Realtime_Module SHALL 헤더 영역에 벨 아이콘을 배치하고, 미읽음 알림 건수를 배지로 표시한다.
2. WHEN 미읽음 알림이 없으면, THE Realtime_Module SHALL 배지를 숨기고 벨 아이콘만 표시한다.
3. WHEN 사용자가 벨 아이콘을 클릭하면, THE Realtime_Module SHALL 알림 목록 드롭다운을 표시하고, 최근 20건의 알림을 생성일 내림차순으로 표시한다.
4. THE Realtime_Module SHALL 알림 목록의 각 항목에 알림 유형 아이콘, 제목, 본문 요약(최대 2줄), 생성 시각(상대 시간: "5분 전", "1시간 전" 등), 읽음/미읽음 상태를 표시한다.
5. THE Realtime_Module SHALL 미읽음 알림 항목의 배경색을 읽음 항목과 구분하여 표시한다.
6. WHEN 사용자가 알림 항목을 클릭하면, THE Realtime_Module SHALL 해당 알림을 읽음 처리하고, deep_link가 설정된 경우 해당 화면으로 이동한다.
7. THE Realtime_Module SHALL 알림 드롭다운 상단에 "모두 읽음 처리" 버튼을 제공하고, 클릭 시 모든 미읽음 알림을 일괄 읽음 처리한다.
8. THE Realtime_Module SHALL 알림 드롭다운 하단에 "전체 알림 보기" 링크를 제공하고, 클릭 시 전체 알림 목록 화면으로 이동한다.
9. WHEN 새 알림이 실시간으로 수신되면, THE Realtime_Module SHALL 벨 아이콘 배지 숫자를 즉시 업데이트하고, 화면 우측 상단에 토스트 알림을 3초간 표시한다.
10. THE Realtime_Module SHALL 전체 알림 목록 화면을 제공하고, 알림 유형별 필터, 읽음/미읽음 필터, 기간 필터를 지원한다.
11. THE Realtime_Module SHALL 전체 알림 목록 화면에 페이지네이션(페이지당 20/50/100건 선택)을 제공한다.

### Requirement 9: 알림 유형별 채널 설정 (X-04, X-10)

**User Story:** 사용자로서, 알림 유형별로 수신 채널(인앱/이메일/카카오톡/Slack)을 개별 설정하여, 중요도에 따라 적절한 채널로 알림을 수신하고 싶다.

#### Acceptance Criteria

1. THE Realtime_Module SHALL 사용자별 알림 설정 화면을 제공하고, 알림 유형별로 수신 채널을 개별 설정할 수 있도록 한다.
2. THE Realtime_Module SHALL 알림 설정 화면에 알림 유형 목록을 표시하고, 각 유형별로 인앱(IN_APP), 이메일(EMAIL), 카카오톡(KAKAO), Slack(SLACK) 채널의 on/off 토글을 제공한다.
3. THE Realtime_Module SHALL 알림 유형별 전체 활성화/비활성화(is_enabled) 토글을 제공하여, 특정 유형의 알림을 완전히 끌 수 있도록 한다.
4. THE Realtime_Module SHALL 기본 알림 설정을 제공한다: 모든 알림 유형에 인앱(IN_APP) 채널은 기본 활성화, 나머지 채널은 기본 비활성화.
5. WHEN 사용자가 알림 설정을 변경하면, THE Realtime_Module SHALL notification_settings 테이블에 즉시 저장하고 Toast 알림으로 저장 완료를 표시한다.
6. WHEN 알림이 발생하면, THE Realtime_Module SHALL 해당 사용자의 notification_settings를 조회하여, 활성화된 채널로만 알림을 발송한다.
7. IF 사용자의 알림 설정이 존재하지 않으면, THEN THE Realtime_Module SHALL 기본 설정(인앱만 활성화)을 적용한다.

### Requirement 10: 알림 트리거 (X-08)

**User Story:** 사용자로서, PO 접수, 출고 완료, 결재 요청, 납기 임박, 이상 감지, 연체 등 핵심 업무 이벤트 발생 시 자동으로 알림을 수신하여, 중요한 업무 변동을 즉시 파악하고 싶다.

#### Acceptance Criteria

1. WHEN 새 PO가 접수(purchase_orders INSERT)되면, THE Realtime_Module SHALL 해당 브랜드 오더팀 담당자에게 "PO 접수: {supplier_name} / {po_number}" 알림을 생성한다.
2. WHEN 출고가 완료(shipments.status=COMPLETED)되면, THE Realtime_Module SHALL 경리팀 및 관련 담당자에게 "출고 완료: {invoice_number} / {supplier_name}" 알림을 생성한다.
3. WHEN B&S 결재가 요청(buying_selling.approval_status=SUBMITTED)되면, THE Realtime_Module SHALL 해당 결재 단계의 결재자에게 "결재 요청: B&S {supplier_name} / {processed_date}" 알림을 생성한다.
4. THE Realtime_Module SHALL 매일 오전 9시에 납기 임박(delivery_date가 D-7 이내) 오더를 조회하고, 해당 오더 담당자에게 "납기 임박: {po_number} / 납기 {delivery_date} (D-{남은일수})" 알림을 생성한다.
5. WHEN 이상 데이터가 감지(anomaly_logs INSERT)되면, THE Realtime_Module SHALL 해당 데이터 담당자에게 "이상 감지: {rule_type} / {message}" 알림을 생성한다.
6. THE Realtime_Module SHALL 매일 오전 9시에 연체(due_date 초과, 미정산) 건을 조회하고, 경리팀 담당자에게 "연체 알림: {supplier_name} / 연체 {연체일수}일 / {금액}" 알림을 생성한다.
7. THE Realtime_Module SHALL 각 알림 트리거에 entity_type과 entity_id를 설정하여, 알림 클릭 시 해당 데이터 화면으로 이동할 수 있도록 한다.

### Requirement 11: 카카오톡 비즈니스 API 연동 (X-06)

**User Story:** 출고팀 담당자로서, 한국 공장에 출고 통보를 카카오톡으로 자동 발송하고, 내부 긴급 알림을 카카오톡으로 수신하여, 한국 공장과의 소통을 효율화하고 싶다.

#### Acceptance Criteria

1. THE Realtime_Module SHALL 카카오톡 비즈니스 API를 연동하여, 사전 승인된 메시지 템플릿 기반으로 알림을 발송한다.
2. THE Realtime_Module SHALL 카카오톡 알림 템플릿을 관리하는 화면을 Admin_User에게 제공하고, 템플릿 ID, 템플릿 내용, 변수 매핑을 설정할 수 있도록 한다.
3. WHEN 출고가 완료되고 알림 채널에 KAKAO가 포함되면, THE Realtime_Module SHALL 카카오톡 비즈니스 API를 통해 출고 통보 메시지를 발송한다.
4. WHEN 긴급 알림(severity=CRITICAL)이 발생하고 알림 채널에 KAKAO가 포함되면, THE Realtime_Module SHALL 카카오톡 비즈니스 API를 통해 긴급 알림 메시지를 발송한다.
5. IF 카카오톡 API 호출이 실패하면, THEN THE Realtime_Module SHALL 실패 로그를 기록하고, 3회까지 재시도한 후 여전히 실패하면 인앱 알림으로 대체 발송한다.
6. THE Realtime_Module SHALL 카카오톡 발송 이력을 기록하고, Admin_User에게 발송 이력 조회 화면을 제공한다.

### Requirement 12: Slack Webhook 연동 (X-07)

**User Story:** 팀 리더로서, 팀별 Slack 채널(#mk-order, #coach-order, #shipping 등)에 업무 알림을 자동 발송하여, 팀 전체가 주요 이벤트를 공유하고 싶다.

#### Acceptance Criteria

1. THE Realtime_Module SHALL Slack Incoming Webhook을 연동하여, 팀별 채널에 알림 메시지를 발송한다.
2. THE Realtime_Module SHALL Slack Webhook URL을 팀/채널별로 관리하는 화면을 Admin_User에게 제공하고, 채널명, Webhook URL, 연결 대상 역할/이벤트를 설정할 수 있도록 한다.
3. WHEN 알림 채널에 SLACK이 포함된 알림이 발생하면, THE Realtime_Module SHALL 해당 사용자의 역할에 매핑된 Slack 채널로 메시지를 발송한다.
4. THE Realtime_Module SHALL Slack 메시지에 알림 유형, 제목, 본문, 해당 데이터 링크를 포함한다.
5. IF Slack Webhook 호출이 실패하면, THEN THE Realtime_Module SHALL 실패 로그를 기록하고, 3회까지 재시도한 후 여전히 실패하면 인앱 알림으로 대체 발송한다.
6. THE Realtime_Module SHALL 기본 Slack 채널 매핑을 제공한다: mk_order→#mk-order, coach_order→#coach-order, shipping→#shipping, accounting→#accounting, development→#development.

### Requirement 13: 핸드오프 알림 (X-11)

**User Story:** 팀 담당자로서, 업무 단계가 전환될 때(PO 파싱 완료→오더팀, 출고 완료→경리팀, 결재 완료→다음 단계 담당자) 자동으로 알림을 수신하여, 업무 흐름의 연속성을 유지하고 싶다.

#### Acceptance Criteria

1. WHEN PO 파싱이 완료되면, THE Realtime_Module SHALL handoff_rules에서 trigger_event='PO_PARSED'인 활성 규칙을 조회하고, target_role에 해당하는 사용자에게 핸드오프 알림을 생성한다.
2. WHEN 출고가 완료되면, THE Realtime_Module SHALL handoff_rules에서 trigger_event='SHIPMENT_COMPLETED'인 활성 규칙을 조회하고, target_role에 해당하는 사용자(경리팀)에게 핸드오프 알림을 생성한다.
3. WHEN 결재가 완료(APPROVED)되면, THE Realtime_Module SHALL handoff_rules에서 trigger_event='APPROVAL_COMPLETED'인 활성 규칙을 조회하고, target_role에 해당하는 사용자(다음 단계 담당자)에게 핸드오프 알림을 생성한다.
4. THE Realtime_Module SHALL 핸드오프 알림 메시지를 handoff_rules의 message_template에 정의된 템플릿으로 생성하고, 변수({supplier_name}, {po_number}, {invoice_number} 등)를 실제 값으로 치환한다.
5. THE Realtime_Module SHALL 핸드오프 알림을 handoff_rules에 설정된 channels로 발송한다.
6. THE Realtime_Module SHALL 기본 핸드오프 규칙을 제공한다: PO 파싱 완료→오더팀(인앱+이메일), 출고 완료→경리팀(인앱+이메일+카카오톡), 결재 완료→다음 단계 담당자(인앱+이메일), PI 발송 완료→출고팀(인앱), 납기 변경→오더팀+출고팀(인앱+Slack).

### Requirement 14: 핸드오프 규칙 관리 (X-12)

**User Story:** 시스템 관리자로서, "이벤트→수신자→채널" 핸드오프 규칙을 설정하고 관리하여, 업무 흐름에 맞는 자동 알림 라우팅을 구성하고 싶다.

#### Acceptance Criteria

1. THE Realtime_Module SHALL Admin_User에게 핸드오프 규칙 관리 화면을 제공하고, 규칙 목록을 표시한다.
2. THE Realtime_Module SHALL 핸드오프 규칙 생성 폼을 제공하고, 규칙명, 트리거 이벤트(드롭다운 선택), 소스 역할, 대상 역할(부서/역할 기반) 또는 대상 사용자(개별 지정), 알림 채널(다중 선택), 메시지 템플릿(변수 지원), 우선순위, 활성화 여부를 입력할 수 있도록 한다.
3. THE Realtime_Module SHALL 트리거 이벤트 목록을 제공한다: PO_RECEIVED, PO_PARSED, PI_SENT, SHIPMENT_CREATED, SHIPMENT_COMPLETED, APPROVAL_REQUESTED, APPROVAL_COMPLETED, APPROVAL_REJECTED, DELIVERY_CHANGED, ANOMALY_DETECTED.
4. WHEN Admin_User가 핸드오프 규칙을 생성/수정/삭제하면, THE Realtime_Module SHALL handoff_rules 테이블에 반영하고 Toast 알림으로 결과를 표시한다.
5. THE Realtime_Module SHALL 핸드오프 규칙의 활성화/비활성화 토글을 제공하여, 규칙을 삭제하지 않고 일시 중지할 수 있도록 한다.
6. THE Realtime_Module SHALL 핸드오프 규칙 삭제 시 Confirmation_Dialog를 표시하고, 확인 시 삭제를 수행한다.
7. THE Realtime_Module SHALL 메시지 템플릿에 사용 가능한 변수 목록을 표시하고, 변수 삽입 버튼을 제공한다.

### Requirement 15: 엔티티별 코멘트/메모 (AG-01)

**User Story:** 팀원으로서, 오더/PO/출고/개발 건에 메모를 작성하여, 업무 컨텍스트를 잃지 않고 해당 데이터 위에서 바로 소통하고 싶다.

#### Acceptance Criteria

1. THE Collab_Module SHALL 엔티티 상세 화면(오더 라인, PO, 출고, 개발 건)에 코멘트 섹션을 제공하고, 해당 엔티티에 연결된 코멘트 목록을 생성일 오름차순으로 표시한다.
2. THE Collab_Module SHALL 코멘트 입력 폼을 제공하고, 마크다운 문법을 지원한다 (볼드, 이탤릭, 코드, 링크, 리스트).
3. THE Collab_Module SHALL 코멘트 입력 시 마크다운 미리보기를 제공한다.
4. WHEN 사용자가 코멘트를 작성하고 "등록" 버튼을 클릭하면, THE Collab_Module SHALL entity_comments 테이블에 레코드를 생성하고, 코멘트 목록에 즉시 추가 표시한다.
5. THE Collab_Module SHALL 각 코멘트에 작성자 아바타, 작성자 이름, 작성 시각(상대 시간), 코멘트 내용(마크다운 렌더링)을 표시한다.
6. WHEN 코멘트 작성자가 자신의 코멘트에 마우스를 호버하면, THE Collab_Module SHALL "수정" 및 "삭제" 버튼을 표시한다.
7. WHEN 사용자가 "수정" 버튼을 클릭하면, THE Collab_Module SHALL 코멘트 내용을 편집 가능한 입력 폼으로 전환하고, "저장" 및 "취소" 버튼을 표시한다.
8. WHEN 사용자가 "삭제" 버튼을 클릭하면, THE Collab_Module SHALL Confirmation_Dialog를 표시하고, 확인 시 entity_comments의 deleted_at을 설정하여 소프트 삭제한다.
9. THE Collab_Module SHALL 다른 사용자가 같은 엔티티에 코멘트를 작성하면, Supabase Realtime을 통해 실시간으로 코멘트 목록에 추가 표시한다.

### Requirement 16: @멘션 알림 (AG-02)

**User Story:** 팀원으로서, 코멘트에서 @사용자명을 입력하여 특정 사용자에게 알림을 보내고, 해당 사용자의 주의를 끌고 싶다.

#### Acceptance Criteria

1. WHEN 사용자가 코멘트 입력 중 "@"를 입력하면, THE Collab_Module SHALL 사용자 검색 드롭다운을 표시하고, 입력된 텍스트로 사용자 이름을 필터링한다.
2. WHEN 사용자가 드롭다운에서 사용자를 선택하면, THE Collab_Module SHALL 코멘트 입력 필드에 "@사용자명"을 삽입하고, mentions JSONB 필드에 해당 사용자 ID를 추가한다.
3. THE Collab_Module SHALL 코멘트 렌더링 시 @멘션을 하이라이트(파란색 텍스트, 클릭 가능)로 표시한다.
4. WHEN @멘션이 포함된 코멘트가 등록되면, THE Collab_Module SHALL 멘션된 각 사용자에게 "멘션 알림: {작성자}님이 {entity_type} #{entity_id}에서 회원님을 멘션했습니다" 인앱 알림을 생성한다.
5. WHEN @멘션이 포함된 코멘트가 등록되고 멘션된 사용자의 알림 설정에 EMAIL 채널이 활성화되어 있으면, THE Collab_Module SHALL 해당 사용자에게 이메일 알림을 발송한다.
6. THE Collab_Module SHALL 멘션 알림의 deep_link를 해당 엔티티의 코멘트 섹션으로 설정한다.

### Requirement 17: 코멘트 스레드 (AG-03)

**User Story:** 팀원으로서, 코멘트에 답글을 달아 스레드 형태로 대화하여, 주제별로 정리된 소통을 하고 싶다.

#### Acceptance Criteria

1. THE Collab_Module SHALL 각 코멘트에 "답글" 버튼을 제공한다.
2. WHEN 사용자가 "답글" 버튼을 클릭하면, THE Collab_Module SHALL 해당 코멘트 하위에 답글 입력 폼을 표시한다.
3. WHEN 사용자가 답글을 등록하면, THE Collab_Module SHALL entity_comments 테이블에 parent_id를 원본 코멘트 ID로 설정하여 레코드를 생성한다.
4. THE Collab_Module SHALL 스레드(답글)를 원본 코멘트 하위에 들여쓰기하여 계층적으로 표시한다.
5. THE Collab_Module SHALL 답글이 2개 이상인 스레드에 "접기/펼치기" 토글을 제공하고, 기본적으로 최근 2개 답글만 표시하고 나머지는 접힌 상태로 표시한다.
6. WHEN 사용자가 "펼치기"를 클릭하면, THE Collab_Module SHALL 해당 스레드의 모든 답글을 표시한다.
7. THE Collab_Module SHALL 스레드 답글 수를 원본 코멘트에 "{N}개 답글" 형태로 표시한다.

### Requirement 18: 코멘트 검색 (AG-04)

**User Story:** 팀원으로서, 전체 코멘트에서 키워드를 검색하고, 내가 멘션된 코멘트를 필터링하여, 필요한 정보를 빠르게 찾고 싶다.

#### Acceptance Criteria

1. THE Collab_Module SHALL 코멘트 검색 화면을 제공하고, 키워드 입력 필드와 검색 결과 목록을 표시한다.
2. WHEN 사용자가 키워드를 입력하고 검색하면, THE Collab_Module SHALL entity_comments 테이블에서 content 컬럼을 전문 검색(tsvector)하여 매칭되는 코멘트를 표시한다.
3. THE Collab_Module SHALL 검색 결과에 코멘트 내용(키워드 하이라이트), 작성자, 작성일, 엔티티 유형 및 ID를 표시한다.
4. THE Collab_Module SHALL "내가 멘션된 코멘트" 필터를 제공하고, 활성화 시 mentions JSONB에 현재 사용자 ID가 포함된 코멘트만 표시한다.
5. THE Collab_Module SHALL 검색 결과에 엔티티 유형 필터(ORDER_LINE, PURCHASE_ORDER, SHIPMENT, DEVELOPMENT)를 제공한다.
6. WHEN 사용자가 검색 결과의 코멘트를 클릭하면, THE Collab_Module SHALL 해당 엔티티의 코멘트 섹션으로 이동하고, 해당 코멘트를 하이라이트 표시한다.
7. THE Collab_Module SHALL 검색 결과에 페이지네이션(페이지당 20건)을 제공한다.

### Requirement 19: 코멘트 첨부파일 (AG-05)

**User Story:** 팀원으로서, 코멘트에 이미지나 PDF를 첨부하여, 시각적 자료와 함께 소통하고 싶다.

#### Acceptance Criteria

1. THE Collab_Module SHALL 코멘트 입력 폼에 파일 첨부 버튼을 제공한다.
2. THE Collab_Module SHALL 이미지(JPEG, PNG, GIF, WebP) 및 PDF 파일 첨부를 지원한다.
3. THE Collab_Module SHALL 첨부파일 크기를 파일당 최대 10MB로 제한하고, 코멘트당 최대 5개 파일로 제한한다.
4. WHEN 사용자가 파일을 첨부하면, THE Collab_Module SHALL Supabase Storage에 파일을 업로드하고, attachments JSONB 필드에 파일 정보(file_name, file_url, file_type, file_size)를 저장한다.
5. THE Collab_Module SHALL 코멘트 렌더링 시 이미지 첨부파일을 인라인 썸네일로 표시하고, 클릭 시 원본 크기로 확대한다.
6. THE Collab_Module SHALL 코멘트 렌더링 시 PDF 첨부파일을 파일명 링크로 표시하고, 클릭 시 새 탭에서 열거나 다운로드한다.
7. IF 파일 업로드가 실패하면, THEN THE Collab_Module SHALL 에러 메시지를 표시하고 코멘트 등록을 차단하지 않는다 (첨부 없이 코멘트만 등록 가능).

### Requirement 20: 코멘트 알림 구독 (AG-06)

**User Story:** 팀원으로서, 특정 엔티티의 모든 코멘트 알림을 구독하거나 해제하여, 관심 있는 건의 소통을 놓치지 않고 싶다.

#### Acceptance Criteria

1. THE Collab_Module SHALL 엔티티 상세 화면의 코멘트 섹션에 "알림 구독" 토글 버튼을 제공한다.
2. WHEN 사용자가 "알림 구독"을 활성화하면, THE Collab_Module SHALL comment_subscriptions 테이블에 구독 레코드를 생성한다 (is_active=true).
3. WHEN 사용자가 "알림 구독"을 비활성화하면, THE Collab_Module SHALL comment_subscriptions 테이블의 해당 레코드의 is_active를 false로 변경한다.
4. WHEN 구독된 엔티티에 새 코멘트가 등록되면, THE Collab_Module SHALL 해당 엔티티를 구독 중인 모든 사용자(코멘트 작성자 제외)에게 "코멘트 알림: {작성자}님이 {entity_type} #{entity_id}에 코멘트를 작성했습니다" 인앱 알림을 생성한다.
5. THE Collab_Module SHALL 코멘트 작성자를 해당 엔티티에 자동 구독 처리한다 (첫 코멘트 작성 시 자동 구독).
6. THE Collab_Module SHALL @멘션된 사용자를 해당 엔티티에 자동 구독 처리한다.

### Requirement 21: 팀 공지/핀 메모 (AG-07)

**User Story:** 팀 리더로서, 특정 엔티티에 중요 메모를 핀 고정하여, 팀원 전체에게 핵심 정보를 눈에 띄게 표시하고 싶다.

#### Acceptance Criteria

1. THE Collab_Module SHALL 코멘트 섹션 상단에 핀 고정된 메모(pinned=true)를 별도 영역으로 표시한다.
2. THE Collab_Module SHALL 핀 메모에 핀 아이콘과 "핀 고정됨" 라벨을 표시하여 일반 코멘트와 구분한다.
3. WHEN 사용자가 자신의 코멘트 또는 Admin_User가 임의의 코멘트에서 "핀 고정" 버튼을 클릭하면, THE Collab_Module SHALL 해당 코멘트의 pinned를 true로 변경한다.
4. WHEN 사용자가 핀 고정된 코멘트에서 "핀 해제" 버튼을 클릭하면, THE Collab_Module SHALL 해당 코멘트의 pinned를 false로 변경한다.
5. THE Collab_Module SHALL 엔티티당 핀 고정 메모를 최대 3개로 제한하고, 초과 시 "핀 고정 한도 초과" 메시지를 표시한다.
6. WHEN 코멘트가 핀 고정되면, THE Collab_Module SHALL 해당 엔티티를 구독 중인 모든 사용자에게 "핀 메모: {작성자}님이 {entity_type} #{entity_id}에 메모를 핀 고정했습니다" 인앱 알림을 생성한다.

### Requirement 22: 이메일 알림 발송

**User Story:** 사용자로서, 중요한 알림을 이메일로도 수신하여, ERP 시스템에 접속하지 않은 상태에서도 업무 이벤트를 파악하고 싶다.

#### Acceptance Criteria

1. WHEN 알림 채널에 EMAIL이 포함된 알림이 발생하면, THE Realtime_Module SHALL Gmail API를 통해 해당 사용자의 이메일 주소로 알림 이메일을 발송한다.
2. THE Realtime_Module SHALL 이메일 알림에 알림 유형, 제목, 본문, 해당 데이터 링크(deep_link)를 포함한다.
3. THE Realtime_Module SHALL 이메일 템플릿을 HTML 형식으로 제공하고, 솔토 ERP 브랜딩(로고, 색상)을 적용한다.
4. IF 이메일 발송이 실패하면, THEN THE Realtime_Module SHALL 실패 로그를 기록하고, 3회까지 재시도한 후 여전히 실패하면 인앱 알림으로 대체 발송한다.
5. THE Realtime_Module SHALL 이메일 발송 빈도를 제한하여, 동일 사용자에게 5분 이내 동일 유형 알림이 3건 이상 발생하면 다이제스트(요약) 이메일 1건으로 묶어 발송한다.

### Requirement 23: 알림 읽음/미읽음 관리 (X-09)

**User Story:** 사용자로서, 알림의 읽음/미읽음 상태를 관리하고, 일괄 읽음 처리를 수행하여, 알림을 효율적으로 관리하고 싶다.

#### Acceptance Criteria

1. WHEN 사용자가 알림 항목을 클릭하면, THE Realtime_Module SHALL 해당 알림의 is_read를 true로 변경하고 read_at을 기록한다.
2. THE Realtime_Module SHALL 알림 목록에서 미읽음 알림과 읽음 알림을 시각적으로 구분한다 (미읽음: 배경색 강조, 읽음: 기본 배경).
3. THE Realtime_Module SHALL "모두 읽음 처리" 버튼을 제공하고, 클릭 시 현재 사용자의 모든 미읽음 알림을 일괄 읽음 처리한다.
4. THE Realtime_Module SHALL "모두 읽음 처리" 실행 전 Confirmation_Dialog를 표시하고, 확인 시 일괄 처리를 수행한다.
5. THE Realtime_Module SHALL 읽음 처리 완료 시 벨 아이콘의 미읽음 배지 숫자를 즉시 업데이트한다.

### Requirement 24: 사이드바 메뉴 통합

**User Story:** 사용자로서, 사이드바에서 알림 및 협업 관련 메뉴에 접근하여, 관련 기능을 쉽게 사용하고 싶다.

#### Acceptance Criteria

1. THE System SHALL 헤더 영역에 벨 아이콘(알림 센터)을 배치하고, 모든 인증된 사용자에게 표시한다.
2. THE System SHALL 사이드바에 "알림 설정" 메뉴를 추가하고, 클릭 시 사용자별 알림 채널 설정 화면으로 이동한다.
3. THE System SHALL Admin_User에게 "핸드오프 규칙" 메뉴를 추가로 표시하고, 클릭 시 핸드오프 규칙 관리 화면으로 이동한다.
4. THE System SHALL Admin_User에게 "알림 채널 관리" 메뉴를 추가로 표시하고, 클릭 시 카카오톡 템플릿/Slack Webhook 관리 화면으로 이동한다.
5. THE System SHALL 사이드바에 "코멘트 검색" 메뉴를 추가하고, 모든 인증된 사용자에게 표시한다.

### Requirement 25: 공통 UI/UX 패턴 — 실시간 통신 및 협업 모듈

**User Story:** 사용자로서, 실시간 통신 및 협업 모듈에서 일관된 UI 패턴을 통해 직관적으로 작업하고 싶다.

#### Acceptance Criteria

1. THE Realtime_Module SHALL 모든 알림 관련 데이터 변경 성공/실패 시 Toast(Sonner) 알림을 표시한다.
2. THE Collab_Module SHALL 모든 코멘트 등록/수정/삭제 성공/실패 시 Toast(Sonner) 알림을 표시한다.
3. THE Realtime_Module SHALL 알림 센터 드롭다운 로딩 중 Skeleton 컴포넌트로 로딩 상태를 표시한다.
4. THE Collab_Module SHALL 코멘트 목록 로딩 중 Skeleton 컴포넌트로 로딩 상태를 표시한다.
5. THE Collab_Module SHALL 코멘트가 없을 때 "아직 코멘트가 없습니다. 첫 코멘트를 작성해보세요." 빈 상태 안내 메시지를 표시한다.
6. THE Realtime_Module SHALL 한국어를 기본 UI 언어로 사용한다.
7. THE Collab_Module SHALL 한국어를 기본 UI 언어로 사용한다.
8. IF 서버 에러가 발생하면, THEN THE Realtime_Module SHALL 에러 메시지와 재시도 버튼을 표시한다.
9. IF 서버 에러가 발생하면, THEN THE Collab_Module SHALL 에러 메시지와 재시도 버튼을 표시한다.
10. THE Collab_Module SHALL 코멘트 등록 및 파일 업로드 중 버튼에 로딩 스피너를 표시하고 중복 제출을 방지한다.

### Requirement 26: 데이터 권한 및 보안 — 실시간 통신 및 협업

**User Story:** 시스템 관리자로서, 알림 및 코멘트 데이터에 대한 역할별 접근 권한을 설정하여, 데이터 보안을 유지하고 싶다.

#### Acceptance Criteria

1. THE System SHALL notifications 테이블의 읽기 및 읽음 처리 권한을 해당 알림의 user_id 사용자에게만 부여한다.
2. THE System SHALL notification_settings 테이블의 CRUD 권한을 해당 사용자 본인에게만 부여한다.
3. THE System SHALL handoff_rules 테이블의 CRUD 권한을 admin 역할에만 부여하고, 나머지 역할은 읽기만 가능하도록 제한한다.
4. THE System SHALL entity_comments 테이블의 읽기 권한을 모든 인증된 사용자에게 부여한다.
5. THE System SHALL entity_comments 테이블의 수정/삭제 권한을 작성자 본인에게만 부여한다. admin 역할은 모든 코멘트에 대한 삭제 권한을 가진다.
6. THE System SHALL comment_subscriptions 테이블의 CRUD 권한을 해당 사용자 본인에게만 부여한다.
7. THE System SHALL 카카오톡 API 키, Slack Webhook URL 등 외부 서비스 인증 정보를 환경 변수로 관리하고, 클라이언트 코드에 노출하지 않는다.
8. THE System SHALL 알림 발송 및 코멘트 작성/수정/삭제 작업에 대한 감사 로그를 audit_logs 테이블에 기록한다.
9. IF 권한이 없는 사용자가 핸드오프 규칙 관리 또는 알림 채널 관리 화면에 직접 URL로 접근을 시도하면, THEN THE System SHALL 403 Forbidden 응답을 반환하고 "접근 권한이 없습니다" 메시지를 표시한다.
