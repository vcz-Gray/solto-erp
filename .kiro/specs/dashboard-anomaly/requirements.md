# Requirements Document — SPEC-10 통합 대시보드 + 이상 데이터 감지

## Introduction

솔토 ERP 시스템의 통합 대시보드(Module S) 및 이상 데이터 감지(Module T) 모듈을 구축한다. 대시보드는 CEO/경영진, 오더팀, 출고팀, 개발팀, 경리팀 등 역할별 맞춤 위젯을 제공하여 "돈 남는지 안 남는지만 알면 됨"이라는 CEO 요구를 충족한다. 수주 현황, 출고 현황, 미출고 잔량, B&S 요약, 물품대 현황, 납기 현황, 업체별 수주 등 핵심 KPI를 시각화하고, 기간/브랜드 필터, 5분 자동 새로고침, 위젯 커스터마이징, 드릴다운을 지원한다. 개인 Todo/태스크 위젯과 AI 자동 인사이트 브리핑도 포함한다.

이상 데이터 감지 모듈은 수량/단가/납기/중복 PO/Description 미매칭/재고 부족 등 6가지 규칙 기반 자동 감지를 수행하고, anomaly_logs에 기록하며 담당자에게 인앱+이메일 알림을 발송한다. 이상 데이터 화면에서 미처리/처리완료 관리, 감지 추이 통계를 제공한다. AI 단가 추천 기능으로 과거 거래 데이터 기반 적정 Buying/Selling 단가를 제안하고 역마진을 사전 경고한다.

추가로 시스템 사용 통계(AF-10) 기능을 포함하여 일별 활성 사용자, 페이지별 접속 수, 기능별 사용 빈도를 추적한다.

### 선행 의존

- SPEC-05 (B&S 장부): buying_selling 테이블, B&S 데이터, exchange_rates 테이블
- SPEC-02 (PO 관리): purchase_orders, order_lines 데이터
- SPEC-04 (출고/선적): shipments, shipment_lines 데이터
- SPEC-09 (물품대): accounts_payable 데이터
- 기존 DB 스키마: products, suppliers, colors, seasons, factories, order_lines 테이블

### 설계 원칙

- CEO 보고 자동화: "돈 남는지 안 남는지만 알면 됨" — 최소한의 관리 오버헤드로 핵심 KPI 제공
- 실시간 가시성: 모든 팀이 동일한 데이터를 실시간으로 조회 (5분 자동 새로고침)
- 이상 데이터 감지: 자동화된 오류 반복 방지, 데이터 입력 시점에 즉시 감지
- 역할별 맞춤: 각 팀에 필요한 위젯만 기본 제공, 사용자별 커스터마이징 가능

## Glossary

- **System**: 솔토 ERP 웹 애플리케이션 (Next.js 14+ App Router 기반)
- **Dashboard_Module**: 역할별 대시보드 화면, 위젯 렌더링, 필터, 자동 새로고침, 커스터마이징, 드릴다운을 관리하는 모듈 (S-01~S-18)
- **Anomaly_Module**: 이상 데이터 감지 규칙 엔진, anomaly_logs 기록, 알림 발송, 이상 데이터 관리 화면을 담당하는 모듈 (T-01~T-10)
- **Widget**: 대시보드에 배치되는 개별 데이터 시각화 컴포넌트 (차트, 카드, 테이블 등)
- **Widget_Layout**: 사용자별 위젯 배치 정보. dashboard_layouts 테이블에 저장
- **Chart_Component**: Recharts 기반 공통 차트 컴포넌트 (바/라인/도넛/게이지/스택 차트)
- **Drill_Down**: 위젯 클릭 시 상세 데이터 화면으로 이동하는 기능
- **Anomaly_Log**: 이상 감지 결과 레코드. anomaly_logs 테이블에 저장
- **Anomaly_Rule**: 이상 감지 규칙. 수량/단가/납기/중복PO/Description미매칭/재고부족 6가지 유형
- **Anomaly_Severity**: 이상 감지 심각도. INFO(정보), WARNING(경고), CRITICAL(위험)
- **Anomaly_Status**: 이상 데이터 처리 상태. PENDING(미처리), CONFIRMED(정상확인), FIXED(수정완료), IGNORED(무시)
- **Todo_Item**: 개인 할일 항목. todos 테이블에 저장. 수동 생성 또는 시스템 자동 생성
- **Todo_Rule**: 시스템 자동 태스크 생성 규칙. 특정 조건 충족 시 자동으로 Todo_Item 생성
- **AI_Insight**: AI가 생성한 일일 인사이트 브리핑. 어제 대비 변동 사항 요약
- **AI_Price_Recommendation**: AI가 과거 거래 데이터 기반으로 제안하는 적정 Buying/Selling 단가
- **Usage_Stat**: 시스템 사용 통계 레코드. usage_stats 테이블에 저장
- **Executive_User**: CEO/경영진 역할 (role = 'executive')
- **Order_User**: 오더팀 담당자 역할 (role = 'mk_order' 또는 'coach_order')
- **Shipping_User**: 출고팀 담당자 역할 (role = 'shipping')
- **Dev_User**: 개발팀 담당자 역할 (role = 'development')
- **Accounting_User**: 경리팀 담당자 역할 (role = 'accounting')
- **Admin_User**: 시스템 관리자 역할 (role = 'admin')
- **Confirmation_Dialog**: 중요 데이터 변경 전 사용자 의사를 확인하는 모달 다이얼로그

## Requirements

### Requirement 1: DB 스키마 — dashboard_layouts 테이블 (S-14)

