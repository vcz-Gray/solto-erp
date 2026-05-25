ALTER TABLE public.email_inbox
  ADD COLUMN IF NOT EXISTS body_sanitized_html TEXT,
  ADD COLUMN IF NOT EXISTS body_blocks JSONB NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE public.email_attachments
  ALTER COLUMN gmail_attachment_id TYPE TEXT;

ALTER TABLE public.email_attachments
  ADD COLUMN IF NOT EXISTS preview_status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
  ADD COLUMN IF NOT EXISTS preview_kind VARCHAR(20),
  ADD COLUMN IF NOT EXISTS preview_storage_path TEXT,
  ADD COLUMN IF NOT EXISTS preview_text TEXT,
  ADD COLUMN IF NOT EXISTS preview_error TEXT,
  ADD COLUMN IF NOT EXISTS preview_generated_at TIMESTAMPTZ;

DROP INDEX IF EXISTS idx_email_attachments_email_attachment_unique;
ALTER TABLE public.email_attachments
  DROP CONSTRAINT IF EXISTS email_attachments_email_attachment_unique;
ALTER TABLE public.email_attachments
  ADD CONSTRAINT email_attachments_email_attachment_unique
  UNIQUE (email_id, gmail_attachment_id);

CREATE TABLE IF NOT EXISTS public.po_user_preview_preferences (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  preview_tab VARCHAR(20) NOT NULL DEFAULT 'clean',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_po_user_preview_preferences_updated_at ON public.po_user_preview_preferences;
CREATE TRIGGER trg_po_user_preview_preferences_updated_at
  BEFORE UPDATE ON public.po_user_preview_preferences
  FOR EACH ROW EXECUTE FUNCTION public.email_inbox_updated_at();

ALTER TABLE public.po_user_preview_preferences ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS po_user_preview_preferences_read ON public.po_user_preview_preferences;
CREATE POLICY po_user_preview_preferences_read ON public.po_user_preview_preferences
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS po_user_preview_preferences_write ON public.po_user_preview_preferences;
CREATE POLICY po_user_preview_preferences_write ON public.po_user_preview_preferences
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());
