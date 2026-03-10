# Requirements Document — SPEC-06 개발 관리 (개발차트 + 칼라 코멘트 + FDS + 공정 관리 + 샘플 재고)

## Introduction

솔토 ERP 시스템의 개발 관리 모듈을 구축한다. 시즌별 모든 개발 제품의 마스터인 개발차트를 MK/Coach 탭으로 분리하여 관리하고, 개발 상태(개발중→샘플→컨펌대기→컨펌→양산) 워크플로우를 추적한다. Gmail API를 통해 MK NY 칼라 코멘트 이메일을 자동 감지·파싱하여 APPROVE/REJECT/REVISE로 분류하고, 개발차트에 자동 업데이트를 제안한다. FDS(Fabric Data Sheet)를 JSONB로 관리하여 물리/화학/단가/공급업체 정보를 체계적으로 저장한다. 통합 조회 화면에서 제품명/T코드 검색 시 개발이력 타임라인, 칼라 코멘트, 테스트 결과, FDS, 오더/출고 이력을 한 화면에서 확인할 수 있다.

공정 관리 모듈은 아이템+칼라별 공정 현황을 칸반/테이블 뷰로 제공하고, 복수 투입(1차/2차/3차) 차수별 수량 및 공정 단계를 개별 추적한다. 공장에서 수신한 공정 데이터를 수동 입력 또는 엑셀 업로드로 반영하고, 납기 임박(D-7) 알림과 공장별 생산 현황 대시보드를 제공한다. AI 기반 납기 예측 기능으로 공장별/아이템별 과거 리드타임을 학습하여 신규 오더의 현실적 납기를 예측한다.

샘플 재고 관리 모듈은 칼라별 잔여 미터 수를 추적하고, 입고/출고 등록, 시즌 이월 처리, 재고 부족 알림을 제공한다.

### 선행 의존

- SPEC-01 (UI 재구축): shadcn/ui 컴포넌트 라이브러리, 레이아웃 시스템, 인증/권한 체계
- 기존 DB 스키마: products, product_aliases, colors, color_aliases, suppliers, factories, seasons, order_lines 테이블

### 설계 원칙

- 브랜드 분리: MK와 Coach 개발차트를 탭으로 분리하되, 동일한 데이터 구조와 UX를 공유
- 자동화 우선: 칼라 코멘트 파싱, 공정 업데이트, 재고 차감 등 반복 작업을 자동화하고 담당자 확인을 거쳐 반영
- 통합 조회: 제품 중심으로 개발이력, 코멘트, 테스트, FDS, 오더/출고를 한 화면에서 조회
- 투입 차수별 추적: 오더가 분산 입고되어 1차/2차/3차 투입이 발생하므로, 투입 차수별 수량과 공정 단계를 개별 추적
- 미터 단위 관리: 샘플 재고는 미터(m) 단위로 관리하며, 칼라별 잔량 파악이 핵심

## Glossary

- **System**: 솔토 ERP 웹 애플리케이션 (Next.js 14+ App Router 기반)
- **Dev_Module**: 개발차트, 칼라 코멘트, FDS, 통합 조회를 관리하는 모듈 (L-01~L-14)
- **Process_Module**: 공정 단계 관리, 공정 현황 보드, 투입 관리, 납기 알림, 생산 대시보드를 관리하는 모듈 (AB-01~AB-10)
- **Inventory_Module**: 샘플 재고 입고/출고, 시즌 이월, 부족 알림을 관리하는 모듈 (AC-01~AC-06)
- **Development_Record**: 개발차트의 개별 레코드. development_records 테이블에 저장. 시즌별 아이템+칼라 단위의 개발 정보
- **Dev_Status**: 개발 상태. DEVELOPING(개발중), SAMPLE(샘플), CONFIRM_PENDING(컨펌대기), CONFIRMED(컨펌), PRODUCTION(양산) 중 하나
- **Color_Comment**: MK NY 또는 Coach 본사에서 수신한 칼라 코멘트. APPROVE(승인), REJECT(반려), REVISE(수정 요청) 중 하나로 분류
- **FDS**: Fabric Data Sheet. 제품별 물리적/화학적 특성, 단가, 공급업체 정보를 JSONB로 저장
- **FDS_Data**: FDS의 JSONB 구조. physical(물리적 특성), chemical(화학적 특성), pricing(단가 정보), supplier_info(공급업체 정보) 섹션으로 구성
- **T_Code**: Coach 제품 고유 코드. 제품 식별의 핵심 키
- **P_Code**: Coach 칼라 고유 코드. 칼라 식별의 핵심 키
- **Process_Stage**: 공정 단계. 원단생산→전사→검사→포장→출고 순서. 아이템 유형별 커스텀 단계 지원
- **Production_Batch**: 투입 차수. 오더가 분산 입고되어 1차/2차/3차 등으로 나뉘어 투입되는 단위
- **Production_Tracking**: 공정 추적 레코드. production_tracking 테이블에 저장. 투입 차수별 수량, 현재 공정 단계, 업데이트 이력
- **Lead_Time**: 리드타임. 공정 시작부터 완료까지 소요되는 기간 (일 단위)
- **Sample_Inventory**: 샘플 재고 레코드. sample_inventory 테이블에 저장. 칼라별 잔여 미터 수
- **Inventory_Transaction**: 재고 입출고 트랜잭션. 입고(IN), 출고(OUT), 이월(CARRYOVER) 유형
- **Season_Carryover**: 시즌 이월. 시즌 마감 시 잔여 재고를 다음 시즌으로 이전하는 처리
- **MK_Dev_User**: MK 개발팀 담당자 역할 (role = 'mk_dev')
- **Coach_Dev_User**: 코치 개발팀 담당자 역할 (role = 'coach_dev')
- **Order_User**: 오더팀 담당자 역할 (role = 'mk_order' 또는 'coach_order')
- **Admin_User**: 시스템 관리자 역할 (role = 'admin')
- **Confirmation_Dialog**: 중요 데이터 변경 전 사용자 의사를 확인하는 모달 다이얼로그

## Requirements

### Requirement 1: DB 스키마 — development_records 테이블 (L-08)

**User Story:** 개발자로서, 시즌별 개발 제품 정보를 저장하는 development_records 테이블을 생성하여, 개발차트·칼라 코멘트·FDS·통합 조회의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL development_records 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), product_id(UUID FK→products), color_id(UUID FK→colors), season_id(UUID FK→seasons), brand(VARCHAR 10, CHECK MK/COACH/KS), item_name(VARCHAR 200), t_code(VARCHAR 50), p_code(VARCHAR 50), design_code(VARCHAR 100), dev_status(VARCHAR 20, CHECK DEVELOPING/SAMPLE/CONFIRM_PENDING/CONFIRMED/PRODUCTION), assigned_to(UUID FK→auth.users), fds_data(JSONB), test_physical(VARCHAR 10, CHECK PASS/FAIL/PENDING), test_chemical(VARCHAR 10, CHECK PASS/FAIL/PENDING), test_report_ids(UUID[]), notes(TEXT), created_at(TIMESTAMPTZ), updated_at(TIMESTAMPTZ), created_by(UUID FK→auth.users), updated_by(UUID FK→auth.users), deleted_at(TIMESTAMPTZ).
2. THE System SHALL development_records 테이블에 product_id + color_id + season_id 복합 유니크 제약 조건을 설정한다 (deleted_at IS NULL 조건부).
3. THE System SHALL development_records 테이블에 brand, season_id, dev_status, assigned_to, product_id, color_id 컬럼에 인덱스를 생성한다.
4. THE System SHALL development_records 테이블에 RLS 정책을 적용하여, mk_dev 역할은 brand='MK' 데이터에 CRUD 접근하고, coach_dev 역할은 brand='COACH' 데이터에 CRUD 접근하고, mk_order와 coach_order 역할은 해당 브랜드 데이터에 읽기 전용 접근하도록 제한한다.
5. THE System SHALL development_records 테이블에 audit_logs 트리거를 연결하여 INSERT/UPDATE/DELETE 시 변경 이력을 기록한다.

