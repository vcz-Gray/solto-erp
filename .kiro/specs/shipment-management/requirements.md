# Requirements Document — SPEC-04 출고/선적 + 인보이스/PL 자동 생성

## Introduction

솔토 ERP 시스템의 출고/선적 관리 모듈을 구축한다. 공장에서 출고 통보(이메일/카카오톡)를 수신하면, 출고팀이 위클리 마스터에서 해당 오더 라인을 선택하고 실제 출고 수량/롤 수를 입력하여 출고를 확정한다. 출고 확정 시 Shipment + ShipmentLine 레코드가 생성되고, OrderLine.shipped_quantity가 자동 업데이트되며 row_color가 ORANGE로 변경된다. 동시에 Commercial Invoice(CI), Packing List(PL), 거래명세표(국내), 4-Point Inspection Report(시몬느 전용) 등 출고 문서가 자동 생성된다. 인보이스 번호는 V=베트남, K=한국, G=거래명세표 체계로 자동 채번된다. 출고 현황 대시보드를 통해 출고 예정/완료/미출고 잔량을 실시간으로 파악할 수 있다. 공장 출고 데이터 수신 자동화(J-16)와 국내 소규모 거래선 특화(J-17)를 포함한다.

### 선행 의존

- SPEC-02 (PO 관리): purchase_orders 테이블, OrderLine 데이터, 업체/공장 마스터 데이터
- 기존 DB 스키마: order_lines(shipped_quantity, row_color 필드), suppliers, products, colors, seasons, factories 테이블

### 설계 원칙

- 최소 오버헤드: 출고팀은 "공장 선택 → 오더 라인 선택 → 수량/롤 수 입력 → 확정" 4단계만 수행. 문서 생성·번호 채번·상태 업데이트는 시스템이 자동 처리
- CI + PL 세트 생성: Commercial Invoice와 Packing List는 항상 세트로 동시 생성 (내용 거의 동일, 용도만 다름)
- 기존 양식 유지: 현재 엑셀 기반 인보이스/패킹리스트/거래명세표 양식을 PDF/Excel로 그대로 재현
- 단일 소스: OrderLine 데이터가 출고의 유일한 데이터 소스. 별도 입력 최소화

## Glossary

- **System**: 솔토 ERP 웹 애플리케이션 (Next.js 14+ App Router 기반)
- **Shipment_Module**: 출고 등록, 확정, 문서 생성, 현황 대시보드를 관리하는 모듈 (J-01~J-17)
- **Shipment**: 출고 헤더 레코드. 공장, 출고일, 배송 방법, 인보이스 번호 등 출고 건 단위 정보를 저장
- **ShipmentLine**: 출고 라인 레코드. Shipment에 포함된 개별 오더 라인의 실제 출고 수량, 롤 수를 저장
- **OrderLine**: 위클리 마스터의 개별 오더 행 (order_lines 테이블). shipped_quantity, row_color 필드 포함
- **CI**: Commercial Invoice. 해외 출고 시 대금 청구를 위한 상업 송장 문서
- **PL**: Packing List. 출고 물품의 포장 명세서. CI와 항상 세트로 생성
- **Transaction_Statement**: 거래명세표. 국내 출고 건에 대한 한국 양식 거래 문서
- **Inspection_Report**: 4-Point Inspection Report. 시몬느 전용 품질 검사 보고서. PO별 시트, ROLL별 검사 데이터 포함
- **Invoice_Number**: 인보이스 번호. ST-{YY}-{PREFIX}{XXXX} 형식. V=베트남, K=한국, G=거래명세표
- **HS_Code**: Harmonized System Code. 해외 출고 시 CI에 포함되는 관세 분류 코드
- **Open_Qty**: 미출고 잔량. OrderLine의 주문 수량에서 shipped_quantity를 뺀 값
- **Ship_Method**: 배송 방법. AIR(항공), SEA(해운), TRUCK(육상) 중 하나
- **Factory**: 출고 공장 (유성 씨앤에프, 씨원케미칼, CNS, 베트남 공장 등)
- **Shipping_User**: 출고팀 담당자 역할 (role = 'shipping')
- **Factory_VN_User**: 베트남 공장 담당자 역할 (role = 'factory_vn')
- **Admin_User**: 시스템 관리자 역할 (role = 'admin')
- **Simonne**: 시몬느. 국내 거래선으로 4-Point Inspection Report가 필요한 특수 업체
- **PDF_Renderer**: @react-pdf/renderer 라이브러리. 출고 문서 PDF 생성에 사용
- **Excel_Generator**: SheetJS(xlsx) 라이브러리. 출고 문서 Excel 생성에 사용
- **Confirmation_Dialog**: 중요 데이터 변경 전 사용자 의사를 확인하는 모달 다이얼로그

