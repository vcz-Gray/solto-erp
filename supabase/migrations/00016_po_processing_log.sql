-- po_files에 처리 로그 + 시작/종료 시각 추가
-- - processing_log: [{ts, stage, level, message, detail?}, ...]
-- - parse_started_at / parse_finished_at: 타임아웃 판단 + 처리 시간 통계

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='po_files' AND column_name='processing_log') THEN
    ALTER TABLE po_files ADD COLUMN processing_log JSONB NOT NULL DEFAULT '[]'::jsonb;
    COMMENT ON COLUMN po_files.processing_log IS '단계별 처리 로그 [{ts, stage, level, message, detail}]';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='po_files' AND column_name='parse_started_at') THEN
    ALTER TABLE po_files ADD COLUMN parse_started_at TIMESTAMPTZ;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='po_files' AND column_name='parse_finished_at') THEN
    ALTER TABLE po_files ADD COLUMN parse_finished_at TIMESTAMPTZ;
  END IF;
END$$;

-- 로그 append 헬퍼 (race-safe — JSONB || 연산)
CREATE OR REPLACE FUNCTION append_po_log(
  p_po_file_id UUID,
  p_stage TEXT,
  p_level TEXT,    -- 'info' | 'warn' | 'error'
  p_message TEXT,
  p_detail JSONB DEFAULT NULL
) RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER
AS $$
BEGIN
  UPDATE po_files
  SET processing_log = processing_log || jsonb_build_array(
    jsonb_build_object(
      'ts', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
      'stage', p_stage,
      'level', p_level,
      'message', p_message,
      'detail', p_detail
    )
  ),
  updated_at = now()
  WHERE po_file_id = p_po_file_id;
END;
$$;

REVOKE ALL ON FUNCTION append_po_log FROM PUBLIC;
GRANT EXECUTE ON FUNCTION append_po_log TO service_role;

-- Stuck PO 자동 정리: PENDING/PARSING이 N분 초과면 FAILED
CREATE OR REPLACE FUNCTION reap_stuck_po_files(p_timeout_minutes INT DEFAULT 5)
RETURNS INT
LANGUAGE plpgsql SECURITY DEFINER
AS $$
DECLARE
  v_count INT;
BEGIN
  WITH updated AS (
    UPDATE po_files
    SET status = 'FAILED',
        error_message = COALESCE(error_message, '') || ' [Auto-failed: timeout > ' || p_timeout_minutes || ' min]',
        processing_log = processing_log || jsonb_build_array(
          jsonb_build_object(
            'ts', to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
            'stage', 'TIMEOUT',
            'level', 'error',
            'message', 'Stuck > ' || p_timeout_minutes || ' minutes — auto-marked FAILED'
          )
        ),
        parse_finished_at = COALESCE(parse_finished_at, now()),
        updated_at = now()
    WHERE status IN ('PENDING', 'PARSING')
      AND COALESCE(parse_started_at, received_at, created_at) < now() - (p_timeout_minutes || ' minutes')::interval
    RETURNING 1
  )
  SELECT COUNT(*) INTO v_count FROM updated;
  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION reap_stuck_po_files FROM PUBLIC;
GRANT EXECUTE ON FUNCTION reap_stuck_po_files TO service_role;

CREATE INDEX IF NOT EXISTS idx_po_files_stuck_check
  ON po_files(status, parse_started_at)
  WHERE status IN ('PENDING', 'PARSING');