**User Story:** 개발자로서, 사용자별 대시보드 위젯 배치 정보를 저장하는 dashboard_layouts 테이블을 생성하여, 위젯 커스터마이징의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL dashboard_layouts 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), user_id(UUID FK→auth.users NOT NULL), layout_name(VARCHAR 100 DEFAULT 'default'), widgets(JSONB NOT NULL), is_default(BOOLEAN DEFAULT false), created_at(TIMESTAMPTZ DEFAULT now()), updated_at(TIMESTAMPTZ DEFAULT now()).
2. THE System SHALL dashboard_layouts 테이블에 user_id + layout_name 복합 유니크 제약 조건을 설정하여 동일 사용자의 같은 이름 레이아웃이 중복되지 않도록 한다.
3. THE System SHALL dashboard_layouts 테이블에 user_id 인덱스를 생성한다.
4. THE System SHALL dashboard_layouts 테이블에 RLS 정책을 적용하여, 각 사용자는 자신의 레이아웃만 CRUD 접근하도록 제한한다.
5. THE System SHALL widgets JSONB 컬럼에 다음 구조를 저장한다: 위젯 ID, 위젯 유형, 위치(x, y), 크기(width, height), 표시 여부(visible).

### Requirement 2: DB 스키마 — anomaly_logs 테이블 (T-07)

**User Story:** 개발자로서, 이상 감지 결과를 저장하는 anomaly_logs 테이블을 생성하여, 이상 데이터 관리 및 추이 분석의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL anomaly_logs 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), rule_type(VARCHAR 30 NOT NULL, CHECK QUANTITY/PRICE/DELIVERY/DUPLICATE_PO/DESCRIPTION_MISMATCH/STOCK_SHORTAGE), severity(VARCHAR 10 NOT NULL, CHECK INFO/WARNING/CRITICAL), source_table(VARCHAR 50 NOT NULL), source_id(UUID NOT NULL), field_name(VARCHAR 100), expected_value(TEXT), actual_value(TEXT), deviation_percent(DECIMAL 10,2), message(TEXT NOT NULL), status(VARCHAR 15 DEFAULT 'PENDING', CHECK PENDING/CONFIRMED/FIXED/IGNORED), resolved_by(UUID FK→auth.users), resolved_at(TIMESTAMPTZ), resolution_note(TEXT), assigned_to(UUID FK→auth.users), created_at(TIMESTAMPTZ DEFAULT now()), created_by(UUID FK→auth.users).
2. THE System SHALL anomaly_logs 테이블에 rule_type, severity, status, source_table, source_id, assigned_to, created_at 컬럼에 인덱스를 생성한다.
3. THE System SHALL anomaly_logs 테이블에 RLS 정책을 적용하여, 모든 인증된 사용자는 읽기 접근하고, 담당자(assigned_to) 및 admin 역할은 상태 변경 권한을 가지도록 한다.
4. THE System SHALL anomaly_logs 테이블에 audit_logs 트리거를 연결하여 INSERT/UPDATE 시 변경 이력을 기록한다.

### Requirement 3: DB 스키마 — todos 테이블 (S-15, S-16)

**User Story:** 개발자로서, 개인 할일 및 시스템 자동 생성 태스크를 저장하는 todos 테이블을 생성하여, Todo 위젯의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL todos 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), user_id(UUID FK→auth.users NOT NULL), title(VARCHAR 300 NOT NULL), description(TEXT), due_date(TIMESTAMPTZ), priority(VARCHAR 10 DEFAULT 'MEDIUM', CHECK LOW/MEDIUM/HIGH/URGENT), status(VARCHAR 15 DEFAULT 'PENDING', CHECK PENDING/SNOOZED/COMPLETED/DELETED), source(VARCHAR 15 DEFAULT 'MANUAL', CHECK MANUAL/SYSTEM), source_rule(VARCHAR 50), source_id(UUID), deep_link(VARCHAR 500), snoozed_until(TIMESTAMPTZ), completed_at(TIMESTAMPTZ), created_at(TIMESTAMPTZ DEFAULT now()), updated_at(TIMESTAMPTZ DEFAULT now()).
2. THE System SHALL todos 테이블에 user_id + status 복합 인덱스를 생성한다.
3. THE System SHALL todos 테이블에 due_date, source 컬럼에 인덱스를 생성한다.
4. THE System SHALL todos 테이블에 RLS 정책을 적용하여, 각 사용자는 자신의 Todo만 CRUD 접근하도록 제한한다.

### Requirement 4: DB 스키마 — ai_insights 테이블 (S-17, S-18)

**User Story:** 개발자로서, AI 자동 인사이트 브리핑 데이터를 저장하는 ai_insights 테이블을 생성하여, 일일 브리핑 생성 및 발송의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL ai_insights 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), insight_date(DATE NOT NULL), target_role(VARCHAR 20 NOT NULL), title(VARCHAR 300 NOT NULL), summary(TEXT NOT NULL), details(JSONB), sent_via(VARCHAR 20, CHECK EMAIL/IN_APP/BOTH), sent_at(TIMESTAMPTZ), created_at(TIMESTAMPTZ DEFAULT now()).
2. THE System SHALL ai_insights 테이블에 insight_date + target_role 복합 인덱스를 생성한다.
3. THE System SHALL ai_insights 테이블에 RLS 정책을 적용하여, 각 사용자는 자신의 역할에 해당하는 인사이트만 읽기 접근하도록 제한한다.

### Requirement 5: DB 스키마 — usage_stats 테이블 (AF-10)

**User Story:** 개발자로서, 시스템 사용 통계를 저장하는 usage_stats 테이블을 생성하여, 사용 현황 분석의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL usage_stats 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), user_id(UUID FK→auth.users NOT NULL), event_type(VARCHAR 30 NOT NULL, CHECK PAGE_VIEW/FEATURE_USE/LOGIN), page_path(VARCHAR 300), feature_name(VARCHAR 100), metadata(JSONB), created_at(TIMESTAMPTZ DEFAULT now()).
2. THE System SHALL usage_stats 테이블에 user_id, event_type, page_path, created_at 컬럼에 인덱스를 생성한다.
3. THE System SHALL usage_stats 테이블에 created_at 기준 월별 파티셔닝을 적용하여 대량 데이터 조회 성능을 확보한다.
4. THE System SHALL usage_stats 테이블에 RLS 정책을 적용하여, admin 역할만 읽기 접근하도록 제한한다.

### Requirement 6: Recharts 기반 공통 차트 컴포넌트 (S-13)

**User Story:** 개발자로서, 대시보드 전체에서 재사용 가능한 공통 차트 컴포넌트를 구축하여, 일관된 시각화와 개발 효율성을 확보하고 싶다.

