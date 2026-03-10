# Requirements Document — SPEC-09 물품대 (미수금/미지급금)

## Introduction

솔토 ERP 시스템의 물품대(미수금/미지급금) 관리 모듈을 구축한다. 물품대는 업체별 미수금(Receivable)과 미지급금(Payable)을 추적하는 경리팀 핵심 장부로, B&S 확정(APPROVED) 시 물품대 레코드가 자동 생성된다. 매출(Selling) 건은 미수금(RECEIVABLE)으로, 매입(Buying) 건은 미지급금(PAYABLE)으로 분류된다. 업체별 잔액 현황, 거래 내역(입출금 이력), 연체 목록(만기일 초과 건 빨간색 강조), 연체 알림(자동 이메일+인앱), 입금 확인→미수금 차감, 출금 처리→미지급금 차감, 환율 관리(USD/KRW 자동 환산), 월말 마감(업체별 잔액 확정), 물품대 장부 Excel 내보내기를 포함한다. MK와 코치는 지불 기간이 다르므로 브랜드 구분이 필수이며, 개인 솔토/법인 솔토 이중 구조를 지원한다.

### 선행 의존

- SPEC-05 (B&S 장부): buying_selling 테이블, B&S 확정(APPROVED) 이벤트, exchange_rates 테이블
- 기존 DB 스키마: suppliers, shipments, shipment_lines, order_lines 테이블

### 설계 원칙

- 최소 오버헤드: B&S 확정 시 물품대 자동 생성, 담당자는 입금/출금 확인만 수행
- CEO 보고: "돈 남는지 안 남는지만 알면 됨" — 업체별 잔액 현황을 한눈에 파악
- 단일 소스: B&S 데이터가 물품대의 유일한 데이터 소스. 별도 입력 없음
- 브랜드 구분: MK와 코치는 지불 기간이 다르므로 브랜드별 필터/집계 필수
- 이중 구조: 개인 솔토 / 법인 솔토 각각 별도 물품대 관리

## Glossary

- **System**: 솔토 ERP 웹 애플리케이션 (Next.js 14+ App Router 기반)
- **AP_Module**: 물품대 레코드 자동 생성, 입출금 처리, 잔액 현황, 연체 관리, 월말 마감, Excel 내보내기를 관리하는 모듈 (Q-01~Q-10)
- **AP_Record**: 물품대 개별 레코드. accounts_payable 테이블에 저장. B&S 확정 건 단위로 미수금 또는 미지급금을 기록
- **Transaction_Type**: 물품대 거래 유형. RECEIVABLE(미수금, 매출 기반) 또는 PAYABLE(미지급금, 매입 기반)
- **AP_Status**: 물품대 상태. OPEN(미결), PARTIAL(부분 결제), PAID(완결), OVERDUE(연체)
- **BS_Record**: B&S 장부의 개별 레코드. buying_selling 테이블에 저장 (SPEC-05에서 생성)
- **Supplier**: 거래 업체. suppliers 테이블에 저장
- **Exchange_Rate**: 환율 레코드. exchange_rates 테이블에 저장 (SPEC-05에서 생성)
- **Due_Date**: 만기일. 물품대 레코드의 결제 기한
- **Paid_Amount**: 결제 금액. 입금 또는 출금으로 차감된 누적 금액
- **Balance**: 잔액. amount - paid_amount로 계산되는 미결 금액
- **Monthly_Closing**: 월말 마감. 특정 월의 업체별 잔액을 확정하는 프로세스
- **Payment_Record**: 입출금 이력 레코드. payment_records 테이블에 저장. 개별 입금/출금 건을 기록
- **Overdue**: 연체. 현재 날짜가 due_date를 초과하고 status가 PAID가 아닌 상태
- **Entity_Type**: 법인 구분. PERSONAL(개인 솔토) 또는 CORPORATE(법인 솔토)
- **Accounting_User**: 경리팀 담당자 역할 (role = 'accounting')
- **Executive_User**: CEO/경영진 역할 (role = 'executive')
- **Admin_User**: 시스템 관리자 역할 (role = 'admin')
- **Confirmation_Dialog**: 중요 데이터 변경 전 사용자 의사를 확인하는 모달 다이얼로그
- **Excel_Generator**: SheetJS(xlsx) 라이브러리. 물품대 장부 Excel 생성에 사용

