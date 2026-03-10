# Requirements Document — SPEC-02 PO 관리 + PO 파싱 엔진

## Introduction

솔토 ERP 시스템의 PO(Purchase Order) 관리 및 파싱 엔진을 구축한다. 20~30개 봉제업체에서 PDF/XLS/XLSX/이메일 본문/이미지 등 다양한 형식으로 수신되는 PO를 자동 수집·파싱하고, Description 정규화 엔진과 연동하여 제품을 자동 매칭한 뒤, 담당자 확인을 거쳐 OrderLine을 생성하는 전체 파이프라인을 구현한다. 파싱은 3단계(템플릿 기반 → LLM 동적 → OCR+LLM)로 구성하며, Coach RMS 53열 데이터 파싱을 우선 구축한 후 MK 업체별 자유양식으로 확장한다. 파일 원본 관리 모듈을 함께 구축하여 PO 원본 파일의 중앙 저장·미리보기·엔티티 연결·버전 관리를 지원한다.

### 선행 의존

- SPEC-01 (UI 재구축): shadcn/ui 컴포넌트 라이브러리, 레이아웃 시스템, 인증/권한 체계
- Description 정규화 엔진 (packages/shared/src/utils/normalization.ts): 토큰 분해, 분류, Jaccard 유사도 계산
- 기존 DB 스키마: products, product_aliases, colors, color_aliases, suppliers, seasons, order_lines, token_dictionary 테이블

### 구현 순서

코치(Coach) 선 구축 → MK 확장. Coach는 T코드/P코드 체계가 존재하고 RMS에서 53열 표준 데이터를 다운로드할 수 있어 난이도가 낮다. MK는 업체별 자유양식(30+종)으로 난이도가 높으므로 Coach 성공 경험을 기반으로 확장한다.

## Glossary

- **System**: 솔토 ERP 웹 애플리케이션 (Next.js 14+ App Router 기반)
- **PO_Module**: PO 수집·파싱·확인·승인 전체 파이프라인을 관리하는 모듈 (G-01~G-19)
- **File_Module**: 파일 중앙 저장소, 업로드, 미리보기, 엔티티 연결, 버전 관리 모듈 (AE-01~AE-06)
- **Parse_Engine**: PO 파일을 구조화된 데이터로 변환하는 파싱 엔진 (템플릿 기반 + LLM 동적 + OCR)
- **Parse_Template**: 업체별 PO 파싱 규칙을 정의한 템플릿 (파일 형식, 데이터 시작 위치, 필드 매핑, 특수 규칙)
- **Normalization_Engine**: Description 정규화 엔진 (토큰 분해 → 사전 매칭 → Jaccard 유사도 → Product 매칭)
- **PO_Status**: PO 처리 상태 (RECEIVED → PARSING → PARSED → CONFIRMED → REJECTED)
- **Parse_Confidence**: 파싱 결과의 신뢰도 점수 (0.0~1.0, 1.0이 최고 신뢰도)
- **Coach_RMS**: Coach 브랜드의 주문 관리 시스템. RMPO-Confirm PO 53열 표준 데이터를 제공
- **T_Code**: Coach 제품 고유 코드 (CM# 컬럼). 제품 자동 매칭의 핵심 키
- **P_Code**: Coach 칼라 고유 코드. 칼라 자동 매칭의 핵심 키
- **SAP_Vendor_No**: Coach RMS에서 사용하는 업체 고유 번호. 업체 자동 매칭 키
- **OrderLine**: 위클리 마스터의 개별 오더 행 (MK 32열 / Coach 34열 통합 스키마)
- **File_Attachment**: 엔티티(PO, 출고, 개발 등)와 연결된 파일 메타데이터 레코드
- **Admin_User**: 시스템 관리자 역할 (role = 'admin')
- **Order_User**: 오더팀 담당자 역할 (role = 'mk_order' 또는 'coach_order')
- **Confirmation_Dialog**: 중요 데이터 변경 전 사용자 의사를 확인하는 모달 다이얼로그

## Requirements

### Requirement 1: DB 스키마 — purchase_orders 테이블 (G-12)

**User Story:** 개발자로서, PO 헤더 정보를 저장하는 purchase_orders 테이블을 생성하여, PO 수집·파싱·승인 워크플로우의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL purchase_orders 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), po_number(VARCHAR 100), supplier_id(UUID FK→suppliers), season_id(UUID FK→seasons), brand(VARCHAR 10, CHECK MK/COACH/KS), received_date(DATE), po_date(DATE), source_type(VARCHAR 20, CHECK EMAIL/UPLOAD/RMS), source_email_id(VARCHAR 200), parse_method(VARCHAR 20, CHECK TEMPLATE/LLM/OCR/MANUAL), parse_confidence(DECIMAL 3,2), status(VARCHAR 20, CHECK RECEIVED/PARSING/PARSED/CONFIRMED/REJECTED), confirmed_by(UUID FK→auth.users), confirmed_at(TIMESTAMPTZ), total_lines(INTEGER), total_quantity(DECIMAL 12,2), currency(VARCHAR 3), notes(TEXT), created_at, updated_at, created_by, updated_by, deleted_at.
2. THE System SHALL purchase_orders 테이블에 po_number + supplier_id 복합 유니크 제약 조건을 설정한다 (deleted_at IS NULL 조건부).
3. THE System SHALL purchase_orders 테이블에 brand, status, supplier_id, season_id, received_date 컬럼에 인덱스를 생성한다.
4. THE System SHALL purchase_orders 테이블에 RLS 정책을 적용하여, mk_order 역할은 brand='MK' 데이터만, coach_order 역할은 brand='COACH' 데이터만 접근하도록 제한한다.
5. THE System SHALL purchase_orders 테이블에 audit_logs 트리거를 연결하여 INSERT/UPDATE/DELETE 시 변경 이력을 기록한다.

