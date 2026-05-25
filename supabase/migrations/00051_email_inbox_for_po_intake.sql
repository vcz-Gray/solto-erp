CREATE TABLE IF NOT EXISTS public.email_inbox (
  email_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  collected_by_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  gmail_message_id VARCHAR(100) NOT NULL,
  gmail_thread_id VARCHAR(100),
  subject VARCHAR(500),
  from_address VARCHAR(300),
  to_addresses TEXT[] DEFAULT ARRAY[]::TEXT[],
  cc_addresses TEXT[] DEFAULT ARRAY[]::TEXT[],
  body_text TEXT,
  body_html TEXT,
  body_preview TEXT,
  received_at TIMESTAMPTZ,
  has_attachments BOOLEAN NOT NULL DEFAULT false,
  attachment_count INT NOT NULL DEFAULT 0,
  po_candidate BOOLEAN NOT NULL DEFAULT false,
  po_candidate_reason JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.email_attachments (
  attachment_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email_id UUID NOT NULL REFERENCES public.email_inbox(email_id) ON DELETE CASCADE,
  gmail_attachment_id VARCHAR(200),
  filename VARCHAR(500),
  mime_type VARCHAR(200),
  file_size BIGINT,
  storage_path TEXT,
  is_po_candidate BOOLEAN NOT NULL DEFAULT false,
  created_po_file_id UUID NULL REFERENCES public.po_files(po_file_id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_email_inbox_user_message_unique
  ON public.email_inbox(collected_by_user_id, gmail_message_id);
CREATE INDEX IF NOT EXISTS idx_email_inbox_user_received
  ON public.email_inbox(collected_by_user_id, received_at DESC);
CREATE INDEX IF NOT EXISTS idx_email_inbox_candidate
  ON public.email_inbox(collected_by_user_id, po_candidate, received_at DESC);
CREATE INDEX IF NOT EXISTS idx_email_inbox_has_attachments
  ON public.email_inbox(collected_by_user_id, has_attachments, received_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS idx_email_attachments_email_attachment_unique
  ON public.email_attachments(email_id, gmail_attachment_id)
  WHERE gmail_attachment_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_email_attachments_email_id
  ON public.email_attachments(email_id);
CREATE INDEX IF NOT EXISTS idx_email_attachments_created_po_file_id
  ON public.email_attachments(created_po_file_id)
  WHERE created_po_file_id IS NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'po_files' AND column_name = 'source_email_id'
  ) THEN
    ALTER TABLE public.po_files ADD COLUMN source_email_id UUID REFERENCES public.email_inbox(email_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'po_files' AND column_name = 'source_attachment_id'
  ) THEN
    ALTER TABLE public.po_files ADD COLUMN source_attachment_id UUID REFERENCES public.email_attachments(attachment_id);
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_po_files_source_attachment_unique
  ON public.po_files(source_attachment_id)
  WHERE source_attachment_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_po_files_source_email_body_unique
  ON public.po_files(source_email_id)
  WHERE source_email_id IS NOT NULL AND source_attachment_id IS NULL AND file_format = 'EMAIL';
CREATE INDEX IF NOT EXISTS idx_po_files_source_email
  ON public.po_files(source_email_id)
  WHERE source_email_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.email_inbox_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_email_inbox_updated_at ON public.email_inbox;
CREATE TRIGGER trg_email_inbox_updated_at
  BEFORE UPDATE ON public.email_inbox
  FOR EACH ROW EXECUTE FUNCTION public.email_inbox_updated_at();

DROP TRIGGER IF EXISTS trg_email_attachments_updated_at ON public.email_attachments;
CREATE TRIGGER trg_email_attachments_updated_at
  BEFORE UPDATE ON public.email_attachments
  FOR EACH ROW EXECUTE FUNCTION public.email_inbox_updated_at();

ALTER TABLE public.email_inbox ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_attachments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS email_inbox_read ON public.email_inbox;
CREATE POLICY email_inbox_read ON public.email_inbox
  FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS email_inbox_write ON public.email_inbox;
CREATE POLICY email_inbox_write ON public.email_inbox
  FOR ALL TO authenticated
  USING ((SELECT role FROM public.user_profiles WHERE id = auth.uid()) IN ('admin', 'executive', 'mk_order', 'coach_order'))
  WITH CHECK ((SELECT role FROM public.user_profiles WHERE id = auth.uid()) IN ('admin', 'executive', 'mk_order', 'coach_order'));

DROP POLICY IF EXISTS email_attachments_read ON public.email_attachments;
CREATE POLICY email_attachments_read ON public.email_attachments
  FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS email_attachments_write ON public.email_attachments;
CREATE POLICY email_attachments_write ON public.email_attachments
  FOR ALL TO authenticated
  USING ((SELECT role FROM public.user_profiles WHERE id = auth.uid()) IN ('admin', 'executive', 'mk_order', 'coach_order'))
  WITH CHECK ((SELECT role FROM public.user_profiles WHERE id = auth.uid()) IN ('admin', 'executive', 'mk_order', 'coach_order'));
