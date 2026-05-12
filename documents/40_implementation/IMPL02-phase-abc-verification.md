# IMPL02: Phase A~C 역검증 — STPO / 출하 / 인보이스

> **작성일**: 2026-04-29
> **검증 범위**: Phase A (STPO), Phase B (출하), Phase C (커머셜 인보이스)
> **검증 방법**: 3차 D09 → 2차 S → 1차 raw 문서 순방향 추적 + 실제 1차 문서 양식과 구현물 대조
> **다음 단계**: 결재 시스템 풀 구현 (D11) 후 본 갭들을 일괄 보완

---

## 0. 결론 (3줄 요약)

1. **데이터 모델 + CRUD + 자동 부킹/인보이스 생성 로직은 작동**한다 — 시스템 골격은 섰다.
2. 하지만 **회사 외부로 나가는 모든 문서(발주서, Booking Request, Commercial Invoice, Packing List)의 PDF/엑셀 출력과 이메일 발송 기능이 0%** — 현 상태로는 결재든 발송이든 외부 커뮤니케이션 불가.
3. **결재 워크플로우, 분할 출고 표시, 법인 자동 결정, B&S 자동 INSERT 트리거**가 누락 — 데이터는 들어가지만 실제 비즈니스 흐름이 끊긴다.

---

## 1. 공통 — 가장 큰 누락 (CRITICAL)

| 인프라 | 존재 여부 | Phase A/B/C 사용 |
|---|:---:|:---:|
| `@react-pdf/renderer` | ✅ ([pi-template.tsx](../../apps/web/src/lib/pdf/pi-template.tsx)) | ❌ |
| Gmail 발송 Edge Function (`pi-email-sender` 패턴) | ✅ | ❌ |
| Storage 버킷 + signed URL | ✅ (PI 전용 `pi-pdfs`) | ❌ |
| 결재 워크플로우 시스템 | ❌ (단일 status toggle만) | ❌ |

→ PDF/이메일 인프라는 PI(다른 개발자) 전용으로만 쓰임. **STPO, Booking, Commercial Invoice, PL은 화면 안에서만 존재**.

---

## 2. Phase A: STPO

### 2.1 1차 양식 (MKO-006) 대비 누락

| 양식 요소 | 출처 | 현재 |
|---|---|:---:|
| 헤더 SOLTO → ㈜유성 C&F (TO/ATTN) | MKO-006 | ❌ |
| PO NO (STPO-25-440) | MKO-006 | ✅ |
| DATE | MKO-006 | ✅ |
| 결재란 (담당/과장/이사/이사) — 4단계 | MKO-006 §6 | △ 텍스트 저장만 |
| 라인: DESCRIPTION/EMBOSS/WIDTH&THICKNESS/COLOR/QTY/U/PRICE(FOB)/AMOUNT | MKO-006 | ❌ 단가·금액 미표시 |
| DELIVERY (TO BUSAN), PACKING, PAYMENT | MKO-006 | ❌ |
| REMARKS: Cuttable/Width/Thickness/Emboss/Backing/Martindale | MKO-006 | △ 수동 텍스트 |
| **STD 동일 작업 / NON PHTHALATE** 자동 표기 | MKO-006 | ❌ |
| 광택 주의 등 사양 노트 | MKO-006 | ❌ |
| **PDF 미리보기/발행** | D09 §5.3 | ❌ |
| **공장 이메일 발송** | D09 §5 / INT-001 | ❌ |
| 부산 입고지 정보 | INT-007 #62 | ❌ |

### 2.2 VNP-004 (FULIN PO Detail, KR↔VN 차이)

- KR Stanley → VN Jamie → FULIN: STOCK + 1ST/2ND LOT 자동 분배
- 현재 `production_lots` 테이블은 있으나 **자동 분배 로직 없음** (수동 추가)
- "Issue PO sheet to FL" 단일 양식 ❌

### 2.3 Coach 5단 가격 (D04c.sales_orders.base_price)

- factory + base + tooling + surcharge → final
- DB 컬럼은 추가됨, **STPO에서 분해 표시 ❌**

### 2.4 결재 워크플로우 (D09 §5.3)

