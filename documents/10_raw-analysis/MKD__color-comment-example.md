# MKD-009: 칼라 코멘트 예시.jpg

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/MK 개발팀/2. MK Comment 자동 정리/칼라 코멘트 예시.jpg |
| 형식 | 실물 사진 — MK NY 컬러 승인 시트 3장 + 원단 샘플 3장 |
| 역할 | MK NY에서 보내는 컬러 코멘트의 실제 형태 |

---

## 이미지 내용

### 문서 형식
**MICHAEL MICHAEL KORS — PRODUCTION COLOR APPROVAL SUBMIT**

각 시트 상단:
- MARKET / COLOR SAMP# / EXTRA CUTTINGS
- DATE: 2026-01-1X
- SEASON / MATERIAL / COLOR / COMMENTS / SUBMIT

### 3장의 컬러 코멘트 시트

#### 시트 1 (분홍색 원단)
```
Base = OK
Tonal Dots = having blue, sending additional dot yellow
Optic White = OK
```
→ **Base 승인, Dots 수정 필요** (파란색 기운 → 노란색 추가 발송)

#### 시트 2 (노란색 원단)
```
Base = golden, too old (golden 수정 필요, 아이 확인 필요)
Tonal Dots = too red
Optic white Dots = make brighter
```
→ **Base/Dots 모두 리젝** — 골든 톤 조정, 빨간 기운 제거, 밝기 증가 요청

#### 시트 3 (파란색 원단)
```
Base = too red
Tonal Dots = too dark, make a little lighter
Optic White Dots = OK
```
→ **Base 리젝, Dots 부분 수정** — 빨간 기운 제거, 약간 밝게

---

## 핵심 구조: BASE & DOTS 코멘트

| 요소 | 의미 |
|------|------|
| **Base** | 원단 기본색 (배경) |
| **Tonal Dots** | 로고 패턴 점/무늬의 동일 톤 |
| **Optic White Dots** | 로고 패턴의 흰색 부분 |

→ MK SIG 패턴 = Base(배경) + Dots(MK 로고 무늬) 2가지 요소에 대해 각각 코멘트

---

## 코멘트 유형 분류

| 유형 | 예시 | 의미 |
|------|------|------|
| **OK** | "Base = OK" | 승인 |
| **too [형용사]** | "too red", "too dark" | 리젝 — 색상 조정 필요 |
| **make [형용사]** | "make brighter", "make lighter" | 리젝 — 방향 지시 |
| **having [색상]** | "having blue" | 불순물/기운 지적 |
| **sending additional** | "sending additional dot yellow" | 추가 샘플 발송 예정 |

---

## 발견된 특이사항

### 1. 수기 코멘트 = OCR/파싱 불필요
- 인쇄된 양식 위에 **손글씨**로 코멘트 작성
- 이메일 본문 또는 사진으로 전달 (MKD-007 확인)
- → NLP 기반 텍스트 분석 (수기 OCR 아님)

### 2. 3가지 요소별 독립 판정
- Base + Tonal Dots + Optic White Dots = 각각 OK/리젝 가능
- 하나라도 리젝 → 전체 리젝 → 다음 차수 트라이얼

### 3. 실물 원단 샘플 첨부
- 이미지 하단에 실제 MK SIG 패턴 원단 샘플 3종 (분홍/노랑/파랑)
- MK 로고 패턴이 선명하게 보임

---

## ERP 설계 시사점

1. **코멘트 파싱**: Base/Tonal Dots/Optic White 3요소별 OK/리젝 자동 분류
2. **코멘트 패턴 매칭**: "too [색상]" → 리젝, "OK" → 승인
3. **트라이얼 연결**: 리젝 시 다음 차수 트라이얼 자동 생성
4. **번역**: 영문 코멘트 → 한국어 (공장 전달용)

---

## 타 파일과의 연결고리
- `MKD__comment-req.md` (MKD-007): 이 코멘트 자동 정리 요청
- `MKD__dev-chart-sp27.md` (MKD-008): COMMENTS 컬럼에 이 내용이 입력됨
- `MKD__std-list.md` (MKD-006): OK 판정 → STD list에 반영
