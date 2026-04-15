# MKD-001~019: MK 개발팀 전체 분석 (19개 파일)

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/MK 개발팀/ |
| 폴더 구조 | 5개 서브폴더 (PO분석/Comment정리/라벨생성/조회시스템/도안검색) |
| 파일 수 | 19개 (xlsx 8, xls 3, txt 5, pdf 2, jpg 1) |
| 역할 | MK 제품 개발 이력, 컬러 관리, 라벨, 테스트, 도안 비교 |

---

## 폴더별 요청 사항 요약 (txt 파일 원문 기반)

### 1. PO 분석 자동화 (MKD-002~005)

**현재**: PO장 수신 → MKT SAMPLE CHART로 수기 정리 → 신규/기존 컬러 구분 → 재고 확인 → 발주

**요청**:
- PO 자동 파싱 → 차트 자동 정리
- 신규/기존 컬러 자동 구분
- 재고 수량 확인 후 발주 필요 리스트 자동 생성

**참조 파일**:
- PO 샘플: JS-OF26-DGML436 (XLSX), VNPP26030040 (PDF)
- MK Market Sample Order List HO'23~ → 샘플 차트
- MK STD list (메인) → 스탠다드 차트 (승인된 컬러 목록)

### 2. MK Comment 자동 정리 (MKD-007~009)

**현재**: 뉴욕 MK 본사에서 이메일로 컬러 코멘트 수신 → 개발차트에 수기 정리

**요청**:
- Approved/Rejected 자동 분류
- **영문 코멘트 → 한국어 자동 번역**
- 스탠다드 차트 자동 생성

**참조 파일**:
- SP27 MK development chart (2026) → 개발 차트
- 칼라 코멘트 예시.jpg → MK NY 코멘트 사진

### 3. 라벨 자동 생성 (MKD-010~013)

**현재**: MKT 오더 → Development Chart에 표시 → 신규/기존 정리 → 라벨 양식 수기 입력 → 6장씩 출력

**요청**:
- Development Chart + Sample Chart 데이터 기반 라벨 자동 생성
- 오타/입력 실수 검증

**참조 파일**:
- FA'26 MAINLINE&CUTUP MKT REF → 라벨 파일 (NY 발송용)
- FA26 MK development chart → 개발 차트
- ST-25-K1523 JS sample → 업체 PO장 (JS CORPORATION, 인도네시아)

### 4. 통합 조회 시스템 (MKD-014~016)

**현재**: 필요한 정보를 각 폴더에서 시즌별로 직접 찾아보거나 검색

**요청**:
- **아이템명/컬러명 입력 → 자동 조회**
- 개발 이력 + 컬러 컨펌 이력 + 테스트 결과 + FDS 파일 통합 조회

**참조 파일**:
- MK STD list → 컨펌/리젝 이력
- FDS 파일 (MK SIG SEMI LUX SM new form) → 제품 스펙/가격
- FA26 MK development chart → 개발 차트

### 5. 도안 검색 비교 (MKD-017~019)

**현재**: 시즌별 개발차트에서 유사 아이템 검색 → 도안 PDF 비교 → 이름만 바뀐 건지/그림도 바뀐 건지 확인

**요청**:
- **아이템 이름 + 이미지 유사도 비교**
- 동일/유사 도안 자동 검색

**참조 파일**:
- GMMK57_MK SIG STARS.pdf → HO20 도안
- MMK FA26 POP TOSSED GLAM STARS.pdf → FA26 도안
- 두 도안의 유사성 비교가 과제

---

## 핵심 데이터 파일 분석

### MKD-008: SP27 MK development chart (개발 차트) ★ 핵심

시트 4개:
- SP'27 SIG HB&FW: 시그니처 핸드백/풋웨어 (78행 × 15컬럼)
- SP'27 PRINT: 프린트 개발
- SP'27 FTW: 풋웨어
- PATTERN: 패턴

**개발 차트 컬럼 구조 (SIG HB&FW):**