#### Acceptance Criteria

1. THE Dashboard_Module SHALL Recharts 기반 바 차트(Bar Chart) 공통 컴포넌트를 제공하고, 데이터 배열, X축/Y축 키, 색상, 범례, 툴팁을 props로 받는다.
2. THE Dashboard_Module SHALL Recharts 기반 라인 차트(Line Chart) 공통 컴포넌트를 제공하고, 다중 시리즈, 데이터 포인트 마커, 범례, 툴팁을 지원한다.
3. THE Dashboard_Module SHALL Recharts 기반 도넛 차트(Donut/Pie Chart) 공통 컴포넌트를 제공하고, 데이터 배열, 라벨, 색상, 중앙 텍스트를 props로 받는다.
4. THE Dashboard_Module SHALL Recharts 기반 게이지 차트(Gauge Chart) 공통 컴포넌트를 제공하고, 현재 값, 최대 값, 임계값 색상 구간을 props로 받는다.
5. THE Dashboard_Module SHALL Recharts 기반 스택 바 차트(Stacked Bar Chart) 공통 컴포넌트를 제공하고, 다중 시리즈 스택, 범례, 툴팁을 지원한다.
6. THE Dashboard_Module SHALL Recharts 기반 수평 바 차트(Horizontal Bar Chart) 공통 컴포넌트를 제공하고, 데이터 정렬, 라벨, 값 표시를 지원한다.
7. THE Dashboard_Module SHALL 모든 차트 컴포넌트에 반응형 레이아웃(ResponsiveContainer)을 적용하여 위젯 크기에 맞게 자동 조절한다.
8. THE Dashboard_Module SHALL 모든 차트 컴포넌트에 데이터 로딩 중 Skeleton 상태를 표시한다.
9. THE Dashboard_Module SHALL 모든 차트 컴포넌트에 데이터가 없을 때 "데이터 없음" 빈 상태를 표시한다.
10. THE Dashboard_Module SHALL 차트 컴포넌트에 통화 포맷(천 단위 구분자, USD/KRW 기호)을 적용하는 포맷터를 제공한다.

### Requirement 7: CEO/경영진 대시보드 (S-01~S-07)

**User Story:** CEO/경영진으로서, 수주/출고/미출고/B&S/물품대/납기/업체별 현황을 한 화면에서 파악하여, 사업 전체를 조망하고 의사결정을 내리고 싶다.

#### Acceptance Criteria

1. THE Dashboard_Module SHALL CEO/경영진 대시보드 화면을 제공하고, Executive_User 역할로 로그인 시 기본 화면으로 표시한다.
2. THE Dashboard_Module SHALL 수주 현황 위젯을 제공하고, 시즌별 수주 금액을 바 차트로 표시한다 (S-01).
3. THE Dashboard_Module SHALL 출고 현황 위젯을 제공하고, 월별 출고 금액 추이를 라인 차트로 표시한다 (S-02).
4. THE Dashboard_Module SHALL 미출고 잔량 위젯을 제공하고, 브랜드별 미출고 수량 비율을 도넛 차트로 표시한다 (S-03).
5. THE Dashboard_Module SHALL B&S 요약 위젯을 제공하고, 월별 매출/매입/마진을 스택 바 차트로 표시한다 (S-04).
6. THE Dashboard_Module SHALL 물품대 현황 위젯을 제공하고, 미수금 총액과 미지급금 총액을 숫자 카드로 표시한다 (S-05).
7. THE Dashboard_Module SHALL 납기 현황 위젯을 제공하고, 납기 준수율을 게이지 차트로, 지연 건수를 숫자로 표시한다 (S-06).
8. THE Dashboard_Module SHALL 업체별 수주 위젯을 제공하고, 상위 10개 업체의 수주 금액을 수평 바 차트로 표시한다 (S-07).
9. WHEN 사용자가 위젯의 차트 요소를 클릭하면, THE Dashboard_Module SHALL 해당 데이터의 상세 화면(드릴다운)으로 이동한다.
10. THE Dashboard_Module SHALL CEO/경영진 대시보드에 기간 필터(시작일~종료일)와 브랜드 필터(MK/COACH/KS/전체)를 제공한다.

### Requirement 8: 오더팀 대시보드 (S-08)

**User Story:** 오더팀 담당자로서, 오늘의 PO 현황과 미처리 건을 한눈에 파악하여, 업무 우선순위를 결정하고 싶다.

#### Acceptance Criteria

1. THE Dashboard_Module SHALL 오더팀 대시보드 화면을 제공하고, Order_User 역할로 로그인 시 기본 화면으로 표시한다.
2. THE Dashboard_Module SHALL 오늘 PO 건수 위젯을 제공하고, 당일 생성된 PO 건수를 숫자 카드로 표시한다.
3. THE Dashboard_Module SHALL 미처리 PO 위젯을 제공하고, 상태가 미처리인 PO 건수를 숫자 카드로 표시하며 클릭 시 미처리 PO 목록으로 이동한다.
4. THE Dashboard_Module SHALL PI 미발송 위젯을 제공하고, PI가 아직 발송되지 않은 PO 건수를 숫자 카드로 표시하며 클릭 시 해당 목록으로 이동한다.
5. THE Dashboard_Module SHALL 납기 임박 위젯을 제공하고, 납기일이 7일 이내(D-7)인 오더 건수를 숫자 카드로 표시하며 클릭 시 해당 목록으로 이동한다.
6. WHEN 미처리 PO 또는 PI 미발송 건수가 0보다 크면, THE Dashboard_Module SHALL 해당 위젯을 주의 색상(노란색 또는 빨간색)으로 강조 표시한다.

### Requirement 9: 출고팀 대시보드 (S-09)

**User Story:** 출고팀 담당자로서, 오늘의 출고 현황과 이번 주 예정 건을 한눈에 파악하여, 출고 업무를 효율적으로 관리하고 싶다.

#### Acceptance Criteria