### Requirement 2: DB 스키마 — color_comments 테이블 (L-13)

**User Story:** 개발자로서, 칼라 코멘트 이력을 저장하는 color_comments 테이블을 생성하여, 날짜별 APPROVE/REJECT/REVISE 기록을 추적하고 싶다.

#### Acceptance Criteria

1. THE System SHALL color_comments 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), development_record_id(UUID FK→development_records ON DELETE CASCADE), comment_type(VARCHAR 10 NOT NULL, CHECK APPROVE/REJECT/REVISE), comment_date(DATE NOT NULL), source_email_id(VARCHAR 200), source_email_subject(TEXT), source_email_from(VARCHAR 255), raw_content(TEXT), parsed_summary(TEXT), auto_parsed(BOOLEAN DEFAULT false), confirmed_by(UUID FK→auth.users), confirmed_at(TIMESTAMPTZ), is_confirmed(BOOLEAN DEFAULT false), created_at(TIMESTAMPTZ), created_by(UUID FK→auth.users).
2. THE System SHALL color_comments 테이블에 development_record_id 인덱스를 생성한다.
3. THE System SHALL color_comments 테이블에 comment_type, comment_date 인덱스를 생성한다.

### Requirement 3: DB 스키마 — process_stage_masters 테이블 (AB-01)

**User Story:** 개발자로서, 공정 단계 마스터를 저장하는 process_stage_masters 테이블을 생성하여, 아이템 유형별 커스텀 공정 단계 정의의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL process_stage_masters 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), stage_name(VARCHAR 100 NOT NULL), stage_order(INTEGER NOT NULL), product_type(VARCHAR 50), description(TEXT), is_default(BOOLEAN DEFAULT false), is_active(BOOLEAN DEFAULT true), created_at(TIMESTAMPTZ), updated_at(TIMESTAMPTZ), created_by(UUID FK→auth.users).
2. THE System SHALL process_stage_masters 테이블에 product_type + stage_order 복합 유니크 제약 조건을 설정한다.
3. THE System SHALL process_stage_masters 테이블에 기본 공정 단계 시드 데이터를 포함한다: 원단생산(stage_order=1), 전사(stage_order=2), 검사(stage_order=3), 포장(stage_order=4), 출고(stage_order=5).

### Requirement 4: DB 스키마 — production_tracking 테이블 (AB-08)

**User Story:** 개발자로서, 투입 차수별 공정 추적 데이터를 저장하는 production_tracking 테이블을 생성하여, 아이템+칼라별 공정 현황 추적의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL production_tracking 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), order_line_id(UUID FK→order_lines), factory_id(UUID FK→factories), batch_number(INTEGER NOT NULL DEFAULT 1), batch_qty(DECIMAL 12,2), batch_input_date(DATE), current_stage_id(UUID FK→process_stage_masters), stage_started_at(TIMESTAMPTZ), stage_completed_at(TIMESTAMPTZ), expected_completion_date(DATE), factory_report_id(VARCHAR 200), notes(TEXT), created_at(TIMESTAMPTZ), updated_at(TIMESTAMPTZ), created_by(UUID FK→auth.users), updated_by(UUID FK→auth.users).
2. THE System SHALL production_tracking 테이블에 order_line_id + batch_number 복합 유니크 제약 조건을 설정한다.
3. THE System SHALL production_tracking 테이블에 order_line_id, factory_id, current_stage_id, expected_completion_date 컬럼에 인덱스를 생성한다.
4. THE System SHALL production_tracking 테이블에 RLS 정책을 적용하여, mk_dev, coach_dev, mk_order, coach_order, shipping 역할은 전체 데이터에 접근하고, factory_vn 역할은 자신의 공장 데이터에만 접근하도록 제한한다.
5. THE System SHALL production_tracking 테이블에 audit_logs 트리거를 연결하여 INSERT/UPDATE/DELETE 시 변경 이력을 기록한다.

### Requirement 5: DB 스키마 — production_stage_logs 테이블

**User Story:** 개발자로서, 공정 단계 변경 이력을 저장하는 production_stage_logs 테이블을 생성하여, 투입 차수별 공정 진행 이력을 추적하고 싶다.

#### Acceptance Criteria

1. THE System SHALL production_stage_logs 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), production_tracking_id(UUID FK→production_tracking ON DELETE CASCADE), from_stage_id(UUID FK→process_stage_masters), to_stage_id(UUID FK→process_stage_masters NOT NULL), changed_at(TIMESTAMPTZ DEFAULT now()), changed_by(UUID FK→auth.users), source(VARCHAR 20, CHECK MANUAL/EXCEL_UPLOAD/AUTO), notes(TEXT).
2. THE System SHALL production_stage_logs 테이블에 production_tracking_id + changed_at 복합 인덱스를 생성한다.

### Requirement 6: DB 스키마 — order_qty_changes 테이블 (AB-05)

**User Story:** 개발자로서, 오더 수량 변동 이력을 저장하는 order_qty_changes 테이블을 생성하여, 최초 오더 대비 추가/캔슬/변경 내역을 날짜별로 추적하고 싶다.

#### Acceptance Criteria

1. THE System SHALL order_qty_changes 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), order_line_id(UUID FK→order_lines ON DELETE CASCADE), change_type(VARCHAR 10 NOT NULL, CHECK ADD/CANCEL/MODIFY), previous_qty(DECIMAL 12,2 NOT NULL), new_qty(DECIMAL 12,2 NOT NULL), change_reason(TEXT), changed_at(TIMESTAMPTZ DEFAULT now()), changed_by(UUID FK→auth.users).
2. THE System SHALL order_qty_changes 테이블에 order_line_id + changed_at 복합 인덱스를 생성한다.

### Requirement 7: DB 스키마 — sample_inventory 테이블 (AC-06)

**User Story:** 개발자로서, 샘플 재고 데이터를 저장하는 sample_inventory 테이블을 생성하여, 칼라별 잔여 미터 수 추적의 데이터 기반을 마련하고 싶다.

#### Acceptance Criteria

