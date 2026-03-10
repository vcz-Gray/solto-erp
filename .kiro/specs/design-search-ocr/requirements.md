# Requirements Document — SPEC-14 도안 이미지 AI 검색 + 테스트 OCR + 리핏 패턴 자동 생성

## Introduction

솔토 ERP 시스템의 도안 이미지 검색(Module U), 테스트 결과 OCR(Module V), 리핏(Repeat) 패턴 자동 생성(Module AA) 모듈을 구축한다. 도안 이미지 검색은 과거 시즌 도안을 CLIP/OpenAI Vision 벡터 임베딩으로 DB화하고, 신규 도안 업로드 시 코사인 유사도 검색으로 기존 유사 도안을 찾아 기존 리핏 파일 재활용 여부를 판단한다. 테스트 결과 OCR은 Physical Test(SGS/공장자체)와 Chemical Test(SGS) PDF를 업로드하면 Google Vision API/Camelot/Tabula로 테이블을 추출하고, 측정값 vs 기준값 비교로 자동 Pass/Fail 판정 후 개발차트 업데이트를 제안한다. 리핏 패턴 자동 생성은 브랜드에서 받은 도안(AI/PDF/PSD)을 야드 단위 원단용 seamless repeat 패턴으로 변환하는 작업을 AI로 자동화하여, 현재 외주 업체 1명에게 건당 2~3일 소요되는 병목을 해소한다.

### 선행 의존

- SPEC-06 (개발 관리): development_records 테이블, 개발차트 데이터 (테스트 결과 → 개발차트 업데이트 연동)
- 기존 DB 스키마: products, colors, seasons, factories 테이블
- Supabase Storage: 도안 파일(AI/PDF/PSD), 테스트 PDF, 리핏 결과 파일 저장
- Supabase pgvector 확장: 벡터 임베딩 저장 및 유사도 검색

### 설계 원칙

- AI 자동화 우선: 도안 유사도 검색, OCR 테이블 추출, 리핏 패턴 생성 모두 AI/ML 기반 자동화로 수작업 최소화
- 사람 확인 필수: AI 결과는 항상 미리보기 + 수동 수정 단계를 거쳐 담당자가 최종 확인
- 리핏 병목 해소: 외주 2~3일 → AI 자동 생성으로 시간 단축, 기존 리핏 재활용으로 중복 작업 제거
- 데이터 정합성: OCR 추출 데이터는 원본 PDF와 나란히 비교하여 오류 최소화, 테스트 기준(3급 이상=Pass) 자동 적용

## Glossary

- **System**: 솔토 ERP 웹 애플리케이션 (Next.js 14+ App Router 기반)
- **Design_Search_Module**: 도안 이미지 DB 구축, 벡터 임베딩, 유사도 검색, 검색 결과 표시, 상세 비교를 관리하는 모듈 (U-01~U-06)
- **OCR_Module**: 테스트 결과 PDF 업로드, OCR 테이블 추출, 자동 Pass/Fail 판정, 개발차트 업데이트 제안을 관리하는 모듈 (V-01~V-06)
- **Repeat_Module**: 도안 파일 업로드, 리핏 가능성 분석, AI 기반 리핏 패턴 생성, 미리보기, 다운로드, 이력 관리를 담당하는 모듈 (AA-01~AA-06)
- **Design_Image**: 도안 이미지 레코드. design_images 테이블에 저장. 벡터 임베딩과 메타데이터 포함
- **Vector_Embedding**: CLIP 또는 OpenAI Vision API로 생성된 1536차원 벡터. 이미지의 시각적 특징을 수치화한 표현
- **Cosine_Similarity**: 두 벡터 간 코사인 유사도. 0~1 범위이며 1에 가까울수록 유사
- **Similarity_Threshold**: 유사 도안 판정 임계값. 기본값 0.85
- **Test_Result**: 테스트 결과 레코드. test_results 테이블에 저장. PDF 경로, OCR 데이터, 전체 판정 결과 포함
- **Test_Result_Item**: 테스트 항목별 결과 레코드. test_result_items 테이블에 저장. 항목명, 측정값, 기준값, 개별 판정 포함
- **Test_Type**: 테스트 유형. PHYSICAL(물리 테스트: 인장강도/인열강도/마모/두께) 또는 CHEMICAL(화학 테스트: 포름알데히드/아조염료/프탈레이트)
- **Test_Institution**: 테스트 기관. SGS(외부 공인기관) 또는 FACTORY(공장 자체 테스트, 인증 공장만 가능)
- **Pass_Fail_Rule**: 테스트 판정 기준. 3급 이상 = Pass, 3급 미만 = Fail
- **Repeat_Pattern**: 리핏 패턴 레코드. repeat_patterns 테이블에 저장. 원본 도안과 리핏 결과 파일 경로, 상태, 버전 포함
- **Seamless_Tile**: 상하좌우 경계가 자연스럽게 이어지는 반복 가능한 패턴 타일
- **Repeat_Status**: 리핏 작업 상태. ANALYZING(분석중), GENERATING(생성중), PREVIEW(미리보기), CONFIRMED(컨펌완료), REJECTED(반려)
- **Certified_Factory**: 인증 공장(베트남). 자체 Physical Test 수행 가능
- **Uncertified_Factory**: 미인증 공장(한국). SGS 등 외부 기관 테스트 필수
- **Development_Chart**: 개발차트. development_records 테이블의 physical_test, chemical_test, test_completed_date 필드
- **Confirmation_Dialog**: 중요 데이터 변경 전 사용자 의사를 확인하는 모달 다이얼로그
- **Dev_User**: 개발팀 담당자 역할 (role = 'mk_dev' 또는 'coach_dev')
- **Order_User**: 오더팀 담당자 역할 (role = 'mk_order' 또는 'coach_order')
- **Admin_User**: 시스템 관리자 역할 (role = 'admin')
- **Executive_User**: CEO/경영진 역할 (role = 'executive')

