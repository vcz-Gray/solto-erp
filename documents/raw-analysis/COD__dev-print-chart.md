# COD-004: 개발프린트차트.xlsx

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/코치 개발팀/1. 라벨자동생성/개발프린트차트.xlsx |
| 역할 | FALL FY27 PVC 개발 마일스톤 차트 |
| 시트 | COM (101행 × 53컬럼) |

---

## 구조

```
FALL FY27 PVC Development

단계별 일정:
  Proto(outlet) → line opening(BA)(outlet) → DP2(retail) → Line opening/MW(retail)

각 단계별 날짜:
  Print order → MIF → Milestone meeting → LO sample DDD → film → DTP
```

### 핵심 날짜
| 단계 | Print order | MIF | Milestone | LO sample | film | DTP |
|------|-----------|-----|-----------|-----------|------|-----|
| Proto(outlet) | 2025-10-07 | 2025-10-08 | 11/4~11/19 | | 2025-11-25 | 2025-12-02 |
| Line opening(outlet) | 2025-11-07 | 2025-12-30 | 1/30~2/2 | | | |

---

## 발견된 특이사항

### 1. MIF = Material Information Form
- FDS와 유사한 소재 정보 양식
- 각 개발 단계에서 MIF 제출 필요

### 2. Coach 개발 단계 체계
```
Proto → Line Opening → DP2(Design Point 2?) → MW(Market Week?)
```
- MK 개발(MKD-008)보다 정교한 단계 체계

---

## 타 파일과의 연결고리
- `COD__label-coach-p25888.md` (COD-003): 이 차트의 아이템별 라벨
- `MKD__dev-chart-sp27.md` (MKD-008): MK 개발차트 (비교)
