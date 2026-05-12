# COO-003: RMPO-Confirm PO (H_T) RMS.xlsx

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/코치 오더/오더 정리관련/RMPO-Confirm PO (H_T) RMS - COACH시스템에서 다운받는 리스트.xlsx |
| 역할 | **코치 RMS(Raw Material System) 원본 다운로드 데이터** |
| 시트 | General Info (메타), Details (53컬럼, 146행) |
| Export time | 2026-03-04 23:59:59 |
| 총 RMPO 건수 | 60건 |

---

## General Info 시트 (다운로드 조건)

| 조건 | 값 |
|------|-----|
| Brand | Coach, Kate Spade |
| FG Production Month | 2023.01 ~ 2026.12 |
| MCG Capacity Type | Leather **제외** (NOT Leather) |
| Line Status | Posted OR SP Amend |

→ **코치+KS 브랜드**, **가죽 외 소재(PVC/PU)**, **확정/수정 상태** PO만 다운로드

---

## Details 시트 컬럼 구조 (53컬럼)

### 기본 정보 (col0~14)
| # | 컬럼명 | 예시 | 내용 |
|---|--------|------|------|
| 0 | FG Production Month | 2026-06-01 | 완제품 생산 예정월 |
| 1 | Created | 2026-03-04 22:50 | PO 생성 시각 |
| 2 | PO Attachment | | PO 첨부파일 유무 |
| 3 | PI Attachment | | PI 첨부파일 유무 |
| 4 | SP Name | CY VINA | SP명 (코치 시스템 표기) |
| 5 | Line No. | 1 | 라인 번호 |
| 6 | Line Status | Posted | PO 상태 |
| 7 | **SP RMPO #** | MPO2083959 | **코치 시스템 PO번호** |
| 8 | SAP Vendor # | 11003466 | SAP 벤더 코드 |
| 9 | **CM Number** | T-41764-01 | **T-코드 (Coach Material)** |
| 10 | Full Color Name | BLACK - 001 | 풀 컬러명 + 코드 |
| 11 | Color Code | 001 | 컬러 코드 |
| 12 | SAP Supplier ID | **219481** | **SOLTO의 SAP ID** |
| 13 | RMS Name | SOLTO INDUSTRIES CO., LTD | 공급자 RMS 표기명 |
| 14 | Brand | Coach | 브랜드 |

### 제품/수량 (col15~22)
| # | 컬럼명 | 내용 |
|---|--------|------|
| 15 | Material Name | 소재명 |
| 16 | UOM | 단위 (mtr 등) |
| 17 | Final Color Approval | 최종 컬러 승인 여부 |
| 18 | QA Status | 품질 승인 상태 |
| 19 | Order Priority | 오더 우선순위 |
| 20 | Open Qty | 미출고 수량 |
| 21 | SP Order Qty | SP 오더 수량 |
| 22 | Estimated Qty | 예상 수량 |

### 날짜 (col23~27)
| # | 컬럼명 | 내용 |
|---|--------|------|
| 23 | SP Orig Req Ex-Factory Date | SP 최초 요청 출고일 |
| 24 | Estimated Ex-Factory Date | 예상 출고일 |
| 25 | RMS Orig Conf Ex-Factory Date | RMS 최초 확정 출고일 |
| 26 | Rev Ex-Factory Date | 수정 출고일 |
| 27 | Current Conf Ex-Factory Date | 현재 확정 출고일 |

### 변경/취소 사유 (col28~32)
| # | 컬럼명 | 내용 |
|---|--------|------|
| 28 | PO Change Reason | PO 변경 사유 |
| 29 | PO Cancel Reason | PO 취소 사유 |
| 30 | Ship Mode | 운송 방식 |
| 31 | Estimated Ship Mode | 예상 운송 방식 |
| 32 | Delay Reason | 지연 사유 |

### 가격 (col33~35)
| # | 컬럼명 | 내용 |
|---|--------|------|
| 33 | Price | 가격 |
| 34 | Currency | 통화 |
| 35 | Actual Price | 실제 가격 |

### 커뮤니케이션 (col36~52)
| # | 컬럼명 | 내용 |
|---|--------|------|
| 36 | Transaction Certificate | 거래 인증서 |
| 37 | SP Comments | SP 코멘트 |
| 38~42 | Attachment/Discussion | 첨부파일/토론 이력 |
| 43 | Has PI Attachment | PI 첨부 여부 |
| 44 | RMS Comments | RMS 시스템 코멘트 |
| 45 | Modified | 수정 일시 |
| 46 | Updated by(User) | 수정자 |
| 51 | Development Status | 개발 상태 |
| 52 | RMPO Doc No. | RMPO 문서 번호 |

---

## 데이터 샘플

| SP | RMPO# | T-코드 | 컬러 | 브랜드 |
|----|-------|--------|------|--------|
| CY VINA | MPO2083959 | T-41764-01 | BLACK - 001 | Coach |
| THAIBINH | 3220147880 | T-79795-88 | DIAGHCREPS BGETAUP - P17548 | Coach |
| PT TBS I | 3220147874 | T-83562-92 | SAND/TAUPE - P24486 | Coach |
| MONTEREY | FS-202603-00364 | T-90671-01 | SIGCTXT DKCHRCOL OP2 - P2 | Coach |

---

## 발견된 특이사항

### 1. SOLTO SAP Supplier ID: 219481
- 코치 시스템에서 솔토는 `219481`로 등록
- 모든 RMPO의 공급자 = SOLTO

### 2. RMPO# 형식이 SP마다 다름
| SP | RMPO# 형식 | 예시 |
|----|-----------|------|
| CY VINA | MPO + 7자리 | MPO2083959 |
| THAIBINH | 10자리 숫자 | 3220147880 |
| MONTEREY | FS-YYYYMM-NNNNN | FS-202603-00364 |

