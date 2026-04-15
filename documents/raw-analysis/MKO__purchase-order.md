# MKO-006: MK 오더팀 - 발주서.xls

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/mk 오더/MK 오더팀 - 발주서.xls |
| 형식 | SOLTO → 한국 공장 발행 발주서 (Purchase Order) |
| 시트 수 | 1개 (MK) |
| 대상 | 발주처: 솔토 → 수주처: ㈜유성 C&F |
| 시즌 | TRANS'26 |

---

## 문서 구조

**발주서 (PURCHASE ORDER)**  
SOLTO INDUSTRIES CO., LTD. → ㈜유성 C&F

---

## 헤더 정보

| 필드 | 값 | 비고 |
|------|-----|------|
| TO | ㈜유성 C&F | 유성 공장 |
| ATTN | 조학동 전무님, 조덕호 팀장님 | 담당자명 |
| PO NO | STPO-25-440 | 솔토 발행 PO번호 |
| DATE | (2025-10 추정) | Excel 시리얼 45992 |
| 결재란 | 담당 / 과장 / 이사 / 이사 | 내부 결재 구조 |

---

## 발주서 PO 번호 형식

```
STPO-YY-NNN

ST   = SOLTO
PO   = Purchase Order
YY   = 연도 (25 = 2025)
NNN  = 일련번호 (440)
```

---

## 라인 아이템 구조

**컬럼**: DESCRIPTION | EMBOSS | WIDTH&THICKNESS | COLOR | QUANTITY | U/PRICE(FOB) | AMOUNT

| 섹션 | 아이템 | 컬러 | 수량(m) | 단가(USD) | 금액 |
|------|--------|------|--------|---------|------|
| PVC LEATHER | MK SIG SEMI LUX SM (TRANS'26) | BALLET | 119 | 7.25 | 862.75 |
| | | BLACK | 1,083 | 7.25 | 7,851.75 |
| | | BRIGHT WHITE | 177 | 7.25 | 1,283.25 |
| | | BROWN | **22,308** | 7.25 | 161,733.00 |
| | | EGGSHELL/DK TONAL | 1,199 | 7.25 | 8,692.75 |
| | | HONEYWHEAT/LT TONAL | 6 | 7.25 | 43.50 |
| | | LT BERRY SORBET/LT TONAL | 77 | 7.25 | 558.25 |
| | | LODEN/LT TONAL | 1,324 | 7.25 | 9,599.00 |
| | | OPTIC WHITE/NAVY | 36 | 7.25 | 261.00 |
| | | PRIMROSE/PINK | 560 | 7.25 | 4,060.00 |
| | | VANILLA | **17,434** | 7.25 | 126,396.50 |
| **합계** | | | **44,323m** | | **USD 321,341.75** |

---

## 하단 조건

| 항목 | 내용 |
|------|------|
| DELIVERY | TO BUSAN (부산 납품) |
| PACKING | STANDARD EXPORT PACKING |
| PAYMENT | T/T |

### REMARKS (제품 사양)
1. Cuttable / Full width: **139cm**
2. Thickness: **1.20mm**
3. Emboss: **MK Pebble Emboss**
4. Backing: Nonwoven (100% Polyester)
5. Martindale Abrasion: Grade (기준값)
6. **광택 주의** (광택 관련 특별 지시)

### COLOR STD 지시
- "STD와 동일하게 작업해주세요" → 개발팀 컬러 스탠다드 기준 작업 지시
- **NON PHTHALATE 작업 요망** → 환경 규제 준수 (PHTHALATE FREE)

---

## 발견된 특이사항

### 1. 발주서 PO 번호 형식: STPO-YY-###
- 솔토가 자체 발행하는 공장 발주서 번호
- SP의 PO번호(SP → 솔토)와 구별됨
- → ERP에서 `internal_po_no` 별도 관리

### 2. 부산 납품 지시
- DELIVERY TO BUSAN → 부산 신항/창원 신항 CFS로 납품
- INT__ai-sample-weekly.md의 `입고지 정보` 시트와 연동

### 3. 제품 사양 정보 (REMARKS)
- 폭(139cm), 두께(1.20mm), 엠보(MK Pebble Emboss), 원단 구성(100% PO 부직포)
- 이 스펙 정보가 FDS(Fabric Detail Sheet)와 연동되어야 함

### 4. NON PHTHALATE 요구
- 환경 규제 항목 (프탈레이트 프리)
- COACH, MK 모두 환경 기준 준수 요구
- → ERP에서 생산 지시 시 NON PHTHALATE 자동 표기

### 5. 광택 주의
- Semi Lux 아이템 = 유광 가공
- 공장 작업 시 광택 수준 엄격 관리 필요

### 6. 결재 구조
- 담당 → 과장 → 이사(2명) 결재
- ERP의 문서 승인 워크플로우 필요

### 7. BROWN(22,308m) + VANILLA(17,434m) 집중
- 전체 44,323m 중 BROWN+VANILLA = 39,742m (89.7%)
- MK SIG SEMI LUX SM의 주력 색상 = 브라운/바닐라

---

## ERP 설계 시사점

1. **`internal_purchase_orders` 테이블**: STPO-YY-### 내부 발주서
   - `internal_po_no`, `factory_id`, `season`, `item_id`
   - `width_cm`, `thickness_mm`, `emboss_type`, `backing_type`
   - `color_std_ref`: 컬러 스탠다드 참조
   - `is_non_phthalate` (boolean)
   - `delivery_to` (BUSAN 등)

2. **FDS 연동**: 폭/두께/엠보/원단 구성 → `item_specifications` 테이블에서 자동 불러오기

3. **발주서 자동생성**: 위클리의 Buying 단가 + 공장 배분 정보로 자동 생성 가능

4. **결재 워크플로우**: 담당→과장→이사 승인 단계

5. **NON PHTHALATE 자동 표기**: 환경 기준은 모든 발주서에 기본 포함

---

## 타 파일과의 연결고리
- `MKO__weekly.md` (MKO-001): Buying Unit Price → 발주서 단가 원천
- `MKD__fds.md`: 제품 사양 (폭, 두께, 엠보, 원단 구성)
- `INT__ai-sample-weekly.md`: 입고지 정보 — 부산 납품 창고
- `MKO__factory-yusung.md` (MKO-004): 유성 공장 오더 관리
