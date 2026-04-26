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
