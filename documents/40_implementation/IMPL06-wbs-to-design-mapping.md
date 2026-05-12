# IMPL06 — WBS 24개 산출물 × 솔토 ERP 설계 매핑

## 목적

외부 WBS(24개 산출물 5단계)와 내부 설계 문서(D04~D11 + S01~S08 + D04e/D08e/D09e PDF 풀스캔 cascade) 사이의 정합 표.

각 WBS 산출물에 대해:
- **DB 테이블**: 어떤 모델로 만들어지는가
- **화면/라우트**: 어디서 사용자가 조작하는가
- **Server Action**: 어떤 함수가 자동화하는가
- **자동화 트리거**: 무엇이 일어나면 자동 실행되는가
- **현재 상태**: ✅ 완료 / 🟡 부분 / ❌ 미구현
- **1차 원천**: 어떤 raw 문서가 근거인가
- **갭**: 양방향 누락 (WBS↔설계)

---

## 1단계 (1~6) — 마스터 + PoC

### 1. 데이터 구조 및 테이블 설계

| 항목 | 내용 |
|------|------|
| DB | 55+ 테이블 (Master 13 / Sales 2 / Production 5 / Logistics 5 / Finance 5 / Development 5 / Quality 3 / AI 4 / System 7 / code_master 1 / i18n 1 / 신규 4) |
| 마이그레이션 | 00001~00025 (D04 + D04a + D04c + D04d + D04e PDF 풀스캔) |
| 설계 문서 | D04 / D04a / D04b / D04c / D04d / D04e |
| 상태 | ✅ |

### 2. PoC 사이트 기본 구성

| 항목 | 내용 |
|------|------|
| 스택 | Next.js 14 App Router + Supabase + TanStack Table + shadcn/ui |
| 인증 | Supabase Auth + @supabase/ssr |
| RBAC | 18역할, user_profiles.role, getBrandFilter |
| 화면 | (dashboard) layout, 사이드바, 헤더 |
| 상태 | ✅ |

### 3. 제품/업체/칼라 마스터

| 항목 | 내용 |
|------|------|
| DB | items / business_partners / color_variants + D04e §1 보강 (base_construction/size_class/backing/sub_line/special_feature, base_color/pantone_code/previous_pantone, display_color) |
| 화면 | /master/items, /master/business-partners, /master/color-variants |
| Server Action | actions/master-data.ts |
| 1차 원천 | MKD-006 (30+ ITEM NAME 변형), Coach P-코드 |
| 상태 | ✅ |

### 4. 품명 정규화 규칙

| 항목 | 내용 |
|------|------|
| DB | token_dictionary, item_aliases |
| 설계 | D06 §3 정규화 엔진 (토큰 분해, 임계값 0.85) |
| 1차 원천 | RPT-001 (Description 정규화), MKD-002 |
| 상태 | 🟡 토큰 사전 일부만 등록, AI 정규화 미완성 |

### 5. 위클리 데이터 구조

| 항목 | 내용 |
|------|------|
| DB | sales_orders 38+ 컬럼 (D04 본문 32 + D04c 보완 + D04e 신규 10) |
| 신규 | of_mois / mk_registered_at / std_status / shipped_without_std / add_coh_code / bulk_status / lead_time_weeks / row_color_override / custom_notes / row_status_color |
| 1차 원천 | MKO-001 (38컬럼) / COO-001 (34컬럼) |
| 상태 | ✅ (단 TYPE 컬럼 cascade 갭은 D04e §2.2에서 추가 정정 — 마이그레이션 작업 필요) |

### 6. PO → 위클리 → PI 데모 흐름

| 항목 | 내용 |
|------|------|
| 화면 | /po (수신함) → /po/parse → /weekly → /pi/create |
| 자동화 트리거 | PO 파일 업로드 → AI 파싱 → 위클리 INSERT → PI 일괄 생성 |
| 상태 | 🟡 PI 생성은 ✅ / PO→위클리 자동 매핑은 12번에서 본격화 |

---

## 2단계 (7~11) — 1차 산출물 자동 생성

### 7. PI 생성 기능 고도화

| 항목 | 내용 |
|------|------|
| DB | invoices(K/V/G/0 자동 채번) + invoice_lines |
| PDF | apps/web/src/lib/pdf/pi-template.tsx — INT-008 풀 양식 |
| 화면 | /pi (목록) / /pi/[id] (상세) / /pi/create (생성) |
| Server Action | createPI, renderPiPdfAction, sendPiEmail |
| 자동화 트리거 | 위클리 선택 → SP별 PI 자동 생성 → PDF + 이메일 |
| 1차 원천 | INT-008 PI 양식 PDF 풀스캔 (SOLTO 로고, FIRM/TENTATIVE, +2% tolerance, A/C 파란 강조 등) |
| 상태 | ✅ |

