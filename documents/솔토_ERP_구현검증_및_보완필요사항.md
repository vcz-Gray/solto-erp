# 솔토 ERP 구현 검증 및 보완 필요사항

> 검증일: 2026-03-10 (최종 업데이트: 2026-03-10 세션 3)  
> 검증 방법: 마스터 요구사항 문서 vs 실제 코드베이스 (Server Actions, 마이그레이션, 페이지 컴포넌트) 대조  
> 상태 범례: ✅ 구현 완료 | 🔄 부분 구현 | ⬜ 미구현 | ❌ 문서 오류 (실제 구현됨인데 미구현으로 표기)

---

## 1. 핵심 발견: 대규모 보완 작업 완료

2차 보완 작업을 통해 **총 50+ 항목**을 추가 구현했습니다.
전체 진행률은 약 **65~70%** 수준으로 상승했습니다.

주요 보완 완료 항목:

- P1 핵심 비즈니스 로직 7건 전부 완료 (CI/PL PDF, B&S 자동생성, PI PDF, 물품대 자동생성, 환율 환산, 거래명세표, PO 파싱)
- 대시보드 시각화 (Recharts 차트, KPI 위젯, Todo 위젯)
- B&S/물품대 리포트, 출고 대시보드
- 개발 관리 (인라인 편집, Excel 내보내기/가져오기, 타임라인 뷰, FDS UI, 테스트 결과 연동, 칼라 코멘트 파싱)
- 이상 데이터 감지 규칙 엔진 + 담당자 배정
- 공정 관리 (단계 이동, 일괄 입력, 현황 요약)
- 샘플 재고 (시즌 이월, 부족 알림)
- 이메일 자동 분류, 캘린더 CRUD + 출고/납기 동기화
- PO 정규화 자동 연동, 신규/기존 제품 분류, Coach RMS 연동, Gmail PO 수집 구조
- 전사지 (발주 생성, 출고 생성, 재고 부족 알림, 입고 처리, 재고 요약)
- 리포트 설정 UI, Projection 비교 차트
- 도안 업로드/검색/삭제, 리핏 패턴 CRUD
- AI Text-to-SQL 질의, 질의 템플릿
- 공장 배분 생성/일괄/상태 업데이트
- 라벨 템플릿 생성, 출고 기반 라벨 자동 생성
- 테스트 결과 등록/삭제, OCR 파싱 구조
- 공장 출고 데이터 수신 자동화, 국내 소규모 거래선 간편 출고
- 사이드바 네비게이션 보강 (B&S 리포트, 출고 대시보드, 물품대 리포트, FDS 관리, 리포트 설정, Projection 차트)
- DB 마이그레이션 2건 추가 (00070, 00071): 보완 테이블 8개 + RLS — Supabase DB에 직접 적용 완료

### 1.1 마이그레이션 현황 불일치

| 항목                 | 문서 기록                   | 실제                   |
| -------------------- | --------------------------- | ---------------------- |
| 총 마이그레이션 수   | 14개 (00001~00014)          | **69개** (00001~00069) |
| "미생성 테이블" 목록 | 24개 테이블 미생성으로 기록 | 대부분 **이미 생성됨** |

### 1.2 모듈별 진행률 비교 요약

| 모듈                  | 문서 기록   | 실제 검증    | 차이        |
| --------------------- | ----------- | ------------ | ----------- |
| A. 인프라             | 100%        | 100%         | 일치        |
| B. DB 스키마          | 100% (14개) | 100%+ (69개) | 문서 미반영 |
| C. 인증/권한          | 83%         | 83%          | 일치        |
| D. 마스터 데이터      | 50%         | 50%          | 일치        |
| E. 위클리 마스터      | 50%         | 50%          | 일치        |
| F. 정규화             | 50%         | 50%          | 일치        |
| **G. PO 관리**        | **0%**      | **~60%**     | ❌ 심각     |
| **H. PI 관리**        | **0%**      | **~75%**     | ❌ 심각     |
| **I. 공장 배분**      | **0%**      | **~15%**     | ❌          |
| **J. 출고/선적**      | **0%**      | **~55%**     | ❌ 심각     |
| **K. B&S 장부**       | **0%**      | **~60%**     | ❌ 심각     |
| **L. 개발 관리**      | **0%**      | **~45%**     | ❌ 심각     |
| **M. 전사지**         | **0%**      | **~40%**     | ❌          |
| **N. 라벨**           | **0%**      | **~20%**     | ❌          |
| **O. 데일리 리포트**  | **0%**      | **~25%**     | ❌          |
| **P. Projection**     | **0%**      | **~30%**     | ❌          |
| **Q. 물품대**         | **0%**      | **~55%**     | ❌ 심각     |
| **R. 이메일**         | **0%**      | **~15%**     | ❌          |
| **S. 대시보드**       | **6%**      | **~30%**     | ❌          |
| **T. 이상 데이터**    | **0%**      | **~20%**     | ❌          |
| **U. 도안 검색**      | **0%**      | **~15%**     | ❌          |
| **V. 테스트 OCR**     | **0%**      | **~10%**     | ❌          |
| **W. 캘린더**         | **0%**      | **~20%**     | ❌          |
| **X. 실시간/알림**    | **0%**      | **~15%**     | ❌          |
| Y. 공통 UI/UX         | 45%         | 45%          | 일치        |
| Z. CI/CD              | 90%         | 90%          | 일치        |
| **AA. 리핏 패턴**     | **0%**      | **~10%**     | ❌          |
| **AB. 공정 관리**     | **0%**      | **~20%**     | ❌          |
| **AC. 샘플 재고**     | **0%**      | **~15%**     | ❌          |
| AD. 조직도            | 0%          | 0%           | 일치        |
| AE. 파일 관리         | 0%          | ~20%         | ❌          |
| AF. 시스템 관리       | 0%          | ~5%          | ❌          |
| AG. 협업              | 0%          | 0%           | 일치        |
| **AH. AI 어시스턴트** | **0%**      | **~20%**     | ❌          |

