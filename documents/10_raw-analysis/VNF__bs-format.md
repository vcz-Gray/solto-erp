# VNF-002: BUYING AND SELLING REPORT format (VN)

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/vietnam files/2. FINANCIAL TEAM/RELATED TO KR FILES/1. BUYING AND SELLING REPORT format... |
| 역할 | **VN B&S 양식 — 브랜드별 3개 시트** |
| 시트 | example + **FROM COACH FILE** + **FROM MK FILE** + **FROM KS FILE** |
| KR 연동 | **Related** — "Eric의 B&S" 기반 |

---

## example 시트 설명

```
B&S report take information from shipment file based on...
Shipment team have 3 format files...
```

→ **Shipment 파일에서 B&S 데이터를 가져옴**
→ VNS-002(Coach)/003(KS)/004(MK) Shipment → 이 B&S로 변환

### B&S 컬럼 구조

```
DATE | INV NO. | ETD | ITEM | THICK. | Q'TY | FAC. | U/PRICE | AMOUNT | BUYER | U/PRICE | AMOUNT
```

→ **ACC-002(한국 경리팀 베트남 B&S)와 동일한 구조!**

---

## 브랜드별 B&S 시트

| 시트 | 원천 | 내용 |
|------|------|------|
| FROM COACH FILE | VNS-002 Coach Shipment | 코치 B&S |
| FROM MK FILE | VNS-004 MK Shipment | MK B&S |
| FROM KS FILE | VNS-003 KS Shipment | KS B&S |

→ **브랜드별로 B&S를 별도 시트로 관리**

---

## 발견된 특이사항

### 1. Shipment → B&S 변환 프로세스
- VN Sales팀 Shipment 파일 → VN Financial팀 B&S 변환
- 한국: 출고팀(SHP) B&S → 경리팀(ACC) B&S
- **한국과 베트남이 동일한 Shipment→B&S 워크플로우**

### 2. "Eric의 B&S"
- VNS-000: "BUYING AND SELLING REPORT by Eric"
- **Eric = VN Financial팀 B&S 담당자**

---

## ERP 설계 시사점

1. **Shipment → B&S 자동 변환**: 출하 확정 → B&S 자동 생성
2. **브랜드별 B&S**: Coach/MK/KS 별도 시트 → DB에서는 `brand` 필드로 통합

---

## 타 파일과의 연결고리
- `ACC__bs-vietnam.md` (ACC-002): 한국 경리팀 베트남 B&S (동일 양식)
- `SHP__vn-bs-feb2026.md` (SHP-009): 출고팀 베트남 B&S
- `VNS__coach-shipment.md` (VNS-002): Coach Shipment (원천)
