# VNP-019: SELENA-DTP FOLLOW UP

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/vietnam files/3. PDT TEAM/UNRELATED TO KR FILE/19. SELENA-DTP FOLLOW UP... |
| 역할 | DTP(Digital Transfer Printing) 진행 추적 — 전사지 인쇄 공정 관리 |
| 데이터 | 989행 × 37컬럼 |
| 담당 | **SELENA** |

---

## 핵심

- "The file is used to follow up DTP..." = DTP 공정 추적
- 컬럼: VNP-008(PDT Following)에서 연결 (파일 8번과 관련)
- 989행 = 전사지 인쇄 공정의 전체 이력
- Excel function(Vlookup) 활용 → PDT Following에서 데이터 참조

---

## 타 파일과의 연결고리
- `VNP__pdt-following.md` (VNP-008): PDT Following 허브에서 DTP 컬럼 연결
- `VND__dtp-bulk-tracking.md` (VND-006): Design팀의 DTP 벌크 추적