## Requirements

### Requirement 1: DB 스키마 — accounts_payable 테이블 (Q-10)

**User Story:** 개발자로서, 업체별 미수금/미지급금 데이터를 저장하는 accounts_payable 테이블을 생성하여, 물품대 관리의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL accounts_payable 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), supplier_id(UUID FK→suppliers NOT NULL), transaction_type(VARCHAR 10 NOT NULL, CHECK RECEIVABLE/PAYABLE), shipment_id(UUID FK→shipments), bs_id(UUID FK→buying_selling NOT NULL), brand(VARCHAR 10 NOT NULL, CHECK MK/COACH/KS), entity_type(VARCHAR 15, CHECK PERSONAL/CORPORATE), amount(DECIMAL 15,2 NOT NULL), currency(VARCHAR 3 DEFAULT 'USD'), exchange_rate(DECIMAL 10,4), amount_krw(DECIMAL 15,0), due_date(DATE), paid_date(DATE), paid_amount(DECIMAL 15,2 DEFAULT 0), status(VARCHAR 10 DEFAULT 'OPEN', CHECK OPEN/PARTIAL/PAID/OVERDUE), notes(TEXT), created_at(TIMESTAMPTZ DEFAULT now()), updated_at(TIMESTAMPTZ DEFAULT now()), created_by(UUID FK→auth.users), updated_by(UUID FK→auth.users), deleted_at(TIMESTAMPTZ).
2. THE System SHALL accounts_payable 테이블에 supplier_id, transaction_type, bs_id, brand, entity_type, status, due_date 컬럼에 인덱스를 생성한다.
3. THE System SHALL accounts_payable 테이블에 bs_id + transaction_type 복합 유니크 제약 조건을 설정하여 동일 B&S에서 같은 거래 유형의 물품대가 중복 생성되지 않도록 한다.
4. THE System SHALL accounts_payable 테이블에 RLS 정책을 적용하여, accounting과 admin 역할은 CRUD 접근하고, executive 역할은 읽기 접근하며, 나머지 역할은 접근을 차단한다.
5. THE System SHALL accounts_payable 테이블에 audit_logs 트리거를 연결하여 INSERT/UPDATE/DELETE 시 변경 이력을 기록한다.

### Requirement 2: DB 스키마 — payment_records 테이블

**User Story:** 개발자로서, 개별 입금/출금 이력을 저장하는 payment_records 테이블을 생성하여, 물품대 입출금 추적의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL payment_records 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), ap_id(UUID FK→accounts_payable ON DELETE CASCADE NOT NULL), payment_type(VARCHAR 10 NOT NULL, CHECK DEPOSIT/WITHDRAWAL), amount(DECIMAL 15,2 NOT NULL), currency(VARCHAR 3 DEFAULT 'USD'), exchange_rate(DECIMAL 10,4), amount_krw(DECIMAL 15,0), payment_date(DATE NOT NULL), payment_method(VARCHAR 20, CHECK BANK_TRANSFER/CASH/OTHER), reference_number(VARCHAR 100), notes(TEXT), created_at(TIMESTAMPTZ DEFAULT now()), created_by(UUID FK→auth.users).
2. THE System SHALL payment_records 테이블에 ap_id 인덱스를 생성한다.
3. THE System SHALL payment_records 테이블에 payment_date 인덱스를 생성한다.

### Requirement 3: DB 스키마 — monthly_closings 테이블 (Q-09)

