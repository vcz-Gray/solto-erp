# VNP-000: SUMMARY OF PDT TEAM'S AI PROJECT

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/vietnam files/3. PDT TEAM/SUMMARY OF PDT TEAM'S AI PROJECT-19 MAR 2026-revised.xlsx |
| 역할 | VN PDT팀 전체 파일 목록 + cross-reference |
| 데이터 | 29행 × 7컬럼 |
| 파일 수 | 21개 |
| 담당자 | **HENRY**(1,2,3,12,13,14), **JAMIE**(4,5,6,7,15,16), **SELENA**(8,9,10,11,18,19,20,21), **LUFFY**(17) |

---

## 컬럼 구조

| 컬럼 | 내용 |
|------|------|
| HANDLING TEAM | PDT |
| FILE NO. | 1~21 |
| UPLOADED FILE NAME | 파일명 |
| RELATED TO KR FILE | KR 연동 여부 |
| UNRELATED TO KR FILE | 독립 여부 |
| **RELATED TO OTHER VN FILES** | ★ 다른 VN 파일 연결 |
| INTERNAL USE ONLY | 내부 전용 |

---

## 파일 목록 + Cross-reference

### KR 연동 파일 (12개)

| # | 파일명 | 담당 | KR 연동 원천 | 다른 VN 연결 |
|---|--------|------|-----------|-----------|
| 1 | **COACH TEST LIST** | HENRY | allocation + weekly | |
| 2 | MK & KS TEST LIST | HENRY | VN shipment files | SALE 2(KS) |
| 3 | **Solto NC recap** | HENRY | VN shipment files | SALE 1(Coach) + 2(KS) + 3(MK) |
| 4 | **MK PO DETAIL** | JAMIE | MK VN Shipment | SALE 3(MK) |
| 5 | **COACH&KS FILM MGMT** | JAMIE | allocation + weekly | 8, SALE 1(Coach) |
| 6 | MK 1ST BULK SUBMISSION | JAMIE | MK VN Shipment | SALE 3(MK) |
| 7 | MK RECOLOR | JAMIE | VN shipment files | SALE 3(MK) |
| 8 | **COACH&KS PDT FOLLOWING** | SELENA | allocation + weekly | DEV 2(COACH COLOR) |
| 9 | **INSPECTION (Fulin daily)** | SELENA | VN shipment files | SALE 1+2+3 |
| 10 | NC BEFORE SHIPMENT | SELENA | VN shipment files | SALE 1+2+3 |
| 11 | TC QTY UPDATE | SELENA | VN shipment files | SALE 1+2+3 |
| 12 | COACH&KS STD CARD DIST | HENRY | VN shipment files | SALE 1+2+3 |

### 독립 파일 (9개)

| # | 파일명 | 담당 | 다른 VN 연결 | 내부전용 |
|---|--------|------|-----------|--------|
| 13 | COLOR APPROVAL RECORD | HENRY | DEV 2 | |
| 14 | **SOLTO ITEMS SPEC** | HENRY | 8 | |
| 15 | MK APPROVAL STATUS-ALL | JAMIE | DEV 3 | |
| 16 | TOTAL MK STOCK | JAMIE | 4 | |
| 17 | STANDARD KEEPING MGMT | LUFFY | | **내부전용** |
| 18 | BACKING UPDATE | SELENA | 8 | |
| 19 | DTP FOLLOW UP | SELENA | 8 | |
| 20 | MONTH PLAN SUMMARY | SELENA | | **내부전용** |
| 21 | VN Bulk reference list | SELENA | 8 | |

---

## 발견된 특이사항

### 1. SELENA = PDT팀 핵심 인원 (8개 파일 담당)
- 검사(9), NC(10), TC수량(11), PDT Following(8), Backing(18), DTP(19), 월간(20), VN Bulk(21)
- **품질 관리의 중심**

### 2. HENRY = 테스트 + 스펙 + 컬러 관리
- 테스트 리스트(1,2), NC recap(3), STD Card(12), 컬러 승인(13), 아이템 스펙(14)

### 3. JAMIE = MK 전담 + 필름 관리
- MK PO(4), 필름(5), 벌크(6), 리컬러(7), MK 승인(15), MK 재고(16)

### 4. 파일 8번 = 다수 연결 허브
- "COACH&KS PDT FOLLOWING"이 14, 18, 19, 21번과 연결
- DEV TEAM 2번과도 연결 → **PDT팀의 허브 파일**

---

## ERP 설계 시사점

1. **PDT 워크플로우**: 테스트→검사→NC→출하 전 확인→TC 수량 순서
2. **담당자별 역할**: HENRY(스펙/테스트), JAMIE(MK/필름), SELENA(검사/품질)
3. **파일 8번 = PDT 허브**: PDT Following이 품질 관리의 중심 파일

---

## 타 파일과의 연결고리
- `VNS__summary-sales.md` (VNS-001): Sales팀 cross-reference와 연동
- `VNV__summary.md` (VNV-000): Dev팀 연결 (DEV 2, DEV 3)
