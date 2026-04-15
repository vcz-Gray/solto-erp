# VNP-008: SELENA-COACH & KS PDT FOLLOWING

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/vietnam files/3. PDT TEAM/RELATED TO KR FILE/8. SELENA-COACH & KS PDT FOLLOWING... |
| 역할 | **PDT팀 허브 파일** — Coach & KS PDT 프로세스 전체 추적 |
| 시트 | Explanation + **PDT Flow** (20행 × **16,346컬럼!**) |
| 담당 | **SELENA** |

---

## PDT Flow 시트

### 핵심 컬럼 (Row 4)

| 컬럼 | 내용 |
|------|------|
| **CMP** | T코드+P코드 복합키 |
| CM | T-코드 |
| CM DESCRIPTION | 소재 설명 |
| COLOR | 컬러 |
| **P.CODE** | P코드 |
| **SCALE** | 스케일 |
| **SCRIPT** | 스크립트 유무 (WITH/NO SCRIPT) |
| **THICKNESS** | 두께 |
| **PU side color approval** | PU 측 컬러 승인 |
| **TYPE OF R/P** | Roll/Piece 타입 |
| **FILM CODE** | 전사지 코드 |
| **BACKING TYPE** | backing 타입 |
| **SUBMISSION STATUS** | 제출 상태 |
| **MONTH PLAN** | 계획월 |

### 16,346컬럼의 의미
- 기본 정보 ~15컬럼 + **날짜별 상태 컬럼 16,330+개**
- 각 날짜에 PDT 상태(생산/검사/승인) 업데이트
→ ACC-003(물품대 256컬럼)과 동일 패턴이지만 **65배 규모!**

---

## 발견된 특이사항

### 1. ★★★ PDT팀의 중심 파일 (VNP-000 SUMMARY에서 확인)
- VNP-014(ITEMS SPEC), 018(BACKING), 019(DTP), 021(VN Bulk)과 연결
- DEV TEAM 2번과도 연결
- → **PDT Following = PDT 워크플로우 허브**

### 2. SCRIPT 컬럼 = WITH/NO SCRIPT
- SHP-019(FULIN PP FILM 인보이스)에서 NO SCRIPT/WITH SCRIPT 구분과 일치
- → 전사지 로고 유무에 따른 분류

### 3. PU side color approval
- PU backing의 컬러 승인 별도 관리
- → PVC 면(face) + PU 면(backing) 각각 승인 필요

### 4. 엑셀 한계 (16,346컬럼)
- 엑셀 최대 컬럼: 16,384 → **거의 한계에 도달!**
→ DB 전환이 시급한 이유 중 하나

---

## ERP 설계 시사점

1. **PDT Following → DB**: 16,346컬럼 → `pdt_status_log` 테이블 (date, CMP, status)
2. **SCRIPT 필드**: WITH/NO SCRIPT → `has_script` boolean
3. **PU side approval**: `pu_color_approved` 필드

---

## 타 파일과의 연결고리
- `VNP__items-spec.md` (VNP-014): FILM CODE, BACKING TYPE 원천
- `SHP__invoice-film-fulin.md` (SHP-019): NO SCRIPT/WITH SCRIPT 확인
- `VNV__solid-color-approval.md` (VNV-002): PU side color approval과 연동
