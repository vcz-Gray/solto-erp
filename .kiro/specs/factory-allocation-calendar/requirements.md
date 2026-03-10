# Requirements Document — SPEC-13 공장 오더 배분 + 캘린더 연동

## Introduction

솔토 ERP 시스템의 공장 오더 배분(Module I) 및 캘린더/일정 관리(Module W) 모듈을 구축한다. 공장 오더 배분 모듈은 미배분 오더(factory_id=NULL인 OrderLine)를 자동 배분 규칙 엔진과 수동 배분(드래그&드롭/드롭다운)을 통해 적절한 공장에 할당하고, 배분 확정 시 공장별 오더리스트(유성 12열 엑셀, C1 xlsm, 베트남 위클리 형태)를 자동 생성하여 이메일/카카오톡으로 발송한다. 자동 배분 규칙은 시그니처→유성/C1(한국), 프린트→베트남, 대량→베트남, 긴급→가용공장, 3자가공→CNS, 전사지→청주 등의 조건을 기반으로 공장을 제안하며, 담당자 확인 후 확정하는 워크플로우를 따른다. 공장별 현재 부하(월간 용량 대비 할당량)를 시각적으로 표시하여 배분 의사결정을 지원한다.

캘린더/일정 관리 모듈은 PO 납기, 공장 납기, PI 발송 예정, 출고 예정, 물품대 만기, 시즌 마감 등 핵심 업무 이벤트를 캘린더에 자동 등록하고, Google Calendar API v3와 양방향 동기화(ERP→Calendar 자동, Calendar→ERP 읽기)를 제공한다. 팀별 캘린더(MK 오더, Coach 오더, 출고 등), 월간/주간/일간 뷰, 이벤트 유형별 색상 코딩, 팀별/브랜드별 필터, 이벤트 클릭 시 관련 데이터 페이지 이동, 수동 일정 드래그&드롭을 지원한다. D-7, D-3, D-1 자동 알림을 인앱/이메일/카카오톡/Slack 채널로 발송한다.

인터뷰에서 확인된 바와 같이, 공장명이 팀/문서마다 다르게 기재되는 문제(예: 스텔라 본사 아래 인도네시아/중국/필리핀 공장)가 있어, 공장명 통일(factories 마스터 데이터 정규화)이 선행 작업으로 필수적이다.

### 선행 의존

- SPEC-02 (PO 관리): purchase_orders, order_lines 테이블, PO 납기 데이터
- SPEC-04 (출고/선적 관리): shipments 테이블, 출고 예정 데이터
- SPEC-05 (B&S 장부): 물품대 만기 데이터
- SPEC-11 (실시간 알림): notifications 테이블, 알림 인프라 (인앱/이메일/카카오톡/Slack)
- 기존 DB: order_lines, factories, suppliers, seasons 테이블
- factories 마스터 데이터 정규화 (공장명 통일) 완료

### 설계 원칙

- 규칙 기반 자동화 + 사람 확인: 자동 배분 규칙 엔진이 제안하고, 담당자가 확인 후 확정하는 Human-in-the-Loop 방식
- 공장 부하 가시성: 공장별 월간 용량 대비 할당량을 실시간으로 표시하여 과부하 방지
- 공장별 맞춤 오더리스트: 각 공장의 기존 양식(유성 12열, C1 xlsm, 베트남 위클리)을 그대로 유지하여 공장 측 적응 비용 최소화
- 캘린더 단일 소스: ERP 데이터가 캘린더 이벤트의 유일한 소스. Google Calendar는 동기화 대상
- 이벤트 유형별 알림 차등: 이벤트 유형과 긴급도에 따라 D-7, D-3, D-1 등 차등 알림 적용

## Glossary

- **System**: 솔토 ERP 웹 애플리케이션 (Next.js 14+ App Router 기반)
- **Allocation_Module**: 미배분 오더 목록, 자동 배분 규칙 엔진, 수동 배분, 공장별 부하 표시, 오더리스트 생성/발송, 배분 이력 관리를 담당하는 모듈 (I-01~I-08)
- **Calendar_Module**: 캘린더 이벤트 자동 등록, Google Calendar 동기화, 팀별 캘린더, 캘린더 화면, 이벤트 네비게이션, 알림 연동을 담당하는 모듈 (W-01~W-06)
- **OrderLine**: 위클리 마스터의 개별 오더 행 (order_lines 테이블). factory_id 필드로 배분 상태를 관리
- **Factory**: 생산 공장 레코드 (factories 테이블). 유성, C1, 베트남, CNS, 청주 등
- **Factory_Allocation**: 공장 배분 이력 레코드. factory_allocations 테이블에 저장
- **Allocation_Rule**: 자동 배분 규칙 레코드. allocation_rules 테이블에 저장. 조건(JSONB)과 대상 공장 매핑
- **Allocation_Type**: 배분 유형. AUTO(자동 배분 규칙 기반), MANUAL(수동 배분), REASSIGN(재배분)
- **Factory_Capacity**: 공장 월간 용량 레코드. factory_capacities 테이블에 저장. 용량(capacity), 할당량(allocated), 잔여(available)
- **Factory_OrderList**: 공장별 오더리스트 파일. 유성(12열 엑셀), C1(xlsm), 베트남(위클리 형태)
- **Calendar_Event**: 캘린더 이벤트 레코드. calendar_events 테이블에 저장
- **Event_Type**: 캘린더 이벤트 유형. PO_DEADLINE(PO 납기), FACTORY_DEADLINE(공장 납기), PI_SCHEDULED(PI 발송 예정), SHIPMENT_SCHEDULED(출고 예정), PAYMENT_DUE(물품대 만기), SEASON_CLOSE(시즌 마감), MANUAL(수동 일정)
- **Calendar_Sync_Log**: Google Calendar 동기화 로그 레코드. calendar_sync_logs 테이블에 저장
- **Google_Calendar_API**: Google Calendar API v3. 양방향 동기화에 사용
- **Alert_Schedule**: 이벤트 유형별 알림 일정. D-7(7일 전), D-3(3일 전), D-1(1일 전) 등
- **Order_User**: 오더팀 담당자 역할 (role = 'mk_order' 또는 'coach_order')
- **Dev_User**: 개발팀 담당자 역할 (role = 'mk_dev' 또는 'coach_dev')
- **Shipping_User**: 출고팀 담당자 역할 (role = 'shipping')
- **Admin_User**: 시스템 관리자 역할 (role = 'admin')
- **Executive_User**: CEO/경영진 역할 (role = 'executive')
- **Factory_VN_User**: 베트남 공장 담당자 역할 (role = 'factory_vn')
- **Confirmation_Dialog**: 중요 데이터 변경 전 사용자 의사를 확인하는 모달 다이얼로그
- **SheetJS**: xlsx 라이브러리. 공장별 오더리스트 Excel 파일 생성에 사용
- **Recharts**: 차트 라이브러리. 공장별 부하 시각화에 사용

