# VNP-012: HENRY-COACH & KS STD CARD DISTRIBUTION

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/vietnam files/3. PDT TEAM/RELATED TO KR FILE/12. HENRY-COACH & KS STD CARD DISTRIBUTION... |
| 역할 | **컬러 스탠다드 카드 배포 관리** — SP별 STD 카드 발송 추적 |
| 시트 | explain + Coach&KS-new format (8행 × 13컬럼 — 템플릿) |
| 담당 | **HENRY** |

---

## 컬럼 구조

| 컬럼 | 내용 |
|------|------|
| BRAND | KS or Coach |
| SP | SP명 |
| CM | T-코드 |
| DESCRIPTION | 소재 설명 |
| COLOR | 컬러 |
| **TYPE OF STANDARD** | 스탠다드 유형 (여러 종류) |
| REMARK | 특수 요청 |
| **#20** | 20% 추가 (follow actual) |
| **STD CARD** | done/hold 상태 |
| INVOICE | 인보이스 번호 |
| AWB | 항공 운송장 |
| DATE SENT | 발송일 |
| **Attn:** | 수신 담당자 |

---

## 발견된 특이사항

### 1. STD CARD = 물리적 컬러 기준 카드
- SP에 컬러 스탠다드 **실물 카드**를 발송하는 프로세스
- 디지털이 아닌 실물 카드 관리
- done/hold 상태 추적

### 2. TYPE OF STANDARD = 여러 유형
- "There are several types of standard..." → 컬러/소재/두께 등 복수 기준

### 3. #20 = 20% 추가 생산분
- VNP-006(Bulk Submission)의 "Extra 20"과 연결
- 벌크 생산 시 +20% 추가 (불량 대비?)

### 4. 8행 = 템플릿 (실제 데이터는 별도)
- 설명만 있는 템플릿 파일 — 실제 배포 데이터는 운영 중 축적

---

## 타 파일과의 연결고리
- `VNP__color-approval.md` (VNP-013): 컬러 승인 → STD 카드 배포
- `MKD__std-list.md` (MKD-006): 한국 MK STD list
