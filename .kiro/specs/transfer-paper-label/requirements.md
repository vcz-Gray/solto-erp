# Requirements Document — SPEC-07 전사지 관리 + 라벨 생성

## Introduction

솔토 ERP 시스템의 전사지(Transfer Paper) 관리 모듈과 라벨 생성 모듈을 구축한다. 전사지는 청주 공장에서 제작되어 베트남/한국 공장으로 발송되며, 롤 번호(ST-XXXX) 기반으로 FG STOCK(완제품 재고)과 FILM STOCK(필름 재고) 이중 재고를 관리한다. 같은 전사지를 여러 아이템이 공유하지만 칼라명이 미묘하게 다르고, 아이템 퀄리티(두께, 소프트 등)에 따라 이름 변형이 발생하므로, 아이템명+칼라명+P코드 조합 기반 그룹핑 체계를 제공한다. PSD 파일에서 도수/분판 정보를 자동 추출하여 발주 시트에 연동한다. 코어 칼라는 상시 재고 유지 대상으로 별도 관리하며, 재고 부족 시 알림을 발송한다.

라벨 생성 모듈은 MK/Coach 브랜드별, 샘플/벌크 유형별 라벨 템플릿을 관리하고, 위클리/개발차트에서 발송 대상을 다건 선택하여 라벨을 일괄 생성한다. 라벨에 포함되는 정보(TO, ATTN, FROM, PO#, ITEM, COLOR, QTY, DATE)를 오더 데이터와 업체 마스터에서 자동 채우고, PDF로 생성하여 라벨 프린터로 인쇄한다.

### 선행 의존

- SPEC-06 (개발 관리): development_records 테이블, 개발차트 화면, 샘플 재고 모듈
- SPEC-01 (UI 재구축): shadcn/ui 컴포넌트 라이브러리, 레이아웃 시스템, 인증/권한 체계
- 기존 DB 스키마: products, colors, suppliers, factories, seasons, order_lines 테이블

### 설계 원칙

- 이중 재고 관리: FG STOCK(완제품)과 FILM STOCK(필름)을 분리 추적하되, 하나의 롤 번호로 통합 조회
- 그룹핑 우선: 동일 전사지를 공유하는 아이템들의 칼라명 변형을 P코드 기반으로 그룹핑하여 중복 발주 방지
- 자동 채움: 라벨 생성 시 오더 데이터와 업체 마스터에서 정보를 자동 채워 수동 입력 최소화
- PSD 자동화: 전사지 분판/도수 정보를 PSD 파일에서 자동 추출하여 수기 캡처 작업 제거

## Glossary

- **System**: 솔토 ERP 웹 애플리케이션 (Next.js 14+ App Router 기반)
- **Transfer_Module**: 전사지 재고 관리, 발주, 출고, 그룹핑, PSD 파싱을 담당하는 모듈 (M-01~M-10)
- **Label_Module**: 라벨 유형 관리, 라벨 생성, 미리보기, PDF 출력, 이력 관리를 담당하는 모듈 (N-01~N-06)
- **Transfer_Paper**: 전사지 레코드. transfer_papers 테이블에 저장. 롤 번호 기반 개별 전사지 정보
- **Roll_Number**: 전사지 롤 고유 번호. ST-XXXX 형식 (예: ST-0001)
- **FG_Stock**: Finished Goods Stock. 완제품 전사지 재고 수량
- **Film_Stock**: 필름 전사지 재고 수량. FG_Stock과 별도로 추적
- **Core_Color**: 코어 칼라. 상시 재고를 유지해야 하는 주요 칼라. 재고 부족 시 즉시 알림 대상
- **Transfer_Order**: 전사지 발주 레코드. transfer_orders 테이블에 저장. 청주 공장에 대한 발주 정보
- **Transfer_Shipment**: 전사지 출고 레코드. transfer_shipments 테이블에 저장. 베트남/한국 공장으로의 출고 정보
- **Transfer_Group**: 전사지 그룹. 아이템명+칼라명+P코드 조합으로 동일 전사지를 공유하는 아이템들의 그룹
- **Plate_Count**: 도수. 전사지 인쇄에 사용되는 판 수
- **Separation_Info**: 분판 정보. PSD 파일에서 추출한 칼라별 레이어 구조
- **P_Code**: Coach 칼라 고유 코드. 전사지 그룹핑의 핵심 키
- **PSD_Parser**: psd-tools 기반 PSD 파일 파싱 엔진. Supabase Edge Function에서 실행
- **Label**: 발송 라벨 레코드. labels 테이블에 저장. 발송 대상별 라벨 정보
- **Label_Template**: 라벨 템플릿. 브랜드(MK/Coach)와 유형(샘플/벌크)별 라벨 레이아웃 정의
- **Label_Batch**: 라벨 일괄 생성 단위. 다건 선택 후 한 번에 생성된 라벨 그룹
- **OrderLine**: 위클리 마스터의 개별 오더 행 (order_lines 테이블)
- **Development_Record**: 개발차트의 개별 레코드 (development_records 테이블)
- **Supplier**: 수신 업체 정보 (suppliers 테이블)
- **PDF_Renderer**: @react-pdf/renderer 라이브러리. 라벨 및 출고 문서 PDF 생성에 사용
- **Coach_Dev_User**: 코치 개발팀 담당자 역할 (role = 'coach_dev')
- **MK_Dev_User**: MK 개발팀 담당자 역할 (role = 'mk_dev')
- **Shipping_User**: 출고팀 담당자 역할 (role = 'shipping')
- **Admin_User**: 시스템 관리자 역할 (role = 'admin')
- **Confirmation_Dialog**: 중요 데이터 변경 전 사용자 의사를 확인하는 모달 다이얼로그

## Requirements

### Requirement 1: DB 스키마 — transfer_papers 테이블 (M-09)

**User Story:** 개발자로서, 전사지 재고 데이터를 저장하는 transfer_papers 테이블을 생성하여, 롤 번호 기반 이중 재고 관리의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL transfer_papers 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), roll_number(VARCHAR 20 UNIQUE), product_id(UUID FK→products), color_id(UUID FK→colors), p_code(VARCHAR 50), plate_count(INTEGER), fg_stock(DECIMAL 10,2 NOT NULL DEFAULT 0), film_stock(DECIMAL 10,2 NOT NULL DEFAULT 0), is_core_color(BOOLEAN DEFAULT false), min_threshold_fg(DECIMAL 10,2 DEFAULT 0), min_threshold_film(DECIMAL 10,2 DEFAULT 0), group_id(UUID FK→transfer_groups), notes(TEXT), created_at(TIMESTAMPTZ), updated_at(TIMESTAMPTZ), created_by(UUID FK→auth.users), updated_by(UUID FK→auth.users), deleted_at(TIMESTAMPTZ).
2. THE System SHALL transfer_papers 테이블에 roll_number 유니크 인덱스를 생성한다 (deleted_at IS NULL 조건부).
3. THE System SHALL transfer_papers 테이블에 product_id, color_id, p_code, is_core_color, group_id 컬럼에 인덱스를 생성한다.
4. THE System SHALL transfer_papers 테이블에 RLS 정책을 적용하여, coach_dev 역할은 전체 데이터에 CRUD 접근하고, shipping 역할은 전체 데이터에 CRU 접근하고, mk_dev와 mk_order, coach_order 역할은 읽기 전용 접근하도록 제한한다. admin 역할은 전체 데이터에 접근할 수 있다.
5. THE System SHALL transfer_papers 테이블에 audit_logs 트리거를 연결하여 INSERT/UPDATE/DELETE 시 변경 이력을 기록한다.

