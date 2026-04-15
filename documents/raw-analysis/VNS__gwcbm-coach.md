# VNS-007: GW CBM - Coach brand (step 2)

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/vietnam files/1. SALES TEAM/Unrelated to KR file/6. GW CBM - Coach brand... |
| 역할 | **코치 브랜드 중량(GW)/부피(CBM) 계산 마스터** |
| 시트 | Explaination + **CBM GW** (840행 × 17컬럼!) |
| KR 연동 | Unrelated |

---

## CBM GW 시트 — ★★★ 원단 물성 마스터!

### 헤더 (Row 2)

| 컬럼 | 내용 |
|------|------|
| THICKNESS | 원단 두께 + 포장규격 |
| **PACKING (M/roll)** | **롤당 미터수** |
| **KG/ROLL** | **롤당 중량(kg)** |
| M | 총 미터수 |
| ROLL | 총 롤수 |
| KGS | 총 중량 |
| MAX CBM | 최대 부피(㎥) |
| **FULIN HS CODE** | FULIN용 HS코드 |
| **KG/M** | **미터당 중량(kg/m)** |

### 원단 타입별 물성 데이터 ★★★

| 원단 타입 | 두께 | M/roll | KG/roll | KG/M |
|---------|------|--------|---------|------|
| Paper thin | 0.5mm | 30 | 15.13 | 0.504 |
| Alpina | 0.62mm | **50** | 25.5 | 0.51 |
| **Thinner** | **0.65mm** | 30 | 25.12 | 0.837 |
| Nappa | 0.78mm | **50** | 24.75 | 0.495 |
| **Super Soft PVC** | **0.95mm** | 25 | 25 | 1.0 |
| **Softer PVC** | **1.15mm** | 25 | 34.8 | 1.392 |

→ **원단 두께별 롤 사양이 전부 다름!**
- 0.5mm: 30M/roll, 0.504 kg/m
- 1.15mm: 25M/roll, **1.392 kg/m** (2.76배 무거움)

### 참고 메모 (베트남어)
- "CBM 1 cuộn tiêu chuẩn 25M" = 표준 1롤 25M 기준 CBM
- AIR/SEA 부피 차이 추정 관련 설명

---

## 발견된 특이사항 ★★★

### 1. 원단 두께별 물성 마스터 — ERP 핵심 참조 데이터!
- 롤당 미터수, 중량, 부피 → **물류비 계산의 기초**
- GW/CBM = 운송료 산정의 핵심 변수

### 2. FULIN HS CODE 컬럼
- FULIN이 사용하는 HS코드가 별도 관리됨
→ VNS-006의 HS코드 불일치 문제와 연결

### 3. 롤 규격이 두께별로 다름
- 0.5mm/0.65mm: **30M/roll**
- 0.62mm/0.78mm: **50M/roll**
- 0.95mm/1.15mm: **25M/roll**
→ SHP-013 거래명세표의 "30*97" (30m 롤 97개)의 근거!

### 4. 840행 = 대규모 물류 이력
- 코치 브랜드만 840건의 출하 건별 GW/CBM 데이터

---

## ERP 설계 시사점

1. **`material_specs` 테이블**: 두께별 M/roll, KG/roll, KG/M → 물류비 자동 계산
2. **GW/CBM 자동 계산**: 수량(M) ÷ M/roll × KG/roll = GW 자동 산출
3. **FULIN HS코드**: 별도 컬럼 관리 → `fulin_hs_codes`

---

## 타 파일과의 연결고리
- `VNS__gwcbm-ks.md` (VNS-008): KS 브랜드 GW/CBM (동일 구조)
- `VNS__gwcbm-mk.md` (VNS-009): MK 브랜드 GW/CBM
- `VNS__booking-request.md` (VNS-006): 부킹 요청의 GW/VOLUME 원천
- `SHP__simone-delivery-note2.md` (SHP-013): "G/W: 7,078kg" 계산 근거
- `SHP__pungkook-incoming.md` (SHP-016): roll/cbm/weight 컬럼 원천
