# 📚 솔토 ERP 문서 포털

> 최종 업데이트: 2026-05-12 (폴더 재구조 + 4단계 문서 체계 명확화)
> 본 파일이 `documents/` 전체의 진입점입니다.

---

## 📁 폴더 구조 (재구조 후)

```
documents/
├── 00_raw/              ← 원본 엑셀/PDF (data source, gitignore)
├── 00_raw_pdf/          ← 원본 PDF 렌더링본
├── 10_raw-analysis/     ← 1차: 파일별 개별 분석 (212개) — _INDEX.md/_PROGRESS.md/_TEMPLATES.md 포함
├── 20_synthesis/        ← 2차: 주제별 종합 (S01~S08 + _GAPS.md)
├── 25_overview/         ← 별도 시각의 ERP 전체 개요 (00_overview, business-flow, menu, data-model, ux, priority)
├── 30_design/           ← 3차: ERP 설계 (D01~D11, 11개 문서)
├── 40_implementation/   ← 4차: 구현 검증/계획 (IMPL01~IMPL08)
└── 90_archive/          ← 과거 분석/요구사항 문서 (참조용 보관)
```

---

## 🧭 작업 진입점 (역할별)

### 🔍 처음 보는 사람 (전체 파악)
1. **본 파일** (`25_overview/README.md`) — 포털
2. `25_overview/00_overview.md` — 회사·팀·데이터 흐름 개요
3. `25_overview/01_business/business-flow.md` — 팀별 워크플로우
4. `30_design/D01__domain-model.md` — 7도메인 도메인 모델
5. `40_implementation/IMPL08-dev-sessions.md` — 현 작업 상태

### 🛠 구현 시 (★ CLAUDE.md §3.2 참조 체인 필수)
1. **참조 체인** — 화면별로 `D09 → D07/D08 → D04 → S0X → 1차 raw`까지 거슬러 올라간다
2. `10_raw-analysis/_PROGRESS.md` — 세션 재개 시 가장 먼저
3. 해당 화면의 `30_design/D09__screen-specs.md` Screen N
4. `30_design/D04__logical-schema.md` + D04a~e 보강
5. `20_synthesis/S0X` (해당 도메인)
6. `10_raw-analysis/...` 1차 원천 (구체 컬럼/발언 확인)

### 🔧 1차 분석 보강 시
- `10_raw-analysis/_INDEX.md` — 카테고리별 파일 리스트
- `10_raw-analysis/_TEMPLATES.md` — 분석 템플릿

---

## 📑 3차 설계 (30_design) 문서 맵

| 문서 | 내용 | 비고 |
|---|---|---|
| D01 | 도메인 모델 (7도메인 25엔티티) | 시작점 |
| D02 | 프로세스 흐름도 (27 이벤트, 7 경로) | 브랜드 분기/합류 |
| D03 | 역할×기능 (18 역할 매트릭스) | RBAC 근거 |
| D04 | 논리 스키마 (45 테이블) | 기본 DDL |
| D04a | ENUM → 룩업 리팩토링 (code_master 1개 통합) | |
| D04b | Current ERD 스냅샷 | |
| D04c | D04 보완 v2 (color_standards/development_charts 등) | 1차 docs 직참조 |
| D04d | STPO/Invoice 재설계 | |
| D04e | PDF 풀스캔 보강 (color_trials 4단계 등) | |
| D05 | 자동화 로드맵 (Phase 0~4) | |
| D06 | AI 기능 심화 (정규화/PO파싱/Comment AI/이상감지) | ★ MK Comment AI 정답 흐름 (§3.5) |
| D07 | 필드 매핑 (위클리 ↔ DB) | |
| D08 | 통합 위클리 (MK32+Coach34 → 38) | |
| D08e | D08 PDF 풀스캔 보강 | |
| D09 | 화면 스펙 (Screen 01~29) | Screen 25/26 STD/dev-chart |
| D09e | D09 PDF 풀스캔 보강 | |
| D10 | 내부 로직 (39개 공통: 인프라/API/UX/유틸) | feature_flags(§25) 포함 |
| D11 | 결재 시스템 | |

---

## 📊 2차 종합 (20_synthesis) 문서 맵

| 문서 | 도메인 |
|---|---|
| S01 | 마스터 데이터 |
| S02 | 오더 프로세스 (MK/Coach 위클리) |
| S03 | 생산/공장 |
| S04 | 출하/물류 |
| S05 | B&S/정산 |
| S06 | 개발/품질 ★ dual-system 명확화 (§6a) |
| S07 | 조직/시스템 |
| S08 | SP 그룹 |
| _GAPS.md | 1차↔2차↔3차 갭 추적 (402건) |

---

## 🔑 핵심 1차 원천 (10_raw-analysis 자주 참조)

