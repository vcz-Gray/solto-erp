# Requirements Document — SPEC-08 데일리 리포트 + Projection 비교

## Introduction

솔토 ERP 시스템의 데일리 리포트 자동 생성·발송 모듈(모듈 O)과 Projection 비교 모듈(모듈 P)을 구축한다. 데일리 리포트는 매일 18:00 KST에 당일 변동 데이터(신규 수주, 수량 변동, 출고 완료, 취소 건)를 자동 집계하여 HTML 이메일 + Excel 첨부 형태로 CEO·베트남팀에 발송한다. MK 리포트와 Coach 리포트를 브랜드별로 분리 생성하며, 리포트 이력 관리·미리보기·수동 발송·설정 커스터마이징을 지원한다. Projection 비교 모듈은 바이어 가오더(Projection) 대비 실제 PO 수량을 업체별·아이템별·칼라별로 비교하는 테이블을 제공하며, 색상 코딩과 차이 요약으로 과부족을 시각화한다. Projection 데이터는 Excel 가져오기/내보내기를 지원한다.

### 선행 의존

- SPEC-02 (PO 관리): purchase_orders, order_lines 테이블, PO 파싱 파이프라인
- SPEC-01 (UI 재구축): shadcn/ui 컴포넌트 라이브러리, 레이아웃 시스템, 인증/권한 체계
- 기존 DB 스키마: order_lines, products, colors, suppliers, seasons 테이블

### 설계 원칙

- 자동화 우선: 스케줄러가 매일 자동으로 리포트를 생성·발송하며, 담당자 개입 없이 운영
- 기존 양식 유지: 현재 엑셀 기반 리포트·Projection 비교 양식을 웹 UI로 재현하여 사용자 혼란 최소화
- 단일 소스: OrderLine 데이터가 리포트와 Projection 비교의 유일한 데이터 소스

## Glossary

- **System**: 솔토 ERP 웹 애플리케이션 (Next.js 14+ App Router 기반)
- **Report_Module**: 데일리 리포트 생성·발송·이력 관리를 담당하는 모듈 (O-01~O-08)
- **Projection_Module**: Projection 비교 테이블·색상 코딩·차이 요약·Excel 가져오기/내보내기를 담당하는 모듈 (P-01~P-08)
- **Daily_Report**: 당일 변동 데이터를 집계하여 생성되는 리포트 (HTML 이메일 + Excel 첨부)
- **Report_Record**: 리포트 생성·발송 이력을 저장하는 데이터베이스 레코드 (daily_reports 테이블)
- **Report_Snapshot**: 리포트 생성 시점의 집계 데이터 스냅샷 (daily_report_snapshots 테이블)
- **Projection**: 바이어 가오더(예상 주문) 수량 데이터. 실제 PO와 비교하는 기준값
- **Projection_Record**: Projection 데이터를 저장하는 데이터베이스 레코드 (projections 테이블)
- **OrderLine**: 위클리 마스터의 개별 오더 행 (order_lines 테이블)
- **Scheduler**: Supabase Edge Function 또는 Vercel Cron으로 구현되는 자동 실행 스케줄러
- **Gmail_API**: Google Gmail API v1. 리포트 이메일 자동 발송에 사용
- **Excel_Generator**: SheetJS(xlsx) 라이브러리. 리포트 Excel 첨부 및 Projection Excel 가져오기/내보내기에 사용
- **Recharts**: React 차트 라이브러리. 리포트 시각화에 사용
- **TanStack_Table**: TanStack Table v8 라이브러리. Projection 비교 테이블에 사용
- **Admin_User**: 시스템 관리자 역할 (role = 'admin')
- **Executive_User**: CEO/경영진 역할 (role = 'executive'). 리포트 수신 및 Projection 조회
- **MK_Order_User**: MK 오더팀 담당자 역할 (role = 'mk_order')
- **Coach_Order_User**: 코치 오더팀 담당자 역할 (role = 'coach_order')
- **Confirmation_Dialog**: 중요 데이터 변경 전 사용자 의사를 확인하는 모달 다이얼로그

## Requirements

### Requirement 1: DB 스키마 — daily_reports 테이블

**User Story:** 개발자로서, 데일리 리포트 생성·발송 이력을 저장하는 daily_reports 테이블을 생성하여, 리포트 관리 워크플로우의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL daily_reports 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), report_date(DATE NOT NULL), report_type(VARCHAR 20, CHECK MK_DAILY/COACH_DAILY), brand(VARCHAR 10, CHECK MK/COACH/KS), season_id(UUID FK→seasons), html_content(TEXT), excel_file_path(TEXT), summary_json(JSONB), status(VARCHAR 20, CHECK DRAFT/GENERATED/SENT/FAILED), generated_at(TIMESTAMPTZ), sent_at(TIMESTAMPTZ), trigger_type(VARCHAR 20, CHECK SCHEDULED/MANUAL), triggered_by(UUID FK→auth.users), notes(TEXT), created_at(TIMESTAMPTZ DEFAULT now()), updated_at(TIMESTAMPTZ DEFAULT now()), deleted_at(TIMESTAMPTZ).
2. THE System SHALL daily_reports 테이블에 report_date + report_type 복합 유니크 제약 조건을 설정하여 동일 날짜에 같은 유형의 리포트가 중복 생성되지 않도록 한다 (deleted_at IS NULL 조건부).
3. THE System SHALL daily_reports 테이블에 report_date, report_type, brand, status 컬럼에 인덱스를 생성한다.
4. THE System SHALL daily_reports 테이블에 RLS 정책을 적용하여, mk_order 역할은 report_type='MK_DAILY' 데이터만, coach_order 역할은 report_type='COACH_DAILY' 데이터만 접근하도록 제한한다. admin과 executive 역할은 전체 데이터에 접근할 수 있다.