### Requirement 2: DB 스키마 — po_parse_templates 테이블 (G-13)

**User Story:** 개발자로서, 업체별 PO 파싱 템플릿을 저장하는 po_parse_templates 테이블을 생성하여, 템플릿 기반 자동 파싱의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL po_parse_templates 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), supplier_id(UUID FK→suppliers), template_name(VARCHAR 200), file_format(VARCHAR 10, CHECK PDF/XLS/XLSX/CSV/IMG), data_start_row(INTEGER), header_row(INTEGER), field_mapping(JSONB), special_rules(JSONB), sample_file_path(TEXT), is_active(BOOLEAN DEFAULT true), version(INTEGER DEFAULT 1), created_at, updated_at, created_by, updated_by.
2. THE System SHALL po_parse_templates의 field_mapping JSONB 컬럼에 다음 필드 매핑을 저장한다: po_number, description, color, quantity, unit_price, unit, delivery_date, destination, item_code 등 PO 라인 필드와 소스 컬럼/셀 위치의 매핑.
3. THE System SHALL po_parse_templates의 special_rules JSONB 컬럼에 다음 규칙을 저장한다: 멀티시트 처리 규칙, 머지셀 처리 규칙, 헤더 패턴 인식 규칙, 데이터 종료 조건.
4. THE System SHALL po_parse_templates 테이블에 supplier_id + is_active 복합 인덱스를 생성한다.

### Requirement 3: DB 스키마 — po_parse_lines 테이블

**User Story:** 개발자로서, PO 파싱 결과의 개별 라인 데이터를 저장하는 po_parse_lines 테이블을 생성하여, 파싱 결과 확인·수정·승인 워크플로우를 지원하고 싶다.

#### Acceptance Criteria

1. THE System SHALL po_parse_lines 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), purchase_order_id(UUID FK→purchase_orders), line_number(INTEGER), raw_description(TEXT), raw_color(TEXT), raw_quantity(TEXT), raw_unit_price(TEXT), raw_unit(TEXT), raw_delivery_date(TEXT), raw_destination(TEXT), raw_item_code(TEXT), parsed_description(TEXT), parsed_color(TEXT), parsed_quantity(DECIMAL 12,2), parsed_unit_price(DECIMAL 10,4), parsed_unit(VARCHAR 5), parsed_delivery_date(DATE), parsed_destination(VARCHAR 200), parsed_item_code(VARCHAR 50), matched_product_id(UUID FK→products), matched_color_id(UUID FK→colors), product_match_confidence(DECIMAL 3,2), color_match_confidence(DECIMAL 3,2), is_new_product(BOOLEAN DEFAULT false), line_status(VARCHAR 20, CHECK PARSED/MODIFIED/APPROVED/REJECTED), modified_by(UUID FK→auth.users), modified_at(TIMESTAMPTZ), created_at, updated_at.
2. THE System SHALL po_parse_lines 테이블에 purchase_order_id 인덱스를 생성한다.
3. THE System SHALL po_parse_lines 테이블에 matched_product_id, is_new_product 인덱스를 생성한다.

### Requirement 4: DB 스키마 — po_parse_history 테이블 (G-18)

**User Story:** 개발자로서, PO 파싱 이력을 저장하는 po_parse_history 테이블을 생성하여, 파싱 방법·시간·확인자·수정 내역을 추적하고 싶다.

#### Acceptance Criteria

1. THE System SHALL po_parse_history 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), purchase_order_id(UUID FK→purchase_orders), action(VARCHAR 30, CHECK PARSED/REPARSED/MODIFIED/APPROVED/REJECTED), parse_method(VARCHAR 20), parse_duration_ms(INTEGER), total_lines(INTEGER), confidence_avg(DECIMAL 3,2), changes(JSONB), performed_by(UUID FK→auth.users), performed_at(TIMESTAMPTZ DEFAULT now()).
2. THE System SHALL po_parse_history 테이블에 purchase_order_id + performed_at 복합 인덱스를 생성한다.

### Requirement 5: DB 스키마 — file_attachments 테이블 (AE-04)

**User Story:** 개발자로서, 엔티티와 파일을 연결하는 file_attachments 테이블을 생성하여, PO 원본 파일을 포함한 모든 업무 문서의 중앙 관리 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL file_attachments 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), entity_type(VARCHAR 50), entity_id(UUID), storage_path(TEXT), file_name(VARCHAR 500), file_size(BIGINT), mime_type(VARCHAR 100), version(INTEGER DEFAULT 1), parent_id(UUID FK→file_attachments, 버전 관리용), tags(TEXT[]), uploaded_by(UUID FK→auth.users), uploaded_at(TIMESTAMPTZ DEFAULT now()), deleted_at(TIMESTAMPTZ).
2. THE System SHALL file_attachments 테이블에 entity_type + entity_id 복합 인덱스를 생성한다.
3. THE System SHALL file_attachments 테이블에 storage_path 유니크 제약 조건을 설정한다.
4. THE System SHALL file_attachments 테이블에 RLS 정책을 적용하여, 인증된 사용자만 파일 메타데이터를 조회할 수 있도록 한다.

### Requirement 6: 파일 중앙 저장소 및 업로드 (AE-01, AE-02)

**User Story:** 사용자로서, PO 원본 파일을 포함한 업무 문서를 중앙 저장소에 업로드하고 관리하여, 원본 파일을 안전하게 보존하고 싶다.

#### Acceptance Criteria