## Requirements

### Requirement 1: DB 스키마 — design_images 테이블 (U-06)

**User Story:** 개발자로서, 도안 이미지와 벡터 임베딩을 저장하는 design_images 테이블을 생성하여, 유사도 검색의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL design_images 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), file_path(VARCHAR 500 NOT NULL), thumbnail_path(VARCHAR 500), embedding(vector(1536) NOT NULL), season_id(UUID FK→seasons), product_id(UUID FK→products), design_code(VARCHAR 100), brand(VARCHAR 10, CHECK MK/COACH/KS), pattern_type(VARCHAR 50), metadata(JSONB), has_repeat_file(BOOLEAN DEFAULT false), created_at(TIMESTAMPTZ DEFAULT now()), updated_at(TIMESTAMPTZ DEFAULT now()), created_by(UUID FK→auth.users), deleted_at(TIMESTAMPTZ).
2. THE System SHALL design_images 테이블에 pgvector 확장의 ivfflat 또는 hnsw 인덱스를 embedding 컬럼에 생성하여 유사도 검색 성능을 확보한다.
3. THE System SHALL design_images 테이블에 season_id, product_id, brand, pattern_type, design_code 컬럼에 인덱스를 생성한다.
4. THE System SHALL design_images 테이블에 RLS 정책을 적용하여, 모든 인증된 사용자는 읽기 접근하고, mk_dev, coach_dev, admin 역할은 CRUD 접근하도록 제한한다.
5. THE System SHALL design_images 테이블에 audit_logs 트리거를 연결하여 INSERT/UPDATE/DELETE 시 변경 이력을 기록한다.

### Requirement 2: DB 스키마 — test_results 테이블 (V-06)

**User Story:** 개발자로서, 테스트 결과 헤더 정보를 저장하는 test_results 테이블을 생성하여, OCR 추출 데이터 및 Pass/Fail 판정의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL test_results 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), product_id(UUID FK→products NOT NULL), color_id(UUID FK→colors), season_id(UUID FK→seasons), test_type(VARCHAR 10 NOT NULL, CHECK PHYSICAL/CHEMICAL), test_institution(VARCHAR 10 NOT NULL, CHECK SGS/FACTORY), factory_id(UUID FK→factories), pdf_path(VARCHAR 500 NOT NULL), ocr_data(JSONB), overall_result(VARCHAR 5, CHECK PASS/FAIL), test_date(DATE), notes(TEXT), dev_chart_updated(BOOLEAN DEFAULT false), created_at(TIMESTAMPTZ DEFAULT now()), updated_at(TIMESTAMPTZ DEFAULT now()), created_by(UUID FK→auth.users), deleted_at(TIMESTAMPTZ).
2. THE System SHALL test_results 테이블에 product_id, color_id, season_id, test_type, test_institution, overall_result, test_date 컬럼에 인덱스를 생성한다.
3. THE System SHALL test_results 테이블에 RLS 정책을 적용하여, 모든 인증된 사용자는 읽기 접근하고, mk_dev, coach_dev, admin 역할은 CRUD 접근하도록 제한한다.
4. THE System SHALL test_results 테이블에 audit_logs 트리거를 연결하여 INSERT/UPDATE/DELETE 시 변경 이력을 기록한다.

### Requirement 3: DB 스키마 — test_result_items 테이블 (V-06)

**User Story:** 개발자로서, 테스트 항목별 측정값/기준값/판정 결과를 저장하는 test_result_items 테이블을 생성하여, 항목별 상세 분석의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL test_result_items 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), test_result_id(UUID FK→test_results ON DELETE CASCADE NOT NULL), item_name(VARCHAR 200 NOT NULL), measured_value(VARCHAR 100), standard_value(VARCHAR 100), unit(VARCHAR 30), result(VARCHAR 5, CHECK PASS/FAIL), sort_order(INTEGER), created_at(TIMESTAMPTZ DEFAULT now()).
2. THE System SHALL test_result_items 테이블에 test_result_id 인덱스를 생성한다.
3. THE System SHALL test_result_items 테이블에 test_result_id + item_name 복합 유니크 제약 조건을 설정하여 동일 테스트에 같은 항목이 중복되지 않도록 한다.

### Requirement 4: DB 스키마 — repeat_patterns 테이블 (AA-06)