**User Story:** 개발자로서, 월말 마감 이력을 저장하는 monthly_closings 테이블을 생성하여, 업체별 월별 잔액 확정의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL monthly_closings 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), closing_year(INTEGER NOT NULL), closing_month(INTEGER NOT NULL, CHECK 1~12), supplier_id(UUID FK→suppliers NOT NULL), entity_type(VARCHAR 15, CHECK PERSONAL/CORPORATE), receivable_balance(DECIMAL 15,2 DEFAULT 0), payable_balance(DECIMAL 15,2 DEFAULT 0), receivable_balance_krw(DECIMAL 15,0 DEFAULT 0), payable_balance_krw(DECIMAL 15,0 DEFAULT 0), is_confirmed(BOOLEAN DEFAULT false), confirmed_by(UUID FK→auth.users), confirmed_at(TIMESTAMPTZ), notes(TEXT), created_at(TIMESTAMPTZ DEFAULT now()), created_by(UUID FK→auth.users).
2. THE System SHALL monthly_closings 테이블에 closing_year + closing_month + supplier_id + entity_type 복합 유니크 제약 조건을 설정하여 동일 월에 같은 업체의 마감이 중복되지 않도록 한다.
3. THE System SHALL monthly_closings 테이블에 closing_year, closing_month, supplier_id 컬럼에 인덱스를 생성한다.

### Requirement 4: B&S 확정 시 물품대 자동 생성 (Q-01)

**User Story:** 경리팀 담당자로서, B&S가 최종 승인(APPROVED)되면 물품대 레코드가 자동으로 생성되어, 수동 장부 작성 없이 미수금/미지급금을 추적하고 싶다.

#### Acceptance Criteria

1. WHEN BS_Record의 approval_status가 APPROVED로 변경되면, THE AP_Module SHALL 해당 BS_Record의 selling_amount를 기반으로 미수금(RECEIVABLE) AP_Record 1건을 자동 생성한다.
2. WHEN BS_Record의 approval_status가 APPROVED로 변경되면, THE AP_Module SHALL 해당 BS_Record의 buying_amount를 기반으로 미지급금(PAYABLE) AP_Record 1건을 자동 생성한다.
3. THE AP_Module SHALL AP_Record 생성 시 BS_Record의 supplier_name으로 suppliers 테이블에서 supplier_id를 매칭하여 저장한다.
4. THE AP_Module SHALL AP_Record 생성 시 BS_Record의 brand, entity_type, shipment_id, currency 정보를 그대로 복사한다.
5. WHEN BS_Record의 currency가 USD이면, THE AP_Module SHALL BS_Record에 적용된 exchange_rate를 사용하여 amount_krw를 자동 계산한다.
6. WHEN BS_Record의 currency가 KRW이면, THE AP_Module SHALL amount를 그대로 amount_krw로 사용한다.
7. THE AP_Module SHALL AP_Record 생성 시 status를 OPEN으로, paid_amount를 0으로 설정한다.
8. THE AP_Module SHALL AP_Record 자동 생성을 B&S 승인과 동일한 데이터베이스 트랜잭션 내에서 실행하여, 부분 실패 시 전체 롤백한다.
9. IF 동일 BS_Record에서 이미 AP_Record가 생성된 경우, THEN THE AP_Module SHALL 중복 생성을 방지하고 "이미 물품대가 생성된 B&S입니다" 메시지를 로그에 기록한다.
10. THE AP_Module SHALL AP_Record 생성 시 due_date를 브랜드별 기본 지불 기간에 따라 자동 설정한다 (MK: B&S 처리일 + 60일, COACH: B&S 처리일 + 45일, KS: B&S 처리일 + 30일).

### Requirement 5: 업체별 잔액 현황 화면 (Q-02)

**User Story:** 경리팀 담당자 및 경영진으로서, 업체별 미수금/미지급금 잔액을 한눈에 파악하여, 자금 현황을 관리하고 싶다.

#### Acceptance Criteria

1. THE AP_Module SHALL 업체별 잔액 현황 화면을 제공하고, 각 업체의 미수금 잔액 합계, 미지급금 잔액 합계, 순잔액(미수금 - 미지급금)을 표시한다.
2. THE AP_Module SHALL 잔액 현황에 다음 컬럼을 포함한다: 업체명, 브랜드, 법인 구분, 미수금 잔액(USD), 미수금 잔액(KRW), 미지급금 잔액(USD), 미지급금 잔액(KRW), 순잔액(KRW), 연체 건수.
3. THE AP_Module SHALL 잔액 현황에 필터를 제공한다: 브랜드(MK/COACH/KS), 법인 구분(개인/법인), 거래 유형(미수금/미지급금/전체), 업체명 텍스트 검색.
4. THE AP_Module SHALL 잔액 현황 상단에 전체 미수금 총액, 전체 미지급금 총액, 전체 순잔액 요약 카드를 표시한다.
5. THE AP_Module SHALL 잔액 현황에서 연체 건이 있는 업체를 빨간색 배경으로 강조 표시한다.
6. WHEN 사용자가 업체 행을 클릭하면, THE AP_Module SHALL 해당 업체의 거래 내역 화면으로 이동한다.
7. THE AP_Module SHALL 잔액 현황에 컬럼별 오름차순/내림차순 정렬 기능을 제공한다.
8. THE AP_Module SHALL 잔액을 계산할 때 deleted_at이 NULL인 AP_Record만 포함하고, status가 PAID인 건은 잔액에서 제외한다.

