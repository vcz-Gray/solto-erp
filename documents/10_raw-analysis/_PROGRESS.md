# 진행 현황 (세션 재개 기준점)

> 이 파일을 새 세션 시작 시 가장 먼저 읽는다.  
> 어디까지 했는지, 무엇을 해야 하는지 즉시 파악 가능.

---

## 현재 상태

**시작일:** 2026-04-14  
**마지막 업데이트:** 2026-05-26 (INT-011 §4.12 단가 시스템 정정 + Phase 1 코드 완료)  
**1차 진행률:** 205 / 205개 파일 실질 분석 완료 ✅ (INT 11개로 증가)
**2차 진행률:** S01~S08 Synthesis 8개 문서 작성 완료 ✅
**2차 검증:** 전체 완료! ~201개 검증 → **~402건 누락** → synthesis/_GAPS.md에 기록
**2차 갭 반영:** S01~S08 문서에 402건 갭 반영 완료 ✅
  - S01: ~17건 (약어규칙, 솔토아티클#, KS T코드, 물성마스터 등)
  - S02: ~20건 (소요시간, 수량이력, PI상세, PROJECTION, 시즌별파일 등)
  - S03: ~15건 (공장별구조차이, 3자가공, LOT관리, 잉크7색, 인쇄기4대 등)
  - S04: ~20건 (Booking허브, 3자무역상세, PACKING STATUS, 국내원화, VESSEL스케줄 등)
  - S05: ~8건 (마진정의, B&S분류, 미수금자동집계, 리컬러비용 등)
  - S06: ~35건 (Coach 4단계, MK개발규칙, NC 2단계, 테스트파이프라인, 샘플관리 등)
  - S07: ~15건 (CEO원칙, ERP실패이유, UX요구, 엑셀한계, 시스템상세 등)
  - S08: ~8건 (SIMONE/풍국 상세, SP-브랜드 다대다 등)
**3차 ERP 설계:** D01(도메인 모델) 작성 + 역검증 완료 ✅
  - 7개 도메인(Master/Sales/Production/Logistics/Finance/Development/Quality)
  - 25+ 엔티티 정의 (Item, ItemAlias, ColorVariant, BusinessPartner, SalesOrder, ProductionOrder 등)
  - Cross-cutting 4개 (ML/정규화/3자무역/NC)
  - 용어 사전 20+ 항목
  - 역검증: S01~S08 전체 대비 누락 3건 발견 → 즉시 보완 (FDS, dev_stage, VesselSchedule)
**3차 D02:** 프로세스 흐름도 작성 + 역검증 완료 ✅
  - Event Chain 18개 + NC 분기 4개 + ML 분기 5개 = 27 이벤트
  - 5개 경로: Coach / MK / VN출하 / 국내 / 전사지 + 2개 개발 경로 (MK/Coach)
  - 브랜드 분기점 10개 + 합류점 6개 + KR↔VN 경계점 7개 정의
  - D01 전 엔티티(25+) 프로세스 매핑 확인 완료
  - 역검증: D01 보완 1건 (Shipment.shipment_type에 CPS_COMPENSATION 추가)
**3차 D03:** 역할×기능 매트릭스 작성 + 역검증 완료 ✅
  - 18개 역할 정의 (KR 7 + VN 9 + 외부 2)
  - D02 전 이벤트(27개) 역할 배정 확인 완료
  - D01 전 엔티티(25+) CRUD 배정 확인 완료
  - 5개 역할별 메인 화면 시나리오 (MK오더/Coach오더/VN Sales/VN PDT/CEO)
  - 권한 매트릭스: Row-Level(브랜드/지역별) + Column-Level(가격/마진) + 기능별
  - 알림 매핑 10개 유형
**3차 D04:** 논리 데이터 스키마 작성 + 역검증 완료 ✅
  - 40개 테이블 정의 (Master 13 + Sales 2 + Production 5 + Logistics 5 + Finance 5 + Development 5 + Quality 3 + System 2)
  - D01 대비 6개 테이블 신규 추가 (color_variant_aliases, bp_brands, shipment_lines, invoice_lines, payables, fds_cnf_prices)
  - D02 전 상태 전환 DDL 지원 확인
  - D03 CRUD 지원 확인
**3차 D05:** 자동화 로드맵 + CEO 대시보드 작성 + 역검증 완료 ✅
  - Phase 0~4 정의 (마스터→B&S자동→PO파싱→전체워크플로우→AI/OCR)
  - CEO 대시보드 설계 (마진/미수금/출하/ML/NC)
  - KPI 8개 정의
  - D02 전 이벤트 Phase 배정 확인
  - 총 추정: Phase 0~3 = 약 30~42주

**★★★ 3차 ERP 설계 문서 전체 완료! ★★★**
  - D01: 도메인 모델 (7 도메인, 25+ 엔티티, 4 Cross-cutting)
  - D02: 프로세스 흐름도 (27 이벤트, 7 경로, 브랜드 분기/합류)
  - D03: 역할×기능 매트릭스 (18 역할, CRUD, 5 화면, 알림)
  - D04: 논리 데이터 스키마 (**44 테이블** DDL — token_dictionary/po_parse_templates/anomaly 추가)
  - D05: 자동화 로드맵 (Phase 0~4, CEO 대시보드, KPI 8개)
  - **D06: 역검증 + AI 기능 심화** (1차 인터뷰 대비 검증, 기존 SRS 갭 분석, AI 5대 영역, MCP 어시스턴트)
    - INT-001/005 대비 누락 3건 발견 → 즉시 보완 (MK Comment 요약, 통합 조회, 이상 감지)
    - 기존 SRS 대비 갭 4건 (이상감지, 정규화상세, PO파싱상세, 기술아키텍처)
    - AI 5대 영역: ①정규화엔진 ②PO파싱 ③MCP어시스턴트 ④MK코멘트요약 ⑤이상감지
    - D04 보완: token_dictionary, po_parse_templates, anomaly_rules/log, ai_summary_kr, tooling_cost/surcharge 필드
    - **D04a 코드 마스터 통합**: 18개 개별 룩업 → **code_master 1개** (17개 감소, 62→45 테이블)
      - category + code 복합 PK, extra(JSONB)로 카테고리별 추가 데이터
      - D09 Screen 19 코드 관리 화면 업데이트 (좌측 카테고리 사이드바 + 우측 코드)
  - **D10: 내부 로직 + 공통 기능 요구사항** 작성 완료 (**39개 항목**)
    - 인프라 10개: 인증/권한/CSP/CORS/Sentry/Pino로그/캐시/환경변수/Maintenance/Feature Flags
    - 데이터 10개: Zod검증/code_master/이상감지/Audit/Soft Delete/Optimistic Lock/Realtime/채번/환율/Pagination
    - API/응답 5개: 표준응답/에러코드/Error Boundary/Batch/Export
    - UX 7개: Toast(되돌리기)/Notification Dispatcher/Debounce/Keyboard/Undo/Optimistic Update/Skeleton
    - 공통유틸 7개: 통화포맷/날짜타임존/숫자/상대시간/파일검증/i18n/스케줄러
    - 환율: 한국수출입은행 Open API 자동 조회 + 매일 KST 09:30 스케줄 + 실패 시 전일 환율 폴백
    - Soft Delete: deleted_at + RLS 자동필터 (INT-002 "ARCHIVED 삭제 금지" 반영)
    - Feature Flags: Phase별 점진 배포 제어 (AI파싱/코멘트요약/CEO대시보드v2 등)

**★ Phase 0 구현 착수 (2026-04-15):**
  - 기존 코드 아카이브 완료 (75 migrations + 35 actions + 170 pages + 31 components + 9 libs → _archive/)
  - **9개 새 Migration 작성** (52개 테이블 + 104 인덱스 + RLS + Audit 트리거 + 채번 시퀀스)
  - **Shared Types** 5개 (api, auth, code-master, master-data) — **any 타입 0건**
  - **Shared Utils** 3개 (format 7개 포매터, errors 3개 에러 클래스, constants)
  - **Supabase Types** 수동 작성 (Database 타입, 핵심 테이블 Row/Insert/Update + Relationships)
  - **Middleware** 업데이트 (D10 기반: Maintenance Mode, 역할별 라우트 접근, 보안 헤더)
  - **RBAC** getUserContext (D03 역할×브랜드 + 필드 가시성)
  - **Action Wrapper** createAction (인증+권한+에러+감사 자동)
  - **Auth 페이지** 3개 (로그인, 가입=Server Action, 승인대기)
  - **Dashboard** 사이드바(역할별 메뉴 필터) + 메인 페이지
  - 타입 체크: ✅ shared + web 모두 통과

**★ 퍼블리싱 완료 → 현업 역검증 (2026-04-16):**
  - 25개 화면 목업 데이터 기반 퍼블리싱 (빌드 통과, 28페이지)
  - **INT-005 역검증**: 33개 요구 중 ✅ 25(33%), ⚠️ 12(16%), 🔴 38(51%)
  - **MKO-001 위클리 컬럼 검증**: 32컬럼 중 14개만 표시 (44%) → 18개 기본 표시 필요
  - **근본 원인**: 구현 시 D09/D07/D08/1차 문서를 Read로 열어보지 않고 기억에 의존
  - **해결**: CLAUDE.md §3.2 화면별 참조 체인 추가, §1.1 "구현 전 문서 열기" 절대 규칙
  - **D09 보완**: §3.6a "기본 표시 18컬럼 목록" 정리 표 추가

**★ 디자인 리뉴얼 + M1/M2/M3 화면 추가 (2026-04-16~17):**
  - **3개 신규 화면 그룹** 추가: M1(마스터 데이터 4화면), M2(정규화 2화면), M3(라벨 1화면)
  - **디자인 전면 리뉴얼**:
    - Inter 폰트, 다크 사이드바(Lucide 아이콘 30개), card-elevated 유틸리티
    - `erp-table` CSS 컴포넌트 (uppercase 헤더, 제브라 스트라이핑, nowrap)
    - `badge-status` 9색 pill 시스템 (ring-inset 스타일)
    - `erp-input`/`erp-select`/`erp-btn` 폼 컨트롤 통일
  - **재활용 컴포넌트** 4개 아카이브 → 마이그레이션 (data-table, empty-state, confirm-dialog, loading-button)
  - **총 31개 라우트**, TypeScript 통과, 전 라우트 200 OK

**★ Server Action 템플릿 + DB 연결 (2026-04-17):**
  - **Server Action 8개 파일** 생성 (master-data, orders, production, logistics, finance, dev-quality, normalization, admin)
    - 조회 액션 대부분 완성, 생성/수정 액션 템플릿 (TODO 마킹)
  - **리모트 DB 리셋** → D04 migration 9개 적용 (51개 테이블 + code_master 18카테고리 86개 seed)
  - **`supabase gen types` 완료** → 3,407줄 자동 생성 타입, `as unknown as` 단언 전부 제거
  - **useAction 훅** 작성 (로딩/에러/빈 상태 + mock fallback 패턴)
  - **`/master/items` DB 연결 완료** — 레퍼런스 구현 (Server Action → service role client → 실제 DB)
  - `createAction` 래퍼 보완 (public 옵션 → 비인증 접근 지원)

**★ D09 역검증 (2026-04-17):**
  - Screen 01~10 + 11~20 + M1~M3 + N1~N5 전수 검증
  - **필드 완성도 ~55%, 기능 완성도 ~13%** (전 화면 mock 데이터, DB 연결 0→1개)
  - 핵심 갭 TOP 10 식별: 인라인 편집, PO 파싱, PI 위저드, CEO 결재, 필터, 등록 폼, 상세 페이지 등
  - 모든 페이지에 Server Action 존재하나 연결 안 됨 → `/master/items`를 레퍼런스로 패턴 확립

**★ 추가 인터뷰 INT-010 (2026-04-22):**
  - CEO/MK오더팀/코치오더팀 통합 논의에서 **16개 신규·확장 요구** 발견
  - **PO ↔ PI 1:N 관계** — 여러 PO를 하나의 PI로 병합 발행
  - **위클리 3단계 프리셋** — 시스템 기본 → 팀 프리셋 → 개인 프리셋
  - **컬럼 순서 개인 커스터마이징** — 38컬럼 드래그 앤 드롭
  - **VN 개인 커스텀 필드** — 개인별 추가 컬럼 (sales_order_custom_fields 신규 테이블)
  - **컬러 유효성 칩** — 매년 바이어 컨펌 필요, 위클리에 🟢🟡🔴⚪ 상태 표시
  - **단가 다차원 관리** — 같은 PO 내 price_source(NEW/ML/CARRY_OVER/SURCHARGE)별 행 분리
  - **PI 라인 단가 분리** — 단가가 다르면 PI에서도 라인 분리 표시
  - **ML 부족 10m 규칙** — ≤10m 바이어 협의, >10m 추가 생산
  - **위클리 벌크 편집** — 필터 + 체크박스 선택 → 일괄 수정 다이얼로그
  - **실출하일 자동 반영** — 인보이스 기준, 분할 출고 복수 날짜 표시
  - 1차 INT-010 작성, 2차 S01~S05 반영, 3차 D04/D08/D09 스키마·화면 업데이트 완료

**다음:**
  1. **나머지 페이지 DB 연결** — master/items 패턴 따라 순차 전환
  2. **인증 플로우** — 로그인/가입 실제 연결 → public 액션을 인증 필수로 전환
  3. **INT-010 반영 migration 작성** — price_list_items 확장, color_variants 유효성 필드, sales_order_custom_fields 신규
  4. **위클리 고도화** — 프리셋, 컬럼 순서, 벌크 편집, 컬러 칩 (D08/D09 기반)
  5. **등록/수정 폼** — react-hook-form + zod 패턴 확립
  6. **INT-005 미반영 건 보완** — 팀별 요구사항
  4. DB 연동 후 실제 데이터 기반 화면 전환

  - **D09: 화면별 상세 기능 요구사항 정의서** 작성 완료
    - Screen 01: PO 수신함 (Gmail 동기화 + 수동 업로드, 3 API)
    - Screen 02: PO 파싱 상세 (AI OCR + 정규화 3단계 + 학습 피드백, 3 API, 8 에지케이스)
    - Screen 03: 통합 위클리 (38필드 인라인 편집 + 컬럼 커스텀 + Realtime, 3 API)
    - Screen 04: PI 관리 (SP선택 가능 + PENDING 연동 + 이메일 발송, 2 API)
    - Screen 05: STPO 공장 발주 (ML 우선 소진 + 결재, 1 API)
    - Screen 06: 출하 스케줄 (칸반+테이블 뷰 + 자동 부킹 + GW/CBM 자동, 2 API)
    - Screen 07: 인보이스 (K/V/G/0 자동채번 + 법인 자동 결정)
    - Screen 08: B&S (자동 생성 + CEO 결재 + 부가 비용, 2 API)
    - Screen 09: 물품대 (SP별 미수금 + 입금 등록 + 연체 경고, 1 API)
    - Screen 10: CEO 대시보드 (KPI 4개 + 브랜드별 마진 + 드릴다운, 1 API)
    - Screen 11~14: 개발/품질/재고 (요약 정의)
    - Screen 15: AI 어시스턴트 (MCP + Vercel AI SDK)
    - Screen 16~20: 시스템 관리 (요약 정의)
    - Screen 11: 컬러 트라이얼 (MK Comment AI 한국어 요약 플로우, Coach L/DIP 4단계, 3 API)
    - Screen 12: 테스트 결과 (5+1항목 Pass/Fail + OCR 등록 + 위클리 자동연동, 2 API)
    - Screen 13: NC 관리 (2단계 NC + CPS 보상 출하→인보이스 자동생성, 1 API)
    - Screen 14: ML 관리 (시즌종료 ML등록 + 리컬러 요청 + 규칙 자동적용, 2 API)
    - Screen 15: AI 어시스턴트 (MCP 8개 Tool + Vercel AI SDK + 권한별 응답 차이)
    - Screen 16: 사용자 관리 (가입 승인 플로우 + 역할/부서 배정, 1 API)
    - Screen 17: 조직도 (트리/카드/목록 3뷰 + 프로필 상세 + 관리자 편집)
    - Screen 18: 알림 센터 (인앱+이메일+카카오톡 3채널 + 유형별 설정)
    - Screen 19: 코드 관리 (18개 룩업 테이블 CRUD + 사용수 보호)
    - Screen 20: 언어 관리 (인라인 편집 + Excel 가져오기/내보내기 + 새 언어 추가, 2 API)
    - 총 API: **~30개 엔드포인트**
    - 역검증: S01~S08 전 기능 + INT-005 AI 요구사항 전수 확인
    - **KR↔VN 운영 차이 전수 검증 (33항목)**:
      - 오더/위클리: 5항목 ✅ 전부 커버
      - 출하/물류: 8항목 ✅ 전부 커버
      - 정산: 6항목 → 🔴 Debit Note 화면 누락, ⚠️ MISA 연동 미설계
      - 생산/품질: 8항목 → 🔴 PDT Following, DTP/잉크, Backing 화면 누락
      - 개발: 3항목 ✅ 전부 커버
      - 전사지: 3항목 → 🔴 전사지 관리 화면 누락
    - **→ VN 전용 화면 5개 신규 추가 (N1~N5+N6통합)**:
      - N1: 전사지 관리 (5종 수량 + KR↔VN 이송)
      - N2: PDT Following (16,346컬→DB 전환, VN 품질 허브)
      - N3: DTP/잉크 관리 (7색 재고 + 인쇄기 4대 + 벌크 + 폐기물)
      - N4: Backing 재고 (FULIN 938행)
      - N5: Debit Note 관리 (VN→KR 내부비용 4종)
    - **총 화면: 20 + 5 = 25개**, 총 API: ~38개
  - **D07: 위클리 필드 매핑 + 데이터 흐름도** 작성 완료
    - MK 위클리 32컬럼 ↔ DB 매핑 (직접저장 16 + 마스터조회 4 + 자동계산 4 + 다른테이블 8)
    - Coach 위클리 34컬럼 ↔ DB 매핑 (Coach 전용 7필드 식별)
    - PO→위클리→PI→STPO→출하→인보이스→B&S→물품대 8단계 필드 흐름 상세
    - 핵심 12필드 종합표 (96번 복사붙여넣기 → 12번 입력 + 84번 자동 = 87.5% 절감)
    - D04 누락 2건 발견 → 즉시 보완 (tooling_cost, surcharge)
  - **D08: 통합 위클리 설계** 작성 완료
    - MK 32컬 + Coach 34컬 → **통합 38필드** (1개 테이블 + brand 필드)
    - "Coach만/MK만" 컬럼은 사실 전 브랜드 공통 (ML, STPO, 테스트 등)
    - 국내 거래선(시몬느/풍국) = brand='DOMESTIC'으로 동일 구조에 편입
    - 신규 브랜드 = brand ENUM 값 추가만으로 대응
    - 역할별 뷰 6개 (MK오더/Coach오더/국내/VN Sales/CEO/전체)
    - D04 brand ENUM 업데이트: + DOMESTIC + OTHER
    - 마이그레이션: MK 4시트(4,360행) + Coach 2시트(13,781행) → 통합 ~18,000행
  - **D04a: ENUM→룩업 테이블 리팩토링** 작성 완료
    - D04 전체 ~70곳 ENUM 전수 점검
    - 18종 → 룩업 테이블 전환 (brand, material_type, bp_type, payment_terms, nc_code 등)
    - 15종 → ENUM 유지 (상태머신, PASS/FAIL, 요일, M/YD, KR/VN 등)
    - 4종 → ENUM 유지 + 확장 가능성 주석
    - 룩업 테이블 18개 DDL 정의 (lu_brands, lu_material_types, ...)
    - D04 테이블 수: 44 + 18 = **62개**
    - D01/D04 brand ENUM → FK(lu_brands) 변경 반영
**특이 발견:** 
- 발주서 단가($7.25) vs 위클리 Buying($13.02) vs FDS FOB($8.55) = 3가지 단가 관계 미정리
- HS코드 5번째 변형 발견: 5903 10 0000 (샘플 인보이스)

**VNP-007~009, 014 보강에서 추가 발견:**
- VNP-007: ★★★ 리컬러(재염색)=ML 재활용의 실행 메커니즘! 971행 5년치, FULIN이 가능 여부 판단
- VNP-008: ★★ PDT Following=허브파일, **16,346컬럼**(엑셀 한계 도달!), SCRIPT/PU side approval
- VNP-009: VNS-002와 동일 구조 — FULIN 일일 검사 업데이트
- VNP-014: ★★★★★ **공식 HS코드**: PU=39211391/PVC=39211200 (SP별 불일치의 정답!), OLD→NEW CM#(재활용), 1,164행 Coach details

**VNP 보강에서 추가 발견:**
- VNP-001: ★★ Phenollic Yellowing = PVC 핵심 테스트 (COD-016에는 없음), RSL 연간 테스트 990행
- VNP-003: ★★★ NC(Non-Conformance) 1,013행 — KR NC 시트 포함, CPS(보상) 프로세스
- VNP-004: STPO KR→VN→FULIN 발주 프로세스, STOCK 우선 소진→LOT 발주
- VNP-005: ★★ Erica=한국 전사지 담당자, 32개 시트(PVC/PU 날짜별), BLANKET-MONTH PLAN
- VNP-006: ★★ 7년치(2018~) 벌크 제출 1,191행, 1st/2nd/3rd submission 추적

**VNP 사전 스캔에서 발견된 핵심 (개별 보강 시 상세 확인 필요):**
- VNP-000 SUMMARY: PDT팀 cross-reference (Sales/Dev팀과 연결 구조)
- VNP-009(INSPECTION): VNS-002와 동일 구조 — FULIN 일일 검사 업데이트, 649행×52컬
- VNP-011(TC QTY UPDATE): 12,597행×48컬 — **가장 대규모 파일!**
- VNP-014(ITEMS SPEC): ★★★ 1,004행 아이템 스펙 마스터 — OLD/NEW CM#, 재활용 소재, 5개 시트
- VNP-015(MK DEV APPROVAL): 1,104행×16,353컬(!!) — MK 전 시즌 개발 승인 현황
- VNP-007(MK RECOLOR): 971행 — MK 리컬러 이력

**VNF 보강에서 추가 발견:**
- VNF-002: Shipment→B&S 자동 변환 프로세스, 브랜드별 3시트(Coach/MK/KS), Eric=VN B&S 담당
- VNF-003: MISA = VN 회계 소프트웨어 (trial 사용 중), ERP↔MISA 연동 필요

**VNS-010~017 보강에서 추가 발견:**
- VNS-015: VN 인보이스 "WOVEN FABRIC" 품명, FV/MP 포워더, APR PLAN 리마크
- VNS-017: ★★★ SP별 Cut-off+ETD+T/T+포워더 마스터 (25개 포워더!), ETA 자동 계산 근거

**VN 보강에서 발견된 핵심:**
- VNS-001: ★★ 파일 간 cross-reference! Booking(5번)=허브파일(9개 연결)
- VNS-002: ★★★ CMP(T코드+P코드)=Coach 유일식별자, ML use=잔여재고 실데이터, 5명 공유파일
- VNS-003: KS 규모=Coach의 0.8%, KS 전용 6개 추가 컬럼
- VNS-004: ★★★ MK=텍스트 기반(T코드 없음!), 시즌별 별도 파일, Coach↔MK 구조 차이의 실증거
- VNS-005: ★★★★ SP별 Material Code 4체계 확정! FABMKS(풍국)/LFAB(KH)/S-02+TE(D'LUXE)/TPMK(SUPERL), KR↔VN SP명 매핑 테이블
- VNS-006: ★★ Switched B/L(3자무역), HS코드 3번째 변형(560394), Julia=VN 출하담당
- VNS-007: ★★ 원단 두께별 물성 마스터 (0.5~1.15mm별 롤사양/중량/부피)
- VNS-009: ★★★★★ Coach T코드 ↔ MK 아이템명 실제 매핑 테이블!! RPT-001 Description 정규화의 시드 데이터

**PO-020~021 보강에서 발견된 핵심 (추가):**
- PO-020: ★ AWOT Global Logistics = 솔토 고정 항공 포워더, 비정형 이메일 PO, 동일 SP(SIGLO) PO# 2가지 형식
- PO-021: ★★★ PROSPECT FOCUS = Fashion Focus(FMF) 홍콩 법인, 102SO003=솔토 벤더코드, D1/D3D4 배송단계별 별도 PO, 4자 구조(바이어→트레이더→솔토→공장)

---

## 다음 작업

**1차 raw-analysis 완료. 다음 단계:**

**PO 보강 진행중 — PO-006부터 재개:**
1. PO-006~030: 25개 MK PO 양식 파일 열어서 개별 분석 (중국어 컬러, Description 변형, FDS 내장 등 캐치)
2. VNS-000~017: 18개 VN Sales팀 파일 열어서 개별 분석
3. VNF-001~003: 3개
4. VNP-000~021: 22개
5. VND-000~008: 9개
6. VNV-000~010: 11개
7. 이후 2차 레이어(Synthesis) → final ERP 설계 문서

**PO 보강에서 발견된 핵심 (하나씩 열어봐야만 나오는 정보들):**
- PO-001: JS Description 불일치 6종, "COATED TWILL" = 위클리 "MK SIG SM"
- PO-002: JSB vs JSJ 공장코드별 아이템 구성 차이 (DOUBLE SIDED 유무)
- PO-003: PT.QUEEN FOB FUZHOU(중국 경유), $8.55=FDS 가격 일치, MK Reference 블록
- PO-004: POWER LOONG **중국어 컬러명**(银色/黑色/棕色), Description-COLOR 이중표기, "SHINY VERSION C" 신규변형, "SAFFIANO PVC WOVEN" 신규변형
- PO-005: D'LUXE SUPP No.(S-02-0042), FDS 스펙이 Description에 내장, D1/D2/D3 배분, INVOICE NAME "PVC人造革", SOLTO 등록코드 1111061

**⚠️ 주의사항 (다음 세션 담당자에게):**
- 절대 일괄 생성하지 말 것. 파일 하나씩 직접 열어보고 분석할 것.
- 속도보다 품질. 하나의 PO에서도 5개 이상의 신규 발견이 나옴.
- 컨텍스트 부족하면 _PROGRESS.md 업데이트 후 다음 세션으로 넘길 것.

---

## 카테고리별 진행 현황

| 카테고리 | 전체 | 개별문서 작성 | 상태 | 비고 |
|---------|------|------------|------|------|
| INT (인터뷰/설문) | 11 | 11 | ✅ 완료 | 꼼꼼 (INT-011 = 5.20 시연/인터뷰 추가) |
| RPT (분석 보고서) | 2 | 2 | ✅ 완료 | 꼼꼼 |
| MKO (MK 오더) | 17 | 17 | ✅ 완료 | 꼼꼼 |
| COO (코치 오더) | 7 | 7 | ✅ 완료 | 재분석 완료 |
| SHP (출고) | 20 | 20 | ✅ 완료 | 대부분 꼼꼼 |
| ACC (경리) | 6 | 6 | ✅ 완료 | 꼼꼼 |
| PO (각종 PO 양식) | 30 | 0 (+통합) | 🔲 개별문서 필요 | all-formats.md 통합은 있음 |
| MKD (MK 개발) | 19 | **19** | ✅ 완료 | 개별 보강 완료 |
| COD (코치 개발) | 30 | **30** | ✅ 완료 | 개별 보강 완료 |
| VNS (VN Sales) | 18 | **18** | ✅ 완료 | 개별 보강 완료 |
| VNF (VN Financial) | 3 | **3** | ✅ 완료 | 개별 보강 완료 |
| VNP (VN PDT) | 22 | **22** | ✅ 완료 | 개별 보강 완료 |
| VND (VN Design) | 9 | **9** | ✅ 완료 | 개별 보강 완료 |
| VNV (VN Dev) | 11 | **11** | ✅ 완료 | 개별 보강 완료 |

---

## 완료된 문서 목록

| 카테고리 | 문서 |
|---------|------|
| INT | INT__*.md (9개 개별) |
| RPT | RPT__*.md (2개 개별) |
| MKO | MKO__*.md (17개 개별) |
| COO | COO__*.md (7개 개별) |
| SHP | SHP__*.md (20개 개별) |
| ACC | ACC__*.md (6개 개별) |
| PO | PO__all-formats.md (통합 1개) |
| MKD | MKD__*.md (19개 개별) + MKD__all.md (통합) |
| COD | COD__*.md (30개 개별) + COD__all.md (통합) |
| VN | VN__all.md (통합 1개) |

---

## 작업 중 발견된 핵심 이슈

1. **MKD-015(FDS)에서 BOM 코드 C022754 발견** → Description 정규화의 핵심 키
2. **COD-008에서 3자 무역 "ON BEHALF OF" 구조 확인** → FULIN이 SOLTO 명의로 출하
3. **MKD-009 컬러 코멘트**: Base/Tonal Dots/Optic White 3요소별 승인/리젝
4. **COD-003 교차승인**: T-79788-88 ↔ T-82664 교차 승인 관계
5. **MKD-004 PROPERWELL PO**: "MK SIG COATED TWILL-SM" = "MK SIG SM" 동일 제품 (Description 정규화 사례)
6. **INT-011 (2026-05-20 시연)**: 단가 마스터 재설계(유효기간 제거 + raw/base/surcharge/final 4단가), Coach 시몬느 무통보 리바이스 + 자동 반영 금지 가드, 위클리 PO 수신일/요청 납기 분리, PI 법인/개인 뱅크 분기 + Surcharge 표기 모드, 자동매칭 임계 0.80, RMS 53컬럼 직접 업로드 (COO-003 매핑), 한 엑셀 다중 PO 분리, 베트남 영상 데모 트랙, 운영 결제(Vercel/Supabase/OpenRouter/GCP/도메인) — INT-011 §12 매트릭스 R1~R25, §13 갭 G-2026-0520-01~25, §15 RMS 매핑, §16 코드베이스 대응, §17 솔토 요청 자료(자료 10 / 정책 6 / 사용자 4), §18 다음 미팅 아젠다, §19/20 P0~P3 액션

---

## 다음 작업 (2026-05-24 시점) — INT-011 후속

**현재 위치**: 1차(INT-011) 작성 완료 → 2차/3차 반영 + 구현 대기

**2차 (Synthesis) 갱신 대상**
- [ ] `20_synthesis/S01__master-data.md` — 단가 마스터 재설계(유효기간 제거, 서차지 모델) 반영
- [ ] `20_synthesis/S02__order-process.md` — 위클리 컬럼(po_received_date, request_delivery_date) + PO 리바이스 흐름
- [ ] `20_synthesis/S05__finance-bs.md` — 셀링/바잉/공정 단가 분리 합의 미완 상태 기록
- [ ] `20_synthesis/S07__organization-system.md` — 카드/도메인/Gmail 인프라
- [ ] `20_synthesis/_GAPS.md` — G-2026-0520-01 ~ 15 (15건) 추가

**3차 (Design) 갱신 대상**
- [ ] `30_design/D04__logical-schema.md` — price_lists / sales_orders / business_partners 변경
- [ ] `30_design/D06__ai-features.md` — §3.2 임계 0.85→0.80, §3.3 시몬느 양식, §3.X(신규) 리바이스 충돌
- [ ] `30_design/D08__weekly-integration.md` — 신규 컬럼 매핑
- [ ] `30_design/D09__screen-specs.md` — Screen 02(회전/병합/단가입력), Screen 03(다중행색상/PO업데이트), Screen 04(PI 크기/뱅크), Screen 19(단가마스터 컬럼 정리), Screen 신규(가격 히스토리)
- [ ] `30_design/D10__internal-logic.md` — PO 중복검사/충돌 알림

**4차 (구현)** — 문서 동기화 완료 후 진입

---

## 세션 재개 방법

1. 이 파일(_PROGRESS.md) 읽기
2. "다음 작업" 섹션 확인
3. 해당 파일을 **직접 열어서** 개별 분석 문서 작성
4. 완료 후 2차 레이어(Synthesis) 문서 작성 시작

---

## ⚠️ 절대 규칙 (모든 세션에서 반드시 준수)

**1. 병렬 작업 금지**
- Agent 병렬 실행 금지
- Python 스크립트로 일괄 생성 금지
- 한 번에 여러 파일 분석 문서를 스크립트로 만들지 않는다

**2. 하나씩 꼼꼼하게**
- 파일을 직접 연다 → 헤더/데이터를 확인한다 → 특이사항을 캐치한다 → 문서를 작성한다
- 이 순서를 반드시 지킨다
- "빠르게 끝내야 한다"는 유혹에 빠지지 않는다

**3. 왜 이렇게 하는가**
- PO-001: JS Description 불일치 6종 → 파일을 열어봐야 나옴
- PO-004: 중국어 컬러명 → 파일을 열어봐야 나옴
- PO-005: FDS 스펙 내장, D1/D2/D3 배분 → 파일을 열어봐야 나옴
- PO-017: C004715 = MK 바이어 시스템 공통 코드 → 두 파일을 비교해야 나옴
- PO-019: STYLE(완제품 스타일) + FACTORY(봉제공장) 연결 → 파일을 열어봐야 나옴
- VNS-005: SP별 Material Code 4체계 → 파일을 열어봐야 나옴
- VNS-009: Coach↔MK 아이템 매핑 → 파일을 열어봐야 나옴
- **일괄 생성으로는 이 중 단 하나도 발견할 수 없다**

**4. 컨텍스트 부족 시**
- _PROGRESS.md에 정확한 현재 위치를 기록한다
- "다음 시작" 항목을 명확히 남긴다
- 다음 세션에서 이어갈 수 있게 한다
