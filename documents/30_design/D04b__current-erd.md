# D04b — 현재 DB 스키마 ERD (라이브 추출)

> **출처**: 라이브 Supabase DB(`xkjcrqbaphkcfnocbwhe`) `information_schema` / `pg_catalog` 메타데이터 추출.
> **참조**: D04 논리 스키마, D04a 코드 마스터 통합, D07 필드 매핑.
> **추출일**: 2026-04-27

---

## 0. 개요

### 0.1 통계

| 항목 | 값 |
|------|----|
| 테이블 | **56** |
| 컬럼 | **718** |
| 외래키 | **107** |
| Primary Key 컬럼 | 61 |
| Unique 제약 | 9 |
| CHECK 제약 (NOT NULL 외) | 1 |
| 인덱스 (PK/UQ 포함) | 176 |
| 도메인 분류 | 9 |

### 0.2 도메인 의존도

```mermaid
flowchart TB
  CM["1. Code Master<br/>code_master"]
  US["2. User &amp; Org<br/>user_profiles · audit · i18n · ..."]
  MD["3. Master Data<br/>items · BP · price · ..."]
  SA["4. Sales<br/>sales_orders (위클리)"]
  PR["5. Production<br/>STPO · LOT · ML"]
  LO["6. Logistics<br/>shipments · invoices"]
  FI["7. Finance<br/>B&S · 미수금"]
  DQ["8. Dev &amp; Quality<br/>trials · tests · NC"]
  AI["9. AI<br/>tokens · parse · anomaly"]
  CM -.룩업.-> MD
  CM -.룩업.-> SA
  CM -.룩업.-> LO
  CM -.룩업.-> FI
  CM -.룩업.-> DQ
  US --> MD
  MD --> SA
  SA --> PR
  SA --> LO
  LO --> FI
  PR --> FI
  SA --> DQ
  AI --> SA
  AI --> MD
```

**핵심 흐름**: Master → `sales_orders`(통합 위클리 38필드) → STPO → Shipments/Invoices → Buying & Selling.

---

## 1. Code Master — 코드 마스터

**한 줄**: 18개 카테고리(브랜드/소재/거래처유형/결제조건/Incoterm 등)를 단일 룩업으로 통합. 모든 도메인이 참조.

> **핵심 테이블**: `code_master`

### ER Diagram

```mermaid
erDiagram
  code_master {
    varchar_30 category PK
    varchar_30 code PK
    varchar_100 label
    varchar_100 label_en
    integer sort_order
    boolean is_active
    varchar_500 description
    jsonb extra
    timestamptz created_at
    timestamptz updated_at
  }
```

### `code_master`  

_컬럼 10 · FK 0 · 크기 96 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **category** | `varchar(30)` | - | `` | 카테고리 키 (BRAND/MATERIAL_TYPE 등 18종) | **PK** |
| 2 | **code** | `varchar(30)` | - | `` | 코드 값 (예: COACH/MK) | **PK** |
| 3 | label | `varchar(100)` | - | `` | 한글 라벨 |  |
| 4 | label_en | `varchar(100)` | ✅ | `` | 영문 라벨 |  |
| 5 | sort_order | `integer` | ✅ | `0` | 정렬 순서 |  |
| 6 | is_active | `boolean` | ✅ | `true` | 활성 여부 |  |
| 7 | description | `varchar(500)` | ✅ | `` | 설명 |  |
| 8 | extra | `jsonb` | ✅ | `` | 카테고리별 부가 속성 (예: PAYMENT_TERMS={"days":30}) |  |
| 9 | created_at | `timestamptz` | ✅ | `now()` | 생성 시각 |  |
| 10 | updated_at | `timestamptz` | ✅ | `now()` | 수정 시각 (트리거 자동) |  |

**인덱스**:

- `code_master_pkey` UNIQUE (category, code)
- `idx_code_master_active` (category, is_active)
- `idx_code_master_category` (category)

---

## 2. User & Org — 사용자 · 조직 · 시스템 횡단

**한 줄**: 인증/조직/감사/알림/공지/기능플래그/환율/다국어 — 시스템 횡단 기반.

> **핵심 테이블**: `user_profiles`, `departments`, `audit_log`...

### ER Diagram

```mermaid
erDiagram
  user_profiles {
    uuid id PK
    varchar_200 email
    varchar_100 display_name
    text avatar_url
    varchar_30 phone
    varchar_30 role
    uuid department_id FK
    varchar_100 job_title
    varchar_5 location
    varchar_5 locale
    varchar_30 timezone
    jsonb notification_settings
    jsonb ui_settings
    boolean is_active
    _ _and_19_more_cols
  }
  departments {
    uuid id PK
    varchar_100 name
    varchar_100 name_en
    uuid parent_id FK
    varchar_5 location
    integer sort_order
    uuid head_user_id FK
    boolean is_active
    timestamptz created_at
    timestamptz updated_at
  }
  audit_log {
    bigint id PK
    varchar_50 table_name
    varchar_100 record_id
    varchar_20 action
    jsonb changed_fields
    uuid user_id
    varchar_45 ip_address
    timestamptz created_at
  }
  user_audit_events {
    uuid id PK
    uuid user_id FK
    varchar_30 event_type
    uuid performed_by FK
    jsonb metadata
    varchar_50 ip_address
    text user_agent
    timestamptz created_at
  }
  mfa_email_codes {
    uuid id PK
    uuid user_id
    text code_hash
    text purpose
    timestamptz expires_at
    boolean used
    integer attempts
    text ip_address
    timestamptz created_at
  }
  password_reset_tokens {
    uuid token PK
    uuid user_id FK
    varchar_200 email
    timestamptz expires_at
    timestamptz used_at
    timestamptz created_at
    varchar_50 ip_address
  }
  notifications {
    uuid id PK
    uuid user_id FK
    varchar_30 type
    varchar_50 category
    varchar_200 title
    text body
    varchar_500 link
    jsonb metadata
    boolean is_read
    timestamptz read_at
    timestamptz created_at
  }
  announcements {
    uuid id PK
    varchar_200 title
    text body
    varchar_20 target_type
    uuid target_id
    varchar_10 priority
    boolean is_pinned
    timestamptz expires_at
    uuid created_by FK
    timestamptz created_at
  }
  feature_flags {
    varchar_50 flag_key PK
    boolean is_enabled
    varchar_200 description
    varchar_20 target_type
    jsonb target_value
    timestamptz created_at
  }
  exchange_rates {
    date date PK
    varchar_3 currency PK
    numeric_10_2 rate
    varchar_20 source
    timestamptz created_at
  }
  i18n_terms {
    varchar_200 term_key PK
    varchar_50 namespace
    text ko
    text en
    text vi
    text zh_cn
    text zh_tw
    varchar_500 description
    timestamptz updated_at
    uuid updated_by
  }
  system_settings {
    varchar_50 key PK
    jsonb value
    text description
    timestamptz updated_at
    uuid updated_by FK
  }
  user_profiles ||--o{ announcements : "created_by"
  user_profiles ||--o{ departments : "head_user_id"
  departments ||--o{ departments : "parent_id"
  user_profiles ||--o{ notifications : "user_id"
  user_profiles ||--o{ password_reset_tokens : "user_id"
  user_profiles ||--o{ system_settings : "updated_by"
  user_profiles ||--o{ user_audit_events : "performed_by"
  user_profiles ||--o{ user_audit_events : "user_id"
  user_profiles ||--o{ user_profiles : "deactivated_by"
  departments ||--o{ user_profiles : "department_id"
```

### `user_profiles`  

_컬럼 33 · FK 2 · 크기 96 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **id** | `uuid` | - | `` | PK, → auth.users(id) 1:1 | **PK** |
| 2 | email | `varchar(200)` | - | `` | 이메일 |  |
| 3 | display_name | `varchar(100)` | ✅ | `` | 표시명 |  |
| 4 | avatar_url | `text` | ✅ | `` | 프로필 이미지 URL |  |
| 5 | phone | `varchar(30)` | ✅ | `` | 전화 |  |
| 6 | role | `varchar(30)` | - | `'viewer'` | 역할 (admin/executive/mk_order/coach_order/...) |  |
| 7 | department_id | `uuid` | ✅ | `` | 소속 부서 | FK→`departments.id` |
| 8 | job_title | `varchar(100)` | ✅ | `` | 직책 |  |
| 9 | location | `varchar(5)` | ✅ | `'KR'` | 'KR' / 'VN' |  |
| 10 | locale | `varchar(5)` | ✅ | `'en'` | 'ko'/'en'/'vi'/'zh_cn' |  |
| 11 | timezone | `varchar(30)` | ✅ | `'Asia/Seoul'` | 타임존 (IANA) |  |
| 12 | notification_settings | `jsonb` | ✅ | `'{"email": false, "inapp": true, "kakao": false}'` | 알림 채널 설정 JSON |  |
| 13 | ui_settings | `jsonb` | ✅ | `'{}'` | 사용자별 UI 상태(컬럼 설정 등) |  |
| 14 | is_active | `boolean` | ✅ | `false` | 활성 여부 |  |
| 15 | approved_by | `uuid` | ✅ | `` | 승인자 |  |
| 16 | approved_at | `timestamptz` | ✅ | `` | 승인 시각 |  |
| 17 | last_login_at | `timestamptz` | ✅ | `` | 마지막 로그인 |  |
| 18 | deleted_at | `timestamptz` | ✅ | `` | Soft Delete 시각 |  |
| 19 | created_at | `timestamptz` | ✅ | `now()` | 생성 시각 |  |
| 20 | updated_at | `timestamptz` | ✅ | `now()` | 수정 시각 (트리거 자동) |  |
| 21 | approval_status | `varchar(20)` | ✅ | `'PENDING'` | 가입 승인 상태 (PENDING/APPROVED/REJECTED) |  |
| 22 | rejection_reason | `text` | ✅ | `` | 가입 거부 사유 |  |
| 23 | deactivated_at | `timestamptz` | ✅ | `` | 비활성화(퇴사) 시각 |  |
| 24 | deactivated_by | `uuid` | ✅ | `` | → user_profiles(id) | FK→`user_profiles.id` |
| 25 | deactivation_reason | `text` | ✅ | `` | deactivation reason |  |
| 26 | mfa_enabled | `boolean` | ✅ | `false` | MFA 활성 여부 (TOTP\|\|EMAIL 파생) |  |
| 27 | mfa_secret | `text` | ✅ | `` | TOTP Base32 비밀 |  |
| 28 | mfa_required | `boolean` | ✅ | `false` | 관리자 강제 MFA |  |
| 29 | mfa_enrolled_at | `timestamptz` | ✅ | `` | TOTP 등록 시각 |  |
| 30 | mfa_backup_codes | `text[]` | ✅ | `` | TOTP 백업 코드 10개 |  |
| 31 | mfa_totp_enabled | `boolean` | ✅ | `false` | 인증기 앱(TOTP) 등록 여부 |  |
| 32 | mfa_email_enabled | `boolean` | ✅ | `true` | 이메일 OTP 등록 여부 (디폴트 ON) |  |
| 33 | mfa_setup_completed_at | `timestamptz` | ✅ | `` | 첫 MFA 초기 설정 완료 시각 |  |

**인덱스**:

- `idx_user_approval` (approval_status, is_active)
- `idx_user_profiles_active` (is_active) WHERE (deleted_at IS NULL)
- `idx_user_profiles_dept` (department_id)
- `idx_user_profiles_role` (role)
- `user_profiles_pkey` UNIQUE (id)

**CHECK 제약**:

- `user_profiles_approval_status_check`: `((approval_status)::text = ANY ((ARRAY['PENDING'::character varying, 'APPROVED'::character varying, 'REJECTED'::character varying])::text[]))`

### `departments`  

_컬럼 10 · FK 2 · 크기 40 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **id** | `uuid` | - | `gen_random_uuid()` | PK (UUID 자동 생성) | **PK** |
| 2 | name | `varchar(100)` | - | `` | 부서명(한국어) |  |
| 3 | name_en | `varchar(100)` | ✅ | `` | 영문명 |  |
| 4 | parent_id | `uuid` | ✅ | `` | 상위 부서 (self-ref) | FK→`departments.id` |
| 5 | location | `varchar(5)` | ✅ | `` | 'KR' / 'VN' |  |
| 6 | sort_order | `integer` | ✅ | `0` | 정렬 순서 |  |
| 7 | head_user_id | `uuid` | ✅ | `` | 팀장 | FK→`user_profiles.id` |
| 8 | is_active | `boolean` | ✅ | `true` | 활성 여부 |  |
| 9 | created_at | `timestamptz` | ✅ | `now()` | 생성 시각 |  |
| 10 | updated_at | `timestamptz` | ✅ | `now()` | 수정 시각 (트리거 자동) |  |

**인덱스**:

- `departments_pkey` UNIQUE (id)
- `idx_departments_parent` (parent_id)

### `audit_log`  

_컬럼 8 · FK 0 · 크기 40 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **id** | `bigint` | - | `nextval('audit_log_id_seq'::regclass)` | PK (BIGSERIAL) | **PK** |
| 2 | table_name | `varchar(50)` | - | `` | 대상 테이블 |  |
| 3 | record_id | `varchar(100)` | - | `` | 대상 레코드 ID(문자열) |  |
| 4 | action | `varchar(20)` | - | `` | INSERT/UPDATE/DELETE/LOGIN/CUSTOM |  |
| 5 | changed_fields | `jsonb` | ✅ | `` | 변경 전/후 JSON |  |
| 6 | user_id | `uuid` | ✅ | `` | 작업자 UID |  |
| 7 | ip_address | `varchar(45)` | ✅ | `` | IP |  |
| 8 | created_at | `timestamptz` | ✅ | `now()` | 생성 시각 |  |

**인덱스**:

- `audit_log_pkey` UNIQUE (id)
- `idx_audit_created` (created_at)
- `idx_audit_table_record` (table_name, record_id)
- `idx_audit_user` (user_id)

### `user_audit_events`  

_컬럼 8 · FK 2 · 크기 64 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **id** | `uuid` | - | `gen_random_uuid()` | PK (UUID 자동 생성) | **PK** |
| 2 | user_id | `uuid` | ✅ | `` | → user_profiles(id) | FK→`user_profiles.id` |
| 3 | event_type | `varchar(30)` | - | `` | REGISTERED/APPROVED/LOGIN/MFA_ENABLED/... |  |
| 4 | performed_by | `uuid` | ✅ | `` | 액션 수행자(관리자 등) | FK→`user_profiles.id` |
| 5 | metadata | `jsonb` | ✅ | `` | 부가 데이터(JSON) |  |
| 6 | ip_address | `varchar(50)` | ✅ | `` | IP 주소 |  |
| 7 | user_agent | `text` | ✅ | `` | User-Agent 헤더 |  |
| 8 | created_at | `timestamptz` | ✅ | `now()` | 생성 시각 |  |

**인덱스**:

- `idx_audit_event_type` (event_type)
- `idx_audit_user_event` (user_id, created_at DESC)
- `user_audit_events_pkey` UNIQUE (id)

### `mfa_email_codes`  

_컬럼 9 · FK 0 · 크기 64 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **id** | `uuid` | - | `gen_random_uuid()` | PK (UUID 자동 생성) | **PK** |
| 2 | user_id | `uuid` | - | `` | user id |  |
| 3 | code_hash | `text` | - | `` | OTP 코드 SHA-256 해시 |  |
| 4 | purpose | `text` | - | `'verify'` | 'enroll' \| 'verify' |  |
| 5 | expires_at | `timestamptz` | - | `` | 만료 시각 |  |
| 6 | used | `boolean` | ✅ | `false` | 사용 여부 |  |
| 7 | attempts | `integer` | ✅ | `0` | 시도 횟수 |  |
| 8 | ip_address | `text` | ✅ | `` | IP 주소 |  |
| 9 | created_at | `timestamptz` | ✅ | `now()` | 생성 시각 |  |