## Requirements

### Requirement 1: DB 스키마 — shipments 테이블 (J-13)

**User Story:** 개발자로서, 출고 헤더 정보를 저장하는 shipments 테이블을 생성하여, 출고 등록·확정·문서 생성 워크플로우의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL shipments 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), factory_id(UUID FK→factories), supplier_id(UUID FK→suppliers), season_id(UUID FK→seasons), brand(VARCHAR 10, CHECK MK/COACH/KS), invoice_number(VARCHAR 50 UNIQUE), shipment_date(DATE), ship_method(VARCHAR 10, CHECK AIR/SEA/TRUCK), destination(VARCHAR 200), origin(VARCHAR 200), payment_terms(VARCHAR 200), total_lines(INTEGER), total_quantity(DECIMAL 12,2), total_rolls(INTEGER), total_weight_kg(DECIMAL 10,2), total_buying_amount(DECIMAL 15,2), total_selling_amount(DECIMAL 15,2), currency(VARCHAR 3 DEFAULT 'USD'), shipment_type(VARCHAR 20, CHECK EXPORT/DOMESTIC/SAMPLE), document_type(VARCHAR 20, CHECK CI_PL/TRANSACTION_STATEMENT), status(VARCHAR 20, CHECK DRAFT/CONFIRMED/CANCELLED), confirmed_by(UUID FK→auth.users), confirmed_at(TIMESTAMPTZ), notes(TEXT), created_at(TIMESTAMPTZ), updated_at(TIMESTAMPTZ), created_by(UUID FK→auth.users), updated_by(UUID FK→auth.users), deleted_at(TIMESTAMPTZ).
2. THE System SHALL shipments 테이블에 invoice_number 유니크 인덱스를 생성한다 (deleted_at IS NULL 조건부).
3. THE System SHALL shipments 테이블에 factory_id, supplier_id, season_id, brand, status, shipment_date 컬럼에 인덱스를 생성한다.
4. THE System SHALL shipments 테이블에 RLS 정책을 적용하여, shipping 역할은 전체 데이터에 CRUD 접근하고, factory_vn 역할은 자신의 공장 데이터에 CRU 접근하고, 나머지 역할은 읽기만 가능하도록 제한한다.
5. THE System SHALL shipments 테이블에 audit_logs 트리거를 연결하여 INSERT/UPDATE/DELETE 시 변경 이력을 기록한다.

### Requirement 2: DB 스키마 — shipment_lines 테이블 (J-14)

**User Story:** 개발자로서, 출고 라인 정보를 저장하는 shipment_lines 테이블을 생성하여, 개별 오더 라인의 실제 출고 수량과 롤 수를 추적하고 싶다.

#### Acceptance Criteria

