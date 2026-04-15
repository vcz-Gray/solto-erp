# INT-006: 솔토 AX추가확인 설문지(통합본).xlsx

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/인터뷰/솔토 AX추가확인 설문지(통합본).xlsx |
| 형식 | ERP 설계 추가 확인 설문 (Phase 2 확정용) |
| 시트 | 3개: 추가 확인 질문지 / 우선순위 요약 / 03.11 응답 요약 |
| 배경 | 03.11 미팅 이후 미결 사항 추가 확인 — ERP 마스터 데이터 설계 확정 목적 |

---

## 확정된 설계 결정사항 (★ ERP 설계 직접 반영)

### A. 마스터코드 체계

| 브랜드 | 코드 방식 | 예시 | 비고 |
|--------|---------|------|------|
| **코치** | T코드 (바이어 부여) | T12345-92 | 각 퀄리티마다 고유 T코드 존재 |
| **MK** | 약어 조합형 (솔토 자체) | MK SIG SM | 아래 규칙 참조 |

**MK 약어 조합 규칙 (확정):**
```
MK SIG  →  항상 한 묶음 (고정)
         +  [광택] 있으면: SEMI LUX / SEMI LUX HIGH SHINE / METALLIC 중 1개
         +  [사이즈]: SM / MD (필수)
         +  [배킹]: 90%는 동일 배킹 → 생략
                   10% 특수 배킹만 추가 (예: 50g nonwoven)
```
→ `MK SIG SM` / `MK SIG SEMI LUX SM` / `MK SIG MD (50g nonwoven)` 등

**MK 사이즈 처리: 별도 마스터코드** (SM ≠ LG ≠ MD)

**T코드 -92 내부 구분:**
- 각 퀄리티(LW PVC/PU, Softer, Thicker, Opera PU 등)가 각각 고유 T코드를 가짐
- 중간 번호(xxxxx)로 자동 구분 + description으로 cross-check
- MK 개발팀: "코드+description 함께 파악"

---

### B. 파트너(SP) 계층 구조 (확정)

**SUPERL 그룹 ★ 최초 확정:**
```
SUPERL (본사)
├── SUPERL HK         — 홍콩
├── SIGLO (CAM)       — 캄보디아
└── MONTEREY MANUFACTURING PHILIPPINES (PH) — 필리핀
```

**D'LUXE 그룹 확정:**
```
D'LUXE (본사)
├── D'LUXE CAMBODIA (CAM)
├── D'LUXE BATAAN (PH)
├── D'LUXE TARLAC (= DLUXE PH) — 위클리 표기: DLUXE TARLAC
└── D'LUXE HK
```
- BATAAN과 TARLAC은 모두 필리핀이지만 별도 사이트로 분리

**HUA QIANG 그룹 확정:**
- 같은 그룹, 목적지별 분류

**KH EXPORTS 확정:**
- 통합명: `KH EXPORTS INDIA PRIVATE LIMITED`

**진영엘이 / 선우테크 — NEW ★:**
- 위클리에 없음 — 개발팀 샘플용 공장
- 진영엘이: 샘플 공장
- 선우테크: **전사지 공장** (전사지 생산 전담)
- 출고 후 경리팀 물품대에 별도 정리

**씨앤에스:**
- 위클리에 있음 (MK 위클리에서 분홍=미출고, 노란=출고)

---

### C. 아이템 라인 분리 기준

**9개 필드 중 하나라도 다르면 별도 라인:**
(03.11 미팅 확정)

**코치 주키: RMPO**

**TYPE 필드: HB(핸드백) / FW(풋웨어) 업체 분류**

---

### D. 오더 상태 관리

| 항목 | 확정 내용 |
|------|---------|
| Closed 기준 | 실출고 + B&S 반영 |
| 부분출고 | 월별 처리 |
| 신규/변경/취소 판정 | 색상 + remark 기반 |
| 변경이력 자동화 | MK오더팀: 색상+remark 자동화 요청 / 코치오더팀: 1순위 색상+remark, 2순위 remark만 |

---

### E. 컬러 마스터

| 브랜드 | 컬러 코드 방식 |
|--------|-------------|
| **코치** | P코드 (P13772, P15164 등) — 바이어 부여, 모든 SP 동일 코드 사용 |
| **MK** | 텍스트 컬러명만 (별도 코드 없음) |

**코치 컬러 표시 선호 형식:** `SIGCTEXT BROWN/KHAKI - P13772` (코드 + 컬러명)

**컬러 유효기간 (MK):**
- 4시즌 유효
- 재컨펌 시: 코드(제품명+컬러명) 동일 유지 → 시즌명+날짜만 갱신

**TRIAL NO# 구조 (MK 개발팀 확인):**
- 앞 숫자: 컨펌 시도 차수 (1st 리젝 → 2nd 제출)
- `carry-over`: 기존 지속 컬러 (신규 컬러는 생략)

