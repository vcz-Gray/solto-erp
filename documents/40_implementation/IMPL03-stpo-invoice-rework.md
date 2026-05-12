# IMPL03: STPO + Commercial Invoice 풀 양식 재구현

> **작성일**: 2026-04-29
> **선행**: IMPL02 (Phase A~C 검증), D04d (스키마 재설계), D09 §Screen 05/07 (재설계)
> **대상**: Phase A (STPO) + Phase C (Invoice) 풀 재작업. Phase B(출하)는 영향 적음 (FK alias만 점검).

---

## 0. 작업 단위 (4 페이즈)

| 페이즈 | 범위 | 검증 후 다음 |
|---|---|---|
| E-1 | DB 마이그레이션 19 적용 + types.ts | tsc + REST 200 |
| E-2 | STPO 액션 + UI 재작성 (생성 모달 다중 그룹/라인 + 검색 모달) | 동작 + 결재 통합 |
| E-3 | Invoice 액션 + UI 재작성 (16박스 양식 + 그룹 라인) | 동작 + 결재 통합 |
| E-4 | PDF 템플릿 (STPO + Invoice 양식 그대로) + 이메일 발송 | 시각적 확인 |

각 페이즈 내부에서도 단계별 typecheck/검증.

---

## 1. Phase E-1: DB 기반

### 1.1 마이그레이션 파일 생성
- `supabase/migrations/00019_stpo_invoice_full_format.sql` ← D04d §3 SQL 그대로

### 1.2 적용 (Supabase Management API)
```bash
PROJECT_REF=xkjcrqbaphkcfnocbwhe
curl -X POST "https://api.supabase.com/v1/projects/$PROJECT_REF/database/query" ...
```

### 1.3 types.ts 보강 (수동)
- `production_order_lines` 추가
- `production_order_remarks` 추가
- `production_orders` 신규 컬럼들 (Insert/Update에 옵셔널)
- `invoices` 신규 컬럼들 (Insert/Update에 옵셔널)
- `invoice_lines` 신규 컬럼들 (Insert/Update에 옵셔널)

### 1.4 검증
- 6개 신규/변경 테이블 SELECT count=0 (HTTP 200)
- `npx tsc --noEmit` exit 0

---

## 2. Phase E-2: STPO 재작성

### 2.1 액션 (`actions/production.ts` 변경)

기존 `createProductionOrder` (1:1) → **다중 그룹/라인** 받는 새 시그니처:

```typescript
export interface StpoLineInput {
  color_id: string
  qty_m: number
  stock_qty_m?: number
}

export interface StpoGroupInput {
  description_category: string         // 'PVC LEATHER'
  item_id: string
  unit_price?: number | null
  unit_price_term?: string              // 'FOB'
  currency?: string                     // 'USD'
  lines: StpoLineInput[]
}

export interface StpoRemarkInput {
  seq: number
  text: string
  is_warning?: boolean
}

export interface CreateStpoInputV2 {
  factory_id: string
  attn?: string | null
  season?: string | null               // 'TRANS'26'
  delivery_to?: string | null          // 'TO BUSAN'
  packing?: string | null
  payment_terms?: string | null
  color_std_note?: string | null
  non_phthalate?: boolean
  groups: StpoGroupInput[]              // 1+ 그룹
  remarks?: StpoRemarkInput[]           // 0~6+ 항목
  source_order_ids?: string[] | null    // 위클리 추출 시
}

export const createProductionOrderV2 = createAction(...)
```

내부 처리:
1. `generate_stpo_number()` RPC로 po_id 채번
2. `production_orders` INSERT (헤더)
3. 그룹별 lines INSERT
4. remarks INSERT (자동: items 마스터에서 1~5번 채움 + 사용자 6번)
5. revalidatePath

추가 액션:
- `getProductionOrderDetailV2` — 헤더 + groups + lines + remarks
- `addStpoLine` / `updateStpoLine` / `removeStpoLine` (DRAFT일 때만)
- `addStpoRemark` / `updateStpoRemark` / `removeStpoRemark`

### 2.2 검색 모달 (재사용 컴포넌트)

`components/master/item-search-modal.tsx` 신규:
- 검색: 이름/코드/소재
- 필터: brand, material_type
- 결과: item_id / common_name / thickness / status
- 선택 시 onPick(item)

`components/master/color-search-modal.tsx` 신규:
- 입력: itemId
- 해당 아이템 컬러만 노출 (status=ACTIVE)

### 2.3 STPO 생성 모달 재작성

기존 `create-stpo-modal.tsx` → 다중 그룹/라인:
- 헤더 영역 (factory/season/attn/delivery/packing/payment)
- 그룹 리스트 (carousel/accordion) + 그룹 추가/삭제
- 그룹 안: item 검색, 단가, 라인 테이블 (color/qty/stock/금액 자동)
- REMARKS 자동 채움 (items 마스터에서 1-4번) + 사용자 5-6번 추가
- COLOR STD 체크박스 + 텍스트
- 합계 미리보기

