# 솔토 ERP 데이터 모델 설계

> 작성일: 2026-04-14  
> 원칙: "테이블이 너무 쪼개져 있으면 JOIN 지옥, 너무 복잡하면 유지보수 불가"  
> → 업무 단위로 자연스럽게 그루핑, 필요한 때만 분리

---

## 설계 원칙

1. **위클리 파일 = 핵심 오더 테이블**: 실제 업무에서 "위클리 파일"이 모든 데이터의 허브이므로, `orders` 테이블이 ERP의 중심이다.
2. **마스터 데이터 선행 구축**: Description 정규화가 "0번 인프라". 아이템 마스터 없이는 자동화 불가.
3. **JSON 컬럼 활용**: 테스트 결과, 배송 추적 등 유연한 데이터는 JSON으로 저장해 테이블 폭발 방지.
4. **소프트 삭제 원칙**: 취소/삭제는 상태 변경으로 처리. 이력 유지.
5. **멀티 브랜드 구조**: MK / Coach / KS를 동일 스키마에서 처리 (brand 필드로 분기).

---

## 전체 테이블 목록

```
마스터 데이터 (기준 정보)
  ├── brands              브랜드 (MK, COACH, KS)
  ├── seasons             시즌 (FA'26, TRANS'26, FY27 FALL 등)
  ├── items               아이템 마스터 (원단 품목)
  ├── colors              컬러 마스터
  ├── item_colors         아이템-컬러 조합 (연결 테이블)
  ├── partners            거래처 마스터 (SP, 공장, 바이어, 포워더)
  └── users               사용자 (직원)

오더 관리
  ├── projections         시즌 예상 수량 (가오더)
  ├── orders              오더 (위클리 = 핵심 마스터)
  └── order_changes       오더 변경 이력 (감사 로그)

생산 관리
  ├── factory_orders      공장 발주 (유성/씨원/FULIN)
  └── production_status   공정 현황 (로트별)

개발 관리
  ├── developments        개발 이력 (시즌별 개발차트)
  ├── dev_comments        바이어 코멘트 (Approved/Rejected)
  ├── color_standards     컬러 스탠다드 (STD 차트)
  ├── test_results        테스트 결과 (SGS 등)
  └── films               필름 재고 (코치 전사지)

출고 관리
  ├── shipments           출고 (인보이스 기준)
  └── shipment_items      출고 명세 (인보이스 라인별)

재무 관리
  ├── bs_records          바잉앤셀링 (매입매출)
  └── payments            물품대 (실입출금)

서류 관리
  └── documents           발행 서류 (PI, 발주서, 인보이스, 패킹리스트)
```

---

## 테이블 상세 설계

### 1. 마스터 데이터

#### `brands`
```sql
id          INT PK
code        VARCHAR(10) UNIQUE   -- 'MK', 'COACH', 'KS'
name        VARCHAR(50)          -- 'Michael Kors', 'Coach', 'Kate Spade'
active      BOOLEAN DEFAULT TRUE
```

#### `seasons`
```sql
id          INT PK
brand_id    INT FK → brands
code        VARCHAR(20) UNIQUE   -- 'FA26', 'TRANS26', 'FY27_FALL', 'SP26'
name        VARCHAR(50)          -- 'Fall 2026', 'Trans 2026'
year        INT                  -- 2026
type        ENUM('FALL','SPRING','TRANS','RESORT','HOLIDAY','FY_FALL','FY_SPRING','FY_RESORT')
start_date  DATE
end_date    DATE
active      BOOLEAN DEFAULT TRUE

-- 인덱스
INDEX (brand_id, year)
```

