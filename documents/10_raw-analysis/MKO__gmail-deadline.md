# MKO-015: Gmail (납기 요청 건).png

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/mk 오더/MK 오더팀 - Gmail (납기 요청 건).png |
| 형식 | Gmail 스크린샷 |
| 이메일 종류 | SP → SOLTO 납기 단축 요청 |

---

## 이메일 내용

**From**: Eddy (SP 담당자), 김혜영  
**본문**: "The below order is due late for next our MIP date..."  
"Please kindly try to check if any improvement can make arrange to catch 3/17... email. Thanks!"

### 납기 요청 테이블

- MK COATED TWILL 아이템 여러 건
- SIMONE CAMBODIA 포함
- 납기 개선 요청: 3/17 목표

---

## 발견된 특이사항

### 1. MIP (Market Information Package) 날짜
- MIP date = 바이어 납품 집결 일정
- SP가 MIP 날짜를 기준으로 납기 단축 요청

### 2. 납기 요청 이메일 구조
- 지연 PO 목록 + "3/17까지 가능한지 확인해달라"
- 솔토가 공장에 조율 후 회신하는 구조

---

## ERP 설계 시사점

1. **납기 알림**: 납기 지연 위험 PO → 자동 플래그 + 담당자 알림
2. **MIP 날짜 관리**: SP별 MIP 일정 → 납기 역산 기준
3. **이메일 분류**: "납기 요청/변경" 키워드 → 자동 분류 + 위클리 연동

---

## 타 파일과의 연결고리
- `MKO__weekly.md` (MKO-001): 위클리 COMMENTS 컬럼 = 납기 변경 이력
- `INT__ai-needs.md`: MK Comment 자동 정리 요청
