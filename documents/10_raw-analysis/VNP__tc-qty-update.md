# VNP-011: SELENA-TC QTY UPDATE

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/vietnam files/3. PDT TEAM/RELATED TO KR FILE/11. SELENA-TC Q'TY UPDATE... |
| 역할 | **TC(Transaction Certificate) 수량 업데이트** — ★ **가장 대규모 파일 (12,597행!)** |
| 시트 | rowan file + Explanation + **COACH TC** + **KS TC#** + **Earth protex TC** |
| 담당 | **SELENA** |

---

## rowan file 시트 (12,597행 × 48컬럼)

### 헤더 (Row 2)

| 컬럼 | 내용 |
|------|------|
| (col0) | TC 일련번호 |
| (col1) | **TC번호** (00168221Y9M300 등) |
| SP NAME | SP명 |
| PO | PO번호 |
| CM# / ITEM NAME | T-코드 |
| CM DESCRIPTION | 소재 설명 |
| COLOR | 컬러 |
| ORDER QTY | 오더 수량 (총합 58,407!) |
| PACKING STATUS | Packed |
| **Wrong TC#** | ★ 잘못된 TC 번호 |
| **Correct TC#** | ★ 올바른 TC 번호 |
| CONFIRMED X-MILL | 확정 출고일 |
| MONTH PLAN DETAILS | 계획월 |
| ACTUAL XMILL DATE | 실제 출고일 |
| INVOICE NO. | 인보이스 번호 |

### 추가 시트

| 시트 | 내용 |
|------|------|
| **COACH TC** | Coach 브랜드 TC 관리 |
| **KS TC#** | Kate Spade TC 관리 |
| **Earth protex TC** | ★ **Earth Protex = 친환경 인증 TC** |

---

## 데이터 샘플

| TC# | SP | PO | CM# | Color | QTY | Wrong TC | Correct TC | Invoice |
|-----|-----|-----|-----|-------|-----|---------|-----------|---------|
| 00168221Y9M300 | YAMANI VN | P23120343 | T-83372-92 | BLDAMERSTR/MIAMIRED | 5 | | 00168221 | ST-24-V154 |
| 00080880Y9M300 | PARK CAM | MPO3010660 | T-78567-56 | SIGNOSTDTSYLTKK/PNK | 117 | | 00080880 | ST-23-V546 |

---

## 발견된 특이사항 ★★★

### 1. **TC = Transaction Certificate** — 환경 인증!
- TC(거래 인증서) = 원단이 특정 환경 기준을 충족함을 증명
- "Earth protex TC" 시트 = **재활용 소재 인증**
→ VNP-014의 "NEW CM# (New recycle)"과 연결 — **ESG 인증 체계**

### 2. **Wrong TC# / Correct TC# 컬럼** — 오류 교정!
- TC 번호를 잘못 기재한 경우 추적
- 12,597행 중 TC 오류가 빈번하다는 의미
→ ERP에서: TC 번호 자동 검증 로직

### 3. **12,597행 = 가장 대규모 파일**
- 2023~현재 모든 출하 건의 TC 수량 이력
- 총 ORDER QTY: **58,407**

### 4. TC번호 형식: 00168221Y9M300
- 00168221 = TC 번호
- Y9M300 = ?  (유형 코드?)

### 5. "rowan file" = KR Rowan의 파일
- VNS-002에서 "Darlene/Rowan의 weekly file" → **Rowan = Coach 위클리 담당자**
- 이 시트가 Rowan 파일 기반

---

## ERP 설계 시사점

1. **`transaction_certificates` 테이블**: TC#, CM#, Color, QTY, Invoice, correct/wrong 이력
2. **TC 검증**: Wrong TC# 감지 → 자동 알림
3. **Earth Protex 인증**: 재활용 소재 TC 별도 관리 → ESG 대시보드
4. **12,597행 마이그레이션**: ERP 초기 데이터 로드

---

## 타 파일과의 연결고리
- `VNP__items-spec.md` (VNP-014): NEW CM# (재활용) ↔ Earth protex TC
- `COO__weekly-main.md` (COO-001): Rowan = Coach 위클리 담당
- `VNS__coach-shipment.md` (VNS-002): 출하 건별 TC 연결