## Requirements

### Requirement 1: DB 스키마 — factory_allocations 테이블 (I-08)

**User Story:** 개발자로서, 공장 배분 이력을 저장하는 factory_allocations 테이블을 생성하여, 배분일·배분자·변경 이력 추적의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL factory_allocations 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), order_line_id(UUID FK→order_lines NOT NULL), factory_id(UUID FK→factories NOT NULL), previous_factory_id(UUID FK→factories), allocation_type(VARCHAR 10 NOT NULL, CHECK AUTO/MANUAL/REASSIGN), rule_id(UUID FK→allocation_rules), reason(TEXT), allocated_by(UUID FK→auth.users NOT NULL), allocated_at(TIMESTAMPTZ DEFAULT now()), confirmed_by(UUID FK→auth.users), confirmed_at(TIMESTAMPTZ), is_confirmed(BOOLEAN DEFAULT false), created_at(TIMESTAMPTZ DEFAULT now()).
2. THE System SHALL factory_allocations 테이블에 order_line_id + allocated_at 복합 인덱스를 생성한다.
3. THE System SHALL factory_allocations 테이블에 factory_id + allocated_at 복합 인덱스를 생성한다.
4. THE System SHALL factory_allocations 테이블에 allocation_type, is_confirmed 인덱스를 생성한다.
5. THE System SHALL factory_allocations 테이블에 RLS 정책을 적용하여, mk_order, coach_order, mk_dev, coach_dev, admin 역할은 CRUD 접근하고, shipping, executive 역할은 읽기만 가능하도록 제한한다.
6. THE System SHALL factory_allocations 테이블에 audit_logs 트리거를 연결하여 INSERT/UPDATE/DELETE 시 변경 이력을 기록한다.

### Requirement 2: DB 스키마 — allocation_rules 테이블 (I-02)

**User Story:** 개발자로서, 자동 배분 규칙을 저장하는 allocation_rules 테이블을 생성하여, 규칙 기반 자동 배분 엔진의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL allocation_rules 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), rule_name(VARCHAR 200 NOT NULL), conditions(JSONB NOT NULL), target_factory_id(UUID FK→factories NOT NULL), priority(INTEGER NOT NULL DEFAULT 0), is_active(BOOLEAN DEFAULT true), description(TEXT), created_at(TIMESTAMPTZ DEFAULT now()), updated_at(TIMESTAMPTZ DEFAULT now()), created_by(UUID FK→auth.users), updated_by(UUID FK→auth.users).
2. THE System SHALL allocation_rules의 conditions JSONB 컬럼에 다음 조건 유형을 저장한다: product_type(시그니처/프린트/전사지 등), quantity_threshold(대량 기준 수량), urgency(긴급 여부), process_type(3자가공 등), brand(MK/COACH/KS), season, supplier_id.
3. THE System SHALL allocation_rules 테이블에 priority + is_active 복합 인덱스를 생성한다.
4. THE System SHALL allocation_rules 테이블에 target_factory_id 인덱스를 생성한다.
5. THE System SHALL allocation_rules 테이블에 RLS 정책을 적용하여, mk_dev, coach_dev, admin 역할은 CRUD 접근하고, mk_order, coach_order 역할은 읽기만 가능하도록 제한한다.
6. THE System SHALL allocation_rules 테이블에 audit_logs 트리거를 연결하여 INSERT/UPDATE/DELETE 시 변경 이력을 기록한다.

### Requirement 3: DB 스키마 — factory_capacities 테이블 (I-05)

**User Story:** 개발자로서, 공장별 월간 용량 데이터를 저장하는 factory_capacities 테이블을 생성하여, 공장 부하 표시 및 배분 의사결정 지원의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL factory_capacities 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), factory_id(UUID FK→factories NOT NULL), year_month(VARCHAR 7 NOT NULL, 형식 'YYYY-MM'), capacity(DECIMAL 12,2 NOT NULL), allocated(DECIMAL 12,2 DEFAULT 0), available(DECIMAL 12,2 GENERATED ALWAYS AS (capacity - allocated) STORED), unit(VARCHAR 10 DEFAULT 'PCS'), notes(TEXT), created_at(TIMESTAMPTZ DEFAULT now()), updated_at(TIMESTAMPTZ DEFAULT now()), updated_by(UUID FK→auth.users).
2. THE System SHALL factory_capacities 테이블에 factory_id + year_month 복합 유니크 제약 조건을 설정하여 동일 공장의 같은 월 용량이 중복 저장되지 않도록 한다.
3. THE System SHALL factory_capacities 테이블에 factory_id, year_month 인덱스를 생성한다.
4. THE System SHALL factory_capacities 테이블에 RLS 정책을 적용하여, mk_dev, coach_dev, admin 역할은 CRUD 접근하고, mk_order, coach_order, shipping, executive 역할은 읽기만 가능하도록 제한한다.

### Requirement 4: DB 스키마 — calendar_events 테이블 (W-01)

