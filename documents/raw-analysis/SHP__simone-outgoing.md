# SHP-015: MK 시몬느 다음주 출고 예정 건.xlsx

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/출고/6. 시몬느 출고예정 리스트/MK 시몬느 다음주 출고 예정 건 (3월 05일).xlsx |
| 역할 | 시몬느 SP 출고 예정 리스트 — 주간 배송 계획 |
| 시트 | 5개 (날짜+운송별: "03월 06일 입고 SEA" 등) |

---

## 컬럼 구조

```
<CAM> 03/06(금) 부산 입고
FACTORY NAME | MK ARTICLE NAME | COLOR | QTY | 공장
SIMONE CAMBODIA | MK SIG POP PEBBLE PVC | BLACK MULTI | 319 | 유성
```

---

## 핵심
- 시몬느 그룹(CAM, INN 등) 공장별 출고 예정 건 목록
- 날짜 + 운송수단(SEA/AIR)별 시트 분리
- **부산 입고** = 부산 CFS 창고 도착 기준
- 공장 = 유성/씨원 (한국 공장 경유)

---

## 타 파일과의 연결고리
- `SHP__simone-weekly-ref.md` (SHP-014): 위클리 원천
- `SHP__pungkook-incoming.md` (SHP-016): 풍국 입고 예정과 동일 패턴
