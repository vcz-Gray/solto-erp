# Requirements Document — SPEC-03 PI 자동 생성 + 이메일 발송

## Introduction

솔토 ERP 시스템의 PI(Proforma Invoice, 견적 송장) 자동 생성 및 이메일 발송 모듈을 구축한다. 위클리 마스터(OrderLine) 데이터에서 PI 미발송 건(pi_sent=false)을 자동 필터링하고, 업체(Supplier)별로 그룹핑하여 PI 문서(PDF/Excel)를 자동 생성한다. 담당자가 미리보기로 확인한 후 Gmail API를 통해 업체에 이메일을 자동 발송하며, 발송 완료 시 pi_sent=true로 자동 업데이트한다. PI 발송 이력 관리와 재발송 기능을 포함한다.

### 선행 의존

- SPEC-01 (UI 재구축): shadcn/ui 컴포넌트 라이브러리, 레이아웃 시스템, 인증/권한 체계
- 기존 DB 스키마: order_lines(pi_sent 필드), suppliers(contact_email 필드), products, colors, seasons 테이블

### 설계 원칙

- 최소 오버헤드: 담당자는 "미리보기 → 확인 → 발송" 3단계만 수행. 문서 생성·이메일 발송·상태 업데이트는 시스템이 자동 처리
- 기존 양식 유지: 현재 엑셀 기반 PI 양식을 PDF/Excel로 그대로 재현하여 업체 혼란 최소화
- 단일 소스: OrderLine 데이터가 PI의 유일한 데이터 소스. 별도 입력 없음

## Glossary

- **System**: 솔토 ERP 웹 애플리케이션 (Next.js 14+ App Router 기반)
- **PI_Module**: PI 대상 필터링, 문서 생성, 미리보기, 이메일 발송, 이력 관리를 담당하는 모듈 (H-01~H-10)
- **PI_Document**: 업체별로 생성되는 Proforma Invoice 문서 (PDF 또는 Excel 형식)
- **PI_Record**: PI 발송 이력을 저장하는 데이터베이스 레코드 (pi_documents 테이블)
- **OrderLine**: 위클리 마스터의 개별 오더 행 (order_lines 테이블)
- **Supplier**: 수신 업체 정보 (suppliers 테이블, contact_email 포함)
- **Gmail_API**: Google Gmail API v1. PI 이메일 자동 발송에 사용
- **PDF_Renderer**: @react-pdf/renderer 라이브러리. PI PDF 문서 생성에 사용
- **Excel_Generator**: SheetJS(xlsx) 라이브러리. PI Excel 문서 생성에 사용
- **Order_User**: 오더팀 담당자 역할 (role = 'mk_order' 또는 'coach_order')
- **Admin_User**: 시스템 관리자 역할 (role = 'admin')
- **Confirmation_Dialog**: 중요 데이터 변경 전 사용자 의사를 확인하는 모달 다이얼로그

## Requirements

### Requirement 1: DB 스키마 — pi_documents 테이블

**User Story:** 개발자로서, PI 발송 이력을 저장하는 pi_documents 테이블을 생성하여, PI 생성·발송·재발송 워크플로우의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL pi_documents 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), pi_number(VARCHAR 100 UNIQUE), supplier_id(UUID FK→suppliers), season_id(UUID FK→seasons), brand(VARCHAR 10, CHECK MK/COACH/KS), document_format(VARCHAR 10, CHECK PDF/EXCEL), file_path(TEXT), total_lines(INTEGER), total_quantity(DECIMAL 12,2), total_amount(DECIMAL 15,2), currency(VARCHAR 3 DEFAULT 'USD'), payment_terms(VARCHAR 200), status(VARCHAR 20, CHECK DRAFT/CONFIRMED/SENT/RESENT), confirmed_by(UUID FK→auth.users), confirmed_at(TIMESTAMPTZ), notes(TEXT), created_at(TIMESTAMPTZ), updated_at(TIMESTAMPTZ), created_by(UUID FK→auth.users), updated_by(UUID FK→auth.users), deleted_at(TIMESTAMPTZ).
2. THE System SHALL pi_documents 테이블에 supplier_id, season_id, brand, status, created_at 컬럼에 인덱스를 생성한다.
3. THE System SHALL pi_documents 테이블에 RLS 정책을 적용하여, mk_order 역할은 brand='MK' 데이터만, coach_order 역할은 brand IN ('COACH','KS') 데이터만 접근하도록 제한한다. admin과 executive 역할은 전체 데이터에 접근할 수 있다.
4. THE System SHALL pi_documents 테이블에 audit_logs 트리거를 연결하여 INSERT/UPDATE/DELETE 시 변경 이력을 기록한다.