### Requirement 2: DB 스키마 — daily_report_snapshots 테이블

**User Story:** 개발자로서, 리포트 생성 시점의 변동 데이터 스냅샷을 저장하는 daily_report_snapshots 테이블을 생성하여, 리포트 데이터의 정확한 이력을 보존하고 싶다.

#### Acceptance Criteria

1. THE System SHALL daily_report_snapshots 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), daily_report_id(UUID FK→daily_reports ON DELETE CASCADE), snapshot_type(VARCHAR 30, CHECK NEW_ORDER/QTY_CHANGE/SHIPMENT_COMPLETE/CANCELLED/SEASON_SUMMARY/OPEN_BALANCE), data_json(JSONB NOT NULL), record_count(INTEGER DEFAULT 0), created_at(TIMESTAMPTZ DEFAULT now()).
2. THE System SHALL daily_report_snapshots 테이블에 daily_report_id 인덱스를 생성한다.
3. THE System SHALL daily_report_snapshots 테이블에 snapshot_type 인덱스를 생성한다.

### Requirement 3: DB 스키마 — report_send_logs 테이블

**User Story:** 개발자로서, 리포트 이메일 발송 로그를 저장하는 report_send_logs 테이블을 생성하여, 발송 시간·수신자·상태를 추적하고 싶다.

#### Acceptance Criteria

1. THE System SHALL report_send_logs 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), daily_report_id(UUID FK→daily_reports), recipient_email(VARCHAR 255 NOT NULL), recipient_type(VARCHAR 10, CHECK TO/CC), gmail_message_id(VARCHAR 200), send_status(VARCHAR 20, CHECK PENDING/SENT/FAILED), error_message(TEXT), sent_at(TIMESTAMPTZ), created_at(TIMESTAMPTZ DEFAULT now()).
2. THE System SHALL report_send_logs 테이블에 daily_report_id 인덱스를 생성한다.
3. THE System SHALL report_send_logs 테이블에 send_status 인덱스를 생성한다.

### Requirement 4: DB 스키마 — report_settings 테이블

**User Story:** 개발자로서, 리포트 발송 시간·수신자·포함 항목을 커스터마이징할 수 있는 report_settings 테이블을 생성하여, 유연한 리포트 설정을 지원하고 싶다.

#### Acceptance Criteria

1. THE System SHALL report_settings 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), report_type(VARCHAR 20 NOT NULL, CHECK MK_DAILY/COACH_DAILY), schedule_time(TIME NOT NULL DEFAULT '18:00'), schedule_timezone(VARCHAR 50 DEFAULT 'Asia/Seoul'), is_active(BOOLEAN DEFAULT true), recipients_to(JSONB DEFAULT '[]'), recipients_cc(JSONB DEFAULT '[]'), included_sections(JSONB DEFAULT '[]'), email_subject_template(VARCHAR 500), created_at(TIMESTAMPTZ DEFAULT now()), updated_at(TIMESTAMPTZ DEFAULT now()), updated_by(UUID FK→auth.users).
2. THE System SHALL report_settings 테이블에 report_type 유니크 제약 조건을 설정한다.
3. THE System SHALL report_settings의 recipients_to와 recipients_cc JSONB 컬럼에 이메일 주소 배열을 저장한다 (예: ["ceo@solto.com", "vietnam@solto.com"]).
4. THE System SHALL report_settings의 included_sections JSONB 컬럼에 리포트에 포함할 섹션 목록을 저장한다 (예: ["new_orders", "qty_changes", "season_summary", "open_balance"]).

### Requirement 5: DB 스키마 — projections 테이블 (P-06)

**User Story:** 개발자로서, 바이어 가오더(Projection) 데이터를 저장하는 projections 테이블을 생성하여, 실제 PO와의 비교 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL projections 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), brand(VARCHAR 10 NOT NULL, CHECK MK/COACH/KS), season_id(UUID FK→seasons NOT NULL), supplier_id(UUID FK→suppliers), product_id(UUID FK→products), color_id(UUID FK→colors), projection_type(VARCHAR 20, CHECK BLANKET/ACTUAL/VMI/MTO/GAORDER), projected_quantity(DECIMAL 12,2 NOT NULL DEFAULT 0), projected_amount(DECIMAL 15,2), unit(VARCHAR 5 DEFAULT 'M'), plan_month(VARCHAR 20), plan_stage(VARCHAR 20), source_file(TEXT), notes(TEXT), created_at(TIMESTAMPTZ DEFAULT now()), updated_at(TIMESTAMPTZ DEFAULT now()), created_by(UUID FK→auth.users), updated_by(UUID FK→auth.users), deleted_at(TIMESTAMPTZ).
2. THE System SHALL projections 테이블에 brand, season_id, supplier_id, product_id, color_id 컬럼에 인덱스를 생성한다.
3. THE System SHALL projections 테이블에 brand + season_id + supplier_id + product_id + color_id + projection_type + plan_month 복합 유니크 제약 조건을 설정하여 동일 조건의 Projection이 중복되지 않도록 한다 (deleted_at IS NULL 조건부).
4. THE System SHALL projections 테이블에 RLS 정책을 적용하여, mk_order 역할은 brand='MK' 데이터만, coach_order 역할은 brand IN ('COACH','KS') 데이터만 접근하도록 제한한다. admin과 executive 역할은 전체 데이터에 접근할 수 있다.
5. THE System SHALL projections 테이블에 audit_logs 트리거를 연결하여 INSERT/UPDATE/DELETE 시 변경 이력을 기록한다.

