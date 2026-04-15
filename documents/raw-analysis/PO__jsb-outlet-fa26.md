# PO-001: (JSB) MMK FAL26 OUTLET MAINBUY ORDER SHEET.xlsx

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/mk 오더/각종 PO장 예시/(JSB) MMK FAL26 OUTLET MAINBUY ORDER SHEET(260131)SOLTO1 (1).xlsx |
| SP | **JS CORPORATION (JSB = Dongguan Office)** |
| PO# | **1260131-074** |
| 형식 | XLSX (99행 × 15컬럼) |
| 시즌 | FAL26 OUTLET MAINBUY |

---

## PO 구조

### 헤더
| 필드 | 값 |
|------|-----|
| Issuing Date | 2026-01-31 |
| Due Date | **2026-02-28** (발행 후 28일) |
| PO NO | **1260131-074** |
| Ship To | **PT JS BOYOLALI(1265)** |
| Currency | USD |
| Payment Term | **CASH60** (60일 현금) |
| Supplier | SOLTO INDUSTRIES CO., LTD |
| Attention | MMK FAL26 OUTLET MAINBUY |

### 라인아이템 컬럼
```
BUYER | SEASON | Item | Spec | Unit | Color | Q'ty | U/Price | Amount
```

### 아이템 목록 (6종) — ★ Description 정규화 핵심 사례

| JS가 보내는 Description | 솔토 위클리 대응명 | 차이점 |
|------------------------|-----------------|--------|
| (MK) DOUBLE SIDED MK SIG SM/SAFFIANO PVC BACKING | DBLSD MK SIG SM 또는 1.6mm DBLSD MK SIG SM | "SAFFIANO PVC BACKING" 추가 |
| (MK) DOUBLE SIDED SAFFIANO PVC -SOLTO (A) | DOUBLE SIDED SOLID SAFFIANO PVC | "-SOLTO (A)" 접미 |
| (MK) MK SIG COATED TWILL SM (1.2CM/OUTLET)-SOLTO | **MK SIG SM** | "COATED TWILL" 명칭 + 두께(1.2CM) + "-SOLTO" |
| (MK) MK SIG COATED TWILL MD (2CM/OUTLET-137CM) | **MK SIG MD** | "COATED TWILL" + 두께(2CM) + 폭(137CM) |
| (MK) MK SIG COATED TWILL XS (0.9CM/OUTLET-139.5CM) | **MK SIG XS** | 두께(0.9CM) + 폭(139.5CM) |
| (MK) SAFFIANO PVC 10-SOLTO (A) | MK SOLTO SAFFIANO PVC 1.0mm | 두께 표기 다름 ("10" vs "1.0mm") |

### Spec 컬럼
- **134.5CM**: 가용 폭 (cutable width)
- **137CM**: MD 가용 폭
- **139.5CM**: XS 가용 폭

### 데이터 샘플

| BUYER | SEASON | Item | Spec | Color | Q'ty | U/Price |
|-------|--------|------|------|-------|------|---------|
| MK | FAL26 | DOUBLE SIDED MK SIG SM/SAFFIANO PVC | 134.5CM | BLACK/BLACK | 423 | 15.5 |
| MK | FAL26 | DOUBLE SIDED MK SIG SM/SAFFIANO PVC | 134.5CM | BROWN/LUGGAGE | 1,738 | 15.5 |
| MK | FAL26 | DOUBLE SIDED MK SIG SM/SAFFIANO PVC | 134.5CM | VANILLA/LUGGAGE | 1,667 | 15.5 |
| MK | FAL26 | MK SIG COATED TWILL SM (1.2CM/OUTLET) | | BROWN | | 8.6 |
| MK | FAL26 | SAFFIANO PVC 10-SOLTO (A) | | BLACK | | |

---

## 발견된 특이사항

### 1. Description 불일치 — RPT-001 핵심 사례!
| JS가 쓰는 이름 | 솔토가 쓰는 이름 |
|-------------|-------------|
| MK SIG **COATED TWILL** SM | MK SIG SM |
| SAFFIANO PVC **10** | SAFFIANO PVC **1.0mm** |
| -**SOLTO (A)** 접미 | (없음) |
| **(MK)** 접두 | (없음) |
| 두께/폭 정보 포함 | (별도 컬럼 또는 미포함) |

→ **하나의 SP(JS)만으로도 6종 이상의 Description 불일치 확인**

### 2. PO# 형식: 1260131-074
- **12** = 연도접미? / **60131** = YYMMDD(260131) / **-074** = 일련번호
- 또는: **1260131** = 내부코드 / **-074** = 일련번호

### 3. Ship To: PT JS BOYOLALI(1265)
- MKD-013에서 확인한 BOYOLALI JS 공장
- (1265) = JS 내부 공장 코드

### 4. Payment: CASH60 = 60일 현금
- MK SP 표준 결제 조건과 일치 (T/T 60일)

### 5. Spec에 폭 정보
- 134.5CM, 137CM, 139.5CM → 아이템별 cutable width
- MKD-015(FDS)에서 확인한 139.5cm과 대응

---

## ERP 설계 시사점

1. **Description 매핑 우선순위 SP**: JS CORPORATION = 6종 불일치 → 매핑 테이블 우선 구축
2. **Spec 필드 파싱**: "134.5CM" → cutable_width_cm 자동 추출
3. **"(MK)" prefix + "-SOLTO (A)" suffix 제거 규칙**: 토큰 정리 로직

---

## 타 파일과의 연결고리
- `PO__jsj-outlet-fa26.md` (PO-002): JSJ(Jakarta) 버전 비교
- `RPT__ax-priority-report.md` (RPT-001): Description 정규화 — 이 파일이 대표 사례
- `MKD__test-form-new.md` (MKD-015): FDS의 cutable width 139.5cm과 비교
- `MKO__weekly.md` (MKO-001): 위클리 아이템명과 매핑
