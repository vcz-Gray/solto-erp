# MKO-013: Gmail (신규 오더).png

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/mk 오더/MK 오더팀 - Gmail (신규 오더).png |
| 형식 | Gmail 스크린샷 (이메일 캡처) |
| 이메일 종류 | SP → SOLTO 신규 오더 수신 |

---

## 이메일 내용

**Subject**: Re: Re: SOLTO - MK FA26 CUTUP MAIN BUY & MAINLINE MAIN BUY  
**From**: fpu_michael@soltoexporter.com (SP 담당자로 추정)

### SP 발송 PO 데이터 (첨부 Excel 테이블 형식)

| 구분 | 원단 | SP | PO# | 컬러 | Description | 수량(m) |
|-----|------|-----|-----|------|------------|--------|
| 3-5 | 원단 | SOLTO | HQ260305-005 | BROWN(원) | 137CM MK SIG COATED TWILL-SM (OUTLET/OFF PRICE BACKING) | 45 |
| | | | | VANILLA(원) | 137CM MK SIG COATED TWILL-SM | 35 |
| | | | | BALLET(원) | 137CM MK SIG COATED TWILL-SM | 35 |

---

## 발견된 특이사항

### 1. 이메일로 PO 수신 (Excel 테이블 형식)
- SP가 이메일 본문에 직접 표 형태로 PO 데이터 전달
- 첨부 파일이 아닌 본문 테이블 형식

### 2. "원" 표기
- BROWN(원), VANILLA(원) → "원" = 원단 의미? 또는 원색(original)?

### 3. HQ260305-005 PO# 형식
- HQ + YYMMDD + -### (HQ 미확인: HQ FOOTWEAR? 또는 내부 코드?)

### 4. 137CM 폭 명시
- "137CM MK SIG COATED TWILL-SM" → 폭 정보 포함된 아이템명

---

## ERP 설계 시사점

1. **이메일 파싱**: 본문 테이블 형식 PO → 자동 파싱 후 위클리 입력
2. **이메일 분류**: "SOLTO - MK FA26" 키워드 → "신규 오더" 라벨 자동 분류

---

## 타 파일과의 연결고리
- `MKO__file-guide.md` (MKO-011): Gmail 자동 분류 기능 요청
- `RPT__ax-priority-report.md`: PO 자동 파싱이 2순위 과제