1. THE System SHALL sample_inventory 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), product_id(UUID FK→products), color_id(UUID FK→colors), factory_id(UUID FK→factories), season_id(UUID FK→seasons), qty_meters(DECIMAL 10,2 NOT NULL DEFAULT 0), min_threshold_meters(DECIMAL 10,2 DEFAULT 0), notes(TEXT), created_at(TIMESTAMPTZ), updated_at(TIMESTAMPTZ), created_by(UUID FK→auth.users), updated_by(UUID FK→auth.users).
2. THE System SHALL sample_inventory 테이블에 product_id + color_id + factory_id + season_id 복합 유니크 제약 조건을 설정한다.
3. THE System SHALL sample_inventory 테이블에 product_id, color_id, factory_id, season_id 컬럼에 인덱스를 생성한다.
4. THE System SHALL sample_inventory 테이블에 RLS 정책을 적용하여, mk_dev, coach_dev, shipping 역할은 전체 데이터에 CRUD 접근하고, factory_vn 역할은 자신의 공장 데이터에만 접근하도록 제한한다.

### Requirement 8: DB 스키마 — inventory_transactions 테이블

**User Story:** 개발자로서, 샘플 재고 입출고 트랜잭션을 저장하는 inventory_transactions 테이블을 생성하여, 재고 변동 이력을 추적하고 싶다.

#### Acceptance Criteria

1. THE System SHALL inventory_transactions 테이블을 생성하고, 다음 컬럼을 포함한다: id(UUID PK), sample_inventory_id(UUID FK→sample_inventory ON DELETE CASCADE), transaction_type(VARCHAR 15 NOT NULL, CHECK IN/OUT/CARRYOVER/ADJUSTMENT), qty_meters(DECIMAL 10,2 NOT NULL), reference_type(VARCHAR 30), reference_id(UUID), from_season_id(UUID FK→seasons), to_season_id(UUID FK→seasons), notes(TEXT), transacted_at(TIMESTAMPTZ DEFAULT now()), transacted_by(UUID FK→auth.users).
2. THE System SHALL inventory_transactions 테이블에 sample_inventory_id 인덱스를 생성한다.
3. THE System SHALL inventory_transactions 테이블에 transaction_type, transacted_at 인덱스를 생성한다.

### Requirement 9: 개발차트 화면 — MK/Coach 탭 (L-01, L-02, L-09)

**User Story:** MK/Coach 개발팀 담당자로서, 시즌별 모든 개발 제품을 개발차트 화면에서 조회하고 관리하여, 개발 현황을 한눈에 파악하고 싶다.

#### Acceptance Criteria

1. THE Dev_Module SHALL 개발차트 화면에 "MK" 탭과 "Coach" 탭을 분리하여 제공한다.
2. THE Dev_Module SHALL 개발차트를 TanStack Table v8 기반 테이블로 표시하고, 다음 컬럼을 포함한다: 시즌, 아이템명, T코드(Coach), 칼라명, P코드(Coach), 도안코드, 개발상태, 칼라코멘트(최신), 테스트(Physical/Chemical), FDS 유무, 담당자.
3. THE Dev_Module SHALL 개발차트에 시즌별 필터를 제공하고, 기본값으로 현재 시즌을 선택한다.
4. THE Dev_Module SHALL 개발차트에 개발상태별 필터를 제공한다: DEVELOPING, SAMPLE, CONFIRM_PENDING, CONFIRMED, PRODUCTION, 전체.
5. THE Dev_Module SHALL 개발차트에 브랜드별 필터를 제공한다 (MK 탭에서는 MK만, Coach 탭에서는 COACH만 기본 선택).
6. THE Dev_Module SHALL 개발차트에 담당자별 필터를 제공한다 (L-14).
7. THE Dev_Module SHALL 개발차트에 아이템명, T코드, P코드, 도안코드 텍스트 검색 기능을 제공한다.
8. THE Dev_Module SHALL 개발차트에 컬럼별 오름차순/내림차순 정렬 기능을 제공한다.
9. THE Dev_Module SHALL 개발차트에 페이지네이션(페이지당 20/50/100건 선택)을 제공한다.
10. THE Dev_Module SHALL 각 행의 개발상태를 색상 배지로 표시한다: DEVELOPING=회색, SAMPLE=파란색, CONFIRM_PENDING=노란색, CONFIRMED=초록색, PRODUCTION=보라색.
11. WHEN 사용자가 개발차트 행을 클릭하면, THE Dev_Module SHALL 해당 Development_Record의 상세 화면으로 이동한다.

### Requirement 10: 개발차트 인라인 편집 (L-10)

**User Story:** MK/Coach 개발팀 담당자로서, 개발차트에서 셀을 직접 클릭하여 인라인 편집하여, 별도 폼 없이 빠르게 데이터를 수정하고 싶다.

#### Acceptance Criteria

1. WHEN MK_Dev_User 또는 Coach_Dev_User가 개발차트의 편집 가능한 셀을 클릭하면, THE Dev_Module SHALL 해당 셀을 인라인 편집 모드로 전환한다.
2. THE Dev_Module SHALL 다음 필드를 인라인 편집 가능하도록 제공한다: 아이템명, 칼라명, 도안코드, 개발상태(드롭다운), 담당자(드롭다운), 메모.
3. WHEN 사용자가 개발상태를 변경하면, THE Dev_Module SHALL 상태 변경 이력을 audit_logs에 기록한다.
4. WHEN 사용자가 셀 편집을 완료하고 포커스를 이동하면, THE Dev_Module SHALL 변경 사항을 자동 저장하고 Toast 알림으로 결과를 표시한다.
5. IF 인라인 편집 저장 중 오류가 발생하면, THEN THE Dev_Module SHALL 셀 값을 이전 상태로 복원하고 오류 메시지를 표시한다.
6. THE Dev_Module SHALL Order_User 역할에게는 인라인 편집을 비활성화하고 읽기 전용으로 표시한다.

### Requirement 11: 개발 상태 관리 워크플로우 (L-03)

**User Story:** MK/Coach 개발팀 담당자로서, 개발 상태를 단계별로 관리하여, 각 제품의 개발 진행 현황을 체계적으로 추적하고 싶다.

#### Acceptance Criteria

1. THE Dev_Module SHALL 개발 상태를 다음 순서로 관리한다: DEVELOPING(개발중) → SAMPLE(샘플) → CONFIRM_PENDING(컨펌대기) → CONFIRMED(컨펌) → PRODUCTION(양산).
2. THE Dev_Module SHALL 개발 상태 변경 시 이전 단계에서 다음 단계로의 순방향 전환만 기본 허용하고, 역방향 전환 시 Confirmation_Dialog로 사유를 입력받는다.
3. WHEN 개발 상태가 CONFIRMED로 변경되면, THE Dev_Module SHALL 해당 Development_Record에 연결된 칼라 코멘트 중 최신 코멘트가 APPROVE인지 검증하고, APPROVE가 아닌 경우 경고 메시지를 표시한다.
4. WHEN 개발 상태가 PRODUCTION으로 변경되면, THE Dev_Module SHALL 해당 Development_Record의 test_physical과 test_chemical이 모두 PASS인지 검증하고, PASS가 아닌 경우 경고 메시지를 표시한다.
5. THE Dev_Module SHALL 개발 상태 변경 시 변경 전후 상태, 변경자, 변경 시각, 사유를 audit_logs에 기록한다.
6. THE Dev_Module SHALL 개발차트 상단에 상태별 건수 요약 카드를 표시한다 (DEVELOPING N건, SAMPLE N건, CONFIRM_PENDING N건, CONFIRMED N건, PRODUCTION N건).

