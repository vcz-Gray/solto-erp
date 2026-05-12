# MKO-007: MK 오더팀 - PROJECTION.xlsx

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/mk 오더/MK 오더팀 - PROJECTION.xlsx |
| 형식 | 바이어 가오더 수량 vs 실제 오더 비교 파일 |
| 시트 수 | 1개 (TR'26 HB) |
| 대상 | TRANS'26 HB (Transition 2026, HandBag) |
| 역할 | 바이어(MK) 투영 수량 → 배분 계획 |

---

## 컬럼 구조

| # | 컬럼명 | 예시값 | 내용 |
|---|--------|--------|------|
| 0 | Bom Material Name | MK SIG SEMI LUX SM | 재료명 (BOM 기준) |
| 1 | Color | BROWN | 컬러명 |
| 2 | Total Q'ty | 22,102.16 | 전체 투영 수량(m) |
| 3 | D1 | 14,402.67 | 1차 배송 수량 |
| 4 | D2 | 7,699.49 | 2차 배송 수량 |
| 5 | REMARK | OUTLET / VN | 사업부 또는 출하지 |
| 6 | (빈칸) | | |

---

## 아이템 목록 (전체 18종)

| 아이템명 | 비고 |
|---------|------|
| MK SIG SM | 기본형 |
| MK SIG MD | 중형 |
| MK SIG XS | 소형 |
| DBLSD FLOATER MK SIG SM | 양면 플로터 |
| 1.6mm DBLSD MK SIG SM / NEW NAPPA PU BACKING | 1.6mm 양면 |
| 1.8mm DBLSD MK SIG SM with SAFFIANO PVC | 1.8mm 양면 |
| DOUBLE SIDED SOLID SAFFIANO PVC | 양면 솔리드 |
| METALLIC MK SIG SM | 메탈릭 |
| MK SIG SM WITH METALLIC LOGO | 메탈릭 로고 |
| MK SIG SM - DTP | DTP (Direct-to-Print) |
| MK SIG STRIPE PVC | 스트라이프 (HB) |
| MK SIG STRIPE PVC (SLG) | 스트라이프 (소가죽제품) |
| SOLID PEBBLE PVC | 솔리드 페블 |
| NAPPA PU 0.7MM | 나파 PU 0.7mm |
| NAPPA PU 0.9MM | 나파 PU 0.9mm |
| SAFFIANO PVC 0.6MM | 사피아노 PVC 0.6mm (VN) |
| SAFFIANO PVC 1.0MM | 사피아노 PVC 1.0mm (VN) |

---

## REMARK 구분

| REMARK | 의미 | 아이템 |
|--------|------|--------|
| OUTLET | 한국 출고 (아울렛 사업부) | MK SIG SM~, DBLSD~, METALLIC~, SOLID PEBBLE, NAPPA PU 등 |
| VN | 베트남 직공 출하 | SAFFIANO PVC 0.6MM, SAFFIANO PVC 1.0MM |

---

## 주요 데이터 샘플

### OUTLET 상위 수량 아이템 (MK SIG SM)
| 컬러 | Total | D1 | D2 |
|------|-------|-----|-----|
| BROWN | 22,102.16 | 14,402.67 | 7,699.49 |
| VANILLA | 20,412.16 | 11,587.24 | 8,824.92 |
| BLACK | 10,585.27 | 8,102.27 | 2,483.00 |
| DENIM/PALE BLUE | 3,487.91 | 421.69 | 3,066.22 |
| POWDER BLUSH/DARK TONAL | 3,970.30 | 2,282.92 | 1,687.38 |

### VN 아이템 (SAFFIANO PVC 1.0MM)
| 컬러 | Total | D1 | D2 |
|------|-------|-----|-----|
| LUGGAGE | 2,798.13 | 1,846.28 | 951.85 |
| BLACK | 962.20 | 417.61 | 544.59 |
| LIGHT CREAM | 233.00 | 111.80 | 121.19 |

### 전체 합계
- **Total Q'ty**: 101,959.64m
- **D1**: 57,208.32m
- **D2**: 44,751.32m

---

## 발견된 특이사항

### 1. "Bom Material Name" (BOM 재료명)
- BOM = Bill of Materials
- MK 바이어 시스템에서 사용하는 재료명
- 솔토 내부의 MK ARTICLE NAME과 대응하지만 명칭 다를 수 있음
- → Description 정규화 과제 (RPT-001)의 핵심 대상

### 2. D1/D2 분할 배송 (이 파일은 D1~D2만)
- INT-004 설문에서 D1~D5 구조 언급 → 시즌별로 단계 수 다름
- TRANS'26은 D1+D2만 (2단계)
- 큰 시즌(FALL 등)은 D1~D5까지 있을 수 있음

### 3. VN 아이템 = raw material 형식
- SAFFIANO PVC 0.6MM / 1.0MM → 위클리 VIETNAM 시트와 동일한 명칭 체계
- 베트남 공장(SIMONE V.TG1 등)에 직접 납품되는 원자재

### 4. 소수점 수량
- ADMIRAL/NAVY: 107.712m, 60.588m, 47.124m 등 소수점 있음
- 바이어 시스템에서 자동 배분한 수치 (정수로 올림/내림 필요)

### 5. SLG (Small Leather Goods) 별도 추적
- MK SIG STRIPE PVC (SLG) — 스몰 레더 굿즈
- 핸드백(HB)과 별도 시트 타이틀: `TR'26 HB` → FW(풋웨어) 시트도 별도 존재 가능

---

## ERP 설계 시사점

1. **`projections` 테이블**:
   - `season`, `bom_material_name`, `color`, `total_qty`, `d1_qty`, `d2_qty`, `d3_qty`... `d5_qty`
   - `remark` (OUTLET/VN 구분)
   - `type` (HB/FW/SLG)

2. **BOM 재료명 ↔ 내부 아이템코드 매핑**: 바이어 BOM명 → SOLTO 마스터코드 변환 테이블

3. **Projection vs 실제 오더 비교**: 실제 위클리 수량과 PROJECTION 수량 차이 추적

4. **배송 단계(D1~D5)**: 시즌별 배송 단계 수 다름 → 동적 구조 (`delivery_phases` 테이블)

5. **소수점 처리**: 바이어 배분 수량 소수점 → 실제 오더 시 정수 처리 규칙 필요

---

## 타 파일과의 연결고리
- `MKO__weekly.md` (MKO-001): 위클리의 수량과 Projection 비교
- `MKO__sp-distribution.md` (MKO-002): 업체별 파일의 PROJECTION & RMPO 컬럼
- `INT__erp-survey-basic.md`: Blanket(예약량) vs MTO(실오더) 구조
- `COO__weekly-main.md` (COO-001): 코치 위클리의 유사 구조 비교