| 컬럼 | 내용 | 예시 |
|------|------|------|
| DATE | 개발 시작일 | 2026-01-28 |
| Season | 시즌 | SP'27 MKO |
| PRINT | 프린트 여부 | |
| Requester | 요청자 | Christii |
| FDS | FDS 방향 | 90도 회전 |
| MKT | 마켓 발주 여부 | |
| PROJECTION | Carry-Over 여부 | C/O (SP'25) |
| **ITEM NAME** | 아이템명 | MK SIG SM (OUTLET) |
| **QUALITY** | 퀄리티 | MK PEBBLE & OUTLET |
| **COLOR NAME** | 컬러명 | LOTUS/#12-2903 |
| 작업공장 | 확인 표시 | 2/27✔ |
| **COLOR STD** | 컬러 스탠다드 | LOTUS #12-2903 + PANTONE |
| **ETD** | 트라이얼 차수/발송일 | 1ST: 2/6 SENT / 2ND: 2/27 |
| COMMENTS | MK NY 코멘트 | "2026/2/19: Lotus - ..." |
| 내부코멘트 | 내부 메모 | |

**상태 집계 (Row3~8):**
- DROP or HOLD / PENDING TRIAL / SENT OUT / APPROVED
- OUTLET DEV / MAINLINE DEV / Dev AW / COLOR DEV / DROP / TOTAL

### MKD-006: MK STD list (스탠다드 차트)

```
아이템별 컨펌/리젝 이력:
MK SIG MD (OUTLET)
  BLACK    | It is HOLIDAY'17 carry-over | too old - please submit new
  BROWN    | It is HOLIDAY'17 carry-over | too old
  DARK KHAKI/BAROLO | We sent reference to... | ok
```

→ **Skylar's comments** = MK NY 담당자 코멘트 포함

### MKD-005: MK Market Sample Order List

```
Date | Season | Division | 공장 | W/F/M | FG vendor | Order no | Description(Solto) | Color | Qty | Unit Price
2022-11-16 | HO'23 | PROTO | YS | M | TANGERINE | 69594 | DBLSD FLOATER MK SIG | VANILLA/PALE BLUE | 8 | 15.7
```

→ 2022년~현재 샘플 오더 전체 이력, **W/F/M** = Weekly/Factory/Market 구분

### MKD-015: FDS (Fabric Detail Sheet)

```
MMK ACC - LEATHER DEVELOPMENT SUBMISSION FORM
Original Date / Revised Date / SEASON
Supplier Name / Contact Person / Email
Article Name
EX-FTY Price ($) / FOB Price ($) / CNF Price ($)
Port Name
```

→ 아이템별 스펙+가격 기본 정보 시트, 현재는 빈 템플릿

---

## 발견된 특이사항

### 1. 개발 차트 = 제품 개발의 마스터 파일
- 시즌별 모든 개발 아이템의 컬러 트라이얼 이력 관리
- **ETD 차수**: 1ST, 2ND, 3RD → 컬러 트라이얼 횟수
- **C/O (Carry-Over)**: 이전 시즌에서 이월된 컬러

### 2. MK NY 코멘트 = 영어 → 한국어 번역 필요
- 뉴욕 MK 본사 담당자(Christii, Skylar)가 영문 코멘트
- 한국 공장 전달 시 한국어 필요 → 자동 번역 요청

### 3. Pantone 코드로 컬러 관리
- COLOR STD: LOTUS #12-2903, PANTONE#16-1539 등
- Pantone = 국제 컬러 표준 코드

### 4. "90도 회전" FDS
- FDS 컬럼에 "90도 회전" / "정방향" 기재 → 전사지 인쇄 방향?

### 5. 도안 유사도 비교 = 벡터 임베딩 과제
- GMMK57 MK SIG STARS (HO20) vs MMK FA26 POP TOSSED GLAM STARS
- 이미지 유사도 비교 → Phase 4 고급 기능

### 6. 파일 중복
- MK STD list (메인).xls → 1. PO분석, 2. Comment, 4. 개발이력에 동일 파일 복사
- FA26 MK development chart → 3. 라벨, 4. 개발이력, 5. 도안에 복사
- → ERP에서는 단일 마스터로 통합

---

## ERP 설계 시사점

1. **`development_chart` 테이블**: 시즌 × 아이템 × 컬러 × 트라이얼 차수 + 상태(PENDING/SENT/APPROVED/DROP)
2. **`color_standards` 테이블**: 아이템 × 컬러 × Pantone코드 × 컨펌/리젝 이력
3. **`fds` 테이블**: 아이템별 스펙+가격 (Article Name, EX-FTY/FOB/CNF Price, Port)
4. **`sample_orders` 테이블**: 샘플 오더 이력 (MKD-005 데이터 마이그레이션)
5. **통합 조회**: 아이템/컬러 입력 → 개발이력+컨펌이력+테스트+FDS 원클릭 조회
6. **코멘트 자동 번역**: EN→KR 번역 + Approved/Rejected 자동 분류
7. **도안 유사도**: 이미지 벡터 임베딩 → Phase 4

---

## 타 파일과의 연결고리
- `INT__ai-needs.md` (INT-005): MK 개발팀 AI 요청 (코멘트, 라벨, FDS, 도안)
- `INT__ax-survey.md` (INT-006): TRIAL NO# 구조, 컬러 마스터 설계
- `MKO__weekly.md` (MKO-001): 개발 차트 → 위클리 연동 (DEVELOPMENT STATUS, TEST RESULT)
- `PO__all-formats.md`: PO 파싱 → 개발팀 샘플 차트 연동
