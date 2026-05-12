# VNS-002: COACH SHIPMENT FILE (step 1)

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/vietnam files/1. SALES TEAM/Related to KR file/1. COACH SHIPMENT FILE... |
| 역할 | **코치 출하 스케줄 마스터** — KR 위클리 기반 + VN 출하 추적 |
| 시트 | Brief explanation + 11MAR(213,524+70,332) = 데이터 시트 |
| 데이터 | 616행 × 53컬럼 |
| KR 연동 | **Related** — COO-001 위클리 기반 |

---

## Brief explanation (컬럼 설명)

| 컬럼 범위 | 내용 | 데이터 출처 |
|---------|------|----------|
| A-B | 오더 식별 (자동 생성) | |
| **C-AG** | **오더 정보** | **Darlene/Rowan의 weekly file (= KR 위클리)** |
| AH-AS | 출하 모니터링 정보 | VN 자체 |
| U, AY | 오더 생산 상태 | |
| **AT** | **Jessica의 월간 보고용** | |
| **AU-AX** | **Mary의 결제 보고용** | |

→ **5명의 담당자가 1개 파일을 공유** (Darlene, Rowan, Jessica, Mary + 추가)

---

## 데이터 시트 헤더 (53컬럼 중 첫 15개)

| 컬럼 | 내용 | 예시 |
|------|------|------|
| CMP | 복합키 (T코드+P코드) | T-79788-88-P15164 |
| Match item | 매칭 키 (CMP+일련) | T-79788-88-P15164-13 |
| DO | | |
| SP NAME | SP명 | DLUXE BATAAN (DLX BAGS) |
| PO | PO번호 | 1300023398CCHTE B |
| CM# / ITEM NAME | T-코드 | T-79788-88 |
| DESCRIPTION | 소재 설명 | Softer1.15mm10.6cmSigC... |
| COLOR | 컬러 | SIG TEXTURE CHARCOAL |
| ORDER QTY | 오더 수량 | 110 |
| PACKING STATUS | 패킹 상태 | **Packed** |
| SOURCE | 소스 | **ML use (left from Q3...)** |
| ORDER REVISION | 오더 수정 | |
| PO ISSUED DATE | PO 발행일 | 2026-01-26 |
| CONFIRMED X-MILL | 확정 출고일 | 2026-02-20 |
| SP'S REQUEST DATE | SP 요청일 | 2026-02-13 |

---

## 발견된 특이사항 ★★★

### 1. "CMP" 컬럼 = T코드+P코드 복합키
- `T-79788-88-P15164` → T-코드 + P-코드 결합
→ **Coach 제품의 유일 식별자 = T코드+P코드 조합**

### 2. "Match item" = CMP + 일련번호
- `T-79788-88-P15164-13` → 동일 CMP의 13번째 행
→ 복수 PO 라인에서 같은 아이템+컬러가 반복될 때 구분

### 3. PACKING STATUS = "Packed"
- 패킹 완료 상태 → VN에서 출하 준비 완료
→ ERP: `packing_status` (pending/packed/shipped)

### 4. SOURCE = "ML use (left from Q3...)"
- **ML = Market Leftover** 사용 → 잔여 재고에서 출하
→ INT-003에서 언급한 ML(잔여재고) 우선 소진 정책의 실제 데이터!

### 5. 시트명 "11MAR(213,524+70,332)"
- 213,524 + 70,332 = **283,856m** → 3월 11일 기준 총 출하 수량
- 코치 핸드백 + 풋웨어 합산

### 6. 5명이 공유하는 파일
- C-AG: Darlene/Rowan (오더 정보)
- AT: Jessica (월간 보고)
- AU-AX: Mary (결제 보고)
→ **하나의 파일에 여러 팀/담당자의 뷰가 혼재**
→ ERP에서: 역할별 뷰로 분리

---

## ERP 설계 시사점

1. **CMP(T코드+P코드) = Coach 제품 PK**: `coach_product_key` (cm_number + color_code)
2. **Packing status 관리**: pending → packed → shipped → delivered
3. **ML 소스 추적**: 잔여 재고 사용 건 별도 태깅
4. **역할별 뷰**: 오더 담당 / 출하 모니터링 / 월간 보고 / 결제 보고 분리

---

## 타 파일과의 연결고리
- `COO__weekly-main.md` (COO-001): C-AG 컬럼의 원천 (KR 위클리)
- `VNS__summary-sales.md` (VNS-001): 파일 간 cross-reference 확인
- `VNS__booking-request.md` (VNS-006): 이 파일 → 부킹 요청으로 연결
- `INT__erp-survey-basic.md` (INT-003): ML 우선 소진 정책
