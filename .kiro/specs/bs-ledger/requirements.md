# Requirements Document — SPEC-05 B&S 장부 + 결재 워크플로우

## Introduction

솔토 ERP 시스템의 B&S(Buying & Selling) 장부 및 결재 워크플로우 모듈을 구축한다. B&S는 매출(Selling)과 매입(Buying)을 기록하는 사장님 보고용 핵심 장부로, "돈 받는 데는 그게 제일 중요한 파일"이다. 출고(Shipment) 확정 시 B&S 레코드가 자동 생성되며, 한국 출고는 한국 B&S(KRW), 베트남 출고는 Official B&S(USD) + Internal B&S(USD)가 동시에 생성된다. 각 B&S 레코드는 출고 라인별 Buying/Selling 금액을 자동 계산하고, 베트남 B&S에는 USD/KRW 환율을 적용하여 원화 환산 금액을 제공한다. 생성된 B&S는 결재 워크플로우(DRAFT→담당자 제출→차장 승인→사장 승인→APPROVED)를 거쳐 확정되며, 결재 알림(인앱+이메일)과 대리 결재를 지원한다. B&S 목록/상세 화면, 월별/분기별 리포트, Official vs Internal 탭 분리 및 권한별 접근 제어를 포함한다. 환율 마스터 관리(D-32~D-34)도 본 Spec에서 함께 구현한다.

### 선행 의존

- SPEC-04 (출고/선적 관리): shipments, shipment_lines 테이블, 출고 확정 이벤트, 인보이스 번호 체계
- 기존 DB 스키마: order_lines(buying_price, selling_price, quantity, bs_processed 필드), suppliers, products, colors, seasons, factories 테이블

### 설계 원칙

- 최소 오버헤드: 출고 확정 시 B&S 레코드가 자동 생성되고 금액이 자동 계산된다. 담당자는 "확인 → 제출" 2단계만 수행
- CEO 보고 자동화: CEO가 B&S를 받아 자신의 파일로 재정리하는 과정을 시스템이 대체하여 업무량을 1/10로 감소
- 단일 소스: ShipmentLine + OrderLine 데이터가 B&S의 유일한 데이터 소스. 별도 입력 없음
- 이중 구조 지원: 개인 솔토 / 법인 솔토 각각 별도 B&S 관리. Official(공식) vs Internal(내부) 분리

## Glossary

- **System**: 솔토 ERP 웹 애플리케이션 (Next.js 14+ App Router 기반)
- **BS_Module**: B&S 레코드 자동 생성, 금액 계산, 결재 워크플로우, 목록/상세/리포트 화면을 관리하는 모듈 (K-01~K-12)
- **BS_Record**: B&S 장부의 개별 레코드. buying_selling 테이블에 저장. 출고 건 단위로 매출/매입/마진을 기록
- **BS_Line**: B&S 레코드에 포함된 개별 출고 라인의 Buying/Selling 내역. buying_selling_lines 테이블에 저장
- **Shipment**: 출고 헤더 레코드 (shipments 테이블, SPEC-04에서 생성)
- **ShipmentLine**: 출고 라인 레코드 (shipment_lines 테이블, SPEC-04에서 생성)
- **OrderLine**: 위클리 마스터의 개별 오더 행 (order_lines 테이블). buying_price, selling_price, bs_processed 필드 포함
- **Buying_Amount**: 매입 금액. Σ(출고수량 × buying_price)로 계산
- **Selling_Amount**: 매출 금액. Σ(출고수량 × selling_price)로 계산
- **Margin**: 마진. Selling_Amount - Buying_Amount로 계산
- **Exchange_Rate**: 환율 레코드. exchange_rates 테이블에 저장. 일일 USD/KRW 기준 환율
- **Record_Type**: B&S 레코드 유형. OFFICIAL(공식 장부) 또는 INTERNAL(내부 장부)
- **Region**: B&S 지역 구분. KOREA(한국) 또는 VIETNAM(베트남)
- **Category**: B&S 거래 구분. BULK(일반 거래) 또는 SAMPLE(샘플 거래)
- **Entity_Type**: 법인 구분. PERSONAL(개인 솔토) 또는 CORPORATE(법인 솔토)
- **Approval_Status**: 결재 상태. DRAFT(초안), SUBMITTED(제출됨), MANAGER_APPROVED(차장 승인), APPROVED(사장 승인 완료), REJECTED(반려)
- **Approval_Step**: 결재 단계. SUBMIT(담당자 제출), MANAGER_REVIEW(차장 검토), EXECUTIVE_REVIEW(사장 검토)
- **Approval_History**: 결재 이력 레코드. approval_histories 테이블에 저장. 결재자, 결재 일시, 결재 결과, 코멘트 기록
- **Delegate_Approver**: 대리 결재자. 원래 결재자 부재 시 지정된 대리인
- **Shipping_User**: 출고팀 담당자 역할 (role = 'shipping')
- **Accounting_User**: 경리팀 담당자 역할 (role = 'accounting')
- **Executive_User**: CEO/경영진 역할 (role = 'executive')
- **Admin_User**: 시스템 관리자 역할 (role = 'admin')
- **Confirmation_Dialog**: 중요 데이터 변경 전 사용자 의사를 확인하는 모달 다이얼로그
- **PDF_Renderer**: @react-pdf/renderer 라이브러리. B&S 리포트 PDF 생성에 사용
- **Excel_Generator**: SheetJS(xlsx) 라이브러리. B&S 리포트 Excel 생성에 사용

