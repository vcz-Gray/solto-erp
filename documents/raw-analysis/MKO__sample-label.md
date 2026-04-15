# MKO-010: MK 오더팀 - 샘플 라벨.xlsx

## 기본정보
| 항목 | 내용 |
|------|------|
| 경로 | documents/raw/mk 오더/MK 오더팀 - 샘플 라벨.xlsx |
| 형식 | 샘플 발송 라벨 빈 템플릿 |
| 시트 수 | 9개 (BLANK + 1~8) |
| 데이터 | 모두 빈 템플릿 (실제 데이터 없음) |
| 역할 | 샘플 출고 시 부착하는 라벨 인쇄 양식 |

---

## 라벨 필드 구조

```
TO        : [SP명]
ATTN      : [담당자]
FROM      : SOLTO Industries CO., LTD
ITEM NAME : [아이템명]
PO#       : [PO번호]
COLOR&QTY : [컬러 - 수량]
```

---

## 시트 구조

| 시트명 | 행 수 | 컬럼 수 | 라벨 수 | 비고 |
|--------|-------|---------|--------|------|
| BLANK | 42 | 3 | 7 | 컴팩트 레이아웃 (col 3개) |
| 1~8 | 36 | 9 | 6 | 넓은 레이아웃 (col 9개) |

- 시트당 6~7개 라벨 = 한 페이지에 여러 라벨 인쇄
- 시트 1~8: 8종의 다른 라벨 크기/배치 변형으로 추정

---

## 실제 사용 예시 (타 파일에서 확인)

씨원/유성 오더리스트의 CS 라벨 시트에서 실제 채워진 형태 확인:
```
TO        : SIMONE V.TG1
ATTN      : 김동현 부장님
FROM      : SOLTO Industries CO., LTD
ITEM NAME : MK SIG SEMI LUX SM
PO#       : 4000362020
COLOR&QTY : LUGGAGE/BAROLO - 1M
```

---

## ERP 설계 시사점

1. **라벨 자동생성**: TO(SP) + ITEM NAME + PO# + COLOR&QTY → 위클리 데이터로 자동 채우기
2. **SP별 라벨 묶음**: CS-SIMONE(CAM/INN/LA/TG1/TG2), CS-JS 등 SP별로 별도 시트 출력
3. **라벨 수량**: 6~7개/시트 → 한 번에 복수 라벨 생성
4. **FROM 고정값**: "SOLTO Industries CO., LTD" → 시스템 설정값

---

## 타 파일과의 연결고리
- `MKO__factory-cwon.md` (MKO-003): CS-JS 라벨, CS-SIMONE 라벨 실제 데이터
- `MKO__factory-yusung.md` (MKO-004): CS-SIMONE 라벨 (CAM/INN/LA/TG1/TG2)
- `INT__erp-survey-mkorder.md`: 샘플 라벨 5/6 필드가 위클리에서 자동 추출 가능 확인
