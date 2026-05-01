-- D04e §4: Finance — B&S 11컬럼 + 색상/특수 처리
-- 출처: SHP-002 PDF 풀스캔

BEGIN;

ALTER TABLE buying_selling
  ADD COLUMN IF NOT EXISTS thickness        VARCHAR(20),
  ADD COLUMN IF NOT EXISTS line_type        VARCHAR(20) DEFAULT 'TRADE',
  ADD COLUMN IF NOT EXISTS special_flag     VARCHAR(30),
  ADD COLUMN IF NOT EXISTS special_note     TEXT,
  ADD COLUMN IF NOT EXISTS highlight_color  VARCHAR(10);

COMMENT ON COLUMN buying_selling.thickness       IS '두께 "0.8" / "1.2" — B&S THICK. 컬럼';
COMMENT ON COLUMN buying_selling.line_type       IS 'TRADE (정상) / COST (택배비/파렛/부가세) / DOMESTIC (G-code 거래명세표)';
COMMENT ON COLUMN buying_selling.special_flag    IS 'WAREHOUSE_SPLIT 등 특수 처리';
COMMENT ON COLUMN buying_selling.special_note    IS '"선우에서 보관 예정" 등 자유 메모';
COMMENT ON COLUMN buying_selling.highlight_color IS 'YELLOW (FAC.) / RED (특수) / NULL';

CREATE INDEX IF NOT EXISTS idx_bs_line_type ON buying_selling(line_type);

COMMIT;
