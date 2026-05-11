-- S1: STD 5계통 샘플 데이터 18건
-- 분포: MK_KR 10건 + VN_COACH_INTERNAL 5건 + VN_MK 3건
-- 각 행은 실재하는 items + color_variants FK 사용.
--
-- ★ 모든 행에 source_system 마킹 → S1 롤백 시 단일 표식으로 일괄 삭제 가능.

BEGIN;

-- ───────────── MK_KR (MKD-006) 10건 ─────────────
-- 시즌 다양성: Holiday'17 / FALL'18 / TR'19 / SP'21 / FA'23 / SP'27 + Carry-Over 1건 + Too-old 2건
INSERT INTO color_standards (
  item_id, color_id, raw_color_name, status, approval_date, approval_from,
  carry_over_from_season, trial_no, submit_date, mill, variant_type,
  season_code, season_suffix, registered_date, item_name_full, color_name_full,
  base_color, current_trial_note, approval_code, source_system
) VALUES
  ('ITM-023E1CCCA00C', 'CLR-960DE9960F9CE299', 'BROWN/LUGGAGE',
   'APPROVED', '2017-11-15', 'MK NY', NULL, 2, '2017-10-20', '유성', NULL,
   'Holiday17', 'MAINLINE', '2017-11-15',
   '1.8mm DBLSD MK SIG SM with SAFFIANO PVC', 'BROWN/LUGGAGE',
   'BROWN', '2nd trial APPROVED', 'MK-H17-001', 'MK_KR'),

  ('ITM-023E1CCCA00C', 'CLR-E6A433628B9E9DCE'::text, NULL,   -- 의도적 null color_id 대비 fall back, 실제 row는 색 필요
   'APPROVED', '2018-08-20', 'MK NY', NULL, 1, '2018-07-25', '씨원', NULL,
   'FALL18', 'OUTLET', '2018-08-20',
   '1.8mm DBLSD MK SIG SM with SAFFIANO PVC', 'BLACK',
   'BLACK', '1st APPROVED', 'MK-F18-002', 'MK_KR'),

  ('ITM-023E1CCCA00C', 'CLR-41DDB5D1A1EB6984', 'DENIM/PALE BLUE/DENIM',
   'APPROVED', '2019-03-10', 'MK NY', NULL, 3, '2019-02-01', '유성', NULL,
   'TR19', 'MAINLINE', '2019-03-10',
   '1.8mm DBLSD MK SIG SM with SAFFIANO PVC', 'DENIM/PALE BLUE/DENIM',
   'DENIM', '3rd APPROVED', 'MK-T19-003', 'MK_KR'),

  ('ITM-023E1CCCA00C', 'CLR-8B2CE2CF67937302', 'VANILLA/LIGHT CREAM',
   'APPROVED', '2021-05-12', 'MK NY', NULL, 1, '2021-04-15', '유성', NULL,
   'SP21', 'MAINLINE', '2021-05-12',
   '1.8mm DBLSD MK SIG SM with SAFFIANO PVC', 'VANILLA/LIGHT CREAM',
   'VANILLA', '1st APPROVED', 'MK-S21-004', 'MK_KR'),

  ('ITM-023E1CCCA00C', 'CLR-591A930FCF44B19B', 'FERN GREEN/LIGHT SAGE/FERN GREEN',
   'APPROVED', '2023-09-25', 'MK NY', NULL, 2, '2023-08-30', '씨앤에스', NULL,
   'FA23', 'MAINLINE', '2023-09-25',
   '1.8mm DBLSD MK SIG SM with SAFFIANO PVC', 'FERN GREEN/LIGHT SAGE/FERN GREEN',
   'FERN GREEN', '2nd APPROVED', 'MK-F23-005', 'MK_KR'),

  ('ITM-023E1CCCA00C', 'CLR-0CA5854EBD1F485C', 'VANILLA/LUGGAGE',
   'APPROVED', '2024-03-18', 'MK NY', NULL, 1, '2024-02-20', '유성', NULL,
   'SP24', 'OUTLET', '2024-03-18',
   '1.8mm DBLSD MK SIG SM with SAFFIANO PVC', 'VANILLA/LUGGAGE',
   'VANILLA', '1st APPROVED', 'MK-S24-006', 'MK_KR'),

  ('ITM-023E1CCCA00C', 'CLR-4EAA6170BEBC51D9', 'PALE BLUE/BRIGHT WHITE/PALE BLUE',
   'APPROVED', '2025-08-05', 'MK NY', NULL, 2, '2025-07-10', '유성', NULL,
   'FA25', 'MAINLINE', '2025-08-05',
   '1.8mm DBLSD MK SIG SM with SAFFIANO PVC', 'PALE BLUE/BRIGHT WHITE/PALE BLUE',
   'PALE BLUE', '2nd APPROVED', 'MK-F25-007', 'MK_KR'),

  ('ITM-023E1CCCA00C', 'CLR-6DC26823DEE80EED', 'SOUTH PACIFIC/LIGHT TONAL/SOUTH PACIFIC',
   'CARRY_OVER', '2025-08-05', 'MK NY', 'FA25', 1, '2026-01-15', '유성', NULL,
   'SP27', 'MAINLINE', '2026-01-15',
   '1.8mm DBLSD MK SIG SM with SAFFIANO PVC', 'SOUTH PACIFIC/LIGHT TONAL/SOUTH PACIFIC',
   'SOUTH PACIFIC', 'Carry-Over from FA25', 'MK-S27-008-CO', 'MK_KR'),

  ('ITM-023E1CCCA00C', 'CLR-6092F8B194C67427', 'DAISY YELLOW/LEMON ICING/DAISY YELLOW',
   'PENDING', NULL, NULL, NULL, 1, '2026-04-10', NULL, NULL,
   'SP27', 'MAINLINE', '2026-04-10',
   '1.8mm DBLSD MK SIG SM with SAFFIANO PVC', 'DAISY YELLOW/LEMON ICING/DAISY YELLOW',
   'DAISY YELLOW', '1st SENT, awaiting NY', 'MK-S27-009', 'MK_KR'),

  ('ITM-012BD05328E2', 'CLR-366CABDA14A83D9B', 'OPTIC WHITE/RAINBOW',
   'REJECTED', NULL, 'MK NY', NULL, 2, '2026-04-25', '유성', NULL,
   'SP27', 'MAINLINE', '2026-04-25',
   'MK RAINBOW SIG SM(MIRELA-SM SHP)', 'OPTIC WHITE/RAINBOW',
   'OPTIC WHITE', '2nd REJECTED — base too dim', 'MK-S27-010-R', 'MK_KR');

