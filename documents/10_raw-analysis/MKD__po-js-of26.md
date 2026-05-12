# MKD-003: PO#JS-OF26-DGML436 (SOLTO).xlsx

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/MK 개발팀/1. PO 분석 자동화/PO/PO#JS-OF26-DGML436_(SOLTO)_20260225.xlsx |
| 형식 | JS CORPORATION 샘플 PO (개발팀 수신) |
| 시트 | Sheet1 (94행 × 15컬럼) |
| PO# | JS-OF26-DGML436 |
| 날짜 | 2026-02-25 |

---

## PO 구조

### 헤더
| 필드 | 값 |
|------|-----|
| 발행처 | JS CORPORATION (JS BUILDING, 640 GAEPO-RO GANGNAM-GU) |
| PO NO | PO#JS-OF26-DGML436 |
| 시즌 | FA26 MAINLINE CHINA EXCLUSIVE |
| SUPPLIER | SOLTO |
| SHIP TO | JSDG: BAROM (서울시 강서구 등촌동 631-5) |
| SHIPPING TERM | SF PREPAID |
| COMMODITY | RAW MATERIAL |

### 라인아이템 컬럼
```
FILE NO / GROUP / ITEM | COLOR | SPEC | UNIT | Q'TY | REMARK
```

### 데이터
| ITEM | COLOR | UNIT | QTY | REMARK |
|------|-------|------|-----|--------|
| (MK) MK BIAGIO SEMI LUX MD | BROWN | M | 3 | JSDG |
| (MK) MK BIAGIO SEMI LUX MD | VANILLA | M | 3 | JSDG |

### 하단 조건 (TERMS)
1. Supplier must clearly mark...
2. No partial shipment...
3. Extra costs arise from...
4. JS CORPORATION reserves...
5. **Test requirements: REACH STANDARD** — 환경 규제 준수 필수

---

## 발견된 특이사항

### 1. JS PO# 형식 확정
- `JS-OF26-DGML436`: JS + OF26(Order Fall 26) + DG(Dongguan)ML436
- "O" = Order, "F26" = Fall 26
- "DG" = JS Dongguan 공장

### 2. "MK BIAGIO SEMI LUX MD" — 신규 아이템명
- BIAGIO = 새로운 MK 라인명? (기존 위클리에는 없음)
- 개발단계 아이템이므로 아직 위클리에 미등록

### 3. SHIP TO JSDG: BAROM — 한국 서울 주소
- 개발 샘플은 한국 사무실(BAROM)로 배송

### 4. REACH STANDARD 요구
- 유럽 화학물질 규제 (Registration, Evaluation, Authorisation of Chemicals)

---

## ERP 설계 시사점

1. **샘플 PO 파싱**: 개발팀 수신 PO → 아이템+컬러+수량 자동 추출
2. **신규 아이템 감지**: 위클리/마스터에 없는 아이템명 → "신규" 플래그
3. **REACH 규제 태깅**: 환경 규제 요구사항 자동 추적

---

## 타 파일과의 연결고리
- `MKD__po-analysis-req.md` (MKD-002): 이 PO를 참조하는 요청서
- `PO__all-formats.md`: JS PO# 형식 분류 (JS CORPORATION 항목)