**인덱스**:

- `idx_mfa_email_codes_cleanup` (expires_at)
- `idx_mfa_email_codes_user_active` (user_id, used, expires_at)
- `mfa_email_codes_pkey` UNIQUE (id)

### `password_reset_tokens`  

_컬럼 7 · FK 1 · 크기 24 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **token** | `uuid` | - | `gen_random_uuid()` | 리셋 토큰 (UUID, 1시간 TTL) | **PK** |
| 2 | user_id | `uuid` | - | `` | → user_profiles(id) | FK→`user_profiles.id` |
| 3 | email | `varchar(200)` | - | `` | 이메일 |  |
| 4 | expires_at | `timestamptz` | - | `` | 만료 시각 |  |
| 5 | used_at | `timestamptz` | ✅ | `` | 사용 시각 |  |
| 6 | created_at | `timestamptz` | ✅ | `now()` | 생성 시각 |  |
| 7 | ip_address | `varchar(50)` | ✅ | `` | IP 주소 |  |

**인덱스**:

- `idx_pwreset_expires` (expires_at)
- `idx_pwreset_user` (user_id)
- `password_reset_tokens_pkey` UNIQUE (token)

### `notifications`  

_컬럼 11 · FK 1 · 크기 32 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **id** | `uuid` | - | `gen_random_uuid()` | PK (UUID 자동 생성) | **PK** |
| 2 | user_id | `uuid` | - | `` | → user_profiles(id) | FK→`user_profiles.id` |
| 3 | type | `varchar(30)` | - | `` | SYSTEM/ANOMALY/APPROVAL/TASK/ANNOUNCEMENT |  |
| 4 | category | `varchar(50)` | ✅ | `` | 'pi_overdue'/'nc_detected'/'bs_approval' 등 |  |
| 5 | title | `varchar(200)` | - | `` | 제목 |  |
| 6 | body | `text` | ✅ | `` | 본문 |  |
| 7 | link | `varchar(500)` | ✅ | `` | 클릭 시 이동 경로 |  |
| 8 | metadata | `jsonb` | ✅ | `` | 부가 데이터(JSON) |  |
| 9 | is_read | `boolean` | ✅ | `false` | 읽음 |  |
| 10 | read_at | `timestamptz` | ✅ | `` | 읽은 시각 |  |
| 11 | created_at | `timestamptz` | ✅ | `now()` | 생성 시각 |  |

**인덱스**:

- `idx_notifications_unread` (user_id, is_read) WHERE (is_read = false)
- `idx_notifications_user` (user_id)
- `notifications_pkey` UNIQUE (id)

### `announcements`  

_컬럼 10 · FK 1 · 크기 16 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **id** | `uuid` | - | `gen_random_uuid()` | PK (UUID 자동 생성) | **PK** |
| 2 | title | `varchar(200)` | - | `` | 제목 |  |
| 3 | body | `text` | - | `` | 본문 |  |
| 4 | target_type | `varchar(20)` | - | `'ALL'` | ALL/DEPARTMENT/USER |  |
| 5 | target_id | `uuid` | ✅ | `` | 대상 부서/사용자 ID |  |
| 6 | priority | `varchar(10)` | ✅ | `'NORMAL'` | 우선순위 |  |
| 7 | is_pinned | `boolean` | ✅ | `false` | 상단 고정 |  |
| 8 | expires_at | `timestamptz` | ✅ | `` | 만료 시각 |  |
| 9 | created_by | `uuid` | ✅ | `` | 생성자 → user_profiles | FK→`user_profiles.id` |
| 10 | created_at | `timestamptz` | ✅ | `now()` | 생성 시각 |  |

**인덱스**:

- `announcements_pkey` UNIQUE (id)

### `feature_flags`  

_컬럼 6 · FK 0 · 크기 32 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **flag_key** | `varchar(50)` | - | `` | PK (예: ai_po_parsing) | **PK** |
| 2 | is_enabled | `boolean` | ✅ | `false` | 활성 |  |
| 3 | description | `varchar(200)` | ✅ | `` | 설명 |  |
| 4 | target_type | `varchar(20)` | ✅ | `'ALL'` | ALL/ROLE/USER/PERCENT |  |
| 5 | target_value | `jsonb` | ✅ | `` | 대상 값 JSON |  |
| 6 | created_at | `timestamptz` | ✅ | `now()` | 생성 시각 |  |

**인덱스**:

- `feature_flags_pkey` UNIQUE (flag_key)

### `exchange_rates`  

_컬럼 5 · FK 0 · 크기 8 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **date** | `date` | - | `` | PK 일부 (날짜) | **PK** |
| 2 | **currency** | `varchar(3)` | - | `` | PK 일부 (USD/KRW/VND) | **PK** |
| 3 | rate | `numeric(10,2)` | - | `` | 환율 (KRW 기준) |  |
| 4 | source | `varchar(20)` | - | `'KOREAEXIM'` | KOREAEXIM / MANUAL |  |
| 5 | created_at | `timestamptz` | ✅ | `now()` | 생성 시각 |  |

**인덱스**:

- `exchange_rates_pkey` UNIQUE (date, currency)

### `i18n_terms`  

_컬럼 10 · FK 0 · 크기 264 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **term_key** | `varchar(200)` | - | `` | PK (예: common.save) | **PK** |
| 2 | namespace | `varchar(50)` | - | `'common'` | namespace |  |
| 3 | ko | `text` | - | `` | 한국어 번역 |  |
| 4 | en | `text` | ✅ | `` | 영어 번역 |  |
| 5 | vi | `text` | ✅ | `` | 베트남어 번역 |  |
| 6 | zh_cn | `text` | ✅ | `` | 중국어(간체) 번역 |  |
| 7 | zh_tw | `text` | ✅ | `` | zh tw |  |
| 8 | description | `varchar(500)` | ✅ | `` | 설명 |  |
| 9 | updated_at | `timestamptz` | ✅ | `now()` | 수정 시각 (트리거 자동) |  |
| 10 | updated_by | `uuid` | ✅ | `` | 수정자 → user_profiles |  |

**인덱스**:

- `i18n_terms_pkey` UNIQUE (term_key)
- `idx_i18n_namespace` (namespace)

### `system_settings`  

_컬럼 5 · FK 1 · 크기 32 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **key** | `varchar(50)` | - | `` | PK 설정 키 (mfa.required_for_all 등) | **PK** |
| 2 | value | `jsonb` | - | `` | 설정 값(JSON) |  |
| 3 | description | `text` | ✅ | `` | 설명 |  |
| 4 | updated_at | `timestamptz` | ✅ | `now()` | 수정 시각 (트리거 자동) |  |
| 5 | updated_by | `uuid` | ✅ | `` | 마지막 수정자 | FK→`user_profiles.id` |

**인덱스**:

- `system_settings_pkey` UNIQUE (key)

---

## 3. Master Data — 마스터 (아이템 · SP · 컬러 · 가격 · 법인)

**한 줄**: 아이템(SP)/컬러/거래처(BP/공장/포워더)/가격/물류 마스터/솔토 법인.

> **핵심 테이블**: `items`, `item_aliases`, `color_variants`...

### ER Diagram

```mermaid
erDiagram
  items {
    varchar_20 item_id PK
    varchar_200 common_name
    varchar_30 material_type
    numeric_4_2 thickness_mm
    integer weight_gsm
    numeric_5_1 full_width_cm
    numeric_5_1 cutable_width_cm
    varchar_500 composition
    varchar_50 backing_type
    varchar_20 backing_code
    varchar_50 film_code
    varchar_20 pattern_scale
    varchar_20 has_script
    varchar_20 hs_code
    _ _and_18_more_cols
  }
  item_aliases {
    bigint alias_id PK
    varchar_20 item_id FK
    varchar_20 context_type
    varchar_50 context_id
    varchar_100 alias_code
    varchar_500 alias_name
    varchar_30 alias_type
    boolean is_primary
    timestamptz created_at
  }
  color_variants {
    varchar_20 color_id PK
    varchar_20 item_id FK
    varchar_200 color_name_en
    varchar_200 color_name_zh_tw
    varchar_200 color_name_zh_cn
    varchar_20 pantone_code
    varchar_20 coach_p_code
    varchar_50 coach_cmp
    varchar_30 pu_color_code
    varchar_20 season_introduced
    varchar_20 season_expiry
    varchar_20 status
    timestamptz deleted_at
    timestamptz created_at
    _ _and_1_more_cols
  }
  color_variant_aliases {
    bigint cva_id PK
    varchar_20 color_id FK
    varchar_20 context_type
    varchar_50 context_id
    varchar_100 alias_code
    varchar_30 alias_type
    timestamptz created_at
  }
  business_partners {
    varchar_20 bp_id PK
    varchar_30 bp_type
    varchar_30 bp_level
    varchar_20 parent_bp_id FK
    varchar_300 legal_name
    varchar_100 kr_display_name
    varchar_100 vn_display_name
    varchar_5 country
    text address
    varchar_3 currency
    varchar_30 payment_terms
    integer payment_terms_days
    varchar_50 solto_vendor_code
    varchar_20 po_prefix
    _ _and_11_more_cols
  }
  bp_brands {
    varchar_20 bp_id PK
    varchar_30 brand PK
  }
  factory_details {
    varchar_20 bp_id PK
    varchar_5 factory_code
    varchar_5 location
    boolean has_test_lab
    varchar_100 lab_certification
    varchar_20 order_list_format
    integer order_list_columns
  }
  forwarder_details {
    varchar_20 bp_id PK
    varchar_20 forwarder_code
    varchar_100 service_area
  }
  price_lists {
    varchar_20 price_list_id PK
    varchar_30 price_list_type
    varchar_3 currency
    date valid_from
    date valid_to
    varchar_200 description
    uuid created_by FK
    timestamptz created_at
  }
  price_list_items {
    bigint pli_id PK
    varchar_20 price_list_id FK
    varchar_20 item_id FK
    varchar_20 bp_id FK
    varchar_5 destination_country
    varchar_30 incoterm
    numeric_10_2 price
    integer min_qty
  }
  shipping_schedules {
    bigint schedule_id PK
    varchar_20 bp_id FK
    varchar_50 destination
    varchar_3 cutoff_day
    time cutoff_time
    varchar_3 etd_day
    integer transit_days_min
    integer transit_days_max
    varchar_20 forwarder_id FK
    varchar_10 ship_mode
    varchar_200 remark
  }
  vessel_schedules {
    bigint vessel_id PK
    varchar_7 year_month
    varchar_100 route
    varchar_100 vessel_name
    date etd
    date eta
    varchar_20 forwarder_id FK
    timestamptz created_at
  }
  solto_entities {
    varchar_30 entity_id PK
    varchar_300 legal_name
    varchar_20 entity_type
    varchar_3 functional_currency
    varchar_50 tax_id
    varchar_50 bank_account
    text address
    varchar_200 routing_rule
  }
  business_partners ||--o{ bp_brands : "bp_id"
  business_partners ||--o{ business_partners : "parent_bp_id"
  color_variants ||--o{ color_variant_aliases : "color_id"
  items ||--o{ color_variants : "item_id"
  business_partners ||--o{ factory_details : "bp_id"
  business_partners ||--o{ forwarder_details : "bp_id"
  items ||--o{ item_aliases : "item_id"
  business_partners ||--o{ price_list_items : "bp_id"
  items ||--o{ price_list_items : "item_id"
  price_lists ||--o{ price_list_items : "price_list_id"
  business_partners ||--o{ shipping_schedules : "bp_id"
  business_partners ||--o{ shipping_schedules : "forwarder_id"
  business_partners ||--o{ vessel_schedules : "forwarder_id"
```

### `items`  

_컬럼 32 · FK 2 · 크기 40 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **item_id** | `varchar(20)` | - | `` | PK 아이템 코드(SP) - 12자 룰 | **PK** |
| 2 | common_name | `varchar(200)` | - | `` | common name |  |
| 3 | material_type | `varchar(30)` | - | `` | 소재 (PVC/PU/GP4) |  |
| 4 | thickness_mm | `numeric(4,2)` | ✅ | `` | thickness mm |  |
| 5 | weight_gsm | `integer` | ✅ | `` | weight gsm |  |
| 6 | full_width_cm | `numeric(5,1)` | ✅ | `` | full width cm |  |
| 7 | cutable_width_cm | `numeric(5,1)` | ✅ | `` | cutable width cm |  |
| 8 | composition | `varchar(500)` | ✅ | `` | composition |  |
| 9 | backing_type | `varchar(50)` | ✅ | `` | backing type |  |
| 10 | backing_code | `varchar(20)` | ✅ | `` | backing code |  |
| 11 | film_code | `varchar(50)` | ✅ | `` | film code |  |
| 12 | pattern_scale | `varchar(20)` | ✅ | `` | pattern scale |  |
| 13 | has_script | `varchar(20)` | ✅ | `` | script 보유 여부 |  |
| 14 | hs_code | `varchar(20)` | - | `` | hs code |  |
| 15 | country_of_origin | `varchar(10)` | - | `` | country of origin |  |
| 16 | is_recycled | `boolean` | ✅ | `false` | recycled 여부 |  |
| 17 | old_cm_number | `varchar(20)` | ✅ | `` | old cm number |  |
| 18 | new_cm_number | `varchar(20)` | ✅ | `` | new cm number |  |
| 19 | moq_sample_m | `integer` | ✅ | `50` | moq sample m |  |
| 20 | moq_production_m | `integer` | ✅ | `300` | moq production m |  |
| 21 | lead_time_sample_weeks | `integer` | ✅ | `3` | lead time sample weeks |  |
| 22 | lead_time_production_weeks | `integer` | ✅ | `5` | lead time production weeks |  |
| 23 | pdt_leadtime_weeks | `integer` | ✅ | `` | pdt leadtime weeks |  |
| 24 | m_per_roll | `numeric(5,1)` | ✅ | `` | m per roll |  |
| 25 | kg_per_roll | `numeric(6,2)` | ✅ | `` | kg per roll |  |
| 26 | kg_per_m | `numeric(6,3)` | ✅ | `` | kg per m |  |
| 27 | status | `varchar(20)` | ✅ | `'ACTIVE'` | 활성 상태 |  |
| 28 | deleted_at | `timestamptz` | ✅ | `` | Soft Delete 시각 |  |
| 29 | created_at | `timestamptz` | ✅ | `now()` | 생성 시각 |  |
| 30 | updated_at | `timestamptz` | ✅ | `now()` | 수정 시각 (트리거 자동) |  |
| 31 | created_by | `uuid` | ✅ | `` | 생성자 → user_profiles | FK→`user_profiles.id` |
| 32 | updated_by | `uuid` | ✅ | `` | 수정자 → user_profiles | FK→`user_profiles.id` |

**인덱스**:

- `idx_items_common_name` (common_name)
- `idx_items_material` (material_type)
- `idx_items_status` (status) WHERE (deleted_at IS NULL)
- `items_pkey` UNIQUE (item_id)

### `item_aliases`  

