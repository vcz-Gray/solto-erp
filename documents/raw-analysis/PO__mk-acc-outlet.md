# PO-017: MK-ACC-F26 WOMENS OUTLET MAINBUY PVC SOLTO.pdf

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/mk 오더/각종 PO장 예시/MK-ACC-F26-WOMENS OUTLET MAINBUY ORDERS - S26MK0021 - PVC -SOLTO - 20260131.pdf |
| SP | **SUNGJIN INC** (서울 동대문구, 한국) |
| PO# | **S26MK0021-0006** (Ref.#) |
| 형식 | PDF 1페이지 — 한국 업체, 깔끔한 양식 |
| 날짜 | 2026-01-31 |

---

## PO 구조

### 헤더
| 필드 | 값 |
|------|-----|
| SUNGJIN INC | TEL: 82-2-2217-5505 |
| 주소 | SUNGJIN B/L 23-20, JangHanro 36gil, Dongdaemun-gu, **Seoul, KOREA** |
| PIC | Asst.Manager → Manager → Director **CFM** (결재 구조) |
| Supplier | SOLTO |
| **Sender** | **Billy / Nguyễn Hoàng Vũ** (베트남인 담당자!) |
| Req. Ex-Factory | 2026-03-02 |
| **Ship To** | **Long Khanh** (동나이성 롱카인) |
| Shipping Mode | **Road** (육로!) |
| Ship To 주소 | D1, Suoi Tre Industrial Park, Bao Vinh Ward, **Dong Nai Province, Việt Nam** |
| Season | FA26 |

### 라인아이템 컬럼
```
SJ-PO# | itm_id | Item | Spec | Supplier code | Color | Unit | Qty | U/Price | Amount | Surcharge | Reason | Remark
```

### 데이터

| SJ-PO# | itm_id | Item | Spec | **Supplier code** | Color | Qty | Price |
|---------|--------|------|------|-----------------|-------|-----|-------|
| S26MK0021 | 1933 | MK SIG SM (OUTLET) | 54" 52" | **C004715** | BROWN | 1,285 | 8.15 |
| S26MK0021 | 22498 | MK SIG SM (OUTLET) | 54" 52" | **C004715** | POWDER BLUSH/DARK TONAL | 433 | 8.15 |
| S26MK0021 | 2061 | MK SIG SM (OUTLET) | 54" 52" | **C004715** | VANILLA | 1,333 | 8.15 |
| **TOTAL** | | | | | | **3,051** | **$24,865.65** |

---

## 발견된 특이사항 ★★★

### 1. **C004715** = SUPERL PO-010에서도 동일 코드!
- SUPERL Cust Code: **C004715** = MK SIG SM
- SUNGJIN Supplier code: **C004715** = MK SIG SM (OUTLET)
→ **C004715 = MK SIG SM의 바이어(MK) 시스템 코드** — SP 간 공통!

### 2. Spec "54" 52"" = 인치 표기
- 54인치 / 52인치 → 137cm / 132cm 대응?
- 다른 SP는 cm, SUNGJIN은 **인치**

### 3. Ship To: 베트남 동나이성 (육로)
- 한국 업체(서울 소재)인데 Ship To = **베트남 동나이**
- Shipping Mode = **Road** (육로)
- → SUNGJIN이 베트남 공장에 직접 육로 배송?
- 또는 캄보디아→베트남 국경 육로?

### 4. Sender: Billy / **Nguyễn Hoàng Vũ** (베트남인)
- 한국 SP이지만 베트남 담당자가 PO 발행
- → SUNGJIN = 한국 본사 + **베트남 공장** 보유

### 5. itm_id = 숫자 ID
- 1933, 22498, 2061 → SUNGJIN 내부 아이템 번호
- 다른 SP에는 없는 구조

### 6. Surcharge 컬럼 = 0.00
- 추가 비용 컬럼이 명시적으로 있음 (모두 0)
- → ERP에서 surcharge 관리 필요

### 7. ADDITIONAL CONDITION
- "수량 초과/미달 불수용" → **±0% 엄격한 수량 관리**
- "SHIPPING MARK 카톤/롤에 인쇄 필수"

---

## ERP 설계 시사점

1. **C004715 = MK 시스템 공통 코드**: SP 간 공유되는 바이어 코드 → `mk_item_codes` 마스터
2. **인치↔cm 변환**: 54"=137cm → `unit_conversion` 테이블
3. **Road 운송**: 해상/항공 외 **육로** 운송 모드 → `ship_mode` ENUM에 ROAD 추가
4. **Surcharge 관리**: 추가 비용 별도 컬럼

---

## 타 파일과의 연결고리
- `PO__eh-takeover-ph.md` (PO-010): C004715 코드 동일 — 바이어 공통 코드 확정!
- `MKO__sp-distribution.md` (MKO-002): "BL LEATHER & SUNGJIN" 그룹
