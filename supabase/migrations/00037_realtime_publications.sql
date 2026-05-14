-- ============================================================
-- 00037 — Realtime publication 등록
-- ============================================================
-- po_files, notifications, sales_orders 테이블의 변경을 클라이언트가
-- `postgres_changes` 이벤트로 받기 위해 supabase_realtime publication에 추가.
-- ============================================================

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'po_files'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.po_files;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'notifications'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND tablename = 'sales_orders'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.sales_orders;
  END IF;
END
$$;
