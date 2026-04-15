# COD-003: T-79788-88 ... P25888.xlsx

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/코치 개발팀/1. 라벨자동생성/T-79788-88-Softer1.15mm10.6cmSigCLuxePebbPVCCnvsBck 2-SIGCTXT DK BLCKCRRNT - P25888.xlsx |
| 역할 | **Coach Development Color Approval 라벨** |
| 시트 | com (47행 × 13컬럼) — 1시트에 라벨 2개 병렬 |

---

## 라벨 구조

```
COACH
DEVELOPMENT: COLOR APPROVAL
DATE SENT:             2026-02-06
RETAIL/OUTLET/WOMEN/MEN: OUTLET/WOMEN/TEAM 30
SEASON/YEAR:           FA FY27
CM NUMBER:             T-79788-88 (Cross app: T-82664)
FULL COLOR NAME:       SIGCTXT DK BLCKCRRNT - P25888
PRICE (FOB PER METER): $10.2
SHORT NAME:            Softer1.15mm10.6cmSigCLuxePebbPVCCnvsBck 2
RMS NAME:              SOLTO INDUSTRIES CO., LTD
SUPPLIER ARTICLE NO.:  ST-RPFT115(S)-BX-E08
(FACE) FABRIC CONTENT: 22.4% Recycled Polyester (Mech...)
```

---

## 핵심 필드

| 필드 | 값 | 내용 |
|------|-----|------|
| CM# | **T-79788-88** | Coach T-코드 |
| Cross app | **T-82664** | 교차 승인 T-코드 |
| Color | SIGCTXT DK BLCKCRRNT - **P25888** | P코드 |
| Price | **$10.2** FOB/M | FOB 단가 |
| **SUPPLIER ARTICLE NO.** | **ST-RPFT115(S)-BX-E08** | **솔토 아티클 번호** |
| Fabric Content | 22.4% Recycled Polyester | **재생 폴리에스터 포함** |

---

## 발견된 특이사항

### 1. Cross app = 교차 승인 T-코드
- T-79788-88의 승인이 T-82664에도 적용됨
- 유사 퀄리티 아이템 간 교차 승인 제도

### 2. Solto Article No. = ST-RPFT115(S)-BX-E08
- 솔토 자체 아티클 번호 체계 확인
- ST = SOLTO, RPFT115 = 제품코드?, (S) = ?, BX-E08 = ?

### 3. Recycled Polyester = 친환경 소재
- 22.4% 재생 폴리에스터 사용 → 환경 규제 대응

### 4. 1시트에 라벨 2개 병렬
- col1~6: 라벨 1, col7~13: 라벨 2 (동일 내용)
- 인쇄 시 2장 동시 출력

---

## ERP 설계 시사점

1. **Coach vs KS 라벨 양식 구분**: Coach=개발팀 양식, KS=Bulk Standard 양식
2. **교차 승인**: `cross_approval` 관계 (T-79788-88 ↔ T-82664)
3. **솔토 아티클 번호**: `solto_article_no` 필드

---

## 타 파일과의 연결고리
- `COD__label-ks-p24840.md` (COD-002): KS 라벨 (다른 양식)
- `COD__dev-print-chart.md` (COD-004): 개발프린트차트
- `COD__system-info.md` (COD-005): RMS 시스템 정보 (T-79788-88 조회)