**User Story:** 개발자로서, 캘린더 이벤트 데이터를 저장하는 calendar_events 테이블을 생성하여, 캘린더 화면 및 Google Calendar 동기화의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL calendar_events 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), event_type(VARCHAR 30 NOT NULL, CHECK PO_DEADLINE/FACTORY_DEADLINE/PI_SCHEDULED/SHIPMENT_SCHEDULED/PAYMENT_DUE/SEASON_CLOSE/MANUAL), title(VARCHAR 500 NOT NULL), description(TEXT), start_date(DATE NOT NULL), end_date(DATE), start_time(TIME), end_time(TIME), all_day(BOOLEAN DEFAULT true), entity_type(VARCHAR 30), entity_id(UUID), color(VARCHAR 7), team(VARCHAR 20), brand(VARCHAR 10, CHECK MK/COACH/KS), google_event_id(VARCHAR 200), google_calendar_id(VARCHAR 200), sync_status(VARCHAR 10 DEFAULT 'PENDING', CHECK PENDING/SYNCED/FAILED), is_manual(BOOLEAN DEFAULT false), created_by(UUID FK→auth.users), created_at(TIMESTAMPTZ DEFAULT now()), updated_at(TIMESTAMPTZ DEFAULT now()), deleted_at(TIMESTAMPTZ).
2. THE System SHALL calendar_events 테이블에 event_type + start_date 복합 인덱스를 생성한다.
3. THE System SHALL calendar_events 테이블에 entity_type + entity_id 복합 인덱스를 생성한다.
4. THE System SHALL calendar_events 테이블에 team, brand, google_event_id 인덱스를 생성한다.
5. THE System SHALL calendar_events 테이블에 start_date + end_date 복합 인덱스를 생성하여 날짜 범위 조회를 최적화한다.
6. THE System SHALL calendar_events 테이블에 RLS 정책을 적용하여, 모든 인증된 사용자는 읽기 접근하고, 수동 이벤트(is_manual=true)는 작성자와 admin만 수정/삭제 접근하도록 제한한다.

### Requirement 5: DB 스키마 — calendar_sync_logs 테이블 (W-02)

**User Story:** 개발자로서, Google Calendar 동기화 로그를 저장하는 calendar_sync_logs 테이블을 생성하여, 동기화 상태 추적 및 오류 진단의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL calendar_sync_logs 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), calendar_event_id(UUID FK→calendar_events), direction(VARCHAR 10 NOT NULL, CHECK ERP_TO_GOOGLE/GOOGLE_TO_ERP), action(VARCHAR 10 NOT NULL, CHECK CREATE/UPDATE/DELETE), status(VARCHAR 10 NOT NULL, CHECK SUCCESS/FAILED), error_message(TEXT), google_event_id(VARCHAR 200), synced_at(TIMESTAMPTZ DEFAULT now()), retry_count(INTEGER DEFAULT 0).
2. THE System SHALL calendar_sync_logs 테이블에 calendar_event_id + synced_at 복합 인덱스를 생성한다.
3. THE System SHALL calendar_sync_logs 테이블에 status + synced_at 복합 인덱스를 생성한다.

### Requirement 6: 미배분 오더 목록 (I-01)

**User Story:** 오더팀 담당자로서, 공장이 배정되지 않은 오더 목록을 조회하여, 배분이 필요한 오더를 파악하고 싶다.

#### Acceptance Criteria

1. THE Allocation_Module SHALL 미배분 오더 목록 화면을 제공하고, order_lines 테이블에서 factory_id=NULL인 레코드를 조회하여 표시한다.
2. THE Allocation_Module SHALL 미배분 오더 목록에 다음 컬럼을 포함한다: PO번호, 업체명, 브랜드, 시즌, 아이템명, 칼라, 수량, 단위, 납기일, 긴급 여부, 제품 유형(시그니처/프린트/일반), 자동 배분 제안 공장.
3. THE Allocation_Module SHALL 미배분 오더 목록에 필터를 제공한다: 브랜드(MK/COACH/KS), 시즌, 업체, 납기일 범위, 제품 유형, 긴급 여부.
4. THE Allocation_Module SHALL 미배분 오더 목록에 텍스트 검색(PO번호, 아이템명, 업체명) 기능을 제공한다.
5. THE Allocation_Module SHALL 미배분 오더 목록에 컬럼별 오름차순/내림차순 정렬 기능을 제공한다.
6. THE Allocation_Module SHALL 미배분 오더 목록에 페이지네이션(페이지당 20/50/100건 선택)을 제공한다.
7. THE Allocation_Module SHALL 미배분 오더 건수를 화면 상단에 요약 카드로 표시한다 (전체 미배분 N건, 긴급 N건, 납기 임박 N건).
8. THE Allocation_Module SHALL 납기일이 D-7 이내인 미배분 오더를 빨간색으로 강조 표시한다.

### Requirement 7: 자동 배분 규칙 엔진 (I-02)

**User Story:** 개발팀 담당자로서, 제품 유형·수량·긴급도 등 조건에 따라 공장을 자동 제안하는 규칙 엔진을 구성하여, 배분 의사결정을 자동화하고 싶다.

#### Acceptance Criteria

1. THE Allocation_Module SHALL allocation_rules 테이블의 활성 규칙(is_active=true)을 priority 내림차순으로 조회하여, 각 미배분 OrderLine에 대해 첫 번째 매칭 규칙의 target_factory_id를 제안 공장으로 결정한다.
2. THE Allocation_Module SHALL 다음 기본 배분 규칙을 제공한다: 시그니처 제품→유성 또는 C1(한국 공장), 프린트 제품→베트남 공장, 대량 오더(수량 기준 초과)→베트남 공장, 긴급 오더→가용 용량이 가장 큰 공장, 3자가공→CNS, 전사지→청주.
3. THE Allocation_Module SHALL 규칙 매칭 시 conditions JSONB의 각 조건을 AND 논리로 평가한다.
4. WHEN 여러 규칙이 동시에 매칭되면, THE Allocation_Module SHALL priority가 가장 높은 규칙을 적용한다.
5. IF 매칭되는 규칙이 없으면, THEN THE Allocation_Module SHALL 해당 OrderLine의 자동 배분 제안을 "규칙 미매칭"으로 표시하고, 수동 배분을 유도한다.
6. THE Allocation_Module SHALL 긴급 오더 규칙 적용 시 factory_capacities 테이블을 조회하여 해당 월의 available이 가장 큰 공장을 자동 선택한다.
7. THE Allocation_Module SHALL 자동 배분 규칙 관리 화면을 Dev_User와 Admin_User에게 제공하고, 규칙 목록을 priority 내림차순으로 표시한다.
8. THE Allocation_Module SHALL 규칙 생성/수정 폼을 제공하고, 규칙명, 조건(제품 유형, 수량 기준, 긴급 여부, 가공 유형, 브랜드, 시즌, 업체), 대상 공장, 우선순위, 설명, 활성화 여부를 입력할 수 있도록 한다.
9. WHEN Dev_User 또는 Admin_User가 규칙을 생성/수정/삭제하면, THE Allocation_Module SHALL allocation_rules 테이블에 반영하고 Toast 알림으로 결과를 표시한다.
10. THE Allocation_Module SHALL 규칙 삭제 시 Confirmation_Dialog를 표시하고, 확인 시 삭제를 수행한다.

