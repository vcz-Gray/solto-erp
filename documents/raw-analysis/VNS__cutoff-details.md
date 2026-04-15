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
