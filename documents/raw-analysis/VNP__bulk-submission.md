# VNP-006: JAMIE-1ST BULK SUBMISSION STATUS

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/vietnam files/3. PDT TEAM/RELATED TO KR FILE/6. JAMIE-1ST BULK SUBMISSION STATUS... |
| 역할 | **MK 1st Bulk 컬러 제출 상태 추적** — SP19(2018)부터 현재까지 전 시즌 |
| 시트 | MK BULK CHART-1, **MK BULK CHART** (1,191행×25컬럼), EXPLAINATION, STOCK+NEW, REMARK TO MK |
| 담당 | **JAMIE** |

---

## MK BULK CHART 시트 (1,191행)

### 컬럼 구조

| 컬럼 | 내용 |
|------|------|
| SEASON | SP19, RE24-HB, SP24-HB, FA26... |
| SUPPLIER NAME | SOLTO (고정) |
| **MK MATERIAL NAME** | MK SOLTO SAFFIANO PVC 0.6mm 등 |
| COLOR | ACORN, ADMIRAL, NAVY... |
| **PURPOSE** | BULK REFERENCE / BULK CUTTINGS FOR CARRY OVER |
| **COMMENT FROM MK** | OK / (코멘트) |
| TRACKING | NSE #6701426 등 (운송장번호) |
| SENT DATE | 발송일 |
| ETA | 도착 예정일 |

### PURPOSE 유형

| PURPOSE | 의미 |
|---------|------|
| **BULK REFERENCE** | 벌크 기준 샘플 (1차 제출) |
| **BULK CUTTINGS FOR CARRY OVER C** | C/O 컬러 벌크 재단분 |
| **BULK REFERENCE-2ND SUBMISSION** | 2차 제출 (1차 리젝 후) |
| **BULK REFERENCE-3RD SUBMISSION** | 3차 제출 |

→ **1차→2차→3차 제출 추적** = 개발차트(MKD-008)의 트라이얼 차수와 연결

### 데이터 샘플

| SEASON | ITEM | COLOR | PURPOSE | MK COMMENT | SENT | ETA |
|--------|------|-------|---------|-----------|------|-----|
| SP19 | MK SOLTO SAFFIANO PVC 0.6mm | ACORN | BULK REF | OK | 2018-09-04 | 2018-09-07 |
| RE24-HB | MK SOLTO SAFFIANO PVC 0.6mm | DEEP PINK | BULK REF-**2ND** | | | |
| RE24-HB | MK SOLTO SAFFIANO PVC 0.6mm | DEEP PINK | BULK REF-**3RD** | | | |

---

## 발견된 특이사항

### 1. 2018년(SP19)부터 현재까지 1,191행 = **전체 벌크 제출 히스토리!**
- 솔토의 MK 벌크 컬러 제출 7년치 이력
- C/O(Carry Over) 건 + 신규 건 + 재제출 건 전부 포함

### 2. "COMMENT FROM MK" = MK 바이어 피드백
- "OK" = 승인
- 기타 코멘트 = 수정 요청 → 2nd/3rd submission

### 3. NSE = 운송 추적
- NSE #6701426 → MKO-001 위클리의 NSE 코드와 동일

### 4. "Extra 20" 컬럼
- "No need" / "Done" → +20% 추가 제출 여부

---

## ERP 설계 시사점

1. **`bulk_submissions` 테이블**: Season, Item, Color, Purpose(1st/2nd/3rd), MK Comment, Tracking
2. **재제출 추적**: 1st→2nd→3rd → `submission_count` 필드
3. **7년 히스토리**: ERP 마이그레이션 시 이 데이터 활용

---

## 타 파일과의 연결고리
- `MKD__dev-chart-sp27.md` (MKD-008): 트라이얼 차수와 벌크 제출 연결
- `MKD__std-list.md` (MKD-006): MK STD = 이 벌크 제출의 결과
- `VNP__mk-po-detail.md` (VNP-004): STPO → 벌크 연결
