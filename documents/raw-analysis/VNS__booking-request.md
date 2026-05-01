# VNS-006: Booking request (DLUXE BATAAN SEA)

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/vietnam files/1. SALES TEAM/Unrelated to KR file/5. Booking request... |
| 역할 | **선박 부킹 요청서** — VN Sales 워크플로우의 **허브 파일** (VNS-001에서 9개 연결) |
| 시트 | Explaination (설명), **FOR IMPORT-SWITCHED BILL** (부킹 양식) |
| 예시 건 | DLUXE BATAAN / SEA / ST-26-V001 |

---

## Booking Request 양식

### 헤더
| 필드 | 값 |
|------|-----|
| Shipper | SOLTO INDUSTRIES CO.LTD |
| E-mail for B/L | **Julia** - julia@solto.biz |
| Contact | Julia / Mobile: **+84915 527 815** (베트남 번호!) |
| Consignee | **DLX BAGS PHILIPPINES, INC.** (D'LUXE 필리핀) |
| 주소 | SFB NO.3, LUZON AVENUE, FAB Mariveles, BATAAN |
| ATTN | **ANNABEL BENDIJO** |
| Notify Party | SAME AS CONSIGNEE |
| Freight | **FREIGHT COLLECT AT DESTINATION** (도착지 결제) |
| B/L Type | **Surrender** |
| Port of Discharge | MANILA/PHILIPPINES |
| Place of Delivery | MANILA/PHILIPPINES |

### 화물 정보
| Marks & Numbers | Description | ROLL Q'TY | G.W | VOLUME |
|-----------------|------------|----------|-----|--------|
| PO#: (기입란) | **WOVEN FABRIC** | 15 | 550.0 | 1.003 CBM |
| PRD CODE: | INV NO.: **ST-26-V001** | | | |
| MATERIAL CODE: | **HSCODE: 560394** | | | |

---

## 발견된 특이사항 ★★★

### 1. **Julia = VN Sales 팀 담당자 (솔토 베트남)**
- julia@solto.biz
- +84915 527 815 = 베트남 모바일
→ VN Sales팀의 출하 담당자 확정

### 2. "SWITCHED BILL" 시트명
- **Switched B/L** = 3자 무역에서 사용하는 선하증권 교환 방식
- FULIN(베트남) → SOLTO 명의로 B/L 전환 → SP에 발송
→ COD-008의 "ON BEHALF OF SOLTO" 구조의 선적 서류 버전

### 3. Description: "WOVEN FABRIC"
- 실제 제품: PVC 인조가죽
- 부킹 시: **WOVEN FABRIC** (직물)으로 기재
→ 통관/운송 목적 상 품목 분류 다를 수 있음

### 4. HS CODE: **560394**
- 이전 PO들: 392112(SUPERL), 59031090(KH)
- 부킹: **560394** → 또 다른 HS코드!
→ **같은 제품인데 3가지 다른 HS코드** 사용 중 — 통관 리스크

### 5. Freight Collect = 도착지 결제
- 운임: **수하인(SP)이 부담** (Freight Collect)
- FOB 조건과 일치 (출발지까지만 솔토 책임)

### 6. Surrender B/L
- B/L 원본 없이 도착지에서 인도 가능
- 동남아 근거리 운송에서 일반적

---

## ERP 설계 시사점

1. **부킹 양식 자동생성**: Shipment 파일 → 부킹 요청서 필드 자동 매핑
2. **Switched B/L 관리**: 3자 무역 B/L 전환 프로세스
3. **HS코드 통합**: 392112 / 59031090 / 560394 → 하나로 통일 필요
4. **Julia = VN 출하 담당**: `vn_contacts` (Julia, Jessica, Mary 등)

---

## 타 파일과의 연결고리
- `VNS__summary-sales.md` (VNS-001): 이 파일 = 허브 (9개 파일 연결)
- `COD__invoice-vn-sample.md` (COD-008): "ON BEHALF OF SOLTO" = Switched B/L의 근거
- `PO__eh-takeover-ph.md` (PO-010): HS Code 392112와 비교
- `PO__mk77382.md` (PO-018): HS Code 59031090과 비교

---

## 🆕 2026-04-29 PDF 풀스캔 (Booking Request 양식 정밀 분석)

### 분석 배경
xlsx Python 분석에서는 빨간색 강조 텍스트, 셀 그룹 구조, FOB TERM/SURRENDER 마커 위치를 놓침.
PDF로 변환해 양식의 시각적 구조를 정밀 재확인.

### 1) 페이지 구성 — 2페이지 양식

| 페이지 | 내용 |
|--------|------|
| Page 1 | "Already explained in general file" — 단일 줄 설명 (cover) |
| Page 2 | **실제 BOOKING REQUEST 양식 1매** |

→ 양식 자체는 단일 페이지. ERP 출력도 1page A4.

### 2) ★ 빨간색 강조 텍스트 (xlsx에서 손실됨)

PDF에서 **빨간 글자**로 강조된 셀:

| 위치 | 빨간 텍스트 | 의미 |
|------|------------|------|
| Shipper 라벨 옆 | `SOLTO INDUSTRIES CO.LTD` | 발신인 = 항상 솔토 (고정값) |
| Consignee 라벨 옆 | `DLX BAGS PHILIPPINES INC.` | 수하인 = SP명 (가변) |
| Description 컬럼 | `WOVEN FABRIC` | **품명은 항상 WOVEN FABRIC** (PVC 인조가죽 아님) |
| INV NO. 라인 | `INV NO.: ST-26-V001` | 인보이스 번호 = 솔토 인보이스 자동 매핑 |
| HSCODE 라인 | `HSCODE: 560394` | HS코드 — 부킹용은 560394 고정 |
| 하단 좌측 | `<DLX BAGS PHILS. INC.>` | Marks & Numbers의 Shipping Mark |
| 하단 | `FOB TERM` | 인코텀즈 |
| 하단 | `TELEX RELEASE/SURRENDER BILL` | B/L 처리 방식 |

**ERP 시사점**: 양식 출력 시 위 셀들은 **빨간 글자(red)로 렌더링** — 강조 = 가변 정보(체크 포인트).

### 3) 헤더 영역 — 4×2 그리드 구조 (PDF로 명확히 확인됨)

```
┌──────────────────────────── BOOKING REQUEST ────────────────────────────┐
│ * Please use capital letter                                              │
├─────────────────────────────────┬───────────────────────────────────────┤
│ Shipper: SOLTO INDUSTRIES...    │ BOOKING NUMBER:                       │
│ 4/5 FLOOR, KIMA BLDG, 14...     ├───────────────────────────────────────┤
│ SEOUL, REPUBLIC OF KOREA, 06168 │ E-mail or fax for B/L | Julia...      │
│ Tel: (82-2)2658-2042            ├──────────────────────┬────────────────┤
│ Fax: (82-2)2658-3717            │ Contact person: Julia│                │
│                                 ├──────────────────────┴────────────────┤
│                                 │ Tel & Fax No: Mobile: +84915 527 815  │
│                                 ├───────────────────────────────────────┤
│                                 │ Freight Prepaid/Collect: │ Original.. │
│                                 │ FREIGHT COLLECT AT DEST  │ Surrender  │
├─────────────────────────────────┼───────────────────────────────────────┤
│ Consignee: DLX BAGS PHILIPPINES │ Notify Party:                         │
│ SFB NO.3 LUZON AVENUE, FAB...   │ SAME AS CONSIGNEE                     │
│ Attn: ANNABEL BENDIJO           │                                       │
│ Tel: (63047)633-0088,...        │                                       │
└─────────────────────────────────┴───────────────────────────────────────┘
```

- Shipper 박스 = 좌측 큰 셀 (5줄 고정)
- 우측 박스 = BOOKING NUMBER / E-mail / Contact / Tel & Fax / Freight + B/L Type 5단
- Consignee/Notify Party = 좌우 분할 (Notify Party 비어있어도 박스 유지)

### 4) 운송 정보 — 5컬럼 (Place/Port/Vessel/Service)

```
┌──────────────┬──────────────┬──────────────┬─────────────────────┐
│Place of      │Port of       │Vessel/Voyage:│Service              │
│Receipt:      │Loading:      │              ├──────────┬──────────┤
│              │              │              │Port/Port:│Port/Door:│
├──────────────┼──────────────┼──────────────┴──────────┴──────────┤
│Port of       │Place of      │Door Delivery Address (Port/Door)    │
│Discharge:    │Delivery:     │                                     │
│MANILA/PHIL.  │MANILA/PHIL.  │                                     │
└──────────────┴──────────────┴─────────────────────────────────────┘
```

- "Service" 컬럼: **Port/Port** 체크 vs **Port/Door** 체크 (택1)
- Door Delivery 시 주소란 활성화

### 5) 화물 정보 (Marks & Numbers + Description + Estimation 3컬럼)

```
┌──────────────────────┬──────────────────────────┬──── ESTIMATION ────┐
│ Marks & Numbers      │ Description              │ ROLL Q'TY│G.W│VOL  │
├──────────────────────┼──────────────────────────┼──────────┼───┼─────┤
│ PO#:                 │ WOVEN FABRIC             │   15     │550│  1  │
│ PRD CODE:            │ INV NO.: ST-26-V001      │          │   │     │
│ MATERIAL CODE:       │ HSCODE: 560394           │          │   │     │
│ SIZE:                │ Final destination: AFAB..│          │   │     │
│ COLOR:               │ Mariveles, Bataan        │          │   │     │
│ Q'TY:                │ BL Nature Code "24"      │          │   │     │
│ ROLL NO.:            │                          │          │   │     │
│ N.W:                 │                          │          │   │     │
│ G.W:                 │                          │          │   │     │
│ ORIGINAL COUNTRY:    │                          │          │   │     │
│   VIETNAM            │                          │          │   │     │
│ <DLX BAGS PHILS.INC.>│                          │          │   │     │
├──────────────────────┴──────────────────────────┘          │   │     │
│ FOB TERM                                                   │   │     │
│ TELEX RELEASE/SURRENDER BILL                               │   │     │
└────────────────────────────────────────────────────────────┴───┴─────┘
```

- **Marks & Numbers (좌측)** = 포장 마크 라벨 11항목:
  - PO#, PRD CODE, MATERIAL CODE, SIZE, COLOR, Q'TY, ROLL NO., N.W, G.W, ORIGINAL COUNTRY: VIETNAM, `<Shipping Mark = SP명>`
- **Description (중간)** = 6항목:
  - WOVEN FABRIC (품명)
  - INV NO.: 솔토 인보이스
  - HSCODE: 560394
  - Final destination: 최종 도착지 (AFAB 같은 자유무역지역 명시)
  - BL Nature Code: 필리핀 통관 코드 (Bataan AFAB = "24")
- **ESTIMATION** = 3컬럼: ROLL Q'TY / G.W / VOLUME (CBM)

### 6) ★ 신규 발견 — Final destination + BL Nature Code

기존 분석에서 누락:

| 항목 | 값 (예시) | 의미 |
|------|---------|------|
| Final destination | "The Authority of the Freeport Area of Bataan (AFAB) Mariveles, Bataan" | 자유무역지역 명시 — 통관 분류 |
| BL Nature Code | "24" | 필리핀 통관 시 B/L 자연성 코드 |

→ ERP `shipments` 테이블에 다음 컬럼 추가 필요:
```sql
ALTER TABLE shipments
  ADD COLUMN final_destination_note TEXT,    -- "AFAB Mariveles..." 같은 자유무역지역
  ADD COLUMN bl_nature_code VARCHAR(10),     -- 필리핀 통관 코드 ("24" 등)
  ADD COLUMN shipping_mark VARCHAR(100);     -- "<DLX BAGS PHILS. INC.>"
```

### 7) ★ B/L 옵션 (3-way 토글)

```
Original / Surrender / SWB
```

- **Original**: 원본 B/L 발행 (격오지 SP, 신용장 거래)
- **Surrender**: 원본 회수 후 도착지 인도 (동남아 근거리 — 본 예시)
- **SWB (Sea Waybill)**: 비유통성 운송장 (운임 즉시 결제)

→ ERP: `shipments.bl_type` ENUM('ORIGINAL','SURRENDER','SWB')

### 8) ★ Freight 옵션 (2-way 토글)

```
Freight Prepaid / Collect:
FREIGHT COLLECT AT DESTINATION  (이 예시는 Collect)
```

- Prepaid: 송하인(솔토)이 운임 선불
- Collect: 수하인(SP)이 도착지에서 결제 — **FOB 조건 시 표준**

→ ERP: `shipments.freight_terms` ENUM('PREPAID','COLLECT')

### 9) 신규 발견 디테일 정리

| # | 항목 | 기존 분석 | PDF 재분석 |
|---|------|---------|-----------|
| 1 | 빨간 글자 강조 셀 | 미발견 | 8개 셀 (Shipper/Consignee/품명/INV/HS/Mark/FOB/Surrender) |
| 2 | Page 1 cover | 미언급 | "Already explained in general file" 1줄 |
| 3 | Marks & Numbers 11항목 | 일부만 | 전체 11항목 (PO#~Shipping Mark) |
| 4 | Final destination | 미언급 | 자유무역지역 명시(AFAB Mariveles 등) |
| 5 | BL Nature Code | 미언급 | 필리핀 통관 코드("24") |
| 6 | B/L 3-way 토글 | Surrender만 언급 | Original/Surrender/SWB 3택 |
| 7 | Freight 2-way 토글 | Collect 언급 | Prepaid/Collect 2택 + 표시문구 |
| 8 | Service 토글 | 미언급 | Port/Port vs Port/Door 토글 |
| 9 | Shipping Mark 표기 | 미언급 | `<SP명>` 부등호 감싸기 형식 |

### 10) ERP 설계 보완 (D04 §4 shipments)

```sql
ALTER TABLE shipments
  -- 운송 옵션
  ADD COLUMN bl_type           VARCHAR(15) DEFAULT 'SURRENDER',  -- ORIGINAL/SURRENDER/SWB
  ADD COLUMN freight_terms     VARCHAR(10) DEFAULT 'COLLECT',    -- PREPAID/COLLECT
  ADD COLUMN service_type      VARCHAR(15),                       -- PORT_PORT/PORT_DOOR
  ADD COLUMN door_delivery_address TEXT,
  
  -- 화물 정보
  ADD COLUMN shipping_mark     VARCHAR(100),    -- <DLX BAGS PHILS. INC.>
  ADD COLUMN final_destination_note TEXT,        -- AFAB Mariveles...
  ADD COLUMN bl_nature_code    VARCHAR(10),      -- "24"
  ADD COLUMN bl_description    VARCHAR(50) DEFAULT 'WOVEN FABRIC',  -- 통관 품명
  
  -- 운송 정보
  ADD COLUMN place_of_receipt  VARCHAR(100),
  ADD COLUMN port_of_loading   VARCHAR(100),
  ADD COLUMN port_of_discharge VARCHAR(100),
  ADD COLUMN place_of_delivery VARCHAR(100),
  ADD COLUMN vessel_voyage     VARCHAR(100);
```

### 11) PDF 출력 구현 시 (`renderBookingPdf()`)

- 빨간 글자 셀 8개를 별도 스타일(`{ color: '#FF0000' }`) 적용
- 헤더 4×2 그리드 + 운송 5컬럼 + 화물 3컬럼 = react-pdf View flexbox로 재현
- B/L/Freight/Service 토글: 선택값만 굵게(bold) 나머지는 회색
- 1page A4 고정 (오버플로 시 말줄임)
- A4 출력 권장 (Phase D 작업 — 부킹 자동 발송 Edge Function과 함께)

