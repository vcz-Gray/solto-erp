# 요구사항 정의서: 미구현 기능 전체 구현

## 소개

솔토 ERP 시스템의 미구현(❌) 및 부분 구현(⚠️) 기능 41건을 전체 구현하기 위한 요구사항 정의서이다. 6개 팀(MK 개발팀, MK 오더팀, 경리팀, 코치 개발팀, 코치 오더팀, 출고팀)의 요청 사항을 팀별로 그룹화하고, 마스터 요구사항 문서의 요구사항 ID를 참조한다.

## 용어 정의

- **ERP_System**: 솔토 ERP 웹 애플리케이션 (Next.js 14+ App Router 기반)
- **Weekly_Master**: 위클리 마스터 파일 — 모든 오더 데이터의 중앙 허브 (MK 32열, Coach 34열)
- **PO_Analyzer**: PO(Purchase Order) 분석 모듈 — PO 업로드 시 자동 파싱 및 분석
- **Comment_Classifier**: MK Comment 자동 분류 모듈 — 이메일/코멘트 기반 Approved/Rejected 분류
- **Label_Generator**: 라벨 자동 생성 모듈 — PO/개발차트 기반 라벨 생성 및 오타 검출
- **Design_Comparator**: 도안 비교 시스템 — 변경점 하이라이트 및 유사 문서 연결
- **File_Recommender**: AI 기반 파일 추천 모듈 — 관련 파일 자동 추천 및 유사 문서 연결
- **Invoice_Generator**: 인보이스 자동 생성 모듈 — 위클리 기반 업체별 인보이스 생성
- **Material_Selector**: 자재 자동 선별 모듈 — 출고 대상 자재 자동 필터링 및 선별
- **PI_Manager**: PI(Proforma Invoice) 관리 모듈 — PI 생성 및 차트 연동
- **Gmail_Integrator**: Gmail 연동 모듈 — 이메일 자동 분류 및 폴더 이동
- **BS_Automator**: B&S(Buying & Selling) 자동화 모듈 — 업체별 정리 시트 자동 반영
- **Submission_Generator**: Submission form 자동 생성 모듈 — 라벨 + submission form 엑셀 저장
- **Order_Exporter**: 오더 정리 파일 엑셀 추출 모듈
- **Sample_Tracker**: 샘플 용도별 m 수 체크 및 정리파일 추출 모듈
- **Deadline_Alerter**: 납기 알람 모듈 — N일 전 자동 알림
- **PSD_Extractor**: PSD 파일 정보 추출 모듈 — 도수/분판 정보 엑셀 저장
- **VN_Invoice_Generator**: VN 샘플 전용 인보이스 SP별 생성 모듈
- **Weekly_Mailer**: 위클리 데이터 기반 weekly mail 자동 완성 모듈
- **ECV_Processor**: ECV 파일 데이터 엑셀 자동화 모듈
- **VN_BS_Generator**: 베트남 위클리 기반 SP별 B&S 자동 생성 모듈
- **Transfer_Organizer**: 전사지 파일 정리 모듈 — Connie/Reservation/rmpo/다른plan/Blanket 수량 정리
- **VN_Stock_Manager**: 베트남 재고 입력 모듈 — 베트남 전용 재고 입력 UI
- **Weekly_Transfer_Importer**: 위클리 기반 전사지 현황 자동 입력 모듈
- **Transaction_Statement_Generator**: 거래명세표 생성 모듈 — 시몬느/풍국 전용
- **Shipment_List_Generator**: 출고예정 리스트 자동 생성 모듈 — 시몬느/풍국 전용
- **Booking_Detail_Generator**: 풍국 부킹 디테일 자동 생성 모듈
- **Packing_Contract_Generator**: 패킹리스트/contract file 생성 모듈
- **BS_Sorting_Importer**: 인보이스 sorting 기반 B&S 자동 입력 모듈
- **Forwarder_Booking_Automator**: 포워더 부킹 자동화 모듈
- **SP**: Supplier(공급업체/봉제업체)
- **B&S**: Buying & Selling 장부
- **PI**: Proforma Invoice
- **CI**: Commercial Invoice
- **PL**: Packing List
- **FDS**: Factory Data Sheet
- **PSD**: Photoshop Document
- **ECV**: Export Control Value 파일
- **VN**: Vietnam (베트남)
- **MK**: Michael Kors 브랜드
- **Coach**: Coach 브랜드
- **ETD**: Estimated Time of Departure (출고 예정일)

---

## 요구사항

---

### 요구사항 1: 재고 초과 전용 분석 (MK 개발팀)

**User Story:** MK 개발팀 담당자로서, PO 수신 시 재고 초과 여부를 전용 분석 화면에서 확인하고 싶다. 이를 통해 과잉 재고 리스크를 사전에 파악할 수 있다.

**참조:** 마스터 요구사항 T-06, requirements-status.md MK 개발팀 §1

#### 수용 기준

1. WHEN PO_Analyzer가 PO 파싱을 완료하면, THE ERP_System SHALL 해당 PO의 각 아이템에 대해 현재 재고 수량과 오더 수량을 비교하여 재고 초과 여부를 판정한다.
2. WHEN 재고 초과가 감지되면, THE ERP_System SHALL 초과 수량, 초과 비율(%), 해당 아이템명, 현재 재고량, 신규 오더 수량을 포함한 분석 결과를 표시한다.
3. THE ERP_System SHALL 재고 초과 전용 분석 화면(/anomaly/stock-excess)을 제공하며, 아이템별 초과 현황을 테이블 형태로 표시한다.
4. WHEN 사용자가 재고 초과 분석 화면에서 필터를 적용하면, THE ERP_System SHALL 시즌, 브랜드, 공장, 초과 비율 범위로 필터링된 결과를 반환한다.
5. IF 재고 데이터가 존재하지 않는 아이템이 포함된 경우, THEN THE ERP_System SHALL 해당 아이템을 "재고 미등록" 상태로 표시하고 분석 대상에서 제외한다.

### 요구사항 2: PO 기반 발주 필요 리스트 자동 생성 (MK 개발팀)

**User Story:** MK 개발팀 담당자로서, PO 데이터를 기반으로 발주가 필요한 자재 리스트를 자동으로 생성하고 싶다. 이를 통해 수작업 발주 리스트 작성 시간을 절약할 수 있다.

**참조:** 마스터 요구사항 G-19, requirements-status.md MK 개발팀 §1

#### 수용 기준

1. WHEN 신규 PO가 승인되면, THE PO_Analyzer SHALL PO의 각 오더 라인에 대해 현재 재고와 비교하여 발주 필요 수량을 자동 계산한다.
2. THE ERP_System SHALL 발주 필요 리스트 화면(/po/reorder-list)을 제공하며, 아이템명, 필요 수량, 현재 재고, 부족 수량, 추천 발주 수량을 테이블로 표시한다.
3. WHEN 사용자가 발주 필요 리스트에서 아이템을 선택하면, THE ERP_System SHALL 해당 아이템의 과거 발주 이력, 리드타임, MOQ(최소 주문 수량)를 참조하여 추천 발주 수량을 계산한다.
4. THE ERP_System SHALL 발주 필요 리스트를 엑셀 파일로 내보내기 기능을 제공한다.
5. IF 재고 데이터가 없는 아이템이 포함된 경우, THEN THE ERP_System SHALL 해당 아이템을 "재고 미확인" 상태로 표시하고 수동 확인을 요청하는 알림을 생성한다.

