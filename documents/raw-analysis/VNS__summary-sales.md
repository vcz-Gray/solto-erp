# VNS-001: SUMMARY OF SALES TEAM'S AI PROJECT

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/vietnam files/1. SALES TEAM/SUMMARY OF SALES TEAM'S AI PROJECT-19 MAR 2026.xlsx |
| 역할 | VN Sales팀 전체 파일 목록 + **파일 간 연결 관계(cross-reference)** |
| 시트 | 1개 (24행 × 7컬럼) |

---

## 컬럼 구조

| 컬럼 | 내용 |
|------|------|
| FILE NO. | 파일 번호 |
| UPLOADED FILE NAME | 파일명 |
| RELATED TO KR FILE | 한국 파일 연동 여부 |
| UNRELATED TO KR FILE | 독립 파일 |
| **RELATED TO OTHER VN FILES** | ★ **다른 VN 파일과의 연결 번호** |
| INTERNAL USE ONLY | 내부 전용 (다른 팀 파일과 무관) |
| HANDLING TEAM | 담당 팀 |

---

## ★ 파일 간 cross-reference (핵심!)

| 파일 | 연결된 VN 파일 | 의미 |
|------|-------------|------|
| 1. COACH SHIPMENT | PDT-14(ITEMS SPEC), VN Bulk ref | 출하 → 스펙/참조 연결 |
| 2. KS SHIPMENT | 5,7,10,11,13,14,15,16 | 부킹~인보이스 전 단계 연결 |
| 3. MK SHIPMENT | 4,5,8,10,11,13,14,15,16 | 입력~추적 전 과정 |
| 4. Input order MK | 3 | MK 위클리 기반 |
| **5. Booking request** | **1,2,3,6,7,8,9,10,11** | ★ 가장 많은 연결 (9개!) — **허브 파일** |
| 6. GW CBM Coach | PDT-14(ITEMS SPEC), VN Bulk ref | 스펙 필요 |
| 7. GW CBM KS | PDT-14(ITEMS SPEC), VN Bulk ref | |
| 8. GW CBM MK | 3, 5 | |
| 9. TRACKING Coach | 1, 5 | |
| 10. TRACKING KS+MK | 2,3,5,14,15 | |
| 11. Shipping instruction | 5, 13 | 부킹 → 배송지시 |
| 12. Full Packing (Fulin) | 1,2,3 | 출하 파일 기반 |
| 13. Packing detail | 1,2,3 | |
| 14. Invoice | 1,2,3,9,10 | 출하+추적 기반 |
| 15. Packing List | 12, 14 | 인보이스+패킹 세트 |
| 16. CUT OFF | 1,2,3 | |

---

## 발견된 특이사항

### 1. **Booking request(5번) = 허브 파일**
- 9개 파일과 연결 → **모든 출하 프로세스의 중심**
- 부킹 요청 → GW/CBM → 추적 → 배송지시 → 인보이스 순서

### 2. 워크플로우 순서 확정
```
Step 1: 오더 입력 (1,2,3,4) — KR 위클리 기반
Step 2: 부킹+GW/CBM+추적 (5,6,7,8,9,10) — VN 자체
Step 3: 배송지시+패킹 (11,12,13) — FULIN 공장 데이터
Step 4: 인보이스+PL+마감 (14,15,16) — 최종 문서
```

### 3. "RELATED TO OTHER VN FILES" = ERP 데이터 흐름도의 근거
- 파일 간 연결 = 실제 업무 데이터 흐름
- ERP 설계 시 이 흐름도 그대로 반영 가능

---

## ERP 설계 시사점

1. **VN Sales 워크플로우**: Step 1→2→3→4 순서 자동화
2. **Booking = 허브**: 부킹 요청서 기준으로 모든 파생 문서 자동 생성
3. **파일 간 연결 = DB 테이블 간 FK**: 이 cross-reference가 테이블 관계 설계의 기초

---

## 타 파일과의 연결고리
- `VNS__summary-all.md` (VNS-000): 전체 팀 SUMMARY
- `VNS__booking-request.md` (VNS-006): 허브 파일 상세
- `VNP__summary.md` (VNP-000): PDT 팀 SUMMARY (cross-ref 대상)