### Requirement 6: 거래 내역 화면 (Q-03)

**User Story:** 경리팀 담당자로서, 업체별 입출금 이력을 상세 조회하여, 개별 거래의 결제 진행 상황을 파악하고 싶다.

#### Acceptance Criteria

1. THE AP_Module SHALL 거래 내역 화면을 제공하고, 선택된 업체의 모든 AP_Record를 시간순으로 표시한다.
2. THE AP_Module SHALL 거래 내역에 다음 컬럼을 포함한다: 거래일(B&S 처리일), 거래 유형(미수금/미지급금), 브랜드, B&S 번호, 선적 번호, 금액, 통화, 원화 환산액, 결제 금액, 잔액, 만기일, 상태.
3. THE AP_Module SHALL 거래 내역에 상태별 색상 배지를 표시한다: OPEN=파란색, PARTIAL=노란색, PAID=초록색, OVERDUE=빨간색.
4. THE AP_Module SHALL 거래 내역에 기간(시작일~종료일), 거래 유형(미수금/미지급금), 상태(OPEN/PARTIAL/PAID/OVERDUE) 필터를 제공한다.
5. WHEN 사용자가 거래 행을 클릭하면, THE AP_Module SHALL 해당 거래의 상세 정보와 입출금 이력(Payment_Record 목록)을 표시한다.
6. THE AP_Module SHALL 거래 내역 하단에 현재 필터 조건에 해당하는 총 금액, 총 결제 금액, 총 잔액 합계를 표시한다.
7. THE AP_Module SHALL 거래 내역에 페이지네이션(페이지당 20/50/100건 선택)을 제공한다.

### Requirement 7: 입금 확인 및 미수금 차감 (Q-07)

**User Story:** 경리팀 담당자로서, 거래처로부터 입금을 확인하고 미수금을 차감하여, 정확한 미수금 잔액을 유지하고 싶다.

#### Acceptance Criteria

1. THE AP_Module SHALL RECEIVABLE 유형의 AP_Record 상세 화면에 "입금 확인" 버튼을 제공한다.
2. WHEN Accounting_User가 "입금 확인" 버튼을 클릭하면, THE AP_Module SHALL 입금 정보 입력 폼을 표시한다: 입금 금액, 입금일, 결제 수단(은행 이체/현금/기타), 참조 번호, 메모.
3. WHEN Accounting_User가 입금 정보를 저장하면, THE AP_Module SHALL payment_records 테이블에 DEPOSIT 유형 레코드를 생성하고, AP_Record의 paid_amount를 누적 합산한다.
4. WHEN 입금 후 paid_amount가 amount와 동일하면, THE AP_Module SHALL AP_Record의 status를 PAID로 변경하고 paid_date를 기록한다.
5. WHEN 입금 후 paid_amount가 0보다 크고 amount보다 작으면, THE AP_Module SHALL AP_Record의 status를 PARTIAL로 변경한다.
6. IF 입금 금액이 AP_Record의 잔액(amount - paid_amount)을 초과하면, THEN THE AP_Module SHALL "입금 금액이 잔액을 초과합니다" 경고를 표시하고 Confirmation_Dialog로 진행 여부를 확인한다.
7. THE AP_Module SHALL 입금 확인 처리를 단일 데이터베이스 트랜잭션 내에서 실행한다.
8. THE AP_Module SHALL 입금 이력을 거래 상세 화면에 시간순으로 표시한다.

### Requirement 8: 출금 처리 및 미지급금 차감 (Q-08)