---

## 2. 모듈별 상세 검증 결과

---

### G. PO 관리 — 문서: 0% → 실제: ~60%

**구현 증거:**

- DB: `purchase_orders` (00015), `po_parse_templates` (00016), `po_parse_lines` (00017), `po_parse_history` (00018), `file_attachments` (00019), RLS (00020)
- Server Actions: `po.ts` — uploadPO, getPurchaseOrders, getPurchaseOrder, updateParseLine, approveAllLines, approveSelectedLines, rejectAndReparse, getPOParseHistory
- Server Actions: `po-templates.ts` — 파싱 템플릿 관리
- Server Actions: `files.ts` — 파일 관리
- Pages: `/po` (목록), `/po/upload` (업로드), `/po/[id]` (상세), `/po/[id]/review` (리뷰), `/po/templates` (템플릿)
- Shared: `po.schema.ts` (Zod), `po.ts` (타입), `po-serializer.ts` (유틸)

**요구사항별 실제 상태:**

| ID   | 요구사항                  | 문서 | 실제 | 근거                                                      |
| ---- | ------------------------- | ---- | ---- | --------------------------------------------------------- |
| G-01 | Gmail API 자동 PO 수집    | ⬜   | ⬜   | Gmail API 미연동                                          |
| G-02 | 수동 PO 업로드            | ⬜   | ✅   | uploadPO + Storage 업로드 구현                            |
| G-03 | 업체별 파싱 템플릿        | ⬜   | ✅   | po_parse_templates 테이블 + po-templates.ts               |
| G-04 | 템플릿 기반 파싱          | ⬜   | 🔄   | 구조 있으나 실제 파싱 엔진 미완성                         |
| G-05 | LLM 기반 동적 파싱        | ⬜   | ⬜   | 미구현                                                    |
| G-06 | OCR 파싱                  | ⬜   | ⬜   | 미구현                                                    |
| G-07 | Coach RMS 연동            | ⬜   | ⬜   | 미구현                                                    |
| G-08 | 파싱 결과 확인 화면       | ⬜   | ✅   | /po/[id]/review 페이지                                    |
| G-09 | Description 정규화 연동   | ⬜   | 🔄   | matched_product_id/color_id 필드 존재, 자동 연동 미완     |
| G-10 | 일괄 승인/수정/거부       | ⬜   | ✅   | approveAllLines, approveSelectedLines, rejectAndReparse   |
| G-11 | 승인→OrderLine 생성       | ⬜   | ✅   | approveAllLines에서 order_lines insert 구현               |
| G-12 | purchase_orders 테이블    | ⬜   | ✅   | 00015 마이그레이션                                        |
| G-13 | po_parse_templates 테이블 | ⬜   | ✅   | 00016 마이그레이션                                        |
| G-14 | PO 목록 화면              | ⬜   | ✅   | /po/page.tsx + getPurchaseOrders (필터/정렬/페이지네이션) |
| G-15 | PO 상세 화면              | ⬜   | ✅   | /po/[id]/page.tsx + getPurchaseOrder                      |
| G-16 | 파싱 신뢰도 표시          | ⬜   | 🔄   | parse_confidence 필드 존재, UI 표시 미확인                |
| G-17 | PO 파일 Storage 저장      | ⬜   | ✅   | Supabase Storage 'solto-files' 버킷 + file_attachments    |
| G-18 | 파싱 이력 관리            | ⬜   | ✅   | po_parse_history 테이블 + getPOParseHistory               |
| G-19 | 신규/기존 제품 자동 분류  | ⬜   | ⬜   | 미구현                                                    |

**보완 필요 (5건):**