- 4단계 (담당→과장→이사→이사) 단계별 승인/반려 ❌
- → 결재 시스템 본 작업에서 일괄 해결

---

## 3. Phase B: 출하

### 3.1 VNS-006 Booking Request (Julia가 forwarder로 보내는 양식)

| 양식 요소 | 출처 | 현재 |
|---|---|:---:|
| Shipper / B/L Email / Contact (Julia + +84) | VNS-006 | ❌ 양식 출력 자체 없음 |
| Consignee 주소/ATTN | VNS-006 | △ DB 저장 |
| Notify Party | VNS-006 | ❌ |
| Freight Collect / Surrender / Port of Discharge / Place of Delivery | VNS-006 | △ DB 저장만 |
| Marks & Numbers 박스 | VNS-006 | ❌ |
| HSCODE 통일 (392112/59031090/560394 혼재 — 통관 리스크) | VNS-006 | ❌ |
| **Booking Request PDF 출력** | VNS-006 | ❌ |
| **포워더 이메일 발송** | INT-005 #46 | ❌ |

### 3.2 VNS-013 FULIN Patrick 패킹 데이터

- Patrick이 작성한 실제 패킹 상세 → VN Sales가 PL/Invoice 작성 입력
- import 기능 ❌

### 3.3 VNS-016 Solto Packing List (89×23 컬럼)

- 롤별 NW/GW/CBM 상세
- 현재 출력 ❌

### 3.4 VNS-017 Vessel Schedules

- 월별 vessel 시트 (`vessel_schedules` 테이블 존재)
- 자동 부킹은 요일+T/T 만 사용, **vessel 매칭 ❌**

### 3.5 shipment_lines 단가

- `unit_price` 비어 있음 — sales_orders.selling_price 자동 복사 ❌
- 인보이스 발행 시점에만 가져옴

### 3.6 Switched B/L (3자무역 — COD-008)

- `on_behalf_of` 텍스트 필드만 있음
- 실제 B/L 교환 워크플로우 ❌

---

## 4. Phase C: 인보이스

### 4.1 VNS-015 Solto Commercial Invoice 양식

| 양식 요소 | 출처 | 현재 |
|---|---|:---:|
| Shipper / Account / Consignee 분리 | VNS-015 | △ DB 컬럼 있으나 UI 편집 ❌ |
| Port of loading (HCM) / Final destination / Forwarder | VNS-015 | △ forwarder만 |
| Sailing (07 JAN ETD VESSEL) | VNS-015 | ❌ |
| Payment terms (T/T 90 days) | VNS-015 | ✅ |
| INV# / Date | VNS-015 | ✅ |
| A/C 311-062859-56-00015 (법인 계좌) | VNS-015 | △ entity.bank_account 존재, PDF ❌ |
| Description "WOVEN FABRIC" | VNS-015 | ✅ |
| Remark "2026 APR PLAN" | VNS-015 | ✅ |
| 라인: PO# / CM# / COLOR / QTY / Unit / Total | VNS-015 | ✅ |
| HSCODE 라인별 표시 | VNS-006 | △ DB 표시만 |
| **인보이스 PDF 출력** | D09 §7.4 | ❌ |
| **인보이스 + PL 세트 이메일 발송** | INT-001 (PI 패턴) | ❌ |

### 4.2 법인 자동 결정 (INT-001)

- ship_to_country=KR → KR_INDIVIDUAL(개인) / 해외 → KR_LEGAL/VN_LEGAL
- 현재 `generateInvoiceFromShipment`는 shipment.entity_id를 그대로 사용 — **자동 분기 ❌**

### 4.3 분할 출고 (INT-010 §7)

- 1 order → N shipments → N invoices
- issue 시 sales_orders.actual_ship_date를 **단일 날짜로 덮어씀** — 복수 날짜/잔여 수량 표시 ❌

### 4.4 D04c invoice_lines.location/group_key

- Korea/Vietnam Location 그룹 + Description+Color sub-row
- DB 컬럼은 있으나 그룹화 표시 ❌

### 4.5 Coach 5단 분리 (D04c base_price)

- 인보이스 라인에서 분리 표기 ❌