**User Story:** 경리팀 담당자로서, 거래처에 대한 출금을 처리하고 미지급금을 차감하여, 정확한 미지급금 잔액을 유지하고 싶다.

#### Acceptance Criteria

1. THE AP_Module SHALL PAYABLE 유형의 AP_Record 상세 화면에 "출금 처리" 버튼을 제공한다.
2. WHEN Accounting_User가 "출금 처리" 버튼을 클릭하면, THE AP_Module SHALL 출금 정보 입력 폼을 표시한다: 출금 금액, 출금일, 결제 수단(은행 이체/현금/기타), 참조 번호, 메모.
3. WHEN Accounting_User가 출금 정보를 저장하면, THE AP_Module SHALL payment_records 테이블에 WITHDRAWAL 유형 레코드를 생성하고, AP_Record의 paid_amount를 누적 합산한다.
4. WHEN 출금 후 paid_amount가 amount와 동일하면, THE AP_Module SHALL AP_Record의 status를 PAID로 변경하고 paid_date를 기록한다.
5. WHEN 출금 후 paid_amount가 0보다 크고 amount보다 작으면, THE AP_Module SHALL AP_Record의 status를 PARTIAL로 변경한다.
6. IF 출금 금액이 AP_Record의 잔액(amount - paid_amount)을 초과하면, THEN THE AP_Module SHALL "출금 금액이 잔액을 초과합니다" 경고를 표시하고 Confirmation_Dialog로 진행 여부를 확인한다.
7. THE AP_Module SHALL 출금 처리를 단일 데이터베이스 트랜잭션 내에서 실행한다.
8. THE AP_Module SHALL 출금 이력을 거래 상세 화면에 시간순으로 표시한다.

### Requirement 9: 연체 목록 화면 (Q-04)

**User Story:** 경리팀 담당자로서, 만기일이 초과된 미결 건을 한눈에 파악하여, 연체 관리를 수행하고 싶다.

#### Acceptance Criteria

1. THE AP_Module SHALL 연체 목록 화면을 제공하고, 현재 날짜가 due_date를 초과하고 status가 PAID가 아닌 AP_Record를 표시한다.
2. THE AP_Module SHALL 연체 목록에 다음 컬럼을 포함한다: 업체명, 브랜드, 거래 유형, 금액, 잔액, 만기일, 연체 일수(현재 날짜 - due_date), 상태.
3. THE AP_Module SHALL 연체 목록의 모든 행을 빨간색 배경으로 강조 표시한다.
4. THE AP_Module SHALL 연체 일수가 30일 이상인 건을 진한 빨간색으로, 30일 미만인 건을 연한 빨간색으로 구분 표시한다.
5. THE AP_Module SHALL 연체 목록에 브랜드, 거래 유형, 업체명 필터를 제공한다.
6. THE AP_Module SHALL 연체 목록에 연체 일수 기준 내림차순 정렬을 기본으로 적용한다.
7. THE AP_Module SHALL 연체 목록 상단에 총 연체 건수, 총 연체 금액(미수금), 총 연체 금액(미지급금) 요약 카드를 표시한다.
8. WHEN AP_Record의 due_date가 현재 날짜를 초과하고 status가 OPEN 또는 PARTIAL이면, THE AP_Module SHALL 해당 AP_Record의 status를 OVERDUE로 자동 변경한다.

### Requirement 10: 연체 알림 (Q-05)

**User Story:** 경리팀 담당자로서, 연체 발생 시 자동으로 알림을 수신하여, 신속하게 연체 건을 처리하고 싶다.

#### Acceptance Criteria

1. WHEN AP_Record의 status가 OVERDUE로 변경되면, THE AP_Module SHALL Accounting_User에게 인앱 알림("물품대 연체: {supplier_name} / {transaction_type} / 만기일: {due_date} / 잔액: {balance}")을 생성한다.
2. WHEN AP_Record의 status가 OVERDUE로 변경되면, THE AP_Module SHALL Accounting_User에게 이메일 알림을 발송한다.
3. THE AP_Module SHALL 연체 알림을 매일 1회(오전 9시) 배치로 실행하여, 전일 대비 신규 연체 건을 일괄 알림한다.
4. WHEN 연체 일수가 30일을 초과하면, THE AP_Module SHALL Executive_User에게도 인앱 및 이메일 알림을 추가 발송한다.
5. THE AP_Module SHALL 만기일 3일 전에 Accounting_User에게 "만기 임박" 사전 알림(인앱)을 생성한다.
6. THE AP_Module SHALL 알림 이력을 조회할 수 있는 기능을 제공한다.

