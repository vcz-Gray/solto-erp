# 솔토 ERP 재설계 분석 보고서 — 인덱스

> 분석 기준일: 2026-04-14  
> 분석 대상: documents/raw 전체 파일 (약 143개, 10개 카테고리)  
> 목적: 솔토 ERP 완전 재설계를 위한 기반 설계

---

## 분석 문서 목록

| 파일 | 내용 | 상태 |
|------|------|------|
| [00_overview.md](./00_overview.md) | 회사 개요, 팀 구조, 데이터 흐름, 페인포인트, ERP 원칙 | ✅ 완료 |
| [01_business/business-flow.md](./01_business/business-flow.md) | 팀별 상세 워크플로우, 시즌/코드 체계, 가격 구조, 결제 조건 | ✅ 완료 |
| [02_menu/menu-structure.md](./02_menu/menu-structure.md) | 전체 메뉴 구성, 역할별 화면 설계, 구현 Phase별 우선순위 | ✅ 완료 |
| [03_data-model/data-model.md](./03_data-model/data-model.md) | DB 테이블 전체 설계, 인덱스 전략, 설계 결정사항 | ✅ 완료 |
| [03_data-model/master-data.md](./03_data-model/master-data.md) | 마스터 데이터 정의, 아이템 코드 체계, SP 목록, 매핑 전략 | ✅ 완료 |
| [04_ux/ux-principles.md](./04_ux/ux-principles.md) | UX 원칙, 엑셀 경험 유지 전략, 역할별 UI 설계, 컴포넌트 | ✅ 완료 |
| [05_implementation-priority.md](./05_implementation-priority.md) | Phase별 구현 로드맵, KPI, 기술 스택 | ✅ 완료 |

---

## 핵심 요약 (3줄)

1. **위클리 파일이 사실상 ERP** — 6개 팀, 143개 파일이 여기서 파생됨. 이 파일을 DB로 전환하는 것이 ERP의 핵심.

2. **Description 정규화가 0번 인프라** — 동일 원단을 SP마다 다르게 표기하는 문제를 해결해야 모든 자동화가 가능. 마스터 데이터 구축이 코딩보다 먼저.

3. **엑셀처럼 생겨야 성공** — 이전 ERP 도입 실패 원인은 "옵션 과다". 인라인 편집 테이블, 색상 코딩, 탭 구조 등 엑셀 경험을 최대한 유지.

---

## 분석 과정에서 읽은 파일 목록

### 인터뷰 / 설문
- 인터뷰1.txt, 인터뷰2.txt (핵심 업무 인터뷰)
- ERP 설문 - MK오더팀 답변 (03.24).xlsx
- ERP도입을위한기본설문260318 (통합본).xlsx
- AI_도입_필요업무.xlsx
- 솔토 AX추가확인 설문지(통합본).xlsx
- 솔토_AX_1순위_작업_보고.html
- 솔토_AX_파일인덱스_현황분석.html

### MK 오더팀 파일
- 위클리.xlsx, PROJECTION.xlsx, 씨원 오더리스트.xlsm
- 유성 오더리스트.xlsx, 업체별 파일.xlsx, 발주서.xls
- PI.xls, 샘플 인보이스.xls, 샘플 라벨.xlsx
- 각 파일에 대한 설명.xlsx, 사장님 현황보고 파일.xlsx
- Gmail 스크린샷 4종 (신규오더/ALLOCATION/납기/콜아웃)
- 각종 PO장 예시 (20종 이상 PDF/Excel)

### 코치 오더팀 파일
- ORDER 현황보고.xlsx (데일리 보고)
- FY27 FALL 업체별 파일.xlsx (3단 헤더 크로스탭)
- Weekly Production Schedule import template.xlsx (코치 마스터)
- AI 문의.xlsx, COACH 오더수주 AI활용가능 문의.xlsx
- RMPO-Confirm PO.xlsx

### MK/코치 개발팀 파일
- MK 개발팀 AI 적용 가능 업무 정리.xlsx
- PO 분석 자동화 요청 txt, MK Comment 자동정리 txt
- 라벨 자동생성 txt, 개발이력 통합조회 txt, 도안검색 txt

### 베트남팀 파일
- SUMMARY OF VN TEAM'S AI PROJECT.xlsx (마스터 인덱스)
- SALES/PDT/DESIGN/DEV팀 각 AI PROJECT 요약.xlsx
- Coach Shipment File (Step 1).xlsx (52컬럼 출하 추적)
- MK VN Shipment Schedule FALL26.xlsx
- 각 팀별 주요 파일 다수

### 출고팀 파일
- A1 구현을 위한 설명.xlsx (B&S 자동화 매핑 명세)
- 바잉엔셀링 자동화를 위한 위클리 양식.xlsx (32컬럼 위클리 구조)
- 바잉엔셀링 자동화를 위한 바잉엔셀링 양식.xlsx (B&S 구조)

### 경리팀 파일
- BUYING AND SELLING 한국.xlsx, BUYING AND SELLING 베트남.xlsx
- 물품대 복사본.xlsx (입출금 추적 6시트)
- 예시.xlsx (인수인계용)
- 정리법1.png, 정리법2.png (FULIN 정리 방법)

---

## 다음 단계

1. **이 문서들을 기반으로 실제 DB 스키마(SQL) 작성**
2. **마스터 데이터 목록 현업과 검토 후 확정**
3. **Phase 1 화면 와이어프레임 작성**
4. **기술 스택 확정 후 프로젝트 셋업**