### Requirement 6: 당일 변동 데이터 자동 집계 (O-04)

**User Story:** 시스템 관리자로서, 당일 발생한 오더 변동 데이터를 자동으로 집계하여, 정확한 데일리 리포트 데이터를 확보하고 싶다.

#### Acceptance Criteria

1. THE Report_Module SHALL order_lines 테이블에서 당일(report_date) created_at 기준 신규 생성된 OrderLine을 "신규 수주" 항목으로 집계한다.
2. THE Report_Module SHALL order_lines 테이블에서 당일 updated_at 기준 quantity가 변경된 OrderLine을 "수량 변동" 항목으로 집계하고, 변경 전후 수량 차이를 계산한다.
3. THE Report_Module SHALL order_lines 테이블에서 당일 actual_ship_date가 설정된 OrderLine을 "출고 완료" 항목으로 집계한다.
4. THE Report_Module SHALL order_lines 테이블에서 당일 status가 'CANCELLED'로 변경된 OrderLine을 "취소 건" 항목으로 집계한다.
5. THE Report_Module SHALL 각 집계 항목에 대해 건수, 총 수량, 총 금액(selling_price × quantity)을 계산한다.
6. THE Report_Module SHALL 집계 결과를 daily_report_snapshots 테이블에 snapshot_type별로 저장한다.
7. IF 당일 변동 데이터가 존재하지 않으면, THE Report_Module SHALL 빈 집계 결과를 생성하고 리포트에 "당일 변동 사항 없음" 메시지를 포함한다.

### Requirement 7: MK 데일리 리포트 생성 (O-01)

**User Story:** MK 오더팀 담당자로서, MK 브랜드의 당일 신규 수주·수량 변동·시즌별 현황·미출고 잔량을 포함하는 데일리 리포트를 자동으로 생성하여, 일일 업무 현황을 파악하고 싶다.

#### Acceptance Criteria

1. THE Report_Module SHALL MK 데일리 리포트에 다음 섹션을 포함한다: 당일 신규 수주 목록, 수량 변동 목록, 시즌별 현황 요약, 미출고 잔량(open_quantity > 0) 요약.
2. THE Report_Module SHALL "당일 신규 수주" 섹션에 각 OrderLine의 업체명, PO번호, 제품명, 칼라명, 수량, 단가, 금액을 테이블로 표시한다.
3. THE Report_Module SHALL "수량 변동" 섹션에 각 OrderLine의 업체명, PO번호, 제품명, 변경 전 수량, 변경 후 수량, 차이를 테이블로 표시한다.
4. THE Report_Module SHALL "시즌별 현황" 섹션에 각 시즌의 총 오더 수, 총 수량, 총 금액, 출고 완료율을 요약 테이블로 표시한다.
5. THE Report_Module SHALL "미출고 잔량" 섹션에 업체별 미출고 수량 합계와 금액 합계를 요약 테이블로 표시한다.
6. THE Report_Module SHALL MK 데일리 리포트를 brand='MK' OrderLine 데이터만 사용하여 생성한다.
7. THE Report_Module SHALL 리포트 생성 시 daily_reports 테이블에 report_type='MK_DAILY', status='GENERATED' 레코드를 생성한다.

### Requirement 8: Coach 데일리 리포트 생성 (O-02)

**User Story:** 코치 오더팀 담당자로서, Coach 브랜드의 FY 시즌별 변동·MK/Coach/KS 통합 현황·플랜 단계별 현황을 포함하는 데일리 리포트를 자동으로 생성하여, 일일 업무 현황을 파악하고 싶다.

#### Acceptance Criteria

1. THE Report_Module SHALL Coach 데일리 리포트에 다음 섹션을 포함한다: FY 시즌별 변동 요약, MK/Coach/KS 통합 현황, 플랜 단계별 현황, 당일 신규 수주 목록, 수량 변동 목록.
2. THE Report_Module SHALL "FY 시즌별 변동" 섹션에 각 FY 시즌(seasons.fy_code)의 전일 대비 수량 변동, 금액 변동을 요약 테이블로 표시한다.
3. THE Report_Module SHALL "MK/Coach/KS 통합 현황" 섹션에 각 브랜드의 총 오더 수, 총 수량, 총 금액, 출고 완료율을 요약 테이블로 표시한다.
4. THE Report_Module SHALL "플랜 단계별 현황" 섹션에 각 plan_stage의 오더 수, 수량, 금액을 요약 테이블로 표시한다.
5. THE Report_Module SHALL Coach 데일리 리포트를 brand IN ('COACH','KS') OrderLine 데이터를 사용하여 생성한다.
6. THE Report_Module SHALL 리포트 생성 시 daily_reports 테이블에 report_type='COACH_DAILY', status='GENERATED' 레코드를 생성한다.

