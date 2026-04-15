# MKD-012: FA26 MK development chart(2025).xlsx

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/MK 개발팀/3. 라벨 자동 생성/FA26 MK development chart(2025).xlsx |
| 역할 | **FALL'26 시즌 개발차트** — MKD-008(SP27)의 이전 시즌 버전 |
| 시트 | FA'26 SIG HB&FW (149행×15컬럼), FA'26 PRINT (2,834행×17컬럼), FA'26 FTW (60행), PATTERN, FA'26 Projection, 롤_CENTER STRIPE |

---

## MKD-008(SP27)과의 비교

| 항목 | SP27 (MKD-008) | FA26 (MKD-012) |
|------|---------------|---------------|
| 시즌 | SPRING'27 | **FALL'26** |
| SIG HB&FW | 78행 | **149행** (더 많음 = 확정 시즌) |
| PRINT | 있음 | **2,834행** (대규모!) |
| FTW | 있음 | 60행 |
| 추가 시트 | PATTERN | **FA'26 Projection + 롤_CENTER STRIPE** |

→ FA26은 이미 확정된 시즌이라 PRINT 2,834행 = 대규모 개발 이력
→ SP27은 진행 중 시즌이라 78행 = 초기 단계

---

## 추가 시트

### FA'26 Projection
- 시즌별 프로젝션 (예상 수량) → MKO-007 PROJECTION과 개발팀 시각

### 롤_CENTER STRIPE
- 전사지 롤 CENTER STRIPE 패턴 관리

---

## 컬럼 구조

MKD-008과 동일 (15컬럼):
DATE | Season | PRINT | Requester | FDS | MKT | PROJECTION | ITEM NAME | QUALITY | COLOR NAME | 작업공장 | COLOR STD | ETD | COMMENTS | 내부코멘트

---

## ERP 설계 시사점

1. **개발차트 시즌별 아카이브**: 시즌 완료 후에도 히스토리 보존 필요
2. **PRINT 2,834행**: 프린트 아이템 = 솔리드보다 훨씬 많은 개발 건수

---

## 타 파일과의 연결고리
- `MKD__dev-chart-sp27.md` (MKD-008): 동일 구조, 다음 시즌
- `MKD__label-req.md` (MKD-010): 이 차트 기반 라벨 생성
- `MKO__projection.md` (MKO-007): FA'26 Projection 시트와 연관