1. THE File_Module SHALL Supabase Storage에 다음 폴더 구조를 생성한다: /po/{year}/, /invoice/, /test/, /design/, /label/.
2. THE File_Module SHALL 드래그앤드롭 및 파일 선택 방식의 업로드 UI를 제공한다.
3. THE File_Module SHALL 다중 파일 동시 업로드를 지원하고, 각 파일의 업로드 진행률을 표시한다.
4. THE File_Module SHALL 파일 크기를 50MB로 제한하고, 초과 시 "파일 크기가 50MB를 초과합니다" 오류 메시지를 표시한다.
5. THE File_Module SHALL 업로드 완료 시 file_attachments 테이블에 메타데이터(파일명, 크기, MIME 타입, 저장 경로, 업로더)를 저장한다.
6. IF 업로드 중 네트워크 오류가 발생하면, THEN THE File_Module SHALL 오류 메시지를 표시하고 재시도 버튼을 제공한다.
7. THE File_Module SHALL 업로드 성공 시 Toast 알림으로 결과를 표시한다.

### Requirement 7: 파일 미리보기 (AE-03)

**User Story:** 사용자로서, ERP 내에서 PO 원본 파일을 바로 미리보기하여, 별도 프로그램 없이 문서를 확인하고 싶다.

#### Acceptance Criteria

1. WHEN 사용자가 PDF 파일을 선택하면, THE File_Module SHALL react-pdf 뷰어를 사용하여 PDF를 렌더링하고, 페이지 이동과 확대/축소 기능을 제공한다.
2. WHEN 사용자가 이미지 파일(JPG/PNG/WEBP)을 선택하면, THE File_Module SHALL 이미지 뷰어를 표시하고, 확대/축소/회전 기능을 제공한다.
3. WHEN 사용자가 Excel 파일(XLS/XLSX)을 선택하면, THE File_Module SHALL SheetJS로 파일을 파싱하여 시트 목록과 데이터를 테이블 형태로 미리보기한다.
4. WHEN 지원하지 않는 파일 형식이 선택되면, THE File_Module SHALL 파일명과 크기 정보를 표시하고 다운로드 버튼을 제공한다.

### Requirement 8: 파일 버전 관리 및 검색 (AE-05, AE-06)

**User Story:** 사용자로서, 동일 문서의 수정본을 버전별로 관리하고, 파일을 검색하여 필요한 문서를 빠르게 찾고 싶다.

#### Acceptance Criteria

1. WHEN 사용자가 기존 파일의 수정본을 업로드하면, THE File_Module SHALL 새 버전 레코드를 생성하고 parent_id로 이전 버전과 연결한다.
2. THE File_Module SHALL 파일 상세 화면에서 버전 이력 목록(버전 번호, 업로드일, 업로더)을 표시하고, 이전 버전을 조회할 수 있도록 한다.
3. THE File_Module SHALL 파일 검색 기능을 제공한다: 파일명 텍스트 검색, 업로드일 범위 필터, 연결 엔티티 유형 필터, 파일 유형(MIME 타입) 필터.
4. THE File_Module SHALL 최근 업로드된 파일 목록(최대 20건)을 표시한다.
5. THE File_Module SHALL 파일 검색 결과를 shadcn/ui Table 컴포넌트로 표시하고, 파일명, 엔티티 유형, 업로드일, 크기, 업로더 컬럼을 포함한다.

### Requirement 9: 수동 PO 업로드 (G-02)

**User Story:** 오더팀 담당자로서, 이메일로 수신한 PO 파일을 수동으로 업로드하여, PO 파싱 파이프라인에 투입하고 싶다.

#### Acceptance Criteria

1. THE PO_Module SHALL PO 업로드 화면을 제공하고, 드래그앤드롭 영역과 파일 선택 버튼을 표시한다.
2. THE PO_Module SHALL PDF, XLS, XLSX, JPG, PNG 파일 형식을 지원하고, 지원하지 않는 형식 업로드 시 "지원하지 않는 파일 형식입니다 (PDF, XLS, XLSX, JPG, PNG만 가능)" 오류 메시지를 표시한다.
3. WHEN 사용자가 PO 파일을 업로드하면, THE PO_Module SHALL 업체(supplier) 선택 드롭다운과 시즌(season) 선택 드롭다운을 표시하여 PO 메타데이터를 입력받는다.
4. WHEN 사용자가 PO 업로드를 제출하면, THE PO_Module SHALL 파일을 Supabase Storage /po/{year}/ 경로에 저장하고, purchase_orders 레코드를 status=RECEIVED, source_type=UPLOAD로 생성한다.
5. WHEN PO 업로드가 완료되면, THE PO_Module SHALL 자동으로 파싱 프로세스를 시작하고, 상태를 PARSING으로 변경한다.
6. THE PO_Module SHALL 다중 PO 파일 동시 업로드를 지원하고, 각 파일별 업로드 상태를 표시한다.

### Requirement 10: Gmail API 자동 PO 수집 (G-01)

**User Story:** 오더팀 담당자로서, Gmail에서 PO 관련 이메일을 자동으로 감지하고 첨부파일을 추출하여, 수동 다운로드 없이 PO를 수집하고 싶다.

#### Acceptance Criteria

