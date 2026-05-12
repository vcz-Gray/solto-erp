# VNS-017: CUT OFF DETAILS FOR ALL OVERSEA SHIPMENT

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/vietnam files/1. SALES TEAM/Unrelated to KR file/16. CUT OFF DETAILS... |
| 역할 | **SP별 출하 Cut-off 일정 + 운송 소요일 + 포워더 마스터** ★★★ |
| 시트 | ALL (1,000행×25컬럼) + VESSEL IN APR/MAR/FEB + Vessel schedule MAY/APR/MAR/FEB |
| KR 연동 | Unrelated |

---

## ALL 시트 — ★★★ SP별 물류 마스터!

### 컬럼 구조

| 컬럼 | 내용 | 예시 |
|------|------|------|
| BRAND | 브랜드(복수 가능) | COACH / COACH-MK / COACH-MK-KS |
| SP | SP명 | DLUXE INTERNATIONAL |
| Destination | 목적지 | PH / HK / INDO / CAM / MYANMAR |
| **Cutoff** | **화물 마감 요일/시간** | FRI / 11AM MON / TUE (10AM WED) |
| **ETD** | **출발 요일** | MON / WED / SAT |
| **T/T (days)** | **운송 소요일** | 3 / 5 / 8~9 / 9~10 |
| NOTE | 비고 | TO SURABAYA / check for each shipment |
| **FWD** | **포워더** | FV/MP / ASI / EUSU / STARCONCORD |
| REMARK | 참고 | DIRECT SERVICE |

### SP별 물류 매핑 데이터

| Brand | SP | Dest. | Cutoff | ETD | T/T | FWD |
|-------|-----|-------|--------|-----|-----|-----|
| COACH | DERUII TRADING | HK | FRI | MON | **3일** | FV/MP |
| COACH-MK | DLUXE INTERNATIONAL | PH | 11AM MON | WED | **3일** | FV/MP |
| COACH-MK-KS | MERIT FOCUS PH | PH | 11AM MON | WED | **3일** | FV/MP |
| COACH | WISE ELITE PH 2-B | INDO | THU | MON | **9~10일** | STARCONCORD |
| COACH-MK-KS | ELITE ENTERPRISES | MYANMAR | THU | MON | **8~9일** | FV/ASIA |
| COACH-MK | JS CORPORATION (BOYO) | INDO | FRI | MON | **5일** | EUSU |
| COACH-MK-KS | DLUXE INTERNATIONAL | CAM | TUE(10AM WED) | SAT | **3일** | ASI |

### 포워더 목록 (25개!)

| 포워더 코드 | 추정 |
|----------|------|
| **FV/MP** | 가장 많이 사용 — 기본 포워더 |
| **ASI** | 캄보디아 전용? |
| **EUSU** | 인도네시아 (JS CORPORATION) |
| **STARCONCORD** | 인도네시아 수라바야 |
| **FV/ASIA** | 미얀마 전용 |
| 5STAR / ALISP / APT / CDL / DOLPHIN / FDI / HNA / JIT / KORMAN / NTL GROUP / OLC / PROTRANS / PTV / SAVINO / SKYGO/TMC / THD / VINTRANS | 기타 포워더들 |

---

## VESSEL 시트 (월별 선박 스케줄)

| 시트 | 내용 |
|------|------|
| VESSEL IN APR | 4월 선박 스케줄 |
| VESSEL IN MAR | 3월 선박 스케줄 |
| VESSEL IN FEB | 2월 선박 스케줄 |
| Vessel schedule in MAY/APR/MAR/FEB | 월별 선적 스케줄 |

---

## 발견된 특이사항

### 1. ★★★ 출하 스케줄링의 핵심 마스터
- SP별 Cutoff 요일+시간 → ETD 요일 → T/T 일수 → 포워더
- 이 테이블로 **ETA(도착 예정일) 자동 계산** 가능

### 2. "COACH-MK-KS" = 3개 브랜드 통합 거래 SP
- 일부 SP(ELITE, GIGI, DLUXE)는 Coach+MK+KS 3개 브랜드 동시 거래
- → SP-브랜드 다대다 관계

### 3. T/T 3~10일 범위
- HK/PH/CAM: **3일** (근거리)
- INDO: **5~10일** (원거리)
- MYANMAR: **8~9일**