**User Story:** 개발자로서, 리핏 패턴 작업 결과를 저장하는 repeat_patterns 테이블을 생성하여, 리핏 이력 관리 및 재활용의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL repeat_patterns 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), design_image_id(UUID FK→design_images NOT NULL), original_file_path(VARCHAR 500 NOT NULL), repeat_file_path(VARCHAR 500), preview_image_path(VARCHAR 500), status(VARCHAR 15 DEFAULT 'ANALYZING', CHECK ANALYZING/GENERATING/PREVIEW/CONFIRMED/REJECTED), version(INTEGER DEFAULT 1), generation_type(VARCHAR 10 DEFAULT 'AUTO', CHECK AUTO/OUTSOURCE), analysis_result(JSONB), confirmed_by(UUID FK→auth.users), confirmed_at(TIMESTAMPTZ), rejection_reason(TEXT), notes(TEXT), created_at(TIMESTAMPTZ DEFAULT now()), updated_at(TIMESTAMPTZ DEFAULT now()), created_by(UUID FK→auth.users), deleted_at(TIMESTAMPTZ).
2. THE System SHALL repeat_patterns 테이블에 design_image_id, status, generation_type 컬럼에 인덱스를 생성한다.
3. THE System SHALL repeat_patterns 테이블에 RLS 정책을 적용하여, 모든 인증된 사용자는 읽기 접근하고, mk_dev, coach_dev, admin 역할은 CRUD 접근하도록 제한한다.
4. THE System SHALL repeat_patterns 테이블에 audit_logs 트리거를 연결하여 INSERT/UPDATE/DELETE 시 변경 이력을 기록한다.

### Requirement 5: 도안 DB 구축 — 이미지 추출 및 벡터 임베딩 (U-01)

**User Story:** 개발팀 담당자로서, 과거 시즌 도안 파일(PDF/AI)에서 이미지를 추출하고 벡터 임베딩을 생성하여, 유사도 검색이 가능한 도안 DB를 구축하고 싶다.

#### Acceptance Criteria

1. THE Design_Search_Module SHALL 도안 파일 업로드 기능을 제공하고, PDF, AI, PSD, PNG, JPG 형식을 지원한다.
2. WHEN 도안 파일이 업로드되면, THE Design_Search_Module SHALL 파일을 Supabase Storage에 저장하고 썸네일 이미지를 자동 생성한다.
3. WHEN PDF 또는 AI 형식의 도안 파일이 업로드되면, THE Design_Search_Module SHALL 파일에서 이미지를 추출한다.
4. WHEN 이미지가 추출 또는 업로드되면, THE Design_Search_Module SHALL CLIP 또는 OpenAI Vision API를 사용하여 1536차원 벡터 임베딩을 생성한다.
5. THE Design_Search_Module SHALL 생성된 벡터 임베딩과 메타데이터(시즌, 제품, 도안코드, 브랜드, 패턴 유형)를 design_images 테이블에 저장한다.
6. THE Design_Search_Module SHALL 다건 일괄 업로드 기능을 제공하여, 여러 도안 파일을 한 번에 업로드하고 순차적으로 임베딩을 생성한다.
7. WHEN 일괄 업로드 진행 중일 때, THE Design_Search_Module SHALL 진행률(처리 완료 건수/전체 건수)을 실시간으로 표시한다.
8. IF 벡터 임베딩 생성에 실패하면, THEN THE Design_Search_Module SHALL 실패 사유를 로그에 기록하고 해당 파일을 "임베딩 실패" 상태로 표시한다.

### Requirement 6: 유사도 검색 (U-02)

**User Story:** 개발팀 담당자로서, 신규 도안을 업로드하면 기존 도안 DB에서 유사한 도안을 자동으로 검색하여, 기존 리핏 파일 재활용 여부를 빠르게 판단하고 싶다.

#### Acceptance Criteria

1. THE Design_Search_Module SHALL 유사도 검색 화면을 제공하고, 신규 도안 이미지 업로드 영역을 포함한다.
2. WHEN 사용자가 신규 도안 이미지를 업로드하면, THE Design_Search_Module SHALL 해당 이미지의 벡터 임베딩을 생성하고 design_images 테이블에서 코사인 유사도 검색을 수행한다.
3. THE Design_Search_Module SHALL 유사도 검색 결과를 Cosine_Similarity 내림차순으로 상위 20건까지 반환한다.
4. THE Design_Search_Module SHALL 검색 결과에 Similarity_Threshold(기본값 0.85) 이상인 도안을 "유사 도안 발견"으로 강조 표시한다.
5. THE Design_Search_Module SHALL 유사도 검색에 필터를 제공한다: 시즌, 브랜드(MK/COACH/KS), 패턴 유형.
6. THE Design_Search_Module SHALL 유사도 임계값(Similarity_Threshold)을 사용자가 조절할 수 있는 슬라이더를 제공한다 (범위: 0.5~1.0).
7. THE Design_Search_Module SHALL 검색 소요 시간을 화면에 표시한다.

### Requirement 7: 검색 결과 그리드 뷰 (U-03)

**User Story:** 개발팀 담당자로서, 유사도 검색 결과를 이미지 썸네일과 함께 그리드 형태로 조회하여, 시각적으로 유사 도안을 비교하고 싶다.

#### Acceptance Criteria

1. THE Design_Search_Module SHALL 검색 결과를 그리드 뷰로 표시하고, 각 카드에 이미지 썸네일, 유사도 점수(%), 시즌명, 도안코드, 제품명, 브랜드를 포함한다.
2. THE Design_Search_Module SHALL 각 검색 결과 카드에 기존 리핏 파일 존재 여부를 배지로 표시한다 (has_repeat_file=true이면 "리핏 있음" 배지).
3. THE Design_Search_Module SHALL 유사도 점수에 따라 카드 테두리 색상을 구분한다: 0.90 이상=초록색, 0.85~0.89=노란색, 0.85 미만=회색.
4. THE Design_Search_Module SHALL 그리드 뷰와 리스트 뷰 전환 토글을 제공한다.
5. WHEN 사용자가 검색 결과 카드를 클릭하면, THE Design_Search_Module SHALL 상세 비교 화면으로 이동한다.