### 2.4 STPO 상세 페이지 재작성

기존 단일 status flow → 라인 테이블 + 사양 탭 + Lots 탭:
- 헤더 카드 (공장/시즌/ATTN/발행일)
- 결재 카드 (D11 ApprovalCard 인라인)
- KPI: 총 수량/금액/그룹/라인
- 탭: 라인 / 사양 / Lots / PDF 미리보기 / 이메일 (마지막 둘은 E-4)

### 2.5 검증
- typecheck
- 시드 STPO 1개 생성 → 결재 요청 → 결재 완료 → status ISSUED 자동 전환 확인
- 다중 그룹/다중 컬러 라인 표시 확인

---

## 3. Phase E-3: Invoice 재작성

### 3.1 액션 (`actions/logistics.ts` 보강)

`generateInvoiceFromShipment` 수정:
- 새 컬럼 자동 채움:
  - `bill_to_label`: SP 마스터에 `default_invoice_label` 컬럼 추가하거나 카운트리/관행 기반 (default 'For account&Risk messrs')
  - `port_of_loading`: shipment_type 기반 ('SEOUL/KOREA' / 'HCM/VIETNAM')
  - `final_destination`: shipment.ship_to_country
  - `carrier`: shipment.forwarder
  - `sailing_date`: shipment.etd
  - `hs_code`: invoice_lines.first item.hs_code (단일이면)
  - `show_sample_label` / `show_fob_label`: shipment_type 기반
  - `lc_no_date`: 'T/T' (default — 솔토 표준)

`updateCommercialInvoice` 수정:
- 위 모든 신규 컬럼 패치 가능

`addInvoiceGroup` / `addInvoiceLine` 신규:
- 수동 다중 그룹 입력 지원 (수동 인보이스 시)

### 3.2 Invoice 상세 페이지 재작성

기존 Parties + Meta 폼 → **16박스 양식 그리드 그대로**:
- 16개 셀 그리드 (CSS grid)
- 셀별 인라인 편집 또는 모달
- Box 2 라벨 토글 (radio: Bill to / For account&Risk messrs)
- Box 3 SAME AS ABOVE 토글
- Box 12 5필드 마커 (Brand/PO/Item/Qty/Carton/Origin)
- Box 13 카테고리 마커 토글 (*PVC LEATHER / *FOB KOREA / *SAMPLE / *HS CODE)
- Box 14 Compensation 컬럼 토글

### 3.3 라인 그룹 입력

기존 단순 라인 → 그룹 + 라인 2단:
- 그룹 헤더: SP의 PO# (group_label) + 아이템명 변형 (item_description_override)
- 라인: 컬러 + Pantone + qty + (compensation) + price + amount

### 3.4 검증
- typecheck
- shipment에서 invoice 자동 생성 → 16박스 양식 모든 박스 채워졌는지 확인
- Box 2 라벨 토글 / Box 14 compensation 토글 / Box 12 마커 입력 동작
- 결재 요청 → 결재 완료 → ISSUED + sales_orders.actual_ship_date 갱신 확인

---

## 4. Phase E-4: PDF + 이메일

### 4.1 PDF 템플릿 (@react-pdf/renderer)

`lib/pdf/stpo-template.tsx` 신규:
- 1페이지 양식 (A4)
- 좌상단 SOLTO 헤더 + 우상단 결재 4셀 (서명 이미지 합성)
- PURCHASE ORDER 제목
- PO NO / DATE
- TO / ATTN
- 도입 문구 (템플릿 고정)
- 7컬럼 테이블 (그룹 + 라인 sub-row)
- TOTAL 합계
- DELIVERY/PACKING/PAYMENT 라인
- REMARKS 6항 (is_warning 빨강)
- COLOR STD 블록
- 법적 REMARK (템플릿 고정)
- 좌 CONFIRMED & ACCEPTED + 우 For and on behalf of (entity 도장)

`lib/pdf/invoice-template.tsx` 신규:
- 16박스 그리드 (테이블 cell 양식)
- 모든 박스 라벨 + 데이터
- Box 14 컬럼 가변 (3 or 4)
- Box 16 도장 + 서명 합성 (entity.signature_image_path + 결재 마지막 단계 서명)

### 4.2 액션

`renderStpoPdf({ po_id })` / `renderInvoicePdf({ invoice_id })`:
- DB 데이터 fetch
- 결재 단계 서명 fetch (storage signed URLs)
- React PDF 렌더 → Buffer
- Storage 업로드 (`stpo-pdfs` / `invoice-pdfs` 버킷)
- pdf_storage_path 컬럼 갱신

`sendStpoEmail({ po_id, to, subject, body })`:
- PDF 첨부 (signed URL fetch → buffer)
- Edge Function `pi-email-sender` 패턴 재사용 (또는 일반화 `doc-email-sender`)
- 발송 후 audit_log + notifications