### Requirement 2: DB 스키마 — pi_document_lines 테이블

**User Story:** 개발자로서, PI 문서에 포함된 개별 오더 라인을 저장하는 pi_document_lines 테이블을 생성하여, PI와 OrderLine 간의 연결을 추적하고 싶다.

#### Acceptance Criteria

1. THE System SHALL pi_document_lines 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), pi_document_id(UUID FK→pi_documents ON DELETE CASCADE), order_line_id(UUID FK→order_lines), line_number(INTEGER), product_name(VARCHAR 200), color_name(VARCHAR 100), quantity(DECIMAL 12,2), unit(VARCHAR 5), unit_price(DECIMAL 10,4), line_total(DECIMAL 15,2 GENERATED ALWAYS AS (quantity \* unit_price) STORED), po_number(VARCHAR 100), delivery_date(DATE), created_at(TIMESTAMPTZ).
2. THE System SHALL pi_document_lines 테이블에 pi_document_id 인덱스를 생성한다.
3. THE System SHALL pi_document_lines 테이블에 order_line_id 인덱스를 생성한다.
4. THE System SHALL pi_document_lines 테이블에 pi_document_id + order_line_id 복합 유니크 제약 조건을 설정하여 동일 PI에 같은 OrderLine이 중복 포함되지 않도록 한다.

### Requirement 3: DB 스키마 — pi_send_logs 테이블

**User Story:** 개발자로서, PI 이메일 발송 로그를 저장하는 pi_send_logs 테이블을 생성하여, 발송 시간·수신자·상태를 추적하고 싶다.

#### Acceptance Criteria

1. THE System SHALL pi_send_logs 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), pi_document_id(UUID FK→pi_documents), recipient_email(VARCHAR 255), email_subject(VARCHAR 500), email_body_template(VARCHAR 50), gmail_message_id(VARCHAR 200), send_status(VARCHAR 20, CHECK PENDING/SENT/FAILED/BOUNCED), error_message(TEXT), sent_at(TIMESTAMPTZ), sent_by(UUID FK→auth.users), created_at(TIMESTAMPTZ).
2. THE System SHALL pi_send_logs 테이블에 pi_document_id 인덱스를 생성한다.
3. THE System SHALL pi_send_logs 테이블에 send_status 인덱스를 생성한다.

### Requirement 4: PI 대상 자동 필터링 (H-01)

**User Story:** 오더팀 담당자로서, PI 미발송 오더 라인을 자동으로 필터링하여, PI 발송이 필요한 건을 한눈에 파악하고 싶다.

#### Acceptance Criteria

1. THE PI_Module SHALL order_lines 테이블에서 pi_sent=false이고 status가 'PENDING' 또는 'PRODUCING'이며 deleted_at IS NULL인 OrderLine을 PI 대상으로 필터링한다.
2. THE PI_Module SHALL PI 대상 목록 화면을 제공하고, 필터링된 OrderLine을 supplier_name 기준으로 그룹핑하여 표시한다.
3. THE PI_Module SHALL 각 업체 그룹에 대해 오더 라인 수, 총 수량, 총 금액(selling_price × quantity 합계)을 요약 표시한다.
4. THE PI_Module SHALL PI 대상 목록에 브랜드(MK/COACH/KS) 필터와 시즌 필터를 제공한다.
5. THE PI_Module SHALL PI 대상 목록에 업체명 텍스트 검색 기능을 제공한다.
6. WHEN PI 대상 OrderLine이 존재하지 않으면, THE PI_Module SHALL "PI 발송 대상이 없습니다" 빈 상태 메시지를 표시한다.

