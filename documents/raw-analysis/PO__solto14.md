# PO-023: SOLTO (14).xls — BELT MASTER

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/mk 오더/각종 PO장 예시/SOLTO (14).xls |
| SP | **萬益皮革實業股份有限公司 / BELT MASTER CO., LTD.** (대만 대중시) |
| PO# | **BMS20260203** |
| 형식 | XLS (20행 × 8컬럼) — 중국어(번체)+영어 |
| 날짜 | 2026-02-03 |

---

## PO 구조

### 헤더
| 필드 | 값 |
|------|-----|
| Bill To | BELT MASTER CO., LTD. — No.38, Lane 651, Dazhi Rd, Daya Dist., **Taichung, TAIWAN** |
| Ship To | **WAN I LEATHER (XIAMEN) CO. LTD** — No.77 Xiyang Rd, Wuxian Town, **CHINA** |
| ATN | **MAGGIE** |
| company ID | 0819532 |

### 라인아이템

| ITEM/品項 | QTY(M) | SEASON |
|---------|--------|--------|
| Solto MK SIG coated twill SM（OUTLET BACKING)-VANILLA 米白 | 645 | F26 |
| Solto MK SIG coated twill SM（OUTLET BACKING)-BROWN 啡色 | 200 | F26 |

---

## 발견된 특이사항

### 1. 대만 법인 → 중국 공장(XIAMEN) 배송
- Bill To: 대만 대중시 (Taichung)
- **Ship To: 중국 샤먼시(XIAMEN) WAN I LEATHER**
→ 대만 자본 → 중국 공장 구조

### 2. WAN I LEATHER = BELT MASTER의 중국 법인
- WAN I(萬益) LEATHER = 萬益皮革의 영문명
→ BELT MASTER(대만) = WAN I LEATHER(중국) 동일 그룹

### 3. Description에 중국어 컬러 병기
- "VANILLA **米白**" / "BROWN **啡色**"
→ PO-007(VENTURA)과 동일한 번체 중국어 컬러 패턴

### 4. "(14)" = 파일명 의미
- "SOLTO (14).xls" → BELT MASTER가 솔토에 보내는 14번째 PO?

---

## ERP 설계 시사점

1. **대만-중국 이중 법인**: BELT MASTER(TW) = WAN I LEATHER(CN) → `sp_group_members`
2. **번체 중국어 컬러**: 米白/啡色 → PO-007과 동일 매핑

---

## 타 파일과의 연결고리
- `PO__bwa-prebook.md` (PO-007): 번체 중국어 컬러 동일 (米白=VANILLA, 啡色=BROWN)
- `MKO__sp-distribution.md` (MKO-002): "BELT MASTER(CHINA)" SP 확인