### Requirement 2: DB 스키마 — transfer_groups 테이블 (M-07)

**User Story:** 개발자로서, 전사지 그룹핑 데이터를 저장하는 transfer_groups 테이블을 생성하여, 아이템명+칼라명+P코드 조합 기반 그룹 관리의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL transfer_groups 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), group_name(VARCHAR 300 NOT NULL), base_item_name(VARCHAR 200), base_color_name(VARCHAR 100), p_code(VARCHAR 50), quality_variants(JSONB DEFAULT '[]'), notes(TEXT), created_at(TIMESTAMPTZ), updated_at(TIMESTAMPTZ), created_by(UUID FK→auth.users).
2. THE System SHALL transfer_groups 테이블에 p_code 인덱스를 생성한다.
3. THE System SHALL transfer_groups 테이블에 base_item_name + base_color_name + p_code 복합 유니크 제약 조건을 설정한다.

### Requirement 3: DB 스키마 — transfer_orders 테이블 (M-03, M-04)

**User Story:** 개발자로서, 전사지 발주 정보를 저장하는 transfer_orders 테이블을 생성하여, 청주 공장 발주 등록 및 상태 추적의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL transfer_orders 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), order_number(VARCHAR 50 UNIQUE), transfer_paper_id(UUID FK→transfer_papers), product_id(UUID FK→products), color_id(UUID FK→colors), p_code(VARCHAR 50), quantity(DECIMAL 10,2 NOT NULL), plate_count(INTEGER), separation_count(INTEGER), psd_file_path(TEXT), psd_parsed_data(JSONB), order_status(VARCHAR 20 NOT NULL, CHECK ORDERED/PRODUCING/COMPLETED), ordered_at(DATE NOT NULL), expected_completion_date(DATE), completed_at(DATE), notes(TEXT), created_at(TIMESTAMPTZ), updated_at(TIMESTAMPTZ), created_by(UUID FK→auth.users), updated_by(UUID FK→auth.users), deleted_at(TIMESTAMPTZ).
2. THE System SHALL transfer_orders 테이블에 order_number 유니크 인덱스를 생성한다 (deleted_at IS NULL 조건부).
3. THE System SHALL transfer_orders 테이블에 transfer_paper_id, order_status, ordered_at 컬럼에 인덱스를 생성한다.
4. THE System SHALL transfer_orders 테이블에 audit_logs 트리거를 연결하여 INSERT/UPDATE/DELETE 시 변경 이력을 기록한다.