_컬럼 9 · FK 1 · 크기 56 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **alias_id** | `bigint` | - | `nextval('item_aliases_alias_id_seq'::regclass)` | alias id | **PK** |
| 2 | item_id | `varchar(20)` | - | `` | 아이템 → items | FK→`items.item_id` |
| 3 | context_type | `varchar(20)` | - | `` | CUSTOMER/FACTORY/SYSTEM | UK |
| 4 | context_id | `varchar(50)` | - | `` | 고객/공장 ID | UK |
| 5 | alias_code | `varchar(100)` | ✅ | `` | 별칭 값 | UK |
| 6 | alias_name | `varchar(500)` | ✅ | `` | alias name |  |
| 7 | alias_type | `varchar(30)` | - | `` | 별칭 타입 (TPMK/LFAB/CM/...) (code_master) |  |
| 8 | is_primary | `boolean` | ✅ | `false` | 대표 여부 |  |
| 9 | created_at | `timestamptz` | ✅ | `now()` | 생성 시각 |  |

**인덱스**:

- `idx_aliases_code` (alias_code)
- `idx_aliases_item` (item_id)
- `idx_aliases_name` (alias_name)
- `idx_aliases_type` (alias_type)
- `item_aliases_context_type_context_id_alias_code_key` UNIQUE (context_type, context_id, alias_code)
- `item_aliases_pkey` UNIQUE (alias_id)

**복합 UNIQUE**:

- `item_aliases_context_type_context_id_alias_code_key` = (context_type, context_id, alias_code)

### `color_variants`  

_컬럼 15 · FK 1 · 크기 48 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **color_id** | `varchar(20)` | - | `` | PK 컬러 ID | **PK** |
| 2 | item_id | `varchar(20)` | - | `` | 아이템 → items | FK→`items.item_id` |
| 3 | color_name_en | `varchar(200)` | - | `` | color name en |  |
| 4 | color_name_zh_tw | `varchar(200)` | ✅ | `` | color name zh tw |  |
| 5 | color_name_zh_cn | `varchar(200)` | ✅ | `` | color name zh cn |  |
| 6 | pantone_code | `varchar(20)` | ✅ | `` | pantone code |  |
| 7 | coach_p_code | `varchar(20)` | ✅ | `` | coach p code |  |
| 8 | coach_cmp | `varchar(50)` | ✅ | `` | coach cmp |  |
| 9 | pu_color_code | `varchar(30)` | ✅ | `` | pu color code |  |
| 10 | season_introduced | `varchar(20)` | ✅ | `` | season introduced |  |
| 11 | season_expiry | `varchar(20)` | ✅ | `` | season expiry |  |
| 12 | status | `varchar(20)` | ✅ | `'ACTIVE'` | 상태 (DEV/APPROVED/REJECTED) |  |
| 13 | deleted_at | `timestamptz` | ✅ | `` | Soft Delete 시각 |  |
| 14 | created_at | `timestamptz` | ✅ | `now()` | 생성 시각 |  |
| 15 | updated_at | `timestamptz` | ✅ | `now()` | 수정 시각 (트리거 자동) |  |

**인덱스**:

- `color_variants_pkey` UNIQUE (color_id)
- `idx_colors_cmp` (coach_cmp)
- `idx_colors_item` (item_id)
- `idx_colors_p_code` (coach_p_code)
- `idx_colors_status` (status) WHERE (deleted_at IS NULL)

### `color_variant_aliases`  

_컬럼 7 · FK 1 · 크기 16 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **cva_id** | `bigint` | - | `nextval('color_variant_aliases_cva_id_seq'::regclass)` | cva id | **PK** |
| 2 | color_id | `varchar(20)` | - | `` | 컬러 → color_variants | FK→`color_variants.color_id` |
| 3 | context_type | `varchar(20)` | - | `` | context type |  |
| 4 | context_id | `varchar(50)` | - | `` | 고객 ID | UK |
| 5 | alias_code | `varchar(100)` | - | `` | 고객측 컬러 코드 | UK |
| 6 | alias_type | `varchar(30)` | - | `` | alias type |  |
| 7 | created_at | `timestamptz` | ✅ | `now()` | 생성 시각 |  |

**인덱스**:

- `color_variant_aliases_context_id_alias_code_key` UNIQUE (context_id, alias_code)
- `color_variant_aliases_pkey` UNIQUE (cva_id)

**복합 UNIQUE**:

- `color_variant_aliases_context_id_alias_code_key` = (context_id, alias_code)

### `business_partners`  

_컬럼 25 · FK 1 · 크기 48 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **bp_id** | `varchar(20)` | - | `` | PK 거래처 ID | **PK** |
| 2 | bp_type | `varchar(30)` | - | `` | CUSTOMER/SUPPLIER/FACTORY/FORWARDER/INTERNAL |  |
| 3 | bp_level | `varchar(30)` | - | `` | GROUP/ENTITY/FACTORY |  |
| 4 | parent_bp_id | `varchar(20)` | ✅ | `` | 상위 거래처 (self-ref) | FK→`business_partners.bp_id` |
| 5 | legal_name | `varchar(300)` | - | `` | legal name |  |
| 6 | kr_display_name | `varchar(100)` | ✅ | `` | kr display name |  |
| 7 | vn_display_name | `varchar(100)` | ✅ | `` | vn display name |  |
| 8 | country | `varchar(5)` | - | `` | 국가 |  |
| 9 | address | `text` | ✅ | `` | 주소 |  |
| 10 | currency | `varchar(3)` | ✅ | `'USD'` | 기본 통화 |  |
| 11 | payment_terms | `varchar(30)` | ✅ | `'TT_60'` | 결제 조건 (code_master.PAYMENT_TERMS) |  |
| 12 | payment_terms_days | `integer` | ✅ | `` | payment terms days |  |
| 13 | solto_vendor_code | `varchar(50)` | ✅ | `` | solto vendor code |  |
| 14 | po_prefix | `varchar(20)` | ✅ | `` | po prefix |  |
| 15 | material_code_system | `varchar(30)` | ✅ | `` | material code system |  |
| 16 | fob_port | `varchar(30)` | ✅ | `` | fob port |  |
| 17 | tax_id | `varchar(50)` | ✅ | `` | 사업자등록번호 |  |
| 18 | has_own_erp | `boolean` | ✅ | `false` | own erp 보유 여부 |  |
| 19 | contact_name | `varchar(100)` | ✅ | `` | contact name |  |
| 20 | contact_email | `varchar(200)` | ✅ | `` | 담당 이메일 |  |
| 21 | contact_phone | `varchar(30)` | ✅ | `` | 담당 전화 |  |
| 22 | status | `varchar(20)` | ✅ | `'ACTIVE'` | 상태 |  |
| 23 | deleted_at | `timestamptz` | ✅ | `` | Soft Delete 시각 |  |
| 24 | created_at | `timestamptz` | ✅ | `now()` | 생성 시각 |  |
| 25 | updated_at | `timestamptz` | ✅ | `now()` | 수정 시각 (트리거 자동) |  |

**인덱스**:

- `business_partners_pkey` UNIQUE (bp_id)
- `idx_bp_parent` (parent_bp_id)
- `idx_bp_status` (status) WHERE (deleted_at IS NULL)
- `idx_bp_type` (bp_type)
- `idx_bp_vendor_code` (solto_vendor_code)

### `bp_brands`  

_컬럼 2 · FK 1 · 크기 8 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **bp_id** | `varchar(20)` | - | `` | 거래처 → business_partners | **PK** · FK→`business_partners.bp_id` |
| 2 | **brand** | `varchar(30)` | - | `` | 브랜드 (code_master.BRAND) | **PK** |

**인덱스**:

- `bp_brands_pkey` UNIQUE (bp_id, brand)

### `factory_details`  

_컬럼 7 · FK 1 · 크기 16 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **bp_id** | `varchar(20)` | - | `` | PK, → business_partners | **PK** · FK→`business_partners.bp_id` |
| 2 | factory_code | `varchar(5)` | - | `` | 공장 코드 (UNIQUE) | UK |
| 3 | location | `varchar(5)` | - | `` | location |  |
| 4 | has_test_lab | `boolean` | ✅ | `false` | test lab 보유 여부 |  |
| 5 | lab_certification | `varchar(100)` | ✅ | `` | lab certification |  |
| 6 | order_list_format | `varchar(20)` | ✅ | `` | order list format |  |
| 7 | order_list_columns | `integer` | ✅ | `` | order list columns |  |

**인덱스**:

- `factory_details_factory_code_key` UNIQUE (factory_code)
- `factory_details_pkey` UNIQUE (bp_id)

### `forwarder_details`  

_컬럼 3 · FK 1 · 크기 16 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **bp_id** | `varchar(20)` | - | `` | PK, → business_partners | **PK** · FK→`business_partners.bp_id` |
| 2 | forwarder_code | `varchar(20)` | - | `` | 포워더 코드 (UNIQUE) | UK |
| 3 | service_area | `varchar(100)` | ✅ | `` | service area |  |

**인덱스**:

- `forwarder_details_forwarder_code_key` UNIQUE (forwarder_code)
- `forwarder_details_pkey` UNIQUE (bp_id)

### `price_lists`  

_컬럼 8 · FK 1 · 크기 16 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **price_list_id** | `varchar(20)` | - | `` | PK | **PK** |
| 2 | price_list_type | `varchar(30)` | - | `` | SELLING/BUYING/FOB/CNF_SEA/... |  |
| 3 | currency | `varchar(3)` | - | `` | 통화 |  |
| 4 | valid_from | `date` | - | `` | valid from |  |
| 5 | valid_to | `date` | ✅ | `` | valid to |  |
| 6 | description | `varchar(200)` | ✅ | `` | 설명 |  |
| 7 | created_by | `uuid` | ✅ | `` | 생성자 → user_profiles | FK→`user_profiles.id` |
| 8 | created_at | `timestamptz` | ✅ | `now()` | 생성 시각 |  |

**인덱스**:

- `idx_pl_type_date` (price_list_type, valid_from)
- `price_lists_pkey` UNIQUE (price_list_id)

### `price_list_items`  

_컬럼 8 · FK 3 · 크기 16 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **pli_id** | `bigint` | - | `nextval('price_list_items_pli_id_seq'::regclass)` | pli id | **PK** |
| 2 | price_list_id | `varchar(20)` | - | `` | 가격표 → price_lists | FK→`price_lists.price_list_id` · UK |
| 3 | item_id | `varchar(20)` | - | `` | 아이템 → items | FK→`items.item_id` · UK |
| 4 | bp_id | `varchar(20)` | ✅ | `` | 거래처 → business_partners | FK→`business_partners.bp_id` · UK |
| 5 | destination_country | `varchar(5)` | ✅ | `` | 도착국 | UK |
| 6 | incoterm | `varchar(30)` | ✅ | `` | Incoterm (code_master) | UK |
| 7 | price | `numeric(10,2)` | - | `` | 단가 |  |
| 8 | min_qty | `integer` | ✅ | `` | 최소 수량 |  |

**인덱스**:

- `price_list_items_pkey` UNIQUE (pli_id)
- `price_list_items_price_list_id_item_id_bp_id_destination_co_key` UNIQUE (price_list_id, item_id, bp_id, destination_country, incoterm)

**복합 UNIQUE**:

- `price_list_items_price_list_id_item_id_bp_id_destination_co_key` = (price_list_id, item_id, bp_id, destination_country, incoterm)

### `shipping_schedules`  

_컬럼 11 · FK 2 · 크기 16 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **schedule_id** | `bigint` | - | `nextval('shipping_schedules_schedule_id_seq'::regclass)` | schedule id | **PK** |
| 2 | bp_id | `varchar(20)` | - | `` | 거래처(고객/공장) → business_partners | FK→`business_partners.bp_id` · UK |
| 3 | destination | `varchar(50)` | - | `` | 도착지 코드 | UK |
| 4 | cutoff_day | `varchar(3)` | - | `` | 주중 컷오프 요일 |  |
| 5 | cutoff_time | `time` | ✅ | `` | 컷오프 시간 |  |
| 6 | etd_day | `varchar(3)` | - | `` | ETD 요일 |  |
| 7 | transit_days_min | `integer` | - | `` | 최소 운송일 |  |
| 8 | transit_days_max | `integer` | ✅ | `` | 최대 운송일 |  |
| 9 | forwarder_id | `varchar(20)` | ✅ | `` | 포워더 → business_partners | FK→`business_partners.bp_id` |
| 10 | ship_mode | `varchar(10)` | ✅ | `'SEA'` | SEA/AIR | UK |
| 11 | remark | `varchar(200)` | ✅ | `` | 비고 |  |

**인덱스**:

- `shipping_schedules_bp_id_destination_ship_mode_key` UNIQUE (bp_id, destination, ship_mode)
- `shipping_schedules_pkey` UNIQUE (schedule_id)

**복합 UNIQUE**:

- `shipping_schedules_bp_id_destination_ship_mode_key` = (bp_id, destination, ship_mode)

### `vessel_schedules`  

_컬럼 8 · FK 1 · 크기 16 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **vessel_id** | `bigint` | - | `nextval('vessel_schedules_vessel_id_seq'::regclass)` | vessel id | **PK** |
| 2 | year_month | `varchar(7)` | - | `` | year month |  |
| 3 | route | `varchar(100)` | ✅ | `` | route |  |
| 4 | vessel_name | `varchar(100)` | ✅ | `` | 선명 |  |
| 5 | etd | `date` | - | `` | ETD |  |
| 6 | eta | `date` | ✅ | `` | ETA |  |
| 7 | forwarder_id | `varchar(20)` | ✅ | `` | 포워더 → business_partners | FK→`business_partners.bp_id` |
| 8 | created_at | `timestamptz` | ✅ | `now()` | 생성 시각 |  |

**인덱스**:

- `idx_vessel_month` (year_month)
- `vessel_schedules_pkey` UNIQUE (vessel_id)

### `solto_entities`  

_컬럼 8 · FK 0 · 크기 32 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **entity_id** | `varchar(30)` | - | `` | PK 솔토 법인 ID (KR/VN/...) | **PK** |
| 2 | legal_name | `varchar(300)` | - | `` | legal name |  |
| 3 | entity_type | `varchar(20)` | - | `` | entity type |  |
| 4 | functional_currency | `varchar(3)` | - | `` | functional currency |  |
| 5 | tax_id | `varchar(50)` | ✅ | `` | 사업자등록번호 |  |
| 6 | bank_account | `varchar(50)` | ✅ | `` | bank account |  |
| 7 | address | `text` | ✅ | `` | 주소 |  |
| 8 | routing_rule | `varchar(200)` | ✅ | `` | routing rule |  |

**인덱스**:

- `solto_entities_pkey` UNIQUE (entity_id)

---

## 4. Sales — 오더 (통합 위클리 = 핵심)

**한 줄**: `sales_orders` 38필드 통합 위클리(MK 32컬+Coach 34컬→1테이블) + 오더 이벤트.

> **핵심 테이블**: `sales_orders`, `order_events`, `po_files`

### ER Diagram

```mermaid
erDiagram
  sales_orders {
    varchar_30 order_id PK
    varchar_30 brand
    varchar_20 sp_id FK
    varchar_20 item_id FK
    varchar_20 color_id FK
    varchar_50 po_number
    varchar_30 division
    numeric_10_1 order_qty_m
    numeric_10_1 shipped_qty_m
    numeric_10_1 open_qty_m
    varchar_3 unit
    numeric_10_2 selling_price
    varchar_3 selling_currency
    numeric_10_2 buying_price
    _ _and_37_more_cols
  }
  order_events {
    bigint event_id PK
    varchar_30 order_id FK
    varchar_30 from_status
    varchar_30 to_status
    varchar_30 event_type
    varchar_500 delta_detail
    text notes
    uuid user_id FK
    timestamptz created_at
  }
  po_files {
    uuid po_file_id PK
    varchar_255 original_filename
    varchar_10 file_format
    text storage_path
    integer file_size
    varchar_20 sp_id FK
    varchar_30 brand
    varchar_20 source
    varchar_100 gmail_message_id
    varchar_15 parse_method
    numeric_3_2 parse_confidence
    jsonb parse_result
    integer line_count
    varchar_20 status
    _ _and_6_more_cols
  }
  sales_orders ||--o{ order_events : "order_id"
```