1. THE Dashboard_Module SHALL 출고팀 대시보드 화면을 제공하고, Shipping_User 역할로 로그인 시 기본 화면으로 표시한다.
2. THE Dashboard_Module SHALL 오늘 출고 위젯을 제공하고, 당일 출고 확정 건수를 숫자 카드로 표시한다.
3. THE Dashboard_Module SHALL 이번 주 예정 위젯을 제공하고, 금주 출고 예정 건수를 숫자 카드로 표시하며 클릭 시 예정 목록으로 이동한다.
4. THE Dashboard_Module SHALL B&S 미처리 위젯을 제공하고, 출고 확정 후 B&S가 아직 생성/제출되지 않은 건수를 숫자 카드로 표시하며 클릭 시 해당 목록으로 이동한다.
5. THE Dashboard_Module SHALL 전사지 재고 부족 위젯을 제공하고, 재고가 임계값 이하인 전사지 품목 수를 숫자 카드로 표시하며 클릭 시 해당 목록으로 이동한다.
6. WHEN B&S 미처리 또는 전사지 재고 부족 건수가 0보다 크면, THE Dashboard_Module SHALL 해당 위젯을 주의 색상으로 강조 표시한다.

### Requirement 10: 개발팀 대시보드 (S-10)

**User Story:** 개발팀 담당자로서, 칼라코멘트 미처리 건과 개발 상태별 현황을 한눈에 파악하여, 개발 업무를 효율적으로 관리하고 싶다.

#### Acceptance Criteria

1. THE Dashboard_Module SHALL 개발팀 대시보드 화면을 제공하고, Dev_User 역할로 로그인 시 기본 화면으로 표시한다.
2. THE Dashboard_Module SHALL 칼라코멘트 미처리 위젯을 제공하고, 칼라코멘트가 미처리인 건수를 숫자 카드로 표시하며 클릭 시 해당 목록으로 이동한다.
3. THE Dashboard_Module SHALL 개발상태별 현황 위젯을 제공하고, 개발 상태(대기/진행중/완료/보류)별 건수를 바 차트 또는 도넛 차트로 표시한다.
4. THE Dashboard_Module SHALL 테스트 대기 위젯을 제공하고, 테스트 대기 상태인 건수를 숫자 카드로 표시하며 클릭 시 해당 목록으로 이동한다.
5. WHEN 칼라코멘트 미처리 건수가 0보다 크면, THE Dashboard_Module SHALL 해당 위젯을 주의 색상으로 강조 표시한다.

### Requirement 11: 경리팀 대시보드 (S-11)

**User Story:** 경리팀 담당자로서, 미수금/미지급금 현황과 이번 달 정산 상태를 한눈에 파악하여, 재무 업무를 효율적으로 관리하고 싶다.

#### Acceptance Criteria

1. THE Dashboard_Module SHALL 경리팀 대시보드 화면을 제공하고, Accounting_User 역할로 로그인 시 기본 화면으로 표시한다.
2. THE Dashboard_Module SHALL 미수금 현황 위젯을 제공하고, 미수금 총액과 연체 건수를 숫자 카드로 표시하며 클릭 시 미수금 목록으로 이동한다.
3. THE Dashboard_Module SHALL 미지급금 현황 위젯을 제공하고, 미지급금 총액과 만기 임박(D-7) 건수를 숫자 카드로 표시하며 클릭 시 미지급금 목록으로 이동한다.
4. THE Dashboard_Module SHALL 이번 달 정산 위젯을 제공하고, 당월 입금 총액, 출금 총액, 순 정산액을 숫자 카드로 표시한다.
5. WHEN 연체 건수 또는 만기 임박 건수가 0보다 크면, THE Dashboard_Module SHALL 해당 위젯을 주의 색상으로 강조 표시한다.

### Requirement 12: 대시보드 공통 기능 — 필터, 자동 새로고침, 드릴다운 (S-12)

**User Story:** 사용자로서, 대시보드에서 기간/브랜드 필터를 적용하고, 데이터가 자동으로 갱신되며, 위젯에서 상세 화면으로 이동하여, 최신 데이터를 효율적으로 탐색하고 싶다.

#### Acceptance Criteria

1. THE Dashboard_Module SHALL 모든 대시보드 화면 상단에 기간 필터(시작일~종료일)를 제공하고, 기본값은 당월 1일~오늘로 설정한다.
2. THE Dashboard_Module SHALL 모든 대시보드 화면 상단에 브랜드 필터(MK/COACH/KS/전체)를 제공한다.
3. WHEN 사용자가 필터 값을 변경하면, THE Dashboard_Module SHALL 모든 위젯의 데이터를 변경된 필터 조건으로 즉시 재조회한다.
4. THE Dashboard_Module SHALL 5분(300초) 간격으로 모든 위젯의 데이터를 자동 새로고침한다.
5. THE Dashboard_Module SHALL 자동 새로고침 시 화면 깜빡임 없이 데이터만 갱신한다 (SWR/React Query의 background revalidation 활용).
6. THE Dashboard_Module SHALL 수동 새로고침 버튼을 제공하여, 사용자가 즉시 데이터를 갱신할 수 있도록 한다.
7. THE Dashboard_Module SHALL 마지막 데이터 갱신 시각을 화면에 표시한다.
8. WHEN 사용자가 위젯의 차트 요소 또는 숫자 카드를 클릭하면, THE Dashboard_Module SHALL 해당 데이터의 상세 목록 화면으로 이동한다 (드릴다운).
9. THE Dashboard_Module SHALL 드릴다운 시 현재 적용된 필터 조건을 상세 화면에 전달한다.

### Requirement 13: 사용자별 위젯 커스터마이징 (S-14)

**User Story:** 사용자로서, 대시보드의 위젯을 추가/제거/순서 변경하여, 자신에게 필요한 정보만 배치하고 싶다.

#### Acceptance Criteria

