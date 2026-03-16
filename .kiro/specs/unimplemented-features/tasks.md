# Implementation Plan: 미구현 기능 전체 구현

## Overview

솔토 ERP 미구현/부분구현 41건을 구현한다. 공통 인프라 → 팀별 기능 순서로 진행.
각 태스크는 요구사항 번호와 수용 기준(AC)을 참조한다.
파일 경로, 함수명, 비즈니스 로직을 명시하여 구현 시 모호함을 제거한다.

## Tasks

- [x]   1. 공통 인프라 — DB 마이그레이션 ✅ 완료
    - [x] 1.1 신규 10개 테이블 생성 (transaction_statements, transaction_statement_lines, booking_details, booking_detail_lines, bs_color_rules, ecv_uploads, comment_classifications, label_typo_checks, weekly_mail_logs, gmail_label_rules)
    - [x] 1.2 기존 4개 테이블 확장 (order_lines.confirm_expiry_date, sample_inventory.usage_type/usage_meters, transfer_papers.plan_type, notifications.deadline_alert_days)
    - [x] 1.3 RLS 정책 + 인덱스 추가
    - [x] 1.4 TypeScript 타입 생성 → `packages/supabase/src/types.ts` 업데이트 완료
    - _Requirements: 전체_

- [x]   2. 공통 인프라 — 공유 타입 정의 ✅ 완료
    - [x] 2.1 `packages/shared/src/types/anomaly.ts` 확장 — `StockExcessItem` (order_line_id, product_name, color_name, order_quantity, current_stock, excess_quantity, excess_ratio, status), `StockExcessFilters`
    - [x] 2.2 `packages/shared/src/types/shipment.ts` 확장 — `InvoicePreview`, `InvoiceConfirmInput`, `MaterialSelection`, `VNInvoicePreview`, `TransactionStatementPreview`, `ShipmentListItem`, `BookingDetailPreview`, `PackingContractPreview` + 각 Confirm 입력 타입
    - [x] 2.3 `packages/shared/src/types/bs.ts` 확장 — `BSBySupplierSummary`, `BSColorRule`, `VNBSPreview`, `BSSortingPreview` + Confirm 타입
    - [x] 2.4 `packages/shared/src/types/development.ts` 확장 — `ClassificationResult` (classification, confidence, reason), `ClassificationQueueItem`, `KoreanSummaryResult` (summary, actionItems[])
    - [x] 2.5 `packages/shared/src/types/email.ts` 확장 — `GmailLabelRule`, `WeeklyMailPreview` (subject, body_html, summary_data, recipients), `WeeklyMailLog`
    - [x] 2.6 `packages/shared/src/types/transfer.ts` 확장 — `TransferQuantityItem` (roll_number, item_name, color_name, needed_qty, current_stock, shortage), `VNStockTransaction`, `WeeklyTransferPreview`, `PSDExportData`
    - [x] 2.7 `packages/shared/src/types/po.ts` 확장 — `ReorderItem` (product_name, order_quantity, current_stock, shortage, moq, recommended_order_qty, status), `OrderSummaryData`, `ECVParseResult`, `ECVUpload`
    - [x] 2.8 `packages/shared/src/types/labels.ts` 신규 — `SubmissionFormData`, `TypoCheckResult` (typos[], status), `LabelFieldMap`, `MasterDataMap`
    - [x] 2.9 `packages/shared/src/types/design.ts` 확장 — `CompareResult` (diffPercentage, changedRegions, overlayDataUrl, diffDataUrl)
    - [x] 2.10 `packages/shared/src/types/files.ts` 신규 — `FileRecommendation` (file_id, file_name, relevance_score, entity_type, uploaded_at)
    - [x] 2.11 `packages/shared/src/types/index.ts` — 신규 모듈 export 추가 (`labels`, `files`)
    - _Requirements: 전체 (타입 안전성 확보)_

- [x]   3. 공통 인프라 — 엑셀 내보내기 유틸 ✅ 완료
    - [x] 3.1 `packages/shared/src/utils/excel-templates.ts` 생성 — `ExcelTemplate` 인터페이스 정의 (columns: {key, header, width, format?}[], headerRow, dataStartRow, styles?)
    - [x] 3.2 14개 템플릿 상수 정의: TRANSACTION_STATEMENT, REORDER_LIST, ORDER_SUMMARY, SUBMISSION_FORM, BOOKING_DETAIL, TRANSFER_QUANTITY, PSD_RESULT, ECV_DATA, SHIPMENT_LIST, BS_BY_SUPPLIER, SAMPLE_USAGE, PACKING_LIST, VN_INVOICE, WEEKLY_INVOICE
    - [x] 3.3 `exportToExcelWithTemplate(data: Record<string, unknown>[], templateId: string, filename: string): Blob` 함수 구현 — SheetJS(xlsx) 사용, 헤더 볼드, 금액 우측정렬, 합계행 자동 추가
    - [x] 3.4 `packages/shared/src/utils/index.ts`에 export 추가
    - _Requirements: 2, 9, 14, 17, 18, 20, 21, 23, 25, 28~35_
    - _Design: §2.1_