### Requirement 4: DB 스키마 — transfer_shipments 테이블 (M-05, M-06)

**User Story:** 개발자로서, 전사지 출고 정보를 저장하는 transfer_shipments 테이블을 생성하여, 베트남/한국 공장으로의 출고 등록 및 문서 생성의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL transfer_shipments 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), shipment_number(VARCHAR 50 UNIQUE), destination_factory_id(UUID FK→factories), destination_type(VARCHAR 10 NOT NULL, CHECK EXPORT/DOMESTIC), shipment_date(DATE NOT NULL), ship_method(VARCHAR 10, CHECK AIR/SEA/TRUCK), total_rolls(INTEGER), total_quantity(DECIMAL 12,2), document_type(VARCHAR 30, CHECK INVOICE_PL_CONTRACT/TRANSACTION_STATEMENT), invoice_number(VARCHAR 50), document_file_paths(JSONB DEFAULT '[]'), status(VARCHAR 20 NOT NULL, CHECK DRAFT/CONFIRMED/CANCELLED), confirmed_by(UUID FK→auth.users), confirmed_at(TIMESTAMPTZ), notes(TEXT), created_at(TIMESTAMPTZ), updated_at(TIMESTAMPTZ), created_by(UUID FK→auth.users), updated_by(UUID FK→auth.users), deleted_at(TIMESTAMPTZ).
2. THE System SHALL transfer_shipment_lines 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), transfer_shipment_id(UUID FK→transfer_shipments ON DELETE CASCADE), transfer_paper_id(UUID FK→transfer_papers), quantity(DECIMAL 10,2 NOT NULL), stock_type(VARCHAR 10 NOT NULL, CHECK FG/FILM), notes(TEXT), created_at(TIMESTAMPTZ).
3. THE System SHALL transfer_shipments 테이블에 destination_factory_id, status, shipment_date 컬럼에 인덱스를 생성한다.
4. THE System SHALL transfer_shipment_lines 테이블에 transfer_shipment_id, transfer_paper_id 인덱스를 생성한다.
5. THE System SHALL transfer_shipments 테이블에 audit_logs 트리거를 연결하여 INSERT/UPDATE/DELETE 시 변경 이력을 기록한다.

### Requirement 5: DB 스키마 — labels 및 label_templates 테이블 (N-01, N-06)

**User Story:** 개발자로서, 라벨 템플릿과 라벨 생성 이력을 저장하는 테이블을 생성하여, 브랜드/유형별 라벨 관리의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL label_templates 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), template_name(VARCHAR 100 NOT NULL), brand(VARCHAR 10 NOT NULL, CHECK MK/COACH), label_type(VARCHAR 10 NOT NULL, CHECK SAMPLE/BULK), layout_config(JSONB NOT NULL), is_active(BOOLEAN DEFAULT true), created_at(TIMESTAMPTZ), updated_at(TIMESTAMPTZ), created_by(UUID FK→auth.users).
2. THE System SHALL labels 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), label_template_id(UUID FK→label_templates), batch_id(UUID), source_type(VARCHAR 20 NOT NULL, CHECK ORDER_LINE/DEVELOPMENT_RECORD), source_id(UUID NOT NULL), to_company(VARCHAR 200), attn(VARCHAR 200), from_company(VARCHAR 200 DEFAULT 'SOLTO'), po_number(VARCHAR 100), item_name(VARCHAR 200), color_name(VARCHAR 100), quantity(DECIMAL 12,2), label_date(DATE), file_path(TEXT), status(VARCHAR 20, CHECK GENERATED/PRINTED), printed_at(TIMESTAMPTZ), printed_by(UUID FK→auth.users), created_at(TIMESTAMPTZ), created_by(UUID FK→auth.users).
3. THE System SHALL labels 테이블에 batch_id, source_type + source_id, label_template_id, created_at 컬럼에 인덱스를 생성한다.
4. THE System SHALL label_templates 테이블에 brand + label_type 복합 인덱스를 생성한다.
5. THE System SHALL label_templates 테이블에 기본 템플릿 시드 데이터를 포함한다: MK 샘플, MK 벌크, Coach 샘플, Coach 벌크 (4종).