### 요구사항 3: MK Comment Approved/Rejected 자동 분류 (MK 개발팀)

**User Story:** MK 개발팀 담당자로서, MK 바이어의 칼라 코멘트를 자동으로 Approved/Rejected로 분류하고 싶다. 이를 통해 수작업 분류 시간을 절약하고 개발차트를 신속하게 업데이트할 수 있다.

**참조:** 마스터 요구사항 L-02(color_comments), requirements-status.md MK 개발팀 §2

#### 수용 기준

1. WHEN 이메일 또는 코멘트 데이터가 수신되면, THE Comment_Classifier SHALL 코멘트 본문을 AI(OpenAI/Claude)로 분석하여 Approved, Rejected, Pending 중 하나로 자동 분류한다.
2. THE Comment_Classifier SHALL 분류 결과에 대해 신뢰도(confidence) 점수를 0.0~1.0 범위로 함께 표시한다.
3. WHEN 신뢰도가 0.85 이상인 경우, THE Comment_Classifier SHALL 해당 분류 결과를 자동 확정하고 개발차트(development_records)의 color_comment 상태를 업데이트한다.
4. WHEN 신뢰도가 0.85 미만인 경우, THE Comment_Classifier SHALL 해당 코멘트를 수동 확인 큐에 추가하고 담당자에게 알림을 전송한다.
5. THE ERP_System SHALL MK Comment 분류 현황 화면을 제공하며, 자동 분류 건수, 수동 확인 대기 건수, 분류 정확도 통계를 표시한다.
6. IF 코멘트 본문이 비어있거나 파싱할 수 없는 형식인 경우, THEN THE Comment_Classifier SHALL 해당 코멘트를 "분류 불가" 상태로 표시하고 원본 데이터를 보존한다.

### 요구사항 4: 공장 전달용 한국어 핵심 요약 생성 (MK 개발팀) ❌

**User Story:** MK 개발팀 담당자로서, 영문 MK 바이어 코멘트를 한국어로 핵심 요약하여 한국 공장에 전달하고 싶다. 이를 통해 공장 담당자가 영문 코멘트를 해석하는 시간을 절약할 수 있다.

**참조:** requirements-status.md MK 개발팀 §2

#### 수용 기준

1. WHEN 사용자가 MK 코멘트에 대해 "한국어 요약 생성" 버튼을 클릭하면, THE ERP_System SHALL AI(OpenAI/Claude)를 사용하여 영문 코멘트를 한국어 핵심 요약으로 변환한다.
2. THE ERP_System SHALL 요약 결과에 원본 영문 코멘트, 한국어 요약, 핵심 액션 아이템(수정 요청, 승인 조건 등)을 구분하여 표시한다.
3. WHEN 요약이 생성되면, THE ERP_System SHALL 요약 결과를 클립보드에 복사하거나 카카오톡/이메일로 직접 전송할 수 있는 기능을 제공한다.
4. THE ERP_System SHALL 일괄 요약 기능을 제공하여 여러 코멘트를 한 번에 한국어 요약으로 변환한다.
5. IF AI 요약 생성에 실패한 경우, THEN THE ERP_System SHALL 에러 메시지를 표시하고 원본 코멘트를 그대로 표시한다.

### 요구사항 5: Comment 기반 개발차트 자동 업데이트 (MK 개발팀)

**User Story:** MK 개발팀 담당자로서, MK 바이어 코멘트의 분류 결과(Approved/Rejected)가 개발차트에 자동으로 반영되기를 원한다. 이를 통해 개발차트를 수동으로 업데이트하는 작업을 제거할 수 있다.

**참조:** 마스터 요구사항 L-02, requirements-status.md MK 개발팀 §2

#### 수용 기준

1. WHEN Comment_Classifier가 코멘트를 Approved로 분류하면, THE ERP_System SHALL 해당 아이템의 개발차트(development_records)에서 dev_status를 "CONFIRMED"로, color_comment를 "APPROVED"로 자동 업데이트한다.
2. WHEN Comment_Classifier가 코멘트를 Rejected로 분류하면, THE ERP_System SHALL 해당 아이템의 개발차트에서 dev_status를 "REVISION_REQUIRED"로, color_comment를 "REJECTED"로 자동 업데이트하고 거부 사유를 기록한다.
3. THE ERP_System SHALL 자동 업데이트 전에 변경 내용을 미리보기로 표시하고 담당자 확인 후 적용하는 옵션을 제공한다.
4. THE ERP_System SHALL 자동 업데이트 이력을 audit_logs에 기록하며, 변경 전/후 값, 변경 시각, 트리거 코멘트 ID를 포함한다.
5. IF 코멘트에 해당하는 개발차트 레코드를 찾을 수 없는 경우, THEN THE ERP_System SHALL "매칭 실패" 알림을 담당자에게 전송하고 수동 매칭을 요청한다.

### 요구사항 6: 라벨 오타 자동 검출 (MK 개발팀) ❌

**User Story:** MK 개발팀 담당자로서, 생성된 라벨의 오타를 자동으로 검출하고 싶다. 이를 통해 오타가 포함된 라벨이 공장에 전달되는 것을 방지할 수 있다.

**참조:** requirements-status.md MK 개발팀 §3

#### 수용 기준

1. WHEN Label_Generator가 라벨을 생성하면, THE ERP_System SHALL 라벨 내 텍스트를 마스터 데이터(products, colors, suppliers)와 대조하여 오타를 자동 검출한다.
2. THE ERP_System SHALL 검출된 오타를 원본 텍스트, 추천 수정 텍스트, 오타 유형(철자 오류, 코드 불일치, 누락 정보)과 함께 표시한다.
3. WHEN 오타가 검출되면, THE ERP_System SHALL 라벨 미리보기 화면에서 오타 위치를 하이라이트하고 수정 제안을 인라인으로 표시한다.
4. THE ERP_System SHALL 오타 검출 결과를 "오타 없음", "경고(N건)", "오류(N건)" 상태로 구분하여 라벨 목록에 표시한다.
5. IF 마스터 데이터에 등록되지 않은 신규 용어가 포함된 경우, THEN THE ERP_System SHALL 해당 용어를 "미등록 용어" 경고로 표시하고 마스터 데이터 등록을 제안한다.

### 요구사항 7: 도안 변경점 하이라이트 (MK 개발팀)

**User Story:** MK 개발팀 담당자로서, 기존 도안과 신규 도안의 변경점을 시각적으로 하이라이트하여 확인하고 싶다. 이를 통해 도안 변경 사항을 빠르게 파악할 수 있다.

