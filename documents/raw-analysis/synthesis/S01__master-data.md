# S01: 마스터 데이터 체계

> **목적**: 솔토 ERP의 기초가 되는 마스터 데이터 체계를 정의한다.  
> **원칙**: Coach/MK 중심이되, 새 브랜드/거래선/공장 추가에 유연하게 대응할 수 있는 범용 구조.

---

## 1. 아이템 마스터 (Item Master)

### 1.1 현황: 동일 원단에 3가지 이상의 이름이 공존

솔토가 제조하는 원단은 **브랜드마다 다른 이름**으로 불린다.

| 솔토 내부명 (Common Name) | Coach Description | MK Article Name | MK 위클리 (한국) | SP PO Description |
|--------------------------|-----------------|----------------|---------------|-----------------|
| Nappa PU | Nappa Emboss Musika Bonded PU | MK SOLTO SAFFIANO PVC 0.6mm | MK SIG SM | MK SIG COATED TWILL SM (OUTLET BACKING) |
| Softer PVC 1.15mm | Softer1.15mm10.6cmSigCLuxePebb | MK SOLTO SAFFIANO PVC 1.0mm | MK SIG SEMI LUX SM | MK SIG SEMI LUX SM(MAINLINE/OFF PRICE BACKING) |

**출처**: VNS-009(Coach↔MK 매핑), PO-001(JS Description 6종), PO-004(POWER LOONG 중국어 컬러), MKD-004(PROPERWELL "COATED TWILL")

### 1.2 Description 정규화 규칙

