# COD-012: SGS 테스트 결과.pdf

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/코치 개발팀/5. 테스트 관련/SGS 테스트 결과.pdf |
| 형식 | SGS 공인 테스트 결과 보고서 (PDF 2페이지) |
| Report No. | VNSL2405017768TX |
| 날짜 | 2024-06-06 |

---

## 내용

### 테스트 대상
- **Client**: SOLTO INDUSTRIES CO LTD
- **Sample**: 10.6cm Sig C Smooth Patent PVC **T-77156-14**
- **Description**: 10.6CM Sig C Brown (Shell, PVC)

### SGS = 국제 검사/인증 기관
- SGS S.A. (스위스 본사)
- 베트남 SGS 지사에서 수행 (VNSL = Vietnam SGS Lab)

---

## 발견된 특이사항

### 1. T-코드 기반 테스트
- T-77156-14 = Coach Material Code
- 테스트 결과가 T-코드에 연결됨

### 2. OCR 파싱 대상
- 테스트 항목별 Pass/Fail 결과 → 구조화된 테이블로 파싱 필요
- Phase 3 과제

---

## ERP 설계 시사점

1. **`test_results` 테이블**: Report#, CM#, 날짜, 기관(SGS), 항목별 Pass/Fail
2. **PDF OCR**: SGS 보고서 → 테이블 자동 추출

---

## 타 파일과의 연결고리
- `COD__test-chart.md` (COD-016): 테스트 결과 정리 차트에 반영
- `COD__factory-test1.md` (COD-013): FULIN 자체 테스트 (SGS와 별도)