### Requirement 8: 자동 배분 제안 표시 및 확정 (I-03)

**User Story:** 오더팀 담당자로서, 자동 배분 규칙 엔진이 제안한 공장 배분을 확인하고 일괄 또는 개별 확정하여, 배분 작업을 효율화하고 싶다.

#### Acceptance Criteria

1. THE Allocation_Module SHALL 미배분 오더 목록의 각 행에 자동 배분 제안 공장명을 표시하고, 제안 근거(매칭된 규칙명)를 툴팁으로 제공한다.
2. THE Allocation_Module SHALL 자동 배분 제안이 있는 오더에 "제안됨" 배지를 표시하고, 제안 공장명을 파란색으로 강조한다.
3. THE Allocation_Module SHALL 개별 오더의 "확정" 버튼을 제공하고, 클릭 시 해당 OrderLine의 factory_id를 제안 공장으로 업데이트한다.
4. THE Allocation_Module SHALL 체크박스로 다건 선택 후 "일괄 확정" 버튼을 제공하고, 클릭 시 Confirmation_Dialog를 표시한 후 선택된 모든 OrderLine의 factory_id를 각각의 제안 공장으로 업데이트한다.
5. WHEN 배분이 확정되면, THE Allocation_Module SHALL factory_allocations 테이블에 이력 레코드를 생성한다 (allocation_type=AUTO, rule_id=매칭 규칙 ID, is_confirmed=true, confirmed_by=현재 사용자, confirmed_at=현재 시각).
6. WHEN 배분이 확정되면, THE Allocation_Module SHALL 해당 공장의 factory_capacities.allocated를 배분된 수량만큼 증가시킨다.
7. THE Allocation_Module SHALL 배분 확정 성공 시 Toast 알림으로 "{N}건의 오더가 {공장명}에 배분되었습니다" 메시지를 표시한다.

### Requirement 9: 수동 배분 (I-04)

**User Story:** 오더팀 담당자로서, 자동 배분 제안을 무시하고 수동으로 공장을 선택하거나, 드래그&드롭으로 오더를 공장에 배분하여, 유연한 배분 작업을 수행하고 싶다.

#### Acceptance Criteria

1. THE Allocation_Module SHALL 미배분 오더 목록의 각 행에 공장 선택 드롭다운을 제공하고, factories 테이블의 활성 공장 목록을 표시한다.
2. WHEN Order_User가 드롭다운에서 공장을 선택하고 "배분" 버튼을 클릭하면, THE Allocation_Module SHALL 해당 OrderLine의 factory_id를 선택된 공장으로 업데이트한다.
3. THE Allocation_Module SHALL 드래그&드롭 배분 화면을 제공하고, 좌측에 미배분 오더 목록, 우측에 공장별 드롭 영역을 표시한다.
4. WHEN Order_User가 오더 카드를 공장 드롭 영역으로 드래그&드롭하면, THE Allocation_Module SHALL 해당 OrderLine의 factory_id를 드롭된 공장으로 업데이트한다.
5. THE Allocation_Module SHALL 다건 선택 후 드래그&드롭을 지원하여, 여러 오더를 한 번에 동일 공장에 배분할 수 있도록 한다.
6. WHEN 수동 배분이 확정되면, THE Allocation_Module SHALL factory_allocations 테이블에 이력 레코드를 생성한다 (allocation_type=MANUAL, is_confirmed=true).
7. WHEN 수동 배분이 확정되면, THE Allocation_Module SHALL 해당 공장의 factory_capacities.allocated를 배분된 수량만큼 증가시킨다.
8. THE Allocation_Module SHALL 이미 배분된 오더의 재배분(공장 변경)을 지원하고, 재배분 시 Confirmation_Dialog를 표시한다.
9. WHEN 재배분이 확정되면, THE Allocation_Module SHALL factory_allocations 테이블에 새 이력 레코드를 생성하고 (allocation_type=REASSIGN, previous_factory_id=이전 공장), 이전 공장의 allocated를 감소시키고 새 공장의 allocated를 증가시킨다.

### Requirement 10: 공장별 현재 부하 표시 (I-05)

**User Story:** 오더팀 담당자로서, 공장별 월간 용량 대비 현재 할당량을 시각적으로 확인하여, 과부하 없이 균형 잡힌 배분 의사결정을 하고 싶다.

#### Acceptance Criteria

1. THE Allocation_Module SHALL 배분 화면 상단 또는 사이드 패널에 공장별 부하 현황을 표시한다.
2. THE Allocation_Module SHALL 각 공장의 월간 용량(capacity), 현재 할당량(allocated), 잔여 용량(available), 부하율(allocated/capacity × 100%)을 표시한다.
3. THE Allocation_Module SHALL 공장별 부하율을 프로그레스 바(Recharts 또는 CSS)로 시각화한다: 0~70%=초록, 70~90%=노란, 90% 이상=빨간.
4. THE Allocation_Module SHALL 부하 현황의 기준 월을 선택할 수 있는 월 선택기를 제공한다.
5. WHEN 배분이 확정되면, THE Allocation_Module SHALL 공장별 부하 현황을 즉시 업데이트하여 반영한다.
6. IF 배분 시 대상 공장의 부하율이 90%를 초과하면, THEN THE Allocation_Module SHALL "해당 공장의 부하율이 90%를 초과합니다. 계속하시겠습니까?" 경고 Confirmation_Dialog를 표시한다.
7. THE Allocation_Module SHALL 공장 용량 관리 화면을 Dev_User와 Admin_User에게 제공하고, 공장별 월간 용량을 입력/수정할 수 있도록 한다.
8. WHEN Dev_User 또는 Admin_User가 공장 용량을 입력/수정하면, THE Allocation_Module SHALL factory_capacities 테이블에 반영하고 Toast 알림으로 결과를 표시한다.