### Requirement 12: 칼라 코멘트 자동 파싱 (L-04)

**User Story:** MK 개발팀 담당자로서, MK NY에서 수신한 칼라 코멘트 이메일을 자동으로 파싱하여, 수동 이메일 확인 및 분류 작업을 제거하고 싶다.

#### Acceptance Criteria

1. THE Dev_Module SHALL Supabase Edge Function을 사용하여 Gmail API를 주기적으로 폴링(10분 간격)하고, 칼라 코멘트 관련 이메일을 감지한다.
2. THE Dev_Module SHALL 이메일 발신자 도메인, 제목 키워드(color comment, approval, reject 등)를 기반으로 칼라 코멘트 이메일을 필터링한다.
3. WHEN 칼라 코멘트 이메일이 감지되면, THE Dev_Module SHALL LLM(OpenAI GPT-4 또는 Claude)을 사용하여 이메일 본문을 분석하고, 각 아이템+칼라별 코멘트를 APPROVE/REJECT/REVISE로 분류한다.
4. THE Dev_Module SHALL LLM 파싱 결과에서 다음 정보를 추출한다: 아이템명 또는 T코드, 칼라명 또는 P코드, 코멘트 유형(APPROVE/REJECT/REVISE), 코멘트 상세 내용.
5. THE Dev_Module SHALL 파싱된 코멘트를 color_comments 테이블에 auto_parsed=true, is_confirmed=false로 저장한다.
6. IF LLM 파싱에서 아이템/칼라를 development_records와 매칭할 수 없으면, THEN THE Dev_Module SHALL 해당 코멘트를 "매칭 실패" 상태로 저장하고 담당자에게 수동 매칭을 요청하는 알림을 생성한다.
7. IF Gmail API 또는 LLM API 호출이 실패하면, THEN THE Dev_Module SHALL 3회까지 재시도하고, 최종 실패 시 오류를 기록하고 담당자에게 알림을 발송한다.

### Requirement 13: 칼라 코멘트 확인 및 개발차트 업데이트 (L-05)

**User Story:** MK 개발팀 담당자로서, 자동 파싱된 칼라 코멘트를 확인하고 개발차트에 반영하여, 정확한 코멘트 이력을 유지하고 싶다.

#### Acceptance Criteria

1. THE Dev_Module SHALL 칼라 코멘트 확인 화면을 제공하고, is_confirmed=false인 코멘트 목록을 표시한다.
2. THE Dev_Module SHALL 코멘트 확인 화면에 다음 정보를 표시한다: 코멘트 날짜, 이메일 제목, 발신자, 아이템명/T코드, 칼라명/P코드, 파싱된 코멘트 유형(APPROVE/REJECT/REVISE), 파싱된 요약, 원본 이메일 내용 펼치기.
3. WHEN 담당자가 코멘트를 확인하고 "승인" 버튼을 클릭하면, THE Dev_Module SHALL is_confirmed=true로 업데이트하고, 연결된 Development_Record의 개발 상태 변경을 제안한다.
4. WHEN 코멘트 유형이 APPROVE이고 담당자가 상태 변경을 수락하면, THE Dev_Module SHALL 해당 Development_Record의 dev_status를 CONFIRMED로 변경한다.
5. WHEN 담당자가 파싱 결과를 수정하면(코멘트 유형 변경, 아이템/칼라 재매칭), THE Dev_Module SHALL 수정된 내용으로 color_comments 레코드를 업데이트한다.
6. THE Dev_Module SHALL 코멘트 확인 화면에서 일괄 확인(다건 선택 후 일괄 승인) 기능을 제공한다.
7. THE Dev_Module SHALL 미확인 코멘트 건수를 사이드바 메뉴 배지로 표시한다.

### Requirement 14: 칼라 코멘트 이력 관리 (L-13)

**User Story:** MK/Coach 개발팀 담당자로서, 아이템+칼라별 칼라 코멘트 이력을 날짜순으로 조회하여, 코멘트 변경 흐름을 파악하고 싶다.

#### Acceptance Criteria

1. THE Dev_Module SHALL Development_Record 상세 화면에 칼라 코멘트 이력 섹션을 제공하고, 해당 레코드에 연결된 모든 color_comments를 날짜 내림차순으로 표시한다.
2. THE Dev_Module SHALL 코멘트 이력에 코멘트 날짜, 코멘트 유형(색상 배지: APPROVE=초록, REJECT=빨강, REVISE=노랑), 요약, 확인 여부, 확인자를 표시한다.
3. THE Dev_Module SHALL 코멘트 이력에서 원본 이메일 내용을 펼쳐볼 수 있는 기능을 제공한다.
4. THE Dev_Module SHALL 수동 코멘트 추가 기능을 제공하여, 이메일 외 경로(전화, 메신저 등)로 수신한 코멘트를 기록할 수 있도록 한다.

### Requirement 15: FDS(Fabric Data Sheet) 관리 (L-06)

**User Story:** MK/Coach 개발팀 담당자로서, 제품별 FDS 데이터를 체계적으로 관리하여, 물리/화학 특성, 단가, 공급업체 정보를 한 곳에서 조회하고 싶다.

#### Acceptance Criteria

1. THE Dev_Module SHALL Development_Record 상세 화면에 FDS 편집 섹션을 제공하고, fds_data JSONB를 구조화된 폼으로 표시한다.
2. THE Dev_Module SHALL FDS 폼을 다음 4개 섹션으로 구성한다: physical(두께, 폭, 무게, 통기성 등 물리적 특성), chemical(내구성, 색상 견뢰도 등 화학적 특성), pricing(단가, 통화, MOQ 등 가격 정보), supplier_info(공급업체명, 연락처, 리드타임 등).
3. WHEN 사용자가 FDS 데이터를 입력하고 저장하면, THE Dev_Module SHALL fds_data JSONB를 업데이트하고 Toast 알림으로 결과를 표시한다.
4. THE Dev_Module SHALL FDS 데이터에 Zod 스키마 기반 유효성 검사를 적용한다 (숫자 필드의 범위 검증, 필수 필드 검증).
5. THE Dev_Module SHALL 개발차트 테이블에서 FDS 유무를 아이콘으로 표시한다 (FDS 데이터 존재 시 초록 아이콘, 미등록 시 회색 아이콘).
6. THE Dev_Module SHALL FDS 데이터를 Excel로 내보내는 기능을 제공한다.

### Requirement 16: Physical/Chemical Test 결과 연동 (L-12)

**User Story:** MK/Coach 개발팀 담당자로서, 테스트 결과를 개발차트에 기록하여, 각 제품의 테스트 통과 여부를 추적하고 싶다.

#### Acceptance Criteria

