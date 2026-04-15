# MKD-017: 요청내용 및 설명.txt (5. 도안검색)

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/MK 개발팀/5. 도안 검색비교/요청내용 및 설명.txt |
| 형식 | 텍스트 요청서 |
| 폴더 | 5. 도안 검색비교 |

---

## 비교 대상 예시

### 과거 도안 (기준)
- 시즌: **HOLIDAY 20** (2019)
- 아이템: **MK SIG STARS**
- 도안 PDF: GMMK57_MK SIG STARS.pdf (MKD-018)
- 개발차트: HO20 MK development chart(2019) (MKD-016)

### 신규 도안 (비교 대상)
- 시즌: **FALL 26** (2025)
- 아이템: **POP TOSSED GLAM STARS**
- 도안 PDF: MMK FA26 POP TOSSED GLAM STARS (LESS STARS)_SOLTO.pdf (MKD-019)
- 개발차트: FA26 MK development chart(2025) (MKD-012)

---

## 현재 프로세스
1. 시즌별 개발차트에서 동일/유사 아이템명 검색
2. 유사 도안 PDF를 찾아 비교
3. 이름만 바뀐 건지 / 그림도 바뀐 건지 확인
4. 유사하면 뉴욕과 최종 확인

---

## 개선 요청
> "아이템 이름으로 식별 & 그림 자체를 인식해서 도안끼리 비교하여 동일한지 / 어느 부분이 다른지를 확인"

→ **이미지 유사도 비교** = 벡터 임베딩 기반 (Phase 4)

---

## ERP 설계 시사점

1. **도안 이미지 DB**: PDF → 이미지 변환 → 벡터 임베딩 저장
2. **유사도 검색**: 신규 도안 입력 → 기존 도안과 코사인 유사도 비교
3. **이력 연결**: 도안 → 개발차트 행 → 시즌/아이템 연결

---

## 타 파일과의 연결고리
- `MKD__design-stars.md` (MKD-018): 과거 도안 (HO20)
- `MKD__design-glam-stars.md` (MKD-019): 신규 도안 (FA26)
- `MKD__dev-chart-ho20.md` (MKD-016): HO20 개발차트
- `MKD__dev-chart-fa26.md` (MKD-012): FA26 개발차트