### Requirement 9: 리포트 HTML 이메일 + Excel 첨부 생성 (O-05)

**User Story:** CEO/경영진으로서, 데일리 리포트를 HTML 이메일 본문과 Excel 첨부파일로 수신하여, 이메일에서 바로 요약을 확인하고 상세 데이터는 Excel로 분석하고 싶다.

#### Acceptance Criteria

1. THE Report_Module SHALL 리포트 HTML 이메일 본문을 생성하고, 반응형 HTML 테이블 레이아웃으로 각 섹션을 렌더링한다.
2. THE Report_Module SHALL HTML 이메일 본문 상단에 리포트 제목, 리포트 날짜, 생성 시각을 표시한다.
3. THE Report_Module SHALL HTML 이메일 본문에 각 섹션의 요약 수치(건수, 총 수량, 총 금액)를 강조 표시한다.
4. THE Report_Module SHALL Excel_Generator(SheetJS)를 사용하여 리포트 데이터를 Excel 파일로 생성한다.
5. THE Report_Module SHALL Excel 파일에 섹션별 시트를 생성한다: 신규 수주, 수량 변동, 시즌별 현황, 미출고 잔량(MK) 또는 FY 변동, 통합 현황, 플랜 단계별(Coach).
6. THE Report_Module SHALL 생성된 Excel 파일을 Supabase Storage의 /reports/{year}/{month}/ 경로에 저장하고, daily_reports.excel_file_path에 경로를 기록한다.
7. THE Report_Module SHALL 생성된 HTML 콘텐츠를 daily_reports.html_content에 저장한다.

### Requirement 10: 스케줄러 자동 생성 및 발송 (O-03)

**User Story:** 시스템 관리자로서, 매일 18:00 KST에 데일리 리포트가 자동으로 생성·발송되어, 수동 개입 없이 리포트가 운영되도록 하고 싶다.

#### Acceptance Criteria

1. THE Scheduler SHALL Supabase Edge Function 또는 Vercel Cron을 사용하여 매일 report_settings.schedule_time(기본 18:00 KST)에 리포트 생성 프로세스를 자동 실행한다.
2. THE Scheduler SHALL report_settings 테이블에서 is_active=true인 리포트 유형(MK_DAILY, COACH_DAILY)에 대해 각각 리포트를 생성한다.
3. THE Scheduler SHALL 리포트 생성 완료 후 자동으로 이메일 발송 프로세스를 시작한다.
4. THE Scheduler SHALL 리포트 생성 시 trigger_type='SCHEDULED'로 기록한다.
5. IF 스케줄러 실행 중 오류가 발생하면, THEN THE Scheduler SHALL daily_reports.status를 'FAILED'로 설정하고, 오류 내용을 notes에 기록하며, admin 역할 사용자에게 오류 알림을 발송한다.
6. THE Scheduler SHALL 동일 날짜에 이미 SENT 상태의 리포트가 존재하면 중복 생성을 건너뛴다.

### Requirement 11: Gmail API 리포트 자동 발송 (O-06)

**User Story:** CEO/경영진으로서, 데일리 리포트를 Gmail API를 통해 자동으로 수신하여, 매일 업무 현황을 이메일로 확인하고 싶다.

#### Acceptance Criteria

1. WHEN 리포트 status가 'GENERATED'이면, THE Report_Module SHALL Gmail_API를 사용하여 리포트 이메일을 자동 발송한다.
2. THE Report_Module SHALL 이메일 수신자(TO)를 report_settings.recipients_to에서 가져온다. 기본값은 CEO + 베트남팀 이메일이다.
3. THE Report_Module SHALL 이메일 참조(CC)를 report_settings.recipients_cc에서 가져온다. 기본값은 해당 브랜드 오더팀 이메일이다.
4. THE Report_Module SHALL 이메일 제목을 report_settings.email_subject_template 또는 기본 형식 "[SOLTO] {report_type} Daily Report - {YYYY-MM-DD}"로 생성한다.
5. THE Report_Module SHALL HTML 이메일 본문(daily_reports.html_content)을 이메일 body로 설정한다.
6. THE Report_Module SHALL 생성된 Excel 파일을 이메일에 첨부한다.
7. THE Report_Module SHALL 이메일 발송 결과를 report_send_logs 테이블에 기록한다: 수신자 이메일, 수신자 유형(TO/CC), Gmail 메시지 ID, 발송 상태, 발송 시각.
8. IF Gmail API 호출이 실패하면, THEN THE Report_Module SHALL 3회까지 재시도하고, 최종 실패 시 daily_reports.status를 'FAILED'로 설정하고 report_send_logs에 send_status='FAILED'와 error_message를 기록한다.
9. WHEN 이메일 발송이 성공하면, THE Report_Module SHALL daily_reports.status를 'SENT'로, sent_at을 현재 시각으로 업데이트한다.

