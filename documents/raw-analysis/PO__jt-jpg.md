# PO-013: JT260302012.jpg

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/mk 오더/각종 PO장 예시/JT260302012.jpg |
| SP | **MERIT ASCENT LIMITED** |
| PO# | **JT260302012** |
| 형식 | **JPG** (사진 캡처 — 가로 방향, 약간 기울어짐) |
| 주소 | 289 YUAN AREA, LIAO BU TOWN, DONG GUAN CITY, KWANGTUNG, **CHINA** |

---

## 이미지 내용 (OCR 수동 판독)

### 헤더
| 필드 | 값 |
|------|-----|
| SUPPLIER | SOLTO |
| Purchase Date | 2026-03-02 |
| SHIPMENT | MERIT ASCENT LIMITED |
| Ref. No. | JT260302012-SNS11703 |
| Factory No. | (읽기 어려움) |

### 라인아이템 (읽은 범위)
| STYLE NO | FACTORY | Art Name/Desc | Color | QTY | UNIT | PRICE | AMOUNT | REMARK |
|---------|---------|-------------|-------|-----|------|-------|--------|--------|
| | | MK SIG COATED TWILL SM (OUTLET OFF) | | 150 | M | 8.15 | 845.5 | |
| | | | | 350 | | 6.19 | | |

### 하단
- Maker: 939
- WHOLE FOB SET

---

## 발견된 특이사항

### 1. JPG 캡처 PO — OCR 필수
- 스마트폰으로 PO 문서를 사진 찍어서 전송
- 약간 기울어짐 → 기울기 보정 필요
- **해상도 낮음** → 일부 텍스트 판독 불가

### 2. "JT" prefix = MERIT ASCENT
- MKO-008 CEO 보고에서 "JT260304015" 확인 — 동일 형식
- JT = 내부 코드 (J=?, T=?)

### 3. 두 가지 단가: $8.15 / $6.19
- $8.15 = MK SIG SM (OUTLET) — 일반 단가
- **$6.19** = 다른 아이템? → 위클리에서 확인 안 되는 저가 단가

### 4. 중국 동관(Dong Guan) 소재
- MERIT ASCENT = 중국 광동성 동관시 소재

---

## ERP 설계 시사점

1. **JPG PO 파싱**: OCR + 기울기 보정 + 저해상도 처리
2. **$6.19 단가 추적**: 신규 아이템/특별 가격?

---

## 타 파일과의 연결고리
- `PO__jy-jpg.md` (PO-014): JY LUX 도 JPG — 동일 문제
- `MKO__ceo-report.md` (MKO-008): JT260304015 PO# 형식 확인