### Requirement 6: 전사지 재고 현황 화면 (M-01)

**User Story:** 코치 개발팀 담당자로서, 전사지 재고를 롤 번호 기반으로 조회하여, FG STOCK과 FILM STOCK 현황을 한눈에 파악하고 싶다.

#### Acceptance Criteria

1. THE Transfer_Module SHALL 전사지 재고 현황 화면을 제공하고, transfer_papers 테이블의 레코드를 TanStack Table v8 기반 테이블로 표시한다.
2. THE Transfer_Module SHALL 재고 현황 테이블에 다음 컬럼을 포함한다: 롤 번호, 아이템명, 칼라명, P코드, 도수, FG STOCK, FILM STOCK, 코어 칼라 여부, 그룹명.
3. THE Transfer_Module SHALL FG STOCK과 FILM STOCK을 각각 별도 컬럼으로 표시하고, 재고 수량에 따라 색상을 적용한다: 정상=기본색, 임계값 이하=빨간색.
4. THE Transfer_Module SHALL 재고 현황에 아이템명, 칼라명, P코드, 롤 번호 텍스트 검색 기능을 제공한다.
5. THE Transfer_Module SHALL 재고 현황에 코어 칼라 필터, 재고 부족 필터, 그룹별 필터를 제공한다.
6. THE Transfer_Module SHALL 재고 현황에 컬럼별 오름차순/내림차순 정렬 기능을 제공한다.
7. THE Transfer_Module SHALL 재고 현황에 페이지네이션(페이지당 20/50/100건 선택)을 제공한다.
8. THE Transfer_Module SHALL 재고 현황 하단에 총 롤 수, 총 FG STOCK 합계, 총 FILM STOCK 합계, 재고 부족 건수를 요약 표시한다.

### Requirement 7: 코어 칼라 관리 (M-02)

**User Story:** 코치 개발팀 담당자로서, 상시 재고를 유지해야 하는 코어 칼라를 별도 섹션으로 관리하여, 재고 부족에 즉시 대응하고 싶다.

#### Acceptance Criteria

1. THE Transfer_Module SHALL 전사지 재고 현황 화면 상단에 코어 칼라 전용 섹션을 제공하고, is_core_color=true인 전사지를 카드 형태로 표시한다.
2. THE Transfer_Module SHALL 코어 칼라 카드에 칼라명, P코드, FG STOCK, FILM STOCK, 임계값을 표시한다.
3. WHEN 코어 칼라의 fg_stock이 min_threshold_fg 이하이거나 film_stock이 min_threshold_film 이하인 경우, THE Transfer_Module SHALL 해당 카드를 빨간색 테두리로 강조하고 "재고 부족" 배지를 표시한다.
4. THE Transfer_Module SHALL 전사지 레코드의 코어 칼라 지정/해제 기능을 제공한다 (토글 스위치).
5. THE Transfer_Module SHALL 코어 칼라별 최소 재고 임계값(FG/FILM 각각)을 설정할 수 있는 기능을 제공한다.

### Requirement 8: 전사지 발주 등록 (M-03)

**User Story:** 코치 개발팀 담당자로서, 청주 공장에 전사지 발주를 등록하여, 아이템+칼라+P코드 조합별 발주를 체계적으로 관리하고 싶다.

#### Acceptance Criteria

1. THE Transfer_Module SHALL 전사지 발주 등록 화면을 제공하고, 아이템(products 드롭다운), 칼라(colors 드롭다운), P코드, 수량, 도수(plate_count), 분판 수(separation_count) 입력 필드를 포함한다.
2. THE Transfer_Module SHALL 발주 번호를 "TO-{YY}{MM}-{XXXX}" 형식으로 자동 채번한다 (예: TO-2603-0001).
3. WHEN 사용자가 발주를 등록하면, THE Transfer_Module SHALL transfer_orders 테이블에 order_status=ORDERED로 레코드를 생성한다.
4. THE Transfer_Module SHALL 발주 등록 시 기존 transfer_papers에 해당 롤이 존재하면 자동 연결하고, 존재하지 않으면 새로운 transfer_papers 레코드 생성을 제안한다.
5. THE Transfer_Module SHALL 발주 등록 시 PSD 파일 업로드 필드를 제공하여, 분판 정보를 첨부할 수 있도록 한다.
6. THE Transfer_Module SHALL 발주 등록 완료 시 Toast 알림으로 결과를 표시한다.

### Requirement 9: 발주 상태 추적 (M-04)

**User Story:** 코치 개발팀 담당자로서, 전사지 발주의 진행 상태를 추적하여, 제작 현황을 파악하고 싶다.

#### Acceptance Criteria