1. THE PO_Module SHALL Supabase Edge Function을 사용하여 Gmail API를 주기적으로 폴링(5분 간격)하고, PO 관련 이메일을 감지한다.
2. THE PO_Module SHALL 이메일 제목, 발신자 도메인, 첨부파일 유형을 기반으로 PO 관련 이메일을 분류한다.
3. WHEN PO 관련 이메일이 감지되면, THE PO_Module SHALL 첨부파일(PDF/XLS/XLSX/IMG)을 자동 추출하여 Supabase Storage에 저장한다.
4. WHEN 첨부파일 추출이 완료되면, THE PO_Module SHALL purchase_orders 레코드를 status=RECEIVED, source_type=EMAIL, source_email_id=이메일 메시지 ID로 생성한다.
5. THE PO_Module SHALL 발신자 이메일 도메인을 suppliers 테이블의 contact_email과 매칭하여 supplier_id를 자동 설정한다.
6. IF 발신자를 업체와 매칭할 수 없으면, THEN THE PO_Module SHALL supplier_id를 NULL로 설정하고, PO 목록에서 "업체 미확인" 상태로 표시한다.
7. THE PO_Module SHALL Gmail API 자동 수집 설정 화면을 제공하여, 감시 대상 이메일 계정, 폴링 간격, PO 감지 키워드를 설정할 수 있도록 한다.
8. THE PO_Module SHALL 자동 수집된 PO 건에 대해 담당자에게 인앱 알림을 발송한다.

### Requirement 11: 업체별 PO 파싱 템플릿 등록 (G-03)

**User Story:** 오더팀 담당자로서, 업체별 PO 파싱 템플릿을 등록하여, 반복적으로 수신되는 동일 양식의 PO를 자동으로 파싱하고 싶다.

#### Acceptance Criteria

1. THE PO_Module SHALL 파싱 템플릿 관리 화면을 제공하고, 템플릿 목록을 shadcn/ui Table 컴포넌트로 표시한다 (업체명, 템플릿명, 파일 형식, 버전, 활성 상태).
2. WHEN 사용자가 "템플릿 추가" 버튼을 클릭하면, THE PO_Module SHALL 템플릿 생성 폼을 Dialog로 표시한다.
3. THE PO_Module SHALL 템플릿 생성 폼에서 다음 정보를 입력받는다: 업체 선택, 템플릿명, 파일 형식(PDF/XLS/XLSX/CSV), 헤더 행 번호, 데이터 시작 행 번호, 샘플 파일 업로드.
4. THE PO_Module SHALL 필드 매핑 UI를 제공하여, 샘플 파일의 컬럼/셀 위치와 PO 라인 필드(PO번호, Description, 칼라, 수량, 단가, 단위, 납기, 도착지)를 시각적으로 매핑할 수 있도록 한다.
5. THE PO_Module SHALL 특수 규칙 설정 UI를 제공한다: 멀티시트 처리(특정 시트만/전체 시트), 머지셀 처리(상위 셀 값 반복 적용), 데이터 종료 조건(빈 행 N개 연속 시 종료).
6. WHEN 사용자가 템플릿을 저장하면, THE PO_Module SHALL po_parse_templates 테이블에 레코드를 생성한다.
7. WHEN 사용자가 기존 템플릿을 수정하면, THE PO_Module SHALL version을 1 증가시키고 변경 내역을 저장한다.
8. THE PO_Module SHALL 템플릿 생성/수정 폼에 Zod 스키마 기반 유효성 검사를 적용한다 (업체 필수, 템플릿명 필수, 파일 형식 필수, 헤더 행 필수, 데이터 시작 행 필수).

### Requirement 12: 1단계 파싱 — 템플릿 기반 파싱 (G-04)

**User Story:** 오더팀 담당자로서, 등록된 템플릿을 기반으로 Excel/PDF PO를 자동 파싱하여, 수동 데이터 입력을 제거하고 싶다.

#### Acceptance Criteria

1. WHEN PO 파일이 수신되고 해당 업체에 활성 템플릿이 존재하면, THE Parse_Engine SHALL 템플릿 기반 파싱을 1단계로 실행한다.
2. THE Parse_Engine SHALL Excel 파일(XLS/XLSX)에 대해 SheetJS를 사용하여 시트 데이터를 읽고, 템플릿의 field_mapping에 따라 각 행을 PO 라인으로 변환한다.
3. THE Parse_Engine SHALL PDF 파일에 대해 텍스트 추출 라이브러리를 사용하여 텍스트를 추출하고, 템플릿의 field_mapping에 따라 데이터를 구조화한다.
4. THE Parse*Engine SHALL 파싱된 각 라인을 po_parse_lines 테이블에 저장하고, raw* 필드에 원본 값을, parsed\_ 필드에 변환된 값을 기록한다.
5. THE Parse_Engine SHALL 파싱 완료 시 purchase_orders의 status를 PARSED로, parse_method를 TEMPLATE로 업데이트한다.
6. THE Parse_Engine SHALL 파싱 소요 시간, 총 라인 수, 평균 신뢰도를 po_parse_history 테이블에 기록한다.
7. IF 템플릿 기반 파싱에서 파싱 실패 라인이 전체의 30% 이상이면, THEN THE Parse_Engine SHALL 자동으로 2단계(LLM 기반) 파싱으로 전환한다.

### Requirement 13: 2단계 파싱 — LLM 기반 동적 파싱 (G-05)

**User Story:** 오더팀 담당자로서, 템플릿이 없거나 비구조화된 PDF/중국어 PO를 LLM을 활용하여 자동 파싱하고 싶다.

#### Acceptance Criteria

