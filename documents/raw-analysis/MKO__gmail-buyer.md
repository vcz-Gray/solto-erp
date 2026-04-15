# MKO-017: Gmail (MK 본사=바이어 메일).png

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/mk 오더/MK 오더팀 - Gmail (MK 본사=바이어 메일).png |
| 형식 | Gmail 스크린샷 |
| 이메일 종류 | MK 본사(바이어) → SOLTO 직접 연락 |

---

## 이메일 내용

**Subject**: Re: MK FA26 WOMENS OUTLET ACC GOBY SAMPLE PO#SOYP26004  
**From**: MK 본사 (바이어)

### 이메일 내용
"We do not need to wait for color approval for this sample request, please proceed with the sample PO immediately and advise your very best ETD. Thank you."

- MK 본사가 SOLTO에 직접 샘플 PO 진행 지시
- 컬러 승인 대기 없이 즉시 진행 요청

### PO 정보 (이미지 하단 테이블)
- 아이템: SOLID PEBBLE PVC/PU/TWILL
- 용도: KYSET SAMPLE

---

## 발견된 특이사항

### 1. MK 본사가 직접 이메일로 지시
- 바이어(MK 본사) → SOLTO 직접 소통
- SP를 거치지 않은 직접 지시 채널

### 2. KYSET SAMPLE
- KYSET = "Key Set"? 핵심 샘플 세트
- 색상 승인 전 우선 진행 지시 = 긴급 처리

### 3. PO# 형식: SOYP26004
- SO = SOLTO? YP = Year + ??? 26 = 2026
- 바이어가 발행한 PO번호 형식

---

## ERP 설계 시사점

1. **이메일 분류**: 바이어(MK 본사) 도메인 → "바이어 지시" 카테고리
2. **샘플 긴급 처리**: 컬러 승인 대기 없이 진행 → 예외 플래그 처리
3. **PO# 자동 인식**: SOYP-형 바이어 PO# 파싱

---

## 타 파일과의 연결고리
- `MKO__gmail-new-order.md`: SP 신규 오더 메일 vs 바이어 직접 메일 구분
- `MKO__sample-invoice.md`: 샘플 PO → 샘플 인보이스 발행
