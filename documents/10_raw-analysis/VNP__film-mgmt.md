# VNP-005: JAMIE-COACH & KS FILM MANAGEMENT

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/vietnam files/3. PDT TEAM/RELATED TO KR FILE/5. JAMIE-COACH& KS FILM MANGEMENT... |
| 역할 | **Coach & KS 전사지(Film) 관리** — PVC/PU 별도, 날짜별 시트 |
| 시트 수 | **32개!** (TOTAL FILM + PVC 날짜별 + PU 날짜별 + ST STOCK + PBM + core sigc + ADVANCED) |
| 담당 | **JAMIE** |

---

## 시트 구조

| 시트 타입 | 수 | 내용 |
|---------|-----|------|
| TOTAL FILM | 1 | 전사지 전체 요약 |
| **PVC-[날짜]** | ~14 | PVC 전사지 날짜별 현황 |
| **PU-[날짜]** | ~10 | PU 전사지 날짜별 현황 |
| ST STOCK | 1 | 표준(Standard) 재고 |
| PBM | 1 | Pre-Buy Meeting 물량 |
| core sigc | 1 | 핵심 Sig C 컬러 |
| ADVANCED FILM | 1 | 사전 필름 발주 |

---

## TOTAL FILM 컬럼 (19컬럼)

| 컬럼 | 입력 방식 | 내용 |
|------|---------|------|
| Email date | **Erica 이메일 날짜** | 한국 Erica가 보내는 필름 관련 이메일 |
| ITEM | Erica invoice 기반 | 아이템명 |
| **PVC/PU/GP4** | 수동 구분 | 소재 타입 |
| COLOR | Erica invoice 기반 | 컬러 |
| QTY | Erica invoice 기반 | 수량 |
| **FILM PDT/packing DATE** | Erica invoice 기반 | 필름 생산/패킹 날짜 |
| **BLANKET - MONTH PLAN** | 수동 | 필름 실행 Plan |
| ETD | Erica 기반 | 출발 예정일 |
| ETA | 계산 | 도착 예정일 |
| SHIPPING MODE | Erica 기반 | 운송 방식 |

---

## 발견된 특이사항 ★★★

### 1. **Erica = 한국 전사지 담당자**
- 모든 컬럼: "Manual input from Erica's email/invoice"
- Erica가 한국에서 전사지 Invoice를 발행 → VN Jamie가 이 파일에 입력
→ **KR Erica(전사지 담당) → VN Jamie(필름 관리) 프로세스**

### 2. PVC/PU/GP4 = 3가지 소재 타입
- SHP-011(전사지 오더현황)의 "GP4 Thinner/Thicker" 컬럼과 연결
- VNS-007(GW CBM)에서 확인한 원단 두께별 물성과 연결

### 3. 32개 시트 = 날짜별 스냅샷
- "PVC-5 DEC", "PVC-29 DEC", "PVC-05 JAN" 등
- 날짜별로 전사지 현황을 스냅샷으로 관리
→ ERP에서: 날짜별 → 단일 테이블 + `snapshot_date` 필드

### 4. BLANKET - MONTH PLAN = 전사지 생산 계획
- 필름이 어떤 Plan에서 실행되는지 추적

---

## ERP 설계 시사점

1. **`film_management` 테이블**: item, pvc_pu, color, qty, pdt_date, plan, etd, eta, ship_mode
2. **스냅샷 → 단일 테이블**: 날짜별 시트 → `snapshot_date` 필드로 통합
3. **Erica 연동**: KR 전사지 Invoice → VN 자동 입력

---

## 타 파일과의 연결고리
- `SHP__order-status.md` (SHP-011): 전사지 오더현황 (한국 버전)
- `SHP__vn-film-tracking.md` (SHP-020): VN COACH KS FILM (전사지 마스터)
- `VNS__gwcbm-coach.md` (VNS-007): PVC/PU 물성 마스터