1. WHEN 해당 업체에 활성 템플릿이 없거나 1단계 파싱 실패율이 30% 이상이면, THE Parse_Engine SHALL LLM 기반 동적 파싱을 2단계로 실행한다.
2. THE Parse_Engine SHALL PO 파일의 텍스트 내용을 추출하고, LLM(OpenAI GPT-4 또는 Claude)에 구조화 프롬프트와 함께 전송하여 PO 라인 데이터를 추출한다.
3. THE Parse_Engine SHALL LLM 프롬프트에 다음 정보를 포함한다: 추출 대상 필드 목록(PO번호, Description, 칼라, 수량, 단가, 단위, 납기, 도착지), 출력 JSON 스키마, 업체 컨텍스트(업체명, 브랜드, 과거 PO 패턴).
4. THE Parse_Engine SHALL LLM 응답을 JSON으로 파싱하고, 각 라인을 po_parse_lines 테이블에 저장한다.
5. THE Parse_Engine SHALL 중국어 PO에 대해 LLM의 다국어 처리 능력을 활용하여 필드를 추출하고, Description을 영문으로 변환한다.
6. THE Parse_Engine SHALL LLM 파싱 완료 시 parse_method를 LLM으로, parse_confidence를 LLM 응답의 자체 신뢰도 기반으로 설정한다.
7. IF LLM API 호출이 실패하면, THEN THE Parse_Engine SHALL 3회까지 재시도하고, 최종 실패 시 status를 RECEIVED로 되돌리고 담당자에게 수동 처리 알림을 발송한다.

### Requirement 14: OCR 파싱 — 이미지 PO (G-06)

**User Story:** 오더팀 담당자로서, 이미지(JPG/PNG)로 수신된 PO를 OCR로 텍스트를 추출하고 LLM으로 구조화하여, 이미지 PO도 자동 파싱하고 싶다.

#### Acceptance Criteria

1. WHEN PO 파일이 이미지 형식(JPG/PNG)이면, THE Parse_Engine SHALL Google Vision API를 호출하여 이미지에서 텍스트를 추출한다.
2. THE Parse_Engine SHALL OCR 추출 텍스트를 LLM에 전송하여 PO 라인 데이터를 구조화한다 (2단계 LLM 파싱과 동일한 프롬프트 구조 사용).
3. THE Parse_Engine SHALL OCR 파싱 완료 시 parse_method를 OCR로 설정한다.
4. IF Google Vision API 호출이 실패하면, THEN THE Parse_Engine SHALL 오류를 기록하고 담당자에게 수동 처리 알림을 발송한다.
5. THE Parse_Engine SHALL OCR 추출 원본 텍스트를 po_parse_history의 changes JSONB에 보존한다.

### Requirement 15: Coach RMS 연동 — 53열 자동 파싱 (G-07)

**User Story:** 코치 오더팀 담당자로서, Coach RMS에서 다운로드한 RMPO-Confirm PO 53열 데이터를 자동 파싱하여, 코치 PO를 빠르게 처리하고 싶다.

#### Acceptance Criteria

1. THE Parse_Engine SHALL Coach RMS RMPO-Confirm PO 53열 Excel 파일의 고정 컬럼 구조를 인식하고 자동 파싱한다.
2. THE Parse_Engine SHALL 53열 데이터에서 다음 필드를 추출한다: PO Number, SAP Vendor#, T코드(CM#), P코드(Color), Description, Quantity, Unit Price, Delivery Date, Destination, Ship Method.
3. THE Parse_Engine SHALL SAP_Vendor_No를 suppliers 테이블의 sap_vendor_no와 매칭하여 supplier_id를 자동 설정한다.
4. THE Parse_Engine SHALL T_Code를 products 테이블의 coach_t_code와 매칭하여 matched_product_id를 자동 설정한다.
5. THE Parse_Engine SHALL P_Code를 colors 테이블의 p_code와 매칭하여 matched_color_id를 자동 설정한다.
6. WHEN T코드/P코드 매칭이 성공하면, THE Parse_Engine SHALL product_match_confidence와 color_match_confidence를 1.0으로 설정한다.
7. IF T코드 또는 P코드가 마스터 데이터에 존재하지 않으면, THEN THE Parse_Engine SHALL 해당 라인의 is_new_product를 true로 설정하고 confidence를 0.0으로 설정한다.
8. THE Parse_Engine SHALL Coach RMS 파싱 완료 시 parse_method를 TEMPLATE로, parse_confidence를 매칭 성공률 기반으로 설정한다.

### Requirement 16: Description 정규화 엔진 연동 (G-09)

**User Story:** 오더팀 담당자로서, 파싱된 PO의 Description을 정규화 엔진으로 자동 매칭하여, 제품 식별 작업을 자동화하고 싶다.

#### Acceptance Criteria

1. WHEN PO 파싱이 완료되면, THE PO_Module SHALL 각 po_parse_line의 parsed_description에 대해 Normalization_Engine을 실행한다.
2. THE Normalization_Engine SHALL parsed_description을 토큰으로 분해하고, token_dictionary를 기반으로 각 토큰을 분류한다.
3. THE Normalization_Engine SHALL 분류된 토큰 조합을 product_aliases 테이블과 Jaccard 유사도로 비교하여 가장 유사한 Product를 매칭한다.
4. THE PO_Module SHALL 매칭 결과를 po_parse_lines의 matched_product_id와 product_match_confidence에 저장한다.
5. WHEN product_match_confidence가 0.85 이상이면, THE PO_Module SHALL 해당 라인을 "자동 매칭" 상태로 표시한다.
6. WHEN product_match_confidence가 0.70 이상 0.85 미만이면, THE PO_Module SHALL 해당 라인을 "확인 필요" 상태로 표시하고 노란색으로 강조한다.
7. WHEN product_match_confidence가 0.70 미만이면, THE PO_Module SHALL 해당 라인을 "매칭 실패" 상태로 표시하고 빨간색으로 강조한다.
8. THE PO_Module SHALL parsed_color에 대해서도 color_aliases 테이블과 매칭을 수행하고, matched_color_id와 color_match_confidence에 결과를 저장한다.

