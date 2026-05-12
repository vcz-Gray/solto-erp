# SHP-019: ST-26-K131 FULIN PP FILM 27000M AIR.xls

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/출고/8. 전사지 인보이스,패킹리스트,contract file/ST-26-K131 FULIN PP FILM 27,000M 2026.02.27 AIR.xls |
| 역할 | 전사지(PP Film) Commercial Invoice + Packing List 세트 |
| 시트 | inv (55행), pack (61행) |
| INV# | ST-26-K131 |
| 운송 | **AIR SHIPMENT** |

---

## inv 시트 (Commercial Invoice)

### 헤더
| 필드 | 값 |
|------|-----|
| Shipper | SOLTO INDUSTRIES CO LTD |
| Consignee | FULIN PLASTIC INDUSTRY JOINT STOCK (TAX CODE: 02 00109445 002) |
| Notify Party | SAME AS ABOVE |
| 주소 | Plot 109, Amata Industrial Park, Long Binh Ward, Dong Nai Province, Vietnam |
| ATTN | **JOHN HUYNH** |
| Final destination | HOCHIMINH, VIETNAM |
| Remark | **CNF HOCHIMINH, VIETNAM** / **AIR SHIPMENT** |

### 라인 아이템 — 전사지 컬러별 상세

**1) 10.6cm Lghtwght PVC Reps NO SCRIPT (No Script 타입)**

| Color | QTY(m) | U/PRICE | Amount |
|-------|--------|---------|--------|
| SIGCTEXT LT CHALK - P25579 | 200 | 3.0 | 600 |
| SIGTEXT OFF WHITE - P16882 | 4,500 | 3.0 | 13,500 |
| SIGCTEXT WALNUT - P24089 | 1,450 | 3.0 | 4,350 |
| SIGCTEXT CHALK - P24583 | 3,800 | 3.0 | 11,400 |
| SIGCTEXT GRAY - P25160 | 1,100 | 3.0 | 3,300 |
| SIGCTEXT LT CHALK - P25579 | 1,000 | 3.0 | 3,000 |
| SIGCTEXT SMOKE GREY - P25569 | 1,100 | 3.0 | 3,300 |
| SIGCTXT DKCHRCOL OP2 - P25147 | 150 | 3.0 | 450 |

**2) 10.6CM SIG C LUXE PEBBLE PVC CNV (WITH SCRIPT 타입)**

| Color | QTY(m) | U/PRICE | Amount |
|-------|--------|---------|--------|
| GP4-SIGCTEXT WALNUT - P24089 | 3,000 | 3.0 | 9,000 |
| SIGCTEXT CHALK - P24583 | 8,000 | 3.0 | 24,000 |
| SIGCTXT BLACK - P25331 | 2,200 | 3.0 | 6,600 |
| SIGCTXT DKCHRCOL OP2 - P25147 | 500 | 3.0 | 1,500 |

**TOTAL: 27,000m / 2PLT(19ROLL) / $81,000**

---

## 발견된 특이사항

### 1. 전사지 = NO SCRIPT / WITH SCRIPT 구분
- **NO SCRIPT**: 로고 없는 버전 (10.6cm Lghtwght PVC Reps)
- **WITH SCRIPT**: 로고 있는 버전 (10.6CM SIG C LUXE PEBBLE PVC CNV)
- SHP-011의 Core color 시트 "10.6CM WITH SCRIPT / NO SCRIPT" 구분과 일치!

### 2. GP4 prefix
- `GP4-SIGCTEXT WALNUT` → GP4 = 특정 backing/두께 타입
- SHP-011의 "GP4 Thinner/Thicker" 컬럼과 연결

### 3. P코드 = Coach 컬러 코드
- 전사지 인보이스에도 P코드(P25579, P24089 등) 사용
- 전사지 컬러 = 코치 시스템 P코드와 동기화

### 4. 2PLT(19ROLL) = 패킹 요약
- 2 Pallet, 19 Roll

### 5. FULIN TAX CODE: 02 00109445 002
- 베트남 세금 코드

### 6. JOHN HUYNH = FULIN 담당자

### 7. 전사지 단가 일률 $3/M
- 컬러/타입 관계없이 모두 $3/M 동일 단가

---

## ERP 설계 시사점

1. **전사지 인보이스 자동생성**: SHP-011 오더현황 → 컬러별 수량 → Invoice 라인 자동 생성
2. **NO SCRIPT / WITH SCRIPT 구분**: `film_type` (no_script/with_script)
3. **GP4 태깅**: `film_backing_type` (GP4, LW, Soft 등)
4. **P코드 연동**: 전사지 컬러 = Coach P코드 = `coach_color_master` 테이블
5. **패킹 요약**: Pallet + Roll 수 자동 계산

---

## 타 파일과의 연결고리
- `SHP__contract-corp.md` (SHP-018): 이 인보이스의 계약서 (ST-26-K131 동일)
- `SHP__order-status.md` (SHP-011): 전사지 오더현황 (Core color = NO/WITH SCRIPT)
- `COO__weekly-main.md` (COO-001): 코치 위클리의 T-코드 + P코드