### Requirement 11: 배분 확정 → 공장별 오더리스트 자동 생성 (I-06)

**User Story:** 오더팀 담당자로서, 배분 확정 시 공장별 양식에 맞는 오더리스트 파일이 자동 생성되어, 수동 파일 작성 없이 공장에 오더를 전달하고 싶다.

#### Acceptance Criteria

1. WHEN 배분이 확정되면, THE Allocation_Module SHALL 해당 공장의 오더리스트 생성 대기 큐에 배분된 OrderLine을 추가한다.
2. THE Allocation_Module SHALL "오더리스트 생성" 버튼을 제공하고, 클릭 시 선택된 공장의 대기 중인 OrderLine을 기반으로 오더리스트 파일을 생성한다.
3. THE Allocation_Module SHALL 유성 공장 오더리스트를 12열 Excel(.xlsx) 형식으로 생성한다. SheetJS를 사용하여 다음 컬럼을 포함한다: PO번호, 아이템명, 칼라, 수량, 단위, 단가, 금액, 납기, 업체명, 시즌, 비고, 상태.
4. THE Allocation_Module SHALL C1 공장 오더리스트를 xlsm(매크로 포함 Excel) 형식으로 생성한다. C1 공장의 기존 xlsm 템플릿에 데이터를 채워 넣는 방식으로 생성한다.
5. THE Allocation_Module SHALL 베트남 공장 오더리스트를 위클리 형태 Excel(.xlsx)로 생성한다. 주간 단위로 그룹핑하여 납기별 정렬된 오더 목록을 포함한다.
6. THE Allocation_Module SHALL 생성된 오더리스트 파일을 Supabase Storage에 저장하고, file_attachments 테이블에 메타데이터를 기록한다.
7. THE Allocation_Module SHALL 오더리스트 생성 완료 시 Toast 알림으로 "{공장명} 오더리스트가 생성되었습니다" 메시지를 표시하고, 다운로드 링크를 제공한다.
8. FOR ALL 생성된 오더리스트 Excel 파일에 대해, 파일을 파싱하여 OrderLine 데이터를 추출한 후 원본 배분 데이터와 비교하면 동일한 값을 포함한다 (라운드트립 속성).

### Requirement 12: 공장별 오더리스트 자동 발송 (I-07)

**User Story:** 오더팀 담당자로서, 생성된 오더리스트를 공장에 이메일 또는 카카오톡으로 자동 발송하여, 수동 발송 작업을 제거하고 싶다.

#### Acceptance Criteria

1. THE Allocation_Module SHALL 오더리스트 생성 후 "발송" 버튼을 제공하고, 클릭 시 해당 공장의 설정된 발송 채널로 오더리스트를 발송한다.
2. THE Allocation_Module SHALL 유성 공장과 C1 공장에 이메일로 오더리스트를 발송한다. 이메일에 오더리스트 파일을 첨부하고, 본문에 오더 요약(총 건수, 총 수량, 납기 범위)을 포함한다.
3. THE Allocation_Module SHALL 한국 공장(유성, C1, CNS, 청주)에 카카오톡 비즈니스 API를 통해 오더리스트 발송 알림을 전송한다. 알림에 오더 요약과 오더리스트 다운로드 링크를 포함한다.
4. THE Allocation_Module SHALL 베트남 공장에 이메일로 위클리 오더리스트를 발송한다.
5. THE Allocation_Module SHALL 공장별 발송 채널(이메일/카카오톡) 및 수신자 이메일 주소를 factories 테이블 또는 별도 설정에서 관리한다.
6. IF 이메일 발송이 실패하면, THEN THE Allocation_Module SHALL 실패 로그를 기록하고, 3회까지 재시도한 후 여전히 실패하면 담당자에게 인앱 알림으로 발송 실패를 통보한다.
7. IF 카카오톡 발송이 실패하면, THEN THE Allocation_Module SHALL 실패 로그를 기록하고, 3회까지 재시도한 후 여전히 실패하면 이메일로 대체 발송한다.
8. THE Allocation_Module SHALL 오더리스트 발송 이력을 기록하고, 발송일, 발송 채널, 수신자, 발송 상태를 조회할 수 있는 이력 화면을 제공한다.

### Requirement 13: 배분 이력 관리 (I-08)

**User Story:** 오더팀 담당자로서, 오더별 배분 이력(배분일, 배분자, 변경 이력)을 조회하여, 배분 과정을 추적하고 감사하고 싶다.

#### Acceptance Criteria

1. THE Allocation_Module SHALL 배분 이력 화면을 제공하고, factory_allocations 테이블의 레코드를 allocated_at 내림차순으로 표시한다.
2. THE Allocation_Module SHALL 배분 이력에 다음 컬럼을 포함한다: 배분일시, 오더(PO번호/아이템명), 배분 공장, 이전 공장(재배분 시), 배분 유형(자동/수동/재배분), 배분자, 확정자, 사유.
3. THE Allocation_Module SHALL 배분 이력에 필터를 제공한다: 기간(시작일~종료일), 공장, 배분 유형, 배분자, 브랜드.
4. THE Allocation_Module SHALL 배분 이력에 텍스트 검색(PO번호, 아이템명) 기능을 제공한다.
5. THE Allocation_Module SHALL 배분 이력에 페이지네이션(페이지당 20/50/100건 선택)을 제공한다.
6. THE Allocation_Module SHALL 오더 상세 화면에서 해당 오더의 배분 이력을 시간순으로 표시하는 섹션을 제공한다.
7. THE Allocation_Module SHALL 배분 이력을 Excel로 내보내는 기능을 제공한다.

### Requirement 14: 캘린더 이벤트 자동 등록 (W-01)