1. THE System SHALL shipment*lines 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), shipment_id(UUID FK→shipments ON DELETE CASCADE), order_line_id(UUID FK→order_lines), line_number(INTEGER), product_name(VARCHAR 200), color_name(VARCHAR 100), shipped_quantity(DECIMAL 12,2), unit(VARCHAR 5), roll_count(INTEGER), weight_kg(DECIMAL 10,2), buying_unit_price(DECIMAL 10,4), selling_unit_price(DECIMAL 10,4), buying_amount(DECIMAL 15,2 GENERATED ALWAYS AS (shipped_quantity * buying*unit_price) STORED), selling_amount(DECIMAL 15,2 GENERATED ALWAYS AS (shipped_quantity * selling_unit_price) STORED), hs_code(VARCHAR 20), po_number(VARCHAR 100), notes(TEXT), created_at(TIMESTAMPTZ), updated_at(TIMESTAMPTZ).
2. THE System SHALL shipment_lines 테이블에 shipment_id 인덱스를 생성한다.
3. THE System SHALL shipment_lines 테이블에 order_line_id 인덱스를 생성한다.
4. THE System SHALL shipment_lines 테이블에 shipment_id + order_line_id 복합 유니크 제약 조건을 설정하여 동일 출고 건에 같은 OrderLine이 중복 포함되지 않도록 한다.

### Requirement 3: DB 스키마 — hs_codes 테이블 (J-15)

**User Story:** 개발자로서, 해외 출고 시 CI에 포함되는 HS Code를 관리하는 hs_codes 테이블을 생성하여, 제품별 관세 분류 코드를 체계적으로 관리하고 싶다.

#### Acceptance Criteria

1. THE System SHALL hs_codes 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), code(VARCHAR 20 UNIQUE), description_ko(VARCHAR 200), description_en(VARCHAR 200), product_type(VARCHAR 50), is_active(BOOLEAN DEFAULT true), created_at(TIMESTAMPTZ), updated_at(TIMESTAMPTZ), created_by(UUID FK→auth.users).
2. THE System SHALL hs_codes 테이블에 code 유니크 인덱스와 product_type 인덱스를 생성한다.
3. THE System SHALL hs_codes 테이블에 인조가죽 원단 관련 기본 HS Code 시드 데이터를 포함한다.

### Requirement 4: 인보이스 번호 자동 채번 (J-04, J-06)

**User Story:** 출고팀 담당자로서, 출고 확정 시 인보이스 번호가 자동으로 채번되어, 수동 번호 관리 없이 일관된 번호 체계를 유지하고 싶다.

#### Acceptance Criteria

1. WHEN 해외 출고(shipment_type=EXPORT)가 확정되고 출고 공장이 베트남인 경우, THE System SHALL 인보이스 번호를 ST-{YY}-V{XXXX} 형식으로 자동 채번한다 (YY=연도 2자리, XXXX=해당 연도 내 순번 4자리, 0001부터 시작).
2. WHEN 해외 출고(shipment_type=EXPORT)가 확정되고 출고 공장이 한국인 경우, THE System SHALL 인보이스 번호를 ST-{YY}-K{XXXX} 형식으로 자동 채번한다.
3. WHEN 국내 출고(shipment_type=DOMESTIC)가 확정된 경우, THE System SHALL 거래명세표 번호를 ST-{YY}-G{XXXX} 형식으로 자동 채번한다.
4. THE System SHALL 인보이스 번호 채번 시 동시성 제어를 위해 PostgreSQL Advisory Lock 또는 SERIALIZABLE 트랜잭션을 사용하여 중복 번호 발급을 방지한다.
5. THE System SHALL 연도가 변경되면 각 접두사(V, K, G)별 순번을 0001로 초기화한다.
6. FOR ALL 채번된 인보이스 번호에 대해, 번호를 파싱하여 접두사와 순번을 추출한 후 다시 포맷팅하면 원래 번호와 동일한 결과를 생성한다 (라운드트립 속성).

### Requirement 5: 출고 등록 화면 (J-01)

**User Story:** 출고팀 담당자로서, 공장에서 출고 통보를 받은 후 출고 정보를 등록하여, 출고 확정 및 문서 생성을 진행하고 싶다.

#### Acceptance Criteria

