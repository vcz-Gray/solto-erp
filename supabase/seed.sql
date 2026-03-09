-- Seed Data: 솔토 ERP 초기 데이터
-- Description: 공장, 토큰 사전, 시즌 기본 데이터

-- ============================================================
-- 1. 공장 (Factories) — 5개 기본 공장
-- ============================================================
INSERT INTO factories (name, location, country, factory_type, capacity_monthly, specialties, status) VALUES
  ('베트남(메인)', 'Ho Chi Minh City', 'VN', '원단', 50000, ARRAY['SIGNATURE','PRINT','SOLID'], 'ACTIVE'),
  ('유성', '대전 유성구', 'KR', '원단', 20000, ARRAY['SAFFIANO','METALLIC'], 'ACTIVE'),
  ('C1', 'Binh Duong', 'VN', '원단', 30000, ARRAY['FLOATER','SOLID'], 'ACTIVE'),
  ('CNS', 'Long An', 'VN', '가공', 15000, ARRAY['PRINT','PATTERN'], 'ACTIVE'),
  ('청주(전사지)', '충북 청주시', 'KR', '전사지', 10000, ARRAY['PRINT'], 'ACTIVE');

-- ============================================================
-- 2. 토큰 사전 (Token Dictionary) — 정규화 엔진 초기 엔트리
-- ============================================================

-- 브랜드 접두사
INSERT INTO token_dictionary (token, category, canonical_form, synonyms, priority) VALUES
  ('MK', 'BRAND_PREFIX', 'MK', ARRAY['MICHAEL KORS','M.K.','MICHAEL K'], 100),
  ('COACH', 'BRAND_PREFIX', 'COACH', ARRAY['CH','COACH NY'], 100),
  ('KS', 'BRAND_PREFIX', 'KS', ARRAY['KATE SPADE','K.S.','KATE S'], 100);

-- 제품 유형
INSERT INTO token_dictionary (token, category, canonical_form, synonyms, priority) VALUES
  ('SIG', 'PRODUCT_TYPE', 'SIGNATURE', ARRAY['SIGNATURE','시그니처','시그'], 90),
  ('PRT', 'PRODUCT_TYPE', 'PRINT', ARRAY['PRINT','프린트','인쇄'], 90),
  ('SLD', 'PRODUCT_TYPE', 'SOLID', ARRAY['SOLID','솔리드','무지'], 90),
  ('MTL', 'PRODUCT_TYPE', 'METALLIC', ARRAY['METALLIC','메탈릭','메탈'], 90),
  ('FLT', 'PRODUCT_TYPE', 'FLOATER', ARRAY['FLOATER','플로터'], 90),
  ('SAF', 'PRODUCT_TYPE', 'SAFFIANO', ARRAY['SAFFIANO','사피아노'], 90);

-- 품질/등급
INSERT INTO token_dictionary (token, category, canonical_form, synonyms, priority) VALUES
  ('LUX', 'QUALITY', 'LUXURY', ARRAY['LUXURY','럭셔리','럭스'], 80),
  ('SEMI', 'QUALITY', 'SEMI-LUXURY', ARRAY['SEMI-LUXURY','세미럭스','세미'], 80),
  ('STD', 'QUALITY', 'STANDARD', ARRAY['STANDARD','스탠다드','기본'], 80),
  ('SM', 'QUALITY', 'SMALL', ARRAY['SMALL','스몰','소형'], 80);

-- 두께
INSERT INTO token_dictionary (token, category, canonical_form, synonyms, priority) VALUES
  ('0.5T', 'THICKNESS', '0.5mm', ARRAY['0.5MM','0.5T'], 70),
  ('0.6T', 'THICKNESS', '0.6mm', ARRAY['0.6MM','0.6T'], 70),
  ('0.7T', 'THICKNESS', '0.7mm', ARRAY['0.7MM','0.7T'], 70),
  ('0.8T', 'THICKNESS', '0.8mm', ARRAY['0.8MM','0.8T'], 70),
  ('1.0T', 'THICKNESS', '1.0mm', ARRAY['1.0MM','1.0T'], 70),
  ('1.2T', 'THICKNESS', '1.2mm', ARRAY['1.2MM','1.2T'], 70);

-- 폭
INSERT INTO token_dictionary (token, category, canonical_form, synonyms, priority) VALUES
  ('54"', 'WIDTH', '137cm', ARRAY['137CM','54INCH','54"'], 70),
  ('52"', 'WIDTH', '132cm', ARRAY['132CM','52INCH','52"'], 70);

-- 양면/단면
INSERT INTO token_dictionary (token, category, canonical_form, synonyms, priority) VALUES
  ('DS', 'SIDED', 'DOUBLE-SIDED', ARRAY['DOUBLE SIDED','양면','D/S'], 60),
  ('SS', 'SIDED', 'SINGLE-SIDED', ARRAY['SINGLE SIDED','단면','S/S'], 60);

-- 이면 소재
INSERT INTO token_dictionary (token, category, canonical_form, synonyms, priority) VALUES
  ('TC', 'BACKING', 'TC BACKING', ARRAY['TC','T/C','TC이면'], 60),
  ('KNIT', 'BACKING', 'KNIT BACKING', ARRAY['KNIT','니트','니트이면'], 60),
  ('SUEDE', 'BACKING', 'SUEDE BACKING', ARRAY['SUEDE','스웨이드','스웨이드이면'], 60);

-- 패턴/무늬
INSERT INTO token_dictionary (token, category, canonical_form, synonyms, priority) VALUES
  ('STARS', 'PATTERN', 'STARS', ARRAY['별무늬','스타'], 50),
  ('MONO', 'PATTERN', 'MONOGRAM', ARRAY['MONOGRAM','모노그램','모노'], 50),
  ('CUTUP', 'PATTERN', 'CUT-UP', ARRAY['CUT UP','컷업','CUT-UP'], 50);

-- 수식어
INSERT INTO token_dictionary (token, category, canonical_form, synonyms, priority) VALUES
  ('NEW', 'MODIFIER', 'NEW', ARRAY['신규','뉴','NEW FORM'], 40),
  ('REV', 'MODIFIER', 'REVISED', ARRAY['REVISED','개정','수정'], 40);

-- 구분자
INSERT INTO token_dictionary (token, category, canonical_form, synonyms, priority) VALUES
  ('/', 'SEPARATOR', '/', ARRAY[], 10),
  ('-', 'SEPARATOR', '-', ARRAY[], 10),
  ('_', 'SEPARATOR', '_', ARRAY[], 10);

-- ============================================================
-- 3. 시즌 (Seasons) — 현재 활성 시즌
-- ============================================================
INSERT INTO seasons (code, brand, year, season_type, fy_code, status) VALUES
  ('SP27-MK', 'MK', 2027, 'Spring', 'FY27', 'ACTIVE'),
  ('FA26-MK', 'MK', 2026, 'Fall', 'FY26', 'ACTIVE'),
  ('SP27-COACH', 'COACH', 2027, 'Spring', 'FY27', 'ACTIVE'),
  ('FA26-COACH', 'COACH', 2026, 'Fall', 'FY26', 'ACTIVE'),
  ('SP27-KS', 'KS', 2027, 'Spring', 'FY27', 'ACTIVE'),
  ('HO26-MK', 'MK', 2026, 'Holiday', 'FY26', 'ACTIVE'),
  ('HO26-COACH', 'COACH', 2026, 'Holiday', 'FY26', 'ACTIVE');
