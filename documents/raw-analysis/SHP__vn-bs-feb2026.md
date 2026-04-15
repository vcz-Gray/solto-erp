# SHP-009: 베트남 바잉앤셀링 REPORT FEB 2026.xlsx

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/출고/2. 베트남 바잉앤셀링/베트남 바잉앤셀링 BUYING AND SELLING REPORT FEBRUARY 2026 (1).xlsx |
| 역할 | **베트남 B&S** — 한국 B&S의 대응 문서 |
| 구조 | 15컬럼, 한국 B&S와 유사하나 차이 있음 |
| 기간 | 2026년 2월 |

---

## 컬럼 구조

```
DATE | INV NO. | ETD | ITEM | THICK. | Q'TY | FAC. | U/PRICE | AMOUNT | BUYER | U/PRICE | AMOUNT
```

### 한국 B&S와의 핵심 차이

| 항목 | 한국 B&S | 베트남 B&S |
|------|---------|-----------|
| FAC.(공장) | 유성/씨원/선우테크 | **FULIN** (베트남 FULIN 공장) |
| ITEM 표기 | MK ARTICLE NAME | **T-코드** (T-82664-88) |
| ITEM 상세 | (없음) | 컬러+P코드 (SIGCTEXT BROWN/KAHKI - P17548) |
| Plan month | (없음) | **APR PLAN** (계획월 표시) |
| Buying 통화 | KRW (원화) | **USD** (달러) |
| Selling 통화 | USD | USD |

→ **INT-006 AX설문 확인: 베트남 B&S는 FAC/BUYER 역전**
- 한국: FAC=한국공장(매입KRW), BUYER=SP(매출USD)
- 베트남: FAC=FULIN(매입USD), BUYER=SP(매출USD)

---

## 데이터 샘플

| DATE | INV# | ITEM(T-code) | Color | QTY | FAC | Buy$ | BUYER | Sell$ |
|------|------|-------------|-------|-----|-----|------|-------|-------|
| 2026-02-03 | ST-26-V097 | T-82664-88 | SIGCTEXT BROWN/KAHKI-P1 | 75 | FULIN | 8.85/663.75 | BHARTIYA | 9.9/742.5 |

---

## ERP 설계 시사점

1. **B&S 한국/베트남 통합**: 동일 테이블, `region` 필드로 구분 (KR/VN)
2. **베트남 FAC = FULIN**: `factory_master`에 FULIN 등록
3. **T-코드 연동**: 베트남 B&S에서 T-코드로 아이템 식별 → Coach 마스터 연결
4. **통화 처리**: 한국(KRW/USD 혼합) vs 베트남(USD/USD)

---

## 타 파일과의 연결고리
- `SHP__bs-format.md` (SHP-002): 한국 B&S 비교
- `COO__weekly-main.md` (COO-001): 위클리 원천
- `INT__ax-survey.md`: FAC/BUYER 역전 확인