### Requirement 17: 신규 vs 기존 제품 자동 분류 (G-19)

**User Story:** MK 개발팀 담당자로서, PO 수신 시 신규 아이템과 기존 아이템을 자동으로 분류하여, 신규 제품 개발 프로세스를 빠르게 시작하고 싶다.

#### Acceptance Criteria

1. WHEN PO 파싱이 완료되면, THE PO_Module SHALL 각 po_parse_line에 대해 products 테이블과 product_aliases 테이블을 조회하여 기존 제품 여부를 판단한다.
2. WHEN matched_product_id가 존재하고 product_match_confidence가 0.70 이상이면, THE PO_Module SHALL 해당 라인의 is_new_product를 false로 설정한다.
3. WHEN matched_product_id가 NULL이거나 product_match_confidence가 0.70 미만이면, THE PO_Module SHALL 해당 라인의 is_new_product를 true로 설정한다.
4. THE PO_Module SHALL PO 파싱 결과 화면에서 신규 제품 라인을 별도 섹션 또는 배지로 구분하여 표시한다.
5. THE PO_Module SHALL 신규 제품 건수를 PO 목록 화면에서 표시한다 (예: "신규 3건 / 기존 12건").

### Requirement 18: PO 파싱 결과 확인 화면 (G-08, G-16)

**User Story:** 오더팀 담당자로서, PO 원본과 파싱 결과를 나란히 비교하여, 파싱 정확도를 확인하고 오류를 수정하고 싶다.

#### Acceptance Criteria

1. THE PO_Module SHALL PO 파싱 결과 확인 화면을 좌우 분할 레이아웃으로 구성한다: 좌측에 원본 PO 뷰어(File_Module 미리보기), 우측에 파싱 결과 테이블.
2. THE PO_Module SHALL 파싱 결과 테이블에 다음 컬럼을 표시한다: 라인번호, 원본 Description, 파싱된 Description, 매칭된 제품명, 제품 매칭 신뢰도, 원본 칼라, 매칭된 칼라, 수량, 단가, 단위, 납기, 신규/기존 구분.
3. THE PO_Module SHALL 각 라인의 Parse_Confidence를 시각적으로 표시한다: 0.85 이상=초록 배지, 0.70~0.85=노란 배지, 0.70 미만=빨간 배지.
4. THE PO_Module SHALL PO 전체의 평균 Parse_Confidence를 상단에 표시한다.
5. THE PO_Module SHALL 낮은 신뢰도(0.70 미만) 라인을 상단에 우선 배치하거나 강조 표시하여 담당자의 주의를 유도한다.
6. WHEN 사용자가 파싱 결과 테이블의 셀을 클릭하면, THE PO_Module SHALL 해당 셀을 인라인 편집 모드로 전환하여 값을 수정할 수 있도록 한다.
7. WHEN 사용자가 매칭된 제품명 셀을 클릭하면, THE PO_Module SHALL 제품 검색 Popover를 표시하여 다른 제품을 선택할 수 있도록 한다.
8. WHEN 사용자가 매칭된 칼라 셀을 클릭하면, THE PO_Module SHALL 칼라 검색 Popover를 표시하여 다른 칼라를 선택할 수 있도록 한다.
9. THE PO_Module SHALL 파싱 방법(TEMPLATE/LLM/OCR)과 파싱 소요 시간을 상단에 표시한다.

### Requirement 19: 파싱 결과 승인 워크플로우 (G-10, G-11)

**User Story:** 오더팀 담당자로서, 파싱 결과를 일괄 승인하거나 개별 수정 후 승인하여, 확인된 PO 데이터를 OrderLine으로 변환하고 싶다.

#### Acceptance Criteria

1. THE PO_Module SHALL 파싱 결과 확인 화면에 "전체 승인", "선택 승인", "전체 거부(재파싱)" 버튼을 제공한다.
2. WHEN 사용자가 "전체 승인" 버튼을 클릭하면, THE System SHALL Confirmation_Dialog를 표시하고, 확인 시 모든 po_parse_lines의 line_status를 APPROVED로 업데이트한다.
3. WHEN 사용자가 개별 라인의 체크박스를 선택하고 "선택 승인" 버튼을 클릭하면, THE PO_Module SHALL 선택된 라인만 APPROVED로 업데이트한다.
4. WHEN 사용자가 개별 라인의 값을 수정하면, THE PO_Module SHALL 해당 라인의 line_status를 MODIFIED로, modified_by를 현재 사용자로, modified_at을 현재 시각으로 업데이트한다.
5. WHEN 사용자가 "전체 거부(재파싱)" 버튼을 클릭하면, THE PO_Module SHALL Confirmation_Dialog를 표시하고, 확인 시 purchase_orders의 status를 RECEIVED로 되돌리고 재파싱을 시작한다.
6. WHEN 라인이 APPROVED 상태가 되면, THE PO_Module SHALL 해당 라인의 데이터를 기반으로 order_lines 테이블에 새 OrderLine 레코드를 생성한다.
7. THE PO_Module SHALL OrderLine 생성 시 다음 필드를 매핑한다: product_id←matched_product_id, color_id←matched_color_id, po_number←purchase_orders.po_number, supplier_name←suppliers.name, quantity←parsed_quantity, selling_price←parsed_unit_price, unit←parsed_unit, supplier_requested_etd←parsed_delivery_date, destination←parsed_destination, brand←purchase_orders.brand, season_id←purchase_orders.season_id.
8. WHEN 모든 라인이 승인되면, THE PO_Module SHALL purchase_orders의 status를 CONFIRMED로, confirmed_by를 현재 사용자로, confirmed_at을 현재 시각으로 업데이트한다.
9. THE PO_Module SHALL 승인/거부 액션을 po_parse_history 테이블에 기록한다.
10. WHEN OrderLine 생성이 완료되면, THE System SHALL Toast 알림으로 "PO #{po_number}: {N}건의 오더 라인이 생성되었습니다" 메시지를 표시한다.

