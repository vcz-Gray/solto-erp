# INT-004: ERP 설문 - MK오더팀 답변 (03.24).xlsx

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/인터뷰/ERP 설문 - MK오더팀 답변 (03.24).xlsx |
| 형식 | 설문지 + 참조 실데이터 시트 |
| 시트 수 | 12개 |
| 응답자 | MK오더팀 대리 1명 (+ 타팀 미응답 시트 포함) |
| 날짜 | 2026-03-24 |

---

## 시트 목록

| 시트명 | 내용 |
|--------|------|
| MK개발팀 | 설문 양식 (응답 없음) |
| **MK오더팀** | 설문 응답 (주요 내용) |
| **샘플 라벨** | 샘플 라벨 양식 + 자동화 포인트 명시 |
| **오더리스트(유성)** | 유성 공장 오더리스트 실데이터 (170행 x 12컬럼) |
| **오더리스트(씨원)** | 씨원 공장 오더리스트 실데이터 (510행 x 29컬럼) |
| **MK에서 받는 PROJECTION** | MK NY에서 수신하는 원본 PROJECTION (158행 x 15컬럼) |
| **보기 편하게 가공한 PROJECTION** | 솔토가 가공한 PROJECTION (982행 x 10컬럼) |
| **업체별 파일** | SP별 수량 배분 파일 (238행 x 57컬럼) |
| 코치개발팀 | 설문 양식 (응답 없음) |
| 코치오더팀 | 설문 양식 (응답 없음) |
| 경리팀 | 설문 양식 (응답 없음) |
| 출고팀 | 설문 양식 (응답 없음) |

---

## MK오더팀 설문 응답

**응답자:** 대리 / 담당업무: MK오더 정리, 납기 관리, 벌크 관련 샘플 발송 등 벌크 전반

| 질문 | 핵심 답변 |
|------|---------|
| Q1 | 오더 정리 — **피크 때 2~3시간** |
| Q2 | 오더 입력, PI 발송, 업체별 파일 수량 넣기, 공장 오더리스트, **일일 마감 메일(ALLOCATION)**, 샘플 인보이스&라벨 생성 |
| Q3 | 오더 입력 (아이템, 컬러, 숫자 오기입) |
| Q4/Q5 | 위클리 파일 |
| Q7 | 위클리 변경 → 공장 오더리스트 수정 전달 (공장별 방식 다름 — 아래 참조) |
| Q9 | 출고 임박한 오더 변경 시 공장 취소 가능 여부 확인 불가 |
| Q11 | 오더 정리 자동화 |
| Q12 | **MK개발팀이 셋업한 형식/이름 기준** |
| Q15 | 그날 처리해야 할 중요 업무 알림 / 키워드별 알리미 (신규오더/샘플/납기/불량 콜아웃 등) |

**업무 흐름 (Q14):**
```
MK NY로부터 PROJECTION 수주
  → 공장(유성/씨원/씨앤에스) 배분·전달
  → 업체별 파일 생성 (OUTLET/MAINLINE/CUTUP 시트 + 베트남 시트)
  → 실오더 수주 (메일)
  → 위클리 파일에 정리
  → 공장별 오더리스트에 매일 변동사항 전달
  → 솔토 MK 직원 전원에게 당일 변동사항 + 위클리 + 업체별 파일 공유
  → 시즌 완료 (벌크&샘플 전부 출고 ≈ 2~3개월)
```

**공장별 오더리스트 전달 방식 차이 (★):**
- **유성 & 씨앤에스**: 당일 변경된 오더 목록만 전달 (delta 방식)
- **씨원**: 전체 오더를 한 파일에 모아두고 매일 수정해서 전달 (full snapshot 방식)

---

## 참조 시트 상세 분석

### 1. 샘플 라벨 필드