### 4. Cutoff 시간까지 명시
- "11AM MON" = 월요일 오전 11시까지 화물 인도
- "TUE (10AM WED)" = 화요일이지만 수요일 10시까지 가능?

---

## ERP 설계 시사점

1. **`sp_shipping_schedule` 마스터**: SP × Dest × Cutoff(요일+시간) × ETD × T/T × 포워더
2. **ETA 자동 계산**: ETD + T/T = ETA
3. **Cutoff 알림**: Cutoff 1~2일 전 자동 알림
4. **포워더 마스터**: 25개 포워더 → `forwarder_master` 테이블
5. **월별 선박 스케줄**: `vessel_schedule` 테이블

---

## 타 파일과의 연결고리
- `VNS__booking-request.md` (VNS-006): 부킹 요청의 포워더 원천
- `VNS__tracking-coach.md` (VNS-010): 배송 추적의 T/T 기준
- `SHP__pungkook-incoming.md` (SHP-016): 풍국 입고 예정 → T/T 기반 ETA
- `INT__ai-sample-weekly.md` (INT-007): 입고지 정보 시트와 연동

---

## 🆕 2026-04-29 PDF 풀스캔 (CUT OFF 시각/내용 정밀 분석)

### 분석 배경
xlsx Python 분석은 ALL 시트만 정형 컬럼으로 추출. VESSEL 시트들은 실제로 **자유 텍스트 + 임베디드 이미지(카톡 캡처) + 베트남어 메모** 가 섞인 비정형 구조. PDF로 전체 재확인.

### 1) ★ VESSEL 시트 = 자유 텍스트 블록 형식 (정형 테이블 아님)

ALL 시트는 정형 9컬럼이지만, **VESSEL IN APR/MAR/FEB / Vessel schedule** 시트는 정형 테이블이 아닌:

```
[목적지명, 굵게]
1/ Vessel: RACHA BHUM W208 (Direct)
ETD HCM: 05 APR 2026
ETA MAA: 18 APR 2026
CFS CUT OFF: 11:00AM 03 APR 2026
POL: CAT LAI (VNCLI)

2/ Vessel: EVER BRAVE W099 (Direct)
ETD HCM: 12 APR 2026
ETA MAA: 25 APR 2026
CFS CUT OFF: 11:00AM 10 APR 2026
POL: CAT LAI (VNCLI)
...
```

→ 1 항해당 5줄 블록 × N 항해 × M 목적지. 정형 데이터로 변환 필요.

### 2) ★ 항해 블록 표준 5필드

| 필드 | 의미 | 예시 |
|------|------|------|
| Vessel | 선박명 + 항차번호 + (Direct/Transit) | "RACHA BHUM W208 (Direct)" |
| ETD HCM | 호치민 출발 예정일 | "05 APR 2026" |
| ETA MAA / CGP / MNL | 도착 예정일 (MAA=Chennai, CGP=Chittagong, MNL=Manila 등) | "18 APR 2026" |
| CFS CUT OFF | LCL 화물 마감 일시 | "11:00AM 03 APR 2026" |
| POL | 출발항 코드 | "CAT LAI (VNCLI)" |

→ ERP `vessel_schedule` 테이블 필수 컬럼:
```sql
CREATE TABLE vessel_schedule (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  destination_code VARCHAR(10) REFERENCES code_master,  -- MAA/CGP/MNL/INI
  vessel_name  VARCHAR(100),                  -- "RACHA BHUM"
  voyage_no    VARCHAR(20),                   -- "W208"
  direct_flag  BOOLEAN DEFAULT TRUE,           -- Direct/Transit
  pol_code     VARCHAR(20),                    -- "CAT LAI (VNCLI)"
  etd_pol      DATE,
  eta_pod      DATE,
  cfs_cutoff_at  TIMESTAMP,                    -- LCL 컷오프
  cy_cutoff_at   TIMESTAMP,                    -- FCL CY 컷오프
  si_vgm_cutoff_at TIMESTAMP,                  -- FCL SI/VGM 컷오프
  forwarder_code VARCHAR(20),
  notes        TEXT,                            -- "TET HOLIDAY", "lịch sau tết" 등
  source       VARCHAR(20)                     -- 'EXCEL' / 'KAKAOTALK_IMG'
);
```