## Requirements

### Requirement 1: DB 스키마 — exchange_rates 테이블 (D-32, D-33)

**User Story:** 개발자로서, 일일 환율 데이터를 저장하는 exchange_rates 테이블을 생성하여, B&S 및 물품대 모듈에서 환율 기반 자동 환산의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL exchange_rates 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), rate_date(DATE NOT NULL), from_currency(VARCHAR 3 NOT NULL DEFAULT 'USD'), to_currency(VARCHAR 3 NOT NULL DEFAULT 'KRW'), rate(DECIMAL 10,4 NOT NULL), source(VARCHAR 20, CHECK MANUAL/API/DEFAULT), is_default(BOOLEAN DEFAULT false), notes(TEXT), created_at(TIMESTAMPTZ), updated_at(TIMESTAMPTZ), created_by(UUID FK→auth.users).
2. THE System SHALL exchange_rates 테이블에 rate_date + from_currency + to_currency 복합 유니크 제약 조건을 설정하여 동일 날짜에 같은 통화 쌍의 환율이 중복 저장되지 않도록 한다.
3. THE System SHALL exchange_rates 테이블에 rate_date, is_default 컬럼에 인덱스를 생성한다.
4. THE System SHALL exchange_rates 테이블에 RLS 정책을 적용하여, admin과 accounting 역할은 CRUD 접근하고, 나머지 역할은 읽기만 가능하도록 제한한다.
5. THE System SHALL exchange_rates 테이블에 audit_logs 트리거를 연결하여 INSERT/UPDATE/DELETE 시 변경 이력을 기록한다.

### Requirement 2: DB 스키마 — buying_selling 테이블 (K-11)

**User Story:** 개발자로서, B&S 장부 헤더 정보를 저장하는 buying_selling 테이블을 생성하여, 출고 건 단위의 매출/매입/마진 기록 및 결재 워크플로우의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL buying_selling 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), shipment_id(UUID FK→shipments), record_type(VARCHAR 10 NOT NULL, CHECK OFFICIAL/INTERNAL), region(VARCHAR 10 NOT NULL, CHECK KOREA/VIETNAM), category(VARCHAR 10 NOT NULL, CHECK BULK/SAMPLE), entity_type(VARCHAR 15, CHECK PERSONAL/CORPORATE), brand(VARCHAR 10 NOT NULL, CHECK MK/COACH/KS), supplier_name(VARCHAR 200), total_lines(INTEGER), buying_amount(DECIMAL 15,2), selling_amount(DECIMAL 15,2), margin(DECIMAL 15,2 GENERATED ALWAYS AS (selling_amount - buying_amount) STORED), currency(VARCHAR 3 DEFAULT 'USD'), exchange_rate_id(UUID FK→exchange_rates), krw_buying_amount(DECIMAL 15,0), krw_selling_amount(DECIMAL 15,0), krw_margin(DECIMAL 15,0 GENERATED ALWAYS AS (krw_selling_amount - krw_buying_amount) STORED), approval_status(VARCHAR 20 DEFAULT 'DRAFT', CHECK DRAFT/SUBMITTED/MANAGER_APPROVED/APPROVED/REJECTED), submitted_by(UUID FK→auth.users), submitted_at(TIMESTAMPTZ), processed_date(DATE), notes(TEXT), created_at(TIMESTAMPTZ), updated_at(TIMESTAMPTZ), created_by(UUID FK→auth.users), updated_by(UUID FK→auth.users), deleted_at(TIMESTAMPTZ).
2. THE System SHALL buying_selling 테이블에 shipment_id, record_type, region, category, brand, approval_status, processed_date 컬럼에 인덱스를 생성한다.
3. THE System SHALL buying_selling 테이블에 RLS 정책을 적용하여, shipping과 accounting 역할은 전체 OFFICIAL 데이터에 CRUD 접근하고, INTERNAL 데이터는 admin, executive, accounting 역할만 접근하도록 제한한다.
4. THE System SHALL buying_selling 테이블에 audit_logs 트리거를 연결하여 INSERT/UPDATE/DELETE 시 변경 이력을 기록한다.

