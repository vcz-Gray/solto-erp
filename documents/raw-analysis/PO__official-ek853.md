# PO-020: Official order - SOLTO - EK853.pdf

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/mk 오더/각종 PO장 예시/Official order - SOLTO - EK853.pdf |
| SP | **(SP명 미기재)** — EK prefix → SIGLO(CAM) 계열? |
| PO# | **EK853** |
| 형식 | PDF 1페이지 — 매우 간결한 이메일 형식 PO |
| 날짜 | 2026-01-30 |

---

## PO 구조 — ★ 최소 형식!

```
Official purchase order
Supplier: SOLTO INDUSTRIES CO., LTD.
Attn: JAMES LEE / KELLY JUNG
Tel: (82) 2 2658 2042

PO NO: 30012026: EK853
PO DATE: 30-01-2026

PO details:
• Article name: MK SIG SM
• Season: FW'26
• Color: BROWN
• Qty: 30 mtrs
• Shipment terms: FOB Korea
• Ship mode: Air freight
• Forwarder details:
  Olivia Jeon (전지은)
  AWOT Global Logistics (Korea) Co., Ltd.
  406, Kolon Science Valley, 43, Digital-ro 34-gil, Guro-gu, Seoul
  Tel: +82 2 6925 7232
  Email: olivia_jeon@awotglobal.com
```

---

## 발견된 특이사항 ★★★

### 1. 가장 간결한 PO — 이메일 형식
- 다른 SP: 표 형식 / 복잡한 양식
- 이 PO: **텍스트 리스트** → 이메일 본문을 PDF로 저장한 것
→ PO 양식이 **구조화된 표가 아닌 경우도** 있음 = 파싱 난이도 높음

### 2. **AWOT Global Logistics = 솔토의 포워더(물류업체)** 확인!
- **Olivia Jeon (전지은)** — 한국인 담당자
- AWOT Global Logistics (Korea) Co., Ltd.
- 주소: 구로구 디지털로 코오롱사이언스밸리
- INT-007(입고지 정보)에서 "AWOT GLOBAL 공항 입고지"와 일치!
→ **AIR FREIGHT 시 AWOT = 솔토의 고정 항공 포워더**

### 3. PO#: "30012026: EK853"
- **30012026** = 30/01/2026 = 날짜!
- **EK853** = SIGLO(CAM)의 EK prefix + 853번
→ PO-011의 EK-202602/00887과 같은 SIGLO 계열이지만 **PO# 형식이 완전히 다름**

### 4. 솔토 담당자: JAMES LEE / KELLY JUNG
- JAMES = james@solto.biz (MKD-015 FDS에서 확인)
- KELLY = kelly@solto.biz (MKD-004 VNPP PO에서 "Kelly" 확인)

### 5. MK SIG SM 30m = 소량 샘플
- FW'26 시즌, Air freight → **긴급 소량 샘플 오더**

---

## ERP 설계 시사점

1. **비정형 PO 파싱**: 표 형식이 아닌 텍스트 리스트 → LLM 기반 파싱 필수
2. **포워더 마스터**: AWOT Global = 항공 고정 포워더 → `forwarder_master` 테이블
3. **PO# 형식 다양성**: 동일 SP(SIGLO)인데 PO# 형식이 2가지 (EK-YYYYMM/NNNNN vs EK###)

---

## 타 파일과의 연결고리
- `PO__ek.md` (PO-011): SIGLO(CAM) 정규 PO (다른 형식)
- `INT__ai-sample-weekly.md` (INT-007): 입고지 정보 "AWOT GLOBAL" 확인
- `SHP__pungkook-incoming.md` (SHP-016): 포워더 부킹 정보
