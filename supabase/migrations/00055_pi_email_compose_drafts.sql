BEGIN;

ALTER TABLE public.invoices
  ADD COLUMN IF NOT EXISTS email_bcc TEXT[],
  ADD COLUMN IF NOT EXISTS gmail_draft_id VARCHAR(100);

CREATE TABLE IF NOT EXISTS public.pi_email_drafts (
  draft_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'SENT', 'FAILED', 'CANCELLED')),
  from_email VARCHAR(255) NOT NULL,
  to_emails TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  cc_emails TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  bcc_emails TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  subject VARCHAR(500) NOT NULL,
  body_html TEXT NOT NULL DEFAULT '',
  signature_html TEXT,
  attachment_invoice_ids VARCHAR(30)[] NOT NULL DEFAULT ARRAY[]::VARCHAR(30)[],
  attachment_names TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  gmail_draft_id VARCHAR(100),
  gmail_message_id VARCHAR(100),
  draft_saved_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  gmail_synced_at TIMESTAMPTZ,
  sent_at TIMESTAMPTZ,
  last_error TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pi_email_drafts_created_by_status
  ON public.pi_email_drafts(created_by, status, draft_saved_at DESC);

CREATE INDEX IF NOT EXISTS idx_pi_email_drafts_gmail_draft_id
  ON public.pi_email_drafts(gmail_draft_id)
  WHERE gmail_draft_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_pi_email_drafts_invoice_ids
  ON public.pi_email_drafts USING GIN (attachment_invoice_ids);

DROP TRIGGER IF EXISTS set_pi_email_drafts_updated_at ON public.pi_email_drafts;
CREATE TRIGGER set_pi_email_drafts_updated_at
  BEFORE UPDATE ON public.pi_email_drafts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

ALTER TABLE public.pi_email_drafts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "pi_email_drafts_select_own" ON public.pi_email_drafts;
CREATE POLICY "pi_email_drafts_select_own" ON public.pi_email_drafts
  FOR SELECT TO authenticated
  USING (created_by = auth.uid());

DROP POLICY IF EXISTS "pi_email_drafts_insert_own" ON public.pi_email_drafts;
CREATE POLICY "pi_email_drafts_insert_own" ON public.pi_email_drafts
  FOR INSERT TO authenticated
  WITH CHECK (created_by = auth.uid());

DROP POLICY IF EXISTS "pi_email_drafts_update_own" ON public.pi_email_drafts;
CREATE POLICY "pi_email_drafts_update_own" ON public.pi_email_drafts
  FOR UPDATE TO authenticated
  USING (created_by = auth.uid())
  WITH CHECK (created_by = auth.uid());

COMMIT;