### `sales_orders`  

_컬럼 51 · FK 6 · 크기 96 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **order_id** | `varchar(30)` | - | `` | PK 위클리 행 ID | **PK** |
| 2 | brand | `varchar(30)` | - | `` | COACH/MK/KS/DOMESTIC |  |
| 3 | sp_id | `varchar(20)` | - | `` | SP → items.sp_id | FK→`business_partners.bp_id` |
| 4 | item_id | `varchar(20)` | - | `` | 아이템 → items | FK→`items.item_id` |
| 5 | color_id | `varchar(20)` | - | `` | 컬러 → color_variants | FK→`color_variants.color_id` |
| 6 | po_number | `varchar(50)` | - | `` | PO 번호 |  |
| 7 | division | `varchar(30)` | ✅ | `` | OUTLET/MAINLINE/CUTUP/OFF_PRICE |  |
| 8 | order_qty_m | `numeric(10,1)` | - | `` | 오더 수량(m) |  |
| 9 | shipped_qty_m | `numeric(10,1)` | ✅ | `0` | 출하 수량(m) |  |
| 10 | open_qty_m | `numeric(10,1)` | ✅ | `` | 미출 수량(m) |  |
| 11 | unit | `varchar(3)` | ✅ | `'M'` | unit |  |
| 12 | selling_price | `numeric(10,2)` | ✅ | `` | 단가 |  |
| 13 | selling_currency | `varchar(3)` | ✅ | `'USD'` | selling currency |  |
| 14 | buying_price | `numeric(10,2)` | ✅ | `` | 단가 |  |
| 15 | buying_currency | `varchar(3)` | ✅ | `` | buying currency |  |
| 16 | factory_price | `numeric(10,2)` | ✅ | `` | 단가 |  |
| 17 | tooling_cost | `numeric(10,2)` | ✅ | `0` | tooling cost |  |
| 18 | surcharge | `numeric(10,2)` | ✅ | `0` | surcharge |  |
| 19 | order_date | `date` | ✅ | `` | 오더일 |  |
| 20 | sp_request_date | `date` | ✅ | `` | 일자 |  |
| 21 | confirmed_xmill | `date` | ✅ | `` | confirmed xmill |  |
| 22 | actual_ship_date | `date` | ✅ | `` | 일자 |  |
| 23 | lead_time_weeks | `integer` | ✅ | `` | lead time weeks |  |
| 24 | plan_month | `varchar(30)` | ✅ | `` | plan month |  |
| 25 | season | `varchar(20)` | ✅ | `` | season |  |
| 26 | factory_id | `varchar(20)` | ✅ | `` | 공장 → business_partners | FK→`business_partners.bp_id` |
| 27 | ship_to_destination | `varchar(100)` | ✅ | `` | ship to destination |  |
| 28 | ship_to_country | `varchar(5)` | ✅ | `` | ship to country |  |
| 29 | ship_mode | `varchar(10)` | ✅ | `` | ship mode |  |
| 30 | invoice_number | `varchar(30)` | ✅ | `` | invoice number |  |
| 31 | pi_issued | `boolean` | ✅ | `false` | pi issued |  |
| 32 | pi_issued_date | `date` | ✅ | `` | 일자 |  |
| 33 | pi_number | `varchar(30)` | ✅ | `` | pi number |  |
| 34 | stpo_number | `varchar(30)` | ✅ | `` | stpo number |  |
| 35 | ml_flag | `boolean` | ✅ | `false` | ml flag |  |
| 36 | ml_source | `varchar(200)` | ✅ | `` | ml source |  |
| 37 | development_status | `varchar(50)` | ✅ | `` | development status |  |
| 38 | physical_test | `varchar(10)` | ✅ | `` | physical test |  |
| 39 | chemical_test | `varchar(10)` | ✅ | `` | chemical test |  |
| 40 | tc_number | `varchar(30)` | ✅ | `` | tc number |  |
| 41 | order_type | `varchar(30)` | ✅ | `'MTO'` | BLANKET/MTO/PROJECT |  |
| 42 | order_priority | `varchar(20)` | ✅ | `` | order priority |  |
| 43 | intro_blanket | `varchar(50)` | ✅ | `` | intro blanket |  |
| 44 | item_code | `varchar(50)` | ✅ | `` | item code |  |
| 45 | status | `varchar(30)` | ✅ | `'DRAFT'` | 위클리 행 상태 |  |
| 46 | packing_status | `varchar(20)` | ✅ | `` | packing status |  |
| 47 | deleted_at | `timestamptz` | ✅ | `` | Soft Delete 시각 |  |
| 48 | created_at | `timestamptz` | ✅ | `now()` | 생성 시각 |  |
| 49 | updated_at | `timestamptz` | ✅ | `now()` | 수정 시각 (트리거 자동) |  |
| 50 | created_by | `uuid` | ✅ | `` | 생성자 → user_profiles | FK→`user_profiles.id` |
| 51 | updated_by | `uuid` | ✅ | `` | 수정자 → user_profiles | FK→`user_profiles.id` |

**인덱스**:

- `idx_so_brand` (brand) WHERE (deleted_at IS NULL)
- `idx_so_confirmed` (confirmed_xmill) WHERE (deleted_at IS NULL)
- `idx_so_factory` (factory_id)
- `idx_so_invoice` (invoice_number)
- `idx_so_item_color` (item_id, color_id) WHERE (deleted_at IS NULL)
- `idx_so_plan_month` (plan_month) WHERE (deleted_at IS NULL)
- `idx_so_po` (po_number)
- `idx_so_season` (season) WHERE (deleted_at IS NULL)
- `idx_so_sp` (sp_id) WHERE (deleted_at IS NULL)
- `idx_so_status` (status) WHERE (deleted_at IS NULL)
- `sales_orders_pkey` UNIQUE (order_id)

### `order_events`  

_컬럼 9 · FK 2 · 크기 40 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **event_id** | `bigint` | - | `nextval('order_events_event_id_seq'::regclass)` | PK | **PK** |
| 2 | order_id | `varchar(30)` | - | `` | 오더 → sales_orders | FK→`sales_orders.order_id` |
| 3 | from_status | `varchar(30)` | ✅ | `` | from status |  |
| 4 | to_status | `varchar(30)` | ✅ | `` | to status |  |
| 5 | event_type | `varchar(30)` | - | `` | CREATED/UPDATED/STATUS_CHANGED/... |  |
| 6 | delta_detail | `varchar(500)` | ✅ | `` | delta detail |  |
| 7 | notes | `text` | ✅ | `` | 비고 |  |
| 8 | user_id | `uuid` | ✅ | `` | 수행자 | FK→`user_profiles.id` |
| 9 | created_at | `timestamptz` | ✅ | `now()` | 생성 시각 |  |

**인덱스**:

- `idx_oe_created` (created_at)
- `idx_oe_order` (order_id)
- `idx_oe_type` (event_type)
- `order_events_pkey` UNIQUE (event_id)

### `po_files`  

_컬럼 20 · FK 2 · 크기 40 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **po_file_id** | `uuid` | - | `gen_random_uuid()` | po file id | **PK** |
| 2 | original_filename | `varchar(255)` | - | `` | original filename |  |
| 3 | file_format | `varchar(10)` | - | `` | file format |  |
| 4 | storage_path | `text` | - | `` | storage path |  |
| 5 | file_size | `integer` | ✅ | `` | file size |  |
| 6 | sp_id | `varchar(20)` | ✅ | `` | SP | FK→`business_partners.bp_id` |
| 7 | brand | `varchar(30)` | ✅ | `` | brand |  |
| 8 | source | `varchar(20)` | - | `'MANUAL_UPLOAD'` | source |  |
| 9 | gmail_message_id | `varchar(100)` | ✅ | `` | gmail message id |  |
| 10 | parse_method | `varchar(15)` | ✅ | `` | parse method |  |
| 11 | parse_confidence | `numeric(3,2)` | ✅ | `` | parse confidence |  |
| 12 | parse_result | `jsonb` | ✅ | `` | parse result |  |
| 13 | line_count | `integer` | ✅ | `` | line count |  |
| 14 | status | `varchar(20)` | ✅ | `'PENDING'` | 상태 |  |
| 15 | confirmed_by | `uuid` | ✅ | `` | → user_profiles(id) | FK→`user_profiles.id` |
| 16 | confirmed_at | `timestamptz` | ✅ | `` | confirmed at |  |
| 17 | error_message | `text` | ✅ | `` | error message |  |
| 18 | received_at | `timestamptz` | ✅ | `now()` | received at |  |
| 19 | created_at | `timestamptz` | ✅ | `now()` | 생성 시각 |  |
| 20 | updated_at | `timestamptz` | ✅ | `now()` | 수정 시각 (트리거 자동) |  |

**인덱스**:

- `idx_pf_received` (received_at)
- `idx_pf_sp` (sp_id)
- `idx_pf_status` (status)
- `po_files_pkey` UNIQUE (po_file_id)

---

## 5. Production — 생산 (STPO · LOT · ML · Film · Ink)

**한 줄**: STPO 발행, 로트, ML 재고, 필름/잉크.

> **핵심 테이블**: `production_orders`, `production_lots`, `film_orders`...

### ER Diagram

```mermaid
erDiagram
  production_orders {
    varchar_30 po_id PK
    varchar_30 order_id FK
    varchar_20 factory_id FK
    varchar_20 item_id FK
    varchar_20 color_id FK
    numeric_10_1 total_qty_m
    numeric_10_1 stock_qty_m
    text remarks
    varchar_200 approval_chain
    varchar_20 status
    uuid issued_by FK
    date issued_date
    uuid vn_handler FK
    timestamptz deleted_at
    _ _and_2_more_cols
  }
  production_lots {
    bigint lot_id PK
    varchar_30 production_order_id FK
    varchar_20 lot_number
    numeric_10_1 qty_m
    varchar_20 status
    varchar_50 process_status
    date post_processing_date
    date completed_date
    timestamptz created_at
  }
  film_orders {
    bigint film_order_id PK
    varchar_20 item_id FK
    varchar_20 color_id FK
    varchar_10 film_type
    numeric_10_1 qty_m
    varchar_5 destination
    varchar_50 tracking_number
    varchar_50 erica_invoice_ref
    date order_date
    date ship_date
    date received_date
    varchar_20 status
    timestamptz created_at
    timestamptz updated_at
  }
  ink_inventory {
    bigint ink_id PK
    varchar_20 machine_id
    varchar_3 ink_color
    numeric_6_2 quantity_box
    integer week_number
    date snapshot_date
  }
  ml_inventory {
    bigint ml_id PK
    varchar_20 item_id FK
    varchar_20 color_id FK
    varchar_20 factory_id FK
    varchar_20 season
    numeric_10_1 original_po_qty_m
    numeric_10_1 produced_qty_m
    numeric_10_1 used_qty_m
    numeric_10_1 remaining_qty_m
    varchar_20 ml_rule_applied
    varchar_10 recolor_possible
    varchar_20 recolor_target_season
    numeric_10_2 recolor_cost
    varchar_20 status
    _ _and_4_more_cols
  }
  production_orders ||--o{ production_lots : "production_order_id"
```

### `production_orders`  

_컬럼 16 · FK 6 · 크기 40 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **po_id** | `varchar(30)` | - | `` | po id | **PK** |
| 2 | order_id | `varchar(30)` | ✅ | `` | 관련 위클리 → sales_orders | FK→`sales_orders.order_id` |
| 3 | factory_id | `varchar(20)` | - | `` | 공장 → business_partners | FK→`business_partners.bp_id` |
| 4 | item_id | `varchar(20)` | - | `` | 아이템 → items | FK→`items.item_id` |
| 5 | color_id | `varchar(20)` | - | `` | 컬러 → color_variants | FK→`color_variants.color_id` |
| 6 | total_qty_m | `numeric(10,1)` | - | `` | 수량 |  |
| 7 | stock_qty_m | `numeric(10,1)` | ✅ | `0` | 수량 |  |
| 8 | remarks | `text` | ✅ | `` | 비고 |  |
| 9 | approval_chain | `varchar(200)` | ✅ | `` | approval chain |  |
| 10 | status | `varchar(20)` | ✅ | `'DRAFT'` | STPO 상태 |  |
| 11 | issued_by | `uuid` | ✅ | `` | → user_profiles(id) | FK→`user_profiles.id` |
| 12 | issued_date | `date` | ✅ | `` | 발행일 |  |
| 13 | vn_handler | `uuid` | ✅ | `` | vn handler | FK→`user_profiles.id` |
| 14 | deleted_at | `timestamptz` | ✅ | `` | Soft Delete 시각 |  |
| 15 | created_at | `timestamptz` | ✅ | `now()` | 생성 시각 |  |
| 16 | updated_at | `timestamptz` | ✅ | `now()` | 수정 시각 (트리거 자동) |  |

**인덱스**:

- `idx_po_factory` (factory_id) WHERE (deleted_at IS NULL)
- `idx_po_order` (order_id)
- `idx_po_status` (status) WHERE (deleted_at IS NULL)
- `production_orders_pkey` UNIQUE (po_id)

### `production_lots`  

_컬럼 9 · FK 1 · 크기 16 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **lot_id** | `bigint` | - | `nextval('production_lots_lot_id_seq'::regclass)` | PK 로트 ID | **PK** |
| 2 | production_order_id | `varchar(30)` | - | `` | → production_orders(po_id) | FK→`production_orders.po_id` |
| 3 | lot_number | `varchar(20)` | - | `` | lot number |  |
| 4 | qty_m | `numeric(10,1)` | - | `` | qty m |  |
| 5 | status | `varchar(20)` | ✅ | `'PLANNED'` | 상태 |  |
| 6 | process_status | `varchar(50)` | ✅ | `` | process status |  |
| 7 | post_processing_date | `date` | ✅ | `` | 일자 |  |
| 8 | completed_date | `date` | ✅ | `` | 일자 |  |
| 9 | created_at | `timestamptz` | ✅ | `now()` | 생성 시각 |  |

**인덱스**:

- `idx_lot_po` (production_order_id)
- `production_lots_pkey` UNIQUE (lot_id)

### `film_orders`  

_컬럼 14 · FK 2 · 크기 24 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **film_order_id** | `bigint` | - | `nextval('film_orders_film_order_id_seq'::regclass)` | PK | **PK** |
| 2 | item_id | `varchar(20)` | - | `` | 아이템 | FK→`items.item_id` |
| 3 | color_id | `varchar(20)` | ✅ | `` | → color_variants(color_id) | FK→`color_variants.color_id` |
| 4 | film_type | `varchar(10)` | - | `` | film type |  |
| 5 | qty_m | `numeric(10,1)` | - | `` | qty m |  |
| 6 | destination | `varchar(5)` | - | `` | destination |  |
| 7 | tracking_number | `varchar(50)` | ✅ | `` | tracking number |  |
| 8 | erica_invoice_ref | `varchar(50)` | ✅ | `` | erica invoice ref |  |
| 9 | order_date | `date` | ✅ | `` | 일자 |  |
| 10 | ship_date | `date` | ✅ | `` | 일자 |  |
| 11 | received_date | `date` | ✅ | `` | 일자 |  |
| 12 | status | `varchar(20)` | ✅ | `'ORDERED'` | 상태 |  |
| 13 | created_at | `timestamptz` | ✅ | `now()` | 생성 시각 |  |
| 14 | updated_at | `timestamptz` | ✅ | `now()` | 수정 시각 (트리거 자동) |  |