1. WHEN Shipping_User가 출고 등록 화면에 접근하면, THE System SHALL 출고 공장 선택 드롭다운, 배송 방법(AIR/SEA/TRUCK) 선택, 출고일 입력, 배송지 입력 필드를 표시한다.
2. WHEN Shipping_User가 출고 공장을 선택하면, THE System SHALL 해당 공장에 배정된 미출고(Open_Qty > 0) OrderLine 목록을 표시한다.
3. THE System SHALL 미출고 OrderLine 목록에 PO번호, 업체명, 아이템명, 칼라, 주문수량, 기출고수량, 미출고잔량(Open_Qty), 납기일을 표시한다.
4. WHEN Shipping_User가 OrderLine을 다건 선택하면, THE System SHALL 선택된 각 라인에 대해 실제 출고 수량과 롤 수를 입력할 수 있는 인라인 입력 필드를 표시한다.
5. IF 입력된 출고 수량이 해당 OrderLine의 Open_Qty를 초과하는 경우, THEN THE System SHALL 경고 메시지를 표시하고 사용자에게 초과 출고 여부를 확인한다.
6. THE System SHALL 출고 등록 화면에서 업체명, PO번호, 아이템명으로 OrderLine을 검색할 수 있는 필터를 제공한다.
7. THE System SHALL 출고 등록 화면에서 선택된 라인의 합계(총 수량, 총 롤 수)를 실시간으로 표시한다.

### Requirement 6: 출고 확정 프로세스 (J-02, J-03)

**User Story:** 출고팀 담당자로서, 출고 정보 입력 후 확정하여, Shipment/ShipmentLine 레코드를 생성하고 OrderLine 상태를 자동 업데이트하고 싶다.

#### Acceptance Criteria

1. WHEN Shipping_User가 출고 확정 버튼을 클릭하면, THE System SHALL Confirmation_Dialog를 표시하여 출고 내역(공장, 출고일, 라인 수, 총 수량, 총 롤 수)을 요약하고 확정 여부를 확인한다.
2. WHEN 출고가 확정되면, THE System SHALL shipments 테이블에 출고 헤더 레코드를 생성하고, shipment_lines 테이블에 선택된 각 OrderLine에 대한 출고 라인 레코드를 생성한다.
3. WHEN 출고가 확정되면, THE System SHALL 각 ShipmentLine에 해당하는 OrderLine의 shipped_quantity를 출고 수량만큼 증가시킨다.
4. WHEN OrderLine의 shipped_quantity가 주문 수량 이상이 되면, THE System SHALL 해당 OrderLine의 row_color를 ORANGE로 변경한다.
5. WHEN 출고가 확정되면, THE System SHALL 인보이스 번호를 자동 채번하고 shipments.invoice_number에 저장한다.
6. THE System SHALL 출고 확정 프로세스를 단일 데이터베이스 트랜잭션으로 실행하여, 부분 실패 시 전체 롤백한다.
7. IF 출고 확정 중 오류가 발생하면, THEN THE System SHALL 오류 메시지를 표시하고 모든 변경 사항을 롤백한다.

### Requirement 7: Commercial Invoice (CI) 자동 생성 (J-04)

**User Story:** 출고팀 담당자로서, 출고 확정 시 Commercial Invoice가 자동 생성되어, 수작업 문서 작성 없이 해외 업체에 대금 청구 서류를 발행하고 싶다.

#### Acceptance Criteria