#### `items` ← 가장 중요한 마스터 테이블
```sql
id              INT PK
brand_id        INT FK → brands
internal_code   VARCHAR(30) UNIQUE  -- 내부 마스터 코드
                                    -- MK: 'MK-SIG-SM', 'MK-SIG-SEMI-SM', 'MK-SIG-MD'
                                    -- Coach: T코드 (T-45431-56)
buyer_code      VARCHAR(30)         -- 바이어 원래 코드 (Coach CM# 그대로)
name_full       TEXT                -- 풀네임 (MK SIG SEMI LUX SM, MK SIG SM)
name_short      VARCHAR(50)         -- 단축명 (표시용)
product_type    ENUM('HB','FW','MISC')  -- HB=Handbag, FW=Footwear
material_type   ENUM('PVC','PU','MICROFIBER','SUEDE','WOVEN','OTHER')
thickness       DECIMAL(4,2)        -- 두께 (mm)
width           DECIMAL(6,2)        -- 폭 (cm)
hs_code         VARCHAR(20)         -- HS Code (관세 분류, 예: 5903.10.0000)
unit            VARCHAR(5) DEFAULT 'M'  -- 단위 (Meter)
active          BOOLEAN DEFAULT TRUE
created_at      TIMESTAMP

-- 인덱스
INDEX (brand_id)
INDEX (internal_code)
INDEX (buyer_code)
FULLTEXT INDEX (name_full)  -- 검색용
```

> **설계 포인트**: 아이템 마스터를 별도 테이블로 분리하는 이유는 동일 아이템이 수백 건의 오더에 반복 등장하기 때문. `name_full`은 자유텍스트 검색용으로 FULLTEXT 인덱스 적용.

#### `colors`
```sql
id              INT PK
brand_id        INT FK → brands
code            VARCHAR(20)         -- Coach: P코드 (P25674), MK: null
name_en         VARCHAR(100)        -- 'BROWN', 'BALLET ROSE', 'BRIGHT CORNFLOWER'
name_kr         VARCHAR(100)        -- 한국어 색상명 (내부 관리용)
hex_value       VARCHAR(7)          -- 참고용 HEX 색상값 (선택)
active          BOOLEAN DEFAULT TRUE

INDEX (brand_id, code)
INDEX (brand_id, name_en)
```

#### `item_colors` (연결 테이블 + 개발 상태)
```sql
id              INT PK
item_id         INT FK → items
color_id        INT FK → colors
season_id       INT FK → seasons    -- 이 조합이 어느 시즌에 처음 개발됐는지
status          ENUM('DEV','STD','EXPIRED','DISCONTINUED')
                -- DEV=개발중, STD=스탠다드 등록, EXPIRED=만료, DISCONTINUED=중단
std_date        DATE                -- STD 등록일
expiry_date     DATE                -- 스탠다드 만료일 (P코드 4시즌 유효 등)
is_new_color    BOOLEAN             -- 신규 컬러 여부 (기존 STD 재사용 vs 신규)
notes           TEXT

UNIQUE (item_id, color_id, season_id)
INDEX (item_id, status)
```

#### `partners`
```sql
id              INT PK
code            VARCHAR(20) UNIQUE  -- 내부 코드 (SIMONE_INN, DLUXE_BATAAN 등)
name            VARCHAR(100)        -- 정식 명칭
short_name      VARCHAR(50)         -- 표시용 단축명
type            ENUM('SP','FACTORY','BUYER','FORWARDER','OTHER')
                -- SP=납품공장, FACTORY=원단공장, BUYER=바이어, FORWARDER=포워더
country         VARCHAR(50)
destination_code VARCHAR(10)        -- 출고지 코드 (HAIPHONG, JAKARTA 등)
payment_terms   VARCHAR(50)         -- 결제조건 (T/T 60 DAYS, T/T 90 DAYS 등)
brand_id        INT FK → brands     -- 어느 브랜드의 거래처인지 (null = 공통)
contact_info    JSON                -- {"name": "Nana", "email": "...", "phone": "..."}
                                    -- 담당자 여러 명이면 JSON 배열로
aliases         JSON                -- 다른 명칭들 ["SIMONE TG1", "SIMONE TG2"] 
                                    -- PO 파싱 시 매핑에 사용

-- ★ 그룹사 계층 구조 (본사 ↔ 공장 분리)
-- 스텔라처럼 본사는 하나지만 공장이 인도네시아·중국·필리핀에 각각 있는 경우
-- 위클리 파일에서는 "STELLA_VN", "STELLA_CN", "STELLA_PH" 등으로 별도 표기
-- → 각 공장을 개별 partners 레코드로 등록하고 본사 ID로 연결
parent_partner_id INT FK → partners  -- 그룹사 본사 (null = 최상위 또는 독립 법인)

active          BOOLEAN DEFAULT TRUE

INDEX (type, brand_id)
INDEX (country)
INDEX (parent_partner_id)
```