- [x]   4. 공통 인프라 — AI 연동 클라이언트 ✅ 완료
    - [x] 4.1 `apps/web/src/lib/ai-client.ts` 생성 — OpenAI GPT-4o 클라이언트 (환경변수: OPENAI_API_KEY)
    - [x] 4.2 `classifyComment(text: string): Promise<ClassificationResult>` — 시스템 프롬프트로 APPROVED/REJECTED/PENDING/UNCLASSIFIABLE 분류, confidence 0~1 반환. 빈 텍스트 → UNCLASSIFIABLE
    - [x] 4.3 `summarizeToKorean(englishText: string): Promise<KoreanSummaryResult>` — 영문→한국어 요약(3문장 이내) + actionItems("~해야 함" 형태) 추출
    - [x] 4.4 `detectTypos(labelFields: LabelFieldMap, masterData: MasterDataMap): Promise<TypoCheckResult>` — Levenshtein distance 기반 로컬 비교 우선, 애매한 경우만 AI 호출. distance ≤ 2 → WARNING, 마스터 미등록 → ERROR
    - [x] 4.5 공통 에러 핸들링: 최대 2회 재시도 (exponential backoff 1s, 3s), timeout 30초, 실패 시 fallback 메시지
    - _Requirements: 3, 4, 6_
    - _Design: §2.2_

- [x]   5. 공통 인프라 — Gmail API 확장 ✅ 완료
- [x]   5. 공통 인프라 — Gmail API 확장 ✅ 완료
    - [x] 5.1 `packages/shared/src/utils/gmail-client.ts` 확장 — `applyLabel(accessToken, messageId, addLabelIds, removeLabelIds?): Promise<void>` 추가 (messages.modify 엔드포인트)
    - [x] 5.2 `listLabels(accessToken): Promise<GmailLabel[]>` 추가 (labels.list 엔드포인트, id/name/type 반환)
    - _Requirements: 13, 22_
    - _Design: §2.3_

- [x]   6. 공통 인프라 — 스케줄러 Edge Functions ✅ 완료
    - [x] 6.1 `supabase/functions/deadline-alerter/index.ts` — pg_cron 매일 09:00 KST. order_lines에서 supplier_requested_etd IS NOT NULL AND status IN ('PENDING','PRODUCING') 조회 → D-7/D-3/D-1 체크 → notifications INSERT (type: 'DEADLINE_ALERT'). 중복 방지: 동일 order_line_id + deadline_alert_days 조합 체크
    - [x] 6.2 `supabase/functions/confirm-expiry-checker/index.ts` — pg_cron 매일 09:00 KST. order_lines에서 confirm_expiry_date IS NOT NULL 조회 → 만료(< NOW()) 건 표시용 플래그 + D-7/D-3 예정 건 → notifications INSERT (type: 'CONFIRM_EXPIRY_ALERT')
    - _Requirements: 12, 19_
    - _Design: §2.4_

- [x]   7. 공통 인프라 — 이미지 비교 유틸 ✅ 완료
    - [x] 7.1 `apps/web/src/lib/image-compare.ts` 생성 — `compareImages(imageA: string, imageB: string): Promise<CompareResult>` 구현. Canvas API로 두 이미지 로드 → 크기 정규화 → 픽셀별 RGB 차이 (threshold: 30) → 변경 영역 감지 (연결 컴포넌트) → 오버레이 이미지 생성 (빨간 반투명). 출력: diffPercentage, changedRegions, overlayDataUrl, diffDataUrl
    - _Requirements: 7_
    - _Design: §2.5_

- [x]   8. MK 개발팀 — 재고 초과 전용 분석 ✅ 완료
    - [x] 8.1 Server Action: `apps/web/src/actions/anomaly.ts` 확장 — `analyzeStockExcess(poId: string): Promise<ActionResult<StockExcessItem[]>>` (해당 PO order_lines → sample_inventory JOIN → 초과 판정. 재고 미등록 → status: 'NO_INVENTORY')
    - [x] 8.2 Server Action: `getStockExcessReport(filters: StockExcessFilters): Promise<ActionResult<StockExcessItem[]>>` (전체 order_lines 대상, 시즌/브랜드/공장/초과비율 필터, 초과비율 내림차순)
    - [x] 8.3 Page: `apps/web/src/app/anomaly/stock-excess/page.tsx` — 테이블 중심 레이아웃. 상단 필터 바 (시즌/브랜드/공장 Select, 초과비율 범위). 요약: 총 N건/초과/부족/재고미등록. VirtualDataTable: PO#, 아이템명, 칼라, 오더수량, 현재재고, 초과수량, 초과비율(%), 상태. 초과→빨간배경, 부족→노란배경, 미등록→회색텍스트
    - _Requirements: 1 (AC 1~5)_
    - _Design: §3.1_

- [x]   9. MK 개발팀 — 발주 필요 리스트 ✅ 완료
    - [x] 9.1 Server Action: `apps/web/src/actions/po.ts` 확장 — `generateReorderList(filters: {season_id?, brand?, factory_id?}): Promise<ActionResult<ReorderItem[]>>` (승인 PO order_lines → sample_inventory JOIN → 부족수량 계산 → MAX(부족, MOQ) 추천발주량. 재고 미확인 → status: 'UNVERIFIED')
    - [x] 9.2 Page: `apps/web/src/app/po/reorder-list/page.tsx` — 테이블 중심. 필터(시즌/브랜드/공장) + "엑셀 내보내기" 버튼. VirtualDataTable: 아이템명, 칼라, 오더수량, 현재재고, 부족수량, MOQ, 리드타임, 추천발주량, 상태. NEEDED→노란배경, UNVERIFIED→회색이탤릭. 엑셀: exportToExcelWithTemplate(data, 'REORDER_LIST', '발주필요리스트.xlsx')
    - _Requirements: 2 (AC 1~5)_
    - _Design: §3.2_