### 4.6 B&S 자동 INSERT (D09 Screen 08, SHP-003 매핑)

- 8필드 자동 매핑: DATE/INV NO./ETD/ITEM/THICK/Q'TY/FAC/매입/매출
- `issueCommercialInvoice`는 sales_orders.actual_ship_date만 갱신
- **buying_selling INSERT 트리거 ❌**, bs_processed flag 사용 ❌

### 4.7 Account ≠ Consignee UI 편집

- DB · join 둘 다 OK, **UI 표시/편집 ❌**

---

## 5. 사이드 이슈

| 이슈 | 영향 |
|---|---|
| 결재 워크플로우 (STPO/B&S) 단계별 승인/반려/회수/대결 ❌ | 모든 외부 발행 문서가 결재 없이 나감 |
| `notifications` 알림 (PI 3일 초과, B&S 승인 요청 등) D03 §7 미연결 | 사용자가 결재 대기 모름 |
| `document_references` 활용 ❌ | STPO↔shipment↔invoice 추적 체인 단절 |
| audit_log | ✅ createAction에서 자동 기록 |

---

## 6. 결재 시스템 보완 후 재진입할 작업 (우선순위)

### 🔴 즉시 — PDF/이메일 (외부 커뮤니케이션 인프라)

1. **결재 시스템** (이번 작업) — 모든 문서 발행 전에 결재 필요
2. **PDF 템플릿 5종** (1차 양식 그대로 재현):
   - STPO 발주서 (MKO-006)
   - Booking Request (VNS-006)
   - Commercial Invoice (VNS-015)
   - Packing List (VNS-016)
   - (선택) Shipping Instruction (VNS-012)
3. **결재 완료 후 자동 이메일 발송**:
   - STPO 결재 완료 → 공장 이메일 (입고지 첨부)
   - Booking 결재 완료 → 포워더 이메일
   - Invoice 결재 완료 → SP 이메일 (Invoice + PL 세트)

### 🟡 다음 — 정확성 보정

4. 법인 자동 결정 (KR_INDIVIDUAL vs KR_LEGAL vs VN_LEGAL by ship_to_country)
5. shipment_lines.unit_price 자동 복사 (sales_orders.selling_price)
6. invoice_lines.location/group_key 활용한 PDF 그룹화
7. 분할 출고 표시 (sales_orders 잔여수량/복수 actual_ship_date)
8. **B&S 자동 INSERT 트리거** (invoice 결재 완료 시점)
9. STPO REMARKS 자동 채움 (NON PHTHALATE/STD/광택 주의 항상 표시)
10. Coach 5단 가격 분해 (factory + base + tooling + surcharge)

### 🟢 그 다음 — 운영 보완

11. VNS-013 Patrick 패킹 import
12. vessel_schedules 매칭
13. HSCODE 통일/검증 룰
14. notifications 알림 (D03 §7)
15. `document_references` 자동 기록 (체인 추적)
16. STPO에서 production_lots 자동 분배 (FULIN STOCK + 1ST/2ND)

---

## 7. 검증에 사용한 체크리스트

```
[Phase A] STPO
  □ MKO-006 양식 8개 요소 일치 (TO/ATTN/PO NO/DATE/결재란/라인/조건/REMARKS)
  □ VNP-004 STOCK+LOT 자동 분배
  □ Coach 5단 가격 분해
  □ PDF 발행 + 공장 이메일

[Phase B] 출하
  □ VNS-006 Booking 양식 7개 요소 일치
  □ VNS-013 Patrick 패킹 import
  □ VNS-016 PL 양식 (롤별 23컬럼)
  □ VNS-017 vessel 매칭
  □ Switched B/L 워크플로우
  □ 부킹 PDF + 포워더 이메일

[Phase C] 인보이스
  □ VNS-015 양식 12개 요소 일치
  □ 법인 자동 결정
  □ 분할 출고 표시
  □ Account ≠ Consignee UI
  □ B&S 자동 INSERT
  □ Invoice + PL 세트 PDF + SP 이메일
```

---

**다음 단계**: D11 결재 시스템 설계 → 구현 → 본 갭 일괄 보완.
