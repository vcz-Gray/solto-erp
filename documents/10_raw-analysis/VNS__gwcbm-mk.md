# VNS-009: GW CBM - MK brand (step 2)

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/vietnam files/1. SALES TEAM/Unrelated to KR file/8. GW CBM - MK brand... |
| 역할 | **MK 브랜드 GW/CBM 계산** + ★★★ **Coach T코드 ↔ MK 아이템 매핑** |
| 시트 | Explaination + **MK CBM GW** (270행 × 22컬럼) |

---

## 데이터 구조 — Coach+MK 이중 컬럼!

```
col0~8: Coach 체계 (CM No, Description, STD WEIGHT, STD QTY/ROLL, ROLLs, N.W, G.W, VOLUME)
col9+: MK 체계 (ITEMS)
```

→ **하나의 파일에 Coach 정보와 MK 정보가 나란히!**

---

## ★★★ Coach T코드 ↔ MK 아이템 매핑 (핵심 발견!)

| Coach CM# | Coach Description | **MK ITEMS** |
|-----------|-----------------|------------|
| T-10166-55 | 12CM PRINTED PVC 1.25MM | **MK DERBY PVC 0.6mm** |
| T-36642-56 | 12cm Lghtwght PVC Reps Peb Emb | **MK DERBY PVC 0.8mm** |
| T-41764-01 | Alpina Emboss Musika Bonded PU | **MK DERBY PVC 1.0mm** |
| T-42379-01 | Nappa Emboss Musika Bonded PU | **MK SOLTO SAFFIANO PVC 0.6mm** |
| T-45431-56 | CROSS GRAIN (TIPPED) EMBD PVC | **MK SOLTO SAFFIANO PVC 0.8mm** |
| T-48639-56 | 21.33CM HB FLORAL MEADOW ORIG | **MK SOLTO SAFFIANO PVC 1.0mm** |
| T-48640-56 | 14.22CM SLG CHERRY ORIG PEB EM | **MK SOLTO CROSSGRAIN PVC 0.6mm** |
| T-49971-56 | 3.56CM SLG BUTTERFLY DOT ORIG | **MK SOLTO CROSSGRAIN PVC 0.8mm** |
| T-50201-58 | 12CM SIGC PEB EMB PVC W CR GRA | **MK SOLTO CROSSGRAIN PVC 1.0mm** |
| T-50294-55 | 22.27CM SLG FLORAL HAWAIIAN | **MK SOLTO METALLIC SAFFIANO PVC 0.6mm** |
| T-51431-56 | 45.7CM FOREST FLOWER ORIGINAL | **MK SOLTO METALLIC SAFFIANO PVC 0.8mm** |
| T-51434-55 | 50.02CM CAMO 12CM SIG C REPS | **MK SOLTO METALLIC SAFFIANO PVC 1.0mm** |

→ **솔토가 제조하는 원단은 Coach와 MK 양쪽에 공급되며, 각 브랜드가 다른 이름으로 부름!**

### Coach Description → 솔토 내부명 매핑 추가 확인
- "12cm Lghtwght PVC Reps Peb Emb" = 가벼운 PVC 엠보 = MK에서는 "DERBY PVC"
- "Nappa Emboss Musika Bonded PU" = 나파 엠보 = MK에서는 "SAFFIANO PVC"
- "CROSS GRAIN (TIPPED) EMBD PVC" = 크로스그레인 = MK에서는 "SAFFIANO PVC 0.8mm"

→ **동일 원단이 Coach/MK에서 완전히 다른 이름** — Description 정규화의 궁극적 근거!

---

## 물성 데이터 (Coach 기준)

| CM# | STD QTY/ROLL | STD G.W(KG/ROLL) | STD VOLUME(CBM/ROLL) |
|-----|-------------|-----------------|---------------------|
| T-36642-56 | 25 M | 1.2 kg | 0.00256 CBM |
| T-41764-01 | 50 M | 1.2 kg | 0.00256 CBM |

→ VNS-007(Coach GW CBM)의 원단 타입별 물성과 연동

---

## 발견된 특이사항 정리

### 1. ★★★ Coach↔MK 아이템 매핑 = Description 정규화의 실제 데이터!
- RPT-001에서 제안한 "토큰 사전 기반 매칭"의 실제 매핑 테이블이 이미 존재
- 이 파일을 기초로 마스터코드 구축 가능

### 2. 270행 = 대규모 MK 출하 이력 + 물성 참조

### 3. "Coach,MJ" 헤더 = Coach + Marc Jacobs?
- Row1: "COach,MJ" → MJ = Marc Jacobs
→ Marc Jacobs도 동일 원단 사용?

---

## ERP 설계 시사점

1. **`cross_brand_item_mapping` 테이블**: Coach CM# ↔ MK Article Name ↔ 솔토 내부코드
2. **물성 자동 참조**: 아이템 → 롤 사양/중량/부피 자동 계산
3. **Description 정규화의 시드 데이터**: 이 매핑을 초기 데이터로 활용

---

## 타 파일과의 연결고리
- `VNS__gwcbm-coach.md` (VNS-007): Coach GW/CBM (물성 마스터)
- `RPT__ax-priority-report.md` (RPT-001): Description 정규화 — **이 파일이 실제 매핑 데이터!**
- `COO__weekly-main.md` (COO-001): Coach CM# 원천
- `MKO__weekly.md` (MKO-001): MK Article Name 원천