### Requirement 8: 상세 비교 (U-04)

**User Story:** 개발팀 담당자로서, 신규 도안과 기존 도안을 나란히 비교하여, 유사성을 상세하게 확인하고 싶다.

#### Acceptance Criteria

1. THE Design_Search_Module SHALL 상세 비교 화면을 제공하고, 신규 도안(왼쪽)과 기존 도안(오른쪽)을 나란히 표시한다.
2. THE Design_Search_Module SHALL 상세 비교 화면에 두 도안의 유사도 점수를 표시한다.
3. THE Design_Search_Module SHALL 기존 도안의 메타데이터를 표시한다: 시즌, 도안코드, 제품명, 브랜드, 패턴 유형, 등록일.
4. THE Design_Search_Module SHALL 기존 도안에 리핏 파일이 존재하면 리핏 파일 정보(버전, 상태, 컨펌 여부)를 표시하고 "기존 리핏 활용" 버튼을 제공한다.
5. THE Design_Search_Module SHALL 이미지 확대/축소 기능을 제공하여 세부 패턴을 비교할 수 있도록 한다.

### Requirement 9: 유사 도안 기반 리핏 재활용 / 신규 리핏 의뢰 (U-05)

**User Story:** 개발팀 담당자로서, 유사 도안이 발견되면 기존 리핏 파일을 재활용하고, 미발견 시 신규 리핏 작업을 의뢰하여, 리핏 작업 시간을 단축하고 싶다.

#### Acceptance Criteria

1. WHEN 유사 도안에 기존 리핏 파일이 존재하고 사용자가 "기존 리핏 활용" 버튼을 클릭하면, THE Design_Search_Module SHALL 기존 리핏 파일을 신규 도안에 연결하고 repeat_patterns 테이블에 레코드를 생성한다 (generation_type=OUTSOURCE, 기존 파일 참조).
2. WHEN 유사 도안이 발견되지 않거나 기존 리핏 파일이 없으면, THE Design_Search_Module SHALL "신규 리핏 생성" 버튼을 표시하고, 클릭 시 Repeat_Module의 리핏 패턴 자동 생성 화면으로 이동한다.
3. THE Design_Search_Module SHALL 유사 도안 검색 결과 화면에 "리핏 있음" 도안과 "리핏 없음" 도안을 필터링할 수 있는 토글을 제공한다.

### Requirement 10: 도안 DB 관리 UI (U-06)

**User Story:** 개발팀 담당자로서, 도안 DB의 도안을 등록/삭제/메타데이터 편집하여, 도안 DB를 체계적으로 관리하고 싶다.

#### Acceptance Criteria

1. THE Design_Search_Module SHALL 도안 DB 관리 화면을 제공하고, design_images 테이블의 레코드를 그리드 뷰로 표시한다.
2. THE Design_Search_Module SHALL 도안 DB 관리 화면에 필터를 제공한다: 시즌, 브랜드, 패턴 유형, 리핏 파일 존재 여부.
3. THE Design_Search_Module SHALL 도안 DB 관리 화면에 도안코드 또는 제품명 텍스트 검색 기능을 제공한다.
4. THE Design_Search_Module SHALL 도안 메타데이터 편집 기능을 제공한다: 시즌, 제품, 도안코드, 브랜드, 패턴 유형 수정.
5. WHEN 사용자가 도안을 삭제하면, THE Design_Search_Module SHALL Confirmation_Dialog를 표시하고, 확인 시 soft delete(deleted_at 설정)를 수행한다.
6. THE Design_Search_Module SHALL 도안 DB 관리 화면에 페이지네이션(페이지당 20/50/100건 선택)을 제공한다.
7. THE Design_Search_Module SHALL 도안 DB 통계를 표시한다: 전체 도안 수, 시즌별 도안 수, 리핏 파일 보유 도안 수.

### Requirement 11: 테스트 결과 PDF 업로드 (V-01)

**User Story:** 개발팀 담당자로서, Physical Test 및 Chemical Test 결과 PDF를 업로드하여, OCR 기반 자동 데이터 추출을 시작하고 싶다.

#### Acceptance Criteria

1. THE OCR_Module SHALL 테스트 결과 PDF 업로드 화면을 제공하고, 드래그 앤 드롭 및 파일 선택 업로드를 지원한다.
2. THE OCR_Module SHALL 업로드 시 테스트 유형(PHYSICAL/CHEMICAL), 테스트 기관(SGS/FACTORY), 제품, 칼라, 시즌 선택 폼을 제공한다.
3. WHEN 테스트 기관이 FACTORY이면, THE OCR_Module SHALL 공장 선택 드롭다운을 추가로 표시한다.
4. THE OCR_Module SHALL PDF 파일만 업로드 가능하도록 파일 형식을 제한한다.
5. WHEN PDF가 업로드되면, THE OCR_Module SHALL 파일을 Supabase Storage에 저장하고 test_results 테이블에 레코드를 생성한다.
6. THE OCR_Module SHALL 다건 PDF 일괄 업로드 기능을 제공한다.

### Requirement 12: OCR 테이블 추출 (V-02)

**User Story:** 개발팀 담당자로서, 업로드된 테스트 결과 PDF에서 테이블 데이터를 자동 추출하여, 수동 입력 없이 테스트 항목/측정값/기준값을 구조화하고 싶다.

#### Acceptance Criteria