-- ───────────── VN_COACH_INTERNAL (VNV-002) 5건 ─────────────
-- L/DIP 1~3차 + Jay 승인 + Bulk Adoption + Cross app
INSERT INTO color_standards (
  item_id, color_id, raw_color_name, status, approval_date, approval_from,
  trial_no, lab_dip_round, internal_approver, internal_approval_date,
  bulk_adoption_status, cross_approval_cm_codes,
  season_code, season_suffix, registered_date,
  item_name_full, color_name_full, base_color,
  current_trial_note, source_system
) VALUES
  ('CO-T9788-STD', 'CLR-11B6D313E78E5629', 'BLACK 001',
   'APPROVED', '2026-02-10', 'COACH NY', 3, 3, 'Jay', '2026-02-05',
   'APPROVED', '["T-82664-88"]'::jsonb,
   'FA27', 'OUTLET', '2026-02-10',
   'COACH T-9788 STANDARD', 'BLACK 001 (Cross app: T-82664-88)', 'BLACK',
   '3rd L/DIP APPROVED by Jay', 'VN_COACH_INTERNAL'),

  ('CO-T9788-STD', 'CLR-F0E744F368C7E393', 'PALE BLUE 1682',
   'SUBMITTED', NULL, NULL, 2, 2, 'Jay', NULL,
   'PENDING', NULL,
   'FA27', 'MAINLINE', '2026-04-15',
   'COACH T-9788 STANDARD', 'PALE BLUE 1682', 'PALE BLUE',
   '2nd L/DIP submitted, awaiting Jay', 'VN_COACH_INTERNAL'),

  ('CO-T9788-STD', 'CLR-31AEF149E3E7CD41', 'NAVY',
   'REJECTED', NULL, NULL, 1, 1, 'Jay', '2026-03-20',
   'RESUBMIT_REQUIRED', NULL,
   'FA27', 'OUTLET', '2026-03-15',
   'COACH T-9788 STANDARD', 'NAVY (too red, redo)', 'NAVY',
   '1st L/DIP REJECTED — too red', 'VN_COACH_INTERNAL'),

  ('CO-T3842-STD', 'CLR-257390F2240A2D50', 'BROWN',
   'APPROVED', '2025-11-22', 'COACH NY', 2, 2, 'Tiffany', '2025-11-18',
   'APPROVED', NULL,
   'SP26', 'MAINLINE', '2025-11-22',
   'COACH T-3842 STANDARD', 'BROWN', 'BROWN',
   '2nd L/DIP APPROVED by Tiffany', 'VN_COACH_INTERNAL'),

  ('CO-T3842-STD', 'CLR-8075C386888A1CFA', 'NAVY',
   'MARKET_REF', '2024-08-30', 'COACH NY', 1, NULL, NULL, NULL,
   NULL, NULL,
   'FA24', 'MAINLINE', '2024-08-30',
   'COACH T-3842 STANDARD', 'NAVY (reference)', 'NAVY',
   'Market reference only — no bulk', 'VN_COACH_INTERNAL');