**User Story:** 사용자로서, PO 납기, 공장 납기, PI 발송 예정, 출고 예정, 물품대 만기, 시즌 마감 등 핵심 업무 이벤트가 캘린더에 자동 등록되어, 별도 입력 없이 일정을 관리하고 싶다.

#### Acceptance Criteria

1. WHEN 새 PO가 확정(purchase_orders.status=CONFIRMED)되면, THE Calendar_Module SHALL PO 납기 이벤트를 calendar_events 테이블에 자동 생성한다 (event_type=PO_DEADLINE, title="PO 납기: {po_number} / {supplier_name}", start_date=delivery_date, entity_type=PURCHASE_ORDER, entity_id=purchase_orders.id).
2. WHEN 오더가 공장에 배분 확정되면, THE Calendar_Module SHALL 공장 납기 이벤트를 calendar_events 테이블에 자동 생성한다 (event_type=FACTORY_DEADLINE, title="공장 납기: {factory_name} / {po_number}", start_date=factory_delivery_date, entity_type=ORDER_LINE, entity_id=order_lines.id).
3. WHEN PI 발송이 예정되면, THE Calendar_Module SHALL PI 발송 예정 이벤트를 calendar_events 테이블에 자동 생성한다 (event_type=PI_SCHEDULED, title="PI 발송: {invoice_number}", start_date=pi_scheduled_date).
4. WHEN 출고가 예정되면, THE Calendar_Module SHALL 출고 예정 이벤트를 calendar_events 테이블에 자동 생성한다 (event_type=SHIPMENT_SCHEDULED, title="출고 예정: {invoice_number} / {supplier_name}", start_date=shipment_date, entity_type=SHIPMENT, entity_id=shipments.id).
5. WHEN 물품대 만기일이 설정되면, THE Calendar_Module SHALL 물품대 만기 이벤트를 calendar_events 테이블에 자동 생성한다 (event_type=PAYMENT_DUE, title="물품대 만기: {supplier_name} / {금액}", start_date=due_date).
6. WHEN 시즌 마감일이 설정되면, THE Calendar_Module SHALL 시즌 마감 이벤트를 calendar_events 테이블에 자동 생성한다 (event_type=SEASON_CLOSE, title="시즌 마감: {season_name}", start_date=close_date).
7. THE Calendar_Module SHALL 이벤트 자동 등록 시 해당 이벤트의 team과 brand를 원본 데이터에서 자동 설정한다.
8. WHEN 원본 데이터(납기일, 출고일 등)가 변경되면, THE Calendar_Module SHALL 연결된 캘린더 이벤트의 start_date를 자동 업데이트한다.
9. WHEN 원본 데이터가 삭제되면, THE Calendar_Module SHALL 연결된 캘린더 이벤트를 soft delete(deleted_at 설정)한다.

### Requirement 15: Google Calendar API 양방향 동기화 (W-02)

**User Story:** 사용자로서, ERP 캘린더 이벤트가 Google Calendar에 자동 동기화되고, Google Calendar에서 추가한 일정을 ERP에서 조회하여, 단일 캘린더로 모든 일정을 관리하고 싶다.

#### Acceptance Criteria

1. THE Calendar_Module SHALL Google Calendar API v3를 연동하여, ERP→Google Calendar 방향의 자동 동기화를 수행한다.
2. WHEN calendar_events 테이블에 새 이벤트가 INSERT되면, THE Calendar_Module SHALL Google Calendar API를 호출하여 해당 이벤트를 Google Calendar에 생성하고, 반환된 google_event_id를 calendar_events에 저장한다.
3. WHEN calendar_events 테이블의 이벤트가 UPDATE되면, THE Calendar_Module SHALL Google Calendar API를 호출하여 해당 이벤트를 업데이트한다.
4. WHEN calendar_events 테이블의 이벤트가 soft delete되면, THE Calendar_Module SHALL Google Calendar API를 호출하여 해당 이벤트를 삭제한다.
5. THE Calendar_Module SHALL Google Calendar→ERP 방향의 읽기 동기화를 수행한다. 주기적으로(15분 간격) Google Calendar API를 폴링하여 Google Calendar에서 추가/수정된 이벤트를 calendar_events 테이블에 반영한다.
6. THE Calendar_Module SHALL 동기화 결과를 calendar_sync_logs 테이블에 기록한다 (direction, action, status, error_message, retry_count).
7. IF Google Calendar API 호출이 실패하면, THEN THE Calendar_Module SHALL sync_status를 FAILED로 설정하고, 3회까지 재시도한 후 여전히 실패하면 calendar_sync_logs에 오류를 기록한다.
8. THE Calendar_Module SHALL Google Calendar 연동 설정 화면을 Admin_User에게 제공하고, Google OAuth 인증, 동기화 대상 캘린더 ID, 동기화 간격을 설정할 수 있도록 한다.
9. THE Calendar_Module SHALL 동기화 상태 대시보드를 Admin_User에게 제공하고, 최근 동기화 시각, 성공/실패 건수, 실패 로그를 표시한다.

### Requirement 16: 팀별 캘린더 (W-03)

**User Story:** 팀 리더로서, 팀별로 분리된 캘린더(MK 오더, Coach 오더, 출고 등)를 조회하여, 팀 업무 일정을 효율적으로 관리하고 싶다.

#### Acceptance Criteria

1. THE Calendar_Module SHALL 팀별 캘린더를 제공하고, calendar_events의 team 필드를 기반으로 이벤트를 분류한다.
2. THE Calendar_Module SHALL 다음 팀별 캘린더를 기본 제공한다: MK 오더(team='mk_order'), Coach 오더(team='coach_order'), 출고(team='shipping'), 개발(team='development'), 경리(team='accounting'), 전체(team 필터 없음).
3. THE Calendar_Module SHALL 캘린더 화면에 팀 선택 탭 또는 드롭다운을 제공하여, 팀별 캘린더를 전환할 수 있도록 한다.
4. THE Calendar_Module SHALL 여러 팀의 캘린더를 동시에 오버레이하여 표시하는 기능을 제공하고, 팀별로 다른 색상을 적용한다.
5. THE Calendar_Module SHALL 사용자의 역할에 따라 기본 팀 캘린더를 자동 선택한다 (mk_order→MK 오더, coach_order→Coach 오더, shipping→출고).