1. WHEN 테스트 결과 PDF가 업로드되면, THE OCR_Module SHALL Google Vision API 또는 Camelot/Tabula를 사용하여 PDF에서 테이블 데이터를 추출한다.
2. THE OCR_Module SHALL 추출된 테이블 데이터를 구조화하여 테스트 항목명(item_name), 측정값(measured_value), 기준값(standard_value), 단위(unit) 형태로 변환한다.
3. THE OCR_Module SHALL 추출된 구조화 데이터를 test_results 테이블의 ocr_data(JSONB) 컬럼에 저장한다.
4. THE OCR_Module SHALL 추출된 각 항목을 test_result_items 테이블에 개별 레코드로 저장한다.
5. THE OCR_Module SHALL Physical Test 항목을 인식한다: 인장강도(Tensile Strength), 인열강도(Tear Strength), 마모도(Abrasion Resistance), 두께(Thickness).
6. THE OCR_Module SHALL Chemical Test 항목을 인식한다: 포름알데히드(Formaldehyde), 아조염료(Azo Dyes), 프탈레이트(Phthalates).
7. IF OCR 추출에 실패하거나 테이블 구조를 인식하지 못하면, THEN THE OCR_Module SHALL "테이블 추출 실패. 수동 입력이 필요합니다" 메시지를 표시하고 수동 입력 폼을 제공한다.
8. FOR ALL 유효한 테스트 결과 PDF에 대해, OCR 추출 후 구조화 데이터를 JSON으로 직렬화한 뒤 다시 파싱하면 동일한 항목/측정값/기준값 구조를 포함한다 (라운드트립 속성).

### Requirement 13: 자동 Pass/Fail 판정 (V-03)

**User Story:** 개발팀 담당자로서, OCR로 추출된 측정값과 기준값을 자동 비교하여 Pass/Fail을 판정받아, 수동 판정 작업을 줄이고 싶다.

#### Acceptance Criteria

1. WHEN OCR 데이터 추출이 완료되면, THE OCR_Module SHALL 각 테스트 항목의 measured_value와 standard_value를 비교하여 자동으로 Pass/Fail을 판정한다.
2. THE OCR_Module SHALL Pass_Fail_Rule을 적용한다: 등급 기반 항목은 3급 이상 = Pass, 3급 미만 = Fail로 판정한다.
3. THE OCR_Module SHALL 수치 기반 항목은 measured_value가 standard_value 이상이면 Pass, 미만이면 Fail로 판정한다.
4. THE OCR_Module SHALL 각 항목의 판정 결과를 test_result_items 테이블의 result 컬럼에 저장한다.
5. THE OCR_Module SHALL 전체 판정 결과(overall_result)를 결정한다: 모든 항목이 Pass이면 PASS, 하나라도 Fail이면 FAIL.
6. THE OCR_Module SHALL 전체 판정 결과를 test_results 테이블의 overall_result 컬럼에 저장한다.
7. IF 측정값 또는 기준값이 OCR로 정확히 추출되지 않아 비교가 불가능하면, THEN THE OCR_Module SHALL 해당 항목을 "판정 불가" 상태로 표시하고 수동 확인을 요청한다.

### Requirement 14: OCR 결과 미리보기 및 수동 수정 (V-04)

**User Story:** 개발팀 담당자로서, OCR 추출 결과를 원본 PDF와 나란히 비교하고 오류를 수동 수정하여, 데이터 정확성을 확보하고 싶다.

#### Acceptance Criteria

1. THE OCR_Module SHALL OCR 결과 미리보기 화면을 제공하고, 원본 PDF(왼쪽)와 추출된 데이터 테이블(오른쪽)을 나란히 표시한다.
2. THE OCR_Module SHALL 원본 PDF 뷰어에 페이지 이동, 확대/축소 기능을 제공한다.
3. THE OCR_Module SHALL 추출된 데이터 테이블의 각 셀(항목명, 측정값, 기준값, 단위)을 인라인 편집 가능하도록 한다.
4. WHEN 사용자가 측정값 또는 기준값을 수정하면, THE OCR_Module SHALL 해당 항목의 Pass/Fail 판정을 자동으로 재계산한다.
5. THE OCR_Module SHALL 수동 수정된 항목에 "수정됨" 표시를 하여 OCR 원본 데이터와 구분한다.
6. THE OCR_Module SHALL "항목 추가" 기능을 제공하여, OCR이 누락한 테스트 항목을 수동으로 추가할 수 있도록 한다.
7. THE OCR_Module SHALL "항목 삭제" 기능을 제공하여, OCR이 잘못 추출한 항목을 제거할 수 있도록 한다.
8. WHEN 사용자가 "확정" 버튼을 클릭하면, THE OCR_Module SHALL 수정된 데이터를 test_results 및 test_result_items 테이블에 최종 저장한다.

### Requirement 15: 개발차트 자동 업데이트 제안 (V-05)

**User Story:** 개발팀 담당자로서, 테스트 결과 확정 시 개발차트의 관련 필드 업데이트를 자동으로 제안받아, 개발차트를 최신 상태로 유지하고 싶다.

#### Acceptance Criteria

