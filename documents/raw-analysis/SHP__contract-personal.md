# SHP-017: ST-26-K096 SALES CONTRACT 개인.xlsx

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/출고/8. 전사지 인보이스,패킹리스트,contract file/ST-26-K096 Copy of SALES CONTRACT( FILM SHIPMENT) 개인.xlsx |
| 역할 | 전사지(PP Film) 매매 계약서 — **개인사업자 계좌** 버전 |
| 계약번호 | ST-26-K096 |
| 날짜 | 2026-02-12 |

---

## 계약서 구조

### 당사자
| 역할 | 회사 | 주소 |
|------|------|------|
| THE BUYER | **Fulin plastic Industry joint stock company** | Plot 109, Amata industry zone, Long Binh, Dong Nai, Vietnam |
| THE SELLER | **SOLTO INDUSTRIES CO., LTD.** | 4/5 FLOOR, KIMA BLDG, 14, TEHERAN-RO 81-GIL, GANGNAM-GU, SEOUL |

### 계약 조건

| 항목 | 값 |
|------|-----|
| A. Commodity | POLYPROPYLENE FILM |
| Quantity | **30,000 MTRS** |
| Price | **$3/M** |
| Amount | **$90,000** |
| B. Total value | **CNF Hochiminh port, Vietnam** |
| C. Payment | **T/T after 30 days** from receiving goods (FULIN PLASTIC BRANCH in DONG NAI) |
| D. Delivery time | **Within FEB, 2026** |
| E. Port of loading | Any Korea port |
| E. Port of destination | Hochiminh port, Vietnam |
| Origin | Korea |
| Packing | As per export standard, seaworthy |

### **개인사업자 계좌**
| 항목 | 값 |
|------|-----|
| Bank | Industrial Bank of Korea (Gayang-Dong Branch) |
| A/C NO | **311-025129-56-00015** |
| Swift Code | IBKOKRSE |
| Beneficiary | SOLTO INDUSTRIES CO., LTD. |

---

## 발견된 특이사항

### 1. 개인 vs 법인 계좌 차이 확인
- **개인 계좌**: 311-**025129**-56-00015 (SHP-017)
- **법인 계좌**: 311-**062859**-56-00015 (SHP-018, INT-008)
- 파일명에 "개인" 표기 → 개인사업자(솔토인더스트리스, 장기원) 계좌

### 2. FULIN = 전사지 바이어
- Fulin plastic Industry joint stock company (베트남 동나이성)
- 전사지(PP Film)를 솔토에서 FULIN에 납품
- FULIN이 이 필름으로 PVC 원단 생산 → SP에 최종 납품

### 3. 전사지 단가: $3/M (고정)
- 30,000m × $3 = $90,000

### 4. 결제 조건: T/T 30일 (MK 60일, COACH 90일보다 짧음)

---

## ERP 설계 시사점

1. **법인/개인 계좌 이중 관리**: `bank_accounts` 테이블 (entity_type: CORPORATE/PERSONAL)
2. **전사지 계약서 자동생성**: COMMODITY(PP FILM), QTY, PRICE($3), DELIVERY, BANK 자동 채움
3. **FULIN 결제조건**: T/T 30일 → `partner_payment_terms`

---

## 타 파일과의 연결고리
- `SHP__contract-corp.md` (SHP-018): 법인 계좌 버전 비교
- `SHP__invoice-film-fulin.md` (SHP-019): 이 계약에 대한 인보이스
- `SHP__order-status.md` (SHP-011): 전사지 오더현황