**참조:** 마스터 요구사항 U-04, requirements-status.md MK 개발팀 §5

#### 수용 기준

1. WHEN 사용자가 두 도안을 비교 대상으로 선택하면, THE Design_Comparator SHALL 두 이미지의 픽셀 차이를 분석하여 변경된 영역을 자동 감지한다.
2. THE Design_Comparator SHALL 변경 영역을 원본 도안 위에 반투명 색상(빨간색)으로 오버레이하여 하이라이트한다.
3. THE ERP_System SHALL 나란히 비교(side-by-side) 뷰와 오버레이 비교 뷰를 모두 제공한다.
4. THE ERP_System SHALL 변경 비율(%), 변경 영역 수, 변경 유형(색상 변경, 패턴 변경, 크기 변경)을 요약 정보로 표시한다.
5. IF 두 도안의 해상도 또는 크기가 다른 경우, THEN THE Design_Comparator SHALL 자동으로 크기를 정규화한 후 비교를 수행한다.

### 요구사항 8: AI 기반 파일 자동 추천 및 유사 문서 연결 (MK 개발팀) ❌

**User Story:** MK 개발팀 담당자로서, 현재 작업 중인 아이템과 관련된 파일을 AI가 자동으로 추천하고, 유사한 문서를 자동으로 연결해주기를 원한다. 이를 통해 관련 자료를 찾는 시간을 절약할 수 있다.

**참조:** 마스터 요구사항 U-05, requirements-status.md MK 개발팀 §6

#### 수용 기준

1. WHEN 사용자가 특정 아이템/오더/개발 레코드를 조회하면, THE File_Recommender SHALL 해당 엔티티와 관련된 파일(PO, 도안, 테스트 결과, 라벨 등)을 자동으로 추천하여 사이드 패널에 표시한다.
2. THE File_Recommender SHALL 파일 추천 시 관련도 점수를 0.0~1.0 범위로 표시하며, 관련도 0.7 이상인 파일만 추천 목록에 포함한다.
3. WHEN 사용자가 파일을 업로드하면, THE File_Recommender SHALL 파일 내용(텍스트, 메타데이터)을 분석하여 기존 파일 중 유사한 문서를 자동으로 연결 제안한다.
4. THE ERP_System SHALL 유사 문서 연결을 수동으로 승인/거부할 수 있는 UI를 제공한다.
5. THE ERP_System SHALL 파일 추천 이력을 기록하고, 사용자의 승인/거부 피드백을 학습하여 추천 정확도를 개선한다.
6. IF 관련 파일이 존재하지 않는 경우, THEN THE File_Recommender SHALL "관련 파일 없음" 메시지를 표시한다.

---

### 요구사항 9: 위클리 기반 업체별 인보이스 자동 생성 (MK 오더팀)

**User Story:** MK 오더팀 담당자로서, 위클리 마스터 데이터를 기반으로 업체별 샘플 인보이스를 자동으로 생성하고 싶다. 이를 통해 수작업 인보이스 작성 시간을 절약할 수 있다.

**참조:** requirements-status.md MK 오더팀 §1

#### 수용 기준

1. WHEN 사용자가 "인보이스 자동 생성" 기능을 실행하면, THE Invoice_Generator SHALL Weekly_Master에서 출고 대상 오더 라인을 업체(SP)별로 그룹핑하여 인보이스를 자동 생성한다.
2. THE Invoice_Generator SHALL 인보이스 번호를 ST-{YY}-{지역코드}{순번} 형식(예: ST-26-V0001)으로 자동 채번한다.
3. THE Invoice_Generator SHALL 생성된 인보이스를 PDF 및 엑셀 형식으로 다운로드할 수 있는 기능을 제공한다.
4. WHEN 인보이스가 생성되면, THE ERP_System SHALL 해당 오더 라인의 invoice_number 필드를 자동 업데이트한다.
5. THE ERP_System SHALL 인보이스 미리보기 화면에서 수정 후 확정할 수 있는 기능을 제공한다.
6. IF 오더 라인에 필수 정보(수량, 단가, 업체명)가 누락된 경우, THEN THE Invoice_Generator SHALL 해당 라인을 "정보 누락" 상태로 표시하고 인보이스 생성에서 제외한다.

### 요구사항 10: 자재 자동 선별 (MK 오더팀)

**User Story:** MK 오더팀 담당자로서, 출고 대상 자재를 자동으로 선별하여 필수 항목이 자동 기입되기를 원한다. 이를 통해 수작업 자재 선별 및 입력 시간을 절약할 수 있다.

**참조:** requirements-status.md MK 오더팀 §1

#### 수용 기준

1. WHEN 사용자가 출고 등록 화면에서 업체를 선택하면, THE Material_Selector SHALL 해당 업체의 미출고 오더 라인 중 출고 가능한 자재를 자동으로 필터링하여 표시한다.
2. THE Material_Selector SHALL 자재 선별 시 재고 수량, 오더 수량, 납기일, 우선순위를 기준으로 자동 정렬한다.
3. WHEN 자재가 선별되면, THE ERP_System SHALL 아이템명, 칼라, 수량, 단가, 업체 담당자 정보를 자동으로 기입한다.
4. THE ERP_System SHALL 자동 선별 결과를 사용자가 수정할 수 있는 편집 기능을 제공한다.
5. IF 선별 가능한 자재가 없는 경우, THEN THE Material_Selector SHALL "출고 가능 자재 없음" 메시지를 표시한다.

### 요구사항 11: 개발팀 PENDING 차트 연동 (MK 오더팀)

**User Story:** MK 오더팀 담당자로서, PI 생성 시 개발팀의 PENDING 차트와 연동하여 미컨펌 오더를 자동으로 구분하고 싶다. 이를 통해 미컨펌 오더에 대한 PI 발송 실수를 방지할 수 있다.

**참조:** 마스터 요구사항 H-01, requirements-status.md MK 오더팀 §2

#### 수용 기준

1. WHEN PI_Manager가 PI 대상 오더 라인을 조회하면, THE ERP_System SHALL development_records 테이블의 dev_status를 참조하여 각 오더 라인의 컨펌 상태(CONFIRMED/PENDING/REJECTED)를 표시한다.
2. THE ERP_System SHALL PENDING 상태의 오더 라인을 노란색 배경으로 하이라이트하고, REJECTED 상태를 빨간색으로 표시한다.
3. WHEN 사용자가 PENDING 상태의 오더 라인을 PI에 포함하려고 하면, THE ERP_System SHALL "미컨펌 오더 포함" 경고 다이얼로그를 표시하고 확인을 요청한다.
4. THE ERP_System SHALL PI 대상 화면에서 "컨펌 완료만 표시" 필터 옵션을 제공한다.
5. IF 개발차트에 해당 오더 라인의 레코드가 없는 경우, THEN THE ERP_System SHALL 해당 라인을 "개발 정보 없음" 상태로 표시한다.