> **설계 포인트**: 
> - `aliases` JSON 필드가 핵심. 같은 업체가 PO마다 다른 이름으로 표기되는 문제를 해결.
> - `parent_partner_id`로 그룹사 계층 구조 관리. 예: STELLA(본사) → STELLA_CN(중국), STELLA_VN(베트남), STELLA_PH(필리핀). B&S 집계 시 본사 단위로 합산 가능.

---

### 2. 오더 관리

#### `projections` (PROJECTION = 시즌 예상 수량)
```sql
id              INT PK
brand_id        INT FK → brands
season_id       INT FK → seasons
item_id         INT FK → items
color_id        INT FK → colors
division        ENUM('OUTLET','MAINLINE','CUTUP','VN','CHINA','MENS','OTHER')
delivery_no     TINYINT             -- 납품 차수 (D1, D2 ...)
qty_projected   INT                 -- 예상 수량 (미터)
source_mail     TEXT                -- 원본 이메일 내용 메모
created_by      INT FK → users
created_at      TIMESTAMP
updated_at      TIMESTAMP

INDEX (brand_id, season_id)
INDEX (item_id, color_id)
```

#### `orders` ← 위클리 파일 대체, ERP의 핵심 테이블
```sql
id              BIGINT PK           -- 큰 범위로 설계 (장기 누적)
brand_id        INT FK → brands
season_id       INT FK → seasons

-- PO 정보
po_number       VARCHAR(100)        -- 바이어 발행 PO 번호 (다양한 형식 그대로)
po_issued_date  DATE                -- PO 발행일
po_type         ENUM('BULK','SAMPLE','PROJECTION','RMPO','BLANKET','MTO','VMI','LLT','PRELIM','FIRM')

-- 원단 정보
item_id         INT FK → items
color_id        INT FK → colors
division        ENUM('OUTLET','MAINLINE','CUTUP','VN','CHINA','MENS','OTHER')

-- 거래처
partner_id      INT FK → partners   -- SP (납품처)
factory_id      INT FK → partners   -- 생산공장 (FACTORY type)
ship_to         VARCHAR(100)        -- 납품지 (HAIPHONG, JAKARTA 등)
ship_method     ENUM('SEA','AIR')

-- 수량
qty_ordered     INT                 -- 발주 수량
qty_shipped     INT DEFAULT 0       -- 실제 출고 수량
qty_open        INT GENERATED AS (qty_ordered - qty_shipped)  -- 잔량 (자동계산)

-- 납기
due_date_buyer  DATE                -- 바이어 요청 납기
due_date_factory DATE               -- 공장 납기
etd_confirmed   DATE                -- 확정 ETD
etd_actual      DATE                -- 실제 ETD

-- 가격 (단가는 아이템+브랜드 기준이나 PO별로 다를 수 있어 오더에 저장)
buying_unit_price   DECIMAL(10,4)   -- 공장 매입 단가 (USD)
selling_unit_price  DECIMAL(10,4)   -- SP 판매 단가 (USD)
payment_terms   VARCHAR(50)         -- T/T 60 DAYS 등

-- 서류
invoice_number  VARCHAR(50)         -- ST-YY-KXXX 형식
pi_sent         BOOLEAN DEFAULT FALSE
pi_sent_date    DATE

-- 상태
status          ENUM('PENDING','CONFIRMED','IN_PRODUCTION','SHIPPED','COMPLETED','CANCELLED','ON_HOLD')
                -- PENDING=대기, CONFIRMED=확정, IN_PRODUCTION=생산중, SHIPPED=출고됨, COMPLETED=완료, CANCELLED=취소, ON_HOLD=보류
cancel_reason   VARCHAR(200)

-- 품질 테스트 (별도 테이블로 분리하지 않고 JSON으로 — 테스트 항목이 변동적)
test_results    JSON                -- {"physical": {"status": "PASS", "date": "2026-03-10"}, "chemical": {...}}

-- 분류 보조
is_sample       BOOLEAN DEFAULT FALSE    -- 샘플 여부
is_compensation BOOLEAN DEFAULT FALSE   -- 보상 출고 여부 (콜아웃 대응)
is_film         BOOLEAN DEFAULT FALSE    -- 전사지(PP Film) 여부

-- 메모
comments        TEXT                -- 이력 메모 (기존 COMMENTS 컬럼 대체)
remark          TEXT                -- 단기 메모

-- 원본 파싱 정보 (PO 파싱 자동화용)
raw_description TEXT                -- 바이어 원본 아이템명 (파싱 전)
raw_color       TEXT                -- 바이어 원본 컬러명 (파싱 전)
source_file     VARCHAR(200)        -- 어느 PO 파일에서 왔는지

-- 감사
created_by      INT FK → users
updated_by      INT FK → users
created_at      TIMESTAMP
updated_at      TIMESTAMP

-- 인덱스
INDEX (brand_id, season_id, status)
INDEX (partner_id)
INDEX (factory_id)
INDEX (item_id, color_id)
INDEX (po_number)
INDEX (invoice_number)
INDEX (etd_confirmed)
INDEX (etd_actual)
INDEX (status, due_date_buyer)    -- 납기 임박 조회
```