### Requirement 5: 업체별 OrderLine 자동 그룹핑 (H-02)

**User Story:** 오더팀 담당자로서, PI 대상 오더 라인이 업체별로 자동 그룹핑되어, 업체 단위로 PI를 생성하고 싶다.

#### Acceptance Criteria

1. THE PI_Module SHALL PI 대상 OrderLine을 supplier_name과 brand 조합으로 그룹핑한다.
2. THE PI_Module SHALL 각 그룹 내에서 OrderLine을 po_number 기준으로 정렬하여 표시한다.
3. THE PI_Module SHALL 각 그룹의 확장/축소 토글을 제공하여, 그룹 내 개별 OrderLine 상세를 조회할 수 있도록 한다.
4. THE PI_Module SHALL 개별 OrderLine 상세에 다음 정보를 표시한다: PO번호, 제품명(products.canonical_name), 칼라명(colors.canonical_name), 수량, 단위, 단가(selling_price), 라인 합계, 납기일(supplier_requested_etd).
5. THE PI_Module SHALL 사용자가 그룹 내 개별 OrderLine의 체크박스를 선택/해제하여 PI에 포함할 라인을 선택할 수 있도록 한다.
6. THE PI_Module SHALL 각 그룹에 "전체 선택" 및 "전체 해제" 체크박스를 제공한다.

### Requirement 6: PI 문서 자동 생성 — PDF (H-03)

**User Story:** 오더팀 담당자로서, 선택한 업체의 오더 라인으로 PI PDF 문서를 자동 생성하여, 수동 문서 작성을 제거하고 싶다.

#### Acceptance Criteria

1. WHEN 사용자가 업체 그룹을 선택하고 "PI 생성" 버튼을 클릭하면, THE PI_Module SHALL 선택된 OrderLine을 기반으로 PI PDF 문서를 @react-pdf/renderer로 생성한다.
2. THE PI_Module SHALL PI PDF 문서에 다음 섹션을 포함한다: 솔토 회사 정보 헤더(회사명, 주소, 연락처, 로고), 수신 업체 정보(suppliers 테이블의 name, contact_name, contact_email), PI 번호, PI 발행일.
3. THE PI_Module SHALL PI PDF 문서의 오더 라인 테이블에 다음 컬럼을 포함한다: No.(순번), PO Number, Item(제품명), Color(칼라명), Quantity(수량), Unit(단위), Unit Price(단가), Amount(라인 합계).
4. THE PI_Module SHALL PI PDF 문서 하단에 결제 조건(suppliers.payment_terms 또는 기본값), 총 수량 합계, 총 금액 합계를 표시한다.
5. THE PI_Module SHALL PI 번호를 "PI-{YY}{MM}-{XXXX}" 형식으로 자동 채번한다 (예: PI-2603-0001). XXXX는 해당 월 내 순차 번호이다.
6. THE PI_Module SHALL 생성된 PI PDF 파일을 Supabase Storage의 /invoice/{year}/{month}/ 경로에 저장한다.
7. THE PI_Module SHALL pi_documents 테이블에 레코드를 생성하고, pi_document_lines 테이블에 포함된 각 OrderLine의 스냅샷을 저장한다.
8. THE PI_Module SHALL PI 생성 시 status를 'DRAFT'로 설정한다.

### Requirement 7: PI 문서 자동 생성 — Excel (H-10)

**User Story:** 오더팀 담당자로서, PI 문서를 Excel 형식으로도 생성하여, Excel을 선호하는 업체에 대응하고 싶다.

#### Acceptance Criteria

