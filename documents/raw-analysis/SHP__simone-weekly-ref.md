# SHP-014: MK Bulk order weekly (시몬느 거래명세표용).xlsx

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/출고/5. 시몬느 거래명세표/MK Bulk order weekly.xlsx |
| 역할 | MK Bulk 위클리 = 거래명세표 생성 원천 |
| 시트 | 68개 (F26 W/M/S/CHINA, T26, S26... + 특수 시트) |
| 구조 | INT-007 AI샘플위클리와 유사 — MK 위클리 전체 이력 |

---

## 핵심
이 파일은 INT__ai-sample-weekly.md(INT-007)과 동일 구조의 MK Bulk order weekly.
출고팀이 시몬느 거래명세표/출고예정리스트 작성 시 참조하는 파일.

68개 시트:
- 시즌별: F26, T26, S26, R26, F25, T25, S25 등
- 공장별: W(유성), M(씨원), S(씨앤에스), CHINA
- 특수: 입고지 정보, 보상건, AIR P.P, 콜아웃&출고지연, 3자 가공

---

## 타 파일과의 연결고리
- `INT__ai-sample-weekly.md` (INT-007): 동일 구조 파일
- `SHP__simone-delivery-note.md` (SHP-012): 이 위클리 기반 거래명세표 생성
- `SHP__simone-outgoing.md` (SHP-015): 이 위클리 기반 출고예정 생성