> **설계 포인트**: 
> - `orders` 테이블 하나에 MK/Coach/KS 모두, 샘플/벌크/전사지 모두 담는다.
> - `qty_open`은 GENERATED 컬럼으로 자동 계산 (애플리케이션 레이어 계산 불필요)
> - `test_results`는 JSON으로 — 테스트 항목(SGS 등)은 브랜드/시즌별로 다르므로 고정 스키마로 강제하지 않음
> - `raw_description` / `raw_color` 보존으로 파싱 오류 소급 수정 가능

#### `order_changes` (변경 이력)
```sql
id          BIGINT PK
order_id    BIGINT FK → orders
changed_by  INT FK → users
changed_at  TIMESTAMP
field_name  VARCHAR(50)     -- 어떤 필드가 변경됐는지
old_value   TEXT
new_value   TEXT
reason      TEXT            -- 변경 사유 (납기 변경 요청, 취소 등)

-- 기존 엑셀의 "빨간 글씨 + COMMENTS 메모"를 대체
INDEX (order_id, changed_at)
```

---

### 3. 생산 관리

#### `factory_orders` (공장 발주 = 발주서)
```sql
id              INT PK
stpo_number     VARCHAR(30) UNIQUE  -- STPO-YY-NNN 형식 (솔토 자체 발주 번호)
factory_id      INT FK → partners
brand_id        INT FK → brands
season_id       INT FK → seasons
issue_date      DATE
total_qty       INT
total_amount    DECIMAL(15,4)
currency        CHAR(3) DEFAULT 'USD'
status          ENUM('DRAFT','ISSUED','CONFIRMED','IN_PRODUCTION','COMPLETED')
items           JSON    -- [{"order_id": 1, "item_id": 2, "color_id": 3, "qty": 500, "unit_price": 6.75}, ...]
                        -- 발주서 명세는 orders 테이블 레퍼런스로 충분히 관리 가능
approved_by     INT FK → users
created_by      INT FK → users
created_at      TIMESTAMP

INDEX (factory_id, status)
INDEX (stpo_number)
```

#### `production_status` (공정 현황 = 씨원/유성 오더리스트 핵심)
```sql
id              INT PK
order_id        BIGINT FK → orders
factory_id      INT FK → partners
lot_number      VARCHAR(50)             -- 로트번호 (01/27 6200M 형식 → 정규화)
process_step    TINYINT                 -- 1차, 2차 공정
status          ENUM('PENDING','PROCESSING','COMPLETED','SHIPPED')
input_date      DATE                    -- 투입일
output_date     DATE                    -- 완료일
qty_input       INT                     -- 투입 수량
qty_output      INT                     -- 완료 수량
bpa_status      VARCHAR(20)             -- BPA 확인 여부 (씨원 특수 항목)
notes           TEXT
updated_by      INT FK → users
updated_at      TIMESTAMP

INDEX (order_id)
INDEX (factory_id, status)
```

---

### 4. 개발 관리