### Requirement 12: 리포트 이력 + 미리보기 (O-07)

**User Story:** 오더팀 담당자로서, 과거 리포트 이력을 조회하고 미리보기하여, 이전 리포트 내용을 확인하고 싶다.

#### Acceptance Criteria

1. THE Report_Module SHALL 리포트 이력 목록 화면을 제공하고, daily_reports 테이블의 레코드를 shadcn/ui Table 컴포넌트로 표시한다.
2. THE Report_Module SHALL 리포트 이력 목록에 다음 컬럼을 포함한다: 리포트 날짜, 리포트 유형(MK/Coach), 브랜드, 상태(DRAFT/GENERATED/SENT/FAILED), 생성 시각, 발송 시각, 트리거 유형(자동/수동).
3. THE Report_Module SHALL 리포트 이력 목록에 필터를 제공한다: 리포트 유형, 상태, 날짜 범위.
4. THE Report_Module SHALL 리포트 이력 목록에 페이지네이션(페이지당 20/50/100건 선택)을 제공한다.
5. WHEN 사용자가 리포트 행을 클릭하면, THE Report_Module SHALL 리포트 미리보기 화면을 표시한다.
6. THE Report_Module SHALL 리포트 미리보기 화면에 HTML 이메일 본문을 렌더링하여 실제 이메일과 동일한 형태로 표시한다.
7. THE Report_Module SHALL 리포트 미리보기 화면에 "Excel 다운로드" 버튼을 제공하여 첨부 Excel 파일을 다운로드할 수 있도록 한다.
8. THE Report_Module SHALL 리포트 미리보기 화면에 발송 로그(report_send_logs)를 표시한다: 수신자, 발송 상태, 발송 시각.
9. THE Report_Module SHALL 각 리포트 행에 상태별 색상 배지를 표시한다: DRAFT=회색, GENERATED=노란색, SENT=초록색, FAILED=빨간색.

### Requirement 13: 수동 발송 트리거 (O-07)

**User Story:** 오더팀 담당자로서, 리포트를 수동으로 생성하거나 재발송하여, 스케줄러 외 시점에도 리포트를 발송하고 싶다.

#### Acceptance Criteria

1. THE Report_Module SHALL 리포트 이력 화면에 "수동 리포트 생성" 버튼을 제공한다.
2. WHEN 사용자가 "수동 리포트 생성" 버튼을 클릭하면, THE Report_Module SHALL 리포트 유형(MK/Coach) 선택과 대상 날짜 선택 옵션을 제공한다.
3. WHEN 사용자가 리포트 유형과 날짜를 선택하고 "생성" 버튼을 클릭하면, THE Report_Module SHALL 해당 날짜의 변동 데이터를 집계하여 리포트를 생성하고, trigger_type='MANUAL', triggered_by=현재 사용자로 기록한다.
4. THE Report_Module SHALL 리포트 미리보기 화면에 "수동 발송" 버튼을 제공한다.
5. WHEN 사용자가 "수동 발송" 버튼을 클릭하면, THE System SHALL Confirmation_Dialog를 표시하고, 확인 시 이메일 발송 프로세스를 시작한다.
6. THE Report_Module SHALL SENT 상태의 리포트에 대해 "재발송" 버튼을 제공하고, 클릭 시 동일 리포트를 다시 발송한다.
7. WHEN 동일 날짜에 이미 리포트가 존재하면, THE Report_Module SHALL "기존 리포트를 덮어쓰시겠습니까?" Confirmation_Dialog를 표시한다.

### Requirement 14: 리포트 설정 (O-08)

**User Story:** 시스템 관리자로서, 리포트 발송 시간·수신자·포함 항목을 커스터마이징하여, 조직 요구에 맞게 리포트를 설정하고 싶다.

#### Acceptance Criteria

1. THE Report_Module SHALL 리포트 설정 화면을 제공하고, report_settings 테이블의 데이터를 폼으로 표시한다.
2. THE Report_Module SHALL 리포트 유형별(MK_DAILY, COACH_DAILY) 설정을 탭으로 분리하여 표시한다.
3. THE Report_Module SHALL 발송 시간 설정을 제공한다: 시간 선택(HH:MM), 타임존 선택(기본 Asia/Seoul).
4. THE Report_Module SHALL 수신자(TO) 설정을 제공한다: 이메일 주소 추가/삭제 UI, 태그 입력 형태.
5. THE Report_Module SHALL 참조(CC) 설정을 제공한다: 이메일 주소 추가/삭제 UI, 태그 입력 형태.
6. THE Report_Module SHALL 포함 섹션 설정을 제공한다: 각 섹션(신규 수주, 수량 변동, 시즌별 현황, 미출고 잔량 등)의 체크박스 토글.
7. THE Report_Module SHALL 이메일 제목 템플릿 설정을 제공한다: 변수 치환 지원({report_type}, {date}, {brand}).
8. THE Report_Module SHALL 스케줄러 활성/비활성 토글을 제공한다.
9. WHEN 사용자가 설정을 저장하면, THE Report_Module SHALL report_settings 테이블을 업데이트하고 Toast 알림으로 저장 완료를 표시한다.
10. THE Report_Module SHALL 리포트 설정 화면을 admin 역할에만 접근 가능하도록 제한한다.