- [x]   10. MK 개발팀 — 코멘트 자동 분류 + 한국어 요약 + 개발차트 업데이트 ✅ 완료
    - [x] 10.1 Server Action: `apps/web/src/actions/development.ts` 확장 — `classifyComments(commentIds: string[]): Promise<ActionResult<ClassificationResult[]>>` (color_comments 조회 → AI classifyComment() → comment_classifications INSERT. confidence ≥ 0.85 → auto_confirmed=true)
    - [x] 10.2 Server Action: `generateKoreanSummary(commentId: string): Promise<ActionResult<{summary: string, actionItems: string[]}>>` (color_comments.raw_content → AI summarizeToKorean() → comment_classifications UPDATE)
    - [x] 10.3 Server Action: `autoUpdateDevChart(classificationId: string): Promise<ActionResult<{updated: boolean, changes: object}>>` (comment_classifications → color_comments → development_records 조회 → APPROVED→CONFIRMED, REJECTED→REVISION_REQUIRED. audit_logs INSERT. 매칭 실패 → 알림)
    - [x] 10.4 Server Action: `getClassificationQueue(filters: {status?, auto_confirmed?}): Promise<ActionResult<ClassificationQueueItem[]>>` (comment_classifications LEFT JOIN color_comments LEFT JOIN development_records. 미확인 건 우선)
    - [x] 10.5 Page: `apps/web/src/app/dev/comments/classify/page.tsx` — 테이블 중심. 탭(전체/미확인/자동확정/수동확인필요). 요약 카드: 총 분류/자동확정/수동대기/정확도. VirtualDataTable: 코멘트원문(truncate), 분류결과(Badge), 신뢰도(%), 한국어요약, 개발차트상태, 액션. APPROVED→초록Badge, REJECTED→빨간Badge, PENDING→노란Badge. 액션: "확인"/"요약 생성"/"차트 업데이트" 버튼
    - _Requirements: 3 (AC 1~6), 4 (AC 1~5), 5 (AC 1~5)_
    - _Design: §3.3_

- [x]   11. MK 개발팀 — 라벨 오타 검출 ✅ 완료
    - [x] 11.1 Server Action: `apps/web/src/actions/labels.ts` 확장 — `checkLabelTypos(labelId: string): Promise<ActionResult<TypoCheckResult>>` (labels 조회 → item_name/color_name/po_number 등 추출 → 마스터 데이터 대조 → label_typo_checks INSERT)
    - [x] 11.2 Server Action: `getLabelTypoHistory(labelId: string): Promise<ActionResult<TypoCheck[]>>` (label_typo_checks WHERE label_id 조회)
    - [x] 11.3 UI 통합: 라벨 생성 워크플로우에 "오타 검출" 단계 추가. 라벨 미리보기에서 오타 위치 하이라이트 (빨간 밑줄 + 툴팁). 라벨 목록에 상태 Badge: ✅ 오타없음, ⚠️ 경고(N건), ❌ 오류(N건)
    - _Requirements: 6 (AC 1~5)_
    - _Design: §3.4_

- [x]   12. MK 개발팀 — 도안 변경점 하이라이트 ✅ 완료
    - [x] 12.1 Server Action: `apps/web/src/actions/designs.ts` 확장 — `compareDesigns(imageAId: string, imageBId: string): Promise<ActionResult<{imageAUrl: string, imageBUrl: string}>>` (design_images에서 storage URL 조회)
    - [x] 12.2 Page: `apps/web/src/app/designs/search/compare/page.tsx` 확장 — 이미지 선택 UI (드래그앤드롭/검색). 비교 뷰 토글: Side-by-side / Overlay. Side-by-side: 좌 원본, 우 신규, 변경 영역 빨간 테두리. Overlay: 원본 위 빨간 반투명 오버레이. 요약: 변경비율 N%, 변경영역 N개소. compareImages() 클라이언트 호출
    - _Requirements: 7 (AC 1~5)_
    - _Design: §3.5_

- [x]   13. MK 개발팀 — AI 파일 추천 ✅ 완료
    - [x] 13.1 Server Action: `apps/web/src/actions/files.ts` 확장 — `getFileRecommendations(entityType: string, entityId: string): Promise<ActionResult<FileRecommendation[]>>` (엔티티의 product_id/color_id/season_id 추출 → file_attachments에서 동일 키 파일 조회 → 관련도 점수: product 0.9, color 0.8, season 0.6, 태그 0.5 → 0.7 이상만 반환, 점수 내림차순)
    - [x] 13.2 UI 통합: 아이템/오더/개발 상세 페이지 우측 "관련 파일" Sheet 패널. 파일명, 관련도(%), 파일유형 아이콘, 업로드일. 파일 없으면 "관련 파일 없음"
    - _Requirements: 8 (AC 1~6)_
    - _Design: §3.6_

- [x]   14. MK 오더팀 — 위클리 기반 업체별 인보이스 ✅ 완료
    - [x] 14.1 Server Action: `apps/web/src/actions/shipment.ts` 확장 — `generateWeeklyInvoices(filters: {brand?, season_id?, supplier_name?, date_from?, date_to?}): Promise<ActionResult<InvoicePreview[]>>` (order_lines WHERE status='PRODUCING' AND shipped_quantity > 0 AND invoice_number IS NULL → supplier_name GROUP BY → 인보이스 번호 채번 ST-{YY}-{지역코드}{순번}. 지역코드: K/V/C. 미리보기 반환, DB 저장 안 함)
    - [x] 14.2 Server Action: `confirmWeeklyInvoices(invoiceData: InvoiceConfirmInput[]): Promise<ActionResult<{created: number}>>` (미리보기 확정 → shipments + shipment_lines INSERT → order_lines.invoice_number UPDATE)
    - [x] 14.3 Page: `apps/web/src/app/shipment/weekly-invoice/page.tsx` — 상단 필터(브랜드/시즌/업체/기간) + "인보이스 생성" 버튼. 미리보기: 업체별 카드 → 각 카드 내 라인 테이블. 라인별 수량/단가 인라인 편집. "확정" → ConfirmDialog → DB 저장. PDF/엑셀 다운로드(확정 후). 정보 누락 라인: 노란배경 + "정보 누락" Badge
    - _Requirements: 9 (AC 1~6)_
    - _Design: §4.1_