1. THE Transfer_Module SHALL 전사지 발주 목록 화면을 제공하고, transfer_orders 테이블의 레코드를 테이블로 표시한다.
2. THE Transfer_Module SHALL 발주 목록에 다음 컬럼을 포함한다: 발주 번호, 아이템명, 칼라명, P코드, 수량, 도수, 분판 수, 발주 상태, 발주일, 예상 완료일, 완료일.
3. THE Transfer_Module SHALL 발주 상태를 다음 순서로 관리한다: ORDERED(발주) → PRODUCING(제작중) → COMPLETED(완료).
4. THE Transfer_Module SHALL 각 발주 행의 상태를 색상 배지로 표시한다: ORDERED=회색, PRODUCING=파란색, COMPLETED=초록색.
5. WHEN 발주 상태가 COMPLETED로 변경되면, THE Transfer_Module SHALL 해당 transfer_papers의 fg_stock 또는 film_stock을 발주 수량만큼 증가시킨다.
6. THE Transfer_Module SHALL 발주 상태 변경 시 변경 이력을 audit_logs에 기록한다.
7. THE Transfer_Module SHALL 발주 목록에 상태별, 기간별 필터를 제공한다.

### Requirement 10: 전사지 출고 등록 (M-05)

**User Story:** 출고팀 담당자로서, 전사지를 베트남 또는 한국 공장으로 출고 등록하여, 출고 시 재고를 자동 차감하고 싶다.

#### Acceptance Criteria

1. THE Transfer_Module SHALL 전사지 출고 등록 화면을 제공하고, 출고 대상 공장(factories 드롭다운), 출고일, 배송 방법(AIR/SEA/TRUCK) 선택 필드를 포함한다.
2. THE Transfer_Module SHALL 출고 대상 전사지를 다건 선택할 수 있는 체크박스를 제공하고, 각 전사지에 대해 출고 수량과 재고 유형(FG/FILM) 입력 필드를 표시한다.
3. IF 입력된 출고 수량이 해당 전사지의 현재 재고(fg_stock 또는 film_stock)를 초과하면, THEN THE Transfer_Module SHALL 경고 메시지를 표시하고 사용자에게 초과 출고 여부를 Confirmation_Dialog로 확인한다.
4. WHEN 출고가 확정되면, THE Transfer_Module SHALL transfer_shipments 및 transfer_shipment_lines 레코드를 생성하고, 각 전사지의 fg_stock 또는 film_stock을 출고 수량만큼 감소시킨다.
5. THE Transfer_Module SHALL 출고 확정 프로세스를 단일 데이터베이스 트랜잭션으로 실행하여, 부분 실패 시 전체 롤백한다.
6. THE Transfer_Module SHALL 출고 대상 공장의 위치(해외/국내)에 따라 destination_type을 자동 설정한다: 베트남 공장=EXPORT, 한국 공장=DOMESTIC.
7. THE Transfer_Module SHALL 출고 등록 완료 시 Toast 알림으로 결과를 표시한다.

### Requirement 11: 전사지 출고 문서 자동 생성 (M-06)

**User Story:** 출고팀 담당자로서, 전사지 출고 확정 시 출고 유형에 맞는 문서가 자동 생성되어, 수동 문서 작성을 제거하고 싶다.

#### Acceptance Criteria

1. WHEN 해외 출고(destination_type=EXPORT)가 확정되면, THE Transfer_Module SHALL 인보이스(Invoice), 패킹리스트(PL), 계약서(Contract) 3종 문서를 @react-pdf/renderer로 PDF 생성한다.
2. WHEN 국내 출고(destination_type=DOMESTIC)가 확정되면, THE Transfer_Module SHALL 거래명세표를 PDF로 자동 생성한다.
3. THE Transfer_Module SHALL 생성된 문서를 Supabase Storage의 transfer-docs/{year}/{month}/ 경로에 저장하고, transfer_shipments.document_file_paths에 파일 경로를 기록한다.
4. THE Transfer_Module SHALL 출고 문서에 다음 정보를 포함한다: 출고 번호, 출고일, 출고 공장, 수신 공장, 전사지 목록(롤 번호, 아이템명, 칼라명, 수량), 총 수량, 총 롤 수.
5. THE Transfer_Module SHALL 출고 문서 미리보기 기능을 제공하여, 확정 전 내용을 확인할 수 있도록 한다.
6. THE Transfer_Module SHALL 출고 문서 다운로드 기능을 제공한다.

### Requirement 12: 전사지 그룹핑 (M-07)

**User Story:** 코치 개발팀 담당자로서, 동일 전사지를 공유하는 아이템들을 그룹핑하여, 칼라명 변형에도 불구하고 전사지를 통합 관리하고 싶다.

#### Acceptance Criteria