### Requirement 15: MK Projection 비교 (P-01)

**User Story:** MK 오더팀 담당자로서, 바이어 가오더(Projection) 대비 실제 PO 수량을 업체별·아이템별로 비교하여, 수주 과부족을 파악하고 싶다.

#### Acceptance Criteria

1. THE Projection_Module SHALL MK Projection 비교 화면을 제공하고, 바이어 가오더(projection_type='GAORDER') 수량과 실제 PO 수량(order_lines에서 집계)을 나란히 비교하는 테이블을 표시한다.
2. THE Projection_Module SHALL 비교 테이블의 행을 아이템(product) + 칼라(color) 조합으로 구성한다.
3. THE Projection_Module SHALL 비교 테이블의 열을 업체(supplier)별로 구성하여, 각 업체의 Projection 수량과 실제 PO 수량을 표시한다.
4. THE Projection_Module SHALL 각 셀에 Projection 수량, 실제 PO 수량, 차이(실제 - Projection)를 표시한다.
5. THE Projection_Module SHALL 행 합계(아이템별 전체 업체 합산)와 열 합계(업체별 전체 아이템 합산)를 표시한다.
6. THE Projection_Module SHALL MK Projection 비교를 brand='MK' 데이터만 사용하여 생성한다.

### Requirement 16: Coach Projection 비교 (P-02)

**User Story:** 코치 오더팀 담당자로서, Blanket vs Actual, VMI vs MTO, 플랜 단계별, 월별 비교를 통해 Coach 브랜드의 수주 현황을 분석하고 싶다.

#### Acceptance Criteria

1. THE Projection_Module SHALL Coach Projection 비교 화면을 제공하고, Blanket(projection_type='BLANKET') 수량과 Actual(projection_type='ACTUAL') 수량을 비교하는 테이블을 표시한다.
2. THE Projection_Module SHALL VMI(projection_type='VMI') vs MTO(projection_type='MTO') 비교 뷰를 제공한다.
3. THE Projection_Module SHALL 플랜 단계별(plan_stage) 비교 뷰를 제공하여, 각 단계의 Projection 수량과 실제 PO 수량을 비교한다.
4. THE Projection_Module SHALL 월별(plan_month) 비교 뷰를 제공하여, 월별 Projection 수량과 실제 PO 수량 추이를 비교한다.
5. THE Projection_Module SHALL 월별 비교 뷰에 Recharts 라인 차트를 제공하여 Projection vs 실제 PO 추이를 시각화한다.
6. THE Projection_Module SHALL Coach Projection 비교를 brand IN ('COACH','KS') 데이터를 사용하여 생성한다.

### Requirement 17: Projection 비교 테이블 (P-03)

**User Story:** 오더팀 담당자로서, 아이템+칼라 행, 업체별 열 구조의 비교 테이블을 통해 기존 엑셀과 동일한 형태로 Projection을 비교하고 싶다.

#### Acceptance Criteria

1. THE Projection_Module SHALL TanStack_Table v8을 사용하여 Projection 비교 테이블을 렌더링한다.
2. THE Projection_Module SHALL 비교 테이블의 고정 열(sticky column)로 아이템명, 칼라명을 표시하고, 스크롤 가능한 열로 업체별 데이터를 표시한다.
3. THE Projection_Module SHALL 각 업체 열을 하위 열로 분할한다: Projection 수량, 실제 PO 수량, 차이.
4. THE Projection_Module SHALL 테이블 하단에 열 합계(업체별 총 Projection, 총 실제 PO, 총 차이)를 표시한다.
5. THE Projection_Module SHALL 테이블 우측에 행 합계(아이템별 총 Projection, 총 실제 PO, 총 차이)를 표시한다.
6. THE Projection_Module SHALL 기존 엑셀 비교 테이블의 구조를 유지하여 사용자 혼란을 최소화한다.
7. THE Projection_Module SHALL 테이블 컬럼 리사이즈 기능을 제공한다.

### Requirement 18: Projection 색상 코딩 (P-04)

**User Story:** 오더팀 담당자로서, Projection 대비 실제 PO의 과부족을 색상으로 즉시 식별하여, 주의가 필요한 항목을 빠르게 파악하고 싶다.

#### Acceptance Criteria

1. THE Projection_Module SHALL 차이 값이 양수(실제 PO > Projection)인 셀을 파란색 배경으로 표시한다 (초과).
2. THE Projection_Module SHALL 차이 값이 음수(실제 PO < Projection)인 셀을 빨간색 배경으로 표시한다 (미달).
3. THE Projection_Module SHALL 차이 값이 0(실제 PO = Projection)인 셀을 녹색 배경으로 표시한다 (일치).
4. THE Projection_Module SHALL Projection 수량이 0이고 실제 PO도 0인 셀은 색상 코딩을 적용하지 않는다.
5. THE Projection_Module SHALL 색상 코딩의 범례(Legend)를 테이블 상단에 표시한다: 파란=초과, 빨간=미달, 녹색=일치.