1. THE Dashboard_Module SHALL 대시보드 화면에 "편집 모드" 토글 버튼을 제공한다.
2. WHEN 사용자가 편집 모드를 활성화하면, THE Dashboard_Module SHALL 각 위젯에 드래그 핸들, 제거 버튼, 크기 조절 핸들을 표시한다.
3. THE Dashboard_Module SHALL 편집 모드에서 위젯을 드래그 앤 드롭으로 순서 변경할 수 있도록 한다.
4. THE Dashboard_Module SHALL 편집 모드에서 "위젯 추가" 패널을 제공하고, 사용 가능한 위젯 목록에서 선택하여 대시보드에 추가할 수 있도록 한다.
5. THE Dashboard_Module SHALL 편집 모드에서 위젯 제거 시 Confirmation_Dialog를 표시하고, 확인 시 해당 위젯을 대시보드에서 제거한다.
6. WHEN 사용자가 편집 모드를 비활성화하거나 "저장" 버튼을 클릭하면, THE Dashboard_Module SHALL 현재 위젯 배치를 dashboard_layouts 테이블에 저장한다.
7. WHEN 사용자가 대시보드에 접속하면, THE Dashboard_Module SHALL dashboard_layouts 테이블에서 해당 사용자의 저장된 레이아웃을 로드하여 적용한다.
8. IF 사용자의 저장된 레이아웃이 없으면, THEN THE Dashboard_Module SHALL 해당 역할의 기본 위젯 레이아웃을 적용한다.
9. THE Dashboard_Module SHALL "기본값으로 초기화" 버튼을 제공하여, 사용자가 역할별 기본 레이아웃으로 되돌릴 수 있도록 한다.

### Requirement 14: 개인 Todo/태스크 위젯 (S-15, S-16)

**User Story:** 사용자로서, 대시보드에서 개인 할일 목록을 관리하고, 시스템이 자동 생성한 태스크를 확인하여, 업무 누락 없이 처리하고 싶다.

#### Acceptance Criteria

1. THE Dashboard_Module SHALL 대시보드에 개인 Todo 위젯을 제공하고, 현재 사용자의 PENDING 및 SNOOZED 상태 Todo_Item을 due_date 오름차순으로 표시한다.
2. THE Dashboard_Module SHALL Todo 위젯에 새 할일 추가 기능을 제공하고, 제목, 설명, 마감일, 우선순위(LOW/MEDIUM/HIGH/URGENT) 입력 폼을 표시한다.
3. WHEN 사용자가 Todo_Item을 클릭하면, THE Dashboard_Module SHALL deep_link가 설정된 경우 해당 화면으로 이동하고, 설정되지 않은 경우 Todo 상세 정보를 표시한다.
4. THE Dashboard_Module SHALL 각 Todo_Item에 "완료", "스누즈", "삭제" 액션 버튼을 제공한다.
5. WHEN 사용자가 "완료" 버튼을 클릭하면, THE Dashboard_Module SHALL Todo_Item의 status를 COMPLETED로 변경하고 completed_at을 기록한다.
6. WHEN 사용자가 "스누즈" 버튼을 클릭하면, THE Dashboard_Module SHALL 스누즈 기간 선택(1시간/4시간/내일/다음 주)을 표시하고, 선택 시 status를 SNOOZED로 변경하고 snoozed_until을 설정한다.
7. WHEN 사용자가 "삭제" 버튼을 클릭하면, THE Dashboard_Module SHALL Confirmation_Dialog를 표시하고, 확인 시 Todo_Item의 status를 DELETED로 변경한다.
8. THE Dashboard_Module SHALL due_date가 오늘이거나 초과한 Todo_Item을 빨간색으로 강조 표시한다.
9. THE Dashboard_Module SHALL source=SYSTEM인 Todo_Item에 "자동 생성" 배지를 표시하여 수동 생성 건과 구분한다.
10. THE Dashboard_Module SHALL 시스템 자동 태스크 규칙을 관리하는 화면을 Admin_User에게 제공하고, 규칙 활성화/비활성화, 조건 설정, 대상 역할 지정 기능을 포함한다.
11. WHEN 시스템 자동 태스크 규칙의 조건이 충족되면, THE Dashboard_Module SHALL 해당 역할의 사용자에게 Todo_Item을 자동 생성하고 deep_link를 설정한다.
12. THE Dashboard_Module SHALL 기본 시스템 자동 태스크 규칙을 제공한다: 미처리 PO 3일 초과 시 오더팀 태스크, PI 미발송 5일 초과 시 오더팀 태스크, B&S 미제출 7일 초과 시 출고팀 태스크, 연체 발생 시 경리팀 태스크, 이상 데이터 미처리 3일 초과 시 담당자 태스크.

### Requirement 15: AI 자동 인사이트 브리핑 (S-17, S-18)

**User Story:** CEO/경영진 및 팀장으로서, 매일 아침 어제 대비 변동 사항을 AI 요약으로 수신하여, 빠르게 현황을 파악하고 싶다.

#### Acceptance Criteria

1. THE Dashboard_Module SHALL 매일 오전 8시에 AI 자동 인사이트 브리핑을 생성하는 배치 작업을 실행한다.
2. THE Dashboard_Module SHALL 인사이트 브리핑에 다음 항목을 포함한다: 전일 대비 수주 변동, 출고 변동, B&S 변동(매출/매입/마진), 미수금/미지급금 변동, 신규 이상 데이터 건수, 납기 지연 건수 변동.
3. THE Dashboard_Module SHALL 역할별 맞춤 브리핑을 생성한다: Executive_User에게는 전체 요약, Order_User에게는 PO/납기 관련, Shipping_User에게는 출고/B&S 관련, Accounting_User에게는 물품대/정산 관련.
4. THE Dashboard_Module SHALL 인사이트 브리핑을 인앱 알림으로 발송한다.
5. THE Dashboard_Module SHALL 인사이트 브리핑을 이메일로 발송하고, 역할별 수신자 목록을 관리한다.
6. THE Dashboard_Module SHALL 대시보드에 "오늘의 인사이트" 위젯을 제공하고, 당일 생성된 브리핑 요약을 표시한다.
7. THE Dashboard_Module SHALL 인사이트 브리핑 이력을 조회할 수 있는 화면을 제공하고, 날짜별/역할별 필터를 지원한다.
8. IF 전일 대비 유의미한 변동이 없으면, THEN THE Dashboard_Module SHALL "특이사항 없음" 브리핑을 생성한다.

### Requirement 16: 수량 이상 감지 (T-01)