1. THE Dev_Module SHALL Development_Record 상세 화면에 테스트 결과 섹션을 제공하고, Physical Test와 Chemical Test 결과를 각각 표시한다.
2. THE Dev_Module SHALL 테스트 결과를 PASS/FAIL/PENDING 상태로 관리하고, 각 상태를 색상 배지로 표시한다: PASS=초록, FAIL=빨강, PENDING=회색.
3. WHEN 사용자가 테스트 결과를 수동으로 입력하면, THE Dev_Module SHALL test_physical 또는 test_chemical 필드를 업데이트한다.
4. THE Dev_Module SHALL 테스트 판정 기준을 적용한다: 3급 이상 = PASS, 3급 미만 = FAIL.
5. THE Dev_Module SHALL 테스트 결과 보고서 파일(PDF)을 file_attachments를 통해 Development_Record에 연결할 수 있도록 한다.
6. THE Dev_Module SHALL 개발차트 테이블에서 테스트 결과를 아이콘으로 표시한다: 양쪽 모두 PASS=초록 체크, 하나라도 FAIL=빨간 X, PENDING=회색 대시.

### Requirement 17: 통합 조회 화면 (L-07)

**User Story:** MK/Coach 개발팀 담당자로서, 제품명 또는 T코드로 검색하여 개발이력, 칼라 코멘트, 테스트 결과, FDS, 오더/출고 이력을 한 화면에서 조회하고 싶다.

#### Acceptance Criteria

1. THE Dev_Module SHALL 통합 조회 화면 상단에 검색 입력 필드를 제공하고, 제품명, T코드, P코드, 아이템명으로 검색할 수 있도록 한다.
2. WHEN 사용자가 검색어를 입력하면, THE Dev_Module SHALL 매칭되는 Development_Record 목록을 표시하고, 사용자가 특정 레코드를 선택할 수 있도록 한다.
3. THE Dev_Module SHALL 선택된 레코드에 대해 다음 섹션을 탭 또는 아코디언으로 표시한다: 개발이력 타임라인, 칼라 코멘트 이력, 테스트 결과, FDS 데이터, 오더 이력(order_lines), 출고 이력(shipment_lines).
4. THE Dev_Module SHALL 개발이력 타임라인을 시각적 타임라인 컴포넌트로 표시하고, 상태 변경 이벤트를 시간순으로 나열한다.
5. THE Dev_Module SHALL 오더 이력 섹션에 해당 제품+칼라의 order_lines 데이터를 표시한다: PO번호, 업체명, 수량, 단가, 납기, 상태.
6. THE Dev_Module SHALL 출고 이력 섹션에 해당 제품+칼라의 shipment_lines 데이터를 표시한다: 인보이스 번호, 출고일, 출고 수량, 공장명.
7. THE Dev_Module SHALL 통합 조회 결과를 시즌별로 필터링할 수 있는 기능을 제공한다.

### Requirement 18: 개발차트 Excel 내보내기/가져오기 (L-11)

**User Story:** MK/Coach 개발팀 담당자로서, 개발차트 데이터를 Excel로 내보내고 가져와서, 오프라인 작업 및 외부 공유를 지원하고 싶다.

#### Acceptance Criteria

1. THE Dev_Module SHALL 개발차트 데이터를 Excel 파일로 내보내는 기능을 제공한다.
2. THE Dev_Module SHALL Excel 내보내기 시 현재 적용된 필터(시즌, 상태, 담당자 등) 조건에 해당하는 데이터만 내보낸다.
3. THE Dev_Module SHALL Excel 내보내기 파일에 다음 컬럼을 포함한다: 시즌, 아이템명, T코드, 칼라명, P코드, 도안코드, 개발상태, 최신 칼라코멘트, Physical Test, Chemical Test, 담당자, 메모.
4. THE Dev_Module SHALL Excel 가져오기 기능을 제공하여, 표준 템플릿 형식의 Excel 파일을 업로드하면 development_records를 일괄 생성 또는 업데이트한다.
5. WHEN Excel 가져오기 시 기존 레코드와 중복(product_id + color_id + season_id)이 발견되면, THE Dev_Module SHALL 중복 건을 목록으로 표시하고 덮어쓰기/건너뛰기 옵션을 제공한다.
6. THE Dev_Module SHALL Excel 가져오기 결과를 요약 표시한다: 신규 생성 N건, 업데이트 N건, 건너뛰기 N건, 오류 N건.
7. FOR ALL 유효한 Development_Record 데이터에 대해, Excel 내보내기 후 가져오기를 수행하면 원본 데이터와 동일한 레코드가 복원된다 (라운드트립 속성).

### Requirement 19: 개발 담당자 배정 (L-14)

**User Story:** MK/Coach 개발팀 리더로서, 개발 제품에 담당자를 배정하고 담당자별로 필터링하여, 업무 분배와 진행 현황을 관리하고 싶다.

#### Acceptance Criteria

1. THE Dev_Module SHALL Development_Record에 담당자(assigned_to)를 배정하는 기능을 제공한다.
2. THE Dev_Module SHALL 담당자 배정 시 해당 브랜드의 개발팀 사용자 목록을 드롭다운으로 표시한다 (MK 탭에서는 mk_dev 역할, Coach 탭에서는 coach_dev 역할).
3. THE Dev_Module SHALL 개발차트에서 담당자별 필터를 제공하여, 특정 담당자에게 배정된 레코드만 조회할 수 있도록 한다.
4. THE Dev_Module SHALL 개발차트 상단에 담당자별 건수 요약을 표시한다 (담당자명: N건).
5. WHEN 담당자가 변경되면, THE Dev_Module SHALL 변경 이력을 audit_logs에 기록한다.

### Requirement 20: 공정 단계 마스터 관리 (AB-01)

**User Story:** 시스템 관리자로서, 공정 단계를 정의하고 아이템 유형별 커스텀 단계를 설정하여, 다양한 제품 유형의 공정 흐름을 지원하고 싶다.

#### Acceptance Criteria

1. THE Process_Module SHALL 공정 단계 마스터 관리 화면을 제공하고, process_stage_masters 테이블의 레코드를 stage_order 오름차순으로 표시한다.
2. THE Process_Module SHALL 공정 단계 추가 폼을 제공하고, 단계명, 순서, 아이템 유형(선택), 설명 필드를 포함한다.
3. THE Process_Module SHALL 기본 공정 단계(원단생산→전사→검사→포장→출고)를 is_default=true로 제공하고, 아이템 유형이 지정되지 않은 경우 기본 단계를 적용한다.
4. WHEN 사용자가 특정 아이템 유형에 대해 커스텀 공정 단계를 등록하면, THE Process_Module SHALL 해당 유형의 제품에는 커스텀 단계를 적용한다.
5. THE Process_Module SHALL 공정 단계의 순서를 드래그앤드롭으로 변경할 수 있는 기능을 제공한다.
6. THE Process_Module SHALL 공정 단계 마스터 관리를 admin 역할에만 허용한다.

### Requirement 21: 공정 현황 보드 (AB-02)

**User Story:** MK/Coach 개발팀 및 오더팀 담당자로서, 아이템+칼라별 공정 현황을 칸반 또는 테이블 뷰로 조회하여, 생산 진행 상황을 한눈에 파악하고 싶다.

#### Acceptance Criteria