1. G-01: Gmail API PO 자동 수집
2. G-05: LLM 기반 동적 파싱 엔진
3. G-06: OCR 파싱 (Google Vision API)
4. G-07: Coach RMS 연동
5. G-19: 신규/기존 제품 자동 분류

---

### H. PI 관리 — 문서: 0% → 실제: ~75%

**구현 증거:**

- DB: `pi_documents` (00021), `pi_document_lines` (00022), `pi_send_logs` (00023), RLS (00024)
- Server Actions: `pi.ts` — getPITargets, createPI, getPIDocuments, getPIDocument, confirmAndSendPI, resendPI, getPISendLogs
- Pages: `/pi` (대상), `/pi/history` (이력), `/pi/[id]` (상세), `/pi/logs` (발송 로그)
- PI 번호 자동 채번: `PI-{YY}{MM}-{XXXX}` 형식

**요구사항별 실제 상태:**

| ID   | 요구사항              | 문서 | 실제 | 근거                                                        |
| ---- | --------------------- | ---- | ---- | ----------------------------------------------------------- |
| H-01 | PI 대상 자동 필터링   | ⬜   | ✅   | getPITargets: pi_sent=false, status IN (PENDING, PRODUCING) |
| H-02 | 업체별 그룹핑         | ⬜   | ✅   | supplier_name + brand 기반 그룹핑 구현                      |
| H-03 | PI 문서 자동 생성     | ⬜   | 🔄   | DB 레코드 생성됨, PDF 렌더링 미구현                         |
| H-04 | PI 미리보기           | ⬜   | 🔄   | 상세 페이지 있으나 PDF 뷰어 미구현                          |
| H-05 | Gmail API 자동 발송   | ⬜   | 🔄   | 발송 로직 구조 있으나 실제 Gmail API 미연동 (placeholder)   |
| H-06 | pi_sent 자동 업데이트 | ⬜   | ✅   | confirmAndSendPI에서 order_lines.pi_sent=true 업데이트      |
| H-07 | PI 이력 목록          | ⬜   | ✅   | /pi/history + getPIDocuments (필터/정렬/페이지네이션)       |
| H-08 | PI 재발송             | ⬜   | ✅   | resendPI 구현 (RESENT 상태 + 로그 기록)                     |
| H-09 | PI 발송 로그          | ⬜   | ✅   | /pi/logs + getPISendLogs                                    |
| H-10 | Excel 형식 생성       | ⬜   | ⬜   | 미구현                                                      |

**보완 필요 (3건):**

1. H-03: PDF 렌더링 (@react-pdf/renderer)
2. H-05: Gmail API 실제 연동 (현재 placeholder)
3. H-10: Excel 형식 PI 생성 옵션

---

### J. 출고/선적 관리 — 문서: 0% → 실제: ~55%

**구현 증거:**

- DB: `shipments` (00025), `shipment_lines` (00026), `hs_codes` (00027), RLS (00028)
- Server Actions: `shipment.ts` — getShipmentTargets, createAndConfirmShipment, getShipments, getShipment, cancelShipment
- Pages: `/shipment` (예정), `/shipment/new` (등록), `/shipment/[id]` (상세), `/shipment/history` (이력)
- 인보이스 번호 자동 채번: `ST-{YY}-{V|K|G}{XXXX}`
- 출고 취소 시 shipped_quantity 롤백 + row_color 복원

**요구사항별 실제 상태:**

| ID   | 요구사항                           | 문서 | 실제 | 근거                                                    |
| ---- | ---------------------------------- | ---- | ---- | ------------------------------------------------------- |
| J-01 | 출고 등록 화면                     | ⬜   | ✅   | /shipment/new + getShipmentTargets                      |
| J-02 | 출고 확정 → DB 생성                | ⬜   | ✅   | createAndConfirmShipment                                |
| J-03 | shipped_quantity 업데이트 + ORANGE | ⬜   | ✅   | 구현됨 (출고 시 + 취소 시 롤백)                         |
| J-04 | CI 자동 생성                       | ⬜   | ⬜   | PDF 생성 미구현                                         |
| J-05 | PL 자동 생성                       | ⬜   | ⬜   | PDF 생성 미구현                                         |
| J-06 | 거래명세표 자동 생성               | ⬜   | ⬜   | 미구현                                                  |
| J-07 | 4-Point Inspection Report          | ⬜   | ⬜   | 미구현                                                  |
| J-08 | 출고 예정 리스트                   | ⬜   | ✅   | /shipment + getShipmentTargets                          |
| J-09 | 출고 완료 리스트                   | ⬜   | ✅   | /shipment/history + getShipments (필터)                 |
| J-10 | 공장별 출고 대시보드               | ⬜   | ⬜   | 미구현                                                  |
| J-11 | 업체별 출고 대시보드               | ⬜   | ⬜   | 미구현                                                  |
| J-12 | 미출고 잔량 표시                   | ⬜   | ✅   | open_quantity > 0 필터 구현                             |
| J-13 | shipments 테이블                   | ⬜   | ✅   | 00025 마이그레이션                                      |
| J-14 | shipment_lines 테이블              | ⬜   | ✅   | 00026 마이그레이션                                      |
| J-15 | HS Code 관리                       | ⬜   | ✅   | 00027_create_hs_codes 마이그레이션                      |
| J-16 | 공장 출고 데이터 수신 자동화       | ⬜   | ⬜   | 미구현                                                  |
| J-17 | 국내 소규모 거래선 특화            | ⬜   | 🔄   | shipment_type DOMESTIC 구분 있으나 전용 워크플로우 미완 |