### 8. 인보이스 + 패킹리스트 생성

| 항목 | 내용 |
|------|------|
| DB | invoices (D04e §3.4 — bl_consignee_name/payment_term_extra/beneficiary_bank_*/plan_remark/signature_image_url) + invoice_lines (cm_code/tooling_cost_usd) + shipment_lines (roll_no/cps_qty_m/rolls_qty_m/total_qty_m/net_weight_kg/gross_weight_kg) |
| PDF | invoice-template.tsx (16박스) + packing-list-template.tsx (11컬럼 + CPS) + booking-template.tsx (빨강 8셀) |
| 화면 | /shipment/invoice/[id] |
| Server Action | generateInvoiceFromShipment / renderInvoicePdfAction / renderPackingListPdfAction |
| 자동화 트리거 | shipments.status='SHIPPED' → invoices/invoice_lines 자동 INSERT → PDF 자동 생성 |
| 1차 원천 | VNS-015 Commercial Invoice / VNS-016 Packing List / VNS-006 Booking Request |
| 상태 | 🟡 **DB·PDF 다 갖춰져 있으나 자동 생성 체인 미연결**. UI에 B/L Consignee/Plan Remark/Tooling/CM 컬럼 표시 보강 필요 |

### 9. 라벨 생성 기능

| 항목 | 내용 |
|------|------|
| DB | (아이템 마스터 + 컬러 + 출하 정보 활용) |
| PDF | (신규 필요 — label-template.tsx) |
| 화면 | /labels (라우트는 있음) |
| 1차 원천 | MKD-010 라벨 자동 생성, INT-005 MK개발팀 #6 (라벨+submission form 세트 자동) |
| 상태 | ❌ PDF 6장 세트 자동 생성 미구현 |
| 비고 | **MK 개발팀 영역인지 출하팀 영역인지 양식 확정 필요**. WBS 9번 ↔ 우리 설계 어디에 속할지 명확화 우선 |

### 10. 데일리 리포트 생성

| 항목 | 내용 |
|------|------|
| 종류 | (A) 사장님 일일 보고 (B) 공장 Allocation 메일 — 두 개가 섞임 |
| DB | sales_orders + order_events (당일 변동분 추출) |
| 화면 | /reports/daily (신규 필요) |
| Server Action | generateDailyReport (cron 또는 수동) |
| 자동화 트리거 | 매일 정시 → 당일 변동/신규 오더/출하 상태 집계 → PDF/이메일 |
| 1차 원천 | INT-005 코치오더팀 #3 (Daily Report), INT-005 MK오더팀 #1 (Allocation 메일, 매일 퇴근 전) |
| 상태 | ❌ |
| 비고 | **두 종류 보고서 정의 분리 우선**. CEO 일일 보고는 16번 CEO 대시보드로 흡수 가능 |

### 11. 공장별 오더리스트 생성