#### `developments` (개발 이력 = 개발 차트)
```sql
id              INT PK
brand_id        INT FK → brands
season_id       INT FK → seasons
item_id         INT FK → items
color_id        INT FK → colors
division        ENUM('OUTLET','MAINLINE','CUTUP','VN','OTHER')
stage           ENUM('PROTO','MARKET_SAMPLE','PROJECTION','BULK')
stage_status    ENUM('IN_PROGRESS','APPROVED','REJECTED','ON_HOLD','COMPLETED')

-- 단계별 날짜
proto_date      DATE
mkt_sample_date DATE
projection_date DATE
bulk_date       DATE

-- 코멘트 요약
buyer_comment   TEXT                -- 바이어 코멘트 원문 (영어)
buyer_comment_kr TEXT               -- 번역 (한국어)
comment_status  ENUM('APPROVED','REJECTED','PENDING','REVISION_REQUIRED')

-- 개발 담당자
dev_owner       INT FK → users

-- FDS 정보 (Factory Detail Sheet)
fds_unit_price  DECIMAL(10,4)       -- FDS 단가
fds_season      VARCHAR(20)         -- FDS 유효 시즌

-- 도안 파일 참조
design_file_url VARCHAR(500)        -- 도안 파일 경로 (S3 등)
design_thumbnail VARCHAR(500)       -- 썸네일

notes           TEXT
created_at      TIMESTAMP
updated_at      TIMESTAMP

INDEX (brand_id, season_id)
INDEX (item_id, color_id)
INDEX (stage, stage_status)
```

#### `color_standards` (STD 차트)
```sql
id              INT PK
item_id         INT FK → items
color_id        INT FK → colors
brand_id        INT FK → brands
std_code        VARCHAR(30)         -- STD 등록 코드
registered_season_id INT FK → seasons  -- 최초 등록 시즌
status          ENUM('ACTIVE','EXPIRING_SOON','EXPIRED')
expiry_season_id INT FK → seasons   -- 만료 시즌 (P코드는 4시즌 유효)
buyer_approved_date DATE
test_result_id  INT FK → test_results
notes           TEXT

UNIQUE (item_id, color_id, registered_season_id)
INDEX (item_id, status)
```

#### `test_results` (테스트 결과)
```sql
id              INT PK
item_id         INT FK → items
color_id        INT FK → colors
brand_id        INT FK → brands
season_id       INT FK → seasons
test_type       ENUM('SGS','PHYSICAL','CHEMICAL','INTERNAL','OTHER')
test_lab        VARCHAR(100)        -- 테스트 기관 (SGS, Intertek 등)
test_date       DATE
result          ENUM('PASS','FAIL','CONDITIONAL','PENDING')
report_url      VARCHAR(500)        -- 테스트 보고서 파일 경로
results_detail  JSON                -- {"항목1": "PASS", "항목2": "FAIL", ...}
notes           TEXT

INDEX (item_id, color_id)
INDEX (result, test_date)
```

---

### 5. 출고 관리

#### `shipments` (출고 = 인보이스 기준)
```sql
id              INT PK
invoice_number  VARCHAR(50) UNIQUE  -- ST-26-K126 형식
invoice_date    DATE
brand_id        INT FK → brands
etd             DATE                -- 예정 출발일
atd             DATE                -- 실제 출발일 (Actual Time of Departure)
ship_method     ENUM('SEA','AIR')
vessel_name     VARCHAR(100)
partner_id      INT FK → partners   -- 납품처 (SIMONE, DLUXE 등)
factory_id      INT FK → partners   -- 출하 공장
destination     VARCHAR(100)        -- 납품지

total_qty       INT
buying_total    DECIMAL(15,4)
selling_total   DECIMAL(15,4)
margin          DECIMAL(15,4) GENERATED AS (selling_total - buying_total)

type            ENUM('BULK','SAMPLE','FILM','COMPENSATION')
status          ENUM('PREPARING','CUSTOMS','SHIPPED','DELIVERED')
bs_recorded     BOOLEAN DEFAULT FALSE   -- B&S에 기록됐는지

-- ★ 솔토 사업자 구분 (개인사업자 vs 법인)
-- 인터뷰 직접 확인: "개인 솔토가 있고 법인 솔토가 있거든요. 도착지별로 나눠져 있어요."
-- 법인(주식회사 솔토) 출고 → 인보이스에 "주 솔토" 표기
-- 개인사업자 출고 → 인보이스에 상호 공란 처리
-- 실제 파일: ST-26-K096 파일명에 "개인", VN COACH KS FILM.xlsx에 "법인/개인" 컬럼 존재
solto_entity    ENUM('CORPORATE','PERSONAL') DEFAULT 'CORPORATE'
                -- CORPORATE = 법인 솔토 (주식회사 솔토, 인보이스에 "주 솔토")
                -- PERSONAL  = 개인사업자 솔토 (인보이스 상호 공란)

forwarder_id    INT FK → partners
booking_number  VARCHAR(100)
tracking_number VARCHAR(100)

created_by      INT FK → users
created_at      TIMESTAMP

INDEX (invoice_number)
INDEX (brand_id, etd)
INDEX (status, etd)
INDEX (solto_entity, brand_id)    -- 법인/개인별 집계
```