**인덱스**:

- `film_orders_pkey` UNIQUE (film_order_id)
- `idx_film_item` (item_id)
- `idx_film_status` (status)

### `ink_inventory`  

_컬럼 6 · FK 0 · 크기 16 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **ink_id** | `bigint` | - | `nextval('ink_inventory_ink_id_seq'::regclass)` | ink id | **PK** |
| 2 | machine_id | `varchar(20)` | - | `` | 기계 | UK |
| 3 | ink_color | `varchar(3)` | - | `` | 잉크 색상 | UK |
| 4 | quantity_box | `numeric(6,2)` | - | `` | quantity box |  |
| 5 | week_number | `integer` | - | `` | week number |  |
| 6 | snapshot_date | `date` | - | `` | 스냅샷 일자 | UK |

**인덱스**:

- `ink_inventory_machine_id_ink_color_snapshot_date_key` UNIQUE (machine_id, ink_color, snapshot_date)
- `ink_inventory_pkey` UNIQUE (ink_id)

**복합 UNIQUE**:

- `ink_inventory_machine_id_ink_color_snapshot_date_key` = (machine_id, ink_color, snapshot_date)

### `ml_inventory`  

_컬럼 18 · FK 3 · 크기 40 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **ml_id** | `bigint` | - | `nextval('ml_inventory_ml_id_seq'::regclass)` | PK ML 행 | **PK** |
| 2 | item_id | `varchar(20)` | - | `` | 아이템 | FK→`items.item_id` |
| 3 | color_id | `varchar(20)` | - | `` | 컬러 | FK→`color_variants.color_id` |
| 4 | factory_id | `varchar(20)` | - | `` | 공장 | FK→`business_partners.bp_id` |
| 5 | season | `varchar(20)` | - | `` | season |  |
| 6 | original_po_qty_m | `numeric(10,1)` | ✅ | `` | 수량 |  |
| 7 | produced_qty_m | `numeric(10,1)` | ✅ | `` | 수량 |  |
| 8 | used_qty_m | `numeric(10,1)` | ✅ | `0` | 수량 |  |
| 9 | remaining_qty_m | `numeric(10,1)` | - | `` | 수량 |  |
| 10 | ml_rule_applied | `varchar(20)` | ✅ | `` | ml rule applied |  |
| 11 | recolor_possible | `varchar(10)` | ✅ | `` | recolor possible |  |
| 12 | recolor_target_season | `varchar(20)` | ✅ | `` | recolor target season |  |
| 13 | recolor_cost | `numeric(10,2)` | ✅ | `` | recolor cost |  |
| 14 | status | `varchar(20)` | ✅ | `'ACTIVE'` | 상태 |  |
| 15 | confirmed_date | `date` | ✅ | `` | 일자 |  |
| 16 | deleted_at | `timestamptz` | ✅ | `` | Soft Delete 시각 |  |
| 17 | created_at | `timestamptz` | ✅ | `now()` | 생성 시각 |  |
| 18 | updated_at | `timestamptz` | ✅ | `now()` | 수정 시각 (트리거 자동) |  |

**인덱스**:

- `idx_ml_factory` (factory_id) WHERE (deleted_at IS NULL)
- `idx_ml_item_color` (item_id, color_id) WHERE (deleted_at IS NULL)
- `idx_ml_season` (season)
- `idx_ml_status` (status) WHERE (deleted_at IS NULL)
- `ml_inventory_pkey` UNIQUE (ml_id)

---

## 6. Logistics — 출하 · 인보이스 · 문서참조

**한 줄**: Shipments(K/V/G/0 코드)/Invoice/Lines/문서 참조 추적.

> **핵심 테이블**: `shipments`, `shipment_lines`, `invoices`...

### ER Diagram

```mermaid
erDiagram
  shipments {
    varchar_30 shipment_id PK
    varchar_30 shipment_type
    varchar_30 entity_id FK
    varchar_20 sp_id FK
    varchar_20 account_bp_id FK
    varchar_30 brand
    date etd
    date eta
    date actual_ship_date
    varchar_10 ship_mode
    varchar_20 forwarder_id FK
    varchar_15 bl_type
    varchar_50 bl_number
    varchar_200 on_behalf_of
    _ _and_11_more_cols
  }
  shipment_lines {
    bigint line_id PK
    varchar_30 shipment_id FK
    varchar_30 order_id FK
    varchar_20 item_id FK
    varchar_20 color_id FK
    numeric_10_1 qty_m
    integer rolls
    numeric_10_2 unit_price
    numeric_12_2 total_amount
    timestamptz created_at
  }
  invoices {
    varchar_30 invoice_id PK
    varchar_30 invoice_number
    varchar_10 invoice_type
    varchar_30 shipment_id FK
    varchar_30 entity_id FK
    varchar_20 sp_id FK
    date invoice_date
    varchar_3 currency
    numeric_12_2 total_amount
    varchar_200 description_of_goods
    varchar_500 remark
    varchar_30 payment_terms
    date payment_due_date
    varchar_20 status
    _ _and_4_more_cols
  }
  invoice_lines {
    bigint line_id PK
    varchar_30 invoice_id FK
    varchar_20 item_id FK
    varchar_20 color_id FK
    varchar_50 po_number
    numeric_10_1 qty_m
    numeric_10_2 unit_price
    numeric_12_2 total_amount
    timestamptz created_at
  }
  document_references {
    bigint ref_id PK
    varchar_30 source_doc_type
    varchar_30 source_doc_id
    varchar_30 target_doc_type
    varchar_30 target_doc_id
    varchar_30 ref_type
    timestamptz created_at
  }
  invoices ||--o{ invoice_lines : "invoice_id"
  shipments ||--o{ invoices : "shipment_id"
  shipments ||--o{ shipment_lines : "shipment_id"
```

### `shipments`  

_컬럼 25 · FK 5 · 크기 48 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **shipment_id** | `varchar(30)` | - | `` | PK | **PK** |
| 2 | shipment_type | `varchar(30)` | - | `` | KR_EXPORT/VN_EXPORT/... |  |
| 3 | entity_id | `varchar(30)` | - | `` | 솔토 법인 | FK→`solto_entities.entity_id` |
| 4 | sp_id | `varchar(20)` | - | `` | → business_partners(bp_id) | FK→`business_partners.bp_id` |
| 5 | account_bp_id | `varchar(20)` | ✅ | `` | → business_partners(bp_id) | FK→`business_partners.bp_id` |
| 6 | brand | `varchar(30)` | ✅ | `` | brand |  |
| 7 | etd | `date` | ✅ | `` | ETD |  |
| 8 | eta | `date` | ✅ | `` | ETA |  |
| 9 | actual_ship_date | `date` | ✅ | `` | 일자 |  |
| 10 | ship_mode | `varchar(10)` | - | `` | ship mode |  |
| 11 | forwarder_id | `varchar(20)` | ✅ | `` | 포워더 | FK→`business_partners.bp_id` |
| 12 | bl_type | `varchar(15)` | ✅ | `` | bl type |  |
| 13 | bl_number | `varchar(50)` | ✅ | `` | bl number |  |
| 14 | on_behalf_of | `varchar(200)` | ✅ | `` | on behalf of |  |
| 15 | freight_terms | `varchar(10)` | ✅ | `'COLLECT'` | freight terms |  |
| 16 | description_of_goods | `varchar(200)` | ✅ | `'WOVEN FABRIC'` | description of goods |  |
| 17 | total_qty_m | `numeric(10,1)` | ✅ | `` | 총 수량 |  |
| 18 | total_rolls | `integer` | ✅ | `` | total rolls |  |
| 19 | gross_weight_kg | `numeric(10,2)` | ✅ | `` | gross weight kg |  |
| 20 | volume_cbm | `numeric(8,4)` | ✅ | `` | volume cbm |  |
| 21 | status | `varchar(30)` | ✅ | `'BOOKING_REQUESTED'` | PLANNED/BOOKED/SHIPPED/... |  |
| 22 | deleted_at | `timestamptz` | ✅ | `` | Soft Delete 시각 |  |
| 23 | created_at | `timestamptz` | ✅ | `now()` | 생성 시각 |  |
| 24 | updated_at | `timestamptz` | ✅ | `now()` | 수정 시각 (트리거 자동) |  |
| 25 | created_by | `uuid` | ✅ | `` | 생성자 → user_profiles | FK→`user_profiles.id` |

**인덱스**:

- `idx_ship_etd` (etd) WHERE (deleted_at IS NULL)
- `idx_ship_sp` (sp_id) WHERE (deleted_at IS NULL)
- `idx_ship_status` (status) WHERE (deleted_at IS NULL)
- `idx_ship_type` (shipment_type) WHERE (deleted_at IS NULL)
- `shipments_pkey` UNIQUE (shipment_id)

### `shipment_lines`  

_컬럼 10 · FK 4 · 크기 24 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **line_id** | `bigint` | - | `nextval('shipment_lines_line_id_seq'::regclass)` | line id | **PK** |
| 2 | shipment_id | `varchar(30)` | - | `` | 출하 → shipments | FK→`shipments.shipment_id` |
| 3 | order_id | `varchar(30)` | - | `` | 위클리 → sales_orders | FK→`sales_orders.order_id` |
| 4 | item_id | `varchar(20)` | - | `` | 아이템 | FK→`items.item_id` |
| 5 | color_id | `varchar(20)` | - | `` | 컬러 | FK→`color_variants.color_id` |
| 6 | qty_m | `numeric(10,1)` | - | `` | qty m |  |
| 7 | rolls | `integer` | ✅ | `` | rolls |  |
| 8 | unit_price | `numeric(10,2)` | ✅ | `` | 단가 |  |
| 9 | total_amount | `numeric(12,2)` | ✅ | `` | 금액 |  |
| 10 | created_at | `timestamptz` | ✅ | `now()` | 생성 시각 |  |

**인덱스**:

- `idx_sl_order` (order_id)
- `idx_sl_shipment` (shipment_id)
- `shipment_lines_pkey` UNIQUE (line_id)

### `invoices`  

_컬럼 18 · FK 4 · 크기 56 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **invoice_id** | `varchar(30)` | - | `` | PK | **PK** |
| 2 | invoice_number | `varchar(30)` | - | `` | 인보이스 번호 (UNIQUE, K/V/G/0 채번) | UK |
| 3 | invoice_type | `varchar(10)` | - | `` | K/V/G/ZERO |  |
| 4 | shipment_id | `varchar(30)` | ✅ | `` | 출하 → shipments | FK→`shipments.shipment_id` |
| 5 | entity_id | `varchar(30)` | - | `` | 솔토 법인 | FK→`solto_entities.entity_id` |
| 6 | sp_id | `varchar(20)` | - | `` | → business_partners(bp_id) | FK→`business_partners.bp_id` |
| 7 | invoice_date | `date` | - | `` | 일자 |  |
| 8 | currency | `varchar(3)` | - | `'USD'` | 통화 |  |
| 9 | total_amount | `numeric(12,2)` | - | `` | 총액 |  |
| 10 | description_of_goods | `varchar(200)` | ✅ | `` | description of goods |  |
| 11 | remark | `varchar(500)` | ✅ | `` | 비고 |  |
| 12 | payment_terms | `varchar(30)` | ✅ | `` | payment terms |  |
| 13 | payment_due_date | `date` | ✅ | `` | 일자 |  |
| 14 | status | `varchar(20)` | ✅ | `'DRAFT'` | 상태 |  |
| 15 | deleted_at | `timestamptz` | ✅ | `` | Soft Delete 시각 |  |
| 16 | created_at | `timestamptz` | ✅ | `now()` | 생성 시각 |  |
| 17 | updated_at | `timestamptz` | ✅ | `now()` | 수정 시각 (트리거 자동) |  |
| 18 | created_by | `uuid` | ✅ | `` | 생성자 → user_profiles | FK→`user_profiles.id` |

**인덱스**:

- `idx_inv_due` (payment_due_date) WHERE (deleted_at IS NULL)
- `idx_inv_number` (invoice_number)
- `idx_inv_sp` (sp_id) WHERE (deleted_at IS NULL)
- `idx_inv_status` (status) WHERE (deleted_at IS NULL)
- `invoices_invoice_number_key` UNIQUE (invoice_number)
- `invoices_pkey` UNIQUE (invoice_id)

### `invoice_lines`  

_컬럼 9 · FK 3 · 크기 16 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **line_id** | `bigint` | - | `nextval('invoice_lines_line_id_seq'::regclass)` | line id | **PK** |
| 2 | invoice_id | `varchar(30)` | - | `` | 인보이스 → invoices | FK→`invoices.invoice_id` |
| 3 | item_id | `varchar(20)` | - | `` | 아이템 | FK→`items.item_id` |
| 4 | color_id | `varchar(20)` | ✅ | `` | → color_variants(color_id) | FK→`color_variants.color_id` |
| 5 | po_number | `varchar(50)` | ✅ | `` | po number |  |
| 6 | qty_m | `numeric(10,1)` | - | `` | qty m |  |
| 7 | unit_price | `numeric(10,2)` | - | `` | 단가 |  |
| 8 | total_amount | `numeric(12,2)` | - | `` | 금액 |  |
| 9 | created_at | `timestamptz` | ✅ | `now()` | 생성 시각 |  |

**인덱스**:

- `idx_il_invoice` (invoice_id)
- `invoice_lines_pkey` UNIQUE (line_id)

### `document_references`  

_컬럼 7 · FK 0 · 크기 24 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **ref_id** | `bigint` | - | `nextval('document_references_ref_id_seq'::regclass)` | ref id | **PK** |
| 2 | source_doc_type | `varchar(30)` | - | `` | source doc type |  |
| 3 | source_doc_id | `varchar(30)` | - | `` | source doc id |  |
| 4 | target_doc_type | `varchar(30)` | - | `` | target doc type |  |
| 5 | target_doc_id | `varchar(30)` | - | `` | target doc id |  |
| 6 | ref_type | `varchar(30)` | - | `` | ref type |  |
| 7 | created_at | `timestamptz` | ✅ | `now()` | 생성 시각 |  |

**인덱스**:

- `document_references_pkey` UNIQUE (ref_id)
- `idx_dr_source` (source_doc_type, source_doc_id)
- `idx_dr_target` (target_doc_type, target_doc_id)

---

## 7. Finance — 정산 (B&S · 물품대 · 미지급 · Debit Note)

**한 줄**: B&S(CEO 결재) → 미수금/미지급/결제, 사내 정산용 Debit Note.

> **핵심 테이블**: `buying_selling`, `receivables`, `payables`...

### ER Diagram