### Requirement 3: DB 스키마 — buying_selling_lines 테이블

**User Story:** 개발자로서, B&S 레코드에 포함된 개별 출고 라인의 Buying/Selling 내역을 저장하는 buying_selling_lines 테이블을 생성하여, 라인별 금액 추적의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL buying*selling_lines 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), bs_id(UUID FK→buying_selling ON DELETE CASCADE), shipment_line_id(UUID FK→shipment_lines), order_line_id(UUID FK→order_lines), line_number(INTEGER), product_name(VARCHAR 200), color_name(VARCHAR 100), quantity(DECIMAL 12,2), unit(VARCHAR 5), buying_unit_price(DECIMAL 10,4), selling_unit_price(DECIMAL 10,4), buying_amount(DECIMAL 15,2 GENERATED ALWAYS AS (quantity * buying*unit_price) STORED), selling_amount(DECIMAL 15,2 GENERATED ALWAYS AS (quantity * selling*unit_price) STORED), margin(DECIMAL 15,2 GENERATED ALWAYS AS (quantity * selling*unit_price - quantity * buying_unit_price) STORED), po_number(VARCHAR 100), created_at(TIMESTAMPTZ).
2. THE System SHALL buying_selling_lines 테이블에 bs_id 인덱스를 생성한다.
3. THE System SHALL buying_selling_lines 테이블에 bs_id + shipment_line_id 복합 유니크 제약 조건을 설정하여 동일 B&S에 같은 ShipmentLine이 중복 포함되지 않도록 한다.

### Requirement 4: DB 스키마 — approval_histories 테이블 (K-12)

**User Story:** 개발자로서, B&S 결재 이력을 저장하는 approval_histories 테이블을 생성하여, 결재 과정의 투명성과 추적성을 확보하고 싶다.

#### Acceptance Criteria

1. THE System SHALL approval_histories 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), bs_id(UUID FK→buying_selling ON DELETE CASCADE), step(VARCHAR 20 NOT NULL, CHECK SUBMIT/MANAGER_REVIEW/EXECUTIVE_REVIEW), action(VARCHAR 10 NOT NULL, CHECK APPROVE/REJECT), actor_id(UUID FK→auth.users NOT NULL), is_delegate(BOOLEAN DEFAULT false), delegate_for(UUID FK→auth.users), comment(TEXT), acted_at(TIMESTAMPTZ DEFAULT now()).
2. THE System SHALL approval_histories 테이블에 bs_id 인덱스를 생성한다.
3. THE System SHALL approval_histories 테이블에 actor_id 인덱스를 생성한다.

### Requirement 5: DB 스키마 — delegate_approvers 테이블 (K-06)

**User Story:** 개발자로서, 대리 결재자 지정 정보를 저장하는 delegate_approvers 테이블을 생성하여, 결재자 부재 시 대리 결재 기능의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL delegate_approvers 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), original_approver_id(UUID FK→auth.users NOT NULL), delegate_id(UUID FK→auth.users NOT NULL), start_date(DATE NOT NULL), end_date(DATE NOT NULL), reason(TEXT), is_active(BOOLEAN DEFAULT true), created_at(TIMESTAMPTZ), created_by(UUID FK→auth.users).
2. THE System SHALL delegate_approvers 테이블에 original_approver_id + is_active 복합 인덱스를 생성한다.
3. THE System SHALL delegate_approvers 테이블에 start_date와 end_date 간 유효성 검사를 적용하여 end_date가 start_date 이후인지 확인한다.