### 4.3 검증
- PDF 미리보기에서 실제 양식과 시각적으로 동일한지 확인
- 결재 도장이 4셀에 합성되어 있는지
- 발행자 서명이 PDF 푸터에 있는지
- 이메일 발송 시 PDF 첨부 → Gmail 실수신 확인

---

## 5. 사이드 이슈 (병행)

### 5.1 KAIMA vs KIMA 표기 정리
- `solto_entities.address` 1줄 점검 → 정식 명칭 확정 → seed에 반영

### 5.2 코드 마스터 정합성 (✅ 점검 완료 — 2026-04-29)
- `production_orders.payment_terms_code` → `code_master(PAYMENT_TERMS)` 참조 ('TT_60' 등)
- `production_order_lines.unit_price_term_code` → `code_master(INCOTERM)` 참조 ('FOB' 등)
- `business_partners.contact_name` → 다중 명 표기 위해 VARCHAR(300) 확장
- `production_orders.attn_override` → 평소엔 `business_partners.contact_name` 자동 사용, 다른 사람 지정 시만 override
- `production_orders.packing_note` → 99% 'STANDARD EXPORT PACKING' 표준은 PDF 템플릿 고정, 예외만 입력
- `season` → 자유 텍스트 유지 (sales_orders.season 등 기존 시스템과 일관성). 시즌 마스터 테이블은 별도 페이즈

### 5.3 SP 마스터 `default_invoice_label` 컬럼
- `business_partners.default_invoice_label` VARCHAR(50) 추가 (마이그 19 또는 별도)
- SP별 'Bill to' / 'For account&Risk messrs' 디폴트 저장

### 5.3 items 마스터 `embossing_type` 컬럼 보강
- 현재 schema에 없음. STPO REMARKS 자동 채움하려면 필요
- `items.embossing_type VARCHAR(50)` 추가 (마이그 19에 합치기)

### 5.4 `production_lots` 그룹/라인 연결
- production_lots는 현재 po_id에 직접 매여있음. 라인 단위 추적 필요하면 line_id 연결 검토 (옵션)

---

## 6. 일정 견적

| 페이즈 | 작업 | 시간 |
|---|---|---|
| E-1 | 마이그레이션 19 + types.ts | 0.3일 |
| E-2 | STPO 액션 + 검색 모달 + 생성 모달 + 상세 | 1일 |
| E-3 | Invoice 액션 + 16박스 그리드 + 그룹 라인 | 1일 |
| E-4 | PDF 템플릿 2종 + 이메일 발송 | 1일 |
| **합계** | | **3.3일** |

---

## 7. 위험 요소

| 리스크 | 대응 |
|---|---|
| 기존 STPO 1건 (Stanley가 만든 샘플)이 1:1 모델로 들어가 있음 | NOT NULL 해제 + 기존 행은 deprecated 표시. 새 라인 INSERT 안 함 |
| Invoice 자동 채움 (Box 2 라벨 등) 디폴트 추정 | SP 마스터에 디폴트 라벨 저장 → 첫 발행 후 사용자가 토글 가능 |
| PDF 양식이 실제 엑셀과 미세 차이 | 디자이너 1차 검수 후 micro-adjust |
| 이메일 발송 — Edge Function 일반화 | 기존 `pi-email-sender` 패턴 그대로 복사 → `doc-email-sender`로 |

---

## 8. 검증 체크리스트 (페이즈 종료 시)

### E-1 종료
- [ ] 6개 신규/변경 테이블 REST 200
- [ ] tsc exit 0
- [ ] 기존 production_orders 1:1 행 그대로 유지 (호환)

### E-2 종료
- [ ] STPO 다중 그룹 다중 컬러 생성 가능
- [ ] REMARKS 자동 채움 동작
- [ ] STPO 상세에서 결재 요청 → 결재 완료 → status ISSUED 자동
- [ ] tsc exit 0

### E-3 종료
- [ ] Shipment에서 Invoice 자동 생성 → 16박스 모두 채워짐
- [ ] Box 2 라벨/Box 14 컬럼/Box 12 마커 토글 동작
- [ ] 결재 완료 → ISSUED + sales_orders.actual_ship_date 갱신
- [ ] tsc exit 0

### E-4 종료
- [ ] STPO PDF 시각적 확인 (실제 양식과 동일)
- [ ] Invoice PDF 시각적 확인
- [ ] 결재 도장 PDF에 합성됨
- [ ] 이메일 첨부 발송 성공 (Gmail 실수신)
- [ ] tsc exit 0

---

## 9. 진행 순서

1. 사용자에게 본 IMPL03 보여주고 OK 받음
2. E-1부터 순차 진행 (각 페이즈 종료 후 동작 확인)
3. 각 페이즈 끝에 stop → 사용자 검수 → 다음 페이즈