1. WHEN 테스트 결과가 확정되면, THE OCR_Module SHALL 해당 제품/칼라의 개발차트(development_records)에 업데이트할 필드를 자동으로 제안한다.
2. THE OCR_Module SHALL Physical Test 결과 확정 시 development_records의 physical_test 필드 업데이트를 제안한다 (Pass/Fail 결과 및 테스트 일자).
3. THE OCR_Module SHALL Chemical Test 결과 확정 시 development_records의 chemical_test 필드 업데이트를 제안한다 (Pass/Fail 결과 및 테스트 일자).
4. THE OCR_Module SHALL 모든 테스트(Physical + Chemical)가 Pass이면 development_records의 test_completed_date 업데이트를 제안한다.
5. THE OCR_Module SHALL 업데이트 제안을 미리보기로 표시하고, 사용자가 "적용" 또는 "건너뛰기"를 선택할 수 있도록 한다.
6. WHEN 사용자가 "적용"을 클릭하면, THE OCR_Module SHALL development_records 테이블을 업데이트하고 dev_chart_updated를 true로 설정한다.
7. IF 해당 제품/칼라의 development_records가 존재하지 않으면, THEN THE OCR_Module SHALL "개발차트 미등록. 업데이트 제안 불가" 메시지를 표시한다.

### Requirement 16: 테스트 이력 및 통계 (V-06)

**User Story:** 개발팀 담당자로서, 제품별/시즌별 테스트 결과 이력을 조회하고 Pass/Fail 통계를 확인하여, 품질 현황을 파악하고 싶다.

#### Acceptance Criteria

1. THE OCR_Module SHALL 테스트 이력 화면을 제공하고, test_results 테이블의 레코드를 test_date 내림차순으로 표시한다.
2. THE OCR_Module SHALL 테스트 이력 목록에 다음 컬럼을 포함한다: 테스트일, 제품명, 칼라명, 시즌, 테스트 유형(Physical/Chemical), 테스트 기관(SGS/공장), 전체 판정(Pass/Fail), 개발차트 반영 여부.
3. THE OCR_Module SHALL 테스트 이력에 필터를 제공한다: 제품, 시즌, 테스트 유형, 테스트 기관, 판정 결과(Pass/Fail), 기간(시작일~종료일).
4. THE OCR_Module SHALL 테스트 이력에 제품명 텍스트 검색 기능을 제공한다.
5. THE OCR_Module SHALL 테스트 이력 화면 상단에 Pass/Fail 통계를 제공한다: 전체 Pass율(%), 테스트 유형별 Pass율, 월별 Pass/Fail 추이 라인 차트.
6. THE OCR_Module SHALL 테스트 이력에 페이지네이션(페이지당 20/50/100건 선택)을 제공한다.
7. WHEN 사용자가 테스트 이력 행을 클릭하면, THE OCR_Module SHALL 해당 테스트의 OCR 결과 미리보기 화면으로 이동한다.
8. THE OCR_Module SHALL 테스트 이력을 Excel(SheetJS)로 내보내는 기능을 제공한다.
9. THE OCR_Module SHALL 전체 판정 결과에 색상 배지를 표시한다: PASS=초록색, FAIL=빨간색.

### Requirement 17: 도안 파일 업로드 및 이미지 추출 (AA-01)

**User Story:** 개발팀 담당자로서, 브랜드에서 받은 도안 파일(AI/PDF/PSD)을 업로드하고 이미지를 추출하여, 리핏 패턴 자동 생성을 시작하고 싶다.

#### Acceptance Criteria

1. THE Repeat_Module SHALL 도안 파일 업로드 화면을 제공하고, AI, PDF, PSD, PNG, JPG 형식을 지원한다.
2. WHEN 도안 파일이 업로드되면, THE Repeat_Module SHALL 파일을 Supabase Storage에 저장한다.
3. WHEN AI, PDF, PSD 형식의 파일이 업로드되면, THE Repeat_Module SHALL 파일에서 이미지를 추출하여 PNG 형식으로 변환한다.
4. THE Repeat_Module SHALL 업로드 시 연결할 도안(design_images) 선택 기능을 제공한다. 기존 도안이 없으면 신규 도안으로 등록한다.
5. WHEN 이미지 추출이 완료되면, THE Repeat_Module SHALL repeat_patterns 테이블에 레코드를 생성하고 status를 ANALYZING으로 설정한다.

### Requirement 18: 리핏 가능성 분석 (AA-02)

**User Story:** 개발팀 담당자로서, 업로드된 도안의 리핏 가능성을 AI가 자동 분석하여, 리핏 불가능한 도안에 대한 불필요한 작업을 방지하고 싶다.

#### Acceptance Criteria

1. WHEN 도안 이미지가 추출되면, THE Repeat_Module SHALL 도안의 경계 색상 및 패턴 연속성을 자동 분석한다.
2. THE Repeat_Module SHALL 분석 결과를 repeat_patterns 테이블의 analysis_result(JSONB) 컬럼에 저장한다: 상하 경계 연속성 점수, 좌우 경계 연속성 점수, 리핏 가능 여부, 권장 리핏 방향(수평/수직/양방향).
3. WHEN 리핏 가능성이 낮다고 판단되면(경계 연속성 점수가 임계값 미만), THE Repeat_Module SHALL "리핏 불가 판정" 알림을 표시하고 분석 근거를 제공한다.
4. WHEN 리핏 가능성이 높다고 판단되면, THE Repeat_Module SHALL 자동으로 리핏 패턴 생성 단계로 진행한다.
5. THE Repeat_Module SHALL 리핏 불가 판정 시에도 사용자가 "강제 생성" 버튼으로 리핏 생성을 시도할 수 있도록 한다.

### Requirement 19: AI 기반 리핏 패턴 자동 생성 (AA-03)