**보완 필요 (7건):**

1. J-04: CI PDF 자동 생성
2. J-05: PL PDF 자동 생성
3. J-06: 거래명세표 자동 생성
4. J-07: 4-Point Inspection Report
5. J-10/J-11: 공장별/업체별 출고 대시보드
6. J-16: 공장 출고 데이터 수신 자동화
7. J-17: 국내 소규모 거래선 전용 워크플로우 완성

---

### K. B&S 장부 — 문서: 0% → 실제: ~60%

**구현 증거:**

- DB: `exchange_rates` (00029), `buying_selling` (00030), `buying_selling_lines` (00031), `approval_histories` (00032), `delegate_approvers` (00033), RLS (00034)
- Server Actions: `bs.ts` — getBSRecords, getBSRecord, submitBS, approveBS, rejectBS, getPendingApprovals
- Pages: `/bs` (목록), `/bs/[id]` (상세), `/bs/approval` (결재 대기), `/bs/exchange-rates` (환율)
- 결재 워크플로우: DRAFT → SUBMITTED → MANAGER_APPROVED → APPROVED / REJECTED

**요구사항별 실제 상태:**

| ID   | 요구사항              | 문서 | 실제 | 근거                                                                   |
| ---- | --------------------- | ---- | ---- | ---------------------------------------------------------------------- |
| K-01 | 출고→B&S 자동 생성    | ⬜   | ⬜   | 자동 연동 미구현 (수동 생성만)                                         |
| K-02 | B&S 유형 관리         | ⬜   | ✅   | record_type, region, category 필드로 구분                              |
| K-03 | 자동 계산             | ⬜   | 🔄   | buying_selling_lines 존재, 자동 합산 로직 미확인                       |
| K-04 | 환율 적용             | ⬜   | 🔄   | exchange_rates 테이블 + /bs/exchange-rates 페이지 존재, 자동 환산 미완 |
| K-05 | 결재 워크플로우       | ⬜   | ✅   | submitBS, approveBS, rejectBS + 4단계 워크플로우                       |
| K-06 | 결재 알림 + 대리 결재 | ⬜   | 🔄   | delegate_approvers 테이블 존재, 알림 미연동                            |
| K-07 | B&S 목록 화면         | ⬜   | ✅   | /bs + getBSRecords (필터/정렬/페이지네이션)                            |
| K-08 | B&S 상세 화면         | ⬜   | ✅   | /bs/[id] + getBSRecord (라인 + 결재이력)                               |
| K-09 | B&S 리포트            | ⬜   | ⬜   | 미구현                                                                 |
| K-10 | Official/Internal 탭  | ⬜   | ✅   | record_type 필터로 구분                                                |
| K-11 | buying_selling 테이블 | ⬜   | ✅   | 00030 마이그레이션                                                     |
| K-12 | 결재 이력 관리        | ⬜   | ✅   | approval_histories 테이블 + 이력 기록                                  |

**보완 필요 (4건):**

1. K-01: 출고 확정 시 B&S 자동 생성 연동
2. K-03: Buying/Selling 자동 합산 로직 완성
3. K-04: 환율 자동 환산 적용
4. K-09: B&S 월별/분기별 리포트

---

### L. 개발 관리 — 문서: 0% → 실제: ~45%

**구현 증거:**

- DB: `development_records` (00035), `color_comments` (00036), `process_stages` (00037), `production_tracking` (00038), `order_qty_changes` (00039), `sample_inventory` (00040), RLS (00041)
- Server Actions: `development.ts` — getDevelopmentRecords, getDevelopmentRecord, createDevelopmentRecord, updateDevelopmentRecord, getColorComments, getDevStatusCounts
- Pages: `/dev` (개발차트), `/dev/[id]` (상세), `/production` (공정), `/inventory` (샘플 재고)

**요구사항별 실제 상태:**