### 3) ★ LCL vs FCL 이중 컷오프 (xlsx에서 손실됨)

페이지 5에서 발견된 YOBD(Chittagong) 시트는 **2단 컷오프** 표 구조:

```
VESSEL/VOY        │ ETD HCM │ ETA CGP │ CLOSING TIME LCL          │ CLOSING TIME FCL
─────────────────┼─────────┼─────────┼──────────────────────────┼──────────────────────────
SITC YUANMING 26│ 10-Feb  │ 17-Feb  │ CUT OFF TIME: 16:00PM 04F│ CUT OFF CY: 04:00AM 26F
                │         │         │                          │ CUT SI/VGM: 11:00AM 25F
SITC HUIMING    │ 18-Feb  │ 26-Feb  │ CUT OFF TIME: 16:00PM 11F│ CUT OFF CY: 05:00AM 09M
                │         │         │                          │ CUT SI/VGM: 11:00AM 06M
```

→ FCL은 **CY(컨테이너 야드) 컷오프 + SI/VGM 컷오프** 2개로 분리됨. LCL은 단일 컷오프.

### 4) ★ Tet 명절 이슈 — 베트남 운영의 핵심 변수

PDF에서 발견된 베트남어/Tet 관련 메모:

```
"TET HOLIDAY - KEEP YOU UPDATED CLS IF HAVE DELAY"  ← 빨강 글자
"estimate delay to 27 Feb"                           ← 일정 지연
"tàu này dự kiến là tàu cuối trc tết"                ← "이 배가 설 전 마지막 배 예정"
"lịch sau tết ạ)"                                    ← "설 이후 일정입니다"
"Gửi docs trong ngày 14/2"                           ← "2/14 안에 서류 발송"
"Before holiday / After holiday"                      ← MIDAS-OLC 시트의 명절 전후 분리
```

→ ERP `vessel_schedule.holiday_note` + 자동 알림:
- Tet 직전/직후 ETD는 **자동 적색 강조**
- 1주일 전부터 "Tet 임박 — 컷오프 변동 가능" 알림
- VN 사용자에게는 베트남어 원문 보존 옵션

### 5) ★ KakaoTalk 임베디드 메시지 (PDF에서 발견된 신규 패턴)

페이지 6의 **MANILA, PH** 섹션은 시트에 **카카오톡 캡처 이미지**가 그대로 박혀 있음:

```
[프로필 사진]   HCM TO MNL
                Vessel name: IRENES RALLY 0008N
                ETD HCM: 11 Feb 2026
                ETA MNL: 14 Feb 2026
                Max cut off time at ICD TRANSIMEX: 11AM 09 Feb
                
                Vessel name: VIRA BHUM 142N (tàu này dự kiến là tàu cuối trc tết
                ETD HCM: 18 Feb 2026
                ...
```

→ **현업은 카톡으로 받은 일정을 캡처해서 시트에 붙여넣음** (파싱 불가).
→ ERP 해결책:
1. **카톡 이미지 OCR** → vessel_schedule 자동 입력 (D06 AI 활용)
2. 또는 카톡 메시지 직접 입력 폼 (붙여넣기 → 정규식 파싱)
3. 또는 fallback: 이미지 자체를 첨부로 보존

### 6) ★ MIDAS CAM-OLC 패턴 — 명절 분리

```
MIDAS CAM-OLC
  Before holiday
    ETD: 11FEB
    SI cut off: 16pm 06FEB
    CFS cut off: 16pm 09FEB
  After holiday
    ETD: 25FEB
    SI cut off: 16pm 20FEB    (Gửi docs trong ngày 14/2)
    CFS cut off: 16pm 23FEB
```

→ Tet 명절을 기준으로 ETD가 분리됨. 이 패턴은 **VN 운영의 정형 패턴**:
- before / after holiday 2개 vessel
- 그 사이는 운항 중단

ERP `vessel_schedule.tet_phase` ENUM('BEFORE_TET','AFTER_TET','NORMAL').

### 7) ★ POL 코드 — VNCLI = CAT LAI 항구

```
POL: CAT LAI (VNCLI)         ← 호치민 CAT LAI 항구
POL: ICD TRANSIMEX           ← 내륙 컨테이너 데포 (Inland Container Depot)
```

