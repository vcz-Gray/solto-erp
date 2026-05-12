# PO-009: DDPOGD26020238.pdf

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/mk 오더/각종 PO장 예시/DDPOGD26020238.pdf |
| SP | **STELLA INTERNATIONAL TRADING (MACAO COMMERCIAL OFFSHORE) LIMITED(DD)** |
| PO# | **DDPOGD26020238** |
| 형식 | PDF 1페이지 |
| 날짜 | 2026-02-07 |

---

## PO 구조

### 헤더
| 필드 | 값 |
|------|-----|
| Issuer | STELLA INTERNATIONAL TRADING (MACAO) — **(DD)** |
| Factory | **PT.YOUNG TREE (SURABAYA)** = PT.YOUNG DD |
| Status | OPEN 1 |
| Payment | **T/T 60 DAYS AFTER SHIPMENT** |
| Delivery Terms | **C&F HP (BY SEA)** |
| Brand | **MICHAEL KORS** |
| Contact(SP) | **LAYLI** |
| Email | purchase7.yn@stella.com.hk |
| Vendor | Solto / Attn: **James** |
| Merchandiser | **NENO** |
| Ship To | PT.YOUNG TREE INDUSTRIES, Sidoarjo 61261, INDONESIA |
| Bill To | STELLA INTERNATIONAL (MACAO) |

### 라인아이템 컬럼
```
Materiel No | Description | Unit | Quantity | Price | Amount | Required date
```

### ★ Materiel No = STELLA 내부 코드

| Materiel No | Description | Color | Qty | Price | Model Name |
|-------------|-------------|-------|-----|-------|-----------|
| **MI1BDL** | 0.75MMX137CM MK SIG COATED TWILL SM-THINNER PVC (50G NON WOVEN) | BROWN | 14 | 7.45 | MI250400/KAIA TRAINER OAF26-16 |
| **MI1LEW** | 0.75MMX137CM MK SIG COATED TWILL SM-THINNER PVC (50G NON WOVEN) | VANILLA | 12+2 | 7.45 | 동일 |
| **MI2NZB** | 139.5CM MK SIG COATED TWILL SMAIL WITH OUTLET/OFF PRICE BACKING (MK SIG SM (OUTLET) FW) | BROWN | 150 | **0** | 동일 |

---

## 발견된 특이사항 ★★★

### 1. "(DD)" = STELLA의 마카오 법인 코드
- DDPOGD = DD(마카오 법인) + PO + GD(Goods?) + YYMMNNNN
- PO-027의 TPPOGD = **TP**(베트남 법인) + POGD
→ STELLA 그룹 법인별 PO# prefix 확정: DD=마카오, TP=베트남

### 2. "C&F HP" = Cost & Freight Haiphong
- C&F = CNF (Cost and Freight)
- HP = **Haiphong** (하이퐁항)
→ MKO-001 위클리 DESTINATION "VN(HAIPHONG)"과 일치

### 3. Materiel No 코드: MI1BDL, MI1LEW, MI2NZB
- **MI** = Material Item
- **1/2** = 아이템 분류번호
- **BDL/LEW/NZB** = 컬러코드? (BDL=Brown?, LEW=?, NZB=?)
→ STELLA 고유 소재 코드 체계

### 4. Model Name = 완제품 모델명
- **MI250400 / KAIA TRAINER OAF26-16** → KAIA = MK 핸드백/슈즈 라인
- **OAF26-16** = Outlet Accessories Fall 26 16번째?
→ 최종 완제품(핸드백/신발)과 원단 PO가 직접 연결됨!

### 5. "SMAIL" = 오타 (SMALL의 오타)
- "MK SIG COATED TWILL **SMAIL**" → SM의 오타
→ SP PO에 오타가 빈번 — 자동 보정 필요

### 6. Price = $0 행 존재
- MI2NZB: Qty=150, Price=**0** → 무상 제공? 또는 가격 미확정?

### 7. 3자 구조: STELLA 마카오(발행) → SOLTO(공급) → PT.YOUNG TREE 인도네시아(수화)
- SHP-007에서 확인한 Invoice Bill to=STELLA MACAO, Notify=PT.YOUNG TREE와 일치

---

## ERP 설계 시사점

1. **STELLA Materiel No 매핑**: MI1BDL → MK SIG SM THINNER BROWN
2. **Model Name → 완제품 연결**: KAIA TRAINER OAF26-16 → 어떤 완제품에 원단이 들어가는지 추적
3. **"SMAIL" 오타 자동 보정**: Description 정규화 시 오타 사전 필요
4. **$0 가격 행**: 가격 미확정 상태 관리 (`price_status=PENDING`)
5. **C&F HP → 목적지 자동 추출**: 운송 조건에서 항구명 파싱

---

## 타 파일과의 연결고리
- `SHP__sample-invoice-stella.md` (SHP-007): STELLA Invoice (동일 3자 구조)
- `MKO__ceo-report.md` (MKO-008): STELLA INTERNATIONAL (INN) PO# DDPOGD 확인
- `PO__tppo.md` (PO-027): STELLA TP(베트남) 법인 PO 비교