1. THE PI_Module SHALL PI 생성 시 문서 형식 선택 옵션(PDF/Excel/PDF+Excel)을 제공한다.
2. WHEN 사용자가 Excel 형식을 선택하면, THE PI_Module SHALL SheetJS(xlsx)를 사용하여 PI Excel 파일을 생성한다.
3. THE PI_Module SHALL PI Excel 파일에 PDF와 동일한 정보를 포함한다: 솔토 헤더, 수신 업체 정보, PI 번호, 발행일, 오더 라인 테이블, 결제 조건, 합계.
4. THE PI_Module SHALL PI Excel 파일을 Supabase Storage의 /invoice/{year}/{month}/ 경로에 저장한다.
5. WHEN 사용자가 "PDF+Excel" 형식을 선택하면, THE PI_Module SHALL PDF와 Excel 파일을 모두 생성하고, 이메일 발송 시 두 파일을 모두 첨부한다.

### Requirement 8: PI 미리보기 + 담당자 확인 (H-04)

**User Story:** 오더팀 담당자로서, 생성된 PI 문서를 발송 전에 미리보기하여, 내용을 확인하고 수정할 수 있도록 하고 싶다.

#### Acceptance Criteria

1. WHEN PI 문서가 생성되면(status=DRAFT), THE PI_Module SHALL PI 미리보기 화면을 자동으로 표시한다.
2. THE PI_Module SHALL PI 미리보기 화면에 PDF 뷰어(react-pdf)를 사용하여 PI 문서를 렌더링한다.
3. THE PI_Module SHALL PI 미리보기 화면 우측에 PI 요약 정보를 표시한다: PI 번호, 업체명, 브랜드, 시즌, 오더 라인 수, 총 수량, 총 금액, 결제 조건.
4. THE PI_Module SHALL PI 미리보기 화면에 "확인 및 발송", "수정", "취소" 버튼을 제공한다.
5. WHEN 사용자가 "수정" 버튼을 클릭하면, THE PI_Module SHALL PI에 포함된 오더 라인 목록을 편집 가능한 테이블로 표시하여, 라인 제거 또는 수량/단가 조정을 할 수 있도록 한다.
6. WHEN 사용자가 수정 후 "재생성" 버튼을 클릭하면, THE PI_Module SHALL 수정된 데이터로 PI 문서를 재생성하고 미리보기를 갱신한다.
7. WHEN 사용자가 "확인 및 발송" 버튼을 클릭하면, THE PI_Module SHALL Confirmation_Dialog를 표시하고, 확인 시 PI status를 'CONFIRMED'로 업데이트하고 이메일 발송 프로세스를 시작한다.
8. WHEN 사용자가 "취소" 버튼을 클릭하면, THE PI_Module SHALL Confirmation_Dialog를 표시하고, 확인 시 PI 레코드를 soft delete(deleted_at 설정)한다.

### Requirement 9: Gmail API 이메일 자동 발송 (H-05)

**User Story:** 오더팀 담당자로서, 확인된 PI를 Gmail API를 통해 업체에 자동 발송하여, 수동 이메일 작성을 제거하고 싶다.

#### Acceptance Criteria

1. WHEN PI status가 'CONFIRMED'로 변경되면, THE PI_Module SHALL Gmail API를 사용하여 PI 이메일을 자동 발송한다.
2. THE PI_Module SHALL 이메일 수신자를 suppliers 테이블의 contact_email에서 가져온다.
3. IF supplier의 contact_email이 NULL이거나 빈 값이면, THEN THE PI_Module SHALL 이메일 발송을 중단하고 "수신자 이메일이 등록되지 않았습니다. 업체 마스터에서 이메일을 등록해주세요" 오류 메시지를 표시한다.
4. THE PI_Module SHALL 이메일 제목을 "[SOLTO] PI - {supplier_name} / {season_code} / {YYYY-MM-DD}" 형식으로 생성한다.
5. THE PI_Module SHALL 이메일 본문을 영어 기본 템플릿으로 생성한다. 본문에는 인사말, PI 번호, 오더 요약(총 라인 수, 총 금액), 결제 조건, 문의 연락처를 포함한다.
6. THE PI_Module SHALL 생성된 PI 파일(PDF 및/또는 Excel)을 이메일에 첨부한다.
7. THE PI_Module SHALL 이메일 발송 결과를 pi_send_logs 테이블에 기록한다: 수신자 이메일, 제목, Gmail 메시지 ID, 발송 상태, 발송 시각, 발송자.
8. IF Gmail API 호출이 실패하면, THEN THE PI_Module SHALL 3회까지 재시도하고, 최종 실패 시 pi_send_logs에 send_status='FAILED'와 error_message를 기록하고 담당자에게 Toast 알림으로 실패를 통보한다.
9. WHEN 이메일 발송이 성공하면, THE PI_Module SHALL pi_documents의 status를 'SENT'로 업데이트한다.