### Requirement 6: 환율 마스터 관리 화면 (D-32, D-33, D-34)

**User Story:** 경리팀 담당자로서, USD/KRW 일일 환율을 입력하고 이력을 조회하여, B&S 및 물품대 모듈에서 정확한 환율 기반 환산을 수행하고 싶다.

#### Acceptance Criteria

1. THE System SHALL 환율 마스터 관리 화면을 제공하고, exchange_rates 테이블의 레코드를 날짜 내림차순으로 표시한다.
2. THE System SHALL 환율 입력 폼을 제공하고, 날짜, 통화 쌍(기본 USD/KRW), 환율, 소스(수동/API) 필드를 포함한다.
3. WHEN Accounting_User가 환율을 입력하고 저장하면, THE System SHALL exchange_rates 테이블에 레코드를 생성한다.
4. IF 동일 날짜에 이미 환율이 존재하면, THEN THE System SHALL 기존 환율을 표시하고 덮어쓰기 여부를 Confirmation_Dialog로 확인한다.
5. THE System SHALL 기본 환율(is_default=true) 설정 기능을 제공하여, 특정 날짜에 환율이 없을 때 기본 환율을 적용할 수 있도록 한다.
6. THE System SHALL 환율 이력 목록에 날짜 범위 필터를 제공한다.
7. WHEN B&S 레코드 생성 시 해당 거래일의 환율이 존재하면, THE System SHALL 거래일 기준 환율을 자동 적용한다.
8. IF B&S 레코드 생성 시 해당 거래일의 환율이 존재하지 않으면, THEN THE System SHALL 가장 최근 기본 환율(is_default=true)을 적용하고, "거래일 환율 미등록. 기본 환율 적용됨" 알림을 표시한다.
9. THE System SHALL B&S 상세 화면에서 적용된 환율을 수동으로 오버라이드할 수 있는 기능을 제공한다.

### Requirement 7: 출고 확정 시 B&S 레코드 자동 생성 (K-01, K-02, K-03)

**User Story:** 출고팀 담당자로서, 출고 확정 시 B&S 레코드가 자동으로 생성되어, 수동 장부 작성 없이 매출/매입을 추적하고 싶다.

#### Acceptance Criteria

1. WHEN 한국 출고(region=KOREA)가 확정되면, THE BS_Module SHALL 한국 B&S 레코드 1건을 자동 생성한다 (record_type=OFFICIAL, region=KOREA, currency=KRW).
2. WHEN 베트남 출고(region=VIETNAM)가 확정되면, THE BS_Module SHALL Official B&S 레코드 1건(record_type=OFFICIAL, region=VIETNAM, currency=USD)과 Internal B&S 레코드 1건(record_type=INTERNAL, region=VIETNAM, currency=USD)을 동시에 자동 생성한다.
3. WHEN 샘플 출고(category=SAMPLE)가 확정되면, THE BS_Module SHALL 샘플 B&S 레코드 1건을 자동 생성한다 (category=SAMPLE, currency는 출고 지역에 따라 KRW 또는 USD).
4. THE BS_Module SHALL B&S 레코드 생성 시 해당 Shipment의 모든 ShipmentLine에 대해 buying_selling_lines 레코드를 생성하고, 각 라인의 buying_unit_price와 selling_unit_price를 원본 OrderLine에서 가져온다.
5. THE BS_Module SHALL B&S 레코드의 buying_amount를 Σ(각 라인의 quantity × buying_unit_price)로 자동 계산한다.
6. THE BS_Module SHALL B&S 레코드의 selling_amount를 Σ(각 라인의 quantity × selling_unit_price)로 자동 계산한다.
7. THE BS_Module SHALL B&S 레코드의 margin을 selling_amount - buying_amount로 자동 계산한다.
8. THE BS_Module SHALL B&S 레코드 생성 시 approval_status를 DRAFT로 설정한다.
9. WHEN B&S 레코드가 생성되면, THE BS_Module SHALL 해당 ShipmentLine에 연결된 모든 OrderLine의 bs_processed를 true로 업데이트한다.
10. THE BS_Module SHALL B&S 레코드 자동 생성을 출고 확정과 동일한 데이터베이스 트랜잭션 내에서 실행하여, 부분 실패 시 전체 롤백한다.
11. THE BS_Module SHALL B&S 레코드에 업체별 그룹핑 정보(supplier_name)를 저장하여, 업체별로 묶은 후 상품별로 행을 분리하는 기존 장부 구조를 유지한다.

