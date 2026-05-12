# PO-015: MK FA26 WOMENS OUTLET DBLSD MK SIG SM PO#ISO26003.pdf

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/mk 오더/각종 PO장 예시/MK FA26 WOMENS OUTLET ORDER ACC BULK ORDER 1.6mm DBLSD MK SIG SM NEW NAPPA PU BACKING PO#ISO26003.pdf |
| SP | **CNDEGRE INTERNATIONAL (KH) CO., LTD** (캄보디아 법인) |
| PO# | **ISO26003** (CONTRACT 형식) |
| 합약호 | No. 003PO2601310019 |
| 형식 | PDF 2페이지 — **중국어+영어 이중 계약서(合同书)** |
| 날짜 | 2026-01-31 |

---

## PO 구조 — ★ "합동서"(CONTRACT) 형식

### 헤더 (이중 언어)
| 필드 | 영어 | 중국어 |
|------|------|--------|
| The Buyer (买方) | CNDEGRE INTERNATIONAL (KH) CO., LTD | |
| 주소 | Phum Tamol, Kampong Speu Province, Cambodia | |
| Tel | 0086-579-82277881 (중국 번호!) | |
| Contact | **Tina Zhou** | tina.zhou@degrebag.com |
| The Seller (卖方) | SOLTO INDUSTRIES CO LTD | |
| Contact(Solto) | **James Kelly** | |
| Beneficiary Account# | **311-062859-56-00015** | 법인 계좌 |
| Bank | INDUSTRIAL BANK OF KOREA (GAYANG-DONG) | |
| SWIFT | IBKOKRSEXXX | |

### 아이템
- **DBLSD MK** = 1.6mm DBLSD MK SIG SM NEW NAPPA PU BACKING
- 품명: **母PVC复合** (모 PVC 복합) → 중국어 품명

### 거래 조건 (Page 2)
| 항목 | 영어 | 중국어 |
|------|------|--------|
| SHIPMENT | Not later than 2nd Mar 2026 | 03월02일 |
| PORT OF SHIPMENT | **KOREA BY SEA** | 한국해항 |
| PORT OF DESTINATION | **SIHANOUKVILLE SEAPORT, CAMBODIA** | 서하누크항 |
| PAYMENT | **30 DAYS TT AFTER SHIPMENT** | 화후30일TT |
| RESTRICTED SUBSTANCES | **REACH + California Prop 65** | |
| QUALITY | As per approved sample standard | 봉양표준 |

### 지연 페널티
> 3일 초과 시 **매일 2%** 위약금 (4일째부터) + 생산라인 피해 보상

---

## 발견된 특이사항 ★★★

### 1. CONTRACT(合同书) 형식 = PO가 아닌 **매매 계약서**
- 일반 PO(Purchase Order)와 다른 **법적 구속력 있는 계약서 형식**
- 이중 언어(영어+중국어) 공식 문서
- 위약금 조항, 품질 보증, 보험 조항 포함
→ 다른 SP는 "PO"인데 CNDEGRE는 "CONTRACT"

### 2. CNDEGRE 캄보디아 법인, 중국 전화번호
- 법인: 캄보디아 | 전화: **0086** (중국)
- → 중국 자본의 캄보디아 공장

### 3. 시하누크빌항(SIHANOUKVILLE) = 캄보디아 항구
- 위클리 DESTINATION "CAMBODIA" = 시하누크빌항 경유

### 4. PAYMENT: 30 DAYS (60일이 아닌 30일!)
- MK SP 표준: T/T 60일
- CNDEGRE: **30일** → SP별 결제 조건 다름 확인

### 5. REACH + California Prop 65
- 환경 규제 2가지 동시 준수 요구
- PO-005(D'LUXE)는 VAT만 언급했지만 CNDEGRE는 환경 규제 명시

### 6. "母PVC复合" = 중국어 품명
- 母 = base/mother → "베이스 PVC 복합 소재"
- 인보이스에 중국어 품명 사용 가능성

### 7. 솔토 주소가 다름
- "NO.1010 LG TWINTEL Ⅱ 157-3 SAMSUNG-DONG GANGNAM-GU SEOUL"
- 현재 주소: "4/5 FLOOR, KIMA BLDG, 14, TEHERAN-RO 81-GIL"
→ **구주소가 계약서에 남아있음** — 업데이트 필요

---

## ERP 설계 시사점

1. **CONTRACT vs PO 구분**: CNDEGRE = 계약서 형식 → `order_type` (PO/CONTRACT)
2. **위약금 조항 관리**: 3일 초과 시 2%/일 → 납기 관리 중요도 높음
3. **환경 규제 태깅**: REACH + CA Prop 65 → `compliance_requirements` 테이블
4. **구주소 이슈**: 계약서에 솔토 구주소 → 업데이트 or 계약 갱신 필요
5. **30일 결제**: CNDEGRE 결제 조건 별도 관리

---

## 타 파일과의 연결고리
- `PO__mk-outlet-saffiano.md` (PO-016): 동일 CNDEGRE, 다른 아이템 (SAFFIANO)
- `MKO__weekly.md` (MKO-001): CNDEGRE INTERNATIONAL 위클리 데이터
- `MKO__purchase-order.md` (MKO-006): 솔토→공장 발주서 vs SP→솔토 계약서 비교