### Requirement 10: pi_sent 자동 업데이트 (H-06)

**User Story:** 오더팀 담당자로서, PI 발송 완료 시 해당 오더 라인의 pi_sent 상태가 자동으로 업데이트되어, 중복 발송을 방지하고 싶다.

#### Acceptance Criteria

1. WHEN PI 이메일 발송이 성공하면(pi_send_logs.send_status='SENT'), THE PI_Module SHALL pi_document_lines에 연결된 모든 order_lines의 pi_sent를 true로 업데이트한다.
2. THE PI_Module SHALL pi_sent 업데이트를 단일 트랜잭션으로 처리하여, 부분 업데이트를 방지한다.
3. IF pi_sent 업데이트 중 오류가 발생하면, THEN THE PI_Module SHALL 트랜잭션을 롤백하고, 오류를 기록하며, 담당자에게 "PI 발송은 완료되었으나 상태 업데이트에 실패했습니다. 관리자에게 문의하세요" 알림을 표시한다.
4. THE PI_Module SHALL pi_sent가 true로 업데이트된 OrderLine을 PI 대상 목록에서 자동으로 제외한다.

### Requirement 11: PI 이력 목록 (H-07)

**User Story:** 오더팀 담당자로서, 발송된 PI 이력을 조회하여, 과거 PI 발송 현황을 확인하고 싶다.

#### Acceptance Criteria

1. THE PI_Module SHALL PI 이력 목록 화면을 제공하고, pi_documents 테이블의 레코드를 shadcn/ui Table 컴포넌트로 표시한다.
2. THE PI_Module SHALL PI 이력 목록에 다음 컬럼을 포함한다: PI 번호, 업체명, 브랜드, 시즌, 발행일, 오더 라인 수, 총 금액, 통화, 문서 형식(PDF/Excel), 상태(DRAFT/CONFIRMED/SENT/RESENT).
3. THE PI_Module SHALL PI 이력 목록에 필터를 제공한다: 상태, 업체, 브랜드, 시즌, 발행일 범위.
4. THE PI_Module SHALL PI 이력 목록에 PI 번호 및 업체명 텍스트 검색 기능을 제공한다.
5. THE PI_Module SHALL PI 이력 목록에 컬럼별 오름차순/내림차순 정렬 기능을 제공한다.
6. THE PI_Module SHALL PI 이력 목록에 페이지네이션(페이지당 20/50/100건 선택)을 제공한다.
7. THE PI_Module SHALL 각 PI 행에 상태별 색상 배지를 표시한다: DRAFT=회색, CONFIRMED=노란색, SENT=초록색, RESENT=파란색.
8. WHEN 사용자가 PI 행을 클릭하면, THE PI_Module SHALL PI 상세 화면으로 이동한다.

### Requirement 12: PI 상세 화면

**User Story:** 오더팀 담당자로서, PI의 헤더 정보, 포함된 오더 라인, 발송 로그를 상세 조회하여, PI 처리 이력을 확인하고 싶다.

#### Acceptance Criteria

