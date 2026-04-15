# MKD-010: 요청내용 및 설명.txt (3. 라벨)

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/MK 개발팀/3. 라벨 자동 생성/3. 요청내용 및 설명.txt |
| 형식 | 텍스트 요청서 |
| 폴더 | 3. 라벨 자동 생성 |

---

## 참조 파일
1. **ST-25-K1523 - JS sample** → 업체 PO장, PO 아이템을 개발차트에 표시 후 마켓 진행
2. **FA'26 MAINLINE&CUTUP MKT REF** → 개발차트 내 'MKT' 표시된 아이템의 NY 발송 라벨
3. **FA26 MK Development Chart** → 전체 개발 내역

---

## 현재 프로세스
```
MKT 오더 접수 → Development Chart에 표시
  → MKT 종료 후 신규/기존 아이템 정리
    → 라벨 양식에 수기 입력 (컬러, Division, 기타 정보)
      → 6장씩 출력
```

---

## 개선 요청
- Development Chart + Sample Chart 데이터 확인
- 오타/입력 실수 자동 검증
- **라벨 파일 자동 생성**

---

## ERP 설계 시사점
1. **라벨 자동생성**: 개발차트 MKT 표시 아이템 → 라벨 양식 자동 채움
2. **데이터 검증**: 차트 데이터와 라벨 입력값 불일치 자동 감지

---

## 타 파일과의 연결고리
- `MKD__mkt-ref-fa26.md` (MKD-011): 라벨 파일
- `MKD__dev-chart-fa26.md` (MKD-012): FA26 개발차트
- `MKD__sample-invoice-js.md` (MKD-013): JS PO장
- `MKO__sample-label.md` (MKO-010): MK 오더팀 샘플 라벨 (동일 양식)
