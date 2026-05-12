# COO-004: ORDER 현황보고.xlsx

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/코치 오더/데일리 보고관련/ORDER 현황보고 - 매일 사장님 및 VN 공장에 보내는 당일 들어온 수량 보고파일.xlsx |
| 역할 | **코치 일일 CEO + VN 공장 보고** — 당일 수주 현황 |
| 시트 | Sheet1 (625행 × 43컬럼), Sheet2 |
| 성격 | MKO-008(MK CEO 보고)의 코치 버전 — 구조 훨씬 복잡 |

---

## 전체 레이아웃

### 좌측 (col1~7): 당일 오더 상세

```
col1: SP명 (코치 시스템 표기)
col2: PO# (RMPO번호)
col3: T-코드 (CM#)
col4: 컬러 + P코드
col5: Description
col6: 수량(m)
col7: Plan 정보 (FY+시즌+Plan단계)
```

### 우측 상단 (col8~9): 운영 메모
- VN CS / KR CS (컬러 스탠다드)
- 변동 메시지: `** COACH 변동 없습니다 **`, `** No orders received today. **`

### 우측 중단 (col13~14): 시즌별 누적 합계
- Coach FY27 9.1 June firm & 10.1 July LLT: 131,346m
- Coach FY26 Q4 PBM 3: 2,235m
- Coach FY27 10.1 July LLT: 1,246m

---

## 섹션 구조 (20+ 카테고리)

좌측에 `< ... >` 형식으로 구분된 섹션 목록:

### 코치 FY26 (현재)
| 섹션 | 내용 |
|------|------|
| FY26 12.1 Sep & 1.1 Oct & 2.1 Nov - Green Lantern | FY26 3분기 |
| FY26 10.1 July firm & 11.1 Aug LLT & firm | |
| FY26 12.1 Sep LLT / Sep firm & 1.1 Oct LLT | |
| FY26 3.1 Dec & 4.1 Jan & 5.1 Feb - Green Lantern | FY26 2분기 |
| FY26 3.1 Dec DCR / LLT / firm | |
| FY26 2.1 Nov - NAO Chase | |
| FY26 6.1 Mar & 7.1 Apr & 8.1 May - Green Lantern | FY26 1분기 |
| FY26 6.1 Mar LLT / firm | |
| FY26 7.1 Apr firm & 8.1 May LLT & firm | |

### 코치 FY27 (다음)
| 섹션 | 내용 |
|------|------|
| FY27 9.1 June Prelim | 예비 |
| FY27 9.1 June - Green Lantern | |
| FY27 9.1 June LLT | Long Lead Time |
| FY27 10.1 July LLT | |
| FY27 9.1 June firm & 10.1 July LLT | 확정 |

### 기타 브랜드/카테고리
| 섹션 | 내용 |
|------|------|
| IPHONE | 아이폰 케이스 (col3 위치) |
| Kate Spade | 케이트 스페이드 브랜드 (col4) |
| Kate Spade Cancel | KS 취소 건 |
| FY26 Q4 PBM 3 | Q4 PBM (col3) |
| MARC JACOBS | 마크 제이콥스 (col6) |
| TUMI | 투미 (col6) |
| DEVELOPMENT | 개발 관련 (col6) |
| Coach - Footwear | 코치 풋웨어 (별도 섹션) |

### Cancel 섹션
- 각 Plan 섹션마다 대응하는 Cancel 섹션 존재 (col2)
- `< FY27 9.1 June firm & 10.1 July LLT Cancel >`

---

## 데이터 컬럼 상세 (오더 행)

| 컬럼 | 예시 | 내용 |
|------|------|------|
| SP | TBS INDO (TBS GROU) | SP명 |
| PO# | 3220147777 | RMPO 번호 |
| T-코드 | T-83562-92 | Coach Material Code |
| 컬러 | SAND/TAUPE - P24486 | 풀 컬러 + P코드 |
| Description | 10.6cm Sig C Luxe Peb Emb Soft | 소재 상세 |
| QTY | 26 | 수량(m) |
| Plan | FY26 SUMMER - 6/1 MAR Firm Plan | FY+시즌+Plan단계 |

---

## 발견된 특이사항

### 1. "Green Lantern" = 코치 내부 프로젝트명?
- `< FY26 12.1 Sep & 1.1 Oct & 2.1 Nov - Green Lantern >`
- 복수 시즌 묶음 프로젝트에 코드명 부여

### 2. "NAO Chase" = 긴급 추가 오더
- `< FY26 2.1 Nov - NAO Chase >` — NAO = 긴급 추가 오더 타입

### 3. "DCR" = Design Change Request?
- `< FY26 3.1 Dec DCR >` — 디자인 변경 요청 건

### 4. Coach Footwear = STELLA-GOLDEN STAR (BRAND O)
- 코치 풋웨어 SP = STELLA-GOLDEN STAR
- PO#: TPPOGD26030072~74 형식
- T-코드: T-85558-88 (풋웨어 전용)

### 5. Transfer from/to 메모
- `** Transfer from **: Coach FY27 9.1 June firm`
- 시즌 간 수량 이전 추적

### 6. 변동 없는 날도 기록
- `** COACH 변동 없습니다 **`
- `** MK 변동 없습니다 **` 
- `** No orders received today. **`
→ 매일 발송하는 보고서이므로 변동 없어도 "없음" 표기

### 7. MK CEO 보고서보다 훨씬 정교
- MK: 단순 피벗 (SP별 수량)
- 코치: 20+ Plan 단계 × 복수 브랜드 × Cancel 추적 × Transfer 이력

---

## ERP 설계 시사점

1. **CEO 대시보드 — 코치 버전**: 
   - 20+ Plan 단계별 당일 오더 + Cancel 별도 추적
   - 복수 브랜드(Coach/KS/MARC JACOBS/TUMI/IPHONE) 통합

2. **Plan 단계 코드 확장**: Green Lantern, NAO Chase, DCR 등 → `plan_type` ENUM

3. **Cancel 추적**: 각 Plan별 Cancel 건 별도 관리 → `is_cancelled` + `cancel_date`

4. **Transfer 이력**: 시즌간 수량 이전 → `order_transfers` 테이블

5. **변동 없음 기록**: 매일 보고서 생성 (변동 유무 관계없이) → 일일 스냅샷

---

## 타 파일과의 연결고리
- `MKO__ceo-report.md` (MKO-008): MK CEO 보고 (단순 구조와 비교)
- `COO__weekly-main.md` (COO-001): 위클리 원천 데이터
- `COO__ai-inquiry.md` (COO-007): "Allocation mail" 프로세스 설명
- `COO__rmpo.md` (COO-003): RMPO 원본 → 이 보고서의 PO# 원천
