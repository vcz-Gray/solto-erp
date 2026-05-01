-- D04e §5: Development 도메인 — 컬러 트라이얼 풀 재설계
-- color_standards 보강 (기존 00017 위에 ALTER) + color_trials 컬럼 + events/comments 신규
-- 출처: MKD-006 STD list / MKD-012 FA26 개발차트 PDF 풀스캔

BEGIN;

-- ─────────────────────────────────────────────
-- color_standards — 00017 기존 테이블에 컬럼 추가
-- (기존: status/approval_date/carry_over_from_season/trial_no/submit_date/approval_swatch_path/mill/variant_type/...)
-- ─────────────────────────────────────────────
ALTER TABLE color_standards
  ADD COLUMN IF NOT EXISTS season_code         VARCHAR(20),
  ADD COLUMN IF NOT EXISTS season_suffix       VARCHAR(30),
  ADD COLUMN IF NOT EXISTS registered_date     DATE,
  ADD COLUMN IF NOT EXISTS item_name_full      TEXT,
  ADD COLUMN IF NOT EXISTS color_name_full     VARCHAR(100),
  ADD COLUMN IF NOT EXISTS base_color          VARCHAR(50),
  ADD COLUMN IF NOT EXISTS current_trial_note  TEXT,
  ADD COLUMN IF NOT EXISTS approval_code       VARCHAR(50);

COMMENT ON COLUMN color_standards.season_code        IS 'Holiday17/FALL18/SP19/TR20/TRANS19/NATIONAL_AD 등';
COMMENT ON COLUMN color_standards.season_suffix      IS 'MAINLINE/OUTLET/PROJECTION/for Footwear';
COMMENT ON COLUMN color_standards.item_name_full     IS '풀 ITEM NAME 보존 ("MK SIG COATED TWILL SM with outlet/off price backing")';
COMMENT ON COLUMN color_standards.color_name_full    IS '"PALE BLUE (base: ADMIRAL)" 풀 표기';
COMMENT ON COLUMN color_standards.current_trial_note IS '"3rd trial \"B\" APPROVED" Trial# 컬럼 raw';

CREATE INDEX IF NOT EXISTS idx_cs_season ON color_standards(season_code, season_suffix) WHERE deleted_at IS NULL;

-- ─────────────────────────────────────────────
-- color_trials — 4단계 상태 + 사업부 + 이미지 + PROTO/MKT 분리
-- 기존: trial_id/item_id/color_id/brand/season/dev_stage/trial_number/trial_type/requester/approver/status...
-- ─────────────────────────────────────────────
ALTER TABLE color_trials
  ADD COLUMN IF NOT EXISTS division           VARCHAR(20),    -- OUTLET/MAINLINE/AW/CDLOD
  ADD COLUMN IF NOT EXISTS swatch_image_url   TEXT,            -- PRINT 컬럼 컬러 이미지
  ADD COLUMN IF NOT EXISTS proto_factory_code VARCHAR(10),     -- C1/YS/CNS (프로토 단계)
  ADD COLUMN IF NOT EXISTS mkt_factory_code   VARCHAR(10),     -- C1/YS/CNS (MKT 상품화)
  ADD COLUMN IF NOT EXISTS projection_id      VARCHAR(30),     -- 시즌 Projection FK (텍스트)
  ADD COLUMN IF NOT EXISTS previous_pantone   VARCHAR(20),
  ADD COLUMN IF NOT EXISTS change_log         JSONB DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS status_color       VARCHAR(20);     -- DROP_HOLD/PENDING_TRIAL/SENT_OUT/APPROVED

COMMENT ON COLUMN color_trials.division           IS 'OUTLET/MAINLINE/AW/CDLOD — 사업부별 KPI';
COMMENT ON COLUMN color_trials.swatch_image_url   IS '컬러 스와치 이미지 (Storage)';
COMMENT ON COLUMN color_trials.proto_factory_code IS '프로토 단계 작업 공장';
COMMENT ON COLUMN color_trials.mkt_factory_code   IS 'MKT 상품화 단계 작업 공장';
COMMENT ON COLUMN color_trials.status_color       IS '4단계 상태 (행 색상) - status와 별개로 시각 표시';