1. THE PI_Module SHALL PI 상세 화면 상단에 PI 헤더 정보를 shadcn/ui Card로 표시한다: PI 번호, 업체명, 브랜드, 시즌, 발행일, 총 라인 수, 총 수량, 총 금액, 통화, 결제 조건, 문서 형식, 상태, 확인자, 확인일.
2. THE PI_Module SHALL PI 상세 화면에 포함된 오더 라인 목록을 Table로 표시한다: 순번, PO번호, 제품명, 칼라명, 수량, 단위, 단가, 라인 합계, 납기일.
3. THE PI_Module SHALL PI 상세 화면에 "PI 문서 보기" 버튼을 제공하고, 클릭 시 Supabase Storage에서 PI 파일을 로드하여 미리보기를 표시한다.
4. THE PI_Module SHALL PI 상세 화면에 "PI 다운로드" 버튼을 제공하여 PI 파일(PDF/Excel)을 다운로드할 수 있도록 한다.
5. THE PI_Module SHALL PI 상세 화면에 발송 로그 탭을 제공하고, pi_send_logs의 이력을 시간순으로 표시한다: 수신자 이메일, 발송 상태, 발송 시각, 발송자, 오류 메시지(실패 시).
6. WHEN PI 상태가 'SENT' 또는 'RESENT'이면, THE PI_Module SHALL "재발송" 버튼을 표시한다.

### Requirement 13: PI 재발송 (H-08)

**User Story:** 오더팀 담당자로서, 기존 PI를 수정하거나 동일 내용으로 재발송하여, 업체 요청이나 오류 수정에 대응하고 싶다.

#### Acceptance Criteria

1. WHEN 사용자가 PI 상세 화면에서 "재발송" 버튼을 클릭하면, THE PI_Module SHALL 재발송 옵션을 제공한다: "동일 내용 재발송" 또는 "수정 후 재발송".
2. WHEN 사용자가 "동일 내용 재발송"을 선택하면, THE PI_Module SHALL 기존 PI 파일을 그대로 사용하여 이메일을 재발송한다.
3. WHEN 사용자가 "수정 후 재발송"을 선택하면, THE PI_Module SHALL PI에 포함된 오더 라인 목록을 편집 가능한 테이블로 표시하여, 라인 추가/제거 또는 수량/단가 조정을 할 수 있도록 한다.
4. WHEN 사용자가 수정을 완료하고 "재생성 및 발송" 버튼을 클릭하면, THE PI_Module SHALL 수정된 데이터로 PI 문서를 재생성하고, 미리보기를 표시한 후 확인 시 이메일을 발송한다.
5. THE PI_Module SHALL 재발송 시 pi_documents의 status를 'RESENT'로 업데이트한다.
6. THE PI_Module SHALL 재발송 이메일의 제목에 "(Revised)" 접미사를 추가한다: "[SOLTO] PI - {supplier_name} / {season_code} / {date} (Revised)".
7. THE PI_Module SHALL 재발송 시 새로운 pi_send_logs 레코드를 생성하여 발송 이력을 추적한다.

### Requirement 14: PI 발송 로그 (H-09)

**User Story:** 오더팀 담당자로서, PI 이메일 발송 로그를 조회하여, 발송 성공/실패 현황을 모니터링하고 싶다.

#### Acceptance Criteria

1. THE PI_Module SHALL PI 발송 로그 화면을 제공하고, pi_send_logs 테이블의 레코드를 Table로 표시한다.
2. THE PI_Module SHALL 발송 로그에 다음 컬럼을 포함한다: PI 번호(pi_documents 조인), 업체명, 수신자 이메일, 발송 상태, 발송 시각, 발송자, 오류 메시지.
3. THE PI_Module SHALL 발송 로그에 상태별 필터를 제공한다: SENT, FAILED, 전체.
4. THE PI_Module SHALL 발송 로그에 발송일 범위 필터를 제공한다.
5. THE PI_Module SHALL 발송 실패(FAILED) 건에 대해 "재시도" 버튼을 제공하고, 클릭 시 해당 PI의 이메일 발송을 재시도한다.
6. THE PI_Module SHALL 각 발송 로그 행에 상태별 색상 배지를 표시한다: SENT=초록색, FAILED=빨간색, PENDING=노란색.

### Requirement 15: PI 사이드바 메뉴 통합