1. THE Process_Module SHALL 공정 현황 보드를 칸반 뷰와 테이블 뷰 두 가지 모드로 제공하고, 사용자가 뷰 모드를 전환할 수 있도록 한다.
2. THE Process_Module SHALL 칸반 뷰에서 각 공정 단계를 컬럼으로 표시하고, 해당 단계에 있는 production_tracking 레코드를 카드로 표시한다.
3. THE Process_Module SHALL 칸반 카드에 아이템명, 칼라명, 투입 차수, 수량, 공장명, 납기일을 표시한다.
4. THE Process_Module SHALL 테이블 뷰에서 production_tracking 레코드를 테이블로 표시하고, 아이템명, 칼라명, PO번호, 공장명, 투입 차수, 수량, 현재 공정 단계, 투입일, 예상 완료일, 납기일을 포함한다.
5. THE Process_Module SHALL 공정 현황 보드에 공장별, 브랜드별, 시즌별, 공정 단계별 필터를 제공한다.
6. THE Process_Module SHALL 각 투입 차수별 진행률을 시각적으로 표시한다 (현재 단계 / 전체 단계 수 기반 프로그레스 바).
7. WHEN 납기일이 7일 이내인 레코드가 존재하면, THE Process_Module SHALL 해당 카드/행을 노란색으로 강조한다.
8. WHEN 납기일이 초과된 레코드가 존재하면, THE Process_Module SHALL 해당 카드/행을 빨간색으로 강조한다.

### Requirement 22: 복수 투입(Batch) 관리 (AB-03)

**User Story:** 코치 오더팀 담당자로서, 오더가 분산 입고될 때 1차/2차/3차 투입별 수량과 공정 단계를 개별 추적하여, 투입 차수별 생산 현황을 정확히 파악하고 싶다.

#### Acceptance Criteria

1. THE Process_Module SHALL 하나의 OrderLine에 대해 복수의 Production_Batch(투입 차수)를 생성할 수 있는 기능을 제공한다.
2. WHEN 사용자가 "투입 추가" 버튼을 클릭하면, THE Process_Module SHALL 투입 차수(자동 증가), 투입 수량, 투입일, 공장 선택 필드를 포함한 폼을 표시한다.
3. THE Process_Module SHALL 각 투입 차수별로 독립적인 공정 단계를 추적한다 (1차 투입이 검사 단계에 있을 때 2차 투입은 원단생산 단계에 있을 수 있음).
4. THE Process_Module SHALL OrderLine 상세 화면에서 해당 오더의 모든 투입 차수를 목록으로 표시하고, 각 차수의 수량, 투입일, 현재 공정 단계, 진행률을 표시한다.
5. THE Process_Module SHALL 전체 투입 수량의 합계가 OrderLine의 주문 수량을 초과하는 경우 경고 메시지를 표시한다.
6. THE Process_Module SHALL 투입 차수별 공정 단계 변경 이력을 production_stage_logs에 기록한다.

### Requirement 23: 공정 업데이트 입력 (AB-04)

**User Story:** MK/Coach 개발팀 담당자로서, 공장에서 수신한 공정 진행 데이터를 수동 입력 또는 엑셀 업로드로 반영하여, 공정 현황을 최신 상태로 유지하고 싶다.

#### Acceptance Criteria

1. THE Process_Module SHALL 공정 업데이트 수동 입력 화면을 제공하고, 아이템+칼라+투입 차수를 선택한 후 새로운 공정 단계를 지정할 수 있도록 한다.
2. WHEN 사용자가 공정 단계를 변경하면, THE Process_Module SHALL production_tracking의 current_stage_id를 업데이트하고, production_stage_logs에 변경 이력을 기록한다.
3. THE Process_Module SHALL 공정 업데이트 엑셀 업로드 기능을 제공하여, 공장에서 수신한 엑셀 파일을 업로드하면 다건의 공정 단계를 일괄 업데이트한다.
4. THE Process_Module SHALL 엑셀 업로드 시 파싱 결과를 미리보기로 표시하고, 담당자 확인 후 반영한다.
5. IF 엑셀 업로드 데이터에서 매칭되지 않는 아이템/칼라가 존재하면, THEN THE Process_Module SHALL 매칭 실패 건을 별도 목록으로 표시하고 수동 매칭을 요청한다.
6. THE Process_Module SHALL 공정 업데이트 시 source 필드에 입력 방식(MANUAL/EXCEL_UPLOAD)을 기록한다.

### Requirement 24: 오더 수량 변동 이력 (AB-05)

**User Story:** 오더팀 담당자로서, 오더 수량의 추가/캔슬/변경 이력을 날짜별로 기록하여, 최초 오더 대비 변동 내역을 추적하고 싶다.

#### Acceptance Criteria

1. WHEN OrderLine의 수량이 변경되면, THE Process_Module SHALL order_qty_changes 테이블에 변경 이력을 자동 기록한다 (변경 유형, 이전 수량, 새 수량, 변경 사유, 변경자, 변경 시각).
2. THE Process_Module SHALL OrderLine 상세 화면에 수량 변동 이력 섹션을 제공하고, 변동 내역을 시간순으로 표시한다.
3. THE Process_Module SHALL 수량 변동 이력에 변동 전후 수량을 시각적으로 비교하여 표시한다 (증가=초록 화살표, 감소=빨간 화살표).
4. THE Process_Module SHALL 수량 변동 유형별 색상 배지를 표시한다: ADD=초록, CANCEL=빨강, MODIFY=노랑.

### Requirement 25: 납기 임박 알림 (AB-06)

**User Story:** 오더팀 및 개발팀 담당자로서, 미완료 공정 중 납기가 임박한 건에 대해 알림을 수신하여, 납기 지연을 사전에 방지하고 싶다.

#### Acceptance Criteria

1. THE Process_Module SHALL 매일 스케줄링된 작업으로 미완료 공정(최종 단계 미도달) 중 납기일이 7일 이내인 production_tracking 레코드를 감지한다.
2. WHEN 납기 임박 건이 감지되면, THE Process_Module SHALL 해당 OrderLine의 담당자에게 인앱 알림("납기 임박: {아이템명} / {칼라명} / 납기 D-{N}")을 생성한다.
3. THE Process_Module SHALL 납기 임박 알림 발생 시 해당 사용자에게 이메일 알림도 동시에 발송한다.
4. THE Process_Module SHALL 대시보드에 납기 임박 위젯을 제공하고, 납기 7일 이내 미완료 건 목록을 표시한다.
5. THE Process_Module SHALL 납기 임박 위젯에서 납기일 오름차순으로 정렬하고, 납기 초과 건을 빨간색으로 강조한다.

### Requirement 26: 공장별 생산 현황 대시보드 (AB-07)

**User Story:** 경영진 및 오더팀 담당자로서, 공장별 생산 현황을 대시보드로 조회하여, 공장 가동 현황과 납기 준수율을 모니터링하고 싶다.

#### Acceptance Criteria

1. THE Process_Module SHALL 공장별 생산 현황 대시보드를 제공하고, 다음 KPI 카드를 표시한다: 전체 진행 중 아이템 수, 공장별 진행 중 아이템 수, 납기 준수율(%), 평균 리드타임(일).
2. THE Process_Module SHALL 공장별 공정 단계 분포 차트를 표시한다 (공장별 각 공정 단계에 있는 아이템 수를 스택 바 차트로 시각화).
3. THE Process_Module SHALL 공장별 납기 준수율 추이 차트를 표시한다 (월별 납기 준수율 라인 차트).
4. THE Process_Module SHALL 대시보드 데이터를 시즌별, 브랜드별, 기간별로 필터링할 수 있는 기능을 제공한다.
5. THE Process_Module SHALL 대시보드 KPI 데이터를 5분 TTL로 캐싱하여 반복 조회 시 DB 부하를 줄인다.

