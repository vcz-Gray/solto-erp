# VNP-015: JAMIE-MK DEV APPROVAL STATUS ALL SEASON

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/vietnam files/3. PDT TEAM/UNRELATED TO KR FILE/15. JAMIE-MK DEV APPROVAL STATUS... |
| 역할 | **MK 전 시즌 개발 승인 현황** — 시즌별 컬러 승인/리젝 이력 |
| 데이터 | 1,104행 × **16,353컬럼!** |
| 담당 | **JAMIE** |

---

## 구조

### 행 = 아이템 + 컬러
```
MATERIAL NAME | COLOR | (복합키)
CROSSGRAIN PVC | ACORN | CROSSGRAIN PVCA
SAFFIANO PVC | ACORN | SAFFIANO PVCACO
```

### 열 = 시즌별 승인 상태 (SP20 → FA20 → HO20 → SP21 → ...)

```
SP20 | FA20 | HO20 | SP21 | TR21 | FA21 | HO21 | SP22 | TR22 | FA22 | RE23 | SP23 | ...
```

### 셀 값 = 담당자 + 날짜 + 승인 상태
```
"6/24: carry forward" = 6/24일 C/O
"12/27(Tiffany) ..." = Tiffany 담당자 12/27일 승인
"5/14(Tiffany) carry..." = 이월
"7/14(Amanda) confirmed" = Amanda 승인
"#N/A" = 해당 시즌 없음
```

---

## 발견된 특이사항 ★★★

### 1. **16,353컬럼 = VNP-008(16,346)보다 더 큼!**
- 시즌별 컬럼이 우측으로 확장 (SP20→현재까지 ~20+시즌)
- 각 시즌에 여러 날짜별 업데이트 → 컬럼 폭발
→ **엑셀 한계(16,384)에 거의 도달!** DB 전환 필수

### 2. MK NY 담당자 이름이 셀 값에 포함
- **Tiffany**, **Amanda**, **Sophia**, **Chart** → MK NY 컬러 담당자
→ VNS-002의 "Darlene/Rowan"과 다른 인원 (개발 vs 오더 담당)

### 3. 1,104행 = 솔토가 취급하는 거의 모든 MK 아이템+컬러 조합
- CROSSGRAIN PVC, SAFFIANO PVC 등 → VN에서 생산하는 아이템 전수

### 4. carry forward = C/O(Carry Over)
- "carry forward" = 다음 시즌으로 이월
→ MKD-006(STD list)의 C/O 개념과 동일

---

## ERP 설계 시사점

1. **`mk_color_approval_history` 테이블**: item, color, season, approver, date, status(CFM/carry/reject)
2. **16,353컬럼 → DB**: 시즌+날짜+상태 → 행으로 변환 (피벗 해제)
3. **MK NY 담당자**: `mk_ny_contacts` (Tiffany, Amanda, Sophia, Chart)

---

## 타 파일과의 연결고리
- `MKD__std-list.md` (MKD-006): 한국 MK STD list (동일 데이터의 다른 관점)
- `MKD__dev-chart-sp27.md` (MKD-008): 개발차트 COMMENTS → 이 파일의 승인 이력
- `VNP__color-approval.md` (VNP-013): Coach&KS 컬러 승인 (다른 브랜드)
