# S03: 생산/공장 관리

> **목적**: 한국 3개 공장 + 베트남 FULIN + 전사지(선우테크/SKS) 생산 관리 프로세스를 정리한다.

---

## 1. 공장 체계

### 1.1 한국 공장 (MK 생산 80% 담당)

| 공장 | 코드 | 정식명 | 위클리 시트 | 오더리스트 특징 |
|------|------|--------|-----------|-------------|
| **유성** | W / YS | ㈜유성 C&F | T26 W, F26 W 등 | **델타 방식** — 변경분만 기록 (MKO-004) |
| **씨원** | M / C1 | 씨원케미칼 | T26 M | **전체 스냅샷** — 매번 전체 교체 (MKO-003) |
| **씨앤에스** | S / CNS | 씨앤에스 | T26 S | (별도 오더리스트 미확인) |

**공장별 오더리스트 구조 차이** (INT-004 #31):
- 씨원: **29컬럼** (공정/후처리/로트/BPA/CFM 포함)
- 유성: **12컬럼** (델타 방식)
- 씨앤에스: 위클리에서 **분홍=미출고, 노란=출고** 색상 코딩 (INT-006 #56)

**유성 델타 상세** (INT-004 #30):
- **추가** = 전체 빨강, **변경** = 변경부분만 빨강

**생산 리스크** (INT-004 #33): 출고 임박 변경 시 **공장 취소 확인 불가** — 공장에 취소 여부 확인하는 체계가 없음

**출처**: MKO-001(위클리), MKO-003(씨원), MKO-004(유성), INT-003/004/006

### 1.2 씨원 공장 공정 관리 (MKO-003)

씨원만 보유하는 공정 컬럼:
| 컬럼 | 예시 | 내용 |
|------|------|------|
| 공정 현황 | 출고완료/검사완료/AIR | 현재 공정 상태 |
| 후처리날짜 | "01/27 6200M" | 날짜+수량 혼재! |
| 로트번호 | FA26 1차, 2차, TR26, 재고 | 투입 차수 |
| BPA | | |
| CFM여부 | | 컨펌 여부 |

→ **씨원은 로트(차수) 관리를 하고 있음** — ERP에서 `production_lots` 테이블 필요

### 1.3 발주서 (MKO-006)

솔토 → 한국 공장 발행: **STPO-YY-NNN** 형식
| 필드 | 내용 |
|------|------|
| PO NO | STPO-25-440 |
| TO | ㈜유성 C&F |
| 결재 | 담당→과장→이사→이사 |
| REMARKS | 폭, 두께, 엠보, backing, NON PHTHALATE |

→ 위클리 Buying 단가 + 공장 배분 정보 → **발주서 자동 생성 가능**

### 1.4 3자 가공 (INT-002 #9)

**CNS 외부 위탁 가공**: 씨앤에스가 외부에 가공 위탁하는 경우 존재.
- 가공비 별도 발생
- 아이템 코드는 동일 유지
- G코드 = 거래명세표에도 사용 (INT-007 #60)

### 1.5 PO 분산 입고 (INT-002 #12)

PO 1건 → 공장에서 여러 차수에 걸쳐 생산/입고:
```
PO 1000m → 1차 LOT 400m → 2차 LOT 600m (VNP-004 STOCK+1ST+2ND LOT 구조)
```
→ **부분 투입(차수별) 프로세스** 관리 필요

---

## 2. 베트남 FULIN 공장

### 2.1 FULIN 역할

```
솔토 KR (face PVC/PU 원단 공급)
  + Backing supplier (별도 공급체인, VNP-018, 938행 backing 아이템)
    → FULIN (합성 생산)
      → FULIN ON BEHALF OF SOLTO (출하, COD-008)
        → SP 공장
```

**Backing 공급체인 상세** (VNP-018):
- Backing 소재는 **별도 supplier**에서 FULIN으로 공급 (Felt, Non-woven, Canvas 등)
- FULIN backing 재고: 현재 재고 → 현재 생산 → 예상 잔여 → 다음 LOT 입고
- 보고 체인: FULIN → VN Selena → KR James

**STPO 전달 프로세스** (VNP-004):
```
KR Stanley (STPO 발행) → VN Jamie (MK PO Detail 작성) → FULIN 공장 (생산)
  → STOCK 우선 소진 → 부족분 1st/2nd LOT 발주
```

### 2.2 FULIN 관련 프로세스

| 프로세스 | 파일 | 담당 |
|---------|------|------|
| PO 발주 (STPO 기반) | VNP-004 | Jamie (VN) |
| 일일 검사 업데이트 | VNP-009 | Selena (VN) |
| 출하 전 NC 검수 | VNP-010 | Selena |
| Backing 재고 | VNP-018 | Selena |
| 재고 실사 (시즌 종료) | VNP-016 | Jamie |
| 리컬러 판단 | VNP-007 | Jamie + FULIN |
| 전사지 발주/관리 | VNP-005 | Jamie ← Erica(KR) |

### 2.3 FULIN 검사 = 2단계 품질 관리

```
Step 1: FULIN 사전 검수 (VNP-010, 813행)
  → NC 발견 시 → 솔토 통보 → SP 통보 → CPS(보상)

Step 2: SP 수령 후 클레임 (VNP-003, 1,013행)
  → 콜아웃 → NC 접수 → 보상 출고
```

**출처**: VNP-003(NC recap), VNP-010(NC before shipment), SHP-012(4Point 검사)

---

## 3. 전사지(PP Film) 생산

### 3.1 공급 체인

```
선우테크 (청주, 한국) → 전사지(PP Film) 제조
  → FULIN (베트남) 또는 한국 공장
    → DTP(Digital Transfer Printing) by SKS INTERNATIONAL
      → 완제품 PVC 원단
```

### 3.2 전사지 발주/물류

**발주 타이밍** (INT-003 #23): 생산 **4~5주 전** 역산하여 발주. VN은 **주 1회** 발주.
**내부 이송** (INT-002 #10): 선우테크(청주) → VN/KR 공장으로 이송.
**발송 추적** (COD-011): 추적번호(Tracking#) 관리. 한 발송에 **복수 CM# 포함 가능** (T-79788-88 + T-87048-01).

### 3.3 전사지 관리 파일 체계

| 파일 | 관점 | 내용 |
|------|------|------|
| SHP-011 (전사지 오더현황) | **한국 출고팀** | 5종 수량(Connie/Reservation/RMPO), 4곳 재고 |
| SHP-020 (VN COACH KS FILM) | **한국 출고팀** | 6년치 전사지 마스터 (3,629행), Strategy stock, 월별 스케줄 |
| VNP-005 (FILM MANAGEMENT) | **VN PDT팀** | PVC/PU 별도, 날짜별 32시트, Erica 이메일 기반 |
| VND-001~003 (잉크 관리) | **VN Design팀** | DTP 잉크 **7색**(CMYK+LC/LM/R) 주간 재고/월간 회계/소비 계획 |
| VND-006 (DTP Bulk Tracking) | **VN Design팀** | DTP 벌크 수량 추적 (FULIN 공유) |
| VND-008 (Waste Data) | **VN Design팀** | DTP 폐기물 관리 (ESG 데이터) |

### 3.4a DTP 잉크/인쇄 설비 (VND-001)

**인쇄기**: S80610 × 4대 (Machine 1/3/6/7, 비연속번호)
**잉크 7색**: C(시안), M(마젠타), Y(옐로), BK(블랙), **LC(라이트시안)**, **LM(라이트마젠타)**, **R(레드=특수)**
→ **잉크 부족 = DTP 중단 = 전사지 생산 중단 = 원단 생산 지연** (생산 연속성 핵심)

### 3.3 전사지 5종 수량 (SHP-011)

| 수량 종류 | 의미 |
|---------|------|
| **Connie** | Connie 담당자(코치 본사)가 이메일로 보내는 필요 수량 |
| **Reservation** | 바이어 사전 배정 (예약) |
| **RMPO** | 확정 발주 수량 |
| **발주한 수량** | 선우테크에 이미 발주 |
| **Blanket** | 바이어 예약 (확정 전) |

### 3.4 전사지 인보이스 번호 체계

| 코드 | 의미 | 출처 |
|------|------|------|
| ST-26-K### | 한국 해외 출고 | MKO-009, SHP-007 |
| ST-26-V### | 베트남 출고 | VNS-015, COD-008 |
| ST-26-G### | 국내 거래명세표 | SHP-013 |
| ST-26-0### | 전사지 전용? | COD-010 |

---

## 4. 생산 관련 핵심 데이터

### 4.1 완제품 스타일 → 원단 역추적

| PO | 필드 | 예시 | 의미 |
|----|------|------|------|
| PO-019 (LIDUO) | **STYLE** | MK81-2 | 완제품 스타일 번호 |
| PO-019 (LIDUO) | **FACTORY** | GALLI #1138 | 최종 봉제 공장 |
| PO-009 (STELLA) | **Model Name** | KAIA TRAINER OAF26-16 | 완제품 모델 |
| PO-021 (PROSPECT) | **Maker Number** | 1065 | MK 봉제공장 번호 |

→ 원단 PO에 **완제품 정보**가 포함됨 → 역추적 가능

### 4.2 공장별 Allocation 메일 (매일)

```
위클리 변동분 추출
  → 유성/씨원 각 공장에 당일 변동사항 이메일 발송 (MKO-014, COO-007)
  → VN: 색상 코딩으로 변동 관리 (보라색=신규, 빨강=변경, 다음날 원색 복구)
```

---

## 5. 이 문서에서 연결된 1차 원천

| 주제 | 핵심 1차 문서 |
|------|-----------|
| KR 공장 | MKO-003(씨원29컬), MKO-004(유성12컬), MKO-006(발주서), INT-004(델타/취소불가), INT-006(CNS색상코딩) |
| 3자 가공 | INT-002(CNS 외부 위탁), INT-007(G코드) |
| FULIN | VNP-004(STPO+LOT), VNP-009(검사), VNP-010(NC), VNP-018(backing 938행) |
| 전사지 | SHP-011, SHP-020, VNP-005, VND-001~003(잉크7색), COD-011(추적번호), INT-003(발주타이밍) |
| DTP | VND-001(인쇄기4대), VND-006(벌크추적), VND-008(폐기물) |
| ML/리컬러 | VNP-016(ML규칙), VNP-007(리컬러) |
| 완제품 역추적 | PO-009/019/021 |
| Allocation | MKO-014, COO-007 |

---

## 🆕 2026-04-22 INT-010 추가 반영

### ML 관리 실무 추가 규칙

**Coach ML 관리 철학**:
1. 특정 수량이 부족할 것 같으면 **써차지(Surcharge) 지급** → 공장 우선 생산
2. 생산 완료 후 남은 재고는 ML로 보관
3. 다음 시즌에 ML 수량 확인 후 ML 우선 소진

**ML vs 신규 단가 이질성** (동일 PO 내 단가 분리의 근본 원인):
- ML 단가는 이전 시즌 생산 시점 단가 (고정)
- 신규 생산 단가는 현재 시점 단가 (원가 변동 반영)
- → 같은 PO를 위클리에서 2개 행으로 분리

**ML 조사 주기** (신규):
- **정기**: 매년 시즌 말 FULIN 실사 (기존 확인됨)
- **수시**: 새 오더 접수 시, **생산 발주 직전**에도 재조사

**ML 부족 처리 규칙** (신규):
| 부족량 | 처리 |
|--------|------|
| ≤ 10m | 바이어와 협의하여 그대로 출하 |
| > 10m | 추가 생산 발주 (STPO) |

**시사점**: STPO 발주 화면에서 ML 부족분을 자동 계산 + **10m 임계값 알림** 표시 필요.

**출처**: INT-010 §5

---

## 🆕 2026-04-29 결재 시스템 통합 (D11)

> **상세**: D11__approval-system.md

STPO 발주서 (MKO-006 §6 "담당→과장→이사→이사")는 단일 `approval_status` 토글이 아니라 풀 결재 워크플로우로 처리. 결재 완료 시 effect_handler가:
- production_orders.status = ISSUED
- 공장 이메일 자동 발송 (PDF 첨부)
- production_lots 자동 분배 (FULIN의 경우 STOCK + 1ST/2ND LOT — VNP-004 패턴)

---

## 🆕 2026-04-29 STPO 발주서 풀 양식 종합 (1차 PDF 정밀 분석 반영)

> **출처**: MKO-006 (STPO-25-440 풀스캔)

### 1. STPO 양식 = "내부 발주서" + "결재 도장 + 법적 효력 문서"

기존 분석은 STPO를 단순 데이터(공장/아이템/수량/단가)로 다뤘으나, 실제 PDF는 **법적 효력을 갖는 양식 문서**:
- 4단 결재 (담당→과장→이사→이사) 도장 + 발행자 서명 (For and on behalf of SOLTO)
- 수령자 서명 (CONFIRMED & ACCEPTED BY) — 공장이 받고 서명 후 회신
- 도입 문구 / 법적 REMARK 고정 텍스트

### 2. 양식 구조 (12개 영역)

```
①  발행자 헤더 (좌상단)        ②  결재란 4단 (우상단)
③  제목 PURCHASE ORDER (가운데)
④  PO NO + DATE
⑤  TO + ATTN (수신처)
⑥  도입 문구 ("THIS IS TO CONFIRM...")
⑦  라인 테이블 (7컬럼 × N그룹 × N컬러)
⑧  TOTAL QTY & AMOUNT
⑨  DELIVERY / PACKING / PAYMENT 조건
⑩  REMARKS 6항 (제품 사양, 6번은 빨강 강조)
⑪  COLOR STD 블록 (STD 동일 + NON PHTHALATE)
⑫  법적 REMARK + 좌측 CONFIRMED & ACCEPTED + 우측 발행자 서명
```

### 3. 라인 구조 (다중 그룹 / 다중 컬러)

```
DESCRIPTION 그룹 1: PVC LEATHER + MK SIG SEMI LUX SM
  EMBOSS=TRANS'26, 컬러 11색 × 단가 단일 ($7.25)
DESCRIPTION 그룹 2: (양식 허용. 이 샘플은 1그룹만)
```

→ DB 구조: `production_orders` 헤더 + `production_order_lines` (group_no/item/color/qty/price/amount). 기존 단일 item/color 컬럼은 폐기.

### 4. REMARKS 6항 정형화 가능

REMARKS는 자유 텍스트가 아니라 **6항 정형 패턴**:
1) Cuttable / Full width
2) Thickness
3) Emboss
4) Backing
5) Martindale Abrasion (또는 다른 시험 등급)
6) 작업 주의사항 (광택 주의, NON PHTHALATE 등)

→ DB: `production_order_remarks (po_id, seq, text, is_warning)` 테이블 분리. items 마스터에서 자동 채움 가능 (Width/Thickness/Emboss/Backing은 items 컬럼).

### 5. 법적 텍스트는 템플릿 고정

- 도입 문구: "THIS IS TO CONFIRM OUR AGREEMENT ON PROCESSING CHARGE OF THE FOLLOWING GOODS IN ACCORDANCE WITH THE PARTICULARS GIVEN BELOW :"
- 법적 REMARK: "QUALITY OF THE GOODS MUST BE OF USUAL STANDARD AND SIZE AND SAME AS SAMPLE SUBMITTED OR CONFIRMED. IF NOT, BUYERS HAVE THE OPTION TO CANCEL ABOVE PURCHASING ITEM(S)."
- COLOR STD 노트: "STD와 동일하게 작업해주세요. NON PHTHALATE 작업 요망"

→ 템플릿으로 고정. 사용자 편집 불가(or admin 전용).

### 6. 결재 + 서명 = D11 결재 시스템 통합

- 결재란 4단 = approval_steps (4 단계, APPROVE 타입)
- For and on behalf of 서명 = 마지막 결재자 서명 또는 solto_entities.signature_image_path
- CONFIRMED & ACCEPTED BY = 공장이 받고 서명 (PDF 출력 후 외부 처리)

### 7. ERP 매핑 시사점 (재정리)

| STPO 영역 | DB 위치 |
|---|---|
| 결재 4단 + 발행자 서명 | `approval_requests` + `approval_steps` (D11) |
| PO NO 자동 채번 | `generate_stpo_number()` (이미 있음) |
| TO / ATTN | `business_partners` + `production_orders.attn` |
| 도입 문구 | 템플릿 고정 (PDF 렌더 시) |
| 라인 테이블 | `production_order_lines` (group_no/item_id/color_id/qty/price/amount) |
| DELIVERY/PACKING/PAYMENT | `production_orders.delivery_to/packing/payment_terms` |
| REMARKS 6항 | `production_order_remarks` (자동 채움 + 수동 보강) |
| COLOR STD 노트 | `production_orders.color_std_note` + `non_phthalate` |
| 법적 REMARK | 템플릿 고정 |
| CONFIRMED & ACCEPTED | (공장 서명 받기) — 이메일 회신 PDF 첨부로 처리 |
