# VNS-008: GW CBM - KS brand (step 2)

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/vietnam files/1. SALES TEAM/Unrelated to KR file/7. GW CBM - KS brand... |
| 역할 | KS 브랜드 GW/CBM 계산 |
| 시트 | Explaination + KS CBM GW (32행 × 10컬럼) |

---

## 구조

VNS-007(Coach)과 동일한 물성 마스터 구조. KS는 32행으로 Coach(840행)보다 훨씬 작음.

### 롤 규격 정보 (Coach/KS 공통)
```
dài: 142cm (길이=폭)
rộng: 21cm (너비)
cao: (높이)
```
→ **롤 물리적 크기**: 폭 142cm × 직경 21cm

---

## 타 파일과의 연결고리
- `VNS__gwcbm-coach.md` (VNS-007): Coach GW/CBM (동일 구조)
- `VNS__gwcbm-mk.md` (VNS-009): MK GW/CBM (Coach↔MK 매핑 포함!)