1. THE Transfer_Module SHALL 전사지 그룹 관리 화면을 제공하고, transfer_groups 테이블의 레코드를 테이블로 표시한다.
2. THE Transfer_Module SHALL 그룹 생성 폼을 제공하고, 기본 아이템명, 기본 칼라명, P코드 입력 필드를 포함한다.
3. THE Transfer_Module SHALL 그룹에 퀄리티별 이름 변형(quality_variants JSONB)을 등록할 수 있는 기능을 제공한다 (예: "SIGNATURE SOFT" → "SIGNATURE SM SOFT", "SIG SM SOFT" 등).
4. THE Transfer_Module SHALL 전사지 레코드를 그룹에 수동으로 할당/해제할 수 있는 드래그앤드롭 또는 드롭다운 UI를 제공한다.
5. THE Transfer_Module SHALL P코드가 동일한 전사지를 자동 그룹핑 후보로 제안하는 기능을 제공한다.
6. THE Transfer_Module SHALL 그룹별 전사지 목록과 총 재고(FG+FILM 합계)를 표시한다.
7. WHEN 신규 전사지가 등록되고 P코드가 기존 그룹과 일치하면, THE Transfer_Module SHALL 해당 그룹에 자동 할당을 제안한다.

### Requirement 13: PSD 분판 정보 자동 추출 (M-08)

**User Story:** 코치 개발팀 담당자로서, PSD 파일에서 도수와 분판 정보를 자동 추출하여, 수기 캡처 작업을 제거하고 발주 시트에 자동 연동하고 싶다.

#### Acceptance Criteria

1. THE Transfer_Module SHALL PSD 파일 업로드 기능을 제공하고, 업로드된 파일을 Supabase Storage에 저장한다.
2. WHEN PSD 파일이 업로드되면, THE PSD_Parser SHALL Supabase Edge Function에서 psd-tools를 사용하여 PSD 파일을 파싱하고, 다음 정보를 추출한다: 도수(레이어 그룹 수), 칼라별 레이어 이름, 레이어 구조(그룹/하위 레이어 트리).
3. THE Transfer_Module SHALL PSD 파싱 결과를 미리보기 화면으로 표시하고, 추출된 도수, 칼라 목록, 레이어 구조를 시각적으로 표시한다.
4. WHEN 사용자가 파싱 결과를 확인하면, THE Transfer_Module SHALL transfer_orders.psd_parsed_data JSONB에 파싱 결과를 저장하고, plate_count와 separation_count를 자동 채운다.
5. IF PSD 파일 파싱에 실패하면, THEN THE Transfer_Module SHALL 오류 메시지를 표시하고 수동 입력으로 전환할 수 있도록 한다.
6. FOR ALL 유효한 PSD 파일에 대해, 파싱하여 추출한 도수와 레이어 구조를 JSON으로 직렬화한 후 다시 역직렬화하면 원본 파싱 결과와 동일한 데이터를 생성한다 (라운드트립 속성).

### Requirement 14: 전사지 재고 부족 알림 (M-10)

**User Story:** 코치 개발팀 담당자로서, 전사지 재고가 임계값 이하로 떨어지면 알림을 수신하여, 재고 부족에 사전 대응하고 싶다.

#### Acceptance Criteria

1. THE Transfer_Module SHALL transfer_papers 레코드별 최소 재고 임계값(min_threshold_fg, min_threshold_film)을 설정할 수 있는 기능을 제공한다.
2. WHEN transfer_papers의 fg_stock이 min_threshold_fg 이하로 감소하거나 film_stock이 min_threshold_film 이하로 감소하면, THE Transfer_Module SHALL coach_dev 역할 사용자에게 인앱 알림("전사지 재고 부족: {롤 번호} / {칼라명} / FG: {fg_stock} / FILM: {film_stock}")을 생성한다.
3. THE Transfer_Module SHALL 재고 부족 알림 발생 시 해당 사용자에게 이메일 알림도 동시에 발송한다.
4. WHEN 코어 칼라(is_core_color=true)의 재고가 부족하면, THE Transfer_Module SHALL 알림 우선순위를 높여 즉시 알림을 발송한다.
5. THE Transfer_Module SHALL 재고 현황 화면에서 부족 전사지를 상단에 우선 표시하는 정렬 옵션을 제공한다.

### Requirement 15: 라벨 유형 관리 (N-01)

**User Story:** MK/Coach 개발팀 담당자로서, 브랜드별·유형별 라벨 템플릿을 관리하여, 발송 목적에 맞는 라벨을 생성하고 싶다.

#### Acceptance Criteria

