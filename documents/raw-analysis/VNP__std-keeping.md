# VNP-017: LUFFY-STANDARD KEEPING MANAGEMENT

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/vietnam files/3. PDT TEAM/UNRELATED TO KR FILE/17. LUFFY-STANDARD KEEPING MANAGEMENT... |
| 역할 | **컬러 스탠다드 보관 관리** — 어떤 STD를 보관 중인지 |
| 데이터 | 53행 × 9컬럼 |
| 담당 | **LUFFY** |
| 내부 전용 | v (다른 VN 파일과 무관) |

---

## 데이터 구조

| 컬럼 | 예시 |
|------|------|
| BRAND | COACH |
| COLOR | SIGCTEXT CHALK 10.6cm - P24583 (WITH SCRIPT) |

### 데이터 샘플

| BRAND | COLOR (상세) |
|-------|-----------|
| COACH | SIGCTEXT CHALK 10.6cm - P24583 **(WITH SCRIPT)** |
| COACH | SIGCTEXT CHALK 10.6cm - P24583 **(NO SCRIPT)** |
| COACH | SIGCTEXT CHALK 21.33cm - P24583 **(JUMBO)** |
| COACH | SIGCTEXT OFF WHITE 10.6cm - P16882 (WITH SCRIPT) |
| COACH | SIGCTEXT SAND 10.6cm - P17278 (WITH SCRIPT) |
| COACH | SIGCTEXT SAND 10.6cm - P17278 (NO SCRIPT) |
| COACH | SIGCTEXT SAND 21.33cm - P17278 **(JUMBO)** |

---

## 발견된 특이사항

### 1. **JUMBO = 21.33cm 사이즈 변형!**
- 10.6cm (일반) vs **21.33cm (JUMBO)** → 패턴 크기 변형
- SHP-019(FULIN Film 인보이스)에서 10.6cm만 확인했는데, **21.33cm JUMBO 존재**

### 2. WITH SCRIPT / NO SCRIPT / JUMBO = 3가지 변형
- 동일 컬러+P코드인데 **패턴 크기+로고 유무**로 3가지 STD 존재
→ STD 보관 시 3배 관리

### 3. LUFFY = 유일한 내부 전용 담당자
- 다른 VN 파일과 무관 → FULIN 공장 내 STD 실물 보관 관리

---

## ERP 설계 시사점

1. **STD variant**: `std_variant` (WITH_SCRIPT / NO_SCRIPT / JUMBO)
2. **패턴 크기**: `pattern_scale` (10.6cm / 21.33cm)

---

## 타 파일과의 연결고리
- `VNP__std-card-dist.md` (VNP-012): STD 카드 배포 → 이 파일에서 보관 관리
- `SHP__invoice-film-fulin.md` (SHP-019): NO SCRIPT/WITH SCRIPT 구분