**User Story:** 오더팀 담당자로서, 동일 아이템의 평균 수량 대비 비정상적인 수량이 입력되면 자동으로 경고를 수신하여, 입력 오류를 사전에 방지하고 싶다.

#### Acceptance Criteria

1. WHEN order_lines에 수량이 입력 또는 변경되면, THE Anomaly_Module SHALL 동일 아이템(product_id + color_id)의 과거 평균 수량을 계산한다.
2. WHEN 입력된 수량이 과거 평균 대비 ±30% 이상 벗어나면, THE Anomaly_Module SHALL severity=WARNING인 Anomaly_Log를 생성하고, deviation_percent에 편차율을 기록한다.
3. WHEN 입력된 수량이 과거 평균 대비 ±50% 이상 벗어나면, THE Anomaly_Module SHALL severity=CRITICAL인 Anomaly_Log를 생성한다.
4. THE Anomaly_Module SHALL 수량 이상 감지 시 message에 "수량 이상: {아이템명} / 평균 {평균값} 대비 {입력값} ({편차율}%)" 형식으로 기록한다.
5. IF 동일 아이템의 과거 거래 데이터가 3건 미만이면, THEN THE Anomaly_Module SHALL 수량 이상 감지를 건너뛰고 감지하지 않는다.

### Requirement 17: 단가 이상 감지 (T-02)

**User Story:** 오더팀 담당자로서, 이전 단가 대비 비정상적인 단가가 입력되거나 역마진이 발생하면 자동으로 경고를 수신하여, 가격 오류를 사전에 방지하고 싶다.

#### Acceptance Criteria

1. WHEN order_lines에 buying_price 또는 selling_price가 입력 또는 변경되면, THE Anomaly_Module SHALL 동일 아이템의 직전 거래 단가를 조회한다.
2. WHEN 입력된 단가가 직전 단가 대비 ±10% 이상 벗어나면, THE Anomaly_Module SHALL severity=WARNING인 Anomaly_Log를 생성하고, deviation_percent에 편차율을 기록한다.
3. WHEN buying_price가 selling_price보다 큰 경우(역마진), THE Anomaly_Module SHALL severity=CRITICAL인 Anomaly_Log를 생성하고, message에 "역마진 위험: Buying({buying_price}) > Selling({selling_price})" 형식으로 기록한다.
4. THE Anomaly_Module SHALL 단가 이상 감지 시 message에 "단가 이상: {아이템명} / 이전 {이전단가} 대비 {입력단가} ({편차율}%)" 형식으로 기록한다.
5. IF 동일 아이템의 과거 거래 데이터가 없으면, THEN THE Anomaly_Module SHALL 단가 편차 감지를 건너뛰되, 역마진 감지는 수행한다.

### Requirement 18: 납기 이상 감지 (T-03)

**User Story:** 오더팀 담당자로서, 비현실적인 납기일이 설정되면 자동으로 경고를 수신하여, 납기 관련 오류를 사전에 방지하고 싶다.

#### Acceptance Criteria

1. WHEN order_lines에 납기일(delivery_date)이 입력 또는 변경되면, THE Anomaly_Module SHALL PO 발행일(po_date)과 납기일 간의 차이를 계산한다.
2. WHEN 납기일이 PO 발행일 + 14일 미만이면, THE Anomaly_Module SHALL severity=WARNING인 Anomaly_Log를 생성하고, message에 "납기 이상: PO발행일({po_date}) 대비 납기({delivery_date})가 {일수}일로 비현실적" 형식으로 기록한다.
3. WHEN 납기일이 PO 발행일보다 이전이면, THE Anomaly_Module SHALL severity=CRITICAL인 Anomaly_Log를 생성하고, message에 "납기 오류: 납기({delivery_date})가 PO발행일({po_date})보다 이전" 형식으로 기록한다.

### Requirement 19: 중복 PO 감지 (T-04)

**User Story:** 오더팀 담당자로서, 동일한 PO 번호가 중복 입력되면 자동으로 경고를 수신하여, 중복 발주를 방지하고 싶다.

#### Acceptance Criteria

1. WHEN purchase_orders에 PO 번호(po_number)가 입력되면, THE Anomaly_Module SHALL 기존 purchase_orders 테이블에서 동일 po_number의 존재 여부를 확인한다.
2. WHEN 동일 po_number가 이미 존재하면, THE Anomaly_Module SHALL severity=CRITICAL인 Anomaly_Log를 생성하고, message에 "중복 PO: {po_number}가 이미 존재합니다 (기존 ID: {existing_id})" 형식으로 기록한다.
3. THE Anomaly_Module SHALL 중복 PO 감지 시 사용자에게 즉시 인라인 경고를 표시하여, 저장 전에 확인할 수 있도록 한다.

### Requirement 20: Description 미매칭 감지 (T-05)

**User Story:** 오더팀 담당자로서, 오더 라인의 Description이 마스터 데이터와 일치하지 않으면 알림을 수신하여, 데이터 정합성을 유지하고 싶다.

#### Acceptance Criteria

1. WHEN order_lines에 description이 입력 또는 변경되면, THE Anomaly_Module SHALL 해당 product_id의 마스터 데이터(products 테이블)의 description과 비교한다.
2. WHEN 입력된 description이 마스터 데이터의 description과 일치하지 않으면, THE Anomaly_Module SHALL severity=INFO인 Anomaly_Log를 생성하고, message에 "Description 미매칭: 마스터({master_desc}) vs 입력({input_desc})" 형식으로 기록한다.
3. THE Anomaly_Module SHALL Description 미매칭 감지를 정보(INFO) 레벨로 처리하여, 경고나 위험과 구분한다.

### Requirement 21: 전사지 재고 부족 감지 (T-06)

**User Story:** 출고팀 담당자로서, 전사지 재고가 임계값 이하로 떨어지면 자동으로 경고를 수신하여, 재고 부족으로 인한 출고 지연을 방지하고 싶다.

#### Acceptance Criteria

