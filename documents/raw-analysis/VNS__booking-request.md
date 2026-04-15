# VNS-006: Booking request (DLUXE BATAAN SEA)

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/vietnam files/1. SALES TEAM/Unrelated to KR file/5. Booking request... |
| 역할 | **선박 부킹 요청서** — VN Sales 워크플로우의 **허브 파일** (VNS-001에서 9개 연결) |
| 시트 | Explaination (설명), **FOR IMPORT-SWITCHED BILL** (부킹 양식) |
| 예시 건 | DLUXE BATAAN / SEA / ST-26-V001 |

---

## Booking Request 양식

### 헤더
| 필드 | 값 |
|------|-----|
| Shipper | SOLTO INDUSTRIES CO.LTD |
| E-mail for B/L | **Julia** - julia@solto.biz |
| Contact | Julia / Mobile: **+84915 527 815** (베트남 번호!) |
| Consignee | **DLX BAGS PHILIPPINES, INC.** (D'LUXE 필리핀) |
| 주소 | SFB NO.3, LUZON AVENUE, FAB Mariveles, BATAAN |
| ATTN | **ANNABEL BENDIJO** |
| Notify Party | SAME AS CONSIGNEE |
| Freight | **FREIGHT COLLECT AT DESTINATION** (도착지 결제) |
| B/L Type | **Surrender** |
| Port of Discharge | MANILA/PHILIPPINES |
| Place of Delivery | MANILA/PHILIPPINES |

### 화물 정보
| Marks & Numbers | Description | ROLL Q'TY | G.W | VOLUME |
|-----------------|------------|----------|-----|--------|
| PO#: (기입란) | **WOVEN FABRIC** | 15 | 550.0 | 1.003 CBM |
| PRD CODE: | INV NO.: **ST-26-V001** | | | |
| MATERIAL CODE: | **HSCODE: 560394** | | | |

---

## 발견된 특이사항 ★★★

### 1. **Julia = VN Sales 팀 담당자 (솔토 베트남)**
- julia@solto.biz
- +84915 527 815 = 베트남 모바일
→ VN Sales팀의 출하 담당자 확정

### 2. "SWITCHED BILL" 시트명
- **Switched B/L** = 3자 무역에서 사용하는 선하증권 교환 방식
- FULIN(베트남) → SOLTO 명의로 B/L 전환 → SP에 발송
→ COD-008의 "ON BEHALF OF SOLTO" 구조의 선적 서류 버전

### 3. Description: "WOVEN FABRIC"
- 실제 제품: PVC 인조가죽
- 부킹 시: **WOVEN FABRIC** (직물)으로 기재
→ 통관/운송 목적 상 품목 분류 다를 수 있음

### 4. HS CODE: **560394**
- 이전 PO들: 392112(SUPERL), 59031090(KH)
- 부킹: **560394** → 또 다른 HS코드!
→ **같은 제품인데 3가지 다른 HS코드** 사용 중 — 통관 리스크

### 5. Freight Collect = 도착지 결제
- 운임: **수하인(SP)이 부담** (Freight Collect)
- FOB 조건과 일치 (출발지까지만 솔토 책임)

### 6. Surrender B/L
- B/L 원본 없이 도착지에서 인도 가능
- 동남아 근거리 운송에서 일반적

---

## ERP 설계 시사점

1. **부킹 양식 자동생성**: Shipment 파일 → 부킹 요청서 필드 자동 매핑
2. **Switched B/L 관리**: 3자 무역 B/L 전환 프로세스
3. **HS코드 통합**: 392112 / 59031090 / 560394 → 하나로 통일 필요
4. **Julia = VN 출하 담당**: `vn_contacts` (Julia, Jessica, Mary 등)

---

## 타 파일과의 연결고리
- `VNS__summary-sales.md` (VNS-001): 이 파일 = 허브 (9개 파일 연결)
- `COD__invoice-vn-sample.md` (COD-008): "ON BEHALF OF SOLTO" = Switched B/L의 근거
- `PO__eh-takeover-ph.md` (PO-010): HS Code 392112와 비교
- `PO__mk77382.md` (PO-018): HS Code 59031090과 비교
