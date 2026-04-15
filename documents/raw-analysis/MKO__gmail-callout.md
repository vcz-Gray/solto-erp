# MKO-016: Gmail (제품 콜아웃 건).png

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/mk 오더/MK 오더팀 - Gmail (제품 콜아웃 건).png |
| 형식 | Gmail 스크린샷 |
| 이메일 종류 | SP → SOLTO 품질 클레임 (Callout) |

---

## 이메일 내용

**Subject**: MK,MAEVE,SOLTO,SOLTO MK SIG COATED TWILL-MD PVC, Issue: Scratch Line Mark on Surface  
**From**: Wendy Chan (wendy@stoneislandshoe.com)

### 클레임 내용
- 제품: SOLTO MK SIG COATED TWILL-MD PVC  
- 불량: **Scratch Line Mark on Surface** (표면 스크래치 선)

### 보상 계산 테이블

| MK | State code | Description | PO# | Invoice# | Q | Inspection Q | Defect Q | Compensation Required | Amount | Required Defective Replacement |
|----|-----------|-----------|----|---------|---|------------|---------|---------------------|--------|-------------------------------|
| 10 | BSQ045-MK-MR1 | SOLTO MK SIG COATED TWILL-MD POLY BACKING | [PO#] | ST-25-K1xxx | 2,783 | 2,783 | 123 | 125 | $432 | 4.5m |

---

## 발견된 특이사항

### 1. 콜아웃 보상 계산 구조
- 전체 수량(Q) → 검사 수량 → 불량 수량 → **보상 요구 수량(Compensation Required)**
- 보상 금액($432) + 교체 원단(4.5m) 요구

### 2. BSQ045-MK-MR1 — SP State Code
- STONE ISLAND(?) 업체의 내부 스타일 코드

### 3. Wendy Chan / stoneislandshoe.com
- STONE ISLAND SHOE? 생소한 업체 → 목록 확인 필요

### 4. 불량률 계산
- 2,783m 전체 중 123m 불량 (4.4%)

---

## ERP 설계 시사점

1. **`callouts` 테이블**: 클레임 이슈 유형, 불량 수량, 보상 수량, 보상 금액
2. **이메일 링크**: Gmail 검색 링크 → 클레임 이메일 원본 접근
3. **이메일 분류**: "Issue:", "Callout", "Claim" 키워드 → 자동 콜아웃 분류

---

## 타 파일과의 연결고리
- `INT__ai-sample-weekly.md`: 콜아웃&출고지연 시트 (1,410행 클레임 이력)
- `MKO__weekly.md`: 콜아웃 → 보상 출고 → 위클리 반영