### Requirement 27: AI 납기 예측 (AB-09)

**User Story:** 오더팀 담당자로서, 공장별/아이템별 과거 리드타임을 기반으로 신규 오더의 현실적 납기를 예측하여, 정확한 납기 관리를 수행하고 싶다.

#### Acceptance Criteria

1. THE Process_Module SHALL 완료된 production_tracking 레코드의 과거 리드타임 데이터(투입일~완료일)를 공장별, 아이템 유형별로 집계한다.
2. THE Process_Module SHALL 집계된 리드타임 데이터를 기반으로 신규 오더의 예상 완료일을 계산하는 예측 함수를 제공한다.
3. WHEN 새로운 Production_Batch가 생성되면, THE Process_Module SHALL 해당 공장+아이템 유형의 평균 리드타임을 기반으로 expected_completion_date를 자동 설정한다.
4. THE Process_Module SHALL 예측 정확도를 추적한다: 예측 완료일 vs 실제 완료일의 차이를 기록하고, 예측 모델의 정확도를 개선한다.
5. IF 해당 공장+아이템 유형의 과거 데이터가 10건 미만이면, THEN THE Process_Module SHALL 전체 공장 평균 리드타임을 기본값으로 사용하고, "데이터 부족으로 전체 평균 적용" 알림을 표시한다.

### Requirement 28: 납기 예측 대시보드 (AB-10)

**User Story:** 경영진 및 오더팀 담당자로서, 납기 예측 vs 실제 납기를 비교하고 공장별 리드타임 트렌드를 조회하여, 납기 관리 전략을 수립하고 싶다.

#### Acceptance Criteria

1. THE Process_Module SHALL 납기 예측 대시보드를 제공하고, 예측 완료일 vs 실제 완료일 비교 차트를 표시한다 (산점도 또는 바 차트).
2. THE Process_Module SHALL 공장별 평균 리드타임 트렌드 차트를 표시한다 (월별 평균 리드타임 라인 차트, 공장별 분리).
3. THE Process_Module SHALL 예측 정확도 추이 차트를 표시한다 (월별 예측 오차율 라인 차트).
4. THE Process_Module SHALL 대시보드에 공장별, 아이템 유형별, 기간별 필터를 제공한다.
5. THE Process_Module SHALL 예측 정확도 KPI를 표시한다: 평균 예측 오차(일), 예측 정확도(±3일 이내 비율), 최대 오차.

### Requirement 29: 샘플 재고 현황 화면 (AC-01)

**User Story:** MK/Coach 개발팀 담당자로서, 칼라별 샘플 원단 잔여 미터 수를 조회하여, 샘플 제작 가능 여부를 판단하고 싶다.

#### Acceptance Criteria

1. THE Inventory_Module SHALL 샘플 재고 현황 화면을 제공하고, sample_inventory 테이블의 레코드를 테이블로 표시한다.
2. THE Inventory_Module SHALL 재고 현황 테이블에 다음 컬럼을 포함한다: 아이템명, 칼라명, P코드, 공장명, 시즌, 잔여 미터 수(qty_meters), 최소 임계값, 상태(정상/부족).
3. THE Inventory_Module SHALL 재고 현황에 공장별, 시즌별, 브랜드별 필터를 제공한다.
4. THE Inventory_Module SHALL 재고 현황에 아이템명, 칼라명, P코드 텍스트 검색 기능을 제공한다.
5. WHEN qty_meters가 min_threshold_meters 이하인 경우, THE Inventory_Module SHALL 해당 행을 빨간색으로 강조하고 "부족" 배지를 표시한다.
6. THE Inventory_Module SHALL 재고 현황 하단에 총 아이템 수, 부족 아이템 수, 총 재고 미터 수 합계를 표시한다.

### Requirement 30: 재고 입고 등록 (AC-02)

**User Story:** MK/Coach 개발팀 담당자로서, 공장 생산분 샘플 원단을 입고 등록하여, 재고 수량을 정확히 관리하고 싶다.

#### Acceptance Criteria

1. THE Inventory_Module SHALL 재고 입고 등록 화면을 제공하고, 아이템, 칼라, 공장, 시즌 선택 및 입고 미터 수 입력 필드를 포함한다.
2. WHEN 사용자가 입고를 등록하면, THE Inventory_Module SHALL sample_inventory의 qty_meters를 입고 수량만큼 증가시키고, inventory_transactions에 transaction_type=IN 레코드를 생성한다.
3. IF 해당 아이템+칼라+공장+시즌 조합의 sample_inventory 레코드가 존재하지 않으면, THEN THE Inventory_Module SHALL 새로운 sample_inventory 레코드를 자동 생성한다.
4. THE Inventory_Module SHALL 엑셀 업로드를 통한 일괄 입고 등록 기능을 제공한다.
5. THE Inventory_Module SHALL 엑셀 업로드 시 파싱 결과를 미리보기로 표시하고, 담당자 확인 후 반영한다.
6. THE Inventory_Module SHALL 입고 등록 완료 시 Toast 알림으로 결과를 표시한다.

### Requirement 31: 재고 출고 등록 (AC-03)

**User Story:** MK/Coach 개발팀 담당자로서, 샘플 발송 시 재고를 자동 차감하여, 실시간 재고 수량을 유지하고 싶다.

#### Acceptance Criteria

1. THE Inventory_Module SHALL 재고 출고 등록 화면을 제공하고, 아이템, 칼라, 공장, 시즌 선택 및 출고 미터 수 입력 필드를 포함한다.
2. WHEN 사용자가 출고를 등록하면, THE Inventory_Module SHALL sample_inventory의 qty_meters를 출고 수량만큼 감소시키고, inventory_transactions에 transaction_type=OUT 레코드를 생성한다.
3. IF 출고 수량이 현재 qty_meters를 초과하면, THEN THE Inventory_Module SHALL 경고 메시지를 표시하고 사용자에게 초과 출고 여부를 Confirmation_Dialog로 확인한다.
4. THE Inventory_Module SHALL 개발차트 또는 라벨 생성 시 샘플 발송이 확정되면 재고 자동 차감을 제안하는 기능을 제공한다.
5. THE Inventory_Module SHALL 출고 등록 시 참조 정보(reference_type, reference_id)를 기록하여 어떤 발송 건에 의한 출고인지 추적할 수 있도록 한다.

### Requirement 32: 시즌 이월 처리 (AC-04)

**User Story:** MK/Coach 개발팀 담당자로서, 시즌 마감 시 잔여 재고를 다음 시즌으로 자동 이월하여, 이전 시즌 재고를 재활용하고 싶다.

#### Acceptance Criteria