#### `shipment_items` (출고 명세)
```sql
id          BIGINT PK
shipment_id INT FK → shipments
order_id    BIGINT FK → orders
item_id     INT FK → items
color_id    INT FK → colors
qty         INT
buying_unit_price   DECIMAL(10,4)
selling_unit_price  DECIMAL(10,4)
buying_amount       DECIMAL(15,4) GENERATED AS (qty * buying_unit_price)
selling_amount      DECIMAL(15,4) GENERATED AS (qty * selling_unit_price)
roll_details        JSON    -- 롤별 수량 명세 (Packing List용)
                            -- [{"roll_no": 1, "qty": 150}, {"roll_no": 2, "qty": 148}, ...]
notes       TEXT

INDEX (shipment_id)
INDEX (order_id)
```

---

### 6. 재무 관리

#### `bs_records` (바잉앤셀링)
```sql
id              INT PK
shipment_id     INT FK → shipments  -- 출고와 1:1 연결
invoice_number  VARCHAR(50)
invoice_date    DATE

brand_id        INT FK → brands
item_id         INT FK → items
description     VARCHAR(200)        -- B&S 표시용 아이템 설명

qty             INT
buying_factory_id   INT FK → partners
buying_unit_price   DECIMAL(10,4)
buying_total        DECIMAL(15,4)
selling_partner_id  INT FK → partners
selling_unit_price  DECIMAL(10,4)
selling_total       DECIMAL(15,4)
margin          DECIMAL(15,4) GENERATED AS (selling_total - buying_total)
margin_rate     DECIMAL(5,2) GENERATED AS (ROUND((selling_total - buying_total) / selling_total * 100, 2))

record_type     ENUM('BULK','SAMPLE','FILM','DEDUCTION','OTHER')
-- DEDUCTION: 신고비용 공제 등 마이너스 항목

region          ENUM('KR','VN')     -- 한국 B&S vs 베트남 B&S
year_month      CHAR(7)             -- 'YYYY-MM' (집계용)

-- ★ 솔토 사업자 구분 (shipments에서 자동 연동)
solto_entity    ENUM('CORPORATE','PERSONAL') DEFAULT 'CORPORATE'

auto_generated  BOOLEAN DEFAULT TRUE  -- 출고 완료 시 자동 생성 여부

created_by      INT FK → users
created_at      TIMESTAMP

INDEX (brand_id, year_month)
INDEX (invoice_number)
INDEX (record_type, year_month)
```

#### `payments` (물품대 = 실입출금)
```sql
id              INT PK
partner_id      INT FK → partners   -- 거래처
direction       ENUM('IN','OUT')     -- 입금(IN) / 출금(OUT)
transaction_date DATE
amount          DECIMAL(15,4)
currency        CHAR(3) DEFAULT 'USD'

-- 연결 서류
invoice_number  VARCHAR(50)         -- 관련 인보이스 (복수일 경우 JSON)
etd             DATE                -- 관련 ETD

-- 결제 조건 추적
due_date        DATE                -- 결제 예정일 (ETD + 결제조건 일수)
is_paid         BOOLEAN DEFAULT FALSE
paid_date       DATE

-- 차액 관리 (FULIN 매입 시 관세 등)
invoice_amount  DECIMAL(15,4)       -- 청구 금액
surcharge       DECIMAL(15,4) DEFAULT 0  -- 추가 부담 (관세 등)
net_amount      DECIMAL(15,4) GENERATED AS (invoice_amount + surcharge)

notes           TEXT

INDEX (partner_id, direction)
INDEX (due_date, is_paid)    -- 미수금 조회
INDEX (year(transaction_date), direction)
```

