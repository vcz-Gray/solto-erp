# MKO-005: MK 오더팀 - PI.xls

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/mk 오더/MK 오더팀 - PI.xls |
| 형식 | 실제 작성된 PI 샘플 (XLS, VBA 반자동화 포함) |
| 시트 수 | 1개 (PI) |
| 행×컬럼 | 57행 × 10컬럼 |
| 수신처 | D'LUXE GROUP LIMITED |
| 날짜 | APR. 14th, 2025 |

---

## INT-008 PI 형식과의 차이점

> INT-008은 코치 오더팀 PI (SUPERL 수신).  
> 이 파일은 MK 오더팀 PI (D'LUXE 수신).  
> 기본 구조는 동일, 차이점 중심으로 기록.

### 추가 확인사항

| 항목 | MKO-005 (D'LUXE) | INT-008 (SUPERL) |
|------|-----------------|-----------------|
| 발신 | SOLTO INDUSTRIES CO., LTD. | 동일 |
| PO# 형식 | 1000095063MKTE B | EH-202504/00220 |
| 담당자 | Kroin, Peach | (미기재) |
| PI 제목 | PROFORMA INVOICE **(FIRM)** | PROFORMA INVOICE |
| 한국+베트남 혼재 | **가능** (같은 PI에 Korea + Vietnam 라인) | Korea만 |
| 결제 | T/T after shipment within 60 days | 동일 |

---

## 실제 PI 데이터

### 발주처 정보
| 항목 | 값 |
|------|-----|
| MESSRS | D'LUXE GROUP LIMITED |
| ATTN | Kroin, Peach |
| YOUR PO NO | 1000095063MKTE B |
| DATE | APR. 14th, 2025 |

### 라인 아이템

**섹션: PVC LEATHER**

| Location | Description | Color | Qty(m) | Unit Price | Amount | X-MILL Date |
|----------|------------|-------|--------|-----------|--------|------------|
| Korea | MK SIG MD | BALLET | 113 | 8.6 | 971.8 | (2025-05-30) |
| Korea | MK SIG MD | BLACK | 132 | 8.6 | 1,135.2 | |
| Korea | MK SIG MD | BROWN | 133 | 8.6 | 1,143.8 | |
| Korea | MK SIG SM | BROWN | 47 | 8.4 | 394.8 | |
| Korea | MK SIG SM | VANILLA | 47 | 8.4 | 394.8 | |
| Vietnam | MK SOLTO SAFFIANO PVC 1.0mm | BLACK | 10 | 4.65 | 46.5 | |
| Vietnam | MK SOLTO SAFFIANO PVC 1.0mm | LUGGAGE | 15 | 4.65 | 69.75 | |

**합계: 497m / USD 4,156.65**

---

## 발견된 신규 사항

### 1. 한국+베트남 혼재 PI
- Korea 아이템: `MK SIG MD`, `MK SIG SM` (완제품/가공)
- Vietnam 아이템: `MK SOLTO SAFFIANO PVC 1.0mm` (raw material 형식)
- 하나의 D'LUXE PI에 두 출발지 라인이 공존

### 2. PI 제목: "(FIRM)"
- PROFORMA INVOICE **(FIRM)** — 확정 PI임을 명시
- 다른 상태: (TENTATIVE) 등 있을 수 있음

### 3. D'LUXE 담당자: "Kroin, Peach"
- 성(Kroin) + 이름(Peach) 순서
- D'LUXE GROUP LIMITED = D'LUXE HK 법인 추정

### 4. D'LUXE PO# 형식 재확인
- `1000095063MKTE B` — INT-006에서 D'LUXE PO# 형식 확인
- MKTE = MK Texture/Type?
- B = Blank (단색) 또는 Base

### 5. X-MILL Date = Excel 시리얼 날짜
- 45789 = 2025년 5월 30일 (Excel 날짜 시리얼)
- VBA에서 날짜 형식 변환 없이 저장된 것으로 보임

---

## ERP 설계 시사점

1. **PI 다중 Location**: 한국+베트남 라인 동시 생성 가능해야 함
2. **PI 상태 필드**: FIRM / TENTATIVE 구분 → `pi_status` 컬럼
3. **섹션 헤더**: "PVC LEATHER" 등 아이템 카테고리 → 자동 분류
4. **Vietnam 아이템명**: `MK SOLTO [소재] [두께]` 형식 — raw material 규칙
5. **X-MILL Date**: 날짜 형식 명확히 저장 필요 (시리얼 → 날짜 변환)

---

## 타 파일과의 연결고리
- `INT__pi-format.md` (INT-008): PI 양식 상세 분석 (SUPERL 버전)
- `MKO__weekly.md` (MKO-001): 위클리 데이터 → PI 자동 생성 원천
- `INT__erp-survey-mkorder.md`: PI 자동화 요구사항
- `INT__ai-needs.md`: PI 특정 SP 선택, PENDING/STD 연동 요구