### 요구사항 12: STANDARD 차트 연동 컨펌 만료 오더 자동 구분 (MK 오더팀) ❌

**User Story:** MK 오더팀 담당자로서, STANDARD 차트와 연동하여 컨펌이 만료된 오더를 자동으로 구분하고 싶다. 이를 통해 만료된 컨펌 기반의 오더 처리 실수를 방지할 수 있다.

**참조:** requirements-status.md MK 오더팀 §2

#### 수용 기준

1. THE ERP_System SHALL 각 오더 라인의 컨펌 만료일(confirm_expiry_date)을 관리하는 필드를 제공한다.
2. WHEN 현재 날짜가 컨펌 만료일을 초과한 오더 라인이 존재하면, THE ERP_System SHALL 해당 라인을 "컨펌 만료" 상태로 자동 표시하고 회색 배경으로 하이라이트한다.
3. THE ERP_System SHALL 컨펌 만료 오더 전용 필터를 제공하여 만료된 오더만 조회할 수 있다.
4. WHEN 컨펌 만료 오더에 대해 출고 또는 PI 생성을 시도하면, THE ERP_System SHALL "컨펌 만료 오더" 경고를 표시하고 재컨펌 요청 프로세스를 안내한다.
5. THE ERP_System SHALL 컨펌 만료 예정(D-7, D-3) 오더에 대해 담당자에게 사전 알림을 전송한다.

### 요구사항 13: Gmail 폴더 이동 (MK 오더팀)

**User Story:** MK 오더팀 담당자로서, 특정 바이어의 이메일을 자동으로 지정 폴더(Gmail 라벨)로 이동시키고 싶다. 이를 통해 이메일 정리 시간을 절약할 수 있다.

**참조:** 마스터 요구사항 R-\*, requirements-status.md MK 오더팀 §3

#### 수용 기준

1. WHEN Gmail_Integrator가 이메일을 분류하면, THE ERP_System SHALL 분류 규칙에 따라 해당 이메일에 Gmail 라벨을 자동으로 적용한다.
2. THE ERP_System SHALL Gmail 라벨 매핑 규칙 관리 화면을 제공하며, 바이어 이메일 주소/도메인 → Gmail 라벨 매핑을 설정할 수 있다.
3. WHEN 이메일 분류 규칙에 "폴더 이동" 액션이 설정된 경우, THE Gmail_Integrator SHALL Gmail API를 통해 해당 이메일의 라벨을 변경(이동)한다.
4. THE ERP_System SHALL 폴더 이동 이력을 기록하며, 이동된 이메일 수, 대상 라벨, 이동 시각을 조회할 수 있다.
5. IF Gmail API 호출에 실패한 경우, THEN THE Gmail_Integrator SHALL 실패 이력을 기록하고 재시도 큐에 추가한다.

---

### 요구사항 14: B&S 업체별 정리 시트 자동 반영 (경리팀)

**User Story:** 경리팀 담당자로서, B&S 원본 데이터를 업체별 정리 시트에 자동으로 반영하고 싶다. 이를 통해 수작업 데이터 복사 및 정리 시간을 절약할 수 있다.

**참조:** 마스터 요구사항 K-\*, requirements-status.md 경리팀 §1

#### 수용 기준

1. WHEN B&S 레코드가 생성 또는 업데이트되면, THE BS_Automator SHALL 해당 레코드를 업체(SP, FULIN 등)별로 자동 분류하여 업체별 정리 시트 뷰에 반영한다.
2. THE ERP_System SHALL 업체별 B&S 정리 시트 화면(/bs/by-supplier)을 제공하며, 업체별 매입/매출 합계, 미수금/미지급금 현황을 표시한다.
3. THE ERP_System SHALL 업체별 정리 시트를 엑셀 파일로 내보내기 기능을 제공하며, 기존 엑셀 양식과 동일한 형식을 유지한다.
4. WHEN 사용자가 기간 필터를 적용하면, THE BS_Automator SHALL 해당 기간의 B&S 데이터만 업체별로 정리하여 표시한다.
5. IF B&S 레코드에 업체 정보가 누락된 경우, THEN THE BS_Automator SHALL 해당 레코드를 "업체 미지정" 그룹에 표시하고 업체 배정을 요청하는 알림을 생성한다.

### 요구사항 15: 정리 위치(색상 기준) 자동 입력 구조 (경리팀) ❌

**User Story:** 경리팀 담당자로서, B&S 정리 시 색상 기준에 따른 정리 위치가 자동으로 입력되기를 원한다. 이를 통해 수작업 색상 코딩 및 위치 입력 시간을 절약할 수 있다.

**참조:** requirements-status.md 경리팀 §1

#### 수용 기준

1. THE ERP_System SHALL B&S 레코드의 카테고리(매입/매출/샘플/벌크 등)에 따라 색상 코드를 자동으로 할당하는 규칙 테이블을 제공한다.
2. WHEN B&S 레코드가 생성되면, THE BS_Automator SHALL 카테고리 및 업체 유형에 따라 정리 위치(행/열 좌표 또는 시트 탭)를 자동으로 결정한다.
3. THE ERP_System SHALL 색상 기준 규칙 관리 화면을 제공하며, 관리자가 카테고리→색상→위치 매핑을 설정할 수 있다.
4. THE ERP_System SHALL B&S 정리 시트에서 각 레코드를 해당 색상으로 배경 하이라이트하여 표시한다.
5. IF 매핑 규칙에 해당하지 않는 카테고리가 발생한 경우, THEN THE BS_Automator SHALL 해당 레코드를 "미분류" 상태로 표시하고 관리자에게 규칙 추가를 요청하는 알림을 생성한다.

---

### 요구사항 16: Submission form 자동 생성 + 엑셀 저장 (코치 개발팀)

**User Story:** 코치 개발팀 담당자로서, 라벨 파일과 원단 정보를 입력하면 submission form이 자동으로 생성되어 엑셀로 저장되기를 원한다. 이를 통해 수작업 submission form 작성 시간을 절약할 수 있다.

**참조:** requirements-status.md 코치 개발팀 §1

#### 수용 기준

1. WHEN 사용자가 라벨 데이터와 원단 정보를 입력하면, THE Submission_Generator SHALL Coach 브랜드 submission form 양식에 맞춰 데이터를 자동 매핑하여 form을 생성한다.
2. THE Submission_Generator SHALL 생성된 submission form을 엑셀(.xlsx) 파일로 다운로드할 수 있는 기능을 제공한다.
3. THE ERP_System SHALL submission form 미리보기 화면을 제공하며, 생성 전 데이터를 확인하고 수정할 수 있다.
4. THE Submission_Generator SHALL 라벨 생성과 submission form 생성을 연속 워크플로우로 처리하여 한 번의 입력으로 두 산출물을 생성한다.
5. IF 필수 입력 항목(아이템명, 칼라, 원단 정보)이 누락된 경우, THEN THE Submission_Generator SHALL 누락 항목을 표시하고 form 생성을 차단한다.

