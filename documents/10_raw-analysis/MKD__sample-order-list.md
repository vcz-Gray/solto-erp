# MKD-005: MK Market Sample Order List HO'23~.xlsx

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/MK 개발팀/1. PO 분석 자동화/샘플차트/MK Market Sample Order List (Mainline, Outlet) HO'23 ~.xlsx |
| 역할 | **MKT SAMPLE CHART** — MK 개발팀 샘플 오더 전체 이력 |
| 데이터 | 784행 × 17컬럼 |
| 기간 | HO'23 ~ SU'24 (Holiday 2023 ~ Summer 2024) |

---

## 컬럼 구조 (17컬럼)

| # | 컬럼명 | 예시값 | 내용 |
|---|--------|--------|------|
| 0 | Date | 2022-11-16 | 오더 접수일 |
| 1 | **p** (Season) | HO'23 / FA'23 / SP'24 | **시즌 코드** |
| 2 | Division | PROTO / OUTLET / CUTUP / MAINLINE | 사업부 |
| 3 | 공장 | YS / C1 / CNS | 생산 공장 |
| 4 | **W/F/M** | M / W / CAP | **Weekly/Factory/Market 구분** |
| 5 | FG vendor | TANGERINE / THE WELL | SP명 |
| 6 | Order no | 69594 / WHA115455 | SP 오더 번호 |
| 7 | **Description(Solto)** | DBLSD FLOATER MK SIG SM | **솔토 내부 아이템명** |
| 8 | Color | VANILLA/PALE BLUE | 컬러명 |
| 9 | Qty | 8 | 수량(m) |
| 10 | Unit | M | 단위 |
| 11 | Unit Price | 15.7 | 단가(USD) |
| 12 | ETD/COMMENTS | 2022-11-17 | 출고일 또는 코멘트 |
| 13 | Actual ship date | 2022-11-17 | 실제 출고일 |
| 14 | Invoice# | ST-22-K1471 | 인보이스 번호 |
| 15 | **Airway Bill#** | FEDEX#7705 0633 4942 | **운송장 번호** (FEDEX/DHL/NSE) |
| 16 | **Requested by** | Rashmi / Amanda / Joan | **MK NY 요청자명** |

---

## 데이터 샘플

| Date | Season | Division | 공장 | SP | Item | Color | Qty | Invoice | Airway | Requested by |
|------|--------|---------|------|-----|------|-------|-----|---------|--------|-------------|
| 2022-11-16 | HO'23 | PROTO | YS | TANGERINE | DBLSD FLOATER MK SIG SM | VANILLA/PALE BLUE | 8 | ST-22-K1471 | FEDEX#7705 | Rashmi |
| 2022-11-21 | FA'23 | CUTUP | CNS | THE WELL | GMMK140 MK FOULARD | Any color | 1 | ST-22-K1509 | NSE#7866825 | Amanda |
| 2022-11-29 | | OUTLET | YS | Nantong Foremost | MK SIG XS | BROWN | 1 | ST-22-K1543 | DHL#42 | Joan |

---

## 발견된 특이사항

### 1. "Description(Solto)" = 솔토 내부 아이템명
- 이 컬럼이 위클리의 "MK ARTICLE NAME"에 대응
- → Description 정규화의 기준 테이블로 활용 가능

### 2. "Requested by" = MK NY 담당자
- Rashmi, Amanda, Joan, Christii 등 뉴욕 MK 본사 담당자명
- 누가 어떤 샘플을 요청했는지 추적

### 3. Airway Bill# = 운송장 추적
- FEDEX, DHL, NSE(택배) 운송장 번호 직접 기재
- 샘플 배송 추적 가능

### 4. W/F/M 구분
- **W** = Weekly (위클리에 반영되는 정규 오더)
- **M** = Market (마켓 샘플 전용)
- **CAP** = Capacity? 추가 확인 필요

### 5. Division "PROTO" = 프로토타입
- PROTO = 개발 초기 단계 샘플
- OUTLET/MAINLINE/CUTUP = 정규 사업부

### 6. 784행 = 2년치 샘플 이력
- 2022.11 ~ 2024 약 2년간 MK 마켓 샘플 전체 이력

---

## ERP 설계 시사점

1. **`sample_orders` 테이블**: 이 파일이 원천
   - Date, Season, Division, Factory, SP, Item, Color, Qty, Price
   - Invoice#, Airway Bill#, Requested by
2. **MK NY 담당자 매핑**: `mk_contacts` (Rashmi, Amanda, Joan 등)
3. **운송장 추적**: `shipment_tracking` (FEDEX/DHL/NSE)
4. **Description(Solto)**: 솔토 내부 명칭 = 마스터코드 매핑의 기준

---

## 타 파일과의 연결고리
- `MKD__po-analysis-req.md` (MKD-002): "MKT SAMPLE CHART로 수기 정리" = 이 파일
- `MKD__std-list.md` (MKD-006): 신규/기존 컬러 판별 기준
- `SHP__sample-bs.md` (SHP-006): 샘플 B&S에 이 오더들의 금액 반영
- `MKO__sample-invoice.md` (MKO-009): 이 오더들의 인보이스