**User Story:** 개발팀 담당자로서, AI가 도안의 경계 매칭 지점을 탐색하고 seamless tile을 자동 생성하여, 외주 2~3일 소요되던 리핏 작업을 단축하고 싶다.

#### Acceptance Criteria

1. WHEN 리핏 가능성 분석이 완료되고 리핏 가능으로 판정되면, THE Repeat_Module SHALL status를 GENERATING으로 변경하고 AI 기반 리핏 패턴 생성을 시작한다.
2. THE Repeat_Module SHALL 도안의 상하좌우 경계 매칭 지점을 탐색하여 최적의 슬라이스 위치를 결정한다.
3. THE Repeat_Module SHALL 결정된 슬라이스 위치를 기반으로 Seamless_Tile을 생성하고, 상하좌우 연결이 자연스러운 반복 패턴을 만든다.
4. WHEN 리핏 패턴 생성이 완료되면, THE Repeat_Module SHALL 생성된 리핏 파일을 Supabase Storage에 저장하고 repeat_patterns 테이블의 repeat_file_path를 업데이트한다.
5. THE Repeat_Module SHALL 리핏 패턴 생성 중 진행 상태를 실시간으로 표시한다 (분석중 → 경계 탐색 → 타일 생성 → 완료).
6. WHEN 리핏 패턴 생성이 완료되면, THE Repeat_Module SHALL status를 PREVIEW로 변경한다.
7. IF 리핏 패턴 생성에 실패하면, THEN THE Repeat_Module SHALL 실패 사유를 로그에 기록하고 "리핏 생성 실패. 외주 의뢰를 권장합니다" 메시지를 표시한다.

### Requirement 20: 리핏 결과 미리보기 (AA-04)

**User Story:** 개발팀 담당자로서, 원본 도안과 리핏 적용 결과를 나란히 비교하고 야드 단위 프리뷰를 확인하여, 리핏 품질을 검증하고 싶다.

#### Acceptance Criteria

1. THE Repeat_Module SHALL 리핏 결과 미리보기 화면을 제공하고, 원본 도안(왼쪽)과 리핏 적용 결과(오른쪽)를 나란히 표시한다.
2. THE Repeat_Module SHALL 리핏 적용 결과를 야드 단위(가로 약 54인치 × 세로 1야드) 프리뷰로 표시하여 실제 원단에 적용된 모습을 시뮬레이션한다.
3. THE Repeat_Module SHALL 프리뷰에서 반복 횟수(가로/세로)를 조절할 수 있는 슬라이더를 제공한다.
4. THE Repeat_Module SHALL 프리뷰 이미지의 확대/축소 기능을 제공하여 경계 이음새를 상세 확인할 수 있도록 한다.
5. THE Repeat_Module SHALL 미리보기 화면에 "컨펌", "재생성", "반려" 버튼을 제공한다.
6. WHEN 사용자가 "재생성" 버튼을 클릭하면, THE Repeat_Module SHALL 리핏 패턴을 새로 생성하고 version을 1 증가시킨다.

### Requirement 21: 리핏 파일 다운로드 및 브랜드 컨펌 (AA-05)

**User Story:** 개발팀 담당자로서, 리핏 파일을 다양한 형식으로 다운로드하고 브랜드에 컨펌 요청 이메일을 발송하여, 샘플 생산 진행을 위한 승인을 받고 싶다.

#### Acceptance Criteria

1. THE Repeat_Module SHALL 리핏 파일 다운로드 기능을 제공하고, AI, PSD, PNG 형식을 지원한다.
2. WHEN 사용자가 "컨펌" 버튼을 클릭하면, THE Repeat_Module SHALL repeat_patterns 테이블의 status를 CONFIRMED로 변경하고 confirmed_by와 confirmed_at을 기록한다.
3. THE Repeat_Module SHALL "브랜드 컨펌 요청" 버튼을 제공하고, 클릭 시 리핏 결과 이미지를 첨부한 컨펌 요청 이메일을 브랜드 담당자에게 발송한다.
4. THE Repeat_Module SHALL 컨펌 요청 이메일에 원본 도안, 리핏 적용 프리뷰, 도안코드, 시즌 정보를 포함한다.
5. WHEN 사용자가 "반려" 버튼을 클릭하면, THE Repeat_Module SHALL 반려 사유 입력을 요구하고 status를 REJECTED로 변경하고 rejection_reason에 사유를 기록한다.
6. WHEN 리핏이 컨펌되면, THE Repeat_Module SHALL 해당 design_images 레코드의 has_repeat_file을 true로 업데이트한다.

### Requirement 22: 리핏 이력 관리 (AA-06)

**User Story:** 개발팀 담당자로서, 도안별 리핏 버전 이력, 컨펌 상태, 외주/자동 구분을 조회하여, 리핏 작업을 체계적으로 관리하고 싶다.

#### Acceptance Criteria