1. WHEN 전사지 재고 수량이 변경되면, THE Anomaly_Module SHALL 해당 품목의 재고 수량과 설정된 임계값을 비교한다.
2. WHEN 재고 수량이 임계값 이하이면, THE Anomaly_Module SHALL severity=WARNING인 Anomaly_Log를 생성하고, message에 "전사지 재고 부족: {품목명} / 현재 {재고량} (임계값: {임계값})" 형식으로 기록한다.
3. THE Anomaly_Module SHALL Admin_User에게 전사지 품목별 재고 임계값 설정 화면을 제공한다.
4. THE Anomaly_Module SHALL 재고 부족 감지 시 Shipping_User에게 알림을 발송한다.

### Requirement 22: 이상 감지 알림 및 대시보드 연동 (T-07)

**User Story:** 담당자로서, 이상 데이터가 감지되면 즉시 인앱 및 이메일 알림을 수신하고, 대시보드에서 미처리 이상 건수를 확인하여, 신속하게 대응하고 싶다.

#### Acceptance Criteria

1. WHEN Anomaly_Log가 생성되면, THE Anomaly_Module SHALL 해당 데이터의 담당자(assigned_to)에게 인앱 알림을 생성한다.
2. WHEN severity가 WARNING 또는 CRITICAL인 Anomaly_Log가 생성되면, THE Anomaly_Module SHALL 담당자에게 이메일 알림을 발송한다.
3. THE Anomaly_Module SHALL 알림 메시지에 이상 유형, 심각도, 대상 데이터, 감지 내용을 포함한다.
4. THE Anomaly_Module SHALL 대시보드에 "이상 데이터" 위젯을 제공하고, 미처리(PENDING) 이상 건수를 심각도별(INFO/WARNING/CRITICAL)로 표시한다.
5. WHEN 사용자가 이상 데이터 위젯을 클릭하면, THE Anomaly_Module SHALL 이상 데이터 관리 화면으로 이동한다.
6. THE Anomaly_Module SHALL 이상 데이터 위젯에서 CRITICAL 건수가 0보다 크면 빨간색, WARNING 건수가 0보다 크면 노란색으로 강조 표시한다.

### Requirement 23: 이상 데이터 관리 화면 (T-08)

**User Story:** 담당자로서, 감지된 이상 데이터를 미처리/처리완료 탭으로 구분하여 관리하고, 정상확인/수정/무시 액션을 수행하여, 이상 건을 체계적으로 처리하고 싶다.

#### Acceptance Criteria

1. THE Anomaly_Module SHALL 이상 데이터 관리 화면을 제공하고, "미처리" 탭과 "처리완료" 탭으로 구분한다.
2. THE Anomaly_Module SHALL "미처리" 탭에 status=PENDING인 Anomaly_Log를 생성일 내림차순으로 표시한다.
3. THE Anomaly_Module SHALL "처리완료" 탭에 status가 CONFIRMED, FIXED, IGNORED인 Anomaly_Log를 처리일 내림차순으로 표시한다.
4. THE Anomaly_Module SHALL 이상 데이터 목록에 다음 컬럼을 포함한다: 감지일시, 이상 유형, 심각도, 대상 데이터(테이블/ID), 감지 내용(message), 담당자, 상태.
5. THE Anomaly_Module SHALL 이상 데이터 목록에 이상 유형, 심각도, 담당자, 기간 필터를 제공한다.
6. THE Anomaly_Module SHALL 각 이상 데이터 행에 "정상확인", "수정", "무시" 액션 버튼을 제공한다.
7. WHEN 담당자가 "정상확인" 버튼을 클릭하면, THE Anomaly_Module SHALL Anomaly_Log의 status를 CONFIRMED로 변경하고, resolved_by와 resolved_at을 기록한다.
8. WHEN 담당자가 "수정" 버튼을 클릭하면, THE Anomaly_Module SHALL 해당 원본 데이터의 수정 화면으로 이동하고(deep_link), 수정 완료 후 Anomaly_Log의 status를 FIXED로 변경한다.
9. WHEN 담당자가 "무시" 버튼을 클릭하면, THE Anomaly_Module SHALL 무시 사유 입력을 요구하고, Anomaly_Log의 status를 IGNORED로 변경하고 resolution_note에 사유를 기록한다.
10. THE Anomaly_Module SHALL 이상 데이터 관리 화면 상단에 감지 추이 통계를 제공하고, 최근 30일간 일별 감지 건수를 라인 차트로, 유형별 비율을 도넛 차트로 표시한다.
11. THE Anomaly_Module SHALL 이상 데이터 목록에 심각도별 색상 배지를 표시한다: INFO=파란색, WARNING=노란색, CRITICAL=빨간색.
12. THE Anomaly_Module SHALL 이상 데이터 목록에 페이지네이션(페이지당 20/50/100건 선택)을 제공한다.

### Requirement 24: AI 단가 추천 (T-09, T-10)

**User Story:** 오더팀 담당자로서, 신규 PO 작성 시 과거 거래 데이터 기반의 적정 Buying/Selling 단가를 AI가 제안하여, 가격 결정을 효율화하고 역마진을 사전에 방지하고 싶다.

#### Acceptance Criteria

1. WHEN 사용자가 order_lines에 product_id와 color_id를 선택하면, THE Anomaly_Module SHALL 해당 아이템의 과거 거래 데이터를 분석하여 적정 Buying 단가와 Selling 단가를 추천한다.
2. THE Anomaly_Module SHALL 단가 추천 시 과거 거래 데이터 건수, 최근 3건의 단가, 평균 단가, 최저/최고 단가를 함께 표시한다.
3. THE Anomaly_Module SHALL 단가 추천 신뢰도를 표시한다: 과거 데이터 10건 이상이면 "높음", 5~9건이면 "보통", 5건 미만이면 "낮음".
4. THE Anomaly_Module SHALL 추천 단가의 근거를 설명한다: 유사 거래 비교(동일 업체, 동일 시즌, 유사 수량 범위)를 포함한다.
5. WHEN 추천된 Buying 단가가 Selling 단가보다 높으면, THE Anomaly_Module SHALL "역마진 위험" 경고를 즉시 표시한다.
6. THE Anomaly_Module SHALL 사용자가 추천 단가를 수동으로 오버라이드할 수 있도록 하고, 오버라이드 시 추천 단가와의 차이를 표시한다.
7. IF 해당 아이템의 과거 거래 데이터가 없으면, THEN THE Anomaly_Module SHALL "과거 거래 데이터 없음. 단가 추천 불가" 메시지를 표시한다.