### Requirement 17: 캘린더 화면 (W-04)

**User Story:** 사용자로서, 월간/주간/일간 뷰로 캘린더를 조회하고, 이벤트 유형별 색상 코딩과 필터로 일정을 효율적으로 파악하고 싶다.

#### Acceptance Criteria

1. THE Calendar_Module SHALL 캘린더 화면을 제공하고, 월간(Month), 주간(Week), 일간(Day) 뷰를 전환할 수 있는 탭을 제공한다.
2. THE Calendar_Module SHALL 월간 뷰에서 각 날짜 셀에 해당일의 이벤트를 최대 3건까지 표시하고, 초과 시 "+N건 더보기" 링크를 제공한다.
3. THE Calendar_Module SHALL 주간 뷰에서 시간대별 이벤트를 표시하고, 종일 이벤트(all_day=true)는 상단에 별도 표시한다.
4. THE Calendar_Module SHALL 일간 뷰에서 해당일의 모든 이벤트를 시간순으로 상세 표시한다.
5. THE Calendar_Module SHALL 이벤트 유형별 색상 코딩을 적용한다: PO_DEADLINE=파란색, FACTORY_DEADLINE=주황색, PI_SCHEDULED=보라색, SHIPMENT_SCHEDULED=초록색, PAYMENT_DUE=빨간색, SEASON_CLOSE=회색, MANUAL=하늘색.
6. THE Calendar_Module SHALL 캘린더 화면에 필터를 제공한다: 이벤트 유형(다중 선택), 팀, 브랜드(MK/COACH/KS).
7. THE Calendar_Module SHALL 캘린더 화면에 "오늘" 버튼을 제공하여, 현재 날짜로 즉시 이동할 수 있도록 한다.
8. THE Calendar_Module SHALL 캘린더 화면에 이전/다음 기간 이동 버튼(< >)을 제공한다.
9. THE Calendar_Module SHALL 캘린더 화면에 현재 표시 중인 기간(예: "2025년 1월", "2025년 1월 13일~19일")을 표시한다.

### Requirement 18: 이벤트 클릭 네비게이션 및 수동 일정 관리 (W-05)

**User Story:** 사용자로서, 캘린더 이벤트를 클릭하여 관련 데이터 페이지로 이동하고, 수동 일정을 드래그&드롭으로 관리하여, 캘린더를 업무 허브로 활용하고 싶다.

#### Acceptance Criteria

1. WHEN 사용자가 캘린더 이벤트를 클릭하면, THE Calendar_Module SHALL 이벤트 상세 팝오버를 표시하고, 이벤트 제목, 유형, 날짜, 설명, 연결 엔티티 정보를 포함한다.
2. THE Calendar_Module SHALL 이벤트 상세 팝오버에 "상세 보기" 링크를 제공하고, 클릭 시 entity_type과 entity_id를 기반으로 해당 데이터 페이지(PO 상세, 출고 상세, 오더 상세 등)로 이동한다.
3. THE Calendar_Module SHALL 수동 일정 생성 기능을 제공한다. 캘린더의 빈 날짜를 클릭하면 일정 생성 폼을 표시하고, 제목, 설명, 시작일, 종료일, 시작 시간, 종료 시간, 종일 여부, 팀, 브랜드를 입력할 수 있도록 한다.
4. WHEN 사용자가 수동 일정을 생성하면, THE Calendar_Module SHALL calendar_events 테이블에 레코드를 생성한다 (event_type=MANUAL, is_manual=true).
5. THE Calendar_Module SHALL 수동 일정(is_manual=true)에 대해 드래그&드롭으로 날짜를 변경할 수 있는 기능을 제공한다.
6. WHEN 사용자가 수동 일정을 드래그&드롭으로 이동하면, THE Calendar_Module SHALL 해당 이벤트의 start_date와 end_date를 업데이트한다.
7. THE Calendar_Module SHALL 수동 일정의 수정 및 삭제 기능을 제공한다. 삭제 시 Confirmation_Dialog를 표시한다.
8. THE Calendar_Module SHALL 자동 생성된 이벤트(is_manual=false)는 드래그&드롭 이동 및 삭제를 차단하고, "자동 생성 이벤트는 원본 데이터에서 수정하세요" 메시지를 표시한다.

### Requirement 19: 캘린더 알림 연동 (W-06)

**User Story:** 사용자로서, 캘린더 이벤트에 대해 D-7, D-3, D-1 자동 알림을 수신하여, 중요한 납기와 일정을 놓치지 않고 싶다.

#### Acceptance Criteria

1. THE Calendar_Module SHALL 이벤트 유형별 알림 일정을 다음과 같이 설정한다: PO_DEADLINE(D-7, D-3, D-1), FACTORY_DEADLINE(D-7, D-3, D-1), PI_SCHEDULED(당일), SHIPMENT_SCHEDULED(D-3, D-1), PAYMENT_DUE(D-7, D-1), SEASON_CLOSE(D-14, D-7).
2. THE Calendar_Module SHALL 매일 오전 9시에 스케줄러를 실행하여, 알림 일정에 해당하는 캘린더 이벤트를 조회하고 알림을 생성한다.
3. WHEN 알림 일정에 해당하는 이벤트가 조회되면, THE Calendar_Module SHALL 해당 이벤트의 team에 속한 사용자에게 알림을 생성한다. 알림 제목은 "[D-{남은일수}] {event_title}" 형식으로 설정한다.
4. THE Calendar_Module SHALL 알림을 SPEC-11(실시간 알림)의 notifications 테이블에 생성하고, 사용자별 알림 채널 설정(인앱/이메일/카카오톡/Slack)에 따라 발송한다.
5. THE Calendar_Module SHALL 동일 이벤트에 대해 동일 알림 일정(예: D-7)의 알림을 중복 생성하지 않도록 한다.
6. THE Calendar_Module SHALL 수동 일정(MANUAL)에 대해서도 D-1 알림을 기본 제공한다.
7. THE Calendar_Module SHALL Admin_User에게 이벤트 유형별 알림 일정을 커스터마이즈할 수 있는 설정 화면을 제공한다.