| 항목 | 내용 |
|------|------|
| 종류 | (A) STPO 공장 발주서 (B) 일별 공장 오더리스트 (C) 시몬느/풍국 거래명세표 + 출고예정 — 셋이 섞임 |
| (A) STPO | ✅ production_orders + stpo-template.tsx (이미 완료) |
| (B) 일별 오더리스트 | ❌ 유성/씨원/CNS 공장 매일 발송 |
| (C) 시몬느/풍국 | ❌ MK 위클리 → 거래명세표 + 출고예정 자동 (출고팀 #5~#8) |
| 1차 원천 | MKO-003/004 (유성/씨원/CNS), SHP/시몬느·풍국 양식 (Pass C 미수행) |
| 상태 | 🟡 STPO만 완료, B/C 미구현 |

---

## 3단계 (12~15) — AI 자동화

### 12. PO 파일 AI 자동 파싱

| 항목 | 내용 |
|------|------|
| DB | po_files / po_parse_templates / token_dictionary |
| 화면 | /po (수신함) → /po/parse (파싱 결과) |
| AI | Anthropic Claude API (PDF/Excel → 아이템/컬러/수량/단가 추출) |
| 설계 | D06 §3.3 PO 파싱 3단계 |
| 1차 원천 | PO-001~030 (30+ SP별 PO 양식) |
| 상태 | 🟡 라우트와 액션은 있으나 파싱 정확도 미검증 |

### 13. B&S 장부 자동 생성 ★

| 항목 | 내용 |
|------|------|
| DB | buying_selling (11컬럼 + line_type/highlight_color/special_flag/special_note + D04e §4) |
| PDF | bs-template.tsx (결재 3칸 + 11컬럼 + 색상 + G-code 분기) |
| 화면 | /finance/bs (11컬럼 그리드 + 비용 라인 + 색상 토글) |
| Server Action | generateBSFromShipment (TODO) / addCostLine ✓ / updateBsHighlight ✓ |
| 자동화 트리거 | invoices INSERT → buying_selling 자동 INSERT (SHP-003 8필드 매핑) |
| 1차 원천 | SHP-002 양식 / SHP-003 8필드 매핑 / ACC-003 물품대 / INT-005 경리팀 #1 |
| 상태 | ❌ **자동 생성 체인 미구현 — 가장 큰 갭 (INT-005 경리팀 #1)** |

### 14. 물품대 (미수금/미지급금) 관리

| 항목 | 내용 |
|------|------|
| DB | receivables / payables / payments |
| 화면 | /finance/receivables (D09 Screen 09 — **현재 미구현**) |
| Server Action | getReceivables ✓ / registerPayment ❌ |
| 자동화 트리거 | B&S 결재 완료 → receivables 자동 INSERT / 입금 시 자동 status='PAID' |
| 1차 원천 | ACC-003 (물품대 256컬럼) / INT-005 경리팀 #2 |
| 상태 | ❌ DB는 있으나 화면 + 입금 등록 미구현 |

### 15. 칼라 코멘트 AI 자동 분류 ★

| 항목 | 내용 |
|------|------|
| DB | color_trials + color_trial_events + color_trial_comments (D04e §5 신규) |
| 화면 | /development/trials 사이드 패널 (코멘트 스레드는 ✅) |
| AI | LLM (Anthropic) — 이메일 → 한국어 요약 → trial 자동 매칭 |
| 설계 | D09 Screen 11.5 "MK Comment AI 가져오기" |
| 자동화 트리거 | 이메일 붙여넣기 → LLM 분석 (Base/Tonal/Optic + 전체 결과) → ai_summary_kr 자동 채움 |
| 1차 원천 | INT-005 MK개발팀 #2 "MK Comment 자동 정리" / MKD-012 개발차트 PDF (한국어 혼용) |
| 상태 | ❌ **전체 미구현 — INT-005 MK개발팀 #2 핵심 요청** |

---

## 4단계 (16~20) — 통합/이상감지/운영

### 16. 통합 대시보드 구성

| 항목 | 내용 |
|------|------|
| 화면 | /(dashboard) — KPI 4개 카드 + 위험 발송 + 개발 진행률 + 알림 + Activity Feed |
| 설계 | D09 Screen 10 / D05 §8 CEO 대시보드 |
| KPI live | RiskShipmentKpi (미 인증 발송, 개발 진행률) ✅ |
| KPI mock | 마진율 / 납기 준수율 / NC 비율 / ML 소진율 ❌ |
| 1차 원천 | INT-001 (CEO "돈 남는지만"), INT-005 |
| 상태 | 🟡 신규 KPI 2개 live, 기존 4개 mock |

### 17. 개발 이력 통합 조회

| 항목 | 내용 |
|------|------|
| DB | color_trials + color_trial_events + color_standards + test_results + bulk_submissions + fabric_detail_sheets |
| 화면 | /development/trials (사이드 패널 ✅) / /development/trials/[id] (상세 라우트 ❌) |
| 자동화 트리거 | 트라이얼 행 클릭 → 시즌×아이템×컬러 횡단 조회 (관련 오더/테스트/벌크/FDS 링크) |
| 설계 | D09 Screen 11 §11.4 연관 정보 |
| 1차 원천 | INT-005 MK개발팀 #3, MKD-008/012, VNV-002 |
| 상태 | 🟡 사이드 패널만 / **상세 라우트 + 연관 정보 링크 미구현** |

### 18. Projection vs 실오더 비교

| 항목 | 내용 |
|------|------|
| DB | projections / sales_orders |
| 화면 | /reports/projection (미구현 추정) |
| Server Action | compareProjectionVsActual (미구현) |
| 자동화 트리거 | 시즌별 가오더 vs 실 PO 차이 → ML 산출 |
| 1차 원천 | MKO-007 PROJECTION / INT-004 #36 (15컬→10컬 2단계 가공) / INT-001 #3 (빨간=가오더, 검정=실오더) |
| 상태 | ❌ |
| 비고 | **우리 설계에서도 별도 화면 스펙 없음** — D09에 짧게만 언급 |

### 19. 이상 데이터 감지 + 알림

| 항목 | 내용 |
|------|------|
| DB | anomaly_rules (7개 등록 ✅) / anomaly_log / notifications |
| 화면 | /admin/anomaly-rules (규칙 관리) / 헤더 알림 드롭다운 |
| Edge Function | (신규 필요) detect_anomalies (cron 매시간/일) |
| 자동화 트리거 | 단가 ±20% / Cutoff 24h / Tet 영향 / STD too old / Pantone 변경 / STD 미승인 출하 |
| 1차 원천 | INT-005 (전팀 이상치 감지), VNS-017 Tet |
| 상태 | 🟡 규칙 7개 DB 등록 ✅ / **감지 배치 + 알림 발송 ❌** |

### 20. 최소 운영 환경 구성 + 데이터 이관

| 항목 | 내용 |
|------|------|
| 작업 | 현재 엑셀 위클리/STD list/B&S → DB INSERT 일괄 이관 |
| 도구 | xlsx 파서 + 매핑 스크립트 + 검증 |
| 운영 환경 | 어드민 사용자 만들기 + 부서 등록 + 알림 채널 설정 |
| 1차 원천 | (해당 없음 — 운영 절차) |
| 상태 | ❌ |
| 비고 | **우리 설계에 명시 phase 없음** — WBS만 보유. Phase 1 운영 전환 단계로 추가 필요 |

---

## 5단계 (21~24) — 고도화

### 21. 이메일 자동 수신/분류/처리

| 항목 | 내용 |
|------|------|
| 구성 | Gmail API + 자동 분류 (PO/MK Comment/NC/일반) → 해당 모듈로 라우팅 |
| DB | (라우팅 후 각 도메인 테이블) |
| 화면 | /admin/email-rules |
| 1차 원천 | INT-005 MK오더팀 #2 / INT-007 #59 (Gmail 링크 보존) |
| 상태 | 🟡 gmail-client.ts 일부 / **자동 분류 엔진 ❌** |

### 22. 도안 이미지 AI 유사도 검색

| 항목 | 내용 |
|------|------|
| AI | Vision 모델 (CLIP embedding) — 도안 이미지 벡터화 + 유사도 검색 |
| DB | items_design_embeddings (pgvector) |
| 1차 원천 | MKD-017~019 (도안 검색비교) |
| 상태 | ❌ Phase 4 작업 |

### 23. 테스트 결과 PDF 자동 추출

| 항목 | 내용 |
|------|------|
| AI | OCR (Vision 모델) — SGS PDF → 항목별 결과 추출 → test_results INSERT |
| DB | test_results |
| 1차 원천 | COD-012~016 / VNP-001/002 |
| 상태 | ❌ |
| 비고 | **우리 설계에 누락** — D06 §3에 추가 필요 |

### 24. 분판 정보 추출 + 캘린더 알림

| 항목 | 내용 |
|------|------|
| 정의 | "분판" — 색상별 인쇄 분판? 전사지 분판 출고 일정? **명확화 우선** |
| AI | PDF/이미지 → 분판 정보 추출 → Google Calendar API |
| 1차 원천 | (미확인) |
| 상태 | ❌ |
| 비고 | **개념 정의 자체가 불명확** — 사용자에게 무엇인지 확인 후 진행 |

---

## 단계별 진척률 요약

| 단계 | 항목 수 | ✅ 완료 | 🟡 부분 | ❌ 미구현 | 진척률 |
|------|--------|---------|---------|---------|--------|
| 1단계 | 6 | 5 | 1 | 0 | **92%** |
| 2단계 | 5 | 1 | 3 | 1 | **30%** |
| 3단계 | 4 | 0 | 1 | 3 | **12%** |
| 4단계 | 5 | 0 | 4 | 1 | **40%** |
| 5단계 | 4 | 0 | 1 | 3 | **6%** |
| **전체** | **24** | **6** | **10** | **8** | **약 38%** |

---

## 양방향 갭 (WBS ↔ 우리 설계)

### WBS에 명시되어 있으나 우리 설계가 약한 항목

| WBS | 설계 보강 필요 |
|-----|-------------|
| 9 라벨 생성 | MK 개발팀 라벨 vs 출하 라벨 구분, PDF 6장 세트 정의, MKD-010 1차 풀스캔 |
| 10 데일리 리포트 | "사장님 일일 보고 (CEO 대시보드 흡수)" vs "공장 Allocation 메일" 분리 |
| 11 공장별 오더리스트 (일별/거래명세표) | 유성/씨원/CNS 일별 + 시몬느/풍국 거래명세표 양식 1차 풀스캔(Pass C) |
| 18 Projection vs 실오더 비교 | 화면 스펙 D09에 추가 (현재 짧은 언급만) |
| 20 최소 운영 환경 + 데이터 이관 | Phase 1 운영 전환 절차 추가 |
| 23 테스트 결과 PDF 자동 추출 | D06 §3에 OCR 활용 추가 |
| 24 분판 정보 + 캘린더 알림 | **개념 정의 우선** — 무엇인지 사용자 확인 |

### 우리 설계에 있으나 WBS에 명시 안 된 항목

| 우리 설계 | WBS 어디에 포함? |
|---------|---------------|
| STD list 전용 화면 (10컬럼 7,000행) | 17 개발 이력 통합? 별도 항목? |
| 컬러 트라이얼 4단계 + 4사업부 KPI | 17 안에 포함 |
| Vessel Schedule (CUT OFF) + 카톡 입력 | 8 인보이스+PL 인근? 새 항목? |
| Booking Request PDF | 8에 포함 |
| 결재 시스템 (D11) | 모든 결재(STPO/Invoice/B&S/Debit Note) 횡단 — WBS에 없음 |
| 미 인증 발송 KPI / Tet 자동 감지 | 19 이상 감지에 흡수 |
| 16박스 인보이스 / CPS / B/L Consignee / Plan Remark / Tooling Cost | 8에 포함 |
| SP별 행 색상 자동 매핑 | 위클리(5)에 포함 |
| TYPE(HB/FW) 컬럼 분리 | 위클리(5)에 포함, **마이그레이션 작업 필요** |

---

## 권장 다음 작업 순서

WBS와 우리 설계 정합 + 현업 영향도 반영:

### 즉시 (1~2일)
1. **WBS 8번 자동 체인** — invoices/invoice_lines/buying_selling 자동 INSERT 트리거 + UI 4컬럼(B/L Consignee/Plan Remark/Tooling/CM) 노출 + PDF 다운로드 버튼
2. **WBS 13번 B&S 자동 생성** — 8번과 같은 체인의 연장 (가장 큰 자동화 요구)

### 단기 (1주 이내)
3. **WBS 19번 anomaly 감지 배치** — 규칙은 다 등록, Edge Function 1개로 cron 실행
4. **WBS 14번 물품대 화면** — DB 있음, 화면만 만들면 됨
5. **WBS 17번 트라이얼 상세 라우트** — 사이드 패널 → 별도 페이지

### 중기 (2~3주, 사전 정의 필요)
6. **WBS 9번 라벨** — MKD-010 1차 풀스캔 → 6장 양식 확정 → 템플릿
7. **WBS 11번 (B/C)** — 시몬느/풍국 양식 1차 풀스캔(Pass C) → 자동 생성
8. **WBS 10번 데일리 리포트** — CEO 보고 vs Allocation 메일 분리 후 진행
9. **WBS 15번 MK Comment AI** — LLM 프롬프트 + 자동 매칭 로직
10. **WBS 12번 PO AI 파싱 완성** — 30+ SP 양식 학습

### 장기 (1개월 이상)
11. WBS 16번 대시보드 mock→live
12. WBS 18번 Projection 비교
13. WBS 20번 데이터 이관 + 운영 전환
14. WBS 21~24번 5단계 고도화

---

## 결론

- WBS 24개 산출물 중 **약 38%만 완료/부분 완료**
- 가장 큰 갭: **2단계 자동 생성 체인 + 3단계 AI 자동화**
- 사전 정의가 필요한 항목: 라벨(9), 데일리 리포트(10), 공장별 오더리스트(11), 분판(24)
- WBS에 없는 우리 설계의 핵심 사실(PDF 풀스캔 cascade 결과)을 WBS에 반영하지 않으면 추적 누락 위험

이 표를 진척 추적의 단일 원천(single source of truth)으로 사용하고, 새로운 작업 완료 시 본 문서의 상태 컬럼 갱신.