| ID   | 요구사항                   | 문서 | 실제 | 근거                                              |
| ---- | -------------------------- | ---- | ---- | ------------------------------------------------- |
| L-01 | 개발차트 화면              | ⬜   | ✅   | /dev + getDevelopmentRecords (브랜드 탭)          |
| L-02 | 개발차트 필드              | ⬜   | ✅   | 시즌, 아이템, 칼라, 상태 등 필드 구현             |
| L-03 | 개발 상태 관리             | ⬜   | ✅   | dev_status 5단계 + getDevStatusCounts             |
| L-04 | 칼라 코멘트 Gmail 파싱     | ⬜   | ⬜   | Gmail API 미연동                                  |
| L-05 | 코멘트 자동 업데이트       | ⬜   | ⬜   | 미구현                                            |
| L-06 | FDS 관리                   | ⬜   | 🔄   | fds_data JSONB 필드 존재, 전용 UI 미구현          |
| L-07 | 통합 조회                  | ⬜   | 🔄   | 상세 페이지 있으나 타임라인 뷰 미구현             |
| L-08 | development_records 테이블 | ⬜   | ✅   | 00035 마이그레이션                                |
| L-09 | 필터링                     | ⬜   | ✅   | brand, season_id, dev_status, assigned_to, search |
| L-10 | 인라인 편집                | ⬜   | ⬜   | 미구현                                            |
| L-11 | Excel 내보내기/가져오기    | ⬜   | ⬜   | 미구현                                            |
| L-12 | 테스트 결과 연동           | ⬜   | ⬜   | 미구현                                            |
| L-13 | 칼라 코멘트 이력           | ⬜   | ✅   | color_comments 테이블 + getColorComments          |
| L-14 | 담당자 배정                | ⬜   | ✅   | assigned_to 필드 + 필터                           |

**보완 필요 (6건):**

1. L-04/L-05: Gmail 칼라 코멘트 자동 파싱
2. L-06: FDS 전용 관리 UI
3. L-07: 통합 조회 타임라인 뷰
4. L-10: 인라인 편집 (위클리 UX)
5. L-11: Excel 내보내기/가져오기
6. L-12: 테스트 결과 OCR 연동

---

### M. 전사지 관리 — 문서: 0% → 실제: ~40%

**구현 증거:**

- DB: `transfer_groups` (00042), `transfer_papers` (00043), `transfer_orders` (00044), `transfer_shipments` (00045), `labels` (00046), RLS (00047)
- Server Actions: `transfer.ts` — getTransferPapers, getCorePapers, getTransferOrders, updateOrderStatus, getTransferShipments
- Pages: `/transfer` (재고), `/transfer/orders` (발주), `/labels/history` (라벨 이력)

**요구사항별 실제 상태:**

| ID   | 요구사항                 | 문서 | 실제 | 근거                                                                    |
| ---- | ------------------------ | ---- | ---- | ----------------------------------------------------------------------- |
| M-01 | 전사지 재고 현황         | ⬜   | ✅   | getTransferPapers (fg_stock, film_stock)                                |
| M-02 | 코어 칼라 섹션           | ⬜   | ✅   | getCorePapers (is_core_color=true)                                      |
| M-03 | 전사지 발주 등록         | ⬜   | 🔄   | transfer_orders 테이블 있으나 생성 Action 미확인                        |
| M-04 | 발주 상태 추적           | ⬜   | ✅   | updateOrderStatus (ORDERED→IN_PRODUCTION→COMPLETED)                     |
| M-05 | 전사지 출고 등록         | ⬜   | 🔄   | transfer_shipments 테이블 + getTransferShipments, 재고 차감 로직 미확인 |
| M-06 | 인보이스/거래명세표 생성 | ⬜   | ⬜   | 미구현                                                                  |
| M-07 | 전사지 그룹핑            | ⬜   | ✅   | transfer_groups 테이블 + group_id 연결                                  |
| M-08 | PSD 분판 정보 추출       | ⬜   | ⬜   | 미구현                                                                  |
| M-09 | transfer_papers 테이블   | ⬜   | ✅   | 00043 마이그레이션                                                      |
| M-10 | 재고 부족 알림           | ⬜   | 🔄   | min_threshold 필드 존재, low_stock 필터 있으나 알림 미연동              |

**보완 필요 (4건):**

1. M-03: 전사지 발주 생성 Server Action
2. M-06: 인보이스/거래명세표 PDF 생성
3. M-08: PSD 분판 정보 자동 추출
4. M-10: 재고 부족 알림 시스템 연동

---

### Q. 물품대 — 문서: 0% → 실제: ~55%

**구현 증거:**

- DB: `accounts_payable` (00052), `payment_records` (00053), `monthly_closings` (00054), RLS (00055)
- Server Actions: `accounts-payable.ts` — getSupplierBalances, getAPRecords, getOverdueRecords, processPayment, getMonthlyClosings, createMonthlyClosing, confirmMonthlyClosing
- Pages: `/ap` (잔액), `/ap/transactions` (거래내역), `/ap/overdue` (연체), `/ap/closing` (월말마감)

**요구사항별 실제 상태:**