**User Story:** 사용자로서, 사이드바에서 PI 관리 메뉴에 접근하여, PI 관련 기능을 쉽게 사용하고 싶다.

#### Acceptance Criteria

1. THE System SHALL Layout_Module의 사이드바에 "PI 관리" 메뉴 그룹을 추가하고, 다음 하위 메뉴를 포함한다: PI 대상 목록, PI 이력, 발송 로그.
2. THE System SHALL "PI 관리" 메뉴 그룹을 mk_order, coach_order, admin 역할에만 표시한다. executive, shipping, accounting 역할에는 읽기 전용으로 PI 이력 메뉴만 표시한다.
3. THE System SHALL PI 대상 목록 메뉴 옆에 PI 미발송 건수(pi_sent=false인 OrderLine의 업체 그룹 수) 배지를 표시한다.

### Requirement 16: 공통 UI/UX 패턴 — PI 모듈

**User Story:** 사용자로서, PI 관리 모듈에서 일관된 UI 패턴을 통해 직관적으로 작업하고 싶다.

#### Acceptance Criteria

1. THE PI_Module SHALL 모든 데이터 변경 성공/실패 시 Toast(Sonner) 알림을 표시한다.
2. THE PI_Module SHALL 모든 삭제 및 상태 변경(확인/발송/재발송) 전에 Confirmation_Dialog를 표시한다.
3. THE PI_Module SHALL 데이터 로딩 중 Skeleton 컴포넌트로 로딩 상태를 표시한다.
4. THE PI_Module SHALL 데이터가 없을 때 빈 상태 안내 메시지를 표시한다.
5. THE PI_Module SHALL 폼 제출 및 이메일 발송 중 버튼에 로딩 스피너를 표시하고 중복 제출을 방지한다.
6. THE PI_Module SHALL 한국어를 기본 UI 언어로 사용한다.
7. THE PI_Module SHALL 통화 표시에 USD($) 포맷을 기본 적용하고, KRW(₩) 포맷도 지원한다.
8. IF 서버 에러가 발생하면, THEN THE PI_Module SHALL 에러 메시지와 재시도 버튼을 표시한다.
9. THE PI_Module SHALL PI 생성 및 발송 프로세스의 각 단계(생성 중 → 미리보기 → 발송 중 → 완료)를 진행 상태 표시기(Stepper)로 시각화한다.

### Requirement 17: PI 일괄 생성 및 발송

**User Story:** 오더팀 담당자로서, 여러 업체의 PI를 한 번에 생성하고 일괄 발송하여, 반복 작업을 줄이고 싶다.

#### Acceptance Criteria

1. THE PI_Module SHALL PI 대상 목록 화면에서 여러 업체 그룹을 동시에 선택할 수 있는 체크박스를 제공한다.
2. WHEN 사용자가 여러 업체를 선택하고 "일괄 PI 생성" 버튼을 클릭하면, THE PI_Module SHALL 선택된 각 업체에 대해 개별 PI 문서를 생성한다.
3. THE PI_Module SHALL 일괄 생성 결과를 요약 화면으로 표시한다: 업체별 PI 번호, 라인 수, 총 금액, 생성 상태.
4. THE PI_Module SHALL 일괄 생성된 PI에 대해 "전체 미리보기" 기능을 제공하여, 각 PI를 순차적으로 확인할 수 있도록 한다.
5. WHEN 사용자가 "일괄 발송" 버튼을 클릭하면, THE System SHALL Confirmation_Dialog를 표시하고, 확인 시 모든 CONFIRMED 상태의 PI를 순차적으로 이메일 발송한다.
6. THE PI_Module SHALL 일괄 발송 진행 상황을 실시간으로 표시한다: 전체 건수, 완료 건수, 실패 건수, 진행률 바.
7. IF 일괄 발송 중 개별 PI 발송이 실패하면, THEN THE PI_Module SHALL 해당 건을 건너뛰고 나머지를 계속 발송하며, 완료 후 실패 건 목록을 표시한다.