### Requirement 20: PO 목록 화면 (G-14)

**User Story:** 오더팀 담당자로서, 모든 PO를 상태별로 필터링하여 조회하고, PO 처리 현황을 한눈에 파악하고 싶다.

#### Acceptance Criteria

1. THE PO_Module SHALL PO 목록을 shadcn/ui Table 컴포넌트로 표시하고, PO번호, 업체명, 브랜드, 시즌, 수신일, 파싱 방법, 신뢰도, 총 라인 수, 신규/기존 건수, 상태 컬럼을 포함한다.
2. THE PO_Module SHALL PO 상태별 필터를 제공한다: RECEIVED, PARSING, PARSED, CONFIRMED, REJECTED, 전체.
3. THE PO_Module SHALL 추가 필터를 제공한다: 업체 선택, 브랜드(MK/COACH/KS), 시즌, 수신일 범위, 파싱 방법.
4. THE PO_Module SHALL PO 목록에 텍스트 검색(PO번호, 업체명) 기능을 제공한다.
5. THE PO_Module SHALL PO 목록에 컬럼별 오름차순/내림차순 정렬 기능을 제공한다.
6. THE PO_Module SHALL PO 목록에 페이지네이션(페이지당 20/50/100건 선택)을 제공한다.
7. THE PO_Module SHALL 각 PO 행에 상태별 색상 배지를 표시한다: RECEIVED=회색, PARSING=파란색, PARSED=노란색, CONFIRMED=초록색, REJECTED=빨간색.
8. WHEN 사용자가 PO 행을 클릭하면, THE PO_Module SHALL PO 상세 화면으로 이동한다.
9. THE PO_Module SHALL PO 목록 상단에 상태별 건수 요약 카드를 표시한다 (RECEIVED N건, PARSING N건, PARSED N건, CONFIRMED N건).

### Requirement 21: PO 상세 화면 (G-15)

**User Story:** 오더팀 담당자로서, PO의 헤더 정보와 연결된 OrderLine 목록을 상세 조회하여, PO 처리 이력을 확인하고 싶다.

#### Acceptance Criteria

1. THE PO_Module SHALL PO 상세 화면 상단에 PO 헤더 정보를 shadcn/ui Card로 표시한다: PO번호, 업체명, 브랜드, 시즌, 수신일, PO일자, 소스 유형, 파싱 방법, 신뢰도, 상태, 확인자, 확인일.
2. THE PO_Module SHALL PO 상세 화면에 연결된 OrderLine 목록을 Table로 표시한다: 제품명, 칼라, 수량, 단가, 합계, 납기, 상태.
3. THE PO_Module SHALL PO 상세 화면에 원본 PO 파일 미리보기 버튼을 제공하고, 클릭 시 File_Module의 미리보기를 표시한다.
4. THE PO_Module SHALL PO 상세 화면에 파싱 이력 탭을 제공하고, po_parse_history의 이력을 시간순으로 표시한다 (액션, 파싱 방법, 소요 시간, 수행자, 수행 시각).
5. WHEN PO 상태가 PARSED이면, THE PO_Module SHALL "파싱 결과 확인" 버튼을 표시하여 파싱 결과 확인 화면으로 이동할 수 있도록 한다.
6. THE PO_Module SHALL PO 상세 화면에 연결된 파일 목록(file_attachments)을 표시한다.

### Requirement 22: PO 파일 Storage 저장 (G-17)

**User Story:** 시스템 관리자로서, 모든 PO 원본 파일을 Supabase Storage에 안전하게 저장하여, 원본 보존과 감사 추적을 보장하고 싶다.

#### Acceptance Criteria

1. THE PO_Module SHALL 모든 PO 원본 파일을 Supabase Storage의 /po/{year}/{month}/ 경로에 저장한다.
2. THE PO*Module SHALL 파일명을 {po_number}*{supplier*short_name}*{timestamp}.{ext} 형식으로 저장하여 고유성을 보장한다.
3. THE PO_Module SHALL 저장된 파일의 경로를 file_attachments 테이블에 entity_type='purchase_order', entity_id=purchase_orders.id로 연결한다.
4. THE PO_Module SHALL Supabase Storage의 RLS 정책을 설정하여, 인증된 사용자만 PO 파일에 접근할 수 있도록 한다.
5. THE PO_Module SHALL 원본 파일의 삭제를 방지하고, soft delete만 허용한다 (file_attachments.deleted_at 설정).

### Requirement 23: PO 파싱 이력 관리 (G-18)

**User Story:** 오더팀 담당자로서, PO 파싱 이력을 조회하여, 파싱 방법·시간·확인자·수정 내역을 추적하고 싶다.

#### Acceptance Criteria

1. THE PO_Module SHALL 모든 파싱 관련 액션(PARSED, REPARSED, MODIFIED, APPROVED, REJECTED)을 po_parse_history 테이블에 기록한다.
2. THE PO_Module SHALL 파싱 이력에 다음 정보를 포함한다: 파싱 방법, 소요 시간(ms), 총 라인 수, 평균 신뢰도, 변경 내역(JSONB), 수행자, 수행 시각.
3. WHEN 사용자가 파싱 결과를 수정하면, THE PO_Module SHALL 수정 전후 값을 changes JSONB에 기록한다 (필드명, 이전 값, 새 값).
4. THE PO_Module SHALL PO 상세 화면의 파싱 이력 탭에서 이력을 시간 역순으로 표시한다.

