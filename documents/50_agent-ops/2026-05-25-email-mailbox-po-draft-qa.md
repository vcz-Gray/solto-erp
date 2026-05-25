# 2026-05-25 Email Mailbox → PO Draft QA

## Scope
- Gmail sync stores all recent inbox emails in `email_inbox`
- `/po/inbox` shows mailbox list with selection + `PO 추가하기`
- `/po/inbox/[email_id]` shows email detail + `PO 반영`
- mailbox actions create `/po` drafts only
- `/po -> parse -> confirmPoToWeekly -> /weekly` confirmation boundary remains intact

## Scenarios

1. Gmail connected user syncs mailbox and sees all recent emails
- Open `/po`
- Trigger Gmail sync
- Open `/po/inbox`
- Verify PO-like and non-PO mail both appear
- Verify sender / subject / received_at / attachment_count / candidate badge render

2. Non-PO mail appears but does not create confirmed Weekly rows by itself
- Pick a non-PO email from `/po/inbox`
- Confirm it shows in mailbox list/detail
- Do not click `PO 반영`
- Verify no new `sales_orders` rows are created

3. Attachment-bearing PO email opens detail and creates draft
- Open `/po/inbox/[email_id]` for a candidate email with attachments
- Click `PO 반영`
- Verify one or more `po_files` rows are created with `source_email_id` / `source_attachment_id`
- Verify created draft opens `/po/parse/[po_file_id]`
- Verify parse provenance includes email source metadata

4. Body-only candidate email also creates draft
- Use a candidate email with meaningful body text and no usable attachment
- Click `PO 반영`
- Verify an `EMAIL`-format `po_files` draft is created
- Verify `/po/parse/[po_file_id]` opens and line/header extraction is still usable

5. Inbox list multi-select → `PO 추가하기` works
- Select multiple rows in `/po/inbox`
- Click `PO 추가하기`
- Verify success toast summarizes created / reused / duplicate / failed counts
- Verify already-created drafts are reused instead of duplicated

6. Duplicate PO triggers warning, not silent duplicate Weekly creation
- Use an email whose subject/body includes an existing PO number
- Run `PO 반영`
- Verify duplicate warning is shown during draft creation
- Verify no Weekly row is created automatically

7. Created draft still follows existing `/po` parse confirmation flow
- From inbox-created draft, review `/po/parse/[po_file_id]`
- Confirm that only `Confirm → Weekly` creates `sales_orders`
- Verify created Weekly rows stay `DRAFT` per existing semantics

8. Existing `/po` upload/manual flow still works
- Manually upload a PO in `/po`
- Verify parse and confirm behavior are unchanged
- Verify inbox implementation did not break legacy PO list or parse pages

## Recommended regression checks
- `npm run typecheck`
- `npm run lint`
- Optional: manual Supabase function invocation for `po-email-collector`
