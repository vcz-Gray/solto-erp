# PO-004: POWER LOONG SHOES 복합 PO.xlsx

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/mk 오더/각종 PO장 예시/02-03 SOLTO 260130-8714ABCL ... PO (1).xlsx |
| SP | **POWER LOONG SHOES CO., LTD** (베트남) |
| PO# | **BL260130-8714A~L, 8766A, 8767A, 8804AB, 8822EFGJ...** (복수 PO 번호!) |
| Doc. NO | 260130/260131FTW MICHAELKORS |
| 형식 | XLSX (57행 × 9컬럼) — 시트명 중국어: "材料英文采购合同" |
| 날짜 | 2026-02-03 |

---

## PO 구조

### 헤더
| 필드 | 값 |
|------|-----|
| Supplier | SOLTO INDUSTRIES CO LTD |
| Consignee | Power Loong Shoes Co., Ltd |
| Address | **Quynh Phuc industrial cluster** (베트남 빈푹?) |
| Contacts | **Ms Nga** (베트남 담당자) |
| Payment | TT AFTER SHIPMENT |
| Port of Destination | **HAIPHONG** (하이퐁) |
| REQUIRED DELIVERY DATE | 2026-03-05 |

### 라인아이템 컬럼
```
PO NO. | DESCRIPTION | SPECIFICATION | COLOR | QUANTITY | UNIT | PRICE | AMOUNT | NOTES
```

### ★ Description에 컬러 포함! (Description-COLOR 형식)

| PO# | Description | Spec | Color(중국어) | QTY |
|-----|------------|------|------------|-----|
| BL260130-8714A | MK SIG METALLIC SM(OUTLET) FW-SILVER | 1.0mm*137CM | 银色 | 61 |
| BL260130-8714A | MK SIG COATED TWILL SM(OUTLET)-BLACK | 1.0mm*137CM | 黑色 | 250 |
| BL260130-8714B | METALLIC MK SIG SM(OUTLET)-PALE GOLD | 1.0MM*137CM | 浅金色 | 21 |
| BL260130-8714C | MK SIG COATED TWILL SM(OUTLET)-BROWN | 1.0mm*137CM | 棕色 | 143 |
| BL260130-8822E | MK SIG SEMI LUX SM(OUTLET)-VANILLA | | 香草色 | |
| | MK SIG SEMI LUX SM SHINY(OUTLET)VERSION C-EGGSHELL | | 蛋壳色/深色字 | |
| | SAFFIANO PVC WOVEN-OPTIC WHITE | | 欧白色 | |

---

## 발견된 특이사항 ★★★

### 1. 컬러가 중국어!
| 중국어 | 영어 대응 |
|--------|---------|
| 银色 | SILVER |
| 黑色 | BLACK |
| 浅金色 | PALE GOLD |
| 棕色 | BROWN |
| 香草色 | VANILLA |
| 芭蕾粉 | BALLET |
| 蛋壳色/深字色 | EGGSHELL/DARK TONAL |
| 腮粉色/深字色 | POWDER BLUSH/DARK TONAL |
| 苔藓绿/浅草色 | MOSS/LIGHT SAGE |
| 叶绿色/浅色字 | OREGANO/LIGHT TONAL |
| 欧白/铝灰 | OPTIC WHITE/ALUMINUM |

→ **PO 파싱 시 중국어 컬러 → 영어 자동 번역 필요!**

### 2. Description에 컬러 하이픈 포함
- `MK SIG COATED TWILL SM(OUTLET)-BLACK` → Description에 "-BLACK" 컬러 포함
- 별도 COLOR 컬럼에도 "黑色" → **이중 표기**
→ 파싱 시 Description에서 컬러 분리 로직 필요

### 3. "MK SIG SEMI LUX SM SHINY(OUTLET)VERSION C"
- **SHINY VERSION C** = 신규 변형! 위클리에는 없는 Description
- "SHINY" + "VERSION C" → 가공/버전 토큰

### 4. "SAFFIANO PVC WOVEN"
- **WOVEN** = 직조 backing → 기존 "SAFFIANO PVC"와 다른 변형

### 5. SPECIFICATION: 두께*폭 형식
- `1.0mm*137CM` = 두께 1.0mm, 폭 137cm

### 6. 복수 PO 번호가 한 파일에
- BL260130-8714A~L, 8766A, 8767A, 8804AB, 8822EFGJ, 8823AB, 8824ABC...
- **파일명에 PO번호 나열** → 복수 SP 오더를 한 파일로 묶어 발송

### 7. 시트명 = 중국어 "材料英文采购合同"
- "재료 영문 구매계약" → 중국 시스템에서 출력한 양식

---

## ERP 설계 시사점

1. **중국어↔영어 컬러 매핑**: `color_translations` 테이블 (银色=SILVER 등)
2. **Description에서 컬러 분리**: "-BLACK", "-VANILLA" 등 하이픈 패턴 파싱
3. **신규 변형 감지**: "SHINY VERSION C", "WOVEN" 등 → 마스터에 없는 토큰 알림
4. **Spec 파싱**: "1.0mm*137CM" → 두께+폭 자동 추출
5. **복수 PO 한 파일**: 파싱 시 PO# 별로 그룹핑 필요

---

## 타 파일과의 연결고리
- `PO__jsb-outlet-fa26.md` (PO-001): JS도 "COATED TWILL" 명칭 사용 — 동일 패턴
- `RPT__ax-priority-report.md` (RPT-001): Description 정규화 사례
- `MKO__ceo-report.md` (MKO-008): POWER LOONG PO# "BL260131-NNNN" 형식 확인