### Requirement 20: 사이드바 메뉴 통합

**User Story:** 사용자로서, 사이드바에서 공장 배분 및 캘린더 메뉴에 접근하여, 관련 기능을 쉽게 사용하고 싶다.

#### Acceptance Criteria

1. THE System SHALL 사이드바에 "공장 배분" 메뉴 그룹을 추가하고, 다음 하위 메뉴를 포함한다: 미배분 오더, 배분 화면(드래그&드롭), 배분 이력, 공장 부하 현황, 오더리스트 관리.
2. THE System SHALL "공장 배분" 메뉴 그룹을 mk_order, coach_order, mk_dev, coach_dev, admin 역할에 표시한다.
3. THE System SHALL "미배분 오더" 메뉴 옆에 미배분 오더 건수 배지를 표시한다.
4. THE System SHALL 사이드바에 "배분 규칙 관리" 메뉴를 mk_dev, coach_dev, admin 역할에만 표시한다.
5. THE System SHALL 사이드바에 "공장 용량 관리" 메뉴를 mk_dev, coach_dev, admin 역할에만 표시한다.
6. THE System SHALL 사이드바에 "캘린더" 메뉴를 추가하고, 모든 인증된 사용자에게 표시한다.
7. THE System SHALL Admin_User에게 "캘린더 설정" 하위 메뉴를 추가로 표시하고, Google Calendar 연동 설정 및 알림 일정 설정 화면으로 이동한다.
8. THE System SHALL Factory_VN_User에게 "내 공장 오더" 메뉴를 표시하고, 해당 공장에 배분된 오더 목록만 조회할 수 있도록 한다.

### Requirement 21: 공통 UI/UX 패턴 — 공장 배분 및 캘린더 모듈

**User Story:** 사용자로서, 공장 배분 및 캘린더 모듈에서 일관된 UI 패턴을 통해 직관적으로 작업하고 싶다.

#### Acceptance Criteria

1. THE Allocation_Module SHALL 모든 데이터 변경 성공/실패 시 Toast(Sonner) 알림을 표시한다.
2. THE Calendar_Module SHALL 모든 이벤트 생성/수정/삭제 성공/실패 시 Toast(Sonner) 알림을 표시한다.
3. THE Allocation_Module SHALL 모든 배분 확정, 재배분, 오더리스트 발송 전에 Confirmation_Dialog를 표시한다.
4. THE Allocation_Module SHALL 데이터 로딩 중 Skeleton 컴포넌트로 로딩 상태를 표시한다.
5. THE Calendar_Module SHALL 캘린더 데이터 로딩 중 Skeleton 컴포넌트로 로딩 상태를 표시한다.
6. THE Allocation_Module SHALL 미배분 오더가 없을 때 "모든 오더가 배분되었습니다" 빈 상태 안내 메시지를 표시한다.
7. THE Calendar_Module SHALL 선택된 기간에 이벤트가 없을 때 "해당 기간에 등록된 일정이 없습니다" 빈 상태 안내 메시지를 표시한다.
8. THE Allocation_Module SHALL 한국어를 기본 UI 언어로 사용한다.
9. THE Calendar_Module SHALL 한국어를 기본 UI 언어로 사용한다.
10. THE Allocation_Module SHALL 폼 제출 및 배분 처리 중 버튼에 로딩 스피너를 표시하고 중복 제출을 방지한다.
11. IF 서버 에러가 발생하면, THEN THE Allocation_Module SHALL 에러 메시지와 재시도 버튼을 표시한다.
12. IF 서버 에러가 발생하면, THEN THE Calendar_Module SHALL 에러 메시지와 재시도 버튼을 표시한다.
13. THE Allocation_Module SHALL 수량 표시에 천 단위 구분자를 포함하고, 통화 표시에 USD($) 및 KRW(₩) 포맷을 적용한다.

### Requirement 22: 데이터 권한 및 보안 — 공장 배분 및 캘린더

**User Story:** 시스템 관리자로서, 공장 배분 및 캘린더 데이터에 대한 역할별 접근 권한을 설정하여, 데이터 보안을 유지하고 싶다.

#### Acceptance Criteria

1. THE System SHALL mk_order, coach_order 역할에게 factory_allocations 테이블의 CRUD 권한을 부여하고, 배분 실행 및 확정 권한을 포함한다.
2. THE System SHALL mk_dev, coach_dev 역할에게 allocation_rules 테이블의 CRUD 권한과 factory_capacities 테이블의 CRUD 권한을 부여한다.
3. THE System SHALL shipping, executive 역할에게 factory_allocations 테이블의 읽기 전용 권한을 부여한다.
4. THE System SHALL factory_vn 역할에게 자기 공장(factory_id가 본인 소속 공장)에 배분된 order_lines의 읽기 전용 권한만 부여한다.
5. THE System SHALL admin 역할에게 factory_allocations, allocation_rules, factory_capacities, calendar_events, calendar_sync_logs 테이블의 전체 CRUD 권한을 부여한다.
6. THE System SHALL calendar_events 테이블의 읽기 권한을 모든 인증된 사용자에게 부여한다.
7. THE System SHALL calendar_events 테이블의 수동 이벤트(is_manual=true) 수정/삭제 권한을 작성자 본인과 admin 역할에만 부여한다.
8. THE System SHALL Google Calendar API 인증 정보(OAuth 토큰, 클라이언트 시크릿)를 환경 변수로 관리하고, 클라이언트 코드에 노출하지 않는다.
9. THE System SHALL 배분 실행, 규칙 변경, 오더리스트 생성/발송, 캘린더 이벤트 생성/수정/삭제 작업에 대한 감사 로그를 audit_logs 테이블에 기록한다.
10. IF 권한이 없는 사용자가 배분 규칙 관리, 공장 용량 관리, 캘린더 설정 화면에 직접 URL로 접근을 시도하면, THEN THE System SHALL 403 Forbidden 응답을 반환하고 "접근 권한이 없습니다" 메시지를 표시한다.
