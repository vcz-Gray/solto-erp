# VNS-005: Input order MK (step 1)

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/vietnam files/1. SALES TEAM/Unrelated to KR file/4. Input order MK (step 1)... |
| 역할 | **MK 오더 입력 시 참조하는 마스터 데이터** — SP명 매핑 + SP별 Material Code |
| 시트 수 | 7개 |
| KR 연동 | **Unrelated** (VN 자체 참조 데이터) |

---

## 시트 목록

| 시트명 | 행 × 컬 | 내용 |
|--------|---------|------|
| Brief explanation | 1행 | "reference data for sorting when inputting MK orders" |
| **SP Name** | 54 × 7 | ★ SP명 매핑 테이블 (KR ↔ VN 표기) |
| Hierarchy | | MK 상품 분류 체계 |
| **Material code Pungkook** | 6 × 2 | FABMKS 코드 매핑 |
| **Material code KH Exports** | 54 × 171 | LFAB 코드 매핑 |
| **Material code Dluxe+Elite** | 149 × 3 | S-02/TE 코드 매핑 |
| **Material code SigloPH+Monterey** | 860 × 2 | TPMK 코드 매핑 |

---

## SP Name 시트 — ★★★ KR↔VN SP명 매핑 테이블!

| FACTORY NAME (Stanley file) | SHIP TO (Stanley) | SP NAME (VN team) | DESTINATION (VN) | SOURCE |
|---------------------------|-----------------|-----------------|----------------|--------|
| AMPERSAND DESIGN | INDIA | AMPERSAND DESIGN | INDIA | |
| BELT MASTER | CHINA(XIAMEN) | BELT MASTER | XIAMEN, CHINA | |
| BELT MASTER VN | VIETNAM | BELT MASTER VN | TAY NINH, VN | |
| BL LEATHERBANK | VIETNAM | BL LEATHER BANK | LONG KHANH, VN | |
| CNDEGRE INTERNATIONAL | CAMBODIA | **CNDEGRE** | PHNOMPENH, CAMBODIA | |
| DLUXE BATAAN | BATAAN | **DLUXE BATAAN (DLX BAGS)** | BATAAN | |
| DLUXE CAMBODIA | CAMBODIA | **DLUXE CAM (LUENTHAI CAM)** | PHNOMPENH, CAMBODIA | |
| DLUXE HK | HK | DLUXE HK | HONGKONG | |
| DONGGUAN PROPERWELL | HK | **DG PROPERWELL-MK** | HONGKONG | CS/PP SAMPLE |

→ **Stanley(한국 MK담당)가 위클리에 쓰는 SP명과 VN팀이 쓰는 SP명이 다름!**
→ 예: DLUXE CAMBODIA(KR) = DLUXE CAM (LUENTHAI CAM)(VN)
→ ERP: `sp_name_kr` + `sp_name_vn` 또는 `sp_aliases` 확장

---

## Material Code 매핑 — ★★★ SP별 솔토 아이템 코드!

### Pungkook (FABMKS 코드)

| CM#/ITEM NAME | ITEM CODE |
|-------------|-----------|
| MK DERBY PVC 1.0mm | **FABMKS0000351** |
| MK SOLTO SAFFIANO PVC 0.6mm | **FABMKS0000158/FABMKS0000267** |
| MK SOLTO SAFFIANO PVC 0.8mm | **FABMKS0000294** |
| MK SOLTO SAFFIANO PVC 1.0mm | **FABMKS0000160/FABMKS0000195** |
| MK SOLTO CROSSGRAIN PVC 1.0mm | **FABMKS0000689** |

→ **FABMKS = MK 시스템의 원단(Fabric) 코드!**
→ PO-017(SUNGJIN)의 C004715와 다른 체계

### KH Exports (LFAB 코드)

| SP | MATERIAL CODE | ITEM NAME |
|----|-------------|-----------|
| K H EXPORTS INDIA | LFAB134800 | MK SOLTO SAFFIANO PVC 0.6mm |
| K H EXPORTS INDIA | LFAB44802 | MK SOLTO SAFFIANO PVC 0.6mm |
| K H EXPORTS INDIA | LFAB75235 | MK SOLTO SAFFIANO PVC 0.6mm |

→ **LFAB = KH EXPORTS 자체 코드** (PO-018에서 확인한 것과 일치!)
→ 같은 아이템이지만 **컬러별 다른 LFAB 코드** (LFAB134800, LFAB44802...)

### D'LUXE + Elite (S-02/TE 코드)

| MATERIAL CODE | ITEM NAME | COLOR |
|-------------|-----------|-------|
| **S-02-0114/TE00005758** | Crossgrain PVC 1.0mm | LUGGAGE |
| **S-02-0114/TE00005759** | Crossgrain PVC 1.0mm | MOSS |
| **S-02-0114/TE00006939** | Crossgrain PVC 1.0mm | ACORN |

→ **S-02-NNNN(솔토 코드) / TE코드(D'LUXE 코드) 이중 코드**
→ PO-005/006에서 확인한 S-02-0012/0042/0082와 같은 체계!
→ 149행 = 149개 아이템+컬러 조합

### SIGLO + MONTEREY (TPMK 코드)

| ITEM CODE | MK ARTICLE NAME |
|-----------|----------------|
| TPMK0070 | MK SOLTO CROSSGRAIN PVC 1.0mm |
| TPMK0081 | MK SOLTO METALLIC SAFFIANO PVC 1.0mm |

→ PO-010/011/012에서 확인한 TPMK 코드!

---

## 핵심 발견 총정리 ★★★

### 1. SP별 Material Code 4가지 체계 확정!

| SP | 코드 체계 | 형식 | 관리 주체 |
|----|---------|------|---------|
| PUNGKOOK | **FABMKS** + 7자리 | FABMKS0000351 | MK 시스템 |
| KH EXPORTS | **LFAB** + 5~6자리 | LFAB134800 | KH 자체 |
| D'LUXE/ELITE | **S-02** + 4자리 / **TE** + 8자리 | S-02-0114/TE00005758 | 솔토/D'LUXE |
| SIGLO/MONTEREY | **TPMK** + 4자리 | TPMK0070 | SUPERL 그룹 |

→ **4가지 다른 코드 체계가 공존** — ERP에서 통합 매핑 필수

### 2. KR↔VN SP명이 다름
- 한국: "DLUXE CAMBODIA" / VN: "DLUXE CAM (LUENTHAI CAM)"
→ `sp_aliases` 확장 필요

---

## ERP 설계 시사점

1. **`sp_material_codes` 통합 매핑**: SP × 코드체계(FABMKS/LFAB/S-02-TE/TPMK) × 솔토 아이템
2. **`sp_name_mapping`**: KR 표기 ↔ VN 표기 매핑
3. **Material Code = PO 파싱의 키**: SP별 코드 → 솔토 내부 아이템코드 자동 변환

---

## 타 파일과의 연결고리
- `PO__mkte-b-rv1.md` (PO-005): S-02-0012/0042/0082 코드 확인 원본
- `PO__mk77382.md` (PO-018): LFAB 코드 확인 원본
- `PO__eh-takeover-ph.md` (PO-010): TPMK 코드 확인 원본
- `PO__mk-acc-outlet.md` (PO-017): C004715 = FABMKS와 다른 코드 체계
- `RPT__ax-priority-report.md` (RPT-001): Description 정규화의 실제 매핑 데이터