- [x]   15. MK 오더팀 — 자재 자동 선별 ✅ 완료
    - [x] 15.1 Server Action: `apps/web/src/actions/shipment.ts` 확장 — `autoSelectMaterials(supplierId: string): Promise<ActionResult<MaterialSelection[]>>` (suppliers.name 조회 → order_lines WHERE supplier_name AND open_quantity > 0 AND status IN ('PENDING','PRODUCING') → products/colors JOIN → order_priority ASC, supplier_requested_etd ASC 정렬)
    - [x] 15.2 UI 통합: 기존 `/shipment/new` 페이지 확장. 업체 Select 변경 시 autoSelectMaterials() 호출. 체크박스 테이블(기본 전체 선택). 사용자 체크 해제/수량 수정 가능. "선별 가능 자재 없음" 빈 상태 메시지
    - _Requirements: 10 (AC 1~5)_
    - _Design: §4.2_

- [x]   16. MK 오더팀 — PI 개발 상태 연동 ✅ 완료
    - [x] 16.1 Server Action: `apps/web/src/actions/pi.ts` 확장 — `getPITargetsWithDevStatus(): Promise<ActionResult<PITargetWithDev[]>>` (기존 PI 대상 조회 + development_records LEFT JOIN (product_id + brand) → dev_status 포함)
    - [x] 16.2 UI 통합: 기존 `/pi` 페이지 확장. 테이블에 "개발상태" 컬럼 추가. PENDING→노란배경+Badge, REJECTED→빨간배경+Badge. "컨펌 완료만" 필터 체크박스. PENDING/REJECTED 포함 PI 시도 → ConfirmDialog "미컨펌 오더가 포함되어 있습니다. 계속하시겠습니까?". 개발 정보 없음 → 회색 "개발 정보 없음"
    - _Requirements: 11 (AC 1~5)_
    - _Design: §4.3_

- [x]   17. MK 오더팀 — 컨펌 만료 오더 자동 구분 ✅ 완료
    - [x] 17.1 Server Action: `apps/web/src/actions/order-lines.ts` 확장 — `getExpiredConfirmOrders(filters: {brand?, season_id?, include_upcoming?}): Promise<ActionResult<ExpiredConfirmOrder[]>>` (order_lines WHERE confirm_expiry_date IS NOT NULL → 만료(< NOW()) + 예정(D-7 이내) 구분)
    - [x] 17.2 Server Action: `updateConfirmExpiryDate(orderLineId: string, date: string): Promise<ActionResult<void>>` (order_lines.confirm_expiry_date UPDATE)
    - [x] 17.3 UI 통합: 위클리/오더 목록에서 컨펌 만료 오더 회색 배경. "컨펌 만료" 전용 필터. 만료 오더 출고/PI 시도 → 경고 다이얼로그 "컨펌이 만료된 오더입니다. 재컨펌을 요청하세요." 스케줄러(confirm-expiry-checker) 연동: D-7/D-3 알림
    - _Requirements: 12 (AC 1~5)_
    - _Design: §4.4_

- [x]   18. MK 오더팀 — Gmail 폴더 이동 ✅ 완료
    - [x] 18.1 Server Action: `apps/web/src/actions/email.ts` 확장 — `getGmailLabelRules(): Promise<ActionResult<GmailLabelRule[]>>`, `createGmailLabelRule(data): Promise<ActionResult<GmailLabelRule>>`, `updateGmailLabelRule(id, data): Promise<ActionResult<void>>`, `deleteGmailLabelRule(id): Promise<ActionResult<void>>`
    - [x] 18.2 Server Action: `applyGmailLabel(ruleId: string, messageIds: string[]): Promise<ActionResult<{applied: number}>>` (gmail_label_rules 조회 → Gmail API applyLabel() 호출)
    - [x] 18.3 Page: `apps/web/src/app/email/rules/page.tsx` (기존 확장) — Gmail 라벨 규칙 관리 탭. VirtualDataTable: 규칙명, 발신자, 도메인, 키워드, Gmail 라벨, 활성상태. 규칙 추가/수정 Dialog 폼. 이동 이력 하단 탭
    - _Requirements: 13 (AC 1~5)_
    - _Design: §4.5_

- [x]   19. 경리팀 — B&S 업체별 정리 시트 ✅ 완료
    - [x] 19.1 Server Action: `apps/web/src/actions/bs.ts` 확장 — `getBSBySupplier(filters: {date_from?, date_to?, brand?, region?}): Promise<ActionResult<BSBySupplierSummary[]>>` (buying_selling GROUP BY supplier_name → 매입/매출/마진 합계 + accounts_payable 잔액 JOIN)
    - [x] 19.2 Server Action: `getBSDetailBySupplier(supplierName: string, filters: {date_from?, date_to?}): Promise<ActionResult<BSRecord[]>>` (특정 업체 B&S + lines 상세)
    - [x] 19.3 Server Action: `exportBSBySupplier(supplierName: string, period: {from, to}): Promise<ActionResult<BSExportData>>` (엑셀 내보내기용 데이터)
    - [x] 19.4 Page: `apps/web/src/app/bs/by-supplier/page.tsx` — 상단 기간 필터(DateRangePicker) + 브랜드/지역 Select. 업체별 요약 카드 그리드: 업체명, 매입합계, 매출합계, 마진, 미수금. 카드 클릭 → 상세 VirtualDataTable. 엑셀 내보내기(업체별/전체). 업체 미지정 → "업체 미지정" 그룹
    - _Requirements: 14 (AC 1~5)_
    - _Design: §5.1_