```mermaid
erDiagram
  buying_selling {
    bigint bs_id PK
    varchar_30 invoice_id FK
    varchar_30 order_id FK
    varchar_5 bs_region
    varchar_30 brand
    varchar_20 factory_id FK
    varchar_20 item_id FK
    varchar_20 color_id FK
    numeric_10_1 qty_m
    numeric_12_2 buying_amount
    varchar_3 buying_currency
    numeric_12_2 selling_amount
    varchar_3 selling_currency
    numeric_10_4 exchange_rate
    _ _and_14_more_cols
  }
  receivables {
    bigint receivable_id PK
    varchar_30 invoice_id FK
    varchar_20 sp_id FK
    varchar_30 entity_id FK
    numeric_12_2 amount
    varchar_3 currency
    date due_date
    numeric_12_2 paid_amount
    varchar_20 status
    timestamptz created_at
    timestamptz updated_at
  }
  payables {
    bigint payable_id PK
    varchar_30 production_order_id FK
    varchar_20 factory_id FK
    varchar_30 entity_id FK
    numeric_12_2 amount
    varchar_3 currency
    date due_date
    numeric_12_2 paid_amount
    varchar_20 status
    timestamptz created_at
    timestamptz updated_at
  }
  payments {
    bigint payment_id PK
    varchar_15 payment_type
    bigint reference_id
    date payment_date
    numeric_12_2 amount
    varchar_3 currency
    numeric_10_4 exchange_rate
    varchar_50 payment_method
    varchar_100 bank_reference
    text notes
    timestamptz created_at
    uuid created_by FK
  }
  debit_notes {
    bigint debit_note_id PK
    varchar_30 note_type
    varchar_30 from_entity_id FK
    varchar_30 to_entity_id FK
    numeric_12_2 amount
    varchar_3 currency
    varchar_7 period
    text description
    varchar_20 status
    timestamptz deleted_at
    timestamptz created_at
    timestamptz updated_at
    uuid created_by FK
  }
```

### `buying_selling`  

_컬럼 28 · FK 6 · 크기 40 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **bs_id** | `bigint` | - | `nextval('buying_selling_bs_id_seq'::regclass)` | PK B&S 행 ID | **PK** |
| 2 | invoice_id | `varchar(30)` | ✅ | `` | 인보이스 → invoices | FK→`invoices.invoice_id` |
| 3 | order_id | `varchar(30)` | ✅ | `` | 위클리 → sales_orders | FK→`sales_orders.order_id` |
| 4 | bs_region | `varchar(5)` | - | `` | bs region |  |
| 5 | brand | `varchar(30)` | - | `` | brand |  |
| 6 | factory_id | `varchar(20)` | ✅ | `` | 공장 | FK→`business_partners.bp_id` |
| 7 | item_id | `varchar(20)` | - | `` | → items(item_id) | FK→`items.item_id` |
| 8 | color_id | `varchar(20)` | ✅ | `` | → color_variants(color_id) | FK→`color_variants.color_id` |
| 9 | qty_m | `numeric(10,1)` | - | `` | qty m |  |
| 10 | buying_amount | `numeric(12,2)` | - | `` | 매입 |  |
| 11 | buying_currency | `varchar(3)` | - | `` | buying currency |  |
| 12 | selling_amount | `numeric(12,2)` | - | `` | 매출 |  |
| 13 | selling_currency | `varchar(3)` | - | `'USD'` | selling currency |  |
| 14 | exchange_rate | `numeric(10,4)` | ✅ | `` | exchange rate |  |
| 15 | margin_amount | `numeric(12,2)` | ✅ | `` | 금액 |  |
| 16 | margin_pct | `numeric(5,2)` | ✅ | `` | margin pct |  |
| 17 | courier_fee | `numeric(10,2)` | ✅ | `0` | courier fee |  |
| 18 | pallet_cost | `numeric(10,2)` | ✅ | `0` | pallet cost |  |
| 19 | vat | `numeric(10,2)` | ✅ | `0` | vat |  |
| 20 | customs_fee | `numeric(10,2)` | ✅ | `0` | customs fee |  |
| 21 | etd | `date` | ✅ | `` | etd |  |
| 22 | plan_month | `varchar(30)` | ✅ | `` | plan month |  |
| 23 | approval_status | `varchar(20)` | ✅ | `'DRAFT'` | 결재 상태(CEO) |  |
| 24 | approved_by | `uuid` | ✅ | `` | 결재자 | FK→`user_profiles.id` |
| 25 | approved_date | `date` | ✅ | `` | 일자 |  |
| 26 | deleted_at | `timestamptz` | ✅ | `` | Soft Delete 시각 |  |
| 27 | created_at | `timestamptz` | ✅ | `now()` | 생성 시각 |  |
| 28 | updated_at | `timestamptz` | ✅ | `now()` | 수정 시각 (트리거 자동) |  |

**인덱스**:

- `buying_selling_pkey` UNIQUE (bs_id)
- `idx_bs_approval` (approval_status) WHERE (deleted_at IS NULL)
- `idx_bs_invoice` (invoice_id)
- `idx_bs_plan` (plan_month) WHERE (deleted_at IS NULL)
- `idx_bs_region_brand` (bs_region, brand) WHERE (deleted_at IS NULL)

### `receivables`  

_컬럼 11 · FK 3 · 크기 32 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **receivable_id** | `bigint` | - | `nextval('receivables_receivable_id_seq'::regclass)` | PK | **PK** |
| 2 | invoice_id | `varchar(30)` | - | `` | 인보이스 | FK→`invoices.invoice_id` |
| 3 | sp_id | `varchar(20)` | - | `` | → business_partners(bp_id) | FK→`business_partners.bp_id` |
| 4 | entity_id | `varchar(30)` | - | `` | → solto_entities(entity_id) | FK→`solto_entities.entity_id` |
| 5 | amount | `numeric(12,2)` | - | `` | 미수 금액 |  |
| 6 | currency | `varchar(3)` | - | `'USD'` | currency |  |
| 7 | due_date | `date` | - | `` | 만기 |  |
| 8 | paid_amount | `numeric(12,2)` | ✅ | `0` | 수금액 |  |
| 9 | status | `varchar(20)` | ✅ | `'OPEN'` | OPEN/PAID/OVERDUE |  |
| 10 | created_at | `timestamptz` | ✅ | `now()` | 생성 시각 |  |
| 11 | updated_at | `timestamptz` | ✅ | `now()` | 수정 시각 (트리거 자동) |  |

**인덱스**:

- `idx_recv_due` (due_date)
- `idx_recv_sp` (sp_id)
- `idx_recv_status` (status)
- `receivables_pkey` UNIQUE (receivable_id)

### `payables`  

_컬럼 11 · FK 3 · 크기 24 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **payable_id** | `bigint` | - | `nextval('payables_payable_id_seq'::regclass)` | PK | **PK** |
| 2 | production_order_id | `varchar(30)` | ✅ | `` | → production_orders(po_id) | FK→`production_orders.po_id` |
| 3 | factory_id | `varchar(20)` | - | `` | → business_partners(bp_id) | FK→`business_partners.bp_id` |
| 4 | entity_id | `varchar(30)` | - | `` | → solto_entities(entity_id) | FK→`solto_entities.entity_id` |
| 5 | amount | `numeric(12,2)` | - | `` | 미지급 금액 |  |
| 6 | currency | `varchar(3)` | - | `` | currency |  |
| 7 | due_date | `date` | ✅ | `` | 만기 |  |
| 8 | paid_amount | `numeric(12,2)` | ✅ | `0` | 금액 |  |
| 9 | status | `varchar(20)` | ✅ | `'OPEN'` | 상태 |  |
| 10 | created_at | `timestamptz` | ✅ | `now()` | 생성 시각 |  |
| 11 | updated_at | `timestamptz` | ✅ | `now()` | 수정 시각 (트리거 자동) |  |

**인덱스**:

- `idx_pay_factory` (factory_id)
- `idx_pay_status` (status)
- `payables_pkey` UNIQUE (payable_id)

### `payments`  

_컬럼 12 · FK 1 · 크기 32 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **payment_id** | `bigint` | - | `nextval('payments_payment_id_seq'::regclass)` | PK | **PK** |
| 2 | payment_type | `varchar(15)` | - | `` | payment type |  |
| 3 | reference_id | `bigint` | - | `` | reference id |  |
| 4 | payment_date | `date` | - | `` | 일자 |  |
| 5 | amount | `numeric(12,2)` | - | `` | 금액 |  |
| 6 | currency | `varchar(3)` | - | `` | 통화 |  |
| 7 | exchange_rate | `numeric(10,4)` | ✅ | `` | exchange rate |  |
| 8 | payment_method | `varchar(50)` | ✅ | `` | payment method |  |
| 9 | bank_reference | `varchar(100)` | ✅ | `` | bank reference |  |
| 10 | notes | `text` | ✅ | `` | 비고 |  |
| 11 | created_at | `timestamptz` | ✅ | `now()` | 생성 시각 |  |
| 12 | created_by | `uuid` | ✅ | `` | 생성자 → user_profiles | FK→`user_profiles.id` |

**인덱스**:

- `idx_pmt_date` (payment_date)
- `idx_pmt_type_ref` (payment_type, reference_id)
- `payments_pkey` UNIQUE (payment_id)

### `debit_notes`  

_컬럼 13 · FK 3 · 크기 32 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **debit_note_id** | `bigint` | - | `nextval('debit_notes_debit_note_id_seq'::regclass)` | debit note id | **PK** |
| 2 | note_type | `varchar(30)` | - | `` | note type |  |
| 3 | from_entity_id | `varchar(30)` | - | `` | 발신 법인 | FK→`solto_entities.entity_id` |
| 4 | to_entity_id | `varchar(30)` | - | `` | 수신 법인 | FK→`solto_entities.entity_id` |
| 5 | amount | `numeric(12,2)` | - | `` | 금액 |  |
| 6 | currency | `varchar(3)` | - | `'USD'` | 통화 |  |
| 7 | period | `varchar(7)` | ✅ | `` | period |  |
| 8 | description | `text` | ✅ | `` | 설명 |  |
| 9 | status | `varchar(20)` | ✅ | `'DRAFT'` | 상태 |  |
| 10 | deleted_at | `timestamptz` | ✅ | `` | Soft Delete 시각 |  |
| 11 | created_at | `timestamptz` | ✅ | `now()` | 생성 시각 |  |
| 12 | updated_at | `timestamptz` | ✅ | `now()` | 수정 시각 (트리거 자동) |  |
| 13 | created_by | `uuid` | ✅ | `` | 생성자 → user_profiles | FK→`user_profiles.id` |

**인덱스**:

- `debit_notes_pkey` UNIQUE (debit_note_id)
- `idx_dn_period` (period)
- `idx_dn_type` (note_type) WHERE (deleted_at IS NULL)

---

## 8. Development & Quality — 개발 · 품질 (Trial · Bulk · FDS · Test · NC · Inspection)

**한 줄**: 컬러 트라이얼/벌크/원단상세표(FDS)/샘플 오더/테스트/NC/검사.

> **핵심 테이블**: `color_trials`, `bulk_submissions`, `fabric_detail_sheets`...

### ER Diagram

```mermaid
erDiagram
  color_trials {
    bigint trial_id PK
    varchar_20 item_id FK
    varchar_20 color_id FK
    varchar_30 brand
    varchar_20 season
    varchar_20 dev_stage
    integer trial_number
    varchar_15 trial_type
    varchar_50 requester
    varchar_50 approver
    varchar_30 status
    varchar_200 comment_base
    varchar_200 comment_tonal
    varchar_200 comment_optic
    _ _and_9_more_cols
  }
  bulk_submissions {
    bigint submission_id PK
    varchar_20 item_id FK
    varchar_20 color_id FK
    varchar_20 season
    varchar_30 purpose
    varchar_500 mk_comment
    varchar_50 tracking_number
    date sent_date
    date eta
    varchar_10 extra_20_pct
    varchar_20 status
    timestamptz created_at
  }
  fabric_detail_sheets {
    bigint fds_id PK
    varchar_20 item_id FK
    varchar_200 article_name
    numeric_10_2 ex_fty_price
    numeric_10_2 fob_price
    integer price_validity_months
    varchar_20 valid_from_season
    uuid created_by FK
    timestamptz created_at
  }
  fds_cnf_prices {
    bigint fds_id PK
    varchar_5 destination_country PK
    varchar_5 transport_mode PK
    numeric_10_2 cnf_price
  }
  sample_orders {
    bigint sample_id PK
    varchar_30 sr_number
    varchar_30 po_code
    varchar_20 item_id FK
    varchar_20 color_id FK
    varchar_20 season
    varchar_20 sp_id FK
    varchar_10 allocation_status
    boolean ecv_updated
    numeric_10_1 sr_stock
    numeric_10_1 actual_stock
    date etd
    timestamptz created_at
  }
  test_results {
    bigint test_id PK
    varchar_20 item_id FK
    varchar_20 color_id FK
    varchar_30 brand
    varchar_30 test_category
    varchar_5 clarification
    integer trial_number
    varchar_30 test_lab
    varchar_50 report_number
    date request_date
    date issue_date
    varchar_5 abrasion_taber
    varchar_5 bally_flex
    varchar_5 tong_tear
    _ _and_8_more_cols
  }
  non_conformances {
    bigint nc_id PK
    varchar_20 nc_stage
    varchar_30 order_id FK
    varchar_30 brand
    varchar_20 sp_id FK
    varchar_20 item_id FK
    varchar_20 color_id FK
    varchar_30 nc_code
    text nc_details
    varchar_50 nc_type
    date called_out_date
    numeric_10_1 order_qty_m
    numeric_10_1 defective_qty_m
    numeric_10_1 grade_a_qty_m
    _ _and_13_more_cols
  }
  inspections {
    bigint inspection_id PK
    varchar_30 shipment_id FK
    varchar_30 order_id FK
    varchar_30 inspector_type
    varchar_50 inspector_name
    date inspection_date
    varchar_15 result
    text remarks
    timestamptz created_at
    uuid created_by FK
  }
  fabric_detail_sheets ||--o{ fds_cnf_prices : "fds_id"
```

### `color_trials`  

_컬럼 23 · FK 3 · 크기 40 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **trial_id** | `bigint` | - | `nextval('color_trials_trial_id_seq'::regclass)` | PK | **PK** |
| 2 | item_id | `varchar(20)` | - | `` | 아이템 | FK→`items.item_id` |
| 3 | color_id | `varchar(20)` | ✅ | `` | 컬러 | FK→`color_variants.color_id` |
| 4 | brand | `varchar(30)` | - | `` | brand |  |
| 5 | season | `varchar(20)` | - | `` | season |  |
| 6 | dev_stage | `varchar(20)` | ✅ | `` | dev stage |  |
| 7 | trial_number | `integer` | - | `` | trial number |  |
| 8 | trial_type | `varchar(15)` | - | `` | trial type |  |
| 9 | requester | `varchar(50)` | ✅ | `` | requester |  |
| 10 | approver | `varchar(50)` | ✅ | `` | approver |  |
| 11 | status | `varchar(30)` | - | `'SUBMITTED'` | 트라이얼 상태(L/DIP, BULK 등) |  |
| 12 | comment_base | `varchar(200)` | ✅ | `` | comment base |  |
| 13 | comment_tonal | `varchar(200)` | ✅ | `` | comment tonal |  |
| 14 | comment_optic | `varchar(200)` | ✅ | `` | comment optic |  |
| 15 | comment_general | `text` | ✅ | `` | comment general |  |
| 16 | ai_summary_kr | `text` | ✅ | `` | ai summary kr |  |
| 17 | sent_date | `date` | ✅ | `` | 일자 |  |
| 18 | eta | `date` | ✅ | `` | eta |  |
| 19 | tracking_number | `varchar(50)` | ✅ | `` | tracking number |  |
| 20 | deleted_at | `timestamptz` | ✅ | `` | Soft Delete 시각 |  |
| 21 | created_at | `timestamptz` | ✅ | `now()` | 생성 시각 |  |
| 22 | updated_at | `timestamptz` | ✅ | `now()` | 수정 시각 (트리거 자동) |  |
| 23 | created_by | `uuid` | ✅ | `` | 생성자 → user_profiles | FK→`user_profiles.id` |