### 요구사항 17: 오더정리파일 엑셀 추출 (코치 개발팀)

**User Story:** 코치 개발팀 담당자로서, Sample PO를 입력하면 오더정리파일이 자동으로 정리되어 엑셀로 추출되기를 원한다. 이를 통해 수작업 오더 정리 시간을 절약할 수 있다.

**참조:** requirements-status.md 코치 개발팀 §2

#### 수용 기준

1. WHEN PO가 파싱되어 오더 라인이 생성되면, THE Order_Exporter SHALL 코치 개발팀 오더정리파일 양식에 맞춰 데이터를 자동 정리한다.
2. THE Order_Exporter SHALL 정리된 오더 데이터를 엑셀(.xlsx) 파일로 내보내기 기능을 제공하며, 기존 엑셀 양식과 동일한 열 구조를 유지한다.
3. THE ERP_System SHALL 오더정리파일 미리보기 화면을 제공하며, 내보내기 전 데이터를 확인하고 수정할 수 있다.
4. WHEN 사용자가 시즌 또는 플랜 필터를 적용하면, THE Order_Exporter SHALL 해당 조건에 맞는 오더만 정리하여 추출한다.
5. IF 오더 라인에 필수 정보가 누락된 경우, THEN THE Order_Exporter SHALL 누락 항목을 하이라이트하고 엑셀 내 해당 셀에 "미입력" 표시를 포함한다.

### 요구사항 18: 용도별 m 수 체크 + 정리파일 추출 (코치 개발팀)

**User Story:** 코치 개발팀 담당자로서, 샘플 용도별로 사용한 미터(m) 수를 체크하고 정리파일로 추출하고 싶다. 이를 통해 샘플 원단 사용량을 정확하게 추적할 수 있다.

**참조:** 마스터 요구사항 AC-\*, requirements-status.md 코치 개발팀 §2

#### 수용 기준

1. THE Sample_Tracker SHALL 샘플 용도(개발/테스트/재현/기타)별로 사용한 미터 수를 입력하고 조회할 수 있는 화면을 제공한다.
2. WHEN 사용자가 샘플 출고를 등록하면, THE Sample_Tracker SHALL 용도, 칼라, 사용 미터 수를 기록하고 잔여 재고를 자동 차감한다.
3. THE Sample_Tracker SHALL 용도별 사용량 요약을 칼라별, 시즌별로 집계하여 표시한다.
4. THE ERP_System SHALL 용도별 사용량 정리파일을 엑셀(.xlsx)로 내보내기 기능을 제공한다.
5. IF 잔여 재고보다 많은 수량을 출고하려는 경우, THEN THE Sample_Tracker SHALL "재고 부족" 경고를 표시하고 출고를 차단한다.

### 요구사항 19: 납기 N일 전 자동 알람 (코치 개발팀)

**User Story:** 코치 개발팀 담당자로서, 샘플 납기 N일 전에 자동 알람을 받고 싶다. 이를 통해 납기를 놓치는 것을 방지할 수 있다.

**참조:** 마스터 요구사항 W-06, AB-06, requirements-status.md 코치 개발팀 §3

#### 수용 기준

1. THE Deadline_Alerter SHALL 사용자별 알림 설정 화면에서 납기 알림 일수(기본값: D-7, D-3, D-1)를 설정할 수 있는 기능을 제공한다.
2. WHEN 현재 날짜가 납기일 N일 전에 도달하면, THE Deadline_Alerter SHALL 해당 오더 라인의 아이템명, 칼라, 납기일, 잔여 일수를 포함한 알림을 인앱 및 이메일로 전송한다.
3. THE Deadline_Alerter SHALL 매일 스케줄러(Cron)를 통해 납기 임박 오더를 자동 스캔한다.
4. THE ERP_System SHALL 납기 임박 오더 대시보드 위젯을 제공하며, D-7 이내 오더를 긴급도별로 정렬하여 표시한다.
5. IF 납기일이 설정되지 않은 오더 라인이 존재하면, THEN THE Deadline_Alerter SHALL 해당 라인을 "납기 미설정" 상태로 표시하고 알림 대상에서 제외한다.

### 요구사항 20: PSD 추출 결과 엑셀 저장 (코치 개발팀)

**User Story:** 코치 개발팀 담당자로서, PSD 파일에서 추출한 도수/분판 정보를 엑셀 파일로 저장하고 싶다. 이를 통해 전사지 관리에 필요한 데이터를 효율적으로 정리할 수 있다.

**참조:** requirements-status.md 코치 개발팀 §4

#### 수용 기준

1. WHEN PSD_Extractor가 PSD 파일에서 도수, 분판수, 색수 정보를 추출하면, THE ERP_System SHALL 추출 결과를 엑셀(.xlsx) 파일로 다운로드할 수 있는 기능을 제공한다.
2. THE ERP_System SHALL 엑셀 파일에 아이템명, 칼라, 도수, 분판수, 색수, 추출일시를 포함한다.
3. THE ERP_System SHALL 여러 PSD 파일의 추출 결과를 하나의 엑셀 파일로 일괄 내보내기 기능을 제공한다.
4. WHEN 추출 결과가 전사지 레코드에 반영되면, THE ERP_System SHALL 엑셀 내보내기 시 전사지 레코드 ID를 함께 포함한다.
5. IF PSD 파일에서 정보 추출에 실패한 경우, THEN THE PSD_Extractor SHALL 실패 사유를 기록하고 해당 파일을 "추출 실패" 상태로 표시한다.

### 요구사항 21: VN 샘플 전용 인보이스 SP별 생성 (코치 개발팀)

**User Story:** 코치 개발팀 담당자로서, 베트남 샘플 발송 후 SP(공급업체)별로 인보이스를 자동 생성하고 싶다. 이를 통해 수작업 인보이스 작성 시간을 절약할 수 있다.

**참조:** requirements-status.md 코치 개발팀 §5

#### 수용 기준

1. WHEN 사용자가 VN 샘플 출고를 등록하면, THE VN_Invoice_Generator SHALL 출고 데이터를 SP별로 그룹핑하여 인보이스를 자동 생성한다.
2. THE VN_Invoice_Generator SHALL 인보이스 번호를 ST-{YY}-V{순번} 형식으로 자동 채번하며, VN 샘플 전용 번호 체계를 유지한다.
3. THE VN_Invoice_Generator SHALL 생성된 인보이스를 PDF 형식으로 미리보기 및 다운로드할 수 있는 기능을 제공한다.
4. THE ERP_System SHALL SP별 인보이스 목록 화면을 제공하며, 생성일, SP명, 금액, 상태를 표시한다.
5. IF 출고 데이터에 SP 정보가 누락된 경우, THEN THE VN_Invoice_Generator SHALL 해당 출고 건을 "SP 미지정" 상태로 표시하고 인보이스 생성에서 제외한다.

---

### 요구사항 22: 위클리 데이터 기반 weekly mail 자동 완성 (코치 오더팀)

