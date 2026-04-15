# COD-001~030: 코치 개발팀 전체 분석 (30개 파일)

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/코치 개발팀/ |
| 폴더 | 5개 (라벨생성/자료정리/포토샵/인보이스/테스트) |
| 파일 수 | 31개 (xlsx/xls/pdf/docx 혼합) |
| 역할 | Coach/KS 제품 개발 라벨, 샘플 관리, 필름 관리, 테스트 결과 |

---

## 폴더별 핵심 파일 분석

### 1. 라벨 자동 생성 (COD-002~005)

#### COD-004 개발프린트차트 (101행 × 53컬럼)
```
FALL FY27 PVC Development

단계: Proto(outlet) → line opening(BA)(outlet) → DP2(retail) → Line opening/MW(retail)
날짜: Print order → MIF → Milestone meeting → LO sample DDD → film → DTP
```
→ 시즌별 개발 마일스톤 + 각 단계별 날짜 관리

#### COD-005 시스템 정보 (RMS 다운로드)
```
MD Dev. Chart Fabric RMS
Export time: 2026-02-27 00:43:11
CM Number: *T-79788-88
Full Color Name: *P25888
```
→ 코치 RMS에서 특정 T-코드+P코드 조건으로 추출한 개발 차트 데이터

#### COD-002, COD-003: 라벨 파일 (KS/Coach)
- KS용: HB TEXTURED SPADE FLOWER P24840
- Coach용: T-79788-88 P25888

### 2. 자료 정리 자동화 (COD-006~007, COD-017~030)

#### COD-006 샘플오더정리파일 (726행 × 26컬럼) ★핵심

| 컬럼 | 예시 | 내용 |
|------|------|------|
| I/O | 2025-05-30 | 입/출고 날짜 |
| ETD | 2025-06-03 | 출고 예정일 |
| SP NAME | TBS | SP명 |
| PO | 3220134918 | PO번호 |
| SR NO | SR0055098 | SR(Sample Request) 번호 |
| DONE ALLOCATION | DONE | 배분 완료 여부 |
| Update ECV | | ECV 시스템 업데이트 |
| **CM#** | T-82664-88 | T-코드 |
| ITEM NAME | 10.6cm Lghtwght PVC | 아이템명 |
| COLOR FULL NAME | SIGCTEXT BROWN/KAHKI | 풀 컬러명 |
| SEASON | LO SPFY26 | 시즌+단계 |
| PO-CODE | PS4BD1055-2 | PO 코드 |

#### COD-007 시즌별 샘플 오더 재고 차트
- 시즌별 샘플 사용량/잔량 추적

#### COD-017~030: 각 업체별 PO (14개 PDF/XLS)
- YAMANI, THAIBINH, CY VINA, SUPERL, PUNGKOOK, STELLA, THE WELL 등
- 코치 개발팀이 수신하는 SP별 PO 양식 모음
- PO__all-formats.md(MK PO)와 유사하지만 코치 전용

### 3. 포토샵 정보 자동화 (PSD 제외)
- PSD 파일 = 전사지 분판/도수 정보
- PSD 메타데이터 파싱 과제 (Phase 3)

### 4. 인보이스 자동화 (COD-008~011)

#### VN 샘플 발송
- COD-008: ST-26-V187 UNIVERSAL Invoice (베트남 샘플 인보이스)
- COD-009: ST-26-V187 UNIVERSAL PL (패킹리스트 PDF)

#### 필름 발송
- COD-010: ST-26-0220 FULIN PP FILM 400M (소량 필름 인보이스)
- COD-011: 필름발송 아이템리스트 (발송 대상 아이템 목록)

### 5. 테스트 관련 (COD-012~016)

#### COD-016 테스트결과정리차트 (90행 × 18컬럼) ★핵심

| 컬럼 | 내용 |
|------|------|
| Brand | KS / Coach |
| Season | 시즌 |
| Intro | 도입 단계 |
| CM# | T-코드 |
| Print name | 프린트명 |
| Color | 컬러 |
| SR# | Sample Request 번호 |
| Trial | 트라이얼 차수 |
| Test request date | 테스트 요청일 |
| Test issue date | 테스트 발행일 |
| **Test result** | 항목별 Pass/Fail |

**테스트 결과 항목:**
- Abrasion Taber (마모)
- Bally Flex (굴곡)
- (기타 물리/화학 테스트 항목)

#### COD-012~015: SGS / 공장 테스트 결과 (PDF)
- SGS = 국제 인증 기관 테스트
- 공장 테스트 = 생산 전 자체 테스트
- **OCR 파싱 과제**: PDF → 항목별 Pass/Fail 자동 추출

---

## 발견된 특이사항

### 1. SR번호 (Sample Request) 체계
- SR0055098 → 코치 시스템 샘플 요청 번호
- PO-CODE: PS4BD1055-2 → 코치 내부 코드

### 2. "Update ECV" 컬럼
- COD-006에서 ECV 업데이트 여부 추적
- ECV = 코치 시스템 (COO-006에서 확인)

### 3. 테스트 항목 다수
- Abrasion Taber, Bally Flex + (화학 테스트: Phthalate, Formaldehyde 등)
- SGS PDF에서 자동 추출 필요

### 4. Coach PO 14개 = MK PO와 다른 SP 세트
- YAMANI, THAIBINH, CY VINA 등 = 코치 전용 SP
- MK PO 양식(PO-001~030)과 별도 관리 필요

---

## ERP 설계 시사점

1. **`sample_requests` 테이블**: SR#, CM#, Color, Season, PO-CODE, SP
2. **`test_results` 테이블**: CM#, Color, Trial#, 항목별 Pass/Fail, 날짜
3. **SGS PDF 파싱**: OCR → 항목별 결과 자동 추출 (Phase 3)
4. **라벨 자동생성**: T-코드 + P코드 → 라벨 양식 자동 채움
5. **샘플 재고**: 시즌별 사용량/잔량 → `sample_inventory` 테이블

---

## 타 파일과의 연결고리
- `MKD__all.md`: MK 개발팀 (유사 구조, 다른 브랜드)
- `COO__weekly-main.md` (COO-001): T-코드, P코드 원천
- `COO__rmpo.md` (COO-003): RMPO 원본 → 개발팀 PO 연결
- `SHP__invoice-film-fulin.md` (SHP-019): FULIN 인보이스 구조 비교