### Requirement 8: 환율 적용 및 원화 환산 (K-04)

**User Story:** 경리팀 담당자로서, 베트남 B&S에 USD/KRW 환율이 자동 적용되어, 원화 기준 매출/매입/마진을 확인하고 싶다.

#### Acceptance Criteria

1. WHEN 베트남 B&S 레코드가 생성되면, THE BS_Module SHALL 해당 출고일(processed_date) 기준 환율을 exchange_rates 테이블에서 조회하여 자동 적용한다.
2. THE BS_Module SHALL 환율 적용 시 krw_buying_amount를 buying_amount × exchange_rate로 계산한다.
3. THE BS_Module SHALL 환율 적용 시 krw_selling_amount를 selling_amount × exchange_rate로 계산한다.
4. THE BS_Module SHALL 환율 적용 시 krw_margin을 krw_selling_amount - krw_buying_amount로 계산한다.
5. WHEN 적용된 환율이 변경(오버라이드)되면, THE BS_Module SHALL krw_buying_amount, krw_selling_amount, krw_margin을 자동으로 재계산한다.
6. THE BS_Module SHALL 한국 B&S(currency=KRW)에는 환율 적용 없이 buying_amount와 selling_amount를 그대로 원화 금액으로 사용한다.

### Requirement 9: 결재 워크플로우 (K-05)

**User Story:** 출고팀 담당자로서, B&S 레코드를 결재 워크플로우에 제출하여, 차장과 사장의 순차 승인을 받고 싶다.

#### Acceptance Criteria

1. WHEN Shipping_User 또는 Accounting_User가 DRAFT 상태의 B&S 레코드에서 "제출" 버튼을 클릭하면, THE BS_Module SHALL Confirmation_Dialog를 표시하고, 확인 시 approval_status를 SUBMITTED로 변경하고 submitted_by와 submitted_at을 기록한다.
2. WHEN approval_status가 SUBMITTED인 B&S 레코드에 대해 차장(manager) 역할 사용자가 "승인" 버튼을 클릭하면, THE BS_Module SHALL approval_status를 MANAGER_APPROVED로 변경하고 approval_histories에 결재 이력을 기록한다.
3. WHEN approval_status가 MANAGER_APPROVED인 B&S 레코드에 대해 Executive_User가 "승인" 버튼을 클릭하면, THE BS_Module SHALL approval_status를 APPROVED로 변경하고 approval_histories에 결재 이력을 기록한다.
4. WHEN 차장 또는 Executive_User가 "반려" 버튼을 클릭하면, THE BS_Module SHALL 반려 사유 입력을 요구하고, approval_status를 REJECTED로 변경하고 approval_histories에 반려 이력과 코멘트를 기록한다.
5. WHEN B&S 레코드가 REJECTED 상태이면, THE BS_Module SHALL 원래 제출자에게 수정 후 재제출할 수 있는 기능을 제공한다.
6. WHEN 제출자가 REJECTED 상태의 B&S 레코드를 수정하고 "재제출" 버튼을 클릭하면, THE BS_Module SHALL approval_status를 SUBMITTED로 변경하고 새로운 결재 사이클을 시작한다.
7. THE BS_Module SHALL 결재 단계별 권한을 검증하여, 해당 단계의 결재 권한이 없는 사용자의 승인/반려 요청을 차단한다.

### Requirement 10: 결재 알림 및 대리 결재 (K-06)

**User Story:** 결재자로서, B&S 결재 요청 시 인앱 및 이메일 알림을 수신하고, 부재 시 대리인이 결재를 처리할 수 있도록 하고 싶다.

#### Acceptance Criteria

