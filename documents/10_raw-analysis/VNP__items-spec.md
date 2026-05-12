# VNP-014: HENRY-SOLTO ITEMS SPECIFICATION

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/vietnam files/3. PDT TEAM/UNRELATED TO KR FILE/14. HENRY-SOLTO ITEMS SPECIFICATION... |
| 역할 | **★★★ 솔토 전체 아이템 스펙 마스터** — OLD/NEW CM#, 소재 구성, 두께, 폭, HS코드 |
| 시트 수 | 7개 |
| 담당 | **HENRY** |

---

## 시트 목록

| 시트명 | 행 × 컬 | 내용 |
|--------|---------|------|
| GENERAL (OLD) | 1,004 × 34 | 구 CM# 기준 스펙 |
| explain | | 설명 |
| **GENERAL (NEW)** | 1,013 × 33 | ★ 신 CM# (재활용 소재) 기준 스펙 |
| **HS CODE** | 8 × 4 | ★ HS코드 정의 |
| **Coach details** | 1,164 × 28 | ★ Coach 아이템 상세 (CMP별) |
| KS details | | Kate Spade 상세 |
| weight+thickness for kh | | KH EXPORTS 전용 물성 |

---

## GENERAL (NEW) 시트 — 아이템 마스터

### 컬럼 (33컬럼)

| 컬럼 | 내용 | 예시 |
|------|------|------|
| BRAND | Coach / MK / KS | |
| **Common Name** | 솔토 내부 통칭 | Nappa PU, ALPINA MUSIKA PU |
| IDENTIFICATION | 식별 | |
| **OLD CM#** | 구 T코드 | T-XXXX-01 |
| Weight (GMS) old | 구 중량 | 290 |
| Remark | 실제 T코드 | T-42379-01 |
| Composition old | 구 소재 구성 | 69% PU - Petroleum based |
| **New CM# (New recycle)** | ★ 신 T코드 (재활용) | T-XXXX-01 |
| **Composition (new)** | 신 소재 구성 | 69% PU - Petroleum based |
| **Weight (GMS)** | 중량 | 290 |
| **Thickness (MM)** | 두께 | 0.78 |
| **FW (cm)** | 폭 | 150 |

### 데이터 샘플

| Brand | Common Name | OLD CM# | Remark(실T코드) | NEW CM# | Weight | Thickness | FW |
|-------|-----------|---------|-------------|---------|--------|-----------|-----|
| COACH | Nappa PU | T-XXXX-01 | T-42379-01 | T-XXXX-01 | 290 | 0.78 | 150 |
| | ALPINA MUSIKA PU | T-XXXX-01 | T-79631-01 | T-XXXX-01 | 300 | 0.62 | FILM:143/DTP:140 |
| | Musika Opera 50 VN | | | T-70059-01 | 270 | 0.55 | 145 |

---

## HS CODE 시트 — ★★★ 공식 HS코드 정의!

| CM# | TYPE | HS CODE |
|-----|------|---------|
| T-41764-01 | **PU HS CODE** | **39211391** |
| REMAINING CM# | **PVC HS CODE** | **39211200** |

→ **PU 아이템: 39211391 / PVC 아이템: 39211200**
→ PO-010(392112), PO-018(59031090), VNS-006(560394)와 **모두 다름!**
→ **정식 HS코드 = 39211391(PU) / 39211200(PVC)** — 이것이 기준이어야 함

---

## Coach details 시트 (1,164행)

### 컬럼

| 컬럼 | 내용 |
|------|------|
| OLD CM | 구 CM# |
| **CMP** | T코드+P코드 복합키 (VNS-002에서 확인) |
| CM#/ITEMNAME | T-코드 |
| CM DESCRIPTION | 소재 설명 |
| COLOR | 풀 컬러명 |
| **FILM CODE** | 전사지 코드 (None = 필름 없음) |
| **BACKING TYPE** | backing 타입 — "Grey (XS7803)" |
| **THICKNESS** | 두께 |
| CUTTABLE WIDTH | 가용 폭 |
| FULL WIDTH | 전체 폭 |
| **PDT leadtime** | PDT 리드타임 — "4W" (4주) |
| Common Name | 통칭 |

### 데이터 샘플

| CMP | CM# | Description | Color | Film Code | Backing | Thickness | CW | PDT LT |
|-----|-----|------------|-------|----------|---------|-----------|-----|--------|
| T-41764-01-001 | T-41764-01 | Alpina Emboss Musika | BLACK-001 | None | Grey(XS7803) | 0.62 | 143 | **4W** |

---

## 발견된 특이사항 ★★★★★

### 1. **공식 HS코드 정의 발견!**
- PU: **39211391** / PVC: **39211200**
- SP별로 다른 HS코드 사용하고 있었음 (392112/59031090/560394)
→ **HS코드 통일의 근거 데이터!**

### 2. **OLD CM# → NEW CM# (재활용 소재)**
- 기존 석유 기반 PU → 재활용 PU로 전환 중
- "New recycle" = 재활용 소재 사용 신 CM#
→ **ESG/환경 규제 대응** 진행 중

### 3. **FILM CODE = 전사지 코드**
- 아이템별로 전사지(Film) 사용 여부 + 코드 관리
- None = 전사지 없음 (솔리드 아이템)

### 4. **Backing Type에 코드 포함**
- "Grey (XS7803)" → backing 컬러 + backing 코드
→ backing도 별도 마스터 관리 필요

### 5. **PDT leadtime = 4W (4주)**
- 아이템별 PDT 리드타임 → MKD-015(FDS)의 5주와 비교

### 6. **1,013행 + 1,164행 = 대규모 스펙 마스터**
- 솔토가 취급하는 거의 모든 아이템의 스펙 정보

---

## ERP 설계 시사점

1. **`item_master` 핵심 테이블**: Common Name, OLD/NEW CM#, Composition, Weight, Thickness, FW, PDT LT
2. **HS코드 마스터**: PU=39211391, PVC=39211200 → `hs_code_master` 통일
3. **재활용 소재 추적**: old_composition → new_composition 전환 이력
4. **Film Code 연동**: 아이템 → 전사지 코드 매핑
5. **Backing Code 마스터**: `backing_master` (XS7803 등)

---

## 타 파일과의 연결고리
- `MKD__test-form-new.md` (MKD-015): FDS(한국) vs 이 파일(VN) 비교 → 동일 아이템의 양면 스펙
- `VNS__gwcbm-coach.md` (VNS-007): 물성 마스터 → 이 파일의 Weight/Thickness와 연동
- `VNS__gwcbm-mk.md` (VNS-009): Coach↔MK 매핑 + 이 파일의 스펙 = 종합 아이템 마스터
- `PO__mk77382.md` (PO-018): KH EXPORTS HS코드 59031090 → 이 파일의 39211200과 불일치
- `VNS__booking-request.md` (VNS-006): HS코드 560394 → 이 파일의 39211200과 불일치