### Requirement 11: 환율 관리 및 자동 환산 (Q-06)

**User Story:** 경리팀 담당자로서, 물품대의 USD 금액에 환율을 적용하여 원화 환산액을 자동으로 계산하고 싶다.

#### Acceptance Criteria

1. THE AP_Module SHALL AP_Record 생성 시 BS_Record에 적용된 환율(exchange_rate)을 그대로 사용하여 amount_krw를 계산한다.
2. THE AP_Module SHALL 입금/출금 처리 시 해당 결제일 기준 환율을 exchange_rates 테이블에서 조회하여 Payment_Record의 amount_krw를 계산한다.
3. IF 결제일 기준 환율이 exchange_rates 테이블에 존재하지 않으면, THEN THE AP_Module SHALL 가장 최근 기본 환율(is_default=true)을 적용하고 "결제일 환율 미등록. 기본 환율 적용됨" 알림을 표시한다.
4. THE AP_Module SHALL 잔액 현황 화면에서 USD 금액과 KRW 환산 금액을 동시에 표시한다.
5. THE AP_Module SHALL 환율 변경 시 기존 AP_Record의 amount_krw를 소급 변경하지 않고, 생성 시점의 환율을 유지한다.

### Requirement 12: 월말 마감 (Q-09)

**User Story:** 경리팀 담당자로서, 월말에 업체별 잔액을 확정하여, 정확한 월별 재무 현황을 기록하고 싶다.

#### Acceptance Criteria

1. THE AP_Module SHALL 월말 마감 화면을 제공하고, 연도/월 선택 후 해당 월의 업체별 잔액 현황을 표시한다.
2. THE AP_Module SHALL 월말 마감 시 각 업체의 미수금 잔액 합계, 미지급금 잔액 합계, 원화 환산 잔액을 자동 계산하여 monthly_closings 테이블에 저장한다.
3. WHEN Accounting_User가 "마감 확정" 버튼을 클릭하면, THE AP_Module SHALL Confirmation_Dialog를 표시하고, 확인 시 해당 월의 모든 업체 마감 레코드의 is_confirmed를 true로 변경하고 confirmed_by와 confirmed_at을 기록한다.
4. WHILE 월말 마감이 확정(is_confirmed=true)된 상태이면, THE AP_Module SHALL 해당 월의 마감 데이터 수정을 차단하고 "마감 확정된 월입니다" 메시지를 표시한다.
5. THE AP_Module SHALL Admin_User에게 마감 확정 취소 기능을 제공하여, 오류 발생 시 마감을 해제할 수 있도록 한다.
6. THE AP_Module SHALL 월말 마감 이력을 조회할 수 있는 화면을 제공하고, 월별 마감 상태(미마감/확정)를 표시한다.
7. THE AP_Module SHALL 월말 마감 시 전월 마감 잔액과 당월 거래 내역을 비교하여 잔액 정합성을 검증한다.

### Requirement 13: 물품대 장부 Excel 내보내기 (Q-10)

**User Story:** 경리팀 담당자로서, 물품대 장부를 Excel 파일로 내보내어, 외부 보고 및 기록 보관에 활용하고 싶다.

#### Acceptance Criteria

1. THE AP_Module SHALL 업체별 잔액 현황, 거래 내역, 연체 목록 화면에 "Excel 내보내기" 버튼을 제공한다.
2. WHEN 사용자가 "Excel 내보내기" 버튼을 클릭하면, THE AP_Module SHALL 현재 화면의 필터 조건에 해당하는 데이터를 Excel(SheetJS) 파일로 생성하여 다운로드한다.
3. THE AP_Module SHALL Excel 파일에 헤더 행, 데이터 행, 합계 행을 포함하고, 통화 포맷(천 단위 구분자)을 적용한다.
4. THE AP_Module SHALL 월말 마감 데이터를 Excel로 내보내는 기능을 제공하고, 업체별 미수금/미지급금 잔액, 원화 환산액, 마감 상태를 포함한다.
5. FOR ALL 생성된 Excel 파일에 대해, Excel을 파싱하여 데이터를 추출한 후 원본 AP_Record의 합계와 비교하면 동일한 값을 포함한다 (라운드트립 속성).
6. THE AP*Module SHALL Excel 파일명에 내보내기 유형, 기간, 생성 일시를 포함한다 (예: "물품대*잔액현황\_2025-01_20250131.xlsx").