---

### F. 기타 확정사항

| 항목 | 확정 내용 |
|------|---------|
| 1 INV = 1 partner | 확정 |
| INV NO 연결 | 인보이스 번호로 연결 가능 |
| 베트남 B&S | FAC/BUYER 위치가 한국 B&S와 **역전** 주의 |
| B&S Closed | FAC + BUYER + U-PRICE + AMOUNT 컬럼 확정 |
| TOILE | **도안명** (패턴명/소재명 아님) |

**에이전트 최소 입력 패키지 (코치오더팀 답변):**
1. 새로 온 원본 파일
2. 최신 결과 엑셀
3. 이전 처리 로그
4. 담당자 메모

**예외 검수 SLA:** 당일 처리

---

### G. MK Description 배킹 처리 (F-06 확정)

- `MK SIG SM (OUTLET BACKING)` vs `MK SIG SM (50g nonwoven)` → **별도 제품**
- 같은 배킹이라도 업체 표기 다를 수 있음 → 실제 배킹 다르면 별도 코드
- 90% 동일 배킹 → 코드에서 생략, 10% 특수만 코드에 표기

---

## 이전 03.11 미팅 결정 요약 (참고)

| QID | 내용 | 결과 |
|-----|------|------|
| Q1 | KH EXPORTS 통합 | KH EXPORTS INDIA PRIVATE LIMITED |
| Q2 | HUA QIANG 그룹 | 같은 그룹, 목적지별 분류 |
| Q3 | D'LUXE 역할 | CAM/BATAAN/TARLAC/HK 각각 분리 |
| Q4 | STELLA/SIMONE 등 | 전부 사이트별 분리 |
| Q5 | CHINA/솔토재고/씨앤에스 | 내부계정. 씨앤에스=공장 |
| Q6 | 라인 분리 기준 | 9개 필드 중 1개라도 다르면 분리 |
| Q7 | 코치 주키 | RMPO |
| Q8 | TYPE 필드 | HB/FW 업체 분류 |
| Q9 | 신규/변경/취소 | 색상+remark 기반 |
| Q11 | Closed 기준 | 실출고+B&S 반영 (부분출고=월별) |
| Q12 | 사이트별 출력 | 목적지별 분리 |
| Q13 | B&S 컬럼 | FAC/BUYER/U-PRICE/AMOUNT 확정 |
| Q14 | INV NO 연결 | 인보이스 번호로 연결 (1INV=1partner) |

---

## 신규 발견사항

### 1. 선우테크 = 전사지 공장 ★
- 전사지는 씨앤에스가 아닌 선우테크에서 제작
- 위클리에 없음, 개발팀에서 별도 샘플 출고 관리
- 경리팀 물품대에서만 확인 가능

### 2. DLUXE TARLAC 위클리 표기 확인
- 위클리에 이미 별도 행 존재
- DLUXE PH = DLUXE TARLAC (코치오더팀)
- DLUXE BATAAN = 별도 표기

### 3. 배킹 타입 = 마스터코드 구분 기준 (일부)
- 코치: T코드별로 배킹 따라옴 → 별도 코드 불필요
- MK: 특수 배킹(10%)만 코드에 포함

### 4. 컬러 스탠다드 컨펌 차수(TRIAL NO#) 추적
- 1st, 2nd, 3rd 등 차수 이력 보존 필요
- carry-over 플래그: 기존 시즌에서 이어오는 컬러 여부

---

## ERP 설계 반영 사항

1. **파트너 마스터**: SUPERL 그룹 계층 추가 (SUPERL HK / SIGLO / MONTEREY)
2. **파트너 마스터**: 진영엘이(샘플공장), 선우테크(전사지공장) 내부 계정으로 추가
3. **아이템 코드**: MK = 약어 조합 규칙 확정, T코드 -92 = description 보조 키
4. **컬러 마스터**: 코치=P코드, MK=텍스트 — 분리 관리
5. **컬러 이력**: TRIAL NO# + carry-over + 시즌별 유효기간 추적
6. **변경이력**: 색상(HIGHLIGHT) + remark 자동 기록
7. **베트남 B&S**: FAC/BUYER 역전 처리 별도 로직
8. **Closed 처리**: 실출고 + B&S 반영 기준, 부분출고 = 월말 일괄 처리

---

## 타 파일과의 연결고리
- `INT__erp-survey-mkorder.md`: MK SP 목록 (업체별 파일에서 추출), SUPERL/DLUXE 계층 확인
- `INT__interview1.md`: 파트너 그룹사 계층 최초 언급 (STELLA)
- `MKO__weekly.md`: 씨앤에스 색상 코딩 확인 (분홍=미출고, 노란=출고)
- `SHP__bs-format.md`: B&S FAC/BUYER 컬럼 구조
- `ACC__payments.md`: 물품대 - 진영엘이/선우테크 별도 정리