| 문서 | 경로 | 내용 |
|---|---|---|
| INT-001 | `INT__interview1.md` | CEO 원칙, K/V/G 코드 |
| INT-005 | `INT__ai-needs.md` | 6팀 33개 AI/자동화 요구 (★ 모든 화면 검증) |
| INT-006 | `INT__ax-survey.md` | TRIAL NO#, TOILE, 컬러 유효기간 등 |
| MKO-001 | `MKO__weekly.md` | MK 위클리 32컬럼 |
| COO-001 | `COO__weekly-main.md` | Coach 위클리 34컬럼 |
| MKD-006 | `MKD__std-list.md` | ★ MK STD list 14컬럼 (2026-05-12 4컬럼 추가 정정) |
| MKD-007 | `MKD__comment-req.md` | MK Comment AI 요청서 |
| MKD-008/012 | `MKD__dev-chart-*.md` | MK 개발차트 15컬럼 |
| MKD-009 | `MKD__color-comment-example.md` | 코멘트 실물 사진 |
| MKD-010 | `MKD__label-req.md` | 라벨 자동생성 요청 |
| MKD-011 | `MKD__mkt-ref-fa26.md` | MK MKT REF 라벨 양식 (6장) |
| MKD-014 | `MKD__dev-history-req.md` | 통합 조회(Dossier) 요청 |
| COD-001 | `COD__ai-needs.md` | Coach 개발팀 7요구 |
| COD-002/003 | `COD__label-*.md` | Coach/KS 라벨 양식 |
| COD-004 | `COD__dev-print-chart.md` | Coach 4단계 (Proto/LO/DP2/MW) |
| COD-006/007 | `COD__sample-*.md` | Coach 샘플 + 시즌 재고 |
| SHP-002 | `SHP__bs-format.md` | B&S 양식 |
| SHP-003 | `SHP__a1-spec.md` | B&S 8필드 매핑 |
| VNS-017 | `VNS__cutoff-details.md` | 25포워더 CUT OFF |
| VNV-002 | `VNV__solid-color-approval.md` | FULIN Jay L/DIP |
| VNP-006 | `VNP__bulk-submission.md` | 벌크 제출 7년치 |
| VNP-012 | `VNP__std-card-dist.md` | STD Card 배포 (HENRY) |
| VNP-013 | `VNP__color-approval.md` | Coach Trial→Bulk→Resubmit |

---

## 🚨 진행 중 주요 이슈 (2026-05-12 시점)

자세한 내용은 각 문서의 "2026-05-12" 마킹된 섹션 참조.

| # | 이슈 | 영향 | 위치 |
|---|---|---|---|
| 1 | MKD-006 STD list **4컬럼 누락** (스탠다드 공장전달/Extra cutting/추가코멘트/STD 위치) | DB + 화면 | `MKD__std-list.md §8a`, `D04c §1.1`, `D09 Screen 25` |
| 2 | MK 개발은 **시스템 A(development_*)** 사용, Coach는 시스템 B(color_trials) | 데이터 라우팅 | `S06 §6a`, `D06 §3.5` |
| 3 | MK Comment AI는 **Gmail 인입 → 자동 매칭 → development_trials INSERT** 흐름. paste UI는 폴백 | 자동화 핵심 | `D06 §3.5`, `S06 §6a.3` |
| 4 | STD Card 배포(VNP-012)는 **Screen 11(trials)** 내부 sub-view (NOT std-list) | 화면 배치 | `D09 §3217` |
| 5 | 개발차트 화면은 **카테고리 그룹핑 + 4단계 색상 행 + Inbox sub-view** 필요 | UI 구조 | `D09 Screen 26`, `MKD-012` |

---

## 📜 작업 절차 (CLAUDE.md §1 절대 규칙)

1. **문서 → 코드** (기억 X) — 구현 전 반드시 Read 도구로 해당 문서 열기
2. **3차 → 2차 → 1차** 참조 체인 거슬러 올라가기
3. **사이드바 신규 항목 추가 금지** — 기능은 기존 화면의 탭/사이드패널/컨텍스트 메뉴로 흡수
4. **세션마다 역검증** — ① 1차 ↔ 구현, ② D09/D04 ↔ 구현
5. **destructive 작업 사전 컨펌** — git push / 라이브 DB 마이그레이션 / 시드 INSERT

---

## 🗄️ 90_archive 내용 (참조용)

- `analysis/` — 초기 분석 문서 (process/, 팀별 분석, 통합보고서 등)
- `requirements-status.md` (2026-03-17) — 옛 요구사항 추적
- `솔토_ERP_구현검증_및_보완필요사항.md` (2026-03-10)
- `솔토_ERP_마스터_요구사항_및_구현현황.md` (2026-03-10)

→ **현재 작업의 정답은 1차/2차/3차/4차 (10→20→30→40)에 있음.** 아카이브는 히스토리 추적용.

---

## 📋 25_overview (본 폴더) 내부 문서

본 폴더는 1차→3차와 별개로 **다른 시각의 ERP 전체 개요**를 정리한 곳:

| 파일 | 내용 |
|------|------|
| [00_overview.md](./00_overview.md) | 회사·팀·데이터 흐름·페인포인트·ERP 원칙 |
| [01_business/business-flow.md](./01_business/business-flow.md) | 팀별 상세 워크플로우, 시즌/코드, 가격, 결제 |
| [02_menu/menu-structure.md](./02_menu/menu-structure.md) | 전체 메뉴, 역할별 화면, Phase 우선순위 |
| [03_data-model/data-model.md](./03_data-model/data-model.md) | DB 테이블 전체 설계 |
| [03_data-model/master-data.md](./03_data-model/master-data.md) | 마스터 데이터 정의 |
| [04_ux/ux-principles.md](./04_ux/ux-principles.md) | UX 원칙, 엑셀 경험 유지 |
| [05_implementation-priority.md](./05_implementation-priority.md) | Phase 로드맵, KPI, 기술 스택 |
| [SOLTO_ERP_통합설계보고서.md](./SOLTO_ERP_통합설계보고서.md) | 통합 설계 보고서 |