**정규화 기준 주체 = MK 개발팀** (INT-004 #34). 개발팀이 아이템 정식 명칭을 확정하면 오더팀이 이를 기준으로 위클리에 입력한다.

**MK 약어 조합 규칙** (INT-006 #48):
```
MK SIG + [광택] + [사이즈] + [특수배킹만]
예: MK SIG SEMI LUX SM (OUTLET BACKING)
    MK SIG SM = 기본 (배킹 생략 = 90% 일반배킹)
```
- 배킹: **90%는 생략**(일반배킹), **10%만 특수배킹 표기** (INT-006 #55)

### 1.3 해결: 토큰 기반 마스터코드 + 교차 매핑

```
[내부 마스터코드]
  ├→ Coach CM# (T-코드): T-42379-01
  │   ├→ Cross app: T-82664 (교차 승인, COD-003)
  │   └→ CMP: T-42379-01-P코드 (유일 식별자)
  ├→ MK Article Name: MK SOLTO SAFFIANO PVC 0.6mm
  ├→ MK 위클리명: MK SIG SM
  ├→ SP별 Description 변형 (복수)
  ├→ BOM 코드: C022754 (MKD-015에서 확인)
  ├→ 솔토 자체 아티클 번호: ST-RPFT115(S)-BX-E08 (COD-003)
  └→ Marc Jacobs?: "Coach,MJ" 헤더 존재 (VNS-009) — 확인 필요
```

**이미 존재하는 시드 데이터**:
- VNS-009: Coach T코드 ↔ MK 아이템 12종 매핑
- VNP-014: 솔토 전체 아이템 스펙 1,013행 (Common Name + OLD/NEW CM#)
- VNS-005: SP별 Material Code 매핑 (FABMKS/LFAB/S-02-TE/TPMK)
- VNP-006: MK 벌크 제출 7년치 1,191행 (아이템+컬러 전수)

### 1.4 아이템 스펙 필드 (VNP-014 + MKD-015 기반)

| 필드 | 출처 | 예시 |
|------|------|------|
| common_name | VNP-014 | Softer PVC 1.15mm |
| coach_cm_number | COO-001, VNP-014 | T-79788-88 |
| mk_article_name | MKO-001 | MK SIG SEMI LUX SM |
| bom_code | MKD-015 | C022754 |
| composition | MKD-015, VNP-014 | PVC 89.4%, Polyester 9.6%, PU 1% |
| thickness_mm | MKD-015 | 1.15 |
| weight_gsm | MKD-015 | 880 |
| full_width_cm | MKD-015 | 142 |
| cutable_width_cm | MKD-015 | 139.5 |
| backing_type | VNP-014 | FELT BACKING / NON WOVEN |
| backing_code | VNP-014 | XS7803 |
| film_code | VNP-014 | 전사지 코드 (None=솔리드) |
| solto_article_no | COD-003 | ST-RPFT115(S)-BX-E08 |
| pdt_leadtime_weeks | VNP-014 | 4 |
| moq_sample | MKD-015 | 50M |
| moq_production | MKD-015 | 300M |
| lead_time_sample_weeks | MKD-015 | 3 |
| lead_time_production_weeks | MKD-015, COO-001 | 5 |
| country_of_origin | MKD-015 | KOREA |
| is_recycled | VNP-014 (NEW CM#) | true/false |
| pattern_scale | VNP-017 | 10.6cm / 21.33cm(JUMBO) |
| has_script | VNP-008, SHP-019 | WITH_SCRIPT / NO_SCRIPT |

---

## 2. SP(거래선) 마스터

### 2.1 현황: SP 그룹 + 법인 + 공장 + 코드 체계가 모두 다름

| SP 그룹 | 법인 수 | PO# prefix | 솔토 벤더코드 | Material Code 체계 |
|---------|--------|-----------|-----------|-----------------|
| SUPERL | 4 (CAM/SIGLO/MONTEREY/HK) | EH/EK/ES/CP | 000400_085 | TPMK |
| D'LUXE | 4 (CAM/BATAAN/TARLAC/HK) | 1000######MKTE B/P | 1111061 | S-02 + TE |
| STELLA | 3 (DD마카오/TP베트남/GOLDEN STAR) | DDPOGD/TPPOGD | | |
| Fashion Focus | 4 (PROSPECT/TRIPLE/FMF/FPF) | 408666/605929 | 102SO003 | 12A02 |
| VENTURA | 3 (HK/BD/CAM) | BWA/CWA | | B02-SH5 |
| JS | 3 (DG/JAK/BOYOLALI) | 1260131-### | | |
| PUNGKOOK | 3 (BENTRE/INDO/MM) | PN/PA | | FABMKS |
| KH EXPORTS | 1 (+중국법인) | MK77382/KH260206 | | LFAB |

**출처**: PO-001~030 전체, MKO-002, VNS-005

### 2.2 SP 코드 체계 상세

**LFAB 주의**: 같은 아이템이라도 **컬러별 다른 LFAB 코드** 부여 (VNS-005). 예: MK SOLTO SAFFIANO PVC 0.6mm → LFAB134800, LFAB44802, LFAB75235 (전부 같은 아이템, 다른 컬러).

**FABMKS**: MK 시스템 소속 코드 (풍국이 자체 코드가 아니라 **MK 바이어 시스템의 코드**를 사용). VNS-005에서 확인.

**KR↔VN SP명 매핑 차이 사례** (VNS-005, 54행):

| KR 위클리 (Stanley) | VN 팀 표기 |
|-------------------|-----------|
| DLUXE CAMBODIA | DLUXE CAM (LUENTHAI CAM) |
| DONGGUAN PROPERWELL | DG PROPERWELL-MK |
| CNDEGRE INTERNATIONAL | CNDEGRE |

### 2.3 SP 마스터 필드

| 필드 | 내용 |
|------|------|
| sp_group | SUPERL / DLUXE / STELLA 등 |
| sp_entity | 법인명 (SUPERL CAMBODIA CO., LTD.) |
| sp_country | 국가 |
| sp_factory_address | 공장 주소 |
| kr_display_name | 한국 위클리 표기 (DLUXE CAMBODIA) |
| vn_display_name | VN 팀 표기 (DLUXE CAM (LUENTHAI CAM)) |
| po_prefix | EH / BWA / DDPOGD 등 |
| solto_vendor_code | 000400_085 / 1111061 / 102SO003 |
| material_code_system | TPMK / LFAB / S-02-TE / FABMKS |
| payment_terms | T/T 60일 / 90일 / 30일 / 선불 |
| fob_port | BUSAN / FUZHOU / HCM |
| brands | Coach / MK / KS (복수 가능) |

### 2.3 결제 조건 현황 (SP별 상이!)

| 결제 조건 | SP |
|---------|-----|
| T/T 60일 | MK SP 대부분 (표준) |
| T/T 90일 | Coach, KS SP |
| T/T 30일 | CNDEGRE, FULIN |
| **선불(TT BEFORE)** | HUA QIANG, PROPERWELL |

**출처**: PO-015(CNDEGRE 30일), PO-025(HUA QIANG 선불), MKD-004(PROPERWELL 선불), INT-008(MK 60일), COD-008(Coach 90일)

---

## 3. HS코드

### 3.1 현황: 같은 제품에 4가지 HS코드 사용 중!

| 사용처 | HS코드 | 출처 |
|-------|--------|------|
| VNP-014 **공식 (PU)** | **39211391** | VNP-014 HS CODE 시트 |
| VNP-014 **공식 (PVC)** | **39211200** | VNP-014 HS CODE 시트 |
| SUPERL PO | 392112 | PO-010 |
| KH EXPORTS PO | 59031090 | PO-018 |
| VN 부킹 | 560394 | VNS-006 |
| 샘플 인보이스 | 5903100000 | SHP-007 |
| **FULIN HS CODE** | (별도 컬럼 관리) | VNS-007 |

→ **VNP-014의 39211391(PU) / 39211200(PVC)가 공식 기준**이어야 하지만, SP별로 다른 코드를 사용 중.
→ FULIN은 자체 HS코드를 별도 컬럼으로 관리 (VNS-007).
→ 통관 리스크 존재. ERP에서 **공식 HS코드를 마스터로 관리**하고, SP PO의 HS코드와 불일치 시 알림.

---

## 4. 컬러 마스터

### 4.1 Coach: T코드 + P코드 = CMP (유일 식별자)

```
CMP = T-79788-88-P15164
     (T-코드)   (P-코드)
Match item = T-79788-88-P15164-13  (CMP + 일련번호, VNS-002)
```

**T코드 구조**: `-88` / `-01` / `-56` 등 접미사 = 퀄리티 고유 코드 (INT-006 #49, `-92`도 존재)

**교차 승인**: T-79788-88 ↔ T-82664 (유사 퀄리티 간 승인 교차 적용, COD-003)

**PU COLOR CODE**: PVC면과 별도로 PU backing 컬러 코드 존재 (BLACK 001, CHALK 1682 등, VNV-002)

**Coach 내부 코드 추가**:
- **SR#** (Sample Request): SR0055098 (COD-006)
- **PO-CODE**: PS4BD1055-2 (COD-006)

**KS T코드** (VNS-003에서 확정):
- T-82442-88 = KS HB (Handbag) TEXTURED
- T-82443-88 = KS SLG (Small Leather Goods) TEXTURED

**출처**: VNS-002(Coach Shipment CMP 컬럼), COD-003, COD-006, VNS-003

### 4.2 MK: 텍스트 기반 (코드 없음)

```
MK Article Name + Color Name
MK SIG SEMI LUX SM + BROWN
```

**MK HIERARCHY**: Womens Accessories Outlet / Mainline 등 MK 전용 상품 분류 체계 (VNS-004)

→ **MK는 코드 체계가 없으므로 Description 정규화가 필수** (RPT-001)

### 4.3 컬러명 다국어 문제

| 언어 | 예시 | SP | 출처 |
|------|------|-----|------|
| 영어 | BROWN | 대부분 | |
| 번체 중국어 | 啡色(=BROWN), 米白(=VANILLA) | VENTURA, BELT MASTER | PO-007, PO-008, PO-023 |
| 간체 중국어 | 棕色(=BROWN), 银色(=SILVER) | POWER LOONG | PO-004 |
| Pantone | #12-2903, P17548 | MK NY, Coach | MKD-008, VNP-014 |

---

## 5. ML(Market Leftover) 규칙

### 5.1 공식 규칙 (VNP-016에서 확정)

| PO 수량 | ML 규칙 |
|---------|---------|
| < 300m (MOQ 미만) | 남은 재고 **전량** = ML |
| 300m ~ 1,000m | 솔토가 **5% 초과 재고** 부담 |
| 1,000m ~ 3,000m | 솔토가 **3% 초과 재고** 부담 |

### 5.2 ML 적용 범위

| 공장 | ML 존재 | 근거 |
|------|---------|------|
| **FULIN (VN)** | ✅ | VNP-016 (메인) |
| **한국 공장** | ✅ | INT-004 #37: **TR26 재고 = 한국도 ML 존재** |

→ **ML은 VN만의 개념이 아님!** 한국 공장(유성/씨원/씨앤에스)에서도 ML 발생.

### 5.3 ML 활용 프로세스

```
시즌 종료 → FULIN 재고 실사 → ML 확정 (VNP-016)
  → 리컬러 가능? (VNP-007, FULIN 판단: "ok to recolor" / "Can not recolor")
    → 가능: 리컬러 → 다음 시즌 사용 (비용 발생)
    → 불가: ML 재고로 보관 → RMPO 우선 소진 (VNP-004 STOCK 우선)
```

### 5.4 ML 데이터 관리 리스크

**현재: ML 3개 파일에 3중 입력 → 불일치 위험** (INT-003 #21)
- COO-002: "ML from ECV" 컬럼
- VNP-016: TOTAL MK STOCK
- MKO-001: 위클리 ML 컬럼

→ ERP에서: **단일 ML 테이블 → 3개 뷰로 자동 반영** (불일치 방지)

### 5.3 ML 추적 데이터

| 파일 | 내용 |
|------|------|
| VNP-016 | ML 총량 관리 (시즌별 재고) |
| VNP-007 | 리컬러 이력 (971행, 5년치) |
| VNS-002 | "ML use" SOURCE 컬럼 (출하 시 ML 소진 추적) |
| COO-002 | "ML from ECV" 컬럼 |

---

## 6. 법인/계좌 구조

### 6.1 솔토 법인

| 구분 | 법인명 | 대표 | 계좌번호 | 사용처 |
|------|--------|------|---------|--------|
| **법인** | SOLTO INDUSTRIES CO., LTD. | Michael Chang(장기원) | 311-**062859**-56-00015 | 해외 인보이스, 대부분 PO |
| **개인** | 솔토인더스트리스 | 장기원 | 311-**025129**-56-00015 | 일부 전사지 계약(SHP-017) |
| **VN DTP** | SKS INTERNATIONAL CO., LTD. | | | DTP 비용 청구(VND-004/005/007) |

**법인/개인 자동 구분 규칙** (INT-001 #6):
- **도착지가 해외** → 법인(SOLTO INDUSTRIES) 사용
- **도착지가 국내** → 개인(솔토인더스트리스) 사용
→ ERP에서: 출고 목적지 국가에 따라 인보이스 발행 법인 자동 결정

**SKS INTERNATIONAL** = DTP 전담 법인. FULIN과 동일 Amata Industrial Park 소재 (VND-004). DTP 샘플 비용(VND-004) + 디자인 비용(VND-005) + 벌크 비용(VND-007) = VN→KR 내부 청구.

**출처**: SHP-017(개인 계좌), SHP-018(법인 계좌), SHP-013(거래명세표 사업자번호 120-88-06572), VND-004(SKS), INT-001(도착지별 구분)

### 6.2 주소 이력 (3가지 발견!)

| 주소 | 출처 | 현재? |
|------|------|-------|
| 4/5 Floor, **KIMA BLDG**, 14, Teheran-ro 81-gil | 대부분 최신 문서 | **현재** |
| NO.1010 **LG TWINTEL Ⅱ**, 157-3 SAMSUNG-DONG | PO-015 CNDEGRE 계약서 | 구주소 |
| 2 floor, **Go Woon Bldg.**, 531, SAMSUNG-RO | PO-028 TANGERINE 주소 | 구주소 |

→ **SP 계약서에 구주소가 남아있음** — 업데이트 필요

---

## 7. 포워더(물류업체) 마스터

### 7.1 주요 포워더 (VNS-017에서 25개 확인)

| 포워더 | 용도 | 출처 |
|--------|------|------|
| **FV/MP** | VN 기본 포워더 (가장 다수) | VNS-017 |
| **AWOT Global** | KR 항공 고정 포워더 | PO-020, INT-007 입고지정보 |
| ASI | 캄보디아 전용 | VNS-017 |
| EUSU | 인도네시아 (JS) | VNS-017 |
| STARCONCORD | 인도네시아 (수라바야) | VNS-017 |

---

## 8. 원단 물성 마스터 (GW/CBM 계산 기초)

### 8.1 원단 두께별 롤 규격 (VNS-007)

| 원단 타입 | 두께 | M/roll | KG/roll | KG/M |
|---------|------|--------|---------|------|
| Paper thin | 0.5mm | 30 | 15.13 | 0.504 |
| Alpina | 0.62mm | **50** | 25.5 | 0.51 |
| Thinner | 0.65mm | 30 | 25.12 | 0.837 |
| Nappa | 0.78mm | **50** | 24.75 | 0.495 |
| Super Soft PVC | 0.95mm | 25 | 25 | 1.0 |
| Softer PVC | 1.15mm | 25 | 34.8 | 1.392 |

→ **롤당 미터수가 두께별로 다름** (25M/30M/50M). GW/CBM 자동 계산의 기초.
→ 롤 물리적 크기: 폭 142cm × 직경 21cm (VNS-008)

### 8.2 소재 타입 분류 (VNP-005)

| 타입 | 설명 |
|------|------|
| **PVC** | 메인 소재 (Coach SIG C, MK SIG 등) |
| **PU** | Nappa, Alpina 등 |
| **GP4** | Thinner/Thicker 세분류 (SHP-011) |

---

## 9. 이 문서에서 연결된 1차 원천

| 주제 | 핵심 1차 문서 |
|------|-----------|
| Description 정규화 | RPT-001, VNS-009, PO-001, PO-004, PO-005, INT-004(주체=개발팀), INT-006(약어규칙) |
| 아이템 스펙 | VNP-014, MKD-015, VNS-007, COD-003(솔토 아티클#) |
| SP 코드 체계 | VNS-005(4체계+SP명 매핑), PO-005/010/017/018 |
| HS코드 | VNP-014, PO-010/018, VNS-006, VNS-007(FULIN HS CODE), SHP-007(5903) |
| ML 규칙 | VNP-016, VNP-007(리컬러), VNS-002, INT-003(3중입력), INT-004(한국ML) |
| 법인/계좌 | SHP-017/018, SHP-013, PO-015/028, INT-001(도착지별 구분), VND-004(SKS) |
| 포워더 | VNS-017(25개), PO-020(AWOT), INT-007 |
| 컬러 | PO-004/007/008/023(다국어), VNV-002(PU COLOR CODE), VNS-003(KS T코드), COD-006(SR#/PO-CODE) |
| 원단 물성 | VNS-007/008/009(GW/CBM), VNP-005(PVC/PU/GP4) |


---

## 🆕 2026-04-22 INT-010 추가 반영

### 컬러 유효성 관리 (신규 요구)

**현실**: 같은 "BROWN" 컬러도 매년 바이어(MK/Coach) 컨펌 재승인이 필요하다. 유효기간이 끝나면 해당 컬러로 새 오더 진행 불가.

**요구**:
- 위클리 각 행의 컬러 옆에 **유효성 상태 칩** 표시
  - 🟢 유효 / 🟡 만료 임박 (D-30) / 🔴 만료 / ⚪ 미컨펌
- MK 컬러 스탠다드는 **4시즌 유효** (기존 확인 사항)

**스키마 보완 필요**:
- `color_variants.confirmed_at` (바이어 승인일)
- `color_variants.expires_at` (유효기간 종료일)
- `color_variants.buyer_approval_id` (승인 이력 FK)

### 단가 관리 대폭 확장 (핵심)

**현실**: 단가는 같은 제품이어도 **기간·재고 유형·수량 구간**에 따라 다르게 설정된다. 같은 PO 내에서도 서로 다른 단가로 수량을 나눌 수 있다.

**단가 결정 요인**:
1. **기간**: 시즌별/연도별 조정
2. **재고 유형**: 신규 생산 단가 vs ML 재고 단가 (ML은 이전 시즌 단가 유지)
3. **수량 구간**: 볼륨 할인
4. **특수 조건**: 써차지(긴급 생산 가산금), Tooling cost (Coach)

**스키마 보완 필요**:
- `price_lists` 확장: item_id + sp_id + effective_from/to + **price_source** (NEW/ML/CARRY_OVER) + volume_tier
- `sales_orders.price_source` 필드 추가 → 위클리/PI 행 분리 기준
- 같은 PO 내 단가 분리 → 위클리에 **동일 po_number로 복수 행**

**출처**: INT-010 §3, §4