1. WHEN 해외 출고(shipment_type=EXPORT)가 확정되면, THE System SHALL Commercial Invoice를 PDF 및 Excel 형식으로 자동 생성한다.
2. THE System SHALL CI에 다음 정보를 포함한다: 솔토 회사 정보(회사명, 주소, 연락처), 수신 업체 정보(업체명, 주소, 연락처), 인보이스 번호, 인보이스 날짜, 출고 라인 목록(아이템명, 칼라, 수량, 단위, 단가, 금액), 배송 정보(출발지, 도착지, 배송 방법), 결제 조건, HS Code, 총 수량, 총 금액.
3. THE System SHALL CI의 출고 라인 목록을 업체별로 그룹핑하고, 각 업체 내에서 아이템명 기준으로 정렬한다.
4. THE System SHALL CI 생성 후 Supabase Storage의 invoices/{year}/{month}/ 경로에 파일을 저장한다.
5. WHEN CI가 생성되면, THE System SHALL 미리보기 화면을 제공하여 Shipping_User가 내용을 확인할 수 있도록 한다.
6. THE System SHALL CI PDF 레이아웃을 기존 엑셀 기반 인보이스 양식과 동일하게 재현한다.

### Requirement 8: Packing List (PL) 자동 생성 (J-05)

**User Story:** 출고팀 담당자로서, 출고 확정 시 Packing List가 CI와 동시에 자동 생성되어, 물품 포장 명세를 별도 작성 없이 발행하고 싶다.

#### Acceptance Criteria

1. WHEN 해외 출고(shipment_type=EXPORT)가 확정되면, THE System SHALL Packing List를 CI와 동시에 PDF 및 Excel 형식으로 자동 생성한다.
2. THE System SHALL PL에 다음 정보를 포함한다: 인보이스 번호(CI와 동일), 수신 업체 정보, 롤별 상세(롤 번호, 아이템명, 칼라, 수량, 무게), 총 롤 수, 총 수량, 총 무게, 포장 정보.
3. THE System SHALL PL의 롤별 상세를 아이템명 기준으로 그룹핑하고, 각 그룹 내에서 롤 번호 순으로 정렬한다.
4. THE System SHALL PL 생성 후 CI와 동일한 Storage 경로에 파일을 저장한다.
5. THE System SHALL PL PDF 레이아웃을 기존 엑셀 기반 패킹리스트 양식과 동일하게 재현한다.

### Requirement 9: 거래명세표 자동 생성 (J-06)

**User Story:** 출고팀 담당자로서, 국내 출고 건에 대해 거래명세표가 자동 생성되어, 한국 양식의 거래 문서를 별도 작성 없이 발행하고 싶다.

#### Acceptance Criteria

1. WHEN 국내 출고(shipment_type=DOMESTIC)가 확정되면, THE System SHALL 거래명세표를 PDF 및 Excel 형식으로 자동 생성한다.
2. THE System SHALL 거래명세표에 다음 정보를 포함한다: 공급자 정보(솔토 사업자등록번호, 상호, 대표자, 주소), 공급받는 자 정보(업체 사업자등록번호, 상호, 대표자, 주소), 거래명세표 번호(ST-{YY}-G{XXXX}), 작성일, 품목 목록(품명, 규격, 수량, 단가, 공급가액, 세액), 합계 금액.
3. THE System SHALL 거래명세표를 한국 표준 거래명세표 양식에 맞게 생성한다.
4. THE System SHALL 거래명세표 생성 후 Supabase Storage의 invoices/{year}/{month}/ 경로에 파일을 저장한다.

### Requirement 10: 4-Point Inspection Report 자동 생성 (J-07)

**User Story:** 출고팀 담당자로서, 시몬느 출고 건에 대해 4-Point Inspection Report가 자동 생성되어, PO별 검사 보고서를 별도 작성 없이 발행하고 싶다.

#### Acceptance Criteria

1. WHEN 수신 업체가 Simonne인 출고가 확정되면, THE System SHALL 4-Point Inspection Report를 Excel 형식으로 자동 생성한다.
2. THE System SHALL Inspection_Report에 PO별 시트를 자동 생성하고, 각 시트에 PO번호, ITEM, COL 정보를 위클리 데이터에서 자동 채운다.
3. THE System SHALL 각 시트에 ROLL별 검사 데이터 입력 행을 생성하고, 롤 번호와 수량을 ShipmentLine 데이터에서 자동 채운다.
4. THE System SHALL Inspection_Report의 검사 데이터 입력 필드(결점 수, 등급)를 빈칸으로 남겨 출고팀이 수기 입력할 수 있도록 한다.
5. THE System SHALL Inspection_Report 생성 후 Supabase Storage에 파일을 저장한다.

