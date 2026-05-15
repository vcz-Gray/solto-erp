# D09: 화면별 상세 기능 요구사항 정의서

> **목적**: 각 화면의 레이아웃, 필드, API, UX 상태, 인터랙션을 구현 가능한 수준으로 상세 정의한다.
> **원칙**: 개발자가 이 문서만 보고 화면을 구현할 수 있어야 한다. 모호한 표현 금지.
> **순서**: PO 수신→파싱→정규화→위클리 반영 (가장 복잡한 핵심 플로우부터)

---

## 메뉴 구조 (2026-04-17 재편, 12그룹 → 8그룹)

매뉴얼 8단계 업무 플로우 기반으로 재구성. CEO 원칙 "옵션 최소화" 준수.

### 사이드바 (업무 프로세스 메뉴)

```
📊 대시보드
   └── 대시보드 (/)                         ← CEO/역할별 KPI

📋 오더 관리 (①②③)
   ├── 통합 위클리 (/weekly)                 ← 핵심 화면 (38필드)
   ├── PO 관리 (/po)                ← Gmail 수집 + 수동
   ├── PO 파싱 (/po/parse)                  ← AI 자동 매핑
   ├── PI 관리 (/pi)                         ← SP별 PI 생성·발송
   ├── 정규화 사전 (/product-codes) ← 토큰 매핑 관리
   └── 정규화 큐 (/product-codes/queue)       ← 미매칭 승인

🏭 생산 관리 (④⑤)
   ├── STPO 발주 (/production/stpo)          ← ML 차감 + 공장 발주
   ├── ML 관리 (/inventory/ml)               ← 잔여재고·리컬러
   ├── 전사지 관리 (/production/film)         ← 5종 수량 + KR↔VN 이송
   └── DTP/잉크 (/production/dtp)            ← VN Design 전용

🚢 출하 관리 (⑥⑦)
   ├── 출하 스케줄 (/shipment)               ← 칸반 4단계
   └── 인보이스 (/shipment/invoice)          ← K/V/G/0 자동 채번

💰 정산 (⑧)
   ├── B&S (/finance/bs)                     ← 매입매출 + CEO 결재
   ├── 물품대 (/finance/receivables)         ← 매출채권·미수금
   └── Debit Note (/finance/debit-notes)     ← VN→KR 내부비용

🧪 개발/품질
   ├── 컬러 트라이얼 (/development/trials)    ← MK/Coach 개발
   ├── 테스트 결과 (/quality/tests)           ← SGS/FULIN 5+1항목
   ├── NC 관리 (/quality/nc)                 ← 불량·보상(CPS)
   ├── 라벨 관리 (/labels)                   ← Coach/MK/KS 라벨 생성
   └── Backing 재고 (/inventory/backing)     ← VN PDT 전용

⚙️ 시스템 관리
   ├── 아이템 마스터 (/master/items)
   ├── 거래선(SP) (/master/suppliers)
   ├── 컬러 마스터 (/master/colors)
   ├── 가격 관리 (/master/prices)
   ├── 코드 관리 (/admin/codes)              ← 18카테고리 code_master
   └── 사용자 관리 (/admin/users)

🤖 AI
   └── AI 어시스턴트 (/ai)                   ← Phase 4
```

### 헤더 (개인/유틸리티 메뉴 — 전 직원 공통)

```
[공지]  [조직도]  [🔔 알림 3]  [Admin ▼]
                                ├── 내 프로필
                                ├── 알림 설정
                                ├── 언어 설정
                                └── 로그아웃
```

| 항목 | URL | 설명 |
|------|-----|------|
| 공지 | /announcements | 전사 공지 (시스템 점검, 업무 공지) |
| 조직도 | /org-chart | 전 직원 조회용 (편집은 시스템 관리) |
| 알림 | /notifications | 내 알림 센터 (미수금 경고, PI 미발행 등) |
| 내 프로필 | /profile | 프로필 편집 (사진, 연락처, 직무) |
| 알림 설정 | /profile/notifications | 알림 채널·빈도 설정 |
| 언어 설정 | /profile/language | UI 언어 선택 (ko/en/vi) |

### 재편 사유

| 변경 | 이전 | 이후 | 사유 |
|------|------|------|------|
| 정규화 | 독립 그룹 | 오더 관리 흡수 | PO 파싱의 일부 (매뉴얼 1단계) |
| ML | 개발/품질 | 생산 관리 이동 | STPO 발주 시 ML 차감 (매뉴얼 4단계) |
| 라벨 | 독립 그룹 | 개발/품질 흡수 | 개발팀 업무 (매뉴얼 Part 3.5) |
| 조직도 | 사이드바 | **헤더** 이동 | 전 직원 공통, 업무 메뉴와 성격 다름 |
| 마스터 | 독립 그룹 | 시스템 관리 흡수 | 관리자 기능 |
| i18n/알림규칙/Audit | 사이드바 | **제거** (Phase 2+) | 미구현 기능, 옵션 최소화 |
| 알림/프로필/공지/로그아웃 | 사이드바 하단 | **헤더** 이동 | 개인 메뉴는 헤더가 표준 UX |

---

## Screen 01: PO 관리

### 1.1 화면 목적
SP로부터 이메일/수동으로 수신된 PO 파일을 관리하는 진입점.
Gmail API 자동 수집 + 수동 업로드 두 경로.

### 1.2 URL
`/po`

### 1.3 접근 권한
- R01(MK 오더), R02(Coach 오더): 전체 접근
- R16(CEO): 읽기
- 기타: 접근 불가

### 1.4 화면 레이아웃

```
┌── PO 관리 ──────────────────────────────────────────────────────────┐
│                                                                        │
│  [수동 업로드 ▲]  [Gmail 동기화 🔄]  필터: [상태 ▼] [기간 ▼] [SP ▼]   │
│                                                                        │
│  ┌────────────────────────────────────────────────────────────────┐    │
│  │ 상태    │ 수신일     │ SP          │ 파일명           │형식│건수│  │    │
│  │─────────┼───────────┼────────────┼─────────────────┼────┼────│    │
│  │ 🟡 대기  │ 04/15 09:23│ DLUXE      │ PO_1000095063.pdf│PDF │ 3  │    │
│  │ 🟡 대기  │ 04/15 08:45│ SUPERL     │ EH-2604-00123.xlsx│XLS│ 5  │    │
│  │ 🔵 파싱중│ 04/15 08:30│ POWER LOONG│ MK_ORDER_0415.jpg│IMG │ 2  │    │
│  │ ✅ 완료  │ 04/14 16:20│ JS CORP    │ 1260131-090.xls │XLS │ 4  │    │
│  │ 🔴 실패  │ 04/14 15:50│ KH EXPORTS │ MK77382_new.pdf │PDF │ -  │    │
│  └────────────────────────────────────────────────────────────────┘    │
│                                                                        │
│  클릭 시 → Screen 02 (PO 파싱 상세)로 이동                              │
│                                                                        │
│  하단: 대기 12건 │ 파싱중 2건 │ 완료 45건 │ 실패 3건                     │
└────────────────────────────────────────────────────────────────────────┘
```

### 1.5 필드 정의

| 필드 | DB 매핑 | 타입 | 설명 |
|------|--------|------|------|
| 상태 | po_files.status | ENUM | PENDING / PARSING / PARSED / CONFIRMED / FAILED |
| 수신일 | po_files.received_at | timestamp | Gmail: 이메일 수신 시각 / 수동: 업로드 시각 |
| SP | po_files.sp_id → BP | FK (nullable) | AI가 자동 추정, 확인 전까지 nullable |
| 파일명 | po_files.original_filename | string | 원본 파일명 |
| 형식 | po_files.file_format | ENUM | PDF / XLS / XLSX / IMG / EMAIL |
| 건수 | po_files.line_count | int | 파싱 후 확인된 라인 수 (파싱 전: null) |
| 원본 경로 | po_files.storage_path | string | Supabase Storage 경로 |
| 파싱 방식 | po_files.parse_method | string (lu) | TEMPLATE / LLM / OCR_LLM / MANUAL |
| 파싱 신뢰도 | po_files.parse_confidence | decimal | 0.00~1.00 |
| 수신 경로 | po_files.source | ENUM | GMAIL / MANUAL_UPLOAD |
| Gmail 메시지 ID | po_files.gmail_message_id | string | Gmail 연동 시 |

### 1.6 API 명세

#### `POST /api/po/upload`
수동 PO 파일 업로드.

```typescript
// Request
FormData {
  file: File              // PDF/XLS/XLSX/JPG/PNG
  sp_id?: string          // 사용자가 SP를 미리 선택한 경우
  brand?: string          // 'MK' | 'COACH' | 'KS'
}

// Response 200
{
  po_file_id: string      // 생성된 PO 파일 ID
  status: 'PENDING'
  original_filename: string
  file_format: string
  storage_path: string
}

// Response 400: 지원하지 않는 파일 형식
// Response 413: 파일 크기 초과 (50MB)
```

#### `POST /api/po/gmail-sync`
Gmail에서 새 PO 이메일 동기화.

```typescript
// Request: 없음 (서버가 Gmail API 호출)

// Response 200
{
  synced_count: number     // 새로 가져온 이메일 수
  new_files: Array<{
    po_file_id: string
    filename: string
    sender: string
    received_at: string
  }>
}
```

#### `GET /api/po`
PO 관리 목록 조회.

```typescript
// Query params
{
  status?: string          // 'PENDING' | 'PARSING' | 'PARSED' | 'CONFIRMED' | 'FAILED'
  sp_id?: string
  date_from?: string       // ISO date
  date_to?: string
  page?: number            // default 1
  per_page?: number        // default 50
}

// Response 200
{
  items: Array<POFile>
  total: number
  page: number
  per_page: number
}
```

### 1.7 UX 상태

| 상태 | 화면 | 트리거 |
|------|------|--------|
| **빈 화면** | "수신된 PO가 없습니다. [수동 업로드] 또는 [Gmail 동기화]를 해주세요." | 최초 진입 |
| **업로드 중** | 파일 위에 프로그레스바 + "업로드 중..." | 파일 드래그&드롭 또는 클릭 업로드 |
| **업로드 완료** | Toast: "PO 파일이 업로드되었습니다. AI 파싱을 시작합니다." | 업로드 성공 |
| **Gmail 동기화 중** | 버튼 스피너 + "Gmail에서 새 PO를 확인 중..." | 동기화 버튼 클릭 |
| **동기화 완료** | Toast: "새 PO 3건을 가져왔습니다." / "새 PO가 없습니다." | 동기화 완료 |
| **파싱 진행 중** | 해당 행에 스피너 아이콘 + "AI 분석 중..." 텍스트 | 자동 (업로드 후 즉시) |
| **파싱 실패** | 해당 행 빨간색 + "파싱 실패" 배지. 클릭 시 에러 상세 | AI 파싱 오류 |

### 1.8 인터랙션 상세

#### 파일 업로드 플로우
```
1. 사용자: 파일을 드래그&드롭 또는 [수동 업로드] 클릭
2. 시스템: 파일 형식 검증 (PDF/XLS/XLSX/JPG/PNG만 허용)
   → 미지원 형식: Toast 에러 "지원하지 않는 파일 형식입니다. PDF, Excel, 이미지 파일만 가능합니다."
3. 시스템: 파일 크기 검증 (50MB 이하)
   → 초과: Toast 에러 "파일이 너무 큽니다. 50MB 이하만 가능합니다."
4. 시스템: Supabase Storage에 업로드 → po_files 레코드 생성 (status=PENDING)
5. 시스템: 즉시 파싱 시작 (비동기) → status=PARSING
   → 파일 형식 감지 → po_parse_templates에서 SP별 템플릿 조회
   → 템플릿 있으면: 템플릿 기반 파싱
   → 템플릿 없으면: LLM 기반 동적 파싱
   → 이미지(JPG/PNG): OCR → LLM 파싱
6. 파싱 완료: status=PARSED → Screen 02로 이동 가능
   → Supabase Realtime으로 상태 변경 즉시 반영
```

#### Gmail 동기화 플로우
```
1. 사용자: [Gmail 동기화 🔄] 클릭
2. 시스템: Gmail API 호출 → PO 관련 이메일 필터 (label/subject 기반)
3. 시스템: 첨부파일 추출 → 이미 처리된 message_id 스킵
4. 시스템: 각 첨부파일 → Supabase Storage 업로드 → po_files 생성
5. 시스템: 발신자 이메일 → business_partners.email 매칭 → sp_id 자동 추정
6. 시스템: 각 파일에 대해 파싱 시작 (비동기)
7. UI: 리스트에 새 항목 추가 (Realtime)
```

---

## Screen 02: PO 파싱 상세 (핵심 화면)

### 2.1 화면 목적
AI가 파싱한 PO 결과를 사용자가 확인/수정하고, 아이템 정규화를 검증하는 화면.
**이 화면이 "매일 5~6시간 수작업"을 "1시간 검증"으로 줄이는 핵심.**

### 2.2 URL
`/po/parse/{po_file_id}`

### 2.3 화면 레이아웃

```
┌── PO 파싱 상세 ── DLUXE GROUP ── 1000095063MKTE B ────────────────────┐
│                                                                        │
│  ┌────────── 좌측: 원본 뷰어 (50%) ──────────────────────────────┐    │
│  │                                                                │    │
│  │  [PDF 뷰어]  또는  [Excel 미리보기]  또는  [이미지 뷰어]       │    │
│  │                                                                │    │
│  │  ┌──────────────────────────────────────────────┐              │    │
│  │  │  D'LUXE GROUP LIMITED                        │              │    │
│  │  │  PO: 1000095063MKTE B                        │              │    │
│  │  │                                              │              │    │
│  │  │  Item          Color    Qty   Price           │              │    │
│  │  │  MK SIG COATED  BROWN   500   $10.20          │  ← 원본     │    │
│  │  │  TWILL SM                                    │              │    │
│  │  │  (OUTLET BACKING)                            │              │    │
│  │  │                                              │              │    │
│  │  │  MK SIG MD      BLACK   300   $8.60           │              │    │
│  │  │                                              │              │    │
│  │  └──────────────────────────────────────────────┘              │    │
│  │                                                                │    │
│  │  확대/축소: [+] [-]  페이지: [< 1/2 >]                         │    │
│  └────────────────────────────────────────────────────────────────┘    │
│                                                                        │
│  ┌────────── 우측: 파싱 결과 (50%) ──────────────────────────────┐    │
│  │                                                                │    │
│  │  📋 헤더 정보                                                  │    │
│  │  ┌─────────────────────────────────────────────────────┐      │    │
│  │  │ SP:        [D'LUXE GROUP ▼]  ← 자동매칭 ✅ 신뢰도 98% │      │    │
│  │  │ PO#:       [1000095063MKTE B]  ← 원본 그대로          │      │    │
│  │  │ 브랜드:    [MK ▼]  ← PO prefix "MKTE"에서 추정        │      │    │
│  │  │ 파싱 방식: 템플릿 (D'LUXE XLS 템플릿)                  │      │    │
│  │  │ 신뢰도:    92%                                         │      │    │
│  │  └─────────────────────────────────────────────────────┘      │    │
│  │                                                                │    │
│  │  📋 라인 아이템                                                │    │
│  │  ┌─────────────────────────────────────────────────────┐      │    │
│  │  │ #│원본 Description      │매칭 아이템    │신뢰│컬러  │수량│단가│      │
│  │  │──┼────────────────────┼──────────────┼────┼──────┼────┼────│      │
│  │  │ 1│MK SIG COATED TWILL │✅ MK SIG SM  │0.95│BROWN │500 │10.2│      │
│  │  │  │SM (OUTLET BACKING)  │(SOLTO-001)   │    │      │    │    │      │
│  │  │  │                    │Division:OUTLET│    │      │    │    │      │
│  │  │──┼────────────────────┼──────────────┼────┼──────┼────┼────│      │
│  │  │ 2│MK SIG MD           │✅ MK SIG MD  │0.99│BLACK │300 │8.60│      │
│  │  │  │                    │(SOLTO-003)   │    │      │    │    │      │
│  │  │──┼────────────────────┼──────────────┼────┼──────┼────┼────│      │
│  │  │ 3│棕色 SAFFIANO 0.8mm  │⚠️ MK SAFFIANO│0.72│棕色→? │200 │8.55│      │
│  │  │  │                    │ [추천 3개 ▼]  │    │[선택]│    │    │      │
│  │  └─────────────────────────────────────────────────────┘      │    │
│  │                                                                │    │
│  │  ⚠️ 라인 3: 아이템 매칭 신뢰도 낮음 (72%) — 확인 필요          │    │
│  │  ⚠️ 라인 3: 컬러 "棕色" → 중국어 감지 — 매핑 확인 필요         │    │
│  │                                                                │    │
│  └────────────────────────────────────────────────────────────────┘    │
│                                                                        │
│  [전체 승인 → 위클리 반영]  [수정 후 승인]  [재파싱]  [수동 입력 전환]  │
└────────────────────────────────────────────────────────────────────────┘
```

### 2.4 아이템 정규화 인터랙션 (핵심 UX)

#### 2.4.1 신뢰도 ≥ 0.85: 자동 매칭 (녹색 ✅)

```
원본: "MK SIG COATED TWILL SM (OUTLET BACKING)"
  ↓ item_aliases 조회
매칭: MK SIG SM (SOLTO-001)  신뢰도: 0.95 ✅

[화면 표시]
┌───────────────────────────────────────────────────────────────┐
│ 원본: MK SIG COATED TWILL SM (OUTLET BACKING)                 │
│ 매칭: ✅ MK SIG SM (SOLTO-001)         신뢰도: 95%            │
│ 추출 정보: Division = OUTLET, Backing = 생략(일반)              │
│                                                               │
│ [✓ 확인]  [✏️ 변경]                                            │
└───────────────────────────────────────────────────────────────┘

사용자: [✓ 확인] 클릭 → 이 라인 확정 (수정 없음)
```

#### 2.4.2 신뢰도 0.70~0.84: 추천 매칭 (노란색 ⚠️)

```
원본: "棕色 SAFFIANO 0.8mm"
  ↓ item_aliases 조회 (직접 매칭 실패)
  ↓ 벡터 유사도 검색 (임베딩)
추천 3개:
  1. MK SOLTO SAFFIANO PVC 0.8mm (SOLTO-005)  유사도: 0.82
  2. MK SOLTO SAFFIANO PVC 0.6mm (SOLTO-004)  유사도: 0.78
  3. MK SOLTO METALLIC SAFFIANO PVC 0.8mm (SOLTO-008) 유사도: 0.71

[화면 표시]
┌───────────────────────────────────────────────────────────────┐
│ 원본: 棕色 SAFFIANO 0.8mm                                     │
│ ⚠️ 자동 매칭 실패 — 추천 아이템을 선택해주세요                  │
│                                                               │
│ 추천:                                                         │
│  ○ MK SOLTO SAFFIANO PVC 0.8mm (82%)     [두께: 0.8mm ✅]     │
│  ○ MK SOLTO SAFFIANO PVC 0.6mm (78%)     [두께: 0.6mm ❌]     │
│  ○ MK SOLTO METALLIC SAFFIANO PVC 0.8mm (71%) [METALLIC ❓]   │
│  ○ [직접 검색...]                                              │
│  ○ [신규 아이템 등록]                                           │
│                                                               │
│ 컬러: "棕色" → 중국어 감지                                     │
│  추천: BROWN (棕色 = 갈색)   [✓ 수락]  [직접 입력]              │
│                                                               │
│ [선택 확인]                                                    │
└───────────────────────────────────────────────────────────────┘

사용자: 첫 번째 선택 + 컬러 수락 → 확정
  → 시스템: item_aliases에 새 alias 자동 등록
    (context='SP', context_id='POWER_LOONG', alias_name='棕色 SAFFIANO 0.8mm')
  → 다음번에 같은 Description 오면 자동 매칭됨 (학습 효과)
```

#### 2.4.3 신뢰도 < 0.70: 수동 매칭 필요 (빨간색 🔴)

```
원본: "SHINY VERSION C"
  ↓ item_aliases: 매칭 없음
  ↓ 벡터 유사도: 최고 0.45 (너무 낮음)

[화면 표시]
┌───────────────────────────────────────────────────────────────┐
│ 원본: SHINY VERSION C                                         │
│ 🔴 매칭 불가 — 직접 아이템을 선택해주세요                       │
│                                                               │
│ [🔍 아이템 검색]  ← 클릭 시 아이템 검색 모달                    │
│ [+ 신규 아이템 등록]  ← 정말 새 아이템인 경우                    │
│                                                               │
│ 개발팀 확인 요청: [📧 James에게 문의]                           │
│  → Description 정규화 기준 = 개발팀 (INT-004)                  │
└───────────────────────────────────────────────────────────────┘
```

#### 2.4.4 아이템 검색 모달

```
┌── 아이템 검색 ──────────────────────────────────────────────┐
│                                                              │
│  [🔍 검색어 입력...]                                          │
│                                                              │
│  최근 매칭 아이템:                                            │
│  MK SIG SM (SOLTO-001) │ MK SIG MD (SOLTO-003) │ ...         │
│                                                              │
│  검색 결과:                                                   │
│  ┌────────────────────────────────────────────────────┐      │
│  │ SOLTO-001 │ MK SIG SM        │ PVC 1.15mm │ ACTIVE │      │
│  │ SOLTO-002 │ MK SIG SEMI LUX  │ PVC 1.0mm  │ ACTIVE │      │
│  │ SOLTO-003 │ MK SIG MD        │ PVC 1.6mm  │ ACTIVE │      │
│  │ SOLTO-004 │ MK SAFFIANO 0.6  │ PVC 0.6mm  │ ACTIVE │      │
│  └────────────────────────────────────────────────────┘      │
│                                                              │
│  [선택]  [취소]                                               │
└──────────────────────────────────────────────────────────────┘
```

### 2.5 PO 확정 → 위클리 반영 플로우

```
사용자: 모든 라인 확인 완료 → [전체 승인 → 위클리 반영] 클릭

┌── 확인 다이얼로그 ─────────────────────────────────────────┐
│                                                            │
│  📋 PO 확정 확인                                            │
│                                                            │
│  SP: D'LUXE GROUP LIMITED                                  │
│  PO#: 1000095063MKTE B                                     │
│  라인: 3건                                                  │
│  총 수량: 1,000m                                            │
│  총 금액: $9,420.00                                         │
│                                                            │
│  ⚠️ 이 PO를 확정하면 통합 위클리에 3건의 오더가 생성됩니다.   │
│                                                            │
│  [확정] [취소]                                              │
└────────────────────────────────────────────────────────────┘

사용자: [확정] 클릭

┌── 처리 중 ────────────────────────────────────────────────┐
│                                                            │
│  ⏳ 위클리에 반영 중...                                     │
│                                                            │
│  [1/3] MK SIG SM / BROWN / 500m    ✅ 완료                 │
│  [2/3] MK SIG MD / BLACK / 300m    ✅ 완료                 │
│  [3/3] MK SAFFIANO 0.8 / BROWN / 200m  ⏳ 처리 중...       │
│                                                            │
│  ※ 창을 닫아도 백그라운드에서 계속 진행됩니다.                │
└────────────────────────────────────────────────────────────┘

완료:

┌── 완료 ──────────────────────────────────────────────────┐
│                                                            │
│  ✅ PO가 위클리에 반영되었습니다.                            │
│                                                            │
│  생성된 오더: 3건                                           │
│  - SO-2026-004567: MK SIG SM / BROWN / 500m               │
│  - SO-2026-004568: MK SIG MD / BLACK / 300m               │
│  - SO-2026-004569: MK SAFFIANO 0.8 / BROWN / 200m        │
│                                                            │
│  [위클리에서 보기]  [PO 관리으로]  [다음 PO 파싱]          │
└────────────────────────────────────────────────────────────┘
```

### 2.6 API 명세

#### `POST /api/po/parse`
PO 파싱 시작 (비동기).

```typescript
// Request
{
  po_file_id: string
  force_method?: 'TEMPLATE' | 'LLM' | 'OCR_LLM'  // 강제 파싱 방식 지정
}

// Response 202 (Accepted — 비동기 처리 시작)
{
  parse_job_id: string
  status: 'PARSING'
  estimated_seconds: number   // 예상 소요 시간 (5~30초)
}

// Realtime 이벤트 (Supabase Realtime)
// channel: po_files:{po_file_id}
// event: parse_progress
{
  stage: 'OCR' | 'TEXT_EXTRACT' | 'LLM_PARSE' | 'NORMALIZE' | 'COMPLETE' | 'FAILED'
  progress: number            // 0~100
  message: string             // "텍스트 추출 중..."
}
```

#### `GET /api/po/parse/{po_file_id}/result`
파싱 결과 조회.

```typescript
// Response 200
{
  po_file_id: string
  status: 'PARSED' | 'FAILED'
  parse_method: string
  parse_confidence: number
  
  header: {
    sp_id: string | null       // 자동 매칭된 SP
    sp_name: string | null
    sp_confidence: number
    po_number: string
    brand: string | null       // 추정 브랜드
    detected_language: string  // 'en' | 'zh_cn' | 'zh_tw' | 'ko'
  }
  
  lines: Array<{
    line_number: number
    raw_description: string     // 원본 텍스트
    raw_color: string
    raw_qty: number
    raw_unit_price: number
    raw_currency: string
    
    // 정규화 결과
    matched_item_id: string | null
    matched_item_name: string | null
    match_confidence: number
    match_method: 'EXACT' | 'ALIAS' | 'EMBEDDING' | 'NONE'
    
    matched_color_id: string | null
    matched_color_name: string | null
    color_confidence: number
    
    // 추천 (confidence < 0.85일 때)
    suggestions: Array<{
      item_id: string
      item_name: string
      similarity: number
      match_reason: string     // "두께 일치", "브랜드+타입 일치"
    }>
    
    // 추출된 부가 정보
    extracted_division: string | null    // OUTLET / MAINLINE
    extracted_thickness: string | null   // "0.8mm"
    extracted_backing: string | null     // "OUTLET BACKING"
    
    // 경고
    warnings: Array<{
      type: 'LOW_CONFIDENCE' | 'CHINESE_DETECTED' | 'NEW_VARIANT' | 'PRICE_ANOMALY'
      message: string
    }>
  }>
  
  errors: Array<{
    line_number: number
    error_type: string
    message: string
  }>
}
```

#### `POST /api/po/confirm`
파싱 결과 확정 → 위클리(sales_orders) 반영.

