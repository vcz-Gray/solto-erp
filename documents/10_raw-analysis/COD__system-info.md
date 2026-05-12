# COD-005: 시스템 정보.xls

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/코치 개발팀/1. 라벨자동생성/시스템 정보.xls |
| 역할 | Coach RMS(MD Dev. Chart Fabric) 다운로드 데이터 |
| 시트 | General Info (8행 × 2컬럼) |

---

## 내용

```
MD Dev. Chart Fabric RMS
Export time: 2026-02-27 00:43:11

Dynamic Criteria:
  CM Number: *T-79788-88
  Full Color Name: *P25888
```

→ 특정 T-코드(T-79788-88) + P코드(P25888) 조건으로 RMS 데이터 추출
→ COD-003 라벨 파일과 동일 아이템/컬러

---

## ERP 설계 시사점

1. **RMS API 연동**: T-코드+P코드 기준 자동 데이터 추출
2. **라벨용 데이터 원천**: RMS → 라벨 필드 자동 매핑

---

## 타 파일과의 연결고리
- `COD__label-coach-p25888.md` (COD-003): 이 RMS 데이터로 생성된 라벨
- `COO__rmpo.md` (COO-003): 동일 RMS 시스템의 다른 리포트