| 필드 | 예시값 | 데이터 출처 | 자동화 가능 여부 |
|------|--------|-----------|--------------|
| TO | SUPERL(HONG KONG) LIMITED | 위클리 [FACTORY NAME] | ✅ 자동 |
| ATTN | Rachel | 메일 발신자명 | ⚠️ 업체마다 담당자 여러명 |
| FROM | SOLTO Industries CO., LTD | 고정값 | ✅ 자동 |
| ITEM NAME | MK SIG SM | 위클리 [MK ARTICLE NAME] | ✅ 자동 |
| PO# | EP-202603/00115 | 위클리 [PO#] | ✅ 자동 |
| COLOR&QTY | OREGANO/LIGHT TONAL - 2m | 위클리 [MATERIAL COLOR] + [Q'ty] | ✅ 자동 |

→ **ATTN(담당자명) 제외 전부 위클리 데이터로 자동 생성 가능**

---

### 2. 오더리스트(유성) — 12컬럼

| 컬럼명 | 예시값 | 비고 |
|--------|--------|------|
| FACTORY NAME | JS CORPORATION | SP명 |
| FACTORY ISSUED PO# | PRE-ORDER | SP 발행 PO번호 |
| MK ARTICLE NAME | MK SIG SEMI LUX SM | 아이템명 |
| MATERIAL COLOR | BLACK | 컬러 |
| MATERIAL ORDER QUANTITY | 0 | 수량(m) |
| 확인해준 날짜 | 2026-03-04 | 공장 확인 날짜 |
| SHIP TO DESTINATION | JAKARTA | 목적지 |
| SHIP TO METHOD | SEA / AIR | 운송 방식 |
| COMMENTS | 03/03 : Cancel 800m (실제 오더로 들어옴) | 날짜별 변동이력 |
| DIVISION | MAINLINE / OUTLET / CUTUP | 사업부 구분 |

- 변동사항 전달 방식: **당일 변동건만 추출해서 전달** (03/03 기준 추가&변경건 헤더로 표시)
- 추가 건: **전체 빨간색 글씨**, 변경 건: **변경된 곳만 빨간색 글씨**

---

### 3. 오더리스트(씨원) — 29컬럼 (유성보다 훨씬 상세)

| 컬럼명 | 예시값 | 비고 |
|--------|--------|------|
| DIVISION | OUTLET | 사업부 구분 |
| FACTORY NAME | VENTURA(HK) TRADING | SP명 |
| PO# | BWA048945 | SP 발행 PO번호 |
| MK ARTICLE NAME | MK SIG MD | 아이템명 |
| COLOR | VANILLA | 컬러 |
| QTY | 1000 | 수량(m) |
| **공정 현황** | 출고완료 / 검사완료 | 생산 공정 상태 |
| **후처리날짜** | 01/27 6200M | 후처리(후공정) 완료일 + 처리 수량 |
| **로트번호** | FA26 1차 / TR26재고 | 생산 배치 구분 |
| BPA | 1 | BPA 여부 |
| 오더 받은 날짜 | 2025-12-26 | |
| 납기 또는 출고일 | 2026-01-27 | |
| Destination | BANGLADESH | 목적지 |
| REMARKS | 01/13 : 납기 변경 | 날짜별 변동이력 |

- 씨원 방식: 전체 시즌 오더를 **하나의 파일에 누적** → 매일 수정하여 발송
- TR26재고 = 이전 시즌(TR=Spring?) 잔여 재고 활용 표시

---

### 4. PROJECTION 원본 (MK NY에서 받는 파일) — 15컬럼

| 컬럼명 | 의미 |
|--------|------|
| SOLTO COMMENTS | 솔토가 추가하는 코멘트 컬럼 (원본에 없는 컬럼) |
| BOM Material Name | 아이템명 (BOM=Bill of Materials) |
| Material Color | 컬러 |
| Department Name | 부서 (Accessories 등) |
| Division | Womens / Mens |
| Sub Brand | Mainline / Outlet / Cutups |
| PRE BUY | 사전 구매 수량 |
| PRE PRE-D1 GROSS | D1 이전 사전 수량 |
| PRE-D1 GROSS | D1 직전 수량 |
| D1 GROSS ~ D5 GROSS | 납기 단계별 수량 (D1=1차 납기, …, D5=5차 납기) |
| TOTAL GROSS | 전체 합계 |

- 단위: 미터(m)
- 구조: 아이템명 → 컬러별 행 → 소계 행 반복
- 소수점 포함 (예: 176.8m) — float 처리 필요

---

### 5. 가공한 PROJECTION (솔토 내부용) — 10컬럼

| 컬럼명 | 예시값 | 비고 |
|--------|--------|------|
| Bom Material Name | DBLSD FLOATER MK SIG SM | 아이템명 |
| Color | BLACK/BLACK | 컬러 |
| Total Q'ty | 2902 | 전체 수량 |
| D1 | 0 | 1차 납기 수량 |
| D2 | 16 | 2차 납기 수량 |
| REMARK | OUTLET | Sub Brand 구분 |
| D3 | 2028 | 3차 납기 수량 |
| D4 | 857 | 4차 납기 수량 |
| (미명명) | 유성 / 씨원 / 씨앤에스 / 베트남 | **공장 배분 정보** |

- 원본 PROJECTION을 솔토 내부 기준으로 재정리
- 시즌·사업부 섹션별로 구분 (OUTLET / MAINLINE / CUTUP)
- 공장 배분 컬럼 추가 (유성/씨원/씨앤에스/베트남/미정)
- 일부 컬러 2개 공장 배분: "앞: 씨원 / 뒤: 유성" 같은 메모

---

### 6. 업체별 파일 (MK SP 전체 목록 확인) — 57컬럼

**이 파일에서 확인된 MK SP 전체 목록:**

| 구분 | SP명 | 국가/지역 |
|------|------|---------|
| 국내 | SIMONE | 한국 |
| 국내 | PUNGKOOK | 한국 |
| 아시아 | JS CORPORATION | 인도네시아(JAKARTA, BOYOLALI) |
| | CNDEGRE INTERNATIONAL | 캄보디아 |
| | FPF | - |
| | FMF | - |
| | K H EXPORTS | 인도 |
| | TANGERINE SKIES | - |
| | AMPERSAND DESIGN | 인도 |
| | GIGI | - |
| | BL LEATHER & SUNGJIN | - |
| | BELT MASTER | 중국 |
| | SUPERL | 캄보디아 |
| | SIGLO | 캄보디아 |
| | MONTEREY MANUFACTURING PHILIPPINES | 필리핀 |
| | VENTURA | 캄보디아 / 방글라데시 |
| | DLUXE | 캄보디아(CAM) / BATAAN / 필리핀(PH) |
| 그룹사 | **HUA QIANG 그룹**: FORTRESS INTERNATIONAL(CAM), HQ FOOTWEAR(CAM), HQ FOOTWEAR(DG), YU JIA CHENG INTERNATIONAL(CAM) | 중국/캄보디아 |
| 그룹사 | **PROPERWELL** (VN) / (HK) | 베트남/홍콩 |
| 그룹사 | **STELLA** (VN) / (INN, HK) | 베트남/인도네시아·홍콩 |
| | POWER LOONG SHOES | 베트남 |
| | JINJIANG HUAANG IMP | 중국 |
| | MERIT ASCENT | 홍콩 |
| | JY LUX FOOTWEAR | 베트남 |
| | VICTORY | 베트남 |
| | WELL GRACE | 캄보디아 |
| | NANTONG FOREMOST | 중국 |
| | DONGGUAN LIDUO SHOES | 중국 |
| | ACCENTURE FOOTWEAR | 방글라데시 |
| | ALPINE APPARELS | 인도 |
| | STRONG HEALTH | 캄보디아 |
| | PT QUEEN | 중국 |
| | JINHUA AISHANG | 캄보디아/중국 |
| | BRALOBA | 홍콩 |
| | FOX | 중국 |
| | FUQING (CHINA) = THUAN PHAT SHOES | 중국/베트남 |
| | RIDER ENTERPRISE | 중국 |
| | THUAN PHAT SHOES COMPANY | 베트남 |

**그룹사 계층 확인됨:**
- HUA QIANG 그룹: 본사 HUA QIANG, 산하 4개 법인
- PROPERWELL: VN 공장 + HK 본사
- STELLA: VN 공장 + INN(인도네시아)/HK 법인
- FUQING(CHINA) = THUAN PHAT SHOES → **같은 업체 다른 이름** (description 정규화 필요 케이스)

**PUNGKOOK PO# 형식 확인:**
`PN-20260130-3142(AD-MKS-8467)` — 국내 바이어 특유의 PO 번호 체계

**업체별 파일 구조:**
- 헤더 행: 시즌 + TOTAL + PROJECTION/RMPO + SP별 컬럼
- 데이터 행: 아이템명 + 컬러 + SP별 할당 수량
- 시즌 단위로 파일 생성, OUTLET/MAINLINE/CUTUP/FOOTWEAR 사업부 별도 시트

---

## 발견된 문제점 (Pain Points)

| 우선순위 | 문제 | 현재 방식 |
|---------|------|---------|
| 🔴 | 공장별 오더리스트 방식 다름 (유성=delta, 씨원=full) — 수동으로 각각 작성 | 각 공장 양식에 맞춰 따로 수기 작성 |
| 🔴 | 샘플 라벨: 위클리 데이터 → 라벨 수기 입력 | 6개 필드 중 5개 위클리에서 복붙 |
| 🔴 | 업체별 파일 수량 업뎃: 위클리 변경 시 업체별도 수동 반영 | |
| 🟡 | 일일 마감 메일 발송 (ALLOCATION) 반복 | |
| 🟡 | PROJECTION 원본 → 가공본 변환 수기 | |

---

## 신규 발견사항

### 1. MK SP 전체 목록 최초 확인
- 총 40+ SP (업체별 파일 컬럼에서 직접 추출)
- HUA QIANG, PROPERWELL, STELLA 등 그룹사 구조 확인

### 2. FUQING(CHINA) = THUAN PHAT SHOES
- 동일 업체가 두 이름으로 관리됨 (중국 법인 vs 베트남 공장)
- Description 정규화 딕셔너리에 반드시 포함

### 3. PUNGKOOK PO# 형식
- `PN-YYYYMMDD-####(##-###-####)` 형식
- 국내 바이어 특유 — 파싱 엔진에서 별도 처리 필요

### 4. 가공 PROJECTION에 공장 배분 포함
- 솔토가 원본 PROJECTION에 공장 배분 컬럼을 추가해서 관리
- 이 정보가 최종 공장 오더리스트의 원천 데이터

### 5. 씨원 오더리스트 공정 현황 컬럼
- `공정 현황`: 출고완료, 검사완료 등 — 현재 진행 단계
- `후처리날짜`: 날짜 + 처리 수량 (예: "01/27 6200M") — 비정형 텍스트
- `로트번호`: FA26 1차, TR26재고 등 — 시즌+차수 정보

---

## ERP 요구사항 도출
1. **위클리 → 샘플 라벨 자동 생성**: 5개 필드 자동 채우기 + ATTN 수동 입력 1개
2. **위클리 → 공장 오더리스트 자동 생성**: 공장별 양식 차이 처리 (유성=delta, 씨원=full)
3. **그룹사 계층 DB**: HUA QIANG, PROPERWELL, STELLA 등 parent-child 관계
4. **SP 통합 마스터**: FUQING = THUAN PHAT SHOES 등 aliases 매핑
5. **PROJECTION 처리**: D1~D5 납기 단계별 수량 → 공장 배분 연결
6. **공정 현황 추적**: 씨원 오더리스트의 공정현황/로트/후처리날짜 구조화 (비정형 텍스트 파싱 필요)

---

## 타 파일과의 연결고리
- `MKO__weekly.md`: 위클리 파일 컬럼 상세 확인 (이 파일에서 참조되는 필드들)
- `MKO__order-list-yusung.md`: 유성 오더리스트 구조 (이 파일의 참조 시트)
- `MKO__order-list-siwon.md`: 씨원 오더리스트 구조 (이 파일의 참조 시트)
- `MKO__projection.md`: PROJECTION 원본 + 가공본 구조
- `MKO__sp-alloc.md`: 업체별 파일 구조
- `INT__erp-survey-basic.md`: 코치오더팀 ML 개념, 경리팀 B&S→물품대 연계