- [x]   20. 경리팀 — B&S 색상 기준 자동 입력 ✅ 완료
    - [x] 20.1 Server Action: `apps/web/src/actions/bs.ts` 확장 — `getBSColorRules(): Promise<ActionResult<BSColorRule[]>>` (bs_color_rules WHERE is_active=true ORDER BY sort_position)
    - [x] 20.2 Server Action: `createBSColorRule(data): Promise<ActionResult<BSColorRule>>`, `updateBSColorRule(id, data): Promise<ActionResult<void>>`, `deleteBSColorRule(id): Promise<ActionResult<void>>`
    - [x] 20.3 UI 통합: `/bs/by-supplier` 페이지에서 B&S 레코드 행에 매칭 색상 배경 적용. "색상 규칙 설정" 버튼 → Dialog (카테고리, 업체유형, 컬러피커, 정렬순서). 미분류 → "미분류" Badge
    - _Requirements: 15 (AC 1~5)_
    - _Design: §5.2_

- [x]   21. 코치 개발팀 — Submission form + 엑셀 ✅ 완료
    - [x] 21.1 Server Action: `apps/web/src/actions/labels.ts` 확장 — `generateSubmissionForm(labelData: {item_name, color_name, t_code?, fabric_info, supplier_name, quantity}): Promise<ActionResult<SubmissionFormData>>` (Coach submission form 양식 필드 매핑 → 미리보기 데이터)
    - [x] 21.2 Page: `apps/web/src/app/labels/submission/page.tsx` — 입력 폼(아이템명/칼라/T코드/원단정보/업체/수량). 미리보기 테이블. "엑셀 다운로드" → exportToExcelWithTemplate(data, 'SUBMISSION_FORM'). 라벨 생성 연속 워크플로우: "Submission form도 생성하시겠습니까?" 프롬프트
    - _Requirements: 16 (AC 1~5)_
    - _Design: §6.1_