1. WHEN B&S 레코드가 SUBMITTED 상태로 변경되면, THE BS_Module SHALL 차장 역할 사용자에게 인앱 알림("B&S 결재 요청: {supplier_name} / {processed_date}")을 생성한다.
2. WHEN B&S 레코드가 MANAGER_APPROVED 상태로 변경되면, THE BS_Module SHALL Executive_User에게 인앱 알림("B&S 최종 결재 요청: {supplier_name} / {processed_date}")을 생성한다.
3. WHEN B&S 레코드가 REJECTED 상태로 변경되면, THE BS_Module SHALL 원래 제출자에게 인앱 알림("B&S 반려: {supplier_name} / 사유: {comment}")을 생성한다.
4. WHEN B&S 레코드가 APPROVED 상태로 변경되면, THE BS_Module SHALL 원래 제출자에게 인앱 알림("B&S 승인 완료: {supplier_name} / {processed_date}")을 생성한다.
5. THE BS_Module SHALL 결재 알림 발생 시 해당 사용자에게 이메일 알림도 동시에 발송한다.
6. THE BS_Module SHALL 대리 결재자 지정 화면을 제공하여, 결재자가 부재 기간과 대리인을 설정할 수 있도록 한다.
7. WHILE 대리 결재 기간(start_date~end_date) 내에 있으면, THE BS_Module SHALL 원래 결재자 대신 Delegate_Approver에게 결재 알림을 전송하고 결재 권한을 부여한다.
8. WHEN Delegate_Approver가 결재를 수행하면, THE BS_Module SHALL approval_histories에 is_delegate=true와 delegate_for(원래 결재자 ID)를 기록한다.

### Requirement 11: B&S 목록 화면 (K-07)

**User Story:** 출고팀 담당자 및 경영진으로서, B&S 레코드를 기간별/유형별/업체별로 조회하여, 매출/매입 현황을 파악하고 싶다.

#### Acceptance Criteria

1. THE BS_Module SHALL B&S 목록 화면을 제공하고, buying_selling 테이블의 레코드를 processed_date 내림차순으로 표시한다.
2. THE BS_Module SHALL B&S 목록에 다음 컬럼을 포함한다: 처리일, 업체명, 브랜드, 지역(한국/베트남), 유형(Official/Internal), 카테고리(Bulk/Sample), 매입금액, 매출금액, 마진, 통화, 결재 상태.
3. THE BS_Module SHALL B&S 목록에 필터를 제공한다: 기간(시작일~종료일), 유형(Official/Internal), 지역(한국/베트남), 카테고리(Bulk/Sample), 업체명, 브랜드(MK/COACH/KS), 결재 상태.
4. THE BS_Module SHALL B&S 목록에 업체명 텍스트 검색 기능을 제공한다.
5. THE BS_Module SHALL B&S 목록에 컬럼별 오름차순/내림차순 정렬 기능을 제공한다.
6. THE BS_Module SHALL B&S 목록에 페이지네이션(페이지당 20/50/100건 선택)을 제공한다.
7. THE BS_Module SHALL 각 B&S 행에 결재 상태별 색상 배지를 표시한다: DRAFT=회색, SUBMITTED=노란색, MANAGER_APPROVED=파란색, APPROVED=초록색, REJECTED=빨간색.
8. WHEN 사용자가 B&S 행을 클릭하면, THE BS_Module SHALL B&S 상세 화면으로 이동한다.
9. THE BS_Module SHALL B&S 목록 하단에 현재 필터 조건에 해당하는 총 매입금액, 총 매출금액, 총 마진 합계를 표시한다.

### Requirement 12: B&S 상세 화면 (K-08)

**User Story:** 출고팀 담당자로서, B&S 레코드의 출고 라인별 Buying/Selling 내역을 상세 조회하여, 개별 라인의 금액을 확인하고 싶다.

#### Acceptance Criteria

1. THE BS_Module SHALL B&S 상세 화면 상단에 B&S 헤더 정보를 표시한다: 처리일, 업체명, 브랜드, 지역, 유형, 카테고리, 법인 구분, 인보이스 번호(Shipment 연결), 총 매입금액, 총 매출금액, 총 마진, 통화, 적용 환율(베트남 B&S), 원화 환산 금액(베트남 B&S), 결재 상태.
2. THE BS_Module SHALL B&S 상세 화면에 출고 라인별 Buying/Selling 내역을 테이블로 표시한다: 순번, PO번호, 아이템명, 칼라명, 수량, 단위, 매입단가, 매출단가, 매입금액, 매출금액, 마진.
3. THE BS_Module SHALL B&S 상세 화면에 라인 테이블을 업체별로 그룹핑하고, 각 업체 그룹의 소계(매입합계, 매출합계, 마진합계)를 표시한다.
4. THE BS_Module SHALL B&S 상세 화면에 결재 이력 섹션을 제공하고, approval_histories의 이력을 시간순으로 표시한다: 결재 단계, 결재자, 대리 결재 여부, 결재 결과(승인/반려), 코멘트, 결재 일시.
5. WHEN B&S 레코드의 approval_status가 DRAFT 또는 REJECTED이면, THE BS_Module SHALL "제출" 또는 "재제출" 버튼을 표시한다.
6. WHEN B&S 레코드의 approval_status가 SUBMITTED이고 현재 사용자가 차장 역할이면, THE BS_Module SHALL "승인" 및 "반려" 버튼을 표시한다.
7. WHEN B&S 레코드의 approval_status가 MANAGER_APPROVED이고 현재 사용자가 Executive_User이면, THE BS_Module SHALL "승인" 및 "반려" 버튼을 표시한다.

