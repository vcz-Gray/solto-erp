# VND-008: 2026 WASTE DATA UPDATE

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/vietnam files/4. DESIGN TEAM/UNRELATED TO KR FILES/8. 2026 WASTE DATA UPDATE... |
| 역할 | **폐기물 데이터 업데이트** — DTP 공정 폐기물 관리 |
| 시트 | 7개 (2026 + 월별) |
| 담당 | **Sona + Nhiem** |

---

## 2026 시트

| 컬럼 | 내용 |
|------|------|
| Type/Month | 폐기물 종류 |
| 1~12 | 월별 수량 |

### 폐기물 종류
- **Ink + cleaning cartridge** = 잉크 + 세정 카트리지
- (기타 폐기물 종류)

→ "Blue cells: Manual input (Weigh and enter waste data)"
→ 매월 **실측 후 수기 입력**

---

## 발견된 특이사항

### 1. 환경 관리 = ESG 데이터
- DTP 공정의 폐기물 추적 → 환경 보고서에 활용
- VNP-011(Earth Protex TC)과 연결 — **ESG 전체 체계**

### 2. 7개 시트 = 월별 상세 + 연간 합계

---

## 타 파일과의 연결고리
- `VNP__tc-qty-update.md` (VNP-011): Earth Protex (환경 인증) 연결
- `VND__ink-stock-weekly.md` (VND-001): 잉크 사용 → 잉크 폐기물