- [x]   22. 코치 개발팀 — 오더정리파일 엑셀 ✅ 완료
    - [x] 22.1 Server Action: `apps/web/src/actions/po.ts` 확장 — `exportOrderSummary(filters: {season_id?, plan_stage?, brand: 'COACH'}): Promise<ActionResult<OrderSummaryData[]>>` (order_lines WHERE brand='COACH' + products/colors JOIN → 코치 양식 열 구조 매핑)
    - [x] 22.2 Page: `apps/web/src/app/po/order-summary/page.tsx` — 필터(시즌/플랜). VirtualDataTable 미리보기(PO#, 아이템, 칼라, 수량, 단가, 금액, 납기, 상태). 누락 항목 노란 하이라이트 + "미입력". "엑셀 다운로드" → exportToExcelWithTemplate(data, 'ORDER_SUMMARY')
    - _Requirements: 17 (AC 1~5)_
    - _Design: §6.2_

- [x]   23. 코치 개발팀 — 용도별 m 수 체크 ✅ 완료
    - [x] 23.1 Server Action: `apps/web/src/actions/sample-inventory.ts` 확장 — `trackSampleUsage(data: {sample_inventory_id, usage_type, usage_meters}): Promise<ActionResult<void>>` (재고 체크 → inventory_transactions INSERT → sample_inventory UPDATE. 재고 부족 시 차단)
    - [x] 23.2 Server Action: `getSampleUsageSummary(filters: {usage_type?, season_id?, color_id?}): Promise<ActionResult<UsageSummary[]>>` (sample_inventory + inventory_transactions GROUP BY usage_type, color 집계)
    - [x] 23.3 Page: `apps/web/src/app/inventory/usage/page.tsx` — 용도별 탭(개발/테스트/재현/기타/전체). 입력 폼(아이템/칼라/용도 Select, 미터수 Input → "등록"). 요약 VirtualDataTable: 용도, 칼라, 사용미터, 잔여재고, 시즌. 엑셀 내보내기. 재고 부족 → 빨간 경고 토스트
    - _Requirements: 18 (AC 1~5)_
    - _Design: §6.3_

- [x]   24. 코치 개발팀 — 납기 N일 전 알람 ✅ 완료
    - [x] 24.1 UI 통합: 기존 `/notifications/settings` 페이지 확장 — "납기 알림 설정" 섹션 추가. 알림 일수 체크박스: D-7/D-3/D-1 (기본 전체 선택). 사용자별 설정 저장
    - [x] 24.2 대시보드 위젯: 기존 대시보드에 "납기 임박" 위젯 추가. D-7 이내 오더 목록 (D-1 빨강, D-3 주황, D-7 노랑). 클릭 → 오더 상세 이동
    - _Requirements: 19 (AC 1~5)_
    - _Design: §6.4_
    - _의존: Task 6 (스케줄러)_

- [x]   25. 코치 개발팀 — PSD 추출 엑셀 ✅ 완료
    - [x] 25.1 Server Action: `apps/web/src/actions/transfer.ts` 확장 — `exportPSDResults(transferPaperIds: string[]): Promise<ActionResult<PSDExportData[]>>` (transfer_papers + transfer_orders JOIN → plate_count, separation_count, psd_parsed_data 추출)
    - [x] 25.2 Page: `apps/web/src/app/transfer/psd-export/page.tsx` — 전사지 선택 체크박스 테이블(전사지코드, 아이템, 칼라, 도수, 분판수). "일괄 엑셀 내보내기" → exportToExcelWithTemplate(data, 'PSD_RESULT'). 추출 실패 → 회색 + "추출 실패" Badge
    - _Requirements: 20 (AC 1~5)_
    - _Design: §6.5_

- [x]   26. 코치 개발팀 — VN 인보이스 SP별 ✅ 완료
    - [x] 26.1 Server Action: `apps/web/src/actions/shipment.ts` 확장 — `generateVNInvoiceBySP(filters: {date_from?, date_to?, supplier_id?}): Promise<ActionResult<VNInvoicePreview[]>>` (shipments WHERE origin='VN' + shipment_lines → supplier별 그룹핑 → 번호 채번 ST-{YY}-V{순번})
    - [x] 26.2 Server Action: `confirmVNInvoice(invoiceData: VNInvoiceConfirmInput): Promise<ActionResult<void>>` (shipments.invoice_number UPDATE)
    - [x] 26.3 Page: `apps/web/src/app/shipment/vn-invoice/page.tsx` — SP별 인보이스 목록 VirtualDataTable(인보이스#, SP명, 생성일, 금액, 상태). 미리보기: 라인별 상세. PDF 다운로드. SP 미지정 → "SP 미지정" 별도 표시
    - _Requirements: 21 (AC 1~5)_
    - _Design: §6.6_

- [x]   27. 코치 오더팀 — Weekly mail 자동 완성 ✅ 완료
    - [x] 27.1 Server Action: `apps/web/src/actions/email.ts` 확장 — `generateWeeklyMail(brand: string, weekRange: {start, end}): Promise<ActionResult<WeeklyMailPreview>>` (order_lines 집계: 신규PO/출고완료/미출고잔량/납기임박 → HTML 템플릿 매핑 → weekly_mail_logs INSERT DRAFT)
    - [x] 27.2 Server Action: `updateWeeklyMail(mailId: string, updates: {subject?, body_html?, recipients?}): Promise<ActionResult<void>>` (weekly_mail_logs UPDATE)
    - [x] 27.3 Server Action: `sendWeeklyMail(mailId: string): Promise<ActionResult<{gmail_message_id: string}>>` (weekly_mail_logs 조회 → Gmail API sendMessage() → status='SENT' UPDATE)
    - [x] 27.4 Server Action: `getWeeklyMailHistory(filters: {brand?, status?}): Promise<ActionResult<WeeklyMailLog[]>>`
    - [x] 27.5 Page: `apps/web/src/app/email/weekly-mail/page.tsx` — 브랜드 Select + 주간 DatePicker + "메일 생성" 버튼. HTML 미리보기(수신자/제목/본문). 제목/본문 인라인 편집. "발송" → ConfirmDialog → Gmail API. 발송 이력 하단 테이블. 데이터 없음 → "해당 주간 데이터가 없습니다"
    - _Requirements: 22 (AC 1~6)_
    - _Design: §7.1_
    - _의존: Task 5 (Gmail 확장)_

- [x]   28. 코치 오더팀 — ECV 파일 엑셀 자동화 ✅ 완료
    - [x] 28.1 Server Action: `apps/web/src/actions/po.ts` 확장 — `parseECVFile(fileId: string): Promise<ActionResult<ECVParseResult>>` (file_attachments → Supabase Storage 다운로드 → SheetJS 파싱 → ecv_uploads INSERT/UPDATE)
    - [x] 28.2 Server Action: `exportECVData(uploadId: string): Promise<ActionResult<ECVExportData>>` (ecv_uploads.extracted_data 조회)
    - [x] 28.3 Server Action: `getECVUploadHistory(): Promise<ActionResult<ECVUpload[]>>` (ecv_uploads ORDER BY created_at DESC)
    - [x] 28.4 Page: `apps/web/src/app/po/ecv/page.tsx` — 드래그앤드롭 업로드 + 파일 선택. 파싱 결과 VirtualDataTable(아이템/칼라/수량/단가/납기). "엑셀 다운로드" → exportToExcelWithTemplate(data, 'ECV_DATA'). 업로드 이력 하단 테이블. 파싱 실패 → 빨간 에러 + 지원 형식 안내
    - _Requirements: 23 (AC 1~5)_
    - _Design: §7.2_

- [x]   29. 출고팀 — VN SP별 B&S 자동 생성 ✅ 완료
    - [x] 29.1 Server Action: `apps/web/src/actions/bs.ts` 확장 — `generateVNBS(filters: {date_from?, date_to?, brand?}): Promise<ActionResult<VNBSPreview[]>>` (shipments WHERE origin='VN' + shipment_lines → supplier별 그룹핑 → 매입/매출 금액 계산)
    - [x] 29.2 Server Action: `confirmVNBS(previewData: VNBSConfirmInput[]): Promise<ActionResult<{created: number}>>` (buying_selling INSERT region='VN' + buying_selling_lines INSERT)
    - [x] 29.3 Page: `apps/web/src/app/bs/vn-auto/page.tsx` — 필터(기간/브랜드). SP별 카드(매입합계/매출합계/마진). 카드 내 라인 테이블(인라인 수정). "확정" → buying_selling 저장. 생성 이력 하단
    - _Requirements: 24 (AC 1~5)_
    - _Design: §8.1_

- [x]   30. 출고팀 — 전사지 수량 정리 ✅ 완료
    - [x] 30.1 Server Action: `apps/web/src/actions/transfer.ts` 확장 — `getTransferQuantityByType(planType: 'CONNIE'|'RESERVATION'|'RMPO'|'OTHER_PLAN'|'BLANKET'): Promise<ActionResult<TransferQuantityItem[]>>` (order_lines WHERE plan_stage 매칭 → transfer_papers LEFT JOIN → 필요수량=SUM(open_quantity), 현재재고=fg_stock+film_stock, 부족=필요-현재)
    - [x] 30.2 Server Action: `confirmTransferQuantity(items: TransferQuantityConfirm[]): Promise<ActionResult<void>>` (transfer_papers.fg_stock/film_stock UPDATE)
    - [x] 30.3 Page: `apps/web/src/app/transfer/quantity-organize/page.tsx` — 유형별 탭(Connie/Reservation/rmpo/다른plan/Blanket). VirtualDataTable: 전사지코드, 아이템, 칼라, 필요수량, 현재재고, 부족수량. 부족→빨간배경. 엑셀 내보내기 + "확정" 버튼. 전사지 미매칭 → 하단 별도 그룹
    - _Requirements: 25 (AC 1~6)_
    - _Design: §8.2_

- [x]   31. 출고팀 — 베트남 재고 입력 ✅ 완료
    - [x] 31.1 Server Action: `apps/web/src/actions/transfer.ts` 확장 — `importVNStock(data: {transfer_paper_id, fg_stock?, film_stock?}[]): Promise<ActionResult<{updated: number}>>` (transfer_stock_transactions INSERT type='VN_IMPORT' → transfer_papers UPDATE)
    - [x] 31.2 Server Action: `importVNStockFromExcel(fileData: ArrayBuffer): Promise<ActionResult<VNStockImportResult>>` (SheetJS 파싱 → roll_number로 transfer_papers 매칭 → 일괄 업데이트)
    - [x] 31.3 Server Action: `getVNStockHistory(filters: {date_from?, date_to?}): Promise<ActionResult<VNStockTransaction[]>>` (transfer_stock_transactions WHERE type='VN_IMPORT')
    - [x] 31.4 Page: `apps/web/src/app/transfer/vn-stock/page.tsx` — 입력 모드 탭(수동/엑셀). 수동: 전사지코드 검색 + FG/FILM 수량 Input → "입력". 엑셀: 드래그앤드롭 → 파싱 미리보기 → "일괄 입력". 입력 이력 VirtualDataTable(입력일/전사지코드/변경전후/입력자). 미등록 전사지 → 경고 + 신규 등록 안내
    - _Requirements: 26 (AC 1~5)_
    - _Design: §8.3_

- [x]   32. 출고팀 — 위클리→전사지 자동 입력 ✅ 완료
    - [x] 32.1 Server Action: `apps/web/src/actions/transfer.ts` 확장 — `importWeeklyToTransfer(filters: {date_from, plan_type?}): Promise<ActionResult<WeeklyTransferPreview[]>>` (order_lines WHERE created_at >= date_from → product_id+color_id로 transfer_papers 매칭 → 미리보기)
    - [x] 32.2 Server Action: `confirmWeeklyToTransfer(items: WeeklyTransferConfirm[]): Promise<ActionResult<{updated: number}>>` (transfer_papers UPDATE + transfer_orders INSERT/UPDATE)
    - [x] 32.3 Page: `apps/web/src/app/transfer/weekly-import/page.tsx` — 필터(시점 DatePicker + plan유형 Select). VirtualDataTable 미리보기(오더라인/전사지코드/아이템/칼라/수량). "확정" → 업데이트. 전사지 미연결 → 건너뛰기 + 로그. 입력 이력 하단
    - _Requirements: 27 (AC 1~6)_
    - _Design: §8.4_

- [x]   33. 출고팀 — 거래명세표 생성 (시몬느/풍국) ✅ 완료
    - [x] 33.1 Server Action: `apps/web/src/actions/shipment.ts` 확장 — `generateTransactionStatement(target: 'SIMONE'|'PUNGKOOK', filters: {date_from?, date_to?, season_id?}): Promise<ActionResult<TransactionStatementPreview>>` (shipments + shipment_lines WHERE supplier 매칭 → 미리보기. 시몬느: 인스펙션 데이터 JOIN)
    - [x] 33.2 Server Action: `confirmTransactionStatement(data: TransactionStatementConfirm): Promise<ActionResult<{statement_id: string}>>` (transaction_statements + transaction_statement_lines INSERT. 번호: ST-{YY}-G{순번})
    - [x] 33.3 Page: `apps/web/src/app/shipment/transaction-statement/page.tsx` — 시몬느/풍국 탭. 필터(기간/시즌). 거래명세표 양식 미리보기(헤더+라인+합계). 인스펙션 미완료 → Badge. PDF/엑셀 다운로드 + 발행 이력
    - _Requirements: 28 (AC 1~6), 29 (AC 1~5)_
    - _Design: §8.5_

- [x]   34. 출고팀 — 출고예정 리스트 (시몬느/풍국) ✅ 완료
    - [x] 34.1 Server Action: `apps/web/src/actions/shipment.ts` 확장 — `generateShipmentListByTarget(target: 'SIMONE'|'PUNGKOOK', filters: {season_id?, date_from?, date_to?}): Promise<ActionResult<ShipmentListItem[]>>` (order_lines WHERE supplier 매칭 AND open_quantity > 0 → 납기일 정렬. 납기 미설정 → 하단 별도)
    - [x] 34.2 Page: `apps/web/src/app/shipment/planned-list/page.tsx` — 시몬느/풍국 탭. VirtualDataTable: 아이템명, 칼라, 오더수량, ETD, 공장명, 납기상태. 납기 미설정 → 하단 회색 그룹. 엑셀/PDF 내보내기
    - _Requirements: 30 (AC 1~5), 31 (AC 1~5)_
    - _Design: §8.6_

- [x]   35. 출고팀 — 부킹 디테일 (풍국/포워더) ✅ 완료
    - [x] 35.1 Server Action: `apps/web/src/actions/shipment.ts` 확장 — `generateBookingDetail(type: 'PUNGKOOK'|'FORWARDER', filters: {date_from?, date_to?}): Promise<ActionResult<BookingDetailPreview>>` (PUNGKOOK: 출고예정 기반. FORWARDER: factory_confirmed_etd sorting → 동일 공장/납기 그룹핑)
    - [x] 35.2 Server Action: `confirmBookingDetail(data: BookingDetailConfirm): Promise<ActionResult<{booking_id: string}>>` (booking_details + booking_detail_lines INSERT)
    - [x] 35.3 Server Action: `generateForwarderBooking(filters: {date_from?, date_to?}): Promise<ActionResult<BookingDetailPreview>>` (factory_confirmed_etd sorting → 부킹 생성 + 이메일 발송 옵션)
    - [x] 35.4 Page: `apps/web/src/app/shipment/booking/page.tsx` — 풍국/포워더 탭. 미리보기(출고예정일/아이템/수량/롤수/무게/도착지/운송방법). 운송 정보 누락 → "미입력" + 수동 입력. 수정→확정→엑셀/PDF. 포워더 탭: "이메일 발송" 버튼(Gmail API). 이력 하단
    - _Requirements: 32 (AC 1~6), 35 (AC 1~7)_
    - _Design: §8.7_

- [x]   36. 출고팀 — 패킹리스트/Contract file ✅ 완료
    - [x] 36.1 Server Action: `apps/web/src/actions/shipment.ts` 확장 — `generatePackingAndContract(shipmentId: string): Promise<ActionResult<PackingContractPreview>>` (shipments + shipment_lines → 패킹리스트(롤별 상세) + contract file(계약조건/금액). 롤 상세 없으면 총 수량 기반)
    - [x] 36.2 Page: `apps/web/src/app/shipment/packing-contract/page.tsx` — 출고 건 선택(검색/Select). 패킹리스트 미리보기(롤번호/미터수/무게 + 합계). Contract file 미리보기(계약조건/아이템/금액). PDF 다운로드(세트). 롤 상세 미입력 → "롤 상세 미입력" 경고
    - _Requirements: 33 (AC 1~6)_
    - _Design: §8.8_

- [x]   37. 출고팀 — 인보이스 sorting B&S 자동 입력 ✅ 완료
    - [x] 37.1 Server Action: `apps/web/src/actions/bs.ts` 확장 — `generateBSFromInvoiceSorting(sortBy: 'DATE'|'SUPPLIER'|'INVOICE', filters: {date_from?, date_to?}): Promise<ActionResult<BSSortingPreview[]>>` (shipments WHERE status='CONFIRMED' → sortBy 기준 정렬 → 매입/매출 자동 계산)
    - [x] 37.2 Server Action: `confirmBSSorting(previewData: BSSortingConfirm[]): Promise<ActionResult<{created: number}>>` (buying_selling + buying_selling_lines INSERT)
    - [x] 37.3 Page: `apps/web/src/app/bs/auto-import/page.tsx` — sorting 기준 Select(날짜순/업체순/인보이스번호순). 필터(기간). VirtualDataTable 미리보기(인보이스#/업체/아이템/매입금액/매출금액). 단가 미입력 → 제외 + "단가 미입력" 상태. 수정→확정→이력
    - _Requirements: 34 (AC 1~6)_
    - _Design: §8.9_

- [x]   38. 사이드바 네비게이션 업데이트 + 최종 검증 ✅ 완료
    - [x] 38.1 `apps/web/src/components/app-sidebar.tsx` 수정 — 22개 신규 메뉴 추가:
        - 이상감지: 재고 초과 분석 (/anomaly/stock-excess, AlertTriangle)
        - PO 관리: 발주 필요 리스트 (/po/reorder-list, ClipboardList), 오더정리파일 (/po/order-summary, FileSpreadsheet), ECV 파일 (/po/ecv, FileUp)
        - 개발 관리: 코멘트 분류 (/dev/comments/classify, MessageSquare)
        - 라벨: Submission form (/labels/submission, FileText)
        - 출고 관리: 위클리 인보이스 (/shipment/weekly-invoice, Receipt), VN 인보이스 (/shipment/vn-invoice, Receipt), 거래명세표 (/shipment/transaction-statement, FileText), 출고예정 리스트 (/shipment/planned-list, List), 부킹 디테일 (/shipment/booking, Ship), 패킹/Contract (/shipment/packing-contract, Package)
        - B&S: 업체별 정리 (/bs/by-supplier, Building), VN B&S 자동 (/bs/vn-auto, Zap), B&S 자동 입력 (/bs/auto-import, ArrowDownToLine)
        - 전사지: 수량 정리 (/transfer/quantity-organize, Calculator), VN 재고 입력 (/transfer/vn-stock, Warehouse), 위클리 입력 (/transfer/weekly-import, ArrowRightToLine), PSD 추출 (/transfer/psd-export, FileImage)
        - 재고: 용도별 사용량 (/inventory/usage, BarChart3)
        - 이메일: Gmail 규칙 (/email/rules, Mail), Weekly mail (/email/weekly-mail, Send)
    - [x] 38.2 TypeScript 타입 체크: `turbo run typecheck` 전체 통과 확인
    - [x] 38.3 ESLint: `turbo run lint` 전체 통과 확인
    - [x] 38.4 `documents/requirements-status.md` 업데이트 — 구현 완료 상태 반영
    - _Requirements: 전체_
    - _Design: §10, §11_