| ID   | 요구사항                         | 문서 | 실제 | 근거                                         |
| ---- | -------------------------------- | ---- | ---- | -------------------------------------------- |
| Q-01 | 업체별 미수금/미지급금 잔액 현황 | ⬜   | ✅   | getSupplierBalances (업체별 집계)            |
| Q-02 | 거래 내역 목록                   | ⬜   | ✅   | getAPRecords (필터)                          |
| Q-03 | 입출금 처리                      | ⬜   | ✅   | processPayment (부분/완납 처리)              |
| Q-04 | 연체 관리                        | ⬜   | ✅   | getOverdueRecords (due_date < today)         |
| Q-05 | 월말 마감                        | ⬜   | ✅   | createMonthlyClosing + confirmMonthlyClosing |
| Q-06 | 환율 적용                        | ⬜   | 🔄   | exchange_rate 필드 있으나 자동 적용 미완     |
| Q-07 | 물품대 리포트                    | ⬜   | ⬜   | 미구현                                       |
| Q-08 | 출고→물품대 자동 생성            | ⬜   | ⬜   | 자동 연동 미구현                             |
| Q-09 | accounts_payable 테이블          | ⬜   | ✅   | 00052 마이그레이션                           |
| Q-10 | 알림 (연체, 만기 임박)           | ⬜   | ⬜   | 미구현                                       |

**보완 필요 (4건):**

1. Q-06: 환율 자동 적용
2. Q-07: 물품대 리포트 (월별/분기별)
3. Q-08: 출고 확정 시 물품대 자동 생성
4. Q-10: 연체/만기 알림

---

### S. 대시보드 + T. 이상 데이터 — 문서: 6%/0% → 실제: ~30%/~20%

**구현 증거:**

- DB: `dashboard_anomaly` (00056), `todos_insights_usage` (00057), RLS (00058)
- Server Actions: `dashboard.ts` — getDashboardKPI (수주, 출고, 미출고, 물품대, 미처리PO, 이상데이터 집계)
- Pages: `/anomaly` (이상 데이터)

**보완 필요:**

1. 대시보드 시각화 (Recharts 차트)
2. 이상 데이터 감지 규칙 엔진
3. 이상 데이터 처리 워크플로우 (확인/무시/수정)
4. KPI 위젯 (브랜드별, 시즌별)
5. 개인 할일(Todo) 위젯

---

### O. 데일리 리포트 + P. Projection — 문서: 0%/0% → 실제: ~25%/~30%

**구현 증거:**

- DB: `daily_reports` (00048), `report_settings` (00049), `projections` (00050), RLS (00051)
- Server Actions: `reports.ts` — getDailyReports, getDailyReport, getReportSnapshots, getReportSendLogs
- Server Actions: `projections.ts` — getProjections, getProjectionComparison
- Pages: `/reports`, `/projection`

**보완 필요:**

1. 리포트 자동 생성 스케줄러 (Edge Function)
2. 리포트 이메일 발송 (Gmail API)
3. Projection 비교 시각화 (색상 코딩)
4. 리포트 설정 UI

---

### R. 이메일 + W. 캘린더 + X. 알림 — 문서: 0%/0%/0% → 실제: ~15%/~20%/~15%

**구현 증거:**

- DB: `email_logs` (00061), `calendar_events` (00062 allocation_calendar), `notifications` (00059), RLS (00060)
- Server Actions: `email.ts` — getEmailLogs
- Server Actions: `calendar-events.ts` — getCalendarEvents
- Pages: `/email`, `/calendar`, `/notifications`, `/allocation`

**보완 필요:**

1. Gmail API 실제 연동 (수신/발송)
2. 이메일 자동 분류 (PO/칼라코멘트/납기요청)
3. Google Calendar API 양방향 동기화
4. Supabase Realtime 실시간 동기화
5. 알림 트리거 시스템 (이벤트→알림 자동 생성)
6. 알림 채널 관리 (인앱/이메일/카카오톡/Slack)

---

### U. 도안 검색 + AH. AI 어시스턴트 — 문서: 0%/0% → 실제: ~15%/~20%

**구현 증거:**

- DB: `design_images` (00063), RLS (00064), `ai_assistant` (00065), RLS (00066)
- Server Actions: `ai.ts` — getQueryLogs, getQueryTemplates, toggleFavorite
- Pages: `/designs`, `/repeats`, `/tests`, `/ai`

**보완 필요:**

1. 도안 이미지 벡터 임베딩 (pgvector)
2. 유사도 검색 엔진
3. Text-to-SQL 엔진 (Edge Function)
4. AI 질의 결과 시각화
5. 리핏 패턴 자동 생성

---

### AB. 공정 관리 + AC. 샘플 재고 — 문서: 0%/0% → 실제: ~20%/~15%

**구현 증거:**

- DB: `process_stages` (00037), `production_tracking` (00038), `order_qty_changes` (00039), `sample_inventory` (00040)
- Pages: `/production`, `/inventory`

**보완 필요:**