1. THE Label_Module SHALL 라벨 템플릿 관리 화면을 제공하고, label_templates 테이블의 레코드를 카드 형태로 표시한다.
2. THE Label_Module SHALL 4종 기본 템플릿을 제공한다: MK 샘플, MK 벌크, Coach 샘플, Coach 벌크.
3. THE Label_Module SHALL 각 템플릿의 레이아웃 설정(layout_config JSONB)을 편집할 수 있는 기능을 제공한다: 라벨 크기(가로×세로), 폰트 크기, 필드 배치, 로고 포함 여부.
4. THE Label_Module SHALL 템플릿 활성화/비활성화(is_active) 토글을 제공한다.
5. THE Label_Module SHALL 새로운 커스텀 템플릿을 추가할 수 있는 기능을 제공한다.
6. THE Label_Module SHALL 템플릿 관리를 mk_dev, coach_dev, admin 역할에만 허용한다.

### Requirement 16: 라벨 일괄 생성 (N-02, N-03)

**User Story:** MK/Coach 개발팀 담당자로서, 위클리 또는 개발차트에서 발송 대상을 다건 선택하여 라벨을 일괄 생성하고, 라벨 정보가 자동으로 채워지도록 하고 싶다.

#### Acceptance Criteria

1. THE Label_Module SHALL 위클리 마스터(order_lines) 화면에서 다건 선택 후 "라벨 생성" 버튼을 제공한다.
2. THE Label_Module SHALL 개발차트(development_records) 화면에서 다건 선택 후 "라벨 생성" 버튼을 제공한다.
3. WHEN 사용자가 발송 대상을 선택하고 "라벨 생성" 버튼을 클릭하면, THE Label_Module SHALL 라벨 생성 화면으로 이동하고, 선택된 건의 정보를 자동 채운다.
4. THE Label_Module SHALL 라벨에 다음 정보를 자동 채운다: TO(수신 업체명, suppliers.name), ATTN(담당자명, suppliers.contact_name), FROM(SOLTO 고정), PO#(order_lines.po_number), ITEM(products.canonical_name), COLOR(colors.canonical_name), QTY(수량), DATE(현재 날짜).
5. THE Label_Module SHALL 자동 채워진 정보를 사용자가 수동으로 수정할 수 있도록 편집 가능한 필드로 제공한다.
6. THE Label_Module SHALL 라벨 생성 시 브랜드와 유형에 맞는 템플릿을 자동 선택하고, 사용자가 다른 템플릿으로 변경할 수 있도록 한다.
7. THE Label_Module SHALL 일괄 생성된 라벨에 동일한 batch_id를 부여하여 그룹으로 관리한다.

### Requirement 17: 라벨 템플릿 선택 및 수신처 자동 채움 (N-04)

**User Story:** MK/Coach 개발팀 담당자로서, 라벨 생성 시 적절한 템플릿이 자동 선택되고 수신처가 업체 마스터에서 자동 채워져, 수동 입력을 최소화하고 싶다.

#### Acceptance Criteria

1. WHEN OrderLine 기반 라벨 생성 시, THE Label_Module SHALL order_lines.brand 값에 따라 MK 또는 Coach 템플릿을 자동 선택한다.
2. THE Label_Module SHALL 라벨 유형(샘플/벌크)을 사용자가 선택할 수 있는 드롭다운을 제공하고, 기본값으로 SAMPLE을 설정한다.
3. THE Label_Module SHALL 수신처(TO, ATTN) 정보를 suppliers 테이블의 name, contact_name 필드에서 자동 채운다.
4. IF supplier의 contact_name이 NULL이면, THEN THE Label_Module SHALL ATTN 필드를 빈칸으로 표시하고 수동 입력을 유도한다.
5. THE Label_Module SHALL 최근 사용한 수신처 정보를 캐싱하여, 동일 업체 라벨 생성 시 빠르게 자동 채울 수 있도록 한다.

### Requirement 18: 라벨 미리보기 + PDF 생성 + 인쇄 (N-05)

**User Story:** MK/Coach 개발팀 담당자로서, 생성된 라벨을 미리보기로 확인하고 PDF로 생성하여 라벨 프린터로 인쇄하고 싶다.

#### Acceptance Criteria