→ POL은 항구 코드(UN/LOCODE) + 자유 텍스트 혼용.

### 8) ★ 도착항 코드 (3-letter)

| 코드 | 항구 | 국가 |
|------|------|------|
| MAA | Chennai | India |
| CGP | Chittagong | Bangladesh |
| MNL | Manila | Philippines |
| INI | (확인 필요) | India 내륙? |

→ ERP `code_master.PORT_CODE` 카테고리에 등록 필요.

### 9) 신규 발견 디테일

| # | 항목 | 기존 분석 | PDF 재분석 |
|---|------|---------|-----------|
| 1 | VESSEL 시트 = 자유 텍스트 | "월별 선박 스케줄" 정도 | 5필드 표준 블록 형식 |
| 2 | LCL vs FCL 컷오프 | 미언급 | FCL은 CY+SI/VGM 2개 컷오프 |
| 3 | Tet 명절 영향 | 미언급 | Before/After 분리, VN어 메모 |
| 4 | 카톡 임베디드 이미지 | 미언급 | 시트에 카톡 캡처 직접 박힘 (OCR 필요) |
| 5 | POL 코드 (CAT LAI/ICD TRANSIMEX) | 미언급 | UN/LOCODE + 내륙데포 혼용 |
| 6 | 도착항 3-letter 코드 | 미언급 | MAA/CGP/MNL/INI |
| 7 | Direct/Transit | 미언급 | 항해 환적 여부 |
| 8 | 베트남어 메모 보존 | 미언급 | "tàu này...", "lịch sau tết" 등 |

### 10) ERP 설계 보완

```sql
-- 항구 마스터
INSERT INTO code_master (category, code, label_en) VALUES
  ('PORT_CODE','MAA','Chennai, India'),
  ('PORT_CODE','CGP','Chittagong, Bangladesh'),
  ('PORT_CODE','MNL','Manila, Philippines'),
  ('PORT_CODE','VNCLI','Cat Lai, HCMC, Vietnam'),
  ('PORT_CODE','ICD_TRANSIMEX','Transimex Inland Container Depot, HCMC');

-- 항해 마스터 (확장)
ALTER TABLE vessel_schedule
  ADD COLUMN tet_phase    VARCHAR(15),     -- BEFORE_TET/AFTER_TET/NORMAL
  ADD COLUMN holiday_note TEXT,             -- "TET HOLIDAY - KEEP YOU UPDATED..."
  ADD COLUMN local_note   TEXT,             -- 베트남어 원문 보존
  ADD COLUMN source_image_url TEXT;         -- 카톡 캡처 이미지 첨부 (Storage)

-- 카톡 메시지 파싱 큐
CREATE TABLE vessel_schedule_inbox (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  raw_text      TEXT,                        -- 카톡 원문
  raw_image_url TEXT,                         -- 또는 캡처 이미지
  status        VARCHAR(20) DEFAULT 'PENDING_PARSE',
  parsed_count  INT DEFAULT 0,
  created_at    TIMESTAMPTZ DEFAULT now()
);
```

### 11) 화면 구현 시사점 (D09 Screen 06 출하 + N1 시스템)

- **선박 일정 캘린더**: Cutoff 1~2일 전 자동 빨강 표시 (Tet 임박 시 추가 강조)
- **카톡 입력 폼**: VN Sales가 카톡 이미지 또는 텍스트 붙여넣기 → 자동 파싱 → 일정 등록
- **LCL/FCL 분기 컷오프**: 화물 종류에 따라 컷오프 시간 다르게 표시
- **Tet 캘린더**: 명절 기간 자동 차단 + 전후 항해 자동 표시
- **POL 자동완성**: CAT LAI / ICD TRANSIMEX 등 마스터 dropdown
- **베트남어 보존**: VN 사용자 화면에는 local_note 우선 표시

### 12) ★ AI 활용 포인트 (D06)

이 파일은 **AI/MCP 활용도가 매우 높음**:
1. **카톡 이미지 OCR** (Vision 모델) → vessel_schedule 자동 등록
2. **베트남어 메모 자동 번역** → 한국어 ERP 사용자에게 노출
3. **항해 일정 변경 알림** → 카톡/이메일 자동 발송
4. **Tet 영향 자동 감지** → "이번 항해는 Tet 영향 가능" 자동 코멘트