### Requirement 13: Official vs Internal 탭 분리 및 권한 제어 (K-10)

**User Story:** 시스템 관리자로서, Official B&S와 Internal B&S를 탭으로 분리하고 Internal 데이터에 대한 접근을 제한하여, 내부 장부의 보안을 유지하고 싶다.

#### Acceptance Criteria

1. THE BS_Module SHALL B&S 목록 화면에 "Official" 탭과 "Internal" 탭을 분리하여 제공한다.
2. THE BS_Module SHALL "Official" 탭에서 record_type=OFFICIAL인 B&S 레코드만 표시한다.
3. THE BS_Module SHALL "Internal" 탭에서 record_type=INTERNAL인 B&S 레코드만 표시한다.
4. THE BS_Module SHALL "Internal" 탭을 admin, executive, accounting 역할에만 표시하고, shipping, mk_order, coach_order 역할에는 "Internal" 탭을 숨긴다.
5. IF 권한이 없는 사용자가 Internal B&S 데이터에 직접 URL로 접근을 시도하면, THEN THE BS_Module SHALL 403 Forbidden 응답을 반환하고 "접근 권한이 없습니다" 메시지를 표시한다.

### Requirement 14: B&S 리포트 (K-09)

**User Story:** 경영진으로서, 월별/분기별 매출/매입/마진 집계 리포트를 조회하여, 사업 성과를 분석하고 자금 계획을 수립하고 싶다.

#### Acceptance Criteria

1. THE BS_Module SHALL B&S 리포트 화면을 제공하고, APPROVED 상태의 B&S 레코드를 기반으로 집계 데이터를 표시한다.
2. THE BS_Module SHALL 월별 집계 리포트를 제공한다: 월별 총 매입금액, 총 매출금액, 총 마진, 마진율(%), 전월 대비 증감.
3. THE BS_Module SHALL 분기별 집계 리포트를 제공한다: 분기별 총 매입금액, 총 매출금액, 총 마진, 마진율(%).
4. THE BS_Module SHALL 리포트에 업체별 매출/매입/마진 집계를 제공한다.
5. THE BS_Module SHALL 리포트에 브랜드별(MK/COACH/KS) 매출/매입/마진 집계를 제공한다.
6. THE BS_Module SHALL 리포트에 지역별(한국/베트남) 매출/매입/마진 집계를 제공한다.
7. THE BS_Module SHALL 리포트 데이터를 시각화하는 차트(Recharts)를 제공한다: 월별 매출/매입 추이 라인 차트, 업체별 매출 비중 파이 차트, 브랜드별 마진 비교 바 차트.
8. THE BS_Module SHALL 리포트를 PDF(@react-pdf/renderer) 및 Excel(SheetJS) 형식으로 내보내는 기능을 제공한다.
9. FOR ALL 생성된 Excel 리포트에 대해, 리포트를 파싱하여 집계 데이터를 추출한 후 원본 B&S 레코드의 합계와 비교하면 동일한 값을 포함한다 (라운드트립 속성).
10. THE BS_Module SHALL 리포트 화면에 기간(연도/월/분기) 선택 필터와 지역/브랜드/유형 필터를 제공한다.

### Requirement 15: 결재 대기 목록

**User Story:** 차장 및 경영진으로서, 결재 대기 중인 B&S 레코드를 한눈에 파악하여, 신속하게 결재를 처리하고 싶다.

#### Acceptance Criteria