1. THE Inventory_Module SHALL 시즌 이월 처리 화면을 제공하고, 이월 대상 시즌과 이월 목표 시즌을 선택할 수 있도록 한다.
2. WHEN 사용자가 이월 대상 시즌을 선택하면, THE Inventory_Module SHALL 해당 시즌의 잔여 재고(qty_meters > 0) 목록을 표시한다.
3. THE Inventory_Module SHALL 이월 대상 목록에서 개별 아이템의 이월 여부를 체크박스로 선택할 수 있도록 한다.
4. WHEN 사용자가 "이월 실행" 버튼을 클릭하면, THE System SHALL Confirmation_Dialog를 표시하고, 확인 시 선택된 아이템에 대해 다음 시즌의 sample_inventory 레코드를 생성하고, inventory_transactions에 transaction_type=CARRYOVER 레코드를 생성한다 (from_season_id, to_season_id 포함).
5. THE Inventory_Module SHALL 이월 처리를 단일 데이터베이스 트랜잭션으로 실행하여, 부분 실패 시 전체 롤백한다.
6. THE Inventory_Module SHALL 이월 처리 결과를 요약 표시한다: 이월 아이템 수, 총 이월 미터 수.

### Requirement 33: 재고 부족 알림 (AC-05)

**User Story:** MK/Coach 개발팀 담당자로서, 칼라별 재고가 최소 임계값 이하로 떨어지면 알림을 수신하여, 재고 부족에 사전 대응하고 싶다.

#### Acceptance Criteria

1. THE Inventory_Module SHALL sample_inventory 레코드별 최소 재고 임계값(min_threshold_meters)을 설정할 수 있는 기능을 제공한다.
2. WHEN sample_inventory의 qty_meters가 min_threshold_meters 이하로 감소하면, THE Inventory_Module SHALL 해당 브랜드 개발팀 담당자에게 인앱 알림("재고 부족: {아이템명} / {칼라명} / 잔여 {qty_meters}m")을 생성한다.
3. THE Inventory_Module SHALL 재고 부족 알림 발생 시 해당 사용자에게 이메일 알림도 동시에 발송한다.
4. THE Inventory_Module SHALL 재고 현황 화면에서 부족 아이템을 상단에 우선 표시하는 정렬 옵션을 제공한다.

### Requirement 34: 개발 관리 사이드바 메뉴 통합

**User Story:** 사용자로서, 사이드바에서 개발 관리 관련 메뉴에 접근하여, 개발차트·공정 관리·샘플 재고 기능을 쉽게 사용하고 싶다.

#### Acceptance Criteria

1. THE System SHALL 사이드바에 "개발 관리" 메뉴 그룹을 추가하고, 다음 하위 메뉴를 포함한다: 개발차트, 칼라 코멘트, 통합 조회, 공정 현황, 생산 대시보드, 납기 예측, 샘플 재고.
2. THE System SHALL "개발 관리" 메뉴 그룹을 mk_dev, coach_dev, mk_order, coach_order, admin 역할에 표시한다.
3. THE System SHALL "칼라 코멘트" 메뉴 옆에 미확인 코멘트 건수(is_confirmed=false) 배지를 표시한다.
4. THE System SHALL "공정 현황" 메뉴 옆에 납기 임박 건수(D-7 이내) 배지를 표시한다.
5. THE System SHALL "샘플 재고" 메뉴 옆에 재고 부족 건수(qty_meters ≤ min_threshold_meters) 배지를 표시한다.
6. THE System SHALL "공정 단계 관리" 메뉴를 admin 역할에만 표시한다.

### Requirement 35: 공통 UI/UX 패턴 — 개발 관리 모듈

**User Story:** 사용자로서, 개발 관리 모듈에서 일관된 UI 패턴을 통해 직관적으로 작업하고 싶다.

#### Acceptance Criteria

1. THE Dev_Module, Process_Module, Inventory_Module SHALL 모든 데이터 변경 성공/실패 시 Toast(Sonner) 알림을 표시한다.
2. THE Dev_Module, Process_Module, Inventory_Module SHALL 모든 삭제 및 중요 상태 변경 전에 Confirmation_Dialog를 표시한다.
3. THE Dev_Module, Process_Module, Inventory_Module SHALL 데이터 로딩 중 Skeleton 컴포넌트로 로딩 상태를 표시한다.
4. THE Dev_Module, Process_Module, Inventory_Module SHALL 데이터가 없을 때 빈 상태 안내 메시지를 표시한다.
5. THE Dev_Module, Process_Module, Inventory_Module SHALL 폼 제출 중 버튼에 로딩 스피너를 표시하고 중복 제출을 방지한다.
6. THE Dev_Module, Process_Module, Inventory_Module SHALL 한국어를 기본 UI 언어로 사용한다.
7. IF 서버 에러가 발생하면, THEN THE Dev_Module, Process_Module, Inventory_Module SHALL 에러 메시지와 재시도 버튼을 표시한다.

### Requirement 36: 개발 관리 데이터 권한 및 보안

**User Story:** 시스템 관리자로서, 개발 관리 데이터에 대한 역할별 접근 권한을 설정하여, 데이터 보안을 유지하고 싶다.

#### Acceptance Criteria

1. THE System SHALL mk_dev 역할에게 brand='MK'인 development_records, color_comments 데이터의 CRUD 권한을 부여한다.
2. THE System SHALL coach_dev 역할에게 brand='COACH'인 development_records, color_comments 데이터의 CRUD 권한을 부여한다.
3. THE System SHALL mk_order, coach_order 역할에게 해당 브랜드의 development_records 데이터의 읽기 전용 권한을 부여한다.
4. THE System SHALL mk_dev, coach_dev, mk_order, coach_order, shipping 역할에게 production_tracking 데이터의 CRUD 권한을 부여한다.
5. THE System SHALL factory_vn 역할에게 자신의 공장(factory_id 기반)에 해당하는 production_tracking 데이터의 CRU(생성, 읽기, 수정) 권한을 부여한다.
6. THE System SHALL mk_dev, coach_dev, shipping 역할에게 sample_inventory, inventory_transactions 데이터의 CRUD 권한을 부여한다.
7. THE System SHALL admin 역할에게 전체 개발 관리 데이터의 CRUD 권한을 부여한다.
8. THE System SHALL 개발 관리 데이터의 생성/수정/삭제 작업에 대한 감사 로그를 audit_logs 테이블에 기록한다.

### Requirement 37: 칼라 코멘트 파싱 — 라운드트립 검증

**User Story:** 개발자로서, 칼라 코멘트 파싱 엔진의 정확성을 검증하기 위해 파싱→직렬화→재파싱 라운드트립 속성을 보장하고 싶다.

#### Acceptance Criteria

1. THE Dev_Module SHALL 파싱된 칼라 코멘트 데이터를 표준 JSON 형식으로 직렬화하는 함수를 제공한다.
2. THE Dev_Module SHALL 직렬화된 JSON을 다시 칼라 코멘트 객체로 역직렬화하는 함수를 제공한다.
3. FOR ALL 유효한 칼라 코멘트 객체에 대해, 직렬화 후 역직렬화한 결과는 원본 객체와 동일한 값을 가진다 (라운드트립 속성).
4. THE Dev_Module SHALL FDS JSONB 데이터에 대해서도 직렬화→역직렬화 라운드트립 속성을 보장한다.