---

### 7. 서류 관리

#### `documents` (발행 서류)
```sql
id              INT PK
doc_type        ENUM('PI','PURCHASE_ORDER','COMMERCIAL_INVOICE','PACKING_LIST',
                      'SALES_CONTRACT','LABEL','DELIVERY_NOTE','BOOKING_REQUEST',
                      'SHIPPING_INSTRUCTION')
doc_number      VARCHAR(100)        -- 서류 번호
brand_id        INT FK → brands
partner_id      INT FK → partners   -- 발행 대상

-- 연결 오더
order_ids       JSON                -- [1, 2, 3] 복수 오더 연결
shipment_id     INT FK → shipments

-- 서류 내용 (JSON)
content         JSON                -- 서류별 필드를 JSON으로
                                    -- PI: {price_term, payment_terms, validity, ...}

-- 파일
file_url        VARCHAR(500)        -- 생성된 PDF 경로
file_name       VARCHAR(200)

-- ★ 솔토 사업자 구분
-- PI, Commercial Invoice, Sales Contract 등 서류의 발행 주체가 어느 사업자인지
solto_entity    ENUM('CORPORATE','PERSONAL') DEFAULT 'CORPORATE'

-- 발송
issued_date     DATE
sent_date       DATE
sent_to_email   TEXT                -- 발송 이메일 주소들 (JSON 배열)

status          ENUM('DRAFT','ISSUED','SENT')
created_by      INT FK → users
created_at      TIMESTAMP

INDEX (doc_type, partner_id)
INDEX (doc_number)
```

---

## 핵심 관계 다이어그램

```
brands
  │
  ├── seasons ──────────────────────────────────────────┐
  │                                                      │
  ├── items ──── item_colors ──── colors                │
  │      │            │                                  │
  │      │       color_standards                         │
  │      │            │                                  │
  │      └── test_results                                │
  │                                                      │
  └── partners (SP / FACTORY / BUYER)                   │
                                                         │
          projections (brand + season + item + color)    │
                  ↓                                      │
          orders ◄──────────────────────────────────────┘
            │  (brand + season + item + color + partner)
            │
            ├── order_changes    (변경 이력)
            ├── factory_orders   (발주서)
            ├── production_status (공정 현황)
            │
            └── shipments ──── shipment_items
                    │
                    ├── bs_records     (B&S)
                    ├── payments       (물품대)
                    └── documents      (서류)
```

---

## 테이블 설계 결정사항 설명

### 왜 `item_colors`가 별도 테이블인가?
- 동일한 (아이템, 컬러) 조합이 여러 시즌에 걸쳐 반복 개발됨
- 스탠다드 등록 여부, 만료 여부를 별도 관리해야 함
- → 연결 테이블 + 상태 필드로 관리

### 왜 `orders`에 `test_results`를 JSON으로 넣는가?
- 테스트 항목이 브랜드/시즌별로 다름 (Coach는 항목 A, MK는 항목 B 등)
- 테스트 항목 추가/변경 시 테이블 스키마 변경 없이 대응
- → JSON 컬럼으로 유연하게. 단, `test_results` 마스터 테이블(별도)에 상세 결과는 따로 저장.

### 왜 `factory_orders`에 items를 JSON으로 넣는가?
- 발주서 1건에 여러 아이템/컬러 조합이 들어감
- 이미 `orders` 테이블에 원본 데이터가 있으므로 중복 저장 최소화
- → orders ID 참조 JSON으로 경량화

### 왜 `shipment_items`의 `roll_details`를 JSON으로 넣는가?
- Packing List의 롤별 명세는 출고 당시 1회성 정보
- 별도 테이블로 분리하면 JOIN이 복잡해짐
- → 패킹리스트 출력 목적으로만 사용되므로 JSON으로 저장

