# VNP-013: HENRY-COACH & KS COLOR APPROVAL RECORD

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/vietnam files/3. PDT TEAM/UNRELATED TO KR FILE/13. HENRY-COACH & KS COLOR APPROVAL RECORD... |
| 역할 | **Coach & KS 컬러 승인 기록** — Trial/승인/재제출 이력 |
| 시트 | explain + **1ST BULK VN ITEM** + **MK** |
| 담당 | **HENRY** |
| KR 연동 | Unrelated (VN 자체) |

---

## 컬럼 구조

| 컬럼 | 내용 |
|------|------|
| MATCH ITEM | 아이템 매칭 키 |
| Plan/Season | 계획/시즌 |
| CM No | T-코드 |
| DESCRIPTION | 소재 설명 |
| COLOR | 컬러 |
| **Trial/Detail** | 트라이얼 정보 (승인/리젝 상세) |
| **FL Prd. (sample)** | FULIN 생산 (샘플) |
| **1ST BULK SUBMISSION/** | 1차 벌크 제출 상태 |
| **RESUBMIT** | 재제출 상태 |
| Remarks | 비고 |

---

## 발견된 특이사항

### 1. Trial → 1ST BULK → RESUBMIT = 컬러 승인 파이프라인
```
Trial(트라이얼) → FL Production(FULIN 샘플 생산) → 1ST BULK SUBMISSION → RESUBMIT(재제출)
```
→ VNP-006(Bulk Submission 1,191행)의 상위 관리 파일

### 2. MK 시트도 포함
- Coach&KS + MK 시트 분리
→ 3개 브랜드 컬러 승인을 한 파일에서 관리

### 3. 3행 = 템플릿
- 설명+헤더만 있는 템플릿

---

## 타 파일과의 연결고리
- `VNP__bulk-submission.md` (VNP-006): 1st BULK SUBMISSION 상세
- `VNP__std-card-dist.md` (VNP-012): 승인 → STD 카드 배포
- `VNV__color-approval-seasonal.md` (VNV-001): Dev팀 컬러 승인 (다른 관점)
