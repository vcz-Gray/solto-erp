# VNP-001: HENRY-COACH TEST LIST

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/vietnam files/3. PDT TEAM/RELATED TO KR FILE/1. HENRY-COACH TEST LIST... |
| 역할 | **Coach 1st BULK SGS 테스트 리스트** + 연간 RSL 테스트 이력 |
| 시트 | explain + **1st BULK in SGS** (592행×26컬럼) + **Yearly RSL** (990행×25컬럼) |
| 담당 | **HENRY** |
| KR 연동 | allocation + weekly files 기반 |

---

## explain 시트 — 파일 설명

```
1/ 1ST BULK: Use to track SGS testing status for 1st bulk...
2/ RSL test: Record of yearly RSL testing...
```

### CLARIFICATION (컬럼 설명)
| 컬럼 | 입력 방식 | 내용 |
|------|---------|------|
| CLARIFICATION | Manual input HB or FW | 핸드백/풋웨어 구분 |
| Plan/season | Manual input from allocation | 시즌/계획 |
| CM# / ITEM NAME | Manual input from allocation | T-코드 |
| CM DESCRIPTION | Manual input from allocation | 소재 설명 |
| COLOR | Manual input from allocation | 컬러 |
| SGS tested status | Manual input (Y/N) | SGS 테스트 여부 |
| Date test | Manual input | 테스트 날짜 |
| Test Report received | Manual input (Y/N) | 보고서 수신 여부 |
| **Phenollic Yellowing** | Manual input "Y" | ★ 페놀릭 황변 테스트 |
| Result (P/F) | Manual input (P/F) | 합격/불합격 |
| ECV updated | | ECV 시스템 업데이트 |

---

## 1st BULK in SGS 시트 (592행)

| CLARIF | CM# | CM DESCRIPTION | COLOR | SGS tested | Date | Report | Phenollic | Result |
|--------|-----|-------------|-------|-----------|------|--------|-----------|--------|
| HB | T-75613-21 | 2.95CM SIGTXTRWTCHST | SIGTXTREWTCHSTPGRYBK | Y | 2023-11-14 | Y | | P |
| HB | T-81375-88 | 14.54CM HALFTONE TSS | HTTSSDFLRLSCPTCHK | Y | 2023-07-27 | Y | Y | Pass |

## Yearly RSL 시트 (990행)

| Category | Season | CM# | CM DESCRIPTION | COLOR | Tracking | QTY |
|---------|--------|-----|-------------|-------|---------|-----|
| HB | | T-41764-01 | ALPINA EMBOSS MUSIKA | FADED BLUSH-63384 | | 1M |
| HB | | T-63315-21 | 12CM SIG C THINNER 0.65mm | KHAKI-KHA P1177 | | 1M |

---

## 발견된 특이사항

### 1. **Phenollic Yellowing 테스트**
- 페놀릭 황변 = PVC 원단의 핵심 품질 테스트
- 포장재의 페놀 성분으로 인한 황변 여부
- COD-016(테스트결과정리)에는 없던 **추가 테스트 항목**!

### 2. 1,582행 테스트 이력 (592 + 990)
- 1st BULK SGS: 592행 (2023~현재)
- Yearly RSL: 990행 (연간 테스트)
- **RSL = Restricted Substances List** (제한 물질 목록) 연간 테스트

### 3. "Manual input from allocation"
- allocation 파일에서 수동으로 데이터 가져와야 함
- → ERP 자동화 대상: allocation → 테스트 리스트 자동 입력

### 4. SGS tested = Y/N → Date test → Report received → Result P/F
- 테스트 **파이프라인 상태 추적** 구조

---

## ERP 설계 시사점

1. **`test_tracking` 테이블**: CM#, Color, SGS_tested(Y/N), test_date, report_received, phenollic_yellowing, result(P/F)
2. **RSL 연간 테스트**: `annual_rsl_tests` — 연간 주기 관리
3. **allocation → 테스트 리스트 자동 입력**: KR allocation 업데이트 → VN 테스트 대상 자동 추가

---

## 타 파일과의 연결고리
- `VNP__mk-ks-test-list.md` (VNP-002): MK&KS 테스트 리스트 (동일 구조, 다른 브랜드)
- `COD__test-chart.md` (COD-016): 한국 테스트 정리 차트 (5개 항목) vs VN (Phenollic 추가)
- `COD__sgs-result.md` (COD-012): SGS 테스트 PDF 원본