### Requirement 11: 출고 문서 다운로드 및 이메일 발송

**User Story:** 출고팀 담당자로서, 생성된 출고 문서(CI, PL, 거래명세표, Inspection Report)를 다운로드하거나 이메일로 발송하여, 업체에 출고 서류를 전달하고 싶다.

#### Acceptance Criteria

1. WHEN 출고 문서가 생성되면, THE System SHALL 출고 상세 화면에서 각 문서(CI, PL, 거래명세표, Inspection Report)의 개별 다운로드 버튼을 제공한다.
2. THE System SHALL CI와 PL을 하나의 ZIP 파일로 묶어 다운로드하는 기능을 제공한다.
3. WHEN Shipping_User가 이메일 발송 버튼을 클릭하면, THE System SHALL 수신 업체의 이메일 주소를 자동 채우고, CI+PL(또는 거래명세표)을 첨부하여 Gmail API를 통해 발송한다.
4. THE System SHALL 이메일 발송 시 발송 일시, 수신자, 첨부 파일 목록을 로그로 기록한다.

### Requirement 12: 출고 예정 리스트 (J-08)

**User Story:** 출고팀 담당자로서, 납기 기준으로 출고 예정 건을 조회하여, 출고 계획을 수립하고 싶다.

#### Acceptance Criteria

1. THE System SHALL 출고 예정 리스트 화면에서 Open_Qty가 0보다 큰 OrderLine을 납기일 오름차순으로 표시한다.
2. THE System SHALL 출고 예정 리스트에 PO번호, 업체명, 아이템명, 칼라, 주문수량, 기출고수량, 미출고잔량, 납기일, 배정 공장을 표시한다.
3. THE System SHALL 출고 예정 리스트에서 공장별, 업체별, 브랜드별, 납기 기간별 필터를 제공한다.
4. WHEN 납기일이 7일 이내인 OrderLine이 존재하면, THE System SHALL 해당 행을 시각적으로 강조(노란색 배경)하여 표시한다.
5. WHEN 납기일이 초과된 OrderLine이 존재하면, THE System SHALL 해당 행을 빨간색 배경으로 강조하여 표시한다.

### Requirement 13: 출고 완료 리스트 (J-09)

**User Story:** 출고팀 담당자로서, 기간별로 출고 완료 건을 조회하여, 출고 이력을 확인하고 싶다.

#### Acceptance Criteria

1. THE System SHALL 출고 완료 리스트 화면에서 확정된 Shipment 목록을 출고일 내림차순으로 표시한다.
2. THE System SHALL 출고 완료 리스트에 인보이스 번호, 출고일, 공장명, 업체명, 총 수량, 총 롤 수, 총 금액, 배송 방법, 문서 상태를 표시한다.
3. THE System SHALL 출고 완료 리스트에서 기간별(시작일~종료일), 공장별, 업체별, 브랜드별 필터를 제공한다.
4. WHEN Shipping_User가 출고 완료 건을 클릭하면, THE System SHALL 출고 상세 화면으로 이동하여 ShipmentLine 목록과 생성된 문서 목록을 표시한다.
5. THE System SHALL 출고 완료 리스트를 Excel로 내보내는 기능을 제공한다.

### Requirement 14: 출고 현황 대시보드 (J-10, J-11, J-12)

**User Story:** 출고팀 담당자 및 경영진으로서, 출고 예정/완료/미출고 잔량을 한눈에 파악하여, 출고 현황을 실시간으로 모니터링하고 싶다.

#### Acceptance Criteria