### `bs_records`를 `shipments`와 분리하는 이유
- B&S는 경리팀의 월별 집계용 — 시점이 다를 수 있음 (출고 후 B&S 수기 입력 지연)
- 특수 항목(공제/마이너스 항목) 처리 필요
- 향후 월별 마감 처리 로직 추가 가능

### 왜 `solto_entity` 필드가 필요한가?
- 솔토는 **개인사업자**와 **법인(주식회사 솔토)** 두 개의 사업자 등록이 존재한다.  
  *(인터뷰 직접 발언: "저희가 회사가 개인 솔토가 있고 법인 솔토가 있거든요. 도착지별로 나눠져 있어요.")*
- 실제 파일에서도 `법인/개인` 컬럼이 출고 추적 파일에 존재하고, 계약서 파일명에 "개인"이 명시된 케이스도 있음.
- 인보이스 서류 상 차이:
  - 법인 출고 → 인보이스 상호란에 **"주식회사 솔토"** 또는 **"주 솔토"** 표기
  - 개인 출고 → 인보이스 상호란 **공란** 처리
- 어느 도착지가 개인/법인 기준인지는 Phase 0 마스터 데이터 확정 시 현업에게 확인 필요.
- `shipments.solto_entity` → `bs_records.solto_entity` → `documents.solto_entity` 세 곳에 일관 적용, 출고 확정 시 자동 복사.

### 왜 `partners`에 `parent_partner_id`가 필요한가?
- 스텔라(STELLA)처럼 **브랜드 본사는 하나인데 생산 공장이 여러 나라에 있는** 케이스가 존재한다.  
  *(인터뷰: "스텔라 하나인데요. 공장이 인도네시아, 중국, 필리핀 이렇게 있어가지고 이름이 다 달라요.")*
- 위클리에서는 STELLA_VN / STELLA_CN / STELLA_PH 등으로 각기 다른 공장 이름을 쓰지만, 같은 그룹으로 묶어서 볼 때도 있음.
- `parent_partner_id`로 계층 구조를 만들면:
  - 공장별 납품 실적 → 각 자식 레코드에서 조회
  - 그룹사 합산 실적 → parent 기준으로 GROUP BY
  - PO 자동 파싱 시 그룹사 별칭도 함께 검색 가능 (aliases를 parent에만 등록해도 됨)

---

## 인덱스 전략 요약

| 테이블 | 자주 사용하는 조회 | 필요 인덱스 |
|--------|-------------------|------------|
| orders | 시즌별 조회 | (brand_id, season_id) |
| orders | 납기 임박 | (status, due_date_buyer) |
| orders | SP별 조회 | (partner_id, status) |
| orders | PO 검색 | (po_number) |
| orders | 인보이스 검색 | (invoice_number) |
| bs_records | 월별 집계 | (brand_id, year_month) |
| payments | 미수금 조회 | (due_date, is_paid) |
| color_standards | 만료 알림 | (item_id, status) |
| production_status | 공장별 진행 | (factory_id, status) |

---

## 마스터 데이터 수립 우선순위

> ERP 구축 전에 반드시 마스터 데이터를 확정해야 함

1. **아이템 마스터** (items)
   - MK: 신규 코드 체계 설계 필요 (MK-SIG-SM 등)
   - Coach: T코드 활용 (기존 코드 그대로)
   - 기존 위클리 파일에서 unique Description 추출 → 정제 → 코드 부여

2. **컬러 마스터** (colors)
   - Coach/KS: P코드 활용 (기존 코드 그대로)
   - MK: 텍스트 그대로 관리 (BROWN, BALLET ROSE 등)
   - Duplicate 컬러명 정리 (BROWN vs DARK BROWN vs DEEP BROWN 등)

3. **거래처 마스터** (partners)
   - SP 30여 개사 별 code, aliases 구축
   - 공장 (유성/씨원/씨앤에스/선우/FULIN) 등록
   - 포워더 등록

4. **시즌 마스터** (seasons)
   - 현재 진행 중인 시즌부터 소급하여 등록
   - 이후 자동 생성 로직 설계
