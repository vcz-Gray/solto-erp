# MKD-011: FA'26 MAINLINE&CUTUP MKT REF.xlsx

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/MK 개발팀/3. 라벨 자동 생성/FA'26 MAINLINE&CUTUP MKT REF 25.12.12.xlsx |
| 역할 | NY 발송용 MKT Reference 라벨 양식 |
| 시트 | TEMPLATE C (48행 × 20컬럼) |
| 날짜 | 2025-12-12 |

---

## 라벨 구조

```
MICHAEL MICHAEL KORS
PRODUCTION COLOR APPROVAL
                            MARKET    COLOR SUBMIT    EXTRA CUTTINGS
                            DATE: 2025-12-12

SEASON:    FALL'26 MAINLINE HB&FTW&MEN'S
MATERIAL:  MK SIG SEMI LUX SM
COLOR:     MOSS/LT SAGE
COMMENTS:  Market Sample Reference for...

SUBMIT
      1ST     2ND     3RD     4th
(빈칸 — 트라이얼 차수별 기록 공간)
```

→ MKD-009의 실물 사진과 동일한 양식의 엑셀 템플릿

---

## 핵심 필드

| 필드 | 내용 | 자동 채움 가능 여부 |
|------|------|----------------|
| SEASON | FALL'26 MAINLINE HB&FTW&MEN'S | 개발차트에서 가져오기 ✅ |
| MATERIAL | MK SIG SEMI LUX SM | 개발차트에서 ✅ |
| COLOR | MOSS/LT SAGE | 개발차트에서 ✅ |
| COMMENTS | Market Sample Reference... | 자동 생성 가능 ✅ |
| DATE | 2025-12-12 | 발송일 자동 ✅ |
| SUBMIT 1ST~4th | 트라이얼 기록 | 수기 (NY에서 작성) |

→ **5/6 필드가 개발차트에서 자동 채움 가능** (INT-004 확인)

---

## ERP 설계 시사점

1. **라벨 자동생성**: 개발차트 → 이 양식 필드 자동 매핑
2. **6장 출력**: 한 시트에 6개 라벨 → 인쇄 레이아웃 자동 배치

---

## 타 파일과의 연결고리
- `MKD__label-req.md` (MKD-010): 이 파일 사용 설명
- `MKD__dev-chart-sp27.md` (MKD-008): 원천 데이터
- `MKD__color-comment-example.md` (MKD-009): 이 양식의 실물 출력본
- `MKO__sample-label.md` (MKO-010): 오더팀 라벨 (다른 양식)