CREATE INDEX IF NOT EXISTS idx_ct_division ON color_trials(division) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_ct_status_color ON color_trials(status_color) WHERE deleted_at IS NULL;

-- ─────────────────────────────────────────────
-- color_trial_events — ETD/COMMENTS 정형화 (신규)
-- 출처: MKD-012 FA26 개발차트 PDF "1st DTP trial / 3rd 'B' APPROVED" 자유 메모
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS color_trial_events (
  event_id      BIGSERIAL PRIMARY KEY,
  trial_id      BIGINT NOT NULL REFERENCES color_trials(trial_id) ON DELETE CASCADE,
  event_date    DATE,
  event_type    VARCHAR(30),  -- SENT_TO_NY/SENT_TO_DGD/COMMENT/DROP/CANCEL/CARRY_OVER/APVD
  trial_no      INT,
  options       VARCHAR(50),
  destination   VARCHAR(50),
  notes_en      TEXT,
  notes_ko      TEXT,
  created_by    UUID REFERENCES user_profiles(id),
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cte_trial ON color_trial_events(trial_id, event_date);
CREATE INDEX IF NOT EXISTS idx_cte_type  ON color_trial_events(event_type);

ALTER TABLE color_trial_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "cte_read"  ON color_trial_events FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "cte_write" ON color_trial_events FOR ALL TO authenticated
  USING ((SELECT role FROM user_profiles WHERE id = auth.uid()) IN ('admin','dev_team','mk_order','coach_order'));

COMMENT ON TABLE color_trial_events IS '컬러 트라이얼 이벤트 타임라인 (개발차트 ETD/COMMENTS 정형화)';

-- ─────────────────────────────────────────────
-- color_trial_comments — MS 코멘트 위젯 스타일 (신규)
-- 출처: MKD-012 FA26 PDF "내부코멘트" 컬럼 = threading + 프로필 + Like + 답글
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS color_trial_comments (
  comment_id    BIGSERIAL PRIMARY KEY,
  trial_id      BIGINT NOT NULL REFERENCES color_trials(trial_id) ON DELETE CASCADE,
  parent_id     BIGINT REFERENCES color_trial_comments(comment_id) ON DELETE CASCADE,
  author_id     UUID REFERENCES user_profiles(id),
  body          TEXT NOT NULL,
  reactions     JSONB DEFAULT '{}'::jsonb,
  resolved      BOOLEAN DEFAULT FALSE,
  resolved_by   UUID REFERENCES user_profiles(id),
  resolved_at   TIMESTAMPTZ,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ctc_thread ON color_trial_comments(trial_id, parent_id, created_at);

CREATE TRIGGER trg_ctc_updated
  BEFORE UPDATE ON color_trial_comments FOR EACH ROW EXECUTE FUNCTION update_updated_at();

ALTER TABLE color_trial_comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ctc_read"  ON color_trial_comments FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "ctc_write" ON color_trial_comments FOR INSERT TO authenticated
  WITH CHECK (author_id = auth.uid());
CREATE POLICY "ctc_update" ON color_trial_comments FOR UPDATE TO authenticated
  USING (author_id = auth.uid() OR (SELECT role FROM user_profiles WHERE id = auth.uid()) = 'admin');
CREATE POLICY "ctc_delete" ON color_trial_comments FOR DELETE TO authenticated
  USING (author_id = auth.uid() OR (SELECT role FROM user_profiles WHERE id = auth.uid()) = 'admin');

COMMENT ON TABLE color_trial_comments IS '컬러 트라이얼 코멘트 스레드 (parent_id로 답글 / reactions JSONB로 Like)';

COMMIT;