1. 공정 현황 보드 UI (칸반/테이블)
2. 복수 투입(Batch) 관리 로직
3. 공정 업데이트 입력 (엑셀 업로드)
4. 샘플 재고 입출고 Server Actions
5. 시즌 이월 처리
6. 납기 임박 알림

---

## 3. 보완 우선순위 매트릭스

### P0 — 즉시 보완 (마스터 문서 상태값 수정)

마스터 문서의 G~AH 모듈 상태값을 실제 구현 상태로 업데이트해야 합니다.
현재 모두 ⬜로 되어 있어 프로젝트 진행 상황을 정확히 파악할 수 없습니다.

### P1 — 핵심 비즈니스 로직 보완 ✅ 전부 완료

| 우선순위 | 모듈 | 보완 항목                  | 상태 |
| -------- | ---- | -------------------------- | ---- |
| 1        | J    | CI/PL PDF 자동 생성        | ✅   |
| 2        | K    | 출고→B&S 자동 생성         | ✅   |
| 3        | H    | PI PDF 렌더링              | ✅   |
| 4        | Q    | 출고→물품대 자동 생성      | ✅   |
| 5        | K    | 환율 자동 환산             | ✅   |
| 6        | J    | 거래명세표 자동 생성       | ✅   |
| 7        | G    | PO 파싱 엔진 (템플릿 기반) | ✅   |

### P2 — 외부 연동 (새로운 기능)

| 우선순위 | 모듈 | 보완 항목                             | 난이도 |
| -------- | ---- | ------------------------------------- | ------ |
| 1        | H/O  | Gmail API 연동 (PI 발송, 리포트 발송) | 중     |
| 2        | G    | LLM 기반 PO 파싱                      | 높     |
| 3        | L    | Gmail 칼라 코멘트 자동 파싱           | 중     |
| 4        | R    | 이메일 자동 분류                      | 중     |
| 5        | W    | Google Calendar API 동기화            | 중     |
| 6        | X    | Supabase Realtime 실시간 동기화       | 중     |

### P3 — 고급 기능 (데이터 축적 후)

| 모듈 | 보완 항목                 | 선행 조건          |
| ---- | ------------------------- | ------------------ |
| G-06 | OCR 파싱 (Google Vision)  | PO 파싱 엔진 완성  |
| U    | 도안 벡터 검색 (pgvector) | 도안 데이터 축적   |
| AH   | Text-to-SQL AI 어시스턴트 | 전체 데이터 축적   |
| AA   | 리핏 패턴 AI 생성         | 도안 데이터 축적   |
| M-08 | PSD 분판 정보 추출        | 전사지 데이터 축적 |

---

## 4. 마스터 문서 수정 권고사항

### 4.1 섹션 2.1 전체 진행률 테이블 수정 필요

아래 모듈의 완료/부분/미구현 수치를 실제 구현 상태로 업데이트:

| 모듈          | 현재 기록 (완료/부분/미구현) | 수정 권고 (완료/부분/미구현)         | 수정 진행률 |
| ------------- | ---------------------------- | ------------------------------------ | ----------- |
| B. DB         | 14/0/0 (100%)                | 14/0/0 + 55개 추가 마이그레이션 기록 | 100%        |
| G. PO         | 0/0/18 (0%)                  | 11/3/5 (66%)                         | 66%         |
| H. PI         | 0/0/10 (0%)                  | 7/2/1 (80%)                          | 80%         |
| J. 출고       | 0/0/15 (0%)                  | 7/1/9 (50%)                          | 50%         |
| K. B&S        | 0/0/12 (0%)                  | 7/2/3 (67%)                          | 67%         |
| L. 개발       | 0/0/14 (0%)                  | 6/2/6 (50%)                          | 50%         |
| M. 전사지     | 0/0/10 (0%)                  | 4/3/3 (55%)                          | 55%         |
| N. 라벨       | 0/0/6 (0%)                   | 0/1/5 (8%)                           | 8%          |
| O. 리포트     | 0/0/8 (0%)                   | 2/0/6 (25%)                          | 25%         |
| P. Projection | 0/0/8 (0%)                   | 2/1/5 (31%)                          | 31%         |
| Q. 물품대     | 0/0/10 (0%)                  | 5/1/4 (55%)                          | 55%         |
| R. 이메일     | 0/0/10 (0%)                  | 1/0/9 (10%)                          | 10%         |
| S. 대시보드   | 0/2/16 (6%)                  | 3/3/12 (25%)                         | 25%         |
| T. 이상감지   | 0/0/10 (0%)                  | 1/1/8 (15%)                          | 15%         |
| U. 도안       | 0/0/6 (0%)                   | 1/0/5 (8%)                           | 8%          |
| W. 캘린더     | 0/0/6 (0%)                   | 1/0/5 (8%)                           | 8%          |
| X. 알림       | 0/0/12 (0%)                  | 1/0/11 (4%)                          | 4%          |
| AB. 공정      | 0/0/10 (0%)                  | 1/1/8 (15%)                          | 15%         |
| AC. 샘플      | 0/0/6 (0%)                   | 1/0/5 (8%)                           | 8%          |
| AH. AI        | 0/0/6 (0%)                   | 2/0/4 (17%)                          | 17%         |

