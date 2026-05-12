# VNP-021: SELENA-VN bulk reference list

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/vietnam files/3. PDT TEAM/UNRELATED TO KR FILE/21. SELENA-VN bulk reference list... |
| 역할 | **VN 벌크 참조 리스트** — 2018년부터 현재까지 벌크 이력 |
| 데이터 | 1,000행 × 37컬럼, 9시트 |
| 담당 | **SELENA** |

---

## 데이터 구조 (첫 시트)

```
2018 DEC PLAN (2018.10.17) FY19 - 4.15 M

T-54919-56 | Softer 1.15mm 10.6cm... | SIGCTEXT BROWN/KAHKI | Factory Price | FOB Price | First Bulk | Blanket Q'ty
```

| 컬럼 | 예시 |
|------|------|
| T-코드 | T-54919-56 |
| Description | Softer 1.15mm 10.6cm SigC... |
| Color | SIGCTEXT BROWN/KAHKI |
| Factory Price | |
| FOB Price | |
| First Bulk | |
| **Blanket Q'ty** | 2,147.6 |

---

## 발견된 특이사항

### 1. 2018년 12월 Plan부터 현재까지 = **8년치 벌크 참조!**
- FY19 (2018) ~ 현재
- 9시트 = 연도/시즌별 분리

### 2. "4.15 M" = FY19 총 수량 4.15 Million meters?
- 시트 제목에 총 수량 표기

### 3. T-코드 + Blanket 수량 = Coach 벌크 기준
- 이 파일이 Coach 벌크의 역사적 기준 데이터

---

## 타 파일과의 연결고리
- `VNP__pdt-following.md` (VNP-008): PDT Following에서 이 참조 데이터 활용
- `COO__sp-distribution.md` (COO-002): Blanket 수량과 연동
- `VNS__coach-shipment.md` (VNS-002): 출하 실적 vs 벌크 참조 비교