**인덱스**:

- `color_trials_pkey` UNIQUE (trial_id)
- `idx_ct_brand_season` (brand, season)
- `idx_ct_item_color` (item_id, color_id)
- `idx_ct_status` (status) WHERE (deleted_at IS NULL)

### `bulk_submissions`  

_컬럼 12 · FK 2 · 크기 32 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **submission_id** | `bigint` | - | `nextval('bulk_submissions_submission_id_seq'::regclass)` | PK | **PK** |
| 2 | item_id | `varchar(20)` | - | `` | → items(item_id) | FK→`items.item_id` |
| 3 | color_id | `varchar(20)` | - | `` | → color_variants(color_id) | FK→`color_variants.color_id` |
| 4 | season | `varchar(20)` | - | `` | season |  |
| 5 | purpose | `varchar(30)` | - | `` | purpose |  |
| 6 | mk_comment | `varchar(500)` | ✅ | `` | mk comment |  |
| 7 | tracking_number | `varchar(50)` | ✅ | `` | tracking number |  |
| 8 | sent_date | `date` | ✅ | `` | 일자 |  |
| 9 | eta | `date` | ✅ | `` | eta |  |
| 10 | extra_20_pct | `varchar(10)` | ✅ | `` | extra 20 pct |  |
| 11 | status | `varchar(20)` | ✅ | `'SUBMITTED'` | 상태 |  |
| 12 | created_at | `timestamptz` | ✅ | `now()` | 생성 시각 |  |

**인덱스**:

- `bulk_submissions_pkey` UNIQUE (submission_id)
- `idx_bs_item_color` (item_id, color_id)
- `idx_bs_season` (season)

### `fabric_detail_sheets`  

_컬럼 9 · FK 2 · 크기 16 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **fds_id** | `bigint` | - | `nextval('fabric_detail_sheets_fds_id_seq'::regclass)` | PK 원단상세표 ID | **PK** |
| 2 | item_id | `varchar(20)` | - | `` | 아이템 | FK→`items.item_id` |
| 3 | article_name | `varchar(200)` | - | `` | article name |  |
| 4 | ex_fty_price | `numeric(10,2)` | ✅ | `` | 단가 |  |
| 5 | fob_price | `numeric(10,2)` | ✅ | `` | 단가 |  |
| 6 | price_validity_months | `integer` | ✅ | `6` | price validity months |  |
| 7 | valid_from_season | `varchar(20)` | ✅ | `` | valid from season |  |
| 8 | created_by | `uuid` | ✅ | `` | 생성자 → user_profiles | FK→`user_profiles.id` |
| 9 | created_at | `timestamptz` | ✅ | `now()` | 생성 시각 |  |

**인덱스**:

- `fabric_detail_sheets_pkey` UNIQUE (fds_id)
- `idx_fds_item` (item_id)

### `fds_cnf_prices`  

_컬럼 4 · FK 1 · 크기 8 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **fds_id** | `bigint` | - | `` | FDS → fabric_detail_sheets | **PK** · FK→`fabric_detail_sheets.fds_id` |
| 2 | **destination_country** | `varchar(5)` | - | `` | destination country | **PK** |
| 3 | **transport_mode** | `varchar(5)` | - | `` | transport mode | **PK** |
| 4 | cnf_price | `numeric(10,2)` | - | `` | 단가 |  |

**인덱스**:

- `fds_cnf_prices_pkey` UNIQUE (fds_id, destination_country, transport_mode)

### `sample_orders`  

_컬럼 13 · FK 3 · 크기 24 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **sample_id** | `bigint` | - | `nextval('sample_orders_sample_id_seq'::regclass)` | PK | **PK** |
| 2 | sr_number | `varchar(30)` | ✅ | `` | sr number |  |
| 3 | po_code | `varchar(30)` | ✅ | `` | po code |  |
| 4 | item_id | `varchar(20)` | - | `` | 아이템 | FK→`items.item_id` |
| 5 | color_id | `varchar(20)` | - | `` | 컬러 | FK→`color_variants.color_id` |
| 6 | season | `varchar(20)` | ✅ | `` | season |  |
| 7 | sp_id | `varchar(20)` | ✅ | `` | → business_partners(bp_id) | FK→`business_partners.bp_id` |
| 8 | allocation_status | `varchar(10)` | ✅ | `'PENDING'` | allocation status |  |
| 9 | ecv_updated | `boolean` | ✅ | `false` | ecv updated |  |
| 10 | sr_stock | `numeric(10,1)` | ✅ | `` | sr stock |  |
| 11 | actual_stock | `numeric(10,1)` | ✅ | `` | actual stock |  |
| 12 | etd | `date` | ✅ | `` | etd |  |
| 13 | created_at | `timestamptz` | ✅ | `now()` | 생성 시각 |  |

**인덱스**:

- `idx_sample_item_color` (item_id, color_id)
- `idx_sample_sr` (sr_number)
- `sample_orders_pkey` UNIQUE (sample_id)

### `test_results`  

_컬럼 22 · FK 3 · 크기 40 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **test_id** | `bigint` | - | `nextval('test_results_test_id_seq'::regclass)` | PK | **PK** |
| 2 | item_id | `varchar(20)` | - | `` | 아이템 | FK→`items.item_id` |
| 3 | color_id | `varchar(20)` | ✅ | `` | → color_variants(color_id) | FK→`color_variants.color_id` |
| 4 | brand | `varchar(30)` | - | `` | brand |  |
| 5 | test_category | `varchar(30)` | - | `` | 카테고리(PHYSICAL/CHEMICAL/...) |  |
| 6 | clarification | `varchar(5)` | ✅ | `` | clarification |  |
| 7 | trial_number | `integer` | ✅ | `` | trial number |  |
| 8 | test_lab | `varchar(30)` | - | `` | 시험기관 (SGS/FULIN/KR_FACTORY) |  |
| 9 | report_number | `varchar(50)` | ✅ | `` | report number |  |
| 10 | request_date | `date` | ✅ | `` | 일자 |  |
| 11 | issue_date | `date` | ✅ | `` | 일자 |  |
| 12 | abrasion_taber | `varchar(5)` | ✅ | `` | abrasion taber |  |
| 13 | bally_flex | `varchar(5)` | ✅ | `` | bally flex |  |
| 14 | tong_tear | `varchar(5)` | ✅ | `` | tong tear |  |
| 15 | color_fastness_crocking | `varchar(5)` | ✅ | `` | color fastness crocking |  |
| 16 | color_fastness_water | `varchar(5)` | ✅ | `` | color fastness water |  |
| 17 | phenollic_yellowing | `varchar(5)` | ✅ | `` | phenollic yellowing |  |
| 18 | overall_result | `varchar(10)` | - | `'PENDING'` | overall result |  |
| 19 | notes | `text` | ✅ | `` | 비고 |  |
| 20 | deleted_at | `timestamptz` | ✅ | `` | Soft Delete 시각 |  |
| 21 | created_at | `timestamptz` | ✅ | `now()` | 생성 시각 |  |
| 22 | created_by | `uuid` | ✅ | `` | 생성자 → user_profiles | FK→`user_profiles.id` |

**인덱스**:

- `idx_test_item_color` (item_id, color_id)
- `idx_test_lab` (test_lab)
- `idx_test_result` (overall_result)
- `test_results_pkey` UNIQUE (test_id)

### `non_conformances`  

_컬럼 27 · FK 7 · 크기 48 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **nc_id** | `bigint` | - | `nextval('non_conformances_nc_id_seq'::regclass)` | PK NC 번호 | **PK** |
| 2 | nc_stage | `varchar(20)` | - | `` | nc stage |  |
| 3 | order_id | `varchar(30)` | ✅ | `` | 오더 | FK→`sales_orders.order_id` |
| 4 | brand | `varchar(30)` | ✅ | `` | brand |  |
| 5 | sp_id | `varchar(20)` | ✅ | `` | → business_partners(bp_id) | FK→`business_partners.bp_id` |
| 6 | item_id | `varchar(20)` | ✅ | `` | 아이템 | FK→`items.item_id` |
| 7 | color_id | `varchar(20)` | ✅ | `` | 컬러 | FK→`color_variants.color_id` |
| 8 | nc_code | `varchar(30)` | - | `` | NC 코드(ARTICLE/COLOR/DEFECT/OTHER) |  |
| 9 | nc_details | `text` | ✅ | `` | nc details |  |
| 10 | nc_type | `varchar(50)` | ✅ | `` | nc type |  |
| 11 | called_out_date | `date` | ✅ | `` | 일자 |  |
| 12 | order_qty_m | `numeric(10,1)` | ✅ | `` | 수량 |  |
| 13 | defective_qty_m | `numeric(10,1)` | ✅ | `` | 수량 |  |
| 14 | grade_a_qty_m | `numeric(10,1)` | ✅ | `` | 수량 |  |
| 15 | cps_qty_m | `numeric(10,1)` | ✅ | `` | 수량 |  |
| 16 | cps_cutoff_date | `date` | ✅ | `` | 일자 |  |
| 17 | cps_ship_mode | `varchar(10)` | ✅ | `` | cps ship mode |  |
| 18 | cps_invoice_id | `varchar(30)` | ✅ | `` | → invoices(invoice_id) | FK→`invoices.invoice_id` |
| 19 | cps_shipment_id | `varchar(30)` | ✅ | `` | → shipments(shipment_id) | FK→`shipments.shipment_id` |
| 20 | informed_sp_date | `date` | ✅ | `` | 일자 |  |
| 21 | gmail_link | `varchar(500)` | ✅ | `` | gmail link |  |
| 22 | status | `varchar(20)` | ✅ | `'OPEN'` | OPEN/INVESTIGATING/CLOSED |  |
| 23 | result | `varchar(200)` | ✅ | `` | result |  |
| 24 | deleted_at | `timestamptz` | ✅ | `` | Soft Delete 시각 |  |
| 25 | created_at | `timestamptz` | ✅ | `now()` | 생성 시각 |  |
| 26 | updated_at | `timestamptz` | ✅ | `now()` | 수정 시각 (트리거 자동) |  |
| 27 | created_by | `uuid` | ✅ | `` | 생성자 → user_profiles | FK→`user_profiles.id` |

**인덱스**:

- `idx_nc_order` (order_id)
- `idx_nc_sp` (sp_id)
- `idx_nc_stage` (nc_stage) WHERE (deleted_at IS NULL)
- `idx_nc_status` (status) WHERE (deleted_at IS NULL)
- `non_conformances_pkey` UNIQUE (nc_id)

### `inspections`  

_컬럼 10 · FK 3 · 크기 32 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **inspection_id** | `bigint` | - | `nextval('inspections_inspection_id_seq'::regclass)` | PK | **PK** |
| 2 | shipment_id | `varchar(30)` | ✅ | `` | → shipments(shipment_id) | FK→`shipments.shipment_id` |
| 3 | order_id | `varchar(30)` | ✅ | `` | 오더 | FK→`sales_orders.order_id` |
| 4 | inspector_type | `varchar(30)` | - | `` | FULIN_DAILY/FOUR_POINT_KR/SGS_AUDIT |  |
| 5 | inspector_name | `varchar(50)` | ✅ | `` | inspector name |  |
| 6 | inspection_date | `date` | - | `` | 일자 |  |
| 7 | result | `varchar(15)` | - | `` | PASS/FAIL |  |
| 8 | remarks | `text` | ✅ | `` | 비고 |  |
| 9 | created_at | `timestamptz` | ✅ | `now()` | 생성 시각 |  |
| 10 | created_by | `uuid` | ✅ | `` | 생성자 → user_profiles | FK→`user_profiles.id` |

**인덱스**:

- `idx_insp_date` (inspection_date)
- `idx_insp_shipment` (shipment_id)
- `inspections_pkey` UNIQUE (inspection_id)

---

## 9. AI / Engine — 정규화 · PO 파싱 · 이상감지

**한 줄**: 토큰 사전, PO 파싱 템플릿, 이상감지 룰/로그.

> **핵심 테이블**: `token_dictionary`, `po_parse_templates`, `anomaly_rules`...

### ER Diagram

```mermaid
erDiagram
  token_dictionary {
    bigint token_id PK
    varchar_100 token
    varchar_30 category
    varchar_100 canonical_form
    jsonb synonyms
    integer priority
    boolean is_active
  }
  po_parse_templates {
    bigint template_id PK
    varchar_20 bp_id FK
    varchar_10 source_format
    varchar_15 parse_method
    jsonb field_mappings
    integer header_skip
    jsonb special_rules
    numeric_5_2 accuracy_rate
    timestamptz last_used_at
    timestamptz created_at
  }
  anomaly_rules {
    bigint rule_id PK
    varchar_100 rule_name
    varchar_50 target_table
    varchar_50 target_field
    varchar_20 rule_type
    jsonb condition_json
    varchar_10 severity
    boolean is_active
  }
  anomaly_log {
    bigint log_id PK
    bigint rule_id FK
    varchar_50 target_table
    varchar_100 record_id
    varchar_200 detected_value
    varchar_200 expected_range
    varchar_10 severity
    boolean resolved
    uuid resolved_by FK
    timestamptz resolved_at
    timestamptz detected_at
  }
  anomaly_rules ||--o{ anomaly_log : "rule_id"
```

### `token_dictionary`  

_컬럼 7 · FK 0 · 크기 40 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **token_id** | `bigint` | - | `nextval('token_dictionary_token_id_seq'::regclass)` | PK | **PK** |
| 2 | token | `varchar(100)` | - | `` | 토큰 문자열 | UK |
| 3 | category | `varchar(30)` | - | `` | 토큰 카테고리 | UK |
| 4 | canonical_form | `varchar(100)` | ✅ | `` | canonical form |  |
| 5 | synonyms | `jsonb` | ✅ | `` | synonyms |  |
| 6 | priority | `integer` | ✅ | `0` | 우선순위 |  |
| 7 | is_active | `boolean` | ✅ | `true` | 활성 여부 |  |

**인덱스**:

- `idx_td_category` (category)
- `idx_td_token` (token)
- `token_dictionary_pkey` UNIQUE (token_id)
- `token_dictionary_token_category_key` UNIQUE (token, category)

**복합 UNIQUE**:

- `token_dictionary_token_category_key` = (token, category)

### `po_parse_templates`  

_컬럼 10 · FK 1 · 크기 24 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **template_id** | `bigint` | - | `nextval('po_parse_templates_template_id_seq'::regclass)` | PK | **PK** |
| 2 | bp_id | `varchar(20)` | - | `` | → business_partners(bp_id) | FK→`business_partners.bp_id` |
| 3 | source_format | `varchar(10)` | - | `` | source format |  |
| 4 | parse_method | `varchar(15)` | - | `` | parse method |  |
| 5 | field_mappings | `jsonb` | - | `` | field mappings |  |
| 6 | header_skip | `integer` | ✅ | `0` | header skip |  |
| 7 | special_rules | `jsonb` | ✅ | `` | special rules |  |
| 8 | accuracy_rate | `numeric(5,2)` | ✅ | `` | accuracy rate |  |
| 9 | last_used_at | `timestamptz` | ✅ | `` | last used at |  |
| 10 | created_at | `timestamptz` | ✅ | `now()` | 생성 시각 |  |

**인덱스**:

- `idx_ppt_bp` (bp_id)
- `po_parse_templates_pkey` UNIQUE (template_id)

### `anomaly_rules`  

_컬럼 8 · FK 0 · 크기 32 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **rule_id** | `bigint` | - | `nextval('anomaly_rules_rule_id_seq'::regclass)` | PK | **PK** |
| 2 | rule_name | `varchar(100)` | - | `` | rule name |  |
| 3 | target_table | `varchar(50)` | - | `` | target table |  |
| 4 | target_field | `varchar(50)` | - | `` | target field |  |
| 5 | rule_type | `varchar(20)` | - | `` | 룰 종류 |  |
| 6 | condition_json | `jsonb` | - | `` | condition json |  |
| 7 | severity | `varchar(10)` | ✅ | `'WARNING'` | severity |  |
| 8 | is_active | `boolean` | ✅ | `true` | 활성 |  |

**인덱스**:

- `anomaly_rules_pkey` UNIQUE (rule_id)

### `anomaly_log`  

_컬럼 11 · FK 2 · 크기 40 KB_

| # | 컬럼 | 타입 | NULL | 기본값 | 설명 | 키 |
|---|------|------|------|--------|------|----|
| 1 | **log_id** | `bigint` | - | `nextval('anomaly_log_log_id_seq'::regclass)` | PK | **PK** |
| 2 | rule_id | `bigint` | ✅ | `` | 룰 → anomaly_rules | FK→`anomaly_rules.rule_id` |
| 3 | target_table | `varchar(50)` | ✅ | `` | target table |  |
| 4 | record_id | `varchar(100)` | ✅ | `` | record id |  |
| 5 | detected_value | `varchar(200)` | ✅ | `` | detected value |  |
| 6 | expected_range | `varchar(200)` | ✅ | `` | expected range |  |
| 7 | severity | `varchar(10)` | ✅ | `` | 심각도 |  |
| 8 | resolved | `boolean` | ✅ | `false` | resolved |  |
| 9 | resolved_by | `uuid` | ✅ | `` | → user_profiles(id) | FK→`user_profiles.id` |
| 10 | resolved_at | `timestamptz` | ✅ | `` | 해소 시각 |  |
| 11 | detected_at | `timestamptz` | ✅ | `now()` | 감지 시각 |  |

**인덱스**:

- `anomaly_log_pkey` UNIQUE (log_id)
- `idx_al_detected` (detected_at)
- `idx_al_resolved` (resolved) WHERE (resolved = false)
- `idx_al_severity` (severity)

---

## 부록 A — 전체 테이블 한눈 표

| 도메인 | 테이블 | 컬럼 | FK | 한 줄 |
|--------|--------|-----:|---:|-------|
| 1. Code Master | `code_master` | 10 | 0 | 18 카테고리 룩업 (모든 도메인이 참조) |
| 2. User & Org | `user_profiles` | 33 | 2 | auth.users 1:1, 역할/MFA/locale |
| 2. User & Org | `departments` | 10 | 2 | KR/VN 부서 트리 |
| 2. User & Org | `audit_log` | 8 | 0 | 전 테이블 INSERT/UPDATE/DELETE 자동 기록 |
| 2. User & Org | `user_audit_events` | 8 | 2 | 인증 이벤트(REGISTER/APPROVE/LOGIN/MFA) |
| 2. User & Org | `mfa_email_codes` | 9 | 0 | Email OTP 자체 발급 코드 (10분 TTL) |
| 2. User & Org | `password_reset_tokens` | 7 | 1 | 비밀번호 리셋 토큰 (1시간 TTL) |
| 2. User & Org | `notifications` | 11 | 1 | 인앱 알림 |
| 2. User & Org | `announcements` | 10 | 1 | 공지사항 (ALL/DEPT/USER) |
| 2. User & Org | `feature_flags` | 6 | 0 | 기능 토글 |
| 2. User & Org | `exchange_rates` | 5 | 0 | KRW 기준 일별 환율 |
| 2. User & Org | `i18n_terms` | 10 | 0 | 다국어 사전 (ko/en/vi/zh_cn) |
| 2. User & Org | `system_settings` | 5 | 1 | 시스템 설정 K/V (mfa 정책 등) |
| 3. Master Data | `items` | 32 | 2 | 아이템(SP) 마스터 |
| 3. Master Data | `item_aliases` | 9 | 1 | 아이템 별칭 (TPMK/LFAB/PO_DESC...) |
| 3. Master Data | `color_variants` | 15 | 1 | 아이템별 컬러 |
| 3. Master Data | `color_variant_aliases` | 7 | 1 | 고객측 컬러 코드 |
| 3. Master Data | `business_partners` | 25 | 1 | 거래처 (CUSTOMER/SUPPLIER/FACTORY/FORWARDER/INTERNAL) |
| 3. Master Data | `bp_brands` | 2 | 1 | SP-브랜드 다대다 |
| 3. Master Data | `factory_details` | 7 | 1 | 공장 확장 속성 |
| 3. Master Data | `forwarder_details` | 3 | 1 | 포워더 확장 속성 |
| 3. Master Data | `price_lists` | 8 | 1 | 가격표 헤더 |
| 3. Master Data | `price_list_items` | 8 | 3 | 가격표 라인 (item × bp × incoterm) |
| 3. Master Data | `shipping_schedules` | 11 | 2 | SP × 도착지 × ship_mode 물류 룰 |
| 3. Master Data | `vessel_schedules` | 8 | 1 | 월별 선박 스케줄 |
| 3. Master Data | `solto_entities` | 8 | 0 | 솔토 법인(KR/VN…) |
| 4. Sales | `sales_orders` | 51 | 6 | ★ 통합 위클리 (MK 32 + Coach 34 → 38 필드) |
| 4. Sales | `order_events` | 9 | 2 | 위클리 행 이벤트 로그 |
| 4. Sales | `po_files` | 20 | 2 | PO 파일 + AI 파싱 상태 |
| 5. Production | `production_orders` | 16 | 6 | STPO |
| 5. Production | `production_lots` | 9 | 1 | 생산 로트 |
| 5. Production | `film_orders` | 14 | 2 | 필름 발주 |
| 5. Production | `ink_inventory` | 6 | 0 | 잉크 재고 스냅샷 |
| 5. Production | `ml_inventory` | 18 | 3 | ML(중간 재고) 관리 |
| 6. Logistics | `shipments` | 25 | 5 | 출하(K/V/G/0) |
| 6. Logistics | `shipment_lines` | 10 | 4 | 출하 라인 |
| 6. Logistics | `invoices` | 18 | 4 | 인보이스 (UNIQUE invoice_number) |
| 6. Logistics | `invoice_lines` | 9 | 3 | 인보이스 라인 |
| 6. Logistics | `document_references` | 7 | 0 | PO↔STPO↔출하↔인보이스↔B&S 범용 참조 |
| 7. Finance | `buying_selling` | 28 | 6 | B&S (CEO 결재 핵심) |
| 7. Finance | `receivables` | 11 | 3 | 미수금 |
| 7. Finance | `payables` | 11 | 3 | 미지급금 |
| 7. Finance | `payments` | 12 | 1 | 결제(IN/OUT) |
| 7. Finance | `debit_notes` | 13 | 3 | 사내 정산 (VN→KR 등) |
| 8. Development & Quality | `color_trials` | 23 | 3 | 컬러 트라이얼 |
| 8. Development & Quality | `bulk_submissions` | 12 | 2 | 벌크 승인 |
| 8. Development & Quality | `fabric_detail_sheets` | 9 | 2 | 원단상세표(FDS) |
| 8. Development & Quality | `fds_cnf_prices` | 4 | 1 | FDS CNF 단가 |
| 8. Development & Quality | `sample_orders` | 13 | 3 | 샘플 오더 |
| 8. Development & Quality | `test_results` | 22 | 3 | 테스트 결과 (5+1항목) |
| 8. Development & Quality | `non_conformances` | 27 | 7 | NC 관리 |
| 8. Development & Quality | `inspections` | 10 | 3 | 검사 (FULIN/4-POINT/SGS_AUDIT) |
| 9. AI / Engine | `token_dictionary` | 7 | 0 | 정규화 토큰 사전 |
| 9. AI / Engine | `po_parse_templates` | 10 | 1 | PO 파싱 템플릿(고객×SP) |
| 9. AI / Engine | `anomaly_rules` | 8 | 0 | 이상감지 룰 |
| 9. AI / Engine | `anomaly_log` | 11 | 2 | 이상감지 로그 |

## 부록 B — 외래키 그래프

도메인을 색상별 subgraph로 묶고, 외래키를 화살표로 표시 (총 107건).

```mermaid
flowchart LR
  subgraph CM["1. Code Master"]
    code_master
  end
  subgraph US["2. User & Org"]
    user_profiles
    departments
    audit_log
    user_audit_events
    mfa_email_codes
    password_reset_tokens
    notifications
    announcements
    feature_flags
    exchange_rates
    i18n_terms
    system_settings
  end
  subgraph MD["3. Master Data"]
    items
    item_aliases
    color_variants
    color_variant_aliases
    business_partners
    bp_brands
    factory_details
    forwarder_details
    price_lists
    price_list_items
    shipping_schedules
    vessel_schedules
    solto_entities
  end
  subgraph SA["4. Sales"]
    sales_orders
    order_events
    po_files
  end
  subgraph PR["5. Production"]
    production_orders
    production_lots
    film_orders
    ink_inventory
    ml_inventory
  end
  subgraph LO["6. Logistics"]
    shipments
    shipment_lines
    invoices
    invoice_lines
    document_references
  end
  subgraph FI["7. Finance"]
    buying_selling
    receivables
    payables
    payments
    debit_notes
  end
  subgraph DQ["8. Development & Quality"]
    color_trials
    bulk_submissions
    fabric_detail_sheets
    fds_cnf_prices
    sample_orders
    test_results
    non_conformances
    inspections
  end
  subgraph AI["9. AI / Engine"]
    token_dictionary
    po_parse_templates
    anomaly_rules
    anomaly_log
  end
  announcements --> user_profiles
  anomaly_log --> user_profiles
  anomaly_log --> anomaly_rules
  bp_brands --> business_partners
  bulk_submissions --> color_variants
  bulk_submissions --> items
  business_partners --> business_partners
  buying_selling --> user_profiles
  buying_selling --> color_variants
  buying_selling --> business_partners
  buying_selling --> invoices
  buying_selling --> items
  buying_selling --> sales_orders
  color_trials --> color_variants
  color_trials --> user_profiles
  color_trials --> items
  color_variant_aliases --> color_variants
  color_variants --> items
  debit_notes --> user_profiles
  debit_notes --> solto_entities
  debit_notes --> solto_entities
  departments --> user_profiles
  departments --> departments
  fabric_detail_sheets --> user_profiles
  fabric_detail_sheets --> items
  factory_details --> business_partners
  fds_cnf_prices --> fabric_detail_sheets
  film_orders --> color_variants
  film_orders --> items
  forwarder_details --> business_partners
  inspections --> user_profiles
  inspections --> sales_orders
  inspections --> shipments
  invoice_lines --> color_variants
  invoice_lines --> invoices
  invoice_lines --> items
  invoices --> user_profiles
  invoices --> solto_entities
  invoices --> shipments
  invoices --> business_partners
  item_aliases --> items
  items --> user_profiles
  items --> user_profiles
  ml_inventory --> color_variants
  ml_inventory --> business_partners
  ml_inventory --> items
  non_conformances --> color_variants
  non_conformances --> invoices
  non_conformances --> shipments
  non_conformances --> user_profiles
  non_conformances --> items
  non_conformances --> sales_orders
  non_conformances --> business_partners
  notifications --> user_profiles
  order_events --> sales_orders
  order_events --> user_profiles
  password_reset_tokens --> user_profiles
  payables --> solto_entities
  payables --> business_partners
  payables --> production_orders
  payments --> user_profiles
  po_files --> user_profiles
  po_files --> business_partners
  po_parse_templates --> business_partners
  price_list_items --> business_partners
  price_list_items --> items
  price_list_items --> price_lists
  price_lists --> user_profiles
  production_lots --> production_orders
  production_orders --> color_variants
  production_orders --> business_partners
  production_orders --> user_profiles
  production_orders --> items
  production_orders --> sales_orders
  production_orders --> user_profiles
  receivables --> solto_entities
  receivables --> invoices
  receivables --> business_partners
  sales_orders --> color_variants
  sales_orders --> user_profiles
  sales_orders --> business_partners
  sales_orders --> items
  sales_orders --> business_partners
  sales_orders --> user_profiles
  sample_orders --> color_variants
  sample_orders --> items
  sample_orders --> business_partners
  shipment_lines --> color_variants
  shipment_lines --> items
  shipment_lines --> sales_orders
  shipment_lines --> shipments
  shipments --> business_partners
  shipments --> user_profiles
  shipments --> solto_entities
  shipments --> business_partners
  shipments --> business_partners
  shipping_schedules --> business_partners
  shipping_schedules --> business_partners
  system_settings --> user_profiles
  test_results --> color_variants
  test_results --> user_profiles
  test_results --> items
  user_audit_events --> user_profiles
  user_audit_events --> user_profiles
  user_profiles --> user_profiles
  user_profiles --> departments
  vessel_schedules --> business_partners
```

## 부록 C — D04 설계 대비 라이브 차이

D04 논리 스키마는 **45 테이블 + code_master 1**(=46), 마이그레이션 D04b(이전판)는 **50 테이블**, 라이브는 **56 테이블**.

### C.1 라이브에 추가된 테이블 (이전 D04b 50 → 56)

| 테이블 | 추가 시점 | 의미 |
|--------|---------|------|
| `system_settings` | 사용자 시스템 보강 | MFA 정책 등 K/V 설정 |
| `password_reset_tokens` | 사용자 시스템 보강 | 비밀번호 리셋 토큰(1h) |
| `mfa_email_codes` | MFA 듀얼 (TOTP+Email) | Email OTP 자체 발급 코드 (10m) |
| `user_audit_events` | 인증 이벤트 추적 | REGISTER/APPROVE/LOGIN/MFA 이벤트 |
| `i18n_terms` | 다국어 런타임 편집 | DB가 진실 원천 (ko/en/vi/zh_cn) |

> 5개 모두 **사용자/인증/시스템 횡단** 영역의 보강이며, 비즈니스 도메인(오더/생산/출하/정산)에는 변동 없음.

### C.2 D04 설계서에는 없지만 라이브에 분리된 정규화 테이블

- `bp_brands` — SP-브랜드 다대다 정규화

- `factory_details`, `forwarder_details` — `business_partners` 확장

- `color_variant_aliases` — 컬러 별칭 분리

- `fds_cnf_prices` — FDS CNF 단가 분리


위 5개 정규화는 D04 §3.1에서 명시적으로 언급된 베스트프랙티스 분리이며, 이미 D04 본문에서 “45 + 5 = 50” 으로 카운트됨.

### C.3 모순/이슈 (있을 시)

- 라이브 DB에는 `pg_catalog.col_description` / `obj_description` 기준 **테이블/컬럼 COMMENT가 0건**.
  본 문서의 컬럼 설명은 **D04/D04a 본문에서 추론**하여 작성. 실제 의미 검증 필요 시 D04 §대응 섹션을 우선 참조.
- `user_profiles`에만 CHECK 제약 1건(`approval_status`). 그 외 비즈니스 룰은 코드 레이어에서 강제.

---

_생성일: 2026-04-27 · 메타데이터 스냅샷: `/tmp/solto-schema.json`_