1. THE System SHALL 출고 현황 대시보드에 다음 KPI 카드를 표시한다: 금일 출고 건수, 금주 출고 건수, 미출고 잔량(총 Open_Qty), 납기 임박 건수(D-7 이내).
2. THE System SHALL 공장별 출고 현황 차트를 표시한다 (공장별 출고 수량/건수, 기간별 추이).
3. THE System SHALL 업체별 출고 현황 차트를 표시한다 (업체별 출고 수량/금액, 기간별 추이).
4. THE System SHALL 미출고 잔량(Open_Qty) 현황을 업체별/아이템별로 집계하여 표시한다.
5. THE System SHALL 대시보드 데이터를 시즌별, 브랜드별, 기간별로 필터링할 수 있는 기능을 제공한다.
6. THE System SHALL 대시보드 KPI 데이터를 Vercel KV에 5분 TTL로 캐싱하여 반복 조회 시 DB 부하를 줄인다.

### Requirement 15: 공장 출고 데이터 수신 자동화 (J-16)

**User Story:** 출고팀 담당자로서, 공장에서 이메일/엑셀로 전달하는 롤별 출고 데이터를 자동으로 파싱하여, 수동 패킹리스트 반영 작업을 제거하고 싶다.

#### Acceptance Criteria

1. WHEN 공장에서 출고 데이터 엑셀 파일을 업로드하면, THE System SHALL 파일을 파싱하여 롤별 출고 데이터(롤 번호, 아이템명, 칼라, 수량, 무게)를 추출한다.
2. THE System SHALL 파싱된 출고 데이터를 해당 OrderLine과 자동 매칭하고, 매칭 결과를 Shipping_User에게 확인 요청한다.
3. IF 파싱된 출고 수량과 오더 수량 간 차이가 발생하면, THEN THE System SHALL 차이 내역을 시각적으로 강조하여 표시하고 Shipping_User에게 확인을 요청한다.
4. WHEN Shipping_User가 매칭 결과를 확인하면, THE System SHALL 확인된 데이터를 출고 등록 화면에 자동 채워 출고 확정 프로세스를 진행할 수 있도록 한다.
5. THE System SHALL 공장 출고 데이터 파싱 이력(파일명, 파싱 일시, 매칭 결과, 차이 내역)을 저장한다.

### Requirement 16: 국내 소규모 거래선 특화 관리 (J-17)

**User Story:** 출고팀 담당자로서, 개인 이메일(한메일/네이버)을 사용하는 국내 소규모 거래선의 출고를 관리하여, 거래명세표 전용 워크플로우로 처리하고 싶다.

#### Acceptance Criteria

1. THE System SHALL suppliers 테이블에서 supplier_type이 DOMESTIC_SMALL인 업체를 국내 소규모 거래선으로 식별한다.
2. WHEN 국내 소규모 거래선에 대한 출고가 확정되면, THE System SHALL CI/PL 대신 거래명세표만 자동 생성한다.
3. THE System SHALL 국내 소규모 거래선의 이메일 주소로 개인 이메일 도메인(hanmail.net, naver.com, daum.net, gmail.com)을 허용한다.
4. WHEN 국내 소규모 거래선에 인보이스 번호가 불필요한 경우, THE System SHALL 거래명세표 번호(G 접두사)만 채번하고 인보이스 번호 필드를 빈칸으로 처리한다.

### Requirement 17: 출고 취소 및 수정

**User Story:** 출고팀 담당자로서, 확정된 출고를 취소하거나 수정하여, 오류 발생 시 데이터를 정정하고 싶다.

#### Acceptance Criteria