### Requirement 19: Projection 차이 요약 (P-05)

**User Story:** CEO/경영진으로서, 총 Projection 대비 총 실제 PO의 차이를 요약 카드로 확인하여, 전체적인 수주 현황을 한눈에 파악하고 싶다.

#### Acceptance Criteria

1. THE Projection_Module SHALL Projection 비교 화면 상단에 요약 카드를 표시한다: 총 Projection 수량, 총 실제 PO 수량, 총 차이(수량), 달성률(%).
2. THE Projection_Module SHALL 요약 카드에 총 Projection 금액, 총 실제 PO 금액, 총 차이(금액)를 표시한다.
3. THE Projection_Module SHALL 달성률을 (총 실제 PO 수량 / 총 Projection 수량 × 100)으로 계산하고, 소수점 1자리까지 표시한다.
4. THE Projection_Module SHALL 달성률에 따라 색상을 적용한다: 100% 이상=파란색, 90~100%=녹색, 70~90%=노란색, 70% 미만=빨간색.
5. THE Projection_Module SHALL 업체별 달성률 순위를 바 차트(Recharts)로 시각화한다.

### Requirement 20: Projection 데이터 Excel 가져오기 (P-07)

**User Story:** 오더팀 담당자로서, 바이어로부터 수신한 Projection 데이터를 Excel 파일로 가져와서, 수동 입력 없이 Projection을 등록하고 싶다.

#### Acceptance Criteria

1. THE Projection_Module SHALL Projection Excel 가져오기 화면을 제공하고, 드래그앤드롭 및 파일 선택 방식의 업로드 UI를 표시한다.
2. THE Projection_Module SHALL XLS, XLSX 파일 형식을 지원하고, 지원하지 않는 형식 업로드 시 "지원하지 않는 파일 형식입니다 (XLS, XLSX만 가능)" 오류 메시지를 표시한다.
3. WHEN 사용자가 Excel 파일을 업로드하면, THE Projection_Module SHALL Excel_Generator(SheetJS)를 사용하여 파일을 파싱하고, 미리보기 테이블을 표시한다.
4. THE Projection_Module SHALL 미리보기 테이블에서 컬럼 매핑 UI를 제공하여, Excel 컬럼과 Projection 필드(브랜드, 시즌, 업체, 아이템, 칼라, 수량, 유형, 월)를 매핑할 수 있도록 한다.
5. WHEN 사용자가 매핑을 확인하고 "가져오기" 버튼을 클릭하면, THE Projection_Module SHALL 매핑된 데이터를 projections 테이블에 일괄 삽입한다.
6. IF 동일 조건(brand + season + supplier + product + color + type + month)의 Projection이 이미 존재하면, THEN THE Projection_Module SHALL "기존 데이터를 덮어쓰시겠습니까?" Confirmation_Dialog를 표시하고, 확인 시 기존 데이터를 업데이트한다.
7. THE Projection_Module SHALL 가져오기 결과를 요약 표시한다: 총 행 수, 신규 삽입 건수, 업데이트 건수, 오류 건수.
8. IF 가져오기 중 유효성 검사 오류가 발생하면(존재하지 않는 업체/아이템/칼라), THEN THE Projection_Module SHALL 오류 행 목록을 표시하고, 오류 행을 제외한 나머지를 가져올 수 있는 옵션을 제공한다.

### Requirement 21: Projection 데이터 Excel 내보내기 (P-07)

**User Story:** 오더팀 담당자로서, Projection 비교 데이터를 Excel 파일로 내보내어, 오프라인 분석이나 바이어 공유에 활용하고 싶다.

#### Acceptance Criteria

1. THE Projection_Module SHALL Projection 비교 화면에 "Excel 내보내기" 버튼을 제공한다.
2. WHEN 사용자가 "Excel 내보내기" 버튼을 클릭하면, THE Projection_Module SHALL 현재 필터 조건이 적용된 비교 테이블 데이터를 Excel_Generator(SheetJS)로 Excel 파일을 생성한다.
3. THE Projection_Module SHALL Excel 파일에 비교 테이블과 동일한 구조를 유지한다: 아이템+칼라 행, 업체별 열(Projection/실제 PO/차이).
4. THE Projection_Module SHALL Excel 파일에 색상 코딩을 적용한다: 초과=파란, 미달=빨간, 일치=녹색.
5. THE Projection_Module SHALL Excel 파일에 요약 시트를 추가한다: 총 Projection, 총 실제 PO, 총 차이, 달성률.
6. THE Projection*Module SHALL Excel 파일명을 "Projection*{brand}_{season}_{YYYYMMDD}.xlsx" 형식으로 생성한다.

### Requirement 22: Projection 필터 (P-08)

**User Story:** 오더팀 담당자로서, 시즌별·업체별·아이템별 필터를 사용하여 Projection 비교 데이터를 원하는 범위로 좁혀 분석하고 싶다.

#### Acceptance Criteria