**User Story:** 코치 오더팀 담당자로서, 위클리 데이터를 기반으로 weekly mail 내용을 자동으로 완성하고 싶다. 이를 통해 매주 반복되는 메일 작성 시간을 절약할 수 있다.

**참조:** requirements-status.md 코치 오더팀 §4

#### 수용 기준

1. WHEN 사용자가 "weekly mail 생성" 기능을 실행하면, THE Weekly_Mailer SHALL Weekly_Master에서 해당 주의 오더 현황(신규 PO, 출고 완료, 미출고 잔량, 납기 임박)을 자동 집계한다.
2. THE Weekly_Mailer SHALL 집계된 데이터를 사전 정의된 이메일 템플릿에 자동 매핑하여 메일 본문을 생성한다.
3. THE ERP_System SHALL 생성된 메일 본문을 미리보기 화면에서 확인하고 수정할 수 있는 기능을 제공한다.
4. WHEN 사용자가 메일 발송을 확정하면, THE Weekly_Mailer SHALL Gmail API를 통해 지정된 수신자에게 메일을 발송한다.
5. THE ERP_System SHALL weekly mail 발송 이력을 기록하며, 발송일, 수신자, 메일 내용 요약을 조회할 수 있다.
6. IF Weekly_Master에 해당 주의 데이터가 없는 경우, THEN THE Weekly_Mailer SHALL "데이터 없음" 메시지를 표시하고 메일 생성을 차단한다.

### 요구사항 23: ECV 파일 데이터 엑셀 자동화 (코치 오더팀) ❌

**User Story:** 코치 오더팀 담당자로서, ECV 파일의 데이터를 자동으로 파싱하여 필요한 데이터를 엑셀로 변환하고 싶다. 이를 통해 수작업 ECV 데이터 정리 시간을 절약할 수 있다.

**참조:** requirements-status.md 코치 오더팀 §1

#### 수용 기준

1. WHEN 사용자가 ECV 파일을 업로드하면, THE ECV_Processor SHALL 파일을 파싱하여 필요한 데이터 필드(아이템, 칼라, 수량, 단가, 납기 등)를 자동 추출한다.
2. THE ECV_Processor SHALL 추출된 데이터를 미리보기 화면에서 테이블 형태로 표시하고 사용자가 확인할 수 있다.
3. THE ECV_Processor SHALL 확인된 데이터를 엑셀(.xlsx) 파일로 내보내기 기능을 제공하며, 코치 오더팀 양식에 맞춘 열 구조를 유지한다.
4. THE ERP_System SHALL ECV 파일 업로드 이력을 관리하며, 업로드일, 파일명, 추출 건수를 조회할 수 있다.
5. IF ECV 파일 형식이 지원되지 않거나 파싱에 실패한 경우, THEN THE ECV_Processor SHALL 에러 메시지와 지원 형식 안내를 표시한다.

---

### 요구사항 24: 베트남 위클리 기반 SP별 B&S 자동 생성 (출고팀)

**User Story:** 출고팀 담당자로서, 베트남 위클리 데이터를 기반으로 SP별 B&S를 자동으로 생성하고 싶다. 이를 통해 수작업 B&S 작성 시간을 절약할 수 있다.

**참조:** 마스터 요구사항 K-\*, requirements-status.md 출고팀 §2

#### 수용 기준

1. WHEN 사용자가 "VN B&S 자동 생성" 기능을 실행하면, THE VN_BS_Generator SHALL Weekly_Master에서 region='VN'인 출고 데이터를 SP별로 그룹핑하여 B&S 레코드를 자동 생성한다.
2. THE VN_BS_Generator SHALL 각 B&S 레코드에 매입 금액(buying_amount), 매출 금액(selling_amount), 환율, SP명, 기간을 자동 입력한다.
3. THE ERP_System SHALL 생성된 B&S 레코드를 미리보기 화면에서 확인하고 수정할 수 있는 기능을 제공한다.
4. WHEN B&S 레코드가 확정되면, THE ERP_System SHALL buying_selling 테이블에 region='VN' 레코드를 생성한다.
5. IF 위클리 데이터에 SP 정보 또는 금액 정보가 누락된 경우, THEN THE VN_BS_Generator SHALL 해당 건을 "정보 누락" 상태로 표시하고 B&S 생성에서 제외한다.

### 요구사항 25: 전사지 파일 정리 — Connie/Reservation/rmpo/다른plan/Blanket 수량 정리 (출고팀)

**User Story:** 출고팀 담당자로서, 전사지 관련 Connie, Reservation, rmpo, 다른 plan, Blanket의 수량을 자동으로 정리하고 싶다. 이를 통해 전사지 수량 관리의 정확성을 높이고 수작업 정리 시간을 절약할 수 있다.

**참조:** 마스터 요구사항 M-\*, requirements-status.md 출고팀 §3

#### 수용 기준

1. THE Transfer_Organizer SHALL 전사지 관리 화면에서 Connie, Reservation, rmpo, 다른 plan, Blanket 유형별 수량 정리 탭을 제공한다.
2. WHEN 사용자가 유형을 선택하면, THE Transfer_Organizer SHALL Weekly_Master에서 해당 유형의 오더 데이터를 자동 필터링하여 전사지별 필요 수량을 계산한다.
3. THE Transfer_Organizer SHALL 각 유형별로 전사지 코드, 아이템명, 칼라, 필요 수량, 현재 재고, 부족 수량을 테이블로 표시한다.
4. THE ERP_System SHALL 수량 정리 결과를 엑셀(.xlsx)로 내보내기 기능을 제공한다.
5. WHEN 수량 정리 결과가 확정되면, THE Transfer_Organizer SHALL transfer_papers 테이블의 재고 수량을 자동 업데이트한다.
6. IF 전사지 코드가 매칭되지 않는 오더 라인이 존재하면, THEN THE Transfer_Organizer SHALL 해당 라인을 "전사지 미매칭" 상태로 표시하고 수동 매칭을 요청한다.

### 요구사항 26: 베트남 재고 입력 (출고팀)

**User Story:** 출고팀 담당자로서, 베트남 공장의 전사지 재고를 전용 UI에서 입력하고 싶다. 이를 통해 베트남 재고 데이터를 정확하게 관리할 수 있다.

**참조:** requirements-status.md 출고팀 §3, §4

#### 수용 기준

1. THE VN_Stock_Manager SHALL 베트남 전용 재고 입력 화면(/transfer/vn-stock)을 제공하며, 전사지 코드, FG 재고, FILM 재고를 입력할 수 있다.
2. WHEN 사용자가 재고 데이터를 입력하면, THE VN_Stock_Manager SHALL transfer_stock_transactions 테이블에 입고 이력을 기록하고 transfer_papers의 fg_stock/film_stock을 업데이트한다.
3. THE VN_Stock_Manager SHALL 엑셀 파일 일괄 업로드 기능을 제공하여 베트남 공장에서 전달받은 재고 데이터를 한 번에 입력할 수 있다.
4. THE ERP_System SHALL 베트남 재고 입력 이력을 조회할 수 있으며, 입력일, 입력자, 변경 전/후 수량을 표시한다.
5. IF 입력된 전사지 코드가 존재하지 않는 경우, THEN THE VN_Stock_Manager SHALL "미등록 전사지" 경고를 표시하고 신규 등록을 안내한다.