1. THE BS_Module SHALL 결재 대기 목록 화면을 제공하고, 현재 사용자의 결재 단계에 해당하는 미결재 B&S 레코드를 표시한다.
2. WHEN 현재 사용자가 차장 역할이면, THE BS_Module SHALL approval_status=SUBMITTED인 B&S 레코드를 결재 대기 목록에 표시한다.
3. WHEN 현재 사용자가 Executive_User이면, THE BS_Module SHALL approval_status=MANAGER_APPROVED인 B&S 레코드를 결재 대기 목록에 표시한다.
4. THE BS_Module SHALL 결재 대기 목록에 처리일, 업체명, 브랜드, 매출금액, 마진, 제출자, 제출일을 표시한다.
5. THE BS_Module SHALL 결재 대기 목록에서 개별 또는 다건 선택 후 일괄 승인/반려 기능을 제공한다.
6. THE BS_Module SHALL 결재 대기 건수를 사이드바 메뉴 배지로 표시한다.

### Requirement 16: B&S 사이드바 메뉴 통합

**User Story:** 사용자로서, 사이드바에서 B&S 관리 메뉴에 접근하여, B&S 관련 기능을 쉽게 사용하고 싶다.

#### Acceptance Criteria

1. THE System SHALL 사이드바에 "B&S 장부" 메뉴 그룹을 추가하고, 다음 하위 메뉴를 포함한다: B&S 목록, 결재 대기, B&S 리포트, 환율 관리.
2. THE System SHALL "B&S 장부" 메뉴 그룹을 shipping, accounting, admin, executive 역할에 표시한다. mk_order, coach_order 역할에는 B&S 목록(Official만, 읽기 전용)만 표시한다.
3. THE System SHALL "결재 대기" 메뉴 옆에 현재 사용자의 미결재 건수 배지를 표시한다.
4. THE System SHALL "환율 관리" 메뉴를 admin, accounting 역할에만 표시한다.

### Requirement 17: 공통 UI/UX 패턴 — B&S 모듈

**User Story:** 사용자로서, B&S 관리 모듈에서 일관된 UI 패턴을 통해 직관적으로 작업하고 싶다.

#### Acceptance Criteria

1. THE BS_Module SHALL 모든 데이터 변경 성공/실패 시 Toast(Sonner) 알림을 표시한다.
2. THE BS_Module SHALL 모든 결재 액션(제출/승인/반려/재제출) 전에 Confirmation_Dialog를 표시한다.
3. THE BS_Module SHALL 데이터 로딩 중 Skeleton 컴포넌트로 로딩 상태를 표시한다.
4. THE BS_Module SHALL 데이터가 없을 때 빈 상태 안내 메시지를 표시한다.
5. THE BS_Module SHALL 폼 제출 및 결재 처리 중 버튼에 로딩 스피너를 표시하고 중복 제출을 방지한다.
6. THE BS_Module SHALL 한국어를 기본 UI 언어로 사용한다.
7. THE BS_Module SHALL 통화 표시에 USD($) 및 KRW(₩) 포맷을 적용하고, 천 단위 구분자를 포함한다.
8. IF 서버 에러가 발생하면, THEN THE BS_Module SHALL 에러 메시지와 재시도 버튼을 표시한다.
9. THE BS_Module SHALL B&S 목록 및 리포트를 Excel로 내보내는 기능을 제공한다.

### Requirement 18: B&S 데이터 권한 및 보안

**User Story:** 시스템 관리자로서, B&S 데이터에 대한 역할별 접근 권한을 설정하여, 데이터 보안을 유지하고 싶다.

#### Acceptance Criteria

1. THE System SHALL shipping 역할에게 buying_selling 테이블의 OFFICIAL 레코드에 대한 CRUD 권한을 부여한다.
2. THE System SHALL accounting 역할에게 buying_selling 테이블의 전체 레코드(OFFICIAL + INTERNAL)에 대한 CRUD 권한을 부여한다.
3. THE System SHALL executive 역할에게 buying_selling 테이블의 전체 레코드에 대한 읽기 권한과 결재(승인/반려) 권한을 부여한다.
4. THE System SHALL admin 역할에게 buying_selling 테이블의 전체 CRUD 권한을 부여한다.
5. THE System SHALL mk_order, coach_order 역할에게 buying_selling 테이블의 OFFICIAL 레코드에 대한 읽기 전용 권한을 부여한다.
6. THE System SHALL INTERNAL 레코드에 대한 접근을 admin, executive, accounting 역할로 제한하고, 나머지 역할의 접근을 차단한다.
7. THE System SHALL B&S 레코드의 생성/수정/삭제/결재 작업에 대한 감사 로그를 audit_logs 테이블에 기록한다.