1. WHEN Shipping_User가 확정된 출고의 취소 버튼을 클릭하면, THE System SHALL Confirmation_Dialog를 표시하여 취소 사유 입력을 요구하고 취소 여부를 확인한다.
2. WHEN 출고가 취소되면, THE System SHALL shipments.status를 CANCELLED로 변경하고, 각 ShipmentLine에 해당하는 OrderLine의 shipped_quantity를 출고 수량만큼 감소시킨다.
3. WHEN 출고 취소로 OrderLine의 shipped_quantity가 주문 수량 미만이 되면, THE System SHALL 해당 OrderLine의 row_color를 ORANGE에서 이전 상태로 복원한다.
4. THE System SHALL 출고 취소 시 관련 문서(CI, PL, 거래명세표)의 상태를 VOIDED로 변경하고, 취소 사유와 취소 일시를 기록한다.
5. IF 취소 대상 출고에 연결된 B&S 레코드가 존재하면, THEN THE System SHALL 취소를 차단하고 "B&S 레코드가 존재하여 취소할 수 없습니다. B&S를 먼저 삭제해주세요." 메시지를 표시한다.
6. THE System SHALL 출고 취소 프로세스를 단일 데이터베이스 트랜잭션으로 실행하여, 부분 실패 시 전체 롤백한다.

### Requirement 18: 출고 알림

**User Story:** 출고팀 담당자 및 관련 팀으로서, 출고 확정/취소 시 알림을 수신하여, 출고 상태 변경을 실시간으로 파악하고 싶다.

#### Acceptance Criteria

1. WHEN 출고가 확정되면, THE System SHALL 인앱 알림을 생성하여 해당 브랜드 오더팀과 경영진에게 "출고 완료: {invoice_number} / {supplier_name}" 메시지를 전송한다.
2. WHEN 출고가 확정되면, THE System SHALL Supabase Realtime을 통해 출고 현황 대시보드를 실시간으로 업데이트한다.
3. WHEN 출고가 취소되면, THE System SHALL 인앱 알림을 생성하여 관련 팀에게 "출고 취소: {invoice_number} / 사유: {cancel_reason}" 메시지를 전송한다.

### Requirement 19: 출고 문서 PDF/Excel 생성 엔진

**User Story:** 개발자로서, CI/PL/거래명세표/Inspection Report를 일관된 방식으로 생성하는 문서 생성 엔진을 구축하여, 출고 문서 자동 생성의 기술 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL @react-pdf/renderer를 사용하여 CI, PL, 거래명세표의 PDF 문서를 생성한다.
2. THE System SHALL SheetJS(xlsx)를 사용하여 CI, PL, 거래명세표, Inspection Report의 Excel 문서를 생성한다.
3. THE System SHALL 문서 생성 시 솔토 회사 로고, 회사 정보, 결제 조건 등 공통 정보를 시스템 설정에서 읽어와 적용한다.
4. THE System SHALL 생성된 문서의 메타데이터(문서 유형, 인보이스 번호, 생성 일시, 파일 경로, 파일 크기)를 shipment_documents 테이블에 저장한다.
5. FOR ALL 생성된 Excel 문서에 대해, 문서를 파싱하여 데이터를 추출한 후 원본 Shipment 데이터와 비교하면 동일한 값을 포함한다 (라운드트립 속성).

### Requirement 20: 출고 데이터 권한 및 보안

**User Story:** 시스템 관리자로서, 출고 데이터에 대한 역할별 접근 권한을 설정하여, 데이터 보안을 유지하고 싶다.

#### Acceptance Criteria

1. THE System SHALL shipping 역할에게 shipments, shipment_lines 테이블의 전체 CRUD 권한을 부여한다.
2. THE System SHALL factory_vn 역할에게 자신의 공장(factory_id 기반)에 해당하는 shipments, shipment_lines 데이터의 CRU(생성, 읽기, 수정) 권한을 부여한다.
3. THE System SHALL mk_order, coach_order, mk_dev, coach_dev, accounting 역할에게 shipments, shipment_lines 데이터의 읽기 전용 권한을 부여한다.
4. THE System SHALL executive 역할에게 전체 출고 데이터의 읽기 권한을 부여한다.
5. THE System SHALL admin 역할에게 전체 출고 데이터의 CRUD 권한을 부여한다.
6. THE System SHALL 출고 확정/취소 작업에 대한 감사 로그를 audit_logs 테이블에 기록한다.