### 요구사항 27: 위클리 기반 전사지 현황 자동 입력 (출고팀)

**User Story:** 출고팀 담당자로서, 위클리 파일 데이터를 기반으로 전사지 현황 파일에 오더 데이터를 자동으로 입력하고 싶다. 이를 통해 수작업 전사지 현황 입력 시간을 절약할 수 있다.

**참조:** requirements-status.md 출고팀 §4

#### 수용 기준

1. WHEN 사용자가 "전사지 현황 자동 입력" 기능을 실행하면, THE Weekly_Transfer_Importer SHALL Weekly_Master에서 지정 시점 이후의 오더 데이터를 추출하여 전사지 현황에 자동 반영한다.
2. THE Weekly_Transfer_Importer SHALL plan 필터 기능을 제공하여 특정 plan의 오더만 선택적으로 전사지 현황에 입력할 수 있다.
3. THE ERP_System SHALL 자동 입력 전 미리보기 화면을 제공하며, 입력될 데이터를 확인하고 수정할 수 있다.
4. WHEN 자동 입력이 확정되면, THE Weekly_Transfer_Importer SHALL transfer_papers 및 transfer_orders 테이블을 업데이트한다.
5. THE ERP_System SHALL 자동 입력 이력을 기록하며, 입력일, 대상 기간, 입력 건수, 입력자를 조회할 수 있다.
6. IF 위클리 데이터에 전사지 관련 정보가 없는 오더 라인이 존재하면, THEN THE Weekly_Transfer_Importer SHALL 해당 라인을 건너뛰고 "전사지 미연결" 로그를 기록한다.

### 요구사항 28: 시몬느 거래명세표 생성 (출고팀) ❌

**User Story:** 출고팀 담당자로서, MK 위클리 데이터를 기반으로 시몬느 거래명세표를 자동으로 생성하고 싶다. 이를 통해 수작업 거래명세표 작성 시간을 절약할 수 있다.

**참조:** requirements-status.md 출고팀 §5

#### 수용 기준

1. WHEN 사용자가 "시몬느 거래명세표 생성" 기능을 실행하면, THE Transaction_Statement_Generator SHALL Weekly_Master에서 시몬느 대상 출고 데이터를 추출하여 거래명세표를 자동 생성한다.
2. THE Transaction_Statement_Generator SHALL 거래명세표에 인보이스 번호(ST-{YY}-G{순번}), 아이템명, 칼라, 수량, 단가, 합계를 포함한다.
3. THE Transaction_Statement_Generator SHALL 롤(M), 롤수, 수량 데이터를 공장 인스펙션 데이터(4-Point Inspection)에서 자동으로 가져와 반영한다.
4. THE ERP_System SHALL 생성된 거래명세표를 PDF 및 엑셀 형식으로 미리보기 및 다운로드할 수 있는 기능을 제공한다.
5. THE ERP_System SHALL 거래명세표 발행 이력을 관리하며, 발행일, 대상 업체, 금액, 상태를 조회할 수 있다.
6. IF 인스펙션 데이터가 없는 출고 건이 포함된 경우, THEN THE Transaction_Statement_Generator SHALL 해당 건을 "인스펙션 미완료" 상태로 표시하고 수동 입력을 요청한다.

### 요구사항 29: 풍국 거래명세표 생성 (출고팀) ❌

**User Story:** 출고팀 담당자로서, MK 위클리 데이터를 기반으로 풍국 거래명세표를 자동으로 생성하고 싶다. 이를 통해 수작업 거래명세표 작성 시간을 절약할 수 있다.

**참조:** requirements-status.md 출고팀 §6

#### 수용 기준

1. WHEN 사용자가 "풍국 거래명세표 생성" 기능을 실행하면, THE Transaction_Statement_Generator SHALL Weekly_Master에서 풍국 대상 출고 데이터를 추출하여 거래명세표를 자동 생성한다.
2. THE Transaction_Statement_Generator SHALL 풍국 전용 거래명세표 양식에 맞춰 데이터를 매핑한다.
3. THE ERP_System SHALL 생성된 거래명세표를 PDF 및 엑셀 형식으로 미리보기 및 다운로드할 수 있는 기능을 제공한다.
4. THE ERP_System SHALL 거래명세표 발행 이력을 관리하며, 발행일, 금액, 상태를 조회할 수 있다.
5. IF 출고 데이터에 필수 정보(수량, 단가)가 누락된 경우, THEN THE Transaction_Statement_Generator SHALL 해당 건을 "정보 누락" 상태로 표시하고 거래명세표 생성에서 제외한다.

### 요구사항 30: 시몬느 출고예정 리스트 자동 생성 (출고팀)

**User Story:** 출고팀 담당자로서, MK 위클리 데이터를 기반으로 시몬느 출고예정 리스트를 자동으로 생성하고 싶다. 이를 통해 수작업 리스트 작성 시간을 절약할 수 있다.

**참조:** requirements-status.md 출고팀 §7

#### 수용 기준

1. WHEN 사용자가 "시몬느 출고예정 리스트 생성" 기능을 실행하면, THE Shipment_List_Generator SHALL Weekly_Master에서 시몬느 대상 미출고 오더 라인을 추출하여 출고예정 리스트를 자동 생성한다.
2. THE Shipment_List_Generator SHALL 출고예정 리스트에 아이템명, 칼라, 오더 수량, 출고 예정일(ETD), 공장명, 납기 상태를 포함한다.
3. THE ERP_System SHALL 출고예정 리스트를 납기일 기준으로 자동 정렬하여 표시한다.
4. THE ERP_System SHALL 생성된 리스트를 엑셀(.xlsx) 및 PDF 형식으로 내보내기 기능을 제공한다.
5. IF 납기일이 설정되지 않은 오더 라인이 포함된 경우, THEN THE Shipment_List_Generator SHALL 해당 라인을 "납기 미설정" 상태로 표시하고 리스트 하단에 별도 그룹으로 표시한다.

### 요구사항 31: 풍국 출고예정 리스트 자동 생성 (출고팀)

**User Story:** 출고팀 담당자로서, MK 위클리 데이터를 기반으로 풍국 출고예정 리스트를 자동으로 생성하고 싶다. 이를 통해 수작업 리스트 작성 시간을 절약할 수 있다.

**참조:** requirements-status.md 출고팀 §8

#### 수용 기준