```typescript
// Request
{
  po_file_id: string
  confirmed_lines: Array<{
    line_number: number
    item_id: string            // 사용자가 확정한 아이템
    color_id: string           // 사용자가 확정한 컬러
    qty: number
    unit_price: number
    division?: string
    
    // 새 alias 등록 여부
    register_alias: boolean    // true면 item_aliases에 신규 등록
    alias_context_id?: string  // SP ID (어느 SP의 alias인지)
  }>
  
  // 전체 헤더 정보
  sp_id: string
  brand: string
  po_number: string
}

// Response 200
{
  created_orders: Array<{
    order_id: string           // SO-2026-004567
    item_name: string
    color_name: string
    qty: number
  }>
  registered_aliases: number   // 새로 등록된 alias 수
}

// Response 409: 중복 PO (같은 po_number + sp_id 이미 존재)
// → 경고 다이얼로그: "이 PO는 이미 등록되어 있습니다. 중복 등록하시겠습니까?"
```

### 2.7 에지 케이스

| 케이스 | 처리 |
|--------|------|
| **중복 PO** | po_number + sp_id 조합 검사 → 경고 다이얼로그 → 사용자 선택 (덮어쓰기/병합/취소) |
| **파싱 타임아웃** | 60초 후 → status=FAILED + "파싱 시간 초과. 재시도하거나 수동 입력해주세요." |
| **OCR 품질 저하** | 이미지 PO 해상도 낮음 → 경고 + "이미지 품질이 낮습니다. 더 선명한 파일을 업로드해주세요." |
| **부분 파싱 성공** | 5라인 중 3라인만 파싱 → 성공 라인 표시 + 실패 라인 수동 입력 안내 |
| **신규 SP** | SP 자동 매칭 실패 → SP 검색 모달 + "신규 SP 등록" 옵션 |
| **가격 이상** | anomaly_rules 검사 → 단가가 기존 대비 ±30% → 노란색 경고 배지 |
| **중국어 컬러** | "棕色" 감지 → color_variants.color_name_zh_cn 조회 → 추천 |
| **Coach PO (RMPO)** | Coach는 T-코드 기반 → 정규화 불필요. CM# 직접 매칭 → 대부분 신뢰도 99% |

### 2.8 성능 요구사항

| 항목 | 목표 |
|------|------|
| 파일 업로드 | < 3초 (50MB 이하) |
| 템플릿 기반 파싱 | < 5초 |
| LLM 기반 파싱 | < 15초 |
| OCR + LLM 파싱 | < 30초 |
| 아이템 검색 | < 500ms (벡터 유사도 포함) |
| 위클리 반영 | < 2초/라인 |

---

---

## Screen 03: 통합 위클리 (ERP 핵심 화면)

### 3.1 화면 목적
현재 MK 위클리(32컬) + Coach 위클리(34컬)를 **하나의 화면**으로 통합.
D08 통합 위클리 38필드 기반. 솔토 ERP에서 가장 많이 사용되는 화면.
**기존 엑셀 위클리를 그대로 대체** — CEO 원칙 "기존 방식 최대한 유지".

> 📌 **데이터 테이블 표준 기능은 D10 §32 (ERP 데이터 테이블 공통 표준)을 따른다.**
> 정렬·필터빌더·우클릭메뉴·인라인편집·가상스크롤·키보드내비·Realtime·URL상태 등
> 모든 테이블 화면이 공유하는 표준은 D10 §32에 정의되어 있다.

### 3.2 URL
`/weekly`