### Requirement 25: 시스템 사용 통계 (AF-10)

**User Story:** 시스템 관리자로서, 일별 활성 사용자, 페이지별 접속 수, 기능별 사용 빈도를 파악하여, 시스템 활용도를 분석하고 개선 방향을 결정하고 싶다.

#### Acceptance Criteria

1. THE System SHALL 사용자의 페이지 접속 시 usage_stats 테이블에 PAGE_VIEW 이벤트를 자동 기록한다 (user_id, page_path, created_at).
2. THE System SHALL 사용자의 주요 기능 사용 시 usage_stats 테이블에 FEATURE_USE 이벤트를 자동 기록한다 (user_id, feature_name, created_at).
3. THE System SHALL 사용자 로그인 시 usage_stats 테이블에 LOGIN 이벤트를 자동 기록한다.
4. THE System SHALL Admin_User에게 시스템 사용 통계 화면을 제공하고, 다음 지표를 표시한다: 일별 활성 사용자 수(DAU) 추이 라인 차트, 페이지별 접속 수 상위 10개 수평 바 차트, 기능별 사용 빈도 상위 10개 수평 바 차트.
5. THE System SHALL 사용 통계 화면에 기간 필터(시작일~종료일)를 제공한다.
6. THE System SHALL 사용 통계 데이터를 90일 이상 보관하고, 90일 초과 데이터는 일별 집계로 압축 저장한다.

### Requirement 26: 대시보드 사이드바 메뉴 통합

**User Story:** 사용자로서, 사이드바에서 대시보드 및 이상 데이터 관련 메뉴에 접근하여, 관련 기능을 쉽게 사용하고 싶다.

#### Acceptance Criteria

1. THE System SHALL 사이드바에 "대시보드" 메뉴를 추가하고, 클릭 시 현재 사용자의 역할별 대시보드 화면으로 이동한다.
2. THE System SHALL 사이드바에 "이상 데이터" 메뉴를 추가하고, 클릭 시 이상 데이터 관리 화면으로 이동한다.
3. THE System SHALL "이상 데이터" 메뉴 옆에 미처리(PENDING) 이상 건수 배지를 표시한다.
4. THE System SHALL Admin_User에게 "사용 통계" 메뉴를 추가로 표시한다.
5. THE System SHALL Admin_User에게 "Todo 규칙 관리" 메뉴를 추가로 표시한다.
6. THE System SHALL "대시보드" 메뉴를 모든 인증된 사용자에게 표시한다.
7. THE System SHALL "이상 데이터" 메뉴를 모든 인증된 사용자에게 표시하되, 각 사용자는 자신에게 할당된 이상 건만 조회할 수 있도록 한다.

### Requirement 27: 공통 UI/UX 패턴 — 대시보드 및 이상 감지 모듈

**User Story:** 사용자로서, 대시보드 및 이상 데이터 관리 모듈에서 일관된 UI 패턴을 통해 직관적으로 작업하고 싶다.

#### Acceptance Criteria

1. THE Dashboard_Module SHALL 모든 위젯에 데이터 로딩 중 Skeleton 컴포넌트로 로딩 상태를 표시한다.
2. THE Dashboard_Module SHALL 모든 위젯에 데이터가 없을 때 빈 상태 안내 메시지를 표시한다.
3. THE Anomaly_Module SHALL 모든 데이터 변경 성공/실패 시 Toast(Sonner) 알림을 표시한다.
4. THE Anomaly_Module SHALL 이상 데이터 처리(정상확인/수정/무시) 전에 Confirmation_Dialog를 표시한다.
5. THE Dashboard_Module SHALL 한국어를 기본 UI 언어로 사용한다.
6. THE Dashboard_Module SHALL 통화 표시에 USD($) 및 KRW(₩) 포맷을 적용하고, 천 단위 구분자를 포함한다.
7. THE Dashboard_Module SHALL 숫자 카드 위젯에 전일/전주/전월 대비 증감률을 화살표(↑↓)와 함께 표시한다.
8. IF 서버 에러가 발생하면, THEN THE Dashboard_Module SHALL 해당 위젯에 에러 메시지와 재시도 버튼을 표시한다.
9. THE Anomaly_Module SHALL 폼 제출 및 상태 변경 중 버튼에 로딩 스피너를 표시하고 중복 제출을 방지한다.

### Requirement 28: 데이터 권한 및 보안 — 대시보드 및 이상 감지

**User Story:** 시스템 관리자로서, 대시보드 및 이상 데이터에 대한 역할별 접근 권한을 설정하여, 데이터 보안을 유지하고 싶다.

#### Acceptance Criteria

1. THE System SHALL 각 역할의 사용자에게 해당 역할의 대시보드만 기본 표시한다: executive→CEO 대시보드, mk_order/coach_order→오더팀 대시보드, shipping→출고팀 대시보드, development→개발팀 대시보드, accounting→경리팀 대시보드, admin→CEO 대시보드(전체 접근).
2. THE System SHALL admin 역할에게 모든 역할의 대시보드를 전환하여 조회할 수 있는 기능을 제공한다.
3. THE System SHALL anomaly_logs 테이블의 상태 변경(CONFIRMED/FIXED/IGNORED) 권한을 해당 건의 assigned_to 사용자와 admin 역할에만 부여한다.
4. THE System SHALL usage_stats 테이블의 읽기 권한을 admin 역할에만 부여한다.
5. THE System SHALL dashboard_layouts 테이블의 CRUD 권한을 해당 사용자 본인에게만 부여한다.
6. THE System SHALL 이상 데이터 처리 작업에 대한 감사 로그를 audit_logs 테이블에 기록한다.
7. IF 권한이 없는 사용자가 다른 역할의 대시보드 또는 사용 통계 화면에 직접 URL로 접근을 시도하면, THEN THE System SHALL 403 Forbidden 응답을 반환하고 "접근 권한이 없습니다" 메시지를 표시한다.