1. WHEN 사용자가 "풍국 출고예정 리스트 생성" 기능을 실행하면, THE Shipment_List_Generator SHALL Weekly_Master에서 풍국 대상 미출고 오더 라인을 추출하여 출고예정 리스트를 자동 생성한다.
2. THE Shipment_List_Generator SHALL 풍국 전용 양식에 맞춰 데이터를 매핑한다.
3. THE ERP_System SHALL 생성된 리스트를 엑셀(.xlsx) 및 PDF 형식으로 내보내기 기능을 제공한다.
4. THE ERP_System SHALL 출고예정 리스트를 납기일 기준으로 자동 정렬하여 표시한다.
5. IF 풍국 대상 미출고 오더가 없는 경우, THEN THE Shipment_List_Generator SHALL "출고 예정 건 없음" 메시지를 표시한다.

### 요구사항 32: 풍국 부킹 디테일 자동 생성 (출고팀) ❌

**User Story:** 출고팀 담당자로서, 풍국 출고예정 리스트를 기반으로 부킹 디테일을 자동으로 생성하고 싶다. 이를 통해 수작업 부킹 디테일 작성 시간을 절약할 수 있다.

**참조:** requirements-status.md 출고팀 §8

#### 수용 기준

1. WHEN 풍국 출고예정 리스트가 생성되면, THE Booking_Detail_Generator SHALL 해당 리스트를 기반으로 부킹 디테일을 자동 생성한다.
2. THE Booking_Detail_Generator SHALL 부킹 디테일에 출고 예정일, 아이템명, 수량, 롤 수, 무게, 도착지, 운송 방법을 포함한다.
3. THE ERP_System SHALL 부킹 디테일 미리보기 화면을 제공하며, 확정 전 수정할 수 있다.
4. THE ERP_System SHALL 생성된 부킹 디테일을 엑셀(.xlsx) 및 PDF 형식으로 내보내기 기능을 제공한다.
5. THE ERP_System SHALL 부킹 디테일 이력을 관리하며, 생성일, 대상 출고 건, 상태를 조회할 수 있다.
6. IF 출고예정 리스트에 운송 정보(도착지, 운송 방법)가 누락된 경우, THEN THE Booking_Detail_Generator SHALL 해당 항목을 "미입력" 상태로 표시하고 수동 입력을 요청한다.

### 요구사항 33: 패킹리스트/contract file 생성 (출고팀)

**User Story:** 출고팀 담당자로서, 'VN COACH KS FILM' 파일 데이터를 기반으로 패킹리스트와 contract file을 자동으로 생성하고 싶다. 이를 통해 수작업 문서 작성 시간을 절약할 수 있다.

**참조:** 마스터 요구사항 J-05, requirements-status.md 출고팀 §9

#### 수용 기준

1. WHEN 사용자가 출고 데이터를 선택하고 "패킹리스트/Contract 생성" 기능을 실행하면, THE Packing_Contract_Generator SHALL 출고 데이터를 기반으로 패킹리스트와 contract file을 자동 생성한다.
2. THE Packing_Contract_Generator SHALL 패킹리스트에 롤별 상세(롤 번호, 미터 수, 무게), 총 롤 수, 총 수량, 총 무게를 포함한다.
3. THE Packing_Contract_Generator SHALL contract file에 계약 조건, 아이템 상세, 금액, 결제 조건을 포함한다.
4. THE ERP_System SHALL 생성된 문서를 PDF 형식으로 미리보기 및 다운로드할 수 있는 기능을 제공한다.
5. THE ERP_System SHALL 패킹리스트와 contract file을 세트로 관리하며, 출고 건과 자동 연결한다.
6. IF 출고 데이터에 롤별 상세 정보가 없는 경우, THEN THE Packing_Contract_Generator SHALL 총 수량 기반으로 패킹리스트를 생성하고 "롤 상세 미입력" 경고를 표시한다.

### 요구사항 34: 인보이스 sorting 기반 B&S 자동 입력 (출고팀)

**User Story:** 출고팀 담당자로서, 출고 날짜 또는 인보이스 sorting을 통해 B&S에 자동으로 입력하고 싶다. 이를 통해 수작업 B&S 입력 시간을 절약할 수 있다.

**참조:** 마스터 요구사항 K-\*, requirements-status.md 출고팀 §10

#### 수용 기준

1. WHEN 출고가 확정되면, THE BS_Sorting_Importer SHALL 인보이스 번호 또는 출고 날짜를 기준으로 B&S 레코드를 자동 생성한다.
2. THE BS_Sorting_Importer SHALL 인보이스 sorting 기준(날짜순, 업체순, 인보이스 번호순)을 사용자가 선택할 수 있는 옵션을 제공한다.
3. THE BS_Sorting_Importer SHALL 자동 생성된 B&S 레코드에 매입 금액, 매출 금액, 업체명, 인보이스 번호, 출고일을 자동 입력한다.
4. THE ERP_System SHALL 자동 입력 전 미리보기 화면을 제공하며, 확정 전 수정할 수 있다.
5. THE ERP_System SHALL B&S 자동 입력 이력을 기록하며, 입력일, 대상 인보이스, 입력 건수를 조회할 수 있다.
6. IF 인보이스에 매입/매출 단가 정보가 누락된 경우, THEN THE BS_Sorting_Importer SHALL 해당 건을 "단가 미입력" 상태로 표시하고 B&S 생성에서 제외한다.

### 요구사항 35: 포워더 부킹 자동화 (출고팀) ❌

**User Story:** 출고팀 담당자로서, 위클리에서 공장 납기를 sorting하여 포워더에 보낼 부킹 디테일을 자동으로 생성하고 싶다. 이를 통해 수작업 부킹 디테일 작성 시간을 절약할 수 있다.

**참조:** requirements-status.md 출고팀 §11

#### 수용 기준

1. WHEN 사용자가 "포워더 부킹 자동화" 기능을 실행하면, THE Forwarder_Booking_Automator SHALL Weekly_Master에서 공장 납기(factory_etd)를 기준으로 출고 대상 오더를 sorting하여 부킹 디테일을 자동 생성한다.
2. THE Forwarder_Booking_Automator SHALL 부킹 디테일에 출고 예정일, 공장명, 아이템 목록, 총 수량, 총 롤 수, 예상 무게, 도착지, 운송 방법을 포함한다.
3. THE Forwarder_Booking_Automator SHALL 동일 공장/동일 납기의 오더를 하나의 부킹으로 그룹핑한다.
4. THE ERP_System SHALL 생성된 부킹 디테일을 미리보기 화면에서 확인하고 수정할 수 있는 기능을 제공한다.
5. THE ERP_System SHALL 부킹 디테일을 엑셀(.xlsx) 및 PDF 형식으로 내보내기 기능을 제공하며, 포워더에게 이메일로 직접 발송할 수 있는 기능을 제공한다.
6. THE ERP_System SHALL 부킹 이력을 관리하며, 부킹일, 포워더명, 대상 출고 건, 상태를 조회할 수 있다.
7. IF 오더 라인에 공장 납기 또는 운송 정보가 누락된 경우, THEN THE Forwarder_Booking_Automator SHALL 해당 라인을 "정보 누락" 상태로 표시하고 부킹에서 제외한다.
