# VNS-000: SUMMARY OF VN TEAM'S AI PROJECT

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/vietnam files/SUMMARY OF VN TEAM'S AI PROJECT-19 MAR 2026-revised.xlsx |
| 역할 | **베트남 5개 팀 전체 AI 프로젝트 SUMMARY** |
| 시트 | SUMMARY-19 MAR 2026 (65행 × 9컬럼) |
| 날짜 | 2026-03-19 |

---

## 전체 구조

| 컬럼 | 내용 |
|------|------|
| PRIORITY | 1~5 (팀 우선순위) |
| HANDLING TEAM | SALES / FINANCIAL / PDT / DESIGN / DEV |
| FILE NO. | 팀 내 파일 번호 |
| UPLOADED FILE NAME | 파일명 |
| RELATED TO KR FILE | 한국 파일 연동 여부 (v=yes, x=no) |
| UNRELATED TO KR FILE | 독립 파일 여부 |

---

## 팀별 파일 수 및 KR 연동 현황

| 우선순위 | 팀 | 파일 수 | KR 연동 | 독립 |
|---------|-----|--------|---------|------|
| 1 | SALES | 16 | 3 (위클리 기반) | 13 |
| 2 | FINANCIAL | 2 | 1 (Eric의 B&S) | 1 (MISA) |
| 3 | PDT | 21 | 12 (부분 연동) | 9 |
| 4 | DESIGN | 8 | 0 | 8 (전부 독립) |
| 5 | DEV | 10 | 3 (부분 연동) | 7 |

---

## 핵심 발견

### 1. KR 연동 vs 독립 구분 = ERP 설계 핵심
- **KR 연동**: 한국 위클리/allocation 파일에서 데이터를 가져와야 함 → 한국↔VN 자동 동기화
- **독립**: VN 자체 데이터 (FULIN 공장 기반) → VN 전용 모듈

### 2. SALES 팀이 최우선(Priority 1)
- 출하/부킹/인보이스 = 매출 직결 업무

### 3. PDT 팀이 가장 많은 파일(21개)
- 테스트/검사/필름/컬러 = 품질 관리의 핵심

### 4. DESIGN 팀 = 전부 독립 (KR과 무관)
- 잉크/DTP/폐기물 = VN 공장 자체 관리

---

## 타 파일과의 연결고리
- `VN__all.md`: 전체 통합 분석
- `VNS__summary-sales.md` (VNS-001): SALES 팀 상세 SUMMARY
- `VNP__summary.md` (VNP-000): PDT 팀 상세 SUMMARY
