# MKO-014: Gmail (ALLOCATION 메일 발송).png

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/mk 오더/MK 오더팀 - Gmail (ALLOCATION 메일 발송).png |
| 형식 | Gmail 스크린샷 |
| 이메일 종류 | SOLTO → 공장 Allocation(배분) 메일 발송 |

---

## 이메일 내용

**Subject**: MK FALL26 & TRANS26 season allocation  
**본문**: "This is FA & TRANS season allocation"  
**수신**: 공장 담당자들 (BCC 다수)

### 배분 테이블 샘플

| SP | PO# | 아이템 | 컬러 | 수량 |
|----|-----|--------|------|------|
| SIMONE CAMBODIA | PMO 20034 (M) | MK SIG SEMI LUX SM | BROWN | |
| SIMONE CAMBODIA | PMO 20035 (M) | MK SIG SEMI LUX SM | VANILLA | |
| POWER LOONG SHOES | BL260131-XXXX | ... | ... | |

---

## 발견된 특이사항

### 1. ALLOCATION 메일 = 위클리 변동사항 공장 공유
- 매일 퇴근 전 당일 수량 변동 사항 취합
- 공장(유성/씨원)에 발송
- 제목: "[시즌] season allocation"

### 2. FALL26 + TRANS26 동시 발송
- 두 시즌을 한 메일에서 관리

---

## ERP 설계 시사점

1. **일일 자동 발송**: 변동사항 필터링 → 공장별 이메일 자동 생성
2. **배분 테이블**: 위클리에서 당일 변경분만 추출 → 메일 템플릿 삽입

---

## 타 파일과의 연결고리
- `MKO__factory-yusung.md` (MKO-004): 델타 업데이트 방식 → Allocation 메일 내용
- `MKO__factory-cwon.md` (MKO-003): 씨원 공장 배분