-- ───────────── VN_MK (VNV-010) 3건 ─────────────
INSERT INTO color_standards (
  item_id, color_id, raw_color_name, status, approval_date, approval_from,
  trial_no, mill, season_code, season_suffix, registered_date,
  item_name_full, color_name_full, base_color, source_system
) VALUES
  ('ITM-023E1CCCA00C', 'CLR-1D6C7E6F3EBAD430', 'OPTIC WHITE/ALUMINUM/PEARL GREY',
   'APPROVED', '2026-03-05', 'MK NY', 1, 'FULIN',
   'FA27', 'MAINLINE', '2026-03-05',
   '1.8mm DBLSD MK SIG SM with SAFFIANO PVC', 'OPTIC WHITE/ALUMINUM/PEARL GREY',
   'OPTIC WHITE', 'VN_MK'),

  ('ITM-023E1CCCA00C', 'CLR-9D86582A751DA182', 'LIGHT SAGE/LIGHT CREAM/LIGHT  SAGE',
   'PENDING', NULL, NULL, 1, 'FULIN',
   'FA27', 'MAINLINE', '2026-04-22',
   '1.8mm DBLSD MK SIG SM with SAFFIANO PVC', 'LIGHT SAGE/LIGHT CREAM/LIGHT SAGE',
   'LIGHT SAGE', 'VN_MK'),

  ('ITM-023E1CCCA00C', 'CLR-09BE2C20BF647EF1', 'GOLDEN YELLOW/OPTIC WHITE/GOLDEN YELLOW',
   'OBSOLETE', '2020-06-12', 'MK NY', 1, 'FULIN',
   'SP20', 'MAINLINE', '2020-06-12',
   '1.8mm DBLSD MK SIG SM with SAFFIANO PVC', 'GOLDEN YELLOW/OPTIC WHITE/GOLDEN YELLOW',
   'GOLDEN YELLOW', 'VN_MK');

-- ───────────── STD Card Distributions (VNP-012) 5건 ─────────────
INSERT INTO std_card_distributions (
  brand, sp_id, sp_name_raw, cm_code, description, color,
  type_of_standard, remark, extra_20_pct, std_card_status,
  invoice_no, awb_no, date_sent, attn_name, notes
) VALUES
  ('COACH', 'BP-JS-CORPORATI-62EC', 'JS CORPORATION',
   'T-9788-88', 'COACH T-9788 STANDARD', 'BLACK 001',
   'COLOR APPROVAL', 'Cross app: T-82664-88', FALSE, 'done',
   'INV-26-V001', 'AWB-DHL-998877', '2026-04-20', 'Henry @ FULIN', NULL),

  ('COACH', 'BP-JS-CORPORATI-62EC', 'JS CORPORATION',
   'T-9788-88', 'COACH T-9788 STANDARD', 'PALE BLUE 1682',
   'COLOR APPROVAL', NULL, TRUE, 'hold',
   NULL, NULL, NULL, NULL, '20% extra cuttings 대기'),

  ('COACH', 'BP-JS-CORPORATI-62EC', 'JS CORPORATION',
   'T-3842-88', 'COACH T-3842 STANDARD', 'BROWN',
   'BULK STANDARD', NULL, FALSE, 'done',
   'INV-26-V002', 'AWB-EMS-554433', '2026-03-08', 'Henry @ FULIN', NULL),

  ('KS', NULL, 'TBS',
   'T-82442-88', 'HB TEXTURED SPADE FLOWER W/ SCRIPT PEBBLE EMBOSS PVC',
   'KS PALEBLUE/TNLBLUE3', 'BULK STANDARD', 'Approved w/ Comments', FALSE, 'done',
   'INV-26-V003', 'AWB-FX-112233', '2026-02-15', 'Selena @ FULIN', NULL),

  ('KS', NULL, 'SIMONE',
   'T-82442-88', 'HB TEXTURED SPADE FLOWER', 'KS NAVY',
   'BULK STANDARD', NULL, FALSE, 'hold',
   NULL, NULL, NULL, NULL, '대기');

COMMIT;
