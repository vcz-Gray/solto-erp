# MKD-002: 요청내용 및 설명.txt (1. PO분석)

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/MK 개발팀/1. PO 분석 자동화/요청내용 및 설명.txt |
| 형식 | 텍스트 요청서 |
| 폴더 | 1. PO 분석 자동화 |

---

## 원문 요약

### 참고 PO 샘플
1. **JS CORPORATION**: PO#JS-OF26-DGML436
   - 시즌: FA'26 OUTLET
   - 오더: MK SIG SEMI LUX SM - BROWN (3M), VANILLA (3M)
2. **PROPERWELL**: PO#VNPP26030040
   - 시즌: FA'26 OUTLET
   - 오더: MK SIG SM - VANILLA (2M), MK SIG SM (50g non-woven) - BROWN (1M) 등

### 현재 프로세스
- PO장 수신 → MKT SAMPLE CHART로 수기 정리
- 신규 컬러 vs 기존 컬러 구분
- 재고 수량 확인 및 발주

### AI 개선 요청
1. **자동 차트 정리** — 기존/신규 컬러 자동 구분 시스템
2. **발주 필요 리스트 자동화** — 재고 수량 확인 후 오더 수량 초과 여부 자동 체크

---

## ERP 설계 시사점

1. **PO 파싱 → 샘플차트 자동 입력**: SP PO에서 아이템+컬러+수량 추출 → MKT SAMPLE CHART 자동 반영
2. **신규/기존 컬러 판별**: STD list(MKD-006) 기준 자동 매칭
3. **재고 vs 오더 수량 비교**: 자동 부족분 알림

---

## 타 파일과의 연결고리
- `MKD__po-js-of26.md` (MKD-003): JS PO 샘플 실제 파일
- `MKD__sample-order-list.md` (MKD-005): MKT SAMPLE CHART
- `MKD__std-list.md` (MKD-006): 기존 컬러 판별 기준
