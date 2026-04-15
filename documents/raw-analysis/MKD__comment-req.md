# MKD-007: 요청내용 및 설명.txt (2. MK Comment)

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/MK 개발팀/2. MK Comment 자동 정리/요청내용 및 설명.txt |
| 형식 | 텍스트 요청서 |
| 폴더 | 2. MK Comment 자동 정리 |

---

## 원문 요약

### 현재 프로세스
1. 프로토 단계에서 뉴욕으로 컬러 확인 발송
2. MK NY에서 BASE & DOTS 관련 코멘트 수신 (이메일, 사진 첨부)
3. 코멘트 확인 → 해당 시즌 개발차트에 정리
4. 코멘트 발행 → 2nd DTP trial 진행

### AI 개선 요청
1. **Approved/Rejected 자동 분류** — 코멘트에서 승인/리젝 자동 판별
2. **영문 코멘트 → 한국어 자동 번역** — MK NY 코멘트(영어)를 한국어로
3. **스탠다드 차트 자동 생성** — 승인된 컬러 → STD list 자동 반영

---

## ERP 설계 시사점

1. **코멘트 파싱**: 이메일 수신 → Approved/Rejected 자동 태깅
2. **번역 모듈**: EN→KR 자동 번역 → 공장 전달용
3. **STD list 자동 업데이트**: Approved → `color_standards` 자동 추가

---

## 타 파일과의 연결고리
- `MKD__dev-chart-sp27.md` (MKD-008): 코멘트가 기재되는 개발차트
- `MKD__color-comment-example.md` (MKD-009): 코멘트 예시 이미지
- `MKD__std-list.md` (MKD-006): Approved → STD list 반영
