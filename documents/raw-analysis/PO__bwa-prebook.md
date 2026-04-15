# PO-007: BWA048945 SOLTO FA26 PREBOOK.pdf

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/mk 오더/각종 PO장 예시/BWA048945 SOLTO FA26 PREBOOK 12.26.pdf |
| SP | **Ventura (HK) Trading Limited** → Ship To: VENTURA LEATHERWARE MFY.(BD)LTD. |
| PO# | **BWA048945** |
| 형식 | PDF 2페이지 |
| 날짜 | 2025-12-26 |

---

## PO 구조

### 헤더
| 필드 | 값 |
|------|-----|
| Issuer | Ventura (HK) Trading Limited (홍콩) |
| 주소 | 3A,3/F, Fuk On Factory Building, 1123 Canton Road, MongKok, HK |
| Attention(SP) | **WENDY** |
| Supplier | SOLTO INDUSTRIES CO, LTD |
| Attention(Solto) | Michael Chang |
| **Ship To** | **VENTURA LEATHERWARE MFY.(BD)LTD.** — UTTARA EPZ, NILPHAMARI, **BANGLADESH** |
| Email | enquiry@hkthewell.com |
| Delivery Date(ETD) | 2026-01-19 |
| Shipping Mode | BY SEA |
| Payment Terms | T/T PAYMENT |
| 총 수량/금액 | **16,500 M / $137,675** |

### 라인아이템 컬럼
```
Item Code | Description & Specification | Qty | Unit Price | Amount | MO#
```

### ★★★ Item Code + Description 구조

| Item Code | Description | QTY | Price |
|-----------|-------------|-----|-------|
| **B02-SH5-SEM-B01** | SOLTO MK SIG SEMI LUX SM (OUTLET BACKING) 亮光效果 1.15MM(+/-0.1MM) 139.5CM 未QA LOGO歪斜+/-2% MK正價單用 BROWN 啡色 | 4,000 | 8.55 |
| **B02-SH5-SMO-B01** | SOLTO MK SIG SM (FELT BACKING) 1.15MM(+/-0.1MM) 139.5CM 未QA (LOGO歪斜度+/-2%) | | |

---

## 발견된 특이사항 ★★★

### 1. Item Code 체계: B02-SH5-SEM-B01
- **B02** = 분류코드? | **SH5** = ? | **SEM** = SEMI LUX? | **B01** = 변형1?
- **B02-SH5-SMO-B01** → SMO = SM OUTLET?
→ VENTURA 고유 아이템코드 체계 — `ventura_item_codes` 매핑 필요

### 2. 중국어 혼재! (홍콩 PO)
| 중국어 | 의미 |
|--------|------|
| **亮光效果** | 광택 효과 (Semi Lux 설명) |
| **未QA** | QA 미완료 (Not yet QA'd) |
| **LOGO歪斜+/-2%** | 로고 기울기 허용 오차 ±2% |
| **MK正價單用** | MK 정가 단가 사용 |
| **啡色** | 갈색 (= BROWN) |

→ **홍콩 SP는 영어+중국어(번체) 혼용** — POWER LOONG(간체)과 다른 문자체

### 3. FELT BACKING vs OUTLET BACKING
- SEM(Semi Lux): **OUTLET BACKING** + 亮光效果(광택)
- SMO(SM Outlet): **FELT BACKING**
→ 동일 "MK SIG SM"이지만 **backing 타입이 다름** — FDS(MKD-015)의 "FELT BACKING" 확인

### 4. "未QA" = QA 미완료 상태에서 발주
- 품질 승인 전에 사전 발주(PREBOOK)
- 파일명: "FA26 **PREBOOK**" → 사전 예약 발주

### 5. Ventura HK → Bangladesh
- 발행: 홍콩 법인 (Ventura HK Trading)
- Ship To: 방글라데시 공장 (UTTARA EPZ, Nilphamari)
- → 홍콩이 무역 허브, 실제 생산은 방글라데시

### 6. $137,675 / 16,500M = 대규모 벌크 오더
- 1건 PO에 $13.7만 = 상당한 규모

---

## ERP 설계 시사점

1. **Ventura Item Code 매핑**: B02-SH5-SEM-B01 → MK SIG SEMI LUX SM
2. **번체 중국어 파싱**: 亮光效果, 未QA, 啡色 등 → 영어 자동 번역
3. **PREBOOK 상태**: QA 미완료 PO → `order_status=PREBOOK` (확정 전)
4. **LOGO 기울기 허용치**: ±2% → 품질 기준 자동 태깅
5. **Backing 타입 구분**: OUTLET BACKING vs FELT BACKING → `backing_type` 필드

---

## 타 파일과의 연결고리
- `PO__cwa.md` (PO-008): VENTURA (CAM) 버전 비교
- `MKD__test-form-new.md` (MKD-015): FDS의 FELT BACKING = 이 PO에서 확인
- `PO__mkte-b-rv1.md` (PO-005): D'LUXE도 Description에 스펙 내장 — 동일 패턴