1. THE Repeat_Module SHALL 리핏 이력 화면을 제공하고, repeat_patterns 테이블의 레코드를 created_at 내림차순으로 표시한다.
2. THE Repeat_Module SHALL 리핏 이력 목록에 다음 컬럼을 포함한다: 도안 썸네일, 도안코드, 시즌, 브랜드, 버전, 상태(분석중/생성중/미리보기/컨펌/반려), 생성 유형(자동/외주), 생성일, 컨펌일.
3. THE Repeat_Module SHALL 리핏 이력에 필터를 제공한다: 시즌, 브랜드, 상태, 생성 유형(AUTO/OUTSOURCE), 기간.
4. THE Repeat_Module SHALL 리핏 이력에 도안코드 텍스트 검색 기능을 제공한다.
5. THE Repeat_Module SHALL 상태별 색상 배지를 표시한다: ANALYZING=회색, GENERATING=노란색, PREVIEW=파란색, CONFIRMED=초록색, REJECTED=빨간색.
6. WHEN 사용자가 리핏 이력 행을 클릭하면, THE Repeat_Module SHALL 해당 리핏의 미리보기 화면으로 이동한다.
7. THE Repeat_Module SHALL 리핏 이력에 페이지네이션(페이지당 20/50/100건 선택)을 제공한다.
8. THE Repeat_Module SHALL 리핏 통계를 표시한다: 전체 리핏 수, 자동 생성 비율(%), 컨펌 완료율(%), 평균 생성 소요 시간.
9. THE Repeat_Module SHALL 기존 리핏 재활용 연동(U 모듈 연계)을 지원하여, 유사 도안 검색에서 발견된 기존 리핏을 이력에 표시한다.

### Requirement 23: 사이드바 메뉴 통합

**User Story:** 사용자로서, 사이드바에서 도안 검색, 테스트 OCR, 리핏 패턴 관련 메뉴에 접근하여, 관련 기능을 쉽게 사용하고 싶다.

#### Acceptance Criteria

1. THE System SHALL 사이드바에 "도안 관리" 메뉴 그룹을 추가하고, 다음 하위 메뉴를 포함한다: 도안 검색, 도안 DB 관리, 리핏 패턴, 리핏 이력.
2. THE System SHALL 사이드바에 "테스트 관리" 메뉴 그룹을 추가하고, 다음 하위 메뉴를 포함한다: 테스트 결과 업로드, 테스트 이력.
3. THE System SHALL "도안 관리" 메뉴를 mk_dev, coach_dev, mk_order, coach_order, admin, executive 역할에 표시한다. mk_order, coach_order, executive 역할은 읽기 전용으로 제한한다.
4. THE System SHALL "테스트 관리" 메뉴를 mk_dev, coach_dev, admin, executive 역할에 표시한다. executive 역할은 읽기 전용으로 제한한다.
5. THE System SHALL "도안 DB 관리" 하위 메뉴를 mk_dev, coach_dev, admin 역할에만 표시한다.

### Requirement 24: 공통 UI/UX 패턴 — 도안 검색, 테스트 OCR, 리핏 모듈

**User Story:** 사용자로서, 도안 검색, 테스트 OCR, 리핏 패턴 모듈에서 일관된 UI 패턴을 통해 직관적으로 작업하고 싶다.

#### Acceptance Criteria

1. THE System SHALL 모든 파일 업로드 영역에 드래그 앤 드롭과 파일 선택 버튼을 동시에 제공한다.
2. THE System SHALL 모든 데이터 변경 성공/실패 시 Toast(Sonner) 알림을 표시한다.
3. THE System SHALL 모든 삭제 및 상태 변경 전에 Confirmation_Dialog를 표시한다.
4. THE System SHALL 데이터 로딩 중 Skeleton 컴포넌트로 로딩 상태를 표시한다.
5. THE System SHALL 데이터가 없을 때 빈 상태 안내 메시지를 표시한다.
6. THE System SHALL 폼 제출 및 AI 처리 중 버튼에 로딩 스피너를 표시하고 중복 제출을 방지한다.
7. THE System SHALL 한국어를 기본 UI 언어로 사용한다.
8. THE System SHALL AI 처리(벡터 임베딩, OCR, 리핏 생성) 진행 중 진행률 또는 상태 표시를 제공한다.
9. IF 서버 에러 또는 AI 처리 에러가 발생하면, THEN THE System SHALL 에러 메시지와 재시도 버튼을 표시한다.
10. THE System SHALL 이미지 비교 화면(도안 비교, OCR 미리보기, 리핏 미리보기)에서 반응형 레이아웃을 적용하여 화면 크기에 맞게 조절한다.

### Requirement 25: 데이터 권한 및 보안

**User Story:** 시스템 관리자로서, 도안 검색, 테스트 OCR, 리핏 패턴 데이터에 대한 역할별 접근 권한을 설정하여, 데이터 보안을 유지하고 싶다.

#### Acceptance Criteria

1. THE System SHALL mk_dev, coach_dev 역할에게 design_images, test_results, test_result_items, repeat_patterns 테이블의 CRUD 권한을 부여한다.
2. THE System SHALL mk_order, coach_order 역할에게 design_images 테이블의 읽기 전용 권한을 부여한다.
3. THE System SHALL executive 역할에게 design_images, test_results, repeat_patterns 테이블의 읽기 전용 권한을 부여한다.
4. THE System SHALL admin 역할에게 모든 테이블의 전체 CRUD 권한을 부여한다.
5. THE System SHALL Supabase Storage의 도안 파일, 테스트 PDF, 리핏 파일에 대해 인증된 사용자만 접근 가능하도록 Storage 정책을 설정한다.
6. THE System SHALL 도안/테스트/리핏 데이터의 생성/수정/삭제 작업에 대한 감사 로그를 audit_logs 테이블에 기록한다.
7. IF 권한이 없는 사용자가 도안 DB 관리 또는 테스트 결과 수정 화면에 직접 URL로 접근을 시도하면, THEN THE System SHALL 403 Forbidden 응답을 반환하고 "접근 권한이 없습니다" 메시지를 표시한다.
