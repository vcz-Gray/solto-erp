# SHP-001: 바잉엔 셀링 자동화를 위한 위클리 양식.xlsx

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/출고/바잉엔 셀링 자동화를 위한 위클리 양식.xlsx |
| 역할 | B&S 자동화를 위한 위클리 원본 (출고팀 시각) |
| 시트 | F26 W, T26 CHINA, S26 W, S26 M, S26 S |
| 구조 | MKO-001 위클리와 동일 (32컬럼) |

---

## 핵심

MK 위클리 파일과 동일 구조의 파일. B&S 자동화 기능 개발을 위해 출고팀이 별도로 보관한 사본.

- F26 W: 1,471행 (Fall 2026 유성)
- 컬럼: MKO-001과 동일 (TYPE~CHEMICAL TEST)

---

## ERP 설계 시사점

→ B&S 자동 생성에 필요한 위클리 컬럼 확인:
- SUPPLIER ACTUAL ETD (출고날짜)
- IVOICE# (인보이스번호)
- MK ARTICLE NAME (아이템)
- Q'ty / Actual ship Q'ty (수량)
- (Buying) Unit Price / (Selling) Unit Price

---

## 타 파일과의 연결고리
- `MKO__weekly.md` (MKO-001): 원본 파일과 동일 구조
- `SHP__bs-format.md` (SHP-002): 이 위클리 → B&S 양식으로 변환
- `SHP__a1-spec.md` (SHP-003): 변환 매핑 상세
