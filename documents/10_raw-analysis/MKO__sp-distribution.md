# MKO-002: MK 오더팀 - 업체별 파일.xlsx

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/mk 오더/MK 오더팀 - 업체별 파일.xlsx |
| 역할 | 아이템·컬러별 SP 수량 분배 현황 — 위클리 기반 집계 파생 파일 |
| 시트 수 | 4개 (Outlet, Mainline, Cutup, VN) |
| 구조 | 행=아이템+컬러, 열=SP명, 값=수량 (피벗 형식) |
| 대상 시즌 | T26 (TRANS'26) |

---

## 시트 목록

| 시트명 | 행 수 | 컬럼 수 | 내용 |
|--------|-------|---------|------|
| Outlet | 740 | 62 | T26 OUTLET 사업부 SP별 수량 |
| Mainline | 401 | 61 | T26 MAINLINE 사업부 SP별 수량 |
| Cutup | 476 | 66 | T26 CUTUP 사업부 SP별 수량 |
| VN | 244 | 41 | T26 VIETNAM SP별 수량 |

---

## 컬럼 구조

```
col 0: (빈칸)
col 1: 아이템명 (MK ARTICLE NAME)
col 2: 컬러명 (MATERIAL COLOR)
col 3: TOTAL (HB + FW)
col 4: (빈칸)
col 5: PROJECTION & RMPO (HB)
col 6: PROJECTION & RMPO (FW)
col 7: (빈칸)
col 8: 합계용 PROJECTION & RMPO
col 9+: SP별 수량 (각 SP가 컬럼 하나씩)
```

### 특이 컬럼
- **PROJECTION & RMPO**: 투영 수량 (바이어 가오더 포함)
- **프로젝션용**: SP 그룹 소계 컬럼
- 일부 빈 컬럼(col 4, 7, 24 등): 시각적 구분선 역할

---

## SP 전체 목록 (업체별 파일 기준)

### SIMONE 그룹
| SP명 (파일 표기) | 위클리 표기 |
|----------------|-----------|
| SIMONE | SIMONE CAMBODIA / SIMONE V.TG1 / SIMONE V.TG2 / SIMONE V.LA / SIMONE INN 통합 |

### SUPERL 그룹
| SP명 | 국가 |
|------|------|
| SUPERL(CAM) | 캄보디아 |
| SIGLO(CAM) | 캄보디아 |
| MONTEREY MANUFACTURING PHILIPPINES | 필리핀 |
| SUPERL(HK) | 홍콩 (VN 시트) |

### D'LUXE 그룹
| SP명 | 국가 |
|------|------|
| DLUXE(CAM) | 캄보디아 |
| DLUXE(BATAAN) | 필리핀 바탄 |
| DLUXE(PH) | 필리핀 |
| DLUXE(HK) | 홍콩 (VN 시트) |

### HUA QIANG 그룹
| SP명 | 비고 |
|------|------|
| FORTRESS INTERNATIONAL(CAM) | Cutup에만 있음 |
| HQ FOOTWEAR(CAM) | 캄보디아 |
| HQ FOOTWEAR(DONGGUAN) | 중국 동관 |
| YU JIA CHENG INTERNATIONAL | |

### VENTURA 그룹
| SP명 | 국가 |
|------|------|
| VENTURA(CAM) | 캄보디아 |
| VENTURA(BD) | 방글라데시 |

### JS CORPORATION
- BOYOLALI (인도네시아) — 3자 가공 포함

### PUNGKOOK
- PKIG, PKS2-A 공장 코드

### STELLA 그룹
| SP명 | 국가 |
|------|------|
| STELLA(VN) | 베트남 |
| STELLA(INN) | 인도네시아 |
| STELLA(INN, HK) | 복수 위치 |
| STELLA(HK) | 홍콩 (VN 시트) |

### PROPERWELL
| SP명 | 국가 |
|------|------|
| PROPERWELL(VN) | 베트남 |
| PROPERWELL(HK) | 홍콩 |

### FUQING / THUAN PHAT
> **컬럼 헤더에 직접 등호로 표기**: `FUQING(CHINA) = THUAN PHAT`
- 두 이름이 같은 회사임이 파일에서 직접 확인됨

### 기타 단독 SP
| SP명 | 국가/비고 |
|------|---------|
| JS CORPORATION | 인도네시아 (3자가공) |
| FMF MANUFACTURING | |
| FMF(CAM) | |
| FPF(PH) | 필리핀 |
| K H EXPORTS | 인도 |
| TANGERINE SKIES | |
| AMPERSAND DESIGN | |
| GIGI | |
| BL LEATHER & SUNGJIN | |
| BELT MASTER(CHINA) | |
| ELITE | |
| CNDEGRE INTERNATIONAL | |
| POWER LOONG SHOES(VN) | 베트남 |
| JINJIANG HUAANG IMP(CHINA) | 중국 |
| MERIT ASCENT(HK) | 홍콩 |
| JY LUX FOOTWEAR(VN) | 베트남 |
| VICTORY(VN) | 베트남 |
| WELL GRACE(CAM) | 캄보디아 |
| NANTONG FOREMOST(CHINA) | 중국 |
| DONGGUAN LIDUO SHOES(CHINA) | 중국 |
| ACCENTURE FOOTWEAR(BD) | 방글라데시 |
| ALPINE APPARELS(INDIA) | 인도 |
| STRONG HEALTH(CAM) | 캄보디아 |
| PT QUEEN(CHINA) | 중국 |
| JINHUA AISHANG(CAM, CHINA) | 캄보디아/중국 |
| BRALOBA(HK) | 홍콩 |
| FOX(CHINA) | 중국 |
| RIDER ENTERPRISE(CHINA) | 중국 |
| RIVAL SHOES DESIGN(DOMINICAN) | 도미니카공화국 |
| OSCO(VN) | 베트남 (Cutup 전용) |
| SHEEN BRIDGE(CHINA) | 중국 (Cutup 전용) |
| THE WELL(HK) | 홍콩 (VN 시트) |
| JIA TAI(VN) | 베트남 (VN 시트) |
| FUJIAN HUAZENG SHOES TECHNOLOGY | (VN 시트 주: POWER LOONG과 합산) |

---

## 데이터 샘플 (Outlet 시트)

아이템-컬러-SP별 수량 형식:
```
DBLSD FLOATER MK SIG SM
  ADMIRAL/NAVY        : SIMONE=139
  BROWN/LUGGAGE       : 합계=1061
  VANILLA/LIGHT CREAM
  VANILLA/ACORN
  VANILLA/LUGGAGE     : 합계=1412

1.6mm DBLSD MK SIG SM / NEW NAPPA PU BACKING
  ADMIRAL/PALE BLUE/NAVY : 합계=60
```

---

## 발견된 특이사항

### 1. FUQING = THUAN PHAT 직접 확인
컬럼 헤더: `FUQING(CHINA) = THUAN PHAT`
→ ERP SP 마스터에서 두 이름을 하나로 통합 필요

### 2. HUA QIANG 그룹 4개 법인
- FORTRESS INTERNATIONAL(CAM)
- HQ FOOTWEAR(CAM)
- HQ FOOTWEAR(DONGGUAN)
- YU JIA CHENG INTERNATIONAL
→ 파일에서 `<HUA QIANG>` prefix로 그룹핑됨

### 3. SIMONE 단일 열로 통합
업체별 파일에서 SIMONE은 단일 컬럼으로 처리됨  
(위클리에서는 SIMONE CAMBODIA / V.TG1 / V.TG2 / V.LA / INN으로 세분화)  
→ 정산 시에는 그룹 단위, 위클리에서는 납품지 단위로 관리

### 4. PROJECTION & RMPO 컬럼
- 실제 오더 수량과 별도로 바이어 투영 수량을 함께 추적
- HB / FW 구분

### 5. Cutup-only SP
- OSCO(VN), SHEEN BRIDGE(CHINA), RIVAL SHOES DESIGN(DOMINICAN)
- 사업부별로 거래 SP가 다름

### 6. 아이템명 미입력 패턴
- 동일 아이템의 컬러별 행에서 첫 행에만 아이템명 입력
- 이후 행은 컬러명만 기재 (엑셀 병합/들여쓰기 방식)
→ ERP에서는 item_id + color_id 정규화 필요

---

## ERP 설계 시사점

1. **`sp_master` 테이블**: SP명 + 그룹(SIMONE/SUPERL/DLUXE/HUA QIANG 등) + 국가 + 사업부
2. **`sp_aliases` 테이블**: FUQING = THUAN PHAT 등 이름 매핑
3. **`order_summary` 뷰**: 위클리 → 아이템+컬러+SP별 집계 (업체별 파일 대체)
4. **PROJECTION 데이터**: `projections` 테이블 (HB/FW 구분, RMPO 포함)
5. **사업부별 거래 SP**: `sp_division_mapping` 관계 (OUTLET/MAINLINE/CUTUP별 활성 SP)
6. **그룹-법인 관계**: `sp_groups` 테이블 (SIMONE 그룹 내 5개 법인 등)

---

## 타 파일과의 연결고리
- `MKO__weekly.md` (MKO-001): 원천 데이터 — 위클리에서 집계
- `MKO__projection.md` (MKO-007): PROJECTION & RMPO 상세
- `INT__ax-survey.md`: SUPERL, D'LUXE 그룹 구조 확인
- `INT__erp-survey-mkorder.md`: SP 목록 및 57컬럼 구조