### Requirement 14: 물품대 사이드바 메뉴 통합

**User Story:** 사용자로서, 사이드바에서 물품대 관리 메뉴에 접근하여, 물품대 관련 기능을 쉽게 사용하고 싶다.

#### Acceptance Criteria

1. THE System SHALL 사이드바에 "물품대" 메뉴 그룹을 추가하고, 다음 하위 메뉴를 포함한다: 잔액 현황, 거래 내역, 연체 목록, 월말 마감.
2. THE System SHALL "물품대" 메뉴 그룹을 accounting, admin, executive 역할에 표시한다. 나머지 역할에는 "물품대" 메뉴를 숨긴다.
3. THE System SHALL "연체 목록" 메뉴 옆에 현재 연체 건수 배지를 표시한다.
4. THE System SHALL "월말 마감" 메뉴를 accounting, admin 역할에만 표시한다.

### Requirement 15: 공통 UI/UX 패턴 — 물품대 모듈

**User Story:** 사용자로서, 물품대 관리 모듈에서 일관된 UI 패턴을 통해 직관적으로 작업하고 싶다.

#### Acceptance Criteria

1. THE AP_Module SHALL 모든 데이터 변경 성공/실패 시 Toast(Sonner) 알림을 표시한다.
2. THE AP_Module SHALL 모든 결제 처리(입금 확인/출금 처리) 및 월말 마감 전에 Confirmation_Dialog를 표시한다.
3. THE AP_Module SHALL 데이터 로딩 중 Skeleton 컴포넌트로 로딩 상태를 표시한다.
4. THE AP_Module SHALL 데이터가 없을 때 빈 상태 안내 메시지를 표시한다.
5. THE AP_Module SHALL 폼 제출 및 결제 처리 중 버튼에 로딩 스피너를 표시하고 중복 제출을 방지한다.
6. THE AP_Module SHALL 한국어를 기본 UI 언어로 사용한다.
7. THE AP_Module SHALL 통화 표시에 USD($) 및 KRW(₩) 포맷을 적용하고, 천 단위 구분자를 포함한다.
8. IF 서버 에러가 발생하면, THEN THE AP_Module SHALL 에러 메시지와 재시도 버튼을 표시한다.

### Requirement 16: 물품대 데이터 권한 및 보안

**User Story:** 시스템 관리자로서, 물품대 데이터에 대한 역할별 접근 권한을 설정하여, 재무 데이터 보안을 유지하고 싶다.

#### Acceptance Criteria

1. THE System SHALL accounting 역할에게 accounts_payable, payment_records, monthly_closings 테이블에 대한 CRUD 권한을 부여한다.
2. THE System SHALL admin 역할에게 accounts_payable, payment_records, monthly_closings 테이블에 대한 전체 CRUD 권한을 부여한다.
3. THE System SHALL executive 역할에게 accounts_payable, payment_records, monthly_closings 테이블에 대한 읽기 전용 권한을 부여한다.
4. THE System SHALL shipping, mk_order, coach_order 역할의 물품대 데이터 접근을 차단한다.
5. IF 권한이 없는 사용자가 물품대 화면에 직접 URL로 접근을 시도하면, THEN THE System SHALL 403 Forbidden 응답을 반환하고 "접근 권한이 없습니다" 메시지를 표시한다.
6. THE System SHALL 물품대 레코드의 생성/수정/삭제/결제 처리 작업에 대한 감사 로그를 audit_logs 테이블에 기록한다.
7. THE System SHALL 물품대 데이터에 소프트 삭제(deleted_at)를 적용하여, 삭제된 데이터를 복구할 수 있도록 한다.