### Requirement 24: PO 파싱 신뢰도 표시 (G-16)

**User Story:** 오더팀 담당자로서, PO 파싱 신뢰도를 시각적으로 확인하여, 낮은 신뢰도 건을 우선 검토하고 싶다.

#### Acceptance Criteria

1. THE PO_Module SHALL PO 목록 화면에서 각 PO의 parse_confidence를 색상 배지로 표시한다: 0.85 이상=초록, 0.70~0.85=노란, 0.70 미만=빨간.
2. THE PO_Module SHALL PO 목록을 신뢰도 오름차순으로 정렬하는 옵션을 제공하여, 낮은 신뢰도 건을 상단에 표시한다.
3. THE PO_Module SHALL 파싱 결과 확인 화면에서 각 라인의 product_match_confidence와 color_match_confidence를 개별적으로 표시한다.
4. THE PO_Module SHALL 낮은 신뢰도(0.70 미만) 라인 수를 PO 목록의 각 행에 표시한다 (예: "⚠ 3건").

### Requirement 25: 엔티티-파일 연결 (AE-04)

**User Story:** 사용자로서, PO, 출고, 개발 등 업무 엔티티와 관련 파일을 연결하여, 해당 건의 원본 문서를 즉시 조회하고 싶다.

#### Acceptance Criteria

1. THE File_Module SHALL 엔티티 상세 화면(PO 상세, 출고 상세 등)에 "첨부파일" 섹션을 제공하고, 연결된 파일 목록을 표시한다.
2. THE File_Module SHALL "첨부파일" 섹션에서 파일 추가(업로드 + 엔티티 연결) 기능을 제공한다.
3. THE File_Module SHALL 파일 목록에 파일명, 파일 유형 아이콘, 크기, 업로드일, 업로더를 표시한다.
4. WHEN 사용자가 파일 목록의 항목을 클릭하면, THE File_Module SHALL 해당 파일의 미리보기를 표시한다.
5. WHEN 사용자가 파일 삭제를 요청하면, THE System SHALL Confirmation_Dialog를 표시하고 확인 후 soft delete(deleted_at 설정)를 수행한다.
6. THE File_Module SHALL 다음 엔티티 유형을 지원한다: purchase_order, order_line, shipment, development_record, transfer_paper.

### Requirement 26: PO 사이드바 메뉴 통합

**User Story:** 사용자로서, 사이드바에서 PO 관리 메뉴에 접근하여, PO 관련 기능을 쉽게 사용하고 싶다.

#### Acceptance Criteria

1. THE System SHALL Layout_Module의 사이드바에 "PO 관리" 메뉴 그룹을 추가하고, 다음 하위 메뉴를 포함한다: PO 목록, PO 업로드, 파싱 템플릿 관리, Gmail 수집 설정.
2. THE System SHALL "PO 관리" 메뉴 그룹을 mk_order, coach_order, admin 역할에만 표시한다.
3. THE System SHALL 사이드바에 "파일 관리" 메뉴를 추가하고, 모든 인증된 사용자에게 표시한다.
4. THE System SHALL PO 목록 메뉴 옆에 미처리 PO 건수(status=PARSED) 배지를 표시한다.

### Requirement 27: 공통 UI/UX 패턴 — PO 모듈

**User Story:** 사용자로서, PO 관리 모듈에서 일관된 UI 패턴을 통해 직관적으로 작업하고 싶다.

#### Acceptance Criteria

1. THE PO_Module SHALL 모든 데이터 변경 성공/실패 시 Toast(Sonner) 알림을 표시한다.
2. THE PO_Module SHALL 모든 삭제 및 상태 변경(승인/거부) 전에 Confirmation_Dialog를 표시한다.
3. THE PO_Module SHALL 데이터 로딩 중 Skeleton 컴포넌트로 로딩 상태를 표시한다.
4. THE PO_Module SHALL 데이터가 없을 때 빈 상태 안내 메시지를 표시한다 (예: "등록된 PO가 없습니다. PO를 업로드하거나 Gmail 자동 수집을 설정하세요").
5. THE PO_Module SHALL 폼 제출 중 버튼에 로딩 스피너를 표시하고 중복 제출을 방지한다.
6. THE PO_Module SHALL 한국어를 기본 UI 언어로 사용한다.
7. THE PO_Module SHALL 통화 표시에 KRW(₩)와 USD($) 포맷을 자동 적용한다.
8. IF 서버 에러가 발생하면, THEN THE PO_Module SHALL 에러 메시지와 재시도 버튼을 표시한다.

### Requirement 28: PO 파싱 엔진 — 라운드트립 검증

**User Story:** 개발자로서, PO 파싱 엔진의 정확성을 검증하기 위해 파싱→직렬화→재파싱 라운드트립 속성을 보장하고 싶다.

#### Acceptance Criteria

1. THE Parse_Engine SHALL 파싱된 PO 라인 데이터를 표준 JSON 형식으로 직렬화하는 함수를 제공한다.
2. THE Parse_Engine SHALL 직렬화된 JSON을 다시 PO 라인 객체로 역직렬화하는 함수를 제공한다.
3. FOR ALL 유효한 PO 라인 객체에 대해, 직렬화 후 역직렬화한 결과는 원본 객체와 동일한 값을 가진다 (라운드트립 속성).
4. THE Parse_Engine SHALL Coach RMS 53열 파싱 결과에 대해, 파싱된 필드 값이 원본 Excel 셀 값과 데이터 타입 변환을 제외하고 일치함을 검증하는 유틸리티를 제공한다.