1. THE Projection_Module SHALL Projection 비교 화면에 시즌 필터를 제공한다: seasons 테이블에서 활성 시즌 목록을 드롭다운으로 표시.
2. THE Projection_Module SHALL Projection 비교 화면에 업체 필터를 제공한다: suppliers 테이블에서 업체 목록을 다중 선택 가능한 드롭다운으로 표시.
3. THE Projection_Module SHALL Projection 비교 화면에 아이템 필터를 제공한다: products 테이블에서 제품 목록을 다중 선택 가능한 드롭다운으로 표시.
4. THE Projection_Module SHALL Projection 비교 화면에 Projection 유형 필터를 제공한다: BLANKET/ACTUAL/VMI/MTO/GAORDER.
5. THE Projection_Module SHALL 필터 변경 시 비교 테이블과 요약 카드를 실시간으로 갱신한다.
6. THE Projection_Module SHALL 적용된 필터 조건을 필터 바에 태그 형태로 표시하고, 개별 태그 제거 및 "전체 초기화" 기능을 제공한다.

### Requirement 23: 사이드바 메뉴 통합

**User Story:** 사용자로서, 사이드바에서 데일리 리포트와 Projection 비교 메뉴에 접근하여, 관련 기능을 쉽게 사용하고 싶다.

#### Acceptance Criteria

1. THE System SHALL Layout_Module의 사이드바에 "리포트" 메뉴 그룹을 추가하고, 다음 하위 메뉴를 포함한다: 리포트 이력, 리포트 설정.
2. THE System SHALL Layout_Module의 사이드바에 "Projection" 메뉴 그룹을 추가하고, 다음 하위 메뉴를 포함한다: MK Projection, Coach Projection, Projection 가져오기.
3. THE System SHALL "리포트" 메뉴 그룹을 mk_order, coach_order, admin, executive 역할에 표시한다. "리포트 설정" 하위 메뉴는 admin 역할에만 표시한다.
4. THE System SHALL "Projection" 메뉴 그룹을 mk_order, coach_order, admin, executive 역할에 표시한다. "Projection 가져오기" 하위 메뉴는 mk_order, coach_order, admin 역할에만 표시한다.
5. THE System SHALL MK_Order_User에게 "MK Projection" 메뉴만, Coach_Order_User에게 "Coach Projection" 메뉴만 표시한다. admin과 executive 역할에는 모든 Projection 메뉴를 표시한다.

### Requirement 24: 공통 UI/UX 패턴 — 리포트 및 Projection 모듈

**User Story:** 사용자로서, 리포트 및 Projection 모듈에서 일관된 UI 패턴을 통해 직관적으로 작업하고 싶다.

#### Acceptance Criteria

1. THE Report_Module SHALL 모든 데이터 변경 성공/실패 시 Toast(Sonner) 알림을 표시한다.
2. THE Report_Module SHALL 모든 발송 및 삭제 전에 Confirmation_Dialog를 표시한다.
3. THE Projection_Module SHALL 모든 데이터 변경 성공/실패 시 Toast(Sonner) 알림을 표시한다.
4. THE Projection_Module SHALL 모든 삭제 및 덮어쓰기 전에 Confirmation_Dialog를 표시한다.
5. THE Report_Module SHALL 데이터 로딩 중 Skeleton 컴포넌트로 로딩 상태를 표시한다.
6. THE Projection_Module SHALL 데이터 로딩 중 Skeleton 컴포넌트로 로딩 상태를 표시한다.
7. THE Report_Module SHALL 데이터가 없을 때 빈 상태 안내 메시지를 표시한다.
8. THE Projection_Module SHALL 데이터가 없을 때 빈 상태 안내 메시지를 표시한다 (예: "Projection 데이터가 없습니다. Excel 파일을 가져와주세요").
9. THE Report_Module SHALL 한국어를 기본 UI 언어로 사용한다.
10. THE Projection_Module SHALL 한국어를 기본 UI 언어로 사용한다.
11. THE Projection_Module SHALL 통화 표시에 USD($) 포맷을 기본 적용하고, KRW(₩) 포맷도 지원한다.
12. IF 서버 에러가 발생하면, THEN THE Report_Module SHALL 에러 메시지와 재시도 버튼을 표시한다.
13. IF 서버 에러가 발생하면, THEN THE Projection_Module SHALL 에러 메시지와 재시도 버튼을 표시한다.

### Requirement 25: Projection 데이터 직렬화 라운드트립 검증

**User Story:** 개발자로서, Projection 데이터의 Excel 가져오기/내보내기 정확성을 검증하기 위해 가져오기→내보내기→재가져오기 라운드트립 속성을 보장하고 싶다.

#### Acceptance Criteria

1. THE Projection_Module SHALL Projection 데이터를 표준 JSON 형식으로 직렬화하는 함수를 제공한다.
2. THE Projection_Module SHALL 직렬화된 JSON을 다시 Projection 객체로 역직렬화하는 함수를 제공한다.
3. FOR ALL 유효한 Projection 객체에 대해, 직렬화 후 역직렬화한 결과는 원본 객체와 동일한 값을 가진다 (라운드트립 속성).
4. THE Projection_Module SHALL Excel 가져오기 후 동일 데이터를 Excel 내보내기하고 재가져오기했을 때, 원본 데이터와 수치적으로 동일한 결과를 생성함을 검증하는 유틸리티를 제공한다.