1. THE Label_Module SHALL 라벨 미리보기 화면을 제공하고, 선택된 템플릿 레이아웃에 맞게 라벨을 렌더링한다.
2. THE Label_Module SHALL 다건 라벨 생성 시 모든 라벨을 그리드 형태로 미리보기 표시하고, 개별 라벨을 클릭하여 확대 보기할 수 있도록 한다.
3. WHEN 사용자가 "PDF 생성" 버튼을 클릭하면, THE Label_Module SHALL @react-pdf/renderer를 사용하여 라벨 PDF를 생성하고, Supabase Storage의 labels/{year}/{month}/ 경로에 저장한다.
4. THE Label_Module SHALL 생성된 PDF를 다운로드할 수 있는 버튼을 제공한다.
5. THE Label_Module SHALL "인쇄" 버튼을 제공하고, 클릭 시 브라우저 인쇄 다이얼로그를 호출하여 라벨 프린터로 인쇄할 수 있도록 한다.
6. THE Label_Module SHALL 라벨 PDF 생성 시 labels 테이블의 file_path를 업데이트하고 status를 GENERATED로 설정한다.
7. WHEN 사용자가 인쇄를 완료하면, THE Label_Module SHALL labels.status를 PRINTED로 업데이트하고 printed_at, printed_by를 기록한다.
8. FOR ALL 유효한 라벨 데이터에 대해, PDF를 생성한 후 PDF에서 텍스트를 추출하면 원본 라벨 데이터(TO, ATTN, FROM, PO#, ITEM, COLOR, QTY, DATE)와 동일한 값을 포함한다 (라운드트립 속성).

### Requirement 19: 라벨 생성 이력 관리 (N-06)

**User Story:** MK/Coach 개발팀 담당자로서, 라벨 생성 이력을 조회하여, 과거 라벨 발행 현황을 확인하고 재인쇄하고 싶다.

#### Acceptance Criteria

1. THE Label_Module SHALL 라벨 생성 이력 화면을 제공하고, labels 테이블의 레코드를 테이블로 표시한다.
2. THE Label_Module SHALL 이력 목록에 다음 컬럼을 포함한다: 생성일, 배치 ID, 템플릿명, 브랜드, 유형(샘플/벌크), TO(수신처), PO번호, 아이템명, 칼라명, 수량, 상태(GENERATED/PRINTED).
3. THE Label_Module SHALL 이력 목록에 브랜드별, 유형별, 상태별, 기간별 필터를 제공한다.
4. THE Label_Module SHALL 이력 목록에 수신처, PO번호, 아이템명 텍스트 검색 기능을 제공한다.
5. WHEN 사용자가 이력 행을 클릭하면, THE Label_Module SHALL 해당 라벨의 미리보기를 표시하고 "재인쇄" 버튼을 제공한다.
6. THE Label_Module SHALL 배치 단위로 이력을 그룹핑하여 표시하는 뷰를 제공한다 (동일 batch_id의 라벨을 그룹으로 표시).

### Requirement 20: 전사지 관리 사이드바 메뉴 통합

**User Story:** 사용자로서, 사이드바에서 전사지 관리 및 라벨 생성 메뉴에 접근하여, 관련 기능을 쉽게 사용하고 싶다.

#### Acceptance Criteria

1. THE System SHALL 사이드바에 "전사지 관리" 메뉴 그룹을 추가하고, 다음 하위 메뉴를 포함한다: 재고 현황, 발주 관리, 출고 관리, 그룹 관리.
2. THE System SHALL 사이드바에 "라벨" 메뉴 그룹을 추가하고, 다음 하위 메뉴를 포함한다: 라벨 생성, 라벨 이력, 템플릿 관리.
3. THE System SHALL "전사지 관리" 메뉴 그룹을 coach_dev, shipping, admin 역할에 표시한다. mk_dev, mk_order, coach_order 역할에는 재고 현황 메뉴만 읽기 전용으로 표시한다.
4. THE System SHALL "라벨" 메뉴 그룹을 mk_dev, coach_dev, admin 역할에 표시한다.
5. THE System SHALL "재고 현황" 메뉴 옆에 재고 부족 건수(fg_stock ≤ min_threshold_fg 또는 film_stock ≤ min_threshold_film) 배지를 표시한다.

### Requirement 21: 공통 UI/UX 패턴 — 전사지 + 라벨 모듈

**User Story:** 사용자로서, 전사지 관리 및 라벨 생성 모듈에서 일관된 UI 패턴을 통해 직관적으로 작업하고 싶다.

#### Acceptance Criteria

1. THE Transfer_Module, Label_Module SHALL 모든 데이터 변경 성공/실패 시 Toast(Sonner) 알림을 표시한다.
2. THE Transfer_Module, Label_Module SHALL 모든 삭제 및 중요 상태 변경(출고 확정, 발주 상태 변경) 전에 Confirmation_Dialog를 표시한다.
3. THE Transfer_Module, Label_Module SHALL 데이터 로딩 중 Skeleton 컴포넌트로 로딩 상태를 표시한다.
4. THE Transfer_Module, Label_Module SHALL 데이터가 없을 때 빈 상태 안내 메시지를 표시한다.
5. THE Transfer_Module, Label_Module SHALL 폼 제출 중 버튼에 로딩 스피너를 표시하고 중복 제출을 방지한다.
6. THE Transfer_Module, Label_Module SHALL 한국어를 기본 UI 언어로 사용한다.
7. IF 서버 에러가 발생하면, THEN THE Transfer_Module, Label_Module SHALL 에러 메시지와 재시도 버튼을 표시한다.
