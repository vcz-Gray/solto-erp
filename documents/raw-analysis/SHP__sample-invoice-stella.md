# SHP-007: 샘플 인보이스 STELLA ST-26-K130.xls

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/출고/1. 샘플 바잉앤셀링/샘플 인보이스 STELLA ST-26-K130(2026.02.27) - MK Indonesia (sample).xls |
| 역할 | 샘플 Commercial Invoice + Packing List 세트 문서 |
| 시트 | SUPERL (113행 × 8컬럼 — 하나의 시트에 Invoice + PL 연속) |
| 인보이스# | ST-26-K130 |
| 날짜 | 2026-02-27 |

---

## Commercial Invoice 부분 (Row 1~58)

### 헤더 정보
| 필드 | 값 |
|------|-----|
| Shipper | SOLTO INDUSTRIES CO., LTD. |
| Bill to | STELLA INTERNATIONAL TRADING (MACAO COMMERCIAL OFFSHORE) LTD |
| 주소 | AVENIDA DE MARCIANO BAPTISTA NO.26, CENTRO COMERCIAL CHONG FOK B10, MACAU |
| Notify Party | **PT.YOUNG TREE INDUSTRIES** (인도네시아) |
| 주소 | JALAN RAYA BANAR RT 7 RW 2 KETIMANG, WONOAYU SIDOARJO 61261, INDONESIA |
| ATTN | DEA |
| Port of loading | SEOUL/KOREA |
| Final destination | INDONESIA |
| Carrier | **DHL** (DHL ACC: 953481107) |
| Payment | T/T |

### 라인 아이템
```
*FOB KOREA
*PVC LEATHER

GOLDEN STAR  (SP 공장명)
PO#: DDSOGD26020090
```

| ITEM | COLOR | QTY(m) | U/PRICE | AMOUNT |
|------|-------|--------|---------|--------|
| MK SIG SM | BROWN | 2 | 8.15 | 16.3 |
| MK SIG SM (50g nonwoven) | BROWN | 2 | 7.45 | 14.9 |
| **TOTAL** | | **4** | | **31.20** |

---

## Packing List 부분 (Row 60~113)

### 헤더 동일 + 추가 정보
- ATTN: **ERIC WANG/GENERAL MANAGER** (인보이스와 다른 담당자)

### Packing 상세
```
14. Quantity / NET WEIGHT / GROSS WEIGHT
    ACTUAL Q'TY | CPS Q'TY | TOTAL Q'TY | N/W | G/W
```

| ITEM | COLOR | Actual | Total | N/W(kg) | G/W(kg) | Carton |
|------|-------|--------|-------|---------|---------|--------|
| MK SIG SM | BROWN | 2.0 | 2.0 | 2.64 | 3.14 | 1 |
| MK SIG SM (50g nonwoven) | BROWN | 2.0 | 2.0 | 2.64 | 3.14 | 1 |
| **TOTAL** | | **4.0** | **4.0** | **5.28** | **6.28** | **2** |

---

## 발견된 특이사항

### 1. Commercial Invoice + Packing List = 세트 (한 파일)
- 하나의 시트(SUPERL)에 Invoice(Row 1~58) + PL(Row 60~113) 연속
- 동일 INV# (ST-26-K130) 사용

### 2. Bill to ≠ Notify Party
- **Bill to**: STELLA INTERNATIONAL TRADING **(마카오)** — 결제 법인
- **Notify Party**: PT.YOUNG TREE INDUSTRIES **(인도네시아)** — 실제 수화인
- → 3자 무역 구조 (솔토 → 마카오 STELLA → 인도네시아 PT.YOUNG TREE)

### 3. GOLDEN STAR = STELLA 하위 공장
- 시트명: SUPERL (SP 그룹?)
- Invoice 내: "GOLDEN STAR" (공장명)
- PO#: DDSOGD26020090

### 4. DHL 계정번호 명시
- DHL ACC: 953481107 → 솔토 DHL 계정

### 5. CPS Q'TY 컬럼
- CPS = Compensation? 보상 수량 컬럼 (이 건에서는 비어있음)
- MKO-009에서도 COMPENSATION QTY 컬럼 확인됨

### 6. MADE IN KOREA 원산지
- "ORIGINAL COUNTRY: MADE IN KOREA" 명기
- 유성 씨앤에프 생산 → 한국산

---

## ERP 설계 시사점

1. **Invoice+PL 세트 자동생성**: 한 번에 Invoice + Packing List 세트로 생성
2. **3자 무역 구조**: Bill to(결제법인) ≠ Notify Party(수화인) → `bill_to_id` + `notify_party_id`
3. **Packing 상세**: N/W(순중량), G/W(총중량), Carton 수 → `packing_details` 테이블
4. **DHL 계정**: 물류업체별 계정번호 마스터

---

## 타 파일과의 연결고리
- `MKO__sample-invoice.md` (MKO-009): THE WELL 수신 인보이스 (동일 양식, 다른 수신처)
- `SHP__sample-bs.md` (SHP-006): ST-26-K130 건이 B&S에 기재됨
- `SHP__invoice-film-fulin.md` (SHP-019): FULIN 인보이스 (다른 제품군, 동일 양식)
