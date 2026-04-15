# VNF-003: SOLTO VN Accounting for VN report (MISA)

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/vietnam files/2. FINANCIAL TEAM/UNRELATED TO KR FILES/SOLTO VN Accounting for VN report- using trial Misa for input invoices.xlsx |
| 역할 | **MISA 회계 소프트웨어** 관련 — VN 세무/회계 보고 |
| 시트 | 2개 (2행 × 2컬럼) |
| KR 연동 | **Unrelated** — VN 자체 회계 시스템 |

---

## 내용

```
Row1: 1 | "This file is output from MISA for VN report..."
```

→ **MISA** = 베트남 현지 회계 소프트웨어
→ 솔토 VN이 베트남 세무 신고/회계 보고에 사용
→ MISA에서 출력한 데이터를 엑셀로 관리

---

## 발견된 특이사항

### 1. MISA = 베트남 ERP 시스템
- 베트남에서 가장 널리 사용되는 회계 소프트웨어
- Invoice 입력 → 세무 신고 → 재무 보고
→ 솔토 ERP 설계 시 **MISA와의 데이터 교환** 고려 필요

### 2. "trial Misa" = 트라이얼 사용 중
- "using trial Misa" → 아직 **정식 라이선스가 아닌 트라이얼** 사용
→ 솔토 VN이 MISA 도입을 검토 중이거나 초기 단계

---

## ERP 설계 시사점

1. **MISA 연동**: Invoice 데이터 import/export → `misa_integration` 모듈
2. **VN 세무 요구사항**: 베트남 세법에 맞는 보고서 생성 필요

---

## 타 파일과의 연결고리
- `VNF__bs-format.md` (VNF-002): B&S → MISA 입력 원천?
- `VN__all.md`: VN Financial팀 전체 정리
