# S04: 출하/물류 프로세스

> **목적**: KR/VN 출하, 인보이스/PL, 3자 무역, 물류 관리를 통합 정리한다.

---

## 1. 출하 채널 (KR vs VN)

### 1.1 한국 출하 (MK 중심)

```
유성/씨원/씨앤에스 공장
  → 부산/인천 물류 창고 (INT-007 입고지정보)
    → 해외 SP 공장 (SEA/AIR/COURIER)
  또는
  → 국내 SP (시몬느 등) → 거래명세표(G코드)
```

**출하 관리 파일**:
| 파일 | 내용 |
|------|------|
| SHP-015 | 시몬느 다음주 출고 예정 |
| SHP-016 | 풍국 입고 예정 (roll/cbm/weight 포함) |
| SHP-012~013 | 시몬느 거래명세표 (검사 기반) |

**추가 사항**:
- **출고 날짜 ≠ 인보이스 날짜**: ETD 기준 이틀 차이 발생 (INT-001 #4)
- **1 INV = 1 partner 원칙** (INT-006 #53)
- **SIMONE 동일 PO → 2개 목적지(VN+KR) 분리 출고** (INT-002 #8)
- **입고지 정보 마스터**: SP+운송수단+창고주소, 약 50행 (INT-007 #62)

### 1.2 베트남 출하 (Coach/KS/MK VN)

```
FULIN 공장 → Patrick(패킹 담당, VNS-013) 패킹 상세 작성
  → "ON BEHALF OF SOLTO" 출하 (COD-008)
    → Switched B/L + Surrender B/L (VNS-006)
      → Freight Collect at Destination (FOB 조건)
        → SP 공장 (SEA/AIR)
```

**부킹 시 품목**: "**WOVEN FABRIC**" (실제 PVC인데 직물로 기재, VNS-006)

**인보이스 특이**:
- Account(청구처) ≠ Consignee(인도처) 분리 가능: 예) Account=D'LUXE HK, Consignee=DLX BAGS PH (VNS-015)
- Remark에 Plan 정보 기재: "2026 APR PLAN" (VNS-015)
- VN 샘플 인보이스도 벌크와 동일 3자 무역 구조 적용 (COD-008)

**출하 추적**: Coach 별도 추적(VNS-010), KS+MK 통합 추적(VNS-011) — 브랜드별 파일 분리

**PACKING STATUS**: pending → packed → shipped → delivered (VNS-002)

**출하 관리 파일 (VNS-001 Step1→4)**: **Booking request(5번) = 허브** (9개 파일 연결)
| Step | 파일 | 내용 |
|------|------|------|
| 1 | VNS-002~005 | 오더 정리 (KR 위클리 기반) |
| 2 | VNS-006 (★허브) | Booking request → GW/CBM → Tracking |
| 3 | VNS-012~014 | Shipping instruction → FULIN 패킹(Patrick) → Packing |
| 4 | VNS-015~016 | Invoice + PL → CUT OFF 마감 |

---

## 2. 인보이스 번호 체계

| 코드 | 의미 | 예시 | 사용처 |
|------|------|------|--------|
| **K코드** | 한국 해외 출고 | ST-26-K108 | 해외 SP에 발행 |
| **V코드** | 베트남 출고 | ST-26-V187 | VN → 해외 SP |
| **G코드** | 국내 거래명세표 | ST-26-G023 | 국내 SP (시몬느 등) |
| **0코드** | 전사지 전용? | ST-26-0220 | FULIN PP Film |

**인보이스 채번**: ST-YY-[코드][일련번호]

---

## 3. 3자 무역 구조

```
솔토 KR (서류상 판매자)
  → FULIN VN (실제 출하자, "ON BEHALF OF SOLTO")
    → SP 공장 (실제 수화인)

서류: Switched B/L (선하증권 교환)
결제: SP → 솔토 KR (T/T 60~90일) → FULIN VN
```

**증거**: COD-008("ON BEHALF OF SOLTO"), VNS-006("SWITCHED BILL" 시트), SHP-007(Bill to=STELLA 마카오, Notify=PT.YOUNG TREE 인도네시아)

**CONTRACT FILE** (INT-003 #24, INT-005 #45):
- **세무 목적** 3자 무역 서류 (세무사 3개월 주기 제출)
- VN COACH KS FILM 파일 기반 자동 생성 가능

---

## 4. SP별 물류 마스터 (VNS-017)

VNS-017에서 발견한 25개 포워더 + SP별 Cut-off/ETD/T/T:

| 목적지 | 대표 SP | T/T | 포워더 | Cut-off |
|--------|---------|-----|--------|---------|
| HK (3일) | DERUII, KWUN KEE | 3일 | FV/MP | FRI |
| PH (3일) | DLUXE, MERIT FOCUS | 3일 | FV/MP | 11AM MON |
| CAM (3일) | DLUXE, JOINT WELL | 3일 | ASI, HNA | TUE(10AM WED) |
| INDO (5~10일) | JS, WISE ELITE | 5~10일 | EUSU, STARCONCORD | FRI/THU |
| MYANMAR (8~9일) | ELITE, GIGI | 8~9일 | FV/ASIA | THU/FRI |

→ **ETA 자동 계산**: ETD + T/T = ETA
→ **Cutoff에 시간까지 명시**: "11AM MON", "TUE (10AM WED)" (VNS-017)
→ **월별 VESSEL 스케줄** 시트 별도 존재 (APR/MAR/FEB 등, VNS-017)
→ **SP-브랜드 다대다 관계**: "COACH-MK-KS" = 3개 브랜드 통합 거래 SP 존재 (VNS-017)

**특수 운송 코드** (INT-007 #63): NSE, SPC
**AIR P.P** = 항공 선불(Prepaid) 솔토 부담 (INT-007 #61)

**포워더 부킹 자동화** (INT-005 #46): 위클리 → 공장 납기 → 부킹 자동 추출
**풍국 부킹 디테일** = 출고예정리스트와 동시 생성 (INT-005 #44)

---

## 5. GW/CBM 계산 (VNS-007~009)

### 원단 두께별 롤 사양 (VNS-007에서 확인)

| 원단 | 두께 | M/roll | KG/roll | KG/M |
|------|------|--------|---------|------|
| Paper thin | 0.5mm | 30 | 15.13 | 0.504 |
| Thinner | 0.65mm | 30 | 25.12 | 0.837 |
| Super Soft | 0.95mm | 25 | 25 | 1.0 |
| Softer | 1.15mm | 25 | 34.8 | **1.392** |

→ **물류비 자동 계산**: 수량(M) ÷ M/roll × KG/roll = GW

---

## 6. 국내 출하 (거래명세표)

```
솔토인더스트리스 (개인사업자, 120-88-06572)
  → 시몬느액세서리컬렉션 / 풍국 등
    → 거래명세표 (ST-26-G###) + 세금계산서
```

**국내 바이어 특성** (INT-001 #7): **원화(KRW) 거래**, **세금계산서** 발행 (해외 SP와 다름)

**거래명세표 구조 (SHP-013)**:
- 품명, COLOR, 롤수, 수량, 단가, Total, REMARK(시즌)
- 하단: **롤별 미터수 상세** (30*97 = 97개 롤 × 30m)
- 검사보고서(SHP-012, 4Point System) 합격분만 반영

---

## 7. 이 문서에서 연결된 1차 원천

| 주제 | 핵심 1차 문서 |
|------|-----------|
| KR 출하 | SHP-012~016, MKO-001, INT-001(출고/인보이스 날짜차이), INT-007(입고지정보/AIR P.P) |
| VN 출하 워크플로우 | VNS-001~017, VNS-013(Patrick 패킹), VNS-015(Account≠Consignee) |
| 3자 무역 | COD-008, VNS-006(Surrender B/L), SHP-007, INT-003/005(CONTRACT FILE) |
| 인보이스 체계 | MKO-009, SHP-007/013/019, COD-008/010, INT-006(1INV=1partner) |
| GW/CBM | VNS-007~009 |
| Cut-off/포워더 | VNS-017(25개+시간+VESSEL), PO-020(AWOT), INT-005(부킹자동화), INT-007(NSE/SPC) |
| 국내 출하 | INT-001(원화/세금계산서), SHP-013(거래명세표), INT-002(SIMONE 분리출고) |
| PACKING STATUS | VNS-002(pending/packed/shipped) |

---

## 🆕 2026-04-22 INT-010 추가 반영

### 실출하일 자동 반영 (핵심 흐름)

**기존**: 위클리의 `actual_ship_date` 필드는 수기 입력

**변경**: 인보이스 발행이 **진실의 원천(Source of Truth)**이 되고, 위클리는 조회만
```
인보이스 발행 → shipments.actual_ship_date 기록
             ↓
위클리 actual_ship_date 필드 자동 갱신
```

### 분할 출고 (1 Order → N Shipments)

같은 주문 내에서도 여러 번 출고가 나갈 수 있다 (인보이스도 여러 개).

**표시 요구**:
1. 위클리 한 행의 실출하일 컬럼에 **복수 날짜** 표시
   - 예: `2026-03-10, 2026-03-25` 또는 축약 `3/10 외 1건`
2. 실출하일 컬럼 클릭 시 **분할 출고 상세 팝오버** — 각 인보이스별 날짜·수량
3. 분할 출고 시 **출고 수량 + 잔여 수량** 동시 표시
   - 예: 1,000m 완료 + 500m 예정

**스키마 관계**:
- `sales_orders` ↔ `shipments` = 1:N
- `shipments` ↔ `invoices` = 1:1 또는 1:N (1 출하 = 복수 인보이스 가능, 법인/개인 구분)

**위클리 집계 쿼리 필요**:
- `actual_ship_dates[]`: shipments 집계
- `shipped_qty_total`: shipments의 qty 합계
- `remaining_qty`: order_qty - shipped_qty_total

**출처**: INT-010 §7

---

## 🆕 2026-04-29 Commercial Invoice 16박스 양식 종합 (K108 + K130 PDF 풀스캔 반영)

> **출처**: MKO-009 (ST-26-K108), SHP-007 (ST-26-K130) 정밀 분석

### 1. 한국 표준 수출 인보이스 = 16박스 그리드

모든 솔토 Commercial Invoice는 **16개 번호 박스 그리드**:

```
Box 1: Shipper/Exporter         Box 8: No.& date of invoice
Box 2: Bill to / For account…   Box 9: No. & date of L/C
Box 3: Notify Party             Box 10: L/C issuing bank
Box 4: Port of loading          Box 11: Remarks
Box 5: Final destination
Box 6: Carrier
Box 7: Sailing on or about
Box 12: Marks and numbers       Box 13: Description of goods   Box 14: Qty/Price/Amount
Box 15: Tel/Fax/Email           Box 16: Signed by
```

### 2. 양식 변형 (라벨/컬럼/데이터 가변)

| 변형 요소 | 옵션 | 트리거 |
|---|---|---|
| Box 2 라벨 | "Bill to" / "For account&Risk messrs" | SP 관행 |
| Box 9 | L/C 번호 / "T/T" / 비어있음 | 결제 조건 |
| Box 10 | Bank info / 비어있음 | Box 11 또는 Box 13에 Bank 표시 가능 |
| Box 11 | 비어있음 / Bank info / DHL ACC | Carrier 항공이면 ACC 필수 |
| Box 12 | 비어있음 / 5필드 마커 (PO/ITEM/COLOR/QTY/CARTON/ORIGIN) | 3자무역 시 마커 필수 |
| Box 13 카테고리 | *PVC LEATHER / *FOB KOREA / *SAMPLE / *HS CODE | 인보이스 종류·조건별 |
| Box 14 컬럼 | 3 (Qty/Price/Amount) / 4 (Compensation 추가) | NC 보상 출고 가능성 |

→ ERP 양식은 **단일 통합 PDF 템플릿** + 박스별 빈/채움 토글로 처리. 템플릿 분기 X.

### 3. Box 13 Description 다중 PO 그룹 패턴

```
*[카테고리 마커 — *PVC LEATHER / *FOB KOREA 등]
*[HS CODE — *HS CODE: 5903 10 0000]
*[종류 마커 — *SAMPLE 등]

[그룹 1: SP의 PO# 라벨]
  [아이템 메인명 — 변형 표기 가능]
    [컬러 1 (#Pantone)]
    [컬러 2 (#Pantone)]
    ...

[그룹 2]
  [아이템 메인명 (다른 변형)]
    [컬러 1]
    ...
```

PO# 형식은 SP별 다름:
- 코치: WSPO203088, WSPO203270 (W로 시작)
- STELLA: DDSOGD26020090 (DD로 시작)
- 그 외: 알파벳+숫자 자유 형식

### 4. 회사 표기 불일치 — 양식 정리 필요

- **STPO** (MKO-006): "KAIMA BLDG"
- **인보이스** K108·K130: "KIMA BLDG"

둘 중 하나는 오타. 실제 빌딩명 확인 후 entity 마스터에서 단일화 필요.

### 5. Box 16 도장 + 서명

모든 인보이스 하단:
- 도장 이미지: SOLTO INDUSTRIES CO., LTD.
- 친필 서명 + 직책 (Michael Chang President)

→ ERP: `solto_entities.signature_image_path` (대표 1명 대리 서명) + 결재 시스템 마지막 결재자 서명도 추가 가능.

### 6. PDF 렌더링용 ERP 데이터 매핑

| Box | 데이터 소스 |
|---|---|
| 1 | `solto_entities` (KR_LEGAL: 솔토 법인) |
| 2 (라벨 가변) | `business_partners`(invoices.account_bp_id 우선, 없으면 sp_id) + `invoices.bill_to_label` |
| 3 | `business_partners`(sp_id) — 또는 "SAME AS ABOVE" |
| 4 | `shipments.port_of_loading` (KR/VN 자동) |
| 5 | `shipments.destination` |
| 6 | `business_partners`(forwarder_id) |
| 7 | `shipments.etd` |
| 8 | `invoices.invoice_number, invoice_date` |
| 9 | `invoices.lc_no_date` (없으면 비움 / "T/T") |
| 10 | `invoices.lc_issuing_bank` (없으면 entity bank info) |
| 11 | `invoices.remarks` + (Carrier=DHL 시) DHL ACC |
| 12 | `shipments.shipping_marks` JSONB (5필드: brand, po, item, qty, carton, origin) |
| 13 | 카테고리 마커 + HS code + (group_label/item_id/color_id) 그룹별 라인 |
| 14 | invoice_lines (qty, compensation_qty, unit_price, amount) — `show_compensation_col`로 컬럼 수 |
| 15 | entity 연락처 |
| 16 | 결재 마지막 단계 서명 + 도장 이미지 |

---

## 7. PDF 풀스캔 cascade 보강 (1차→2차 누락 사실)

### 7.1 인보이스 박스별 정밀 표기 (VNS-015)

| 박스 | 신규 사실 | DB 매핑 |
|------|---------|---------|
| Box 3 | **"B/L Consignee:" 라벨로 분리** — 청구처(Account & Risk)와 다른 실제 수하인 별도 명시 | `invoices.bl_consignee_name`, `bl_consignee_address` |
| Box 9 | 2줄 — 결제일("By T/T 90 days after shipment") + 인코텀즈("FOB HO CHI MINH") | `invoices.payment_term`, `payment_term_extra` |
| Box 10 | 5줄 고정 — Company / Bank Name / ADD / A/C No / Swift Code | `invoices.beneficiary_*` |
| Box 11 | "2026 APR PLAN" 자동 표기 (출하월 기준) | `invoices.plan_remark` |
| Box 12 | Marks & Numbers 11항목 (PO#/PRD/MATERIAL/SIZE/COLOR/Q'TY/ROLL/N.W/G.W/ORIGIN/Shipping Mark) — Booking Request와 동일 | `invoices.marks_payload` JSONB |
| Box 14 | Coach 인보이스만 **CM(Coach Material) + Tooling Cost** 컬럼 추가, 비어있을 때 "$ -" 표기 | `invoice_lines.cm_code`, `tooling_cost_usd` |
| Box 15 | 작성자 이메일 (예: michael@solto.biz) | `invoices.issued_by_email` |
| Box 16 | 서명 이미지 영역 | `invoices.signature_image_url` |

### 7.2 Booking Request (VNS-006) 시각 룰

- **빨강 강조 8셀**: Shipper / Consignee / WOVEN FABRIC / INV NO. / HSCODE(560394) / Shipping Mark `<SP명>` / FOB TERM / TELEX RELEASE/SURRENDER BILL
- **B/L 3-way 토글**: Original / Surrender / SWB → `shipments.bl_type` ENUM
- **Freight 2-way 토글**: Prepaid / Collect (FOB는 Collect 표준) → `shipments.freight_terms`
- **Service 토글**: Port/Port vs Port/Door → `shipments.service_type`
- **BL Nature Code**: 필리핀 통관 코드 ("24" = Bataan AFAB 자유무역지역) → `shipments.bl_nature_code`
- **Final destination 메모**: 자유무역지역 명시 → `shipments.final_destination_note`

### 7.3 Packing List (VNS-016)

Commercial Invoice 16박스 헤더 그대로 + 11컬럼 라인 그리드:
```
PO ORDER │ CM │ COLOR │ ORDER QTY │ ROLL NO │ ROLL'S Q'TY (MTS) │ CPS (MTS)
        │ TOTAL QTY │ N/W (KGS) │ G/W (KGS) │ ROLL Q'TY
```

- **CPS = Compensation** 결함분 보상 미터 (`shipment_lines.cps_qty_m`)
- 롤 번호 사용자 입력 순서 보존 (자동 정렬 X) — `shipment_lines.roll_sequence`
- TOTAL 행은 6개 합계 (ORDER/ROLL'S/CPS/TOTAL/N+G/ROLL_QTY) 자동
- 마지막 잔량 롤은 발주량 채우는 작은 수량(예: 8m)

### 7.4 CUT OFF (VNS-017) — 비정형 입력 + Tet

VESSEL 시트들은 정형 테이블이 아닌 자유 텍스트 5필드 블록:
```
Vessel: <name + voyage_no + (Direct/Transit)>
ETD HCM: <date>
ETA <port_code>: <date>
CFS CUT OFF: <time + date>
POL: <port_code>
```

- **LCL/FCL 이중 컷오프**: LCL은 CFS 1개, FCL은 CY + SI/VGM 2개 — `vessel_schedule.cfs_cutoff_at` / `cy_cutoff_at` / `si_vgm_cutoff_at`
- **Tet (베트남 설) Before/After 분리**: 명절 1~2주 항해 끊김 — `vessel_schedule.tet_phase` ENUM(BEFORE_TET/AFTER_TET/NORMAL)
- **카톡 임베디드**: VN Sales가 카톡으로 받은 일정을 캡처해서 시트에 직접 붙여넣음. ERP는 텍스트 붙여넣기 또는 이미지 OCR로 처리 (`vessel_schedule_inbox` 큐)
- **베트남어 메모 보존**: "tàu này dự kiến là tàu cuối trc tết"(설 전 마지막 배), "lịch sau tết"(설 이후 일정) — `vessel_schedule.local_note`
- **POL 코드**: CAT LAI (VNCLI), ICD TRANSIMEX 등 항구 마스터 — `code_master.PORT_CODE`
