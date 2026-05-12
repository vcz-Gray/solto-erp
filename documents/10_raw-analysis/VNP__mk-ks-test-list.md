# VNP-002: HENRY-MK & KS TEST LIST

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/vietnam files/3. PDT TEAM/RELATED TO KR FILE/2. HENRY-MK& KS TEST LIST... |
| 역할 | **MK & KS 테스트 리스트** — 시즌별 + 테스트 타입별 관리 |
| 시트 | explain + SP22/TR22/FA22(시즌별) + **Physical TO MK** + **FW TO MK** + **KS** + **Chemical MK** |
| 담당 | **HENRY** |

---

## 시트 구조

| 시트명 | 내용 |
|--------|------|
| SP22, TR22, FA22 | 시즌별 테스트 이력 (과거) |
| **Physical TO MK** | MK 물리 테스트 → MK에 전달 |
| **FW TO MK** | 풋웨어 물리 테스트 |
| **KS** | Kate Spade 테스트 |
| **Chemical MK** | MK 화학 테스트 |

### 컬럼 구조

```
season | ITEM NAME | COLOR | test type | Test # | Date test | Remarks
```

- "Manual update: items will be input from VN shipment files"
- "test type: CF to Lab" (Confirm to Lab?)

---

## 발견된 특이사항

### 1. Physical / Chemical / FW 분리
- **Physical TO MK**: MK 물리 테스트 (Abrasion, Flex 등)
- **Chemical MK**: MK 화학 테스트 (Phthalate, Formaldehyde 등)
- **FW TO MK**: 풋웨어 전용 테스트
→ COD-016(한국 차트)에서는 한 시트에 통합, VN은 **시트별 분리**

### 2. "TO MK" = MK 본사에 테스트 결과 전달
- Physical **TO** MK → VN에서 테스트 후 MK(뉴욕?)에 보고

### 3. Coach와 별도 파일
- VNP-001: Coach 전용
- VNP-002: **MK + KS 통합** (KS는 Coach와 별도)
→ Coach/MK/KS 3브랜드 테스트 관리 체계: Coach 단독 + MK&KS 통합

---

## ERP 설계 시사점

1. **테스트 타입 분류**: Physical / Chemical / FW → `test_category`
2. **브랜드별 테스트 관리**: Coach(VNP-001) 별도 / MK+KS(VNP-002) 통합

---

## 타 파일과의 연결고리
- `VNP__coach-test-list.md` (VNP-001): Coach 테스트 (별도 관리)
- `COD__test-chart.md` (COD-016): 한국 테스트 차트 구조 비교
