# COD-016: 테스트결과정리차트.xlsx

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/코치 개발팀/5. 테스트 관련/테스트결과정리차트.xlsx |
| 역할 | **테스트 결과 정리 마스터** — SGS/공장 테스트 → 아이템별 Pass/Fail 집계 |
| 데이터 | 90행 × 18컬럼 |

---

## 컬럼 구조 (2행 헤더)

### Row 1 (기본 정보)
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

### Row 2 (테스트 항목)
| 컬럼 | 내용 |
|------|------|
| **Abrasion Taber** | 마모(Taber) 테스트 |
| **Bally Flex** | 굴곡(Bally) 테스트 |
| **Tong Tear** | 인열 테스트 |
| **Color fastness Crocking** | 색상 견뢰도 (마찰) |
| **Color Fastness Water** | 색상 견뢰도 (물) |

→ 각 항목: **PASS** 또는 **FAIL**

---

## 데이터 샘플

| Brand | CM# | Color | Trial | Request | Issue | Abrasion | Bally | Tong | Crocking | Water |
|-------|-----|-------|-------|---------|-------|----------|-------|------|----------|-------|
| KS | T-XXXXX-88 | etc. | | 2024-01-01 | 2024-01-10 | PASS | FAIL | PASS | PASS | PASS |

---

## 발견된 특이사항

### 1. 5개 테스트 항목 확정
- Abrasion Taber, Bally Flex, Tong Tear, Color Fastness(Crocking), Color Fastness(Water)
- → 위클리의 PHYSICAL TEST / CHEMICAL TEST = 이 5개 항목의 종합

### 2. Trial 연동
- 트라이얼 차수별 테스트 → 개발차트(MKD-008)의 ETD와 연결

### 3. Request → Issue 소요시간
- 테스트 요청 → 발행 = 약 9일 (2024-01-01 → 01-10)

---

## ERP 설계 시사점

1. **`test_results` 테이블**: CM#, Color, Brand, Trial, 5개 항목별 Pass/Fail
2. **위클리 연동**: 전체 PASS → PHYSICAL TEST = PASS, 하나라도 FAIL → FAIL

---

## 타 파일과의 연결고리
- `COD__sgs-result.md` (COD-012): SGS 원본 PDF → 이 차트에 정리
- `COD__factory-test1.md` (COD-013): FULIN 원본 → 이 차트에 정리
- `MKO__weekly.md` (MKO-001): PHYSICAL/CHEMICAL TEST 컬럼과 연동