### 3.3 접근 권한
- R01(MK오더), R02(Coach오더): **전체 CRUD**
- R05(출고), R06(경리): 읽기 + 일부 필드 수정 (인보이스#, B&S여부, 출고수량)
- R07(VN Sales): 읽기 + VN 관련 필드 수정 (패킹상태, 실출하일)
- R16(CEO): 읽기만 (집계 뷰 중심)
- 기타: 읽기만

### 3.4 화면 레이아웃

```
┌── 통합 위클리 ──────────────────────────────────────────────────────────┐
│                                                                          │
│  ┌── 필터 바 ──────────────────────────────────────────────────────┐    │
│  │ 브랜드: [전체▼] 시즌: [T26▼] 공장: [전체▼] 상태: [전체▼]        │    │
│  │ SP: [전체▼]   검색: [PO#/아이템/SP...]   기간: [____]~[____]    │    │
│  └──────────────────────────────────────────────────────────────────┘    │
│                                                                          │
│  ┌── 뷰 탭 ───────────────────────────────────────────────────────┐    │
│  │ [전체] [MK] [Coach] [KS] [국내] [ML건만] [미배정] [출하예정]    │    │
│  └──────────────────────────────────────────────────────────────────┘    │
│                                                                          │
│  ┌── 액션 바 ──────────────────────────────────────────────────────┐   │
│  │ [+ 수동 오더 추가] [PO에서 가져오기] [PI 일괄 생성] [STPO 생성]  │   │
│  │ [Allocation 메일] [Excel 내보내기] [컬럼 설정 ⚙️]                │   │
│  └──────────────────────────────────────────────────────────────────┘   │
│                                                                          │
│  ┌── 데이터 테이블 (TanStack Table + Virtual) ─────────────────────┐   │
│  │                                                                  │   │
│  │ 🔒 고정 컬럼              │  ← 가로 스크롤 영역 →               │   │
│  │ 상태│브랜드│SP     │아이템  │컬러 │수량│출고│잔여│Sell │Buy  │... │   │
│  │ ────┼─────┼───────┼───────┼─────┼────┼────┼────┼─────┼─────┼─── │   │
│  │ 🟢  │ MK  │DLUXE  │SIG SM │BROWN│500 │500 │  0 │10.20│7.25 │... │   │
│  │ 🟡  │ MK  │SUPERL │SAFF08 │NAVY │200 │  0 │200 │ 8.55│6.10 │... │   │
│  │ 🔴  │COACH│SIMONE │T-83809│...  │  5 │  5 │  0 │30.60│25.20│... │   │
│  │ ⚪  │ DOM │시몬느  │SIG SM │BLACK│3000│  0 │3000│₩15.1│₩13.0│... │   │
│  │                                                                  │   │
│  │ [가상 스크롤: 18,000행 중 50행 표시]                              │   │
│  └──────────────────────────────────────────────────────────────────┘   │
│                                                                          │
│  ┌── 하단 요약 ────────────────────────────────────────────────────┐   │
│  │ 필터 결과: 1,284건 │ 선택: 3건 │ 합계 수량: 48,230m             │   │
│  │ 매출 합계: $482,300 │ 매입 합계: $312,400 │ 마진: $169,900(35.2%)│   │
│  └──────────────────────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────────────────────┘
```

### 3.5 상태 아이콘 정의

| 아이콘 | status 값 | 의미 | 색상 |
|--------|---------|------|------|
| ⚪ | DRAFT | 임시저장 (미확정) | gray |
| 🔵 | CONFIRMED | 확정 (생산 전) | blue |
| 🟡 | IN_PRODUCTION | 생산 중 | yellow |
| 🟠 | READY_TO_SHIP | 출하 대기 | orange |
| 🟢 | SHIPPED / CLOSED | 출하 완료 / 마감 | green |
| 🔴 | CANCELLED | 취소 | red |

### 3.6 컬럼 설정 (사용자 커스텀)

```
┌── 컬럼 설정 ⚙️ ─────────────────────────────┐
│                                               │
│  🔒 고정 컬럼 (항상 표시, 드래그로 순서 변경)  │
│  ☑ 상태  ☑ 브랜드  ☑ SP  ☑ 아이템  ☑ 컬러   │
│                                               │
│  📋 표시 컬럼 (체크박스로 토글)                │
│  [A] 식별: ☑ PO# ☑ 구분                      │
│  [B] 수량: ☑ 오더 ☑ 출고 ☑ 잔여 ☑ 단위       │
│  [C] 가격: ☑ Selling ☑ Buying ☐ Factory       │
│            ☐ Tooling ☐ Surcharge              │
│  [D] 일정: ☑ 공장납기 ☑ SP납기 ☐ PO접수       │
│            ☐ 실출하 ☐ 리드타임 ☐ 계획월       │
│  [E] 문서: ☑ 공장 ☑ 목적지 ☑ 운송 ☐ INV#     │
│            ☐ PI ☐ STPO ☐ B&S ☐ ML             │
│  [F] 품질: ☐ 개발상태 ☐ 물리TEST ☐ 화학TEST   │
│            ☐ TC# ☐ 오더타입 ☐ 이력             │
│                                               │
│  [프리셋: MK 기본] [프리셋: Coach 기본]        │
│  [프리셋: 출고팀] [프리셋: 경리팀]             │
│  [현재 설정 저장] [초기화]                     │
└───────────────────────────────────────────────┘
```

**프리셋**: 역할별 기본 컬럼 구성을 미리 정의. D03 역할별 뷰와 연동.
**저장**: 사용자별 컬럼 설정은 user_profiles.ui_settings JSONB에 저장.

### 3.6a 기본 표시 컬럼 목록 (구현 필수 — 이 목록에 있는 것은 반드시 표시)

**🔒 고정 컬럼 (5개)** — 항상 좌측 고정, 가로 스크롤 시에도 보임:

| # | 컬럼명 | DB 필드 | 표시 형태 |
|---|--------|---------|---------|
| 1 | 상태 | status | 아이콘 (⚪🔵🟡🟠🟢🔴) |
| 2 | 브랜드 | brand | 컬러 뱃지 (MK=파랑/Coach=보라/KS=핑크/국내=회색) |
| 3 | 거래선(SP) | sp_id → kr_display_name | 텍스트, 볼드 |
| 4 | 아이템 | item_id → common_name (MK: MK ARTICLE NAME) | 텍스트 |
| 5 | 컬러 | color_id → color_name_en | 텍스트, 작은 글씨 |

**📋 기본 표시 컬럼 (13개)** — 스크롤 영역, 기본 표시:

| # | 컬럼명 | DB 필드 | 표시 형태 | 출처 |
|---|--------|---------|---------|------|
| 6 | PO# | po_number | 모노스페이스, 길면 말줄임 | MKO-001 col2 |
| 7 | 구분 | division | 텍스트 (OUTLET/MAINLINE) | MKO-001 col23 |
| 8 | 오더 수량 | order_qty_m | 숫자 (천단위 콤마) | MKO-001 col5 |
| 9 | 출고 수량 | shipped_qty_m | 숫자 | MKO-001 col6 |
| 10 | 잔여 수량 | open_qty_m | 숫자, **잔여>0 주황 강조** | MKO-001 col7 |
| 11 | Selling | selling_price | 통화 (USD or KRW) | MKO-001 col16 |
| 12 | Buying | buying_price | 통화 | MKO-001 col18 |
| 13 | 공장 납기 | confirmed_xmill | 날짜 | MKO-001 col11 |
| 14 | SP 납기 | sp_request_date | 날짜 | MKO-001 col10 |
| 15 | 공장 | factory_id → factory_code | 텍스트, **미배정 빨강** | MKO-001 시트명 |
| 16 | 목적지 | ship_to_destination | 텍스트 | MKO-001 col20 |
| 17 | 운송 | ship_mode | 텍스트 (SEA/AIR) | MKO-001 col21 |
| 18 | PI | pi_issued | 체크 (✅/-) | MKO-001 col14 |

**합계: 고정 5 + 기본 13 = 18개 컬럼** (위클리 최초 로드 시 표시되는 컬럼)

→ **구현 시 이 18개가 반드시 테이블에 표시되어야 함.**
→ 나머지 20개 (INV#, STPO, ML, B&S, 테스트 등)는 컬럼 설정에서 사용자가 추가 가능.

### 3.7 인라인 편집

위클리는 **인라인 편집** 지원. 셀을 클릭하면 바로 수정 가능.

| 필드 | 편집 방식 | 편집 가능 역할 |
|------|---------|-------------|
| 오더 수량 | 숫자 입력 (변경 시 order_events에 "100-5" 형태 기록) | R01, R02 |
| Selling/Buying 단가 | 숫자 입력 | R01, R02 (CEO 승인 필요 시 알림) |
| 공장 배정 | 드롭다운 (유성/씨원/CNS/FULIN) | R01, R02 |
| 공장 확정 납기 | 날짜 선택 | R01, R02 |
| 목적지 | 드롭다운 (SP 마스터 기반) | R01, R02 |
| 운송 방식 | 드롭다운 (SEA/AIR/COURIER) | R01, R02 |
| 인보이스# | 텍스트 (자동채번 후 수정 가능) | R05, R07 |
| PI 발행 | 체크박스 | R01, R02 |
| 출고 수량 | 숫자 | R05, R07 |
| 실출하일 | 날짜 | R05, R07 |
| 패킹 상태 | 드롭다운 (PENDING/PACKED/SHIPPED) | R07 |
| B&S 반영 | 체크박스 (자동 생성 시 자동 체크) | R05 (읽기), 시스템 (자동) |
| COMMENTS | 텍스트 (날짜 자동 삽입: "04/15: 납기 조정") | R01, R02 |

**편집 시 동작:**
1. 셀 클릭 → 편집 모드 진입 (셀 배경색 변경)
2. 값 수정 → Enter 또는 셀 밖 클릭 → 저장
3. 저장 시: (a) DB 업데이트 (b) order_events에 변경 기록 (c) Realtime으로 다른 사용자에게 반영
4. 이상 감지: 수량/단가 변경 시 anomaly_rules 체크 → 경고 시 확인 다이얼로그

### 3.8 행 컨텍스트 메뉴 (우클릭)

```
┌───────────────────────────────┐
│ 📋 오더 상세 보기              │
│ ────────────────────────────  │
│ 📝 오더 수정                   │
│ 📄 PI 생성                    │
│ 🏭 STPO 생성                  │
│ 🚢 출하 등록                   │
│ ────────────────────────────  │
│ 📊 이 아이템 이력 보기          │
│ 👥 이 SP 전체 보기             │
│ ────────────────────────────  │
│ 📋 클립보드 복사               │
│ 📥 선택 건 Excel 내보내기      │
│ ────────────────────────────  │
│ ❌ 오더 취소                   │
└───────────────────────────────┘
```

### 3.9 API 명세

#### `GET /api/weekly`
통합 위클리 목록 조회.

```typescript
// Query params
{
  brand?: string           // 'MK' | 'COACH' | 'KS' | 'DOMESTIC'
  season?: string          // 'T26' | 'FA27'
  factory_id?: string
  status?: string          // 'CONFIRMED' | 'IN_PRODUCTION' | ...
  sp_id?: string
  search?: string          // PO#, 아이템명, SP명 통합 검색
  date_from?: string
  date_to?: string
  ml_only?: boolean        // ML건만 필터
  unassigned_only?: boolean // 미배정 건만
  sort_field?: string      // 'order_date' | 'confirmed_xmill' | ...
  sort_dir?: 'asc' | 'desc'
  page?: number
  per_page?: number        // default 50, max 200
}

// Response 200
{
  items: Array<SalesOrderRow>   // 38필드 전부 포함
  total: number
  aggregates: {
    total_qty: number
    total_selling: number
    total_buying: number
    margin_amount: number
    margin_pct: number
  }
}
```

#### `PATCH /api/weekly/{order_id}`
인라인 편집 (단일 필드 업데이트).

```typescript
// Request
{
  field: string              // 'order_qty_m' | 'selling_price' | 'factory_id' | ...
  value: any                 // 새 값
  reason?: string            // 변경 사유 (COMMENTS에 자동 추가)
}

// Response 200
{
  order_id: string
  updated_field: string
  old_value: any
  new_value: any
  event_id: string           // order_events에 기록된 ID
  warnings: Array<{          // 이상 감지 경고
    type: string
    message: string
  }>
}

// Response 409: 동시 수정 충돌 (다른 사용자가 이미 수정)
// → "이 오더가 다른 사용자에 의해 수정되었습니다. 새로고침해주세요."
```

#### `POST /api/weekly/bulk-action`
다건 일괄 처리 (PI 일괄 생성, STPO 일괄 생성, Allocation 메일 등).

```typescript
// Request
{
  action: 'CREATE_PI' | 'CREATE_STPO' | 'SEND_ALLOCATION' | 'EXPORT_EXCEL'
  order_ids: string[]        // 선택된 오더 ID 목록
  params?: {
    pi_sp_filter?: string    // PI: 특정 SP만 (기존 VBA 한계 해소)
    allocation_factory?: string  // Allocation: 특정 공장만
  }
}

// Response 200
{
  action: string
  processed: number
  results: Array<{
    order_id: string
    success: boolean
    result_id?: string       // 생성된 PI/STPO ID
    error?: string
  }>
}
```

### 3.10 Realtime 동기화

```typescript
// Supabase Realtime 구독
supabase
  .channel('weekly-changes')
  .on('postgres_changes', {
    event: '*',
    schema: 'public',
    table: 'sales_orders',
    filter: `brand=eq.${userBrandFilter}`
  }, (payload) => {
    // payload.eventType: 'INSERT' | 'UPDATE' | 'DELETE'
    // → TanStack Query cache invalidation
    // → 테이블에 변경된 행 하이라이트 (2초간 노란색 배경)
  })
  .subscribe()
```

**동시 편집 처리:**
- 다른 사용자가 같은 행 수정 시 → 해당 행 배경 깜빡임 + Toast: "Stanley가 이 오더를 수정했습니다"
- 동일 필드 동시 수정 → 먼저 저장한 쪽 우선 + 나중 쪽에 충돌 알림

### 3.11 에지 케이스

| 케이스 | 처리 |
|--------|------|
| **18,000행 성능** | TanStack Virtual로 가상 스크롤. DOM에는 50행만 렌더. |
| **가로 38컬럼** | 좌측 5컬럼 고정(sticky) + 나머지 가로 스크롤 |
| **모바일** | 카드 뷰 전환 (브랜드/SP/아이템/수량/상태만 표시) |
| **동시 수정** | Optimistic UI + Realtime 충돌 감지 |
| **수량 변경 이력** | "100-5" 형태로 order_events.delta_detail에 자동 기록 |
| **브랜드 필터 해제** | CEO가 전체 브랜드 조회 → 마진 합계는 환율 적용 통합 계산 |
| **국내 거래선** | 통화=KRW 자동 적용, 인보이스=G코드, 법인=개인 자동 |
| **신규 오더 수동 추가** | 팝업 폼 → 아이템 검색(Screen 02의 검색 모달 재사용) |
| **대량 필터** | URL 파라미터로 필터 상태 저장 (nuqs) → 링크 공유 가능 |

### 3.12 역검증: S02 파생문서 매핑

S02 §6의 모든 파생문서가 이 화면에서 시작 가능한지 확인:

| S02 파생문서 | 위클리 화면 액션 | 검증 |
|-----------|-------------|------|
| PI | [PI 일괄 생성] 버튼 → Screen 04 | ✅ |
| 공장별 오더리스트 | [STPO 생성] 버튼 → Screen 05 | ✅ |
| Projection | 별도 화면 (Screen은 리포트 메뉴) | ✅ |
| Commercial Invoice + PL | 출하 확정 시 자동 → Screen 07 | ✅ |
| B&S | 출하→인보이스 후 자동 → Screen 08 | ✅ |
| 라벨 | 행 우클릭 → "라벨 생성" | ✅ |
| 거래명세표 | 국내 출하 시 자동 (G코드) | ✅ |
| CEO 리포트 | 대시보드 자동 (Screen 10) | ✅ |
| Allocation 메일 | [Allocation 메일] 버튼 | ✅ |

**전 파생문서 커버 확인 완료.**

---

### 🆕 3.13 Sub-line 분할 (INT-010 §1.3, §4.4, §7.2-7.3)

같은 PO 라인을 단가/출하/공장/납기/목적지/재고/컬러 사유로 분할.

**모델** (D04 §2.1 sub-line 컬럼):
- 부모: `parent_order_id IS NULL`, `order_qty_m` = PO 원본 수량 (불변)
- 자식: `parent_order_id = 부모.order_id`, `sub_line_no` 1..N, `split_reason`, `source_order_id` (카피 원본)
- depth ≤ 1 강제 (트리거)

**UX**:
- 위클리 데이터 = `orderTree`로 부모/자식 그룹화
- **좌측 거터** (테이블 컬럼 외부 28px sticky 스트립):
  - 부모(자식 있음, 펼침): `[+]/[−]` Notion 스타일 토글 박스
  - 자식: └ 연결선 (수직 + 수평) - 마지막 자식은 중앙에서 끊김
  - 자식 없는 평면 행: 비활성화 `+` 박스 (일관성 유지)
- 수량 셀: 자식 행은 `#1` sub_line_no 칩 + 수량
- 부모 행 할당 칩: 🟢 COMPLETE / 🟡 UNDER (잔여 m) / 🔴 OVER (초과 m) — `sales_order_allocation` 뷰 사용
- 분할 동작: 행 우측 ⤴ 버튼 → confirm() → 부모 첫 분할은 자식 **2개 반반** 생성, 그 외는 1개 복제 추가
- 분할 진행 중 행: 스피너 + `opacity-60 animate-pulse` + 버튼 비활성화 (mutationFn 내부에서 `refetchQueries` await 으로 데이터 반영 후 종료)

**규칙**:
- 자식 status = 부모 status 상속 (PI 발행된 행 분할 시 자식도 CONFIRMED)
- 분할된 부모 라인은 PI 발행/STPO 발주 대상에서 제외 (`is_split=true` 부모 차단) — 자식 sub-line 단위로만 발행
- 부모/자식 모두 인라인 편집 허용 (사용자 합의 — qty 비교는 시스템 경고만)

### 🆕 3.14 단가 master 드롭다운 (INT-010 §4.2~§4.4)

선택 가능한 단가 = `price_list_items` 등록분만 (D06 §3.2a 참조). `PriceMasterSelect` 컴포넌트 — PO 확정 화면 및 sub-line 분할 모달에서 사용.

### 🆕 3.15 Mac Finder 라벨 색상 (개인 행 강조)

7색 라벨 — 본인에게만 행 배경색 적용:

- **데이터**: `user_row_labels(user_id, table_name='sales_orders', record_id, color, note)` — D04 §🆕 C항
- **로딩**: `getWeeklyOrders`가 동일 라운드트립에서 `user_row_label` 임베드 (즉시 렌더)
- **트리거**: 행 우측 🏷 버튼 → 팝오버 → 빨강/주황/노랑/초록/파랑/보라/회색 7색 + 라벨 제거 + 메모 입력
- **시각**: row container CSS 변수 `--row-bg` / `--row-bg-hover` → `.row-label-bg` 클래스가 적용 (sticky 컬럼 포함 — `.erp-sticky-cell` 자동 동기)
- **호버**: 한 단계 진한 톤 (Tailwind 200 → 300)
- **헤더 필터**: 라벨 색상 드롭다운 (전체/라벨 없음/색상 7종) → URL 동기화

### 🆕 3.16 멀티 정렬 + Excel-style 필터 (INT-010 §2)

`ColumnFilterPopover` — 헤더 우측 ⌄ 클릭 시 팝오버:

1. **정렬 영역**: `↑ 오름차순` / `↓ 내림차순` 토글 (멀티 정렬 누적, 같은 방향 재클릭 시 해당 컬럼만 해제)
2. **활성 정렬 우선순위 리스트** (≥1 정렬 시 표시): 드래그 핸들로 우선순위 재배치 + 방향 ↑↓ 토글 + 🗑 제거 + 「모두 해제」 버튼
3. **값 필터**: 검색창 + faceted unique values 체크박스 + 「(전체)」 + 「단독」 hover 버튼 + 「필터 해제」
4. **i18n**: `formatFilterValue?: (v) => string` meta — status 'DRAFT' → 'PO 접수' 등 표시값 변환

**컬럼 헤더**: 텍스트 클릭으로 정렬 동작 제거 (이전엔 click-to-sort). 정렬 적용 컬럼은 헤더에 ↑/↓ 표시기만.

### 🆕 3.17 프리셋 (Combo + Update)

INT-010 §2.1 (팀별/개인별 프리셋):

- **저장 UI**: `<datalist>` combobox — 입력 필드 클릭 시 본인 프리셋 목록 자동완성 (👤 PRIVATE / 👥 GROUP 아이콘 prefix)
- **저장 동작**: 기존 프리셋 이름 입력 시 confirm() 후 UPDATE (덮어쓰기), 새 이름이면 INSERT
- **저장 항목**: 필터/가시성/순서/고정/**정렬**/커스텀 컬럼 모두 함께 (`weekly_view_presets.sorting` JSONB)
- **시스템 기본 프리셋**: MK/Coach/출고/경리 등 SCOPE='SYSTEM' (예정)
- **적용**: 프리셋 선택 → `applyPreset()` → 전체 뷰 상태 일괄 변경 + `weekly_user_view_state` 저장

### 🆕 3.18 sales_orders.status 자동 캐스케이드

D02 §9.5 워크플로 자동 전이 표 참조. 위클리에서 PI 발행/STPO 발주/Booking/Shipment 액션 → status 자동 갱신.

---

## Screen 04: PI 관리

### 4.1 화면 목적
위클리에서 선택한 오더 → PI(Proforma Invoice) 생성, 미리보기, 이메일 발송.
기존 VBA 한계(일괄만 가능, SP 선택 불가) 해소.

### 4.2 URL
`/pi` (목록), `/pi/{pi_id}` (상세), `/pi/create` (생성)

### 4.3 화면 레이아웃 (PI 생성 화면)

```
┌── PI 생성 ──────────────────────────────────────────────────────────────┐
│                                                                          │
│  ┌── Step 1: 대상 선택 ─────────────────────────────────────────────┐   │
│  │ 브랜드: [MK ▼]   SP: [D'LUXE GROUP ▼]   ← SP별로 PI 발행       │   │
│  │                                                                   │   │
│  │ PI 미발행 오더: 7건                                               │   │
│  │ ☑ SO-2026-004567 │ MK SIG SM   │ BROWN │ 500m │ $10.20          │   │
│  │ ☑ SO-2026-004568 │ MK SIG MD   │ BLACK │ 300m │ $8.60           │   │
│  │ ☐ SO-2026-004569 │ MK SAFF 0.8 │ NAVY  │ 200m │ $8.55           │   │
│  │ ← 체크박스로 개별 선택 가능 (VBA 한계 해소!)                      │   │
│  │                                                                   │   │
│  │ ⚠️ PENDING 오더 1건: SO-2026-004569 (개발 미컨펌 — STD 대기)     │   │
│  │   → PENDING/STD 차트 연동 (INT-005 #39)                          │   │
│  │                                                                   │   │
│  │ [선택 건으로 PI 생성 →]                                           │   │
│  └───────────────────────────────────────────────────────────────────┘   │
│                                                                          │
│  ┌── Step 2: PI 미리보기 ───────────────────────────────────────────┐   │
│  │                                                                   │   │
│  │  PROFORMA INVOICE (FIRM)                                          │   │
│  │  ────────────────────────────────────────────────                 │   │
│  │  TO: D'LUXE GROUP LIMITED                                         │   │
│  │  ATTN: Kroin, Peach        ← BP.contact_name 자동               │   │
│  │  YOUR PO NO: 1000095063MKTE B                                     │   │
│  │  DATE: APR. 15th, 2026     ← 오늘 날짜 자동                      │   │
│  │                                                                   │   │
│  │  PVC LEATHER                                                      │   │
│  │  Location│Description│Color │Qty(m)│U/Price│Amount│X-MILL         │   │
│  │  Korea   │MK SIG SM  │BROWN │ 500  │$10.20 │$5,100│2026-05-30    │   │
│  │  Korea   │MK SIG MD  │BLACK │ 300  │$8.60  │$2,580│              │   │
│  │                                                                   │   │
│  │  TOTAL: 800m / USD 7,680.00                                       │   │
│  │  PAYMENT: T/T after shipment within 60 days                       │   │
│  │  ← BP.payment_terms에서 자동                                      │   │
│  │                                                                   │   │
│  │  9개 조건항목 (INT-008):                                          │   │
│  │  ☑ Location ☑ X-MILL Date ☑ Payment Terms ... (자동 채움)        │   │
│  │                                                                   │   │
│  └───────────────────────────────────────────────────────────────────┘   │
│                                                                          │
│  [PDF 다운로드] [Excel 다운로드] [이메일 발송 →] [수정] [취소]          │
└──────────────────────────────────────────────────────────────────────────┘
```

### 4.4 PI 이메일 발송

```
[이메일 발송 →] 클릭 시:

┌── 이메일 발송 확인 ───────────────────────────────────┐
│                                                        │
│  수신: kroin@dluxe.com, peach@dluxe.com                │
│  ← BP.contact_email에서 자동, 수정 가능                │
│                                                        │
│  제목: [SOLTO] Proforma Invoice - 1000095063MKTE B     │
│  ← 자동 생성, 수정 가능                                │
│                                                        │
│  첨부: PI_1000095063_2026-04-15.pdf (자동 생성)         │
│                                                        │
│  본문: (기본 템플릿 + 수정 가능)                        │
│  "Dear Kroin, Please find attached PI for your PO..."  │
│                                                        │
│  [발송] [취소]                                          │
└────────────────────────────────────────────────────────┘

발송 후:
→ sales_orders.pi_issued = true, pi_issued_date = today
→ order_events 기록: "PI 발행 + 이메일 발송"
→ Toast: "PI가 발송되었습니다."
→ 3일 이내 발행 여부 추적 완료
```

### 4.5 API 명세

#### `POST /api/pi/create`

```typescript
// Request
{
  sp_id: string
  brand: string
  order_ids: string[]
  pi_status: 'FIRM' | 'TENTATIVE'
}

// Response 200
{
  pi_id: string
  pi_number: string           // 자동 채번
  line_count: number
  total_qty: number
  total_amount: number
  pdf_url: string             // 생성된 PDF Storage URL
}
```

#### `POST /api/pi/{pi_id}/send-email`

```typescript
// Request
{
  to: string[]                // 수신자 이메일
  cc?: string[]
  subject: string
  body: string
}

// Response 200
{
  sent: boolean
  gmail_message_id: string
}
```

### 4.6 역검증

- INT-005 #38: "VBA 한계 — 일괄만, 특정 업체 선택 불가" → **체크박스로 개별 선택 가능** ✅
- INT-005 #39: "PENDING/STD 차트 연동" → **PENDING 오더 경고 표시** ✅
- INT-003 #20: "PI 발행 3일 이내" → **pi_issued_date - created_at 추적 + 알림** ✅
- INT-008 #66~68: "9개 조건항목, Location, X-MILL Date" → **자동 채움** ✅
- MKO-005: "Korea + Vietnam 라인 혼재 가능" → **Location 컬럼으로 분리 표시** ✅

---

## Screen 05: STPO (공장 발주)

### 5.1 화면 목적
위클리 오더 → 공장 발주서(STPO-YY-NNN) 생성. 결재 워크플로우 포함.

### 5.2 URL
`/production/stpo` (목록), `/production/stpo/{po_id}` (상세)

### 5.3 STPO 생성 플로우

```
위클리에서 오더 선택 → [STPO 생성]
  ↓
┌── STPO 생성 ────────────────────────────────────────────────┐
│                                                              │
│  발주 번호: STPO-26-123 (자동 채번)                          │
│  발주처: [유성 ▼]   ← 위클리의 factory_id 자동 선택          │
│                                                              │
│  ┌── 발주 내역 ─────────────────────────────────────────┐   │
│  │ 아이템     │ 컬러  │ 총수량 │ ML재고 │ 신규발주 │ 단가  │   │
│  │ MK SIG SM  │ BROWN │ 500m  │  50m  │  450m  │ ₩7,250│   │
│  │ MK SIG MD  │ BLACK │ 300m  │   0m  │  300m  │ ₩6,800│   │
│  │                                                       │   │
│  │ ⓘ ML 재고 50m 존재 → 자동으로 STOCK 우선 소진         │   │
│  │   (VNP-004 STOCK+LOT 구조)                             │   │
│  └───────────────────────────────────────────────────────┘   │
│                                                              │
│  REMARKS: 폭 139.5cm, 두께 1.15mm, NON PHTHALATE            │
│  ← Item 스펙에서 자동 채움                                   │
│                                                              │
│  결재: 담당 [Stanley] → 과장 → 이사 → 이사 (MKO-006)        │
│                                                              │
│  [발주서 생성] [미리보기(PDF)] [취소]                         │
└──────────────────────────────────────────────────────────────┘
```

### 5.4 API 명세

#### `POST /api/production/stpo`

```typescript
// Request
{
  factory_id: string
  lines: Array<{
    order_id: string        // 원 수주 오더
    item_id: string
    color_id: string
    total_qty: number
    stock_qty: number       // ML 우선 소진분 (ml_inventory 조회)
  }>
  remarks?: string
}

// Response 200
{
  po_id: string             // STPO-26-123
  factory_name: string
  total_qty: number
  stock_used: number
  new_production: number
  pdf_url: string
  approval_status: 'PENDING_APPROVAL'
}
```

---

## Screen 06: 출하 스케줄

### 6.1 화면 목적
부킹 → 패킹 → 출하 → 인도 파이프라인을 한눈에 관리.
VN Sales팀(Julia)의 핵심 업무 화면.

### 6.2 URL
`/shipment`

### 6.3 화면 레이아웃

```
┌── 출하 스케줄 ─────────────────────────────────────────────────────────┐
│                                                                         │
│  ┌── 파이프라인 뷰 (칸반) ──────────────────────────────────────────┐  │
│  │                                                                   │  │
│  │  부킹 대기(4)  │  패킹 중(8)  │  출하완료(23)  │  인도(156)      │  │
│  │  ┌──────────┐  │  ┌──────────┐│  ┌──────────┐  │                 │  │
│  │  │DLUXE BAT │  │  │SUPERL CAM││  │JS CORP   │  │                 │  │
│  │  │MK SIG SM │  │  │SAFF 0.8  ││  │SIG SM    │  │                 │  │
│  │  │500m SEA  │  │  │200m SEA  ││  │1000m SEA │  │                 │  │
│  │  │Cutoff:   │  │  │Packed ✅ ││  │ETD:04/10 │  │                 │  │
│  │  │04/16 MON │  │  │          ││  │ETA:04/13 │  │                 │  │
│  │  │⚠️ D-1!   │  │  │          ││  │INV:V188  │  │                 │  │
│  │  └──────────┘  │  └──────────┘│  └──────────┘  │                 │  │
│  │                                                                   │  │
│  └───────────────────────────────────────────────────────────────────┘  │
│                                                                         │
│  ┌── 테이블 뷰 (토글 가능) ─────────────────────────────────────────┐  │
│  │ 상태 │ SP │ 아이템 │ 수량 │ 모드 │ 포워더 │ ETD │ ETA │ INV# │ │  │
│  │ ...                                                               │  │
│  └───────────────────────────────────────────────────────────────────┘  │
│                                                                         │
│  [+ 새 출하 등록]  [부킹 자동 생성]                                      │
└─────────────────────────────────────────────────────────────────────────┘
```

### 6.4 부킹 자동 생성

```
[부킹 자동 생성] 클릭 시:

시스템:
1. sales_orders에서 status='READY_TO_SHIP' + factory.location='VN' 인 건 추출
2. shipping_schedules에서 SP별 cutoff/etd/forwarder 조회
3. GW/CBM 자동 계산 (items.m_per_roll, kg_per_roll)
4. Booking request 초안 자동 생성

┌── 부킹 자동 생성 결과 ──────────────────────────────────────┐
│                                                              │
│  자동 생성된 부킹 4건:                                       │
│                                                              │
│  1. DLUXE BATAAN │ SEA │ FV/MP │ Cutoff: 04/16 11AM         │
│     500m │ 17 rolls │ GW: 696kg │ CBM: 1.003                │
│     ETA: 04/19 (ETD 04/16 + T/T 3일)                        │
│                                                              │
│  2. SUPERL CAM │ SEA │ ASI │ Cutoff: 04/17 TUE              │
│     200m │ 8 rolls │ GW: 278kg │ CBM: 0.401                 │
│                                                              │
│  [전체 승인] [개별 수정] [취소]                               │
└──────────────────────────────────────────────────────────────┘
```

### 6.5 API 명세

#### `POST /api/shipment/auto-booking`

```typescript
// Response 200
{
  bookings: Array<{
    shipment_id: string
    sp_name: string
    destination: string
    ship_mode: string
    forwarder_code: string
    cutoff_datetime: string   // "2026-04-16T11:00:00"
    etd: string
    eta: string               // 자동 계산: ETD + T/T
    total_qty: number
    total_rolls: number
    gross_weight: number      // 자동: qty ÷ m_per_roll × kg_per_roll
    volume_cbm: number        // 자동
    orders: string[]          // 포함된 오더 ID
  }>
}
```

#### `POST /api/shipment/{id}/confirm`
출하 확정 → 인보이스 자동 생성 트리거.

```typescript
// Request
{
  actual_ship_date: string
  bl_number?: string
}

// Response 200
{
  shipment_id: string
  status: 'SHIPPED'
  auto_created: {
    invoice_id: string        // 자동 생성된 인보이스
    invoice_number: string    // ST-26-V189
    bs_id: string             // 자동 생성된 B&S
  }
}
// → 출하 확정 시 인보이스 + B&S 자동 생성 (Phase 1 핵심)
```

---

## Screen 07: 인보이스

### 7.1 화면 목적
K/V/G/0 코드 인보이스 관리. 출하 확정 시 자동 생성되며, 미리보기/수정/발송.

### 7.2 URL
`/shipment/invoice` (목록), `/shipment/invoice/{id}` (상세)

### 7.3 핵심 특징

- **자동 채번**: ship_to_country + 출하 유형 → K/V/G/0 자동 결정 (D04 §4.3)
- **법인 자동 결정**: 해외=SOLTO INDUSTRIES(법인), 국내=솔토인더스트리스(개인) (S01 §6)
- **1 INV = 1 partner** (INT-006 #53)
- **Account ≠ Consignee 분리 가능** (VNS-015)

### 7.4 API 명세

#### `GET /api/invoice`

```typescript
// Query params
{
  invoice_type?: 'K' | 'V' | 'G' | 'ZERO'
  status?: string
  sp_id?: string
  date_from?: string
  date_to?: string
  overdue_only?: boolean     // 미수금 연체건만
}
```

---

## Screen 08: B&S (매입매출)

### 8.1 화면 목적
**"돈 남는지"를 보는 핵심 화면.**
출하→인보이스 시 자동 생성. CEO 결재 워크플로우 포함.

### 8.2 URL
`/finance/bs`

### 8.3 화면 레이아웃

```
┌── B&S (매입매출 보고서) ───────────────────────────────────────────────┐
│                                                                         │
│  기간: [2026-04 ▼]  브랜드: [전체▼]  공장: [전체▼]  결재상태: [전체▼]  │
│                                                                         │
│  ┌── 요약 카드 ────────────────────────────────────────────────────┐   │
│  │  총 매출: $482,300  총 매입: $312,400  마진: $169,900 (35.2%)   │   │
│  │  전월 대비: +$12,300 (+2.1%p)                                   │   │
│  │  미결재: 5건  결재완료: 42건                                     │   │
│  └──────────────────────────────────────────────────────────────────┘   │
│                                                                         │
│  ┌── B&S 테이블 ───────────────────────────────────────────────────┐   │
│  │ DATE │ INV NO.│ ETD │ ITEM │THICK│Q'TY│FAC.│매입(₩)│SP │매출($)│   │
│  │ 04/10│K1450   │04/10│SIG SM│1.15 │500 │유성│3,625K │DLX│5,100  │   │
│  │ 04/12│V189    │04/12│SAFF08│0.8  │200 │FL  │$1,220 │SUP│1,710  │   │
│  │                                                                  │   │
│  │ ※ 한국 B&S: FAC.(₩) + BUYER($)                                  │   │
│  │ ※ 베트남 B&S: BUYER($) + FAC.($)  ← 라벨 역전 자동 처리         │   │
│  └──────────────────────────────────────────────────────────────────┘   │
│                                                                         │
│  하단: [CEO 결재 요청] [Excel 내보내기] [PDF 내보내기]                   │
│                                                                         │
│  ┌── 부가 비용 ────────────────────────────────────────────────────┐   │
│  │ 택배비: $120  수출용 파렛: ₩38,000  부가세(SEA): ₩1,554,300     │   │
│  │ COURIER FEE: $45  통관비: ₩120,000                              │   │
│  └──────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────┘
```

### 8.4 B&S 자동 생성 매핑 (SHP-003)

출하 확정(Screen 06) → 자동으로 buying_selling 행 생성:

| B&S 필드 | 매핑 원천 |
|---------|---------|
| DATE | shipments.actual_ship_date |
| INV NO. | invoices.invoice_number |
| ETD | shipments.etd |
| ITEM | items.common_name (Coach: T-코드, MK: MK Article Name) |
| THICK. | items.thickness_mm |
| Q'TY | shipment_lines.qty_m |
| FAC. | factory_details.factory_code → BP.legal_name |
| 매입 U/PRICE | sales_orders.buying_price |
| 매입 AMOUNT | buying_price × qty |
| SP | business_partners.kr_display_name |
| 매출 U/PRICE | sales_orders.selling_price |
| 매출 AMOUNT | selling_price × qty |
| **마진** | selling_amount - buying_amount × exchange_rate | (자동 계산) |

### 8.5 CEO 결재 플로우

```
B&S 자동 생성 → approval_status = 'DRAFT'
  → 출고팀/VN Finance가 검증 → 'SUBMITTED'
    → CEO에게 결재 요청 알림 (인앱 + 카카오톡)
      → CEO 승인 → 'APPROVED' + approved_by + approved_date
      → CEO 반려 → 'REJECTED' + 반려 사유
```

### 8.6 API 명세

#### `POST /api/finance/bs/{id}/submit`
B&S 결재 요청 제출.

#### `POST /api/finance/bs/{id}/approve`
CEO 결재 승인 (R16만).

```typescript
// Request
{
  decision: 'APPROVE' | 'REJECT'
  comment?: string
}
```

---

## Screen 09: 물품대 (매출채권)

### 9.1 화면 목적
SP별 미수금 추적. 현재 256컬럼 엑셀 → 행 기반 DB로 전환.

### 9.2 URL
`/finance/receivables`

### 9.3 화면 레이아웃

```
┌── 물품대 (매출채권) ──────────────────────────────────────────────────┐
│                                                                        │
│  ┌── 요약 ──────────────────────────────────────────────────────┐     │
│  │  총 미수금: $456,789                                         │     │
│  │  정상(30일↓): $234K (51%)  주의(31~60일): $156K (34%)        │     │
│  │  🔴 위험(60일↑): $67K (15%) ← 3건                            │     │
│  │  [평균 회수일: 52일]  [회수율: 96.2%]                         │     │
│  └──────────────────────────────────────────────────────────────┘     │
│                                                                        │
│  SP별 미수금:                                                          │
│  ┌────────────────────────────────────────────────────────────┐       │
│  │ SP        │ 총 미수금 │ 정상  │ 주의  │ 위험  │ 최장 경과일│       │
│  │ JS CORP   │ $89,000  │$45K  │$16K  │$28K 🔴│ 72일       │       │
│  │ DLUXE     │ $67,000  │$45K  │$22K  │  $0   │ 45일       │       │
│  │ SUPERL    │ $52,000  │$30K  │$10K  │$12K 🔴│ 65일       │       │
│  │ ...                                                        │       │
│  └────────────────────────────────────────────────────────────┘       │
│                                                                        │
│  SP 클릭 → 인보이스별 상세:                                            │
│  ┌────────────────────────────────────────────────────────────┐       │
│  │ INV#      │ 발행일  │ 금액    │ 기한    │ 경과일│ 상태    │       │
│  │ ST-26-K108│ 03/15  │ $5,100 │ 05/14  │ 32일 │ 정상    │       │
│  │ ST-26-K095│ 02/01  │ $28,000│ 04/02  │ 14일 │ 🔴 연체 │       │
│  │                                                            │       │
│  │ [입금 등록]  → 결제 금액/날짜 입력 → 자동 상태 갱신          │       │
│  └────────────────────────────────────────────────────────────┘       │
└────────────────────────────────────────────────────────────────────────┘
```

### 9.4 API 명세

#### `POST /api/finance/receivables/{id}/payment`
입금 등록.

```typescript
// Request
{
  payment_date: string
  amount: number
  currency: string
  bank_reference?: string
  notes?: string
}

// Response 200
{
  payment_id: string
  receivable_status: 'PARTIALLY_PAID' | 'PAID'
  remaining: number
}
```

---

## Screen 10: CEO 대시보드

### 10.1 화면 목적
**"돈 남는지"를 실시간으로.**
D05 §8 CEO 대시보드 설계 구현.

### 10.2 URL
`/dashboard/ceo` (R16만 접근)

### 10.3 화면 레이아웃

```
┌── CEO 대시보드 ── 2026년 4월 ──────────────────────────────────────────┐
│                                                                          │
│  ┌── 핵심 지표 (KPI 카드 4개) ─────────────────────────────────────┐   │
│  │  💰 마진율          🚢 납기 준수율     ⚠️ NC 비율    📦 ML 소진율 │   │
│  │  39.9% (+2.1%p)   96.6%            2.3% (-0.5%p)  78%          │   │
│  │  ▲ 전월 대비        ✅ 목표 95%↑     ✅ 목표 3%↓    🟡 목표 80%↑ │   │
│  └──────────────────────────────────────────────────────────────────┘   │
│                                                                          │
│  ┌── 브랜드별 마진 (막대 차트) ─┐  ┌── 월별 추이 (라인 차트) ────┐   │
│  │  Coach  ████████████ 41.0%  │  │  1월──2월──3월──4월          │   │
│  │  MK     ████████░░░ 38.0%  │  │  37%  38%  40%  39.9%       │   │
│  │  KS     █████████████ 42.0%│  │                               │   │
│  │  국내   ██████░░░░░ 27.6%  │  │  ← Recharts 라인 차트        │   │
│  │                             │  │                               │   │
│  │  ← 클릭: SP별 드릴다운     │  │  기간: [3개월▼] [6개월] [1년] │   │
│  └─────────────────────────────┘  └───────────────────────────────┘   │
│                                                                          │
│  ┌── 미수금 현황 ──────────────┐  ┌── 주의 사항 ─────────────────┐   │
│  │  총: $456,789               │  │  🔴 미수금 60일↑: 3건 $67K   │   │
│  │  ┌─────────────┐            │  │  🔴 NC 미해결: 5건            │   │
│  │  │ 정상 51%    │            │  │  🟡 ML 재고: 12,345m         │   │
│  │  │ 주의 34%    │ 도넛차트   │  │  🟡 PI 3일↑ 미발행: 2건     │   │
│  │  │ 위험 15%    │            │  │                               │   │
│  │  └─────────────┘            │  │  결재 대기:                   │   │
│  │                             │  │  B&S 승인 2건 │ STPO 1건     │   │
│  └─────────────────────────────┘  └───────────────────────────────┘   │
│                                                                          │
│  ┌── 최근 활동 (Activity Feed) ────────────────────────────────────┐   │
│  │  10:23 Stanley가 SO-2026-004567 생성 (DLUXE, MK SIG SM 500m)   │   │
│  │  10:15 Julia가 ST-26-V188 출하 완료 (SUPERL)                    │   │
│  │  09:50 AI가 PO 파싱 완료 (POWER LOONG, 2건)                    │   │
│  │  09:30 Selena가 NC-2026-023 등록 (SIMONE, Color 불량)           │   │
│  └──────────────────────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────────────────────┘
```

### 10.4 API 명세

#### `GET /api/dashboard/ceo`

```typescript
// Query params
{
  period: 'MONTH' | 'QUARTER' | 'YEAR'
  year_month?: string        // '2026-04'
}

// Response 200
{
  kpi: {
    margin_pct: number
    margin_change: number     // 전월 대비
    delivery_rate: number
    nc_rate: number
    ml_consumption_rate: number
  }
  by_brand: Array<{
    brand: string
    selling_total: number
    buying_total: number
    margin_amount: number
    margin_pct: number
    trend: 'UP' | 'DOWN' | 'FLAT'
  }>
  monthly_trend: Array<{
    month: string
    margin_pct: number
  }>
  receivables: {
    total: number
    normal: number
    warning: number
    critical: number
    overdue_count: number
  }
  alerts: Array<{
    type: string
    severity: 'CRITICAL' | 'WARNING'
    message: string
    link: string
  }>
  pending_approvals: {
    bs_count: number
    stpo_count: number
  }
  recent_activities: Array<{
    timestamp: string
    user_name: string
    action: string
    detail: string
    link: string
  }>
}
```

### 10.5 드릴다운

```
마진율 39.9% 클릭
  → 브랜드별 (Coach 41%, MK 38%, KS 42%, 국내 27.6%)
    → MK 클릭 → SP별 (DLUXE 43%, SUPERL 37%, JS 35%, ...)
      → DLUXE 클릭 → 건별 (SO-2026-004567: $10.20 - $7.25 = $2.95/m)
```

---

## Screen 11: 컬러 트라이얼

### 11.1 화면 목적
MK/Coach/KS 컬러 개발 → 트라이얼 차수 → 바이어 코멘트 → 승인/리젝 전체 이력 관리.
**MK Comment AI 한국어 요약** (D06 §3.5) 포함.

### 11.2 URL
`/development/trials` (목록), `/development/trials/{trial_id}` (상세)

### 11.3 화면 레이아웃 (목록)

```
┌── 컬러 트라이얼 ───────────────────────────────────────────────────────┐
│                                                                         │
│  필터: [브랜드 ▼] [시즌 ▼] [상태 ▼] [담당자 ▼] [검색...]              │
│  뷰: [전체] [승인대기] [리젝→재제출] [CARRY OVER] [ARCHIVED]           │
│                                                                         │
│  ┌── 테이블 ────────────────────────────────────────────────────────┐  │
│  │ 상태│브랜드│시즌 │단계  │아이템    │컬러  │차수│담당 │승인자│날짜  │  │
│  │ ✅  │ MK  │FA27│     │SIG SM   │BROWN │2nd│James│Tiff│04/10│  │
│  │ ⚠️  │COACH│FA27│LO   │T-79788  │P2588 │1st│Sam  │Jay │04/12│  │
│  │ 🔴  │ MK  │FA27│     │SAFF 0.8 │NAVY  │3rd│James│Aman│04/08│  │
│  │ 🔵  │ MK  │SP28│     │SIG MD   │BLACK │1st│Kelly│    │04/15│  │
│  └──────────────────────────────────────────────────────────────────┘  │
│                                                                         │
│  [+ 새 트라이얼 등록]  [MK Comment 가져오기 (AI)]                       │
└─────────────────────────────────────────────────────────────────────────┘
```

### 11.4 상세 화면 (트라이얼 1건)

```
┌── 컬러 트라이얼 상세 ── MK SIG SM / BROWN / FA27 ─────────────────────┐
│                                                                         │
│  ┌── 기본 정보 ─────────────────────────────────────────────────────┐  │
│  │ 아이템: MK SIG SM (SOLTO-001)    컬러: BROWN (CLR-BROWN)         │  │
│  │ 브랜드: MK    시즌: FA FY27    트라이얼 타입: ETD                 │  │
│  │ 요청자: Christii (MK NY)    담당: James (KR 개발)                │  │
│  └──────────────────────────────────────────────────────────────────┘  │
│                                                                         │
│  ┌── 트라이얼 이력 (타임라인) ───────────────────────────────────────┐ │
│  │                                                                   │ │
│  │  ● 1st ETD — 2026-03-15 발송 → 2026-03-18 도착                  │ │
│  │    └ MK Comment (Tiffany, 2026-03-25):                           │ │
│  │      원문: "Base: OK. Tonal Dots: too dark, adjust lighter.       │ │
│  │             Optic White: Reject — yellowish tone detected."       │ │
│  │      🤖 AI 한국어 요약:                                          │ │
│  │      ┌─────────────────────────────────────────────────────┐     │ │
│  │      │ 베이스: 승인                                        │     │ │
│  │      │ 톤도트: 수정 필요 (너무 어두움 → 밝게 조정)          │     │ │
│  │      │ 옵틱화이트: 리젝 (노란 톤 감지 → 수정 후 재제출)    │     │ │
│  │      └─────────────────────────────────────────────────────┘     │ │
│  │      결과: REJECTED → 2nd 트라이얼 필요                          │ │
│  │                                                                   │ │
│  │  ● 2nd ETD — 2026-04-05 발송 → 2026-04-08 도착                  │ │
│  │    └ MK Comment (Tiffany, 2026-04-10):                           │ │
│  │      원문: "All OK. Approved."                                    │ │
│  │      🤖 AI 요약: "전 항목 승인"                                   │ │
│  │      결과: ✅ APPROVED                                            │ │
│  │      → STD list 등록 완료 (2026-04-10)                           │ │
│  │      → 유효기간: FA27 ~ SP29 (4시즌)                              │ │
│  │                                                                   │ │
│  └───────────────────────────────────────────────────────────────────┘ │
│                                                                         │
│  ┌── 연관 정보 (통합 조회) ──────────────────────────────────────────┐ │
│  │ 📋 관련 오더: 3건 (SO-2026-004567 외)                             │ │
│  │ 🧪 테스트: SGS PASS (2026-04-12) — Screen 12 링크                 │ │
│  │ 📦 벌크 제출: 1st BULK REF OK (2026-04-15)                       │ │
│  │ 📄 FDS: MK SIG SM (SP'26~) FOB $8.55 — 6개월 유효               │ │
│  └───────────────────────────────────────────────────────────────────┘ │
│                                                                         │
│  [코멘트 수동 입력]  [이메일에서 가져오기 (AI)]  [다음 차수 생성]       │
└─────────────────────────────────────────────────────────────────────────┘
```

### 11.5 MK Comment AI 가져오기 플로우

```
[MK Comment 가져오기 (AI)] 클릭

┌── MK Comment AI 분석 ─────────────────────────────────────────────────┐
│                                                                        │
│  이메일 원문 붙여넣기:                                                  │
│  ┌──────────────────────────────────────────────────────────────┐     │
│  │ (텍스트 입력 또는 Gmail에서 자동 가져오기)                    │     │
│  │                                                              │     │
│  │ "Hi James,                                                   │     │
│  │  Please see my comments for MK SIG SM BROWN FA27 2nd trial:  │     │
│  │  Base: OK. Tonal Dots: OK. Optic White: OK.                  │     │
│  │  All approved. Please proceed with bulk."                    │     │
│  └──────────────────────────────────────────────────────────────┘     │
│                                                                        │
│  [AI 분석 시작] ← 클릭                                                 │
│                                                                        │
│  ⏳ AI 분석 중... (3~5초)                                               │
│                                                                        │
│  ┌── AI 분석 결과 ──────────────────────────────────────────────┐     │
│  │  분류: ✅ APPROVED                                           │     │
│  │                                                              │     │
│  │  Base: OK ✅                                                 │     │
│  │  Tonal Dots: OK ✅                                           │     │
│  │  Optic White: OK ✅                                          │     │
│  │                                                              │     │
│  │  🤖 한국어 요약:                                              │     │
│  │  "전 항목(베이스/톤도트/옵틱화이트) 승인. 벌크 진행 가능."    │     │
│  │                                                              │     │
│  │  대상 트라이얼: MK SIG SM / BROWN / FA27 / 2nd ETD           │     │
│  │  ← 아이템/컬러/시즌/차수 자동 매칭                           │     │
│  └──────────────────────────────────────────────────────────────┘     │
│                                                                        │
│  [확인 → 트라이얼에 반영]  [수정 후 반영]  [취소]                       │
└────────────────────────────────────────────────────────────────────────┘

반영 시:
→ color_trials.status = 'APPROVED'
→ color_trials.comment_base = 'OK'
→ color_trials.comment_tonal = 'OK'
→ color_trials.comment_optic = 'OK'
→ color_trials.ai_summary_kr = '전 항목 승인. 벌크 진행 가능.'
→ color_variants.season_expiry = 'SP FY29' (4시즌 유효)
→ 알림: R10(Jamie VN) → "MK SIG SM BROWN 승인 — 벌크 진행"
```

### 11.6 Coach 개발 (L/DIP) 차이점

Coach는 MK와 같은 화면이지만 추가 필드:

| Coach 전용 필드 | 설명 |
|-------------|------|
| dev_stage | Proto / Line Opening / DP2 / MW (4단계 드롭다운) |
| trial_type | LAB_DIP (고정) |
| FULIN 내부 승인 | Jay 승인 여부 (VNV-002) |
| STD Card 상태 | done / hold (VNP-012) |
| Script 여부 | WITH_SCRIPT / NO_SCRIPT (VNP-017) |

### 11.7 API 명세

#### `GET /api/development/trials`

```typescript
{
  brand?: string
  season?: string
  status?: string
  item_id?: string
  page?: number
  per_page?: number
}
```

#### `POST /api/development/trials/{id}/ai-comment`
MK Comment AI 분석.

```typescript
// Request
{
  raw_text: string           // 이메일 원문 또는 붙여넣기 텍스트
  source: 'MANUAL_PASTE' | 'GMAIL_IMPORT'
  gmail_message_id?: string
}

// Response 200
{
  classification: 'APPROVED' | 'APPROVED_WITH_COMMENTS' | 'REJECTED'
  comment_base: string
  comment_tonal: string
  comment_optic: string
  ai_summary_kr: string      // 한국어 요약
  matched_trial_id: string   // 자동 매칭된 트라이얼
  confidence: number
}
```

#### `POST /api/development/trials/{id}/update-status`
트라이얼 상태 업데이트 (코멘트 반영).

```typescript
// Request
{
  status: string
  comment_base?: string
  comment_tonal?: string
  comment_optic?: string
  ai_summary_kr?: string
  approver?: string
}
```

### 11.8 역검증 (S06 §1)

| S06 요구사항 | 반영 | 검증 |
|-----------|------|------|
| MK 코멘트 3요소 (Base/Tonal/Optic) | 상세 화면 타임라인에 분리 표시 | ✅ |
| AI 한국어 요약 (INT-005 MK개발 #2) | AI Comment 가져오기 플로우 | ✅ |
| MK 컬러 유효기간 4시즌 | 승인 시 season_expiry 자동 설정 | ✅ |
| TRIAL NO# 차수 | 타임라인에 1st/2nd/3rd 표시 | ✅ |
| 드랍 이력 보존 (ARCHIVED) | 상태에 ARCHIVED 포함, 삭제 금지 | ✅ |
| Coach 4단계 (Proto→LO→DP2→MW) | dev_stage 드롭다운 | ✅ |
| FULIN Jay 승인 | Coach 전용 "내부 승인" 필드 | ✅ |
| STD Card done/hold | Coach 전용 필드 | ✅ |
| 개발/컨펌/TEST 통합 조회 (INT-005 #4) | **연관 정보 패널** (오더+테스트+벌크+FDS 링크) | ✅ |
| Extra 20 (+20%) | 벌크 제출 화면에서 관리 | ✅ (Screen 별도 또는 이 화면 하단) |

---

## Screen 12: 테스트 결과

### 12.1 화면 목적
SGS / FULIN / KR 공장 테스트 결과 관리. 5+1개 항목별 Pass/Fail.
위클리 PHYSICAL/CHEMICAL TEST 컬럼과 자동 연동.

### 12.2 URL
`/quality/tests` (목록), `/quality/tests/{test_id}` (상세)

### 12.3 화면 레이아웃

```
┌── 테스트 결과 ──────────────────────────────────────────────────────────┐
│                                                                          │
│  필터: [브랜드▼] [테스트기관▼] [결과▼] [기간]  [검색: CM#/아이템...]    │
│                                                                          │
│  ┌── 테이블 ─────────────────────────────────────────────────────────┐ │
│  │ 기관 │브랜드│아이템    │컬러  │차수│Abr│Bal│Ton│Crk│Wat│Phe│종합  │ │
│  │ SGS  │ MK  │SIG SM   │BROWN │  2 │ P │ P │ P │ P │ P │   │✅PASS│ │
│  │ FULIN│COACH│T-79788  │P2588 │  1 │ P │ P │ P │ P │ P │ P │✅PASS│ │
│  │ SGS  │ MK  │SAFF 0.8 │NAVY  │  1 │ P │ F │ P │ P │ P │   │🔴FAIL│ │
│  │ KR   │ MK  │SIG MD   │BLACK │  1 │ P │ P │ P │ P │ P │   │✅PASS│ │
│  └───────────────────────────────────────────────────────────────────┘ │
│                                                                          │
│  ※ Phe(Phenollic Yellowing) = VN 테스트에서만 수행                       │
│  ※ 종합 = 전 항목 PASS일 때만 PASS (COD-016)                             │
│  ※ KR 공장 = SGS 필수 (자체 랩 없음, INT-002 #15)                       │
│                                                                          │
│  [+ 테스트 결과 등록]  [PDF 업로드 (OCR)]  [Excel 내보내기]              │
└──────────────────────────────────────────────────────────────────────────┘
```

### 12.4 테스트 등록 플로우

#### 수동 등록
```
[+ 테스트 결과 등록] 클릭

┌── 테스트 등록 ─────────────────────────────────────────────┐
│  아이템: [검색 선택...]     컬러: [검색 선택...]            │
│  브랜드: [MK ▼]            구분: [HB ▼] (핸드백/풋웨어)    │
│  카테고리: [PHYSICAL ▼]    테스트기관: [SGS ▼]              │
│  Report#: [VNSL2405017768TX]                                │
│  요청일: [2026-04-05]      발행일: [2026-04-14]             │
│  ← 소요일 자동 계산: 9일                                    │
│                                                             │
│  테스트 항목:                                               │
│  Abrasion Taber:    [PASS ▼]                                │
│  Bally Flex:        [FAIL ▼]  ← 빨간색 강조                │
│  Tong Tear:         [PASS ▼]                                │
│  Color F. Crocking: [PASS ▼]                                │
│  Color F. Water:    [PASS ▼]                                │
│  Phenollic Yellow.: [N/A ▼]   ← KR 테스트면 N/A            │
│                                                             │
│  종합 결과: 🔴 FAIL (Bally Flex 불합격)                      │
│  ← 자동 판정: 1개라도 FAIL → 종합 FAIL                      │
│                                                             │
│  [저장]  [취소]                                             │
└─────────────────────────────────────────────────────────────┘

저장 시:
→ test_results 행 생성
→ 해당 아이템+컬러의 위클리(sales_orders) physical_test/chemical_test 자동 갱신
→ FAIL 시 알림: R01/R02(오더팀) + R09(Henry) → "Bally Flex 불합격"
```

#### PDF OCR 등록 (Phase 4)
```
[PDF 업로드 (OCR)] 클릭 → SGS PDF 드래그&드롭

⏳ "AI가 테스트 결과를 추출 중..." (10~20초)

┌── OCR 추출 결과 ──────────────────────────────────────────┐
│  Report#: VNSL2405017768TX  ← 자동 추출                    │
│  아이템: T-77156-14 → MK SIG SMOOTH PATENT PVC ← 매칭     │
│                                                             │
│  추출된 테스트 결과:                                        │
│  Abrasion: PASS (신뢰도 98%)                                │
│  Bally: PASS (95%)                                          │
│  Tong: PASS (92%)                                           │
│  Crocking: PASS (97%)                                       │
│  Water: PASS (96%)                                          │
│                                                             │
│  [확인 → 저장]  [수정 후 저장]                              │
└─────────────────────────────────────────────────────────────┘
```

### 12.5 API 명세

#### `POST /api/quality/tests`
테스트 결과 등록.

```typescript
// Request
{
  item_id: string
  color_id: string
  brand: string
  test_category: string      // lu_test_categories.code
  clarification?: string     // 'HB' | 'FW'
  test_lab: string           // lu_test_labs.code
  report_number?: string
  request_date?: string
  issue_date?: string
  results: {
    abrasion_taber: 'PASS' | 'FAIL' | null
    bally_flex: 'PASS' | 'FAIL' | null
    tong_tear: 'PASS' | 'FAIL' | null
    color_fastness_crocking: 'PASS' | 'FAIL' | null
    color_fastness_water: 'PASS' | 'FAIL' | null
    phenollic_yellowing: 'PASS' | 'FAIL' | null
  }
}

// Response 200
{
  test_id: string
  overall_result: 'PASS' | 'FAIL'   // 자동 판정
  affected_orders: number            // 위클리 자동 갱신된 오더 수
}
```

#### `POST /api/quality/tests/ocr`
SGS PDF OCR 파싱 (Phase 4).

```typescript
// Request: FormData { file: File (PDF) }

// Response 200
{
  extracted: {
    report_number: string
    item_match: { item_id: string, confidence: number }
    results: { ... }         // 항목별 PASS/FAIL + 신뢰도
  }
}
```

---

## Screen 13: NC 관리

### 13.1 화면 목적
부적합(Non-Conformance) 등록 → CPS(보상) → 보상 출하 → 인보이스까지 전 프로세스.
2단계: 출하 전(FULIN 검수) + 출하 후(SP 클레임).

### 13.2 URL
`/quality/nc` (목록), `/quality/nc/{nc_id}` (상세)

### 13.3 화면 레이아웃

```
┌── NC 관리 ──────────────────────────────────────────────────────────────┐
│                                                                          │
│  ┌── 요약 카드 ──────────────────────────────────────────────────────┐ │
│  │  미해결: 5건  │  보상 대기: 2건  │  이번 달 NC율: 2.3% (▼0.5%p) │ │
│  └────────────────────────────────────────────────────────────────────┘ │
│                                                                          │
│  필터: [단계▼] [NC코드▼] [상태▼] [브랜드▼] [SP▼] [기간]               │
│                                                                          │
│  ┌── 테이블 ─────────────────────────────────────────────────────────┐ │
│  │ 상태    │단계  │날짜 │브랜드│SP     │아이템  │NC코드│불량│보상│     │ │
│  │ 🔴 OPEN │출하전│04/12│COACH│SIMONE │T-79771│COLOR │200│   │     │ │
│  │ 🟡 CPS  │출하후│04/10│ MK  │DLUXE  │SIG SM │DEFECT│ 50│ 50│     │ │
│  │ ✅ CLOSE│출하후│03/28│ MK  │JS CORP│SIG MD │ARTICLE│30│ 30│     │ │
│  └───────────────────────────────────────────────────────────────────┘ │
│                                                                          │
│  [+ NC 등록]                                                            │
└──────────────────────────────────────────────────────────────────────────┘
```

### 13.4 NC 등록 → CPS 워크플로우

```
[+ NC 등록] 클릭

┌── NC 등록 ──────────────────────────────────────────────────────────┐
│                                                                      │
│  ┌── Step 1: NC 기본 정보 ───────────────────────────────────────┐  │
│  │ 단계: [출하 전 (FULIN 검수) ▼]  /  [출하 후 (SP 클레임)]      │  │
│  │ 원 오더: [검색: PO#/INV#/아이템...]  → SO-2026-004567 선택    │  │
│  │ NC 코드: [ARTICLE ▼] / [COLOR] / [DEFECT]                     │  │
│  │ NC 상세: [색상 불량 — 스탠다드 대비 톤 차이____________]        │  │
│  │                                                                │  │
│  │ 원 오더 수량: 500m                                             │  │
│  │ 불량 수량: [200____]m                                          │  │
│  │ 양품(Grade A) 수량: [300____]m  ← 자동: 500-200=300           │  │
│  └────────────────────────────────────────────────────────────────┘  │
│                                                                      │
│  ┌── Step 2: 보상(CPS) 결정 ─────────────────────────────────────┐  │
│  │ 보상 수량: [200____]m                                          │  │
│  │ 보상 마감일: [2026-04-30]                                      │  │
│  │ 보상 운송: [SEA ▼]  / AIR / COURIER                            │  │
│  │ SP 통보일: [2026-04-12]                                        │  │
│  │                                                                │  │
│  │ 📎 클레임 이메일 링크: [Gmail URL 입력]                        │  │
│  │ ← INT-007 #59: Gmail 링크 보존                                │  │
│  └────────────────────────────────────────────────────────────────┘  │
│                                                                      │
│  [NC 등록 + 보상 출하 생성]  [NC만 등록 (보상 나중에)]  [취소]       │
└──────────────────────────────────────────────────────────────────────┘

[NC 등록 + 보상 출하 생성] 클릭 시:
→ non_conformances 행 생성 (status=CPS_PENDING)
→ shipments 행 생성 (shipment_type=CPS_COMPENSATION)
→ document_references 생성 (NC → Shipment 연결)
→ 알림: R01/R02(오더팀) + R05/R07(출고팀) → "NC 등록: SIMONE COLOR 불량 200m 보상 필요"

보상 출하 완료 시:
→ invoices 자동 생성 (보상 인보이스)
→ buying_selling 자동 생성 (보상 B&S 라인)
→ non_conformances.status = 'CPS_SHIPPED'
→ non_conformances.cps_invoice_id = 보상 인보이스 ID
```

### 13.5 API 명세

#### `POST /api/quality/nc`

```typescript
// Request
{
  nc_stage: 'PRE_SHIPMENT' | 'POST_SHIPMENT'
  order_id: string
  nc_code: string            // lu_nc_codes.code
  nc_details: string
  defective_qty: number
  grade_a_qty: number
  cps_qty?: number
  cps_cutoff_date?: string
  cps_ship_mode?: string
  informed_sp_date?: string
  gmail_link?: string
  create_cps_shipment: boolean  // true면 보상 출하도 동시 생성
}

// Response 200
{
  nc_id: string
  status: 'OPEN' | 'CPS_PENDING'
  cps_shipment_id?: string   // 보상 출하 생성 시
}
```

---

## Screen 14: ML 관리

### 14.1 화면 목적
시즌별 ML(Market Leftover) 현황 + 리컬러 판단 + 소진 추적.
**기존 3중 입력 → 단일 테이블로 통합** (S01 §5.4).

### 14.2 URL
`/inventory/ml`

### 14.3 화면 레이아웃

```
┌── ML (잔여재고) 관리 ──────────────────────────────────────────────────┐
│                                                                         │
│  ┌── 요약 ────────────────────────────────────────────────────────┐   │
│  │  총 ML: 12,345m (₩23.4M 추정)  │  소진율: 78%  │  리컬러 대기: 5건│  │
│  └──────────────────────────────────────────────────────────────────┘   │
│                                                                         │
│  필터: [시즌▼] [공장▼] [상태▼] [리컬러 가능만 ☐]                       │
│                                                                         │
│  ┌── 테이블 ─────────────────────────────────────────────────────────┐ │
│  │ 상태│시즌│아이템    │컬러 │공장 │원PO │잔여 │리컬러│목표시즌│비용   │ │
│  │ 🟢 │FA26│SIG SM   │BROWN│FULIN│1000 │ 50  │✅가능│FA27  │$120  │ │
│  │ 🟡 │SP26│SAFF 0.8 │NAVY │유성 │ 500 │ 30  │⏳판단│      │      │ │
│  │ 🔴 │TR25│SIG MD   │BLACK│FULIN│ 800 │ 120 │❌불가│      │      │ │
│  │ ⚪ │HO25│CROSSGR  │ACORN│FULIN│ 600 │  0  │✅소진│      │      │ │
│  └───────────────────────────────────────────────────────────────────┘ │
│                                                                         │
│  [+ ML 재고 등록 (시즌 종료)]  [리컬러 요청 (FULIN)]  [Excel 내보내기]  │
│                                                                         │
│  ┌── ML 규칙 안내 ────────────────────────────────────────────────┐   │
│  │  PO < 300m: 잔여 전량 = ML                                     │   │
│  │  300~1,000m: 5% 초과분 = ML                                    │   │
│  │  1,000~3,000m: 3% 초과분 = ML                                  │   │
│  │  ※ FULIN(VN) + 한국 공장(유성/씨원/CNS) 모두 적용              │   │
│  └──────────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────────┘
```

### 14.4 ML 등록 플로우 (시즌 종료)

```
시즌 종료 → FULIN/KR 공장 재고 실사 데이터 수신

[+ ML 재고 등록] 클릭

┌── ML 등록 ────────────────────────────────────────────────────────┐
│                                                                    │
│  시즌: [FA26 ▼]   공장: [FULIN ▼]                                 │
│                                                                    │
│  ┌── 자동 계산 ──────────────────────────────────────────────┐    │
│  │  아이템     │컬러 │원PO  │실생산│사용  │잔여  │ML규칙│ML수량│    │
│  │  SIG SM    │BROWN│1000m │1030m│ 980m │ 50m │ 3%  │ 20m │    │
│  │  ← ML = 잔여(50) - 솔토부담(1000×3%=30) = 50m 전체 ML       │    │
│  │  ← 실제: PO 1000m → 3% 규칙 → 초과분 20m = ML               │    │
│  │                                                            │    │
│  │  SAFF 0.8  │NAVY │ 200m │ 210m│ 180m │ 30m │전량 │ 30m │    │
│  │  ← PO<300m → 잔여 전량 = ML                                │    │
│  └────────────────────────────────────────────────────────────┘    │
│                                                                    │
│  ※ ML 규칙 자동 적용: PO 수량 기준으로 자동 판정                    │
│                                                                    │
│  [확정 등록]  [Excel에서 가져오기]  [취소]                          │
└────────────────────────────────────────────────────────────────────┘
```

### 14.5 리컬러 요청 플로우

```
ML 행 선택 → [리컬러 요청 (FULIN)]

→ FULIN에 리컬러 가능 여부 문의 (이메일/카카오톡 자동 발송)
→ FULIN 응답 대기: recolor_possible = 'PENDING'

FULIN 응답 수신:
→ "ok to recolor" → recolor_possible = 'YES'
   → 목표 시즌 선택 + 리컬러 비용 입력
   → 리컬러 실행 → status = 'RECOLORED'
   → DebitNote 자동 생성 (리컬러 비용)

→ "Can not recolor" → recolor_possible = 'NO'
   → ML 재고로 보관 → 다음 오더 시 STOCK 우선 소진 (STPO에서)
   → 또는 WRITTEN_OFF (폐기)
```

### 14.6 API 명세

#### `POST /api/inventory/ml/register`
ML 등록 (시즌 종료).

```typescript
// Request
{
  season: string
  factory_id: string
  lines: Array<{
    item_id: string
    color_id: string
    original_po_qty: number
    produced_qty: number
    used_qty: number
    // remaining_qty, ml_rule_applied, ml_qty → 서버 자동 계산
  }>
}

// Response 200
{
  registered: number
  ml_items: Array<{
    ml_id: string
    remaining_qty: number
    ml_rule_applied: string   // 'FULL' | '5PCT' | '3PCT'
  }>
}
```

#### `POST /api/inventory/ml/{id}/recolor-request`
FULIN 리컬러 요청.

```typescript
// Request
{
  target_season: string
  message?: string           // FULIN에 전달할 메시지
}

// Response 200
{
  request_sent: boolean
  notification_channel: 'EMAIL' | 'KAKAO'  // FULIN 알림 채널
}
```

---

## Screen 15: AI 어시스턴트 (풀 스펙)

### 15.1 화면 목적
자연어로 ERP 데이터 질의. **별도 조회 화면 없이도 모든 데이터에 접근 가능.**
CEO의 "이번 달 마진?" 부터 오더팀의 "이 아이템 전체 이력 보여줘"까지.

### 15.2 URL
`/ai`

### 15.3 화면 레이아웃

```
┌── AI 어시스턴트 ────────────────────────────────────────────────────────┐
│                                                                          │
│  ┌── 추천 질문 (처음 진입 시) ───────────────────────────────────────┐ │
│  │ 💡 "이번 달 브랜드별 마진 비교"                                   │ │
│  │ 💡 "미수금 60일 초과 현황"                                        │ │
│  │ 💡 "DLUXE에서 온 미처리 PO"                                       │ │
│  │ 💡 "T-79788-88 전체 이력"                                         │ │
│  └───────────────────────────────────────────────────────────────────┘ │
│                                                                          │
│  ┌── 채팅 영역 ─────────────────────────────────────────────────────┐ │
│  │                                                                   │ │
│  │  👤 이번 달 SUPERL 미수금 현황 알려줘                              │ │
│  │                                                                   │ │
│  │  🤖 SUPERL 그룹 미수금 현황입니다 (4월 15일 기준):                 │ │
│  │                                                                   │ │
│  │  | 법인          | 미수금    | 정상   | 주의  | 위험  |            │ │
│  │  |---------------|---------|--------|-------|-------|            │ │
│  │  | SUPERL CAM    | $45,200 | $30K   | $10K  | $5.2K |            │ │
│  │  | SIGLO CAM     | $23,100 | $18K   | $5.1K | $0    |            │ │
│  │  | MONTEREY PH   | $31,800 | $22K   | $6.8K | $3K   |            │ │
│  │  | SUPERL HK     | $12,900 | $12.9K | $0    | $0    |            │ │
│  │  | **합계**      |**$113K**| $82.9K | $21.9K| $8.2K |            │ │
│  │                                                                   │ │
│  │  위험(60일↑): $8.2K — SUPERL CAM $5.2K + MONTEREY $3K            │ │
│  │  평균 회수일: 48일 (전월 52일 대비 개선)                           │ │
│  │                                                                   │ │
│  │  📊 [상세 보기 →] ← 클릭 시 Screen 09(물품대)로 이동              │ │
│  │                                                                   │ │
│  │  👤 SUPERL CAM 위험건 상세 보여줘                                  │ │
│  │                                                                   │ │
│  │  🤖 SUPERL CAM 60일 초과 미수금 1건:                               │ │
│  │  - INV: ST-26-K1380 | 발행: 02/10 | 금액: $5,200                 │ │
│  │    기한: 04/11 | 경과: 4일 초과                                   │ │
│  │    오더: SO-2026-002345 (MK SIG SM / BROWN / 500m)                │ │
│  │                                                                   │ │
│  │  [이 인보이스 보기 →]  [SP에 독촉 메일 보내기]                     │ │
│  │                                                                   │ │
│  └───────────────────────────────────────────────────────────────────┘ │
│                                                                          │
│  ┌── 입력 ──────────────────────────────────────────────────────────┐ │
│  │ [메시지 입력...]                                       [전송 ↑]  │ │
│  └───────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────┘
```

### 15.4 MCP Tools 정의

```typescript
const mcpTools = {
  // 마진/매출 조회
  query_margin: {
    description: "브랜드/SP/기간별 마진(매출-매입) 조회",
    parameters: z.object({
      period: z.string().optional(),        // '2026-04', '2026-Q1'
      brand: z.string().optional(),
      sp_id: z.string().optional(),
      group_by: z.enum(['brand', 'sp', 'item', 'month']).optional()
    }),
    execute: async (params, userContext) => {
      // buying_selling JOIN invoices JOIN business_partners
      // userContext.role에 따라 마진 표시 여부 결정
      // R16(CEO): 마진 포함 / 기타: 마진 제외
    }
  },

  // 미수금 조회
  query_receivables: {
    description: "SP별 미수금 현황 (정상/주의/위험 분류)",
    parameters: z.object({
      sp_id: z.string().optional(),
      overdue_only: z.boolean().optional(),
      aging_bucket: z.enum(['0-30', '31-60', '60+']).optional()
    })
  },

  // 오더 조회
  query_orders: {
    description: "오더(위클리) 조회 — 필터/검색/집계",
    parameters: z.object({
      brand: z.string().optional(),
      sp_id: z.string().optional(),
      status: z.string().optional(),
      search: z.string().optional(),       // PO#, 아이템명
      unassigned: z.boolean().optional(),
      date_from: z.string().optional(),
      date_to: z.string().optional()
    })
  },

  // 아이템 통합 이력
  query_item_history: {
    description: "아이템+컬러의 전체 이력 (개발→승인→테스트→오더→출하→NC)",
    parameters: z.object({
      item_id: z.string().optional(),
      item_search: z.string().optional(),   // 아이템명/T-코드로 검색
      color_id: z.string().optional()
    }),
    execute: async (params) => {
      // items JOIN color_trials JOIN test_results JOIN bulk_submissions
      //   JOIN sales_orders JOIN shipments JOIN non_conformances
      // → 통합 타임라인 반환
    }
  },

  // ML 재고 조회
  query_ml: {
    description: "ML(잔여재고) 현황 — 시즌/공장/리컬러 가능 여부",
    parameters: z.object({
      season: z.string().optional(),
      factory_id: z.string().optional(),
      recolor_possible: z.enum(['YES', 'NO', 'PENDING']).optional()
    })
  },

  // 생산 현황
  query_production: {
    description: "STPO/생산 LOT 현황 — 공장별 진행 상태",
    parameters: z.object({
      factory_id: z.string().optional(),
      status: z.string().optional()
    })
  },

  // 출하 현황
  query_shipments: {
    description: "출하 파이프라인 — 부킹/패킹/출하/인도 현황",
    parameters: z.object({
      status: z.string().optional(),
      sp_id: z.string().optional(),
      date_from: z.string().optional()
    })
  },

  // NC 현황
  query_nc: {
    description: "NC(부적합) 현황 — 미해결/보상대기/이번 달 NC율",
    parameters: z.object({
      status: z.string().optional(),
      nc_stage: z.string().optional(),
      sp_id: z.string().optional()
    })
  }
}
```

### 15.5 권한별 응답 차이

| 질문 | CEO(R16) 응답 | 오더팀(R01) 응답 |
|------|------------|-------------|
| "마진 알려줘" | "$492K (39.9%)" — 마진 표시 | "마진 정보는 접근 권한이 없습니다." |
| "DLUXE 현황" | 매출+매입+마진+미수금 전체 | 매출+오더 현황만 (매입/마진 제외) |
| "전체 브랜드 비교" | Coach+MK+KS+국내 전체 | brand='MK'인 데이터만 |

### 15.6 기술 구현

```typescript
// app/ai/page.tsx
'use client'
import { useChat } from 'ai/react'

export default function AIAssistant() {
  const { messages, input, handleInputChange, handleSubmit, isLoading } = useChat({
    api: '/api/ai/chat',
    initialMessages: [
      { role: 'assistant', content: '무엇이든 물어보세요. ERP 데이터를 실시간으로 조회합니다.' }
    ]
  })
  // ... 채팅 UI 렌더
}

// app/api/ai/chat/route.ts
import { streamText } from 'ai'
import { anthropic } from '@ai-sdk/anthropic'

export async function POST(req: Request) {
  const { messages } = await req.json()
  const userContext = await getUserContext()  // 역할/브랜드 권한 조회
  
  const result = streamText({
    model: anthropic('claude-sonnet-4-20250514'),
    system: `당신은 솔토 ERP AI 어시스턴트입니다.
      사용자 역할: ${userContext.role}
      접근 가능 브랜드: ${userContext.brands.join(',')}
      마진 접근: ${userContext.role === 'ceo' ? '허용' : '불가'}
      언어: ${userContext.locale}
      응답은 ${userContext.locale === 'ko' ? '한국어' : userContext.locale === 'vi' ? 'Tiếng Việt' : 'English'}로.`,
    messages,
    tools: mcpTools,
    maxSteps: 5       // 다단계 질의 허용 (드릴다운)
  })
  
  return result.toDataStreamResponse()
}
```

---

## Screen 16: 사용자 관리 (풀 스펙)

### 16.1 URL
`/admin/users` (관리자만)

### 16.2 화면 레이아웃

```
┌── 사용자 관리 ──────────────────────────────────────────────────────────┐
│                                                                          │
│  ┌── 탭: [활성 사용자 (28)] [승인 대기 (2)] [비활성 (3)] ────────────┐ │
│                                                                          │
│  [승인 대기] 탭:                                                        │
│  ┌──────────────────────────────────────────────────────────────────┐   │
│  │ 이메일              │ 신청일  │ 액션                              │   │
│  │ newuser@solto.biz   │ 04/15  │ [승인: 역할/부서 선택 →]  [거부]   │   │
│  └──────────────────────────────────────────────────────────────────┘   │
│                                                                          │
│  [활성 사용자] 탭:                                                      │
│  ┌──────────────────────────────────────────────────────────────────┐   │
│  │ 👤│이름    │이메일         │역할       │부서       │위치│최근로그인│   │
│  │ 📷│Stanley│stanley@solto │MK 오더    │MK 오더팀  │KR │04/15 10:│   │
│  │ 📷│Julia  │julia@solto   │VN Sales   │VN Sales팀 │VN │04/15 09:│   │
│  │ 📷│Michael│michael@solto │CEO        │경영진     │KR │04/14 18:│   │
│  └──────────────────────────────────────────────────────────────────┘   │
│                                                                          │
│  사용자 클릭 → 상세 편집:                                               │
│  ┌── 사용자 편집 ────────────────────────────────────────────────────┐ │
│  │ 역할: [MK 오더 ▼]          ← lu_roles 드롭다운                   │ │
│  │ 부서: [MK 오더팀 ▼]        ← departments 드롭다운                │ │
│  │ 위치: [KR ▼]               ← KR / VN                             │ │
│  │ 기본 브랜드 필터: [MK]      ← 역할에 따라 자동 설정               │ │
│  │ 활성: [✅]                 ← 비활성 시 로그인 차단                │ │
│  │ [저장]  [비활성화]                                                │ │
│  └───────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────┘
```

### 16.3 가입 승인 플로우

```
1. 사용자: /register에서 가입 신청 (이메일 + 비밀번호)
2. Supabase Auth: 이메일 인증
3. user_profiles: is_active=false, role=null로 생성
4. 관리자 알림: "새 사용자 승인 대기: newuser@solto.biz"
5. 관리자: 역할 + 부서 선택 → [승인]
6. user_profiles: is_active=true, role=선택값, department_id=선택값
7. 사용자에게 알림: "계정이 승인되었습니다. 로그인해주세요."
```

### 16.4 API 명세

#### `POST /api/admin/users/{id}/approve`

```typescript
// Request
{
  role: string               // lu_roles.code
  department_id: string
  location: 'KR' | 'VN'
}

// Response 200
{
  user_id: string
  is_active: true
  role: string
  department: string
}
```

---

## Screen 17: 조직도 (전 직원 접근)

### 17.1 URL
`/org-chart` (전체 읽기) + `/admin/org-chart` (관리자 편집)

### 17.2 화면 레이아웃

```
┌── 조직도 ───────────────────────────────────────────────────────────────┐
│                                                                          │
│  ┌── 뷰 전환: [트리 뷰] [카드 뷰] [목록 뷰] ────────────────────────┐ │
│                                                                          │
│  [트리 뷰]:                                                             │
│  ┌──────────────────────────────────────────────────────────────────┐   │
│  │                     👤 Michael Chang                              │   │
│  │                        CEO                                       │   │
│  │                    ┌────┴────┐                                    │   │
│  │              🇰🇷 한국 본사    🇻🇳 베트남                           │   │
│  │         ┌──┬──┬──┬──┐   ┌──┬──┬──┬──┬──┐                       │   │
│  │         MK Coach 개발 출고 경리  Sales PDT Design Dev Fin       │   │
│  │         오더 오더                                                │   │
│  └──────────────────────────────────────────────────────────────────┘   │
│                                                                          │
│  [카드 뷰] — 부서 클릭 시:                                              │
│  ┌── MK 오더팀 (2명) ─────────────────────────────────────────┐        │
│  │  ┌──────────┐  ┌──────────┐                                 │        │
│  │  │ 📷       │  │ 📷       │                                 │        │
│  │  │ Stanley  │  │ Eddy     │                                 │        │
│  │  │ 매니저    │  │ 담당      │                                 │        │
│  │  │ stanley@ │  │ eddy@    │                                 │        │
│  │  │ KR서울   │  │ KR서울   │                                 │        │
│  │  └──────────┘  └──────────┘                                 │        │
│  └──────────────────────────────────────────────────────────────┘        │
│                                                                          │
│  인원 카드 클릭 → 프로필 상세:                                           │
│  ┌── Stanley 프로필 ─────────────────────────────────────────┐          │
│  │  📷 (프로필 사진)                                          │          │
│  │  이름: Stanley        직무: MK 오더 매니저                 │          │
│  │  이메일: stanley@solto.biz                                 │          │
│  │  전화: +82-10-XXXX-XXXX                                   │          │
│  │  위치: 서울 (KR)      부서: MK 오더팀                      │          │
│  │  담당: MK 위클리 관리, PO 수신, PI 발행                    │          │
│  │                                                            │          │
│  │  최근 활동:                                                │          │
│  │  04/15 10:23 SO-2026-004567 생성                          │          │
│  │  04/15 09:50 PI 발행 (DLUXE, 2건)                         │          │
│  │  04/14 18:30 Allocation 메일 발송 (유성)                   │          │
│  └────────────────────────────────────────────────────────────┘          │
└──────────────────────────────────────────────────────────────────────────┘
```

### 17.3 관리자 편집 (`/admin/org-chart`)

- 부서 추가/수정/삭제 (departments 테이블)
- 부서 계층 변경 (parent_id 드래그&드롭)
- 팀장 지정 (head_user_id)
- 인원 부서 이동

---

## Screen 18: 알림 센터

### 18.1 URL
`/notifications`

### 18.2 화면 레이아웃

```
┌── 알림 센터 ────────────────────────────────────────────────────────────┐
│                                                                          │
│  필터: [전체] [미읽음(3)] │ 유형: [시스템] [이상감지] [결재] [업무] [공지]│
│                                                                          │
│  ┌── 알림 목록 ──────────────────────────────────────────────────────┐ │
│  │ ● 🔴 10:23  미수금 60일 초과: JS CORPORATION $28K                 │ │
│  │            경과 72일 — [물품대에서 확인 →]                          │ │
│  │                                                                   │ │
│  │ ● 🟡 09:50  PI 3일 초과 미발행: SO-2026-004570, SO-2026-004571    │ │
│  │            2건 — [PI 생성하러 가기 →]                               │ │
│  │                                                                   │ │
│  │ ○ 🔵 09:30  PO 파싱 완료: POWER LOONG 2건                         │ │
│  │            AI 신뢰도 85% — [파싱 결과 확인 →]                       │ │
│  │                                                                   │ │
│  │ ○ 📢 09:00  [공지] 4월 셋째 주 시스템 점검 안내                     │ │
│  │            4/19(토) 09:00~12:00 — [상세 보기]                       │ │
│  │                                                                   │ │
│  │ ○ ✅ 어제   B&S 결재 승인: CEO가 4월 2주차 B&S 승인                  │ │
│  └───────────────────────────────────────────────────────────────────┘ │
│                                                                          │
│  ┌── 알림 설정 ⚙️ ──────────────────────────────────────────────────┐ │
│  │ 알림 유형       │ 인앱 │ 이메일 │ 카카오톡 │                       │ │
│  │ 시스템 알림     │ ✅   │ ✅    │ ☐      │                       │ │
│  │ 이상 감지       │ ✅   │ ✅    │ ✅     │  ← 중요도 높음 시     │ │
│  │ 결재 요청       │ ✅   │ ☐    │ ✅     │  ← CEO 즉시 알림     │ │
│  │ 업무 알림       │ ✅   │ ☐    │ ☐      │                       │ │
│  │ 공지사항        │ ✅   │ ✅    │ ☐      │                       │ │
│  │                                                                   │ │
│  │ 카카오톡 수신: [동의 ✅]  전화번호: [010-XXXX-XXXX]               │ │
│  └───────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────┘
```

### 18.3 카카오톡 알림 구현

```typescript
// 카카오 알림톡 API (비즈니스 채널)
// Supabase Edge Function에서 호출

async function sendKakaoNotification(userId: string, template: string, variables: Record<string, string>) {
  const user = await getUserProfile(userId)
  if (!user.notification_settings?.kakao) return  // 동의 안 한 사용자 스킵
  
  await fetch('https://kapi.kakao.com/v2/api/talk/memo/send', {
    method: 'POST',
    headers: { Authorization: `Bearer ${KAKAO_ACCESS_TOKEN}` },
    body: JSON.stringify({
      template_id: KAKAO_TEMPLATE_IDS[template],
      template_args: variables,
      receiver_uuids: [user.kakao_uuid]
    })
  })
}

// 알림 트리거 예시
// 미수금 60일 초과 감지 시:
await sendKakaoNotification(ceoUserId, 'overdue_alert', {
  sp_name: 'JS CORPORATION',
  amount: '$28,000',
  days: '72'
})
```

---

## Screen 19: 코드 관리 (코드 마스터)

### 19.1 URL
`/admin/codes` (관리자만)

### 19.2 화면 레이아웃

**code_master 1개 테이블 → 좌측 카테고리 사이드바 + 우측 코드 목록**

```
┌── 코드 관리 (code_master) ───────────────────────────────────────────────┐
│                                                                           │
│  ┌── 카테고리 (좌측) ─────────┐  ┌── 코드 목록 (우측) ────────────────┐ │
│  │  BRAND (4건)        ← 선택 │  │ 코드    │표시명     │영문명  │순서│ │
│  │  MATERIAL_TYPE (3건)        │  │ COACH   │Coach     │Coach  │ 1 │ │
│  │  BP_TYPE (5건)              │  │ MK      │M.Kors    │M.Kors │ 2 │ │
│  │  BP_LEVEL (3건)             │  │ KS      │K.Spade   │K.Spade│ 3 │ │
│  │  PAYMENT_TERMS (5건)        │  │ DOMESTIC│국내 거래  │Domest.│ 4 │ │
│  │  MATERIAL_CODE_SYSTEM (5건) │  │                               │ │
│  │  ALIAS_TYPE (10건)          │  │ [+ 코드 추가]                 │ │
│  │  DIVISION (4건)             │  │                               │ │
│  │  ORDER_TYPE (3건)           │  │ PAYMENT_TERMS 선택 시:        │ │
│  │  PRICE_LIST_TYPE (9건)      │  │ extra 편집 가능:              │ │
│  │  INCOTERM (7건)             │  │ {"days": 60} ← JSON 편집기   │ │
│  │  SHIPMENT_TYPE (6건)        │  │                               │ │
│  │  INVOICE_TYPE (4건)         │  │ INVOICE_TYPE 선택 시:         │ │
│  │  DEBIT_NOTE_TYPE (4건)      │  │ {"prefix": "K"} ← 채번 접두어│ │
│  │  NC_CODE (4건)              │  │                               │ │
│  │  TEST_CATEGORY (4건)        │  │ 사용수: 616건 (비활성 불가)    │ │
│  │  TEST_LAB (3건)             │  │ ※ 사용수 > 0 → 삭제 불가     │ │
│  │  INSPECTOR_TYPE (3건)       │  │   (비활성화만 가능)            │ │
│  │                             │  │                               │ │
│  │  [+ 새 카테고리 추가]       │  │                               │ │
│  └─────────────────────────────┘  └───────────────────────────────┘ │
│                                                                           │
│  총 18 카테고리 / ~150건 코드 / DB 테이블: code_master 1개               │
│  ※ 새 카테고리 = INSERT만 (스키마 변경 없음)                              │
│  ※ 새 코드 = INSERT만 → 캐시 자동 갱신 (5분)                             │
└───────────────────────────────────────────────────────────────────────────┘
```

### 19.3 API 명세

#### `GET /api/admin/codes`
카테고리 목록 조회.

```typescript
// Response 200
{
  categories: Array<{
    category: string          // 'BRAND'
    count: number             // 4
    label: string             // '브랜드' (i18n)
  }>
}
```

#### `GET /api/admin/codes/{category}`
특정 카테고리의 코드 목록 조회.

```typescript
// Response 200
{
  category: string
  codes: Array<{
    code: string
    label: string
    label_en: string | null
    sort_order: number
    is_active: boolean
    extra: Record<string, any> | null
    usage_count: number       // 이 코드를 참조하는 레코드 수
  }>
}
```

#### `POST /api/admin/codes`
코드 추가.

```typescript
// Request
{
  category: string
  code: string
  label: string
  label_en?: string
  sort_order?: number
  extra?: Record<string, any>
}
```

#### `PATCH /api/admin/codes/{category}/{code}`
코드 수정 (label, sort_order, is_active, extra).

#### `POST /api/admin/codes/category`
새 카테고리 추가.

```typescript
// Request
{ category: string, label: string }
// → code_master에 새 category 값으로 첫 코드 INSERT 가능
```

---

## Screen 20: 언어 관리 (i18n)

### 20.1 URL
`/admin/i18n` (관리자만)

### 20.2 화면 레이아웃

```
┌── 언어 관리 ────────────────────────────────────────────────────────────┐
│                                                                          │
│  네임스페이스: [menu ▼] [field] [status] [message] [error] [전체]       │
│  검색: [________]                                                       │
│  [캐시 초기화 🔄]  [Excel 내보내기 📥]  [Excel 가져오기 📤]             │
│                                                                          │
│  ┌── 번역 테이블 ─────────────────────────────────────────────────┐    │
│  │ 키              │ 한국어     │ English    │ Tiếng Việt │ 简体  │ 繁體│    │
│  │ menu.dashboard  │ 대시보드   │ Dashboard  │ Bảng điều  │ 仪表盘│ 儀表│    │
│  │ menu.weekly     │ 통합 위클리│ Weekly     │ Hàng tuần  │ 周报  │ 週報│    │
│  │ menu.orders     │ 오더 관리  │ Orders     │ Đơn hàng   │ 订单  │ 訂單│    │
│  │ field.quantity  │ 수량       │ Quantity   │ Số lượng   │ 数量  │ 數量│    │
│  │ field.price     │ 단가       │ Price      │ Giá        │ 单价  │ 單價│    │
│  │ status.draft    │ 임시저장   │ Draft      │ Nháp       │ 草稿  │ 草稿│    │
│  │ status.shipped  │ 출하완료   │ Shipped    │ Đã gửi     │ 已发货│ 已發貨│    │
│  │                                                                │    │
│  │ ← 셀 클릭 → 인라인 편집 (즉시 저장)                            │    │
│  └──────────────────────────────────────────────────────────────────┘    │
│                                                                          │
│  [+ 키 추가]  [+ 언어 추가 (새 컬럼)]                                   │
│                                                                          │
│  ┌── 언어 추가 ─────────────────────────────────────────────────┐      │
│  │ 언어 코드: [ja]   언어명: [日本語]   기본 컬럼명: [ja]        │      │
│  │ → DB에 ALTER TABLE i18n_terms ADD COLUMN ja TEXT 실행          │      │
│  │ [추가]                                                        │      │
│  └───────────────────────────────────────────────────────────────┘      │
│                                                                          │
│  번역 현황:                                                              │
│  ko: 100% (320/320)  en: 95% (304/320)  vi: 88% (282/320)              │
│  zh_cn: 72% (230/320)  zh_tw: 68% (218/320)                            │
│  ← 미번역 항목 필터: [미번역만 보기]                                     │
└──────────────────────────────────────────────────────────────────────────┘
```

### 20.3 Excel 가져오기/내보내기

```
[Excel 내보내기] → 번역가에게 전달:
| key              | ko         | en        | vi        | zh_cn | zh_tw |
|------------------|-----------|-----------|-----------|-------|-------|
| menu.dashboard   | 대시보드   | Dashboard | Bảng điều | 仪表盘 | 儀表盤 |
| menu.weekly      | 통합 위클리 | Weekly    |           | 周报   |       |
  ← 빈 칸 = 미번역

[Excel 가져오기] → 번역가가 채운 Excel 업로드:
→ 기존 값 덮어쓰기 확인 다이얼로그
→ 캐시 자동 초기화
```

### 20.4 API 명세

#### `POST /api/admin/i18n/import`

```typescript
// Request: FormData { file: File (xlsx) }

// Response 200
{
  updated: number      // 업데이트된 키 수
  added: number        // 새로 추가된 키 수
  skipped: number      // 변경 없는 키 수
}
```

#### `POST /api/admin/i18n/add-language`

```typescript
// Request
{
  language_code: string    // 'ja'
  language_name: string    // '日本語'
}

// Response 200: DB 컬럼 추가 완료
```

---

## Screen 15: AI 어시스턴트 (`/ai`)

### 15.1 화면 목적
자연어로 ERP 데이터 질의. MCP 기반.

### 15.2 기술 구현

```typescript
// Vercel AI SDK + Anthropic Claude
import { useChat } from 'ai/react'
import { streamText } from 'ai'
import { anthropic } from '@ai-sdk/anthropic'

// MCP Tools 정의 (서버 사이드)
const tools = {
  query_margin: {
    description: "브랜드/SP별 마진 조회",
    parameters: z.object({
      period: z.string(),
      brand: z.string().optional(),
      sp_id: z.string().optional()
    }),
    execute: async (params) => {
      // buying_selling 테이블 집계 쿼리
    }
  },
  query_receivables: { ... },
  query_orders: { ... },
  query_ml: { ... },
  query_item_info: { ... },
  // D06 §3.4 MCP Tools 전체
}
```

### 15.3 권한 제어
AI가 반환하는 데이터도 D03 §5 권한 매트릭스 적용:
- CEO: 마진 포함 전체 데이터
- 오더팀: 자기 브랜드 데이터만, 마진 제외
- VN PDT: 품질/검사 데이터만

---

(Screen 16~20 풀 스펙은 위에 정의됨)

---

## Screen M1: 마스터 데이터 관리 (아이템/업체/컬러/가격)

### M1.1 화면 목적
Phase 0 핵심 — 아이템, 업체(SP), 컬러, 가격을 관리하는 화면.
기존 프로젝트에는 `/master/products`, `/master/colors`, `/master/suppliers`, `/master/factories`, `/master/seasons` 5개 화면이 있었음.
현재 설계에서 누락 → 추가.

### M1.2 URL
`/master` (메인) + `/master/items`, `/master/suppliers`, `/master/colors`, `/master/prices`

### M1.3 참조 체인
```
[3차] D04 §1 items, item_aliases, color_variants, business_partners, price_lists
[3차] D01 §2.1 Item/ItemAlias/ColorVariant/BusinessPartner 엔티티
[2차] S01 전체 (마스터 데이터 체계)
[1차] VNP-014 (솔토 전체 아이템 스펙 1,013행)
[1차] MKO-002 (SP 목록)
[1차] VNS-005 (SP별 Material Code 4체계)
[기존] apps/web/src/_archive/app_old/master/* (5개 화면)
[기존] apps/web/src/_archive/actions_old/products.ts (387줄)
[기존] apps/web/src/_archive/actions_old/suppliers.ts
[기존] apps/web/src/_archive/actions_old/colors.ts
```

### M1.4 화면 구성

#### `/master/items` — 아이템 마스터

```
┌── 아이템 마스터 ──────────────────────────────────────────────────────┐
│                                                                        │
│  [+ 아이템 추가]  [Excel 가져오기]  [Excel 내보내기]                    │
│  검색: [아이템명/코드...]  소재: [전체▼]  상태: [전체▼]                │
│                                                                        │
│  ┌── 테이블 ─────────────────────────────────────────────────────┐    │
│  │ ID       │통칭          │소재│두께 │폭   │HS코드    │원산지│상태│    │
│  │ SOLTO-001│Softer PVC 1.15│PVC│1.15│139.5│39211200 │KR   │ACTIVE│   │
│  │ SOLTO-002│Nappa PU 0.78  │PU │0.78│150  │39211391 │KR   │ACTIVE│   │
│  └───────────────────────────────────────────────────────────────┘    │
│                                                                        │
│  아이템 클릭 → 상세 패널:                                              │
│  ┌── 상세 ──────────────────────────────────────────────────────┐    │
│  │  기본 정보 (편집 가능): 통칭, 소재, 두께, 폭, 조성, 배킹 등    │    │
│  │  Alias 목록: Coach T-79788-88 / MK SIG SM / FABMKS0000294   │    │
│  │  [+ Alias 추가]                                               │    │
│  │  연결된 컬러: BROWN, BLACK, NAVY, ... (컬러 카드)              │    │
│  │  가격: Selling $10.20 / Buying $7.25 / FOB $8.55             │    │
│  └──────────────────────────────────────────────────────────────┘    │
└────────────────────────────────────────────────────────────────────────┘
```

**핵심**: 아이템 1개를 클릭하면 **Alias(이름 변형) + 컬러 + 가격**을 통합 조회 가능.
→ INT-005 MK개발팀 #4 "개발/컨펌/TEST 통합 조회"의 마스터 데이터 버전.

#### `/master/suppliers` — 거래선(SP) 마스터

```
┌── 거래선 마스터 ──────────────────────────────────────────────────────┐
│                                                                        │
│  뷰: [전체] [그룹] [공장] [포워더]  검색: [업체명...]                   │
│                                                                        │
│  ┌── 테이블 ─────────────────────────────────────────────────────┐    │
│  │ ID     │법인명              │KR표기      │국가│유형  │결제  │브랜드│    │
│  │ BP-001 │SUPERL (CAMBODIA)   │SUPERL(CAM)│KH │고객  │TT_60│MK,COACH│ │
│  │ BP-002 │㈜유성 C&F           │유성       │KR │공장  │     │       │    │
│  └───────────────────────────────────────────────────────────────┘    │
│                                                                        │
│  SP 클릭 → 그룹 계층 표시 (parent → children)                          │
│  + 연결된 오더 현황 / 미수금 현황 / NC 이력 요약                       │
└────────────────────────────────────────────────────────────────────────┘
```

**핵심**: SP 그룹 → 법인 → 공장 계층을 한 화면에서 관리.
→ INT-001 "STELLA 하나인데 공장이 3개... 같이 묶여야 됨" 해결.

### M1.5 API 명세

#### `GET /api/master/items`
```typescript
{ search?: string, material_type?: string, status?: string, page?: number }
→ { items: Item[], total: number }
```

#### `POST /api/master/items`
```typescript
{ item_id: string, common_name: string, material_type: string, ... }
→ { item: Item }
```

#### `GET /api/master/items/{item_id}/aliases`
```typescript
→ { aliases: ItemAlias[] }
```

#### `GET /api/master/suppliers`
```typescript
{ search?: string, bp_type?: string, country?: string }
→ { partners: BusinessPartner[], total: number }
```

---

## Screen M2: Description 정규화 관리

### M2.1 화면 목적
제품 코드 관리 + 미매칭 alias 확인 큐 + 매칭 통계.
기존에 `/normalization/*` 3개 화면이 있었음.
D06 §3.2 정규화 엔진의 관리 UI.

### M2.2 URL
`/normalization` (메인) + `/product-codes` (토큰 사전) + `/product-codes/queue` (확인 큐)

### M2.3 참조 체인
```
[3차] D06 §3.2 Description 정규화 엔진
[3차] D04 §8.1 token_dictionary
[3차] D09 Screen 02 (PO 파싱 정규화 3단계)
[2차] S01 §1.2 (Description 정규화 규칙)
[1차] INT-001 "업체마다 이름이 다 틀리고... 수기로 정리합니다"
[1차] RPT-001 (Description 정규화 분석 보고서)
[1차] INT-006 §48 (MK 약어 조합 규칙)
[기존] apps/web/src/_archive/app_old/normalization/* (3개 화면)
[기존] apps/web/src/_archive/actions_old/normalization.ts (412줄)
```

### M2.4 화면 구성

#### `/product-codes` — 토큰 사전

```
┌── 토큰 사전 ──────────────────────────────────────────────────────────┐
│                                                                        │
│  카테고리: [전체▼]  검색: [토큰...]  [+ 토큰 추가]                     │
│                                                                        │
│  ┌── 테이블 ─────────────────────────────────────────────────────┐    │
│  │ 토큰        │카테고리       │정규화 형태   │동의어              │ 순위│  │
│  │ SIG         │PRODUCT_TYPE  │SIGNATURE    │SIG,SIGNATURE,시그  │ 10 │  │
│  │ SM          │QUALITY       │SM           │SM,SMALL            │ 5  │  │
│  │ DBLSD       │SIDED         │DOUBLE SIDED │DBLSD,DOUBLE SIDED  │ 3  │  │
│  │ NAPPA PU    │BACKING       │NAPPA_PU     │NAPPA PU,나파PU     │ 2  │  │
│  └───────────────────────────────────────────────────────────────┘    │
│                                                                        │
│  카테고리: BRAND_PREFIX / PRODUCT_TYPE / QUALITY / THICKNESS /          │
│           WIDTH / SIDED / BACKING / PATTERN / MODIFIER / SEPARATOR     │
└────────────────────────────────────────────────────────────────────────┘
```

#### `/product-codes/queue` — 미매칭 확인 큐

```
┌── 확인 큐 (미매칭 Alias) ─────────────────────────────────────────────┐
│                                                                        │
│  미확인: 3건  확인완료: 45건  거부: 2건                                │
│                                                                        │
│  ┌── 대기 목록 ──────────────────────────────────────────────────┐   │
│  │ 원본 Description             │ AI 추천 아이템    │신뢰도│ 출처 SP│ │
│  │ MK SIG COATED TWILL SM (OUT) │ MK SIG SM (95%)  │ 0.95│ JS    │ │
│  │   [✓ 승인]  [✗ 거부]  [다른 아이템 선택]                      │ │
│  │─────────────────────────────────────────────────────────────│ │
│  │ 棕色 SAFFIANO 0.8mm          │ 후보 3개 제시     │ 0.72│ POWER │ │
│  │   [후보 1: SAFFIANO 0.8 (82%)]  [후보 2: SAFFIANO 0.6 (78%)] │ │
│  │   [직접 검색]  [신규 아이템 등록]                              │ │
│  └───────────────────────────────────────────────────────────────┘   │
│                                                                        │
│  ※ 승인 시 → item_aliases에 자동 등록 → 다음번 자동 매칭               │
└────────────────────────────────────────────────────────────────────────┘
```

→ **D09 Screen 02(PO 파싱)의 정규화 부분을 독립 관리 화면으로 분리.**
→ PO 파싱 시 미매칭 건이 여기에 쌓이고, 담당자가 일괄 처리.

### M2.5 API 명세

#### `GET /api/product-codes`
```typescript
{ category?: string, search?: string }
→ { tokens: TokenDictItem[], total: number }
```

#### `GET /api/product-codes/queue`
```typescript
{ status?: 'pending' | 'approved' | 'rejected' }
→ { items: UnmatchedAlias[], total: number }
```

#### `POST /api/product-codes/queue/{id}/approve`
```typescript
{ item_id: string, register_alias: boolean }
→ { alias_id: number }
```

---

## Screen M3: 라벨 관리

### M3.1 화면 목적
원단 라벨 + submission form 자동 생성.
기존에 `/labels/*` 4개 화면 + `labels.ts` (310줄) + `label-templates.ts` + `label-pdf.tsx` 존재.
INT-005: MK개발팀 #3 + 코치개발팀 #1 — 양팀 모두 요청.

### M3.2 URL
`/labels` (목록) + `/labels/create` (생성)

### M3.3 참조 체인
```
[3차] D09 Screen 03 §3.8 행 컨텍스트 메뉴 "라벨 생성"
[2차] S06 §1.2 (Coach 라벨: FOB 단가 포함, 1시트 2라벨)
[2차] S02 §6 (라벨 + submission form 세트 생성 요구)
[1차] COD-002 (KS 라벨 양식)
[1차] COD-003 (Coach 라벨 양식: ST-RPFT115(S)-BX-E08)
[1차] INT-005 MK개발 #3 (라벨 자동 생성), 코치개발 #1 (라벨+submission)
[기존] apps/web/src/_archive/app_old/labels/* (4개)
[기존] apps/web/src/_archive/actions_old/labels.ts (310줄)
[기존] apps/web/src/_archive/lib_old/label-templates.ts
[기존] apps/web/src/_archive/lib_old/label-pdf.tsx
```

### M3.4 화면 구성

```
┌── 라벨 관리 ──────────────────────────────────────────────────────────┐
│                                                                        │
│  [+ 라벨 생성]  [일괄 생성]  [이력]                                    │
│                                                                        │
│  ┌── 생성 폼 ────────────────────────────────────────────────────┐   │
│  │ 브랜드: [MK ▼] / [Coach ▼] / [KS ▼]                          │   │
│  │ 아이템: [검색 선택...]     컬러: [검색 선택...]                │   │
│  │ 시즌: [FA FY27 ▼]        SP: [검색 선택...]                   │   │
│  │                                                                │   │
│  │ ← 선택 시 자동 채움:                                          │   │
│  │ CM#: T-79788-88 (Coach) / Article: MK SIG SM (MK)            │   │
│  │ P코드: P25888            Description: Softer1.15mm...         │   │
│  │ FOB 단가: $10.20         SUPPLIER ARTICLE NO.: ST-RPFT115    │   │
│  │                                                                │   │
│  │ [미리보기]  [PDF 생성]  [라벨 + Submission 세트 생성]           │   │
│  └────────────────────────────────────────────────────────────────┘   │
│                                                                        │
│  ※ Coach 라벨 ≠ KS 라벨 (별도 양식, COD-002/003)                      │
│  ※ Coach 라벨에 FOB 단가 포함 ($10.2)                                  │
│  ※ 1시트 2라벨 병렬 인쇄 구조                                          │
└────────────────────────────────────────────────────────────────────────┘
```

### M3.5 API 명세

#### `POST /api/labels/generate`
```typescript
{ brand: string, item_id: string, color_id: string, season: string, sp_id: string }
→ { label_pdf_url: string, submission_pdf_url?: string }
```

---

## 기존 코드 재활용 목록 (아카이브 → 현재 적용)

### 즉시 재활용 가능 (구조 그대로, 스키마만 수정)

| 기존 파일 | 줄 수 | 용도 | 적용 대상 | 수정 사항 |
|---------|------|------|---------|---------|
| `components_old/data-table.tsx` | 269 | TanStack Table 래퍼 | 전체 테이블 화면 | 타입만 새 스키마로 |
| `components_old/global-search.tsx` | 241 | ⌘K 검색 (cmdk) | 헤더 GlobalSearch | 검색 대상 테이블 수정 |
| `components_old/file-upload.tsx` | 155 | 드래그&드롭 업로드 | PO 업로드 `/po` | Storage 경로만 수정 |
| `components_old/empty-state.tsx` | 34 | 빈 화면 안내 | 전 화면 | 그대로 사용 |
| `components_old/error-state.tsx` | 22 | 에러 화면 | Error Boundary | 그대로 사용 |
| `components_old/confirm-dialog.tsx` | 66 | 확인 다이얼로그 | 삭제/결재/취소 | 그대로 사용 |
| `components_old/loading-button.tsx` | 21 | 로딩 버튼 | 전 액션 버튼 | 그대로 사용 |
| `lib_old/toast-helpers.ts` | ~50 | Toast 유틸 | D10 §15 | sonner 래퍼 |
| `lib_old/realtime.ts` | ~50 | Supabase Realtime | D10 §8 | 채널명만 수정 |

### 참조 후 재작성 필요 (로직은 참고, 스키마/타입 전면 교체)

| 기존 파일 | 줄 수 | 참조 대상 | 비고 |
|---------|------|---------|------|
| `lib_old/weekly-columns.ts` | ~100 | 위클리 컬럼 정의 | D08 38필드로 재정의 완료 (현재 page.tsx에 내장) |
| `actions_old/order-lines.ts` | 376 | 위클리 CRUD 로직 | D04 sales_orders 스키마로 전면 재작성 |
| `actions_old/shipment.ts` | 1,560 | 출하 비즈니스 로직 | 가장 방대 — 부분 재활용 |
| `actions_old/bs.ts` | 829 | B&S 자동 생성 | SHP-003 매핑 로직 재활용 |
| `actions_old/po.ts` | 1,072 | PO 파싱 | D06 정규화 엔진으로 재설계 |
| `actions_old/normalization.ts` | 412 | 정규화 로직 | D06 §3.2 기반 재작성 |
| `actions_old/labels.ts` | 310 | 라벨 생성 | PDF 생성 로직 재활용 |
| `lib_old/label-templates.ts` | ~80 | 라벨 템플릿 | Coach/KS/MK 양식 재활용 |
| `lib_old/label-pdf.tsx` | ~100 | 라벨 PDF | @react-pdf 로직 재활용 |
| `lib_old/pi-excel.ts` | ~80 | PI Excel 생성 | xlsx 로직 재활용 |
| `lib_old/ai-client.ts` | ~100 | AI SDK | Vercel AI SDK로 업그레이드 |
| `components_old/notification-center.tsx` | 182 | 헤더 알림벨 | 새 notifications 테이블에 맞춰 수정 |
| `components_old/app-sidebar.tsx` | 680 | 사이드바 | 현재 새로 작성됨 — 즐겨찾기 기능만 참조 |

---

## 역검증: 1차/2차 문서 대비 전체 커버리지

### S01~S08 주요 기능 커버 확인

| S문서 핵심 기능 | Screen | 검증 |
|-------------|--------|------|
| Description 정규화 | Screen 02 (정규화 3단계) | ✅ |
| PO 파싱 (30+SP) | Screen 01~02 | ✅ |
| 위클리 입력/관리 | Screen 03 (통합 38필드) | ✅ |
| PI 생성/발송 | Screen 04 (SP선택 가능) | ✅ |
| STPO 발주 | Screen 05 (ML 우선 소진) | ✅ |
| 부킹/출하 | Screen 06 (자동 부킹) | ✅ |
| 인보이스(K/V/G/0) | Screen 07 (자동 채번) | ✅ |
| B&S 자동 생성 | Screen 08 (8필드 매핑) | ✅ |
| 물품대 (미수금) | Screen 09 (256컬→행 기반) | ✅ |
| CEO 대시보드 | Screen 10 (마진+KPI) | ✅ |
| 컬러 개발 | Screen 11 (MK/Coach) | ✅ |
| 테스트 | Screen 12 (5+1항목) | ✅ |
| NC/보상 | Screen 13 (2단계) | ✅ |
| ML 관리 | Screen 14 (리컬러) | ✅ |
| AI 어시스턴트 | Screen 15 (MCP) | ✅ |
| 사용자/권한 | Screen 16 | ✅ |
| 조직도 | Screen 17 | ✅ |
| 알림 | Screen 18 | ✅ |
| 룩업 관리 | Screen 19 | ✅ |
| i18n | Screen 20 | ✅ |

### INT-005 AI 요구사항 커버 확인

| 요구사항 | Screen | 검증 |
|---------|--------|------|
| PO 분석 자동화 | Screen 01~02 | ✅ |
| MK Comment 자동 정리 + 한국어 요약 | Screen 11 | ✅ |
| 라벨 자동 생성 | Screen 03 컨텍스트 메뉴 | ✅ |
| 개발/컨펌/TEST 통합 조회 | Screen 11+12+15(AI) | ✅ |
| 도안 검색/비교 | (Phase 4, Screen 미정의) | ⚠️ Phase 4 |
| 구글 드라이브 검색 개선 | Screen 15 (AI 어시스턴트) | ✅ |
| PI 특정 SP 선택 | Screen 04 (체크박스) | ✅ |
| Gmail 자동 분류 | Screen 01 (Gmail 동기화) | ✅ |
| B&S 업체별 정리 | Screen 08 (브랜드/SP 필터) | ✅ |
| B&S → 물품대 자동 | Screen 08→09 (자동 연결) | ✅ |
| 전사지 5종 수량 | Screen 05 STPO + 전사지 관리(별도 화면) | ⚠️ 전사지 전용 화면 상세화 필요 |
| 포워더 부킹 자동화 | Screen 06 (자동 부킹) | ✅ |

### KR↔VN 운영 차이 전수 검증 (S01~S08 + D02 기반)

S문서에서 추출한 KR↔VN 차이점 30개를 D09 화면에 대조.

#### 오더/위클리 영역

| # | KR↔VN 차이 | 출처 | D09 반영 | 상태 |
|---|-----------|------|---------|------|
| 1 | **위클리: KR에서 입력 → VN Sales가 Shipment 파일 별도 작성** | S02 §5, VNS-002~004 | Screen 03: 통합 위클리 = KR 입력 → VN은 같은 테이블 조회+패킹상태 수정 | ✅ |
| 2 | **MK 오더 KR 입력 → VN Jamie에게 STPO 전달** | S03 §2.1, VNP-004 | Screen 05: STPO 생성 시 vn_handler 필드 | ✅ |
| 3 | **VN Shipment = Coach별도 + KS+MK 통합 추적** | VNS-010~011 | Screen 06: 출하 스케줄 브랜드 필터 | ✅ |
| 4 | **VN Sales 4단계 워크플로우 (입력→부킹→출하문서→인보이스)** | D02 §4, VNS-001 | Screen 06: 칸반 뷰 4단계 파이프라인 | ✅ |
| 5 | **SP명 KR↔VN 다름 ("DLUXE CAMBODIA" vs "DLUXE CAM")** | S01 §2.2, VNS-005 | D04: business_partners.kr_display_name / vn_display_name | ✅ |

#### 출하/물류 영역

| # | KR↔VN 차이 | 출처 | D09 반영 | 상태 |
|---|-----------|------|---------|------|
| 6 | **KR=직접출하 vs VN=3자무역(ON BEHALF OF SOLTO, Switched B/L)** | S04 §1.2, §3 | Screen 06/07: shipment.on_behalf_of, bl_type | ✅ |
| 7 | **KR인보이스=K코드 vs VN인보이스=V코드 vs 국내=G코드** | S04 §2 | Screen 07: invoice_type 자동 결정 | ✅ |
| 8 | **VN 부킹: Booking request = 허브 (9개 파일 연결)** | VNS-001, VNS-006 | Screen 06: 자동 부킹 기능 | ✅ |
| 9 | **VN CUT OFF 상세 (시간까지: 11AM MON)** | VNS-017 | Screen 06: shipping_schedules.cutoff_time | ✅ |
| 10 | **VN 포워더 25개 (FV/MP 기본)** | VNS-017 | D04: forwarder_details, Screen 06 | ✅ |
| 11 | **VN 패킹: Patrick(FULIN) 담당** | VNS-013 | Screen 06: 패킹 단계 FULIN 연동 | ✅ |
| 12 | **VN Account≠Consignee (D'LUXE HK청구, DLX BAGS PH인도)** | VNS-015 | D04: shipments.account_bp_id ≠ sp_id | ✅ |
| 13 | **KR 법인=SOLTO INDUSTRIES vs 국내=솔토인더스트리스(개인)** | S01 §6, INT-001 | D04: solto_entities.routing_rule 자동 결정 | ✅ |

#### 정산 영역

| # | KR↔VN 차이 | 출처 | D09 반영 | 상태 |
|---|-----------|------|---------|------|
| 14 | **KR B&S: KRW매입+USD매출 vs VN B&S: USD매입+USD매출 (라벨 역전)** | S05 §1.1~1.2 | Screen 08: bs_region 필드 + 통화 자동 적용 | ✅ |
| 15 | **VN B&S: Eric 담당 → 브랜드별 별도 시트** | VNF-002 | Screen 08: 브랜드 필터 | ✅ |
| 16 | **VN→KR 내부비용: Debit Note 3종 (DTP샘플/DTP벌크/디자인)** | VND-004/005/007 | D04: debit_notes 테이블 존재 | ⚠️ **Screen 미설계** |
| 17 | **VN→KR 리컬러 비용** | VNP-007 | Screen 14: 리컬러 비용 필드 | ✅ |
| 18 | **FULIN 양방향 거래 (전사지 매출 + PVC 매입 동시)** | S05 §3 | D04: receivables + payables 양쪽 | ✅ |
| 19 | **MISA 연동 (VN 회계 시스템, trial)** | VNF-003, S07 §5 | D05: 외부연동 계획 | ⚠️ **Screen 미설계** |

#### 생산/품질 영역

| # | KR↔VN 차이 | 출처 | D09 반영 | 상태 |
|---|-----------|------|---------|------|
| 20 | **KR 공장(유성/씨원/CNS) 델타/스냅샷 방식 차이** | S03 §1.1 | Screen 05: factory_id 기반 오더리스트 | ✅ |
| 21 | **VN FULIN 검사 daily update (Selena, VNP-009)** | S03 §2.2, S06 §3 | Screen 12: inspector_type='FULIN_DAILY' | ✅ |
| 22 | **KR 테스트=SGS 필수(자체랩 없음) vs VN=FULIN 자체 가능** | S06 §2.1, INT-002 | Screen 12: test_lab 구분 | ✅ |
| 23 | **VN PDT Following (16,346컬럼 — 엑셀 한계!)** | VNP-008, S07 §5.2 | — | 🔴 **Screen 미설계** |
| 24 | **VN Backing 재고 관리 (Selena, 938행)** | VNP-018, S03 §2.1 | Screen 14 하위로 관리 가능 | ⚠️ **별도 화면 필요** |
| 25 | **VN DTP 잉크 7색 관리 (Machine 1/3/6/7)** | VND-001, S03 §3.4a | — | 🔴 **Screen 미설계** |
| 26 | **VN DTP 벌크 수량 추적** | VND-006 | — | 🔴 **Screen 미설계** |
| 27 | **VN DTP 폐기물 관리 (ESG)** | VND-008 | — | 🔴 **Screen 미설계** |

#### 개발 영역

| # | KR↔VN 차이 | 출처 | D09 반영 | 상태 |
|---|-----------|------|---------|------|
| 28 | **Coach 개발 = VN Dev팀 (Sam/Jasmine/Bella)** | S06 §1.2, VNV-000 | Screen 11: Coach 트라이얼 VN 담당자 | ✅ |
| 29 | **VN STD Card 배포 (done/hold 관리, Henry)** | VNP-012 | Screen 11: Coach 전용 STD 상태 | ✅ |
| 30 | **VN 컬러 스탠다드 입력 (Jasmine, 1,744행)** | VNV-010 | — | ⚠️ 마스터 관리에 포함 가능 |

#### 전사지 영역

| # | KR↔VN 차이 | 출처 | D09 반영 | 상태 |
|---|-----------|------|---------|------|
| 31 | **KR Erica 전사지 인보이스 → VN Jamie 필름 관리** | VNP-005, S03 §3 | — | 🔴 **Screen 미설계** |
| 32 | **전사지 5종 수량 (Connie/Reservation/RMPO/발주/Blanket)** | SHP-011, INT-005 | — | 🔴 **Screen 미설계** |
| 33 | **전사지 0코드 인보이스 (ST-26-0###)** | COD-010, S04 §2 | Screen 07: invoice_type='ZERO' | ✅ |

---

### 🔴 누락 발견 종합: VN 전용 화면 6개 필요

| # | 누락 화면 | 출처 | 담당 역할 | 우선순위 |
|---|---------|------|---------|---------|
| **N1** | **전사지 관리** (5종 수량 + KR↔VN 이송 + 0코드 인보이스) | S03 §3, SHP-011, VNP-005, INT-005 | R04(Erica), R10(Jamie) | ★★★ |
| **N2** | **PDT Following** (VN 품질 관리 허브, 16,346컬→DB) | VNP-008, S07 §5.2 | R11(Selena) | ★★★ |
| **N3** | **DTP/잉크 관리** (7색 주간 재고 + 인쇄기 4대 + 벌크 추적) | VND-001~006, S03 §3.4a | R13(VN Design) | ★★ |
| **N4** | **Backing 재고** (FULIN backing 938행 + 입고 예측) | VNP-018, S03 §2.1 | R11(Selena) | ★★ |
| **N5** | **Debit Note 관리** (VN→KR 내부비용 DTP샘플/벌크/디자인/리컬러) | VND-004/005/007, S05 §5 | R13(VN Design), R15(Eric) | ★★ |
| **N6** | **DTP 폐기물** (ESG 데이터 월간 관리) | VND-008, S06 §4.1b | R13(VN Design) | ★ |

**→ 기존 Screen 01~20에 추가로 6개 VN 전용 화면이 필요합니다.**

이 6개를 반영하면 총 **Screen 01~26** (기존 20 + VN 전용 6).

---

## 누락 화면 N1~N6 스펙

### N1: 전사지 관리 (`/production/film`)

```
┌── 전사지 관리 ─────────────────────────────────────────────────────────┐
│                                                                         │
│  ┌── 5종 수량 현황 (SHP-011) ───────────────────────────────────────┐ │
│  │ 아이템     │Connie│Reserv│RMPO │발주량│Blanket│KR재고│VN재고│부족│ │
│  │ T-79788-88 │ 3000 │ 2500 │ 2000│ 1800│  500  │ 200 │ 1000│ 800│ │
│  │ T-84866-88 │ 1500 │ 1200 │ 1000│  800│  200  │ 100 │  500│ 300│ │
│  │                                                                   │ │
│  │ ※ Connie = 코치 본사 필요량 | Reservation = 바이어 예약           │ │
│  │ ※ RMPO = 확정 발주 | 발주량 = 선우테크에 발주 | Blanket = 예약   │ │
│  └───────────────────────────────────────────────────────────────────┘ │
│                                                                         │
│  ┌── 전사지 이송 현황 ──────────────────────────────────────────────┐ │
│  │ 발주일 │ 아이템 │ 수량 │ 목적지 │ 추적번호 │ 상태 │ Erica INV │ │
│  │ 04/10 │T-79788│ 400M│ VN    │10005218│배송중│ST-26-0220│ │
│  │ 04/12 │T-84866│ 600M│ KR    │10005219│수령  │          │ │
│  │                                                                   │ │
│  │ ※ 복수 CM# 한 발송에 포함 가능 (COD-011)                         │ │
│  │ ※ VN 주 1회, KR 수시 (INT-003)                                   │ │
│  │ ※ 4~5주 전 역산 발주 (INT-003 #23)                               │ │
│  └───────────────────────────────────────────────────────────────────┘ │
│                                                                         │
│  [+ 전사지 발주]  [이송 등록]  [VN Jamie에 전달]  [Excel 내보내기]     │
└─────────────────────────────────────────────────────────────────────────┘
```

**API**: `GET /api/production/film`, `POST /api/production/film/order`, `POST /api/production/film/transfer`

### N2: PDT Following (`/quality/pdt-following`)

```
┌── PDT Following (VN 품질 허브) ────────────────────────────────────────┐
│                                                                         │
│  ※ 현재 엑셀 16,346컬럼 → DB 전환                                     │
│                                                                         │
│  필터: [브랜드▼] [시즌▼] [아이템▼] [상태▼] [담당▼]                     │
│                                                                         │
│  ┌── 테이블 ─────────────────────────────────────────────────────────┐ │
│  │ CMP        │아이템     │컬러  │Script│Film│Backing│PU승인│제출│월계획│ │
│  │ T-79788-P15│Softer1.15│P2588│WITH  │FC01│Grey   │✅    │1st│APR │ │
│  │ T-84866-P17│SigTxt    │P1727│NO    │FC02│Felt   │⏳    │   │MAY │ │
│  │                                                                   │ │
│  │ ※ 날짜별 상태 → DB: pdt_status_log (date, CMP, status) 행 기반   │ │
│  │ ※ VN PDT Selena(R11)만 수정 가능                                 │ │
│  └───────────────────────────────────────────────────────────────────┘ │
│                                                                         │
│  연결: VNP-014(스펙) │ VNP-018(Backing) │ VNP-019(DTP) │ VNP-021(Bulk)│
└─────────────────────────────────────────────────────────────────────────┘
```

**API**: `GET /api/quality/pdt-following`, `PATCH /api/quality/pdt-following/{cmp}`

### N3: DTP/잉크 관리 (`/production/dtp`)

```
┌── DTP/잉크 관리 (VN Design) ───────────────────────────────────────────┐
│                                                                         │
│  ┌── 잉크 재고 현황 (주간) ─────────────────────────────────────────┐ │
│  │ Machine │  C  │  M  │  Y  │  BK │  LC │  LM │  R  │ 합계(box) │ │
│  │ Mach. 1 │0.15 │0.24 │0.01 │0.31 │0.09 │0.07 │0.18 │    1.05   │ │
│  │ Mach. 3 │0.33 │0.07 │0.24 │0.24 │0.12 │0.10 │0.05 │    1.15   │ │
│  │ Mach. 6 │0.39 │0.01 │0.38 │0.37 │0.41 │0.26 │0.45 │    2.27   │ │
│  │ Mach. 7 │0.21 │0.14 │0.12 │0.18 │0.58 │0.24 │0.12 │    1.59   │ │
│  │ total   │  12 │  14 │  15 │  17 │  15 │  16 │  13 │    102    │ │
│  │                                                                   │ │
│  │ ⚠️ Machine 6 M(Magenta) = 0.01box → 발주 필요!                   │ │
│  │ → 알림: 카카오톡 + 인앱 (R13 VN Design)                          │ │
│  └───────────────────────────────────────────────────────────────────┘ │
│                                                                         │
│  ┌── DTP 벌크 수량 (월간) ──────────────────────────────────────────┐ │
│  │ (VND-006 DTP Bulk Tracking)                                       │ │
│  └───────────────────────────────────────────────────────────────────┘ │
│                                                                         │
│  ┌── 폐기물 관리 (ESG) ────────────────────────────────────────────┐  │
│  │ 월 │ 잉크 폐기물(kg) │ 카트리지(개) │ 기타(kg) │ 총량 │          │  │
│  │ 1월│ 12.5            │ 8           │ 3.2     │ 23.7│          │  │
│  │ 2월│ 11.8            │ 7           │ 2.9     │ 21.7│          │  │
│  └──────────────────────────────────────────────────────────────────┘  │
│                                                                         │
│  [잉크 재고 입력]  [발주 요청]  [폐기물 입력]  [Excel 내보내기]         │
└─────────────────────────────────────────────────────────────────────────┘
```

**API**: `GET /api/production/dtp/ink`, `POST /api/production/dtp/ink`, `GET /api/production/dtp/waste`

### N4: Backing 재고 (`/inventory/backing`)

```
┌── Backing 재고 (FULIN) ────────────────────────────────────────────────┐
│                                                                         │
│  ┌── 재고 현황 ─────────────────────────────────────────────────────┐ │
│  │ Backing 아이템 │공급자│현재재고│현재생산│예상잔여│다음LOT│일정    │ │
│  │ Grey (XS7803)  │ABC  │ 500m  │ 200m │ 300m  │ 800m │04/25 │ │
│  │ Felt NW-001    │DEF  │  80m  │   0m │  80m  │ 500m │04/30 │ │
│  │ Canvas CV-002  │GHI  │ 150m  │ 100m │  50m  │ 300m │05/05 │ │
│  │                                                                   │ │
│  │ ⚠️ Felt NW-001 잔여 80m → 부족 가능 (발주 필요)                   │ │
│  └───────────────────────────────────────────────────────────────────┘ │
│                                                                         │
│  ※ 보고 체인: FULIN → VN Selena → KR James                           │
│  [재고 업데이트]  [발주 요청]  [James에게 보고]                         │
└─────────────────────────────────────────────────────────────────────────┘
```

**API**: `GET /api/inventory/backing`, `PATCH /api/inventory/backing/{id}`

### N5: Debit Note 관리 (`/finance/debit-notes`)

```
┌── Debit Note (VN→KR 내부비용) ─────────────────────────────────────────┐
│                                                                         │
│  필터: [유형▼] [기간▼] [상태▼]                                         │
│                                                                         │
│  ┌── 테이블 ─────────────────────────────────────────────────────────┐ │
│  │ 유형      │기간   │청구법인    │금액    │상태  │                   │ │
│  │ DTP 샘플  │2026-03│SKS → SOLTO│$2,340 │ISSUED│                   │ │
│  │ DTP 벌크  │2026-03│SKS → SOLTO│$15,670│DRAFT │                   │ │
│  │ 디자인    │2026-03│SKS → SOLTO│$890   │PAID  │                   │ │
│  │ 리컬러    │2026-02│FULIN→SOLTO│$450   │ISSUED│                   │ │
│  └───────────────────────────────────────────────────────────────────┘ │
│                                                                         │
│  [+ Debit Note 생성]  [Excel 내보내기]                                  │
└─────────────────────────────────────────────────────────────────────────┘
```

**API**: `GET /api/finance/debit-notes`, `POST /api/finance/debit-notes`

### N6: 위 N3 DTP/잉크 관리에 폐기물 탭으로 통합

---

## 이 문서의 출처

| 영역 | 근거 |
|------|------|
| PO 파싱 | D06 §3.2~3.3 (정규화+PO파싱), SRS 10.2~10.3, INT-005(AI 요구) |
| 아이템 정규화 | D01 ItemAlias, D04 item_aliases+token_dictionary, RPT-001 |
| 위클리 반영 | D08 통합 위클리 38필드, D07 필드 매핑 |
| UX 패턴 | Human-in-the-Loop (SRS 10.2.4), 단계별 확인 |
| API 설계 | Next.js Server Actions, Supabase RLS |
| 이상 감지 | D04a anomaly_rules, D06 §3.6 |

---

## 🆕 2026-04-22 INT-010 반영 — 화면 보완 사항

### Screen 03 (통합 위클리) 추가 요구

1. **프리셋 드롭다운** (상단 우측)
   - 팀 기본 / 개인 저장 프리셋 선택
   - "현재 뷰 저장" / "프리셋 편집" 액션

2. **컬럼 설정 대화상자 확장**
   - 가시성 체크박스 + 드래그로 순서 변경
   - "내 커스텀 필드 추가" 섹션 (VN 팀용)

3. **벌크 편집 다이얼로그**
   - 체크박스로 N행 선택 후 "일괄 수정" 버튼 활성화
   - 필드 선택 → 값 입력 → 확인
   - `PATCH /api/weekly/bulk-action` API

4. **단가 기준 행 그룹핑**
   - 같은 PO의 price_source별 복수 행을 시각적으로 묶음
   - parent/children 관계 표시

5. **실출하일 복수 표시**
   - 분할 출고 시 "3/10 외 1건" 형식
   - 클릭 시 출고 상세 팝오버

6. **컬러 유효성 칩**
   - 컬러 셀 옆에 🟢🟡🔴⚪ 칩 표시
   - 호버 시 컨펌일/유효기간 툴팁

### Screen 04 (PI 관리) 추가 요구

1. **여러 PO → 1 PI 병합 발행**
   - PI 생성 위저드 Step 1에서 **동일 SP의 여러 오더 선택 허용**
   - 체크박스 선택 → 병합된 PI 미리보기

2. **단가별 라인 분리**
   - 같은 아이템이어도 price_source가 다르면 PI 라인 분리
   - 예: "MK SIG SM — ML 300m × $5.80" / "MK SIG SM — NEW 1,200m × $7.25"
   - 소계 + 전체 총계 표시

### Screen M1.4 (가격 관리) 강화

기존 가격 관리 화면을 **다차원 단가 관리**로 확장:

- 필터: 아이템 + SP + 브랜드 + price_source (NEW/ML/CARRY_OVER/SURCHARGE) + 유효기간
- 행: 각 단가 조합별 (볼륨 티어 포함)
- 편집: 인라인 또는 모달
- 이력: `price_list_items` 변경 이력 조회

### Screen 05 (STPO 발주) 추가 요구

1. **ML 부족 10m 규칙 알림**
   - ML 조회 결과 부족량 표시
   - ≤ 10m: "바이어 협의 제안" 알림
   - > 10m: "추가 생산 발주 필요" 알림 + STPO 자동 계산

### 신규 화면: 컬러 유효성 대시보드

- 만료 임박 컬러 목록 (D-30 이내)
- 만료된 컬러 + 해당 컬러로 진행 중인 오더 경고
- 바이어별 / 시즌별 컨펌 현황

---

**출처**: INT-010 전체

---

## 🆕 2026-04-22 인증·프로필·i18n 화면 보완

### Screen 16 (사용자 관리) 보강

| 추가 기능 | 설명 |
|---------|------|
| **승인/거절** | 가입 대기 사용자 → 역할/부서/거절사유 입력 → APPROVED/REJECTED |
| **활성/비활성** | `is_active` 토글. 비활성 시 사유 입력 (퇴사/휴직 등) |
| **MFA 강제** | 사용자별 `mfa_required` 토글 + 시스템 전역 정책 (전체/역할별) |
| **MFA 초기화** | 관리자가 사용자 MFA를 초기화 (디바이스 분실 시) |
| **비밀번호 강제 재설정** | 관리자 → 임시 비밀번호 발급 메일 |
| **이력 조회** | `user_audit_events` 기반 가입/승인/MFA/로그인 이력 |

탭: `활성` / `승인 대기` / `거절됨` / `비활성(퇴사)`

### Screen 20 (언어 관리) 보강

- 4개 언어: ko / en / vi / **zh_cn(간체 중국어 추가)**
- **default 언어를 영어(en)로 변경** (CEO 요구)
- 미번역 키 → 영어 자동 폴백
- `system_settings.default_locale`로 관리자가 변경 가능

### Screen 21 (신규): 비밀번호 찾기

URL: `/forgot-password`, `/reset-password?token={uuid}`

```
┌── 비밀번호 찾기 ──────────────────────────────┐
│  이메일을 입력하세요. 재설정 링크를 보내드립니다.│
│  [_____________________________]              │
│                          [재설정 링크 보내기] │
└─────────────────────────────────────────────┘

(이메일 수신 → 링크 클릭 → /reset-password)

┌── 비밀번호 재설정 ────────────────────────────┐
│  새 비밀번호: [________]                      │
│  확인:       [________]                      │
│                                [재설정]       │
└─────────────────────────────────────────────┘
```

API:
- `POST /api/auth/forgot-password` { email } → password_reset_tokens 생성 + 이메일 발송
- `POST /api/auth/reset-password` { token, new_password } → 검증 + 비밀번호 변경 + 토큰 used_at

### Screen 22 (신규): 2차 인증 (MFA)

URL: `/mfa/setup`, `/mfa/verify`

**최초 등록 (`/mfa/setup`)**:
```
┌── 2차 인증 설정 ──────────────────────────────┐
│  Authenticator 앱에서 QR 코드를 스캔하세요.    │
│                                              │
│  [QR 코드 이미지]                             │
│                                              │
│  또는 수동 키 입력: ABCD-EFGH-IJKL-MNOP        │
│                                              │
│  생성된 6자리 코드: [______]                  │
│                              [인증 완료]      │
│                                              │
│  복구 코드 8개 (안전한 곳에 보관):              │
│  • 12345-67890  • ...                        │
└─────────────────────────────────────────────┘
```

**로그인 시 검증 (`/mfa/verify`)**:
- 비밀번호 인증 후 MFA 활성 사용자는 6자리 코드 입력 화면
- 복구 코드 사용 옵션

**관리자 강제**:
- 미등록 사용자가 로그인 시 → `mfa_required` 또는 시스템 전역 정책이 true이면 → `/mfa/setup`으로 강제 리다이렉트
- 등록 완료까지 다른 화면 접근 차단

API:
- `POST /api/auth/mfa/enroll` → secret + QR + backup_codes 생성
- `POST /api/auth/mfa/verify-enrollment` { code } → mfa_enabled=true
- `POST /api/auth/mfa/verify` { code | backup_code } → 로그인 통과
- `POST /api/auth/mfa/disable` (본인 + 관리자) → mfa_enabled=false

### Screen 23 (신규): 내 프로필

URL: `/profile`

```
┌── 내 프로필 ─────────────────────────────────────────┐
│  ┌────┐                                              │
│  │ 사진│  이름: [홍길동           ]                  │
│  │   │  이메일: hong@solto.biz (변경 불가)          │
│  └────┘  역할: MK 오더 매니저 (관리자만 변경)         │
│  [업로드]  부서: MK 오더팀 (관리자만 변경)           │
│           직무: [Senior Order Manager]               │
│           전화: [+82 10-1234-5678]                   │
│           위치: [● KR  ○ VN]                         │
│                                       [저장]         │
├──────────────────────────────────────────────────────┤
│  [언어 설정]    한국어 / English / Tiếng Việt / 中文 │
│  [알림 설정]    이메일 ✓  앱 ✓  카카오톡 ✗          │
│  [비밀번호 변경]                                     │
│  [2차 인증]    현재: 활성/비활성  [설정/해제]        │
└──────────────────────────────────────────────────────┘
```

탭 또는 좌측 네비게이션:
- 기본 정보
- 언어 설정 (4개 언어 선택)
- 알림 설정 (채널별)
- 비밀번호 변경
- 2차 인증

API:
- `PATCH /api/profile` { display_name, phone, job_title, location, locale, ... }
- `POST /api/profile/avatar` (FormData)
- `POST /api/profile/change-password` { current, new }

---

## 🆕 2026-04-27 MFA 듀얼 방식 (TOTP + Email OTP) 화면 보완

### 배경
- 모든 사용자에게 `mfa_email_enabled = true` (D04 §11 참조) — Email은 디폴트
- TOTP는 옵션 (인증기 앱 보유 시 추가 설정)
- 첫 로그인 시 onboarding 게이트 (`/mfa/setup`) → 이후 로그인은 `/mfa/verify`만

### Screen 22 (개정): `/mfa/setup` — 첫 로그인 MFA 초기 설정

**진입 조건**: middleware가 `mfa_setup_completed_at IS NULL` 사용자를 강제 리다이렉트.

**Step 1: Choose**
```
┌── 2차 인증 설정 ─────────────────────────────────────┐
│   🛡️  Set up two-factor authentication             │
│  이메일 인증은 기본 활성화되어 있습니다. 추가로...    │
│                                                      │
│  ┌─────────────────────────────────────────────┐   │
│  │ ☑ ✉ 이메일 코드 (체크됨, 비활성)            │   │
│  │   ✓ 디폴트 · 항상 활성                      │   │
│  └─────────────────────────────────────────────┘   │
│  ┌─────────────────────────────────────────────┐   │
│  │ ☐ 🔑 인증기 앱 (TOTP) — 선택사항            │   │
│  └─────────────────────────────────────────────┘   │
│              [          다음          ]              │
└──────────────────────────────────────────────────────┘
```

**Step 2-A (OTP 미선택)**: Email 코드 즉시 발송 → 입력 검증
- `requestEmailOtpForLogin()` → Supabase `signInWithOtp` 호출 → 이메일 발송
- 카운트다운: `✓ 코드 발송됨 · 9:32 남음` (10분 TTL, 매초 갱신)
- 6자리 입력 → `verifyMfa({method:'EMAIL'})` → `markMfaSetupCompleted()` → 대시보드

**Step 2-B (OTP 선택)**: TOTP 등록 플로우
- `enrollTotp()` → QR + 시크릿 자동 발급
- 1·2·3단계 안내 (앱 설치 / 스캔 / 코드 입력)
- 6자리 입력 → `verifyTotpEnrollment()` → 백업코드 화면 → `markMfaSetupCompleted()` → 대시보드

**Step 3 (OTP만 해당): Backup**
- 10개 백업 코드 표시 (`XXXX-XXXX` hex)
- 복사 버튼 + 경고 ("기기 분실 시 필요")
- [확인] → 대시보드

**API**:
- `enrollTotp() → {secret, otpauthUrl, qrDataUrl}`
- `verifyTotpEnrollment(code) → {backupCodes: string[10]}`
- `requestEmailOtpForLogin() → null`
- `verifyMfa({method, code}) → null` (mfa_verified 쿠키 발급)
- `markMfaSetupCompleted() → null` (mfa_setup_completed_at = NOW())

### Screen 22b (개정): `/mfa/verify` — 로그인 MFA 검증

**진입 조건**: setup_completed = true && `solto.mfa_verified` 쿠키 없음.

```
┌── 2차 인증이 필요합니다 ─────────────────────────────┐
│   🛡️                                                │
│  ┌──────────────┬──────────────┐                    │
│  │ ✉ 이메일     │ 🔑 OTP        │  ← 탭                │
│  └──────────────┴──────────────┘                    │
│                                                      │
│  [이메일 탭]                                          │
│   📧 등록된 이메일로 6자리 코드 발송                  │
│              [ 이메일로 코드 받기 ]                   │
│   (발송 후) ✓ 코드 발송됨 · 8:54 남음                │
│              코드 재전송                              │
│                                                      │
│  [OTP 탭 — 등록자]                                    │
│   인증기 앱에 표시된 6자리 코드 입력                  │
│                                                      │
│  [OTP 탭 — 미등록자]  ← 인라인 등록 가능              │
│   1. 인증기 앱 설치 / 2. QR 스캔 / 3. 코드 입력       │
│   [ QR 코드 ]                                        │
│                                                      │
│   [ 6 - d i g i t  ]                                 │
│              [    확인    ]   또는 [등록하고 로그인]│
│   기기를 잃어버리셨나요? 복구 코드 사용                │
│   ─────────────────                                  │
│              로그아웃                                 │
└──────────────────────────────────────────────────────┘
```

**탭 표시 규칙**:
- 등록된 방식만 탭으로 보임 (대부분 사용자: Email 1개. OTP 등록자: 둘 다)
- 시스템 정책 `mfa.allowed_methods`로 탭 제한 가능 (`["TOTP"]` 또는 `["EMAIL"]`만)

**OTP 탭 — 미등록자 인라인 등록**:
- `enrollTotp()` 자동 호출 → QR 표시
- 첫 6자리 코드 입력 시 `verifyTotpEnrollment` → 등록 + 즉시 로그인 + 백업 코드
- 버튼 라벨: "등록하고 로그인"

**백업 코드 옵션**:
- OTP 등록자만 사용 가능 (TOTP의 폴백)
- 작은 텍스트 링크 "기기를 잃어버리셨나요? 복구 코드 사용"
- 입력 모드 전환 (8~12자리, `XXXX-XXXX`)
- 사용된 코드는 즉시 폐기

**검증 후**: `setVerifiedCookie()` → `solto.mfa_verified` (httpOnly, 세션 쿠키) → `redirect` 쿼리 또는 `/`.

**API**:
- `getMyMfaStatus() → {enrolled: MfaMethod[], allowedMethods: MfaMethod[], backupCodesRemaining: number}`
- `verifyMfa({method: 'EMAIL'|'TOTP'|'BACKUP', code}) → null`

### Screen 22c (신규): `/auth/callback` — 매직링크 콜백

**용도**: 이메일에 포함된 매직링크 (`{{ .ConfirmationURL }}`) 클릭 시 진입. OTP 코드 입력의 대체 수단.

**플로우**:
```
이메일 매직링크 클릭
  → ${SITE_URL}/auth/callback?token_hash=...&type=magiclink
  → supabase.auth.verifyOtp({token_hash, type})
  → user_profiles.is_active 확인
  → solto.mfa_verified 쿠키 발급
  → 감사 이벤트 (MFA_VERIFIED, method=magiclink)
  → /로 리다이렉트
```

**환경변수**:
- `NEXT_PUBLIC_SITE_URL`: 프로덕션 도메인 (Vercel) — 미설정 시 요청 origin 폴백
- Supabase `uri_allow_list`: `${SITE_URL}/auth/callback` 화이트리스트 필수
- Supabase `site_url`: 프로덕션 도메인

**보안**:
- 콜백은 PUBLIC_PATHS — 미인증자도 접근 가능 (verifyOtp가 자체 검증)
- token_hash 만료/위조 → `/login?error=callback`
- 비활성 사용자 → `/pending`

### Screen 23 (개정): `/profile` MFA 섹션

```
┌── 2차 인증 ───────────────────────────────────────┐
│  🛡️  계정 보안을 강화합니다                       │
│  ⚠ 관리자 강제 — 최소 한 가지는 유지 필요          │
│                                                    │
│  ┌────────────────────────────────────────────┐  │
│  │ ✉ 이메일 코드  ✓                           │  │
│  │              디폴트 · 항상 활성             │  │
│  └────────────────────────────────────────────┘  │
│  ┌────────────────────────────────────────────┐  │
│  │ 🔑 인증기 앱 (TOTP)         [활성화]        │  │
│  └────────────────────────────────────────────┘  │
│                                                    │
│  복구 코드 (TOTP 등록자만)                         │
│  🔒 7개 남음                          [재생성]    │
└────────────────────────────────────────────────────┘
```

- Email은 비활성화 불가 (`disableMfaMethod('EMAIL')` → `FORBIDDEN`)
- TOTP 활성화 → `/mfa/setup`으로 이동
- 비활성화 → 비밀번호 재확인 후 `mfa_totp_enabled=false`, `mfa_secret=null`, `mfa_backup_codes=null`
- 백업 코드 재생성 → 현재 TOTP 코드 입력 → 새 10개 발급

### Screen 16 (보완): `/admin/users` MFA 컬럼

각 사용자 행:
- 🛡️✓ 활성화됨 / 🛡️✗ 미설정
- 인디케이터: `T` (TOTP), `E` (Email) 뱃지
- `required` 라벨 (`mfa_required=true`)

액션:
- MFA 강제 토글
- MFA 초기화 (분실/리셋 — 모든 mfa_* 컬럼 NULL/false)
- 시스템 정책 모달 (`mfa.required_for_all`, `mfa.required_for_roles`, `mfa.allowed_methods`)

---

## 🆕 2026-04-27 i18n DB-as-Source-of-Truth 화면 보완

### Screen 20 (개정): `/admin/i18n` — 실제 CRUD

기존 mock에서 **DB 연동 + 실시간 편집**으로 전환 (D04 §12 참조).

```
┌── 언어 관리 ────────────────────────────────────────┐
│  Coverage: 🇺🇸 100% (1014/1014)  🇰🇷 100% (1014/1014)│
│              🇻🇳 32% (327/1014)  🇨🇳 28% (284/1014)  │
│                                                      │
│  [ 검색: auth.mfa_      ]  [모든 네임스페이스 ▼]     │
│             [ + 키 추가 ]  [ 캐시 초기화 ]  [저장(3)] │
│                                                      │
│  ┌─ 키 ─────────────┬─ ns ─┬─ 🇺🇸 ──┬─ 🇰🇷 ─┬─ 🇻🇳 ─┬─ 🇨🇳 ─┐│
│  │ auth.mfa_code    │ auth │ Code   │ 인증.. │       │       ││
│  │ auth.mfa_email_..│ auth │ Email..│ 이메일.│       │       ││
│  │ ...              │      │        │        │       │       ││
│  └──────────────────┴──────┴────────┴────────┴───────┴───────┘│
└──────────────────────────────────────────────────────┘
```

**기능**:
- 인라인 편집 (셀 클릭 → 입력 → 저장 시 노란색 dirty 표시)
- 일괄 저장 (`bulkUpsertTerms` Server Action) → `bumpI18nVersion()` + `revalidatePath('/', 'layout')`
- 새 키 추가 모달 (term_key, namespace, ko/en/vi/zh_cn, description)
- 키 삭제 (휴지통 아이콘) — 사용 중인 키는 fallback chain에 의해 영문으로 대체
- 캐시 초기화 버튼 — 5분 TTL을 즉시 무효화
- 네임스페이스 필터 + 키/값 검색
- Coverage 표시 (각 언어별 채워진 비율)

**시드 정책**:
- 개발자가 `apps/web/src/messages/{en,ko,vi,zh_cn}.json`에 키 추가 → `node scripts/seed-i18n.mjs --mode=fill`
- `--mode=fill` (안전): 신규 키만 INSERT, 기존 admin 편집은 보존
- `--mode=overwrite` (위험): JSON 값으로 모든 행 덮어쓰기

**Supabase JS 1000행 제한 주의**: `loadFromDb`와 시드 스크립트 둘 다 `.range()` 페이지네이션 필수. 1000개 초과 키 발생 시 silently 누락됨.

**약어 정책**: `PO`, `SP`, `PI`, `B&S`, `STPO`, `ML`, `NC`, `DTP`, `FDS`, `K/V/G/0`, `FULIN`, `MK`, `Coach`, `KS` 등 업무 용어는 모든 언어에서 동일하게 영문 유지 (글로벌 운영팀 공통 용어).

### Sidebar (보완): 시스템 관리 그룹

기존 D09 §1 라인 89에서 "i18n 사이드바 제거 (Phase 2+)"로 표기됐으나, 관리자 운영 편의를 위해 **사이드바에 노출**:

```
시스템 관리
├── 코드 관리 (admin/codes)
├── 사용자 관리 (admin/users)
└── 언어 관리 (admin/i18n)  ← 추가됨
```

### Header (보완): 언어 스위처

헤더의 프로필 dropdown 안에 4개 국기 버튼 (🇺🇸 🇰🇷 🇻🇳 🇨🇳). 클릭 시 `setLocale` Server Action 호출 → 쿠키 + `user_profiles.locale` 동기화 → `router.refresh()`.

### Breadcrumb (보완): i18n 통합

URL 경로 → 번역 키 매핑 (`/weekly` → `weekly.title`, `/po` → `po.title`, ...). 동적 세그먼트는 `{parent} {detail_suffix}` 형식 (예: "PO 관리 상세").

### 모든 페이지 (보완): 변환 완료

D08/D09에 정의된 25개 화면 + 인증 6개 + 관리자 3개 + 프로필 3개 = **약 37개 라우트**의 모든 표시 텍스트(타이틀, 라벨, 컬럼 헤더, 버튼, 빈 상태, 에러 메시지) 번역 키로 변환. 데이터 값(SP명, 아이템명 등)은 변환하지 않음.


---

## 🆕 2026-04-28 D04c 반영 — 개발/품질 신규 화면 4종

> **배경**: 1차 raw 역검증(IMPL01-verification.md)에서 발견된 누락분 — STD list 시스템(MKD-006), 개발차트(MKD-008), VN PDT(VNP-008)은 각각 **위클리의 상류**에 위치하지만 D09에 화면이 없었다. 마이그레이션 17(D04c__supplement-v2)로 테이블이 추가되었으므로, 화면 스펙도 동시에 등록.

### Screen 24 (신규): `/development/fds` — FDS 마스터 입력
**역할**: 개발팀(R03), MK NY(R17 읽기) | **상류 of**: 위클리 단가, PI 발행, STPO

```
┌── FDS (Fabric Detail Sheet) ────────────────────────────────────┐
│  [+ 신규]  필터: [브랜드 ▼] [시즌 ▼] [상태 ▼]   [검색...]        │
│                                                                  │
│  fds_id │아이템      │컬러   │mill │width │weight│CNF$│STD?│상태│
│  F-0001 │MK SIG SM   │BROWN  │xx   │54"   │280g  │7.25│✅ │APPR│
│  F-0002 │MK SAFFIANO │NAVY   │yy   │54"   │320g  │6.10│⚠️ │PEND│
└──────────────────────────────────────────────────────────────────┘
[Side panel — FDS 상세 (40+필드)]
  Fabric specs: backing/face_construction/coating/yarn_count
  Color: lab_dip_id, mill_lot, base_price (Coach 5단)
  Pricing: factory_price + base_price + tooling + surcharge → final_cnf
  STD link: color_standards.std_id (있으면 ✅, 없으면 ⚠️)
  파일: 도안 PDF, 스왓치 이미지
[액션] 저장 / STD 발송 트리거 / 단가 잠금
```

**API**: `getFdsList`, `upsertFds`, `linkFdsToColorStd`, `lockFdsPrice`
**테이블**: `fabric_detail_sheets`(D04 §6.4), `fds_cnf_prices`, `color_standards`
**연동**: `getActivePrice()` 1순위 → FDS final_cnf, 2순위 → master/prices

### Screen 25 (신규): `/development/std-list` — 컬러 STD 통합 뷰
**역할**: 개발팀(R03), MK 오더팀(R01 읽기) | **출처**: MKD-006 (15시트 9000+ rows, **2026-05-12 14컬럼 정정**)

```
┌── MK STD List ──────────────────────────────────────────────────┐
│  탭: [전체] [PENDING] [APPROVED] [REJECTED] [⚠️ 4년 만료] [Carry-Over]│
│  필터: [시즌 ▼] [Mill ▼] [Variant ▼] [Source 5계통 ▼]            │
│                                                                  │
│  Date│SEASON│ITEM NAME       │COLOR     │Submit│APV   │Trial#       │APV scan│APV swatch│MILL│★공장전달│★Extra cutting│★추가코멘트│★STD 위치│
│  2/6 │FA'26 │MK SIG MD       │MAROON/LT │ 2/3 │ 2/6 │1st trial    │       │   o     │ YS │2/6 YS전달 오경배 차장님 경동│2/25 MK발송(M(10))│           │MK SIG STD 6-40│
│  2/10│FA'26 │SOLID PEBBLE PVC│DENIM     │ 2/6 │ 2/10│2nd carry-over│      │   o     │ C1 │2/10 C1전달 홍성일 이사님 경동│2/25 MK발송(M(10))│           │SOLID 1-23     │
└──────────────────────────────────────────────────────────────────┘
4년 만료(too_old): approval_date < now() - interval '4 years' 인 행 회색 + ⚠️
Carry-Over: status='CARRY_OVER' 또는 trial# 에 "for carry-over" 포함
Variant 그룹: same_face_as 필드로 base ↔ variant 1:N 표시
```

**★ 2026-05-12 14컬럼 정정** (MKD-006 §8a):
1. DATE / 2. SEASON / 3. ITEM NAME / 4. COLOR / 5. Submit date / 6. Approval date /
7. Trial # / 8. Approval Code / 9. Approval Swatch / 10. MILL /
**11. 스탠다드 공장전달** (`factory_delivery_log`) /
**12. Extra cutting 발송현황** (`extra_cutting_history` JSONB) /
**13. 추가컨펌 코멘트** (`additional_approval_comment`) /
**14. STD 위치** (`std_storage_code`)

**API**: `getColorStandards(filters)`, `upsertColorStd`, `markFactoryDispatched`, `getExpiringStdsCount`, `appendExtraCutting`, `setStdStorageCode`
**테이블**: `color_standards`(D04c — 4컬럼 추가 보강)
**알림**: 만료 임박(D-90) 시 `notifications` insert (개발팀 + 해당 SP 담당)
**STD Card 배포 (VNP-012)**: 본 화면이 아니라 **Screen 11(/development/trials) 내 Coach 전용 STD 상태 sub-view**에 위치 (D09 §3217)

### Screen 26 (신규): `/development/dev-chart` — 시즌별 개발차트
**역할**: 개발팀(R03) | **출처**: MKD-008/009/012, S06 §6a (2026-05-12 재정정)

> ★★★ **2026-05-12 보강**: 본 화면은 **MK 개발 워크플로우의 메인 진입점**. 카테고리 그룹핑 / 4단계 색상 행 / MK Comment AI Inbox sub-view 추가.

```
┌── 개발차트 — SP'27 MK HANDBAG ──────────────────────────────────┐
│  [+ 신규] [시즌 ▼ SP27] [브랜드 ▼ MK] [상태 ▼]                   │
│  [📥 MK Comment Inbox (3건 미처리)]    ← ★ 신규 sub-view 진입     │
│                                                                  │
│  📊 KPI 박스: OUTLET 0 / MAINLINE 8 / AW 0 / CDLOD 0 / DROP 1   │
│                                                                  │
│  ─── PRINTED ─── (카테고리 섹션 헤더)                            │
│  dev_id│요청일│Requester│ITEM NAME      │COLOR     │COMMENTS    │
│  D-001 │1/23 │Christii │PRIDE MK SIG PVC│PRIDE MULTI│2ND : 3/6  │  🟡SENT
│  D-005 │1/26 │Christii │PRINTED MK...   │NATURAL    │1ST : 2/6  │  🟢APV
│                                                                  │
│  ─── MK SIG CENTER STRIPE GRADIENT ─── (다음 섹션)               │
│  D-010 │2/2  │TW       │MK SIG STRIPE.. │BROWN      │PROTO      │  🟣PEND
│                                                                  │
│  ─── JET SET GIRLS TEA TRIP _ FTW ───                            │
│  D-015 │1/29 │HQ(EVA)  │JET SET GIRLS.. │VANILLA    │MKT        │  🟢APV
└──────────────────────────────────────────────────────────────────┘
Row 색상 = 4단계 status:
  🔴 DROP/HOLD  🟣 PENDING_TRIAL  🟡 SENT_OUT  🟢 APPROVED

[Side panel — Dev 상세]
  Header: requester / FDS link / projection / quality / 도안의뢰 로그
  COLOR STD 다중행 표시 (Pantone refs)
  ARTWORK: "2/24/2026 : CAD sent - APVD 2/25"
  REMARK 타임라인 (스크린샷 5 참조)
  Trials timeline (development_trials):
    1ST [2026-02-25] APPROVED   coach: "Color slightly off, redo"
                                코멘트(KO): "컬러 약간 어긋남, 재작업"  ← AI 자동 번역
    2ND [2026-03-10] PENDING_TRIAL
  내부코멘트 스레드 (color_trial_comments)
  [+ 새 트라이얼 등록]  [→ STD 등록]
```

#### Sub-view: 📥 MK Comment Inbox (★ 2026-05-12 추가)

```
┌── MK Comment Inbox ─────────────────────────────────────────────┐
│  [전체] [미매칭] [매칭됨] [처리완료]   [Gmail 동기화 ▼]           │
│                                                                  │
│  📧 From: Tiffany R. <...@mk.com>      Received: 2026-05-12 14:23│
│  Subject: SP'27 PRIDE MK SIG - 2nd trial review                 │
│  AI 매칭: D-001 (PRIDE MK SIG PVC / PRIDE MULTI) 신뢰도 0.92    │
│  분류: APPROVED_WITH_COMMENTS                                    │
│  ┌────────────────────────────────────────────┐                 │
│  │ Base = OK, Tonal Dots = too dark, needs    │                 │
│  │ to be lighter. Optic White = OK.           │                 │
│  └────────────────────────────────────────────┘                 │
│  한국어 요약: "베이스/옵틱화이트 승인. 톤도트 너무 어두움 → 밝게 │
│  수정 필요"                                                       │
│  [✓ 자동 반영] [수정] [매칭 변경]                                 │
└──────────────────────────────────────────────────────────────────┘
```

**API**:
- `getDevCharts(season, brand, category)` — category 그룹핑 지원
- `upsertDevChart`, `addTrial`, `promoteToColorStd`
- `getMkCommentInbox(filter)` — Gmail 동기화된 메일 큐
- `parseMkCommentEmail(email_id)` — AI 파싱
- `applyMkCommentToTrial(email_id, dev_id, override_fields?)` — 트랜잭션 자동 반영

**테이블**: `development_charts`, `development_trials`, `color_standards`, `mk_comment_inbox`(신규)

**AI**: D06 §3.5 흐름 (Gmail 인입 → 자동 파싱 → development_trials 자동 INSERT + development_charts.status 갱신 + color_standards.mk_ny_comment_ko 갱신 + 다음 차수 자동 슬롯 + 알림)

**렌더링 요구**:
- 카테고리 섹션 헤더 (`category` 컬럼 기준 그룹핑) — MKD-012/스크린샷 4
- 4단계 색상 행 (`status` 매핑)
- 우측 상단 KPI 박스 (OUTLET/MAINLINE/AW/CDLOD/DROP 카운트) — MKD-012 PDF 풀스캔
- 도안의뢰 / REMARK / FILM 진행 컬럼 (스크린샷 5)

**알림**: trial 등록 시 R03(James), R10(Jamie)에 발송 (D06 §3.5)

### Screen 27 (신규): `/quality/pdt-following` — VN PDT 추적
**역할**: VN PDT팀(R09~11), VN Design(R13) | **출처**: VNP-008 (16,346 컬럼 엑셀 한계)

```
┌── PDT Following ────────────────────────────────────────────────┐
│  필터: [PU 승인 ▼] [Type RP ▼] [월 plan ▼]    [검색 CMP/CM코드] │
│                                                                  │
│  CMP        │CM코드│설명         │P코드│두께 │PU승인│TypeRP│월   │
│  CM01-P05   │CM01  │BLACK GLOSSY │P05  │0.85 │ ✅  │PU3  │04월 │
│  CM02-P11   │CM02  │NAVY MATTE   │P11  │0.80 │ ⚠️  │PU2  │05월 │
└──────────────────────────────────────────────────────────────────┘
[Side panel] PDT 상세 + 날짜별 상태 로그(pdt_status_log) 차트
  - 16,330+ 날짜 컬럼이었던 엑셀 → 정규화된 row-per-date 로그
  - 대량 import: CSV 업로드 → 자동 unpivot
```

**API**: `getPdtList`, `upsertPdt`, `appendPdtLog`, `importPdtCsv`
**테이블**: `pdt_following`, `pdt_status_log`(D04c)
**중요**: 이 화면이 **시급**한 이유는 VN 측 엑셀이 16,346 컬럼 한계에 도달했기 때문(VNP-008).


---

## 🆕 2026-04-29 결재 시스템 (D11 반영)

> **상세**: [D11__approval-system.md](D11__approval-system.md) §5

### Screen 28 (신규): `/approvals` — 결재 진입점

탭 4종: 내 결재 대기 / 내 합의 대기 / 내가 올린 / 완료. 각 행 클릭 → 슬라이드 패널에 인라인 결재 카드.

### 각 문서 상세 보강 (Screen 05/07/08 + 신규 도메인)

**STPO 상세 / Invoice 상세 / B&S 상세 / Booking 상세 등에 인라인 결재 카드 추가**:

```
┌── 결재 진행 ───────────────────────────────────────┐
│ 단계 N / 총 M                                       │
│ ① 담당  ✅ 시각 [서명]                              │
│ ② 과장  ⏳ 결재 대기                                │
│ ③ 이사  ⚪ 미진행                                   │
│ [본인 차례] ✅ 결재 / ❌ 반려 / ✏️ 코멘트           │
└─────────────────────────────────────────────────────┘
```

기존 단일 status 토글 (DRAFT → ISSUED) 액션은 **결재 시스템 effect_handler가 자동 호출** — 사용자는 결재만 하면 됨. STPO 결재 완료 → ISSUED + 공장 이메일, Invoice 결재 완료 → ISSUED + SP 이메일 + B&S INSERT 등.

### Screen 23 (`/profile`) 보강

- 서명 이미지 업로드/교체 (활성 1장)
- 위임 설정 (출장/휴가 시 대결자 + 기간)
- **내 결재선 프리셋 관리** — 자주 쓰는 결재선을 저장/편집/삭제. 기안 모달에서 1클릭 적용.

### 기안 모달 (각 문서 상세)

"결재 요청" 클릭 시 모달:
1. 프리셋 드롭다운 (내 프리셋 / 회사 GLOBAL 프리셋 / 빈 상태로 시작)
2. 단계 리스트 — [+ 단계 추가] → 조직도 검색 모달에서 사람 선택
3. 단계별 타입 (APPROVE / CONSULT / REFERENCE) 지정 + 순서 드래그
4. (선택) "내 프리셋으로 저장" — 라인 이름 입력
5. [결재 요청] 클릭 → submitApproval(steps[])

**자동 적용 결재선 없음**. 사용자는 매번 자유 선택 또는 프리셋 1클릭.

### Screen 29 (신규): `/admin/approval-lines` — 결재선 템플릿 CRUD

target_type 별 결재선 템플릿 등록. step_no / step_type (APPROVE/CONSULT/REFERENCE) / 역할 또는 사람 지정. is_default 한 개만 (target_type별).

### IMPL02 갭 보완

기존 Screen 05 §5.3, Screen 07 §7.3, Screen 08 §8.5에서 명시했던 "결재 워크플로우 포함" 표현이 단일 status 토글로 구현돼 있었음 — D11로 일괄 대체. 후속 작업 (Phase D-4) 에서 PDF 결재란 자동 합성으로 발주서/인보이스/PL 등에 결재 도장 시각화.

---

## 🆕 2026-04-29 Screen 05 / Screen 07 풀 재설계 (PDF 풀스캔 반영)

> **출처**: D04d__stpo-invoice-rework.md, S03/S04 갱신, IMPL02 갭
> **이전 안 폐기**: 단순 1:1 매핑 폼 → 양식 그대로 재현하는 다중 그룹 + 라인 입력으로 전환

---

### Screen 05 (재설계): `/production/stpo` + `/production/stpo/[po_id]`

#### 5.A 목록 화면

기존 그대로 유지 (KPI + 칸반/테이블 + 필터). 결재 통합으로 `Issue` 버튼 사라짐.

#### 5.B 생성 모달 (재설계)

```
┌── 신규 STPO 발주서 생성 ──────────────────────────────────────────────────────┐
│                                                                                │
│  ◆ 헤더                                                                        │
│  ┌──────────────┬──────────────┬───────────────┬───────────────────────────┐ │
│  │ 공장 *        │ 시즌(EMBOSS)  │ 발행일        │ ATTN (자동, override 가능)  │ │
│  │ [유성 ▼]     │ [TRANS'26]   │ [2026-04-29] │ ⓘ factory.contact에서 자동: │ │
│  │              │              │              │   "조학동 전무님, 조덕호 팀장님"│ │
│  │              │              │              │ [덮어쓰기 입력 _________]   │ │
│  └──────────────┴──────────────┴───────────────┴───────────────────────────┘ │
│                                                                                │
│  ◆ 운송 / 결제 조건                                                            │
│  ┌────────────────┬─────────────────┬──────────────────────────────────────┐ │
│  │ DELIVERY *      │ 결제 조건 (코드)  │ 패킹 (예외만)                          │ │
│  │ [TO BUSAN]     │ [TT_60 ▼]       │ ⓘ 표준 STANDARD EXPORT PACKING       │ │
│  │                │ (code_master)   │ (예외만 입력 ___________)              │ │
│  └────────────────┴─────────────────┴──────────────────────────────────────┘ │
│                                                                                │
│  ◆ 라인 (다중 그룹 + 다중 컬러)                                                 │
│  ┌────────────────────────────────────────────────────────────────────────┐  │
│  │ 그룹 1                                            [그룹 추가] [그룹 삭제] │  │
│  │ 카테고리: [PVC LEATHER ▼]                                                │  │
│  │ 아이템:   [🔍 MK SIG SEMI LUX SM (MK-SIG-SM-12)] (검색 버튼 → 모달)      │  │
│  │ 단가:     [$7.25] INCOTERM [FOB ▼ code_master] 통화 [USD ▼]              │  │
│  │ ┌──────────────────────┬──────────┬──────────┬──────────┬─────┐         │  │
│  │ │ 컬러                  │ 수량 (m) │ Stock(ML)│ 신규 (m) │ 금액 │         │  │
│  │ ├──────────────────────┼──────────┼──────────┼──────────┼─────┤         │  │
│  │ │ [🔍 BROWN]           │  22,308  │     50   │  22,258  │$161K│ [✕]    │  │
│  │ │ [🔍 BLACK]           │   1,083  │      0   │   1,083  │ $7K │ [✕]    │  │
│  │ │ [🔍 VANILLA]         │  17,434  │      0   │  17,434  │$126K│ [✕]    │  │
│  │ │ [+ 컬러 추가]                                                          │  │
│  │ └──────────────────────┴──────────┴──────────┴──────────┴─────┘         │  │
│  └────────────────────────────────────────────────────────────────────────┘  │
│  [+ 그룹 추가]                                                                │
│                                                                                │
│  ◆ REMARKS (자동 채움 + 보강)                                                  │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │ 1) Cuttable / Full width : 139.5cm / 142cm        ← items 마스터 자동  │   │
│  │ 2) Thickness : 1.20mm                              ← items 자동       │   │
│  │ 3) Emboss : MK Pebble Emboss                       ← items 자동       │   │
│  │ 4) Backing : Nonwoven (100% Polyester)             ← items 자동       │   │
│  │ 5) Martindale Abrasion : Grade 4 after 25,000 cycles. ← 수동/마스터    │   │
│  │ 6) [광택 주의                                              ] 🔴 강조  │   │
│  │ [+ 항목 추가]                                                          │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│                                                                                │
│  ◆ COLOR STD                                                                  │
│  ┌──────────────────────────────────────────────────────────────────────┐   │
│  │ ☑ STD 동일 작업 / [STD와 동일하게 작업해주세요]                         │   │
│  │ ☑ NON PHTHALATE 작업 요망                                             │   │
│  └──────────────────────────────────────────────────────────────────────┘   │
│                                                                                │
│  ◆ 합계 미리보기                                                               │
│  TOTAL QTY : 44,323m       TOTAL AMOUNT : US$321,341.75                       │
│                                                                                │
│  ⓘ 결재선은 저장 후 상세 페이지에서 지정합니다.                                │
│                                                                                │
│  [취소]                                                  [임시저장] [생성]    │
└────────────────────────────────────────────────────────────────────────────────┘
```

**아이템 검색 모달** (🔍 클릭 시):
```
┌── 아이템 검색 ────────────────────────────────────────┐
│ 검색: [_____________]  [브랜드 ▼ MK] [Material ▼ PVC]│
│ ─────────────────────────────────────────────────── │
│ MK-SIG-SM   MK SIG SEMI LUX SM  PVC 1.20mm  Active  │
│ MK-SAFF-08  MK SOLTO SAFFIANO 0.8mm  PU 0.80  Active │
│ T-83809-92  COACH SIGCTEXT 0.95mm  PVC 0.95  Active │
└──────────────────────────────────────────────────────┘
```

**컬러 검색 모달**: 위 아이템 선택 후 해당 아이템의 컬러만 → 비슷한 패턴.

#### 5.C 상세 페이지 (재설계)

```
┌── STPO-25-440 [ISSUED] ──────────────────────────────────────────────┐
│  공장: 유성    시즌: TRANS'26    발행일: 2025-12-01                    │
│  ATTN: 조학동 전무님, 조덕호 팀장님                                     │
└─────────────────────────────────────────────────────────────────────────┘

[결재 카드 — D11 ApprovalCard 인라인]
┌─ 결재 진행 [APPROVED] ─────────────────────────────────────────────┐
│ ① Stanley (담당)   ✅ 12-01 14:23  [서명 이미지]                   │
│ ② 김과장          ✅ 12-01 15:01  [서명 이미지]                   │
│ ③ 박이사          ✅ 12-01 16:30  [서명 이미지]                   │
│ ④ 이이사          ✅ 12-01 17:00  [서명 이미지]                   │
└────────────────────────────────────────────────────────────────────┘

KPI: 총 수량 44,323m | 총 금액 $321K | 그룹 1개 | 라인 11개

[탭: 라인 / 사양 / Lots / PDF 미리보기 / 이메일 발송]

━━━━━━━━━━━━━━━━ 라인 탭 ━━━━━━━━━━━━━━━━
그룹 1: PVC LEATHER · MK SIG SEMI LUX SM · TRANS'26 · $7.25 FOB
┌────────────────────┬─────────┬────────┬────────┬─────────┐
│ 컬러                 │ 수량    │ Stock   │ 신규    │ 금액    │
├────────────────────┼─────────┼────────┼────────┼─────────┤
│ BALLET             │   119m  │     0  │   119  │ $862.75 │
│ BLACK              │ 1,083m  │     0  │ 1,083  │$7,851.75│
│ ... (11개 컬러)                                            │
└────────────────────┴─────────┴────────┴────────┴─────────┘

━━━━━━━━━━━━━━━━ 사양 탭 ━━━━━━━━━━━━━━━━
DELIVERY: TO BUSAN
PACKING: STANDARD EXPORT PACKING
PAYMENT: T/T

REMARKS:
  1) Cuttable / Full width : 139.5cm / 142cm
  2) Thickness : 1.20mm
  3) Emboss : MK Pebble Emboss
  4) Backing : Nonwoven (100% Polyester)
  5) Martindale Abrasion : Grade 4 after 25,000 cycles.
  6) 광택 주의 🔴

COLOR STD: STD와 동일하게 작업해주세요. NON PHTHALATE 작업 요망

━━━━━━━━━━━━━━━━ Lots 탭 ━━━━━━━━━━━━━━━━
(VNP-004 STOCK + 1ST/2ND LOT 분배 — 기존 production_lots 그대로)

━━━━━━━━━━━━━━━━ PDF 미리보기 탭 ━━━━━━━━━━━━━━━━
[실제 STPO 발주서 양식 미리보기 — 결재 도장 합성된 상태]
[다운로드 PDF] [출력]

━━━━━━━━━━━━━━━━ 이메일 발송 탭 ━━━━━━━━━━━━━━━━
수신: [factory@yusung.example]  (factory.contact_email 자동)
참조: [stanley@solto.biz]
제목: [STPO-25-440 발주서 송부 - MK SIG SEMI LUX SM]
본문: [...]
첨부: STPO-25-440.pdf (자동)
[발송] (결재 완료 시에만 활성)
```

#### 5.D API (재설계)

```
POST /api/stpo
  Request: {
    factory_id, attn, season, delivery_to, packing, payment_terms,
    color_std_note, non_phthalate,
    groups: [{
      description_category,
      item_id,
      unit_price, unit_price_term, currency,
      lines: [{ color_id, qty_m, stock_qty_m }]
    }],
    remarks: [{ seq, text, is_warning }]
  }
  Response: { po_id, total_qty, total_amount }

POST /api/stpo/{po_id}/render-pdf      (PDF 생성 + Storage 업로드)
GET  /api/stpo/{po_id}/pdf-url          (signed URL)
POST /api/stpo/{po_id}/send-email       (결재 완료 후만)
```

---

### Screen 07 (재설계): `/shipment/invoice/[invoice_id]`

#### 7.A 상세 페이지 (16박스 양식 그대로)

```
┌── ST-26-K108 [ISSUED] ──────────────────────────────────────────────┐
│  K (KR Export) · STELLA INTERNATIONAL · 2026-02-20                   │
└─────────────────────────────────────────────────────────────────────┘

[결재 카드 — D11]

[탭: 16박스 양식 / 라인 / Shipment 연결 / PDF 미리보기 / 이메일]

━━━━━━━━━━━━━━━━ 16박스 양식 탭 ━━━━━━━━━━━━━━━━
실제 양식 그대로 그리드:

┌─ Box 1 Shipper ──────────────┬─ Box 8 No.& date ──────────┐
│ SOLTO INDUSTRIES CO., LTD.   │ ST-26-K108  2026-02-20     │
│ 4/5 Floor, KIMA BLDG, ...    │                            │
│                              │ Box 9 L/C No.& date         │
│                              │ [편집: T/T 또는 비움]       │
├──────────────────────────────┼────────────────────────────┤
│ Box 2 [라벨 ▼]               │ Box 10 L/C issuing bank    │
│  [○ For account&Risk messrs]  │ [편집: Bank info textarea] │
│  [● Bill to             ]    │                            │
│                              │                            │
│ [SP 검색: STELLA ▼]          │                            │
│ THE WELL LEATHERWARE...      │                            │
├──────────────────────────────┼────────────────────────────┤
│ Box 3 Notify Party           │ Box 11 Remarks             │
│ [○ SAME AS ABOVE]            │ [편집 textarea]            │
│ [● 별도 입력]                │ DHL ACC: [입력]            │
│ [편집 textarea]              │                            │
├──────────────────────────────┴────────────────────────────┤
│ Box 4 Port of loading: SEOUL/KOREA                         │
│ Box 5 Final destination: HK                                │
│ Box 6 Carrier: NSE                                         │
│ Box 7 Sailing on or about: 2026-02-20                     │
└────────────────────────────────────────────────────────────┘

Box 12 Marks and numbers (5필드, 3자무역시):
  ☐ 마커 표시
  Brand: [GOLDEN STAR]    PO: [입력]    Item: [입력]
  Qty: [입력]    Carton No: [입력]    Origin: [MADE IN KOREA]

Box 13 Description options:
  ☐ *PVC LEATHER  ☐ *FOB KOREA  ☐ *SAMPLE
  HS CODE: [5903 10 0000]

━━━━━━━━━━━━━━━━ 라인 탭 ━━━━━━━━━━━━━━━━
☑ Compensation 컬럼 표시 (4-col 모드)

그룹 1: WSPO203088 · MK SIG SEMI LUX SM
┌─────────────────────────┬──────┬────────┬───────┬───────┐
│ 컬러 (Pantone)            │ Qty  │ Comp   │ Unit  │ Amount│
├─────────────────────────┼──────┼────────┼───────┼───────┤
│ BRIGHT CORNFLOWER (#14-4122)│ 5.0│        │ $8.55 │$42.75 │
│ PRUSSIAN BLUE (#19-3928)  │ 5.0│        │ $8.55 │$42.75 │
│ ...                                                       │
└─────────────────────────┴──────┴────────┴───────┴───────┘

그룹 2: WSPO203270 · 1.6mm DBLSD MK SIG MD / NAPPA PU BACKING
(1라인)

[+ 그룹 추가]

━━━━━━━━━━━━━━━━ PDF 미리보기 탭 ━━━━━━━━━━━━━━━━
[16박스 양식 그대로 PDF 미리보기 — 결재/도장 합성]
[다운로드 PDF] [출력]
```

#### 7.B API (재설계)

```
POST /api/invoice
  Request: { shipment_id?, manual: false } 또는 manual={...}
  + 기존 generateInvoiceFromShipment 보강:
    - bill_to_label (기본 'For account&Risk messrs', SP 마스터에 따라 default)
    - shipping_marks JSONB
    - show_compensation_col / show_sample_label / show_fob_label
    - hs_code (items에서 자동)
    - groups 자동: invoice_lines.group_label = SP의 PO# 자동 매핑

POST /api/invoice/{id}/render-pdf
GET  /api/invoice/{id}/pdf-url
POST /api/invoice/{id}/send-email
```

---

### IMPL02 갭 매핑 (이번 재설계로 해소되는 항목)

| IMPL02 항목 | 해소 |
|---|:---:|
| STPO 헤더 SOLTO → 공장 (TO/ATTN) | ✅ attn 컬럼 |
| 라인 컬럼 단가/금액 미표시 | ✅ unit_price + line_amount |
| DELIVERY/PACKING/PAYMENT | ✅ 컬럼 3개 |
| REMARKS 6항 + 광택 주의 | ✅ remarks 테이블 + is_warning |
| STD/NON PHTHALATE | ✅ color_std_note + non_phthalate |
| 다중 그룹/다중 컬러 | ✅ lines.group_no |
| Coach 5단 가격 분해 | ⚠ 부분 (lines.unit_price만, base/tooling/surcharge 분해는 별도) |
| 인보이스 Account ≠ Consignee | ✅ account_bp_id |
| Box 12 마커 (3자무역) | ✅ shipping_marks |
| 분할 출고 표시 | ⚠ 별도 작업 (sales_orders.actual_ship_date 다중) |
| B&S 자동 INSERT 트리거 | ⚠ effect_handler 보강 필요 |
| HSCODE 검증 | ✅ hs_code 컬럼 (검증은 별도) |
| Authorized Signature | ✅ 결재 시스템 + entity 서명 |
| PDF 출력 (5종) | ⚠ 별도 작업 (Phase D-4) |
| 이메일 발송 | ⚠ 별도 작업 (Phase D-4) |

⚠ 항목은 IMPL03 후속 페이즈에서.