### 3. THAIBINH = 코치 전용 SP
- MK 위클리/업체별 파일에는 없는 SP
- 코치 전용 거래처

### 4. Color Code 2가지 형식
- 3자리 숫자: `001` (BLACK)
- P코드: `P17548`, `P24486`, `P24583`

### 5. 53컬럼 → 위클리 34컬럼 매핑
코치 위클리(COO-001)는 이 53컬럼에서 34개만 추출하여 재구성:
- RMPO# → PO number
- CM Number → CM#
- SP Order Qty → Order Q'ty
- Current Conf Ex-Factory Date → confirmed x-mill
- Price → Factory Price / Base Price

### 6. Line Status 값
- **Posted** = 확정
- **SP Amend** = SP가 수정 요청한 건

---

## ERP 설계 시사점

1. **코치 시스템 자동 연동**: RMPO 53컬럼 → 위클리 34컬럼 자동 매핑 가능
2. **RMPO 변경 추적**: PO Change Reason, PO Cancel Reason, Rev Ex-Factory Date → 변경 이력
3. **QA/Color Approval 상태**: `qa_status`, `color_approval` 필드
4. **5종 날짜**: SP 요청일 / 예상 / RMS 확정 / 수정 / 현재 확정 → 납기 관리 히스토리
5. **Discussion 이력**: RMS 시스템 내 토론/코멘트 → ERP에서 이메일 스레드와 연동?

---

## 타 파일과의 연결고리
- `COO__weekly-main.md` (COO-001): RMPO 53컬럼 → 위클리 34컬럼 변환
- `COO__sp-distribution.md` (COO-002): RMPO 수량 → 업체별 파일의 RMPO 컬럼
- `COO__ai-needs.md` (COO-006): RMPO 다운로드 → 위클리 자동입력 자동화 요청

---

## 🆕 2026-04-29 PDF 풀스캔 (RMPO 보강)

### 분석 결과: 기존 분석 정확 — 신규 발견 소수

RMPO는 코치 RMS 시스템 다운로드 결과물(시스템 export)이라 시각적 포맷 자체가 단조로움 (zebra striping만). 기존 분석의 53컬럼 구조가 PDF와 일치 — 정정 사항 없음.

### 1) ★ Static Criteria(필터 조건) 정확 표기 (1차에 있던 추정 검증)

PDF 첫 페이지에 명시된 필터 표현:
```
Filter Condition: (NOT 1) AND (2 OR 3)
1 MCG Capacity Type: Is One Of Leather
2 Line Status: Is One Of Posted
3 Line Status 2: Is One Of SP Amend
```

→ 의미: **MCG=Leather가 아니면서, Line Status가 Posted 또는 SP Amend**.
→ 기존 추정과 일치. 추가로 "Filter Condition" 표현법 자체가 RMS UI 그대로 export됨 — 자동 매뉴얼 작성에 활용 가능.

### 2) ★ Line No. 최대값 — 12까지 발견

데이터 샘플에서 동일 RMPO에 Line No.가 1~12까지 발견 (예: DLX BAGS 12 Posted). 즉:
- 1개 RMPO에 최대 12개 라인까지 포함 가능
- 라인별로 별도 status (Posted / SP Amend) 가능
- ERP `purchase_order_lines.line_no` INT (1~12+ 가능)

### 3) ★ Created 시각 = UTC+0(?) — 0X시 분포

PDF에서 발견된 Created 시각 패턴:
```
03/02/2026 04:11:00
03/02/2026 04:06:03
03/02/2026 04:02:28
03/02/2026 03:34:26
03/02/2026 02:32:19
03/02/2026 01:34:14
03/02/2026 00:56:23
```

→ 새벽 시간대 집중 = **UTC 기준** 추정 (KST 기준이면 새벽 일괄 작업이라 어색).
→ ERP: RMPO `created_at`은 UTC TIMESTAMP로 저장, KST 변환 표시 (KST 새벽 = UTC 전날 저녁 = 코치 미국 본사 영업시간 종료 후 일괄 export).

### 4) ★ FG Production Month 분포

대부분 06/2026, 07/2026 (FW26 시즌 생산월). 일부 02/2026, 03/2026, 04/2026.
→ FG Production Month = **시즌 자동 매핑 키** (FA26 = 06~08월 / SP27 = 12~02월).
→ ERP: `code_master.SEASON_MAPPING`에 FG month → 시즌 매핑 룰 필요.

### 5) 신규 발견 디테일 (소수)

| # | 항목 | 기존 분석 | PDF 재분석 |
|---|------|---------|-----------|
| 1 | Filter 표현 자체 | "Brand+Production+MCG+Status" 추정 | UI 표현 그대로 "(NOT 1) AND (2 OR 3)" |
| 2 | Line No. 최대값 | 미언급 | 12까지 발견 |
| 3 | Created 시각 분포 | 미언급 | UTC 추정 — 새벽 시간 집중 |
| 4 | FG Production Month → 시즌 | 미언급 | 자동 매핑 룰 필요 |

### 6) ERP 설계 보완 (소폭)

```sql
ALTER TABLE rmpo_imports
  ADD COLUMN filter_expression TEXT,       -- "(NOT 1) AND (2 OR 3)" 원문 보존
  ADD COLUMN created_at_utc    TIMESTAMPTZ; -- UTC 기준 명시

-- code_master에 FG month → 시즌 매핑
INSERT INTO code_master (category, code, label, extra) VALUES
  ('FG_MONTH_TO_SEASON', '06', 'FA (Fall)', '{"months":[6,7,8]}'),
  ('FG_MONTH_TO_SEASON', '12', 'SP (Spring)', '{"months":[12,1,2]}');
```