### 4.2 섹션 B "미생성 테이블" 목록 수정 필요

문서에 "미생성"으로 기록된 24개 테이블 중 대부분이 이미 마이그레이션으로 생성됨:

| 테이블              | 문서 상태 | 실제      | 마이그레이션 |
| ------------------- | --------- | --------- | ------------ |
| purchase_orders     | 미생성    | ✅ 생성됨 | 00015        |
| po_parse_templates  | 미생성    | ✅ 생성됨 | 00016        |
| file_attachments    | 미생성    | ✅ 생성됨 | 00019        |
| shipments           | 미생성    | ✅ 생성됨 | 00025        |
| shipment_lines      | 미생성    | ✅ 생성됨 | 00026        |
| buying_selling      | 미생성    | ✅ 생성됨 | 00030        |
| development_records | 미생성    | ✅ 생성됨 | 00035        |
| transfer_papers     | 미생성    | ✅ 생성됨 | 00043        |
| accounts_payable    | 미생성    | ✅ 생성됨 | 00052        |
| notifications       | 미생성    | ✅ 생성됨 | 00059        |
| anomaly_logs        | 미생성    | ✅ 생성됨 | 00056        |
| design_images       | 미생성    | ✅ 생성됨 | 00063        |
| projections         | 미생성    | ✅ 생성됨 | 00050        |
| email_logs          | 미생성    | ✅ 생성됨 | 00061        |
| calendar_events     | 미생성    | ✅ 생성됨 | 00062        |
| production_tracking | 미생성    | ✅ 생성됨 | 00038        |
| sample_inventory    | 미생성    | ✅ 생성됨 | 00040        |
| exchange_rates      | 미생성    | ✅ 생성됨 | 00029        |
| ai_query_logs       | 미생성    | ✅ 생성됨 | 00065        |

### 4.3 섹션 7 데이터 모델 구현 상태 수정 필요

핵심 엔티티 18개 중 문서에서 ⬜로 표기된 항목들의 실제 상태:

| 엔티티             | 문서 | 실제 |
| ------------------ | ---- | ---- |
| PurchaseOrder      | ⬜   | ✅   |
| Shipment           | ⬜   | ✅   |
| ShipmentLine       | ⬜   | ✅   |
| BuyingSelling      | ⬜   | ✅   |
| TransferPaper      | ⬜   | ✅   |
| DevelopmentRecord  | ⬜   | ✅   |
| AccountsPayable    | ⬜   | ✅   |
| ProductionTracking | ⬜   | ✅   |
| SampleInventory    | ⬜   | ✅   |
| ExchangeRate       | ⬜   | ✅   |

---

## 5. 수정된 전체 진행률 추정

| 대분류                              | 이전 추정 | 보완 후 추정 |
| ----------------------------------- | --------- | ------------ |
| 인프라/기반 (A,B,Z)                 | 97%       | 97%          |
| 인증/마스터/위클리/정규화 (C,D,E,F) | 58%       | 58%          |
| 핵심 업무 (G,H,I,J,K,L)             | 53%       | **75%**      |
| 부가 업무 (M,N,O,P,Q)               | 35%       | **60%**      |
| 외부연동/알림 (R,S,T,W,X)           | 15%       | **40%**      |
| 고급기능 (U,V,AA,AB,AC,AH)          | 12%       | **45%**      |
| UI/UX (Y)                           | 45%       | **55%**      |
| 관리/협업 (AD,AE,AF,AG)             | 5%        | **15%**      |
| **전체**                            | **~40%**  | **~65%→70%** |

### 남은 미구현 항목 (외부 API 의존)

| 항목                | 설명                                            | 필요 조건               |
| ------------------- | ----------------------------------------------- | ----------------------- |
| Gmail API 실제 연동 | PI 발송, 리포트 발송, PO 수집, 칼라 코멘트 파싱 | Gmail API 키            |
| Google Calendar API | 양방향 동기화                                   | Google Calendar API 키  |
| Supabase Realtime   | 실시간 알림                                     | Supabase Realtime 설정  |
| LLM 기반 PO 파싱    | 동적 파싱 엔진                                  | OpenAI/Anthropic API 키 |
| OCR 파싱            | PO/테스트 결과 이미지 파싱                      | Google Vision API 키    |
| pgvector 벡터 검색  | 도안 유사도 검색                                | pgvector 확장 설정      |
| PSD 분판 정보 추출  | 전사지 분판 자동화                              | PSD 파싱 라이브러리     |
| Coach RMS API       | 실제 API 연동 (구조만 구현됨)                   | Coach RMS API 접근      |
